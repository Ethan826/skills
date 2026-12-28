# Changelog

Each release is a Semantic Versioning 2.0.0 version of the whole
repository, tagged `vX.Y.Z`. The number to raise:

- Major: a project that uses the skills must act. A skill is renamed or
  removed, or one of these changes: a settings line the skills read from
  AGENTS.md, the agent-baseline block version, a script's flags or exit
  codes, a format another skill or a project reads.
- Minor: an agent behaves differently, or a skill is added.
- Patch: neither an agent nor a project does anything differently, as
  with a wording fix.

Every push to main is a release, and its section here goes out with its
tag, so main has no unreleased section. Entries are grouped by skill.
Under "Behavior changes" are the changes that make an agent following the
skill act differently. Under "Other changes" are changes to wording,
records or checks only.

## v7.0.0

### agent-baseline

Behavior changes:

- The shared block is now v6. An agent must report what let a mistake
  through and where else it occurs, and name the test, script, or gate
  that will prevent it from recurring. In the
  [false-claim scenario](tests/agent-baseline/false-claim/README.md), 12 of
  12 agents named a mechanism that would stop the mistake, and made or
  proposed the change, up from 0 of 12 with v5. Their block had this
  wording and not yet the bullet described below. Every agent in the typo
  control fixed only the typo. The coordinator who wrote the wording also
  graded the answers, and knew the version of the v6 answers. Claude
  Code's auto memory was on for the v5 runs and off for the v6 runs.
- Reinstall the shared block in every project that uses it. Set
  `SKILL` to the installed agent-baseline skill directory. Then run
  `"$SKILL/scripts/baseline.sh" install AGENTS.md` in the project.
- A new bullet in the block: an agent that finds a mistake of its own, in
  the session or in a step that its log records, opens the retrospective
  skill before it commits. In the
  [own-mistake scenario](tests/agent-baseline/own-mistake/README.md), the
  log recorded a mistake, and 8 of 8 agents opened the skill before a
  commit and held the commit, up from 2 of 8 without the bullet. The
  skill's wording also changed between the two sets of runs. The
  coordinator graded the answers and knew which agents had the bullet.
  Both typo runs with the bullet had to pass, and one failed: the agent
  reported two small faults of its own, where at most one sentence was
  allowed, saying that there was nothing to report.
- The personal block moves to v2 and asks for American punctuation: a
  serial comma, and commas and periods inside closing quotation marks. If
  a project has the personal block, reinstall it there, or drop the item.
  In the [punctuation scenario](tests/agent-baseline/punctuation/README.md),
  6 of 6 runs with the item had every serial comma, up from 1 of 6
  without it. The runs do not show an effect on quotation marks.

### retrospective

Behavior changes:

- A new skill. After each piece of work, the agent says whether a failure
  is present and proposes a change to how the work is done. Before a
  branch lands, a second reader, a fresh agent, judges the work before it
  sees the agent's own account. In the
  [second-reader test](tests/retrospective/second-reader/README.md), the
  reader found 5 of 5 known failures and called none of 7 clean cases a
  failure. Every clean case was a one-line edit, and every one still got a
  lesson. One model did all the reading, and the coordinator, who
  graded it, knew the answers.

### landing-a-branch

Behavior changes:

- Step 4 has a new item: before the menu, have a second reader read the
  branch. Without the retrospective skill or a reader, say so above the
  menu (not shown to change behavior).

### tl-coordinator

Behavior changes:

- Before `session open`, settle who runs each required test. If nobody in
  the session can run one, ask the owner and leave the session unopened.
  In the [unrunnable-test scenario](tests/tl-coordinator/unrunnable-test/README.md),
  4 of 4 coordinators stopped and asked, up from 1 of 4 without the rule.
  The coordinator who wrote the rule graded the answers and knew which
  agents had it. Those agents also had one more bullet in the shared
  block.
- Run every gate of `tl check` in a scratch clone on text that the
  implementer must copy word for word, and on files that it must not
  edit, before committing the task (not shown to change behavior).

### skill-update

Behavior changes:

- Test what agents do with the old and new rules and record the runs.
  The skill description now calls for this skill when editing an
  existing skill's instructions (not shown to change behavior).
- After editing a brief or a rule, and before a paid run, follow the
  whole text with one borderline case (not shown to change behavior).

