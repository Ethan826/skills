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

Loop statements are errors outside configured test files. Replace
recursive traversals with stack-safe combinators such as `Array.unfold`,
`Array.reduce`, `Array.reduceRight` and `Iterable.unfold`. The fixed-bound
admission procedure below applies to `rigor/no-unbounded-recursion`.

## Bare identity values

Three severity-2 `no-restricted-syntax` rules enforce named identities
in every linted `.ts` file outside `testFiles`, including tools,
non-core layers and closed vocabulary modules.

- Empty strings in value positions, including an empty template literal
  with no expressions and empty raw text. A string literal type such as
  `type Token = ""` is allowed. Templates such as
  `` `info,${key},${value}` `` stay allowed because their text and
  interpolation express the string's structure directly.
  Empty-string keys in interfaces and type literals stay clean because
  they are type positions, and empty-string keys in object literals and
  classes are written as `[String.empty]` because they are value positions.
- Empty array expressions, including an initializer or a return value.
- Bare `0`, `1`, `true`, `false`, `""`, an empty template, `[]` or
  `{}` as fold seeds. The selectors recognize `xs.reduce(f, seed)`,
  `xs.reduceRight(f, seed)`, and the data-first and data-last forms of
  `Array.reduce`, `Array.reduceRight` and `Iterable.reduce`, including
  configured module aliases.

Each matched identity gets one message. The context determines the
replacement.

| Context | Message |
|---|---|
| General empty string, including fallback functions, removal, table values and results | Use String.empty. |
| Conditional branch | Use Boolean.match with String.empty. |
| Join with an empty separator | Use String.ReducerConcat.combineAll. |
| Nullish fallback | Use an Option, or String.empty. |
| Equality or inequality with an empty string | Use String.isEmpty or String.isNonEmpty. |
| Empty array | Use Arr.empty() (the Array module or its configured alias). |
| Fold seed | Use the reducer's combineAll (such as Number.ReducerSum or Number.ReducerMax), or a named seed fixed by the domain. |

Counts, indexes and bounds such as `outs: 0`, `count === 0` and
`Schema.isGreaterThan(0)` stay allowed. The named-number rule still
applies to other numbers. An empty class body, empty struct fields
and joins with a real separator stay allowed by these selectors.

Review a counter started with `let total = 0` or `offset = 0`, since
syntax cannot distinguish its identity from an index. Empty objects
outside recognized fold seeds, numeric or Boolean identities outside
recognized fold seeds, and identities hidden behind badly named
constants also require review. The fold and join recognition is
name-based. Computed member names, destructured functions and unlisted
module aliases can escape the contextual message.

Keep `testFiles` globs restricted to test code. Production tooling
listed there escapes all three identity rules and the string concatenation
rule.

## String concatenation

`rigor/no-string-concatenation` reports an error on `+` and `+=` in every
linted `.ts` file outside `testFiles` when either operand is string-like.
The TypeScript checker recognizes strings, string literal types, template
literal types, string mapping types and string enum members. The rule
also checks members of unions and intersections and constraints of type
parameters recursively.

The message is "Join strings with String.ReducerConcat.combineAll([...]),
or a template literal with text and string expressions."
Use `String.ReducerConcat.combineAll([a, b])` or a template such as
`` `item:${a},${b}` `` when both values are strings. Convert numbers
explicitly, as in `` `count:${n.toString()}` `` or
`String.ReducerConcat.combineAll([a, n.toString()])`.
`@typescript-eslint/restrict-template-expressions` rejects a bare number
in a template.

`@typescript-eslint/restrict-plus-operands` already reports mixed
string and number operands and operands typed as `any` or `unknown`.
Both rules can report the same expression, and the concatenation rule
continues to report it if a consumer disables restrict-plus-operands.
When neither operand has a string-like type visible to the checker,
the concatenation rule has no evidence of a string join. Two `any`
operands, `any` with a number, two numbers, and unconstrained type
parameters paired with other non-string-like types escape this rule.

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
run. The house style forbids inline suppression in every file, including
extensions these settings do not cover.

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
5. Have the owner review any remaining recursion and select the external
   approval manifest. Run the mandatory uncached recursion audit and the
   ordinary lint command below on every project check.

## Options

