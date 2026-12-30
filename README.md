# Ethan Kent's Agent Skills

A set of agent skills distilled from my personal side projects and
experiments, built on my own time and published under my name with an
MIT license. Each one is a folder with a `SKILL.md`, and some add scripts
or reference files. None depends on a particular model or harness, except
that `tl-coordinator` needs
[tarlatan](https://github.com/Ethan826/tarlatan), a supervisor for coding
agents.

Usefulness varies. Some skills are general habits any coding agent
benefits from; others reflect opinions from specific projects and only
pay off in similar work. Each skill below is labeled:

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
no unrequested pushes) can't be stated only in a skill. Installing the skill
copies its folder; it does not yet change what agents read. To activate
the rules, put the block into the project's always-loaded instruction
file and add the drift check to the project's checks. Ask the agent to
"install and check the agent-baseline block in AGENTS.md", or run the
script yourself from wherever the skill was installed:

```bash
SKILL=path/to/agent-baseline    # the installer prints this path
"$SKILL/scripts/baseline.sh" install AGENTS.md
"$SKILL/scripts/baseline.sh" check AGENTS.md
```

[`agent-baseline`](skills/agent-baseline/SKILL.md) covers where the
check belongs, how to keep a second instruction file in step, and how to
add a block of your own preferences. Many rules in the block name another
skill that explains them. Two rules tell an agent to open a skill,
`retrospective` or `humanized-prose-review`, and say what to do if it is
not installed.

Some skills describe an architecture or a house style instead of a
general habit: `append-only-data-model`, `decision-core-architecture`,
`readable-functional-code` and `purescript-rows-and-newtypes`. They are
for a project that has adopted that approach, or for a request to design
or evaluate it. If you don't want them at all, install by name instead
of with `'*'`.

Install all the skills unless you have a reason not to. Each folder's
scripts are self-contained, but most skills send the agent to another
skill for some step. If that skill is not installed, the agent may have
to work without its details or leave the step out. For example, without
`retrospective`, no second reader checks a branch before
`landing-a-branch` lands it. If you install by name, look through each
skill's folder for the names of other skills, and install the ones you
need.

The linter in `humanized-prose-review` needs Python 3.9 or later.

The forks below replace their superpowers originals. Don't install both
sets in the same place: a fork and its original trigger on the same
situations and give conflicting instructions. The superpowers skill for
writing skills is not forked, and the forks work alongside it:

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
| [`design-brainstorming`](skills/design-brainstorming/SKILL.md) | Situational | Find out what you actually want, then write a design and get your approval before building. |
| [`implementation-planning`](skills/implementation-planning/SKILL.md) | Situational | Turn a design that you approved into small tasks with exact interfaces and tests. |
| [`subagent-plan-execution`](skills/subagent-plan-execution/SKILL.md) | Situational | Run a plan with a fresh agent and a review per task, tracked in a ledger file, so the run can resume after context compaction. |
| [`inline-plan-execution`](skills/inline-plan-execution/SKILL.md) | Situational | Run a plan yourself, with one review of the whole branch at the end. |
| [`landing-a-branch`](skills/landing-a-branch/SKILL.md) | Situational | Check the work, close out the issue, and let you choose: fast-forward the base, open a pull request, or keep the branch. Never pushes without your explicit OK. |
| [`isolated-workspaces`](skills/isolated-workspaces/SKILL.md) | Situational | Set up a git worktree without changing your own uncommitted files. |

### Working rules and records

Original skills for how an agent works in any project, except the two
labeled Niche.

