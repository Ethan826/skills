# Ethan Kent's Agent Skills

A set of agent skills distilled from my personal side projects and
experiments, built on my own time and published under my name with an
MIT license. Each one is a plain `SKILL.md` folder, and none depends on
a particular model or harness.

Usefulness varies. Some are general habits any coding agent benefits
from; others hold opinions from specific projects and only pay off in
that kind of work. Each skill below is labeled:

- Broad: useful in most agent work.
- Situational: pays off in the right kind of task.
- Niche: opinionated or narrow.

## Install

The installer is [`skills`](https://github.com/vercel-labs/skills).

```bash
npx skills add Ethan826/skills --list                     # browse
npx skills add Ethan826/skills --skill agent-baseline     # one skill
npx skills add Ethan826/skills --skill '*'                # all of them
```

Add `-g` to install for your user account instead of the current
project, and `-a <agent>` to target a particular agent.

Start with `agent-baseline`. A skill loads only when its trigger fires,
so the rules every session needs (own every failure, no escape hatches,
no unrequested pushes) can't live in a skill alone. Installing the skill
copies its folder; it does not yet change what agents read. To activate
the rules, put the block into the project's always-loaded instruction
file and add the drift check to the project's checks. Ask the agent to
"install and check the agent-baseline block in AGENTS.md", or run the
script yourself from wherever the skill was installed:

```bash
SKILL=path/to/agent-baseline
"$SKILL/scripts/baseline.sh" install AGENTS.md
"$SKILL/scripts/baseline.sh" check AGENTS.md
```

[`agent-baseline`](skills/agent-baseline/SKILL.md) covers where the
check belongs and how to keep a second instruction file in step.

Some skills hold an architecture or a house style instead of a
general habit: `append-only-data-model`, `decision-core-architecture`,
`readable-functional-code` and `purescript-rows-and-newtypes`. They
govern only a project that has adopted that approach, or a request to
design or evaluate it, and their descriptions say so. Installing them
with the rest should not turn an ordinary change in another project into
a redesign. If you don't want them at all, install by name instead of
with `'*'`.

Each folder's scripts are self-contained, but some skills hand off to
others by name, and a missing one leaves that step without its detail.
The workflow skills are meant to be installed together. One dependency
is on a file: `inline-plan-execution` and `subagent-plan-execution` each
send their final review out with `requesting-review`'s
`code-reviewer.md`, so install `requesting-review` with either.
`inline-plan-execution` also loads `test-first`, `verify-before-claiming`,
`root-cause-debugging`, `isolated-workspaces` and `landing-a-branch` by
name. It does not need `subagent-plan-execution`.

The forks below replace their superpowers originals. Don't install both
sets in the same place: a fork and its original trigger on the same
situations and give conflicting instructions. One superpowers skill is
not forked, and the forks work alongside it:

```bash
npx skills add obra/superpowers@writing-skills
```

## The skills

### Forked from superpowers

Twelve skills adapted from Jesse Vincent's
[obra/superpowers](https://github.com/obra/superpowers) (MIT, credited in
each folder). They keep its workflow (design, plan, execute task by task,
review, land), and they tighten its rules on evidence, on delegation and
on landing a branch.

| Skill | Usefulness | What it does |
|---|---|---|
| [`verify-before-claiming`](skills/verify-before-claiming/SKILL.md) | Broad | Run the command that proves a claim before making it, and report every failure seen. |
| [`root-cause-debugging`](skills/root-cause-debugging/SKILL.md) | Broad | Find the cause before writing a fix. A test that passes on rerun is still a failure. |
| [`test-first`](skills/test-first/SKILL.md) | Broad | Write the test first for new behavior; prove a test written afterwards by putting the bug back. |
| [`requesting-review`](skills/requesting-review/SKILL.md) | Broad | Get a read-only review of a whole diff, with a three-way verdict. |
| [`receiving-review`](skills/receiving-review/SKILL.md) | Broad | Weigh review findings against the code before acting on them. |
| [`dispatching-agents`](skills/dispatching-agents/SKILL.md) | Broad | What a subagent's brief has to contain, and how to check what it reports. |
| [`design-brainstorming`](skills/design-brainstorming/SKILL.md) | Situational | Find out what is actually wanted, then write and approve a design before building. |
| [`implementation-planning`](skills/implementation-planning/SKILL.md) | Situational | Turn an approved design into small tasks with exact interfaces and tests. |
| [`subagent-plan-execution`](skills/subagent-plan-execution/SKILL.md) | Situational | Run a plan with a fresh agent and a review per task, tracked in a ledger that survives context compaction. |
| [`inline-plan-execution`](skills/inline-plan-execution/SKILL.md) | Situational | Run a plan yourself, with one review of the whole branch at the end. |
| [`landing-a-branch`](skills/landing-a-branch/SKILL.md) | Situational | Rebase and fast-forward, close out the issue, and push only with an explicit OK. |
| [`isolated-workspaces`](skills/isolated-workspaces/SKILL.md) | Situational | Set up a git worktree without touching your own uncommitted files. |

### Working rules and records

Original skills for how an agent works in any project.

| Skill | Usefulness | What it does |
|---|---|---|
| [`agent-baseline`](skills/agent-baseline/SKILL.md) | Broad | Rules every session must follow, as a block for the always-loaded instruction file, with a script to install it and check it for drift. |
| [`gate-integrity`](skills/gate-integrity/SKILL.md) | Broad | Make checks trustworthy: gates that are seen to fail, checkers with their own tests, every exemption inventoried, and stated limits. |
| [`pyramid-of-proof`](skills/pyramid-of-proof/SKILL.md) | Broad | Choose the evidence that a claim needs: tests against the real system, a bounded search, a proof, or ordinary tests alone. |
| [`retrospective`](skills/retrospective/SKILL.md) | Broad | Look back after each piece of work, say whether a failure is present, and propose a change to how the work is done. Before a branch lands, a second reader judges the work before it sees the agent's own account. |
| [`hosted-ci`](skills/hosted-ci/SKILL.md) | Situational | Move checks to GitHub's hosted runners, split suites, compare timings, and verify that a run counts for landing. |
| [`dependency-intake`](skills/dependency-intake/SKILL.md) | Broad | Decide whether to take on a library, vendored file, agent skill or service, and how; review upgrades. |
| [`decisions-as-issues`](skills/decisions-as-issues/SKILL.md) | Situational | Keep decisions, findings and handoff state in records a reader with no memory of the conversation can trust. |
| [`skill-update`](skills/skill-update/SKILL.md) | Niche | Act on approved items from this repository's skill-drift issue (port upstream changes into forks, bump checked tool versions, upgrade installed skills) and register every new skill in `anchors.json`. Needs this repository's anchor setup. |
| [`tl-coordinator`](skills/tl-coordinator/SKILL.md) | Niche | Run the tarlatan agent supervisor for its owner from a written delegation, through task review, the review loop and triage, up to a close and landing that each need their own OK. Only for projects that use tarlatan. |

### Data and operations

Four original skills for services that store data and serve more than one
customer.

| Skill | Usefulness | What it does |
|---|---|---|
| [`append-only-data-model`](skills/append-only-data-model/SKILL.md) | Situational | Model mutable entities as immutable facts folded into current state, including erasure, ordering, and overrides for each tenant. |
| [`schema-migrations`](skills/schema-migrations/SKILL.md) | Situational | Write schema changes, lock them and roll them out, with real rollbacks locally and roll-forward in production. |
| [`launch-readiness-audit`](skills/launch-readiness-audit/SKILL.md) | Situational | Audit readiness to launch, with every row backed by code or live evidence and rechecked each pass. |
| [`multi-tenant-security-review`](skills/multi-tenant-security-review/SKILL.md) | Situational | Review tenant isolation and authorization for each role, each route and each write. Not a full security audit. |

### Design review

Original skills for work that involves algorithms, interfaces or claims
of correctness. The planning skills above invoke the first two.

| Skill | Usefulness | What it does |
|---|---|---|
| [`compose-published-primitives`](skills/compose-published-primitives/SKILL.md) | Situational | Find the prior art for every part, from algorithms to notation, layout and field practice, and flag anything invented. |
| [`adversarial-procedure-review`](skills/adversarial-procedure-review/SKILL.md) | Situational | Try to break a proposed algorithm, and the claims about it, before approving it. |
| [`public-api-argument-shape`](skills/public-api-argument-shape/SKILL.md) | Situational | Shape public signatures so a wrong call fails to compile, and gate it with an assignability check that proves itself. |
| [`proof-dossier`](skills/proof-dossier/SKILL.md) | Niche | Derive new theory statements-first, machine-check it with its axioms reported and gated, and run parallel proofs against one interface. |

### Architecture and languages

Six original skills, opinionated. One, `exact-and-total`, is Broad: it
sets rules for exact types, input, errors and totality in any language,
and the skills that touch those topics point to it for the shared
principles. The other five are narrower. One is about architecture in
any language; four are for functional code, two of those for PureScript
only and one for TypeScript with Effect v4. `decision-core-architecture`
ships a generator for its layer drawing, which a project points at its
own layers. `effect-v4` ships a reference ESLint config in `lint/` that
a project copies and gives its own layer table and closed vocabularies.

| Skill | Usefulness | What it does |
|---|---|---|
| [`exact-and-total`](skills/exact-and-total/SKILL.md) | Broad | Exact types, input parsed once and refused when ambiguous or malformed, no implicit coercion or silent cleanup, no swallowed errors, and total code, each rule grounded in published sources or marked as project policy, for any language, with the settings that enforce it and what they miss. |
| [`decision-core-architecture`](skills/decision-core-architecture/SKILL.md) | Niche | Keep a pure core of decisions under a thin shell with no logic in it. Language-neutral, but functional in outlook. |
| [`purescript-rows-and-newtypes`](skills/purescript-rows-and-newtypes/SKILL.md) | Niche | Track a PureScript function's dependencies and errors in its type. PureScript only. |
| [`purescript-gotchas`](skills/purescript-gotchas/SKILL.md) | Niche | PureScript compiler and tooling traps that cost a compile cycle to discover, pinned to the versions they were checked against. |
| [`readable-functional-code`](skills/readable-functional-code/SKILL.md) | Niche | Readability rules for functional code, with budgets and naming rules a lint can check. A TypeScript reference adds a TSDoc gate. |
| [`effect-v4`](skills/effect-v4/SKILL.md) | Situational | Write TypeScript with Effect v4: the v3 names that changed, combinators over statements, typed errors, Schema decoding, and services behind Layers that tests substitute. Checked against effect 4.2.1. |

### Writing

| Skill | Usefulness | What it does |
|---|---|---|
| [`humanized-prose-review`](skills/humanized-prose-review/SKILL.md) | Broad | Audit and rewrite prose to remove AI-writing tells, ending with an editorial pass. Includes a tell linter, a loop that repeats with a new auditor until the text comes back clean, and optional AI-detector adapters. Builds on the open-source humanizer skill (MIT, credited). Good for READMEs, PR descriptions and docs. |
| [`pandoc-markdown-reflow`](skills/pandoc-markdown-reflow/SKILL.md) | Niche | Reflow Markdown and set curly quotes with pandoc, without damaging front matter, code blocks, tables or HTML comments. |

## Settings the skills read from your project

The skills look in `AGENTS.md`, or the project's equivalent instruction
file, for three settings described here. Three skills read others, each
described in the skill: `isolated-workspaces` reads a worktree preference
and a worktree directory, `decisions-as-issues` reads a standing
instruction to file follow-ups, and `public-api-argument-shape` reads the
parameter count past which arguments become a record.

**Where specs and plans live.** `design-brainstorming`,
`implementation-planning` and the two plan executors read one line:

```
Plans: docs/plans/      # specs and plans are committed files in this directory
Plans: issues           # the spec is an issue; the plan is a working file
```

If the line is missing, they act as if it said `issues`. The spec is then
the issue (the skills name the comment that holds it), and the plan is a
git-ignored working file under `.superpowers/plans/`. Decisions that have
to outlive the branch go in the issue.

**Whether CI costs money.** `landing-a-branch` looks for any statement
that CI or deploys are billed or expensive, such as `CI is billed per
run`. When it finds one, it commits as it goes and pushes only when you
ask.

**Who approves proof work.** `proof-dossier` reads one line naming the
approvals a formal proof effort needs:

```
Proof approvals: two                # statements before proving, dossier before adoption
Proof approvals: one (statements)   # only the statements are reviewed, before proving
Proof approvals: one (dossier)      # only the finished dossier is reviewed
Proof approvals: <named reviewer>   # that person gives both approvals in place of you
```

If the line is missing, it uses two. Only you can accept a claim without
the proof that it needs, even if the line gives the name of a reviewer.

## Forks and the originals they replace

Upstream superpowers skills still refer to the original names. When one
says `superpowers:subagent-driven-development`, use the fork listed
beside it here. Each fork's description also ends with the name it
replaces, so an agent can make the match.

| Fork | Replaces superpowers' |
|---|---|
| [`design-brainstorming`](skills/design-brainstorming/SKILL.md) | `brainstorming` (without its visual companion) |
| [`implementation-planning`](skills/implementation-planning/SKILL.md) | `writing-plans` |
| [`verify-before-claiming`](skills/verify-before-claiming/SKILL.md) | `verification-before-completion` |
| [`root-cause-debugging`](skills/root-cause-debugging/SKILL.md) | `systematic-debugging` |
| [`test-first`](skills/test-first/SKILL.md) | `test-driven-development` |
| [`dispatching-agents`](skills/dispatching-agents/SKILL.md) | `dispatching-parallel-agents` |
| [`subagent-plan-execution`](skills/subagent-plan-execution/SKILL.md) | `subagent-driven-development` |
| [`inline-plan-execution`](skills/inline-plan-execution/SKILL.md) | `executing-plans` |
| [`requesting-review`](skills/requesting-review/SKILL.md) | `requesting-code-review` |
| [`receiving-review`](skills/receiving-review/SKILL.md) | `receiving-code-review` |
| [`landing-a-branch`](skills/landing-a-branch/SKILL.md) | `finishing-a-development-branch` |
| [`isolated-workspaces`](skills/isolated-workspaces/SKILL.md) | `using-git-worktrees` |

## Keeping the skills current

`anchors.json` records what each skill is anchored to: the upstream
commit a fork was rewritten from, the release a vendored file came from,
the tool versions a skill's claims were checked against, the commit or
folder hash of a third-party skill installed unmodified, or `none` with a
reason. Every skill must have an entry.

Eight GitHub Actions workflows run the gate and the checks:

- `gates.yml` runs `scripts/anchors_gate.py`, the tests of the scripts
  under `scripts/`, the checker tests of `humanized-prose-review` and
  `agent-baseline`, and the helper tests of the two plan executors on
  every push and pull request. It also requires the helper scripts the
  two executors share to be identical copies. The anchors gate fails
  when a skill has no entry, or when a `NOTICE.md`, a `THIRD_PARTY.md`
  row or a skill's Versions table disagrees with `anchors.json`. It also
  runs
  `scripts/spelling_gate.py`, which fails on any British spelling in a
  text file git lists (tracked, or untracked and not ignored),
  identifiers included. The word list is the one the
  `british-spelling` rule of `humanized-prose-review` uses, so a prose
  review in any project flags the same words. It runs
  `scripts/changelog_gate.py` too, which checks the release headings in
  `CHANGELOG.md`: the lines outside code fences that start with the
  literal `## `. It fails when one of them is not a SemVer version (an
  unreleased section, for one) or when the versions do not strictly
  decrease from the top. The one exception
  is the first release's date heading, `## v2026.12.07`, which may appear
  once, below every SemVer heading.
- `prose.yml` runs `scripts/prose_gate.py` on every push and pull
  request. It lints the repository's own prose with the tell linter from
  `humanized-prose-review`.
- `check-effect-v4.yml` and `check-purescript-gotchas.yml` run the check
  harnesses under `checks/` when their skill, their check or
  `anchors.json` changes. `checks/effect-v4` compiles the TypeScript examples in `effect-v4` and
  `readable-functional-code` against the pinned versions;
  `checks/purescript-gotchas` compiles one small module set per claim in
  `purescript-gotchas` and compares the compiler's diagnostics with what
  the skill says. Both include code that must fail to compile, and each
  `README.md` lists what the check cannot catch.
- `check-effect-v4-lint.yml` runs `checks/effect-v4-lint`, which lints
  must-fail fixtures with the reference ESLint config in
  `skills/effect-v4/lint/` at pinned versions and requires each fixture
  to report its expected rule. A planted-defect suite shows that
  removing a rule fails the check.
- `check-readable-functional-code-tsdoc.yml` runs
  `checks/readable-functional-code-tsdoc`, which tests the TSDoc gate
  in `readable-functional-code`: must-fail and must-pass cases with exact
  findings, and a planted-defect suite that breaks the gate one way at a
  time.
- `check-decision-core-diagram.yml` runs `checks/decision-core-diagram`,
  which requires the onion drawing in `decision-core-architecture` to
  equal its generator's output byte for byte.
- `skill-drift.yml` runs on the first of each month, or by hand. It asks
  each upstream and registry what has moved since its anchor and keeps
  one open issue labeled `skill-drift` up to date, with a checklist item
  per change. It never edits the repository and runs no model.

To take an update, tick its item in the issue, then ask an agent to "do
the approved skill updates". The agent follows the
[`skill-update`](skills/skill-update/SKILL.md) skill. It ports upstream
changes into a fork one at a time, moves a tool version only after the
check passes, and records each decline with its reason so the item is
not reported again. The same skill covers registering a new skill.

The forks were rewritten rather than patched, so an upstream diff can't
be applied as it stands, and each change is ported by hand. To see what
upstream changed in a fork's original without waiting for the issue,
with the fork's `commit` from `anchors.json` as `<pinned-commit>`:

```bash
git clone https://github.com/obra/superpowers /tmp/superpowers
git -C /tmp/superpowers diff <pinned-commit> HEAD -- skills/<original-name>
```

## Releases

Releases are Semantic Versioning 2.0.0 versions of the whole repository,
tagged `vX.Y.Z`. A major release means a project that uses the skills
must act, for example because a skill was renamed or removed, or a
script's flags or a format a project reads changed. A minor release
means an agent behaves differently, or a skill was added. A patch
release changes nothing an agent or a project does, as with a wording
fix.

Every push to main is a release: its changelog section and its tag go
out together. The coordinator creates an annotated tag on the landing
commit and publishes main and the tag in one atomic push (`git push
--atomic origin main refs/tags/vX.Y.Z`), so both update or neither does.
The install commands above install from main, and the
installer records the main commit current at install time.
[CHANGELOG.md](CHANGELOG.md) lists each release by skill and separates
the changes that make an agent act differently from changes to wording,
records or checks. The first two releases used date tags, `v2026.12.07`
and `v2026.12.11`; the second is also `v1.0.0`.

To hold the skills at one version, vendor them from its tag, with a lock
that records the commit and each file's hash. To upgrade, read the
changelog entries between your version and the new one.

## License

MIT; see `LICENSE`. The forked skills and the vendored humanizer
reference are modified copies of MIT-licensed work. Each one includes the
original notice in its own `NOTICE.md`, and `THIRD_PARTY.md` lists them
all.
