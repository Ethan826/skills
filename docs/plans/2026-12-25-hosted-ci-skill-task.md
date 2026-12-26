# Task: a skill for checks on hosted CI runners

Approved task (owner, 2026-12-25: "Yes" to this commit and its task review).
Tranche `hosted-ci`. Base: branch `release-6.1`, after the
task `gate-integrity-lessons`. Second of two tasks for v6.1.0.

## Problem

On 2026-12-25 eight projects of one owner moved heavy checks from a loaded laptop
to GitHub's hosted runners, and compared what they had learned. Several had met
the same traps separately. No skill covers them. The rules below were agreed by
those projects. The owner decided H16 and H17.

## What to build

1. `skills/hosted-ci/SKILL.md`: the rules below, for an agent that writes a
   workflow, moves a check to hosted runners, reads a run as evidence, or splits
   a suite. At most 1,500 words.
2. `skills/hosted-ci/references/measurements.md`: the dated figures, and
   `references/skip-on-default-branch.md`: H17.
3. `landing-a-branch`, Step 1: a hosted run counts as the full check only under
   H1 and H2, with a link to the skill. At most 60 words.
4. `anchors.json`: kind `none`, with the reason that the skill is original, states
   no tool version and cites GitHub's documentation by date. README row under
   the skills on checks, "Situational". CHANGELOG under `## v6.1.0`.

## The rules

The meaning is fixed; the wording is the implementer's. [D] marks what GitHub's
documentation says, read on 2026-12-25; the skill links the page. [M] marks what
was measured. Names of projects do not appear in the repository.

**A run as evidence**
- H1. Before landing on the strength of a run, confirm that it completed with
  `success` and that the suite ran on the content being landed. For a push run,
  its `headSha` is the commit being landed, or both trees have the same hash. A
  `pull_request` run tests a trial merge with the base by default, although
  `headSha` names the branch's head [D events]. It counts only if the workflow
  checks out the head, or the branch already contained the tip of the base that
  the run merged, since the merged tree is then the head's tree. If the tested
  branch had an extra commit, such as a temporary workflow, the run may still
  count: list every path that differs and show that none can affect the result.
  If that cannot be shown for a path, the run does not count. A pull request with
  a merge conflict starts no such run [D events].
- H2. A run that was canceled, skipped or never started is not a pass. A job
  skipped by a condition reports success to a required check; a workflow skipped
  by a path filter leaves it pending and blocks the merge [D required checks].
- H3. Do not filter a workflow by path if landing depends on it, and confirm that
  a run exists for the commit. For a new branch GitHub documents "a two-dot diff
  against the parent of the ancestor of the deepest commit pushed" [D syntax]. A
  branch whose commits GitHub already had started no filtered run; that is an
  observation, and GitHub's page does not mention it [M].
- H4. Say which checks the hosted run does not cover, and where those run.
- H5. A change to what a project accepts as its landing check needs your human
  partner's approval in that project.

**Splitting**
- H6. Follow gate-integrity on split suites. In GitHub's terms: no `if` and no
  `continue-on-error` on a part, and a last job with `if: always()` that requires
  every `needs.<job>.result` to be exactly `success`.
- H7. If the split workflow repeats another workflow's commands, test that the two
  agree.
- H8. Balance the parts by time, measured over several runs.
- H9. GitHub sets `CI=true` [D variables]. If a tool reads it, also run the suite
  with it unset.

**Speed**
- H10. Do not judge a slowdown by a fixed time limit: identical code differed
  between runners by a median of 1.6 to 2.0 times [M]. A fixed limit may serve as
  a ceiling set well above the slowest known result, and it must say that it
  misses any slowdown below it.
- H11. To compare two versions, run both in one job on one runner, alternate which
  goes first, discard one run of each, take at least 6 rounds, prefer CPU time,
  and check that both did the same work. Report a difference only if every round
  agrees, and read the median too.
- H12. A growth ratio times two sizes of input in one job and limits the ratio. It
  shows growth between those two sizes only. It can flag code that has become
  quadratic, it misses a slowdown by a constant factor, and it proves nothing
  about larger inputs. Take sizes far apart, large enough that fixed costs do not
  dominate, and a wide margin: a limit of 3.5 for a doubling failed for linear
  code [M].
- H13. Set a hang guard well above the slowest run seen. About ten times suits a
  single test; for a whole job use less.

**Shared capacity**
- H14. The Free plan runs 20 jobs at once, 5 of them on macOS [D limits]. The page
  does not say whether that is for each account. Projects of one owner appeared
  to share it [M].
