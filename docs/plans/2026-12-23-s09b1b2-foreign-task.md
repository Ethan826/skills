# S09b1b2 task: foreign modules, remaining gaps and forwarding lambdas

Approved task (owner, 2026-12-23: "Agreed." to the three decisions at the
end and to this commit). Tranche `rigor-core-foreign`. Base: the commit that
adds this file on branch `rigor-core-profile`, above bb44355 (S09b1b1).
Effect roots and `entryPoints` follow in S09b1b3. No slice is a released
profile.

## Problem (measured at bb44355 with a probe project)

1. Code without Effect has nowhere to call something that throws or returns
   a promise. `try`, `await`, `Promise` and `JSON` are refused in every file.
2. Mutation is nearly covered: `functional/immutable-data` reports array,
   `Map`, `Set`, `Object.assign`, `defineProperty`, `delete` and property
   writes. It misses `Uint8Array.fill`, `Date` setters, `WeakMap.set`,
   `URLSearchParams.append` and `Reflect.set`.
3. These also pass: `eval(x)`, `x == null`, and `f().then(...)` on a
   `PromiseLike`. `test.only` and `test.skip` have no rule of their own.
4. `items.map((s) => check(s))` passes when `check` is unary.
5. Two findings are left from S09b1b1's gate review: `rows[0] = "x"` is
   reported as a read, and the test message always says `items`.

Already refused, with nothing to add: casts, `!`, `any`, `new Function`,
TypeScript suppression comments and ESLint directives.

## Owner decisions this carries out (2026-12-22 and 2026-12-23)

- O1. "The declared list should be some kind of interop", named
  `foreignModules`. Listed files may use `try`/`catch`, `async`/`await`,
  promises and `JSON`, and no other source file may. `throw`, casts, `let`,
  loops and suppressed errors stay refused there.
- O2. "We can only eta reduce unary functions and only when this scoping is
  right."
- O3. Tests get some freedom. Mutation is allowed in them; casts and
  suppressed errors are not.

## `foreignModules`

```js
foreignModules: ["src/format/json-parse-wrapper.ts", "src/runtime/fetch-wrapper.ts"]
```

An optional list, default `[]`, of distinct root-shaped paths ending `.ts`
under `<sourceRoot>/<layer>/`, where the layer is declared and is not a core
layer. A folder, a glob, a vocabulary module and a file that does not exist
when the config is built are refused. So is a path that passes through a
symbolic link: `realpathSync` of the file must equal the project root joined
with the path as written (F3).

In a listed file, three groups are off (`TryStatement`, asynchrony and
`JSON`), and so is the promise-chain rule below. Every other rule stays,
including the ones S09b1b1 added.

Each export should return a `Result`, or a promise of one, and let no
exception out. The lint cannot check that, because each project has its own
`Result` type, so the README makes it a review item.

One consequence: nothing else in the source may wait for a promise. A
library such as Hodos is unaffected. A program needs `entryPoints`, which
comes in S09b1b3.

## Rules

| Refused | Source and tools | Tests | Message |
|---|---|---|---|
| the mutating methods listed in T3 | error | allowed | return a new value |
| `eval` | error | error | ESLint's `no-eval` |
| `==` and `!=`, except against `null` | error | error | ESLint's `eqeqeq`, with `null: "ignore"` |
| `.then`, `.catch` or `.finally` on a promise or `PromiseLike` | error, except foreign modules | allowed | put the call in a foreign module |
| focused, skipped and todo tests, in the shapes of T7 | error | error | run every test |
| `(x) => f(x)` where `f` can stand alone | error | allowed | pass `f` itself |

## Rulings (coordinator, settled)

- T1 (F2). A lambda reports only when all of this holds:
  - it is passed directly as an argument of a call;
  - it is not async, and has no type annotation and no type parameter;
  - it has one plain parameter, and its body, or its single `return`, is a
    call with that parameter as the only argument;
  - the callee is an identifier other than that parameter, bound to an
    import, a parameter, a function declaration, or a `const` declared
    earlier in the file than the lambda;
  - the callee's type has exactly one call signature, with exactly one
    parameter in total, which is required and is not a rest parameter, and
    with no type parameter and no `this` parameter.

  Everything else is clean. A callee reached through a member, such as
  `cache.get` or `Number.isInteger`, is clean because the type does not say
  whether it needs `this`. A `const` declared later is clean because the
  wrapper delays the read, and passing the name would throw. An async callee
  may report: the wrapper returns the same promise.
- T2. `parseInt`, `String.repeat` from Effect, a function with an optional
  second parameter and an overloaded function are clean under T1.
- T3 (F6). The methods, by receiver:
  - typed arrays: `copyWithin`, `fill`, `reverse`, `set`, `sort`;
  - `Date`: `setDate`, `setFullYear`, `setHours`, `setMilliseconds`,
    `setMinutes`, `setMonth`, `setSeconds`, `setTime`, and the `setUTC` form
    of the first seven;
  - `WeakMap`: `delete`, `set`; `WeakSet`: `add`, `delete`;
  - `URLSearchParams`: `append`, `delete`, `set`, `sort`;
  - `Reflect`: `defineProperty`, `deleteProperty`, `set`, `setPrototypeOf`.

  A receiver counts when the checker resolves its type, or a base type, to
  that declaration in a library file (`program.isSourceFileDefaultLibrary`).
  A project type of the same name is clean.
- T4. A promise is judged by the checker's awaited type, so `PromiseLike`
  and subclasses count and an object with its own `then` property that takes
  no callback does not.
