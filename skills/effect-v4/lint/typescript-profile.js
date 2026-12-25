import { lstatSync, realpathSync } from "node:fs"
import { isBuiltin } from "node:module"
import { join, posix, win32 } from "node:path"
import { defineConfig } from "eslint/config"
import { requireApprovals, exactKeys, record } from "./recursion.validation.js"
import { effectConcatMessage, concatRuleFor } from "./concat.rule.js"
import { valueRule } from "./typescript-values.rule.js"
import { mutationRule, promiseChainRule, forwardingRule, testModifierRule } from "./typescript-interop.rules.js"
import { effectImportRule, programRunRule } from "./typescript-runtime.rules.js"
import { builtinName, effectModule } from "./typescript-import-policy.js"
import { importsRule } from "./typescript-imports.rule.js"
import {
  loops, failures, parsing, noRestrictedSyntax, bareNamesExcept, nameRegExp,
  typescriptBlock, sourceBlock, relaxedTestRules, message,
  effectFailures, schemaMembers, getOrThrowMembers, literalSchemas, throwingSchemaImports,
} from "./typescript-common.rules.js"

const refuse = (path, reason) => {
  throw new TypeError(`buildTypeScriptConfig: ${path} ${reason}`)
}

const required = ["tsconfigRootDir", "layers", "coreLayers", "externalImports", "testImports"]
const defaults = {
  sourceRoot: "src",
  testRoot: "test",
  toolRoots: [],
  definitions: [],
  vocabularies: [],
  foreignModules: [],
  effectRoots: [],
  entryPoints: [],
  boundedRecursions: [],
  project: ["./tsconfig.json"],
}

const isRecord = (value) => record(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value))
const requireRecord = (path, value) => {
  if (!isRecord(value)) refuse(path, "must be a record")
}

const list = (path, value, check, { nonempty = false, distinct = false } = {}) => {
  if (!Array.isArray(value) || (nonempty && value.length === 0)) {
    refuse(path, nonempty ? "must be a nonempty list" : "must be a list")
  }
  const seen = new Set()
  for (const [index, item] of value.entries()) {
    check(`${path}[${index}]`, item)
    if (distinct && seen.has(item)) refuse(`${path}[${index}]`, "is a duplicate")
    seen.add(item)
  }
}

const matching = (path, value, pattern, description) => {
  if (typeof value !== "string" || !pattern.test(value)) refuse(path, description)
}

const root = (path, value) => {
  if (typeof value !== "string" || !value.split("/").every(
    (segment) => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(segment),
  )) refuse(path, "must be a project-relative POSIX path with valid segments")
}

const tsFile = (path, value) => {
  root(path, value)
  if (!value.endsWith(".ts")) refuse(path, "must end in .ts")
}

const identifier = (path, value) =>
  matching(path, value, /^[A-Za-z_$][A-Za-z0-9_$]*$/, "must be an identifier")

const packageName = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/
const moduleName = (path, value) => {
  if (typeof value !== "string" || value.includes("*")) refuse(path, "must be a module name")
  if (value.startsWith("node:")) {
    if (value.slice(5).startsWith("node:") || !isBuiltin(value)) refuse(path, "must name a Node builtin")
    return
  }
  if (/^bun:[a-z][a-z0-9-]*$/u.test(value)) return
  const parts = value.split("/")
  const name = parts.splice(0, value.startsWith("@") ? 2 : 1).join("/")
  if (!packageName.test(name) || parts.some((part) =>
    part === "" || part === "." || part === ".." || /[\\\s\u0000-\u001f]/u.test(part))) {
    refuse(path, "must be a module name")
  }
}

const shape = (path, value, keys) => {
  if (!isRecord(value) || !exactKeys(value, keys)) refuse(path, `must have exactly ${keys.join(", ")}`)
}

const within = (path, directory) => path.startsWith(directory + "/")

const existingPath = (projectRoot, path, value, kind) => {
  const missing = `must be an existing ${kind}`
  let absolute = projectRoot
  let stat
  for (const segment of value.split("/")) {
    absolute = join(absolute, segment)
    try {
      stat = lstatSync(absolute)
    } catch {
      refuse(path, missing)
    }
    if (stat.isSymbolicLink()) refuse(path, "cannot pass through a symbolic link")
  }
  if (kind === "file" ? !stat.isFile() : !stat.isDirectory()) refuse(path, missing)
}

