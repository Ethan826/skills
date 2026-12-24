import assert from "node:assert/strict"
import { buildTypeScriptConfig } from "./bundle/eslint.rules.js"

const base = {
  tsconfigRootDir: process.cwd(),
  layers: { domain: [], runtime: ["domain"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: [] },
  testImports: [],
}
const definition = { kind: "empty-string", file: "src/domain/text.ts", exportName: "empty" }
const vocabulary = { constant: "Channel", module: "src/domain/channels.ts", names: ["email"] }
const cases: Array<[string, string, Record<string, unknown>]> = [
  ["unknown", "is unknown", { unknown: true }],
  ["effectRoots", "is unknown", { effectRoots: [] }],
  ["tsconfigRootDir", "must be a string", { tsconfigRootDir: 1 }],
  ["tsconfigRootDir", "cannot be resolved", { tsconfigRootDir: "no-such-directory" }],
  ["sourceRoot", "must be a project-relative POSIX path with valid segments", { sourceRoot: "../src" }],
  ["sourceRoot", "must be a project-relative POSIX path with valid segments", { sourceRoot: "/src" }],
  ["testRoot", "must be a project-relative POSIX path with valid segments", { testRoot: "test/*" }],
  ["toolRoots[0]", "must be a project-relative POSIX path with valid segments", { toolRoots: ["tool\\bin"] }],
  ["toolRoots[0]", "must be a project-relative POSIX path with valid segments", { toolRoots: ["tool//bin"] }],
  ["toolRoots[0]", "overlaps sourceRoot", { toolRoots: ["src/tools"] }],
  ["testRoot", "overlaps sourceRoot", { testRoot: "src" }],
  ["toolRoots[1]", "overlaps toolRoots[0]", { toolRoots: ["tool", "tool/sub"] }],
  ["toolRoots[1]", "is a duplicate", { toolRoots: ["tool", "tool"] }],
  ["layers", "must be a record", { layers: [] }],
  ["layers", "must name at least one layer", { layers: {} }],
  ["layers.domain[0]", "must name a declared layer", { layers: { ...base.layers, domain: ["missing"] } }],
  ["layers.Bad", "is an invalid layer key", { layers: { ...base.layers, Bad: [] } }],
  ["layers.domain", "must be a list", { layers: { ...base.layers, domain: "runtime" } }],
  ["coreLayers", "must be a nonempty list", { coreLayers: [] }],
  ["coreLayers[1]", "is a duplicate", { coreLayers: ["domain", "domain"] }],
  ["coreLayers[0]", "must name a declared layer", { coreLayers: ["missing"] }],
  ["externalImports.extra", "is not a declared layer", { externalImports: { ...base.externalImports, extra: [] } }],
  ["externalImports.runtime", "is required", { externalImports: { domain: [] } }],
  ["externalImports.runtime[0]", "must be a module name", { externalImports: { domain: [], runtime: ["pkg/*"] } }],
  ["testImports[0]", "must be a module name", { testImports: ["@scope"] }],
  ["testImports[0]", "must name a Node builtin", { testImports: ["node:not-a-builtin"] }],
  ["testImports[0]", "must name a Node builtin", { testImports: ["node:node:test"] }],
  ["testImports[0]", "must be a module name", { testImports: ["pkg/"] }],
  ["testImports[1]", "is a duplicate", { testImports: ["pkg", "pkg"] }],
  ["externalImports.domain[1]", "is a duplicate", { externalImports: { domain: ["pkg", "pkg"], runtime: [] } }],
  ["externalImports.domain[0]", "cannot name effect in a core layer", { externalImports: { domain: ["effect"], runtime: [] } }],
  ["externalImports.domain[0]", "cannot name effect in a core layer", { externalImports: { domain: ["effect/Schema"], runtime: [] } }],
  ["identities", "is unknown", { identities: [] }],
  ["definitions", "must be a list", { definitions: {} }],
  ["definitions[0]", "must have exactly kind, file, exportName", { definitions: [{ kind: "empty-string", file: "src/id.ts" }] }],
  ["definitions[0]", "must have exactly kind, file, exportName", { definitions: [{ ...definition, extra: true }] }],
  ["definitions[0]", "must have exactly kind, file, exportName", { definitions: [null] }],
  ["definitions[0].kind", "is invalid", { definitions: [{ ...definition, kind: "zero" }] }],
  ["definitions[0].file", "must end in .ts", { definitions: [{ ...definition, file: "src/id.js" }] }],
  ["definitions[0].file", "must be a project-relative POSIX path with valid segments", { definitions: [{ ...definition, file: "../list.ts" }] }],
  ["definitions[0].exportName", "must be an identifier", { definitions: [{ ...definition, exportName: "empty-string" }] }],
  ["definitions[1].kind", "is a duplicate", { definitions: [definition, { ...definition, file: "src/other.ts" }] }],
  ["definitions[1].kind", "is a duplicate", { definitions: [{ ...definition, kind: "head" }, { ...definition, kind: "head", exportName: "first" }] }],
  ["definitions[1].kind", "is a duplicate", { definitions: [{ ...definition, kind: "is-empty" }, { ...definition, kind: "is-empty", exportName: "vacant" }] }],
  ["vocabularies[0].constant", "must be an identifier", { vocabularies: [{ ...vocabulary, constant: "bad-name" }] }],
  ["vocabularies[0].module", "must be a project-relative POSIX path with valid segments", { vocabularies: [{ ...vocabulary, module: "src/../domain.ts" }] }],
  ["vocabularies[0].names", "must be a nonempty list", { vocabularies: [{ ...vocabulary, names: [] }] }],
  ["vocabularies[0].names[0]", "must be a string", { vocabularies: [{ ...vocabulary, names: [1] }] }],
  ["vocabularies[0].names[1]", "is a duplicate", { vocabularies: [{ ...vocabulary, names: ["email", "email"] }] }],
  ["vocabularies[1].constant", "is a duplicate", { vocabularies: [vocabulary, { ...vocabulary, module: "src/other.ts" }] }],
  ["boundedRecursions", "invalid-bounded-recursions", { boundedRecursions: [{}] }],
  ["project", "must be a nonempty list", { project: [] }],
  ["project[0]", "must be a relative path ending in .json", { project: ["/tsconfig.json"] }],
  ["project[0]", "must be a relative path ending in .json", { project: ["tsconfig.ts"] }],
]
const expectRefused = (path: string, reason: string, options: unknown) => {
  const message = `buildTypeScriptConfig: ${path} ${reason}`
  assert.throws(() => buildTypeScriptConfig(options), (error) =>
    error instanceof TypeError && error.message === message,
  `expected refusal for ${path}: ${message} (${JSON.stringify(options)})`)
}
for (const [path, reason, overrides] of cases) expectRefused(path, reason, { ...base, ...overrides })
const required = [
  ["tsconfigRootDir", "is required"],
  ["layers", "is required"],
  ["coreLayers", "is required"],
  ["externalImports", "is required"],
  ["testImports", "is required"],
]
for (const [key, reason] of required) {
  const missing: Record<string, unknown> = { ...base }
  delete missing[key]
  expectRefused(key, reason, missing)
}
expectRefused("options", "must be a record", null)
assert.doesNotThrow(() => buildTypeScriptConfig(base))
assert.doesNotThrow(() => buildTypeScriptConfig({
  ...base,
  sourceRoot: "code/main",
  testRoot: "spec/examples",
  toolRoots: ["scripts/lint", "scripts/build"],
  externalImports: { domain: ["@scope/pkg/subpath", "pkg"], runtime: ["node:fs", "effect/Schema"] },
  testImports: ["node:fs/promises", "@scope/pkg", "node:test"],
  definitions: [
    definition,
    { ...definition, kind: "empty-readonly-array", exportName: "emptyArray" },
    { ...definition, kind: "head", exportName: "head" },
    { ...definition, kind: "is-empty", exportName: "isEmpty" },
  ],
  vocabularies: [vocabulary],
  project: ["./tsconfig.json"],
}))
console.log(`${cases.length + required.length + 1} option refusals, 2 accepted configurations`)
