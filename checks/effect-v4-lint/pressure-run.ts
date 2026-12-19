import { spawnSync } from "node:child_process"
import { strictEqual } from "node:assert/strict"

const run = spawnSync("bun", ["graph-pressure.ts"], {
  encoding: "utf8", timeout: 300_000, maxBuffer: 8 * 1024 * 1024,
})
strictEqual(run.error?.code === "ETIMEDOUT", false, "graph pressure timeout")
if (run.error) throw run.error
strictEqual(run.signal, null, "graph pressure child signal")
process.stdout.write(run.stdout)
process.stderr.write(run.stderr)
if (run.status !== 0) process.exit(run.status ?? 2)
const [graph, ast] = run.stdout.trim().split("\n").map(line => JSON.parse(line))
strictEqual(graph.nodes, 100_000, "graph pressure size")
strictEqual(graph.witnessEdges, 100_000, "graph pressure witness size")
strictEqual(ast.flatSize, 2_000, "flat AST size")
strictEqual(ast.depth, 10_000, "deep AST size")
strictEqual(graph.bun, "1.3.6", "graph pressure engine")
