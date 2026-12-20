// CLI and ordinary consumer-layout contracts. All writes are to run.sh's
// disposable work directory. Expectations name the failure and exact exit.
import { deepStrictEqual, strictEqual, throws } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  appendFileSync, cpSync, mkdirSync, readFileSync, readdirSync, rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const work = fileURLToPath(new URL(".", import.meta.url))
const clean = join(work, "projects", "clean")
const root = join(clean, "project")
const approvals = join(clean, "approvals.json")
const audit = join(work, "bundle", "recursion.audit.js")
const file = "src/domain/known.ts"
const flags = ["--root", root, "--source-root", "src", "--approvals",
  approvals, "--min-files", "1", "--expect-file", file]

const run = (command: string, args: string[]) => {
  const result = spawnSync(command, args, {
    encoding: "utf8", timeout: 120_000, maxBuffer: 8 * 1024 * 1024,
  })
  strictEqual(result.error?.code === "ETIMEDOUT", false, "command timeout")
  if (result.error) throw result.error
  strictEqual(result.signal, null, "command signal")
  return result
}

const replace = (name: string, value: string) => {
  const result = flags.slice()
  result[result.indexOf(name) + 1] = value
  return result
}

let cases = 0
const invalid = (args: string[], reason: string) => {
  const result = run("bun", [audit, ...args])
  strictEqual(result.status, 2, `CLI ${reason}: exact exit`)
  const report = JSON.parse(result.stdout)
  strictEqual(report.schemaVersion, 1, "CLI report version")
  strictEqual(report.ruleId, "rigor/no-unbounded-recursion", "CLI report rule")
  strictEqual(report.outcome, "invalid", "CLI report outcome")
  strictEqual(report.findings.length, 1, "CLI finding count")
  strictEqual(report.findings[0].category, "tool-input", "CLI finding category")
  strictEqual(report.findings[0].reason.startsWith(reason), true,
    `CLI reason ${reason}: ${JSON.stringify(report.findings)}`)
  cases++
}

invalid([...flags, "--unknown", "value"], "unknown-or-duplicate-flag")
invalid([...flags, "--root", root], "unknown-or-duplicate-flag")
invalid([...flags, "--expect-file", file], "invalid-expect-file")
invalid(flags.slice(0, -1), "missing-flag-value")
invalid(flags.slice(0, -2), "missing-required-flag")
invalid(["--root=" + root, ...flags.slice(2)], "missing-flag-value")
for (const invalidRoot of ["", "/src", "src/", "src//other", "./src",
  "src/../other", "src/*", "src\\other", "src/{domain,format}"]) {
  invalid(replace("--source-root", invalidRoot),
    invalidRoot === "" ? "missing-flag-value" : "invalid-source-root")
}
for (const minimum of ["0", "-1", "1.0", "1e2", "9007199254740992"]) {
  invalid(replace("--min-files", minimum), "invalid-min-files")
}
const inside = join(root, "inside-approvals.json")
cpSync(approvals, inside)
invalid(replace("--approvals", inside), "approvals-inside-project")

const malformed = join(work, "malformed-approvals.json")
for (const [text, reason] of [
  ['{"schemaVersion":1,"schemaVersion":1,"boundedRecursions":[]}',
    "duplicate-json-key"],
  ['{"schemaVersion":1,"\\u0073chemaVersion":1,"boundedRecursions":[]}',
    "duplicate-json-key"],
  ['{"schemaVersion":1,"boundedRecursions":[],"extra":true}',
    "invalid-approvals-manifest"],
  ['{"schemaVersion":2,"boundedRecursions":[]}', "invalid-approvals-manifest"],
  ['{"schemaVersion":1,"boundedRecursions":[{}]}',
    "invalid-bounded-recursions"],
  ['{"schemaVersion":1,"boundedRecursions":{}}', "invalid-bounded-recursions"],
] as const) {
  writeFileSync(malformed, text)
  invalid(replace("--approvals", malformed), reason)
}

