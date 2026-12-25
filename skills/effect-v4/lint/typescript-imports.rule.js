import { realpathSync } from "node:fs"
import { relative, sep } from "node:path"
import ts from "typescript"
import { builtinName, effectModule, importPlace, importProblem, packagePart } from "./typescript-import-policy.js"
import { typedRule } from "./typescript-interop.rules.js"

const projectPath = (root, file) => relative(root, file).split(sep).join("/")
const packageAt = (file) => {
  const parts = file.split(/[\\/]/u)
  const index = parts.lastIndexOf("node_modules")
  return index < 0 ? undefined : packagePart(parts.slice(index + 1).join("/"))
}

const ambientModule = (checker, usage, name) =>
  checker.getSymbolAtLocation(usage)?.declarations?.some(
    (declaration) => ts.isModuleDeclaration(declaration) && ts.isStringLiteral(declaration.name),
  ) || checker.getAmbientModules().some((module) => module.name === JSON.stringify(name))

const caches = new WeakMap()

export const resolveImport = (options, program, usage, name) => {
  const builtin = builtinName(name)
  if (builtin) return { kind: "external", name: builtin }

  const file = usage.getSourceFile()
  const compilerOptions = program.getCompilerOptions()
  let cache = caches.get(program)
  if (!cache) {
    const canonicalName = ts.sys.useCaseSensitiveFileNames ? (path) => path : (path) => path.toLowerCase()
    cache = ts.createModuleResolutionCache(program.getCurrentDirectory(), canonicalName, compilerOptions)
    caches.set(program, cache)
  }
  const mode = ts.getModeForUsageLocation(file, usage, compilerOptions)
  const result = ts.resolveModuleName(name, file.fileName, compilerOptions, ts.sys, cache, undefined, mode).resolvedModule
  if (!result) {
    return { kind: ambientModule(program.getTypeChecker(), usage, name) ? "external" : "unresolved", name }
  }
  const real = realpathSync(result.resolvedFileName)
  const packageName = packageAt(result.resolvedFileName) ?? packageAt(real)
  if (result.isExternalLibraryImport || packageName) {
    return { kind: "external", name, packageName: packageName ?? result.packageId?.name }
  }
  return { kind: "local", place: importPlace(options, projectPath(options.projectRoot, real)) }
}

export const importName = (node) => {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0].value.cooked
}

export const importsRule = (options) => typedRule((context, { program, tsNode }) => {
  const from = importPlace(options, projectPath(options.projectRoot, realpathSync(context.physicalFilename)))
  if (from.kind === "outside") return {
    Program(node) {
      context.report({ node, message: "File resolves outside the project. Place it inside the project." })
    },
  }
  if (from.kind === "unlayered") return {
    Program(node) {
      context.report({ node, message: "Source file is outside every declared layer. Place it in a declared layer." })
    },
  }
  const effectRestricted = from.kind !== "test" && !from.effectRoot
  const check = (node) => {
    if (!node) return
    const name = importName(node)
    if (effectRestricted && effectModule(name)) return
    const target = typeof name === "string"
      ? resolveImport(options, program, tsNode(node), name)
      : { kind: "computed" }
    const message = importProblem(options, from, target)
    if (message) context.report({ node, message })
  }
  return {
    ImportDeclaration: (node) => check(node.source),
    ExportNamedDeclaration: (node) => check(node.source),
    ExportAllDeclaration: (node) => check(node.source),
    ImportExpression: (node) => check(node.source),
    TSExternalModuleReference: (node) => check(node.expression),
    TSImportType(node) {
      const source = node.source ?? node.argument
      check(source?.type === "TSLiteralType" ? source.literal : source)
    },
  }
})
