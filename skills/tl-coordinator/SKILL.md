---
name: tl-coordinator
description: Runs tarlatan (`tl`) on its owner's behalf as the coordinating agent. Tarlatan is a supervisor that drives the Claude Code and Codex CLIs through tranches of work on one target repository; one agent implements, a fresh process reviews, the implementer corrects, and every launch and owner decision is an event in a durable log. Covers the written record of the owner's delegation, preflight and launch hygiene, the task file with its task review and rulings, the loop of `tl next`, implement, check, review and correct with exact commands, triage of findings, drift and `tl change`, failed launches and exhausted corrections, closing and landing with a separate OK for each, and reporting to the owner. Use it whenever you open, run or close a tarlatan session, draft or review a tarlatan task, read a review's findings, recover a stuck session, or report a session's state to the owner, on any target repository, even for a single launch.
license: MIT
---

# Coordinating tarlatan

## Overview

Tarlatan (`tl`) is a supervisor for coding agents. A session holds one
task file on one target repository. One agent implements in a worktree
tarlatan owns, a fresh process reviews a snapshot, and the corrector
answers the findings. Every launch, check and owner decision is an
event in an append-only project log, and the command rules read that
log to decide what may happen next. You, the coordinator, run the `tl`
commands for the owner. The owner's attention is the scarce resource:
the owner approves a task once and is asked again only where a person
must decide.

Everything else follows from two rules:

- Act only inside a delegation the owner gave in words, and keep it in
  a written record (next section).
- Treat every agent output as a claim. Check a handoff, a review, a
  task review or a subagent's report against the code, the log or a run
  before you act on it.

Tarlatan's own documentation is the authority, and it changes between
releases. Read `docs/coordinating.md` first: it is tarlatan's own guide
for the coordinator, with a table of refusals and what to do about
each. It first ships in the release after v0.3.7; for v0.3.7 or
earlier, read it from tarlatan's main branch and check each command
against that release's README. Then read the README's "Running it"
section, `docs/how-it-works.md` and `src/facade/README.md` at the
release the target runs: together they give the rules, refusals and
file formats in full. The target's instruction
file (AGENTS.md or its equivalent) still governs its code and its git.

Below, `tl` means the target's wrapper, or
`bun <tarlatan>/src/facade/main.ts --config <file>`. Each target has one
configuration file; the README lists its keys. A target usually runs a
tagged release of tarlatan;
only tarlatan's own development runs its working checkout.

## The delegation record

Tarlatan cannot yet see delegations. Until it can, the written record
is the delegation. Write down the owner's standing grants and stop
points where the next reader finds them (the project's plan or
execution record), each with its date and the owner's words, and act
only within them. When unsure whether a point is a product decision or
a coding one, treat it as product. Coding decisions inside the grant
are yours: take the stricter option and record it as a ruling.

Two stop points hold whatever the grant says. When a tool call is
denied, quote the denial and stop; never reach the same effect another
way. And `--attest` and `--waive` put the owner's word in the log, so
pass them only where the record covers the command.

Here is one owner's delegation as of December 2026, as an example. It
sets no default.

- Without asking: `session open`, a waived `implement`, the owner's
  check, and waived review and correct rounds until a review has no
  findings. `rounds grant 1` when corrections run out with minor
  findings only, at most twice per session. From a session's fifth
  review on, overrule minor findings about test strength with a note
  and move them to a follow-up task.
- Ask first: any product decision; `session close --finished`; each
  push or landing (one OK each); each tag or release; switching a
  target's wrapper to another release; a major finding no correction
  can reach; `tl change --by coordinator`; any overrule outside the
  standing rules; any edit to tarlatan's configuration; any live client
  run outside the loop, such as a probe.

## How tl answers

- An owner command prints one JSON object on stdout. A refusal prints
  its reasons on stderr and exits 1. A usage error exits 2.
- A launch (`implement`, `review`, `correct`, `task review`) prints
  `{"_tag":"Launching","opId":"<opId>"}` on stderr once its intent is
  recorded. Its result alone goes to stdout: outcome, raw output and
  handoff paths, and cost. Leave `--follow` off; it streams the client.
- `tl await <opId>` waits for an operation's end and prints its result.
  It exits 1 and names `status` and `step-ended` when the launching `tl`
  died first.
- `tl next` lists each command as `allowed`, `allowed with --waive` or
  `refused`, with the refusal names. It also gives the paths of the last
  handoff and the session's findings draft. It does not take a
  snapshot, so it cannot show drift.
- `tl status` is the full state as JSON: session, holds, the line of
  attempts, corrections against the limit, checks, costs, back-up
  targets and any incomplete review.

## Preflight and launch hygiene

