import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  sourceRoot: "code/main",
  testRoot: "spec/examples",
  toolRoots: ["scripts/tools"],
  layers: { domain: [], runtime: ["domain"], adapter: ["domain", "runtime"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: ["node:fs", "fixture-test"], adapter: [] },
  testImports: ["fixture-test"],
  foreignModules: ["code/main/runtime/foreign.ts", "code/main/runtime/foreign-negative.ts"],
  vocabularies: [
    { constant: "Channel", module: "code/main/domain/channels.ts", names: ["email"] },
    { constant: "Priority", module: "spec/examples/priority.ts", names: ["urgent"] },
  ],
})