| Option | Required | Meaning |
|---|---|---|
| `tsconfigRootDir` | yes | Directory of the tsconfig for type-aware rules. |
| `layers` | yes | Layer directories under `sourceRoot`, each mapped to the layers it may import. A layer missing from another's list may not be imported by it. decision-core-architecture's onion generator (`diagram/onion.ts`) returns the same shape from `layerTable(spec)`, so a project's drift test can compare the drawing with this option. |
| `coreLayers` | yes | Layers that also ban native methods, null checks, native `Set` and `Map`, and platform imports. |
| `vocabularies` | no | `{ constant, module, names }` for each closed vocabulary. The names may appear as string literals only in `module`. Add a vocabulary's names when you add the vocabulary. |
| `aliases` | no | Names Effect modules are imported under, such as `{ Array: ["Arr"], Schema: ["S"] }`. They are exempt from the native-method ban and count as their module names in the contextual syntax bans, including identity folds and joins. |
| `sourceRoot` | no | Directory holding the layer directories; default `src`. Use a nonempty project-relative POSIX path without empty segments, `.`, `..`, glob syntax or backslashes. |
| `testFiles` | no | Test code only; default `test/**/*.ts`. Tests are exempt from the identity and string concatenation rules. They keep the failure, asynchrony, Effect and vocabulary bans. The recursion rule still applies to `.ts` files under `sourceRoot`. Both comment rules apply to `.ts` tests too: an inline directive has no effect there, and `@ts-expect-error`, `@ts-ignore` and `@ts-nocheck` are errors. A glob that matches another extension (such as `test/**/*.js`) gets the test rules without either comment rule. |
| `platformImports` | no | Import patterns banned in core layers; default `node:*`, `bun`, `bun:*`. |
| `project` | no | tsconfig paths; default `./tsconfig.json`. |
| `ignores` | no | Extra ignore globs. |
| `boundedRecursions` | no | Mirror of the owner-reviewed external approval manifest's array. Defaults to an empty array. Each record identifies one cyclic component and its fixed maximum depth. |

`buildConfig` throws on a layer table that names an unknown layer and on a
vocabulary with no names.

## TypeScript core builder (S09b1a)

`buildTypeScriptConfig` is exported from `eslint.rules.js`. Copy and
verify the runtime bundle as above. The five pinned lint packages suffice
for this builder, which needs no `effect` package.

```js
import { fileURLToPath } from "node:url"
import { buildTypeScriptConfig } from "./lint-bundle/eslint.rules.js"

export default buildTypeScriptConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], runtime: ["domain"] },
  coreLayers: ["domain"],
  externalImports: { domain: [], runtime: ["node:fs"] },
  testImports: [],
})
```

All five options in the example are required. The builder validates the
layer names, edges and core layer list, along with the external and test
import lists.
`sourceRoot` (default `src`), `testRoot` (default `test`) and optional
`toolRoots` must be disjoint project-relative POSIX paths. Optional
`definitions`, `vocabularies`, `foreignModules`, `boundedRecursions`,
`effectRoots` and `entryPoints` default to empty lists.
`project` defaults to `["./tsconfig.json"]`. Invalid or unknown
options fail at config build time with a `TypeError` that includes the option path.

The typed ESLint presets, assertion and comment rules, function style,
arrow callback preference and throw ban apply to source, tests and tools.
The generic rules ban loops, try/catch, throw and JSON access, with
TypeScript-specific messages where applicable. The program run rule
checks Promise, async and await in TypeScript files outside the test root.
Every scope forbids eval, loose equality except comparisons with null,
and focused, skipped and todo test calls.
Closed vocabulary names are restricted outside their defining module.
Source and tools use named values for empty strings, empty arrays and
bare fold seeds (0, 1, Booleans, empty strings, empty arrays and empty objects).
Use a template literal or join with the named empty string for string
concatenation. Use `head` for an array's first item and destructure tuples.
Use a named parser for regex matches and a named emptiness test for arrays.
Array length remains available for quantities such as an arithmetic mean
or a check for exactly one item. Compose a call on a call with `pipe`.
Source and tools also forbid promise chains and additional mutating
methods. Pass a unary function directly as a callback when a forwarding
arrow has the same behavior.

The optional `foreignModules` list permits interoperation with native
APIs that throw or return promises.

```js
foreignModules: ["src/runtime/json-parse-wrapper.ts", "src/runtime/fetch-wrapper.ts"]
```

