import { fileURLToPath } from "node:url"
import { buildConfig } from "../../../bundle/eslint.rules.js"

export default buildConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], features: ["domain"] },
  coreLayers: ["domain"],
  boundedRecursions: [
  {
    "ruleId": "rigor/no-unbounded-recursion",
    "file": "src/domain/known.ts",
    "sha256": "7fa337397adfa1bec982c0891b1a3dce216e49c676fdfdef094e8686d1f1da45",
    "members": [
      {
        "start": 151,
        "end": 252
      }
    ],
    "recursiveEdges": [
      {
        "from": {
          "start": 151,
          "end": 252
        },
        "to": {
          "start": 151,
          "end": 252
        },
        "site": {
          "start": 202,
          "end": 250
        },
        "origin": {
          "start": 202,
          "end": 250
        },
        "kind": "call"
      }
    ],
    "entryEdges": [],
    "maxDepth": 4,
    "reason": "finite digit domain",
    "invariant": "Each entry takes a Digit, exactly 0, 1, 2 or 3. No state or callbacks.",
    "decrease": "Each call decreases n by one until zero; at most three recursive calls and four activations.",
    "evidence": "synthetic-fixture",
    "invariantFiles": []
  }
],
})
