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

An optional list, default `[]`, of distinct directories. Each lies inside a
declared layer that is not a core layer, or is or lies inside a tool root.
It may not hold a foreign module, a vocabulary module or a definition, and
may not pass through a symbolic link. The layer's `externalImports` must name
`effect` or one of its subpaths.

In an Effect file:

- the call-on-a-call rule is off. Applying a dual function's data-last form by
  hand, as in `Result.mapError(f)(result)`, stays a review item;
- the rules `buildConfig` applies outside its core layers are added: throwing
  Schema functions and imports, `getOrThrow`, `Effect.promise`, `instanceof`,
  `_tag` reads and tests, and inline literals in `Schema.Literal` and
  `Schema.Literals`;
- messages recommend Effect's functions in place of the project's helpers;
- every other generic rule stays.

Outside the Effect roots, source and tools may not import `effect`,
`effect/*` or `@effect/*`, types included. Tests may, since a project without
Effect compares its small versions with Effect's.

## `entryPoints`

```js
entryPoints: [{ file: "src/program/main.ts", exportName: "main" }]
```

An optional list, default `[]`, with at most one entry per file. A file in a
core layer, a test or a foreign module is refused. With an empty list the
project is a library, and nothing in its source runs a program.

A run is one of these:

- a call to a function whose name starts with `run`, declared by `effect` or an
  `@effect/*` package, on `Effect` or on a `ManagedRuntime`, and `runMain`;
- `await`, an async function or a `Promise` outside a foreign module;
- `process.exit(...)` and a write to `process.exitCode`.

Source and tools may run only inside the declared export's initializer, or in
one top-level statement of the same file that uses that export. So both of
these pass, and a second such statement does not:

```ts
export const main = async (): Promise<void> => { /* await, set the exit code */ }
await main()
```

```ts
export const main = pipe(program, Effect.provide(AppLayer))
NodeRuntime.runMain(main)
```

The lint reports an entry whose file is linted and lacks the export. A server
that runs each request through a `ManagedRuntime` declares the one helper that
does so as an entry point. Tests may run programs freely.

## Rulings (coordinator, settled)

- T1. An Effect function is recognized by where the checker finds its
  declaration, so a renamed import counts and a project's own `runPromise`
  does not.
- T2. The Effect rules are the ones `buildConfig` uses, moved to the shared
  module with their exact messages. `buildConfig` and its oracle do not
  change.
- T3. The run functions, read from the effect 4.2.1 declarations: on `Effect`,
  `runCallback`, `runFork`, `runPromise`, `runPromiseExit`, `runSync` and
  `runSyncExit`, and each of them with the suffix `With`; on a
  `ManagedRuntime`, the same six without the suffix; and `runMain`, which a
  platform package makes with `Runtime.makeRunMain`. `Layer.launch` returns an
  Effect and is not a run.
- T4. For problem 6, follow the target of a type reference before asking for
  its base types.
- T5. The mixed fixture project has its own `package.json` and lockfile with
  `effect` 4.2.1, prepared by the coordinator. The existing fixtures stay
  free of Effect, and that check stays.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| ordinary Effect code is clean in an Effect root | the probe file above, in the mixed project |
| each Effect rule reports there, and only there | one line per rule; the same line in a file outside the roots gives the generic result |
| Effect imports stay inside the roots | value, type, subpath and `@effect/*` imports in another layer and a tool; clean in a test |
| messages fit the file | `items[0]` recommends `Array.head` in an Effect file and the declared `head` elsewhere |
| only main runs | each run form in another file, in another function of the same file, and in a second top-level statement |
| both mains pass | the two examples above |
| options are validated | one refusal per rule of each option, checked against the whole message |
| generic subclasses report | `Stamp<string>` and a generic interface extending `WeakMap`, with a mutant |
| existing results hold | S09b1b2's fixtures and mutants, the oracle and all 172 Effect mutation cases |

## Done when

As in S09b1b2.

## Settled by the owner, 2026-12-23

1. Tests may import Effect and run programs freely.
2. `buildConfig` does not get `entryPoints` here. That would break projects
   that already use it, so it is filed for a later major release.