Each path must identify an existing `.ts` file under a declared, non-core
layer of `sourceRoot`. Paths must be distinct project-relative POSIX
paths. A vocabulary module, glob, directory or path through a symbolic
link is invalid. These files permit try/catch, async/await, Promise,
JSON and promise chains. All other rules apply, including the throw,
assertion, suppression, loop, mutation and layer import rules.
Review each export for a `Result` return value or a promise of one and
verify that no exception escapes. The lint cannot check the project's
choice of `Result` type or exception handling.

The additional mutation rule checks these library receiver types and their
base types.

- Typed arrays forbid `copyWithin`, `fill`, `reverse`, `set` and `sort`.
- Date forbids `setDate`, `setFullYear`, `setHours`, `setMilliseconds`,
  `setMinutes`, `setMonth`, `setSeconds`, `setTime` and the UTC forms of
  the first seven setters.
- WeakMap forbids `delete` and `set`. WeakSet forbids `add` and `delete`.
- URLSearchParams forbids `append`, `delete`, `set` and `sort`.
- Reflect forbids `defineProperty`, `deleteProperty`, `set` and `setPrototypeOf`.

The checker must resolve the receiver or a base type to a declaration in
a default library file. Project types with the same names are legal.
Dynamic member names, extracted methods and structural substitutes can
escape the check.

The promise chain rule uses the checker's awaited type for calls to
`then`, `catch` and `finally`. It covers PromiseLike and subclasses.
An unrelated `then` method with no callback is legal. The chain rule checks
member calls and can miss indirect calls. The JSON selector misses
`globalThis.JSON` and renamed or destructured JSON.

The forwarding rule checks arrows passed directly as call arguments.
An arrow must have one plain, unannotated parameter, no return annotation
or type parameter and no async modifier. Its expression body or single
return must call an identifier with that parameter as the sole argument.
The identifier must refer to an import, parameter, function declaration
or an earlier const binding. Its type must have exactly one call signature
with exactly one required non-rest parameter, no type parameter and no
this parameter. Member callees, overloads, later const bindings and
functions with optional second parameters are legal. A direct call to an
async callee can qualify.

The test modifier rule checks calls rooted in named, renamed, default
or namespace imports from `testImports`. It rejects a final member
`only`, `skip` or `todo`. It also rejects those keys in object literal
arguments if another argument has a type with a call signature and the
key's value is anything other than literal false. Aliases created after
import, dynamic member names and options passed indirectly can escape the
check.

The optional `definitions` list names the exports allowed to implement
these operations.

```js
definitions: [
  { kind: "empty-string", file: "src/domain/text.ts", exportName: "empty" },
  { kind: "empty-readonly-array", file: "src/domain/list.ts", exportName: "emptyArray" },
  { kind: "head", file: "src/domain/list.ts", exportName: "head" },
  { kind: "is-empty", file: "src/domain/list.ts", exportName: "isReadonlyArrayEmpty" },
]
```

Each kind may appear once. Each entry specifies a project-relative `.ts`
file and a top-level `export const` with an initializer. The string
initializer is `""`. The empty array initializer is a zero-parameter
arrow returning `[]` directly. The head initializer is a one-parameter
arrow that takes its parameter's first item exactly once by
indexing, `.at(0)` or a first-item destructuring pattern. The emptiness
initializer is a one-parameter arrow with exactly one emptiness test on
its parameter's length. Only the operation of the declared kind in
that initializer is freed. Lint reports unmet declarations in files
it visits. S09b2's inventory will check that all declared files exist
and are linted. The project writes behavioral tests for its helpers
against Effect's `Array.head` and `Array.isReadonlyArrayEmpty`.

Array rules use the TypeScript checker, including tuple types,
array-like interfaces, union members and type parameter constraints.
Typed arrays such as `Uint8Array` and `Boolean(items.length)` are blind
spots. The rules skip `any` and `never` array receivers.

Tests may import Effect and run programs. Tests relax loops, let, mutation, empty values, bare fold seeds, array
destructuring, array emptiness tests, call-on-call composition, promise
chains and forwarding arrows.
They still forbid string concatenation and accessing the first array
or tuple item by index or `.at(0)`. Destructure the array or tuple in
tests. Indexed writes do not count as head reads. Tests retain the
vocabulary, assertion, comment and JSON access rules. Under
`sourceRoot`, the recursion and named-number rules apply.