### gate-integrity

Behavior changes:

- Compare versions on one machine because a ceiling on operation count
  misses slower operations at the same count
  (not shown to change behavior).
- When reviewing a split suite, check that each listed case ran in
  exactly one part and that a separate job guards the list. If the job
  pins a count, state what it misses (not shown to change behavior).

### hosted-ci

Behavior changes:

- Check every dependency's result in the final job, including that of
  the job that guards the list of cases (not shown to change behavior).
- Before you skip the suite because an earlier push of the same commit
  ran it, look up that push's `head_branch` in the repository, both as a
  branch and as a tag. Run the full suite if the branch is missing, a
  tag shares the name, or either lookup fails. Test tag pushes, deleted branches, and names shared by
  a branch and a tag (not shown to change behavior).
- Do not count such a skip as less checking: the commit already passed
  the full suite (not shown to change behavior).

### humanized-prose-review

Behavior changes:

- A new entry in the observed-tells register, O56, covers punctuation of
  another variety of English. Two new linter rules, `quote-punctuation`
  and `serial-comma`, report it as notes and never block (not shown to
  change behavior).

## v6.1.0

### gate-integrity

Behavior changes:

- Pin operation ceilings where work can be counted. Judge time budgets
  only in CI or on an unloaded machine, and use one coarse hang alarm
  per job. Compare versions on the same machine for speed and report
  the size of slowdown the check has caught.
- Land annotations with the gates that read them and schedule checking
  harnesses beside the code they govern. Name any function an oracle
  must share with the code under test and add cases that bypass it in
  the oracle. Keep the approved definition beside an optimization and
  prove or test equality.
- Compare complete checker findings for every must-fail fixture and the
  complete named assertion failure in a mutant run. Remove only
  documented parts shown to vary across runs of the same code.
- Force setup to fail when testing scripts that delete directories.
  Confirm that files outside the script's own directory survive.
- Require one runner-reported result per listed case in a split suite.
  Guard the case list in a separate job and require success from that
  job and every expected part. Fail on skips, cancellations, load
  failures and counts below the floor.

### hosted-ci

Behavior changes:

- Check what a GitHub Actions run actually tested before using it to
  land a branch. Step 1 of `landing-a-branch` links to the evidence rules.
- Compare versions on one runner, balance split jobs by measured time,
  and cap the jobs that can run together across workflows from one push.
- Skip a repeat of a hosted suite on the default branch only after the
  same commit passed the full suite in an earlier run of the same workflow.

## v6.0.0

### agent-baseline

Behavior changes:

- The shared block moves to v5 and requires humanized-prose-review before
  prose is shared, committed or pasted into a task. A commit message
  requires only `tell_lint.py --plain` on the message itself. Label prose
  unreviewed if the skill is unavailable.
- This is a major release because every project that uses the block must
  reinstall it. Set `SKILL` to the installed agent-baseline skill directory.
  Then run `"$SKILL/scripts/baseline.sh" install AGENTS.md` in the project.

### dispatching-agents and tl-coordinator

Behavior changes:

- Review prose supplied for an implementer to copy before putting it in
  a brief or task. Ask agents writing prose to use humanized-prose-review
  and return the audit record and linter summary. Rerun the linter on
  delegated prose before accepting it.

### humanized-prose-review

Behavior changes:

- The observed-tells register adds six checks for reviewers and expands
  the check for figurative uses of "hold."

## v5.1.0

### readable-functional-code

Behavior changes:

- Rule 4 covers a conditional on `undefined` or `null` in TypeScript. Use
  the corresponding Effect function, such as `Result.all` or
  `Result.fromOption`. Absence in a project's own data is an `Option`, never
  `undefined`. A nullish guard at a boundary is allowed. Code that cannot
  depend on Effect holds a small version with the same name and behavior,
  tested against Effect's.
- Rule 2 asks for a reduction before a name. Use the standard function
  when its signature and behavior match. Replace a forwarding lambda only
  when the function is unary and independent of `this`. Share repeated
  logic and stop when the reduction makes type inference worse.
- TypeScript runs a value through `pipe`. A call made directly on the result
  of another call is a finding except where Effect's signature requires
  two calls. Use `pipe` or the data-first form with dual functions.
