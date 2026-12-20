// Each case starts from a synthetic reviewed fixture in a fresh directory.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL(".", import.meta.url))
const file = "src/domain/known.ts"
const fixture = join(root, "projects/approved-countdown")
const source = readFileSync(join(fixture, "project", file), "utf8")
const digest = (text: string | Buffer) =>
  createHash("sha256").update(text).digest("hex")
const config = (records: unknown) => `
import { fileURLToPath } from "node:url"
import { buildConfig } from "../../../bundle/eslint.rules.js"
export default buildConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], features: ["domain"] },
  coreLayers: ["domain"],
  boundedRecursions: ${JSON.stringify(records)},
})
`
type Twin = {
  text: string; records: any[]; mirror?: any[]; raw?: string;
  prepare?: (project: string, manifest: string) => void
}
type Expected = {
  exit: number; diagnostics?: string[]; findings?: string[];
  approved?: number; reason?: string
}
const prepareTwin = (name: string, change: (twin: Twin) => void,
  base: string) => {
  const directory = join(root, "admission-twins", name)
  const project = join(directory, "project")
  mkdirSync(directory, { recursive: true })
  const selected = join(root, "projects", base)
  cpSync(join(selected, "project"), project, { recursive: true })
  const twin: Twin = {
    text: readFileSync(join(selected, "project", file), "utf8"),
    records: JSON.parse(readFileSync(join(selected, "approvals.json"),
      "utf8")).boundedRecursions,
  }
  change(twin)
  const manifest = join(directory, "approvals.json")
  writeFileSync(join(project, file), twin.text)
  writeFileSync(join(project, "eslint.config.js"),
    config(twin.mirror ?? twin.records))
  writeFileSync(manifest, twin.raw ?? JSON.stringify({
    schemaVersion: 1, boundedRecursions: twin.records,
  }))
  twin.prepare?.(project, manifest)
  return { project, manifest }
}

const assertLintResidual = (name: string, report: any,
  status: number | null) => {
  for (const entry of report.files) {
    const reports = report.lintReports.find((item: any) =>
      item.file === entry.file)?.messages ?? []
    if (status !== 2 && !reports.some((item: any) => item.fatal)) {
      deepStrictEqual(reports.filter((item: any) =>
        item.ruleId === report.ruleId).map((item: any) =>
        JSON.parse(item.message)), entry.diagnostics,
      name + ": exact lint residual")
    }
  }
}

const assertReport = (name: string, report: any, status: number | null,
  expected: Expected) => {
  const diagnostics = report.files.flatMap((entry: any) =>
    entry.diagnostics.map((diagnostic: any) => diagnostic.category)).sort()
  deepStrictEqual(diagnostics, (expected.diagnostics ?? []).slice().sort(),
    name + ": exact diagnostic categories")
  deepStrictEqual(report.findings.map((entry: any) => entry.category).sort(),
    (expected.findings ?? []).slice().sort(), name + ": exact findings")
  strictEqual(status, expected.exit, name + ": exact exit")
  strictEqual(report.approvalCount, expected.approved ?? 0,
    name + ": approval count")
  assertLintResidual(name, report, status)
  if (expected.reason) {
    strictEqual(report.findings[0].reason.startsWith(expected.reason), true,
      name + ": input reason")
  }
}

let count = 0
const check = (name: string, change: (twin: Twin) => void,
  expected: Expected, base = "approved-countdown") => {
  if (process.argv.length > 2 && process.argv[2] !== name) return
  const { project, manifest } = prepareTwin(name, change, base)
  const result = spawnSync("bun", [join(root, "bundle/recursion.audit.js"),
    "--root", project, "--source-root", "src", "--approvals", manifest,
    "--min-files", "1", "--expect-file", file],
    { encoding: "utf8", timeout: 120_000, maxBuffer: 32 * 1024 * 1024 })
  if (result.error) throw result.error
  strictEqual(result.signal, null, name + ": signal")
  assertReport(name, JSON.parse(result.stdout), result.status, expected)
  count++
}
const stale = { exit: 1, diagnostics: ["stale-record", "unapproved-scc"] }
const invalid = { exit: 2, findings: ["tool-input"],
  reason: "invalid-bounded-recursions" }

