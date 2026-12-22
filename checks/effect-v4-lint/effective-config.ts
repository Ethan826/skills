// Usage: bun effective-config.ts <fixture project dir>
// Prints, as sorted JSON, the linter options and the SHA-256 of each rule's
// canonical setting that the fixture project's eslint.config.js gives one
// file per scope:
// core layers, a vocabulary module, non-core layers, the facade, tests,
// a second test glob and tools. checks/effect-v4-lint/effective-config.json
// holds this output for the v5.0.0 bundle (b04148e); the check compares the
// candidate's output with it, so buildConfig's effective config cannot change
// unnoticed.
import { createHash } from "node:crypto"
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

const digest = (setting: unknown): string =>
  createHash("sha256").update(JSON.stringify(sortKeys(setting))).digest("hex")

const digests = (rules: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(rules).map(([rule, setting]) => [rule, digest(setting)]))

const project = process.argv[2]
if (project === undefined) {
  console.error("usage: bun effective-config.ts <fixture project dir>")
  process.exit(2)
}
const eslint = new ESLint({ cwd: resolve(project) })
const configs = await Promise.all(
  sampleFiles.map(async (file) => {
    const config = await eslint.calculateConfigForFile(file)
    if (config === undefined) throw new Error(`no config for ${file}`)
    return [file, { linterOptions: config.linterOptions, rules: digests(config.rules ?? {}) }] as const
  }),
)
console.log(JSON.stringify(sortKeys(Object.fromEntries(configs)), null, 2))
