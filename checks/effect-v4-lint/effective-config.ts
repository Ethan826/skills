// Usage: bun effective-config.ts <fixture project dir>
// Prints, as sorted JSON, the linter options and the SHA-256 of each rule's
// canonical setting that the fixture project's eslint.config.js gives one
// file per scope:
// core layers, a vocabulary module, non-core layers, the facade, tests,
// a second test glob and tools. checks/effect-v4-lint/effective-config.json
// holds this output for the v5.0.0 bundle (b04148e); the check compares the
// candidate's output with it, so buildConfig's effective config cannot change
// unnoticed. Every occurrence of the project's real path in a setting is
// replaced by "<project>" before hashing, so the output does not depend on
// where the check runs.
import { createHash } from "node:crypto"
import { realpathSync } from "node:fs"
import { resolve } from "node:path"
import { ESLint } from "eslint"

export const sampleFiles = [
  "src/domain/channels.ts",
  "src/domain/identity-clean.ts",
  "src/features/names-ok.ts",
  "src/format/kinds.ts",
  "src/runtime/node-ok.ts",
  "src/facade/import-runtime.ts",
  "test/relaxed.ts",
  "tools/fixtures-data/identity-exempt.ts",
  "tools/concat-clean.ts",
]

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value !== null && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .toSorted()
            .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])]),
        )
      : value

const projectPlaceholder = "<project>"

const withoutRoot = (root: string) => (value: unknown): unknown =>
  typeof value === "string"
    ? value.replaceAll(root, projectPlaceholder)
    : Array.isArray(value)
      ? value.map(withoutRoot(root))
      : value !== null && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value).map(([key, inner]) => [key, withoutRoot(root)(inner)]),
          )
        : value

const digest = (root: string) => (setting: unknown): string =>
  createHash("sha256").update(JSON.stringify(sortKeys(withoutRoot(root)(setting)))).digest("hex")

const digests = (root: string, rules: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(rules).map(([rule, setting]) => [rule, digest(root)(setting)]))

const project = process.argv[2]
if (project === undefined) {
  console.error("usage: bun effective-config.ts <fixture project dir>")
  process.exit(2)
}
const root = realpathSync(resolve(project))
const eslint = new ESLint({ cwd: root })
const configs = await Promise.all(
  sampleFiles.map(async (file) => {
    const config = await eslint.calculateConfigForFile(file)
    if (config === undefined) throw new Error(`no config for ${file}`)
    return [file, { linterOptions: config.linterOptions, rules: digests(root, config.rules ?? {}) }] as const
  }),
)
console.log(JSON.stringify(sortKeys(Object.fromEntries(configs)), null, 2))
