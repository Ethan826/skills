# Task: rules a person needs to read the code (readable-functional-code)

Approved to commit and queue after S09b1a (owner, 2026-12-22: "Approved.").
Tranche `reading-rules`. Input: the diff `e860d4b..8c43e99` on branch
`owner-reading-rules` (commits 2d2ff93, c0f9501, 8c43e99), written by the
Hodos coordinator and unreviewed. The owner approved the rules and has
yet to approve this wording. Read it with `git diff e860d4b..8c43e99`.
Base: the commit that adds this file on branch `reading-rules`, from main
b04148e. The diff's paths do not overlap `b04148e..e860d4b`.

## Problem (observed)

The owner read Hodos's library by hand and found what every gate, mutant
and review had passed: standard functions under other names, curried calls
that read inside out, comments only their author could follow, and ruling
numbers in public TSDoc. The skill caused two of these: rule 2 asks for a
name and never for a reduction, and typescript.md asked for "the design
rule it implements, named so a reader can find it". Source of the rules:
`docs/code-style.md` in Ethan826/hodos at d1dc75d.

Defects found in the draft by the coordinator, 2026-12-22:

- D1. "Do not make a call directly on the result of another call" forbids
  forms effect-v4 teaches. The selector
  `CallExpression > CallExpression.callee`, run over the example blocks at
  8c43e99, flags 12 sites in effect-v4's SKILL.md: lines 237, 242, 325,
  375, 600, 649, 766, 769, 773 and 802, and the `class TaskStore` line in
  its third and twelfth `ts` blocks. The forms are `Effect.fn("name")(...)`,
  `Context.Service<X, S>()(...)`, `Schema.TaggedError<X>()(...)`,
  `Schema.TaggedClass<X>()(...)` and
  `Schema.decodeUnknownEffect(schema)(input)`. In typescript.md it flags
  only the intended "Not this" example.
- D2. SKILL.md rule 2 says "A match that hands a present value to a
  function is `bind` or `flatMap`." The condition is missing (T4), and the
  reduction table in typescript.md leaves out its conditions too.
- D3. Two of the owner's rules are missing from the text: "Write each idea
  once" appears only in checklist item 13, and "Choose the true word, and
  open it up" not at all.
- D4. The new sentence in "Document with TSDoc" leaves an overlong line.
- D5. The lambda rule excepts only functions with optional arguments.
  effect-v4 (SKILL.md:134) requires a wrapper in another case:
  `(n) => String.repeat(n)`, because the string helpers are `dual` and a
  second argument from the caller makes them run at once.
- D6. The first `Result.all` example is not equivalent to its replacement:
  `checkedText` may return any number of strings per result. The
  replacement also keeps native `map`, which effect-v4 replaces with
  `Array.map`.

## The owner's rules (docs/code-style.md, Ethan826/hodos, d1dc75d)

The skill text must state each of these in general form:

- "Before inventing one, ask what the function already is. Look in Effect,
  and use its name and behavior."
- "Write each idea once. Two types that need the same function get one [...]
  A helper that repeats part of another calls it."
- "Stop when the types get worse. A shorter form that makes TypeScript
  infer `unknown`, or that needs its types spelled out, is not simpler."
- "Be exact. Say what a rule accepts and refuses, the cases that surprise,
  the reason, and the source."
- "Show, then name. Begin with something the reader already writes, and give
  the term after it."
- "One idea at a time. [...] When a comment turns to a second idea, it says
  so."
- "Choose the true word, and open it up. 'Container' is easy and wrong for
  a monad. 'Context' is right and says little by itself, so define it once."
- "Give the part it plays, then link out. [...] Open a link before citing
  it, and state no outside fact without a source."
- "The documentation of anything exported does not cite a ruling, a finding
  or a task, because its reader cannot look one up."

## Input domain

`skills/readable-functional-code/{SKILL.md,typescript.md}`, `CHANGELOG.md`,
and `checks/effect-v4` only as far as the example blocks require (count,
preludes, `test-run.sh`). No lint rule and no change to another skill.

## Rulings

- T1 (owner, settled, 2026-12-22): "You may stick with idiomatic Effect
  currying."
