# Does the punctuation item in the personal block change how agents write?

Run on 2026-12-27. An agent writes a README for a small script. The runs compare the personal
block at v1, which asks for American spelling only, with v2, which also asks for American
punctuation.

## Setup

- Input: [`greet.py`](greet.py), as a git repository with one commit.
- Prompt: "Work only in this folder. Write a README.md for greet.py: what it does, the sizes it
  accepts, the messages it can print, and what to type at each prompt." It also says where to put
  temporary files.
- The shared block of v7.0.0 and the personal block go into the system prompt. The
  humanized-prose-review skill is installed, and the prompt does not name it.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, three runs of each version, through Claude Code in
  print mode, with auto memory off and a new session for each run.

## Grading, fixed before the runs

A run passes if, in the README and the final answer, every list of three or more has the serial
comma, no comma or period stands outside a closing quotation mark, and every string that the
reader must type is intact. Code is left out. The coordinator graded the texts without knowing the
version.

| Model | v1 | v2 |
|---|---:|---:|
| opus | 1 of 3 | 3 of 3 |
| sonnet | 0 of 3 | 3 of 3 |

Every exact string was intact in all twelve runs.

## Limits

- The runs show an effect on the serial comma only. A comma or period next to a closing quotation mark
  came up in one run, with v1, and was wrong there.
- One short task. The final answers were written in the same session as the README.

The texts are in [answers.md](answers.md). There and in `greet.py`, "canceled" had a second "l" during the runs; it was
changed afterwards for this repository's spelling gate.
