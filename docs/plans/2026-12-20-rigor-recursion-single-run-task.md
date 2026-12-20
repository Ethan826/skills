# S01d task: recursion audit and rule under typescript-eslint single-run mode

Approved fix task, 2026-12-20 (owner: "Approved"). Tranche
`rigor-recursion-single-run`. Base: the commit that adds this file on
the local branch `rigor-recursion-integration`, whose parent is 298723a
(S01c). `origin/rigor-recursion-integration` is at 298723a; main is
still v3.0.0 (b2de7fb). This slice blocks the v4.0.0 release.

## Problem (observed)

The first GitHub CI run of 298723a failed `check-effect-v4-lint` twice
(run 50665196630, attempts 1 and 2, Linux x64, Bun 1.5.0+9749a871a).
Recursion case `approved-multi-file` reported one unexpected audit
finding:

```
category: 'eslint-failure', file: '',
reason: "undefined is not an object (evaluating 'path.includes')
  Occurred while linting ./src/domain/known.ts:6
  Rule: \"@typescript-eslint/no-unsafe-assignment\""
```

Coordinator diagnosis, all on the S01c tree (5b000a5) with Bun 1.5.0:

- GitHub Actions sets `CI=true`. typescript-estree then infers a single
  run (`@typescript-eslint/typescript-estree/dist/parseSettings/inferSingleRun.js:42-55`):
  `CI === "true"`, or `process.argv[1]` ending in
  `node_modules/.bin/eslint` or `node_modules/eslint/bin/eslint.js`,
  unless `TSESTREE_SINGLE_RUN` or `disallowAutomaticSingleRunInference`
  says otherwise. Single-run mode builds and reuses TypeScript programs
  differently from the watch-program mode used in every local run.
- `CI=true checks/effect-v4-lint/run.sh --recursion-case approved-multi-file`
  fails locally with the same finding; `TSESTREE_SINGLE_RUN=true` alone
  fails the same way; `CI=true TSESTREE_SINGLE_RUN=false` passes.
- Without single-run inference the case passes on macOS arm64, macOS
  x64 (Rosetta), Linux arm64 and emulated Linux amd64 containers.
- With `CI=true`, 16 of the 96 recursion cases fail: `approved-multi-file`,
  `caller-dependent`, `option-flatmap`, `array-map-first`,
  `array-map-curried`, `option-match`, `boolean-match`, `unresolved`,
  `cross-module`, `safe-combinators`, `match-tags`, `tsconfig-excluded`,
  `imported-unresolved` (findings differ), and `call-apply-bind`,
  `reflection`, `member-boundaries` (other-rule results differ).
  Evidence: `.superpowers/rigor-recursion-runs/S01c/repro-ci-true-allcases.out`
  and `.superpowers/rigor-recursion-runs/S01d/exp-*.out`.
- `skills/effect-v4/lint/recursion.audit-engine.js:140-163` parses each
  scoped file with `language.parser.parseForESLint`, and `:195-212`
  then calls `eslint.lintFiles` in the same process.

Mechanism, established by the coordinator on 2026-12-20 (scripts in
`.superpowers/rigor-recursion-runs/S01d/mechanism/`, a standalone copy
of the fixture with the pinned packages):

- The stack is TypeScript `normalizeSlashes` <- `getNormalizedAbsolutePath`
  <- `getLocalModuleSpecifier` (typescript.js:50210, a call with an
  undefined base path) <- `symbolToStringWorker`, reached from
  `no-unsafe-assignment` printing a type imported from another module.
- The ESLint CLI on the fixture project passes in both modes. The
  ESLint API `lintFiles` alone passes in both modes.
- In single-run mode only, calling the parser's `parseForESLint` with
  the effective `parserOptions` for the project's files and then
  `lintFiles` in the same process crashes. Linting first, then
  parsing, then linting again also crashes on the second lint: the
  direct parse leaves a single-run program behind that ESLint's later
  lint reuses.
- Passing `disallowAutomaticSingleRunInference: true` in the options of
  the audit's own `parseForESLint` call, with `CI=true`, makes the
  following `lintFiles` pass (`api2.mjs disallow`).

Consumers run the audit in CI, where `CI=true` is normal, and run ESLint
from `node_modules/eslint/bin/eslint.js`, which also infers a single
run. So both the audit and the rule must give the same answers in either
mode.

## Input domain

- Environment: `CI` unset, `"true"` or any other value;
  `TSESTREE_SINGLE_RUN` unset, `"true"` or `"false"`; ESLint run through
  the API (the audit) or through `node_modules/eslint/bin/eslint.js`
  (a consumer's CLI). A consumer config that sets
  `disallowAutomaticSingleRunInference` either way is also in the domain.
- In every combination, for the same project, source, manifest and
  effective configuration, the audit's whole JSON report (exit,
  findings, scanned and unscanned files, graphs, diagnostics, limits,
  lint reports including every message field and any fatal message,
  tool details) is byte-identical after the existing sorting, and the
  rule's diagnostics from the ESLint CLI are identical.
- `--fix` runs are outside the domain (typescript-estree never infers a
  single run with `--fix`).

## Rulings

- T1 (coordinator, settled): the fix may not weaken the audit's
  existing obligations: the effective-config identity checks
  (`recursion.audit-engine.js:41-48`), the uncached comparison of
  independent analysis with actual lint results, and every exit code
  stay as they are. It may not catch and discard an `eslint-failure`.