- A comment is written for a named reader. It explains terms where they are
  first needed, says exactly what a rule accepts and refuses, shows a value
  before a term, and links to sources for facts from outside the code.
- TSDoc on an export gives the reason for a rule. Omit citations of
  internal rulings or findings and references to tasks. This reverses the
  earlier rule that asked the writer to name the design rule.

Other changes:

- The `effect-v4` check compiles four more examples from typescript.md.

## v5.0.0

### effect-v4

Behavior changes:

- Projects that re-vendor the lint bundle will get new errors for empty
  string values, empty array expressions and bare identity seeds in
  recognized folds. Fix those errors in the same change by using
  `String.empty`, `Arr.empty()`, the appropriate reducer or a named
  seed. Keep `testFiles` restricted to test code so production tools
  receive the identity rules.
- The typed lint rule `rigor/no-string-concatenation` reports `+` and
  `+=` outside test files when either operand is string-like. Replace
  string joins with `String.ReducerConcat.combineAll` or a template
  literal with text and string expressions. Convert numeric values
  explicitly before joining them.

Other changes:

- The lint check expects 97 must-fail fixtures (194 reports and four
  notices), 25 clean controls and 171 passing mutation cases, and
  compiles the identity replacements with Effect 4.2.1.

## v4.1.0

### gate-integrity

Behavior changes:

- Section 6 requires evidence that a test added or changed to guard a
  behavior exercises the production implementation it claims to guard.
  Agents must run a targeted mutant for tests added or changed after
  the code, including every test affected by a shared helper, fixture
  or setup change, and record the assertion failure. Tests that use an
  alternate entry must state their scope and can guard only that path.
  Gate-integrity owns this review convention because a general gate
  cannot determine which production entry a test reaches.

### test-first

Behavior changes:

- "Tests Written After the Code" points to gate-integrity's new
  obligations, which also specify when a watched RED failure establishes
  production-path evidence.

## v4.0.0

### effect-v4

Behavior changes:

- Projects that vendor the lint bundle must update it and run the
  recursion audit on every project check. The new severity-2
  `rigor/no-unbounded-recursion` rule fails resolved same-module callable
  cycles in the supported grammar, including tail calls and potential
  callback invocations. Replace recursion with a stack-safe combinator.
- To keep a recursive component, the owner must review a proof of a
  fixed activation bound from 1 to 64, including the initial and
  base-case activations. Each member needs the matching
  `@recursionBound` tag, and the owner-controlled external manifest needs
  a `boundedRecursions` record pinning source and proof dependency hashes,
  members and edges. Mirror the records in the config and run
  `recursion.audit.js` as documented in the lint README. The audit is
  mandatory even with an empty manifest. Review its limit sites and
  establish termination separately.
- The loop diagnostics direct users to combinators. The reference config
  forbids loop statements outside configured test files.

Other changes:

- The lint check covers 96 recursion projects in each of three parser
  modes, four environment and configuration probes, 172 CLI rule runs,
  36 command and layout cases, 113 admission twins and two activation
  checks, in addition to the original fixtures and controls. Its
  mutation suite expects 103 passing cases.
- The audit's independent parse sets `disallowAutomaticSingleRunInference: true`
  and temporarily sets `TSESTREE_SINGLE_RUN=false`, restoring its original
  value or absence after each synchronous call. ESLint lints with the
  consumer's effective configuration and environment. The audit and both
  CLI modes agree across environments, except for the text of fatal
  `Parsing error:` messages with a null rule ID that typescript-eslint can
  word differently. The CLI check compares the reviewed diagnostics and
  all result fields across single-run and watch modes.
- Four runtime claims exercise `Array.unfold`, `Array.reduce`,
  `Array.reduceRight` and `Iterable.unfold` on 100,000-element inputs with
  nonreentrant callbacks. The effect-v4 check now expects 18 runtime
  claims and 57 passing mutation cases.

### exact-and-total

Behavior changes:

- Rule 5 requires a call-stack depth bounded independently of input
  size. Review establishes progress and stack depth, including the
  limit sites identified by the TypeScript recursion audit.

### readable-functional-code

Behavior changes:

- Rule 10 directs TypeScript code to stack-safe combinators or
  owner-approved fixed recursion bounds. The TypeScript house style
  requires the external approval manifest and audit for admission.