| Skill | Usefulness | What it does |
|---|---|---|
| [`agent-baseline`](skills/agent-baseline/SKILL.md) | Broad | Rules every agent must follow in every session, as a block for the always-loaded instruction file, with a script to install it and check it for drift. |
| [`gate-integrity`](skills/gate-integrity/SKILL.md) | Broad | Make checks trustworthy: gates that are seen to fail, checkers with their own tests, every exemption inventoried, and stated limits. |
| [`pyramid-of-proof`](skills/pyramid-of-proof/SKILL.md) | Broad | Choose the evidence that a claim needs: tests against the real system, a bounded search, a proof, or ordinary tests alone. |
| [`retrospective`](skills/retrospective/SKILL.md) | Broad | Look back after each piece of work, say whether a failure is present, and propose a change to how the work is done. Before a branch lands, a second reader judges the work before reading the agent's own account. |
| [`hosted-ci`](skills/hosted-ci/SKILL.md) | Situational | Move checks to GitHub's hosted runners, split suites, compare timings, and verify that a run counts for landing. |
| [`dependency-intake`](skills/dependency-intake/SKILL.md) | Broad | Decide whether to take on a library, vendored file, agent skill or service, and how; review upgrades. |
| [`decisions-as-issues`](skills/decisions-as-issues/SKILL.md) | Situational | Keep decisions, findings and handoff state in records a reader with no memory of the conversation can trust. |
| [`skill-update`](skills/skill-update/SKILL.md) | Niche | Act on the items that I approved in this repository's skill-drift issue (port upstream changes into forks, bump checked tool versions, upgrade installed skills) and register every new skill in `anchors.json`. Needs this repository's anchor setup. |
| [`tl-coordinator`](skills/tl-coordinator/SKILL.md) | Niche | Run the tarlatan agent supervisor for you from a written delegation, through task review, the review loop and triage. You approve each close and each landing separately. Only for projects that use tarlatan. |

### Data and operations

Original skills for services that store data, including services with more
than one customer.

| Skill | Usefulness | What it does |
|---|---|---|
| [`append-only-data-model`](skills/append-only-data-model/SKILL.md) | Situational | Model mutable entities as immutable facts folded into current state, including erasure, ordering, and overrides for each tenant. |
| [`schema-migrations`](skills/schema-migrations/SKILL.md) | Situational | Write schema changes, lock them and roll them out, with real rollbacks locally and roll-forward in production. |
| [`launch-readiness-audit`](skills/launch-readiness-audit/SKILL.md) | Situational | Audit readiness to launch. Every row states its level of evidence and is checked again in each pass. |
| [`multi-tenant-security-review`](skills/multi-tenant-security-review/SKILL.md) | Situational | Review tenant isolation and authorization for each role, each route and each write. Not a full security audit. |

### Design review

Original skills for work that involves algorithms, interfaces or claims
of correctness. The planning skills above invoke the first two.

| Skill | Usefulness | What it does |
|---|---|---|
| [`compose-published-primitives`](skills/compose-published-primitives/SKILL.md) | Situational | Find the prior art for every part, from algorithms to notation, layout and field practice, and flag anything invented. |
| [`adversarial-procedure-review`](skills/adversarial-procedure-review/SKILL.md) | Situational | Try to break a proposed algorithm, and the claims about it, before approving it. |
| [`public-api-argument-shape`](skills/public-api-argument-shape/SKILL.md) | Situational | Shape public signatures so a wrong call fails to compile, and gate the signatures with an assignability check. The check itself is tested on signatures that are wrong on purpose. |
| [`proof-dossier`](skills/proof-dossier/SKILL.md) | Niche | Get a proof for a claim that needs one: use a prover library's theorem, judge a published proof, or write a proof and machine-check it with its axioms reported and gated. |

### Architecture and languages

