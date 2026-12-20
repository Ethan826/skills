// Observe the pinned parser's inference in the process that runs the audit
// or ESLint CLI. Resolving through the parser selects its own estree version.
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const tseslintRequire = createRequire(require.resolve("typescript-eslint"))
const parserRequire = createRequire(tseslintRequire.resolve("@typescript-eslint/parser"))
const estree = dirname(parserRequire.resolve(
  "@typescript-eslint/typescript-estree"))
const { inferSingleRun } = require(join(estree,
  "parseSettings/inferSingleRun.js"))

console.error("recursion inferred single run: " +
  inferSingleRun({ project: true }))
