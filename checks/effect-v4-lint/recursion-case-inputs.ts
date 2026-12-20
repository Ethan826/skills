import { deepStrictEqual, strictEqual } from "node:assert/strict"
import {
  readdirSync, readFileSync, symlinkSync, writeFileSync,
} from "node:fs"
import { dirname, join } from "node:path"
import ts from "typescript"

export type Case = {
  case: string
  exit: 0 | 1 | 2
  expectFile: string
  sourceRoot?: string
  minFiles?: number
  cleanType?: true
  prepare?: "bom" | "invalid-utf8" | "symlink"
}
export type OtherReport = {
  file: string
  ruleId: string | null
  severity: number
  line: number
  column: number
  message: string
}
export type LintReport = {
  file: string
  messages: (Omit<OtherReport, "file"> & { fatal?: boolean })[]
}
export type Expected = {
  exit: number
  scanned: string[]
  unscanned: string[]
  files: unknown[]
  findings?: unknown[]
  otherReports: OtherReport[]
  approved?: unknown[]
}
const uniqueKeys = (node: ts.ObjectLiteralExpression, file: string) => {
  const keys = new Set<string>()
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property) ||
        !ts.isStringLiteral(property.name)) {
      throw new Error(`${file}: invalid JSON property`)
    }
    const key = property.name.text
    if (keys.has(key)) throw new Error(`${file}: duplicate key ${key}`)
    keys.add(key)
  }
}

// JSON.parse enforces the JSON grammar; the compiler tree lets us reject
// duplicate keys even when their spellings differ by JSON escapes.
export const readJson = (file: string): unknown => {
  const source = readFileSync(file, "utf8")
  const parsed: unknown = JSON.parse(source)
  const work: ts.Node[] = [ts.parseJsonText(file, source)]
  while (work.length > 0) {
    const node = work.pop()!
    if (ts.isObjectLiteralExpression(node)) uniqueKeys(node, file)
    ts.forEachChild(node, child => { work.push(child) })
  }
  return parsed
}

const validMinimum = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0

const validPreparation = (value: unknown) =>
  value === "bom" || value === "invalid-utf8" || value === "symlink"

const optionalCaseFields = (value: object) =>
  (!("sourceRoot" in value) || validPath(value.sourceRoot)) &&
  (!("minFiles" in value) || validMinimum(value.minFiles)) &&
  (!("cleanType" in value) || value.cleanType === true) &&
  (!("prepare" in value) || validPreparation(value.prepare))

const validCase = (value: unknown): value is Case => {
  if (typeof value !== "object" || value === null) return false
  const fields = ["case", "exit", "expectFile", "sourceRoot", "minFiles",
    "cleanType", "prepare"]
  if (Object.keys(value).some(key => !fields.includes(key))) {
    return false
  }
  if (!("case" in value) || !("exit" in value) || !("expectFile" in value)) {
    return false
  }
  return typeof value.case === "string" &&
    /^[a-z][a-z0-9-]*$/.test(value.case) &&
    (value.exit === 0 || value.exit === 1 || value.exit === 2) &&
    typeof value.expectFile === "string" &&
    value.expectFile.endsWith(".ts") &&
    validPath(value.expectFile) && optionalCaseFields(value)
}

const validPath = (value: unknown): value is string =>
  typeof value === "string" && !/[\\*?{}\[\]!]/u.test(value) &&
  value.split("/").every(segment =>
    segment.length > 0 && segment !== "." && segment !== "..")

export const expectedFor = (directory: string): Expected => {
  const value = readJson(join(directory, "expected.json")) as Expected
  const fields = ["exit", "scanned", "unscanned", "files", "findings",
    "otherReports", "approved"]
  strictEqual(Object.keys(value).every(key => fields.includes(key)), true,
    "unknown expectation field")
  for (const names of [value.scanned, value.unscanned]) {
    strictEqual(Array.isArray(names) && names.every(validPath), true,
      "invalid file expectation")
    deepStrictEqual(names, [...new Set(names)].sort(), "sorted unique files")
  }
  strictEqual(Array.isArray(value.files), true, "invalid graph expectation")
  strictEqual(Array.isArray(value.otherReports), true,
    "missing other-rule expectation")
  return value
}

export const prepare = (entry: Case, project: string) => {
  if (!entry.prepare) return
  const file = join(project, entry.expectFile)
  if (entry.prepare === "symlink") {
    symlinkSync(file, join(dirname(file), "link.ts"))
    return
  }
  const original = readFileSync(file)
  const prefix = entry.prepare === "bom"
    ? Buffer.from([0xef, 0xbb, 0xbf])
    : Buffer.from([0x2f, 0x2f, 0x20, 0xff, 0x0a])
  writeFileSync(file, Buffer.concat([prefix, original]))
}

export const caseInventory = (projects: string, selected: string[]) => {
  const listed = readJson(join(projects, "cases.json"))
  if (!Array.isArray(listed) || !listed.every(validCase) ||
      listed.length === 0) {
    throw new Error("malformed recursion case census")
  }
  const names = listed.map(entry => entry.case)
  strictEqual(new Set(names).size, names.length, "duplicate recursion case")
  const actual = readdirSync(projects, { withFileTypes: true })
    .filter(entry => entry.name !== "cases.json")
    .map(entry => {
      strictEqual(entry.isDirectory(), true, `non-directory case ${entry.name}`)
      return entry.name
    })
  deepStrictEqual(actual.sort(), names.slice().sort(),
    "recursion case inventory")
  if (selected.length > 1 || selected.some(name => !names.includes(name))) {
    throw new Error("unknown recursion case selection")
  }
  return listed
}
