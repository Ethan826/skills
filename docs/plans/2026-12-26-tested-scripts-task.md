# Task: three tested scripts, a test of an example, and one short rule

Approved task (owner, 2026-12-26: "Yes" to this commit and its task review).
Tranche `tested-scripts`. Base: the commit on `release-7.0` that lands
`mistakes-and-evidence`; the coordinator names it at the launch. Second of two tasks for
v7.0.0.

## Problem

Agents often get three rules wrong when they write their own checker or work by hand.

| Rule | What the runs showed |
|---|---|
| `gate-integrity`, split suites: guard the case list | Sonnet, with the rule available: 1 of 4 answers noticed a deleted case or one swapped for another. Two of the three that missed it had opened the skill. Without the rule: 0 of 4 |
| `hosted-ci`, when main may skip a repeat | A lookup must also require the whole run's success. One example lookup leaves that out. Sonnet, skill not opened: 4 of 5 answers called it safe, and the fifth called it unsafe only under a condition. Skill opened: 3 of 3 called it unsafe |
| `decisions-as-issues`, no row is lost | 4 of 4 answers reorganized a backlog well and reported its open work correctly. Each reworded or dropped 4 to 15 of 60 rows |

A script that is copied and run does not depend on how closely a paragraph is read.

## What to build

Python 3.9, standard library only. The tests use no network. Each script has a usage line,
fails closed on input it cannot read, and prints one aggregate line last. Except for
script 2, its exit status is the verdict: 0 passes, 1 has findings, 2 cannot judge
(usage, or input that cannot be read). Findings are complete and sorted.

1. **`skills/gate-integrity/scripts/split_verdict.py`**, two commands for two jobs.
   - `list <cases file> --names <file>` is the guard, run outside the parts. The cases file
     has one name on each line. The names file is made independently by the runner or a
     search of the source, in the same form; `-` reads it from standard input. It fails
     unless both hold the same names, each once, and at least one. How a source becomes
     names is the caller's part, since one file can hold several cases.
   - `verdict <cases file> <results directory> --parts <n> [--min-per-part <k>]` runs in the
     last job. The directory holds exactly `1.json` to `<n>.json`:
     `{"part": 1, "results": [{"case": "name", "outcome": "passed"}]}`. It fails unless each
     name in the cases file has exactly one result, with the outcome `passed`, in all parts
     together; no other name appears; each file has its own number; and each part has at
     least k results (1 by default). An absent part and a part below the floor have
     different messages. A repeated key in the JSON cannot be judged.
   - "Split suites" says to copy the script and shows both commands. It keeps the rule that
     the last job also requires `success` from every part and from the guard, since the
     script cannot see how a job ended.
2. **`skills/hosted-ci/scripts/may_skip_repeat.py --workflow <file> --job <name>
   --default-branch <name>`.** It reads `GITHUB_REPOSITORY`, `GITHUB_SHA`,
   `GITHUB_RUN_ID`, `GITHUB_EVENT_NAME` and `GITHUB_REF`. Standard output is exactly `skip`
   or `run`, and the reason goes to standard error. It exits 0 with either word. Any
   exception prints `run`.
   - It prints `run` at once unless the current event is a `push` to the default branch.
   - It then applies conditions 1 to 5 of `references/skip-on-default-branch.md`. The runs
     come from the endpoint of the one workflow, filtered by commit. More results than one
     page of 100 holds, for runs or for jobs, prints `run`.
   - Tags: a candidate whose `head_branch` is also the name of a tag does not count, by
     `git/matching-refs/tags/<name>` compared exactly. Blind spot, to be stated: a tag that
     was deleted since then.
   - One function calls `gh api`. The tests replace that function's process with recorded
     JSON, so the reading of pages and errors is tested too.
   - The reference shows the caller: a `lookup` job, and on the suite's job
     `if: ${{ always() && needs.lookup.outputs.answer != 'skip' }}`, so that a failed lookup
     starts the suite. The reference says that a run canceled by hand then still starts
     it, and that the caller must ensure that the suite does the same work on every branch.
     The list of conditions stays in the reference.
