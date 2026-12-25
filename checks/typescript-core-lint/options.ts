import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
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
const fixtureRoot = realpathSync("fixtures/default")
const foreign = { tsconfigRootDir: fixtureRoot, foreignModules: ["src/runtime/foreign.ts"] }
const effect = { tsconfigRootDir: fixtureRoot, externalImports: { domain: [], runtime: ["effect/Schema"] } }
const entry = { file: "src/runtime/value.ts", exportName: "main" }
const cases: Array<[string, string, Record<string, unknown>]> = [
  ["unknown", "is unknown", { unknown: true }],
  ["effectRoots", "must be a list", { effectRoots: "src/runtime" }],
  ["effectRoots[0]", "must be a project-relative POSIX path with valid segments", { effectRoots: ["src/../runtime"] }],
  ["effectRoots[1]", "is a duplicate", { ...effect, effectRoots: ["src/runtime", "src/runtime"] }],
  ["effectRoots[1]", "overlaps effectRoots[0]", { ...effect, effectRoots: ["src/runtime", "src/runtime/inner"] }],
  ["effectRoots[0]", "must be in a declared layer or tool root", { effectRoots: ["src/adapter"] }],
  ["effectRoots[0]", "cannot be in a core layer", { effectRoots: ["src/domain"] }],
  ["effectRoots[0]", "requires effect or an effect subpath in externalImports.runtime", { effectRoots: ["src/runtime"] }],
  ["effectRoots[0]", "requires effect or an effect subpath in externalImports.runtime", {
    externalImports: { domain: [], runtime: ["@effect/platform-node"] }, effectRoots: ["src/runtime"],
  }],
  ["effectRoots[0]", "cannot contain a foreign module", { ...effect, ...foreign, effectRoots: ["src/runtime"] }],
  ["effectRoots[0]", "cannot contain a vocabulary module", {
    ...effect, effectRoots: ["src/runtime"], vocabularies: [{ ...vocabulary, module: entry.file }],
  }],
  ["effectRoots[0]", "cannot contain a definition", {
    ...effect, effectRoots: ["src/runtime"], definitions: [{ ...definition, file: entry.file }],
  }],
  ["effectRoots[0]", "must be an existing directory", { ...effect, effectRoots: ["src/runtime/missing"] }],
  ["effectRoots[0]", "must be an existing directory", { ...effect, effectRoots: [entry.file] }],
  ["entryPoints", "must be a list", { entryPoints: entry }],
  ["entryPoints[0]", "must have exactly file, exportName", { entryPoints: [{ ...entry, extra: true }] }],
  ["entryPoints[0]", "must have exactly file, exportName", { entryPoints: [{ file: entry.file }] }],
  ["entryPoints[0].file", "must be a project-relative POSIX path with valid segments", { entryPoints: [{ ...entry, file: "../main.ts" }] }],
  ["entryPoints[0].file", "must end in .ts", { entryPoints: [{ ...entry, file: "src/runtime/main.js" }] }],
  ["entryPoints[0].exportName", "must be an identifier", { entryPoints: [{ ...entry, exportName: "do-main" }] }],
  ["entryPoints[1].file", "is a duplicate", { ...effect, entryPoints: [entry, { ...entry, exportName: "other" }] }],
  ["entryPoints[0].file", "cannot be a test", { entryPoints: [{ ...entry, file: "test/values.ts" }] }],
  ["entryPoints[0].file", "must be in a declared layer or tool root", { entryPoints: [{ ...entry, file: "src/adapter/value.ts" }] }],
  ["entryPoints[0].file", "cannot be in a core layer", { entryPoints: [{ ...entry, file: "src/domain/values.ts" }] }],
  ["entryPoints[0].file", "cannot be a foreign module", {
    ...foreign, entryPoints: [{ ...entry, file: foreign.foreignModules[0] }],
  }],
  ["entryPoints[0].file", "cannot be a vocabulary module", {
    ...effect, entryPoints: [entry], vocabularies: [{ ...vocabulary, module: entry.file }],
  }],
  ["entryPoints[0].file", "must be an existing file", { ...effect, entryPoints: [{ ...entry, file: "src/runtime/missing.ts" }] }],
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
  ...["node:path", "path", "bun", "bun:test"].map((name): [string, string, Record<string, unknown>] =>
    ["externalImports.domain[0]", "cannot name a builtin in a core layer", { externalImports: { domain: [name], runtime: [] } }]),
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
  ["foreignModules", "must be a list", { foreignModules: "src/runtime/foreign.ts" }],
  ["foreignModules[1]", "is a duplicate", { ...foreign, foreignModules: ["src/runtime/foreign.ts", "src/runtime/foreign.ts"] }],
  ["foreignModules[0]", "must end in .ts", { ...foreign, foreignModules: ["src/runtime/foreign.js"] }],
  ["foreignModules[0]", "must end in .ts", { ...foreign, foreignModules: ["src/runtime"] }],
  ["foreignModules[0]", "must be a project-relative POSIX path with valid segments", { ...foreign, foreignModules: ["src/runtime/*.ts"] }],
  ["foreignModules[0]", "must be under sourceRoot", { ...foreign, foreignModules: ["test/values.ts"] }],
  ["foreignModules[0]", "must name a declared layer", { ...foreign, foreignModules: ["src/missing/foreign.ts"] }],
  ["foreignModules[0]", "cannot be in a core layer", { ...foreign, foreignModules: ["src/domain/values.ts"] }],
  ["foreignModules[0]", "cannot be a vocabulary module", { ...foreign, vocabularies: [{ ...vocabulary, module: "src/runtime/foreign.ts" }] }],
  ["foreignModules[0]", "must be an existing file", { ...foreign, foreignModules: ["src/runtime/missing.ts"] }],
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
const scratch = mkdtempSync(join(tmpdir(), "foreign-modules-"))
try {
  mkdirSync(join(scratch, "src/runtime/folder.ts"), { recursive: true })
  symlinkSync(join(fixtureRoot, "src/runtime/foreign.ts"), join(scratch, "src/runtime/link.ts"))
  symlinkSync(join(fixtureRoot, "src/runtime"), join(scratch, "src/linked"))
  symlinkSync(join(fixtureRoot, "src/runtime"), join(scratch, "src/runtime/link"))
  expectRefused("foreignModules[0]", "must be an existing file", {
    ...base, tsconfigRootDir: scratch, foreignModules: ["src/runtime/folder.ts"],
  })
  expectRefused("foreignModules[0]", "cannot pass through a symbolic link", {
    ...base, tsconfigRootDir: scratch, foreignModules: ["src/runtime/link.ts"],
  })
  expectRefused("foreignModules[0]", "cannot pass through a symbolic link", {
    ...base, tsconfigRootDir: scratch, layers: { ...base.layers, linked: [] },
    externalImports: { ...base.externalImports, linked: [] }, foreignModules: ["src/linked/foreign.ts"],
  })
  expectRefused("effectRoots[0]", "cannot pass through a symbolic link", {
    ...base, ...effect, tsconfigRootDir: scratch, effectRoots: ["src/runtime/link"],
  })
  expectRefused("entryPoints[0].file", "cannot pass through a symbolic link", {
    ...base, tsconfigRootDir: scratch, entryPoints: [{ ...entry, file: "src/runtime/link.ts" }],
  })
  expectRefused("entryPoints[0].file", "cannot pass through a symbolic link", {
    ...base, tsconfigRootDir: scratch, entryPoints: [{ ...entry, file: "src/runtime/link/value.ts" }],
  })
  expectRefused("entryPoints[0].file", "must be an existing file", {
    ...base, tsconfigRootDir: scratch, entryPoints: [{ ...entry, file: "src/runtime/folder.ts" }],
  })
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
assert.doesNotThrow(() => buildTypeScriptConfig(base))
assert.doesNotThrow(() => buildTypeScriptConfig({
  ...base, ...effect, toolRoots: ["tools"], effectRoots: ["src/runtime", "tools"],
  entryPoints: [entry, { ...entry, file: "tools/values.ts" }],
}))
assert.doesNotThrow(() => buildTypeScriptConfig({
  ...base, ...foreign, foreignModules: ["src/runtime/foreign.ts", "src/runtime/foreign-negative.ts"],
}))
assert.doesNotThrow(() => buildTypeScriptConfig({
  ...base,
  sourceRoot: "code/main",
  testRoot: "spec/examples",
  toolRoots: ["scripts/lint", "scripts/build"],
  externalImports: { domain: ["@scope/pkg/subpath", "pkg"], runtime: ["node:fs", "effect/Schema", "node:path", "path", "bun", "bun:test"] },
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
console.log(`${cases.length + required.length + 8} option refusals, 4 accepted configurations`)
