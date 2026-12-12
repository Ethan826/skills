# Task: semantic versions for releases, and a changelog gate

Tranche `semver-gate`, 2026-12-11. Coordinator: the skills-repo session.

## Task

Releases of this repository were date tags (`v2026.12.07`,
`v2026.12.11`). That failed on the night of 2026-12-11: a fix pushed to
main after the day's release had no tag name available, so
`CHANGELOG.md` at `5930e72`, on main, has a `## Unreleased` section
(line 9). The install commands the README shows (`npx skills add
Ethan826/skills ...`) install from the default branch: the owner's
installer lock records, for each skill, the main commit current when it
was installed. So every push to main is in effect a release. Whether the
installer can select a tag or ref is not established; the README must
not claim either way.

The owner approved moving to Semantic Versioning 2.0.0 for the
repository as a whole, and a gate so that main never again has an
unreleased section. This task makes the changelog and README say
so and adds the gate. The coordinator creates the tags after landing;
the implementer creates none.

Facts checked against the tree at `5930e72`:

- `scripts/semver.py` parses SemVer 2.0.0 and orders `Version` objects
  by section 11 precedence, with build metadata ignored. `parse(text)`
  raises `ValueError` on a leading `v` and on a leading zero, so
  `2026.12.07` is rejected while `2026.12.11` parses as 2026.12.11. It is
  looser than SemVer in two ways, checked by the coordinator: it accepts
  a trailing newline, and it accepts non-ASCII decimal digits
  (`1.2.3` followed by an Arabic-Indic four parses as 1.2.34). The gate
  must not rely on it for those; see the input domain. `scripts/detect_drift.py`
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
- `2026.12.11` is valid SemVer (major 2026) and would rank above any
  `1.x` version if compared. That heading is renamed by this task
  (ruling 6), so the gate never compares it.

## Input domain

The gate reads one file, `CHANGELOG.md`, as UTF-8, at a root given by
`--root` (default: the repository root found from the script's own
location, so it works from any working directory).

Fences. A fence opens on a line that starts with up to three spaces and
then three or more backticks or three or more tildes. It closes on a
later line that starts with up to three spaces and then at least as many
of the same character, with nothing else after them but spaces. Lines
inside a fence, the opener and closer included, are not scanned. A
fence still open at the end of the file is a finding at the opener's
line.

Release headings. Outside fences, a release heading is a line whose
first three characters are exactly `## ` (two number signs and one
space). `#` and `### ` or deeper are not release headings. CommonMark
also reads `##` followed by a tab, or up to three spaces before `##`, as
a level-two heading; the gate does not scan those, and its docstring
names this as a blind spot. Each release heading is judged in this
order, first match wins:

1. The exact line `## v2026.12.07`: the legacy heading. It may appear at
   most once, and it must come after every SemVer heading. It is not
   counted or compared.
2. A line matching `## v` followed by four ASCII digits, a dot, two
   ASCII digits, a dot and two ASCII digits, with anything or nothing
   after it: a date heading other than the legacy one. A finding. This
   rule comes before the SemVer rule, so `## v2026.12.11` and
   `## v2026.12.20` are findings even though one of them parses.
3. A line that is `## v` followed by a version made only of ASCII
   letters, ASCII digits, `.`, `-` and `+`, and nothing after it (no
   trailing space or tab), which `semver.parse` accepts: a SemVer
   heading. Build metadata is allowed.
4. Anything else: a finding. That includes `## Unreleased` in any letter
   case, a heading without the `v`, a version `semver.parse` rejects,
   non-ASCII characters, and trailing text or whitespace.

Order. Each SemVer heading must have strictly lower precedence than the
SemVer heading above it. Two headings of equal precedence, including two
that differ only in build metadata, are a finding at the second.

Minimum. A changelog with no SemVer heading outside fences is a finding.

Errors. A missing `CHANGELOG.md`, one that cannot be read (for example a
directory of that name), or one that is not valid UTF-8 exits 1 with one
line saying which.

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
7. (owner, 2026-12-12, task review F7) A release goes out as one atomic
   push of main and its tag: the coordinator creates the annotated tag
   locally on the landing commit, then runs `git push --atomic origin
   main refs/tags/vX.Y.Z`, so both refs update or neither does. No branch
   protection is added. The gate checks the changelog only. This
   procedure is what keeps main and its tag together.

## Tests

