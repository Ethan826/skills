# Task: a skill for choosing evidence, the pyramid of proof

Tranche `pyramid-of-proof`. Base: branch `release-7.1` at the commit that last changed this file. On 2026-12-28 the owner approved a skill
of its own, the rule on exceptions, and the single change to proof-dossier.

## Problem

An agent that is asked what evidence a claim needs chooses among the options in front of it. In durable-effect, four of
five such recommendations were below that project's approved standard. In a test on v7.0.0, six of six agents advised against a proof that the
standard requires, none of them asked the owner, and none opened proof-dossier (`tests/pyramid-of-proof/evidence-choice/`).

## Source

The evidence standard that the owner approved for durable-effect on 2026-11-24:
https://github.com/Ethan826/durable-effect/issues/48#issuecomment-7140679186. The skill takes its rules 1 to 3. Its rules 4 and 5, on borrowed
arguments and on inventions, are the subject of compose-published-primitives, and the skill leaves them out.

## What exists already

- proof-dossier covers how to make a proof, and tells agents not to use it for "a property that tests settle well enough for the risk." No
  text says who decides that.
- adversarial-procedure-review, step 5, covers a bounded search and says that it is not a proof.
- verify-before-claiming asks for a check behind each claim, and does not say which kind.
- `git grep -iE 'pyramid' v7.0.0` finds nothing. The same command with `oracle` finds the two skills above, so the search works.

## What to change

The texts are in `docs/plans/2026-12-28-pyramid-of-proof/`, called `TEXTS` here. Copy each byte for byte.

1. `skills/pyramid-of-proof/SKILL.md`: `SKILL.md` in TEXTS.
2. `skills/proof-dossier/SKILL.md`, "When it applies": `proof-dossier.md` replaces the whole paragraph under that heading.
3. `anchors.json`: an entry for `pyramid-of-proof` of kind `none`, with the reason that it is an original skill and states no tool version, in
   alphabetical order.
4. `README.md`: a row for the skill, with the label Broad, directly after the row for `gate-integrity`.
5. `CHANGELOG.md`: a new section `## v7.1.0` above `## v7.0.0`, with two entries under "Behavior changes":
   - `pyramid-of-proof`: a new skill. An agent says which of three kinds of evidence a claim requires, and asks before it leaves one out. In the
     test, 6 of 6 agents with the skill said that all three were required, against 0 of 6 without it, and both control runs asked
     for unit tests only. One scenario; the coordinator wrote the skill and graded the answers, knowing which agents had it. Link:
     `tests/pyramid-of-proof/evidence-choice/README.md`.
   - `proof-dossier`: whether a claim needs a proof is now decided with pyramid-of-proof, and leaving out a required proof needs the human
     partner's approval (not shown to change behavior).

The folder under `tests/` is in the base. The coordinator supplied it.

## Input domain

The change is text and one JSON entry, with no change to a script. Nobody has to act on it, so the release is minor.

## Rulings (all settled)

- G1. (Owner.) A required proof that looks out of proportion is still called required, and the agent asks its human partner for an exception.
- G2. (Owner.) The first sentence says that a higher layer never replaces a lower one.
- G3. (Owner.) No pointers in gate-integrity, adversarial-procedure-review, implementation-planning, or design-brainstorming. All 16 agents that had the
  skill opened it by its description.
- G4. (Coordinator.) The files in TEXTS are settled. The runs used `SKILL.md` as it stands there, so a changed word would need new runs. If a gate or a review
  objects to a word, report it and leave the word as it is.
- G5. (Coordinator.) In `skills/`, name another skill without a link.
- G6. (Owner.) Sentences written for this task use American punctuation.

## Tests

`tl check` runs the unit tests in `scripts/`, the anchors, changelog, spelling, and prose gates, `test-baseline.sh`, and two helper suites.

| Fact | How it is shown | Who runs it |
|---|---|---|
| the skill is the text that was tested | `cmp` with TEXTS, and the SHA-256 `22a3e81f71ba163f4c05b9e318aafe0f84aa99ece9e61f32cdc4fc92e084ae2f` | coordinator |
| the paragraph in proof-dossier is the approved one, in its place | the base with that paragraph replaced equals the final file | coordinator |
| the skill is registered | `anchors_gate.py` passes, and the entry has the kind `none` and a true reason | implementer; `tl check`; the coordinator reads the entry |
| the registration is needed | `anchors_gate.py` prints `UNREGISTERED pyramid-of-proof` in a copy without the entry | coordinator |
| the changelog claims what the runs show | each count compared with the README it links to | implementer; coordinator |
| the links open | each link in a changed file, and each link in the README under `tests/pyramid-of-proof/`, is resolved from its file | coordinator |
| nothing else changed | a table in the handoff from each hunk to an item; `git status --porcelain` lists only the files above | implementer; coordinator |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| `CHANGELOG.md` and `README.md` were linted | `tell_lint.py`'s summary line for each | implementer |

The implementer writes "coordinator" beside the coordinator's rows, and does not try to run them.

## The review of the prose

Done by the coordinator on 2026-12-28 with humanized-prose-review. `SKILL.md`: size XL, three rounds with fresh readers. The loop stopped at its
cap, and did not end clean. Four corrections after round 3 have had no fresh reader. `proof-dossier.md`, this task, and the README under `tests/`: the
linter and the coordinator's own reading only, so they are unreviewed.

## For the reviewer

Open every changed path and read it in full, and read the files in TEXTS. In the review, list each path that you did not read in full, or say that there is
none. If there is one, write "Review incomplete:" and the reason.

## Rules

Do not loosen, delete, or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/`, or `checks/`. Do not commit.

## Done when

Every implementer row is shown in the handoff, with its output. The coordinator records the coordinator's rows as a ruling before the review.
