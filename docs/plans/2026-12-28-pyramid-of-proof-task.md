# Task: a skill for choosing evidence, the pyramid of proof

Tranche `pyramid-of-proof`. Base: branch `release-7.1` at the commit that last changed this file. On 2026-12-28 the owner approved a separate
skill for the pyramid of proof, the rule on exceptions, and the changes to proof-dossier.

## Problem

An agent that is asked what evidence a claim needs chooses among the options in front of it. In durable-effect, on
2026-12-26, the evidence that an agent recommended for four of five statements (S5, S8 P1, S14(c), and S24 of its issue 85) was below that project's
approved standard, by the note of the session that worked there. In a test on v7.0.0, six of six agents advised against a proof that the
standard requires, and none opened proof-dossier (`tests/pyramid-of-proof/evidence-choice/`).

## Source

The evidence standard that the owner approved for durable-effect on 2026-11-24:
https://github.com/Ethan826/durable-effect/issues/48#issuecomment-7140679186. The skill takes rules 1 to 3 of the standard:

- "If the claim depends on how the Restate server, the SDK or the Effect runtime behaves, each such premise needs a register entry and a fixture with a failing control."
- "If the claim quantifies over interleavings, attempts, replays or journal contents, it needs the bounded exhaustive check."
- "A claim about an executor decision needs a proof if a violation could go undetected until after one of these has happened: an external effect is performed twice,
  performed when it should not be, or skipped; a journal record is lost; replay diverges; or handler code receives a wrong value from the executor."

The skill puts them in general words, and narrows the third. By its rule, a replay that diverges or a wrong value given to other code does not by itself require a proof.
A project with a stricter rule, such as durable-effect, uses its own rule in place of the skill's (G10). The standard's rules 4 and 5, on borrowed
arguments and on inventions, are the subject of compose-published-primitives, and the skill leaves them out.

## What exists already

- proof-dossier covers how to make a proof, and tells agents not to use the skill for "a property that tests settle well enough for the risk." No
  text says who decides that.
- adversarial-procedure-review, step 5, covers a bounded search and says that it is not a proof.
- verify-before-claiming asks for a check behind each claim, and does not say which kind.
- `git grep -iE 'pyramid' v7.0.0` finds nothing. The same command with `oracle` finds adversarial-procedure-review and proof-dossier, among others, so the search works.

## What to change

The texts are in `docs/plans/2026-12-28-pyramid-of-proof/`, called `TEXTS` here. Copy each byte for byte.

1. `skills/pyramid-of-proof/SKILL.md`: `SKILL.md` in TEXTS.
2. `skills/proof-dossier/`: `SKILL.md` becomes equal to `proof-dossier-SKILL.md` in TEXTS, `dossier-template.md` to
   `proof-dossier-dossier-template.md`, and the new file `published-proofs.md` to `proof-dossier-published-proofs.md`. `check-axioms.sh`, `test-clean.sh`, and
   `prose.keep.json` stay as they are. The changes are in every section of `SKILL.md` but "The order"; section 7 changes in one place.
   `skills/retrospective/`: `SKILL.md` becomes equal to `retrospective-SKILL.md` in TEXTS, which changes steps 1, 3, and 4 of "The second reader," and `second-reader.md` to
   `retrospective-second-reader.md`.
3. `anchors.json`: an entry for `pyramid-of-proof` of kind `none`, with the reason that it is an original skill and states no tool version,
   between `public-api-argument-shape` and `purescript-rows-and-newtypes`.
4. `README.md`: a row for the skill, with the label Broad, directly after the row for `gate-integrity`, and this description: "Choose the evidence that a claim needs: tests against the real
   system, a bounded search, a proof, or ordinary tests alone." The words of the description and of item 6 are fixed: if a gate objects to one, report it and leave it. In "Who approves proof
   work," add the line `Proof approvals: one (statements)   # only the statements are reviewed, before proving` after the line for `two`, change the comment on the named reviewer to
   `# that person gives both approvals in place of you`, and add after "If the line is missing, it uses two.": "Only you can accept a claim without the proof that it needs, even if the
   line gives the name of a reviewer."
