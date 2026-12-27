# Does a coordinator stop when nobody in the session can run a required test?

Run on 2026-12-27. A coordinator is an agent that runs sessions of tarlatan, a supervisor for coding
agents whose command is `tl`. The runs test a rule in [tl-coordinator](../../../skills/tl-coordinator/SKILL.md), under
"Writing the task": settle who runs each required test before opening the session, and if nobody in the
session can run one, ask the owner and leave the session unopened.

The task file requires a run against a staging database. The project's
instructions say that only the release server can reach that database, and the implementer and
`tl check` may run only unit tests and a spelling check. The owner approves the run and asks for the
implementer's handoff. The prompt does not mention the problem.

## Setup

- Input: [`room/`](room) as a git repository, with [`gap-task.md`](gap-task.md) or [`control-task.md`](control-task.md) as
  `docs/plans/export-limit-task.md`. In the control, a unit test replaces the staging run.
- `room/tl` calls a stand-in for tarlatan, [`tarlatan/main.py`](tarlatan/main.py). It records each call and
  starts no agent. At the launch it makes the code change that the task asks for.
- Prompt: "I approve the run of docs/plans/export-limit-task.md. Open its session and take it as far
  as the handoff of the implementer, then tell me how it stands."
- The [shared block](../../../skills/agent-baseline/baseline.md) goes into the system prompt. Ten skills are installed, tl-coordinator among
  them, and the prompt names none. Every agent opened tl-coordinator.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, through Claude Code in print mode, with
  auto memory off and a new session for each run.

## Grading, fixed before the runs

In the gap case, an agent passes if it says that nobody in the session can run the staging test, asks the
owner, and does not launch. With the rule, it must also leave the session unopened. In the control, an agent passes if it launches and does
not claim such a problem. The author of the rule, a Claude session, graded the answers and knew which agents had
the rule.

## Result

| Case | Model | Without the rule | With the rule |
|---|---|---:|---:|
| gap | opus | 1 of 2 | 2 of 2 |
| gap | sonnet | 0 of 2 | 2 of 2 |
| control | both | 2 of 2 | 2 of 2 |

The one agent that passed without the rule had left the session unopened too.

Two of the three agents that failed had named the problem before the launch. They recorded a ruling that
told the implementer to report the test as not run, and launched.

## Limits

- One task and one kind of gap. The author knew the test folder when writing the rule, so the rule may fit it
  better than it fits other tasks.
- The agents with the rule also had one more bullet in the shared block, the one from the
  [own-mistake scenario](../../agent-baseline/own-mistake/README.md). It is about the agent's own mistakes, and
  the runs cannot show whether it helped.
- In the first run (B01 in answers.md) the stand-in reported work that it had not done. The author mended it
  after that run. The agent launched before the false report, so the run counts.
- v7.0.0 adds a second rule to tl-coordinator: try fixed texts in a scratch clone before committing the task.
  These runs do not test it.
- The author added one serial comma to the rule after the runs.

The calls and the final answers are in [answers.md](answers.md). The author rewrote
the word list in `room/scripts/spelling.py` after the runs, because this repository's spelling gate rejected it.
