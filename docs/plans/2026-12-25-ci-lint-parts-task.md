# Task: run the two lint suites in parts on CI, in both modes

Approved task (owner, 2026-12-25: "Yes" to this commit, its task review and the
branch it lands on). Tranche `ci-lint-parts`. Base: the commit that adds this
file on branch `rigor-core-profile`, above 6a65b9b (S09b2a).

## Problem (measured)

- `check-effect-v4-lint.yml` runs `run.sh` and then `test-run.sh` in one job.
  On v6.0.0 (run 51741274598) that took 62 minutes: 14.5 for `run.sh` and 47
  for `test-run.sh`. `check-typescript-core-lint.yml` has the same shape. It is
  on the profile branch only; `main` does not have that suite yet.
- GitHub sets `CI=true`, so neither workflow runs a suite as a developer does,
  with `CI` unset. The two modes differ: typescript-eslint picks its program by
  `CI`, and S09b1b3 found a crash that occurs only with `CI=true`.
- On the owner's machine other sessions load the processor, and a case in the
  Effect suite can reach its 120-second limit.

A temporary workflow on branch `ci/s09b2a` (commit 7bc269f) ran both suites in
four parts and both modes. It took 28 minutes (run 51838279868) and 24 minutes
(run 51842312155), with the queue counted, and its first run found a real failure:
the `core-builtin` case. Its splitter rewrites `test-run.sh` by text, which must
not go into the repository.

## Input domain

GitHub's `ubuntu-24.04` runners, macOS with bash 3.2, and these two suites. A
part is written `K/N` in decimal, with no sign, space or leading zero, and
0 <= K < N <= 16. `test-run.sh` takes no argument, or `--part K/N` and nothing
more. Anything else prints a usage line and exits 2 before any install. Other
suites and workflows are outside this task.

## What to build

1. **`test-run.sh --part K/N`**, in both suites. Cases are numbered from 1 in
   the order `expect` is called. A part runs the cases whose number mod N is K.
   No argument means part `0/1`, which runs every case.
   - Setup and planting happen for every case in every part, so a stale mutant
     pattern fails everywhere. The Effect case `notice-claims-parse-error` runs
     the checker once before `expect`, to read the text it plants. That run is
     part of planting and also stays in every part.
   - Each suite has one check that reads a case's output after `expect`: the
     module loading check in the core suite and the legacy message check in the
     Effect suite. It runs only in the part that ran its case. If it fails, it
     reports a failure of that case.
2. **The log.** Lines for the verifier start in the first column with `CASE` or
   `SUITE`, and no other output does. Both suites indent the output of a failed
   case, as the Effect suite does today.
   - `CASE <n> RUN <name>` before a case runs, then `CASE <n> PASS <name>` or
     `CASE <n> FAIL <name>`. These replace today's `PASS` and `FAIL` lines. A
     failed check after `expect` adds a `CASE <n> FAIL <name>`.
   - `CASE <n> SKIP <name>` for a case that another part runs.
   - `SUITE part=<K>/<N> cases=<n> passed=<n> failed=<n> skipped=<n>` as the
     last line. A suite that stops early, for example when an install or
     planting fails, never prints it.
3. **`scripts/suite_parts.py <N> <log>...`**, standard library only. It reads
   the logs of one suite in one mode. It exits 0 and prints the number of cases
   only if all of these hold:
   - there are exactly N logs, whose `SUITE` lines name the parts 0 to N - 1 of
     N, once each;
   - every log ends with its `SUITE` line, and the counts there equal those of
     its `CASE` lines;
   - every log lists the same cases, numbered from 1 without a gap, in the same
     order and with the same names, and there is at least one;
   - part K ran exactly the cases whose number mod N is K;
   - each case that ran has exactly one `PASS`, right after its `RUN`, and no
     log has a `FAIL`.

   Otherwise it exits 1 and prints which case or log is at fault. A usage error
   exits 2.
4. **`.github/workflows/lint-suite.yml`**, a reusable workflow
   (`workflow_call`) with the suite's directory and its number of parts as
   inputs. Jobs: the full check in each mode; each part in each mode; and a last
   job that runs `suite_parts.py` for both modes, reports both, and fails unless
   every other job succeeded. The last job always runs. Each part uploads its
   log even when it fails, and the upload fails if the log is missing. Every
   job has a limit of 45 minutes.
5. **The two existing workflows** keep their names and triggers. Their path
   filters gain `scripts/suite_parts.py` and the reusable workflow. Each calls
   it with four parts.
6. **Documentation.**
   - The root README: the entries for both lint workflows and the reusable one,
     and a workflow count that is right or gone.
   - The Effect check's README: replace the table of old timings and the
     budgets of 5 and 15 minutes, which nothing enforces, with the times
     measured above and the 45-minute job limit. The 120-second and 300-second
     subprocess limits stay.
   - The core check's README: it gives 82 cases and the fixture counts from
     before S09b2a. Point to the pinned summary in `test-run.sh` for the counts
     and do not repeat them.
   - Both: how to run one part, and that CI runs all parts in both modes.

## Rulings (coordinator)