### Import boundaries

`rigor/imports` checks import and re-export declarations, side-effect and
type imports, dynamic `import(...)`, TypeScript import types and
`import x = require(...)`. TypeScript resolves each literal specifier using
the project's compiler options and the import or require mode of that use.
The rule checks the real paths of importers and local targets, including
files reached through aliases or symbolic links. A local target beyond the
project root reports. If an importer resolves outside the project root, the
rule reports the file once and skips its imports. An unresolved specifier
reports too.

Node and Bun builtins, ambient modules, and files marked external by
TypeScript or found under `node_modules` count as external. Import a package
by its own name, including when TypeScript finds its declaration in
`@types`. A package alias reports in every scope. External lists use exact
names, so `effect` and `effect/Schema` need separate entries where the list
applies. Both spellings of a Node builtin count as its `node:` name. Bun
builtins keep `bun` or their `bun:` name. Core lists cannot name builtins or
`effect` and its subpaths.

| Importer | Local targets | External names |
| --- | --- | --- |
| Layer | The same layer and layers named in its `layers` entry | Its `externalImports` |
| Source outside declared layers | The file itself reports once | None |
| Tool | Source and tools | Any |
| Test | Source, tests and tools | `testImports`, Effect and any layer's declared external names |
| Elsewhere in the project | Anywhere in the project | Any |

Ordinary source cannot import a file inside an Effect root, even in its own
layer. Each re-export counts as a separate edge. Computed dynamic imports
report in source and tools. In tests and elsewhere, their targets escape
the check. The TypeScript ESLint rules also report standalone `require(...)`
and triple-slash path references. A locally declared `require` escapes the
require rule. The import rules only check modules ESLint visits and do not
inspect what an imported package does.

### Effect roots

```js
effectRoots: ["src/facade/effect"]
```

Each root must be an existing directory in a non-core layer or a tool
root. It may equal the layer directory or the tool root. Roots must be
distinct, disjoint project-relative POSIX paths with no symbolic links.
A root cannot contain foreign modules, vocabulary modules or definitions.
A layer with an Effect root must include `effect` or an `effect/*` subpath
in its `externalImports`.

Effect files allow call-on-call composition for idioms such as
`Schema.TaggedError<X>()(...)`. Review hand-applied data-last calls such as
`Result.mapError(f)(result)`. The other generic rules still apply.
Messages recommend `Array.head`, `Array.isReadonlyArrayEmpty`,
`String.empty`, `Array.empty()` and the reducer's `combineAll`. For string
concatenation, use `String.ReducerConcat.combineAll` or a template literal.

The overlay forbids `instanceof`, reading `_tag` or testing for it with
`in`, throwing Schema functions, `Option.getOrThrow` and
`Result.getOrThrow` forms, `Effect.promise` and inline Schema literals.
`Schema.Literals(Record.values(...))` also reports. Member selectors check
names as written. Renamed modules and computed member accesses can escape
them. The import rule for throwing members of `effect/Schema` checks
the original import name.

TypeScript files outside the Effect roots and the test root cannot import
`effect`, `effect/*` or `@effect/*`. The rule checks import and re-export declarations,
`import type`, literal dynamic imports, TypeScript import types and
`import x = require(...)`. Computed specifiers and standalone
`require(...)` calls fall outside this rule.

### Entry points

```js
entryPoints: [{ file: "src/program/main.ts", exportName: "main" }]
```

Declare at most one entry per file. Each path must identify an existing
`.ts` file in a non-core layer or a tool root. Test, foreign and vocabulary
modules and paths through symbolic links are invalid. Lint expects a
top-level `export const main` with an initializer in the declared file.
The initializer can run the program. A server can declare its
`ManagedRuntime` helper without any start statement.

An entry can also have one top-level expression statement that starts
it. Call `main()`, pass `main` as the first argument to a recognized
Effect runner, or use `main.pipe(runner)` or `pipe(main, runner)`.
The standalone `pipe` must come from `effect`. Each pipe form takes
exactly one step. Any start can have an `await` or `void` prefix.
Further arguments to a direct runner call cannot run anything. An empty
entry list describes a library. Outside tests, the run rule then rejects
every run it detects.

