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

Facts checked at `fd93184`, except the last four, which were added and
checked at `3e194b6`:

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
  uses it on purpose (`must-fail.ts`, `types.ts`): those lines are
  compiler controls, which `checks/effect-v4` compiles and this config
  never lints. They stay as they are.
- `checks/effect-v4-lint/test-run.sh` line 74 pins the check's exact
  totals in `ok_re` (`43 must-fail fixtures (97 expected reports), 12
  clean controls`), and its two passing cases share that regex.
- The check's summary line counts must-fail files and expected
  `[rule, text]` pairs (`lint.ts`, end of file). Every change under
  `skills/effect-v4/` also triggers `.github/workflows/check-effect-v4.yml`
  (`checks/effect-v4/run.sh` and `checks/effect-v4/test-run.sh`), and
  `run.sh` there counts the skill's extracted code blocks.
- Every rule-bearing object in `buildConfig` has a `files` pattern under
  `**/*.ts`. A `.js`, `.mjs`, `.mts` or `.tsx` file that `eslint .`
  lints gets no rules from this config, so a directive there has nothing
  to switch off. Ruling 1's `**/*.ts` scope therefore leaves no rule
  unprotected. The blind-spot comment says that both rules cover `.ts`
  files only. (Tarlatan moved its copy of these settings into an object
  with no `files` pattern, because there its root `.js` configs had
  rules of their own.)
- The reference config's `testFiles` override (`eslint.rules.js`, near
  line 410) relaxes some rules for test files and sets no
  `linterOptions` and no `ban-ts-comment`.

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
5. (coordinator; amended 2026-12-13 after tarlatan's review of the same
   change) The expected notice is recorded in `expected.json` by its
   location (file and line) and its whole message. The match is exact,
   so an entry that holds only part of a message cannot excuse a
   different directive. The format is the implementer's choice,
   documented in the check's README.
6. (owner, 2026-12-12) This change is release v2.0.0, a major version: a
   project that copies the new reference config must remove its inline
   lint directives and `@ts-` comments, so it has to act.
7. (coordinator, task review F1) The ban on new comments covers active
   directives only. The existing `@ts-expect-error` compiler controls in
   `checks/effect-v4/controls/` stay. Prose that mentions a directive (in a
   README, SKILL.md, the changelog or a code comment) is allowed, and so
   is directive text that `test-run.sh` plants as an isolated defect.
8. (coordinator, task review F2) Notice matching is exact and fails
   closed. Each expected notice gives its fixture (which must be listed
   in `expected.json`), its line, and the notice's exact message,
   and it must match exactly one message. An expected notice that
   matches no message, or more than one, fails the check, as does any
   null-rule message that no expectation claims, in any file, including
   a fatal parse error in a file that also expects a notice. The check's
   README documents this contract next to the severity checks, and the
   reference config's blind-spot comment states the two rules' scope.
9. (coordinator, task review F3) The docs say exactly what changes. An
   inline ESLint directive has no effect and produces a notice. The
   three TypeScript forms (`@ts-expect-error`, `@ts-ignore`,
   `@ts-nocheck`) are lint errors whatever their description. The
   changelog tells a project that copies the config to remove these
   directives and fix the problems they hid. The `testFiles` row in the
   lint README says both rules apply to tests too.
10. (coordinator, task review F6) Both rules apply to source and test
    files. The tests show it, so a config that applies them only outside
    `testFiles` fails.

## Tests

| Fact | Counterexample the test must reject |
|---|---|
| Each of the four directive fixtures reports its house rule at severity 2 and the null-rule notice on the directive's line. Each directive targets the rule that would otherwise report, on that rule's line | A config without `noInlineConfig`, where the directive silences the house rule |
| A house-rule report at severity 1 in a directive fixture fails the check, and its message says which rule in which file had the wrong severity | Checking the rule and text but not the severity |
| A directive fixture whose notice is missing, while its house-rule error is still reported, fails the check, and its message identifies the missing notice | Expecting notices only where they happen to appear |
| A second notice on another line of a directive fixture, a notice in a must-fail file with no notice expectation, a same-line message with different text, and one message matched by two expectations each fail the check | Ignoring every null-rule message, or matching notices by file only |
| A fatal parse error in a fixture that also expects a notice fails the check as a parse error, even when that notice is also missing. The existing parse case on `ok.ts` stays | An exemption that drops every null-rule message in a file with a notice expectation |
| `@ts-expect-error` with no description, with a 10-character description, `@ts-ignore` and `@ts-nocheck` each report `@typescript-eslint/ban-ts-comment` at severity 2, each from its own file | The `strictTypeChecked` default, which allows a described `@ts-expect-error` |
| Each of the three `ban-ts-comment` options is refused on its own: relaxing any one of them (including to `allow-with-description`) or lowering the rule to severity 1 fails the check | A config that refuses some forms, or warns |
| Test files get both rules: one directive fixture and one `@ts-` fixture under `fixtures/test` | A config that applies the rules outside `testFiles` only |
| A clean control holding directive-like text in a string literal and in a template literal reports nothing | Matching directives in raw text |
| `test-run.sh` plants, each in its own case with a regex for its own symptom: `noInlineConfig` removed (the missing house-rule report); `ban-ts-comment` back to its default (the missing error for the described `@ts-expect-error`); `ban-ts-comment` at severity 1; one option relaxed; an unexpected notice (its file and line); the rule removed from `testFiles` scope | A generic failure that another assertion could satisfy |

