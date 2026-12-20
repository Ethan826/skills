// Synthetic runtime evidence for the two closed Digit-domain fixtures.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const root = fileURLToPath(new URL(".", import.meta.url))
const extra = process.argv.includes("--extra-activation")

type Span = { start: number; end: number }
type Approval = { members: Span[]; maxDepth: number }
const declarations = (source: ts.SourceFile) =>
  source.statements.filter(ts.isVariableStatement).flatMap(statement =>
    statement.declarationList.declarations.flatMap(declaration => {
      const initializer = declaration.initializer
      return initializer && ts.isArrowFunction(initializer) ?
        [{ name: declaration.name.getText(source), member: initializer }] : []
    }))

const instrument = (source: string, names: string[], maximum: number) => {
  const parsed = ts.createSourceFile("instrumented.ts", source,
    ts.ScriptTarget.Latest, true)
  const members = declarations(parsed)
  deepStrictEqual(members.map(member => member.name), names,
    "every fixture member instrumented")
  let result = source
  for (const { member, name: memberName } of members.slice().reverse()) {
    const body = member.body
    strictEqual(ts.isBlock(body), true, "instrumented block body")
    const name = JSON.stringify(memberName)
    result = result.slice(0, body.end - 1) +
      ` } finally { leave(${name}) } ` + result.slice(body.end - 1)
    const start = body.getStart(parsed) + 1
    result = result.slice(0, start) +
      ` enter(${name}); try { ` + result.slice(start)
  }
  return `
export const counts = { current: 0, maximum: 0, entries: {}, exits: {} }
function enter(name) {
  counts.current++
  if (counts.current > ${maximum}) {
    throw new Error("activation " + counts.current +
      " exceeds recorded maximum " + ${maximum})
  }
  counts.maximum = Math.max(counts.maximum, counts.current)
  counts.entries[name] = (counts.entries[name] ?? 0) + 1
}
function leave(name) {
  counts.current--
  counts.exits[name] = (counts.exits[name] ?? 0) + 1
}
` + result
}

const fixtureSource = (fixture: string) => {
  const directory = join(root, "projects", fixture)
  const path = join(directory, "project/src/domain/known.ts")
  const approval = JSON.parse(readFileSync(join(directory, "approvals.json"),
    "utf8")).boundedRecursions[0] as Approval
  const originalSource = readFileSync(path, "utf8")
  const parsed = ts.createSourceFile(path, originalSource,
    ts.ScriptTarget.Latest, true)
  const members = declarations(parsed)
  deepStrictEqual(members.map(({ member }) => ({
    start: member.getStart(parsed), end: member.end,
  })), approval.members, "runtime member inventory")
  const names = members.map(member => member.name)
  const source = extra ? originalSource
    .replace("| typeof three", "| typeof three | 4")
    .replaceAll("n === three ? two", "n === 4 ? three : n === three ? two") :
    originalSource
  return { source, names, approval }
}

const check = async (fixture: string) => {
  const { source, names, approval } = fixtureSource(fixture)
  const plainPath = join(root, fixture + "-plain.ts")
  const observedPath = join(root, fixture + "-observed.ts")
  writeFileSync(plainPath, source)
  writeFileSync(observedPath, instrument(source, names, approval.maxDepth))
  const plain = await import(pathToFileURL(plainPath).href)
  const observed = await import(pathToFileURL(observedPath).href)
  for (const name of names) {
    for (const digit of extra ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]) {
      strictEqual(observed[name](digit), plain[name](digit), "entry result")
      strictEqual(observed.counts.current, 0, "balanced call")
    }
  }
  deepStrictEqual(observed.counts.entries, observed.counts.exits,
    "balanced member entries and exits")
  deepStrictEqual(Object.keys(observed.counts.entries).sort(), names.sort(),
    "every member entered")
  strictEqual(observed.counts.maximum, approval.maxDepth, "tight maximum")
  strictEqual(observed.counts.current, 0, "final activation count")
}

await check("approved-countdown")
await check("approved-mutual")

// A new external caller may pass 10 to the number-domain fixture.
// The identical caller is rejected at the closed Digit entry boundary.
const externalCaller = (fixture: string, entry: string) => {
  const caller = join(root, fixture + "-external.ts")
  const module = "./projects/" + fixture + "/project/src/domain/known.js"
  writeFileSync(caller, `import { ${entry} } from "${module}"
const ten = 10
export const result = ${entry}(ten)
`)
  const program = ts.createProgram([caller], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true, noEmit: true, types: [], skipLibCheck: true,
  })
  return ts.getPreEmitDiagnostics(program).map(diagnostic => ({
    code: diagnostic.code, file: diagnostic.file?.fileName,
    text: diagnostic.file?.text.slice(diagnostic.start,
      (diagnostic.start ?? 0) + (diagnostic.length ?? 0)),
  }))
}
deepStrictEqual(externalCaller("caller-dependent", "walk"), [],
  "wide declared domain admits the new external caller")
deepStrictEqual(externalCaller("approved-countdown", "countdown"), [{
  code: 2345, file: join(root, "approved-countdown-external.ts"), text: "ten",
}], "closed declared domain rejects the new external caller")
console.log("2 finite-domain activation checks")
