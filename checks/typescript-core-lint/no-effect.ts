import { readdirSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

for (const name of readdirSync("bundle").filter((file) => file.endsWith(".js"))) {
  const file = resolve("bundle", name)
  const require = createRequire(file)
  let effect: string | undefined
  try {
    effect = require.resolve("effect")
  } catch (error) {
    if ((error as { code?: string }).code !== "MODULE_NOT_FOUND") throw error
  }
  if (effect !== undefined) throw new Error(`${name} resolves effect at ${effect}`)
  // The audit command has a top-level CLI entry point. With no flags it
  // reports invalid input and exits 2, after its modules have loaded.
  if (name === "recursion.audit.js") {
    const result = Bun.spawnSync([process.execPath, "--no-install", file])
    if (result.exitCode !== 2 || JSON.parse(result.stdout.toString()).outcome !== "invalid") {
      throw new Error(`${name} did not load: ${result.stderr.toString()}`)
    }
  } else {
    await import(pathToFileURL(file).href)
  }
}
