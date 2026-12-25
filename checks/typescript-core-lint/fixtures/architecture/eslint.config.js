import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], runtime: ["domain"], adapter: ["domain", "runtime"] },
  coreLayers: ["domain"],
  externalImports: {
    domain: [],
    runtime: ["node:path", "typescript", "allowed-ambient", "effect"],
    adapter: [],
  },
  testImports: ["only-test"],
  toolRoots: ["tools"],
  effectRoots: ["src/runtime/effect"],
})
