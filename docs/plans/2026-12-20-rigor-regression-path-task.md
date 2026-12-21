# Task: a regression test must exercise the code it guards

Approved task, 2026-12-20 (owner: "Approved for all", after v4.0.0).
Tranche `rigor-regression-path`. Base: the commit that adds this file on
the local branch `rigor-regression-path`, from main 3fde21c (v4.0.0).
Source: Part 2 of the Fourth Out coordinator's draft, kept at
`docs/plans/2026-12-18-fourth-out-identity-lint-spec.local.md` (SHA-256
6247d3ca...), and the plan in
`docs/plans/2026-12-18-engineering-execution.local.md:231-247`.

## Problem (observed)

In a Fourth Out session, an implementer switched a shared test helper,
`expectEvent`, from the production function `translate` to a legacy
path, `translateLegacy`. Every test that used the helper kept passing,
but none of them ran the new credit step that the real program runs.
Only a reviewer caught it.

The skills that should have stopped it don't say so:

- `skills/test-first/SKILL.md:53-87` ("Tests Written After the Code")
  proves a test added after the code with a mutant. It doesn't say the
  mutant must be planted in the production implementation the test is
  meant to guard. It also doesn't say that a change to a shared helper
  or fixture changes every test that uses it.
- `skills/gate-integrity/SKILL.md:176-198` ("6. Regression obligations")
  requires a regression fix to show detection and says "The mutant goes
  where the defect is raised". It has no rule for a test that reaches
  the code through something other than the production entry point.

## Input domain

- Prose only, in `skills/gate-integrity/SKILL.md`, `skills/test-first/SKILL.md`
  and `CHANGELOG.md`. No script, check or lint changes.
- The rule covers any test added or changed to guard a behavior, in any
  language, and any change to a shared test helper, fixture or setup.

## Rulings

- T1 (coordinator, settled): gate-integrity owns the rule. Add it to
  section 6 as new numbered obligations, or as a short subsection of
  section 6. test-first gets one cross-reference, in "Tests Written
  After the Code", pointing to it. test-first is a fork
  (`anchors.json:8`), so keep its edit to a few lines and add nothing
  to its NOTICE beyond what the repository's fork rules require.
- T2 (coordinator, settled): the rule must say all of the following.
  1. A test added or changed to guard a behavior is shown to exercise
     the implementation it guards. Plant a targeted fault in that
     production implementation, at the site that raises the behavior.
     Watch the test fail on an assertion; a thrown error, crash or
     missing import is not a failing assertion. Then confirm, as a
     positive control, that the test passes against the real code.
  2. Record the evidence: the mutant (what was changed and where, by
     file and site), the test's identity, and the failing assertion's
     message.
  3. A change to a shared test helper, fixture or setup counts as a
     change to every test that uses it, directly or through another
     helper. After such a change, plant a fault in the production path
     those tests are meant to cover and confirm they still fail.
  4. A test that reaches the code through anything other than the
     production entry point (a legacy function, a copy, a stub of the
     code under test) is a finding unless the test states its scope and
     why.
  5. Give the Fourth Out case above as the worked example, reduced to
     the names `expectEvent`, `translate` and `translateLegacy`.
- T3 (coordinator, settled): do not change the agent-baseline block. If
  the rule also belongs there, propose the bullet's exact text in the
  handoff only; a block change is a major release and the owner
  decides it.
- T4 (coordinator, settled): `CHANGELOG.md` gets a new top section,
  `## v4.1.0`, above `## v4.0.0`. It's a minor
  release because agents behave differently and no project must act.
  The section says which skill owns the rule and why.
- Follow the repository's prose rules: `tell_lint.py` reports 0
  blocking findings on each changed file, and the gates pass.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| Changelog order | `scripts/changelog_gate.py` exits 0 with v4.1.0 on top |
| Prose | `prose_gate.py` 0 blocking; `tell_lint.py` 0 blocking on CHANGELOG.md |
| Spelling and anchors | `spelling_gate.py`, `anchors_gate.py` OK |
| Unit tests | `python3 -m unittest discover -s scripts` passes |

No existing test or gate is loosened.

## Done when

The implementer runs the Python gates above. The coordinator runs them
again on a git checkout of the kept tree, then `tl check`. The handoff
quotes the new rule text and the test-first cross-reference, and gives
any proposed baseline bullet.

## Task review

(Filled after the task review.)
