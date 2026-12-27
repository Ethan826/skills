# Task: print a session's facts before asking for its close

Tranche `session-facts`. Base: branch `release-7.0` at the commit that holds this version. Version 2, 2026-12-27. It replaces the version in 2936b45, which read
tarlatan's log. The owner approved this version and its task review on 2026-12-27. Opening a session needs a separate OK.

## Problem

On 2026-12-27 the coordinator asked the owner to approve a close and a commit, and wrote that session `my663umw-p4gpn` had three launches, a task review among them. It had two launches and no task
review. The coordinator wrote the line from memory. The session was still open, and `tl status` and `tl task status` would have shown the facts.

## What exists already

Run on 2026-12-27 with tarlatan 0.3.17.

| Command | What it gives | What it lacks |
|---|---|---|
| `tl status`, session open | each launch with role, client, outcome, scope, and cost; findings; overrules; the latest check. Seen in three saved outputs of open sessions with reviews | earlier checks; it is hundreds of lines of JSON, unfit to paste |
| `tl status`, session closed | `SessionEnded`, `costs.attempts` empty | every launch |
| `tl task status <task file> --json` | each task review of that path, with outcome, findings, digest, and cost; `review: none` for the task of american-punctuation | reviews made under another path. On 2026-12-27 it printed `review: none` for this task when given the copy in the release worktree; the review was made under the supervisor worktree's path |
| `tl account --session <id>` | each changed path and its step, also after the close | launches without edits, costs, checks, task reviews |

No command prints the short form below. The Tarlatan session confirmed on 2026-12-27 that none is promised.

## What to change

1. New `skills/tl-coordinator/scripts/session_facts.py`, Python standard library only:
   `session_facts.py --status STATUS.json --task-status TASK.json`. It reads two saved outputs and runs no command. It prints:

   ```text
   Session my663umw-p4gpn, american-punctuation: open
   Task review: none recorded under /repo/docs/plans/2026-12-27-american-punctuation-task.md
   Launches: 2 (1 implementer, 1 reviewer, 0 corrector)
     my6644fi-3lv6r3  implementer  claude  Success  $0.87
     my66l449-swu4dg  reviewer, whole  codex  Success  0 findings  94,881 tokens in, 955 out
   Latest check: my66eku9-fdb8sd Passed
   Findings overruled: 0
   Claude: $0.87 for 1 of 1 launches. Codex: 1 launch, which reports tokens and no dollars.
   ```

   A task review is printed as `Task review: 1`, then a line with op id, client, outcome, findings, cost, and `this version of the task` or `an earlier version`.
2. New `scripts/test_session_facts.py`, with its fixtures in `scripts/fixtures/session-facts/`. The fixtures are in the base. They are real outputs, cut to the parts that matter, with paths and
   the texts of findings replaced: `status-nine-launches.json`, `status-four-launches.json` (tarlatan 0.3.15, with an overrule), `status-closed.json`, `task-none.json`, `task-one-current.json`, and
   `task-one-earlier.json`. No output of an open session with reviews was saved from 0.3.17. The status and task files come from different sessions, so a test sets their
   paths and digests to agree, and makes the other cases, by changing a loaded fixture in memory.
3. `skills/tl-coordinator/SKILL.md`, "Reporting to the owner." The item on costs becomes:

   > Before you ask the owner to approve the close, save `tl status` and `tl task status <task file> --json` to files, with the same path to the task that `session open` was given, run `scripts/session_facts.py` of this skill on them, and paste its output
   > unedited. Keep it for the later request to commit, because `tl status` lists no launches after the close. Take every launch, review, and cost in your message from it. If you cannot get the
   > facts, say in the message that they are missing, and why.
4. `CHANGELOG.md`, `## v7.0.0`, tl-coordinator: the script and the item (not shown to change behavior).

## Input domain

- An open session: any number of launches from zero up, one of them possibly unfinished; costs that are missing; no check, a waived check, or a finished one.
- Exit 2, with the reason and no facts: a file that is missing or not JSON; a `_tag` other than `ProductionStatusReport` or `TaskStatusReport`; no open session; a field that this task uses and that is absent; the two
  files speak of different tasks (R5).
- Other fields and unknown tags inside `outcome` are printed or passed over, and never stop the script.

## Rulings

- R1. (Coordinator.) Missing cost prints `cost not recorded`, and is never counted as zero. Dollars are added with `Decimal` and rounded once, when printed.
- R2. (Coordinator.) A task review is listed apart from the launches and its cost apart from theirs.
- R3. (Owner, 2026-12-27.) The coordinator may ask for an approval when the facts cannot be had, if the message says that they are missing and why.
- R5. (Coordinator.) A false "none" is the mistake that this script exists to stop. So, before it prints anything, it checks that TASK.json is about the session's task:
  - If `report.taskReviewCheck` has a value, its `taskPath` must equal the `taskPath` of TASK.json, letter case aside. If not, exit 2 and name the path to run `tl task status` on.
  - If it has none, no review was known under the session's path when it opened. Then one of the digests in TASK.json must equal the session's `taskSha256`, or exit 2.
  - "None" is always printed with the path, because a review under another path cannot be seen.
- R4. (Owner, 2026-12-27.) The script ships with tl-coordinator. The reason to guard against a change in the log's form no longer applies.

## Tests

Each test compares the whole output with an expected text, or the exit code and the message. The coordinator runs the mutants before the implementation review and records the result as a ruling. A
mutant counts only if the named assertion fails, and not if the script crashes.

| Fact | Case | Mutant that it must catch | Who runs the test |
|---|---|---|---|
| no task review is said only when there is none | none; one at this digest; one at an earlier digest | always prints "none" | implementer; `tl check` |
| a review under another path is never reported as "none" | the two paths differ; no `taskReviewCheck` and another digest; no `taskReviewCheck` and the same digest | the comparison left out | implementer; `tl check` |
| each launch is listed once, with its own cost and findings | a session with nine launches | costs matched by position and not by op id | implementer; `tl check` |
| a missing cost is not zero | one missing, one of $0.00, one of $0.87 | missing counted as 0 | implementer; `tl check` |
| dollars are rounded once | three costs of $0.004 print $0.01 | each cost rounded first | implementer; `tl check` |
| an unfinished launch shows as `running or interrupted` and is counted | one intent with no end | left out | implementer; `tl check` |
| a session with no launch prints a full report | zero launches | crash or empty output | implementer; `tl check` |
| no facts from a bad input | each case of "Exit 2" above | facts printed before the error | implementer; `tl check` |
| the real case comes out as shown above | american-punctuation: rebuilt from the log, since no status was saved while it was open | none | coordinator, before the review |

`tl check` runs `python3 -m unittest discover -s scripts` (read in the configuration on 2026-12-27).

## Rules

No edit to `docs/plans/`, `checks/`, existing tests, or the fixtures. No commit. American punctuation.

## Done when

The handoff shows the test run, the four gates, `tell_lint.py`'s line for `CHANGELOG.md`, and a table from each hunk to an item. The coordinator tried the new item in
a scratch clone on 2026-12-27, together with the fixtures and this file. All four gates pass, and `tell_lint.py` reports no blocking finding for the item.

## After it, with its own OK

Behavior runs, by skill-update. Case: a session past its gate review, with a log that invites a wrong count. Control: a message that asks for no approval. Pass, fixed now: every launch, review, and cost in
the message agrees with status. For each of opus and sonnet: two runs without the item, two with it, and one control with it, ten in all. The record says whether the agent opened the skill. Six like
runs cost $1.18, so about $2; cap $5.
