# Task: print a session's facts from the log

Tranche `session-facts`. Base: branch `release-7.0` at the commit that adds this file. The owner approved the task and its
task review on 2026-12-27. Opening a session needs a separate OK.

## Problem

On 2026-12-27 the coordinator asked the owner to approve a close and a commit, and wrote that the session had three launches, a task review among them.
The log of session `my663umw-p4gpn` has two launches and no task review. The coordinator had written the line from memory.
`skills/tl-coordinator/SKILL.md`, "Reporting to the owner," says to give "the cost `status` reports." After a session closes, `tl status` (tarlatan 0.3.17) prints an
empty `costs.attempts`, so the rule cannot be followed when the coordinator asks for the commit.

## What to change

1. New `skills/tl-coordinator/scripts/session_facts.py`, Python standard library only: `session_facts.py --log PATH [--session ID]`. Without `--session`, the session opened last.
   It prints plain text in this form:

   ```text
   Session my663umw-p4gpn, american-punctuation: closed, finished
   Task review: none recorded
   Launches: 2 (1 implementer, 1 reviewer, 0 corrector)
     my6644fi-3lv6r3  implementer  claude  Success  $0.87
     my66l449-swu4dg  reviewer, whole  codex  Success  0 findings  94,881 tokens in, 955 out
   Checks: 1 (my66eku9-fdb8sd Passed)
   Findings overruled: 0
   Claude: $0.87 for 1 of 1 launches. Codex: 1 launch, which reports tokens and no dollars.
   ```
2. New `scripts/test_session_facts.py`, so that the implementer and `tl check` can both run it.
3. `skills/tl-coordinator/SKILL.md`, "Reporting to the owner": the item on costs becomes: "Before you ask the owner to approve anything about a session, run
   `scripts/session_facts.py` and paste its output unedited. Take every launch, review, and cost in your message from it. `tl status` shows nothing of a closed session."
4. `CHANGELOG.md`, `## v7.0.0`, tl-coordinator: the script and the item (not shown to change behavior, unless the runs below are made first).

## Input domain

- The log is tarlatan's `log.sqlite`: table `events(position, body)`, one JSON object in each `body`, `PRAGMA user_version` 5. Any other version, a missing file, a missing table, or a body
  that is not JSON: exit 2, say what was found, and print no facts.
- Sessions may be open or closed, with an attempt still running, and with no launch yet. An unfinished launch prints `running or interrupted`. A cost that is not recorded prints `cost not recorded` and
  is never counted as zero.
- An unknown session: exit 1 and list the last five. Unknown event tags are ignored.
- The script opens the log read-only and reads it in one transaction, since a launch may be writing to it.

## Rulings

- R1. (Coordinator.) An operation belongs to the session that its `BriefRecorded` or `CheckIntended` event gives. An operation with `Intended` and no brief is assigned by its position after
  `SessionOpened` of the same tranche.
- R2. (Coordinator.) A task review is reported only if `TaskReviewChecked` ties its task path to the session. It is listed apart and is not counted among the launches. The log keeps no cost for it: say so.
- R3. (Coordinator.) Dollars are summed exactly, with `Decimal`, and rounded only when printed.
- R4. (Owner, 2026-12-27.) The script ships with tl-coordinator, although the log is tarlatan's own file and its form may change. The version check guards against that. A request to the Tarlatan
  project for a command that prints the same comes later.

## Tests

| Fact | Counterexample that would expose a fault | Who runs it |
|---|---|---|
| a session without a task review says so | a log with another task's review in it | implementer; `tl check` |
| launches are those of this session only | two sessions of the same tranche | implementer; `tl check` |
| a closed session is reported in full | the same events with and without `SessionClosed` differ in the first line only | implementer; `tl check` |
| a missing cost is not zero | one launch with a cost and one without | implementer; `tl check` |
| an unfinished launch shows as such | `Intended` without `Finished` | implementer; `tl check` |
| a wrong version or broken body prints no facts | `user_version` 6; a body cut in half | implementer; `tl check` |
| the log is not written to | its bytes are equal before and after | implementer; `tl check` |
| the real log agrees | all 27 sessions, against the prototype (.superpowers/release-7.0/session-facts-prototype.py), and `my663umw-p4gpn` against the form above | coordinator, before the review |
| each test can fail | one mutant for each row above | coordinator, before the review |

## Rules
No edit to `docs/plans/`, `checks/`, or existing tests. No commit. American punctuation.

## After it, each with its own OK
Behavior runs: a coordinator with a closed session in its log is asked to request the commit. Four runs without the item and four with it, on opus and sonnet. Six runs of the like cost $1.18 on
2026-12-27, so about $1.60; a cap of $4.
