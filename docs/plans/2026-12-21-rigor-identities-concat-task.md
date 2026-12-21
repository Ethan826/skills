# S09a2 task: lint string concatenation with `+` (typed rule)

Approved task (owner, 2026-12-20: "Approved for all", S09a). Tranche
`rigor-identities`, second slice. Base: the commit that adds this file
on the local branch `rigor-identities`, after S09a1 (2797523). Ships
with S09a1 in one v5.0.0: add to the existing `## v5.0.0` section of
`CHANGELOG.md`, do not open a new one.

Provenance: split from S09a after Codex task review mxwlyivy-al9qqx
(its findings F5, F8 and F12 are settled here). The staged outline
`docs/plans/2026-12-21-rigor-identities-concat-task.local.md` is
superseded by this file; every operative requirement is restated here.

## Problem (observed)

`skills/effect-v4/SKILL.md`, "Identity values have names", says strings
are joined with `String.ReducerConcat` rather than `+`. Fourth Out
reviews found string joins with `+` in code written after that rule.
S09a1 lists them as a review item in `skills/effect-v4/lint/README.md`
("String joins with `+` require review for now").

What already reports `+` (checked against typescript-eslint 8.74.0,
pinned in `checks/effect-v4-lint/package.json:11`, whose
`strictTypeChecked` the config extends at
`skills/effect-v4/lint/eslint.rules.js:461-466`):

- `@typescript-eslint/restrict-plus-operands` with
  `allowNumberAndString: false`, `allowAny: false` and the other
  `allow*` options false. It reports a string added to a number, an
  `any`, a Boolean or a nullish value. It does not report a string added
  to a string.
- `@typescript-eslint/restrict-template-expressions` with
  `allowNumber: false` and the other `allow*` options false. A number
  interpolated into a template is itself an error.

The gap is therefore string-like + string-like (`a + b`, `s += t`,
`"x" + name`), which nothing reports.

The typed `rigor` plugin is registered once, in the
`${sourceRoot}/**/*.ts` block (`eslint.rules.js:491-494`), and holds
`no-unbounded-recursion` from `recursion.rule.js`, which reads type
information through `context.sourceCode.parserServices`
(`recursion.rule.js:41`). The test block is at `eslint.rules.js:531-542`.

## Input domain

