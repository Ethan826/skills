import { relative, sep } from "node:path"
import ts from "typescript"

// A union containing an ordinary array must obey the array rules even if
// another member is a tuple. Nullish members convey no collection shape.
const collectionKind = (checker, type) => {
  if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Never | ts.TypeFlags.Null | ts.TypeFlags.Undefined)) return
  if (type.isUnion()) {
    const kinds = type.types.map((member) => collectionKind(checker, member))
    return kinds.includes("array") ? "array" : kinds.includes("tuple") ? "tuple" : undefined
  }
  if (type.flags & ts.TypeFlags.TypeParameter) {
    const constraint = checker.getBaseConstraintOfType(type)
    return constraint && constraint !== type ? collectionKind(checker, constraint) : undefined
  }
  if (checker.isTupleType(type)) return "tuple"
  if (checker.isArrayLikeType(type)) return "array"
}

const literal = (node, value) => node?.type === "Literal" && node.value === value
const emptyString = (node) => literal(node, "") ||
  (node?.type === "TemplateLiteral" && node.expressions.length === 0 && node.quasis[0].value.cooked === "")
const emptyArray = (node) => node?.type === "ArrayExpression" && node.elements.length === 0
const bareSeed = (node) => [0, 1, true, false].some((value) => literal(node, value)) ||
  emptyString(node) || emptyArray(node) || (node?.type === "ObjectExpression" && node.properties.length === 0)

const property = (node, name) => node?.type === "MemberExpression" &&
  (node.computed ? literal(node.property, name) : node.property.name === name)

const comparison = (operator, limit) =>
  (literal(limit, 0) && ["===", "!==", "==", "!=", ">", "<="].includes(operator)) ||
  (literal(limit, 1) && ["<", ">="].includes(operator))
const reversed = { ">": "<", "<": ">", ">=": "<=", "<=": ">=" }

const booleanPosition = (node) => {
  const parent = node.parent
  if (parent.type === "IfStatement" || parent.type === "ConditionalExpression") return parent.test === node
  if (parent.type === "UnaryExpression" && parent.operator === "!") return true
  if (parent.type === "LogicalExpression" && (parent.operator === "&&" || parent.operator === "||")) {
    return parent.left === node || booleanPosition(parent)
  }
  return false
}

const valueString = (node) => {
  const parent = node.parent
  return !["TSLiteralType", "TSPropertySignature", "TSMethodSignature", "TSExternalModuleReference",
    "TSImportType", "TSModuleDeclaration"].includes(parent.type) &&
    !(parent.source === node && /^(Import|Export)/.test(parent.type)) &&
    !(parent.type === "TaggedTemplateExpression" && parent.quasi === node) &&
    parent.type !== "ImportAttribute"
}

export const exportBinding = (program, name) => {
  for (const statement of program.body) {
    const declaration = statement.type === "ExportNamedDeclaration" && statement.declaration
    if (declaration?.type !== "VariableDeclaration" || declaration.kind !== "const" || declaration.declare) continue
    for (const binding of declaration.declarations) {
      if (binding.id.type === "Identifier" && binding.id.name === name) return binding
    }
  }
}

export const inside = (node, ancestor) =>
  node.range[0] >= ancestor.range[0] && node.range[1] <= ancestor.range[1]

const parameterBinding = (parameter) =>
  parameter.type === "AssignmentPattern" ? parameter.left
    : parameter.type === "RestElement" ? parameter.argument : parameter

const writeTarget = (node) => {
  const parent = node.parent
  if (parent.type === "AssignmentExpression") return parent.left === node
  if (parent.type === "UpdateExpression") return parent.argument === node
  if (parent.type === "UnaryExpression") return parent.operator === "delete" && parent.argument === node
  if (parent.type === "ArrayPattern" || parent.type === "ObjectPattern" ||
      (parent.type === "AssignmentPattern" && parent.left === node) ||
      (parent.type === "RestElement" && parent.argument === node) ||
      (parent.type === "Property" && parent.value === node && parent.parent.type === "ObjectPattern")) {
    return writeTarget(parent)
  }
  return false
}

