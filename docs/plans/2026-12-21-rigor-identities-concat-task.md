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
parameter whose constraint is string-like. Use typescript-eslint's
helpers (`getConstrainedTypeAtLocation`, `isTypeFlagSet`, `tsutils`
union and intersection walks) rather than hand-written flag tests.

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
  README states this blind spot.
- R4 (coordinator, settled): do not suppress the new rule where
  `restrict-plus-operands` also fires. A mixed case such as
  `"a:" + n` with a number `n` gets both reports, and its exact fixture
  lists both. A consumer that turns `restrict-plus-operands` off still
  gets this rule.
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

| Fact | Counterexample the test must catch |
|---|---|
| `string + string` (two variables) reports | a rule that only checks literal operands passes it |
| a string literal on the left, and on the right only | a rule that checks one side only misses one |
| `+=` with a string-like left side reports | a rule that visits BinaryExpression only misses it |
| a template literal type operand reports | a test for `TypeFlags.String` alone misses it |
| a union containing `string` reports | a test of the whole type's flags misses it |
| a branded string (intersection) reports | a union-only walk misses it |
| a constrained type parameter (`T extends string`) reports | a test without the constraint misses it |
| string + `any`, string + `unknown`, string + number report (R3, R4: with their `restrict-plus-operands` reports) | a rule requiring both sides string-like misses them |
| `number + number`, `any + any`, `any + number` stay clean | a rule that reports every `+` fails the clean control |
| replacements (R5) compile and lint clean | the identity typecheck (`tsconfig.identities.json`, extended to the new replacement file) and a clean control fail otherwise |
| exempt in `test/**` and `tools/fixtures-data/**` | a mutant that removes the `off` in the test block fails those cases |
| reaches tools and a non-core layer | a mutant that registers the rule only under `sourceRoot` fails the tools case |

Each row that names a code path gets a `test-run.sh` mutant that removes
that path (one side, `+=`, the template-literal flag, the union walk,
the intersection walk, the constraint, the test-block `off`, the
registration block) and must fail on its fixture. Update the pinned
counts in `checks/effect-v4-lint/README.md`, `run.sh`'s summary,
`test-run.sh`'s summary regex and `CHANGELOG.md`.

## Done when

The implementer cannot run Bun in the delegated runner. It writes code
and tests, runs the Python gates it can, and lists what it did not run
and every count it changed. The coordinator runs every
`checks/*/run.sh` and `test-run.sh` under Bun 1.5.0 on a git checkout of
the kept tree, with `CI` unset and with `CI=true`, plus the repository
gates and `tell_lint.py` on each changed prose file, and records the
results as rulings before each review. RED evidence: the new fixtures
linted with the S09a1 bundle (2797523) report nothing from the new rule.
After the gate, the coordinator lints a read-only scratch copy of
Fourth Out with the candidate bundle and reports the new findings by
rule.
