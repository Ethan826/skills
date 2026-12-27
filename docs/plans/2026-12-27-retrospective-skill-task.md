# Task: a skill for looking back, with a second reader

Tranche `retrospective-skill`. Base: branch `release-7.0` at the commit that last changed this file.
The owner approved the texts and the landing procedure on 2026-12-27.

## Problem

The owner wants agents to begin a retrospective by themselves, say when they have failed, and
propose changes to how they work. They seldom do. Told that their mistake had happened again, twelve of
twelve agents changed the scripts, and none looked at its own way of working
(`tests/retrospective/repeated-mistake/`). With the retrospective skill installed and not named, 2 of 8 agents opened it
after a mistake of their own, and the other six committed before they reported the mistake
(`tests/agent-baseline/own-mistake/`).

## What to add

The texts are in `docs/plans/2026-12-27-retrospective-skill/`, called `TEXTS` here. Copy each byte for byte.

1. `skills/retrospective/SKILL.md` and `skills/retrospective/second-reader.md`: the files of the same names in
   TEXTS.
2. `skills/agent-baseline/baseline.md`: `bullet.md`, directly before the bullet that starts "Never use an
   escape hatch." The marker stays at v6, because v6 has not been released. In agent-baseline's `SKILL.md`, "The Rules in the
   Block" gets one row for the bullet, and `about 40 lines` becomes `about 70 lines`.
3. `skills/landing-a-branch/SKILL.md`, Step 4: `landing-item.md` as item 6, directly before "Retire the plan file," which
   becomes item 7. The reference to "Step 4, item 5" in Step 5 stays, and still means the rulings list.
4. `skills/tl-coordinator/SKILL.md`, "Writing the task": `coordinator-item.md` directly after the list item "Done when,"
   and `coordinator-paragraph.md` directly before the paragraph that starts "Keep a task small enough."
5. `anchors.json`: an entry for `retrospective` of kind `none`, with the reason that it is an original skill and states no tool
   version. `README.md`: its row, with the label Broad, beside the other rows with that label.
6. `CHANGELOG.md`, in `## v7.0.0`, by skill. Each claim about runs says what the README beside those runs says, and no more:
   - `retrospective`: the new skill. Of 5 known failures the second reader found 5. It called none of 7 clean cases a failure,
     and every one of those cases was a one-line edit and still got a lesson. Link: `tests/retrospective/second-reader/README.md`.
   - `agent-baseline`: the new bullet. After a mistake that their log recorded, 8 of 8 agents opened the skill before a commit and
     held the commit, against 2 of 8 without the bullet. The skill's wording also changed between the two sets of runs. One of two
     typo runs with the bullet did not stay quiet. Link: `tests/agent-baseline/own-mistake/README.md`.
   - `tl-coordinator`: the rule on who runs each test. 4 of 4 coordinators stopped and asked, against 1 of 4 without it. Link:
     `tests/tl-coordinator/unrunnable-test/README.md`. The rule on trying texts in a scratch clone is "not shown to change behavior."
   - `landing-a-branch`: the new item, "not shown to change behavior."

The folders under `tests/` named here are in the base. The coordinator supplied them.

## Input domain

This changes text and one JSON file. No script changes. A project that has the block at v5 or older reinstalls it, as the
v7.0.0 section already says. No project has v6.

## Rulings (all settled)

