# S09b2a task: check each import where it resolves

Approved task (owner, 2026-12-25: "Yes" to the three decisions at the end, to
this commit and to its task review). Tranche `rigor-core-imports`. Base: the
commit that adds this file on branch `rigor-core-profile`, above e05cb50
(S09b1b3, rebased onto v6.0.0). The plan's S09b2 holds two jobs that can be tested
apart. This task is the lint rule. S09b2b is the audit that compares the files
on disk with the files the compiler and the linter saw. No slice is a released
profile.

## Problem (measured at e05cb50 with a probe project)

`buildTypeScriptConfig` checks layers by matching directory names in the text
of an import. In the probe, `domain` is a core layer that may import nothing.

| In `src/domain` | Today |
|---|---|
| `import ... from "../runtime/value.ts"`, or `value.js` | reported |
| the same file through tsconfig `paths` (`@run/value.ts`) | passes |
| the same file through package.json `imports` (`#rt/value.ts`) | passes |
| `import("../runtime/value.ts")` | passes |
| `import("../runtime/value.ts").Value` as a type | passes |
| `import(name)` with a variable | passes |
| a file in `test` or `tools` | passes |
| a file in `src` outside every declared layer | passes |
| `import ts from "typescript"`, which `externalImports` does not list | passes |
| `import { join } from "path"` | passes, although `node:path` is refused |
| `./runtime/near.ts`, a folder inside `domain` | reported, wrongly |

1. `externalImports` is validated and never enforced. In `src/runtime`, which
   declares only `node:path`, an import of `node:fs` passes.
2. A file outside every declared layer has no layer rule of its own.
3. The process check misses `import process from "process"`,
   `globalThis.process.exit()`, and `exit(0)` with `exit` imported from
   `node:process` (gate review my13q31b-etx94j, F1).
4. `checks/typescript-core-lint/run.sh` cannot run in an editor's sandbox: its
   Python here-document needs the system temporary directory.

`import x = require(...)` and `/// <reference path>` are already reported by
typescript-eslint, and stay so.

## Method

TypeScript's own resolver decides where an import goes: `ts.resolveModuleName`
with the mode from `ts.getModeForUsageLocation`. Both are public in 6.0.3. In
the probe they resolve each local form above to `src/runtime/value.ts`, and
mark `typescript` as external. The rule never decides from the spelling of a
relative path. No new dependency.

## The rule, `rigor/imports`

It covers every `.ts` file of the project. It reads import and re-export
declarations (`import type` and side-effect imports among them), `import(...)`,
TypeScript import types and `import x = require(...)`.

First it classifies the target:

- An external target is a Node or Bun builtin, a package the resolver marks as
  external, or an ambient module. Its name is the specifier as written, and a
  builtin's name always has its `node:` prefix, so `path` counts as
  `node:path`.
- A local target is any other resolved file, by its real path. Its place is a layer,
  the test root, a tool root, `sourceRoot` outside every layer, or elsewhere.
- A target that does not resolve is reported.

Then it checks the edge:

| From | May import locally | May import from outside |
|---|---|---|
| a layer | its own layer, and the layers its `layers` entry lists | the names in its `externalImports` |
| `sourceRoot` outside every layer | nothing: the file itself is reported once | nothing |
| a tool root | source, tools | anything |
| the test root | source, tests, tools | `testImports`, Effect, and the names any layer declares |
| elsewhere in the project | anything in the project | anything |

- Source and tools never import a test.
- Source outside the Effect roots never imports a file inside one, in its own
  layer or another. Every edge is checked, so a chain of re-exports is caught
  at the link that enters the root.
- A type import counts like any other.
- `import(...)` with a computed argument is reported in source and tools.
- A local target outside the project's real root is reported.

Messages name the importing layer, the target's place and what is allowed.

## Rulings (coordinator, proposed)

- T1. The rule replaces the layer and platform patterns of
  `no-restricted-imports` in `buildTypeScriptConfig`. The import names of
  throwing Schema functions stay there. `buildConfig` does not change, and the
  committed oracle proves it.
- T2. A core layer still imports no platform module. The builder refuses a
  builtin name in a core layer's `externalImports`, as it refuses `effect`.
- T3. `rigor/effect-imports` keeps its message. `rigor/imports` skips an
  Effect specifier wherever that rule reports it, so each import has one
  report.
- T4. One module holds the policy as pure functions over places and names. A
  second holds the resolver and the ESLint adapter. S09b2b will use both.
- T5. The three process forms in problem 3 are reported like `process.exit`,
  and the README lists what still escapes.
- T6. First step: move the here-document into
  `checks/typescript-core-lint/consumer-lock.py` with the same check, so that
  the editor can run the lint check. The two `run.sh` commands in
  `checkCommands` are the editor's; the mutation suites and the Effect suites
  are the coordinator's, and leaving them unrun is not unfinished work.
- T7. Fixtures that import `fixture-test` or an undeclared Effect subpath in
  source change only their config lists, never their expected reports for
  other rules. The task's handoff names each such change.

## Out of scope

`.mts`, `.cts` and `.tsx` files, files missing from the tsconfig or ignored by
ESLint, and nested configs: S09b2b. Structural limits: S09b3. What a package
does once imported is never checked.

## Tests

A new `architecture` fixture project has a tsconfig alias, a package.json
import map and every place in the table. Every report matches by line.

| Fact | Counterexample that must fail |
|---|---|
| each ordered pair of layers follows `layers` | a mutant that allows one more pair |
| the alias, the import map, `.js` and `import(...)` reach the real file | a mutant that reads the specifier's text |
| an import type and `import type` count | a mutant that skips type nodes |
| a folder named like a layer inside another layer is clean | the pattern rule of today reports it |
| `externalImports` is enforced, and `path` equals `node:path` | a mutant that drops the external check; one that drops the prefix |
| source and tools cannot import tests | a mutant that treats tests as source |
| ordinary source cannot enter an Effect root, directly or by a re-export | a mutant that skips that check |
| a computed import, an unresolved import and a file outside every layer each report | one mutant each |
| a core layer cannot declare a builtin | `options.ts` has the refusal |
| the three process forms report, and a project's own `exit` does not | a mutant for each form |
| `buildConfig` is unchanged | the committed oracle |

RED: with the bundle, `bundle-preflight.py` and `consumer-lock.json` from
e05cb50, the new project's lint fails and lists the missing reports.

## Done when

The editor runs the Python gates and `run.sh` with `CI` unset and `CI=true`.
The coordinator runs both mutation suites and the Effect check in both modes,
the RED run and `tl check`, and records them before each review.

## Settled by the owner, 2026-12-25

1. `externalImports` and `testImports` list exact names. `"effect"` allows
   `effect` and not `effect/Schema`, which needs its own entry.
2. Tests may import from outside only `testImports`, Effect, and the names that
   some layer declares.
3. An edge for types only is left out until a project needs one. The plan
   proposed it for `format` and `features`, and Hodos's present table allows
   that whole edge.
