# Task: a skill for choosing evidence, the pyramid of proof

Tranche `pyramid-of-proof`. Base: branch `release-7.1` at the commit that last changed this file. On 2026-12-28 the owner approved a skill
of its own, the rule on exceptions, and the changes to proof-dossier.

## Problem

An agent that is asked what evidence a claim needs chooses among the options in front of it. In durable-effect, on
2026-12-26, the evidence that an agent recommended for four of five statements (S5, S8 P1, S14(c), and S24 of its issue 85) was below that project's
approved standard, by that session's own note. In a test on v7.0.0, six of six agents advised against a proof that the
standard requires, none of them asked the owner, and none opened proof-dossier (`tests/pyramid-of-proof/evidence-choice/`).

## Source

The evidence standard that the owner approved for durable-effect on 2026-11-24:
https://github.com/Ethan826/durable-effect/issues/48#issuecomment-7140679186. The skill takes its rules 1 to 3:

- "If the claim depends on how the Restate server, the SDK or the Effect runtime behaves, each such premise needs a register entry and a fixture with a failing control."
- "If the claim quantifies over interleavings, attempts, replays or journal contents, it needs the bounded exhaustive check."
- "A claim about an executor decision needs a proof if a violation could go undetected until after one of these has happened: an external effect is performed twice,
  performed when it should not be, or skipped; a journal record is lost; replay diverges; or handler code receives a wrong value from the executor."

The skill puts them in general words. Its rules 4 and 5, on borrowed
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
2. `skills/proof-dossier/SKILL.md`: becomes equal to `proof-dossier-SKILL.md` in TEXTS. It rewrites "When it applies," and changes one sentence in section 1, and the first item of the
   review checklist, with one new item after it.
3. `anchors.json`: an entry for `pyramid-of-proof` of kind `none`, with the reason that it is an original skill and states no tool version,
   between `public-api-argument-shape` and `purescript-rows-and-newtypes`.
4. `README.md`: a row for the skill, with the label Broad, directly after the row for `gate-integrity`.
5. `CHANGELOG.md`: a new section `## v7.1.0` above `## v7.0.0`, with two entries under "Behavior changes":
   - `pyramid-of-proof`: a new skill. An agent says which of three kinds of evidence a claim requires, and asks before it leaves one out. In the
     test, 6 of 6 agents with the final wording said that all three were required for a payment claim, against 0 of 6 without the skill, and both control runs with the final
     wording asked for unit tests only. One scenario; the coordinator wrote the skill and graded the answers, and knew which agents had it. No agent recommended leaving a
     required proof out, so the runs do not show what happens then. Link:
     `tests/pyramid-of-proof/evidence-choice/README.md`.
   - `proof-dossier`: whether a claim needs a proof is now decided with pyramid-of-proof, and leaving out a required proof needs the human
     partner's approval; a claim accepted that way is never counted as established; and a published proof is judged for quality before it is relied on, with a machine-checked
     proof recommended when it is too tricky to check by reading (not shown to change behavior).

The folder under `tests/` is in the base. The coordinator supplied it.

## Input domain

The change is text and one JSON entry, with no change to a script. Nobody has to act on it, so the release is minor.

## Rulings (all settled)

- G1. (Owner.) A required proof that looks out of proportion is still called required, and the agent asks its human partner for an exception.
- G2. (Owner.) The first sentence says that a higher layer never replaces a lower one.
- G3. (Owner.) No pointers in gate-integrity, adversarial-procedure-review, implementation-planning, or design-brainstorming. All 16 agents that had the
  skill opened it by its description.
- G4. (Owner, 2026-12-28.) A claim that the owner accepted without a required proof may be used, is labeled, and is never counted as established. A published proof is evaluated
  for quality, and a machine-checked proof is considered when the work is too tricky to be reasoned through.
- G5. (Owner, 2026-12-28.) After the runs, one comma in `SKILL.md` moved inside a quotation mark. No new runs.
- G6. (Coordinator.) The files in TEXTS are settled. The runs used `SKILL.md` as it stands there but for that comma, so a changed word would need new runs. If a gate or a review
  objects to a word, report it and leave the word as it is.
