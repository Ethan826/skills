# Task: maintenance (tl-coordinator for tarlatan 0.3.11, gates, small fixes)

Tranche `maintenance`, 2026-12-13. Coordinator: the skills-repo session.

## Task

Five small changes the owner approved on 2026-12-13, bundled into one
release:

1. `tl-coordinator` follows tarlatan 0.3.10 and 0.3.11.
2. The prose and spelling gates also scan files that are not yet in the
   git index.
3. Two test gaps in the changelog gate's tests, from the semver-gate
   session.
4. `proof-dossier/check-axioms.sh` makes its temporary directory under
   `$TMPDIR`.
5. `agent-baseline` says to run `baseline.sh` directly or with bash.

Facts checked at `20813d2`:

- `skills/tl-coordinator/SKILL.md` step 6 (lines 210 to 214) says any
  Markdown file holding the review's findings block is accepted, with
  the coordinator's notes on top. From tarlatan 0.3.11,
  `correct --findings` accepts only a file in the findings draft's shape
  and refuses any other before launch with `FindingsFileMalformed`. The
  rules are in tarlatan's `docs/coordinating.md`, "Writing the findings
  file", in `~/Desktop/tarlatan-release/v0.3.11` (lines 110 to 145).
- From tarlatan 0.3.10, a reviewer's final message with two or more
  fenced `json` blocks is malformed: the review is `Unclassified`,
  records no findings and no draft, and the whole reply stays in the
  handoff. The coordinator reruns it and reads the handoff if anything
  in it matters (RELEASES.md, "v0.3.10"). The skill does not say this.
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
  under `scripts/fixtures/prose/`.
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
  `"${TMPDIR:-/tmp}/<name>.XXXXXX"`. Nothing in the repository tests
  `check-axioms.sh`; it needs a Lean project to run in full.
- `skills/agent-baseline/scripts/baseline.sh` starts with
  `#!/usr/bin/env bash` and uses bash-only syntax. `SKILL.md` line 48
  says it uses "Bash and POSIX tools only" and shows it run directly.
  A project that runs it with `sh` fails where `sh` is dash.

## Rulings

Settled; do not reopen.

1. (owner, 2026-12-13) The five changes above, in one tranche and one
   release.
2. (coordinator) The release is v2.2.0, a minor release: both
   `tl-coordinator` changes make an agent act differently, which the
   changelog's rules call minor. The other changes alone would be a
   patch.
3. (coordinator) `tl-coordinator` follows tarlatan's
   `docs/coordinating.md` at v0.3.11 for the findings file and RELEASES.md
   for the malformed reply. State the rules; do not copy tarlatan's
   prose. Update the `anchors.json` reason to name the release checked
   (v0.3.11, tag at `d71294c`). Do not add the owner's practice rule.
4. (coordinator) The gates list tracked files and untracked files that
   git does not ignore (`git ls-files --cached --others
   --exclude-standard`), each once. Ignored files stay out. Update each
   gate's docstring and the README's description of the spelling gate
   (line 244). Add `tests/behavior/` to `.gitignore`, so the untracked
   pilot harness stays out of both gates.
5. (coordinator) `check-axioms.sh` uses
   `mktemp -d "${TMPDIR:-/tmp}/check-axioms.XXXXXX"`. Its test is a
   repository check that every `mktemp -d` in a tracked shell script
   under `skills/` and `checks/` passes a template under
   `${TMPDIR:-/tmp}`, in the scripts unit suite.
6. (coordinator) `agent-baseline` gains one sentence: run `baseline.sh`
   directly or with `bash`, never with `sh`, since it uses bash syntax.

## Tests

| Fact | Counterexample the test must reject |
|---|---|
| The prose gate fails on a blocking tell in an untracked, non-ignored `skills/*/SKILL.md` | The old `git ls-files` listing, which skips it and passes |
| The spelling gate fails on a British spelling in an untracked, non-ignored file | The same |
| Neither gate scans an untracked file that `.gitignore` matches, and none is counted twice | Listing ignored files, or counting a tracked file twice |
| `## v2026.12.200` at the top is reported as a date heading at its line, exit 1, with a passing twin | A date rule with a negative lookahead for a third digit |
| The two-defect CLI test's passing twin differs from the failing fixture only at the two defects | A twin that changes the valid middle heading too |
| Every `mktemp -d` in a tracked shell script under `skills/` and `checks/` has a template under `${TMPDIR:-/tmp}` | The old `WORK=$(mktemp -d)` in `check-axioms.sh` |

## Steps

1. Write the tests above, and see each fail against the current code
   (the changelog tests pass already: show each would fail on the mutant
   named in its row).
2. Change both gates (ruling 4), `check-axioms.sh` (ruling 5) and the
   changelog test twin.
3. `tl-coordinator`: rewrite step 6 for the 0.3.11 findings file; add
   the 0.3.10 malformed-reply case where the skill covers stopped and
   unclassified reviews; update the `anchors.json` reason (ruling 3).
4. `agent-baseline`: the sentence (ruling 6).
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
  `python3 -m unittest discover -s scripts`.
- The handoff lists each test with its table row, and shows each new
  test failing against the code before the change.