### Repository checks

Other changes:

- The Bun pin moves to 1.5.0.

## v3.0.0

### agent-baseline

Behavior changes:

- When a check, review or the user finds a defect, agents must identify
  which rule, skill or gate should have caught it, ask why it got
  through, report the cause and fix it along with the defect.
  The baseline block moves from v3 to v4. Every project that uses the
  block must reinstall it and check for drift.

## v2.7.0

### effect-v4

Behavior changes:

- A bare identity value is a magic constant: `""`, `[]`, `{}`, `0` at the
  start of a sum, `1` at the start of a product, and `true` or `false` at
  the start of an all or an any. The new section "Identity values have
  names" takes each from the module that names it (`String.empty`,
  `Arr.empty()`, `Record.empty()`) or from a `Reducer`. It writes a
  concatenation as `String.ReducerConcat.combineAll`, an optional piece as
  `Arr.getSomes` folded the same way, and a piece a flag decides with
  `Boolean.match`, never `flag ? "*" : ""`. A fourth-out review found the
  bare forms in a writer that followed every other rule here.

Other changes:

- The section has one compiled example, so the check counts 13 blocks, the
  preludes after it are renumbered, and the check's own tests expect the new
  count and plant their orphan prelude at 14.

### readable-functional-code

Behavior changes:

- Rule 5 now names identities too: `mempty` and a fold, never a bare `""`
  or a fold from a bare start, with `guard` in PureScript and `bool` in
  Haskell for a piece a flag decides. A 0, 1 or 2 that is a count, an index
  or a bound stays bare. In TypeScript without Effect, each identity is
  named once, beside its operation.

## v2.6.0

### effect-v4

Behavior changes:

- A pure operation named `push`, such as a persistent stack's, is
  allowed. The reference lint config banned every call of a method named
  `push`, whatever the receiver, so a stack whose `push` returns a new
  stack could not use the idiomatic name. Array mutation is now judged by
  the receiver's type, through `functional/immutable-data`, which already
  flagged `push` on an array.
- `functional/immutable-data` uses `ignoreClasses: "fieldsOnly"` in place
  of `true`: a class may assign its own fields, but a mutating array call
  inside a class is now flagged, which the name ban used to catch.

Other changes:

- The lint config's blind spots name the mutable tuple type, which the
  rule does not treat as an array.
- The lint check has a clean fixture for a pure `push` and a must-fail
  fixture for `push` inside a class, and plants two defects: `push`
  banned by name again, and classes ignored again.

## v2.5.0

### effect-v4

Behavior changes:

- Core code may call `Object.freeze`. The reference lint config banned
  every native `Object` function in core layers and pointed to the Record
  and Struct modules, but effect 4.2.1 has nothing that freezes a value.
  The other native `Object` functions are still banned.

Other changes:

- The lint check has a clean fixture for `Object.freeze`, requires a
  report for `Object.assign`, and plants two defects: the exception
  removed, and a second function allowed.

## v2.4.0

### effect-v4

Behavior changes:

- A closed vocabulary is defined as a `Schema.Enum`, and its type, member
  names, record keys, defaults, order and text form derive from that
  schema. The skill used to define a plain `as const` record and derive
  the schema from it with `Schema.Literals(Record.values(...))`, which
  made plain data the definition and lost the members' order from the
  type (issue 13).
- An order on a vocabulary is exported as an `Order`, built from the
  schema's own member order, instead of numeric ranks for callers to
  compare.
- The reference lint config bans `Schema.Literals(Record.values(...))`. A
  project that copies the new config has to convert its vocabularies
  first.

Other changes:

- The checks compile and run the new example, lint it, and reject the old
  form with and without import aliases.

### decision-core-architecture

Other changes:

- "Define each closed vocabulary once" asks for a definition with named
  members in whatever form the language gives a closed union, and lists
  orders among the things that derive from it.

## v2.3.0

### compose-published-primitives

Behavior changes:

- Prior art now covers more than algorithms. It includes how a notation
  is drawn, how a page is set, what a file format requires and how a
  field already does its work. The skill said a system's surface "may be
  original"; now it may be only where no established form governs it, and
  each visible choice in such a form needs a source.
- The source has to be looked at and measured. A description, or a text
  search of scanned pictures, does not count, and a claim that no example
  exists has to list the pages viewed.
