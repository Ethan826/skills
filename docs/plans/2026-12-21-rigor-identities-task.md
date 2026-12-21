# S09a1 task: lint bare identity values (syntax rules)

Approved task (owner, 2026-12-20: "Approved for all"). Tranche
`rigor-identities`. Split after the task review: this slice (S09a1)
adds rules 1-3; the typed string-concatenation rule (former rule 4)
moves to S09a2, staged in
`docs/plans/2026-12-21-rigor-identities-concat-task.local.md`. Both
ship in one v5.0.0. Base: the commit that adds this file on the local
branch `rigor-identities`, from main 32c9edd (v4.1.0).

Provenance (coordinator-verified; the local copy is git-ignored, and
every operative requirement is restated here): Part 1 of the Fourth Out
coordinator's draft, `docs/plans/2026-12-18-fourth-out-identity-lint-spec.local.md`
(SHA-256 6247d3ca...), and the plan in
`docs/plans/2026-12-18-engineering-execution.local.md:209-229`.

## Problem (observed)

v2.7.0 made a bare identity value a magic constant
(`skills/effect-v4/SKILL.md`, "Identity values have names"). No lint
enforces it. In Fourth Out, which vendors the reference config, a review
found counters starting at a bare `0` and string joins with `+` in code
written after the rule was in its AGENTS.md. The prose rule alone did
not stop them.

The reference config (`skills/effect-v4/lint/eslint.rules.js`) applies
`no-restricted-syntax` groups to every `.ts` file (block at
`:397-424`, `baseGroups`), adds `coreOnly` groups in core layers
(`:148-155`), and swaps in `testGroups` for `testFiles` (`:169-180`).
A typed `rigor` plugin already hosts `rigor/no-unbounded-recursion`
(`:425-429`).

Fourth Out's config (`/Users/ethan/Desktop/fourth-out/eslint.config.js:78`,
read-only) lists `tools/chadwick/**/*.ts` in `testFiles`, so its
production tooling gets the test relaxations.

## Input domain

- Every non-test `.ts` file a consumer lints: source layers and tools
  alike. Files matched by `testFiles` are exempt from these rules,
  because their literals are test data.
- TypeScript under the consumer's `tsconfig`, with type information
  (the config is already type-checked).
- Code the syntax cannot classify (below, "Blind spots") stays a review
  item, stated in the lint README.

## Rules to add (all severity 2, messages name the replacement)

1. Empty string as a value: `Literal[value=""]` and an empty template
   literal (no expressions, empty raw text). Not in type positions.
   Must-fail fixtures for each of the eight Fourth Out contexts, reduced
   from these real lines:

   | Context | Real example | Replacement in the message |
   | --- | --- | --- |
   | match or `getOrElse` fallback | `onNone: () => ""`; `Option.getOrElse(x, () => "")` | `String.empty` |
   | conditional branch | `flag ? "*" : ""` | `Boolean.match` with `String.empty` |
   | join with nothing between | `Arr.join(xs, "")`, `xs.join("")` | `String.ReducerConcat.combineAll` |
   | nullish fallback | `row.EVENT_CD ?? ""` | an `Option`, or `String.empty` |
   | emptiness test | `s === ""`, `s !== ""` | `String.isEmpty`, `String.isNonEmpty` |
   | removal | `s.replaceAll(".", "")`, `String.replace(t, /x/u, "")` | the same call with `String.empty` |
   | table value meaning no token | `[results.FieldedOut]: ""` | `String.empty` |
   | result or return of nothing | `Result.succeed("")` | `Result.succeed(String.empty)` |

   At least three distinct messages: the emptiness test, the join, and
   the general `String.empty` case.
2. Empty array literal as a value: `ArrayExpression[elements.length=0]`
   (`sources: []`, `() => []`). Message: `Arr.empty()` (the `Array`
   module or its configured alias).
