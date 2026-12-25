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
the probe they resolve each local form above to `src/runtime/value.ts`. The
mode matters: a package.json `imports` entry with a `require` condition sends
the same name to another file. The rule never decides from the spelling of a
relative path. No new dependency.

## The rule, `rigor/imports`

It covers every `.ts` file of the project. It reads import and re-export
declarations (`import type` and side-effect imports among them), `import(...)`,
TypeScript import types and `import x = require(...)`.

First it classifies the target:

- An external target is a Node or Bun builtin, an ambient module, or a file
  that the resolver marks as external or whose resolved path has a
  `node_modules` segment. The mark alone is not enough: in the probe, a
  package reached through a `#` alias was not marked.
- The name of an external target is the specifier as written. A Node builtin
  always has its `node:` prefix, so `path` counts as `node:path`. `bun` and
  `bun:*` keep their own names, and `externalImports` outside the core and
  `testImports` accept them.
- A package must be imported by its own name. If the specifier's package part
  is not the package folder the file was found in (or that of its `@types`
  package), the import is reported, on any list or none. This covers a `#`
  alias and a tsconfig alias, for Effect too, in source, tools and tests.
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
  Effect specifier wherever that rule reports it, so the two rules never both
  report one import. Other rules still can: typescript-eslint on
  `import x = require(...)`, and the ban on throwing Schema names.
- T4. One module holds the policy as pure functions over places and names. A
  second holds the resolver and the ESLint adapter. S09b2b will use both.
- T5. The three process forms in problem 3 are reported like `process.exit`,
  and the README lists what still escapes.
- T5a. The bundle README describes the policy: how a target is classified, the
  table, exact names, and what escapes. It no longer says that import checks
  are future work or that core platform imports are matched by spelling.
- T6. First step: move the here-document into
  `checks/typescript-core-lint/consumer-lock.py` with the same check, so that
  the editor can run the lint check. `test-run.sh` copies that file into its
  scratch directory. The dependencies are already installed on disk, so the
  editor can work without a network. Its commands are the ones under "Done when".
- T7. Both new modules go into `bundle.json`, `bundle.verify.js`,
  `bundle-preflight.py` and `consumer-lock.json`, with the digest of every
  changed bundle file refreshed. The pinned summaries in `test-run.sh` follow
  the new fixture and refusal counts. The mutant that removes the core Effect
  validation keeps its purpose if its target moves.
- T8. Existing fixtures change only as follows; the handoff lists any other
  change it needed.
  - The four reports of `no-restricted-imports` on `import-up.ts` and
    `foreign-negative.ts`, in both layouts, and the two on `import-node.ts`,
    become reports of `rigor/imports` at the same lines.
  - `other-test` stays off `testImports`, since `test-calls.ts` line 30 is a
    clean control for the modifier rule. Line 3 gains a report of
    `rigor/imports` in both layouts.
  - Files in source that import `fixture-test` gain that name in the
    `externalImports` of their layer, except in a core layer, where the import
    reports.
  - In the mixed project, `facade` and `program` list the exact Effect names
    their Effect roots use, `@effect/platform-node` among them.

## Out of scope

`.mts`, `.cts` and `.tsx` files, files missing from the tsconfig or ignored by
ESLint, and nested configs: S09b2b. Structural limits: S09b3. What a package
does once imported is never checked.

## Tests

A new `architecture` fixture project has a tsconfig alias, a package.json
import map with a conditional entry, and every place in the table. Every
report of `rigor/imports` in every project has an expected line, and `lint.ts`
refuses an expected one without a line. Each row below needs both outcomes,
and each mutant must fail on the diagnostic its row names.