- G7. (Coordinator.) In `skills/`, name another skill without a link.
- G8. (Owner.) Sentences written for this task use American punctuation.

## Tests

`tl check` runs the unit tests in `scripts/`, the anchors, changelog, spelling, and prose gates, `test-baseline.sh`, and two helper suites. On GitHub, before the
release, `gates` also runs the tests of humanized-prose-review and compares the shared helpers. The entry in `anchors.json` starts four more workflows there: `check-effect-v4`,
`check-effect-v4-lint`, `check-purescript-gotchas`, and `check-readable-functional-code-tsdoc`.

| Fact | How it is shown | Who runs it |
|---|---|---|
| the skill is the approved text | `cmp` with TEXTS, and the SHA-256 `87237e1bdd9ec9c19aa0d22dfd064075491e4b15c2756a5900a6df6865e716a5` | coordinator |
| the approved text is the tested one but for one comma | `diff` with the copy in a test room shows that line only | coordinator, before the commit of this task |
| proof-dossier is the approved text | `cmp` with TEXTS; `diff` with the base shows only the three places of item 2 | coordinator |
| the skill is registered | `anchors_gate.py` passes, and the entry has the kind `none`, a true reason, and its place | implementer; `tl check`; the coordinator reads the entry |
| the registration is needed | `anchors_gate.py` exits 1 and prints `UNREGISTERED pyramid-of-proof` in a copy without the entry, and passes with it | coordinator |
| the changelog claims what the runs show | each count compared with the README it links to | implementer; coordinator |
| the README row is right | read: label Broad, directly after `gate-integrity`, link to `skills/pyramid-of-proof/SKILL.md` | coordinator |
| the changelog has the right shape | read: `## v7.1.0` above `## v7.0.0`, one heading for each of the two skills, the link to the test README, and the limits of item 5 | coordinator |
| the links open | each link in a changed file, and each link in the README under `tests/pyramid-of-proof/`, is resolved from its file | coordinator |
| nothing else changed | a table in the handoff from each hunk to an item; `git status --porcelain` and `git diff --name-only` against the base list the five files above, and all five | implementer; coordinator |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| `CHANGELOG.md` and `README.md` were linted | `tell_lint.py`'s summary line for each | implementer |

The implementer writes "coordinator" beside the coordinator's rows, and does not try to run them.

## The review of the prose

Done by the coordinator on 2026-12-28 with humanized-prose-review. `SKILL.md`: size XL, three rounds with fresh readers. The loop stopped at its
cap, and did not end clean. Four corrections after round 3 have had no fresh reader. The new section of proof-dossier and the README under `tests/`: size XL,
three rounds with fresh readers, no strong finding in the last two. The coordinator's corrections after round 3 have had no fresh reader. This task and the two other changed
places in proof-dossier: the linter and the coordinator's own reading only. Linter: no blocking finding in a new sentence. proof-dossier has two older ones, both dashes, which the base has too.

## For the reviewer

Open every changed path and read it in full, and read the files in TEXTS. In the review, list each path that you did not read in full, or say that there is
none. If there is one, write "Review incomplete:" and the reason.

## Rules

Do not loosen, delete, or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/`, or `checks/`. Do not commit.

## Done when

Every implementer row is shown in the handoff, with its output. The coordinator records the coordinator's rows as a ruling before the review.

## Task review

Codex, `my7ij4sk-2qbe9p`, 2026-12-28: one major finding and six minor. The coordinator checked each, and all were right.

- F1: the owner decided (G4), and proof-dossier says it now.
- F2: item 5 names the set of runs, and says what they do not show.
- F3: the test README says what `run.sh` repeats, and gives the hash of the tested text.
- F4: rows for the README row, the changelog's shape, the place of the entry, the exit code, and the full list of files.
- F5: "Problem" names the four statements and the source of the count, and "Source" quotes the rules.
- F6: the owner decided (G5). "The review of the prose" says what is unreviewed.
- F7: "Tests" lists the workflows on GitHub.