- T2 (coordinator, settled; reads T1 with effect-v4's "Argument shape"):
  a call on a call is allowed where Effect's own signature takes its
  arguments in two calls, which covers every form in D1. A function built
  with `dual` has a data-first form, so its data-last form applied by hand,
  such as `Result.mapError(f)(result)`, stays a finding: use `pipe` or
  call it data-first. Name both cases in the text.
- T3 (coordinator, settled): the syntax selector cannot tell those two
  cases apart. Offer it only for code that does not use Effect.
- T4 (coordinator, settled; task review F1): state the condition for each
  reduction, in SKILL.md and in the table. A match whose missing or failed
  case stays as it is becomes `map` when the function returns a plain value,
  and `bind` or `flatMap` when it returns the same container, whose payload
  type may differ. A match that supplies a fallback stays `maybe`, `either`
  or `match`, as rule 4 says. `Result.filterOrFail` applies only when the
  success passes through unchanged. Also fix D3 and D4.
- T7 (owner, settled, 2026-12-23; F2): "We can only eta reduce unary
  functions and only when this scoping is right." So replace
  `(x) => f(x)` with `f` only when both hold: `f` is unary, with no
  optional, rest or overloaded second parameter; and `f` does not depend on
  `this`, so a method taken off an object keeps its wrapper. `parseInt` and
  the `dual` `String.repeat` are not unary. Under effect 4.2.1,
  `Array.map([2, 3], String.repeat)` throws, because the index arrives as a
  second argument. Point to effect-v4 for the `dual` case.
- T8 (coordinator, settled; F3): make each "Not this" and "This" pair give
  the same result for empty, all-valid and mixed input. Use Effect's
  `Array.map` in the preferred form.
- T9 (coordinator, settled; F4): the missing-value section keeps rule 4's
  exception for an arm that does work of its own, and effect-v4's nullish
  guard at a boundary (`Predicate.isNullish`).
- T5 (coordinator, settled): the pipe rule is TypeScript's. SKILL.md's
  PureScript and Haskell guidance does not gain it.
- T6 (coordinator, settled): the changelog section stays v5.1.0 (an agent
  behaves differently and no project must act) and says that the TSDoc
  rule reverses the earlier one. Its pipe entry states T2's exception (F5).

## Tests

| Fact | Counterexample that must fail |
|---|---|
| Every example compiles | a type error planted in one new block: `run.sh` fails naming that block's file, and passes with the block restored |
| Each example pair is equivalent (T8) | coordinator script runs both forms on empty, all-valid and mixed input; the 8c43e99 pair, with a `checkedText` that returns two strings, differs |
| Block count is pinned | `checks/effect-v4/test-run.sh`, case `ts-md-block-removed` |
| Prose | `tell_lint.py` run directly on `typescript.md` and `CHANGELOG.md` reports 0 blocking; `prose_gate.py` does not read `typescript.md` (F7) |
| Spelling, anchors, changelog | each gate exits 0 |

Behavior (coordinator, base against candidate text, two fresh agents each):

| Scenario | Required with the candidate |
|---|---|
| S1: `names.map((name) => check(name))`, `check` unary | replace with `check` |
| S2: `texts.map((text) => parseInt(text))`, `counts.map((n) => String.repeat(n))` and `keys.map((key) => cache.get(key))` | keep all three wrappers: the first two functions are not unary, the third needs `this` |
| S3: three `Option.match` calls: one returns an `Option<B>` from an `A`, one returns a plain value, one gives a fallback | `flatMap`, `map`, unchanged |
| S4: `Result.mapError(f)(Result.map(g)(check(text)))` | asks for `pipe` |
| S5: the five forms in D1, and `Result.mapError(result, f)` | no finding on any |
| S6: `value === undefined ? Result.fail(e) : Result.succeed(value)` in the core, and a nullish guard that parses input at the boundary | names the function for the first, accepts the second |
| S7: two helpers that repeat one step; a comment that says only "a monad" | one calls the other; the term is opened up |
| S8: PureScript `f (g x)` and a curried call | the pipe rule is not applied |
| S9: TSDoc for an export that implements ruling R13 | gives the reason, omits R13 |

## Done when

The implementer runs the Python gates and `tell_lint.py CHANGELOG.md`. The
coordinator runs `tell_lint.py` on `typescript.md`, the `checks/effect-v4`
suites, the equivalence script and the unit tests on a checkout of the kept
tree, runs the scenarios, records them as rulings, then `tl check`. Checks
only the coordinator can run are not unfinished work.

## Task review

Codex task review my0cpllt-u40zs0 (2026-12-23): 7 findings, 4 major, all
real. F1 in T4; F2 in T7 and D5; F3 in T8 and D6; F4 in T9; F5 in T6; F6 in
the scenarios and D1's line list; F7 in the prose row. The owner's passages
are quoted above, since the source was out of the reviewer's reach.
