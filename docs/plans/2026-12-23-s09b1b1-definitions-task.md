# S09b1b1 task: named definitions and generic value rules

Approved task (owner, 2026-12-23: "Yes." to both decisions at the end, the
rebase and this commit). Tranche `rigor-core-definitions`. Base: the commit
that adds this file on branch `rigor-core-profile`, above 339b8b5 (S09b1a,
rebased onto v5.1.0).

S09b1b's first half is split again. This session takes the rules that
need a named definition, and leaves the next session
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

The option keeps everything `identities` had: default `[]`; entries with
exactly `kind`, `file` and `exportName`; `file` a root-shaped path ending
`.ts`; `exportName` an identifier; at most one entry per kind. `identities`
is then an unknown key.

Each entry frees one export's own initializer, for its own kind only. The
rest of the file follows the rules. The shape each must have:

| Kind | Required initializer |
|---|---|
| `empty-string` | the literal `""` |
| `empty-readonly-array` | an arrow with no parameters whose body is `[]` |
| `head` | an arrow with one parameter that takes its first item exactly once, by `[0]`, `.at(0)` or destructuring |
| `is-empty` | an arrow with one parameter that makes exactly one emptiness test on its `.length` |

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

- T1. Array rules use the type checker. A type is a tuple when
  `checker.isTupleType` says so, and otherwise an array when
  `checker.isArrayLikeType` does. `isArrayType` is not enough: measured on
  TypeScript 6.0.3, it is false for `RegExpExecArray`, `RegExpMatchArray`
  and any interface that extends an array, and `isArrayLikeType` is true for
  them. Resolve a type parameter to its constraint. Judge a union by its
  members, dropping `null` and `undefined`: it reports when any member is an
  array. `any` and `never` are not judged, since both are assignable to an
  array. Strings, records, sets and typed arrays such as `Uint8Array` do not
  report; the README lists typed arrays as a blind spot.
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
- T6 (F11). Type positions and import paths are not values: the type `""`,
  the type `[]` and a `""` key in an interface are clean. A `""` key in an
  object literal or class is a value and reports, computed or not, as in
  the Effect profile (`skills/effect-v4/lint/README.md:31-34`).
- T7. `buildConfig` and its effective settings do not change; the oracle
  stays byte for byte. New runtime files enter every inventory, including
  the digest of `bundle.json` in the consumer lock.
- T8. With no definition declared, the literal still reports, and the
  message says to declare one in `definitions`.
- T9 (task review F2). A definition is `export const <exportName> = ...` at
  the top level of its file, with or without a type annotation. An export
  list, an alias, a re-export, `let` and a declaration with no initializer
  do not count, and the entry reports as unmet. In `head` and `is-empty`
  the operation must be on the arrow's own parameter, resolved through
  scope, so a nested binding of the same name is not freed. The rest of the
  body may be any code that passes the rules, such as wrapping the item in
  the project's `Option`.
- T10 (F3). A fold seed is the second argument of `.reduce` or
  `.reduceRight` called on a value whose type is an array or a tuple. A
  method of that name on another type is clean, and no Effect module name is
  recognized. A bare `""` or `[]` seed reports once, as the seed.
- T11 (F4). Each refused form gives one report from the new rules. Reports
  from existing rules stay and are listed too, such as
  `restrict-plus-operands` on mixed operands.
- T12 (F9). The new rules change these existing fixtures, in both projects:
  `for-in.ts` line 3 (`""`) and `relaxation-negative.ts` line 3 (`[]`) gain
  a report. Migrate the `identities` cases in `options.ts`, the pinned
  summary in `test-run.sh`, `checks/typescript-core-lint/README.md` and the
  builder section of `skills/effect-v4/lint/README.md`. If `concat.rule.js`
  changes, retarget its mutants in `checks/effect-v4-lint/test-run.sh` with
  the same expected failures and list each one.

## Tests

`lint.ts` gains two things. Each expected report from the new rules gives a line
number, which must match, so one report cannot stand in for another (F6).
Besides the two layouts, it lints small definition projects, each with its
own config and expected reports (F5).

| Fact | Counterexample that must fail |
|---|---|
| each refused form reports at its line, in both layouts | one mutant per detection branch: `[0]`, `.at(0)`, array patterns, each group of comparison operators, reversed operands, `.length` as a condition, `reduce`, `reduceRight`, `+`, `+=` |
| the type distinctions of T1 hold | fixtures for mutable and readonly arrays, a tuple, a mixed union, a constrained type parameter, a string, a record with a `0` key and an object with its own `at`, `length` and `reduce`; one mutant each for ignoring tuples, ignoring unions, ignoring constraints, and using `isArrayType` alone |
| destructuring is judged by type | variables, parameters, assignments, holes, defaults and rest; pairs from `Object.entries` are clean; `const [, year] = match`, where `match` is a `RegExpExecArray`, reports; `pattern.exec(text) ?? []` in its place adds the report for `[]` |
| only the declared export is free (T9) | separate projects for: a second `""` in the file, a missing export, an alias, a re-export, no initializer, two parameters, a wrong literal, a shadowed parameter, another receiver, the operation twice, no operation, and no definition declared |
| a definition frees its own kind only | an emptiness test inside `head` |
| the replacements can be written (F8) | all four definitions, with a generic `head` that returns a local `Option`, and one use of each compile under `tsc --noEmit` and lint clean; a planted type error fails that step |
| scope (F7) | one violation of each new rule in a tool, a layer outside the core and a vocabulary module, in both layouts; a mutant that drops the rules from the vocabulary block |
| tests get only what the table allows (F7) | clean: `""`, an empty template, `[]`, both fold seeds, array patterns, `.length === 0`, a call on a call. Reported: `[0]`, `.at(0)`, a tuple's `[0]`, `+` and `+=` with strings |
| options are validated | the migrated cases, one per new field error, each checked against the whole message; `identities` is refused as unknown |
| the Effect profile is unchanged | the committed oracle and all 172 mutation cases |

`deferred.ts` stops being a clean fixture for these forms: its lines move to
must-fail fixtures, and `_tag`, `instanceof` and a `.length` quantity stay
clean.

## Done when

As in S09b1a: the implementer runs the Python gates and lists what it did
not run. The coordinator runs both lint checks and their mutation suites
with `CI` unset and `CI=true`, the RED runs and `tl check`, and records them
as rulings before each review. Checks only the coordinator can run are not
unfinished work.

RED takes two runs (F10), each with the bundle, `bundle-preflight.py` and
`consumer-lock.json` restored to 339b8b5 so that integrity checks pass:

1. As restored: `options.ts` fails, because `definitions` is unknown.
2. With `definitions` dropped from the fixture configs and `options.ts`
   skipped, in a scratch copy: `lint.ts` fails and lists the missing reports
   of the new rules.

## Settled by the owner, 2026-12-23

1. `identities` becomes `definitions`, and holds `head` and `is-empty` too.
2. `foreignModules` and the rest of the generic rules get their own session,
   right after this one.

## Task review

Codex task review my0ngv4l-288sz2 (2026-12-23): 11 findings, 8 major, all
real, none needing the owner. F1 in the option text; F2 in T9; F3 in T10; F4
in T11; F5 to F8 in the tests; F9 in T12; F10 in "Done when"; F11 in T6.
