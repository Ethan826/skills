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
    "sha256": "60552b81d300ae6dcb56c112be8ecada99cf8f2b73c3eab2700701ee70a4b1ec",
    "members": [
      {
        "start": 146,
        "end": 243
      },
      {
        "start": 314,
        "end": 410
      }
    ],
    "recursiveEdges": [
      {
        "from": {
          "start": 146,
          "end": 243
        },
        "to": {
          "start": 314,
          "end": 410
        },
        "site": {
          "start": 197,
          "end": 241
        },
        "origin": {
          "start": 197,
          "end": 241
        },
        "kind": "call"
      },
      {
        "from": {
          "start": 314,
          "end": 410
        },
        "to": {
          "start": 146,
          "end": 243
        },
        "site": {
          "start": 365,
          "end": 408
        },
        "origin": {
          "start": 365,
          "end": 408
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