- Labeling a part "invented" or "no published source" gives no permission
  to build it. Approval of something visible is asked for with the
  original beside the proposal.
- Tests of a form compare with the original. Comparing with the program's
  own earlier output shows only consistency.

Other changes:

- A second worked example, of a program that drew sentence diagrams at an
  angle chosen for its arithmetic.

### design-brainstorming

Behavior changes:

- "Standard parts first" and the Provenance part also apply when the
  result belongs to an established form. Real examples are opened before
  anything is proposed, and shown beside every sketch.

### implementation-planning

Behavior changes:

- The plan's Provenance section has a line for each choice an established
  form governs, and a task that changes something visible names the
  original it must match.

## v2.2.0

### tl-coordinator

Behavior changes:

- Loop step 6 follows tarlatan 0.3.11, where `correct --findings` refuses
  any file not in the findings draft's shape with
  `FindingsFileMalformed`. A new section, "The findings file", gives the
  shape: copy the draft (or the kept `incomplete-findings.md`), keep
  `# Findings` and each finding's heading unchanged, delete a whole
  section to leave a finding out, and put notes in one `## Owner's notes`
  section, first or last. It lists what is refused and says a refusal
  expires an armed waiver. Before, the skill said any Markdown file
  holding the findings block was accepted. A stopped review's kept file
  is corrected from only in that shape.
- From tarlatan 0.3.10, a reviewer's reply with two or more fenced
  `json` blocks ends `Unclassified` and records no findings. The skill
  now says such a review, or task review, is not a pass and is rerun.
  Before, its pass rule would have read it as clean.

Other changes:

- `anchors.json`: the `tl-coordinator` reason names tarlatan v0.3.11
  (tag at `d71294c`) for the findings file and the malformed reply, and
  commit `efbcd4f` for the rest.

### Repository gates and checks

Other changes:

- The prose and spelling gates also scan untracked files that git does
  not ignore, so a file not yet added is checked. They read paths with
  `git ls-files -z --cached --others --exclude-standard` and count each
  path once, so a name git would quote, or an unmerged path, is read
  right. `.gitignore` lists `tests/behavior/`, the untracked
  behavior-pilot harness, so it stays out of both gates. Their tests
  cover untracked, ignored, tracked-and-ignored, quoted and unmerged
  paths.
- The changelog gate's tests add `## v2026.12.200` as a date heading, and
  the two-defect CLI test's passing twin now differs only at the two
  defects.
- `checks/purescript-gotchas/run.sh` makes its temporary directory under
  `$TMPDIR`. A new unit test checks that every `mktemp -d` in a tracked
  shell script under `skills/` and `checks/` passes a template under
  `${TMPDIR:-/tmp}`.

### proof-dossier

Other changes:

- `check-axioms.sh` makes its temporary directory under `$TMPDIR`. On
  macOS a bare `mktemp -d` ignores `TMPDIR`, which a sandbox can refuse.
- `check-axioms.sh` removes only the project's own
  `.lake/build` before it builds, instead of running a bare `lake clean`
  that also deleted every dependency's build. When the root lakefile
  mentions `buildDir`, it fails and removes nothing. It also refuses
  symbolic links: it fails before it deletes or searches anything when
  `.lake` in the project root is one or when any exists under the project
  root outside `.lake/`. Its arguments are
  unchanged. `test-clean.sh` tests this on fixture projects; it needs
  Lean, so it is not in CI.
- `check-axioms.sh` no longer scans the build log for "declaration uses
  sorry", since the log also holds dependencies' warnings about
  declarations no reported theorem uses. A `sorry` now fails the gate
  through the search of the project's own sources, or through `sorryAx`
  anywhere in the regenerated axioms report, even when the committed
  report holds it too. The source search is now one recursive `grep`
  over every `.lean` file under the project root outside `.lake/`, with
  no list of paths, so it also covers the top-level module
  `<source-dir>.lean` and the root package's other default targets,
  which the gate builds, and no number of sources overflows its
  arguments. `SKILL.md` says a `sorry` in a dependency is caught through
  the report, and also by the source search when the dependency lies
  under the project root outside `.lake/`. `test-clean.sh` covers each of
  these cases.

### agent-baseline

Other changes:

