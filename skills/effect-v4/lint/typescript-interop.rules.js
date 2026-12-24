import ts from "typescript"

const literal = (node, value) => node?.type === "Literal" && node.value === value
export const memberName = (node) => {
  if (node.type !== "MemberExpression") return
  if (!node.computed) return node.property.name
  if (node.property.type === "Literal") return node.property.value
}

export const typedRule = (listeners, schema = []) => ({
  meta: { type: "problem", schema },
  create(context) {
    const services = context.sourceCode.parserServices
    const program = services.program
    const checker = program.getTypeChecker()
    const tsNode = (node) => services.esTreeNodeToTSNodeMap.get(node)
    const typeOf = (node) => checker.getTypeAtLocation(tsNode(node))
    const symbol = (node) => checker.getSymbolAtLocation(tsNode(node))
    return listeners(context, { program, checker, tsNode, typeOf, symbol })
  },
})

const typedArrayMethods = ["copyWithin", "fill", "reverse", "set", "sort"]
const dateParts = ["Date", "FullYear", "Hours", "Milliseconds", "Minutes", "Month", "Seconds"]
const methods = new Map([
  ...["Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array",
    "Int32Array", "Uint32Array", "Float16Array", "Float32Array", "Float64Array",
    "BigInt64Array", "BigUint64Array"].map((name) => [name, typedArrayMethods]),
  ["Date", [...dateParts.map((part) => "set" + part), ...dateParts.map((part) => "setUTC" + part), "setTime"]],
  ["WeakMap", ["delete", "set"]],
  ["WeakSet", ["add", "delete"]],
  ["URLSearchParams", ["append", "delete", "set", "sort"]],
  ["Reflect", ["defineProperty", "deleteProperty", "set", "setPrototypeOf"]],
])

const libraryMutation = (program, checker, type, method, seen = new Set()) => {
  if (seen.has(type)) return false
  seen.add(type)
  const symbol = type.getSymbol()
  if (symbol && methods.get(symbol.name)?.includes(method) &&
      symbol.declarations?.some((declaration) => program.isSourceFileDefaultLibrary(declaration.getSourceFile()))) return true
  if (type.isUnionOrIntersection()) {
    return type.types.some((member) => libraryMutation(program, checker, member, method, seen))
  }
  if (type.flags & ts.TypeFlags.TypeParameter) {
    const constraint = checker.getBaseConstraintOfType(type)
    return !!constraint && libraryMutation(program, checker, constraint, method, seen)
  }
  const target = type.target ?? type
  return (target.getBaseTypes() ?? []).some((base) => libraryMutation(program, checker, base, method, seen))
}

export const mutationRule = typedRule((context, { program, checker, typeOf }) => ({
  CallExpression(node) {
    const method = memberName(node.callee)
    if (method !== undefined && libraryMutation(program, checker, typeOf(node.callee.object), method)) {
      context.report({ node, message: "Return a new value." })
    }
  },
}))

export const promiseChainRule = typedRule((context, { checker, typeOf }) => ({
  CallExpression(node) {
    if (!["then", "catch", "finally"].includes(memberName(node.callee))) return
    const type = typeOf(node.callee.object)
    const awaited = checker.getAwaitedType(type)
    if (awaited && awaited !== type) context.report({ node, message: "Put the call in a foreign module." })
  },
}))

export const importedModule = (declaration) => {
  for (let node = declaration; node; node = node.parent) {
    if (ts.isImportDeclaration(node)) return node.moduleSpecifier.text
    if (ts.isSourceFile(node)) return
  }
}

const canStandAlone = (declaration, lambda) => {
  if (ts.isImportSpecifier(declaration) || ts.isImportClause(declaration) ||
      ts.isNamespaceImport(declaration) || ts.isImportEqualsDeclaration(declaration) || ts.isParameter(declaration) ||
      ts.isFunctionDeclaration(declaration)) return true
  let binding = declaration
  while (ts.isBindingElement(binding)) binding = binding.parent.parent
  if (ts.isParameter(binding)) return true
  return ts.isVariableDeclaration(binding) && ts.isVariableDeclarationList(binding.parent) &&
    (binding.parent.flags & ts.NodeFlags.Const) !== 0 &&
    binding.getSourceFile() === lambda.getSourceFile() && binding.end < lambda.getStart()
}

const returnedExpression = (body) => {
  if (body.type !== "BlockStatement") return body
  if (body.body.length === 1 && body.body[0].type === "ReturnStatement") return body.body[0].argument
}

export const forwardingRule = typedRule((context, { tsNode, typeOf, symbol }) => ({
  ArrowFunctionExpression(node) {
    if (node.parent.type !== "CallExpression" || !node.parent.arguments.includes(node)) return
    if (node.async || node.returnType || node.typeParameters || node.params.length !== 1) return
    const parameter = node.params[0]
    if (parameter.type !== "Identifier" || parameter.typeAnnotation || parameter.optional) return
    const body = returnedExpression(node.body)
    if (body?.type !== "CallExpression" || body.arguments.length !== 1) return
    const [argument] = body.arguments
    if (argument.type !== "Identifier" || symbol(argument) !== symbol(parameter)) return
    const callee = body.callee
    if (callee.type !== "Identifier" || symbol(callee) === symbol(parameter)) return
    if (!symbol(callee)?.declarations?.some((declaration) => canStandAlone(declaration, tsNode(node)))) return
    const signatures = typeOf(callee).getCallSignatures()
    if (signatures.length !== 1) return
    const [signature] = signatures
    if (signature.typeParameters?.length || signature.thisParameter || signature.parameters.length !== 1) return
    // Synthetic union signatures can have parameters without declarations.
    // Their optional symbol flag and signature rest flag still record arity.
    const [input] = signature.parameters
    if (input.flags & ts.SymbolFlags.Optional || input.valueDeclaration?.questionToken ||
        input.valueDeclaration?.initializer || ts.signatureHasRestParameter(signature)) return
    context.report({ node, message: `Pass ${callee.name} itself.` })
  },
}))

const modifiers = ["only", "skip", "todo"]
const rootName = (node) => {
  while (node.type === "MemberExpression") node = node.object
  return node.type === "Identifier" ? node : undefined
}

export const testModifierRule = typedRule((context, { symbol, typeOf }) => ({
  CallExpression(node) {
    const root = rootName(node.callee)
    if (!root || !symbol(root)?.declarations?.some((declaration) =>
      context.options[0].testImports.includes(importedModule(declaration)))) return
    if (modifiers.includes(memberName(node.callee))) {
      context.report({ node, message: "Run every test." })
    }
    for (const argument of node.arguments) {
      if (argument.type !== "ObjectExpression") continue
      if (!node.arguments.some((other) => other !== argument && typeOf(other).getCallSignatures().length > 0)) continue
      for (const property of argument.properties) {
        if (property.type !== "Property") continue
        const key = property.key.type === "Literal" ? property.key.value
          : !property.computed && property.key.type === "Identifier" ? property.key.name : undefined
        if (modifiers.includes(key) && !literal(property.value, false)) {
          context.report({ node: property, message: "Run every test." })
        }
      }
    }
  },
}), [{ type: "object" }])
