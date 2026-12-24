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
under `sourceRoot`. Folders and globs are refused, and so is a file in a
core layer, a vocabulary module or a file that does not exist when the
config is built.

In a listed file, three groups are off: `TryStatement`, asynchrony and
`JSON`. Every other rule stays, including the ones S09b1b1 added.

Each export should return a `Result`, or a promise of one, and let no
exception out. The lint cannot check that, because each project has its own
`Result` type, so the README makes it a review item.

One consequence: nothing else in the source may wait for a promise. A
library such as Hodos is unaffected. A program needs `entryPoints`, which
comes in S09b1b3.

## Rules

| Refused | Source and tools | Tests | Message |
|---|---|---|---|
| mutating methods of typed arrays, `Date`, `WeakMap`, `WeakSet` and `URLSearchParams`; `Reflect.set`, `Reflect.deleteProperty`, `Reflect.defineProperty`, `Reflect.setPrototypeOf` | error | allowed | return a new value |
| `eval` | error | error | ESLint's `no-eval` |
| `==` and `!=`, except against `null` | error | error | ESLint's `eqeqeq`, with `null: "ignore"` |
| `.then`, `.catch` or `.finally` on a promise or `PromiseLike` | error, except foreign modules | allowed | put the call in a foreign module |
| `.only`, `.skip` and `.todo` on a name imported from a module in `testImports`, and `{ only: true }`, `{ skip: true }` or `{ todo: true }` passed to one | error | error | run every test |
| `(x) => f(x)` where `f` can stand alone | error | allowed | pass `f` itself |

## Rulings (coordinator, settled)

- T1. A lambda reports only when all of this holds: it has one plain
  parameter; its body, or its single `return`, is a call with that
  parameter as the only argument; the callee is an identifier; the callee's
  type has one call signature with one required parameter, no rest
  parameter and no `this` parameter; and neither function is async or a
  generator. A callee reached through a member, such as `cache.get` or
  `Number.isInteger`, never reports, because the type does not say whether
  it needs `this`.
- T2. `parseInt`, `String.repeat` from Effect and overloaded functions are
  clean under T1.
- T3. A receiver counts as a mutable built-in when the checker resolves its
  type, or a base type, to that declaration in TypeScript's own library. A
  project type of the same name is clean.
- T4. A promise is judged by the checker's awaited type, so `PromiseLike`
  and subclasses count and an object with its own `then` property that takes
  no callback does not.
- T5. `[0]` as the target of an assignment, an update or `delete` is no
  longer a read, so `named-values` leaves it alone. `rows[0] = "x"` is clean
  in tests, and source still reports `functional/immutable-data`. The test
  message becomes `Destructure the array: const [first] = ...`.
- T6. `buildConfig` and its oracle do not change. A changed bundle file means
  three new digests, counting `bundle.json` in the consumer lock.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| a listed file gets the three groups and nothing more | `try`, `await`, `Promise` and `JSON` clean in it; `throw`, a cast, `let`, a loop and `""` reported in it |
| an unlisted neighbor gets nothing | the same four forms reported in the next file |
| the option is validated | one refusal per rule above, each checked against the whole message |
| each mutating receiver reports by type | one mutant per receiver family; a project class named `Date` is clean |
| only safe lambdas report | one clean line per condition in T1, and one mutant per condition |
| focused and skipped tests report | both forms; a project function with its own `skip` is clean |
| writes to `[0]` are not reads | clean in tests; one report in source |
| existing results hold | S09b1b1's fixtures and mutants, the oracle and all 172 Effect mutation cases |

## Done when

As in S09b1b1: Codex runs the Python gates; the coordinator runs both lint
checks and mutation suites with `CI` unset and `CI=true`, a RED run against
bb44355's bundle and `tl check`, and records them before each review.

## Settled by the owner, 2026-12-23

1. A foreign module may not sit in a core layer.
2. Skipped and todo tests are refused as well as focused ones.
3. `x == null` and `x != null` stay legal. Every other `==` and `!=` is
   refused.