| Fact | Cases | Mutant |
|---|---|---|
| layer pairs follow `layers` | every ordered pair, both ways and within one layer; a declared edge passes | one more pair allowed; one declared pair refused |
| each form reaches the real file | alias, import map, `.js`, `import(...)`, side-effect import, re-export and `import x = require(...)`, one file each; the conditional entry, whose target differs by mode | text used in place of the resolver; the mode left out; one mutant for each visitor |
| types count | `import type` and `import("...").Type`, one file each | one mutant for each |
| a folder named like a layer is judged by its place | `domain/runtime/near.ts` imported from `domain` passes | the target's folder names used |
| the external list is exact | `path` and `node:path` pass where `node:path` is listed. Another builtin reports. A listed package passes. Its subpath reports | the check dropped; the prefix dropped; a match on the package name alone |
| a package goes by its own name | a `#` alias and a tsconfig alias to a package report in every scope. One to `effect` reports in a tool | the resolver's external mark trusted alone |
| ambient and unresolved names differ | a listed ambient module passes, an unlisted one reports as external, and a missing one as unresolved | ambient modules treated as unresolved |
| source and tools do not import tests | one case each; a tool that imports source passes | tests treated as source |
| ordinary source does not enter an Effect root | the same layer and another layer whose `layers` entry allows it; the report is at the re-export that enters; an edge inside a root passes | the check skipped |
| three other failures report | A computed import reports in source and in tools. It is clean in a test. An unresolved import reports in a file with no other limit. An unlayered file has exactly one report, with several imports or with none | one mutant each |
| each place has its own external list | A test may import `testImports`, Effect or a layer's declared name. Another package reports there. A tool or a file elsewhere imports freely | the test list left out |
| the project's edge | a symbolic link inside the project to a file outside it reports | the real path not taken |
| a core layer declares no builtin | `options.ts` refuses `node:path`, `path`, `bun` and `bun:test` there, and accepts them in another layer | the validation removed |
| the process forms are runs | each of the three calls reports `rigor/program-runs`, in a layer that may import `node:process`; a project's own `exit` and a local object named `process` do not | one mutant for each form; one that matches names alone |
| `buildConfig` is unchanged | the committed oracle and the Effect fixtures | the ones those suites have |

The symbolic link is made by `run.sh` in its scratch directory, since the
repository holds none.

RED: with the bundle, `bundle-preflight.py` and `consumer-lock.json` from
e05cb50, the new project's lint fails and lists the missing reports.

## Done when

The editor runs these, in its sandbox:

```sh
python3 scripts/prose_gate.py
python3 scripts/spelling_gate.py
python3 scripts/anchors_gate.py
python3 scripts/changelog_gate.py
D=/Users/ethan/Desktop/skills-wt/lint-deps
bash checks/typescript-core-lint/run.sh --deps $D/core --mixed-deps $D/mixed
env CI=true bash checks/typescript-core-lint/run.sh --deps $D/core --mixed-deps $D/mixed
```

If `run.sh` cannot work there, the handoff quotes the error. The coordinator
runs both mutation suites and the Effect check in both modes, the RED run and
`tl check`, and records them before each review. Leaving those unrun is not
unfinished work.

## The plan's S09b2, and where each part goes

The plan is a local file, so the coordinator attests to this list. Here:
resolved targets, the layer table, exact external names, Effect roots closed
to ordinary source, dynamic imports, types as edges. In S09b2b: the inventory
of files on disk against the tsconfig and ESLint, other extensions, nested
configs and ignored files, the standalone audit, and the note in
decision-core-architecture. Left out: the types-only edge (decision 3).
Already reported by typescript-eslint: `require(...)` and reference
directives. A file that declares its own `require` escapes that report, and
the README lists it. The layer names in the examples are the fixtures', and Hodos's
table is not needed here.

## Settled by the owner, 2026-12-25

1. `externalImports` and `testImports` list exact names. `"effect"` allows
   `effect` and not `effect/Schema`, which needs its own entry.
2. Tests may import from outside only `testImports`, Effect, and the names that
   some layer declares.
3. An edge for types only is left out until a project needs one. The plan
   proposed it for `format` and `features`, and Hodos's present table allows
   that whole edge.

## Task review

Codex task review of 2026-12-25: 7 findings, 5 major and 2 minor, all real,
none needing a new owner decision. F1 in T6 and "Done when"; F2 in "The plan's
S09b2"; F3 in T3 and T5a; F4 in "Tests"; F5 in T6 and T7; F6 in T8; F7 in the
classification, where a package is imported only by its own name.
