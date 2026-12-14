# Task: maintenance (tl-coordinator for tarlatan 0.3.11, gates, small fixes)

Tranche `maintenance`, 2026-12-13. Coordinator: the skills-repo session.

## Task

Six small changes the owner approved on 2026-12-13, bundled into one
release:

1. `tl-coordinator` follows tarlatan 0.3.10 and 0.3.11.
2. The prose and spelling gates also scan files that are not yet in the
   git index.
3. Two test gaps in the changelog gate's tests, from the semver-gate
   session.
4. `proof-dossier/check-axioms.sh` makes its temporary directory under
   `$TMPDIR`.
5. `agent-baseline` says to run `baseline.sh` directly or with bash.
6. `proof-dossier/check-axioms.sh`'s clean rebuild leaves Lake
   dependencies' builds alone (added by the owner, 2026-12-13, at the
   heald session's request).

Facts checked at `20813d2`:

- The implementer cannot read tarlatan's files (they are outside the
  worktree). The tarlatan rules this task needs are stated here, from
  `~/Desktop/tarlatan-release/v0.3.11/docs/coordinating.md` lines 110 to
  145 and `~/Desktop/tarlatan-feedback/RELEASES.md`, and these facts are
  the implementer's source for them.
- `skills/tl-coordinator/SKILL.md` step 6 (lines 210 to 214) says any
  Markdown file holding the review's findings block is accepted, with
  the coordinator's notes on top. From tarlatan 0.3.11,
  `correct --findings` accepts only a file in the findings draft's shape
  and refuses any other before launch with `FindingsFileMalformed`. The
  rules (tarlatan v0.3.11): copy the session's findings draft, or after
  a stopped review the kept `incomplete-findings.md` file, and edit it.
  Keep `# Findings` as the first line. Keep one section per finding to
  correct, under the draft's heading `## <reviewOpId>:<findingId>
  (<severity>)`, unchanged; delete a whole section to leave a finding
  out. Edit a section's body freely. Put anything else in one section
  headed exactly `## Owner's notes`, first or last, never between two
  sections. No carriage return anywhere. Refused: a changed severity,
  another review's id, an id of the coordinator's own such as
  `coordinator:C1`, a finding twice, a second notes section, notes
  between sections, text between `# Findings` and the first heading, a
  file with no finding section. After a stopped review the allowed
  headings come from what its handoff reported, never from the kept
  file. The refusal expires an armed waiver, so the next launch needs
  `--waive` again. Rulings still reach the corrector in every brief;
  steer with `tl ruling add`, and keep notes for the one correction.