- T2 (coordinator, settled): the fix is to pass
  `disallowAutomaticSingleRunInference: true` in the audit's own
  `parseForESLint` options (`recursion.audit-engine.js:151-154`), so the
  audit's private analysis parse never creates a single-run program.
  The consumer's effective configuration and ESLint's own lint are not
  changed, and `parserIdentity` and the identity checks still read the
  consumer's options. Do not set environment variables in the audit
  process. If another parse site exists in the bundle that runs in the
  same process as an ESLint lint, it gets the same option. The README
  states this.
- T4 (coordinator, settled): independently of the fix, the rule itself
  must be shown correct under CLI single-run inference (see Work 3).
- T3 (coordinator, settled): the bundle changes refresh their digests
  in `skills/effect-v4/lint/bundle.json` and
  `checks/effect-v4-lint/consumer-lock.json`. No other bundle behavior
  changes.
- No ESLint inline suppression, no lint-disable comments, no loosened
  or deleted existing assertion.

## Work

1. Establish the mechanism and fix it in the bundle under T1-T3.
2. `checks/effect-v4-lint`: run the 96-project recursion suite in three
   modes, each on fresh pristine copies of the project fixtures (the
   existing `prepare` step edits files and creates symlinks in place, so
   a mode must never reuse another mode's copy): A, `CI` and
   `TSESTREE_SINGLE_RUN` removed from the environment; B, `CI=true`; C,
   `TSESTREE_SINGLE_RUN=true`. Each mode keeps every existing assertion
   and the exact limit census, and the audit subprocess's environment is
   set explicitly, never inherited. Each mode also asserts the mode it
   ran in by an independent observation in the audit subprocess (for
   example a probe that prints typescript-estree's inferred single-run
   value for that environment), so three runs of one mode cannot pass.
   After the three modes, assert that each project's normalized audit
   report is identical across A, B and C. Add four representative
   probe projects or runs: `CI=false`, `CI=1`, `TSESTREE_SINGLE_RUN=false`
   with `CI=true`, and a consumer config that sets
   `disallowAutomaticSingleRunInference: false` explicitly; each gives
   the same report as mode A.
3. CLI rule check: for every recursion project whose expected exit is 0
   or 1 and whose audit reaches lint (state the census and the reason
   for each excluded project), run
   `bun node_modules/eslint/bin/eslint.js --no-cache --format json` on
   the project's scoped files with the environment of mode A plus
   `TSESTREE_SINGLE_RUN=true`, and once with
   `TSESTREE_SINGLE_RUN=false`; the oracle is the project's existing
   `expected.json` lint reports, compared on every field, fatal
   messages included. Assert the inferred mode in each run as in Work 2.
4. `checks/effect-v4-lint/test-run.sh`: add assertion-failing mutants:
   (a) remove the option from the audit's parse: mode B and C fail with
   the named case; (b) run mode B with mode A's environment while
   keeping its label and the full summary shape: the mode assertion
   fails; (c) the same for the CLI check's single-run run; (d) reuse
   mode A's prepared copies for mode B: a prepared case fails. Keep
   every existing mutant. Update the pinned summary regex at
   `test-run.sh:84` for the new mode summary.
5. Docs: `checks/effect-v4-lint/README.md` (modes, counts, measured
   times against both the 5-minute check budget and the 15-minute
   mutation-suite budget; if either is exceeded, say so with the
   measurement and do not raise the budget) and
   `skills/effect-v4/lint/README.md` (the audit gives the same report in
   CI and locally; why). In `CHANGELOG.md`'s `## v4.0.0` section add one
   bullet and update the pinned mutation count (currently 95, line 47)
   and any other count this changes. If a runtime module is added, add
   it to `bundle.json`, `consumer-lock.json` and both fixed verifier
   inventories (`bundle.verify.js` `runtimeFiles` and
   `checks/effect-v4-lint/bundle-preflight.py`). Prose passes
   `tell_lint.py` with 0 blocking.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| The audit passes `approved-multi-file` under `CI=true` | the base tree fails it (observed); mutant (a) |
| All 96 cases pass in each of the three modes | the base tree fails 16 under `CI=true` |
| Reports are identical across modes | a report differing in any field between A and B fails |
| The mode runs are real | mutant (b): mode B run with A's environment, same labels and counts, fails the mode assertion |
| The rule is right under CLI single-run | mutant (c); an expected lint report changed in one field fails |
| Modes use pristine copies | mutant (d) |
| No existing behavior changed | all existing fixtures, counts and mutants unchanged |

## Done when

The implementer cannot run Bun in the delegated runner (ruling R1 of
S01c applies): it writes code and tests and lists what it did not run.
The coordinator runs,
under Bun 1.5.0 on a git checkout of the kept tree, every
`checks/*/run.sh` and `test-run.sh` with the environment unset and
again with `CI=true`, the repository gates, and `tell_lint.py` on each
changed prose file; then `tl check`. The coordinator verifies the
bundle against a git checkout of the kept tree, not the live
supervisor worktree, whose untracked `.claude` directory the strict
inventory check refuses. The handoff states the mechanism,
the chosen fix and why, the changed files, the new counts and the new
mutant names.

## Task review

Codex task review mxw89t2v-6iirqe (2026-12-20): 11 findings, 7 major,
all real. F1: the coordinator established the mechanism and the fix
(Problem, T2). F2: verification on a git checkout. F3: four
representative environment probes and a fixed-configuration
equivalence. F4: the CLI rule check is unconditional (T4, Work 3). F5:
both budgets. F6: the wrong-environment mutant (b) and an independent
mode assertion. F7: whole-report and every-field equality, fatal
messages included. F8: an independent CLI oracle, census and mode
assertion, mutant (c). F9: pristine copies per mode, mutant (d). F10:
pinned counts in CHANGELOG and test-run.sh. F11: verifier
inventories if a module is added.
