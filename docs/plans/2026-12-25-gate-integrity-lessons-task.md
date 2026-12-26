# Task: gate-integrity, lessons on counted work, exact results and split suites

Approved task (owner, 2026-12-25: "Yes" to this commit and its task review).
Tranche `gate-integrity-lessons`. Base: `main` at f66b627
(v6.0.0), on a new branch `release-6.1`. First of two tasks for v6.1.0; the
second adds the skill `hosted-ci`. Neither depends on the unreleased lint
profile.

## Problem

A review of a project that follows this skill, and replies from eight projects
that moved checks to hosted runners, found places where the skill is silent or
asks for too little. Each was read again in the text at the base.

| | What happened | The skill today |
|---|---|---|
| L1 | A wall-clock limit on test batches failed at least five times on slow or loaded machines while the work was unchanged. Handoffs reported times that a later check measured at about double | Section 9 offers medians and ratios to reduce noise; section 10 says shared hosts are noisy. Neither prefers counting, or says which machine may judge |
| L2 | Source annotations had no gate reading them for weeks, and drifted unseen. A plan also dropped the tasks that would have built the checks, while the code they govern kept landing | Nothing |
| L3 | A planted defect changed why an input was refused and not whether it was. A test that matched part of the message still passed | Section 3 item 1 asks for the message. The mutant row in `references/oracles.md` matches a fragment of one |
| L4 | An oracle shared a lowering function with the code it judged | `oracles.md` forbids shared logic. Section 1 and section 10 do not name it as a blind spot to declare when it cannot be avoided |
| L5 | A script ran `cd "$(mktemp -d)"`. When `mktemp` failed, `cd` stayed in the repository, and the script's cleanup would have deleted it | Nothing |
| L6 | An optimized function replaced an approved one | "Equivalence checks" says how to compare. It does not say that the approved definition stays |
| L7 | A suite was split into parts that ran as separate jobs | One silent-green entry covers a shard flag that never reaches the runner. Nothing says how to show that no part or case is missing |

## What to change

The meaning is fixed here; the wording is the implementer's. State each rule as
"must", give its reason, and keep examples free of any project's name.

1. **Counted work (L1), section 9.** To limit cost, a gate must count operations
   where the program can report them, and pin a ceiling on the count. A
   wall-clock limit measures the machine as well as the work. Keep one coarse
   time limit for each job, as an alarm for a hang. A count does not show each
   operation getting slower, so a project that cares about speed also compares
   two versions on one machine. This comes before the present text on medians
   and ratios, which stays for what cannot be counted.
2. **Who judges a time (L1), sections 9 and 10.** Only CI or a machine with no
   other load may judge a time budget. A time measured on a loaded machine is
   not evidence, whether it passes or fails.
3. **A tag and its reader land together (L2), section 1.** An annotation, marker
   or list that no gate reads is not evidence of anything. It must land with the
   gate that reads it, or wait for it. The same holds in a plan: a harness that
   checks code (a differential test, a cross-check, a second source of truth) is
   scheduled beside the code it governs, and a reviewer checks the order.
4. **Exact results (L3), section 3 item 1, section 6 item 4 and `oracles.md`.**
   A test for a planted defect must assert the complete expected result: the
   whole list of refusals, or the whole diagnostic. Give the reason: a defect
   can change why something is rejected without changing whether it is. Change
   the example row to match. Where a tool's output holds parts that vary, such
   as a path, remove those parts first and compare the rest exactly.
5. **Shared code in an oracle (L4), sections 1 and 10.** Add it to the blind
   spots. When it cannot be avoided, name the shared function beside the oracle
   and add cases that bypass it, such as tables written by hand.
6. **Scripts that delete (L5), a new short part of section 3.** A script that
   deletes a directory must also be run with its setup made to fail, and the
   test must show that nothing outside its own directory was removed. Show the
   unsafe form and a safe one that checks the result of `mktemp` before it is
   used.
7. **An optimization lands beside the approved definition (L6), "Equivalence
   checks".** The approved definition stays. The faster form must be proved equal
   to it, or tested equal on full families of inputs, with the bounds stated.
8. **Split suites (L7), section 7 or a new short section.** Prove that each
   listed case ran in exactly one part. Separately guard the list, with an
   independently generated list or a pinned count, since a case deleted from the
   source shortens every part's list equally; run that guard outside the parts.
   A part must have no condition that can skip it and no setting that ignores its
   failure. A final check requires success from every job the result depends on;
   skipped and canceled are failures. Fail on skipped tests, on files that did
   not load and on a count below a floor.
9. **Show the size of what a check catches, section 6 or 10.** A check on speed
   must say what size of slowdown it has been shown to catch.
10. **The review checklist** gains or changes an item for each rule above.

Sections keep their numbers, since other skills cite them. The implementer
searches `skills/` for such citations and lists what it found.

## Rulings (coordinator)

- G1. Section 9's "The routine check always runs in full" does not change. A
  lighter check for commits that touch only records is a separate question for
  the owner.
- G2. Facts about one CI vendor go to `hosted-ci`, in the second task. This skill
  states only what is true for any split suite or any runner.
- G3. The body of SKILL.md grows by at most 600 words. Longer examples go to the
  reference files.
- G4. No version of the skill's description changes unless a rule above is not
  covered by its "Use it whenever" list; then add the shortest phrase, and keep
  the whole description within the limit the repository's gates set.
- G5. CHANGELOG.md gets the section `## v6.1.0`, with these under `gate-integrity`
  as behavior changes. The second task adds to the same section.

## Tests

| Fact | How it is shown |
|---|---|
| every rule is present | the handoff gives file and line for each of the ten changes |
| the unsafe script example is unsafe | the implementer runs both forms in a scratch directory with a `mktemp` that fails, and reports what each one would delete |
| nothing cites a moved section | the list of citations from the search |
| the repository's gates pass | the commands under "Done when" |
| the text changes what an agent does | the coordinator runs three scenarios with and without the change: set a budget for a slow test, write a test for a planted defect, split a suite into parts |

## Done when

```sh
python3 scripts/prose_gate.py
python3 scripts/spelling_gate.py
python3 scripts/anchors_gate.py
python3 scripts/changelog_gate.py
```

The implementer applies humanized-prose-review to the changed prose and puts the
linter's summary line in the handoff. The scenarios and `tl check` are the
coordinator's; leaving them unrun is not unfinished work.

## Out of scope

Changes to proof-dossier, exact-and-total and adversarial-procedure-review; a
tool that counts work; any gate script.