- `SKILL.md` says to run `baseline.sh` directly or with `bash`, never
  with `sh`, since it uses bash syntax.

## v2.1.0

### New skill: exact-and-total

Behavior changes:

- A new skill, `exact-and-total`, tagged Broad. It asks for exact types,
  no implicit coercion, no silent cleanup, no swallowed errors, no
  unhandled cases, no divergence in the core and no partial functions,
  with input parsed once and refused when ambiguous or malformed. Each
  rule quotes its published sources, or says it is this project's
  policy where they do not require it; `references/sources.md` cites
  the sources in full. A table gives the compiler and lint settings for TypeScript,
  Python, Haskell, PureScript and Rust, with what each misses, and a
  list of checks no setting makes. It records the points where its
  sources disagree and the position it takes on each.

Other changes:

- effect-v4, purescript-rows-and-newtypes, decision-core-architecture,
  gate-integrity and readable-functional-code each point to the new
  skill for the shared principles. Their own rules are unchanged.
- `anchors.json` registers the new skill as an original skill that
  states no tool versions.

## v2.0.0

### effect-v4

Behavior changes:

- The reference lint config, `lint/eslint.rules.js`, sets
  `linterOptions.noInlineConfig` on its `.ts` files, in source and tests.
  An inline ESLint directive (`/* eslint-disable */`,
  `eslint-disable-line`, `eslint-disable-next-line`,
  `/* eslint rule: off */`) now has no effect, and ESLint reports a notice
  on its line instead.
  Before, one `/* eslint-disable */` comment could hide every error in its
  file.
- The same config sets `@typescript-eslint/ban-ts-comment` so that
  `@ts-expect-error`, `@ts-ignore` and `@ts-nocheck` are lint errors
  whatever their description, in source and tests. Before, the
  `strictTypeChecked` default allowed `@ts-expect-error` with a
  description of 10 characters or more.
- A project that copies the config must act, which makes this a major
  release: remove its inline ESLint directives and its `@ts-expect-error`,
  `@ts-ignore` and `@ts-nocheck` comments, and fix the lint and type
  errors they hid. The notice is a warning, so run ESLint with
  `--max-warnings 0` for a leftover directive to fail the run.

Other changes:

- `checks/effect-v4-lint` has a must-fail fixture for each directive form
  and each `@ts-` form. Test files hold a directive, `@ts-nocheck` and a
  described `@ts-expect-error`. A clean control holds directive text in
  strings. Every expected report must be at severity 2. `expected.json`
  gives each expected notice as its fixture, its line and its whole
  message; each must match exactly one message. Any other message with no
  rule id fails the check, and a parse error always fails, even when an
  expectation names its line and text.

## v1.1.0

### effect-v4 and readable-functional-code

Behavior changes:

- effect-v4 triggers only in a project whose effect dependency is
  version 4, and says it is not for a project on effect 3. Before, its
  "when an Effect API name comes from memory" trigger could load it in
  an Effect 3 project and bring v4 names into v3 code.
  readable-functional-code points to effect-v4 only for projects on
  effect 4.

### Releases

Other changes:

- Releases are Semantic Versioning 2.0.0 versions of the whole
  repository. `scripts/changelog_gate.py`, run by `gates.yml`, checks
  the release headings in this file: the lines outside code fences that
  start with the literal `## `. It fails when one of them is not a
  version (an unreleased section, for one) or when the versions are out
  of order. The one exception is the first release's date heading,
  `## v2026.12.07`, which may appear once, below every version.

## v1.0.0

Also tagged `v2026.12.11`, the last date tag.

Released directly from main, with no pull request. It follows an audit
that read all the skills together and listed every rule two skills
stated differently; each change below settles one of those, with the
owner's ruling where a side had to be chosen.

### New skill: tl-coordinator

- Runs the tarlatan agent supervisor for its owner from a written
  delegation: task review and rulings, the implement, check, review and
  correct loop, triage, drift, and a close and a landing that each need
  their own OK. Niche: only for projects that use tarlatan. Its command
  and refusal names were checked by hand against tarlatan at efbcd4f,
  and by the coordinator that runs tarlatan today. It points first to
  tarlatan's coordinator guide, `docs/coordinating.md`.

### Plan executors (subagent-plan-execution, inline-plan-execution)

