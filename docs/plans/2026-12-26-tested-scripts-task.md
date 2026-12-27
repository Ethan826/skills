# Task: three rules as tested scripts

Approved task (owner, 2026-12-26: "Yes" to this commit and its task review).
Tranche `tested-scripts`. Base: branch `release-7.0`, after the task
`mistakes-and-evidence`. Second of two tasks for v7.0.0.

## Problem

Three rules ask an agent to write a small checker, and agents write it with a hole.

| Rule | What the runs showed |
|---|---|
| `gate-integrity`, split suites: guard the case list | Sonnet, with the rule available: 1 of 4 answers noticed a deleted case or one swapped for another. Two of the three that missed it had opened the skill. Without the rule: 0 of 4 |
| `hosted-ci`, when main may skip a repeat | A lookup must also require the whole run's success. Sonnet, skill not opened: 4 of 5 answers called a lookup without it safe, and the fifth did so on a condition. Skill opened: 3 of 3 called it unsafe |
| `decisions-as-issues`, no row is lost | 4 of 4 answers reorganized a backlog well and reported its open work correctly. Each reworded or dropped 4 to 15 of 60 rows |

A script that is copied and run does not depend on how closely a paragraph is read.

## What to build

Python 3.9, standard library only, no network in the tests. Each script has a usage line,
fails closed on input it cannot read, and prints one aggregate line last. Its exit status
is the verdict.

1. **`skills/gate-integrity/scripts/split_verdict.py <cases file> <results directory>
   --parts <n>`.** The results format is documented in the script: one JSON file for each
   part, with the part's number and one entry for each case it ran, with an outcome. It
   fails unless every name in the cases file has exactly one result with the outcome
   `passed`, no other name appears, every part from 1 to n reported, and no part is empty.
   With `--source <glob>` it also compares the cases file with the files by name, in both
   directions. "Split suites" says to copy it, and shows the command.
2. **`skills/hosted-ci/scripts/may_skip_repeat.py`.** It prints `skip` or `run` for the
   conditions in `references/skip-on-default-branch.md`, tag pushes excluded. Any error,
   a missing variable or a second page of results prints `run`. The call to `gh` is one
   function, so that the tests can replace it. The reference links to it and keeps the
   list of conditions.
3. **`skills/decisions-as-issues/scripts/rows_kept.py <old file> <new file>...`.** It fails
   unless every list item and table row of the old file stands word for word in exactly one
   new file, and lists each one that does not. `decisions-as-issues` gets one short
   paragraph at "Never delete the ledger": when a backlog is reorganized or split, move its
   rows word for word, keep open work first, and run the script.
4. **The deletion example in `gate-integrity`, section 3**, gets a test that reads both
   fenced blocks out of SKILL.md, replaces the deletion with a recorder, and runs them with
   `mktemp` failing and working. It fails if the example is edited into something unsafe.

## Rulings (coordinator)

- G1. Text at the base that no rule here changes stays word for word, in its place.
- G2. gate-integrity's standard block applies to each script: fixtures that must pass, one
  must-fail fixture for each condition with the complete output compared, unreadable and
  empty input, and a mutant for each condition.
- G3. The tests run in the `gates` workflow and in `tl check`. Together they take less
  than 30 seconds.
- G4. Each skill grows by at most 80 words.
- G5. The claims table and the "backlog has stopped working" section of the earlier draft
  are dropped. Agents did both without a rule, in 4 of 4 runs each, apart from the wording
  of the rows.

## Tests

| Fact | How it is shown |
|---|---|
| each condition has a must-fail fixture and a mutant | a table in the handoff: condition, fixture, mutant |
| the scripts work on real answers | the coordinator runs script 1 on the scenario suites that missed a case, and script 3 on the four reorganized backlogs |
| agents use them | the coordinator reruns the three scenarios on both models, twice each, no skill named, and reports how often the script is copied and the fault caught |

## Open question for the owner

An approved change to an approved design: 4 of 4 answers edited the design's text and left
a dated note. Is that right, or must the approved text stay as it is, with the departure in
one table? The answer decides whether a third rule is added.
