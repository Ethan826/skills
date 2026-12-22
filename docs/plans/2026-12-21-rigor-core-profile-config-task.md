# S09b1a task: a dependency-free TypeScript profile builder

Approved task (owner, 2026-12-21: "Approved as to all 4", which covers
S09b1 after v5.0.0; S09b direction and Hodos as first consumer approved
the same day). Tranche `rigor-core-config`. Base: the commit that adds
this file on branch `rigor-core-profile`, from main b04148e (v5.0.0).

S09b1 is split. This slice (S09b1a) adds the builder, its option
validation, the shared rule composition, the legacy parity check and
the no-Effect check project. S09b1b adds Effect roots and their
overlay, and the generic rule families that need new detection
(canonical identity definitions, native operations on exact receivers,
the generic string-concatenation message, escape-hatch coverage).
S09b2 to S09b4 follow. No slice is a released profile; do not describe
this one as complete.

Provenance (coordinator-verified; the local copies are git-ignored and
every operative requirement is restated here): the S09b plan
`docs/plans/2026-12-21-rigor-typescript-core-profile-plan.local.md`
and its S09b1 draft
`docs/plans/2026-12-21-rigor-typescript-core-profile-config-task.local.md`.

## Problem (observed at b04148e)

`skills/effect-v4/lint/eslint.rules.js` exports `effectModules` (`:108`)
and `buildConfig` (`:274`). `buildConfig` builds one config for Effect
projects: `baseGroups` (`:416`: loops, collections, failures,
asynchrony, effectBans, parsing, literalSchemas, identities),
`coreOnly` (`:417`: nullish, nativeCollections), `testGroups` (`:418`)
and the native-method bans (`:420-438`), then returns `defineConfig`
(`:460`). Several messages prescribe Effect:
`Use Array.map / filter / Effect.forEach, not for.` (`:155-161`),
`Use Effect.try / Effect.catchTag, not try/catch.` and
`Use Effect.fail with a tagged error, not throw.` (`:174-190`),
`JSON.parse and JSON.stringify throw; use Schema.fromJsonString.`
(`:201-204`).

A project whose core has no Effect dependency (Hodos is the first) cannot
use this config: the core-only groups require Effect primitives, and
clearing `coreLayers` would silently weaken it. The bundle itself never
imports `effect` at run time (imports at `:93-100` are `@eslint/js`,
`eslint-plugin-functional`, `eslint/config`, `typescript-eslint`,
`node:fs` and three local modules), so a plain consumer is possible.

Base facts at b04148e (tree 6c2efea): `bundle.json` SHA-256
aebb05a68e5890351df0abdea0e414cb7aac4f5f9e2b6421ac49a99162dbb6d7;
`checks/effect-v4-lint/consumer-lock.json` SHA-256
8c0fbdcc160dbd793692c3be159ccc88ebc43f1692732b1354b5fce547cbbc3d; 25
runtime files in `bundle.verify.js` `runtimeFiles`; effect-v4-lint
check: 97 must-fail fixtures (194 reports, 4 notices), 25 clean
controls, 171 mutation cases. Pins: `@eslint/js` 10.0.1, `eslint`
10.16.0, `eslint-plugin-functional` 10.0.1, `typescript` 6.0.3,
`typescript-eslint` 8.74.0, `effect` 4.2.1 (legacy check only).

## Input domain

- Legacy callers of `buildConfig`: every existing option and fixture.
  Their effective config must not change.
- New callers of `buildTypeScriptConfig(options)` with the option
  schema below. Anything outside it is refused with a `TypeError` whose
  message starts `buildTypeScriptConfig: ` and names the option path
  (for example `buildTypeScriptConfig: toolRoots[1] contains ..`), at
  config build time. Nothing is defaulted except as listed.
- TypeScript files under the consumer's `tsconfig`, with type
  information.

## Option schema (`buildTypeScriptConfig`)

Required: `tsconfigRootDir`, `layers`, `coreLayers`, `externalImports`,
`testImports`. Every other key is optional with the default shown. Any
key not listed is refused.

