import { readFileSync, realpathSync, readdirSync } from "node:fs"
import { join, relative } from "node:path"
import { pathToFileURL } from "node:url"
import { ESLint } from "eslint"

// A second configuration needs its own process. With CI=true typescript-eslint
// gives a file's second parse in one process a program without type information
// from the project, and TypeScript 6.0.3 crashes on it.
if (process.argv.includes("--two-entries")) {
  const root = realpathSync(".")
  const { twoEntryConfig, twoEntryFiles } = await import(pathToFileURL(join(root, "eslint.config.js")).href)
  const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: twoEntryConfig })
  const results = await eslint.lintFiles(twoEntryFiles)
  const found = results.flatMap((result) => result.messages.map((message) =>
    `${relative(root, result.filePath)}: unexpected ${message.ruleId} with two entries: ${message.message} (line ${message.line})`))
  if (results.length !== 2) found.push(`two entries: linted ${results.length} files, expected 2`)
  for (const problem of found) console.error(problem)
  process.exit(found.length > 0 ? 1 : 0)
}

type Report = [string, string, number?]
type Notice = [number, string]
const expected: {
  mustFail: Record<string, Report[]>
  clean: string[]
  notices: Record<string, Notice[]>
} = JSON.parse(readFileSync("expected.json", "utf8"))
const mixed = process.argv.includes("--mixed")
const linked = process.argv.includes("--linked-architecture")
const root = realpathSync(mixed ? "." : "fixtures")
const problems: string[] = []
const listed = [...Object.keys(expected.mustFail), ...expected.clean]
  .filter((file) => !linked || file.startsWith("architecture/"))
const seen = new Set<string>()
for (const file of listed) {
  if (listed.filter((entry) => entry === file).length !== 1) problems.push(`listed twice: ${file}`)
}
for (const file of Object.keys(expected.notices)) {
  if (!Object.hasOwn(expected.mustFail, file)) problems.push(`notice outside must-fail fixture: ${file}`)
}
for (const [file, reports] of Object.entries(expected.mustFail)) {
  for (const [rule, message, line] of reports) {
    if ((mixed || ["rigor/imports", "rigor/named-values", "rigor/no-string-concatenation", "rigor/mutating-methods",
        "rigor/promise-chains", "rigor/forwarding-lambda", "rigor/test-modifiers", "eqeqeq", "no-eval"].includes(rule) ||
        message === "Use pipe to compose calls.") && line === undefined) {
      problems.push(`${file}: missing expected line for ${rule}`)
    }
  }
}
const projects = mixed ? [root] : linked ? [join(root, "linked-architecture")] : readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => join(root, entry.name))
for (const cwd of projects) {
  const eslint = new ESLint({ cwd })
  for (const result of await eslint.lintFiles(["**/*.ts"])) {
    const file = linked ? join("architecture", relative(cwd, result.filePath)) : relative(root, result.filePath)
    if (seen.has(file)) problems.push(`fixture linted twice: ${file}`)
    seen.add(file)
    if (!listed.includes(file)) problems.push(`fixture not in expected.json: ${file}`)
    const remaining = result.messages.slice()
    for (const [rule, message, line] of expected.mustFail[file] ?? []) {
      const index = remaining.findIndex((m) =>
        m.ruleId === rule && m.message === message && m.severity === 2 && !m.fatal &&
        (line === undefined || m.line === line))
      if (index < 0) problems.push(`${file}: expected ${rule} "${message}" at severity 2${line === undefined ? "" : ` (line ${line})`}`)
      else remaining.splice(index, 1)
    }
    for (const [line, message] of expected.notices[file] ?? []) {
      const index = remaining.findIndex((m) =>
        m.ruleId === null && m.line === line && m.message === message && m.severity === 1 && !m.fatal)
      if (index < 0) problems.push(`${file}: expected notice at line ${line}: ${message}`)
      else remaining.splice(index, 1)
    }
    for (const message of remaining) {
      problems.push(`${file}: unexpected ${message.ruleId}: ${message.message} (line ${message.line})`)
    }
  }
}
for (const file of listed) {
  if (!seen.has(file)) problems.push(`listed but not linted: ${file}`)
}
if (problems.length > 0) {
  for (const problem of problems) console.error(linked ? `linked ${problem}` : problem)
  process.exit(1)
}
if (linked) process.exit(0)
const reports = Object.values(expected.mustFail).reduce((total, list) => total + list.length, 0)
const notices = Object.values(expected.notices).reduce((total, list) => total + list.length, 0)
console.log(`${Object.keys(expected.mustFail).length} must-fail fixtures (${reports} expected reports, ${notices} expected notices), ${expected.clean.length} clean controls`)