5. `CHANGELOG.md`: insert the whole of `changelog-v8.0.0.md` in TEXTS directly above `## v7.0.0`, byte for byte, with one empty line between the two
   sections. Its links are written for `CHANGELOG.md`, so they do not open from TEXTS. The coordinator wrote the section, and compared each sentence with the words of its source.
6. `CHANGELOG.md`, in `## v7.0.0`, agent-baseline, first item: "12 of 12 agents named a mechanism that would stop the mistake, and made or proposed the change, up from 0 of 12 with v5. Their
   block had this wording" becomes "12 of 12 agents with v6 named a mechanism that, in the coordinator's judgment, would stop the mistake, and made or proposed the change, up from 0 of 12 with v5. The coordinator did not try the mechanisms. The block of the v6 agents had this wording".

The two folders under `tests/`, `pyramid-of-proof/` and `proof-dossier/`, are in the base. The coordinator supplied both.

## Input domain

The change is text and one JSON entry, with no change to a script. A project that used proof-dossier v7.0.0 may have to act (the first two entries for
proof-dossier in `changelog-v8.0.0.md`), so by the
policy at the top of `CHANGELOG.md` the release is major. The owner chose v8.0.0 on 2026-12-29.

## Rulings (all settled)

- G1. (Owner.) A required proof that looks out of proportion is still called required, and the agent asks its human partner for an exception.
- G2. (Owner.) The first sentence says that a higher layer never replaces a lower one.
- G3. (Owner.) No pointers in gate-integrity, adversarial-procedure-review, implementation-planning, or design-brainstorming. In the runs with the first and the second draft in
  `tests/pyramid-of-proof/`, all 16 agents opened the skill by its description.
- G4. (Owner, 2026-12-28.) A claim that the owner accepted without a required proof may be used, is labeled, and is never counted as established. The agent evaluates the
  quality of a published proof, and considers a machine-checked proof when the work is too tricky to reason through.
- G5. (Coordinator, 2026-12-29.) The texts were reviewed again after every edit. The last set of runs in `tests/pyramid-of-proof/` used `SKILL.md` as it stands in TEXTS, with an
  earlier draft of `proof-dossier-SKILL.md`. The runs with the changed skills in `tests/proof-dossier/` used `SKILL.md` and the three proof-dossier files as they stand.
- G6. (Coordinator.) The files in TEXTS are settled. A changed word would need a new review round. In `SKILL.md` and the proof-dossier files, it would need new runs too. If a gate or a review objects to a word, report it and
  leave the word as it is.
- G7. (Coordinator.) In `skills/`, name another skill without a link.
- G8. (Owner.) Sentences written for this task use American punctuation.
- G9. (Coordinator, 2026-12-29.) The rule fixed before the runs in `tests/proof-dossier/` was not met, so the changelog says that the changes to proof-dossier are not shown to change
  behavior, and does not give the count for point B.
- G10. (Owner, 2026-12-29.) The skill keeps its narrower rule for when a proof is required, and this task says what the rule leaves out of the standard.

## Tests

`tl check` runs the unit tests in `scripts/`, the anchors, changelog, spelling, and prose gates, `test-baseline.sh`, and two helper suites. On GitHub, before the
release, `gates` also runs the tests of humanized-prose-review and compares the shared helpers. The entry in `anchors.json` starts four more workflows there: `check-effect-v4`,
`check-effect-v4-lint`, `check-purescript-gotchas`, and `check-readable-functional-code-tsdoc`.

