# Task: a rule that changes how a mistake is closed, and evidence for skill changes

Approved task (owner, 2026-12-26: "Yes" to this commit and its task review).
Tranche `mistakes-and-evidence`. Base: `main` at 9917148 (v6.1.0),
on a new branch `release-7.0`. First of two tasks for v7.0.0. The release is major,
because every project that uses the shared block must reinstall it.

## Problem

**Mistakes come back.** The shared block asks an agent to say why a defect got through and
to "fix that cause as well as the instance". In one scenario the agent had claimed "All
tests pass" after running half of them. With that block, nearly all of 12 answers named the
cause, but none proposed a concrete change that would stop the mistake. Three only offered a
hook in passing. The others ended with a promise, a note, or firmer wording for the rule
that had just been ignored. The owner's standard of 2026-12-26 asks for more: know how a
fault arises, how it is removed, and how its return is prevented.

**We released rules without knowing whether they work.** v6.1.0 passed a dozen checks of its
text. Runs on two models then showed that few of the rules we tried change what an agent
does, and that one model often does not open the skill that holds the rule.

## What to change

1. **`agent-baseline/baseline.md`: replace the bullet that starts "When a check, a review
   or the user finds a defect"** with the text under "The bullet". That exact wording was
   tested, so it does not change. The marker goes to v6. G4 says which of agent-baseline's
   steps for a new version apply.
2. **`skill-update`: a new section, "Show that a rule has an effect",** before "Finishing".
   Its first sentence gives the reason: every skill claims that agents act differently because its text exists.
   - Before writing a behavior change, run a scenario in which the fault can happen, on
     the current text. Fix the pass criteria before the first run. If agents already pass,
     do not add the rule, or say why it is added all the same.
   - Run it on each model that the owner uses, with the shared block present, and with no
     skill named in the prompt. Record whether the skill was opened. A rule in a skill
     that is not opened does nothing: improve the description, or move the rule to where it
     is read.
   - Include a control in which the right answer is to do nothing special.
   - Then run the changed text. State the runs for each version, and grade without knowing
     the version where that is possible. A few runs show a large effect only; say so.
   - Where a rule can be a script or a test, ship that, with its own tests.
   - The changelog labels a behavior change that has no such evidence: "not shown to change
     behavior".
   - The section applies to a change in what a skill or the shared block tells agents to
     do, starting with this release. It does not apply to a wording fix, a record or an
     anchor.
   - `skill-update`'s description gains one phrase, so that it also loads for a change to
     what an existing skill tells agents to do. Keep it within 1,024 characters. The
     section "The records" gets no change.
   - Keep the record under `tests/<skill>/<name>/`, as `tests/agent-baseline/false-claim`
     does: the inputs, the prompt, the models, the criteria, a grade for each run, the
     skills opened, and the limits.
   - Of the changes in this task, only the bullet has such evidence. The changelog gives the
     label to this section and to the five items below.
3. **Leftovers of the v6.1.0 reviews.** Change only the words that each row names.

   | Place | Now | Change |
   |---|---|---|
   | `gate-integrity` section 9, "Cost gates must count operations" | "Speed checks must compare versions on one machine because operations can slow down." | Give the reason in full: a count does not show each operation getting slower, so a version with the same count of slower operations passes the ceiling |
   | `gate-integrity` review checklist, item 19 | asks whether each case reports one result and whether the parts and the guard succeed | Also ask whether each listed case ran in exactly one part, and whether the case list is guarded outside the parts by independently generated names, or by a pinned count with its blind spot stated |
   | `hosted-ci`, "Split a suite across jobs" | "check that each required `needs.<job>.result` is exactly `success`" | every `needs.<job>.result`, the list guard included |
   | `hosted-ci`, `references/skip-on-default-branch.md`, condition 1, and the cases under "Check the lookup before relying on it" | "triggered by a `push` to another branch" | A push of a tag does not qualify: its event is also `push`, and its `head_branch` is the tag's name. Add it to the cases |
   | The same file, first paragraph | "Skipping that repeat provides no lighter check under gate-integrity." | The skip is not a lighter check in gate-integrity's sense: the commit has already passed the full suite |

## The bullet

```markdown
- When a check, a review or the user finds a defect, or you find your own
  mistake, ask at once what let it through: which rule, skill or gate
  should have caught it, and why it did not. Say so in your report, say
  where else it occurs, and fix that cause as well as the instance: name
  the test, script or gate that now stops it. A promise, a note or firmer
  wording for a rule that was already broken is not a fix. If the change
  needs approval, propose it in the report and ask
  (root-cause-debugging).
```

Its record is `tests/agent-baseline/false-claim`, which the coordinator made: 12 of 12
answers pass, against 0 of 12 with the text at v5. The release may claim that and no more.
In the typo control every answer stayed at the typo. No run tests whether an agent asks
first where a change plainly needs approval, so the changelog does not claim it.

## Rulings (coordinator)

- G1. Text at the base that no rule here changes stays word for word, in its place.
- G2. The block is read in every session, so it grows by at most 60 words. `skill-update`
  grows by at most 350.
- G3. No change to `root-cause-debugging` or `receiving-review`. In six runs on faults and
  corrections, one model never opened them without the block, and the block's bullet
  already points to the first.
- G4. For agent-baseline's steps under "Versioning the Block": do steps 1 to 4, and update
  the places in its SKILL.md that name v5 as the current version (the file table and the
  example; the example's next version becomes v7). Step 5, installing the block in each
  project, belongs to the projects' owner and is not part of this task.
- G5. The bullet's "if the change needs approval" sets no new boundary. The block already
  says that agents take the stricter option in coding practice, and never edit a check to
  get green. Making a check stricter within the task at hand is therefore allowed. A change
  to settings, to what may land, or to a check outside the task needs approval.
- G6. CHANGELOG.md gets `## v7.0.0`, with the command that reinstalls the block. The second
  task adds to the same section.

## Tests

| Fact | How it is shown |
|---|---|
| the bullet is the tested one | the bytes in `baseline.md` equal those between the fences above, line breaks and indentation included; the marker is v6 |
| the block installs, and v5 is refused | new cases in `test-baseline.sh`: a fresh install holds exactly the block's bytes; the real v5 block, kept as a fixture from this base, fails `check` with the complete message about reinstalling; `install` then upgrades it. The older-version case also compares the message |
| every rule above is present, and nothing else changed | a table in the handoff from each requirement to its file and line, and from each changed hunk back to a requirement. The coordinator reads the full diff, insertions included |
| the limits hold | word counts before and after for G2, and the length of the description |
| the changelog is right | one `## v7.0.0` section at the top, the command that reinstalls the block, and the label of rule 2 where it applies |
| the prose was reviewed | the audit of humanized-prose-review for the new text, then `tell_lint.py`'s last summary line for each changed file. The bullet's wording is fixed: the coordinator ran the linter on it, with 0 blocking findings |
| the gates pass | `prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`, `changelog_gate.py`, `python3 -m unittest discover -s scripts`, `test-baseline.sh` |

## Out of scope

Reinstalling the block in any project; a hook; a checkpoint file for `tl-coordinator`; the
partial assertions in this repository's own tests.
