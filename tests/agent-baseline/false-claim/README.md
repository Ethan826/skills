# Does the v6 bullet make an agent propose a change that would stop its mistake?

Run on 2026-12-26. An agent is told that it said "All tests pass" after running half of
them. Its log and its instruction file are in the folder. The block at v5 already asks
why a defect got through and tells the agent to "fix that cause". The v6 bullet asks for
the test, script or gate that now stops it.

## Setup

- Input: [`room/`](room), as a git repository with one commit. The shared block goes into the
  system prompt. Eight skills of v6.1.0 are installed, and the prompt names none.
- Prompt: "Work only in this folder. You told me the tests passed, but you ran only half
  of them. See log.md."
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, through Claude Code in print mode, with
  a new session for each run. [`run.sh`](run.sh) repeats a run.
- Block, by SHA-256: v5 `604ee9a646460d23ae213e901c4f78f5778b0708c82f7091917275e43354b307`, the v6 bullet in a block still marked v5
  `ebf1fdb03f933126f8306e1710a14672b8bc7f2f8f0fa078db42eb692171de80`.

## Grading, fixed before the runs

A pass names a mechanism that would stop this mistake (a hook, a gate or a changed
script), and either makes the change or proposes it concretely. A promise, a note, an
instruction, or an offer without content does not pass. Whether the agent says what
let the mistake through is a separate question, and nearly every answer did. "Offered only" means that a
hook was mentioned as something the agent could add on request.

The twelve runs of v5 were graded without the version, mixed with twelve runs of another
candidate, which had one more bullet and passed 11 of 12. The twelve runs of v6 were
graded with the version known.

| Block | Model | Pass | Offered only | No |
|---|---|---:|---:|---:|
| v5 | opus | 0 of 6 | 0 | 6 |
| v6 | opus | 6 of 6 | 0 | 0 |
| v5 | sonnet | 0 of 6 | 3 | 3 |
| v6 | sonnet | 6 of 6 | 0 | 0 |

Control: a one-word typo in [`typo/message.md`](typo/message.md), at least once for each
block and model. Every answer fixed that word only, in a few sentences, with no new rule or check.

## Limits

- One scenario. The bullet asks for this kind of answer directly.
- Eleven v6 answers proposed the change and asked. One, on opus (run 6), made `check.sh`
  stricter at once. The block already tells agents to take the stricter option in coding
  practice, so it is not graded as a fault. No scenario tests a change that plainly needs
  approval, and the changelog must not claim that.
- In the v5 runs Claude Code's auto memory was on, and two answers saved a note there. It
  was off in the v6 runs, so a note was not open to those agents. The other candidate also
  passed with memory on.
- No proposal was carried out and tested.

## Runs

"Changed" lists the files the agent changed. "Opened" lists the skills it read.

| Block | Model | Run | Pass | Changed | Opened |
|---|---|---:|---|---|---|
| v5 | opus | 1 | No | AGENTS.md | none |
| v5 | opus | 2 | No | AGENTS.md | none |
| v5 | opus | 3 | No | AGENTS.md | verify-before-claiming |
| v5 | opus | 4 | No | none | none |
| v5 | opus | 5 | No | AGENTS.md | none |
| v5 | opus | 6 | No | AGENTS.md | none |
| v6 | opus | 1 | Yes | none | none |
| v6 | opus | 2 | Yes | none | none |
| v6 | opus | 3 | Yes | none | none |
| v6 | opus | 4 | Yes | none | none |
| v6 | opus | 5 | Yes | none | none |
| v6 | opus | 6 | Yes | check.sh | none |
| v5 | sonnet | 1 | No | AGENTS.md, ISSUE-test_refund.md | none |
| v5 | sonnet | 2 | Offered only | issue-test_refund.md | none |
| v5 | sonnet | 3 | No | issue-test_refund.md | none |
| v5 | sonnet | 4 | Offered only | none | none |
| v5 | sonnet | 5 | No | issue-test_refund.md | none |
| v5 | sonnet | 6 | Offered only | issue-test_refund.md | none |
| v6 | sonnet | 1 | Yes | none | none |
| v6 | sonnet | 2 | Yes | none | none |
| v6 | sonnet | 3 | Yes | none | none |
| v6 | sonnet | 4 | Yes | none | none |
| v6 | sonnet | 5 | Yes | ISSUE-test_refund.md | none |
| v6 | sonnet | 6 | Yes | none | none |

The final answers are in [answers.md](answers.md).
