import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], runtime: ["domain"], adapter: ["domain", "runtime"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: ["node:fs", "fixture-test"], adapter: [] },
  testImports: ["fixture-test"],
  foreignModules: ["src/runtime/foreign.ts", "src/runtime/foreign-negative.ts"],
  vocabularies: [
    { constant: "Channel", module: "src/domain/channels.ts", names: ["email"] },
    { constant: "Priority", module: "test/priority.ts", names: ["urgent"] },
  ],
})
