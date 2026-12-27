# Skip a repeat on the default branch

When the default branch receives a commit, skip the repeat of its hosted full suite only if the suite does the same work on every branch and an earlier run proves this exact commit passed it in full. Follow every step of [landing-a-branch](../../landing-a-branch/SKILL.md), including the checks after a rebase and on the base. Under [gate-integrity](../../gate-integrity/SKILL.md), skipping the repeat preserves the level of checking because this commit has already passed the full suite.

## Find the earlier pass

Require all of the following of one run before skipping the repeat.

1. It ran the same workflow with event `push`, and its `head_branch`
   differs from the default branch. A tag push also has event `push`
   and puts the tag's name in `head_branch`. At lookup time, verify
   that the repository has a branch with that name and no tag with
   the same name. Run the full suite if the branch is missing, a tag
   shares its name, or either lookup fails.
2. Its run ID differs from the current run's ID.
3. Its `headSha` matches the commit received on the default branch.
4. It is complete on its first attempt and its conclusion is `success`.
5. Its full-suite job, or the final job that requires every part of a split suite, appears exactly once and has the conclusion `success`.

Check both conclusions. A run can succeed after skipping the suite, and it can fail after the suite job succeeds. Run the full suite if no run meets all the conditions, the job is missing or appears more than once, the lookup fails, or the lookup returns more than one page of results.

## Record the skip

Set a condition on the full-suite job so it never starts and its conclusion is `skipped`. Starting the job and exiting zero would record a pass for work that did not run. A skip supplies no evidence that the commit passed. GitHub reports a job skipped by a condition as successful to a required check. Read the job's actual conclusion, as the lookup does. [Required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

## Check the lookup before relying on it

Show one commit whose earlier run meets every condition and whose repeat job is skipped. Then show that each case below starts the full suite. For each case with a run, meet the other conditions wherever possible.

- There is no earlier run.
- The run used another workflow.
- Another event started the run.
- The push was to the default branch.
- The push was to a tag.
- The branch named in `head_branch` no longer exists.
- A branch and a tag share the name in `head_branch`.
- The run is the current run.
- The run tested another commit.
- The run is still in progress.
- The run failed. Test this both with and without a successful suite job.
- The run was canceled.
- The successful run was on its second attempt.
- The run succeeded but skipped the suite.
- The suite job is missing.
- The suite job appears more than once.
- The lookup returns two pages of results.
- The lookup fails.
