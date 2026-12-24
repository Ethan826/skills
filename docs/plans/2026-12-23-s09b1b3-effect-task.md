# S09b1b3 task: Effect roots and entry points

Approved task (owner, 2026-12-23: "Approved" to the two decisions at the end
and to this commit). Tranche `rigor-core-effect`. Base: the commit that adds
this file on branch `rigor-core-profile`, above 91020fb (S09b1b2). This
finishes S09b1. S09b2 (import graph), S09b3 (limits) and S09b4 (release)
follow. No slice is a released profile.

## Problem (measured at 91020fb with a probe project)

1. A project whose core has no Effect may still have an Effect adapter. A
   file of ordinary Effect code passes the generic rules except for three
   reports, all of them the call-on-a-call rule on `Schema.TaggedError<X>()(...)`,
   `Context.Service<X, S>()(...)` and `Effect.fn("name")(...)`.
2. Effect's own rules are missing there: throwing Schema functions,
   `getOrThrow`, `Effect.promise`, `_tag` reads and inline literals in
   `Schema.Literals` all pass.
3. Messages in such a file recommend the project's own `head` or empty
   string, where Effect has `Array.head` and `String.empty`.
4. `effect` may be imported by any file outside the core.
5. `Effect.runPromise(program)` passes in any file outside the core, and a
   program without Effect has nowhere to await anything (S09b1b2 left this
   for `entryPoints`).
6. One finding is left from S09b1b2's gate review: a mutating call on an
   instance of a generic subclass, such as `Stamp<string>` extending `Date`,
   is missed.

## Owner decisions this carries out (2026-12-22 and 2026-12-23)

- O1. "You may stick with idiomatic Effect currying."
- O2. "Effectful outer layers should still follow FP idioms, and should have
  linter pragmas for something like exactly 1 main function." The form is a
  declared `entryPoints` list. Only a declared main runs the program, and a
  missing main or another run site fails.
- O3. "Tests in any context should have some freedom."

## `effectRoots`

```js
effectRoots: ["src/facade/effect"]
```

An optional list, default `[]`, of distinct root-shaped directories (F6). Each
is a declared layer's directory or lies inside one, and the layer is not a
core layer; or it is a tool root or lies inside one. Each must exist when the
config is built, must be a directory, and may not pass through a symbolic
link. Two roots may not overlap. A foreign module, a vocabulary module or a
definition inside one is refused. A layer that holds a root must list `effect`
or a subpath of it in `externalImports`; tool roots have no such list. Which
subpaths a layer may import is S09b2's question.

In an Effect file:

- the call-on-a-call rule is off. Applying a dual function's data-last form by
  hand, as in `Result.mapError(f)(result)`, stays a review item;
- the Effect rules of T2 are added;
- messages recommend Effect's functions, as T5 lists;
- every other generic rule stays.

Outside the Effect roots, source and tools may not import `effect`,
`effect/*` or `@effect/*`. The forms that count are an import or re-export
declaration, `import type`, `import(...)` with a literal, a TypeScript import
type and `import x = require(...)`. A computed specifier is a blind spot.
Tests may import Effect.

## `entryPoints`

```js
entryPoints: [{ file: "src/program/main.ts", exportName: "main" }]
```

An optional list, default `[]`, of records with exactly `file` and
`exportName`, at most one per file (F4). `file` is a root-shaped path ending
`.ts`, inside a declared layer that is not a core layer or inside a tool root.
It must exist when the config is built and may not pass through a symbolic
link. A foreign module, a vocabulary module and a test are refused. With an
empty list the project is a library, and nothing in its source runs a program.

The export must be `export const <exportName> = ...` at the top level, as for
a definition. An alias, a re-export, a type or a declaration without an
initializer does not count, and the lint reports the entry as unmet when it
visits the file.

A run is one of these:

- a call to one of T3's run functions;
- `await`, `for await`, an async function, `new Promise`, `Promise.x` or a
  `Promise` type, outside a foreign module. These are the present asynchrony
  selectors, plus `for await`;
- a call to `process.exit`, or an assignment to `process.exitCode`, where
  `process` is the global or an import from `node:process`.

Runs are allowed in two places in the entry's file, and nowhere else in source
and tools:

1. inside the declared export's initializer;
2. in its one start statement (F5): a top-level expression statement that is
   exactly `main()`, `await main()`, `void main()`, or a call to one run
   function whose first argument is `main`, with `await` or `void` before it
   or not. A block, a second argument that itself runs something, or any
   other shape is not a start statement.

A second start statement reports, whichever form it takes, because main starts
once. So both of these pass:

```ts
export const main = async (): Promise<void> => {
  process.exitCode = await program()
}
await main()
```

```ts
export const main = pipe(program, Effect.provide(AppLayer))
NodeRuntime.runMain(main)
```

A server that runs each request through a `ManagedRuntime` declares the one
helper that does so as an entry point, and needs no start statement. Tests may
run programs freely.

The owner agreed that main sets the exit code (2026-12-22), and
`functional/immutable-data` refuses that write today (F3). In an entry's file
only, that rule gets `ignoreAccessorPattern: ["process.exitCode"]`. Measured:
`process.exitCode = 1` is then clean there, `process.title = "x"` and
`box.exitCode = 1` still report, and all three report in other files. The run
rule keeps the write inside main.

## Rulings (coordinator, settled)

- T1. A run function is recognized by where the checker finds its declaration:
  a file of the `effect` package or an `@effect/*` package, or an ambient
  module of such a name. A renamed import counts, and a project's own
  `runPromise` does not.
