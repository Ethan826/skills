import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  sourceRoot: "code/main",
  testRoot: "spec/examples",
  toolRoots: ["scripts/tools"],
  layers: { domain: [], runtime: ["domain"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: ["node:fs"] },
  testImports: [],
  vocabularies: [
    { constant: "Channel", module: "code/main/domain/channels.ts", names: ["email"] },
    { constant: "Priority", module: "spec/examples/priority.ts", names: ["urgent"] },
  ],
})
