// Revert each planted graph defect in a separate scratch project. The
// independent oracle is the exact empty residual recursion diagnostic list.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { readJson } from "./bundle/bundle.verify.js"

const work = fileURLToPath(new URL(".", import.meta.url))
const projects = join(work, "projects")
const census = readJson(join(projects, "cases.json")) as {
  case: string; expectFile: string; sourceRoot?: string; minFiles?: number;
  exit: number;
}[]
const reversions = readJson(join(work, "reversions.json")) as
  Record<string, [string, string][]>
const repaired = join(work, "reversions")
mkdirSync(repaired)
const known = "src/domain/known.ts"

const oracle = (name: string) => readJson(join(projects, name, "expected.json"))
const admissionCases = new Set(["tagged-unapproved", "partial-approval",
  "caller-dependent", "orphan-record"])
const diagnosticFiles = (name: string): string[] =>
  admissionCases.has(name) ? [] :
  oracle(name).files.filter((file: {
    diagnostics: { category: string }[]
  }) => file.diagnostics.some(diagnostic =>
    ["unapproved-scc", "unresolved-supported-target"]
      .includes(diagnostic.category)))
    .map((file: { file: string }) => file.file)

const graphCases = census.filter(entry => diagnosticFiles(entry.case).length)
deepStrictEqual(Object.keys(reversions).sort(),
  graphCases.map(entry => entry.case).sort(),
  "reversion case inventory")

const repairSource = (name: string, project: string, file: string) => {
  const edits = reversions[name]
  const path = join(project, file)
  let source = readFileSync(path, "utf8")
  for (const edit of edits) {
    strictEqual(Array.isArray(edit) && edit.length === 2 &&
      edit.every(value => typeof value === "string") &&
      edit[0].length > 0 && edit[0] !== edit[1], true, "malformed reversion")
    strictEqual(source.split(edit[0]).length, 2,
      `${name}/${file}: reversion must change one exact occurrence`)
    source = source.replace(edit[0], edit[1])
  }
  writeFileSync(path, source)
}

const repairGraph = (name: string, project: string) => {
  const edits = reversions[name]
  strictEqual(Array.isArray(edits) && edits.length > 0, true,
    "missing reversion edit")
  for (const file of diagnosticFiles(name)) {
    repairSource(name, project, file)
  }
}

const replaceConfig = new Set(["rule-off", "rule-warn", "inline-config",
  "no-types", "ignored", "invalid-config-root"])
const nestedConfig = new Set(["nested-rule-off", "nested-approval"])
const configCycles = new Set(["rule-off", "rule-warn", "inline-config",
  "no-types", "ignored", "nested-rule-off", "nested-approval"])
const scopeCases = new Set(["scan-floor", "missing-member", "empty-root",
  "parse-failure", "tsconfig-excluded", "source-bom", "invalid-utf8",
  "source-symlink", ...replaceConfig, ...nestedConfig])
const covered = new Set([...Object.keys(reversions), ...scopeCases,
  ...admissionCases])
deepStrictEqual([...covered].sort(),
  census.filter(entry => entry.exit !== 0).map(entry => entry.case).sort(),
  "all failed project reversions covered")

const cleanProject = join(projects, "clean", "project")
const repairScope = (name: string, project: string) => {
  if (replaceConfig.has(name)) {
    cpSync(join(cleanProject, "eslint.config.js"),
      join(project, "eslint.config.js"))
  }
  if (nestedConfig.has(name)) {
    rmSync(join(project, "src/domain/eslint.config.js"))
  }
  if (name === "tsconfig-excluded") {
    cpSync(join(cleanProject, "tsconfig.json"), join(project, "tsconfig.json"))
  }
  if (name === "parse-failure" || name === "empty-root") {
    writeFileSync(join(project, known), "export const value = 0\n")
  }
  // Byte and symlink defects are planted by recursion-cases.ts during its
  // isolated run. This independent copy contains the original regular UTF-8
  // file and no symlink. Floor and member obligations are repaired in argv.
}

const expectedResidual = oracle("scope-nondefault").files[0].diagnostics

type ReversionCase = (typeof census)[number]
const prepareReversion = (entry: ReversionCase) => {
  const directory = join(repaired, entry.case)
  cpSync(join(projects, entry.case), directory, { recursive: true })
  const project = join(directory, "project")
  if (entry.case === "tagged-unapproved" ||
      entry.case === "partial-approval") {
    cpSync(join(projects, "approved-countdown"), directory, { recursive: true })
  } else if (entry.case === "caller-dependent") {
    writeFileSync(join(project, known),
      "export const walk = (n: number): number => n\n")
  } else if (entry.case === "orphan-record") {
    cpSync(join(cleanProject, "eslint.config.js"),
      join(project, "eslint.config.js"))
    cpSync(join(projects, "clean", "approvals.json"),
      join(directory, "approvals.json"))
  } else if (reversions[entry.case]) repairGraph(entry.case, project)
  else repairScope(entry.case, project)
  return directory
}

const runReversion = (entry: ReversionCase, directory: string) => {
  const project = join(directory, "project")
  const member = entry.case === "missing-member" ? known : entry.expectFile
  const minimum = entry.case === "scan-floor" ? 1 : entry.minFiles ?? 1
  const result = spawnSync("bun", [join(work, "bundle", "recursion.audit.js"),
    "--root", project, "--source-root", entry.sourceRoot ?? "src",
    "--approvals", join(directory, "approvals.json"), "--min-files",
    String(minimum), "--expect-file", member], {
    encoding: "utf8", timeout: 120_000, maxBuffer: 32 * 1024 * 1024,
  })
  strictEqual(result.error?.code === "ETIMEDOUT", false, "reversion timeout")
  if (result.error) throw result.error
  strictEqual(result.signal, null, `${entry.case}: reversion signal`)
  return result
}

const assertReversion = (entry: ReversionCase,
  result: ReturnType<typeof runReversion>) => {
  const report = JSON.parse(result.stdout)
  const residual = configCycles.has(entry.case) ? expectedResidual : []
  deepStrictEqual(report.findings, [], `${entry.case}: reversion findings`)
  deepStrictEqual(report.files.flatMap((file: { diagnostics: unknown[] }) =>
    file.diagnostics), residual, `${entry.case}: exact residual diagnostics`)
  strictEqual(report.approvalCount,
    entry.case === "tagged-unapproved" || entry.case === "partial-approval"
      ? 1 : 0, `${entry.case}: exact residual approval count`)
  strictEqual(result.status, residual.length ? 1 : 0,
    `${entry.case}: reversion exit`)
}

let count = 0
for (const entry of census) {
  if (!covered.has(entry.case)) continue
  const directory = prepareReversion(entry)
  assertReversion(entry, runReversion(entry, directory))
  count++
}
console.log(`${count} recursion case reversions`)