- T2 (F2). The Effect rules added in an Effect file are these selectors of
  `buildConfig`, with its messages, moved to the shared module: `instanceof`,
  reading `_tag` and testing for it with `in`; the throwing Schema members and
  the matching import names of `effect/Schema`; `getOrThrow` on `Option` and
  `Result`; and all three `literalSchemas` selectors, `Record.values` among
  them. They match the module's own name, as they do in `buildConfig` with no
  aliases, so a renamed import escapes them; the README says so. `buildConfig`
  bans `Effect.promise` and five run functions with one selector. The overlay
  bans only `Effect.promise` there ("Use Effect.tryPromise, not
  Effect.promise."), and T3's rule covers the run functions. `buildConfig`,
  its messages and its oracle do not change.
- T3. The run functions, read from the effect 4.2.1 declarations: on `Effect`,
  `runCallback`, `runFork`, `runPromise`, `runPromiseExit`, `runSync` and
  `runSyncExit`, and each of them with the suffix `With`; on a
  `ManagedRuntime`, the same six without the suffix; and `runMain` from an
  `@effect/*` package. `Layer.launch` returns an Effect and is not a run.
- T4. For problem 6, follow the target of a type reference before asking for
  its base types.
- T5 (F7). In an Effect file the messages recommend `Array.head`,
  `Array.isReadonlyArrayEmpty`, `String.empty`, `Array.empty()`, the reducer's
  `combineAll` for a fold seed, and `buildConfig`'s message for string `+`.
- T6. The asynchrony selectors cannot see which declaration holds them, so in
  source and tools a typed rule replaces them, with their present messages.
  Tests drop the asynchrony group.
- T7 (F9). These existing expectations change: the `effectRoots` refusal in
  `options.ts`, and the test `await.ts` in both layouts, which becomes clean.
  Update the pinned summary, both READMEs, the four inventories and the
  digest-mismatch loop for a new runtime file. Retarget a mutant whose text
  moves, among them the `Record.values` and base-type ones, with the same
  expected failure, and list each one.

## The mixed project (F1)

The coordinator has committed `checks/typescript-core-lint/mixed/`, with
`package.json`, `bun.lock`, `tsconfig.json`, `platform.d.ts` (a typed stand-in
for `@effect/platform-node`) and `src/facade/effect/ordinary.ts`. The last
compiles, and at 91020fb it gets three reports, all of the call-on-a-call
rule. Do not edit those five files. Add the config, the other fixtures and
their expectations.

`run.sh` keeps its present steps, with no Effect installed, and then handles
the mixed project in a second directory: a fresh `bun install
--frozen-lockfile`, or `--mixed-deps DIR` to reuse one; `versions.ts` on its
pins; `tsc --noEmit`; and the lint with its own expected reports, matched by
line. `test-run.sh` shares one install of each kind. The summary gains the
mixed project's counts.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| ordinary Effect code is clean in an Effect root | `ordinary.ts`; a mutant that leaves the call-on-a-call rule on there |
| the overlay stays inside its roots | the same currying in a sibling file of that layer reports; so does a `let`, a cast and `""` inside the root |
| each Effect rule of T2 reports there, and only there | one line per selector in a layer root and in a tool root; the same lines in a sibling file give no Effect report |
| Effect imports stay inside the roots | every listed form, for `effect`, a subpath and `@effect/*`, in a sibling file of a layer that lists Effect and in a tool; clean in a root and in a test |
| messages fit the file | one line per item of T5, in an Effect file and in a file outside the roots |
| each run form reports outside main (F8) | one line per T3 function, through a renamed import too, and one per other run form; clean: a local `runPromise`, `Layer.launch`, a shadowed `process`, the same forms in a test, and `await` in a foreign module |
| placement decides | a run in another function of the entry's file, in another file, in a block that also names main, and in a second start statement |
| both mains pass | the two examples above, with a real assignment to `process.exitCode`; an ordinary property write beside it still reports |
| several entries work | a config with two entries in two files, one of them a `ManagedRuntime` helper |
| an unmet entry reports | a missing export, an alias and a re-export |
| options are validated | one refusal per rule of each option, checked against the whole message |
| generic subclasses report | `Stamp<string>` and a generic interface extending `WeakMap`; a mutant that removes the reference target; the plain subclass and the project's own `Date` keep their results |
| existing results hold | S09b1b2's other fixtures and mutants, the oracle and all 172 Effect mutation cases |

Forms outside those listed are blind spots for the README. One is a defect only
if a listed form is missed or a clean form reports.

## Done when

Codex runs the Python gates and lists what it did not run. The coordinator
runs both lint checks and mutation suites with `CI` unset and `CI=true`, the
RED runs and `tl check`, and records them before each review. Checks only the
coordinator can run are not unfinished work.

RED takes two runs (F10), each with the bundle, `bundle-preflight.py` and
`consumer-lock.json` restored to 91020fb:

1. As restored: `options.ts` fails, because `effectRoots` or `entryPoints` is
   unknown.
2. With both options dropped from the fixture configs and `options.ts`
   skipped, in a scratch copy: the lint fails and lists the missing reports of
   the run rule, the import boundary, the Effect rules and the generic
   subclasses. The files that only the new options make clean report too.

## Settled by the owner, 2026-12-23

1. Tests may import Effect and run programs freely.
2. `buildConfig` does not get `entryPoints` here. That would break projects
   that already use it, so it is filed for a later major release.

## Task review

Codex task review my0yo5lf-dagjhg (2026-12-23): 10 findings, all major and
real, none needing a new owner decision. F1 in "The mixed project"; F2 in T2;
F3 to F5 in `entryPoints`; F6 in `effectRoots`; F7 in T5 and the tests; F8 in
the tests; F9 in T7; F10 in "Done when".
