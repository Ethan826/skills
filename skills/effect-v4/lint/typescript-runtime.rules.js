import ts from "typescript"
import { importedModule, memberName, typedRule } from "./typescript-interop.rules.js"
import { exportBinding, inside } from "./typescript-values.rule.js"
import { effectModule } from "./typescript-import-policy.js"
import { importName } from "./typescript-imports.rule.js"

export const effectImportRule = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const check = (node) => {
      if (effectModule(importName(node))) {
        context.report({ node, message: "Import Effect only inside a declared Effect root." })
      }
    }
    const declaration = (node) => check(node.source)
    return {
      ImportDeclaration: declaration,
      ExportNamedDeclaration: declaration,
      ExportAllDeclaration: declaration,
      ImportExpression: declaration,
      TSExternalModuleReference: (node) => check(node.expression),
      TSImportType(node) {
        const source = node.source ?? node.argument
        check(source?.type === "TSLiteralType" ? source.literal : source)
      },
    }
  },
}

const runners = /^run(?:Callback|Fork|Promise(?:Exit)?|Sync(?:Exit)?)(?:With)?$/
const packageOf = (declaration) => {
  for (let node = declaration; node; node = node.parent) {
    if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name) && effectModule(node.name.text)) {
      return node.name.text
    }
  }
  // Use the innermost node_modules segment, including for Bun's nested layout.
  return declaration.getSourceFile().fileName.replaceAll("\\", "/")
    .split("/node_modules/").slice(1).at(-1)?.match(/^(effect|@effect\/[^/]+)\//)?.[1]
}

const runnerDeclaration = (declaration, name) => {
  const owner = packageOf(declaration)
  return owner && (name === "runMain" ? owner.startsWith("@effect/") : runners.test(name))
}

const globalProcess = (declaration) => {
  for (let node = declaration.parent; node; node = node.parent) {
    if (ts.isModuleDeclaration(node)) return !!(node.flags & ts.NodeFlags.GlobalAugmentation)
    if (ts.isSourceFile(node)) return !ts.isExternalModule(node)
    if (!ts.isVariableDeclarationList(node) && !ts.isVariableStatement(node) && !ts.isModuleBlock(node)) return false
  }
  return false
}

const processModule = (name) => name === "node:process" || name === "process"

const promiseMessage = "No Promise in core code."
const awaitMessage = "No await in core code."
const runMessage = "Run the program only from a declared entry point."

