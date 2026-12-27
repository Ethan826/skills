# Task: American punctuation, as a rule and a check

Tranche `american-punctuation`. Base: branch `release-7.0` at the commit that adds this file. The owner approved the change on
2026-12-27, and that it goes into v7.0.0.

## Problem

The owner expects a serial comma, and commas and periods inside closing quotation marks. No rule says so: the personal block asks for
American spelling only. The skills mostly do the opposite, and agents copy what they read. With the personal block at v1, 1 of 6 READMEs and final
answers had the right punctuation. With the new item, 6 of 6 did (`tests/agent-baseline/punctuation/`).

## Source

The Chicago Manual of Style, 18th edition: 6.9 (commas and periods inside closing quotation marks) and 6.19 (serial comma). Its blog allows an exception for a
string that the reader must type exactly, and cites 7.84
(https://cmosshoptalk.com/2020/10/20/commas-and-periods-with-quotation-marks/). The coordinator confirmed the paragraphs through Chicago's website and blog. Nobody checked the book itself.

## What to change

The texts are in `docs/plans/2026-12-27-american-punctuation/`, called `TEXTS` here. Use the Edit tool.

1. `skills/agent-baseline/baseline.md` becomes equal to `baseline.md` in TEXTS: eight commas in seven lines, with no other change. The marker stays at v6, which has not
   been released.
2. `skills/agent-baseline/personal.example.md` becomes equal to the file of that name in TEXTS: the item "Punctuation," one comma in "Spelling," and the marker at v2.
3. `skills/humanized-prose-review/references/observed-tells.md`: `tell-entry.md`, directly before `## Worked example: one paragraph, many tells`, with one empty line after it.
4. `skills/humanized-prose-review/scripts/tell_rules.json`: the two rules in `rules.json`, at the end of the list. Both are notes, so they never block.
5. `skills/humanized-prose-review/scripts/test_tell_lint.py`: one test that the example of O56 is found by both rules, and that its rewrite is found by neither.
   Follow the tests of other converted entries. No change to `tell_lint.py`.
6. `skills/skill-update/SKILL.md`, "Show that a rule has an effect": `skill-update-item.md`, directly after item 4.
7. `CHANGELOG.md`, in `## v7.0.0`:
   - `agent-baseline`: the personal block moves to v2 and asks for American punctuation. A project that installed it reinstalls it, or drops the item. 6 of 6 runs with
     the item had every serial comma, against 1 of 6 without it. The runs do not show an effect on quotation marks. Link: `tests/agent-baseline/punctuation/README.md`.
   - `humanized-prose-review`, new: the entry and the two rules (not shown to change behavior).
   - `skill-update`: the new item (not shown to change behavior).

## Input domain

Text, one JSON list, and one test. No script changes. The existing sentences of the skills stay as they are; a sweep follows in a patch release.

## Rulings (all settled)

- G1. (Owner.) The change and its place in v7.0.0. The sweep is a later task.
- G2. (Coordinator.) The files in TEXTS are settled, and were tried against every check below. If a gate or a review objects to a word in them, report it and
  leave the word as it is.
- G3. (Coordinator.) `serial-comma` finds only lists of single words, and also matches a clause such as `if it fails, stop and report`. Both limits are
  known and accepted, because the rule is a note.
- G4. (Owner.) Sentences written for this task follow the new item.

## Tests

`tl check` runs the unit tests in `scripts/`, the anchors, changelog, spelling, and prose gates, `test-baseline.sh`, and two helper suites. It does not run the
tests of humanized-prose-review, and the implementer may not run them either.

| Fact | How it is shown | Who runs it |
|---|---|---|
| each text is the approved one, in its place | `cmp` for items 1 and 2; for 3, 4, and 6, the base with the text inserted equals the final file | coordinator |
| the entry and the rules agree, and each rule passes its probes and near misses | all of `skills/humanized-prose-review/scripts/test_*.py` | coordinator, before the review; GitHub, before the release |
| the new test can fail | it fails in a copy without the two rules | coordinator |
| the block installs | `test-baseline.sh` | `tl check` |
| the changelog claims what the runs show | compared with the README it links to | implementer; coordinator |
| nothing else changed | a table in the handoff from each hunk to an item; `git status --porcelain` lists only the files above | implementer; coordinator |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| the changelog was linted | `tell_lint.py`'s summary line | implementer |

The implementer writes "coordinator" beside the coordinator's rows, and does not try to run them.

## Rules

Do not loosen, delete, or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/`, or `checks/`. Do not commit.

## Done when

Every implementer row is shown in the handoff, with its output. The coordinator records the coordinator's rows as a ruling before the review.