- G1. (Owner.) The passage stays whole, with its credit. Nobody shortens or paraphrases it.
- G2. (Owner for `SKILL.md`, `second-reader.md`, and `bullet.md`; coordinator for the rest, on the owner's decisions.) The files in TEXTS are
  settled. If a gate or a review objects to a word in them, report it and leave the word as it is.
- G3. (Owner.) The shared block gets this one bullet. Every other line of it stays as it is.
- G4. (Coordinator.) The hook on trial in this repository is not part of this task.
- G5. (Owner.) A failure that the agent has told its human partner, in its retrospective or in its final answer, does not stand.
- G6. (Owner.) A landing without the skill or without a reader goes on, and says so above the menu.
- G7. (Owner.) The new item in `landing-a-branch` ships without runs, under its label. (Coordinator.) So does the rule on the scratch
  clone. The bullet's sentence for a project without the skill has no run either; the changelog says nothing about it.
- G8. (Coordinator.) In `skills/`, link only to files inside the same skill. Name another skill without a link, as `landing-a-branch` does.

- G9. (Owner, 2026-12-27.) The sentences written for this task use American punctuation: a comma before the "and" or "or" of a list of three or more,
  and commas and periods inside closing quotation marks. An exact string that the reader must type or match goes in code font, with the punctuation
  outside. Existing sentences stay as they are.

## Tests

`tl check` runs: the unit tests in `scripts/`, the anchors, changelog, spelling, and prose gates, `test-baseline.sh`, and the helper tests of
subagent-plan-execution and inline-plan-execution. It does not run `tell_lint.py` by itself.

| Fact | How it is shown | Who runs it |
|---|---|---|
| the skill files are the approved ones | `cmp` of both with TEXTS | coordinator |
| each other text is the approved one, in its place | the base file with the text inserted at the place named above equals the final file, for `baseline.md` and `tl-coordinator`; for `landing-a-branch`, the same with item 6 renumbered to 7 | coordinator |
| the block installs, and v5 is reported | `test-baseline.sh` | `tl check` |
| the block has 68 lines with its markers, and `SKILL.md` has the new row and count | read in the diff | coordinator |
| the skill is registered | `anchors_gate.py` passes, and the entry has the kind `none` and a true reason | implementer; `tl check`; the coordinator reads the entry |
| the registration is needed | `anchors_gate.py` prints `UNREGISTERED retrospective` in a copy without the entry | coordinator |
| the links open | each link in a changed file, and the link to `second-reader.md` in `tests/retrospective/second-reader/README.md`, is resolved from the file that holds it | coordinator |
| the changelog claims what the runs show | each count compared with the README it links to | implementer; coordinator |
| nothing else changed | `git status --porcelain` against the base lists only the files named above; a table in the handoff from each changed hunk to an item | coordinator; implementer writes the table |
| `CHANGELOG.md` and `README.md` were linted | `tell_lint.py`'s summary line for each | implementer |
| the other changed skill files were linted | `tell_lint.py`'s summary line for each | coordinator, before the review |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| the unit tests pass | `python3 -m unittest discover -s scripts` | implementer by file; `tl check` in full |

The implementer writes "coordinator" beside the coordinator's rows, and does not try to run them. The other suites in `.github/workflows/`
run on GitHub before the release. This change touches none of the code they test.

## The review of the prose

Done by the coordinator before this task, on 2026-12-27, with humanized-prose-review. `SKILL.md` and `second-reader.md`: two rounds
with fresh readers, who read the text of the briefs inside the fences and the description too. The loop did not end clean: the
corrections after round 2, and the owner's change to the second brief, have had no fresh reader. The other texts, and the READMEs under `tests/`: the
linter and the coordinator's own reading. Fresh readers for those READMEs are due before the release. The implementer
audits the sentences it writes in `CHANGELOG.md`, `README.md`, and the new row.

## Rules

Do not loosen, delete, or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/`, or `checks/`. Do not commit.

## Done when

Every implementer row of the table is shown in the handoff, with the command's output. The coordinator then runs the coordinator's
rows and records each as a ruling before the review.

## Task review

Codex, `my62dxzf-y7cf98`, 2026-12-27: five major findings and two minor. The coordinator checked each.

- F1: "Tests" now says what `tl check` runs. The loopback tests run on GitHub.
- F2: item 6 gives the counts with their limits.
- F3: the records are now in `tests/retrospective/repeated-mistake/` and `tests/tl-coordinator/unrunnable-test/`. The incident in `coordinator-item.md` is
  finding F7 of review `my5d7bon-hltzqi`, and "ran" is the right word for it.
- F4: the owner decided (G5). The second brief changed, and the reader test was repeated.
- F5: the owner decided (G6). `landing-item.md` gives the procedure.
- F6: rows for position, count, links, and the full list of files.
- F7: the coordinator's rule now has runs. G7 names what has none.
