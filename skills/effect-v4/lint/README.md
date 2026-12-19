# Reference lint config

`eslint.rules.js` is an ESLint flat config for TypeScript with Effect v4 in
a decision-core application. It bans the patterns the effect-v4 skill
replaces (loops, `throw`, `try`, casts, `!`, `let`, mutation, judged by
the receiver's type, throwing Schema
calls, `Effect.run*` outside Program, `JSON`, `Promise` and `async`), the
native array, string and `Object` methods (except `Object.freeze`, which
no Effect module replaces) and the null checks in core
layers, imports that cross a layer edge, inline literals in `Schema.Literals`
and `Schema.Literal`, `Schema.Literals` over `Record.values`, and the
names of each closed vocabulary outside the
module that defines it.

In a `.ts` file, no comment can switch a check off. The config sets
`linterOptions.noInlineConfig`, so an inline ESLint directive
(`/* eslint-disable */`, `eslint-disable-line`, `eslint-disable-next-line`,
`/* eslint rule: off */`) has no effect, and ESLint reports a notice on its
line instead. It also sets `@typescript-eslint/ban-ts-comment` so that
`@ts-expect-error`, `@ts-ignore` and `@ts-nocheck` are lint errors whatever
their description. Both rules cover `.ts` files only, in source and tests.
If you pass a `testFiles` glob or a vocabulary `module` that matches
another extension (such as `test/**/*.js`), that object's rules apply there
without either comment rule, so an inline directive in such a file can
still silence a ban such as the one on `throw`. ESLint reports the notice
as a warning, so run it with `--max-warnings 0` for the notice to fail the
run.

It was checked with eslint 10.16.0, @eslint/js 10.0.1, typescript-eslint
8.74.0, eslint-plugin-functional 10.0.1, TypeScript 6.0.3 and effect 4.2.1;
`checks/effect-v4-lint` in the skills repository lints must-fail fixtures
with it. Pin the same versions, or rerun that check after moving them.
typescript-eslint 8.74.0 declares support for TypeScript below 6.1 and
throws "typescript-eslint does not support TS 7.0." under 7.0.2, so keep
the lint install on TypeScript 6.0.3 even where the project compiles with 7.

Coming from eslint 9: `js.configs.recommended` in @eslint/js 10 also
turns on `no-unassigned-vars`, `no-useless-assignment` and
`preserve-caught-error`, and `/* eslint-env */` comments are now reported
as errors. ESLint 10 also finds `eslint.config.js` by searching upward from
each linted file rather than from the working directory.

## Copying it into a project

1. Copy `bundle.json` and every runtime file it lists, byte for byte, into a
   dedicated directory such as `lint-bundle/`. Record the skills repository
   commit, the manifest SHA-256 and each runtime file's SHA-256 in an
   owner-trusted lock outside that directory. Verify the complete inventory
   and hashes against the lock before importing any of the bundle, including
   its verifier. The manifest excludes its own digest.
2. Install the five packages above at exact versions, plus `effect`.
3. Write `eslint.config.js`:

```js
import { fileURLToPath } from "node:url"
import { buildConfig } from "./lint-bundle/eslint.rules.js"

export default buildConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: {
    domain: [],
    features: ["domain"],
    format: ["domain"],
    runtime: ["domain"],
    program: ["domain", "features", "format", "runtime"],
    facade: ["domain", "features", "format", "program"],
  },
  coreLayers: ["domain", "features", "format"],
  vocabularies: [
    { constant: "Client", module: "src/domain/clients.ts", names: ["claude", "codex"] },
    { constant: "Role", module: "src/domain/roles.ts", names: ["implementer", "reviewer", "corrector"] },
  ],
  aliases: { Array: ["Arr"], Schema: ["S"] },
  ignores: ["lint-fixtures/**"],
})
```

   The example is one project's settings; replace each value with yours.
4. Port `checks/effect-v4-lint/fixtures` into the project with its own
   names, and run them in its tests, so the project's copy is seen to fail
   (gate-integrity). Remove the project's inline ESLint directives and its
   `@ts-expect-error`, `@ts-ignore` and `@ts-nocheck` comments, and fix
   what they hid.

## Options

