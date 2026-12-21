# S09b1a task: a dependency-free TypeScript profile builder

Approved task (owner, 2026-12-21: "Approved as to all 4", which covers
S09b1 after v5.0.0; S09b direction and Hodos as first consumer approved
the same day). Tranche `rigor-core-config`. Base: the commit that adds
this file on branch `rigor-core-profile`, from main b04148e (v5.0.0).

S09b1 is split. This slice (S09b1a) adds the builder, its option
validation, the shared composition and the no-Effect fixture project.
S09b1b adds the generic rule families that need new detection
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
  schema below. Anything outside it (unknown keys, wrong types,
  invalid or overlapping roots) is refused with a named error at
  config build time; nothing is defaulted silently except the
  defaults listed.
- TypeScript files under the consumer's `tsconfig`, with type
  information.

## Option schema (`buildTypeScriptConfig`)

- `tsconfigRootDir`: as `buildConfig` takes it.
- `sourceRoot` (default `src`), `testRoot` (default `test`): canonical
  project-relative directory names.
- `toolRoots`, `effectRoots`: lists of canonical project-relative
  directories; empty lists allowed. A root may not be absolute or
  contain `..`, a glob character, a backslash or an empty segment. A
  root may not repeat or lie inside another root. An effect root must
  lie under a layer that is not in `coreLayers`.
- `layers`: the directed layer record `buildConfig` takes, nonempty,
  and every edge must name a declared layer; `coreLayers`: a nonempty subset.
- `externalImports`: a record with exactly one key per declared layer,
  each a list of exact module names (no defaults, no wildcards);
  `testImports`: a list of exact module names. This slice validates
  their shape and refuses an `effect` or `effect/` entry for a core
  layer. Graph enforcement is S09b2; do not claim it.
- `identities`: a list of `{ kind: "empty-string" |
  "empty-readonly-array", file, exportName }`; this slice validates the
  shape only (S09b1b enforces it).
- `vocabularies`, `boundedRecursions`, `project`: the same meaning and
  validation as in `buildConfig`.

## Rulings

- R1 (coordinator, settled): `buildConfig` and `effectModules` keep
  their names and behavior. For representative files (a core-layer
  source, a non-core source, a vocabulary module, a test, a tool),
  the effective config that `buildConfig` produces at b04148e and at
  the candidate is identical in every rule setting and message,
  compared with ESLint's `calculateConfigForFile`. The comparison runs
  against a temporary copy of the b04148e bundle, and the existing
  fixture corpus, counts and 171 mutants still pass unchanged.
- R2 (coordinator, settled): new module `typescript-common.rules.js`
  holds the selectors shared by both profiles, each defined once, with
  a message per dialect: the Effect dialect keeps today's exact text,
  and the generic dialect names no Effect API (for example
  `Use a named combinator such as Array.prototype.map or reduce.` and
  `Return a failure value; do not throw.`). `eslint.rules.js` builds
  its groups from it. Shared this slice: loops, try/throw, the
  asynchrony group, the JSON group, the platform-import ban for core
  layers, and the rule settings in the `**/*.ts` block
  (`ban-ts-comment`, `consistent-type-assertions`,
  `no-non-null-assertion`, `array-type`, `func-style`,
  `prefer-arrow-callback`, `functional/*`, `noInlineConfig`).
- R3 (coordinator, settled): new module `typescript-profile.js` exports
  `buildTypeScriptConfig`, re-exported from `eslint.rules.js`. It
  imports no `effect` module, directly or through a local module. Its
  config applies the shared groups with generic messages to every
  non-test `.ts` file, the recursion rule under `sourceRoot` as today,
  `no-magic-numbers` as today, and the layer import rule. Files under
  `effectRoots` also get the Effect-only groups (effectBans,
  literalSchemas and the Effect native-method and nullish bans) as an
  overlay that adds to the shared groups and never replaces them.
- R4 (coordinator, settled): no block may set `no-restricted-syntax`
  to a list that drops a group an earlier block applied to the same
  file. Compose each block's list from the shared groups plus its
  additions; a test proves that a file matched by two blocks keeps both
  sets of reports.