const validate = (input) => {
  requireRecord("options", input)
  for (const key of Reflect.ownKeys(input)) {
    if (!required.includes(key) && !Object.hasOwn(defaults, key)) refuse(String(key), "is unknown")
  }
  for (const key of required) {
    if (!Object.hasOwn(input, key)) refuse(key, "is required")
  }
  const options = { ...defaults, ...input }
  const {
    tsconfigRootDir, sourceRoot, testRoot, toolRoots, layers, coreLayers,
    externalImports, testImports, definitions, vocabularies, boundedRecursions, project, foreignModules,
    effectRoots, entryPoints,
  } = options
  if (typeof tsconfigRootDir !== "string") refuse("tsconfigRootDir", "must be a string")
  let projectRoot
  try {
    projectRoot = realpathSync(tsconfigRootDir)
  } catch {
    refuse("tsconfigRootDir", "cannot be resolved")
  }
  root("sourceRoot", sourceRoot)
  root("testRoot", testRoot)
  list("toolRoots", toolRoots, root, { distinct: true })
  const roots = [["sourceRoot", sourceRoot], ["testRoot", testRoot],
    ...toolRoots.map((value, index) => [`toolRoots[${index}]`, value])]
  for (const [index, [path, value]] of roots.entries()) {
    for (const [otherPath, other] of roots.slice(0, index)) {
      if (value === other || value.startsWith(other + "/") || other.startsWith(value + "/")) {
        refuse(path, `overlaps ${otherPath}`)
      }
    }
  }

  requireRecord("layers", layers)
  const layerNames = Reflect.ownKeys(layers)
  if (layerNames.length === 0) refuse("layers", "must name at least one layer")
  for (const name of layerNames) {
    matching(`layers.${String(name)}`, name, /^[a-z][a-z0-9-]*$/, "is an invalid layer key")
  }
  const declared = (path, name) => {
    if (!layerNames.includes(name)) refuse(path, "must name a declared layer")
  }
  for (const name of layerNames) list(`layers.${name}`, layers[name], declared)
  list("coreLayers", coreLayers, declared, { nonempty: true, distinct: true })
  requireRecord("externalImports", externalImports)
  for (const name of Reflect.ownKeys(externalImports)) {
    if (!layerNames.includes(name)) refuse(`externalImports.${String(name)}`, "is not a declared layer")
  }
  for (const name of layerNames) {
    const path = `externalImports.${name}`
    if (!Object.hasOwn(externalImports, name)) refuse(path, "is required")
    list(path, externalImports[name], (itemPath, value) => {
      moduleName(itemPath, value)
      if (coreLayers.includes(name) && (value === "effect" || value.startsWith("effect/"))) {
        refuse(itemPath, "cannot name effect in a core layer")
      }
      if (coreLayers.includes(name) && builtinName(value)) {
        refuse(itemPath, "cannot name a builtin in a core layer")
      }
    }, { distinct: true })
  }
  list("testImports", testImports, moduleName, { distinct: true })

  const kinds = new Set()
  list("definitions", definitions, (path, entry) => {
    shape(path, entry, ["kind", "file", "exportName"])
    if (!["empty-string", "empty-readonly-array", "head", "is-empty"].includes(entry.kind)) refuse(path + ".kind", "is invalid")
    if (kinds.has(entry.kind)) refuse(path + ".kind", "is a duplicate")
    kinds.add(entry.kind)
    tsFile(path + ".file", entry.file)
    identifier(path + ".exportName", entry.exportName)
  })
  const constants = new Set()
  list("vocabularies", vocabularies, (path, entry) => {
    shape(path, entry, ["constant", "module", "names"])
    identifier(path + ".constant", entry.constant)
    if (constants.has(entry.constant)) refuse(path + ".constant", "is a duplicate")
    constants.add(entry.constant)
    tsFile(path + ".module", entry.module)
    list(path + ".names", entry.names, (itemPath, value) => {
      if (typeof value !== "string") refuse(itemPath, "must be a string")
    }, { nonempty: true, distinct: true })
  })
  list("foreignModules", foreignModules, (path, file) => {
    tsFile(path, file)
    if (!file.startsWith(sourceRoot + "/")) refuse(path, "must be under sourceRoot")
    const [layer, ...rest] = file.slice(sourceRoot.length + 1).split("/")
    declared(path, layer)
    if (rest.length === 0) refuse(path, "must be inside a layer")
    if (coreLayers.includes(layer)) refuse(path, "cannot be in a core layer")
    if (vocabularies.some((entry) => entry.module === file)) refuse(path, "cannot be a vocabulary module")
    existingPath(projectRoot, path, file, "file")
  }, { distinct: true })
  const outerLayer = (path, value, directory) => {
    if (toolRoots.some((tool) => within(value, tool) || (directory && value === tool))) return
    const layer = layerNames.find((name) => {
      const layerRoot = `${sourceRoot}/${name}`
      return within(value, layerRoot) || (directory && value === layerRoot)
    })
    if (!layer) refuse(path, "must be in a declared layer or tool root")
    if (coreLayers.includes(layer)) refuse(path, "cannot be in a core layer")
    return layer
  }
  const processedRoots = []
  list("effectRoots", effectRoots, (path, directory) => {
    root(path, directory)
    for (const [index, other] of processedRoots.entries()) {
      if (directory === other) refuse(path, "is a duplicate")
      if (within(directory, other) || within(other, directory)) refuse(path, `overlaps effectRoots[${index}]`)
    }
    const layer = outerLayer(path, directory, true)
    if (layer && !externalImports[layer].some((name) => effectModule(name) && !name.startsWith("@effect/"))) {
      refuse(path, `requires effect or an effect subpath in externalImports.${layer}`)
    }
    const contains = (file) => file === directory || within(file, directory)
    if (foreignModules.some(contains)) refuse(path, "cannot contain a foreign module")
    if (vocabularies.some((entry) => contains(entry.module))) refuse(path, "cannot contain a vocabulary module")
    if (definitions.some((entry) => contains(entry.file))) refuse(path, "cannot contain a definition")
    existingPath(projectRoot, path, directory, "directory")
    processedRoots.push(directory)
  })
  const entryFiles = new Set()
  list("entryPoints", entryPoints, (path, entry) => {
    shape(path, entry, ["file", "exportName"])
    const filePath = path + ".file"
    const { file, exportName } = entry
    tsFile(filePath, file)
    identifier(path + ".exportName", exportName)
    if (entryFiles.has(file)) refuse(filePath, "is a duplicate")
    if (within(file, testRoot)) refuse(filePath, "cannot be a test")
    outerLayer(filePath, file, false)
    if (foreignModules.includes(file)) refuse(filePath, "cannot be a foreign module")
    if (vocabularies.some((entry) => entry.module === file)) refuse(filePath, "cannot be a vocabulary module")
    existingPath(projectRoot, filePath, file, "file")
    entryFiles.add(file)
  })
  try {
    requireApprovals(boundedRecursions)
  } catch (error) {
    refuse("boundedRecursions", error.message)
  }
  list("project", project, (path, value) => {
    if (typeof value !== "string" || !value.endsWith(".json") ||
        posix.isAbsolute(value) || win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) {
      refuse(path, "must be a relative path ending in .json")
    }
  }, { nonempty: true })
  return { ...options, projectRoot, layerNames }
}

