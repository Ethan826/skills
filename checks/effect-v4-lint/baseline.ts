// Run against the unchanged baseline reference config, before adding the rule.
// The expectation is independent of the implementation and lives with the case.
import { readFileSync, realpathSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { ESLint } from "eslint"
import { isDeepStrictEqual } from "node:util"

const args = process.argv.slice(2)
if (args.length !== 2 || !args[0] || !args[1]) {
  throw new Error("usage: baseline.ts BASELINE_RULES TAIL_CASE_DIRECTORY")
}
const folder = realpathSync(args[1])
const root = realpathSync(resolve(folder, "project"))
const { buildConfig } = await import(pathToFileURL(resolve(args[0])).href)
const expectationPath = resolve(folder, "expected.json")
const expected = JSON.parse(readFileSync(expectationPath, "utf8"))
const eslint = new ESLint({
  cwd: root,
  overrideConfigFile: true,
  overrideConfig: buildConfig({
    tsconfigRootDir: root,
    layers: { domain: [], features: ["domain"] },
    coreLayers: ["domain"],
  }),
  cache: false,
})
const [result] = await eslint.lintFiles(expected.scanned)
if (!result || result.messages.some(message => message.fatal)) {
  throw new Error("baseline probe did not lint the distinguishing source")
}
const recursion = result.messages.filter(message =>
  message.ruleId === "rigor/no-unbounded-recursion")
const actual = recursion.map(message => JSON.parse(message.message))
const wanted = expected.files[0].diagnostics
if (!isDeepStrictEqual(actual, wanted)) {
  console.error(JSON.stringify({
    assertion: "exact recursion diagnostic",
    file: expected.scanned[0],
    expected: wanted,
    actual,
  }))
  process.exitCode = 1
}