// Pin edits to the tag while moving the independent, known inventory by
// the exact source length delta. This isolates tag faults from source
// identity and graph staleness.
const tag = " * @recursionBound 4 finite digit domain"
const shiftInventory = (twin: Twin, delta: number) => {
  const record = twin.records[0]
  for (const span of [record.members[0], ...record.recursiveEdges.flatMap(
    (edge: any) => [edge.from, edge.to, edge.site, edge.origin])]) {
    span.start += delta
    span.end += delta
  }
  record.sha256 = digest(twin.text)
}
const editTag = (twin: Twin, replacement: string) => {
  twin.text = source.replace(tag, replacement)
  shiftInventory(twin, replacement.length - tag.length)
}

check("clean-twin", () => {}, { exit: 0, approved: 1 })

for (const depth of ["04", "+4", "-4", "0", "4.0", "4e0", "65",
  "9007199254740992"]) {
  check("depth-" + depth, twin =>
    editTag(twin, tag.replace(" 4 ", " " + depth + " ")),
    { exit: 1, diagnostics: ["malformed-tag", "unapproved-scc"] })
}
for (const [name, replacement] of [
  ["no-reason", " * @recursionBound 4"],
  ["padded-reason", tag + " "],
  ["leading-reason-space", tag.replace("4 ", "4  ")],
  ["extra-tag-space", tag.replace("Bound ", "Bound  ")],
  ["tab-depth", tag.replace("Bound ", "Bound\t")],
  ["multiline-reason", tag + "\n * continuation"],
] as const) {
  check(name, twin => editTag(twin, replacement),
    { exit: 1, diagnostics: ["malformed-tag", "unapproved-scc"] })
}
check("duplicate-tag", twin => editTag(twin, tag + "\n" + tag),
  { exit: 1, diagnostics: ["duplicate-tag", "unapproved-scc"] })
check("missing-tag", twin => editTag(twin, " * description"),
  { exit: 1, diagnostics: ["missing-tag", "unapproved-scc"] })
check("unattached-tag", twin => {
  twin.text = source.replace(" */\n", " */\n// intervening\n")
  shiftInventory(twin, "// intervening\n".length)
}, { exit: 1, diagnostics: ["misplaced-tag", "missing-tag", "unapproved-scc"] })
check("single-line-tag", twin => {
  const block = "/**\n" + tag + "\n */"
  const replacement = "/** @recursionBound 4 finite digit domain */"
  twin.text = source.replace(block, replacement)
  shiftInventory(twin, replacement.length - block.length)
}, { exit: 1, diagnostics: ["malformed-tag", "unapproved-scc"] })
check("stray-tag", twin => {
  twin.text += "\n/**\n" + tag + "\n */\n"
  twin.records[0].sha256 = digest(twin.text)
}, { exit: 1, diagnostics: ["misplaced-tag"], approved: 1 })
check("removed-recursion", twin => {
  // Keep the old spans in range to isolate the unmatched record.
  twin.text = source.replace(/1 \+ countdown\(.*\)/, "n")
    .padEnd(source.length, "\n")
  twin.records[0].sha256 = digest(twin.text)
}, { exit: 1, diagnostics: ["acyclic-tag", "unmatched-record"] })
const documentation = "/**\n" + tag + "\n */\n"
for (const [name, declaration] of [
  ["acyclic", "export const plain = () => 0\n"],
  ["overload", "export function plain(n: number): number\n" +
    "export function plain(n: number): number { return n }\n"],
  ["multi-declarator", "export const first = () => 0, second = () => 1\n"],
  ["object-member", "export const object = {\n" + documentation +
    "plain() { return 0 }\n}\n"],
] as const) {
  check(name, twin => {
    twin.records = []
    twin.text = name === "object-member" ? declaration :
      documentation + declaration
  }, { exit: 1,
    diagnostics: [name === "acyclic" ? "acyclic-tag" : "misplaced-tag"] })
}
check("look-alikes", twin => {
  twin.records = []
  twin.text = "export const string = '@recursionBound 4 reason'\n" +
    "export const template = `" + documentation + "`\n" +
    "// @recursionBound 4 reason\n/* @recursionBound 4 reason */\n" +
    "/** prose @recursionBound 4 reason */\nexport const value = 0\n"
}, { exit: 0 })
check("member-tag-mismatch", twin => {
  twin.text = twin.text.replace(tag, tag.replace(" 4 ", " 5 "))
  twin.records[0].sha256 = digest(twin.text)
}, { exit: 1, diagnostics: ["member-tag-mismatch", "stale-record",
  "unapproved-scc"] }, "approved-mutual")
