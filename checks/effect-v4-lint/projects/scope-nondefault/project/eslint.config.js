import { fileURLToPath } from "node:url"
import { buildConfig } from "../../../bundle/eslint.rules.js"

export default buildConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], format: ["domain"], facade: ["domain"] },
  sourceRoot: "core",
  testFiles: ["core/test/**/*.ts", "test/**/*.ts"],
  vocabularies: [{ constant: "Vocabulary", module: "core/domain/vocabulary.ts", names: ["label"] }],
  coreLayers: ["domain"],
})