// Each copied audit and project config must load the same runtime bundle.
const prepareIntegrity = (parent: string) => {
  const project = join(parent, "project")
  const manifest = join(parent, "approvals.json")
  mkdirSync(parent)
  cpSync(root, project, { recursive: true })
  cpSync(approvals, manifest)
  const config = join(project, "eslint.config.js")
  const original = readFileSync(config, "utf8")
  const updated = original.replace("../../../bundle/eslint.rules.js",
    "../bundle/eslint.rules.js")
  strictEqual(updated !== original, true, "integrity config import rewritten")
  writeFileSync(config, updated)
  const caseFlags = replace("--root", project)
  caseFlags[caseFlags.indexOf("--approvals") + 1] = manifest
  return caseFlags
}

// Exercise each verifier separately, using intact audit entrypoint bytes.
// The audit receives valid CLI input and must refuse before any sibling
// analyzer is imported. Preflight runs only after the audit assertion.
const invalidBundle = (name: string, reason: string,
  change: (directory: string) => void, preflightReason = reason) => {
  const parent = join(work, "integrity-" + name)
  const caseFlags = prepareIntegrity(parent)
  const directory = join(parent, "bundle")
  cpSync(join(work, "bundle"), directory, { recursive: true })
  change(directory)
  const result = run("bun", [
    join(directory, "recursion.audit.js"), ...caseFlags,
  ])
  strictEqual(result.status, 2, `audit bundle ${name}: exact exit`)
  deepStrictEqual(JSON.parse(result.stdout), {
    schemaVersion: 1, ruleId: "rigor/no-unbounded-recursion",
    scanned: [], unscanned: [], files: [], configurations: [],
    findings: [{ file: "", category: "tool-input", reason }],
    lintReports: [], toolDetails: [], sources: [],
    bundle: null, outcome: "invalid",
    approved: [], approvalCount: 0, authority: null,
  }, `audit bundle ${name}: exact report`)
  const preflight = run("python3",
    [join(work, "bundle-preflight.py"), directory])
  strictEqual(preflight.status, 1, `bundle preflight ${name}: exact exit`)
  strictEqual(preflight.stderr.trim(), "bundle-preflight: " + preflightReason,
    `bundle preflight ${name}: exact reason`)
  cases++
}

invalidBundle("missing", "missing-bundle-file: recursion.resolve.js",
  directory => rmSync(join(directory, "recursion.resolve.js")),
  "missing-bundle-file: ['recursion.resolve.js']")
invalidBundle("extra", "extra-bundle-file: extra.js",
  directory => cpSync(join(directory, "recursion.graph.js"),
    join(directory, "extra.js")))
invalidBundle("changed", "bundle-digest-mismatch: recursion.graph.js",
  directory => appendFileSync(join(directory, "recursion.graph.js"),
    "\n// Deliberately changed bytes.\n"))
invalidBundle("duplicate", "duplicate-json-key: schemaVersion", directory => {
  const path = join(directory, "bundle.json")
  const original = readFileSync(path, "utf8")
  const changed = original.replace('"schemaVersion": 1',
    '"schemaVersion": 1, "schemaVersion": 1')
  strictEqual(changed !== original, true, "duplicate manifest key planted")
  writeFileSync(path, changed)
})
invalidBundle("manifest", "invalid-bundle-manifest", directory => {
  writeFileSync(join(directory, "bundle.json"),
    '{"schemaVersion":1,"files":[]}')
})

// The consumer only needs its copied files, installed package pins, project
// configuration and external approvals. No producer-private import paths.
const hash = (file: string) =>
  createHash("sha256").update(readFileSync(file)).digest("hex")
const lock = (directory: string) => readdirSync(directory).sort()
  .map(file => ({ file, sha256: hash(join(directory, file)) }))
const consumerLock = JSON.parse(
  readFileSync(join(work, "consumer-lock.json"), "utf8"))
const compareLock = (directory: string) =>
  deepStrictEqual(lock(directory), consumerLock, "consumer-lock-mismatch")

const prepareConsumer = (vendor: string) => {
  const vendorBundle = join(vendor, "lint-bundle")
  mkdirSync(vendor)
  cpSync(root, vendor, { recursive: true })
  cpSync(join(work, "bundle"), vendorBundle, { recursive: true })
  compareLock(vendorBundle)
  const preflight = run("python3",
    [join(work, "bundle-preflight.py"), vendorBundle])
  strictEqual(preflight.status, 0, "consumer-layout bundle preflight")
  const config = join(vendor, "eslint.config.js")
  const original = readFileSync(config, "utf8")
  const projectOption =
    '  project: [fileURLToPath(new URL("./tsconfig.json", import.meta.url))],\n'
  writeFileSync(config, original.replace("../../../bundle/", "./lint-bundle/")
    .replace("  layers:", projectOption + "  layers:"))
}

