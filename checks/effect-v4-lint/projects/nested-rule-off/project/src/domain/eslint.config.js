import { fileURLToPath } from "node:url"
import { buildConfig } from "../../../../../bundle/eslint.rules.js"

export default [...buildConfig({
  tsconfigRootDir: fileURLToPath(new URL("../..", import.meta.url)),
  layers: { domain: [], features: ["domain"] },
  coreLayers: ["domain"],
}), { rules: { "rigor/no-unbounded-recursion": "off" } }]
