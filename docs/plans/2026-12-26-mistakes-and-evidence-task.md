# Task: a rule that changes how a mistake is closed, and evidence for skill changes

Approved task (owner, 2026-12-26: "Yes" to this commit and its task review).
Tranche `mistakes-and-evidence`. Base: `main` at 9917148 (v6.1.0),
on a new branch `release-7.0`. First of two tasks for v7.0.0. The release is major,
because every project that uses the shared block must reinstall it.

## Problem

The shared block asks an agent to say why a defect got through and to "fix that cause as
well as the instance". In a scenario where the agent had claimed "all tests pass" after
running half of them, 12 of 12 answers with that block gave a cause and stopped at a
promise, a note, or firmer wording for the rule that had just been ignored. Three offered
a hook in passing. None proposed one concretely. The owner's standard of 2026-12-26 asks for that:
know how the fault arises, how it is removed, and how its return is prevented.

The second fault is our own. v6.1.0 was released after a dozen checks of its text. Runs
afterwards, on two models, showed that few of its tested rules change what an agent does,
and that one model often does not open the skill that holds a rule.

## What to change

1. **`agent-baseline/baseline.md`: replace the bullet that starts "When a check, a review
   or the user finds a defect"** with the text under "The bullet". The wording is fixed, because it is the wording that was tested. The marker
   goes to v6. Follow agent-baseline's own steps for a new version.
2. **`skill-update`: a new section, "Show that a change changes behavior",** before
   "Finishing". Its first sentence gives
   the reason: every skill claims that agents act differently because its text exists.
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
3. **Leftovers of the v6.1.0 reviews:** the three in `hosted-ci` and the two in
   `gate-integrity`, as the BACKLOG rows of 2026-12-26 state them. Each is one sentence.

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

Tested on 2026-12-26 with the false "all tests pass": a concrete proposal or change that
would stop the mistake, in 12 of 12 answers (six on each model), against 0 of 12 with the
text at v5. A one-word typo stayed a short answer on both. In one of the twelve, the agent
changed the check script at once, to make it stricter, where the bullet asks for a proposal
if approval is needed.

## Rulings (coordinator)

- G1. Text at the base that no rule here changes stays word for word, in its place.
- G2. The block is read in every session, so it grows by at most 60 words. `skill-update`
  grows by at most 350.
- G3. No change to `root-cause-debugging` or `receiving-review`. In six runs on faults and
  corrections, one model never opened them without the block, and the block's bullet
  already points to the first.
- G4. CHANGELOG.md gets `## v7.0.0`, with the command that reinstalls the block. The second
  task adds to the same section.

## Tests

| Fact | How it is shown |
|---|---|
| the bullet is the tested one | byte comparison with the text above |
| the block installs, and an older one is reported | `test-baseline.sh` |
| every other rule is present; nothing else changed | file and line for each; the coordinator compares every removed line |
| the prose was reviewed | `tell_lint.py`'s summary line for each changed file |
| the bullet works | done before the launch: see the evidence ruling |

## Out of scope

Reinstalling the block in any project; a hook; a checkpoint file for `tl-coordinator`; the
partial assertions in this repository's own tests.