export const programRunRule = typedRule((context, { checker, tsNode, typeOf, symbol }) => {
  const { exportName, foreign } = context.options[0]
  const runs = []
  const effectReferences = new Set()
  const valueIdentifiers = new Set()
  let main
  const add = (node, message = runMessage) => runs.push({ node, message })
  const asyncRun = (node, message) => {
    if (!foreign) add(node, message)
  }
  const asyncFunction = (node) => {
    if (node.async) asyncRun(node, "No async function in core code.")
  }
  const processMember = (node, name) => {
    if (memberName(node) !== name) return false
    if (memberName(node.object) === "process" && node.object.object.type === "Identifier" &&
        node.object.object.name === "globalThis" && !symbol(node.object.object)?.declarations?.length) return true
    if (node.object.type !== "Identifier") return false
    const declarations = symbol(node.object)?.declarations ?? []
    return declarations.some((declaration) => processModule(importedModule(declaration)) ||
      (ts.isImportEqualsDeclaration(declaration) && ts.isExternalModuleReference(declaration.moduleReference) &&
        processModule(declaration.moduleReference.expression?.text))) ||
      (node.object.name === "process" && (declarations.length === 0 || declarations.some(globalProcess)))
  }
  const importedExit = (node) => node.type === "Identifier" && symbol(node)?.declarations?.some(
    (declaration) => ts.isImportSpecifier(declaration) &&
      (declaration.propertyName ?? declaration.name).text === "exit" && processModule(importedModule(declaration)),
  )
  const referenceSymbol = (node) => {
    const member = memberName(node)
    const typed = tsNode(node)
    const reference = typeof member === "string"
      ? checker.getPropertyOfType(typeOf(node.object), member)
      : ts.isShorthandPropertyAssignment(typed.parent) && typed.parent.name === typed
        ? checker.getShorthandAssignmentValueSymbol(typed.parent)
        : symbol(node)
    return reference && reference.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(reference)
      : reference
  }
  const isEffectRunner = (node, call) => {
    const reference = referenceSymbol(node)
    if (reference?.declarations?.length) {
      return reference.declarations.some((declaration) => runnerDeclaration(declaration, reference.name))
    }
    if (!call) return false
    const declaration = checker.getResolvedSignature(tsNode(call))?.declaration
    return !!declaration?.name && runnerDeclaration(declaration, declaration.name.getText())
  }
  const recordEffectReference = (node) => {
    const parent = node.parent
    const call = parent.type === "CallExpression" && parent.callee === node ? parent : undefined
    if (!isEffectRunner(node, call)) return
    // A type query can appear as a value reference in the scope manager.
    for (let ancestor = tsNode(node).parent; ancestor; ancestor = ancestor.parent) {
      if (ts.isTypeNode(ancestor)) return
    }
    effectReferences.add(node)
    add(call ?? node)
  }
  const isEffectPipe = (node) => {
    const reference = referenceSymbol(node)
    return reference?.name === "pipe" &&
      reference.declarations?.some((declaration) => {
        const owner = packageOf(declaration)
        return owner === "effect" || owner?.startsWith("effect/")
      })
  }
  const isMain = (node) => main && node?.type === "Identifier" && symbol(node) === symbol(main.id)
  const startNodes = (statement) => {
    if (statement.type !== "ExpressionStatement") return
    const wrapper = statement.expression
    const call = wrapper.type === "AwaitExpression" || (wrapper.type === "UnaryExpression" && wrapper.operator === "void")
      ? wrapper.argument : wrapper
    if (call.type !== "CallExpression" || call.optional) return
    const [first, second] = call.arguments
    if ((isMain(call.callee) && call.arguments.length === 0 && !call.typeArguments) ||
        (effectReferences.has(call.callee) && isMain(first))) return new Set([wrapper, call])
    if (call.arguments.length === 1 && effectReferences.has(first) &&
        memberName(call.callee) === "pipe" && isMain(call.callee.object)) return new Set([wrapper, first])
    if (call.arguments.length === 2 && isMain(first) && effectReferences.has(second) &&
        isEffectPipe(call.callee)) return new Set([wrapper, second])
  }
  return {
    Program(node) {
      if (exportName) main = exportBinding(node, exportName)
      for (const scope of context.sourceCode.scopeManager.scopes) {
        for (const reference of scope.references) {
          if (reference.isValueReference && reference.isRead()) valueIdentifiers.add(reference.identifier)
        }
      }
    },
    Identifier(node) {
      if (valueIdentifiers.has(node) && node.parent.type !== "ExportSpecifier") recordEffectReference(node)
    },
    MemberExpression: recordEffectReference,
    CallExpression(node) {
      if (isMain(node.callee) || processMember(node.callee, "exit") || importedExit(node.callee)) {
        add(node)
      }
    },
    AssignmentExpression(node) {
      if (processMember(node.left, "exitCode")) add(node)
    },
    AwaitExpression: (node) => asyncRun(node, awaitMessage),
    ForOfStatement(node) {
      if (node.await) asyncRun(node, awaitMessage)
    },
    FunctionDeclaration: asyncFunction,
    FunctionExpression: asyncFunction,
    ArrowFunctionExpression: asyncFunction,
    "NewExpression[callee.name='Promise']": (node) => asyncRun(node, promiseMessage),
    "MemberExpression[object.name='Promise']": (node) => asyncRun(node, promiseMessage),
    "TSTypeReference[typeName.name='Promise']": (node) => asyncRun(node, promiseMessage),
    "Program:exit"(program) {
      const allowed = new Set()
      if (exportName && !main?.init) context.report({
        node: program,
        message: `Invalid entry point: declare a top-level export const ${exportName} with an initializer.`,
      })
      if (main?.init) {
        for (const statement of program.body) {
          const start = startNodes(statement)
          if (start && !runs.some(({ node }) => inside(node, statement) && !start.has(node))) {
            for (const node of start) allowed.add(node)
            break
          }
        }
      }
      for (const { node, message } of runs) {
        if (!allowed.has(node) && !(main?.init && inside(node, main.init))) context.report({ node, message })
      }
    },
  }
}, [{ type: "object" }])
