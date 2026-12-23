import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], runtime: ["domain"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: ["node:fs"] },
  testImports: [],
  vocabularies: [
    { constant: "Channel", module: "src/domain/channels.ts", names: ["email"] },
    { constant: "Priority", module: "test/priority.ts", names: ["urgent"] },
  ],
})