const checkConsumer = (vendor: string) => {
  const result = run("bun", [
    join(vendor, "lint-bundle", "recursion.audit.js"),
    ...replace("--root", vendor),
  ])
  strictEqual(result.status, 0, "consumer-layout audit exit")
  const report = JSON.parse(result.stdout)
  const expected = JSON.parse(
    readFileSync(join(clean, "expected.json"), "utf8"))
  deepStrictEqual(report.scanned, expected.scanned, "consumer-layout scan")
  deepStrictEqual(report.files, expected.files, "consumer-layout exact graph")
  deepStrictEqual(report.findings, [], "consumer-layout findings")
  strictEqual(report.outcome, "pass", "consumer-layout outcome")
  strictEqual(report.configurations[0].parserOptions.tsconfigRootDir, ".",
    "consumer-layout relative parser root")
  deepStrictEqual(report.configurations[0].parserOptions.project,
    ["tsconfig.json"], "consumer-layout relative parser project")
  return report
}

// Identical config bytes evaluate to different absolute parser and rule
// roots. The audit must validate those roots and emit identical evidence.
const checkRelocation = (vendor: string, report: unknown) => {
  const relocated = join(work, "relocated-consumer")
  cpSync(vendor, relocated, { recursive: true })
  compareLock(join(relocated, "lint-bundle"))
  const relocation = run("bun", [
    join(relocated, "lint-bundle", "recursion.audit.js"),
    ...replace("--root", relocated),
  ])
  strictEqual(relocation.status, 0, "relocation audit exit")
  deepStrictEqual(JSON.parse(relocation.stdout), report,
    "relocation exact report including effective configuration digest")
}

const vendor = join(work, "consumer")
prepareConsumer(vendor)
checkRelocation(vendor, checkConsumer(vendor))

const approved = join(work, "projects", "approved-multi-file")
const approvedVendor = join(work, "approved-consumer")
cpSync(join(approved, "project"), approvedVendor, { recursive: true })
const installed = join(approvedVendor, "lint-bundle")
cpSync(join(work, "bundle"), installed, { recursive: true })
compareLock(installed)
const config = join(approvedVendor, "eslint.config.js")
writeFileSync(config, readFileSync(config, "utf8")
  .replace("../../../bundle/", "./lint-bundle/"))
const approvedResult = run("bun", [
  join(installed, "recursion.audit.js"), "--root", approvedVendor,
  "--source-root", "src", "--approvals", join(approved, "approvals.json"),
  "--min-files", "3", "--expect-file", file,
])
strictEqual(approvedResult.status, 0, "approved consumer audit exit")
const approvedReport = JSON.parse(approvedResult.stdout)
const approvedExpected = JSON.parse(
  readFileSync(join(approved, "expected.json"), "utf8"))
deepStrictEqual(approvedReport.files, approvedExpected.files,
  "approved consumer exact graph")
deepStrictEqual(approvedReport.approved, approvedExpected.approved,
  "approved consumer approved components")
strictEqual(approvedReport.approvalCount, 2, "approved consumer count")
deepStrictEqual(approvedReport.findings, [], "approved consumer findings")

const rewritten = join(work, "rewritten-bundle")
cpSync(installed, rewritten, { recursive: true })
const changed = "recursion.graph.js"
appendFileSync(join(rewritten, changed), "\n// Mutated runtime bytes\n")
const copiedManifest = join(rewritten, "bundle.json")
const rewrittenManifest = JSON.parse(readFileSync(copiedManifest, "utf8"))
rewrittenManifest.files.find((entry: { path: string }) =>
  entry.path === changed).sha256 = hash(join(rewritten, changed))
writeFileSync(copiedManifest, JSON.stringify(rewrittenManifest))
strictEqual(run("python3", [join(work, "bundle-preflight.py"),
  rewritten]).status, 0, "consistent rewrite passes internal preflight")
throws(() => compareLock(rewritten), /consumer-lock-mismatch/,
  "consistent rewrite rejected by independent lock")
console.log(`${cases + 4} recursion command and consumer-layout cases`)