export const buildTypeScriptConfig = (input) => {
  const options = validate(input)
  const {
    projectRoot, project, sourceRoot, testRoot, externalImports,
    boundedRecursions, vocabularies, definitions, foreignModules, testImports, effectRoots, entryPoints,
  } = options
  const testExternalNames = new Set([...testImports, ...Object.values(externalImports).flat()]
    .map((name) => builtinName(name) ?? name))
  const testGroups = [failures("typescript"), parsing("typescript")]
  const composition = [
    message("CallExpression > CallExpression.callee", "Use pipe to compose calls."),
  ]
  const baseGroups = [loops("typescript"), ...testGroups, composition]
  const named = (module) => nameRegExp([module])
  const effectGroups = [
    loops("typescript"), ...testGroups, effectFailures, schemaMembers(named), getOrThrowMembers(["Option", "Result"]),
    message("MemberExpression[object.name='Effect'][property.name='promise']", "Use Effect.tryPromise, not Effect.promise."),
    literalSchemas(named),
  ]
  const foreignGroups = [loops("typescript"), failures("typescript").filter((rule) => rule.selector !== "TryStatement"), composition]
  const emptyString = definitions.find((entry) => entry.kind === "empty-string")
  const concat = concatRuleFor(
    emptyString
      ? `Join strings with a template literal, or join using ${emptyString.exportName} from ${emptyString.file}.`
      : "Join strings with a template literal, or join using an empty string declared in definitions.",
    effectConcatMessage,
  )
  const valueRules = {
    "rigor/named-values": ["error", { projectRoot, testRoot, definitions }],
    "rigor/no-string-concatenation": "error",
  }
  const sharedRules = {
    "no-eval": "error",
    eqeqeq: ["error", "always", { null: "ignore" }],
    "rigor/test-modifiers": ["error", { testImports }],
  }
  const sourceRules = {
    ...sharedRules,
    "rigor/mutating-methods": "error",
    "rigor/promise-chains": "error",
    "rigor/forwarding-lambda": "error",
  }
  const bareNames = bareNamesExcept(vocabularies)
  const modules = [...new Set(vocabularies.map((v) => v.module))]
  const filesUnder = (directory) => `${directory}/**/*.ts`
  const testFiles = filesUnder(testRoot)
  const effectFiles = effectRoots.map(filesUnder)
  return defineConfig([
    { ignores: ["node_modules/**", "dist/**"] },
    typescriptBlock(projectRoot, project, undefined, {
      "named-values": valueRule,
      "no-string-concatenation": concat,
      "mutating-methods": mutationRule,
      "promise-chains": promiseChainRule,
      "forwarding-lambda": forwardingRule,
      "test-modifiers": testModifierRule,
      "effect-imports": effectImportRule,
      imports: importsRule({ ...options, testExternalNames }),
      "program-runs": programRunRule,
    }),
    { files: ["**/*.ts"], rules: { "rigor/imports": "error" } },
    sourceBlock(projectRoot, sourceRoot, boundedRecursions),
    {
      files: ["**/*.ts"],
      ignores: [`${testRoot}/**/*.ts`, ...modules, ...foreignModules],
      rules: { ...valueRules, ...sourceRules, "no-restricted-syntax": noRestrictedSyntax(...baseGroups, bareNames(null)) },
    },
    ...foreignModules.map((file) => ({
      files: [file],
      rules: {
        ...valueRules,
        ...sourceRules,
        "rigor/promise-chains": "off",
        "no-restricted-syntax": noRestrictedSyntax(...foreignGroups, bareNames(null)),
      },
    })),
    {
      files: [`${testRoot}/**/*.ts`],
      rules: relaxedTestRules,
    },
    {
      files: [`${testRoot}/**/*.ts`],
      ignores: modules,
      rules: { ...valueRules, ...sharedRules, "no-restricted-syntax": noRestrictedSyntax(...testGroups, bareNames(null)) },
    },
    ...modules.map((module) => ({
      files: [module],
      rules: {
        ...valueRules,
        ...(module.startsWith(testRoot + "/") ? sharedRules : sourceRules),
        "no-restricted-syntax": noRestrictedSyntax(
          ...(module.startsWith(testRoot + "/") ? testGroups : baseGroups),
          bareNames(module),
        ),
      },
    })),
    {
      files: ["**/*.ts"],
      ignores: [testFiles, ...effectFiles],
      rules: { "rigor/effect-imports": "error" },
    },
    {
      files: ["**/*.ts"],
      ignores: [testFiles],
      rules: { "rigor/program-runs": ["error", {}] },
    },
    ...foreignModules.map((file) => ({
      files: [file],
      rules: { "rigor/program-runs": ["error", { foreign: true }] },
    })),
    ...effectRoots.map((directory) => ({
      files: [filesUnder(directory)],
      rules: {
        "no-restricted-imports": ["error", { paths: [throwingSchemaImports] }],
        "rigor/named-values": ["error", { projectRoot, testRoot, definitions, effect: true }],
        "rigor/no-string-concatenation": ["error", "effect"],
        "no-restricted-syntax": noRestrictedSyntax(...effectGroups, bareNames(null)),
      },
    })),
    ...entryPoints.map(({ file, exportName }) => ({
      files: [file],
      rules: {
        "rigor/program-runs": ["error", { exportName }],
        "functional/immutable-data": ["error", { ignoreClasses: "fieldsOnly", ignoreAccessorPattern: ["process.exitCode"] }],
      },
    })),
  ])
}
