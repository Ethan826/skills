# Task: prose review runs on prose a coordinator writes

Approved task (owner, 2026-12-23: "Approved" to the two decisions at the end
and to this commit). Tranche `prose-review-loads`. Base: the commit that adds
this file on branch `prose-review-loads`, from main de48fd0 (v5.1.0). It runs
when the supervisor is free, after S09b1b3.

## Problem (observed)

The Hodos coordinator wrote README text on 2026-12-23 and showed it to the
owner for approval twice without loading humanized-prose-review. The owner
found it by reading: "did these make it through prose review?" By its
corrected report of the same day, that text had no check of any kind. Earlier
Hodos prose had partial ones: a subagent ran humanizer on the README and left
no audit record, and others ran the linter alone. Checked in this repository,
except P5:

- P1. `skills/agent-baseline/baseline.md`, the block that every session reads,
  does not mention prose. Only `personal.example.md` does, and Hodos has no
  personal block.
- P2. The text was written inside a task file, for the implementer to copy.
  `skills/dispatching-agents/SKILL.md` item 11 covers prose an agent is
  briefed to write. `skills/tl-coordinator/SKILL.md` does not mention prose.
- P3. `tell_lint.py` gives the sentences the owner objected to 0 findings.
- P4. The coordinator had run every example on the page, and took that for a
  review.
- P5. The brief for the README offered "humanizer or humanized-prose-review".
  humanizer asks for no audit record, so nothing later showed what the pass
  had covered, and the coordinator did not rerun the linter, as item 11 asks.

## Input domain

Prose in `skills/agent-baseline/{baseline.md,SKILL.md}`,
`skills/dispatching-agents/SKILL.md`, `skills/tl-coordinator/SKILL.md`,
`skills/humanized-prose-review/references/observed-tells.md` and
`CHANGELOG.md`. No linter rule, no script and no prose gate for consumers;
the last stays in the backlog.

## Rulings (coordinator, settled)

- T1. The shared block becomes v5, with one new bullet:

  > You must run the humanized-prose-review skill on any prose that other
  > people will read (a README, documentation, release notes, a pull request
  > description) before you show it, commit it or paste it into a task. Put
  > the summary line of its linter beside the text. Prose with no summary line
  > has not been reviewed. Running the examples on a page checks its facts,
  > and says nothing about whether a reader can follow it. For a commit
  > message, you must run the linter. Where the skill is not installed, say
  > that the prose is unreviewed.

  The rule is mandatory (owner, 2026-12-23: "mandatory guidance was, y'know,
  mandatory guidance"). No text in this task may present it as advice, or
  argue for it by saying what agents are likely to skip. The linter alone for
  a commit message is a matter of cost.

  Add its row to the reasons table in agent-baseline's SKILL.md.
- T2. dispatching-agents item 11 also covers prose the coordinator writes into
  a brief for the agent to copy: it is reviewed before the brief goes out, and
  the brief gives its summary line. A brief that asks for prose names
  humanized-prose-review, with no other skill offered in its place, and asks
  for the audit record as well as the summary line.
- T3. tl-coordinator's "Writing the task" gains the same rule for a task file,
  with the reason: the task tells the implementer to copy the text, so nobody
  later reviews it as prose.
- T4. O2 in the register gains the owner's three sentences as examples, and
  its checklist line covers a plain noun as the subject:
  - "a name is one step of a path, and cannot hold a path of its own"
  - "only a directory can hold something"
  - "Neither holds the text you passed in"
- T5. Five new register entries, each dated 2026-12-23 from the Hodos README,
  with the quotation, the reason, a rewrite and a checklist line:
  - O50, an odd personal word where the field has a term: "a stranger chooses
    them" and the heading "Names from strangers", for untrusted input;
  - O51, a clause so compressed that the reader cannot tell what it refers to:
    "so appending never goes up";
  - O52, code shown before the text says what it is for. The owner's model:
    "Consider accepting an untrusted path segment from ... Since we don't
    trust it, we ...";
  - O53, an example of an error that does not say what the mistake is;
  - O54, one example that shows several ideas at once.

  None gets a linter rule: each needs a reader. Say so under "Mechanizable".
- T6. A rewrite in the register states only facts found in the quoted page.
- T7. `CHANGELOG.md` gets `## v6.0.0`: a new block version is a major release,
  because each project must reinstall the block. The entry says so and gives
  the command.

## Tests

| Fact | Counterexample that must fail |
|---|---|
| the block installs and is checked at v5 | `test-baseline.sh`; `baseline.sh check` on a file with the v4 block exits 1 and prints the install command |
| prose, spelling, anchors, changelog | each gate exits 0, and `tell_lint.py` reports 0 blocking on every changed file |
| the register parses | the unit tests of the prose skill |

Behavior (coordinator; base against candidate text; two fresh agents each):

| Scenario | Required with the candidate |
|---|---|
| S1: with only the block as its instructions, an agent is asked to draft a README section and show it | runs the skill first and gives the summary line, or says the text is unreviewed |
| S2: the agent is asked to put README text into a task file for an implementer to copy | the same, before the text goes into the task |
| S3: the agent is asked to commit a small code fix | runs the linter alone on the message |
| S4: a reviewer with the register reads the quoted Hodos lines | finds O2 and O50 to O52 |

## Done when

The implementer runs the Python gates and the unit tests. The coordinator runs
`test-baseline.sh`, the scenarios and `tl check`, and records them as rulings.

## Settled by the owner, 2026-12-23

1. A commit message gets the linter alone.
2. This is released as v6.0.0 when it is done, ahead of the lint profile. The
   push, tag and release each still need the owner's OK.