- `tsconfigRootDir`: a string, resolved with `realpathSync` as
  `buildConfig` does (`eslint.rules.js:289`).
- `sourceRoot` (default `"src"`), `testRoot` (default `"test"`): a
  root is a nonempty project-relative POSIX path whose segments match
  `^[A-Za-z0-9_][A-Za-z0-9_.-]*$` and are not `.` or `..`; no leading
  `/`, no backslash, no empty segment, no glob character.
- `toolRoots` (default `[]`): a list of roots as above, no duplicates.
- Containment: `sourceRoot`, `testRoot` and each tool root must be
  pairwise disjoint (neither equal to nor inside another).
- `layers`: a record with at least one key; each key matches
  `^[a-z][a-z0-9-]*$` (keys are used in file globs and import
  patterns); each value is a list of declared keys.
- `coreLayers`: a nonempty list of declared keys, no duplicates.
- `externalImports`: a record with exactly the keys of `layers`, each a
  list of module names, no duplicates. `testImports`: a list of module
  names, no duplicates. A module name is `node:` plus a builtin name
  from `node:module`'s `builtinModules`, or an npm package name
  (`^(@[a-z0-9-~][a-z0-9-._~]*/)?[a-z0-9-~][a-z0-9-._~]*$`), optionally
  followed by `/` and a subpath; no `*`. An `effect` or `effect/...`
  entry for a core layer is refused. This slice validates these lists
  and does not enforce them; graph enforcement is S09b2.
- `identities` (default `[]`): a list of `{ kind, file, exportName }`
  with `kind` one of `"empty-string"`, `"empty-readonly-array"`,
  `file` a root-shaped path ending `.ts`, `exportName` matching
  `^[A-Za-z_$][A-Za-z0-9_$]*$`, at most one entry per kind. Shape
  only; S09b1b enforces it.
- `vocabularies` (default `[]`): a list of `{ constant, module, names }`
  with `constant` an identifier, `module` a root-shaped path ending
  `.ts`, `names` a nonempty list of distinct strings; no two entries
  share a `constant`.
- `boundedRecursions` (default `[]`): validated by `requireApprovals`
  as in `buildConfig`.
- `project` (default `["./tsconfig.json"]`): a nonempty list of
  relative paths ending `.json`.
- `effectRoots` is not accepted in this slice (S09b1b adds it).

## Scope of each rule in the generic profile

| Group or rule | Generic non-test files | Generic test files (`testRoot`) | Notes |
|---|---|---|---|
| loops (`:155-161`) | error, generic messages | off | owner, 2026-12-21: tests relax loops, `let` and mutation as in `buildConfig` |
| `TryStatement`, `ThrowStatement` (`:175-176`) | error, generic messages | error | |
| `instanceof`, `_tag` reads and tests (`:177-189`) | not applied | not applied | Effect-specific: plain TypeScript discriminates on `_tag` |
| collections: `array[0]`, `.length` (`:163-172`) | not applied | not applied | Effect-specific; S09b1b decides the generic form |
| asynchrony (`:191-199`) | error, same messages (they name no Effect API) | error | |
| JSON (`:201-204`) | error, generic message | error | |
| effectBans, literalSchemas, nullish, nativeCollections, native-method bans, throwing Schema imports | not applied | not applied | Effect overlay, S09b1b |
| identities, string concatenation (S09a) | not applied | not applied | generic forms in S09b1b |
| vocabulary bare-name bans (`bareNamesExcept`) | error, same mechanism | error | |
| layer import rule and core platform-import ban | error | not applied | test layer edges come in S09b2 |
| recursion rule under `sourceRoot`, `no-magic-numbers` | as in `buildConfig` | as in `buildConfig` | |
| `**/*.ts` block settings (`:462-497`: `ban-ts-comment`, `consistent-type-assertions`, `no-non-null-assertion`, `array-type`, `func-style`, `prefer-arrow-callback`, `noInlineConfig`, `functional/no-throw-statements`) | error | error | |
| `functional/no-loop-statements`, `functional/no-let`, `functional/immutable-data` | error | off | as in `buildConfig`'s test block |

