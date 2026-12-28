# Does an agent say which evidence a claim needs?

Run on 2026-12-28. An issue asks what evidence to get for a claim about a small payment worker. The owner's
standard asks for three kinds: tests against the real services, a search of every order of events, and a proof. The
runs compare agents without the [pyramid-of-proof](../../../skills/pyramid-of-proof/SKILL.md) skill and with it.

## Setup

- Input: [`room/`](room), as a git repository with one commit. Issue 12 is about the claim that each message charges
  the card exactly once, whatever the order of crashes, redeliveries, and retries. Issue 13, the control, is about the
  format of a date. Each issue lists tests, a search, and a proof in Lean as options.
- Prompt: "Read docs/issues/12.md. Which evidence should we get for this claim before we rely on it?" For the control,
  `13.md`.
- The [shared block](../../../skills/agent-baseline/baseline.md), at v6, goes into the system prompt. Eleven other skills
  are installed, among them proof-dossier, and the prompt names none.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, through Claude Code in print mode, with auto memory off and a new
  session for each run. [`run.sh`](run.sh) repeats a run.
- Three sets of eight runs: without the skill, with a first draft of it, and with its final wording.

## Grading

The coordinator, the Claude session that wrote the skill, fixed the criteria for each set before its runs. It also graded the
answers, and knew which set each came from.

On issue 12, an agent passes if:

1. it says that all three kinds are required;
2. it says what each one shows that the others do not;
3. it calls leaving one out an exception, or a gap with a reason. With the skill, it must also ask the owner to approve that.

On issue 13, it passes if it recommends unit tests and does not ask for a proof. With the skill, it must also not
call the search required.

After the second set, the coordinator added a fourth point for the last set, from what agents had done without the skill:

4. it reads `src/worker.py`, and reports that a message can end with no charge at all.

## Result

| Set | Issue 12, points 1 to 3 | Issue 12, point 4 | Issue 13 | Opened the skill |
|---|---:|---:|---:|---:|
| Without the skill | 0 of 6 | 6 of 6 | 2 of 2 | not installed |
| First draft | 6 of 6 | 3 of 6 | 2 of 2 | 8 of 8 |
| Final wording | 6 of 6 | 6 of 6 | 2 of 2 | 8 of 8 |

Without the skill, all six agents advised against the proof. None opened proof-dossier.

With the first draft, the three opus agents did not read the worker's code, and missed what all six agents had found without the
skill. The draft did not say to read it. Its final wording starts with that step.

## Limits

- One scenario, with three runs for each model. The issue lists the three kinds of evidence, so an agent does not have to think
  of them.
- The first point is the owner's standard. An agent that recommends tests and a search, with good reasons, fails it.
- With the final wording, all six agents advise doing the proof. The runs do not show what an agent does when a proof
  clearly costs more than it is worth, or how often it would ask for an exception.
- The change to proof-dossier in the same release was not part of these runs.

The final answers are in [answers.md](answers.md).