- P1. Unset means `CI` is absent from the environment. An empty value does not
  count. The step unsets it in the shell that starts the suite. That shell
  first prints `CI is unset` or `CI=true` from its own environment, for the
  full checks and for the parts.
- P2. A step that pipes a suite's output into a log keeps the suite's exit
  status (`pipefail`).
- P3. A new push to a `ci/**` branch cancels the older run of the same workflow
  there. On any other branch, tag or pull request each run has a concurrency
  group of its own, keyed by run id. A shared group is not enough even with
  cancellation off, because GitHub keeps one waiting run for each group and
  drops the others. The two callers set this.
- P4. Every action stays pinned to the commits the repository already uses. The
  workflows keep `contents: read` and use no secret.
- P5. Neither suite's cases, expected patterns or subprocess limits change.
- P6. A branch's own workflow files decide what its push runs, so the new
  workflows work on `ci/**` branches before they reach `main`.
- P7. The old job name `check` may go. The coordinator read the repository's
  settings on 2026-12-25: `main` has no branch protection and the repository
  has no rulesets, so no check name is required.

## Tests

`scripts/test_suite_parts.py` builds small logs for three parts and seven cases.
A valid set exits 0 and prints 7; so does a valid single log for `0/1`. Each row
below starts from the valid set and changes only what it names. It must exit 1
and print the case or log at fault.

| Fact | Change |
|---|---|
| exactly N logs | one more log than N; one log fewer than N |
| parts are distinct | part 1 given twice in place of part 2 |
| every case ran | the last case skipped by all logs, with counts to match |
| no case ran twice | one case run and passed in a second log too, with counts to match |
| part K runs its own cases | two parts exchange one case, with counts to match |
| a case that ran has a result | the `PASS` of the last case removed |
| one result, for its own case | a second `PASS`; a `PASS` with another case's number or name |
| a failure is never hidden | a `CASE 5 FAIL` added after its `PASS`, with every `PASS` still there |
| the parts list the same cases | a skipped case renamed in one log; two skipped cases exchanged in one log |
| the suite finished | all logs cut after the same case; one log without its `SUITE` line |
| the counts agree | one number changed in a `SUITE` line |
| empty input fails | N empty logs; N logs whose suites list no case |

The same file runs both `test-run.sh` scripts with a stand-in `bun` first on
`PATH` that records any call. Each of these must exit 2 without a call:
`--part` alone, `--part 0/0`, `4/4`, `-1/4`, `+1/4`, `08/16`, `00/4`, `0/17`,
`x`, `1/4/2`, an extra argument after a valid part, and an unknown argument.

The coordinator runs these on `ci/**` branches and records the run numbers:

| Fact | How it is shown |
|---|---|
| both suites pass in both modes | the last job lists the base's 116 core and 172 Effect cases in each mode |
| the modes are real | the line each suite step prints from its own environment |
| no argument runs everything | the core suite once without `--part`, checked by `suite_parts.py 1` |
| a failing case fails the workflow | one wrong expected pattern: the part is red, its log is uploaded, and the last job prints that case in both modes |
| a failed check after `expect` counts | the text one of them looks for is changed |
| planting happens in every part | one stale mutant pattern: every part is red |
| the last job needs the full checks | the full check fails while every part passes |
| a missing part fails | one part dropped from the matrix |
| a missing log fails | one part writes its log to another name |
| an older run on a `ci/**` branch is canceled | two pushes in a row |

The coordinator reads the concurrency expression for other branches, since a
test of it would need pushes outside `ci/**`.

## Rules

The implementer edits no file under `skills/`, and neither suite's `run.sh`,
fixtures, expected reports or mutants. Prose follows humanized-prose-review.

## Done when

The implementer runs these, in its sandbox:

```sh
python3 scripts/prose_gate.py
python3 scripts/spelling_gate.py
python3 scripts/anchors_gate.py
python3 scripts/changelog_gate.py
python3 -m unittest scripts/test_suite_parts.py
```

It does not run either mutation suite: the coordinator runs them on CI, with
`tl check` on the owner's machine. Leaving them unrun is not unfinished work.

## Out of scope

Speeding up a single case, changing how cases are balanced between parts, and
the other workflows. In the measured runs the slowest part took about 18
minutes, because a few Effect cases repeat the whole check.

## Settled by the owner, 2026-12-25

The work lands on `rigor-core-profile` and reaches `main` with the profile's
release (S09b4). `main` has only the Effect suite, and CHANGELOG.md says that
every push to `main` is a release, so landing there now would mean a v6.0.1 for
CI alone. Pushes to `ci/**` branches get the new workflows either way (P6).

## Task review

Codex task review my3hi2wc-nk5bgy, 2026-12-25: 8 findings, 5 major and 3 minor.
None needs an owner decision. F1 in "What to build" 1; F2 in 2 and 3; F3 in 6
and the job limit in 4; F4 in the input domain; F5 and F6 in "Tests"; F7 in
"Done when"; F8 in P7. The coordinator also corrected P3. The unit test command
is already in tarlatan's `testCommands`, so no configuration edit is needed.
