---
name: hosted-ci
description: Use when writing a GitHub Actions workflow, moving a slow check from a laptop to GitHub's hosted runners, relying on a hosted run to land a branch, splitting a suite across hosted jobs, or investigating a failure seen only in GitHub Actions CI.
license: MIT
---

# Hosted CI

GitHub documentation was read on 2026-12-25. The pages for events, required checks, workflow syntax, billing, and `GITHUB_TOKEN` were checked again on 2026-12-26. The [measurements](references/measurements.md) record observations from 2026-12-25.

## Use a run as evidence

Before landing on the strength of a run, confirm it completed with `success` and the suite ran on the content you will land.

- For a push run, match its `headSha` to the commit you will land or verify that both trees have the same hash.
- A `pull_request` run normally tests a trial merge with the base. Its `headSha` still identifies the branch head. Count the run only if the workflow checks out the head or the branch already contained the base tip used for that trial merge, so the merge and head have the same tree. A pull request with a merge conflict starts no such run. [Events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
- If the tested branch had an extra commit, such as a temporary workflow, list every path that differs between the tested tree and the tree you will land. Count the run only if you can show that none of those paths could affect the result.

A canceled, skipped, or unstarted run supplies no pass. Inspect the jobs as well as the run. A job skipped by a condition reports success to a required check. When a path filter skips the workflow, its check stays pending and blocks the merge. [Required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

Keep path filters off workflows that landing depends on, and confirm a run exists for the commit. For a new branch GitHub documents "a two-dot diff against the parent of the ancestor of the deepest commit pushed". [Git diff comparisons](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#git-diff-comparisons)

In the reported observations, a new branch whose commits GitHub already had started no path-filtered run. GitHub's diff documentation does not cover that case. [Measurements](references/measurements.md)

Name the checks the hosted run leaves out and say where they run. Get your human partner's approval in that project before changing what it accepts as its landing check. Follow [landing-a-branch](../landing-a-branch/SKILL.md) for pushes and landing.

## Split a suite across jobs

Follow [gate-integrity's split-suite rules](../gate-integrity/SKILL.md#split-suites). In GitHub Actions, omit `if` and `continue-on-error` on each part. Set `if: always()` on the final job and check that every `needs.<job>.result` is exactly `success`, including the list guard's result.

If the split workflow repeats another workflow's commands, test that the two agree. Measure each part's time over several runs and use those times to balance the parts. [Measurements](references/measurements.md)

GitHub sets `CI=true`. If a tool reads it, also run the suite with `CI` unset. [Default environment variables](https://docs.github.com/en/actions/reference/workflows-and-actions/variables#default-environment-variables)

## Measure speed on a runner

Use a fixed time limit only as a ceiling set well above the slowest known result. State that the ceiling misses any slowdown below it. For identical code on different runners, the observed median differences were 1.6 to 2.0 times. [Measurements](references/measurements.md)

To compare two versions, run both in one job on one runner. Alternate which goes first, discard one run of each, and take at least six rounds. Prefer CPU time and check that both versions did the same work. Report a difference only if every round agrees on its direction, and read the median too.

A growth ratio times two sizes of input in one job and puts a limit on the ratio of their times. The ratio measures growth between those sizes only. It can flag code that has become quadratic, misses a constant-factor slowdown, and gives no evidence about larger inputs. Pick sizes far apart and large enough that fixed costs do not dominate. Leave a wide margin. A limit of 3.5 for a doubling failed for linear code. [Measurements](references/measurements.md)

Put a hang guard well above the slowest run you have seen. About ten times that duration suits a single test. Use a smaller multiplier for a whole job.

## Share runner capacity

The Free plan allows 20 jobs at once, including up to five on macOS. GitHub's limits page does not say whether the allowance is per account. Projects of one owner appeared to share it. [Limits](https://docs.github.com/en/actions/reference/limits) [Measurements](references/measurements.md)

Look at the queue before starting a large run. Cancel only redundant runs of your own.

A push must stay within the cap set by `CI jobs at once per push: <n>` in the project's instruction file. Use six if the line is absent. The cap is on jobs running together, so a matrix of 40 jobs can run under it. `max-parallel` limits only its own matrix. Add up the jobs that can run at once in every matrix and the jobs outside them, across all workflows the push starts. A large run started by hand may exceed the push cap if it has a cap of its own.

A project may always repeat the full suite on the default branch, or use the [rules for skipping that repeat](references/skip-on-default-branch.md).

By default a concurrency group keeps one waiting run and cancels the older waiting run when another arrives, even with `cancel-in-progress` off. `queue: max` keeps up to 100 waiting and cannot be combined with `cancel-in-progress: true`. [Concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)

## Before moving work or setting up a run

A branch pushed to a public repository is public. Deleting the branch does not reliably erase it. Read what the push will publish, including author addresses. A new clone does not copy the original clone's own `user.email`. Read the addresses on the commits with `git log --format='%ae %ce'` before the push.

Check billing before moving a check to hosted runners. Standard runners are free in public repositories. In private repositories, usage draws on an included monthly allowance that GitHub expresses in money. Above that allowance, usage is billed or blocked if the account has no valid payment method. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

Pin actions to commits and tools to versions. Give the token read access only unless a job must write.

Events caused by a workflow's own `GITHUB_TOKEN` start new runs only for separately sent `workflow_dispatch` or `repository_dispatch` events, or when the workflow opens or updates a pull request. A push with that token starts no run. Runs for those pull requests wait for approval. [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)

Workflows triggered by `workflow_dispatch` or `workflow_run` need their file on the default branch. For a one-off run, use a push trigger limited to a throwaway branch. [Events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

In zsh, write `"${sha}:refs/heads/main"`. Without the braces, zsh reads `:r` as a modifier.