export const valueRule = {
  meta: {
    type: "problem",
    schema: [{ type: "object" }],
  },
  create(context) {
    const { projectRoot, testRoot, definitions, effect = false } = context.options[0]
    const file = relative(projectRoot, context.physicalFilename).split(sep).join("/")
    const test = file.startsWith(testRoot + "/")
    const services = context.sourceCode.parserServices
    const checker = services.program.getTypeChecker()
    const tsNode = (node) => services.esTreeNodeToTSNodeMap.get(node)
    const typeOf = (node) => checker.getTypeAtLocation(tsNode(node))
    const kindOf = (node) => collectionKind(checker, typeOf(node))
    const symbol = (node) => checker.getSymbolAtLocation(tsNode(node))
    // Assignment patterns describe writable targets. For a nested pattern,
    // follow the right-hand value's properties to the collection being read.
    const assignedType = (node) => {
      const parent = node.parent
      if (parent.type === "AssignmentExpression" && parent.left === node) return typeOf(parent.right)
      if (parent.type === "AssignmentPattern" && parent.left === node) return assignedType(parent)
      if (parent.type === "RestElement" && parent.parent.type === "ArrayPattern") {
        const source = assignedType(parent.parent)
        if (source && collectionKind(checker, source) === "array") return source
      }
      if (parent.type === "ArrayPattern") {
        const source = assignedType(parent)
        if (!source) return
        const member = checker.getPropertyOfType(source, String(parent.elements.indexOf(node)))
        return member ? checker.getTypeOfSymbolAtLocation(member, tsNode(node))
          : checker.getIndexTypeOfType(source, ts.IndexKind.Number)
      }
      if (parent.type === "Property" && parent.value === node && parent.parent.type === "ObjectPattern") {
        const source = assignedType(parent.parent)
        if (!source) return
        const key = !parent.computed && parent.key.type === "Identifier" ? parent.key.name
          : parent.key.type === "Literal" ? String(parent.key.value) : undefined
        const member = key === undefined ? undefined : checker.getPropertyOfType(source, key)
        if (member) return checker.getTypeOfSymbolAtLocation(member, tsNode(node))
        return checker.getIndexTypeOfType(source, ts.IndexKind.String)
          ?? checker.getIndexTypeOfType(source, ts.IndexKind.Number)
      }
    }
    const reports = []
    const operations = []
    const seeds = new Set()
    const effectRecommendations = {
      head: "Use Array.head (returns Option) instead of array[0].",
      "is-empty": "Use Array.isReadonlyArrayEmpty.",
      "empty-string": "Use String.empty.",
      "empty-readonly-array": "Use Array.empty().",
    }
    const recommendation = (kind) => {
      if (effect) return effectRecommendations[kind]
      const entry = definitions.find((definition) => definition.kind === kind)
      return entry ? `Use ${entry.exportName} from ${entry.file}.` : `Declare a helper of kind ${kind} in definitions and use it.`
    }
    const report = (node, kind, message = recommendation(kind)) => reports.push({ node, kind, message })
    const operation = (node, kind, receiver, message, firstOnly = true) => {
      const candidate = { node, kind, receiver, firstOnly, message }
      operations.push(candidate)
      if (message) reports.push(candidate)
    }
    const headAccess = (node, receiver) => {
      const kind = kindOf(receiver)
      if (!kind) return
      operation(node, "head", receiver, kind === "tuple"
        ? "Destructure the tuple."
        : test ? "Destructure the array: const [first] = ..." : recommendation("head"))
    }
    const lengthTest = (expression) => {
      const node = expression.type === "ChainExpression" ? expression.expression : expression
      if (property(node, "length") && kindOf(node.object)) {
        operation(node, "is-empty", node.object, test ? undefined : recommendation("is-empty"))
      }
    }
    const checkString = (node) => {
      if (!test && emptyString(node) && valueString(node) && !seeds.has(node)) report(node, "empty-string")
    }
    return {
      Literal: checkString,
      TemplateLiteral: checkString,
      ArrayExpression(node) {
        if (!test && emptyArray(node) && !seeds.has(node)) report(node, "empty-readonly-array")
      },
      CallExpression(node) {
        const callee = node.callee
        if (property(callee, "at") && literal(node.arguments[0], 0)) headAccess(node, callee.object)
        if (!test && (property(callee, "reduce") || property(callee, "reduceRight")) &&
            kindOf(callee.object) && bareSeed(node.arguments[1])) {
          const seed = node.arguments[1]
          seeds.add(seed)
          report(seed, "seed", effect
            ? "Use the reducer's combineAll (such as Number.ReducerSum or Number.ReducerMax), or a named seed fixed by the domain."
            : "Use a named fold seed.")
        }
      },
      MemberExpression(node) {
        if (node.computed && literal(node.property, 0) && !writeTarget(node)) headAccess(node, node.object)
      },
      ArrayPattern(node) {
        const parent = node.parent
        const receiver = parent.type === "VariableDeclarator" ? parent.init
          : parent.type === "AssignmentExpression" ? parent.right : undefined
        const type = receiver && !node.typeAnnotation ? typeOf(receiver) : assignedType(node) ?? typeOf(node)
        const kind = collectionKind(checker, type)
        if (!kind) return
        const firstOnly = node.elements.length === 1 && node.elements[0] !== null &&
          node.elements[0].type !== "RestElement"
        const message = !test && kind === "array"
          ? recommendation("head") + " For regex matches, use a named parser." : undefined
        operation(node, "head", receiver, message, firstOnly)
      },
      BinaryExpression(node) {
        if (comparison(node.operator, node.right)) lengthTest(node.left)
        if (comparison(reversed[node.operator] ?? node.operator, node.left)) lengthTest(node.right)
      },
      IfStatement: (node) => lengthTest(node.test),
      ConditionalExpression: (node) => lengthTest(node.test),
      "UnaryExpression[operator='!']": (node) => lengthTest(node.argument),
      LogicalExpression(node) {
        if (node.operator === "&&" || node.operator === "||") {
          lengthTest(node.left)
          if (booleanPosition(node)) lengthTest(node.right)
        }
      },
      "Program:exit"(program) {
        const exempt = new Set()
        for (const entry of definitions.filter((definition) => definition.file === file)) {
          const init = exportBinding(program, entry.exportName)?.init
          let valid = false
          if (entry.kind === "empty-string") {
            valid = literal(init, "")
            if (valid) exempt.add(init)
          } else if (entry.kind === "empty-readonly-array") {
            valid = init?.type === "ArrowFunctionExpression" && init.params.length === 0 && emptyArray(init.body)
            if (valid) exempt.add(init.body)
          } else if (init?.type === "ArrowFunctionExpression" && init.params.length === 1) {
            const binding = parameterBinding(init.params[0])
            const parameter = binding.type === "Identifier" ? symbol(binding) : undefined
            const matches = operations.filter((candidate) => candidate.kind === entry.kind && (
              candidate.node === binding ||
              (inside(candidate.node, init.body) && candidate.receiver?.type === "Identifier" &&
                parameter !== undefined && symbol(candidate.receiver) === parameter)))
            valid = matches.length === 1 && matches[0].firstOnly
            if (valid) exempt.add(matches[0].node)
          }
          if (!valid) context.report({
            node: init ?? program,
            message: `Invalid ${entry.kind} definition: export const ${entry.exportName} must have the required initializer.`,
          })
        }
        for (const { node, message } of reports) {
          if (!exempt.has(node)) context.report({ node, message })
        }
      },
    }
  },
}