The run rule recognizes `runCallback`, `runFork`, `runPromise`,
`runPromiseExit`, `runSync` and `runSyncExit` on `Effect` and
`ManagedRuntime`, the six `With` forms on `Effect`, and `runMain` from
`@effect/*`. It checks declaration provenance, so renamed imports
still count. Value references count whether they call the function,
pass it as an argument or store it. Import and re-export specifiers
and type positions are exempt. The rule also checks
`await`, `for await`, async functions,
`new Promise`, `Promise.x`, `Promise` types and calls to `process.exit`
or assignments to `process.exitCode` on the global, `globalThis.process`
or an import from `node:process` or `process`. Calls to the named `exit`
import also count. Foreign modules keep their asynchrony exemption. An entry's
mutation rule permits the `process.exitCode` accessor, and the run rule
keeps the write inside the initializer.

Indirect runners can escape when the checker loses the original
declaration. The Promise forms do not cover `globalThis.Promise`,
renamed or destructured Promise, `PromiseLike` types or calls that
return promises without any listed form. The process check can miss
aliases made after import, destructuring and nonliteral property names.

This slice is part of an unreleased profile. S09b2b covers file inventory.
S09b3 and S09b4 cover the remaining checks and release work.

## Local callable cycles

`rigor/no-unbounded-recursion` is a severity-2 rule on every regular
`.ts` file under `sourceRoot`, including declaration files and files
matched by a test glob. It uses the TypeScript compiler program from
the typed ESLint parser. It records executable callable identities,
direct and constructor calls, and potential callback invocations
within the same module. Tail position also forms an invocation edge.
Each cyclic strongly connected component requires an exact reviewed
approval. An unapproved component yields an error at its first member
with the full internal and incoming edge inventories and a shortest cycle
witness. Missing type information or an unresolved supported target
fails analysis.

Every member of an approved component has one attached TSDoc tag on
its own line. A countdown has this form.

```ts
/**
 * @recursionBound 4 finite digit domain
 */
export const countdown = (n: Digit): number => {
  return n === 0 ? 0 : 1 + countdown(n === three ? two : n === two ? 1 : 0)
}
```

Use exactly one ASCII space between the tag token, decimal depth and
reason. Depth is an integer from 1 through 64 without a sign or leading
zero. The reason is nonempty, single-line text without surrounding
whitespace. All member tags must agree exactly. The tag block must be
the last leading comment before a function declaration implementation,
class method or constructor implementation, class property initialized
with an arrow or function expression, or single-declarator `const`
variable statement initialized with an arrow or function expression.
Overload signatures, object members, inline callbacks and IIFEs
cannot hold an approval tag. Move such recursion to an approvable
declaration. Tag-like text in strings and ordinary comments grants
no approval.

The external JSON manifest has schema version 1 and an array
`boundedRecursions`. Each record contains the following fields.

| Field | Required identity or proof |
|---|---|
| `ruleId` | `rigor/no-unbounded-recursion` |
| `file`, `sha256` | Project-relative POSIX source path and lowercase SHA-256 of its exact UTF-8 bytes. |
| `members` | Sorted, unique nonempty array of half-open UTF-16 callable spans `{start, end}`. |
| `recursiveEdges`, `entryEdges` | Exact sorted internal and incoming edge arrays from the audit's component. Each edge includes `from`, `to`, `site`, `origin` and `kind`. The module evaluation context is `"module"`. Incoming edges may be empty. |
| `maxDepth`, `reason` | The fixed ceiling and exact reason in every member tag. The depth includes initial and base-case activations. |
| `invariant` | Universal declared entry domain and closed representation invariants. |
| `decrease` | Finite measure, strict decrease and worst-case activation bound. |
| `evidence` | Identifier of the owner's review or proof record. |
| `invariantFiles` | Sorted unique array of other project-relative regular files and their SHA-256 digests, as `{file, sha256}`. Include every proof dependency. |

Order records by file and first member span. Order members by start
then end, and edges by site, origin, kind, target and source context.
The decoder rejects unknown fields, invalid paths, malformed hashes,
duplicate or unsorted records and inventories, and invalid proof text.
`buildConfig` throws on a malformed mirror. The audit also checks for
duplicate JSON keys in the external manifest.