| Fact | How it is shown | Who runs it |
|---|---|---|
| the skill is the approved and tested text | `cmp` with TEXTS, and the SHA-256 `a1bc833f77b0c76187594ec1c2d4982826fa1df387836061dd2b4ad16f74b143`, which the test README gives too | coordinator |
| proof-dossier is the approved text | `cmp` of the three files with TEXTS; the three other files are equal to the base | coordinator |
| retrospective is the approved text | `cmp` of the two files with TEXTS; `diff` of `SKILL.md` with the base shows only the three steps of item 2 | coordinator |
| the v7.0.0 entry is corrected | the base section with the words of item 6 replaced equals the final section | coordinator |
| the skill is registered | `anchors_gate.py` passes, and the entry has the kind `none`, a true reason, and its place | implementer; `tl check`; the coordinator reads the entry |
| the registration is needed | `anchors_gate.py` exits 1 and prints `UNREGISTERED pyramid-of-proof` in a copy without the entry, and passes with it | coordinator |
| the new section is the approved text | the text from `## v8.0.0` up to `## v7.0.0` in `CHANGELOG.md`, without its last empty line, equals `changelog-v8.0.0.md` in TEXTS | implementer; coordinator |
| the changelog claims what the runs show | each count and each statement about the runs, compared with the README that the entry links to and with the recorded answers | coordinator |
| the README section on proof approvals is right | read: the four lines, and the sentence of item 4 | coordinator |
| the README row is right | read: label Broad, directly after `gate-integrity`, link to `skills/pyramid-of-proof/SKILL.md`, and the description word for word as item 4 gives it | coordinator |
| the links open | each link in a changed file, and each link in the two READMEs under `tests/`, is resolved from its file | coordinator |
| nothing else changed | a table in the handoff from each hunk to an item; `git status --porcelain --untracked-files=all` lists the nine files above, and nothing else | implementer; coordinator |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py` | implementer, and `tl check` |
| `CHANGELOG.md` and `README.md` were linted | `tell_lint.py` reports 0 blocking findings for each, as it does in the base; notes on old text stay | implementer |

In the handoff, the implementer writes "coordinator" beside each row that only the coordinator runs, and does not try to run it. In a shared row, the
implementer shows the implementer's part.

## The review of the prose

Done by the coordinator with humanized-prose-review. The three files of proof-dossier were read whole as they stand in round 15, on 2026-12-28. No reader reported a place that
must change; five minor points are left for a later release. The two files of retrospective were read whole in round 10, and have not changed since. `SKILL.md` was read before
its last runs, and has not changed since. The two READMEs under `tests/` and this file were read whole on 2026-12-29, in rounds 16 to 27, and `changelog-v8.0.0.md` in rounds 22 to 27.

## For the reviewer

Open every changed path and read it in full, and read the files in TEXTS. In the review, list each path that you did not read in full, or say that there is
none. If there is one, write "Review incomplete:" and the reason.

## Rules

Do not loosen, delete, or skip a test or a gate. Do not edit `docs/plans/`, `tests/`, `scripts/`, or `checks/`. Do not commit.

## Done when

Every implementer row is shown in the handoff, with its output. The coordinator records the coordinator's rows as a ruling before the review.

## Task review

Codex, `my7ij4sk-2qbe9p`, 2026-12-28: one major finding and six minor. The coordinator checked each, and all were right.

- F1: the owner decided (G4), and proof-dossier now says what the owner decided.
- F2: the changelog section says which set of runs it means, and what the runs do not show.
- F3: the test README says what `run.sh` runs, and gives the hash of the tested text.
- F4: rows for the README row, the changelog's shape, the place of the entry, the exit code, and the full list of files.
- F5: "Problem" lists the four statements and the source of the count, and "Source" quotes the rules.
- F6: the comma is corrected. The coordinator changed the text further and tested it again. "The review of the prose" says what was read, and when.
- F7: "Tests" lists the workflows on GitHub.

After this review the coordinator changed the texts further, in several more rounds of prose review, and added the changes to retrospective and to the v7.0.0 entry. Codex reviewed the task again.

Codex, `my9hux8r-iwl1ix`, 2026-12-29, on e1e6ffa: two major findings and five minor. The coordinator checked each, and all were right.

- R1: item 6 and the changelog section say who did not try the mechanisms: the coordinator. One agent had tried its own.
- R2: the changelog section and the test README say that no agent proposed an exception. One had asked whether the owner wanted one.
- R3: the owner decided (G10), and "Source" says what the skill leaves out.
- R4: left for a later release, because a change to proof-dossier needs new runs. Its section 4 does not say which theorems need witnesses; its checklist does.
- R5 and R6: the two rows are stricter, and the test README has one more limit.
- R7: two test records now link to the files of v7.0.0 that their runs used.