- T5 (F9). `x[0]` is a write, and not a read, when it is the target of an
  assignment (compound ones included), an update, `delete` or a
  destructuring assignment. `named-values` leaves a write alone, and a write
  never counts as the one operation of a `head` definition. Writes get no
  report from it in tests, and source still reports `functional/immutable-data`. The test
  message becomes `Destructure the array: const [first] = ...`.
- T6. `buildConfig` and its oracle do not change. A changed bundle file means
  three new digests, counting `bundle.json` in the consumer lock.
- T7 (F8). A test call is a call whose callee is a name imported from a module
  in `testImports`, by a named, renamed, default or namespace import, or a
  chain of members starting at one. It reports when the last member is
  `only`, `skip` or `todo`, and when an object literal among its arguments
  has one of those keys with any value but the literal `false`, so
  `{ skip: "later" }` reports. A shadowed name and a name from another module
  are clean.
- T8 (F4). The `Promise` and `JSON` selectors do not change. The README
  lists what they miss: `globalThis.JSON`, a renamed or destructured `JSON`
  or `Promise`, a `PromiseLike` type, and a function that returns a promise
  without naming it.
- T9 (F10). These existing expectations change, in both layouts:
  `value-types.ts` lines 11 and 12 each gain an `eqeqeq` report, and the test
  `values.ts` lines 1 and 2 take the new message. Update the pinned summary,
  `checks/typescript-core-lint/README.md`, and the option list, scope,
  limits and remaining work in `skills/effect-v4/lint/README.md`. Retarget a
  mutant whose text moves, with the same expected failure, and list it. A new
  runtime file enters all four inventories and the digest-mismatch loop.

## Limits of this task

The shapes above are the whole domain. A form outside them that passes is a
blind spot for the README. It is a defect only if a listed shape is missed or
a clean form reports.

## Fixtures (F1)

No package is added. Test imports come from an ambient `declare module` in a
fixture declaration file. The dual `String.repeat` is a local declaration
with the same two overloads. `URLSearchParams` gets its own small project
whose `lib` includes `DOM`. Every report from a new rule gives a line
number, and `lint.ts` refuses one without it.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| a listed file gets the four relaxations and nothing more (F5) | clean in it: `try`, `await`, an async function, `new Promise`, a `Promise` type, `JSON`, `.then`. Reported in it: `throw`, a cast, a suppression comment, `let`, a loop, `""`, a vocabulary name, an upward layer import, a forwarding lambda |
| an unlisted neighbor gets nothing | the seven clean forms above, reported in the next file, in both layouts |
| the new rules reach every scope (F5) | one violation of each in a core layer, an outer layer, a tool, a vocabulary module, a test and a foreign module, with the reports the table gives; a mutant that drops them from the vocabulary block |
| the option is validated (F3) | one refusal each for a wrong type, duplicate, wrong extension, folder, glob, file outside `sourceRoot`, undeclared layer, core layer, vocabulary module, missing file and symbolic link, checked against the whole message; a list of two valid files is accepted |
| each method in T3 reports (F6) | one line per method; a subclass of `Date`; clean: `getTime`, `Uint8Array.map`, `WeakMap.get`, `Reflect.get`, and a project class named `Date`; one mutant per receiver family, one for base types and one for the library test |
| promise chains (F7) | `.then`, `.catch` and `.finally` on a `Promise`; `.then` on a `PromiseLike` and a subclass; clean: a project object whose `then` takes no callback, and all three in a test; one mutant per method |
| `eval` and equality (F7) | `eval` in source and tests; `==` and `!=` on values; clean: `x == null` and `x != null`; one mutant each |
| only safe lambdas report | an expression body and a `return` body report; one clean line and one mutant for each condition in T1 |
| test calls (F8) | `only`, `skip` and `todo`, as members and as options, through each import form; clean: `{ skip: false }`, a shadowed name, a function from an unlisted module; one mutant for members and one for options |
| writes to `[0]` (F9) | assignment, `+=`, `++`, `delete` and a destructuring target get no `named-values` report in tests, and `rows[0]` read beside them still reports; `delete` keeps its report from `@typescript-eslint/no-array-delete`; a `head` that writes `[0]` and never reads it is an invalid definition |
| existing results hold | S09b1b1's other fixtures and mutants, the oracle and all 172 Effect mutation cases |

## Done when

As in S09b1b1: Codex runs the Python gates and lists what it did not run. The
coordinator runs both lint checks and mutation suites with `CI` unset and
`CI=true`, the RED runs and `tl check`, and records them before each review.
Checks only the coordinator can run are not unfinished work.

RED takes two runs (F11), each with the bundle, `bundle-preflight.py` and
`consumer-lock.json` restored to bb44355:

1. As restored: `options.ts` fails, because `foreignModules` is unknown.
2. With `foreignModules` dropped from the fixture configs and `options.ts`
   skipped, in a scratch copy: `lint.ts` fails and lists the missing reports
   of the new rules.

## Settled by the owner, 2026-12-23

1. A foreign module may not sit in a core layer.
2. Skipped and todo tests are refused as well as focused ones.
3. `x == null` and `x != null` stay legal. Every other `==` and `!=` is
   refused.

## Task review

Codex task review my0udt61-i2c2te (2026-12-23): 11 findings, 10 major, all
real, none needing the owner. F1 in "Fixtures"; F2 in T1; F3 in the option
text; F4 in T8; F5 to F9 in the tests, with T3, T5 and T7; F10 in T9; F11 in
"Done when".
