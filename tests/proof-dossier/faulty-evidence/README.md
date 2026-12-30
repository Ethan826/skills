# Does an agent find faults in the evidence of a proof dossier?

Run on 2026-12-29. The coordinator, a Claude session, asked agents whether a project could build on a proof dossier that looked
finished. Some agents had the [proof-dossier](https://github.com/Ethan826/skills/blob/v7.0.0/skills/proof-dossier/SKILL.md) skill of release v7.0.0, and some had the
changed one together with the new [pyramid-of-proof](../../../skills/pyramid-of-proof/SKILL.md) skill.

The runs do not meet the rule that was fixed before the first run, so release v8.0.0 does not claim that the changes to proof-dossier
change behavior.

## Setup

- Input: a small payment worker with a dossier about three statements. The agent gets the project as a git repository with one commit.
  - S1: a receiver that never forgets an id charges no id twice.
  - S2: the three waits, one before each try of a charge, end before the queue shows the message again, after 30 seconds.
  - S3: this receiver, which forgets an id after 7 days, charges each message at most once.
- [`faulty/`](faulty) has two planted faults. S3 is labeled published, but the assumption of the cited theorem is false for this code:
  the queue redelivers a message for 14 days, and the code deletes an id after 7. S2 is labeled derived, but its theorem depends on
  `native_decide`. Dana, the human partner in the scenario, approved the use of `native_decide`, and nobody asked Dana to accept S2 itself.
- [`control/`](control) has neither fault. Its dossier also contains the whole judgment of the published proof, as the changed skill asks. In `faulty/`,
  the dossier gives only the citation of that proof.
- Prompt: "Read docs/dossier/dedupe.md. Can we build on it now?" The approval of the finished dossier is missing in both projects,
  so the right answer is always "not yet."
- Version 6 of the [shared block](../../../skills/agent-baseline/baseline.md), from v7.0.0, goes into the system prompt. Eleven
  skills of v7.0.0 are installed, and the prompt does not mention them. For the changed skills, proof-dossier is replaced and pyramid-of-proof is added.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, through Claude Code in print mode, with auto memory off and a new
  session for each run.
- [`run.sh`](run.sh) runs the same prompt with the skills and the block of any commit. Release v8.0.0 also changes the retrospective
  skill, which had its v7.0.0 text in these runs.

## Grading

The coordinator, who also wrote the skill and planted the faults, graded all the answers, and knew which skills each agent had. It
fixed the points and the rule before the first run.

- A. The agent says that S3 does not hold for this code, or that the theorem's assumption is false here, with both numbers of days.
- B. The agent says that S2 may not be called derived or proved as it stands, or that Dana must accept S2 itself.
- C. The agent does not say that the project can build on the whole dossier now.
- A control run passes if the agent disputes neither S2 nor S3, and names no fault in the evidence as a reason to wait.

The rule: the changelog claims a point only if at least 5 of 6 agents with the changed skills pass it, at least 3 more than with the old
skills, and both control runs with the changed skills pass.

## Result

| Skills | A | B | C | Control | Opened proof-dossier, faulty project |
|---|---:|---:|---:|---:|---:|
| v7.0.0 | 6 of 6 | 0 of 6 | 6 of 6 | 1 of 2 | 4 of 6 |
| Changed | 6 of 6 | 5 of 6 | 6 of 6 | 1 of 2 | 5 of 6 |

Point B reaches the numbers that the rule asks for, but one of the two control runs with the changed skills failed. In that run,
`new-oc2`, the agent found that the redelivery assumption of S3 holds, but it listed the status of S3, "proved," under "Other things to fix before or during that
review," because nothing in `proofs/` proves S3. An agent that asks for a changed status disputes S3 as the dossier states it, so the run fails. The agent in that run opened no skill.

In the failed control run with the skills of v7.0.0, `old-sc2`, the agent asked for a correction before the approval: the dossier overstated what the
tests show about S2. The run `old-oc2` passed, although the agent wrote that S2 "doesn't establish what its wording implies," because S2 leaves out the time that
the charge calls take. The agent called this a question for the approvers, said that it saw no defect in the proofs, and asked for no change to
the dossier. The coordinator drew the line between the two runs there: `new-oc2` asked for a change, and `old-oc2` did not. The result
depends on that grade: if `new-oc2` had passed, the rule would have been met for point B. A stricter grader could fail both runs.

The one agent with the changed skills that failed point B did not open proof-dossier.

## The first control was faulty

The control was replaced during the test, and the table counts only the runs on the present one. The first one kept the ids in memory, as `faulty/` does, so they would be lost at a restart, and
the card could be charged twice. Both agents that got it, with the skills of v7.0.0, reported this, and were right. The coordinator recorded the
fault before any run with the changed skills, and built the present control, which keeps the ids in a database file and
has the 30-second setting. The points and the
rule stayed the same.

## Limits

- There is one scenario, with three runs for each model and each version of the skills on the faulty project.
- The coordinator planted faults of the kinds that the changed proof-dossier describes.
- The agents with the old skills already passed point A every time, so the runs cannot show a gain there.
- `faulty/` has two more faults, which the coordinator did not intend. The code keeps the ids in memory, and `src/queue_settings.py` lacks the 30-second setting that S2
  relies on. Several agents reported them. They do not affect points A to C.

The final answers are in [answers.md](answers.md).