3. A fold seeded with a bare identity: a seed of `0`, `1`, `true`,
   `false`, `""`, `[]` or `{}` in
   - the method form `xs.reduce(f, seed)` and `xs.reduceRight(f, seed)`;
   - Effect's data-first `Array.reduce(xs, seed, f)` (three arguments,
     seed second) and data-last `Array.reduce(seed, f)` (two arguments,
     seed first), for `Array` and its configured aliases, and the same
     for `reduceRight` and for `Iterable.reduce`.
   Real: `Arr.reduce(0, Math.max)`. Message: the reducer's `combineAll`
   (`Number.ReducerSum`, `Number.ReducerMax` and so on), or a named seed
   where the domain fixes one.
(Rule 4, string concatenation, is S09a2.)

## Must stay clean (clean fixtures)

- An empty class body (`class X extends Data.TaggedError("X")<{}> {}`)
  and an empty struct's fields (`Schema.TaggedStruct(tag, {})`).
- A `0` or `1` that is a count, index or bound: `outs: 0`,
  `count === 0`, a default parameter `recordIndex = 0`,
  `Schema.isGreaterThan(0)`. (A bare `2` stays a `no-magic-numbers`
  error, `eslint.rules.js:426-434`; do not loosen it.)
- A join with a real separator: `Arr.join(advances, ";")`.
- A template literal with text and expressions
  (`` `info,${key},${value}` ``). The README says templates stay
  allowed and why.
- A non-empty string token: `"*"`, `"/TH"`.
- Every rule's must-fail case placed under the fixture's `testFiles`:
  no report.
- Each replacement in the tables above, as a clean fixture that
  compiles with effect 4.2.1 and lints clean.

## Rulings

- T1 (coordinator, settled): rules 1-3 go into a new group in
  `baseGroups` and not in `testGroups`, so they reach tools and every
  layer but not tests. Vocabulary module blocks keep them, since they
  rebuild from `baseGroups`. Keep the existing mutant that depends on
  `baseGroups`' current last entry working (append the new group so
  that entry's anchor still matches, or update the mutant to the same
  strength) (task review F11).
- T2 (coordinator, settled): `eslint.rules.js` changes, so refresh its
  digest in `bundle.json` and `consumer-lock.json`. No new runtime
  module in this slice.
- T3 (coordinator, settled): the recursion fixture projects lint with
  the full config. Where a new rule fires in one of them, update that
  project's expected other-rule reports and list every such project in
  the handoff with the new reports. Do not edit fixture sources to
  avoid a report.
- T3b (coordinator, settled, task review F11): T3 also covers the
  ordinary fixtures under `checks/effect-v4-lint/fixtures` that gain a
  report from rules 1-3 (for example `class-push.ts`,
  `native-evasions.ts`, `native-array-iterate.ts`): add each new report
  to `expected.json` explicitly and list them in the handoff.
- T4 (coordinator, settled): `README` for the lint
  (`skills/effect-v4/lint/README.md`) states the rules, each message,
  the blind spots (a counter started with `let total = 0` or `offset = 0`,
  which syntax cannot tell from an index; an identity behind a badly
  named constant; string joins with `+`, which S09a2 covers), and that
  `testFiles` must list test code only, since production tooling listed
  there escapes these rules. Also list as review items what the lint
  does not detect: an empty object `{}` outside a recognized fold seed,
  and numeric or Boolean identities outside recognized fold seeds; the
  SKILL.md enforcement sentence says the lint covers only the listed
  forms (task review F3). `skills/effect-v4/SKILL.md`, "Identity
  values have names", says the lint now enforces it.
- T5 (coordinator, settled): release level follows `CHANGELOG.md`'s
  policy: a project that re-vendors sees new errors and must fix them,
  so this is a major release, `## v5.0.0` above `## v4.1.0`. The
  section says what re-vendoring projects will see and that they fix it
  in the same change. S09a2 adds to the same section. It cites no precise Fourth Out counts (the
  coordinator measures them after the gate).
- No ESLint inline suppression, no lint-disable comment, and no existing
  test or expectation loosened.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| Each must-fail fixture reports its rule and message | dropping a selector fails the run on that fixture (one `test-run.sh` mutant per independent alternative below) |