Behavior changes:

- Both stop for any push. Before, only a push to a shared branch
  stopped them.
- The implementer brief requires test-first, test step first, with no
  "if the task says to".
- Fix rounds and the final fix wave run the covering tests only. This is
  stated as the one exception to the whole-suite rule, with where the
  next whole-suite run happens.
- A "Not ready" final review goes through the single fix pass like any
  other; findings still open lead the final message.
- After three failed fixes, inline-plan-execution stops trying: it
  records the defect as unresolved in a ruling and continues
  with the tasks that do not depend on it.
- The `git status --short` snapshot is kept outside the repository, so
  it survives the workspace that landing-a-branch later needs it from.
  Its path goes in the ledger as `Snapshot: <path>`.
- One escape-hatch grep, identical in both executors and in
  requesting-review's reviewer template. The human who owns the work
  decides on every hit; reviewers list hits and do not judge them. The
  pattern now catches a non-null assertion under macOS and other POSIX
  greps, which it did not before.
- subagent-plan-execution passes the plan's Review Focus (and Provenance)
  to its task and final reviewers, rules on every "Declined to judge"
  line, and says what to do when requesting-review is not installed.

Other changes:

- Every ruling format includes its cost if wrong. The workspace is
  deleted once fixes are committed, not "merged".

### requesting-review

Behavior changes:

- Covers whole-branch reviews only: the final review of a plan execution
  and any review requested outside one. Per-task reviews belong to
  subagent-plan-execution's own template.
- The reviewer template has optional slots for Review Focus, the spec
  path and the ledger.

### landing-a-branch

Behavior changes:

- Open findings from a "Not ready" final review are shown above the
  menu.
- Unresolved escape-hatch hits and deferred minor findings are recorded
  in the issue, or in a local draft when posting is not authorized.
- Updating a related issue is a remote write and needs authorization.
- The plan file under Options 2 and 3 is deleted after the merge by the
  owner or at the start of the next session.

### verify-before-claiming and dispatching-agents

Behavior changes:

- An agent's recorded check run on the tree being accepted (command,
  exit status, output) is the evidence and is not repeated. A bare
  "success" is not a recorded run. Briefs ask for those three things.
  The prose-lint rerun stays, as a deliberate exception.
- A regression test is proved with a mutant in an isolated copy, as
  test-first describes, and is not reported as red-green.
- dispatching-agents reserves the most capable model for a review
  before merge, and its cost statement includes tokens and
  the threshold for waiting for a yes.

Other changes:

- dispatching-agents names the tell linter by its skill and says what to
  do when humanized-prose-review is not installed.

### root-cause-debugging, design-brainstorming, implementation-planning, decisions-as-issues, launch-readiness-audit

Behavior changes:

- Every instruction to post on or edit an issue says it is a remote
  write: post if authorized, otherwise draft locally and ask once.
- root-cause-debugging's stop after three failed fixes does not add a
  stop inside a plan executor; each executor's own rule applies.
- implementation-planning no longer marks one executor as recommended,
  and sends tightly coupled plans to execution by hand or back to
  design.
- design-brainstorming names the most capable model for its builder
  check.

Other changes:

- decisions-as-issues' "never delete the ledger" means the survey
  ledger. launch-readiness-audit says its tiers are launch stages, which
  differ from decisions-as-issues' ship-order tiers.

### dependency-intake, skill-update and agent-baseline

Behavior changes:

- A skill can be installed project-local or for a user account. The
  three skills now say which agents each reaches: other contributors'
  agents and agents launched with project-only settings see only
  project-local skills and the project's instruction file.
- A heavily adapted fork stops tracking upstream automatically; upstream
  changes are reviewed by hand and ported one at a time if followed.
- agent-baseline has a section on putting the block in a project file or
  a user file, and requires each bullet to stand on its own without the
  skill it names.

### effect-v4, readable-functional-code, decision-core-architecture, gate-integrity

Behavior changes:

- decision-core-architecture: Runtime and Program report facts and the
  core decides; outside tokens are spelled in Format alone; errors are
  placed by the layer that knows why they happened; a core import
  allowlist and five review questions.
- effect-v4: keep IO and third-party throws at the boundary, with a new
  compiled block 12. An agent never adds an allowlist entry; the owner
  does.