check("changed-depth", twin => editTag(twin, tag.replace(" 4 ", " 5 ")), stale)
check("changed-reason", twin =>
  editTag(twin, tag.replace("finite", "closed")), stale)
check("cap", twin => {
  editTag(twin, tag.replace(" 4 ", " 64 "))
  twin.records[0].maxDepth = 64
}, { exit: 0, approved: 1 })
check("changed-source", twin => { twin.text += "\n" }, stale)
check("wrong-member", twin => { twin.records[0].members[0].end-- }, stale)
check("wrong-edge-site", twin => {
  twin.records[0].recursiveEdges[0].site.end--
}, stale)
for (const field of ["from", "to", "origin"] as const) {
  check("wrong-edge-" + field, twin => {
    twin.records[0].recursiveEdges[0][field].end--
  }, stale)
}
check("wrong-edge-kind", twin => {
  twin.records[0].recursiveEdges[0].kind = "construct"
}, stale)
const outOfRange = { exit: 1,
  diagnostics: ["record-span-out-of-range", "unapproved-scc"] }
const pastEnd = (twin: Twin) => {
  // UTF-8 byte length exceeds UTF-16 length, so a byte-length check fails.
  twin.text += "// \u{1F600}\n"
  twin.records[0].sha256 = digest(twin.text)
  return { start: twin.text.length, end: twin.text.length + 1 }
}
check("member-out-of-range", twin => {
  twin.records[0].members[0].end = pastEnd(twin).end
}, outOfRange)
check("unmatched-span-out-of-range", twin => {
  twin.text = source.replace(/1 \+ countdown\(.*\)/, "n")
  twin.records[0].sha256 = digest(twin.text)
}, { exit: 1, diagnostics: ["acyclic-tag", "record-span-out-of-range"] })
for (const inventory of ["recursiveEdges", "entryEdges"] as const) {
  for (const field of ["from", "to", "site", "origin"] as const) {
    check(inventory + "-" + field + "-out-of-range", twin => {
      twin.records[0][inventory][0][field] = pastEnd(twin)
    }, outOfRange, "approved-entry")
  }
}
check("external-span-out-of-range", twin => {
  const span = pastEnd(twin)
  twin.mirror = structuredClone(twin.records)
  twin.records[0].members[0].end = span.end
}, { exit: 1, findings: [
  "mirror-mismatch", "record-span-out-of-range", "unapproved-scc",
] })
check("extra-edge", twin => {
  const added = structuredClone(twin.records[0].recursiveEdges[0])
  added.site.end++
  twin.records[0].recursiveEdges.push(added)
}, stale)
check("extra-entry", twin => {
  const added = structuredClone(twin.records[0].recursiveEdges[0])
  added.from = "module"
  twin.records[0].entryEdges.push(added)
}, stale)
check("missing-member", twin => twin.records[0].members.pop(),
  stale, "approved-mutual")
check("extra-member", twin => {
  const last = twin.records[0].members[0]
  twin.records[0].members.push({ start: last.end, end: last.end + 1 })
}, stale)
check("missing-recursive-edge", twin => twin.records[0].recursiveEdges.pop(),
  stale, "approved-mutual")
check("missing-entry-edge", twin => { twin.records[0].entryEdges = [] },
  stale, "approved-entry")
check("replaced-entry-edge", twin => {
  twin.records[0].entryEdges[0].origin.start++
}, stale, "approved-entry")
check("changed-initial-call", twin => {
  // Keep the former entry span in range while changing the call.
  twin.text = twin.text.replace("countdown(three)", "countdown(1)")
    .padEnd(twin.text.length, "\n")
  twin.records[0].sha256 = digest(twin.text)
}, stale, "approved-entry")
check("moved-declaration", twin => {
  twin.text = "// moved\n" + twin.text
  twin.records[0].sha256 = digest(twin.text)
}, { exit: 1,
  diagnostics: ["unmatched-record", "missing-record", "unapproved-scc"] })
check("changed-recursive-call", twin => {
  twin.text = twin.text.replace("1 + countdown", "1+ countdown")
    .replace("n === two ? 1 : 0)\n", "n === two ? 1 : 0) \n")
  twin.records[0].sha256 = digest(twin.text)
}, stale)
check("extra-activation-stale-record", twin => {
  const record = twin.records[0]
  // The synthetic runtime mutant extends Digit with 4 and inserts
  // an additional step before the former maximum.
  twin.text = twin.text.replace("| typeof three", "| typeof three | 4")
    .replace("n === three ? two", "n === 4 ? three : n === three ? two")
  const originalHash = record.sha256
  shiftInventory(twin, " | 4".length)
  const step = "n === 4 ? three : ".length
  record.members[0].end += step
  for (const edge of record.recursiveEdges) {
    for (const span of [edge.from, edge.to, edge.site, edge.origin]) {
      span.end += step
    }
  }
  record.sha256 = originalHash
}, stale)
check("missing-record", twin => { twin.records = [] },
  { exit: 1, diagnostics: ["missing-record", "unapproved-scc"] })
