import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [] },
  coreLayers: ["domain"],
  externalImports: { domain: [] },
  testImports: [],
  definitions: [{"kind":"head","file":"src/domain/definition.ts","exportName":"head"},{"kind":"is-empty","file":"src/domain/definition.ts","exportName":"isEmpty"}],
})
