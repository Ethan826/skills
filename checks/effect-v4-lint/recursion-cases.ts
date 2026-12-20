// Census and structural assertions for the isolated recursion projects.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  cpSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync,
} from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import {
  caseInventory, expectedFor, prepare, readJson,
} from "./recursion-case-inputs"
import type {
  Case, Expected, LintReport, OtherReport,
} from "./recursion-case-inputs"

type Graph = {
  file: string
  nodeCount: number
  edgeCount: number
  cycleCount: number
  diagnostics: { ruleId: string; severity: number; line: number; column: number }[]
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
  lintReports: LintReport[]
  toolDetails: { category: string; messages?: LintReport["messages"] }[]
  configurations: { parserOptions: Record<string, unknown> }[]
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
const args = process.argv.slice(2)
const selected = args.slice(0, 1)
const listed = caseInventory(projects, selected)
const selectedMode = args[1]
strictEqual(args.length <= 2 && (!selectedMode || ["A", "B", "C"].includes(selectedMode)),
  true, "invalid recursion mode arguments")

// Keep the normal process environment (including PATH), but specify both
// mode variables explicitly for every child regardless of the parent's CI.
const { CI: _ci, TSESTREE_SINGLE_RUN: _singleRun, ...baseEnv } = process.env
const modes = [
  { label: "A", env: baseEnv, single: false },
  { label: "B", env: { ...baseEnv, CI: "true" }, single: true },
  { label: "C", env: { ...baseEnv, TSESTREE_SINGLE_RUN: "true" }, single: true },
]
type Mode = typeof modes[number]
const preload = ["--preload", join(root, "recursion-mode-probe.ts")]
const assertMode = (run: ReturnType<typeof spawnSync>, mode: Mode,
  name: string) => {
  const observed = String(run.stderr).split(/\r?\n/)
    .filter(line => line.startsWith("recursion inferred single run: "))
  deepStrictEqual(observed, [`recursion inferred single run: ${mode.single}`],
    `${name}: inferred single-run mode (${mode.label})`)
}

// Copies retain the fixture's original directory depth and relative imports.
// Only physical roots in report strings require relocation normalization.
const normalize = (json: string, directory: string) =>
  json.replaceAll(JSON.stringify(join(directory, "project")).slice(1, -1), ".")

const runAudit = (entry: Case, directory: string, mode: Mode) => {
  const project = join(directory, "project")
  prepare(entry, project)
  const run = spawnSync("bun", [...preload, join(root, "bundle", "recursion.audit.js"),
    "--root", project, "--source-root", entry.sourceRoot ?? "src",
    "--approvals", join(directory, "approvals.json"), "--min-files",
    String(entry.minFiles ?? 1),
    "--expect-file", entry.expectFile], {
    env: mode.env, encoding: "utf8", timeout: 120_000, maxBuffer: 32 * 1024 * 1024,
  })
  const status = resultStatus(run, entry.case)
  assertMode(run, mode, entry.case + " audit")
  return { status,
    report: JSON.parse(run.stdout) as Report,
    output: run.stdout + run.stderr,
    normalized: normalize(run.stdout, directory) }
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

const checkCase = (entry: Case, directory: string, mode: Mode) => {
  const expected = expectedFor(directory)
  strictEqual(expected.exit, entry.exit, `${entry.case}: census exit`)
  const result = runAudit(entry, directory, mode)
  assertReport(entry.case, expected, result)
  assertOtherReports(entry.case, expected, result.report)
  typeControl(entry, directory)
  return result
}

const emptyTotals = () => ({ cases: 0, nodes: 0, edges: 0, cycles: 0, diagnostics: 0 })
const countGraphs = (files: Graph[], totals: ReturnType<typeof emptyTotals>,
  limitCounts: Record<string, number>) => {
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

const entries = listed.filter(entry => !selected.length || selected[0] === entry.case)
const freshProjects = (label: string, cases: Case[]) => {
  const destination = join(root, "projects-" + label)
  mkdirSync(destination)
  for (const entry of cases) {
    cpSync(join(projects, entry.case), join(destination, entry.case), { recursive: true })
  }
  return destination
}

const assertPristineProject = (source: string, copy: string, name: string) => {
  strictEqual(lstatSync(copy).isDirectory(), true, name)
  const names = readdirSync(source).sort()
  deepStrictEqual(readdirSync(copy).sort(), names, name)
  for (const file of names) {
    const original = join(source, file)
    const copied = join(copy, file)
    const originalStat = lstatSync(original)
    const copiedStat = lstatSync(copied)
    const location = `${name}/${file}`
    if (originalStat.isDirectory()) {
      assertPristineProject(original, copied, location)
    } else {
      strictEqual(originalStat.isFile() && copiedStat.isFile(), true, location)
      deepStrictEqual(readFileSync(copied), readFileSync(original), location)
    }
  }
}

const baseline = new Map<string, ReturnType<typeof runAudit>>()

type Message = LintReport["messages"][number]
const fatalParse = (message: Message | undefined): message is Message =>
  message?.fatal === true && message.ruleId === null &&
  message.message.startsWith("Parsing error:")

// Only reconcile differing text at matching fatal parse message positions.
// The subsequent whole-report comparison still checks every other field.
const reconcileParseText = (observed: { messages?: Message[] }[],
  reference: { messages?: Message[] }[], prefix: string, exceptions: string[]) => {
  for (const [index, result] of observed.entries()) {
    for (const [position, message] of (result.messages ?? []).entries()) {
      const previous = reference[index]?.messages?.[position]
      if (fatalParse(message) && fatalParse(previous) && message.message !== previous.message) {
        exceptions.push(`${prefix}[${index}].messages[${position}]`)
        message.message = previous.message
      }
    }
  }
}

const equalAudit = (name: string, observed: ReturnType<typeof runAudit>,
  reference: ReturnType<typeof runAudit>, excludedTsconfig = false) => {
  strictEqual(observed.status, reference.status, name + ": identical exit")
  const actual = JSON.parse(observed.normalized) as Report
  const wanted = JSON.parse(reference.normalized) as Report
  const exceptions: string[] = []
  reconcileParseText(actual.lintReports, wanted.lintReports, "lintReports", exceptions)
  // The audit also includes copies of fatal messages in its tool details.
  reconcileParseText(actual.toolDetails.map(detail =>
    detail.category === "fatal-parse" ? detail : {}), wanted.toolDetails.map(detail =>
    detail.category === "fatal-parse" ? detail : {}), "toolDetails", exceptions)
  deepStrictEqual(exceptions, excludedTsconfig ? [
    "lintReports[0].messages[0]", "toolDetails[1].messages[0]",
  ] : [], name + ": fatal parse text exception census")
  strictEqual(exceptions.length ? JSON.stringify(actual) : observed.normalized,
    exceptions.length ? JSON.stringify(wanted) : reference.normalized,
    name + ": identical report")
}

const census = (totals: ReturnType<typeof emptyTotals>) =>
  `${totals.cases} recursion projects, ${totals.nodes} nodes, ` +
  `${totals.edges} edges, ${totals.cycles} cycles, ` +
  `${totals.diagnostics} recursion diagnostics`

const summaries: string[] = []
for (const mode of modes) {
  if (selectedMode && mode.label !== selectedMode) continue
  const modeProjects = freshProjects(mode.label, entries)
  const totals = emptyTotals()
  const limitCounts: Record<string, number> = {}
  for (const entry of entries) {
    const directory = join(modeProjects, entry.case)
    try {
      assertPristineProject(join(projects, entry.case, "project"), join(directory, "project"),
        `${entry.case}: mode ${mode.label}: pristine project`)
      const result = checkCase(entry, directory, mode)
      countGraphs(result.report.files, totals, limitCounts)
      totals.cases += 1
      if (mode.label === "A") baseline.set(entry.case, result)
      else if (!selectedMode) {
        equalAudit(`${entry.case}: mode ${mode.label}`, result, baseline.get(entry.case)!,
          entry.case === "tsconfig-excluded")
      }
    } catch (error) {
      console.error(`recursion mode ${mode.label}: ${entry.case}`)
      throw error
    }
  }
  if (!selected.length) {
    deepStrictEqual(limitCounts, readJson(join(root, "limit-census.json")),
      `mode ${mode.label}: exact limit kind and reason census`)
    deepStrictEqual(totals, {
      cases: 96, nodes: 187, edges: 136, cycles: 62, diagnostics: 65,
    }, `mode ${mode.label}: exact graph census`)
  }
  summaries.push(`mode ${mode.label}: ${census(totals)}`)
}

const representative = entries.find(entry => entry.case === "approved-multi-file")
let probes = 0
if (representative && !selectedMode) {
  const extraModes = [
    { label: "CI-false", env: { ...baseEnv, CI: "false" }, single: false },
    { label: "CI-1", env: { ...baseEnv, CI: "1" }, single: false },
    { label: "force-watch", env: { ...baseEnv, CI: "true", TSESTREE_SINGLE_RUN: "false" }, single: false },
  ]
  for (const mode of extraModes) {
    const directory = join(freshProjects(mode.label, [representative]), representative.case)
    equalAudit(mode.label, checkCase(representative, directory, mode),
      baseline.get(representative.case)!)
    probes++
  }
  // The explicitly configured parser option changes the effective identity.
  // Compare runs of that same config across all three modes.
  let configuredBaseline: ReturnType<typeof runAudit> | undefined
  for (const mode of modes) {
    const directory = join(freshProjects("explicit-" + mode.label, [representative]),
      representative.case)
    const config = join(directory, "project", "eslint.config.js")
    const original = readFileSync(config, "utf8")
    writeFileSync(config, original.trimEnd() +
      '.concat([{ files: ["**/*.ts"], languageOptions: { parserOptions: {' +
      ' disallowAutomaticSingleRunInference: false } } }])\n')
    const result = checkCase(representative, directory, mode)
    strictEqual(result.report.configurations.length, result.report.scanned.length,
      "explicit consumer option: configuration census")
    for (const configuration of result.report.configurations) {
      strictEqual(configuration.parserOptions.disallowAutomaticSingleRunInference,
        false, "explicit consumer option: effective parser identity")
    }
    if (configuredBaseline) equalAudit("explicit consumer option", result, configuredBaseline)
    else configuredBaseline = result
  }
  probes++
}

// The CLI oracle covers all scoped files, even parse failures. The audit's
// exit is independent of other-rule diagnostics, so derive the CLI exit
// from the expected message severities.
const cliModes = [
  { label: "CLI-watch", env: { ...baseEnv, TSESTREE_SINGLE_RUN: "false" }, single: false },
  { label: "CLI-single", env: { ...baseEnv, TSESTREE_SINGLE_RUN: "true" }, single: true },
]
const excluded = ["empty-root", "source-symlink", "rule-off", "rule-warn",
  "inline-config", "no-types", "ignored", "nested-rule-off",
  "invalid-config-root", "nested-approval"].sort()
const cliEntries = entries.filter(entry =>
  entry.exit !== 2 && expectedFor(join(projects, entry.case)).scanned.length > 0)
if (!selected.length) {
  deepStrictEqual(entries.filter(entry => !cliEntries.includes(entry))
    .map(entry => entry.case).sort(), excluded, "CLI excluded project census")
  strictEqual(cliEntries.length, 86, "CLI project census")
}

type CliResult = { filePath: string; messages: Message[] }
let cliRuns = 0
if (!selectedMode) {
  for (const entry of cliEntries) {
    const directory = join(root, "projects-A", entry.case)
    const project = join(directory, "project")
    const expected = expectedFor(directory)
    const auditReport = baseline.get(entry.case)!.report
    const expectedFatalFiles = (expected.findings ?? [])
      .filter(finding => (finding as { category: string }).category === "fatal-parse")
      .map(finding => (finding as { file: string }).file).sort()
    let watchResults: CliResult[] | undefined
    for (const mode of cliModes) {
      const run = spawnSync("bun", [...preload, join(root, "node_modules/eslint/bin/eslint.js"),
        "--no-cache", "--format", "json", ...expected.scanned], {
        cwd: project, env: mode.env, encoding: "utf8",
        timeout: 120_000, maxBuffer: 32 * 1024 * 1024,
      })
      const status = resultStatus(run, entry.case + " " + mode.label)
      assertMode(run, mode, entry.case + " CLI")
      const results = JSON.parse(run.stdout) as CliResult[]
      const reports = results.map(result => ({
        file: relative(project, result.filePath), messages: result.messages,
      })).sort((a, b) => a.file < b.file ? -1 : Number(a.file > b.file))
      const normalized = JSON.parse(normalize(JSON.stringify(reports), directory)) as LintReport[]
      deepStrictEqual(normalized.map(result => result.file), expected.scanned,
        `${entry.case}: ${mode.label} scoped files`)
      assertOtherReports(entry.case + " " + mode.label, expected,
        { ...auditReport, lintReports: normalized })
      deepStrictEqual(normalized.flatMap(result => result.messages
        .filter(message => message.fatal).map(() => result.file)), expectedFatalFiles,
        `${entry.case}: ${mode.label} expected fatal messages`)
      for (const result of normalized) {
        const graph = (expected.files as Graph[]).find(file => file.file === result.file)
        if (!graph) throw new Error(`${entry.case}: unexpected CLI file ${result.file}`)
        for (const message of result.messages.filter(message => message.fatal)) {
          strictEqual(fatalParse(message) && message.severity === 2, true,
            `${entry.case}: ${mode.label} fatal parse error`)
        }
        const diagnostics = expectedFatalFiles.includes(result.file) ? [] : graph.diagnostics
        deepStrictEqual(result.messages.filter(message => message.ruleId === auditReport.ruleId)
          .map(message => ({ ruleId: message.ruleId, severity: message.severity,
            line: message.line, column: message.column, diagnostic: JSON.parse(message.message) })),
          diagnostics.map(diagnostic => ({ ruleId: diagnostic.ruleId, severity: diagnostic.severity,
            line: diagnostic.line, column: diagnostic.column, diagnostic })),
          `${entry.case}: ${mode.label} expected recursion diagnostics`)
      }
      // Preserve every CLI result and message field for the cross-mode check.
      const fullResults = JSON.parse(normalize(JSON.stringify(results.sort((a, b) =>
        a.filePath < b.filePath ? -1 : Number(a.filePath > b.filePath))), directory)) as CliResult[]
      if (mode.label === "CLI-watch") {
        watchResults = fullResults
      } else {
        const exceptions: string[] = []
        reconcileParseText(fullResults, watchResults!, "CLI", exceptions)
        deepStrictEqual(exceptions, entry.case === "tsconfig-excluded" ? [
          "CLI[0].messages[0]",
        ] : [], `${entry.case}: ${mode.label} fatal parse text exception census`)
        strictEqual(JSON.stringify(fullResults), JSON.stringify(watchResults),
          `${entry.case}: ${mode.label} full lint oracle`)
      }
      strictEqual(status, Number(normalized.some(result =>
        result.messages.some(message => message.severity === 2))),
        `${entry.case}: ${mode.label} exit`)
      cliRuns++
    }
  }
}
if (!selected.length) {
  strictEqual(summaries.length, 3, "audit mode census")
  strictEqual(probes, 4, "environment and configuration probe census")
  strictEqual(cliRuns, 172, "CLI run census")
}
console.log(summaries.join("; ") +
  `; ${probes} environment/config probes; ${cliRuns} CLI rule runs`)
