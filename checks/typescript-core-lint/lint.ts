import { readFileSync, realpathSync } from "node:fs"
import { relative } from "node:path"
import { ESLint } from "eslint"

type Report = [string, string]
type Notice = [number, string]
const expected: {
  mustFail: Record<string, Report[]>
  clean: string[]
  notices: Record<string, Notice[]>
} = JSON.parse(readFileSync("expected.json", "utf8"))
const root = realpathSync("fixtures")
const problems: string[] = []
const listed = [...Object.keys(expected.mustFail), ...expected.clean]
const seen = new Set<string>()
for (const file of listed) {
  if (listed.filter((entry) => entry === file).length !== 1) problems.push(`listed twice: ${file}`)
}
for (const file of Object.keys(expected.notices)) {
  if (!Object.hasOwn(expected.mustFail, file)) problems.push(`notice outside must-fail fixture: ${file}`)
}
for (const project of ["default", "moved"]) {
  const eslint = new ESLint({ cwd: realpathSync(`fixtures/${project}`) })
  for (const result of await eslint.lintFiles(["**/*.ts"])) {
    const file = relative(root, realpathSync(result.filePath))
    if (seen.has(file)) problems.push(`fixture linted twice: ${file}`)
    seen.add(file)
    if (!listed.includes(file)) problems.push(`fixture not in expected.json: ${file}`)
    const remaining = result.messages.slice()
    for (const [rule, message] of expected.mustFail[file] ?? []) {
      const index = remaining.findIndex((m) =>
        m.ruleId === rule && m.message === message && m.severity === 2 && !m.fatal)
      if (index < 0) problems.push(`${file}: expected ${rule} "${message}" at severity 2`)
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
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
const reports = Object.values(expected.mustFail).reduce((total, list) => total + list.length, 0)
const notices = Object.values(expected.notices).reduce((total, list) => total + list.length, 0)
console.log(`${Object.keys(expected.mustFail).length} must-fail fixtures (${reports} expected reports, ${notices} expected notices), ${expected.clean.length} clean controls`)