## Steps

1. Add the fixtures and their `expected.json` entries, and the severity
   and notice expectations, so the check fails against the current
   config.
2. Change `checks/effect-v4-lint/lint.ts` to match each expected notice
   exactly, as rulings 5 and 8 say. Every other null-rule message still
   fails.
3. Add the two rules to `buildConfig`'s main object in
   `skills/effect-v4/lint/eslint.rules.js`.
4. Add the planted-defect cases to `test-run.sh`, and update `ok_re` to
   the new exact totals. Both passing cases keep using it.
5. Document both rules (ruling 9): `skills/effect-v4/lint/README.md`,
   including the `testFiles` row, and the lint paragraph of
   `skills/effect-v4/SKILL.md` (one sentence each, prose only, no new
   code block). Document the notice contract (ruling 8) in
   `checks/effect-v4-lint/README.md`, and the rules' scope in the
   reference config's blind-spot comment.
6. Add a `## v2.0.0` changelog section above the current top version
   (ruling 6). It lists both rules under effect-v4's "Behavior changes"
   and says what a project that copies the config must change.

## Rules

- Do not weaken any existing fixture, expectation or planted case.
- Do not change pinned versions, `package.json`, `bun.lock` or
  `anchors.json`.
- No new active `eslint-disable`, `eslint` or `@ts-` directive except in
  the new fixtures and in defects planted by `test-run.sh` (ruling 7).
  Leave the compiler controls in `checks/effect-v4/controls/` as they
  are.
- The check needs network for `bun install`, which the sandbox does not
  have. Write the changes and say in the handoff that `run.sh` and
  `test-run.sh` were not run; the coordinator runs both.
- Create no tags, commit nothing outside the supervisor's procedure,
  push nothing.

## Done when

- The coordinator's check passes, outside the sandbox:
  `checks/effect-v4-lint/run.sh`, `checks/effect-v4-lint/test-run.sh`,
  `checks/effect-v4/run.sh` and `checks/effect-v4/test-run.sh`; the
  repository gates (anchors, spelling, changelog, `scripts/prose_gate.py`);
  and `python3 -m unittest discover -s scripts`. The coordinator records
  the failing output of each planted case and the passing controls.
- The handoff lists each new fixture and planted case with the table row
  it covers, and says that the commands above were not run in the
  sandbox.

## Task review

Codex task review `mxm3btju-tqtskr` (2026-12-13) returned eight
findings. All are answered by edits to this task, within rulings 1 to 6;
none needed the owner.

- F1: ruling 7 and the Rules section limit the ban to new active
  directives and keep the compiler controls.
- F2: ruling 8 makes notice matching exact and fail-closed, and says
  where it is documented.
- F3: ruling 9 and step 5 make the docs and the changelog say exactly
  what a project must change, including for tests.
- F4: rows for severity 1, a missing notice with the house rule still
  reported, and each `ban-ts-comment` option on its own.
- F5: rows for unexpected notices (on another line, in another file,
  with other text, or matched twice) and a parse error in a
  notice-bearing file; each planted case asserts its own symptom.
- F6: ruling 10 and rows for test-file scope and a directive-like
  string in a clean control.
- F7: a fact and step 4 for the pinned totals in `ok_re`.
- F8: "Done when" now includes the effect-v4 compiler check, its tests
  and the prose gate.

After the review, tarlatan's coordinator reported two lessons from its
own review of the same change (2026-12-13). Its runner matches the
notice's whole message, so ruling 5 now asks for an exact match. Its
settings had to cover root `.js` configs; here no `.js` file gets any
rule, as the facts record, so ruling 1's scope stands.
