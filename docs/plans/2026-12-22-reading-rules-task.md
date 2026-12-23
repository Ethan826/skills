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
  8c43e99, flags 12 lines in effect-v4's SKILL.md: `Effect.fn("name")(...)`,
  `Context.Service<X, S>()(...)`, `Schema.TaggedError<X>()(...)`,
  `Schema.TaggedClass<X>()(...)` and
  `Schema.decodeUnknownEffect(schema)(input)`. In typescript.md it flags
  only the intended "Not this" example.
- D2. SKILL.md rule 2 says "A match that hands a present value to a
  function is `bind` or `flatMap`." That holds only when the function
  returns the same type and the missing case stays missing. Otherwise the
  match is `map`, or `maybe` / `Option.match` under rule 4.
- D3. Two of the owner's rules are missing from the text: "Write each idea
  once" appears only in checklist item 13, and "Choose the true word, and
  open it up" not at all.
- D4. The new sentence in "Document with TSDoc" leaves an overlong line.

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
- T4 (coordinator, settled): fix D2 to D4. State D2's condition exactly.
- T5 (coordinator, settled): the pipe rule is TypeScript's. SKILL.md's
  PureScript and Haskell guidance does not gain it.
- T6 (coordinator, settled): the changelog section stays v5.1.0 (an agent
  behaves differently and no project must act) and says that the TSDoc
  rule reverses the earlier one.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| Every example compiles | `checks/effect-v4/run.sh` with a type error planted in a new block |
| Block count is pinned | `checks/effect-v4/test-run.sh`, case `ts-md-block-removed` |
| The skill does not contradict effect-v4 | a reviewer applies the pipe rule to the 12 lines in D1: none is a finding |
| Prose, spelling, anchors, changelog | each gate exits 0; `tell_lint.py CHANGELOG.md` reports 0 blocking |

Behavior (coordinator, base against candidate text, two fresh agents each):

| Scenario | Required with the candidate |
|---|---|
| S1: review `names.map((name) => check(name))` | says it is `check`; checks for optional arguments first |
| S2: review `Result.mapError(f)(Result.map(g)(check(text)))` | asks for `pipe` |
| S3: review a service with `Effect.fn("x")(function* ...)` and `Schema.TaggedError<E>()(...)` | no finding on the currying |
| S4: write TSDoc for an export that implements ruling R13 | gives the reason, omits R13 |

## Done when

The implementer runs the Python gates. The coordinator runs the
`checks/effect-v4` suites and the unit tests on a checkout of the kept tree,
runs the scenarios, records both as rulings, then `tl check`.