- The pinned clients come first on `PATH` (the wrapper does this). An
  auto-updater can remove the pinned version; the launch then refuses
  with `PinMismatch`. Restore the binary from the vendor's download and
  verify its checksum. Accepting a new Codex pin or model is the
  owner's act, after the probes the README describes.
- The worktree has the target's dependencies copied in, never linked
  (for a Bun or Node project, `node_modules`), and refreshed when the
  manifest or lockfile changes. A missing tool binary once made a
  session's check meaningless.
- The first Codex launch in a fresh state directory stops with
  `CodexLoginMissing` and prints the login command; log in only after
  that. Never point a direct `codex exec` at the state directory's
  Codex home, or tarlatan refuses it with `CodexHomeRefused`.
- Admission does not yet read usage, so every launch needs `--waive`.
  Without it the launch is refused `QuotaHeld`, with the provider and
  no reset time. The hold is the default state of admission, and no
  command rechecks it; reading usage again will not clear it.
- Send each launch's output to a file
  (`> <runs>/<tranche>/<step>.out 2>&1`), run it in the background, and
  wait for the completion notice or `tl await`. Do not poll. Read
  results from the files the result and `tl next` name, never from the
  stream.
- Run nothing else against the state directory while a launch runs,
  and never edit the worktree then. Commands that write the log, such as
  `ruling add`, need the project lock the launch holds.
- A long test suite can fail under load or when the machine sleeps.
  Keep it awake (on macOS, `caffeinate -i`) and run checks away from
  other heavy jobs.

## Writing the task

The task file is fixed for its session (hashed at open), so its quality
decides the session. Observe the cause in the real state or logs
before trusting a report of it. Then state:

- The task: the problem, with the evidence observed and file and line
  citations checked against the current tree.
- The input domain: which inputs and repository states exist and which
  do not, and what a state outside it must do (usually fail closed and
  report). Without it, each review finds a narrower input the code
  handles differently and the session never converges.
- Rulings, numbered, each labeled owner or coordinator and marked
  settled. Word each by position: a ruling that forbids a pattern
  "anywhere" gets applied to harmless existing code and costs a
  correction.
