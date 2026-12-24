import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../../bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [] },
  coreLayers: ["domain"],
  externalImports: { domain: [] },
  testImports: [],
  definitions: [{"kind":"empty-string","file":"src/domain/definition.ts","exportName":"empty"},{"kind":"empty-readonly-array","file":"src/domain/definition.ts","exportName":"emptyArray"},{"kind":"head","file":"src/domain/definition.ts","exportName":"head"},{"kind":"is-empty","file":"src/domain/definition.ts","exportName":"isEmpty"}],
})
