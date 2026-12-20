// Census and structural assertions for the isolated recursion projects.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { realpathSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  caseInventory, expectedFor, prepare, readJson,
} from "./recursion-case-inputs"
import type {
  Case, Expected, OtherReport,
} from "./recursion-case-inputs"

type Graph = {
  nodeCount: number
  edgeCount: number
  cycleCount: number
  diagnostics: unknown[]
  limits: { kind: string; reason: string }[]
}
type Report = {
  schemaVersion: number
  ruleId: string
  findings: unknown[]
  scanned: string[]
  unscanned: string[]
  files: Graph[]
  outcome: string
  approved?: unknown[]
  approvalCount?: number
  lintReports: {
    file: string
    messages: (Omit<OtherReport, "file"> & { fatal?: boolean })[]
  }[]
}

const resultStatus = (run: ReturnType<typeof spawnSync>, name: string) => {
  strictEqual(run.error?.code === "ETIMEDOUT", false, `${name}: timeout`)
  if (run.error) throw run.error
  strictEqual(run.signal, null, `${name}: signal ${run.signal}`)
  strictEqual(typeof run.status, "number", `${name}: no exit status`)
  return run.status
}

const root = realpathSync(fileURLToPath(new URL(".", import.meta.url)))
const projects = join(root, "projects")
const selected = process.argv.slice(2)
const listed = caseInventory(projects, selected)

const runAudit = (entry: Case, directory: string) => {
  const project = join(directory, "project")
  prepare(entry, project)
  const run = spawnSync("bun", [join(root, "bundle", "recursion.audit.js"),
    "--root", project, "--source-root", entry.sourceRoot ?? "src",
    "--approvals", join(directory, "approvals.json"), "--min-files",
    String(entry.minFiles ?? 1),
    "--expect-file", entry.expectFile], {
    encoding: "utf8", timeout: 120_000, maxBuffer: 32 * 1024 * 1024,
  })
  return { status: resultStatus(run, entry.case),
    report: JSON.parse(run.stdout) as Report,
    output: run.stdout + run.stderr }
}

const assertReport = (name: string, expected: Expected,
  { status, report, output }: ReturnType<typeof runAudit>) => {
  strictEqual(report.schemaVersion, 1, `${name}: schema version`)
  strictEqual(report.ruleId, "rigor/no-unbounded-recursion", `${name}: rule`)
  deepStrictEqual(report.findings, expected.findings ?? [],
    `${name}: findings`)
  deepStrictEqual(report.scanned, expected.scanned, `${name}: scanned`)
  deepStrictEqual(report.unscanned, expected.unscanned, `${name}: unscanned`)
  if (expected.exit !== 2) {
    strictEqual(status === 0 || status === 1, true,
      `${name}: tool or configuration failure`)
  }
  deepStrictEqual(report.files, expected.files, `${name}: exact graph`)
  deepStrictEqual(report.approved, expected.approved ?? [],
    `${name}: approved components`)
  strictEqual(report.approvalCount, expected.approved?.length ?? 0,
    `${name}: approval count`)
  strictEqual(status, expected.exit, `${name}: audit exit (${output})`)
  strictEqual(report.outcome, ["pass", "fail", "invalid"][expected.exit],
    `${name}: outcome`)
}

const orderReports = (left: OtherReport, right: OtherReport) =>
  left.file.localeCompare(right.file) || left.line - right.line ||
  left.column - right.column ||
  (left.ruleId ?? "").localeCompare(right.ruleId ?? "") ||
  left.message.localeCompare(right.message)

const assertOtherReports = (name: string, expected: Expected,
  report: Report) => {
  const other = report.lintReports.flatMap(result =>
    result.messages.filter(message =>
      message.ruleId !== report.ruleId && !message.fatal).map(message => ({
      file: result.file, ruleId: message.ruleId, severity: message.severity,
      line: message.line, column: message.column, message: message.message,
    })))
  deepStrictEqual(other.sort(orderReports),
    expected.otherReports.slice().sort(orderReports), `${name}: other rules`)
}

const typeControl = (entry: Case, directory: string) => {
  if (!entry.cleanType && entry.exit !== 0) return
  const typecheck = spawnSync("bun", [
    join(root, "node_modules/typescript/bin/tsc"),
    "--noEmit", "-p", join(directory, "project", "tsconfig.json")],
    { encoding: "utf8", timeout: 120_000 })
  const output = typecheck.stdout + typecheck.stderr
  strictEqual(resultStatus(typecheck, entry.case + " types"), 0,
    `${entry.case}: clean type control (${output})`)
}

const checkCase = (entry: Case) => {
  const directory = join(projects, entry.case)
  const expected = expectedFor(directory)
  strictEqual(expected.exit, entry.exit, `${entry.case}: census exit`)
  const result = runAudit(entry, directory)
  assertReport(entry.case, expected, result)
  assertOtherReports(entry.case, expected, result.report)
  typeControl(entry, directory)
  return result.report.files
}

const totals = { cases: 0, nodes: 0, edges: 0, cycles: 0, diagnostics: 0 }
const limitCounts: Record<string, number> = {}
const countGraphs = (files: Graph[]) => {
  for (const file of files) {
    totals.nodes += file.nodeCount
    totals.edges += file.edgeCount
    totals.cycles += file.cycleCount
    totals.diagnostics += file.diagnostics.length
    for (const { kind, reason } of file.limits) {
      const key = kind + ": " + reason
      limitCounts[key] = (limitCounts[key] ?? 0) + 1
    }
  }
}

for (const entry of listed) {
  if (selected.length === 1 && selected[0] !== entry.case) continue
  countGraphs(checkCase(entry))
  totals.cases += 1
}
if (!selected.length) {
  deepStrictEqual(limitCounts, readJson(join(root, "limit-census.json")),
    "exact limit kind and reason census")
}
console.log(`${totals.cases} recursion projects, ${totals.nodes} nodes, ` +
  `${totals.edges} edges, ${totals.cycles} cycles, ` +
  `${totals.diagnostics} recursion diagnostics`)
