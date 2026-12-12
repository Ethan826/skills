# Task: two lint rules lifted from tarlatan into effect-v4's reference config

Tranche `lint-lift`, 2026-12-12. Coordinator: the skills-repo session.
Requested by tarlatan's dogfood-39 (its ruling 9), with the owner's
approval; dogfood-39 does not close until this lands.

## Task

Tarlatan's audit found a single `/* eslint-disable */` comment silencing
57 errors in its main lint config, which, unlike its limits config, did
not set `noInlineConfig`. The same gap is in this repository's reference
config: `buildConfig` in `skills/effect-v4/lint/eslint.rules.js` (from
line 230) returns a `defineConfig([...])` whose main `**/*.ts` object
(around line 349) extends `tseslint.configs.strictTypeChecked` and sets
no `linterOptions`. `strictTypeChecked` also allows
`@ts-expect-error` with a description, so a type error can be switched
off with a comment.

Lift both rules into the reference config, each with must-fail fixtures
in `checks/effect-v4-lint`, following gate-integrity ("Lift the rule
into its skill") and the check's own README ("A new rule group needs a
must-fail fixture and an `expected.json` entry in the same change").

Facts checked at `fd93184`:

- `checks/effect-v4-lint/lint.ts` lints `fixtures/` with the reference
  config and compares with `expected.json` (keys `comment`,
  `nativeMethods`, `mustFail`, `clean`). Line 59 reports every message
  whose `ruleId` is null as a parse error.
- With `linterOptions.noInlineConfig: true`, ESLint ignores each inline
  directive and adds a message with `ruleId` null saying the directive
  "has no effect because you have 'noInlineConfig' setting in your
  config" (tarlatan observed this on its limits config). Under line 59
  as written, each such message fails the check.
- `checks/effect-v4-lint/test-run.sh` plants one defect per case with
  `plant` and requires a named failure.
- No skill recommends `@ts-expect-error`. `checks/effect-v4/controls/`
  uses it, but those files are compiled by `checks/effect-v4`, not
  linted with this config.

## Input domain

Fixtures are TypeScript files under `checks/effect-v4-lint/fixtures/src`
or `fixtures/test`, each listed once in `expected.json`. Directive forms
in scope: `/* eslint-disable */`, `// eslint-disable-next-line <rule>`,
`// eslint-disable-line <rule>`, and `/* eslint <rule>: off */`. Comment
forms in scope for TypeScript: `@ts-expect-error` with no description,
`@ts-expect-error` with a description of at least 10 characters,
`@ts-ignore`, and `@ts-nocheck`.

## Rulings

Settled; do not reopen.

1. (owner, via tarlatan dogfood-39 ruling 9) Set
   `linterOptions: { noInlineConfig: true }` on the main `**/*.ts`
   config object that `buildConfig` returns.
2. (owner, same) Configure `@typescript-eslint/ban-ts-comment` so that
   `ts-expect-error`, `ts-ignore` and `ts-nocheck` are all refused,
   whatever the description.
3. (owner, same) One fixture file per directive form and per TypeScript
   comment form, so a file-wide directive cannot mask another form.
   Each directive fixture also breaks a house rule, and that rule must
   still be reported at error severity (2).
4. (owner, same) The `noInlineConfig` notice is expected explicitly: in
   each directive fixture, on the directive's line. Any other message
   with a null `ruleId`, in any file, still fails the check.
5. (coordinator) The expected notice is recorded in `expected.json` by
   file, line and a substring of its message; how is the implementer's
   choice, documented in the check's README.
6. (owner, 2026-12-12) This change is release v2.0.0, a major version: a
   project that copies the new reference config must remove its inline
   lint directives and `@ts-` comments, so it has to act.

## Tests

| Fact | Counterexample the test must reject |
|---|---|
| Each of the four directive fixtures reports its house rule at severity 2 and the null-rule notice on the directive's line | A config without `noInlineConfig`, where the directive silences the house rule |
| A null-rule notice on a line other than the expected one, or in a file that expects none, fails the check | Ignoring every null-rule message |
| A parse error still fails the check | An exemption that drops all null-rule messages |
| `@ts-expect-error` with no description, with a 10-character description, `@ts-ignore` and `@ts-nocheck` each report `@typescript-eslint/ban-ts-comment` at severity 2, each from its own file | The `strictTypeChecked` default, which allows a described `@ts-expect-error` |
| `test-run.sh` plants: `noInlineConfig` removed; `ban-ts-comment` restored to its default; an unexpected null-rule message; each requires its named failure | Fixtures that pass with the rule removed |

## Steps

1. Add the fixtures and their `expected.json` entries, and the severity
   and notice expectations, so the check fails against the current
   config.
2. Change `checks/effect-v4-lint/lint.ts` so expected notices are
   matched by file and line and every other null-rule message still
   fails.
3. Add the two rules to `buildConfig`'s main object in
   `skills/effect-v4/lint/eslint.rules.js`.
4. Add the planted-defect cases to `test-run.sh`.
5. Document both rules: `skills/effect-v4/lint/README.md` and the lint
   paragraph of `skills/effect-v4/SKILL.md` (one sentence each), and the
   notice format in `checks/effect-v4-lint/README.md`.
6. Add a `## v2.0.0` changelog section above the current top version
   (ruling 6), listing both rules under effect-v4's "Behavior changes"
   and saying what a project that copies the config must change.

## Rules

- Do not weaken any existing fixture, expectation or planted case.
- Do not change pinned versions, `package.json`, `bun.lock` or
  `anchors.json`.
- No `eslint-disable` or `@ts-` comment anywhere except in the new
  fixtures.
- The check needs network for `bun install`, which the sandbox does not
  have. Write the changes and say in the handoff that `run.sh` and
  `test-run.sh` were not run; the coordinator runs both.
- Create no tags, commit nothing outside the supervisor's procedure,
  push nothing.

## Done when

- The coordinator's check passes: `checks/effect-v4-lint/run.sh` and
  `checks/effect-v4-lint/test-run.sh` (outside the sandbox), the
  repository gates, and `python3 -m unittest discover -s scripts`.
- The handoff lists each new fixture with the table row it covers.