3. **`skills/decisions-as-issues/scripts/rows_kept.py <old file> <new file>...`.**
   - A row is a list item at the left margin with every line that belongs to it (wrapped
     lines, nested items, an indented code block), or one line of a table, without its header
     and separator. Text in a code fence at the margin is no row.
   - Two rows are the same if their text is the same after spaces at line ends are removed.
     The number of an ordered item is left out of the comparison.
   - Rows are counted. If the old file has a row twice, the new files together must have it
     twice. Each row that is missing, or found too often, is listed. Rows that only the new
     files have are counted in the last line and are no finding.
   - `decisions-as-issues` gets one short paragraph at "Never delete the ledger". It applies
     to reorganizing or splitting a backlog and to nothing else: a later change of a row's
     status stays as it is today. Move the rows word for word, keep open work first, commit,
     and run the script on the old and new files. Change wording in a later commit.
4. **The deletion example in `gate-integrity`, section 3**, gets a test that takes both
   fenced blocks from SKILL.md, by their headings and comments. Before it runs either one, it
   checks that a recorder has replaced `rm` and that a call to it deletes nothing.

   | Block | `mktemp` | `cd` | Exit | Recorder |
   |---|---|---|---|---|
   | unsafe | fails | works | 0 | called once, with the starting directory |
   | unsafe | works | works | 0 | called once, with the new directory |
   | safe | fails | works | 1 | not called |
   | safe | works | fails | 1 | not called |
   | safe | works | works | 0 | called once, with the new directory |

5. **`decisions-as-issues`, a rule of two sentences (owner, 2026-12-26).** When the owner approves a
   change to an approved design, edit the design's text and leave a dated note with who
   decided and why, so that the design stays the one authority. Only a project that asks for
   it keeps the approved text fixed and lists each change in one table.

## Rulings (coordinator)

- G1. Text at the base that no rule here changes stays word for word, in its place.
- G2. gate-integrity's standard block applies to each script. Every condition has a fixture
  with one fault, whose complete output and status are compared; the same fixture passes once
  the fault is repaired; and a copy of the script without that condition makes the named
  test fail on its assertion. The suite runs all of this itself. Include empty input and
  input that cannot be read. Each floor and each near miss has a case too. These cases are required by name:
  - a case swapped for another with the count unchanged, for `list`; a case gone from both the
    cases file and the results, which `verdict` passes and `list` fails;
  - a failed run whose suite job succeeded; a pull request run; a second attempt; a tag; a
    second page of runs, and of jobs; `gh` not installed; `gh` ending
    with an error; `gh` printing something that is not JSON;
  - a row twice in the old file and once in the new; a row with one word changed; the same
    file reorganized with no fault.
- G3. The tests are `scripts/test_<name>.py`, so that `python3 -m unittest discover -s
  scripts` finds them. The `gates` workflow and the `unit` command of `tl check` both run
  that; the coordinator has read both configurations. Together the new tests take less than
  30 seconds on a machine with no other load.
- G4. `gate-integrity`, `hosted-ci/SKILL.md` and `decisions-as-issues` each grow by at most
  120 words. The reference file has no limit.
- G5. An earlier draft had a claims table and a section on backlogs that no longer work.
  Both are dropped: in 4 of 4 runs each, agents did well without the rule, except that they
  reworded rows.
- G6. CHANGELOG.md: add to the `## v7.0.0` section of the first task. The coordinator's runs
  come after the implementation, so the entries have the label "not shown to change
  behavior" until the coordinator's ruling says otherwise.
- G7. A shell script tracked under `skills/` or `checks/` may not call `mktemp -d` bare
  (`scripts/test_mktemp_templates.py`). Keep the examples in Markdown.

## Tests

| Fact | How it is shown |
|---|---|
| each condition is tested | a table in the handoff: condition, fixture, mutant, the test that fails; and the output of the suite |
| the scripts run on Python 3.9 | the implementer names the version it used; the coordinator runs 3.9 |
| nothing else changed; the limits hold | requirement to file and line, and each hunk back to a requirement; word counts |
| the prose was reviewed | the audit, then `tell_lint.py`'s last summary line for each changed file, the reference and CHANGELOG.md included |
| the scripts work on real answers | the coordinator, on recorded answers of 2026-12-26: script 1 on the seven suites that passed with a case deleted, their results put into its format, and on one sound suite; script 2 on the five cases of the lookup scenario, a valid skip included; script 3 on four reorganized backlogs, and on one with its rows only moved |
| agents use them | the coordinator, by rule 2 of the first task: criteria first, both models, the shared block present, no skill named, twice for each model at the base and twice after, with a control. For each run: was the skill opened, was the script used, was the fault caught |

## Out of scope

A checkpoint file; a table of departures; the partial assertions in this repository's own
tests; a workflow that uses these scripts.
