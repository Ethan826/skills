// The flat chain and ring share the same 100,000 callable identities.
// A recursive DFS or recursive witness reconstruction can exhaust the stack
// on either graph even though the source nodes are individually shallow.
import { deepStrictEqual, strictEqual } from "node:assert/strict"
import { cyclicComponents } from "./bundle/recursion.graph.js"
import { context } from "./bundle/recursion.model.js"
import { scan } from "./bundle/recursion.walk.js"
import ts from "typescript"

const size = 100_000
const nodes = Array.from({ length: size }, (_, index) => ({
  start: index * 2,
  end: index * 2 + 1,
}))
const edge = (index: number, target: number) => ({
  from: nodes[index]!,
  to: nodes[target]!,
  site: nodes[index]!,
  origin: nodes[index]!,
  kind: "call" as const,
})
const chain = nodes.slice(0, -1).map((_, index) => edge(index, index + 1))
const ring = [...chain, edge(size - 1, 0)]

try {
  deepStrictEqual(cyclicComponents(nodes, chain), [], "acyclic chain")
  const components = cyclicComponents(nodes, ring)
  strictEqual(components.length, 1, "ring component count")
  const component = components[0]!
  deepStrictEqual(component.members, nodes, "ring members")
  deepStrictEqual(component.edges, ring, "ring internal edges")
  deepStrictEqual(component.entries, [], "ring entry edges")
  deepStrictEqual(component.witness, ring, "ring cycle witness")
} catch (error) {
  if (error instanceof RangeError && /stack/i.test(error.message)) {
    console.error("graph traversal exhausted stack")
    process.exit(1)
  }
  throw error
}
console.log(JSON.stringify({ nodes: size, chainEdges: size - 1,
  ringEdges: size, ringComponents: 1, witnessEdges: size,
  bun: Bun.version }))

// Exercise the actual AST walker with a flat parser input and a deep
// synthetic expression, keeping compiler recursion outside the pressure test.
const flatSize = 2_000
const text = Array.from({ length: flatSize }, (_, index) =>
  `const callable${index} = () => 0`).join("\n")
const flat = ts.createSourceFile("flat.ts", text, ts.ScriptTarget.ES2022, true)
const program = ts.createProgram([], { noLib: true })
const analysis = context(program, flat, "flat.ts")
scan(analysis)
strictEqual(analysis.nodes.size, flatSize, "flat AST callable count")
const depth = 10_000
let expression: ts.Expression = ts.factory.createNumericLiteral(0)
for (let index = 0; index < depth; index++) {
  expression = ts.factory.createParenthesizedExpression(expression)
}
const statement = ts.factory.createExpressionStatement(expression)
const synthetic = ts.factory.updateSourceFile(flat, [statement])
const sites = scan(context(program, synthetic, "synthetic.ts"))
strictEqual(sites.length, depth + 1, "deep AST expression count")
console.log(JSON.stringify({ flatSize, depth, bun: Bun.version }))
