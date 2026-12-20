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
  then calls `eslint.lintFiles` in the same process. The exact
  mechanism of the crash inside TypeScript is not yet established; the
  implementer must establish it by observation and state it in the
  handoff with the evidence.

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
- In every combination, for the same project, source and manifest, the
  audit's report (exit, findings, scanned files, graphs, diagnostics,
  limits, lint reports) and the rule's diagnostics are identical.
- `--fix` runs are outside the domain (typescript-estree never infers a
  single run with `--fix`).

## Rulings

- T1 (coordinator, settled): the fix may not weaken the audit's
  existing obligations: the effective-config identity checks
  (`recursion.audit-engine.js:41-48`), the uncached comparison of
  independent analysis with actual lint results, and every exit code
  stay as they are. It may not catch and discard an `eslint-failure`.
- T2 (coordinator, settled): if the fix makes the audit run in one
  inference mode (for example by setting `TSESTREE_SINGLE_RUN` in its own
  process before typescript-eslint loads, or by passing
  `disallowAutomaticSingleRunInference`), the README must say so, and a
  separate test must still show that the rule itself, run through the
  ESLint CLI in single-run mode, gives the expected diagnostics for the
  recursion projects. A fix that removes the cause so both modes work in
  the audit is preferred, if the observed mechanism allows it.
- T3 (coordinator, settled): the bundle changes refresh their digests
  in `skills/effect-v4/lint/bundle.json` and
  `checks/effect-v4-lint/consumer-lock.json`. No other bundle behavior
  changes.
- No ESLint inline suppression, no lint-disable comments, no loosened
  or deleted existing assertion.

## Work

1. Establish the mechanism and fix it in the bundle under T1-T3.
2. `checks/effect-v4-lint`: run the recursion project suite in each of
   three environments, `CI` and `TSESTREE_SINGLE_RUN` unset,
   `CI=true`, and `TSESTREE_SINGLE_RUN=true`, each with every existing
   assertion and the exact limit census. The environment is set
   explicitly per run, so the result never depends on the caller's
   environment, and the summary names each mode's counts. Keep the run
   within the README's 5-minute job budget if it can be; if not, report
   the measured time.
3. Add the CLI single-run rule check of T2 if the fix uses one mode in
   the audit.
4. `checks/effect-v4-lint/test-run.sh`: add an assertion-failing mutant
   that removes the fix and shows the single-run modes fail with the
   named case, and one that drops a mode from the suite and shows the
   census or mode summary fails. Keep every existing mutant.
5. Docs: `checks/effect-v4-lint/README.md` (modes, counts, budgets) and
   `skills/effect-v4/lint/README.md` (consumer guidance on CI and the
   audit), and one bullet in the existing `## v4.0.0` section of
   `CHANGELOG.md`. Prose passes `tell_lint.py` with 0 blocking.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| The audit passes `approved-multi-file` under `CI=true` | the base tree fails it (observed) |
| All 96 cases pass in each of the three modes | the base tree fails 16 under `CI=true` |
| The mode runs are real | a suite that silently runs one mode three times fails the mode summary mutant |
| The rule is right under CLI single-run (if T2 applies) | a mutant that drops single-run from that check fails |
| No existing behavior changed | all existing fixtures, counts and mutants unchanged |

## Done when

The implementer runs the Python tests it can. The coordinator runs,
under Bun 1.5.0 on a git checkout of the kept tree, every
`checks/*/run.sh` and `test-run.sh` with the environment unset and
again with `CI=true`, the repository gates, and `tell_lint.py` on each
changed prose file; then `tl check`. The handoff states the mechanism,
the chosen fix and why, the changed files, the new counts and the new
mutant names.

## Task review

(Filled after the task review.)