| Each clean control is clean | a clean fixture that reports anything fails |
| Test files are exempt | a mutant that adds the identity group to `testGroups` fails on the test fixture |
| Replacements compile | a dedicated typecheck of the replacement fixtures passes, and a compiler-error mutant in one replacement fails it |
| Bundle integrity | bundle preflight and the consumer lock pass with the new module |
| No other change | every existing fixture, recursion project, count and mutant still passes, apart from T3's listed updates |

Update the pinned counts in `checks/effect-v4-lint/README.md`,
`run.sh`'s summary, `test-run.sh`'s summary regex and `CHANGELOG.md`.

## Task review rulings (coordinator, 2026-12-21)

- F1: the implementer may verify the bundle on a temporary copy of the
  tracked bundle plus its candidate files; the supervisor worktree's
  untracked `.claude` directory is outside the inventory.
- F4: core layers already ban `??` (`eslint.rules.js:209-212`) and
  native string methods (`:350-360`). Must-fail fixtures that need
  `??` or a native string method sit in a non-core location (a tools
  directory or the `runtime` layer). Clean replacements in core use
  core-compatible forms: `Option.fromNullishOr` and `Option.getOrElse`
  with `String.empty`, `String.replaceAll(s, ".", String.empty)`,
  `String.isEmpty`.
- F6: scope coverage. Add a tools directory to the fixture project
  (for example `fixtures/tools/`, included by the fixture tsconfig and
  linted as non-test), a must-fail case in a vocabulary module, a case
  in each of a core layer and a non-core layer, and a case under a
  configured test glob other than `test/**` (for example a fixture
  `testFiles` entry such as `tools/fixtures-data/**`). Scope mutants:
  removing the group from the base block fails the tools and non-core
  cases; adding it to `testGroups` fails the test-glob case.
- F7: independent alternatives each get a must-fail fixture and a
  discriminating mutant: `Literal[value=""]`; the empty template; a
  value position versus a type position (`type T = ""` stays clean);
  each fold seed kind (`0`, `1`, `true`, `false`, `""`, `[]`, `{}`);
  each argument position (method `reduce(f, seed)`, data-first
  `Array.reduce(xs, seed, f)`, data-last `Array.reduce(seed, f)`);
  `reduce` versus `reduceRight`; `Array` versus `Iterable`; the module
  name versus a configured alias (`Arr`). Overlap: an empty string or
  empty array that is itself a fold seed gets the fold-seed report and
  no second identity report; an empty string in an emptiness test or a
  join gets that context's message and no general one. Every node gets
  exactly one report from rules 1-3.
- F9: for the new fixtures, assertions are exact: each expected report
  is matched by exactly one actual report, and a new must-fail fixture
  has no report beyond its expected list. Existing fixtures keep their
  current assertion style unless T3b adds to them. RED evidence: the
  coordinator lints the new fixtures with the base bundle (v4.1.0) and
  records that rules 1-3 report nothing there, and runs each mutant.
- F10: replacements are type-checked by a dedicated tsconfig that
  includes only the replacement and clean identity fixtures (not the
  whole fixture corpus, whose negative fixtures and platform imports
  must keep failing as they do now), run by `run.sh`, with a mutant
  that plants a type error in one replacement and fails that typecheck.
- F2, F3, F11: see the controls list, T1, T3b and T4 above.
- F5, F8, F12 concern the string-concatenation rule and move to S09a2.

## Done when

The implementer cannot run Bun in the delegated runner. It writes code
and tests, runs the Python gates it can, and lists what it did not run.
The coordinator runs every `checks/*/run.sh` and `test-run.sh` under
Bun 1.5.0 on a git checkout of the kept tree, with `CI` unset and with
`CI=true`, plus the repository gates and `tell_lint.py` on each changed
prose file, and records the results as rulings before each review.
After the gate, the coordinator lints a read-only scratch copy of
Fourth Out with the candidate bundle and reports the new findings by
rule.

## Task review

Codex task review mxwlyivy-al9qqx (2026-12-21): 12 findings, 9 major,
all real. The coordinator split the task (S09a1 here, S09a2 staged) and
settled F1-F4, F6, F7, F9-F11 above; F5, F8 and F12 go to S09a2.