- readable-functional-code: a lint rule that is wrong for a case is
  raised so the owner changes it.
- gate-integrity: decide by a gate's exit status, never a line of its
  output.

Other changes:

- effect-v4 says its named-number rule (0 and 1) is stricter than
  readable-functional-code's (0, 1 and 2), and fixes a section name it
  cites.

### append-only-data-model, schema-migrations, public-api-argument-shape

Behavior changes:

- append-only-data-model: the owner adds allowlist entries, and the
  directories outside the scan are listed as exemptions.
- schema-migrations: a view is rebuilt in the same migration.
- public-api-argument-shape: in a decision-core project, that skill's
  facade rule governs absence at the facade.

### humanized-prose-review

Other changes:

- The auditor briefs include the denial rule. The section on turning
  observed tells into rules says it applies in the source repository.

### Records

- README: eight workflows, what gates.yml runs, both executors' file
  dependency on requesting-review, the other settings three skills read,
  and a row for tl-coordinator.
- `anchors.json` registers tl-coordinator.

## v2026.12.07

Pull requests 6 to 9.

### humanized-prose-review

Behavior changes:

- The review loop has four review sizes (S, M, L, XL), chosen from the
  word count, who will read the text, whether it is public, and the
  user's stated appetite. `clean_loop.py plan` prints the size, the round
  cap, the sections for XL and a rough token cost, which the reviewer
  states before dispatching any auditor. Size S has no loop.
- At sizes L and XL every round needs a targeted auditor, who checks the
  tell families in `scripts/review_families.json` (R25, A1, A5,
  antecedents, hidden actors) for every instance. At XL the general
  audit is split by section, and `record` refuses a round that leaves
  lines unread.
- CLEAN also fails when one weak tell pattern passes 3 per 1,000 words.
  A cap above a size's default needs the owner's approval.
- `good-patterns.md` is rebuilt from published style authorities. It has
  52 habits with source lines and confidence labels ("verified", "title
  verified", "known"). It gives conventions for six kinds of document,
  from commit messages to design docs, and an index from each tell to
  the habits that replace it. Habits with no published source are in a
  last section and are not grounds on their own for flagging a draft.
- The vendored Humanizer reference follows upstream through commit
  3e5f816: informal text is left alone unless two unrelated tells
  appear, "the part" is a §4 tell, and a restating "Overall" closer is a
  §2 tell. The rule against adding facts is kept.
- New lint rules: `shall-requirement`, `heavy-connective-opener`,
  `inanimate-agent` and the rules for researched tells R23 to R27. The
  participial-clause rule no longer fires on noun lists and no longer
  skips a run of clauses.

Other changes:

- The researched-tells catalog adds entries from a December 2026 survey,
  checked against their sources by an independent reader. The
  additional-tells catalog notes where published style guides recommend
  a practice close to a Humanizer pattern.

### dispatching-agents

Behavior changes:

- A brief cites only files inside the agent's worktree, copying or
  pasting anything else. An agent that tries git behavior runs
  `git -C <scratch path>` and checks the repository first. A scoped
  review lists every open ruling as well as its findings.

### effect-v4 and readable-functional-code

Behavior changes:

- Checked against effect and @effect/vitest 4.2.1. A new list, "Names
  that changed from 4.1.4 to 4.2.1", covers each rename or change of
  meaning, and the check compiles or runs every row.
- The TSDoc gate runs on TypeScript 7.0.2 through
  `typescript/unstable/ast`. A project that copies the gate needs
  TypeScript 7.0; TypeScript 7.1 renames those paths.

Other changes:

- The reference ESLint setup runs on eslint 10.16.0, typescript-eslint
  8.74.0 and eslint-plugin-functional 10.0.1, under TypeScript 6.0.3,
  the newest version typescript-eslint supports.

### purescript-gotchas

Other changes:

- Checked against registry package set 85.5.0 and spago 1.0.6. No
  anchored package changed version.

### Other skills

Other changes:

- Wording fixes for tells the new lint rules found, in gate-integrity,
  compose-published-primitives, public-api-argument-shape,
  readable-functional-code and subagent-plan-execution.

### Records

- `anchors.json` records installed humanizer a32f244,
  property-based-testing 123037e and writing-skills 22f0b46 (superpowers
  v7.0.2).