These original skills are opinionated. `exact-and-total` sets rules for
exact types, input, errors and totality in any language, and the other
skills that cover those topics point to it for the shared principles.
`decision-core-architecture` includes a generator that draws a project's
layers from a list of them. `effect-v4` includes a reference ESLint
config in `lint/`. To use the config, follow the steps in [its
README](skills/effect-v4/lint/README.md#copying-it-into-a-project).

| Skill | Usefulness | What it does |
|---|---|---|
| [`exact-and-total`](skills/exact-and-total/SKILL.md) | Broad | Write code in any language that parses input once, refuses what is ambiguous or malformed, never coerces or cleans up silently, swallows no errors, and handles every case. Each rule cites a published source or is marked as project policy. Lists compiler and linter settings that enforce the rules, and what those settings miss. |
| [`decision-core-architecture`](skills/decision-core-architecture/SKILL.md) | Niche | Keep a pure core of decisions under a thin facade with no logic in it, and all technology in an outer shell. Language-neutral, but functional in outlook. |
| [`purescript-rows-and-newtypes`](skills/purescript-rows-and-newtypes/SKILL.md) | Niche | Track a PureScript function's dependencies and errors in its type. PureScript only. |
| [`purescript-gotchas`](skills/purescript-gotchas/SKILL.md) | Niche | PureScript compiler and tooling traps that cost a compile cycle to discover, pinned to the versions they were checked against. |
| [`readable-functional-code`](skills/readable-functional-code/SKILL.md) | Niche | Readability rules for functional code, with budgets and naming rules a lint can check. A TypeScript reference adds a TSDoc gate. |
| [`effect-v4`](skills/effect-v4/SKILL.md) | Situational | Write TypeScript with Effect v4: the v3 names that changed, combinators over statements, typed errors, Schema decoding, and services behind Layers that tests substitute. Checked against effect 4.2.1. |

### Writing

| Skill | Usefulness | What it does |
|---|---|---|
| [`humanized-prose-review`](skills/humanized-prose-review/SKILL.md) | Broad | Audit and rewrite prose to remove AI-writing tells, ending with an editorial pass. Includes a tell linter, a loop that brings in new auditors until the text comes back clean or the loop reaches its limit, and optional AI-detector adapters. Builds on the open-source humanizer skill (MIT, credited). Good for READMEs, PR descriptions and docs. |
| [`pandoc-markdown-reflow`](skills/pandoc-markdown-reflow/SKILL.md) | Niche | Reflow Markdown and set curly quotes with pandoc, without damaging front matter, code blocks, tables or HTML comments. |

## Settings the skills read from your project

An agent that follows these skills looks in `AGENTS.md`, or the
project's equivalent instruction file, for the settings described here.
Some skills use more settings, and each of those skills describes its
own. Examples are where to put worktrees (`isolated-workspaces`),
whether to file follow-ups without asking (`decisions-as-issues`), and
how many CI jobs one push may run at once (`hosted-ci`).

**Where specs and plans are kept.** `design-brainstorming`,
`implementation-planning` and the two plan executors use a line like one
of these:

```
Plans: docs/plans/      # specs and plans are committed files in this directory
Plans: issues           # the spec is an issue; the plan is a working file
```

If the line is missing, the agent uses `issues`. The design is then a
comment on the issue, and that comment is the spec. The plan is a
git-ignored working file under `.superpowers/plans/`. Decisions that are
still needed after the branch is gone go in the issue.

**Whether CI costs money.** `landing-a-branch` uses any statement that
CI or deploys are billed or expensive, such as `CI is billed per run`.
With such a statement, the agent does not offer to push along the way.
It commits, says what is unpushed, and waits until you ask for a push or
choose one from the menu at the end. With or without the statement, it
never pushes without your OK.

**Who approves proof work.** `proof-dossier` uses a line like one of
these, which says which approvals a formal proof effort needs:

```
Proof approvals: two                # statements before proving, dossier before adoption
Proof approvals: one (statements)   # only the statements are reviewed, before proving
Proof approvals: one (dossier)      # only the finished dossier is reviewed
Proof approvals: <named reviewer>   # a person, not an agent; gives both approvals in place of you
```

If the line is missing, you give two approvals. Only you can accept a
claim without the proof that it needs, even if the line gives the name
of a reviewer.

## Forks and the originals they replace

Upstream superpowers skills still refer to the original names. When one
says `superpowers:subagent-driven-development`, use the fork that this
table lists for that name. Each fork's description also ends with the name it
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

## Tests of the skills

In the experiments under `tests/`, agents did small tasks, to show how
agents act with a skill. Most experiments compare agents that had the
skill, or its new version, with agents that had an older version or
none. Nearly every experiment has a `README.md` with the setup, the
results and the limits of the results. Only a few skills have been
tested this way. In recent changelog entries, "not shown to change
behavior" marks a change that no experiment has confirmed.

## How this repository stays current

This section is about maintaining the skills. To update the skills that
you installed, see [Releases](#releases).

`anchors.json` records what each skill is anchored to: the upstream
commit a fork was rewritten from, the release a vendored file came from,
the tool versions a skill's claims were checked against, the commit or
folder hash of a third-party skill installed unmodified, or `none` with a
reason. Every skill must have an entry.

GitHub Actions workflows run the gate and the checks:

- `gates.yml` runs these on every push and pull request:
  - `scripts/anchors_gate.py` fails when a skill has no entry in
    `anchors.json`, or when a `NOTICE.md`, a `THIRD_PARTY.md` row or a
    skill's Versions table disagrees with `anchors.json`.
  - `scripts/spelling_gate.py` fails on the British spellings in its word
    list, in the text files git lists (tracked, or untracked and not
    ignored). The `british-spelling` rule of `humanized-prose-review` uses
    the same list, so a prose review in any project flags the same words.
  - `scripts/changelog_gate.py` checks the release headings in
    `CHANGELOG.md`: the lines outside code fences that start with the
    literal `## `. The gate fails when a heading is not a SemVer version
    (an unreleased section, for one) or when the versions do not strictly
    decrease from the top. The one exception is the first release's date
    heading, `## v2026.12.07`, which may appear once, below every SemVer
    heading.
  - The workflow also runs the tests of the scripts under `scripts/`, the
    checker tests of `humanized-prose-review` and `agent-baseline`, and
    the helper tests of the two plan executors. The helper scripts that
    the two executors share must be identical copies.
- `prose.yml` runs `scripts/prose_gate.py` on every push and pull
  request. It lints this file, each `SKILL.md` and the `README.md` of each
  check with the tell linter from `humanized-prose-review`.
- `check-effect-v4.yml` and `check-purescript-gotchas.yml` run the check
  harnesses under `checks/` when there is a change to `anchors.json`, to
  a harness, or to a skill that the harness checks. `checks/effect-v4`
  compiles the TypeScript examples in `effect-v4` and
  `readable-functional-code` against the pinned versions;
  `checks/purescript-gotchas` compiles one small module set per claim in
  `purescript-gotchas` and compares the compiler's diagnostics with what
  the skill says. Both include code that must fail to compile, and each
  `README.md` lists what the check cannot catch.
- `check-effect-v4-lint.yml` runs `checks/effect-v4-lint`, which lints
  must-fail fixtures with the reference ESLint config in
  `skills/effect-v4/lint/` at pinned versions and fails unless ESLint
  reports the expected rule for each fixture. A planted-defect suite
  shows that removing a rule fails the check.
- `check-readable-functional-code-tsdoc.yml` runs
  `checks/readable-functional-code-tsdoc`, which tests the TSDoc gate
  in `readable-functional-code`: must-fail and must-pass cases with exact
  findings, and a planted-defect suite that breaks the gate one way at a
  time.
- `check-decision-core-diagram.yml` runs `checks/decision-core-diagram`,
  which requires the onion drawing in `decision-core-architecture` to
  equal its generator's output byte for byte.
- `skill-drift.yml` runs on the first of each month, or by hand. It asks
  each upstream and registry what has changed since the versions in
  `anchors.json`. If anything has, it opens or updates one issue labeled
  `skill-drift`, with a checklist item per change, and it closes the issue
  when nothing is left. It never edits the repository or runs a model.

To take an update, I tick its item in the issue, then ask an agent to
"do the approved skill updates". The agent follows the
[`skill-update`](skills/skill-update/SKILL.md) skill. The agent ports
upstream changes into a fork one at a time, moves a tool version only
after the check passes, and records each decline with its reason. The
workflow then leaves a declined update out until upstream changes again,
and a declined new skill out until someone removes the decline. The same
skill covers registering a new skill.

The forks were rewritten rather than patched, so an upstream diff can't
be applied as it stands, and the agent rewrites each change to fit. To
see what upstream changed in a fork's original without waiting for the
issue, with the fork's `commit` from `anchors.json` as
`<pinned-commit>`:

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

Every push to main is a release. My agent tags the commit once the
workflows have passed on it, so for a while the newest version in the
changelog may have no tag. The install commands above install from main.
To install a tagged version, name the tag:

```bash
npx skills add 'Ethan826/skills#v7.0.0' --skill agent-baseline
```

When you install into a project, the installer writes `skills-lock.json`,
which records the commit, the tag if you named one, and a hash of each
skill.

[CHANGELOG.md](CHANGELOG.md) lists each release by skill and separates
the changes that make an agent act differently from changes to wording,
records or checks. The first two releases used date tags, `v2026.12.07`
and `v2026.12.11`; the second is also `v1.0.0`.

To upgrade, read the changelog entries between your version and the new
one. Then run your install command again, with the new tag if you
installed a tag. With `--skill '*'`, the command also adds the skills
that are new. If you install by name, add the names of the new skills
that you want. For a skill that the changelog says was renamed or
removed, run `npx skills remove <name>`, with `-g` if you installed it
with `-g`.

Then run `baseline.sh check` on each instruction file that has the
`agent-baseline` block. If the block is out of date, the check fails and
prints the command that updates it. If you also keep a block of your own
preferences, compare your copy with the new `personal.example.md`, and
check that block too, as
[`agent-baseline`](skills/agent-baseline/SKILL.md) describes.

## License

MIT; see `LICENSE`. The forked skills and the vendored humanizer
reference are modified copies of MIT-licensed work. Each one includes the
original notice in its own `NOTICE.md`, and `THIRD_PARTY.md` lists them
all.
