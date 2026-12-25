import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "../bundle/eslint.rules.js"

const options = {
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], facade: ["domain"], program: ["domain", "facade"] },
  coreLayers: ["domain"],
  externalImports: {
    domain: [],
    facade: ["effect", "effect/Effect", "effect/Schema", "@effect/platform-node"],
    program: ["effect", "effect/Effect", "@effect/platform-node", "node:process"],
  },
  testImports: [],
  toolRoots: ["tools"],
  effectRoots: ["src/facade/effect", "src/program/effect", "tools/effect"],
  foreignModules: ["src/facade/foreign.ts"],
  definitions: [{ kind: "empty-string", file: "src/domain/text.ts", exportName: "empty" }],
}

const entries = (files) => files.map((file) => ({ file, exportName: "main" }))
export const twoEntryFiles = ["src/program/promise.ts", "src/program/effect/managed.ts"]
const twoEntries = entries(twoEntryFiles)
export const twoEntryConfig = buildTypeScriptConfig({ ...options, entryPoints: twoEntries })

export default buildTypeScriptConfig({
  ...options,
  entryPoints: [
    ...twoEntries,
    ...entries([
      "src/program/exit-write.ts",
      "src/program/effect/platform.ts",
      "src/program/effect/placement.ts",
      "src/program/effect/pipe-function.ts",
      "src/program/effect/pipe-member.ts",
      "src/program/effect/second-await.ts",
      "src/program/effect/second-void.ts",
      "src/program/missing.ts",
      "src/program/alias.ts",
      "src/program/re-export.ts",
      "src/program/type-only.ts",
      "src/program/uninitialized.ts",
    ]),
  ],
})