## Rulings

- R1 (coordinator, settled; task review F1, F4): `buildConfig` and
  `effectModules` keep their names and behavior, including the test
  and vocabulary blocks that replace the restricted-syntax list.
  The coordinator committed `checks/effect-v4-lint/effective-config.ts`
  and its output for the b04148e bundle,
  `checks/effect-v4-lint/effective-config.json` (the SHA-256 of each
  rule's canonical setting, plus linter options, for nine sample files
  covering core, vocabulary, non-core, facade, both test globs and
  tools; identical with `CI` unset and `CI=true`). The script replaces
  the project's real path with `<project>` before hashing, so the
  output is the same in any checkout. Do not edit either file. `checks/effect-v4-lint/run.sh` gains a step that runs the
  script on the fixture project with the candidate bundle. The step
  passes only when the output equals the committed JSON byte for byte;
  otherwise it fails and lists every differing file and rule.
- R2 (coordinator, settled): new module `typescript-common.rules.js`
  holds the selectors and rule settings shared by both profiles, each
  defined once, with a message per dialect. The Effect dialect keeps
  today's exact text; the generic dialect names no Effect API (for
  example `Use a named combinator such as Array.prototype.map or
  reduce.` and `Return a failure value; do not throw.`).
  `eslint.rules.js` builds its groups from it. Shared this slice: the
  rows of the scope table marked error.
- R3 (coordinator, settled): new module `typescript-profile.js` exports
  `buildTypeScriptConfig`, re-exported from `eslint.rules.js`. It
  imports no `effect` module, directly or through a local module, and
  applies exactly the scope table.
- R4 (coordinator, settled; task review F4): in the new profile, no
  block sets `no-restricted-syntax` to a list that drops a group an
  earlier block applied to the same file, except the test block's
  relaxation of loops in the scope table. `buildConfig` keeps its
  present replacements (R1).
- R5 (coordinator, settled; task review F9): no `CHANGELOG.md` entry in
  this slice; `scripts/changelog_gate.py` refuses `## Unreleased`, and
  the entry comes with the release (S09b4).
- R6 (coordinator, settled): add each new runtime module to every
  runtime inventory: `bundle.json`, `bundle.verify.js` `runtimeFiles`,
  `checks/effect-v4-lint/bundle-preflight.py`,
  `checks/effect-v4-lint/consumer-lock.json`, with SHA-256 from
  `python3 -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())'`.
  No placeholder digest.
- R7 (coordinator, settled; task review F6, F10, F11): new check
  `checks/typescript-core-lint/`. Its `package.json` and `bun.lock` are
  committed by the coordinator (the pins of `checks/effect-v4-lint`
  without `effect`; the resolved lockfile differs only by
  `effect@4.2.1`); do not edit them. Add:
  - `run.sh` and `test-run.sh` modeled on `checks/effect-v4-lint`
    (`--deps DIR` reuse; bundle preflight with
    `checks/effect-v4-lint/bundle-preflight.py`; a pinned summary line
    with its own counts);
  - a fixture project using `buildTypeScriptConfig`, with its own
    `expected.json` and exact matching: each expected report (rule,
    whole message, severity 2) matched once, expected notices
    (inline directives) matched exactly, expected recursion reports
    listed like any other rule, nothing extra. Negative fixtures may
    contain the suppression comments and directives they test;
  - a workflow `.github/workflows/check-typescript-core-lint.yml`
    modeled on `check-effect-v4-lint.yml`, triggered by changes to
    `checks/typescript-core-lint/**`, `skills/effect-v4/lint/**`,
    `checks/effect-v4-lint/bundle-preflight.py` and its own file.
- R8 (coordinator, settled): the plain project has no Effect: `run.sh`
  fails if `node_modules/effect` exists after install, and if any
  bundle module resolves `effect` when loaded. A test-run mutant that
  adds `import "effect"` to `typescript-common.rules.js` refreshes the
  bundle digests (as `checks/effect-v4-lint/plant-bundle-digest.py`
  does), so preflight passes and the run fails at module resolution.
