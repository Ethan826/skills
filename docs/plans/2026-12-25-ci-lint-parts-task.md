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
part is written `K/N`, with whole numbers and 0 <= K < N <= 16. Any other value
or argument is a usage error with exit 2, before any install. Other suites and
workflows are outside this task.

## What to build

1. **`test-run.sh --part K/N`**, in both suites. Cases are numbered from 1 in
   the order `expect` is called. A part runs the cases whose number mod N is K.
   Setup and planting still happen for every case, so a stale mutant pattern
   fails in every part. Without `--part` the suite behaves as it does now.
   - Every case prints one line, `CASE <number> RUN <name>` or
     `CASE <number> SKIP <name>`, before its result, with or without `--part`.
   - Each suite has one check that reads a case's output after `expect`: the
     module loading check in the core suite and the legacy message check in the
     Effect suite. It runs only in the part that ran its case.
   - The last line gives the counts: passed and failed, then skipped.
2. **`scripts/suite_parts.py <N> <log>...`**, standard library only. It reads
   the logs of one suite in one mode and exits 0 only if there are N logs, every
   log lists the same cases in the same order, every case ran in exactly one
   log, each has one `PASS`, and no log has a `FAIL`. Otherwise it exits 1 and
   prints which case or log is at fault. It prints the number of cases.
3. **`.github/workflows/lint-suite.yml`**, a reusable workflow
   (`workflow_call`) with the suite's directory and its number of parts as
   inputs. Jobs: the full check with `CI` unset and with `CI=true`; each part in
   each mode; and a last job that runs `suite_parts.py` for each mode and fails
   unless every other job succeeded. That job always runs. Each part uploads its
   log, and the upload fails if the log is missing.
4. **The two existing workflows** keep their names and triggers. Their path
   filters gain `scripts/suite_parts.py` and the reusable workflow. Each calls
   it with four parts.
5. **Documentation**: the root README's entries for the workflows, and the
   "how to run" and time budget passages in both suites' READMEs. The Effect
   README still gives budgets of 5 and 15 minutes, and the core README expects
   82 cases; both are out of date. State the case count in one place only, or
   not at all.

## Rulings (coordinator)

- P1. Unset means `CI` is absent from the environment. An empty value does not
  count. The step unsets it in its own shell.
- P2. A step that pipes a suite's output into a log keeps the suite's exit
  status (`pipefail`).
- P3. A new push to a `ci/**` branch cancels the older run there. A run on any
  other branch or a tag always finishes.
- P4. Every action stays pinned to the commits the repository already uses. The
  workflows keep `contents: read` and use no secret.
- P5. Neither suite's cases, expected patterns or 120-second limit change.
- P6. A branch's own workflow files decide what its push runs, so the new
  workflows work on `ci/**` branches before they reach `main`.

## Tests

`scripts/test_suite_parts.py` covers the first table with small logs written in
the test. The `gates` workflow already runs that directory.

| Fact | Case that must fail |
|---|---|
| every part arrived | N - 1 logs |
| every case ran | a case that every log skips |
| no case ran twice | the same part given twice |
| every case that ran has a result | a log that stops after `CASE 5 RUN` |
| a failure is never hidden | one `FAIL` line, in a log whose other cases pass |
| the parts split the same list | one log with a case renamed, or one case fewer |
| empty input is a failure | N empty logs; no logs |

The coordinator runs these on a `ci/**` branch and records the run numbers:

| Fact | How it is shown |
|---|---|
| both suites pass in both modes | the last job lists 116 core and 172 Effect cases in each mode, or the counts of the base |
| a failing case fails the workflow | a commit with one wrong expected pattern; the last job is red and names the case |
| a missing part fails the workflow | a commit that drops one part from the matrix |
| the modes differ | each part prints whether `CI` is set |

## Rules

The implementer edits no file under `skills/`, and neither suite's `run.sh`,
fixtures, expected reports or mutants. Prose follows humanized-prose-review.

## Done when

The implementer runs the four gates and the new unit tests. It also shows, for
each suite, that `--part 0/0`, `--part 4/4`, `--part x` and an unknown argument
exit 2. Before the launch the coordinator adds the unit test command to
`testCommands`, which needs the owner's OK. The implementer does not run either
mutation suite: the coordinator runs them on CI. Leaving them unrun is not
unfinished work.

## Out of scope

Speeding up a single case, changing how cases are balanced between parts, and
the other workflows. In the measured runs the slowest part took about 18
minutes, because a few Effect cases repeat the whole check.

## Settled by the owner, 2026-12-25

The work lands on `rigor-core-profile` and reaches `main` with the profile's
release (S09b4). `main` has only the Effect suite, and CHANGELOG.md says that
every push to `main` is a release, so landing there now would mean a v6.0.1 for
CI alone. Pushes to `ci/**` branches get the new workflows either way (P6).
