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
2. `skills/hosted-ci/references/measurements.md`: the dated figures.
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
  `success` and that its `headSha` is the commit being landed, or that both trees
  have the same hash. If the tested branch had an extra commit, list the paths
  that differ and show that they cannot affect the result. A `pull_request` run
  tests a trial merge with the base by default [D events], so check that the base
  has not moved or check out the head. A pull request with a merge conflict starts
  no such run [D events].
- H2. A run that was canceled, skipped or never started is not a pass. A job
  skipped by a condition reports success to a required check; a workflow skipped
  by a path filter leaves it pending and blocks the merge [D required checks].
- H3. Do not filter a workflow by path if landing depends on it, and confirm that
  a run exists for the commit. On a new branch GitHub compares against the parent
  of the oldest commit pushed [D syntax], and a branch whose commits GitHub
  already had started no filtered run [M].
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
- H12. A growth ratio, timing two sizes of input in one job, finds a worse
  complexity class and misses a slowdown by a constant factor. Take sizes far
  apart and a wide margin: a limit of 3.5 for a doubling failed for linear code
  [M].
- H13. Set a hang guard well above the slowest run seen. About ten times suits a
  single test; for a whole job use less.

**Shared capacity**
- H14. The Free plan runs 20 jobs at once, 5 of them on macOS [D limits]. The page
  does not say whether that is for each account. Projects of one owner appeared
  to share it [M].
- H15. Look at the queue before a large run. Cancel only your own runs, and only
  redundant ones.
- H16. One push starts at most the number of jobs the project's instruction file
  allows, on the line `CI jobs per push: <n>`; without that line, 6. Count every
  workflow the push starts, and use `max-parallel`. A large run started by hand
  may exceed it, with a cap of its own.
- H17. When the default branch receives a commit, its workflow may skip the full
  suite only if an earlier run shows that this commit passed it. That run must
  meet every condition: it is a run of the same workflow, started by a push to
  another branch; it is not the current run; its `headSha` is the commit
  received; it is complete, on its first attempt; and its full-suite job, or the
  final job that requires every part, has the conclusion `success`. The run's own
  conclusion is not enough, because a run that skipped the suite also ends in
  `success`. If no run meets them all, or the lookup fails or returns more than
  one page, run the full suite.
  A skip is never evidence that a commit passed, and in a run that skips no job
  may report success under the full-suite job's name. Use it only if the suite
  does the same work on every branch. Before relying on it, show that each of
  these starts the full suite: a commit with no run; one whose run failed; one
  whose run was canceled; one whose only successful run skipped the suite; and a
  failed lookup. This goes in a reference file, with one sentence in SKILL.md: a
  project may always keep the repeat run, and most do.
- H18. By default a concurrency group keeps one waiting run and cancels an older
  waiting one, even with `cancel-in-progress` off. `queue: max` keeps up to 100
  and cannot be combined with `cancel-in-progress: true` [D concurrency].

**Safety and traps**
- H19. A branch pushed to a public repository is public, and deleting it does not
  reliably erase it. Read what a push publishes, author addresses included. A new
  clone uses the global git email.
- H20. Standard runners are free in public repositories. A private one has an
  included amount of money, then costs more or stops [D billing]. Check before
  moving work there.
- H21. Pin actions to commits and tools to versions. Give the token read access
  only, unless a job must write.
- H22. A push made with the workflow's own token starts no workflow, except through
  `workflow_dispatch` and `repository_dispatch` [D token]. Those with
  `workflow_dispatch` or `workflow_run` need their file on the default branch
  [D events]. For a one-off run, use a push trigger limited to a throwaway branch.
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

## Rulings (coordinator)

- C1. A rule that gate-integrity states is linked and not repeated.
- C2. The coordinator read each [D] page on 2026-12-25; the addresses are under
  "Sources". The implementer adds no claim about GitHub that is not here.
- C3. The skill never says that it permits a push. landing-a-branch governs that.
- C4. The figures in `measurements.md` have a date, what was measured, how many
  runs, and a link where the run is public. They are evidence for a rule and set
  no limit.

## Tests

| Fact | How it is shown |
|---|---|
| every rule is present | the handoff gives a line for each of H1 to H23 |
| no project is named | a search for the projects' names, run by the coordinator, finds none in the skill |
| every [D] claim has a link | the coordinator opens each |
| the skill loads when it should, and not otherwise | the coordinator's trigger prompts: four that must load it (write a workflow, land on a hosted run, split a suite, a check that fails only in CI) and three that must not |
| the text changes what an agent does | three scenarios with and without the skill: land on a canceled run, judge a slowdown from two runs, start a 40-job matrix |

## Done when

The four gates pass (`prose_gate.py`, `spelling_gate.py`, `anchors_gate.py`,
`changelog_gate.py`, each with `python3 scripts/`). The implementer applies
humanized-prose-review to the new prose and puts the linter's summary line in the
handoff. The trigger prompts, the scenarios and `tl check` are the coordinator's.

## Out of scope

Workflow files in this repository; tarlatan's own rules for hosted checks; other
CI vendors.