`scripts/test_changelog_gate.py`, unittest, stdlib only. Each row is a
fact and a counterexample: an implementation that would pass the row's
check without the fact. Every negative case asserts the finding's line
number and its reason as well as exit 1, and has a passing twin that
differs only in the defect. Place each defect where a wrong
implementation would give a different result: an `Unreleased` heading
on a line other than the first, with a valid release below it; an
unclosed fence after a valid release.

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
| The repository's own `CHANGELOG.md` passes, with at least 2 SemVer versions and with `v1.0.0` among them. The test does not name the top version, which changes with every release | A gate run against an empty fixture by mistake |
| `python3 scripts/changelog_gate.py --root <dir>` on a fixture with two distinct defects exits 1 and prints both findings with their line numbers | A command that prints findings but exits 0, or stops at the first finding |
| A missing `CHANGELOG.md`, a directory named `CHANGELOG.md`, and a file that is not valid UTF-8 each exit 1 with one line naming the problem | A gate that crashes with a traceback, or treats an unreadable file as empty |
| An arbitrary `## Notes` heading is reported; `### v9.9.9` and `#### Unreleased` are ignored | A gate that scans every heading level, or only checks `## v` lines |
| `## v1.1.0+build.5` passes as a SemVer heading; `## v1.1.0+a` above `## v1.1.0+b` is reported as equal precedence | Ordering that compares build metadata, or rejects it |
| `## v1.1.0 ` (trailing space), `## v1.1.0` followed by a tab, and `## v1.1.0` followed by a non-ASCII digit are each reported | A gate that trims the line, or trusts `semver.parse` on non-ASCII digits |
| Two `## v2026.12.07` headings are reported at the second | A legacy check that tests presence only |
| `## v2026.12.11` is reported when it is the top heading and when it is the last | A date check that runs after the SemVer parse, which accepts it |
| A fence opened with four backticks is not closed by three; a tilde fence is not closed by backticks; a fence indented by four spaces is not a fence | A fence check that toggles on any line starting with backticks |
| A changelog whose only SemVer heading sits inside a fence is reported as having none | A minimum counted before fences are removed |
| Run from another working directory with no `--root`, the gate reads this repository's `CHANGELOG.md` | A default root taken from the current directory |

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
   used date tags. Make no claim about whether the installer can select
   a tag or ref. In the section that lists the workflows, add the
   changelog gate to what `gates.yml` runs.

## Rules

- Do not edit any existing test, `scripts/semver.py`, any other gate,
  or anything under `skills/` or `checks/`.
- Python 3 standard library only. American spelling, no emoji. Prose in
  README.md and CHANGELOG.md must pass `python3 scripts/prose_gate.py`
  and the tell linter (`python3
  skills/humanized-prose-review/scripts/tell_lint.py CHANGELOG.md`) with
  no blocking finding; reword rather than add a keep entry.
- Create no tags in this repository, commit nothing outside the
  supervisor's procedure, push nothing. Tests that create commits and
  tags in temporary fixture repositories, as `test_detect_drift.py`
  does, are fine.

## Done when

- `python3 -m unittest discover -s scripts` passes, including the new
  tests, and every row of the table has a test.
- `python3 scripts/changelog_gate.py` exits 0 on the repository and
  prints `changelog gate: 2 versions, top v1.1.0, OK`.
- `python3 scripts/prose_gate.py` and `python3 scripts/spelling_gate.py`
  exit 0, and `python3 skills/humanized-prose-review/scripts/tell_lint.py
  CHANGELOG.md` reports no blocking finding (the prose gate does not
  read `CHANGELOG.md`).
- The handoff lists each test with the table row it covers, and the
  output of each command above.

The owner's check after the session: the coordinator runs every command
above outside the sandbox, removes one rule from the gate at a time in
a scratch copy to see a test fail for each, then lands the change. With
the owner's OK it creates annotated tags `v1.0.0` on `5a86169` and
`v1.1.0` on the landing commit and publishes them with main in one push,
`git push --atomic origin main refs/tags/v1.0.0 refs/tags/v1.1.0`
(ruling 7).

## Task review

Codex task review `mxjwq59q-ym27ud` (2026-12-11) returned seven findings.
F1 to F6 are answered by edits to this task; F7 was the owner's.

- F1: the parser facts are corrected for the leading zero, the trailing
  newline and non-ASCII digits, and the gate checks ASCII before it parses.
- F2: the input domain gives an exact heading grammar, the order in which
  the rules apply, fence rules, and the `##` forms the gate does not scan.
- F3: the README says nothing either way about the installer selecting
  a ref.
- F4: the README's workflow list gains the changelog gate, and "Done
  when" names the tell linter on `CHANGELOG.md`.
- F5: the live-repository test does not name the top version; the exact
  `top v1.1.0` line is an acceptance check for this tranche only.
- F6: ten probe rows, and negative cases assert line and reason.
- F7: ruling 7, the atomic push.
