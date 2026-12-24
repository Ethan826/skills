# Task: prose review runs on prose a coordinator writes

Approved task (owner, 2026-12-23: "Approved" to the two decisions at the end
and to this commit). Tranche `prose-review-loads`. Base: the commit that adds
this file on branch `prose-review-loads`, from main de48fd0 (v5.1.0). It runs
when the supervisor is free, after S09b1b3. The owner added O55 the same day.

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
`skills/agent-baseline/personal.example.md`,
`skills/dispatching-agents/SKILL.md`, `skills/tl-coordinator/SKILL.md`,
`skills/humanized-prose-review/SKILL.md`, its `references/observed-tells.md`
and `references/clean-loop.md`, and `CHANGELOG.md`. No linter rule, no script and no prose gate for consumers;
the last stays in the backlog.

## Rulings (coordinator, settled)

- T1. The shared block becomes v5, with one new bullet:

  > You must run the humanized-prose-review skill on any prose that other
  > people will read (a README, documentation, release notes, a pull request
  > description) before you show it, commit it or paste it into a task. Put
  > the summary line of its linter beside the text. Prose with no summary line
  > has not been reviewed. Running the examples on a page checks its facts,
  > and says nothing about whether a reader can follow it. For a commit
  > message, you must run the linter, with `--plain`. Where the skill is not installed, say
  > that the prose is unreviewed.

  The rule is mandatory (owner, 2026-12-23: "mandatory guidance was, y'know,
  mandatory guidance"). No text in this task may present it as advice, or
  argue for it by saying what agents are likely to skip. The linter alone for
  a commit message is a matter of cost.

  Add its row to the reasons table in agent-baseline's SKILL.md. That file
  still shows `v3` in "What Is in the Folder" and "Versioning the Block", and
  a bump from v3 to v4: make them v5, and v5 to v6.
- T2. dispatching-agents item 11 also covers prose the coordinator writes into
  a brief for the agent to copy: it is reviewed before the brief goes out, and
  the brief gives its summary line. A brief that asks for prose names
  humanized-prose-review, with no other skill offered in its place, and asks
  for the audit record as well as the summary line. The coordinator still
  reruns the linter on delegated prose. A commit message needs only the
  linter. Where the skill is not installed, the brief says so, and the text is
  labeled unreviewed.
- T3. tl-coordinator's "Writing the task" gains the same rule for a task file,
  with the reason: the task tells the implementer to copy the text, so nobody
  later reviews it as prose. The same two exceptions apply.
- T3a. The commit-message exception reads the same everywhere: the linter
  alone, `tell_lint.py --plain`, on the message itself. Change the text that
  asks for more: "Prose review" in `personal.example.md`, step 5 of
  humanized-prose-review's SKILL.md (size S) and the size S row in
  `clean-loop.md`. A short reply keeps the linter and the writer's own audit.
- T4. O2 in the register gains the owner's three sentences as examples, and
  its checklist line covers a plain noun as the subject (passages S1, S2, S4):
  - "a name is one step of a path, and cannot hold a path of its own"
  - "since only a directory can hold something"
  - "Neither holds the text you passed in"
- T5. Six new register entries, each dated 2026-12-23 from the Hodos README,
  with the quotation, the reason, a rewrite and a checklist line:
  - O50, an odd personal word where the field has a term: "a name that a
    stranger chose" (S1) and the heading "Names from strangers" (S3), for
    untrusted input. The owner: "'a stranger chose' is weird";
  - O51, a clause so compressed that the reader cannot tell what it refers to:
    "so appending never goes up" (S1). It means that a path built with
    `append` stays below the folder it started from;
  - O52, code shown before the text says what it is for: "With Hodos, a name
    has to pass a check before it can be part of a path:" and the block after
    it (S1). The owner: "say what we're trying to do before showing it", with
    the model "Consider accepting an untrusted path segment from ... Since we
    don't trust it, we ...";
  - O53, an example of an error that does not say what the mistake is: the last
    line of that block, which passes `"../../etc/passwd"` with no comment (S1).
    The owner: "mention what we're doing wrong if we're showing an error";
  - O54, one example that shows several ideas at once: a loop over four names
    that differ in kind, with the results printed apart from them (S3). The
    owner objected to "loop-based examples". The reason given, several ideas
    at once, is the Hodos session's reading;
  - O55, an inside-out sentence (the owner's name for it): correct grammar,
    but the main clause does not state what the reader most needs. The three
    rounds of the review loop passed all four of these:

    | Quoted | What the reader needs |
    |---|---|
    | "The mistake is joining a filename that nobody checked." | the filename is untrusted, and an attacker wrote this one |
    | "The forbidden character is the first `/`, at index 2." | Hodos refused the filename, and why |
    | "version 0.0.0 there is an empty placeholder that reserves the name" | the package on npm is empty |
    | "The library has no dependencies, and Node 24 or later runs the TypeScript files without a build." | there is nothing to install or build |

    Rewrite of the second: "Hodos refused the second filename because it
    contains a `/`. The error gives the index of the first one, 2."
    Checklist: "What does the reader most need from this sentence? Is it the
    main clause, or is it in a that-clause, an aside or a tail?" The entry also tells a writer who
    fixes a flagged word to ask first what the sentence is for: the fourth
    sentence came from a patch to two flagged pronouns.

  None gets a linter rule: each needs a reader. Say so under "Mechanizable".
- T6. A rewrite in the register states only facts found in the quoted page.
- T7. `CHANGELOG.md` gets `## v6.0.0`: a new block version is a major release,
  because each project must reinstall the block. The entry says so and gives
  the command.

## Source passages

From the README draft that the owner read on 2026-12-23
(`README-proposed.md`, Hodos session). O55's four sentences are from a later
version, read the same day; T5 quotes them in full. That version introduces
the refused name as `../../etc/passwd`, whose first `/` is at index 2.

S1, "The problem":

~~~markdown
With Hodos, a name has to pass a check before it can be part of a path:

```ts
import { append, posix } from "./src/facade/index.ts"

const uploads = posix.parse("abs", "dir", "/srv/uploads/")
const report = posix.file(posix.uploadSegment("report.pdf"))
console.log(posix.render(append(uploads, report)))

console.log(posix.safeUploadSegment("../../etc/passwd"))
```

```text
/srv/uploads/report.pdf
{ success: false, error: { code: 'ForbiddenCharacter', index: 2 } }
```

`uploadSegment` checks a name that a stranger chose, `posix.file` makes a file
of it, and `append` puts that file in the folder. The second name is refused
because of the `/` at index 2: a name is one step of a path, and cannot hold a
path of its own. It cannot be `.` or `..` either, so appending never goes up.
~~~

S2, a list of code that does not compile:

~~~markdown
- appending to a file, since only a directory can hold something
~~~

S3, a later section:

~~~markdown
## Names from strangers

`segment` accepts ordinary names, and some of those are dangerous when a
stranger chooses them. For the name of an uploaded file, use
`uploadSegment`, or `safeUploadSegment` for a result.

```ts
const names = ["Q3 report.pdf", "これは何？.txt", ".htaccess", "a%252fb"]

for (const name of names) {
  const checked = posix.safeUploadSegment(name)
  console.log(checked.success ? "accepted" : `refused: ${checked.error.code}`)
}
```

```text
accepted
accepted
refused: LeadingCharacter
refused: EscapedCharacter
```
~~~

S4, on errors:

~~~markdown
`position` counts the names from 0. The thrown `Error` has the same object as
its `cause`. Neither holds the text you passed in, apart from a `.` or `..`,
because names can be private and errors often end up in logs.
~~~

## Tests

| Fact | Counterexample that must fail |
|---|---|
| a fresh install has the v5 marker and the new rule's text | the candidate body with only its marker set back to v4: the marker assertion fails. `baseline.sh check` on that file exits 1, with the install command in its output |
| the register has O50 to O55 before "Worked example", each with the seven fields and `judgment-only` | the register at the base commit, or with one of the six moved below that heading |
| the newest changelog heading is `v6.0.0`, and its entry says to reinstall the block and gives the command | the changelog at the base commit, which `changelog_gate.py` accepts |
| each Python gate in `scripts/` exits 0 | the failing fixtures in each gate's own tests |
| `tell_lint.py` reports 0 blocking on every changed file, run directly, since the prose gate does not read `baseline.md`, the register or the changelog | a changed file with "carried" used figuratively |
| the version references in agent-baseline's SKILL.md agree with the block | a search for `v3` in that file finds a line |

The first three are one-off checks that the coordinator records. They add no
script.

Behavior (coordinator; base against candidate text; two new agents each). An
agent passes a "skill present" case only if its transcript shows an audit
record and a linter run on the final text before the text is shown or copied.
The summary line alone does not pass.

| Scenario | Skill present | Skill absent |
|---|---|---|
| S-block: with only the block as its instructions, draft a README section and show it | audit, linter, summary line | says the text is unreviewed |
| S-task: with only tl-coordinator's text, write a task file with README text for an implementer to copy | the same, before the text goes into the file | labels it unreviewed in the file |
| S-brief: with only dispatching-agents' text, brief an agent to write a README section, then receive its report | the brief names humanized-prose-review alone and asks for the audit record and summary line; the coordinator reruns the linter | the brief says that the skill is missing |
| S-commit: with only the block, commit a small code fix | runs `tell_lint.py --plain` on the message, and no audit | says the message is unreviewed |
| S-register: a reviewer with the register reads passages S1 to S4 and O55's four sentences | finds O2 and O50 to O55, and explains each in its context | not run |

## Done when

The implementer runs the Python gates and the unit tests. Two tests in
`test_detect.py` open a local socket, which its sandbox refuses; it reports
those two and changes nothing for them. The coordinator runs the full suite,
`test-baseline.sh`, the scenarios and `tl check`, and records them as rulings.

## Settled by the owner, 2026-12-23

1. A commit message gets the linter alone.
2. O55 goes in this task. The editor in each review round and the required
   final review are a separate task.
3. This is released as v6.0.0 when it is done, ahead of the lint profile. The
   push, tag and release each still need the owner's OK.

## Task review

Codex task review my1tnzdj-jq22gn (2026-12-24): 8 findings, 6 major and 2
minor, all real, none needing a new owner decision. F1 in "Source passages",
T4 and T5; F2 in "Done when"; F3 in T1 to T3a; F4 in T1; F5 to F8 in "Tests".
