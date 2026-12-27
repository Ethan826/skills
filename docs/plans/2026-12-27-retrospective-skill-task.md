# Task: a skill for looking back, with a second reader

Tranche `retrospective-skill`. Base: branch `release-7.0` at the commit that adds this file.
The owner approved the text of the skill, of the two briefs and of the bullet on 2026-12-27.

## Problem

The owner wants agents to begin a retrospective by themselves, say when they have failed, and
propose changes to how they work. They seldom do. In a test on 2026-12-26, twelve agents were told
that they had made the same mistake twice, and all twelve went straight to fixing the code. On
2026-12-27 the retrospective skill was installed and not named. After a mistake of their own, 2 of 8 agents
opened it. The other six committed first and reported the mistake afterwards. With one more bullet in the shared
block, 8 of 8 opened it, owned the mistake and held the commit. A fresh reader found 5 of 5
known failures and flagged none of 7 clean cases.

## What to add

1. `skills/retrospective/SKILL.md` and `skills/retrospective/second-reader.md`, byte for byte the
   files in `docs/plans/2026-12-27-retrospective-skill/`.
2. `skills/agent-baseline/baseline.md`: the bullet in
   `docs/plans/2026-12-27-retrospective-skill/bullet.md`, byte for byte, directly before the bullet that starts
   "Never use an escape hatch". The marker stays at v6, because v6 has not been released. In
   agent-baseline's `SKILL.md`, "The Rules in the Block" gets one row for it, and any line count of the block
   that is no longer right is corrected.
3. `skills/landing-a-branch/SKILL.md`, Step 4: one numbered item directly before "Retire the plan file". It says to
   have the second reader read the branch, with a link to `retrospective`, and that a failure
   that stands goes to the human partner before the menu in Step 5. References to the numbers of the items
   in Step 4 stay right.
4. `skills/tl-coordinator/SKILL.md`, "Writing the task", in or beside the item "Done when". Before `session open`, name
   who runs each required test: the implementer, `tl check` or the coordinator. If nobody in the session can
   run a test, do not open the session: ask the owner. A ruling that tells the implementer to report
   the test as not run does not replace the owner's answer. Give the reason: one task required two tests
   that nobody in its session ran, which cost a correction and a review finding.
5. `anchors.json`: an entry of kind `none` for `retrospective`, with its reason. `README.md`: its row, with the
   label Broad.
6. `CHANGELOG.md`, in `## v7.0.0`, by skill:
   - `retrospective`: the new skill, and what the second-reader runs showed, with a link to
     `tests/retrospective/second-reader/README.md`.
   - `agent-baseline`: the new bullet, and what its runs showed, with a link to `tests/agent-baseline/own-mistake/README.md`.
     Say that one of two typo runs did not stay quiet.
   - `landing-a-branch`: the new item, "not shown to change behavior".
   - `tl-coordinator`: the new rule. Without it, 3 of 4 coordinators launched a task with a required test that nobody in the
     session could run. The rule itself is "not shown to change behavior".

`tests/retrospective/second-reader/` and `tests/agent-baseline/own-mistake/` are in the base. The coordinator supplied them. Do not
edit them.

## Input domain

This changes text and one JSON file. No script changes. A project that has the block at v5 or older
reinstalls it, as the v7.0.0 section already says. No project has v6.

## Rulings (all settled)

- G1. (Owner.) The passage stays whole, with its credit. Nobody shortens or paraphrases it.
- G2. (Owner.) The two skill files and the bullet are approved text. If a gate or a review objects to a word in them, report it
  and leave the word as it is; the owner decides.
- G3. (Owner, 2026-12-27; replaces "the shared block does not change".) The shared block gets this one bullet. Every other
  line of it stays as it is.
- G4. (Coordinator.) The hook on trial in this repository is not part of this task.
- G5. (Coordinator.) The release may claim what the runs showed and no more: small numbers, graded by the coordinator, with clean
  cases that were all one-line edits.
- G6. (Coordinator.) The links in items 1, 3 and 6 are relative. `skills/` links to nothing outside `skills/`; `CHANGELOG.md` may.

## Tests

| Fact | How it is shown | Who runs it |
|---|---|---|
| the skill files are the approved ones | `cmp` of both with the copies beside this task | coordinator |
| the bullet is the approved one, and no other line of the block changed | `git diff` of `baseline.md` shows five added lines and nothing removed; compared with `bullet.md` | coordinator |
| the block installs, and v5 is reported | `test-baseline.sh` | `tl check` |
| the skill is registered | `anchors_gate.py` passes | implementer, and `tl check` |
| the registration is needed | `anchors_gate.py` fails in a copy without the new entry | coordinator |
| the links open | the handoff names each link's target | implementer; the coordinator opens them |
| nothing else changed | a table in the handoff from each changed hunk to an item above | implementer; the coordinator reads the diff |
| the prose was linted | `tell_lint.py`'s summary line for `CHANGELOG.md` and `README.md` | implementer, and `tl check` |
| the other changed skill files were linted | `tell_lint.py`'s summary line for each | coordinator, before the review |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| the unit tests pass | `python3 -m unittest discover -s scripts` | implementer by file, `tl check` in full |

The implementer reports the coordinator's rows as "coordinator", and does not try to run them.

## Rules

Do not loosen, delete or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/` or `checks/`. Do not commit.

## Done when

Every implementer row of the table is shown in the handoff, with the command's output. The coordinator then runs
the coordinator's rows and records each as a ruling before the review.