check("mirror-only", twin => {
  twin.mirror = twin.records
  twin.records = []
}, { exit: 1,
  findings: ["mirror-mismatch", "missing-record", "unapproved-scc"] })
check("manifest-only", twin => { twin.mirror = [] },
  { exit: 1, diagnostics: ["missing-record", "unapproved-scc"],
    findings: ["mirror-mismatch"] })
check("manifest-changed", twin => {
  twin.mirror = structuredClone(twin.records)
  twin.records[0].evidence = "different synthetic evidence"
}, { exit: 1, findings: ["mirror-mismatch"] })

for (const [field, value] of [
  ["ruleId", "other"], ["file", "../escape.ts"], ["sha256", "bad"],
  ["maxDepth", "4"], ["maxDepth", 65], ["evidence", ""],
  ["invariant", ""], ["decrease", ""], ["unknown", true],
  ["members", []], ["recursiveEdges", []], ["entryEdges", {}],
] as const) {
  check("invalid-" + field + "-" + String(value), twin => {
    twin.records[0][field] = value
  }, invalid)
}
for (const field of [
  "ruleId", "file", "sha256", "members", "recursiveEdges", "entryEdges",
  "maxDepth", "reason", "invariant", "decrease", "evidence", "invariantFiles",
]) {
  check("missing-field-" + field, twin => { delete twin.records[0][field] },
    invalid)
}
check("duplicate-record", twin => twin.records.push(twin.records[0]),
  { ...invalid, reason: "duplicate-record" })
const duplicateSelectedComponent = (records: Twin["records"]) => {
  const duplicate = structuredClone(records[0])
  duplicate.members.shift()
  records.push(duplicate)
}
check("duplicate-selected-component", twin =>
  duplicateSelectedComponent(twin.records),
  { ...invalid, reason: "duplicate-record" }, "approved-mutual")
check("duplicate-mirror-component", twin => {
  const mirror = structuredClone(twin.records)
  duplicateSelectedComponent(mirror)
  twin.mirror = mirror
}, { exit: 2, findings: ["effective-config", "record-not-analyzed"],
  reason: "duplicate-record" },
"approved-mutual")
check("disjoint-subsets", twin => {
  duplicateSelectedComponent(twin.records)
  twin.records[0].members.pop()
}, { exit: 1,
  diagnostics: ["stale-record", "unmatched-record", "unapproved-scc"] },
"approved-mutual")
check("same-start-different-span", twin => {
  const stale = structuredClone(twin.records[0])
  stale.members[0].end--
  twin.records.unshift(stale)
}, { exit: 1, diagnostics: ["unmatched-record"], approved: 1 })
check("duplicate-span", twin => twin.records[0].members.push(
  twin.records[0].members[0]), invalid)
check("duplicate-edge", twin => twin.records[0].recursiveEdges.push(
  twin.records[0].recursiveEdges[0]), invalid)
check("duplicate-key", twin => {
  twin.raw = '{"schemaVersion":1,"schemaVersion":1,"boundedRecursions":[]}'
}, { ...invalid, reason: "duplicate-json-key" })
check("invalid-json", twin => { twin.raw = "{" },
  { ...invalid, reason: "invalid-approvals-json" })
check("unsorted-records", twin => { twin.records.reverse() },
  invalid, "approved-multi-file")
check("unsorted-members", twin => { twin.records[0].members.reverse() },
  invalid, "approved-mutual")
check("unsorted-edges", twin => { twin.records[0].recursiveEdges.reverse() },
  invalid, "approved-mutual")
check("invalid-invariant-path", twin => {
  twin.records[0].invariantFiles = [{ file: "../proof.ts", sha256: digest("") }]
}, invalid)
check("changed-real-invariant", twin => {
  twin.prepare = project => {
    const path = join(project, "src/domain/types.ts")
    const before = readFileSync(path, "utf8")
    const changed = before.replace("three = 3", "three = 4")
    strictEqual(changed.length, before.length, "same-length invariant edit")
    strictEqual(changed !== before, true, "actual invariant changed")
    writeFileSync(path, changed)
  }
}, { exit: 1, findings: ["stale-invariant-file", "stale-invariant-file"] },
"approved-multi-file")