| Option | Required | Meaning |
|---|---|---|
| `tsconfigRootDir` | yes | Directory of the tsconfig for type-aware rules. |
| `layers` | yes | Layer directories under `sourceRoot`, each mapped to the layers it may import. A layer missing from another's list may not be imported by it. decision-core-architecture's onion generator (`diagram/onion.ts`) returns the same shape from `layerTable(spec)`, so a project's drift test can compare the drawing with this option. |
| `coreLayers` | yes | Layers that also ban native methods, null checks, native `Set` and `Map`, and platform imports. |
| `vocabularies` | no | `{ constant, module, names }` for each closed vocabulary. The names may appear as string literals only in `module`. Add a vocabulary's names when you add the vocabulary. |
| `aliases` | no | Names Effect modules are imported under, such as `{ Array: ["Arr"], Schema: ["S"] }`. They are exempt from the native-method ban and count as `Schema`, `Effect`, `Option` and `Result` in the other bans. |
| `sourceRoot` | no | Directory holding the layer directories; default `src`. Use a nonempty project-relative POSIX path without empty segments, `.`, `..`, glob syntax or backslashes. |
| `testFiles` | no | Test globs; default `test/**/*.ts`. Tests keep the failure, asynchrony, Effect and vocabulary bans and drop the rest. Both comment rules apply to `.ts` tests too: an inline directive has no effect there, and `@ts-expect-error`, `@ts-ignore` and `@ts-nocheck` are errors. A glob that matches another extension (such as `test/**/*.js`) gets the test rules without either comment rule. |
| `platformImports` | no | Import patterns banned in core layers; default `node:*`, `bun`, `bun:*`. |
| `project` | no | tsconfig paths; default `./tsconfig.json`. |
| `ignores` | no | Extra ignore globs. |
| `boundedRecursions` | no | Empty array. This detector version rejects every resolved cyclic component. |

`buildConfig` throws on a layer table that names an unknown layer and on a
vocabulary with no names.

## Local callable cycles

`rigor/no-unbounded-recursion` is a severity-2 rule on every regular
`.ts` file under `sourceRoot`, including declaration files and files
matched by a test glob. It uses the TypeScript compiler program from
the typed ESLint parser. It records executable callable identities,
direct and constructor calls, and potential callback invocations
within the same module. Tail position also forms an invocation edge.
Each cyclic strongly connected component yields an error at its first
member with the full internal and incoming edge inventories and a
shortest cycle witness. Missing type information or an unresolved
supported target fails analysis.

Run the project audit from the project root after verifying the bundle.
Here the approvals file is outside the project and contains exactly the
v1 empty manifest, `{"schemaVersion":1,"boundedRecursions":[]}`.

```sh
bun lint-bundle/recursion.audit.js --root . --source-root src \
  --approvals ../approved.json --min-files 25 \
  --expect-file src/domain/known.ts
bun node_modules/eslint/bin/eslint.js --max-warnings 0 "src/**/*.ts" "test/**/*.ts"
```

Use the project's reviewed scan floor and named members. Repeat
`--expect-file` for each named member. The audit enumerates the physical
source tree independently, rejects symbolic links and nonregular entries,
reads strict UTF-8 without a byte-order mark, and inventories other
extensions. It uses ESLint's ordinary file-relative configuration lookup
for each exact scoped file, checks the effective rule, options and typed
parser, and compares independently analyzed diagnostics with actual
uncached lint results. Exit 0 means the scoped audit passed, exit 1 means
a scoped obligation failed, and exit 2 means invalid tool, command or
configuration input. The ordinary lint command also enforces the other
rules and zero warnings.

The audit report includes the file census, per-file nodes, edges,
components, diagnostics, configuration and bundle identity, and limit
sites. The coordinator records the candidate tree and command, pinned
versions, exact report, dispositions of the limits and unscanned source
kinds, and unresolved review obligations.
The effective configuration identity uses project-relative parser paths
and rule root after checking their actual canonical values. Raw tool
failure messages are kept in classified tool details.

The detector's claim is confined to the supported local graph. Limit
sites include external calls, parameters and stored or returned
callables, mutable or computed targets, implicit constructors, accessors,
open virtual dispatch, structural implementations, reflection and
tagged templates. Explicit local inheritance relationships contribute
possible override targets. Further runtime dispatch is a review
boundary. A complete graph can contain reviewed limits. A missing
member on a receiver with a resolved library type is an external-flow
limit. Implicit constructor invocation limits include the inspected
local call and callback targets, sites and origins. A missing
program, unreadable source or unresolved supported target makes the
analysis incomplete and fails the gate. A clean graph establishes the
absence of cycles in the supported graph. Termination and runtime
call-stack bounds require further evidence.

## What it misses

Every rule group states its blind spots at the top of `eslint.rules.js`. Read
them before relying on a clean lint run.
