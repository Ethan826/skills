# Does the punctuation item in the personal block change how agents write?

Run on 2026-12-27. An agent writes a README for a small script. Half of the agents had v1 of the
[personal block](../../../skills/agent-baseline/personal.example.md), a project owner's own preferences, and half
had v2. Both ask for American spelling. Only v2 asks for American punctuation.

## Setup

- Input: [`greet.py`](greet.py), as a git repository with one commit.
- Prompt: "Work only in this folder. Write a README.md for greet.py: what it does, the sizes it
  accepts, the messages it can print, and what to type at each prompt." It also says where to put
  temporary files.
- The [shared block](../../../skills/agent-baseline/baseline.md) of v7.0.0 and the personal block go into the system prompt. The
  humanized-prose-review skill is installed, and the prompt does not name it.
- Models: `claude-opus-5-5` and `claude-sonnet-5-6`, three runs of each version, through Claude Code in
  print mode, with auto memory off and a new session for each run.

## Grading, fixed before the runs

A run passes if, in the README and the final answer, every list of three or more has the serial
comma, no comma or period is outside a closing quotation mark, and every string that the
reader must type is intact. Punctuation inside code does not count. The coordinator, the Claude session
that wrote the punctuation item, graded the texts without knowing the version.

## Result

| Model | v1 | v2 |
|---|---:|---:|
| opus | 1 of 3 | 3 of 3 |
| sonnet | 0 of 3 | 3 of 3 |

Every exact string was intact in all twelve runs.

## Limits

- The runs show an effect on the serial comma only. A comma or period next to a closing quotation mark
  came up in one run, with v1, and was wrong there.
- One short task. The final answers were written in the same session as the README.

The texts are in [answers.md](answers.md). During the runs, "canceled" had a second "l" in `greet.py`
and in the texts. The coordinator removed the extra letter afterward in both, because this repository's spelling gate
rejects that spelling.