- Every non-test `.ts` file a consumer lints, tools and every layer
  alike (the same reach as S09a1's identity rules). Files matched by
  `testFiles` are exempt.
- TypeScript under the consumer's `tsconfig`, with type information.
- Operator `+` (BinaryExpression) and `+=` (AssignmentExpression).
  Other operators are out of scope.
- An operand whose type the checker cannot see as string-like (`any`,
  `unknown`, an unconstrained type parameter) counts as not string-like;
  see R3 for the result.

## The rule

A new typed rule `rigor/no-string-concatenation`, severity 2, in a new
runtime module `concat.rule.js` beside `recursion.rule.js`.

String-like: a type with a `TypeFlags.StringLike` flag (`string`, a
string literal, a template literal type, a string mapping type, a string
enum literal), a union or intersection with at least one string-like
member (so a branded string `string & Brand<"X">` counts), or a type
parameter whose constraint is string-like. The walk is recursive:
a union member that is an intersection, or a constraint that is a
union, is examined the same way. Read types with the TypeScript
compiler API only (`checker.getTypeAtLocation`, `TypeFlags.StringLike`,
`type.isUnion()`, `type.isIntersection()`,
`checker.getBaseConstraintOfType`), as the recursion modules do; see R7.

Message: "Join strings with String.ReducerConcat.combineAll([...]), or a
template literal with text and string expressions."

## Rulings

- R1 (coordinator, settled): one `rigor` plugin object holds both rules
  and is registered in the `**/*.ts` block; the `${sourceRoot}/**/*.ts`
  block keeps `rigor/no-unbounded-recursion` as now but no longer
  declares the plugin. ESLint flat config refuses two different
  objects under one plugin name, so do not register a second `rigor`.
  `rigor/no-string-concatenation` is set to `error` in the `**/*.ts`
  block and `off` in the `testFiles` block.
- R2 (coordinator, settled): add `concat.rule.js` to every runtime
  inventory: `bundle.json`, `bundle.verify.js` `runtimeFiles`,
  `checks/effect-v4-lint/bundle-preflight.py` and
  `checks/effect-v4-lint/consumer-lock.json`, with its SHA-256; refresh
  the digests of every file that changes, `eslint.rules.js` included.
  Update any count of runtime files you find in docs or checks.
- R3 (coordinator, settled, task review F12): report whenever either
  operand is string-like, including a string-like operand paired with
  `any`, `unknown` or a number. Not reported only when neither operand
  is string-like (`any + any`, `any + number`, `number + number`); the
  README states this blind spot. Only `number + number` is a clean
  control: `restrict-plus-operands` reports `any` operands, so the `any`
  cases are exact must-fail fixtures that list the existing reports and
  no `rigor/no-string-concatenation` report (task review F3).
- R4 (coordinator, settled): do not suppress the new rule where
  `restrict-plus-operands` also fires. A mixed case such as
  `"a:" + n` with a number `n` gets both reports, and its exact fixture
  lists both. A consumer that turns `restrict-plus-operands` off still
  gets this rule: the fixture `eslint.config.js` adds a block that turns
  `restrict-plus-operands` off for one fixture file, and that file's
  mixed case still reports the new rule (task review F5).
- R7 (coordinator, settled, task review F1): `concat.rule.js` imports
  only `typescript` and Node built-ins, like every existing runtime
  module. Do not import `@typescript-eslint/type-utils`,
  `ts-api-utils` or any other package, and do not change
  `package.json`, `bun.lock`, `anchors.json` or `versions.ts`.
- R8 (coordinator, settled, task review F2): as in S09a1, verify the
  bundle on a temporary copy of the tracked bundle files plus the
  candidate files; the supervisor worktree's untracked `.claude`
  directory is outside the inventory.
- R5 (coordinator, settled, task review F5): give compilable, lint-clean
  replacements as clean fixtures, in a core layer where possible:
  `String.ReducerConcat.combineAll([a, b])` for strings; a template
  literal with text and string expressions; for a number operand, a
  template or `combineAll` over an explicit conversion (for example
  `n.toString()`), because `restrict-template-expressions` reports a
  bare number in a template. If a form you chose fails the
  coordinator's run, the correction replaces it; the README names the
  forms that passed.
- R6 (coordinator, settled): the README sentence S09a1 added ("String
  joins with `+` require review for now.") is replaced by the rule, its
  message, its blind spots and the note that `restrict-plus-operands`
  already covers mixed operands.
- No ESLint inline suppression, no lint-disable comment, and no existing
  test or expectation loosened. Where the new rule fires in an existing
  fixture or recursion project, add the report to that file's expected
  list and list every such file in the handoff (as S09a1's T3 and T3b).

## Tests

New fixtures use the exact assertions S09a1 added (`exactMustFail`):
each expected report matched once, nothing extra.

Isolation (task review F4): exact matching pairs reports by file, rule,
message and severity; it ignores the line. So each fixture that proves
a type alternative holds exactly one `+` whose only string-like operand
has that type, the other operand is not string-like (a number, or `any`
with its listed `restrict-plus-operands` report), and the operand has a
declared type that control flow cannot narrow, so the checker sees that
type at the operator. One alternative per file.

| Fact | Counterexample the test must catch |
|---|---|
| `string + string` (two variables) reports | a rule that only checks literal operands passes it |
| a string-like operand on the left only, and on the right only | a rule that checks one side only misses one |
| `+=` with a string-like left side, and with a string-like right side only (left `any`) | a rule that visits BinaryExpression only, or checks only the left of `+=`, misses one |
| a string literal type operand | a test for `TypeFlags.String` alone misses it |
| a template literal type operand | as above |
| a string mapping type operand (`Uppercase<string>`) | as above |
| a string enum member operand (list any existing report on the enum declaration) | as above |
| a union containing `string` | a test of the whole type's flags misses it |
| a branded string (intersection) | a union-only walk misses it |
| a union whose string-like member is an intersection | a walk that does not recurse misses it |
| `T extends string`, and `T extends string \| number` | a test without the constraint, or without recursion into it, misses one |
| `T extends number` plus a number stays clean | a rule that treats every type parameter as string-like reports it |
| string + `any`, string + `unknown`, string + number report the new rule with their existing reports (R3, R4) | a rule requiring both sides string-like misses them |
| the mixed case still reports with `restrict-plus-operands` off for its file (R4) | a rule that defers to `restrict-plus-operands` misses it |
| `number + number` and string comparisons (`a === b`) stay clean | a rule that reports every `+` or every binary operator on strings fails the clean control |
| `any + any` and `any + number` report only their existing diagnostics (R3) | a rule that reports `any` as string-like adds a report and fails the exact match |
| replacements (R5) compile and lint clean | the identity typecheck (`tsconfig.identities.json`, extended to the new replacement file) and a clean control fail otherwise |
| exempt in `test/**` and in `tools/fixtures-data/**` | a mutant that removes the `off` in the test block fails both, each with a named assertion |
| reaches tools and a non-core layer | a mutant that moves the rule's `error` into the `${sourceRoot}/**/*.ts` block fails the tools case with a named missing-report assertion |

Mutants (task review F6): each row that names a code path gets a
`test-run.sh` mutant that removes that path (left side, right side,
`+=`, each flag kind, the union walk, the intersection walk, the
recursion, the constraint, the test-block `off`, the block that sets
the rule) and must fail on its fixture with the named assertion, as
S09a1's identity mutants do (`test-run.sh:296-318`). Each mutant leaves
the ESLint configuration valid (for example it changes a `files` glob or
a rule setting, never the plugin object), so it reaches the lint
assertion and not a configuration error. A compiler-error mutant plants
a type error in the new replacement fixture and must fail the identity
typecheck. Update the pinned counts in `checks/effect-v4-lint/README.md`,
`test-run.sh`'s summary regex and `CHANGELOG.md`; `run.sh` derives its
fixture summary from `expected.json`.

## Done when

The implementer cannot run Bun in the delegated runner. It writes code
and tests, runs the Python gates it can, and lists what it did not run
and every count it changed. The coordinator runs every
`checks/*/run.sh` and `test-run.sh` under Bun 1.5.0 on a git checkout of
the kept tree, with `CI` unset and with `CI=true`, plus the repository
gates and `tell_lint.py` on each changed prose file, and records the
results as rulings before each review. RED evidence (task review F7):
the coordinator copies the kept tree, restores
`skills/effect-v4/lint/` (removing `concat.rule.js`),
`checks/effect-v4-lint/bundle-preflight.py` and
`checks/effect-v4-lint/consumer-lock.json` to S09a1 (2797523), keeps the
candidate fixtures and `expected.json`, runs `checks/effect-v4-lint/run.sh`
with `CI` unset, and records that it fails at the lint-fixtures stage
with every expected `rigor/no-string-concatenation` report missing.
After the gate, the coordinator lints a read-only scratch copy of
Fourth Out with the candidate bundle and reports the new findings by
rule.

## Task review

Codex task review mxxgurv2-vg6qv (2026-12-21, tarlatan 0.3.15): 7
findings, 6 major, all real and checked against the cited lines; none
needed the owner. Settled above: F1 by R7 (the runtime modules import
only `typescript` and Node built-ins); F2 by R8; F3 in R3; F4 in
"Isolation"; F5 in R4 and the test table; F6 in "Mutants"; F7 in
"Done when". The review also found that two existing exact fixtures,
`checks/effect-v4-lint/fixtures/tools/identity-fold-string.ts:2` and
`identity-fold-template.ts:2`, will gain one report each; add them to
`expected.json` and list them in the handoff. Their exempt counterparts
in `tools/fixtures-data/identity-exempt.ts` stay clean.
