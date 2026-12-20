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
    "sha256": "1bcd39d35f06bf51ecef6ae818a74617ee84d97f1c0c4d1caa431750ca4ee07a",
    "members": [
      {
        "start": 154,
        "end": 255
      }
    ],
    "recursiveEdges": [
      {
        "from": {
          "start": 154,
          "end": 255
        },
        "to": {
          "start": 154,
          "end": 255
        },
        "site": {
          "start": 205,
          "end": 253
        },
        "origin": {
          "start": 205,
          "end": 253
        },
        "kind": "call"
      }
    ],
    "entryEdges": [],
    "maxDepth": 4,
    "reason": "finite digit domain",
    "invariant": "Digit is the pinned exported union in types.ts; two and three are immutable. No state or callbacks.",
    "decrease": "Each call decreases n by one until zero; at most three recursive calls and four activations.",
    "evidence": "synthetic-fixture",
    "invariantFiles": [
      {
        "file": "src/domain/types.ts",
        "sha256": "0d3de7778eaca0982afd5ef21af02f0f74f35a27e7260bb18771459351257204"
      }
    ]
  },
  {
    "ruleId": "rigor/no-unbounded-recursion",
    "file": "src/domain/second.ts",
    "sha256": "911b1a92a383203f0e1cd8bf75c0c38308ab3174033e9a0c540b54157890e2b2",
    "members": [
      {
        "start": 151,
        "end": 249
      }
    ],
    "recursiveEdges": [
      {
        "from": {
          "start": 151,
          "end": 249
        },
        "to": {
          "start": 151,
          "end": 249
        },
        "site": {
          "start": 202,
          "end": 247
        },
        "origin": {
          "start": 202,
          "end": 247
        },
        "kind": "call"
      }
    ],
    "entryEdges": [],
    "maxDepth": 4,
    "reason": "finite digit domain",
    "invariant": "Digit is the pinned exported union in types.ts; two and three are immutable. No state or callbacks.",
    "decrease": "Each call decreases n by one until zero; at most three recursive calls and four activations.",
    "evidence": "synthetic-fixture",
    "invariantFiles": [
      {
        "file": "src/domain/types.ts",
        "sha256": "0d3de7778eaca0982afd5ef21af02f0f74f35a27e7260bb18771459351257204"
      }
    ]
  }
],
})
