# S09a task: lint bare identity values and string concatenation

Approved task (owner, 2026-12-20: "Approved for all"). Tranche
`rigor-identities`. Base: the commit that adds this file on the local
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
4. String concatenation with `+` or `+=`, type-resolved: a new typed
   rule in the existing `rigor` plugin (for example
   `rigor/no-string-concatenation`) that reports a `+` or `+=` whose
   left or right operand has a string-like type (`string`, a string
   literal type, a template literal type, or a union containing one) as
   reported by the TypeScript checker. It catches `"/" + mark`,
   `record + "\n"` and two string variables. Message:
   `String.ReducerConcat.combineAll([...])`. Operands typed `any` or
   `unknown` are not reported and are listed as a blind spot.

## Must stay clean (clean fixtures)

- An empty class body (`class X extends Data.TaggedError("X")<{}> {}`)
  and an empty struct's fields (`Schema.TaggedStruct(tag, {})`).
- A `0`, `1` or `2` that is a count, index or bound: `outs: 0`,
  `count === 0`, a default parameter `recordIndex = 0`,
  `Schema.isGreaterThan(0)`.
- A join with a real separator: `Arr.join(advances, ";")`.
- A template literal with text and expressions
  (`` `info,${key},${value}` ``). The README says templates stay
  allowed and why.
- A non-empty string token: `"*"`, `"/TH"`.
- Number addition: `a + b` with numbers, including a numeric literal.
- Every rule's must-fail case placed under the fixture's `testFiles`:
  no report.
- Each replacement in the tables above, as a clean fixture that
  compiles with effect 4.2.1 and lints clean.

## Rulings

- T1 (coordinator, settled): rules 1-3 go into a new group in
  `baseGroups` and not in `testGroups`, so they reach tools and every
  layer but not tests. Rule 4 is enabled in the `**/*.ts` block and
  turned off in the `testFiles` block. Vocabulary module blocks keep
  them, since they rebuild from `baseGroups`.
- T2 (coordinator, settled): a new runtime module for rule 4 is added
  to `skills/effect-v4/lint/bundle.json`, `bundle.verify.js`
  `runtimeFiles`, `checks/effect-v4-lint/bundle-preflight.py` and
  `checks/effect-v4-lint/consumer-lock.json`, and the runtime file
  count in the READMEs is updated.
- T3 (coordinator, settled): the recursion fixture projects lint with
  the full config. Where a new rule fires in one of them, update that
  project's expected other-rule reports and list every such project in
  the handoff with the new reports. Do not edit fixture sources to
  avoid a report.
- T4 (coordinator, settled): `README` for the lint
  (`skills/effect-v4/lint/README.md`) states the rules, each message,
  the blind spots (a counter started with `let total = 0` or `offset = 0`,
  which syntax cannot tell from an index; operands typed `any` or
  `unknown`; an identity behind a badly named constant), and that
  `testFiles` must list test code only, since production tooling listed
  there escapes these rules. `skills/effect-v4/SKILL.md`, "Identity
  values have names", says the lint now enforces it.
- T5 (coordinator, settled): release level follows `CHANGELOG.md`'s
  policy: a project that re-vendors sees new errors and must fix them,
  so this is a major release, `## v5.0.0` above `## v4.1.0`. The
  section says what re-vendoring projects will see and that they fix it
  in the same change. It cites no precise Fourth Out counts (the
  coordinator measures them after the gate).
- No ESLint inline suppression, no lint-disable comment, and no existing
  test or expectation loosened.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| Each must-fail fixture reports its rule and message | dropping the selector or rule (one `test-run.sh` mutant per rule 1-4) fails the run on that fixture |
| Each clean control is clean | a clean fixture that reports anything fails |
| Test files are exempt | a mutant that adds the identity group to `testGroups` fails on the test fixture |
| Rule 4 is type-resolved | two string variables are reported; two numbers are not; a mutant that checks only literal operands fails on the two-variable fixture |
| Replacements compile | `tsc --noEmit` on the fixture project passes with the clean fixtures (add it to `run.sh` if it does not already run) |
| Bundle integrity | bundle preflight and the consumer lock pass with the new module |
| No other change | every existing fixture, recursion project, count and mutant still passes, apart from T3's listed updates |

Update the pinned counts in `checks/effect-v4-lint/README.md`,
`run.sh`'s summary, `test-run.sh`'s summary regex and `CHANGELOG.md`.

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

(Filled after the task review.)
