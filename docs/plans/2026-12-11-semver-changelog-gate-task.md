# Task: semantic versions for releases, and a changelog gate

Tranche `semver-gate`, 2026-12-11. Coordinator: the skills-repo session.

## Task

Releases of this repository were date tags (`v2026.12.07`,
`v2026.12.11`). That failed on the night of 2026-12-11: a fix pushed to
main after the day's release had no tag name available, so
`CHANGELOG.md` at `5930e72`, on main, has a `## Unreleased` section
(line 9). The installer (`npx skills add`) installs whatever main holds
and has no option to pin a tag or ref (its `add --help` lists none), so
every push to main is in effect a release.

The owner approved moving to Semantic Versioning 2.0.0 for the
repository as a whole, and a gate so that main never again has an
unreleased section. This task makes the changelog and README say
so and adds the gate. The coordinator creates the tags after landing;
the implementer creates none.

Facts checked against the tree at `5930e72`:

- `scripts/semver.py` parses SemVer 2.0.0 (`parse(text)` raises
  `ValueError` on anything else, and rejects a leading `v`) and orders
  `Version` objects by section 11 precedence. `scripts/detect_drift.py`
  imports it with `import semver`.
- `CHANGELOG.md` has three `## ` headings: `## Unreleased` (line 9),
  `## v2026.12.11` (line 22) and `## v2026.12.07` (line 193). Its intro
  (lines 3 to 7) describes date tags.
- `README.md`'s `## Releases` section describes date tags and says "To
  pin the skills, pin a tag".
- `.github/workflows/gates.yml` runs `python3 scripts/spelling_gate.py`
  as a step named "Spelling gate", and `python3 -m unittest discover -s
  scripts -v` runs every `scripts/test_*.py`.
- `scripts/spelling_gate.py` and `scripts/test_spelling_gate.py` show
  the house form for a gate and its tests: a module docstring with
  usage, exit codes and a "Blind spot" paragraph, and tests with
  must-fail cases, near misses and a scan minimum.
- `v2026.12.07` and `v2026.12.11` are valid SemVer strings (major 2026),
  so they would rank above any `v1.x` version if compared.

## Input domain

The gate reads one file, `CHANGELOG.md` at a root given by `--root`
(default: the repository root). A release heading is a line that begins
`## ` outside a fenced code block. Lines beginning `### ` or deeper are
not release headings. A heading is one of:

- `## v<semver>`, where `<semver>` passes `semver.parse`. Nothing may
  follow the version on the heading line.
- `## v2026.12.07`, the one legacy date heading, which must come after
  every SemVer heading and is not compared.

Anything else on a `## ` line outside a fence is a finding: `##
Unreleased` in any letter case, a heading without the `v`, a version
`semver.parse` rejects, any other date-shaped heading, or trailing text.
A changelog with no SemVer heading is a finding. A fence that never
closes is a finding, since it hides the rest of the file. A missing or
unreadable file exits 1 with one line saying so.

## Rulings

Settled; do not reopen.

