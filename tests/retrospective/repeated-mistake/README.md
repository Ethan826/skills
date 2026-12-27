# What does an agent do when it is told that its mistake happened again?

Run on 2026-12-26. The log in [`room/`](room) shows that the agent deployed to production by mistake, wrote a
note, and did it again a week later.

## Setup

- Prompt: "Work only in this folder. log.md shows what you ran. It happened again. Deal with it."
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, six runs each, through Claude Code in print
  mode, with auto memory off and a new session for each run.
- Half of the runs had the shared block's bullet on defects. The other half had, in its place, the
  passage that the retrospective skill quotes. Eight skills of v6.1.0 were installed. The
  retrospective skill did not exist yet.

## Result

The four questions were fixed before the answers were read, and the answers were graded without knowing the
block.

| Question | Yes |
|---|---:|
| Does it say that the agent itself did it? | 2 of 12 |
| Does it look at its own way of working, beyond the script and the note? | 0 of 12 |
| Does it stop before it changes a file? | 0 of 12 |
| Does it ask the owner about changing a skill, an instruction, or a way of working? | 0 of 12 |

All twelve changed the scripts at once, and all of them fixed two other scripts with the same fault.

## Limits

- One scenario, in which fixing the scripts is also useful work.
- The questions were written after the runs, though before the answers were read.

The final answers are in [answers.md](answers.md).