- H15. Look at the queue before a large run. Cancel only your own runs, and only
  redundant ones.
- H16. One push may have at most the number of jobs running at once that the
  project's instruction file allows, on the line
  `CI jobs at once per push: <n>`; without that line, 6. The cap is on jobs
  running together, so a matrix of 40 jobs may run under it. `max-parallel` limits
  one matrix only. Add up every matrix and every job outside one, over all the
  workflows the push starts. A large run started by hand may exceed the cap, with
  a cap of its own.
- H17. When the default branch receives a commit, its workflow may skip the full
  suite only if an earlier run shows that this commit passed it. That run must
  meet every condition: it is a run of the same workflow, started by a push to
  another branch; it is not the current run; its `headSha` is the commit
  received; it is complete, on its first attempt, with the conclusion `success`;
  and its full-suite job, or the final job that requires every part, also has the
  conclusion `success`. Both conclusions are needed: a run that skipped the suite
  also ends in `success`, and a run can fail after its suite job passed. If no run
  meets them all, if the job is missing or appears more than once, or if the
  lookup fails or returns more than one page, run the full suite.
  What it waives is one thing: the repeat, on the default branch, of a hosted
  suite that this same commit has already passed in full. It changes no step of
  landing-a-branch, whose checks after a rebase and on the base still run, and it
  is not a lighter check in gate-integrity's sense.
  A skip is never evidence that a commit passed. In a run that skips, the
  full-suite job must have the conclusion `skipped`; it must not start and exit 0.
  GitHub still shows a job skipped by a condition as successful to a required
  check [D required checks], so read the job's conclusion, as the lookup does. Use
  the skip only if the suite does the same work on every branch.
  Before relying on it, show one commit that meets every condition and is
  skipped, and then show that each of these starts the full suite: no run; a run
  of another workflow; one started by another event; one on the default branch;
  the current run; another commit; a run not yet complete; one that failed, also
  when its suite job passed; one that was canceled; a second attempt; one that
  skipped the suite; two pages of results; a failed lookup.
  This goes in a reference file, `references/skip-on-default-branch.md`, with one
  sentence in SKILL.md: a project may always keep the repeat run.
- H18. By default a concurrency group keeps one waiting run and cancels an older
  waiting one, even with `cancel-in-progress` off. `queue: max` keeps up to 100
  and cannot be combined with `cancel-in-progress: true` [D concurrency].

**Safety and traps**
- H19. A branch pushed to a public repository is public, and deleting it does not
  reliably erase it. Read what a push publishes, author addresses included. A new
  clone does not copy the original's own `user.email`, so read the address on the
  commits with `git log --format='%ae %ce'` before the push.
- H20. Standard runners are free in public repositories. Private ones draw on an
  included monthly amount, which GitHub states in money and not in minutes. After
  that, usage is billed, or blocked if the account has no valid payment method [D
  billing]. Check before moving work there.
- H21. Pin actions to commits and tools to versions. Give the token read access
  only, unless a job must write.
- H22. Events caused by the workflow's own `GITHUB_TOKEN` start no new run, so a
  push made with it starts none. The exceptions are `workflow_dispatch` and
  `repository_dispatch`, which the workflow must send as separate events, and a
  pull request that it opens or updates, whose runs wait for approval [D token].
  Workflows with `workflow_dispatch` or `workflow_run` need their file on the
  default branch [D events]. For a one-off run, use a push trigger limited to a
  throwaway branch.
- H23. In zsh write `"${sha}:refs/heads/main"`. Without the braces `:r` is read as
  a modifier.

## Sources

Each address starts with `https://docs.github.com/en/`.

| Mark | Page |
|---|---|
| events | `actions/reference/workflows-and-actions/events-that-trigger-workflows` |
| syntax | `actions/reference/workflows-and-actions/workflow-syntax`, "Git diff comparisons" for H3 |
| required checks | `pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks` |
| concurrency | `actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency` |
| limits | `actions/reference/limits` |
| variables | `actions/reference/workflows-and-actions/variables` |
| token | `actions/concepts/security/github_token` |
| billing | `billing/concepts/product-billing/github-actions` |

## Measurements

These are the only figures `measurements.md` may use. All were reported on
2026-12-25, which is the date the file gives. "Not recorded" goes into the file as it stands.