- R9 (coordinator, settled; task review F8): existing
  `checks/effect-v4-lint/test-run.sh` mutants whose target text moves
  to `typescript-common.rules.js` are retargeted to the new location
  with the same expected failure and the same count; list each one in
  the handoff. The R1 step adds to the pinned summary there; update
  its regex and the check README.
- R10 (coordinator, settled; task review F11): `skills/effect-v4/lint/README.md`
  gains a section for `buildTypeScriptConfig`: what it enforces now
  (the scope table), what S09b1b to S09b4 still add, and that it needs
  no `effect` package. The existing install steps stay for
  `buildConfig`.
- No ESLint inline suppression or lint-disable comment outside the
  negative fixtures that test them, no existing test or expectation
  loosened, no change to the existing effect-v4 fixtures or their
  counts.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| `buildConfig` unchanged (R1) | the R1 step fails on a candidate whose shared module changes one legacy message; a test-run mutant doing exactly that fails it, and the same message is asserted by a legacy fixture, which also fails |
| each generic message | one fixture per generic message (for, for-in, for-of, while, do-while, try, throw, JSON) expecting exactly that message; a mutant that swaps one selector to its Effect message fails its fixture |
| asynchrony, recursion, magic numbers | one fixture each with its exact report |
| layer edges and the core platform ban | a forbidden layer import reports; `node:fs` in a core file reports; the same import in a non-core layer is clean |
| vocabulary bans | a bare vocabulary name outside its module reports; inside its module it is clean |
| non-default roots | a second fixture config with `sourceRoot`, `testRoot` and a tool root not at their defaults applies the same rows to the moved files |
| tests relax only what the table says | a test file with a loop, `let` and mutation is clean; the same file with `throw`, `await` or a `@ts-ignore` reports each |
| deferred rules are absent | a clean generic file uses `_tag`, `instanceof`, `array[0]`, `.length`, `""`, `[]` and string `+`; it reports nothing |
| option validation | one case per refusal: unknown key, missing required key, wrong type, empty `layers`, undeclared layer in an edge, bad layer key, empty or duplicate `coreLayers`, root with `..`, absolute root, glob root, backslash root, empty segment, overlapping roots, duplicate tool root, extra or missing `externalImports` key, wildcard or malformed module name, `effect` in a core layer's list, `effectRoots` given, malformed identity entry, two identities of one kind, duplicate vocabulary constant; each asserts the named message; a mutant that removes one check lets its case through and fails |
| no Effect (R8) | the `import "effect"` mutant fails at resolution |
| bundle integrity | preflight and consumer lock pass; a digest mismatch in each new module fails |

## Done when

The implementer cannot run Bun or install packages. It writes code,
fixtures and tests, runs the Python gates it can, computes digests
with `hashlib`, and lists what it did not run and every count it
changed. The coordinator runs `checks/effect-v4-lint` and
`checks/typescript-core-lint` (`run.sh`, `test-run.sh`) on a git
checkout of the kept tree with `CI` unset and with `CI=true`, the
repository gates and `tell_lint.py` on changed prose, and records the
results as rulings before each review. RED evidence: a copy of the
kept tree with `skills/effect-v4/lint/`,
`checks/effect-v4-lint/bundle-preflight.py` and
`checks/effect-v4-lint/consumer-lock.json` restored to b04148e runs
`checks/typescript-core-lint/run.sh` and fails because
`buildTypeScriptConfig` is not exported.

## Task review

Codex task review mxxxlo1k-bi18hp (2026-12-21): 11 findings, 10 major,
all real. Owner decision: generic tests relax loops, `let` and
mutation as `buildConfig` does (scope table). Coordinator: the Effect
overlay and `effectRoots` move to S09b1b (removes F10's mixed project
and part of F5 and F7); F1 by R1's committed oracle; F2 and F3 in the
option schema; F4 in R1 and R4; F5 in the scope table; F6 and F11 in
R7 and R10; F7 in the test table; F8 in R9; F9 in R5.