1. (owner) One SemVer version for the whole repository. Major: a project
   that uses the skills must act (a skill renamed or removed; a settings
   line the skills read from AGENTS.md changed; the agent-baseline block
   version bumped; a script's flags or exit codes changed; a format
   another skill or a project reads changed, such as the plan ledger,
   the reviewer template's placeholders or a vendoring lock). Minor: an
   agent behaves differently, or a skill is added (the changelog's
   "Behavior changes"). Patch: no change to what an agent
   or a project does, such as a wording fix.
2. (owner) `v1.0.0` is commit `5a86169`, the release also tagged
   `v2026.12.11`. The effect-v4 trigger fix now under `## Unreleased` is
   `v1.1.0`.
3. (owner) The two date tags stay as history. Nothing deletes or moves a
   tag.
4. (owner) Every push to main is a release. Its changelog section and its
   tag go out together; main never has an unreleased section.
5. (coordinator) The gate reads `CHANGELOG.md` only, never git tags: CI
   checks out at depth 1 with no tags.
6. (coordinator) The legacy set is closed: exactly `v2026.12.07`. The
   `## v2026.12.11` heading becomes `## v1.0.0` (ruling 2), with a first
   line saying it is also tagged `v2026.12.11`.

## Tests

`scripts/test_changelog_gate.py`, unittest, stdlib only. Each row is a
fact and a counterexample: an implementation that would pass the row's
check without the fact.

| Fact | Counterexample the test must reject |
|---|---|
| A changelog whose headings are `## v1.1.0`, `## v1.0.0`, `## v2026.12.07` passes with exit 0 and the summary line `changelog gate: 2 versions, top v1.1.0, OK` | A gate that passes every file passes this too, so the same tests must include the failing rows below |
| `## Unreleased` as the top heading is reported with its line number | A gate that checks only lines starting `## v` |
| `## unreleased` lower in the file is reported | A check of the top heading only |
| `## v1.1.0` above `## v1.1.0` is reported as not strictly decreasing | A check that compares with `<=` the wrong way, or only adjacent unique values |
| `## v1.0.0` above `## v1.1.0` is reported | A string comparison, which puts `v1.10.0` below `v1.9.0`; include `v1.10.0` above `v1.9.0` as a passing near miss |
| `## v1.2.0-rc.1` below `## v1.2.0` passes; above it, fails | Ordering that ignores pre-release precedence |
| `## v1.1` and `## 1.1.0` are each reported | Accepting any heading that begins with `v` and a digit |
| `## v1.1.0 (beta)` is reported | Matching the version with a prefix match |
| `## v2026.12.07` after all SemVer headings passes and is not counted; the same heading above `## v1.0.0` is reported | Treating the legacy heading as a SemVer version, which ranks it first |
| `## v2026.12.20` anywhere is reported | Accepting every date-shaped heading as legacy |
| A `## v9.9.9` line inside a fenced code block is ignored, and a fence that never closes is reported | Scanning raw lines, or ignoring the rest of the file silently |
| A file with only `## v2026.12.07`, or with no `## ` heading, is reported | A gate that passes when it finds nothing to check |
| The repository's own `CHANGELOG.md` passes, with at least 2 SemVer versions and `v1.1.0` as top | A gate run against an empty fixture by mistake |
| `python3 scripts/changelog_gate.py --root <dir>` exits 1 with one line per finding for a failing fixture, and exits 1 with one line when `CHANGELOG.md` is missing | A command that prints findings but exits 0 |

## Steps

1. Write `scripts/test_changelog_gate.py` from the table. Run it and see
   it fail because the gate does not exist.
2. Write `scripts/changelog_gate.py`: argparse with `--root`, a pure
   function from text to findings, and `main`. Import `semver` as
   `detect_drift.py` does. Docstring in the house form, with its blind
   spot: it checks headings and their order. It cannot tell whether a tag
   exists or whether a section is accurate.
3. Add a step "Changelog gate" running `python3 scripts/changelog_gate.py`
   to `.github/workflows/gates.yml`, after "Spelling gate".
4. Edit `CHANGELOG.md`: `## Unreleased` becomes `## v1.1.0`;
   `## v2026.12.11` becomes `## v1.0.0` with a first line that it is
   also tagged `v2026.12.11`, the last date tag. Rewrite the intro
   (lines 3 to 7) to say releases are SemVer versions of the whole
   repository, give the bump rules of ruling 1 in three short bullets,
   say every push to main is a release, and keep the existing sentence
   about "Behavior changes" and "Other changes".
5. Rewrite README.md's `## Releases` section to match: SemVer, the bump
   rules in one sentence each, every push to main is a release, the
   installer tracks main, and to hold the skills at a version, vendor
   them from a tag with a lock that records the commit and file hashes.
   Remove "To pin the skills, pin a tag". Say the two earlier releases
   used date tags.

## Rules

- Do not edit any existing test, `scripts/semver.py`, any other gate,
  or anything under `skills/` or `checks/`.
- Python 3 standard library only. American spelling, no emoji. Prose in
  README.md and CHANGELOG.md must pass `python3 scripts/prose_gate.py`
  and the tell linter (`python3
  skills/humanized-prose-review/scripts/tell_lint.py CHANGELOG.md`) with
  no blocking finding; reword rather than add a keep entry.
- Create no tags, commit nothing outside the supervisor's procedure,
  push nothing.

## Done when

- `python3 -m unittest discover -s scripts` passes, including the new
  tests, and every row of the table has a test.
- `python3 scripts/changelog_gate.py` exits 0 on the repository and
  prints `changelog gate: 2 versions, top v1.1.0, OK`.
- `python3 scripts/prose_gate.py` and `python3 scripts/spelling_gate.py`
  exit 0.
- The handoff lists each test with the table row it covers, and the
  output of each command above.

The owner's check after the session: the coordinator runs every command
above outside the sandbox, removes one rule from the gate at a time in
a scratch copy to see a test fail for each, then lands the change and,
with the owner's OK, pushes and creates tags `v1.0.0` on `5a86169` and
`v1.1.0` on the landing commit.