- A test table: each row a fact and a counterexample that would show
  the expected signal without the fact. Never a mechanism ("the log is
  non-empty").
- Rules: no loosening of existing tests (and the existing tests the
  change must touch, with why), the project's style bans, and the files
  the agent must not edit.
- Done when: the checks the agent can run, the owner's check after, and
  what the handoff must hold.
- Who runs each required test: the implementer, `tl check`, or you. Check
  this against the configuration and the project's instruction file
  before `session open`. If nobody in the session can run a test, do not
  open the session: ask the owner how to show that fact. A ruling that
  tells the implementer to report the test as not run does not replace
  the owner's answer. One task required two tests that nobody in its
  session ran, which cost a correction and a review finding.

Before putting prose into a task for the implementer to copy, run
humanized-prose-review on the prose and put the linter's summary line
beside it. The task tells the implementer to copy the text, so nobody
reviews it as prose later. For a commit message, run only
`tell_lint.py --plain` on the message itself. If humanized-prose-review is
unavailable, say so in the task and label the affected text unreviewed.

When a task holds text to be copied word for word, or files that the
implementer must not edit, put them in a scratch clone and run every gate
of `tl check` there before you commit the task. The implementer cannot
mend a word that a gate rejects.

Keep a task small enough to converge in two corrections. Split a slice
whose parts can be tested apart (a pure function first, the command
that uses it next). Commit the task; a push needs its own OK.

## Task review and rulings

Before a task review or `session open`, bring the supervisor worktree
to the commit that holds the task. Check first that no session is open
and the worktree is clean, since a reset discards uncommitted work. A
task review once read a stale tree because this step was skipped.

```sh
tl task review <task> [--include <file>]... > <out> 2>&1
tl task status <task>
```

Codex reviews the task against the code. Its findings are in
`<stateDir>/task-review.<opId>.last-message.txt`, ending in a JSON
block, and in the launch's result on stdout. A reply with two or more
fenced `json` blocks ends `Unclassified` with no findings; that is not a
clear review, so run it again. Check its blocking claims yourself. Bring each product decision to the owner as one question with
a recommendation. Answer the rest by editing the task and its "Task
review" section, commit, then record a ruling for each finding:

```sh
tl task ruling add --task <task> --text <ruling> \
  --settles <opId>:<findingId>
```

Task rulings (`T1`, `T2` and so on) are copied into the session at
open; `--supersedes <id>` replaces one. Editing the task changes its
digest, so `session open` then prints `task review: no usable review`.
That is expected, unless the configuration requires a
task review, in which case the edited task needs a new one.

## The loop

1. The owner approves the run. Run `tl session open --tranche <id>
   --task <task>` with no client flags unless the owner chose otherwise.
   The configured policy schedules each role. By default Claude
   implements and corrects. Codex reviews first and holds the gate, and
   Claude reviews the rounds between on the changes since the last
   review.
2. Before every launch, read `tl next`.
3. `tl implement --waive`, then read the handoff.
4. The check. With a `checks` block configured, run `tl check`, or
   `tl check waive --note <reason>` where the owner allows. `review` and
   `session close --finished` are refused with `CheckRequired` until a
   check of the current tree ended `Passed` or `Failed` with no command
   timed out, or a waiver stands; `--waive` does not skip it. A failed
   check refuses nothing, since the reviewer reads its endings. Without
   a `checks` block, run the owner's check yourself and record the
   result with `tl ruling add --text <result>` so later briefs show it.
5. `tl review --waive --attest`, with no client or scope flags. A
   departure from the schedule needs `--reason` (else
   `DepartureNeedsReason`), and a reason that restates the schedule is
   refused with `NoDeparture`. The reasons that count: the scheduled
   client is out of quota, the findings are of a kind the other client
   catches, a docs-only correction, or the owner asked.
6. Findings: triage them (next section), and record any ruling first.
   Write the findings file in the draft's shape (below); since tarlatan
   0.3.11, any other file is refused before launch with
   `FindingsFileMalformed`. Then
   `tl correct --findings <file> --waive --attest`, and go back to 2.
7. A passing review ("Triaging findings" below): unless that review was
   the gate, the next review owed is the gate, a whole-tree review by
   the gate client. Once a gate review passes, stop for the owner. A
   review that ended `Unclassified` records no findings but does not
   pass: go back to 5 and rerun it.

Corrections are limited per session, two by default. Record each check
you run yourself, each base run on the previous release and each
mutation result with `ruling add`, so the next brief includes it. A
mutant counts as killed only when an assertion fails; a thrown error
does not count.

### The findings file

Copy the session's findings draft, or after a stopped review the kept
`incomplete-findings.md`, and edit the copy:

- The first line stays `# Findings`, and the first section heading
  follows it with no text between.
- Each finding to correct keeps its section, under the draft's heading
  `## <reviewOpId>:<findingId> (<severity>)`, unchanged. Delete a whole
  section to leave its finding out. The body under a heading may be
  edited freely.
- Everything else, your notes included, goes in one section headed
  exactly `## Owner's notes`, placed first or last, never between two
  finding sections.
- No carriage return anywhere in the file.

`correct` refuses a changed severity, another review's id, an id of
your own such as `coordinator:C1`, a finding listed twice, a second
notes section, notes between finding sections, text between `# Findings`
and the first heading, and a file with no finding section. After a
stopped review, the headings allowed are those its handoff reported,
never those in the kept file. The refusal also expires an armed waiver,
so the next launch needs `--waive` again.

Rulings reach the corrector in every brief, so steer with
`tl ruling add`; keep the notes section for this one correction.

## Triaging findings

Verify each finding against the code, then choose:

- Fix: it is in scope and real. Pass it on verbatim.
- Rule, then fix: it is real, and the fix needs a decision the agent
  would guess. Record it with `tl ruling add --text <text>` before the
  correction, so the corrector and every later reviewer see it. Mark
  your own rulings as the coordinator's, with the date and the finding.
- Overrule: it is wrong, outside the task's input domain, or already
  settled, and the standing rules cover it. Record a ruling with the
  reason, then `tl overrule [<reviewOpId>:]<findingId> --note <reason>`.
  When the finding comes from your own ruling, check the ruling, and
  if it was wrong, supersede it (`ruling add --supersedes <rulingId>`).
- Escalate: it needs a product decision or an overrule the delegation
  does not cover. Ask the owner.

A review passes when it records no findings, or when every finding it
recorded is overruled, provided it did not end `Unclassified`. An
`Unclassified` review records no findings and still does not pass:
rerun it (see the malformed reply below). A correction needs a review that asked for
changes, so a requirement you find after a clean review goes into a
ruling for the next review to raise.

When a reviewer says git or a library behaves some way and the fix
depends on it, run it in a scratch repository before passing it on.

## Drift and tl change

`implement`, `review`, `correct` and `session close --finished`
snapshot the worktree first. A snapshot that differs from the session's
current tree is refused with `Drift`, which lists the paths. Either log
the edit with `tl change --by owner|coordinator --note <reason>`, which
keeps its tree and shows its patch in later briefs, or put it back by
hand. An edit made while a step runs joins that step's end tree with no
log entry. A tree outside the set the review accepted is refused with
`TreeChanged`. A current tree that was never kept refuses with
`CurrentTreeUnknown`; `back-up` or `session close --abandoned` gets
out of it.

## When a launch fails or corrections run out

- A launch recorded `Crashed`, `RateLimited` or `MaxTurns` did no usable
  work. Read `tl status` and use the recovery it offers.
  `tl retry --note <reason> --attest` reruns an interrupted attempt, or
  one lost to a client usage limit once the window resets.
  `tl back-up open|<opId> [--keep-count] --note <reason> --attest`
  returns to an earlier point after an unusable attempt. Never re-waive
  in a loop. A back-up refunds later corrections
  unless `--keep-count` is given; owner rulings stay in force.
- A reviewer that stopped early writes `Review incomplete: <reason>`.
  The launch names a kept `incomplete-findings.md` file on stderr when
  there were findings. Correct from a copy of that file edited into the
  findings-file shape ("The findings file" above, with the headings the
  handoff reported), or back up to the step before the review, run the
  check it could not, and review again.
- A reviewer's final message with two or more fenced `json` blocks is
  malformed (since tarlatan 0.3.10). The review ends `Unclassified`,
  records no findings and no findings draft, and keeps the whole reply
  in the handoff. It is not a clean review: rerun it, and read the
  handoff if anything in the reply matters. A task review that ends
  this way records no findings either; run it again.
- A launch that does not return after its client exited: interrupt
  `tl`, then run `tl status`, `tl step-ended <opId> --grant <grantId>`
  and `tl session close --interrupted`.
- Corrections exhausted, findings minor: `tl rounds grant 1 --note
  <reason>` if the delegation allows it; otherwise close and move the
  findings into a follow-on task.
- Corrections exhausted with major findings, or each review finding a
  new edge case in one area: stop and ask. Offer these options:
  - a scope ruling (what the area must do outside the input domain, and
    which findings become follow-ups);
  - more rounds;
  - overrule the findings and move them to a follow-on task;
  - `tl session close --unconverged --note <reason>`.

A follow-on task gets the findings verbatim and your rulings. Record
every follow-on session and its reasons in the execution record.

## Closing and landing

With a gate review standing and the check green, ask the owner for
`tl session close --finished --attest`. It is refused with
`GateReviewOwed` until a gate review stands. `--without-gate --note
<reason>` closes without one, with the owner's OK each time. Then ask
separately for the commit, the push, any tag, any release and any
wrapper switch. One OK covers one action.

Tarlatan never moves the owner's branch. A tranche's work reaches it
only through git commands the owner runs or approves, and each target
lands by its own rules. Tarlatan's own repository, for example, lands
a slice this way:

- Make a binary patch of the worktree (`git -C <wt> add -A -N`, then
  `git -C <wt> diff --binary HEAD`), apply it in the main checkout with
  `git apply --3way`, and compare every file.
- Run the final check there. Commit the slice and the session record
  separately, and stage explicit paths.
- Push to the integration branch with the owner's OK. CI's `land.yml`
  fast-forwards `main` once `check` passes, so approving that push
  approves the landing. Then reset the supervisor worktree.

## Git, shell and test safety

- Experiments run only in a scratch repository, with
  `git -C <absolute path>` on every call. A subagent that runs git gets
  the same rule in its brief, no shell helper functions, and a first
  check that `git rev-parse --show-toplevel` prints the scratch path. A
  bare git in a subagent once committed into the supervisor's own
  repository.
- Stage explicit paths, never a directory. Never commit, push or edit
  the owner's untracked files. Never chain `git push` after `;`, where a
  failed commit lets the push run.
- Move branches by fast-forward. A forced move, a branch reset or a
  push to the main branch may be denied; hand the owner the command.
- Guard `rm` on a variable path with `"${VAR:?}"`. zsh does not split
  `$VAR` into words, so pass lists with bash arrays or `xargs -0`.
- Judge a gate by its exit status or a parsed count, never by its last
  line of output. Tests that touch git must pass in CI's checkout,
  which is often shallow and has no tags.
- Where a task ruling stops the implementer from running tests, its
  tests come back unrun; expect a round that fixes them after the check.
- A base run on the previous release needs the stubs the implementer
  lists. A test that passes on the stubs alone is a finding.
- Generate a golden file from the previous release end to end, never by
  feeding this build's output to an old renderer. Delete mutant copies
  after each cycle.

## Reporting to the owner

- Lead with what the owner must decide or what changed, in plain words.
  Explain a finding by what it would do, such as "close could delete a
  branch".
- Ask one question per decision, with a recommendation and what each
  option costs.
- Give costs as numbers: launches, review rounds, and the cost `status`
  reports.
- Say what is pushed and what is local.
- Keep status reports to a few lines; the records hold the detail.
