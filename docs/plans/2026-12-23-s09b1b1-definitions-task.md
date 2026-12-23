# S09b1b1 task: named definitions and generic value rules

Approved task (owner, 2026-12-23: "Yes." to both decisions at the end, the
rebase and this commit). Tranche `rigor-core-definitions`. Base: the commit
that adds this file on branch `rigor-core-profile`, above 339b8b5 (S09b1a,
rebased onto v5.1.0).

S09b1b's first half is split again. This session takes the rules that need a named definition, and leaves the next session
`foreignModules`, mutation on exact receivers, escape hatches and
pass-through lambdas. Effect roots and `entryPoints` follow that. No slice
is a released profile.

## Problem (observed at 339b8b5)

`buildTypeScriptConfig` accepts `identities` and checks its shape, and
nothing uses it (`typescript-profile.js`, `buildTypeScriptConfig`). The
clean fixture `checks/typescript-core-lint/fixtures/default/src/domain/deferred.ts`
shows what still passes: `values[0]`, `""`, `[]` and string `+`. The owner
wants the first three written through named helpers in FP code, and strings
joined the way effect-v4 asks. A helper such as `head` must itself index or
destructure an array once, so the lint needs to know where that is allowed.

## Owner decisions this carries out (2026-12-22 and 2026-12-23)

- O1. Adopting this builder is the opt-in to FP. The rules cover every
  source layer and the tools. Tests get some freedom.
- O2. In FP code `items[0]`, `items.at(0)` and `const [head] = items` are
  refused in favor of a `head` that returns an `Option`. Tuples may be
  destructured. Tests may write `const [head] = items`, which is "preferred
  to indexing with 0".
- O3. An emptiness test on `.length` is refused in source and allowed in
  tests. "You may use length to do things like computing an arithmetic
  mean."
- O4. The call-on-a-call rule waited for Hodos's result. Hodos landed it in
  c6e4b75 and reports no false positive in its `src`, which imports no
  Effect.

## One `definitions` list (owner, settled)

`identities` becomes `definitions`, with two more kinds. Nothing released
uses `identities`, so no project has to change.

```js
definitions: [
  { kind: "empty-string", file: "src/domain/text.ts", exportName: "empty" },
  { kind: "empty-readonly-array", file: "src/domain/list.ts", exportName: "emptyArray" },
  { kind: "head", file: "src/domain/list.ts", exportName: "head" },
  { kind: "is-empty", file: "src/domain/list.ts", exportName: "isReadonlyArrayEmpty" },
]
```

Each entry frees one export's own initializer, for its own kind only. The
rest of the file follows the rules. The shape each may have:

| Kind | Allowed initializer |
|---|---|
| `empty-string` | the literal `""` |
| `empty-readonly-array` | an arrow with no parameters whose body is `[]` |
| `head` | an arrow with one parameter, which may index it with `[0]` or `.at(0)`, or destructure it, once |
| `is-empty` | an arrow with one parameter, which may compare its `.length` with 0 once |

The lint reports a declared definition whose file is linted and lacks the
export, or whose initializer has another shape. It cannot see a file that
is missing or was never linted; S09b2's inventory covers that. Behavior
against Effect's `Array.head` and `Array.isReadonlyArrayEmpty` is the
project's own test to write, and the README says so.

## Rules

| Refused | Source and tools | Tests | Message recommends |
|---|---|---|---|
| `""` and an empty template, as a value | error | allowed | the declared empty string |
| `[]`, as a value | error | allowed | the declared empty array |
| a bare 0, 1, `true`, `false` or `{}` as a `reduce` or `reduceRight` seed | error | allowed | a named seed |
| `+` or `+=` with a string operand | error | error | a template, or `join` with the declared empty string |
| `x[0]`, `x.at(0)` where `x` is an array | error | error | source: `head`; tests: `const [head] = x` |
| `x[0]`, `x.at(0)` where `x` is a tuple | error | error | destructure the tuple |
| destructuring an array that is not a tuple | error | allowed | `head`, or a named parser for a regex match |
| `.length` of an array compared with 0 or 1 to ask whether it is empty, or used as a condition | error | allowed | the declared emptiness test |
| a call on the result of a call | error | allowed | `pipe` |

## Rulings (coordinator, settled)

- T1. Array rules use the type checker. Measured on TypeScript 6.0.3, it
  separates arrays, tuples, strings, unions of them, type parameters
  constrained to an array, and a record with a `0` key. A union reports
  when any member is an array. Strings and records do not report.
- T2. The emptiness forms are `=== 0`, `!== 0`, `== 0`, `!= 0`, `> 0`,
  `<= 0`, `< 1` and `>= 1`, with the operands in either order, and `.length`
  in `if`, `?:`, `!`, `&&` and `||`. `items.length === 1` and
  `total / items.length` are clean.
- T3. Destructuring covers variables, parameters and assignments, with
  holes, defaults and rest elements. A pattern is judged by the type it
  takes apart, so `([key, value]) => ...` over entries is clean.
- T4. String concatenation reuses `concat.rule.js`: one detector, with a
  message per dialect. The Effect message does not change.
- T5. The call-on-a-call rule is the selector
  `CallExpression > CallExpression.callee`. S09b1b's Effect overlay must
  turn it off for Effect files, because the owner allows idiomatic Effect
  currying. Nested calls such as `g(f(x))` are outside this rule.
- T6. Type positions, import paths and property keys are not values: the
  type `""` and the type `[]` are clean.
- T7. `buildConfig` and its effective settings do not change; the oracle
  stays byte for byte. New runtime files enter every inventory, including
  the digest of `bundle.json` in the consumer lock.
- T8. With no definition declared, the literal still reports, and the
  message says to declare one in `definitions`.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| each refused form reports once, with its message, in both fixture projects | a mutant that disables one rule loses the named reports |
| only the declared export is free | a second `""` in the same file; the same helper under another name; a `head` that indexes twice; a declared export that is missing |
| a definition frees its own kind only | an emptiness test inside `head` |
| `pair` destructured, `total / items.length`, `record[0]` and `text[0]` are clean | a mutant that ignores tuple types makes the clean fixture report |
| tests get only what the table allows | `items[0]` and string `+` in a test report; `const [head] = items`, `""` and `items.length === 0` do not |
| a regex match reports | `const [, year] = match` in source |
| options are validated | one refusal per new field error, each checked against the whole message; `identities` is refused as unknown |
| the Effect profile is unchanged | the committed oracle and all 172 mutation cases |

`deferred.ts` stops being a clean fixture for these forms: its lines move to
must-fail fixtures, and `_tag`, `instanceof` and a `.length` quantity stay
clean.

## Done when

As in S09b1a: the implementer runs the Python gates and lists what it did
not run. The coordinator runs both lint checks and their mutation suites
with `CI` unset and `CI=true`, the RED run against 339b8b5's bundle and
`tl check`, and records them as rulings before each review.

## Settled by the owner, 2026-12-23

1. `identities` becomes `definitions`, and holds `head` and `is-empty` too.
2. `foreignModules` and the rest of the generic rules get their own session,
   right after this one.