The proof must cover every valid value of every declared entry type,
including other modules' calls, and all receiver, captured and module
state and potential re-entry. An assumption about current callers
cannot bound a declared wider domain. Pin closed constructor invariants
and the files that enforce them. A conservative ceiling is acceptable
if the proof establishes it and it is at most 64. The owner reviews
the invariant, decrease and worst case. The checker verifies the
record's identity and structure. The proof must also establish
termination. A fixed activation bound alone is insufficient.

The synthetic countdown record in the check suite illustrates the
full format with concrete spans and digests. Fixture evidence is
synthetic. [Manifest](../../../checks/effect-v4-lint/projects/approved-countdown/approvals.json)

For a consumer, pass the reviewed array to the config. This example
reads the external manifest selected by the owner's command.

```js
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { buildConfig } from "./lint-bundle/eslint.rules.js"

const approvals = JSON.parse(
  readFileSync(new URL("../approved.json", import.meta.url), "utf8")
)

export default buildConfig({
  tsconfigRootDir: fileURLToPath(new URL(".", import.meta.url)),
  layers: { domain: [], features: ["domain"] },
  coreLayers: ["domain"],
  boundedRecursions: approvals.boundedRecursions,
})
```

The local rule checks the source digest, tags and exact member and
edge inventories against this mirror. Faults have named severity-2
categories, including `malformed-tag`, `misplaced-tag`,
`duplicate-tag`, `acyclic-tag`, `missing-tag`,
`member-tag-mismatch`, `missing-record`, `stale-record` and
`unmatched-record`. Every member and edge span must end within the
source's UTF-16 length. The rule and audit report
`record-span-out-of-range` at line 1, column 1 for a span past that
length. The audit exits 1 for this source-dependent fault.
An unapproved component still reports
`unapproved-scc`. Records for the same file sharing any member span
fail decoding with `duplicate-record`. Disjoint incomplete member
sets fail local reconciliation as stale or unmatched records.

Run the project audit from the project root after verifying the bundle.
The owner selects a manifest outside the project's canonical realpath.
A project without approvals still supplies
`{"schemaVersion":1,"boundedRecursions":[]}` explicitly.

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
uncached lint results. It checks each effective mirror against the
external manifest, independently verifies exact record and physical
source and invariant file digests, and reconciles every record with
the scoped graph. It rejects ignored, deleted, unreadable or excluded
record files with `record-not-analyzed`. Every record must match an
observed component.

The audit gives the same report in CI and locally, except for the text
of fatal `Parsing error:` messages with a null rule ID. typescript-eslint
can word these messages differently when a tsconfig excludes a file.
Every other report field remains identical.

The private analysis parse passes `disallowAutomaticSingleRunInference: true`
to typescript-eslint and sets `TSESTREE_SINGLE_RUN=false` for the duration
of each synchronous parser call. An explicit environment override takes
precedence over the parser option. A single-run program created by the
private parse can otherwise be reused by ESLint's subsequent lint and cause
incorrect typed-rule results or a lint failure. The audit restores the
original environment value in `finally`, deleting the variable if it was
absent. ESLint uses the consumer's effective parser options and environment
for its own lint, and the audit records the consumer's options in the
configuration identity.

The audit is mandatory and uncached on every routine project check.
Invalid command or manifest input exits 2 first. Effective configuration
failure exits 2 next, with a finding for every record file that was
not analyzed. Reconciliation and other scoped obligation failures exit
1. Exit 0 means the scoped audit passed. The ordinary lint command
also enforces the other rules and zero warnings.

The external manifest selected by the owner's command establishes
authority. Until an independent trusted runner supplies host isolation,
the audit demonstrates agreement with that manifest. A process with
write access can edit the manifest. The report states this boundary.

The audit report includes the file census, per-file nodes, edges,
components, diagnostics, configuration and bundle identity, approved
components and approval count (including zero), and limit sites.
Each approved component lists its file, members, maximum depth, evidence
identifier and member, recursive-edge and incoming-edge counts.
The coordinator records the candidate tree and command, pinned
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
analysis incomplete and fails the gate. A successful audit establishes
that every supported cyclic component agrees with an exact reviewed
record. Runtime bounds and unsupported dispatch require review evidence.

## What it misses

Every rule group states its blind spots at the top of `eslint.rules.js`. Read
them before relying on a clean lint run.