const proof = "type Proof = 0 | 1 | 2 | 3\n"
for (const kind of ["valid", "changed", "removed", "redirected"]) {
  check("invariant-" + kind, twin => {
    twin.records[0].invariantFiles = [
      { file: "proof.ts", sha256: digest(proof) },
    ]
    twin.prepare = project => {
      const path = join(project, "proof.ts")
      if (kind === "removed") return
      if (kind === "redirected") {
        const outside = join(project, "..", "other.ts")
        writeFileSync(outside, proof)
        symlinkSync(outside, path)
      } else {
        writeFileSync(path, kind === "valid" ? proof : proof.replace("3", "4"))
      }
    }
  }, kind === "valid" ? { exit: 0, approved: 1 } :
    { exit: 1, findings: ["stale-invariant-file"] })
}
check("manifest-alias", twin => {
  twin.prepare = (project, manifest) => {
    cpSync(manifest, join(project, "inside.json"))
    rmSync(manifest)
    symlinkSync(join(project, "inside.json"), manifest)
  }
}, { ...invalid, reason: "approvals-inside-project" })
check("approved-deleted", twin => {
  twin.prepare = project => rmSync(join(project, file))
}, { exit: 1,
  findings: ["expected-file", "record-not-analyzed", "scan-floor"] })
check("approved-ignored", twin => {
  twin.prepare = project => writeFileSync(join(project, "eslint.config.js"),
    config(twin.records).replace("export default buildConfig({",
      "export default [{ ignores: ['**/known.ts'] }, ...buildConfig({")
      .replace(/\}\)\s*$/, "})]"))
}, { exit: 2, findings: ["effective-config", "record-not-analyzed"] })
check("approved-moved", twin => {
  twin.prepare = project => {
    cpSync(join(project, file), join(project, "moved.ts"))
    rmSync(join(project, file))
    writeFileSync(join(project, "src/domain/other.ts"), "export const v = 0\n")
  }
}, { exit: 1, findings: ["expected-file", "record-not-analyzed"] })
check("approved-tsconfig-excluded", twin => {
  twin.prepare = project => {
    writeFileSync(join(project, "src/domain/other.ts"), "export const v = 0\n")
    writeFileSync(join(project, "tsconfig.json"), JSON.stringify({
      compilerOptions: { strict: true }, include: ["src/domain/other.ts"],
    }))
  }
}, { exit: 1, diagnostics: ["parse-or-analysis-failure"],
  findings: ["fatal-parse", "record-not-analyzed"] })
check("nested-mirror", twin => {
  twin.prepare = project => {
    const nested = join(project, "src/domain/eslint.config.js")
    writeFileSync(nested, `
import base from "../../eslint.config.js"
const local = base.map(block => ({
  ...block,
  ...(block.files && { files: block.files.map(pattern =>
    pattern === "src/**/*.ts" || pattern === "src/domain/**/*.ts"
      ? "**/*.ts" : pattern) }),
}))
export default [...local, { rules: {
  "rigor/no-unbounded-recursion": ["error", {
    projectRoot: ${JSON.stringify(project)},
    sourceRoot: "src", boundedRecursions: [],
  }],
} }]
`)
  }
}, { exit: 1, diagnostics: ["missing-record", "unapproved-scc"],
  findings: ["mirror-mismatch"] })
check("per-file-mirror", twin => {
  twin.prepare = project => {
    writeFileSync(join(project, "eslint.config.js"),
      config(twin.records).replace("export default buildConfig({",
        "export default [...buildConfig({").replace(/\}\)\s*$/, `}), {
  files: ["src/domain/known.ts"], rules: {
    "rigor/no-unbounded-recursion": ["error", {
      projectRoot: ${JSON.stringify(project)},
      sourceRoot: "src", boundedRecursions: [],
    }],
  },
}]`))
  }
}, { exit: 1, diagnostics: ["missing-record", "unapproved-scc"],
  findings: ["mirror-mismatch"] })
check("malformed-mirror", twin => {
  twin.mirror = [{ ...twin.records[0], unknown: true }]
}, { exit: 2, findings: ["effective-config", "record-not-analyzed"] })
strictEqual(count > 0, true, "admission selection executed")
console.log(`${count} admission twins`)