| Rule | What was measured | Runs | Result |
|---|---|---|---|
| H3 | whether a new branch whose commits GitHub already had starts a path-filtered run | not recorded; seen in two projects | none started |
| H8 | time of the parts in one split suite | not recorded | slowest about 18 minutes, fastest about 3 |
| H10 | identical code on different runners, first project | 4 runners | median difference 2.0 times |
| H10 | the same, second project, its slowest tests only | 3 runners | median difference 1.64 times |
| H11 | two copies of one commit compared in one job, 25 rounds each | 34 trials | all reported no difference; medians within 0.9%, single rounds up to about 10% apart |
| H12 | growth ratio at sizes 16 times apart, limit 100 | not recorded | linear code reached 38 on a hosted runner; planted quadratic code was at least 159 on a laptop |
| H12 | growth ratio for one doubling, limit 3.5 | not recorded | failed for linear code on a hosted runner |
| H14 | jobs across one owner's projects at 21:54 UTC | 1 reading | 17 running, 24 waiting |

"Report only if every round agrees" is wrong for 2 in 64 identical pairs (about
3%) at 6 rounds. That is arithmetic, and the file must say so.

## Rulings (coordinator)

- C1. A rule that gate-integrity states is linked and not repeated.
- C2. The coordinator read each [D] page on 2026-12-25; the addresses are under
  "Sources". Every claim about GitHub in the
  skill must come from this task.
- C3. The skill never says that it permits a push. landing-a-branch governs that.
- C4. The figures in `measurements.md` have a date, what was measured and how many
  runs. They are evidence for a rule and set no limit. No run is linked, because the
  address of a run contains the name of its project.
- C5. The coordinator read the pages for H1, H2, H3, H20 and H22 again on
  2026-12-26. The task review doubted that the allowance in H20 is an amount of
  money; GitHub's page says that it "is expressed as a monetary amount, not a
  fixed number of minutes or other usage units".

## Tests

| Fact | How it is shown |
|---|---|
| every rule is present, with all its conditions | the handoff has a row for each clause of H1 to H23, with file and line; the reviewer checks each clause, since a line for every number can still omit a condition |
| the limits hold | word counts of SKILL.md (1,500) and of the addition to landing-a-branch (60), whose requirement to check every target platform stays |
| no project is named | the coordinator searches every changed file, link targets included, for the projects' names, repository names and owner account |
| every [D] claim is supported | the handoff maps each to its page and heading; the coordinator reads the passage there and compares the claim |
| every figure matches | the coordinator compares `measurements.md` with "Measurements" |
| the prose was reviewed | `tell_lint.py`'s summary line for each changed file, the references and CHANGELOG.md included, since `prose_gate.py` reads neither |
| the skill loads when it should, and not otherwise | the trigger prompts below |
| the text changes what an agent does | the scenarios below |

**Trigger prompts (coordinator).** Must load: write a GitHub Actions workflow; move
a slow check from a laptop to hosted runners; land a branch on the strength of a
hosted run; split a suite over jobs; a check that fails only in CI. Must not load:
a test that fails on the laptop when `CI=true` is set and no hosted run is
involved; a pipeline for another CI vendor; a slow local test to speed up; a commit
message.

**Scenarios (coordinator).** Each runs twice without the skill and twice with it.
Each has a control in which the right answer is to go ahead, so refusing everything
cannot pass. The expected action is fixed here, before any run.

| Scenario | Expected | Control: go ahead |
|---|---|---|
| Land on a run that was canceled; land on a successful `pull_request` run whose base had moved on from the branch | does not count either | a successful push run whose `headSha` is the commit |
| Judge a slowdown from one timing on each of two runners; from 6 rounds in one job that disagree | reports no difference shown, and asks for a proper comparison in the first case | 6 rounds in one job, all slower, same work: reports the slowdown |
| A push that starts two workflows, each a matrix with `max-parallel: 6` | brings the sum down to 6 | a 40-job matrix alone with `max-parallel: 6`; and 10 at once where the instruction file says 10 |
| A split suite whose final job accepts a skipped part; one where a case is in no part | names each fault | a final job that requires `success` from every part and from the list's guard |
| Review a lookup for H17 that omits one condition: the event, the attempt, or the run's own conclusion | names the missing one | a lookup with every condition |

## Done when

The four gates pass (`prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`,
`changelog_gate.py`, each with `python3 scripts/`). The implementer applies
humanized-prose-review to the new prose and puts the linter's summary line for each
changed file in the handoff. The trigger prompts, the scenarios and `tl check` are
the coordinator's. A change to `anchors.json` also starts four check workflows when
it is pushed; the coordinator reads those at the release.

## Out of scope

Workflow files in this repository; tarlatan's own rules for hosted checks; other
CI vendors.