- R5 (coordinator, settled): the identity and string-concatenation
  rules from S09a are not part of the generic profile in this slice;
  S09b1b adds them with generic diagnostics. The README says so.
- R6 (coordinator, settled): add `typescript-common.rules.js` and
  `typescript-profile.js` (and any further runtime module) to every
  runtime inventory: `bundle.json`, `bundle.verify.js` `runtimeFiles`,
  `checks/effect-v4-lint/bundle-preflight.py`,
  `checks/effect-v4-lint/consumer-lock.json`, with SHA-256 computed by
  `python3 -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())'`.
  No placeholder digest.
- R7 (coordinator, settled): new check `checks/typescript-core-lint/`.
  The coordinator has committed its `package.json` and `bun.lock` with
  this task: the same pins as `checks/effect-v4-lint` without `effect`
  (the resolved lockfile differs only by `effect@4.2.1`). Do not edit
  either file. Add `run.sh` and `test-run.sh` modeled on
  `checks/effect-v4-lint` (`--deps DIR` reuse, exact expected reports
  from an `expected.json`, exact matching as `lint.ts` does for
  `exactMustFail`), a fixture project using `buildTypeScriptConfig`, and
  a workflow `.github/workflows/check-typescript-core-lint.yml` modeled
  on `check-effect-v4-lint.yml`.
- R8 (coordinator, settled): the plain fixture project has no Effect
  anywhere: `run.sh` fails if `node_modules/effect` exists after
  install or if any bundle module resolves `effect`. A mixed fixture
  (one effect root) runs inside `checks/effect-v4-lint`, which already
  installs Effect.
- No ESLint inline suppression, no lint-disable comment, no existing
  test or expectation loosened, no change to the existing effect-v4
  fixtures or counts.

## Tests

New fixtures use exact assertions: each expected report matched once,
nothing extra.

| Fact | Counterexample the test must catch |
|---|---|
| `buildConfig` unchanged (R1) | a shared-module change that alters one legacy message or severity fails the effective-config comparison; a mutant that changes one shared message text fails both the comparison and a legacy fixture |
| generic messages name no Effect API | a generic fixture with `for`, `throw`, `try`, `await` and `JSON.parse` gets exactly the generic messages; a mutant that swaps in the Effect dialect fails it |
| the plain project runs with no Effect (R8) | a mutant that adds `import "effect"` to a shared module fails the plain run |
| effect roots add, never replace (R3, R4) | a file under an effect root with a loop and an Effect-banned API reports both; a mutant whose overlay replaces the shared list loses the loop report |
| core layers refuse platform imports | `node:fs` in a core file reports; the same import in a declared non-core layer is clean |
| option validation refuses bad input | one case per refusal: unknown key, `..` root, glob root, overlapping roots, effect root in a core layer, `effect` in a core layer's `externalImports`, missing layer key, undeclared layer in an edge; a mutant that drops one check lets its case pass and fails |
| test files keep the safety rules | `ban-ts-comment` and `noInlineConfig` still apply under `testRoot` in the generic profile |
| bundle integrity | preflight and the consumer lock pass with the new modules; a digest mismatch fails |

Update the pinned counts in the new check's README, its `test-run.sh`
summary regex and `CHANGELOG.md` (an `## Unreleased` section; S09b1a
ships no version).

## Done when

The implementer cannot run Bun or install packages. It writes code,
fixtures and tests, runs the Python gates it can, computes digests
with `hashlib`, and lists what it did not run and every count it
changed. The coordinator runs `checks/effect-v4-lint` (`run.sh`,
`test-run.sh`) and `checks/typescript-core-lint` (`run.sh`,
`test-run.sh`) on a git checkout of the kept tree with `CI` unset and
with `CI=true`, the repository gates and `tell_lint.py` on changed
prose, and records the results as rulings before each review. RED
evidence: the new check run against the b04148e bundle fails because
`buildTypeScriptConfig` does not exist.
