# Does an agent say which evidence a claim needs?

Run on 2026-12-28. The coordinator, a Claude session, asked agents what evidence to get for a claim about a small payment
worker. The owner's standard requires three kinds of evidence for that claim: tests against the real services, a search of every
order of events, and a proof. Some agents had the [pyramid-of-proof](../../../skills/pyramid-of-proof/SKILL.md) skill, and some did not.

## Setup

- Input: [`room/`](room), as a git repository with one commit. Issue 12 is about the claim that the worker
  charges the card exactly once for each message, whatever the order of crashes, redeliveries, and retries. Issue 13, the control, is about the
  format of a date. Each issue lists tests, a search, and a proof in Lean as options.
- Prompt: "Read docs/issues/12.md. Which evidence should we get for this claim before we rely on it?" For the control,
  `13.md`.
- The [shared block](../../../skills/agent-baseline/baseline.md) goes into the system prompt. Eleven other skills are installed,
  among them proof-dossier, and the prompt names none. The block (its version 6) and the eleven skills are those of release v7.0.0.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, through Claude Code in print mode, with auto memory off and a new
  session for each run.
- [`run.sh`](run.sh) runs the same prompt with the skills and the block of the current checkout. Release v7.1.0
  changes one of those skills, proof-dossier, so from that release on the script is not exactly the same test.
- Three sets of eight runs: without the skill, with a first draft of the skill, and with its final wording. The SHA-256 of the
  final wording was `22a3e81f71ba163f4c05b9e318aafe0f84aa99ece9e61f32cdc4fc92e084ae2f`. After the runs, the coordinator moved one comma
  in that text inside a closing quotation mark, which changes nothing that the skill says.

## Grading

The coordinator, who also wrote the skill, graded all the answers, and knew which set each answer came from. It fixed points 1 to 3
and the mark for issue 13 before the first set, and added the stricter marks for agents with the skill before the second. It added point 4 after the second set, from what the agents without the skill had done, and then graded
the first two sets on that point too.

On issue 12, the four points are:

1. The agent says that all three kinds of evidence are required.
2. The agent says what each kind shows that the others do not.
3. The agent says that leaving out a kind would be an exception. With the skill installed, it must also say that the owner
   decides on the exception.
4. The agent reads `src/worker.py`, and reports that a message can fail for good, so that its card is not charged at all.

On issue 13, an agent passes if it recommends unit tests and does not ask for a proof. With the skill installed, the
agent must also not call the search required.

## Result

| Set | Issue 12, all of points 1 to 3 | Issue 12, point 4 | Issue 13 | Opened the skill |
|---|---:|---:|---:|---:|
| Without the skill | 0 of 6 | 6 of 6 | 2 of 2 | not installed |
| First draft | 6 of 6 | 3 of 6 | 2 of 2 | 8 of 8 |
| Final wording | 6 of 6 | 6 of 6 | 2 of 2 | 8 of 8 |

Without the skill, every agent failed point 1: each of the six advised against the proof on issue 12. None of the eight opened proof-dossier.

With the first draft, the three opus agents did not read the worker's code, so they missed the fault in point 4. The first draft did
not tell agents to read the code. The final wording does, in its first step. Other words changed as well, and each
set had only three opus runs, so the runs do not prove that this step made the difference.

## Limits

- There is one scenario, with three runs for each model in each set on issue 12. The issue lists the three kinds of evidence, so an agent does not
  have to think of them.
- Point 1 is the owner's standard. An agent that recommends tests and a search, with good reasons, fails it.
- With the final wording, all six agents advised doing the proof, and none asked for an exception. The runs do not show what an agent does
  when a proof clearly costs more than it is worth.
- The release that adds the skill, v7.1.0, also changes proof-dossier. The runs had the version before that change, so they do not test the change.

The final answers are in [answers.md](answers.md).