- From tarlatan 0.3.10, a reviewer's final message with two or more
  fenced `json` blocks is malformed: the review is `Unclassified`,
  records no findings and no draft, and the whole reply stays in the
  handoff. The coordinator reruns it and reads the handoff if anything
  in it matters. A task review that ends that way records no findings
  either (RELEASES.md, "v0.3.10"). The skill does not say this, and its
  pass rule (line 243: "A review passes when it records no findings, or
  when every finding it recorded is overruled") would count such a
  review as clean. Its stopped-review item (lines 274 to 277) says
  "Correct from that file", which from 0.3.11 must follow the
  findings-file rules above.
- The skill's section on failed launches (line 266 on) says, for
  corrections exhausted with minor findings, "`tl rounds grant 1 --note
  <reason>` if the delegation allows it". The owner's practice rule of
  2026-12-13 replaces granting rounds for minor findings. The owner
  chose not to put that rule into the skill: leave line 284 as it is.
- `anchors.json` registers `tl-coordinator` as `kind: none` with a
  reason that names tarlatan commit `efbcd4f` (v0.3.7 plus two commits)
  as the version the command names were checked against.
- `scripts/prose_gate.py` (line 35) and `scripts/spelling_gate.py`
  (line 63) list files with `git ls-files`, so a file that is not in the
  index is skipped and the gate still passes. tarlatan's check runs the
  gates after `git add -A` in a scratch repository, so it is not
  affected; an agent that runs a gate in the worktree is.
  `scripts/test_prose_gate.py` copies fixtures into a git repository
  under `scripts/fixtures/prose/`; its `test_untracked_file_is_not_checked`
  (line 64) asserts the old behavior. Both gates split `git ls-files`
  output on newlines, so a path git quotes (one with a newline, a quote
  or, by default, a non-ASCII byte) is read wrong, and
  `--cached --others` lists an unmerged path once per stage.
- The owner's main checkout holds `tests/behavior/` (the behavior-pilot
  harness), which stays untracked by the owner's decision and is not in
  `.gitignore`. Once the gates scan untracked files, a run in that
  checkout would scan it.
- README.md line 244 says the spelling gate checks every "tracked text
  file".
- `scripts/test_changelog_gate.py` has no case for a date heading whose
  suffix starts with a digit (`## v2026.12.200`); the gate already
  reports it as a date heading. Its two-defect CLI test (line 555)
  changes all three headings in its passing twin.
- `skills/proof-dossier/check-axioms.sh` line 30 runs `mktemp -d` with no
  template. On macOS that ignores `TMPDIR` and writes under
  `/var/folders/.../T`, which tarlatan's sandbox refuses ("mkdtemp
  failed ... Operation not permitted"). The five other scripts under
  `skills/` that call `mktemp -d` pass
  `"${TMPDIR:-/tmp}/<name>.XXXXXX"`, and so does every script under
  `checks/` but one: `checks/purescript-gotchas/run.sh` line 12 runs
  `work="$(mktemp -d)"`. Nothing in the repository tests
  `check-axioms.sh`; it needs a Lean project to run in full.
- `check-axioms.sh` line 60 runs a bare `lake clean`. `lake help clean`
  (Lake 5.0.0, Lean 4.36.0): with no package named, it "deletes the
  build directories of every package in the workspace". The coordinator
  tested it on 2026-12-13 in a scratch project with one path dependency:
  a bare `lake clean` deleted the dependency's `.lake/build` too, and
  `lake clean root`, naming only the project's package, kept it. In a
  project that requires Mathlib, every gate run would rebuild Mathlib.
  `SKILL.md` line 187 says the script "rebuilds the proof project from
  clean". The script's four arguments are its interface; adding one
  would be a major release. Neither the sandbox nor CI has Lean.
- `skills/agent-baseline/scripts/baseline.sh` starts with
  `#!/usr/bin/env bash` and uses bash-only syntax. `SKILL.md` line 48
  says it uses "Bash and POSIX tools only" and shows it run directly.
  A project that runs it with `sh` fails where `sh` is dash.

## Rulings

Settled; do not reopen.

1. (owner, 2026-12-13) The six changes above, in one tranche and one
   release.
2. (coordinator) The release is v2.2.0, a minor release: both
   `tl-coordinator` changes make an agent act differently, which the
   changelog's rules call minor. The other changes alone would be a
   patch.
3. (coordinator) `tl-coordinator` follows tarlatan's
   `docs/coordinating.md` at v0.3.11 for the findings file and RELEASES.md
   for the malformed reply. State the rules; do not copy tarlatan's
   prose. Update the `anchors.json` reason to name the release checked
   (v0.3.11, tag at `d71294c`), and rewrite the rest of that reason: the
   old one says the checked commit was no release, and v0.3.11 is one.
   Say the step 6 and malformed-reply text was checked against v0.3.11,
   and the rest still against `efbcd4f`. Do not add the owner's practice
   rule. The pass rule (line 243) says an `Unclassified` review is not a
   pass: rerun it. The stopped-review item says to correct from the kept
   file only in the findings-file shape (task review F4).
4. (coordinator, task review F3 and F5) The gates list tracked files and
   untracked files that git does not ignore, each path exactly once, read
   with `-z` so no path is quoted or split: `git ls-files -z --cached
   --others --exclude-standard`, deduplicated. Ignored untracked files
   stay out; a tracked file stays in even when an ignore rule matches it.
   `test_untracked_file_is_not_checked` is replaced by a test of the new
   behavior; the empty-inventory test stays. Update each
   gate's docstring and the README's description of the spelling gate
   (line 244). Add `tests/behavior/` to `.gitignore`, so the untracked
   pilot harness stays out of both gates.
5. (coordinator, task review F2) `check-axioms.sh` uses
   `mktemp -d "${TMPDIR:-/tmp}/check-axioms.XXXXXX"`, and
   `checks/purescript-gotchas/run.sh` uses
   `mktemp -d "${TMPDIR:-/tmp}/purescript-gotchas.XXXXXX"`. Its test is a
   repository check that every `mktemp -d` in a tracked shell script
   under `skills/` and `checks/` passes a template under
   `${TMPDIR:-/tmp}`, in the scripts unit suite.
6. (coordinator) `agent-baseline` gains one sentence: run `baseline.sh`
   directly or with `bash`, never with `sh`, since it uses bash syntax.
7. (coordinator; the guarantee is the owner's, 2026-12-13) `check-axioms.sh`
   rebuilds only the project's own modules from scratch: in place of the
   bare `lake clean` it removes the root package's build directory,
   `.lake/build` under the project root, and leaves every dependency's
   build. Before removing anything, it reads the root lakefile
   (`lakefile.toml` or `lakefile.lean`, whichever exists): if the file
   mentions `buildDir` at all, even to set the default, the script fails
   with a message that gives the file, and removes nothing, since it cannot
   tell the effective directory without guessing. Its arguments do not
   change.
   The owner settled the guarantee (task review F4): the
   `declaration uses sorry` scan covers the project's own build only. A
   `sorry` in a dependency is caught only when a reported theorem relies
   on it, through `sorryAx` in the axioms report. `SKILL.md` states that
   limit where it lists what the check does (lines 187 to 189), and says
   a local dependency the project writes itself needs its own gate.
   A test script, `skills/proof-dossier/test-clean.sh`, builds fixture
   projects and runs `check-axioms.sh` itself, so the test goes through
   the real clean path. It needs Lean, so the coordinator runs it
   outside the sandbox; it is not in CI, and the skill says so.

## Tests

| Fact | Counterexample the test must reject |
|---|---|
| The prose gate fails on a blocking tell in an untracked, non-ignored `skills/*/SKILL.md` | The old `git ls-files` listing, which skips it and passes |
| The spelling gate fails on a British spelling in an untracked, non-ignored file | The same |
| Neither gate scans an untracked file that `.gitignore` matches; a tracked file that an ignore rule matches is still scanned; no path is counted twice, an unmerged one included | A listing that includes ignored files, leaves out tracked ones, or counts a path twice |
| A file whose name holds a non-ASCII character or a space is scanned by both gates | Splitting `git ls-files` output on newlines without `-z` |
| `## v2026.12.200` at the top is reported as a date heading at its line, exit 1, with a passing twin | A date rule with a negative lookahead for a third digit |
| The two-defect CLI test's passing twin differs from the failing fixture only at the two defects, and the test asserts that the middle heading is unchanged | Restoring the old twin, which changed all three headings |
| Every `mktemp -d` in a tracked shell script under `skills/` and `checks/` has a template under `${TMPDIR:-/tmp}` | The old bare call in `check-axioms.sh`, or in `checks/purescript-gotchas/run.sh` |
| Run through `check-axioms.sh` on a fixture with one path dependency, the project's own build is rebuilt (a marker file left in `.lake/build` before the run is gone) and the dependency's build is kept (its marker survives), observed before any rebuild could restore it | The bare `lake clean`, which deletes the dependency's build |
| A fixture whose lakefile mentions `buildDir` makes the script fail with a message that gives the file, and both the project's and the dependency's build directories are untouched | Removing the `buildDir` guard, which would delete `.lake/build` while the real build lives elsewhere |
| A `sorry` in the dependency used by a reported theorem fails the gate through the axioms report; the test also shows a `sorry` in the project's own module still fails the build-log scan | A gate that loses the axioms-report path for dependencies |
| `tl-coordinator`'s step 6 states the findings-file rules above; its pass rule excludes an `Unclassified` review; its stopped-review item points to the findings-file rules; it says a reply with two or more `json` blocks is `Unclassified` and is rerun | Step 6 still accepting any Markdown file; an `Unclassified` review read as a pass |

## Steps

1. Write the tests above. For a test of new behavior (the gates'
   listing, the `mktemp` check), show it failing against the current
   code. For a guard that already passes (the changelog cases), show it
   failing on the mutant its row names, in a scratch copy (task review
   F7). The reviewers check the `tl-coordinator` row against the facts
   above.
2. Change both gates (ruling 4), `check-axioms.sh` (ruling 5) and the
   changelog test twin.
3. `tl-coordinator`: rewrite step 6 for the 0.3.11 findings file; add
   the 0.3.10 malformed-reply case where the skill covers stopped and
   unclassified reviews; update the `anchors.json` reason (ruling 3).
4. `agent-baseline`: the sentence (ruling 6). `check-axioms.sh`'s clean,
   its `SKILL.md` sentence and `test-clean.sh` (ruling 7).
5. Add `## v2.2.0` above `## v2.1.0` in the changelog: the
   `tl-coordinator` changes under "Behavior changes", the rest under
   "Other changes".

## Rules

- Do not weaken any existing test, fixture or gate.
- Do not change pinned versions, the agent-baseline block or
  `baseline.sh`'s behavior.
- Create no tags, commit nothing outside the supervisor's procedure,
  push nothing.

## Done when

- The coordinator's check passes: the repository gates, and
  `python3 -m unittest discover -s scripts`. In the sandbox, the
  implementer runs `python3 -m unittest discover -s scripts` and the four
  gate scripts; the coordinator runs `checks/purescript-gotchas/run.sh`
  (it downloads the compiler) and `skills/proof-dossier/test-clean.sh`
  (it needs Lean) outside it, and records both.
- The handoff lists each test with its table row, and shows each new
  test failing against the code before the change.

## Task review

A task review that ends `Unclassified` (for example a reply with two or
more `json` blocks) records no findings and does not count as clear: the
coordinator reruns it.

Codex task review `mxmf909v-5ft7u9` (2026-12-13) returned eight
findings, all answered here.

- F1: the tarlatan rules are stated in the facts, and "Done when" says
  which commands run where.
- F2: ruling 5 also fixes `checks/purescript-gotchas/run.sh`, the second
  bare call, so the repository-wide test can pass.
- F3: ruling 4 replaces the test of the old behavior and keeps the
  empty-inventory test.
- F4: ruling 3 covers the pass rule and the stopped-review item.
- F5: ruling 4 reads paths with `-z` and deduplicates them, and the
  tests cover quoted names, ignored and tracked files, and unmerged
  paths.
- F6: the CLI test asserts its twin keeps the middle heading.
- F7: step 1 separates failing-first tests from mutant-proven guards.
- F8: ruling 3 rewrites the `anchors.json` reason as well as its version.

After the task review, the owner added change 6 (2026-12-13), which
needs a new task review.

Codex task review `mxmnf8hf-76tqg2` (2026-12-13) returned four findings
on change 6, all answered here.

- F1: ruling 7 says how the build directory is resolved (any mention of
  `buildDir` fails, even of the default), so nothing is guessed.
- F2: the task-review paragraph above says an `Unclassified` task review
  is rerun.
- F3: the clean is observed through `check-axioms.sh` itself, with
  marker files, and a `buildDir` fixture checks the failure and that
  nothing is removed.
- F4: the owner chose the guarantee: the sorry scan covers the project's
  own build, and dependencies are covered through the axioms report.
