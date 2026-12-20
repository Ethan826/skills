# effect-v4 check

Compiles the TypeScript examples in `skills/effect-v4/SKILL.md` and
`skills/readable-functional-code/typescript.md` against the versions in
`package.json` and `bun.lock` (effect 4.2.1, @effect/vitest 4.2.1,
vitest 5.1.0, TypeScript 7.0.2).

```bash
checks/effect-v4/run.sh            # the check; needs bun 1.5.0 on PATH
checks/effect-v4/test-run.sh       # the check's own tests (planted defects)
```

`run.sh` installs into a temporary directory, with bun's cache inside it, and
removes the directory on exit. A run uses about 260 MB at peak. It fails when:

- `package.json` pins a range, or its versions differ from the `anchors.json`
  `tool` entries whose `check` is `checks/effect-v4`, or from what is installed;
- `bun install --frozen-lockfile` fails, for example after a `package.json`
  change without a matching `bun.lock`;
- either file has an unterminated fence, or a fence tagged `typescript`, `tsx`,
  `js`, `javascript`, `mts` or `cts` (only `ts` blocks are extracted);
- the block counts differ from `expected.json`, or a prelude has no block;
- any block, with its prelude, or any file in `controls/` fails `tsc`;
- `mustfail-raw/must-fail.ts` (v3 names, the 4.1.4 forms of the "Names that
  changed from 4.1.4 to 4.2.1" rows, and other code the skill says does not
  compile) gives any errors other than the 21 listed in `expected.json`, by
  line and code;
- a file in `runtime/` exits non-zero, prints a `FAILS:` line or does not end
  with `CLAIM HOLDS`, or the `holds:` lines across all of them differ in
  number from `runtimeClaims` in `expected.json` (18). They run with
  `TZ=America/New_York`, so the zoneless `DateTime` claim can tell UTC from
  local time.

`controls/names-4.2.ts` compiles the 4.2.1 form of each type-level row of
"Names that changed from 4.1.4 to 4.2.1". Where the row says the 4.1.4 form
no longer compiles, that form is in `mustfail-raw/must-fail.ts`.
`runtime/names-4.2.ts` runs the behavior rows. Each row is checked:

| Row | How |
|---|---|
| string helpers are dual | runtime (four helpers called string first; a unary wrapper); must-fail (`String.repeat` passed to `map`) |
| `Yaml.parse` | compile (`Result` with `EncodingError`); runtime (bad input fails; scalars follow YAML 1.2 core rules; a quoted value stays text) |
| `Result.Success` in JSON | runtime |
| `ConfigProvider.fromEnv()` | runtime (reads at first lookup; `fromEnvRecord` snapshot does not) |
| zoneless `DateTime.make` | runtime |
| `NumberFromString` and `-0` | runtime |
| `Cookies.cookies` | compile; must-fail (indexed by name); runtime (an array, `getValue`) |
| `FileSystem.glob` | compile (a list with `!`, `PathFilter.select` with `dot`); must-fail (`exclude`, `dot` options) |
| `RpcServer` stdio constructors | compile; must-fail (each used as a value) |
| `HttpClient.withRateLimiter` | compile (the inferred error type with `failsWith` and without it); must-fail |
| `Pool.Stats`, `Toolkit.HandlerContext`, `makeHandle` | compile; must-fail (each without its new field) |
| `DirectoryNotEmpty` | compile; must-fail (an exhaustive record without it) |
| `Component.SharedProvider` | compile; must-fail (`SharedOwner`, `Shared.Owner`) |

Each block is compiled as its own module. A file in `preludes/` with the same
name supplies stubs for the names a block uses without declaring them.

`runtime/stack-safe-idioms.ts` checks four combinators on 100,000-element
inputs under Bun 1.5.0. It checks the full sequences and terminal steps
of `Array.unfold` and `Iterable.unfold`, and the exact order-sensitive
fold results and callback counts for `Array.reduce` and
`Array.reduceRight`. The iterator check consumes to exhaustion and
checks that another call stays done without advancing the step function.
The claims cover ordinary arrays and nonreentrant callbacks. The eight
isolated mutants bring the expected mutation summary to 57 passing cases.

## Adding or removing a block

Update the count in `expected.json`. If the block uses undeclared names, add
`preludes/<prefix>-NN.ts`, numbered by the block's position in its file.
Removing a block renumbers the blocks after it, so renumber their preludes too.

## Adding a must-fail line or a runtime claim

A must-fail line goes in `mustfail-raw/must-fail.ts` and, with an
`@ts-expect-error` directive, in `controls/must-fail.ts`; list its line and
code in `mustFailAt`, update `mustFailErrors`, and renumber the lines below
it. A runtime claim is a `holds: <claim>` line that a file in `runtime/`
prints; update `runtimeClaims`. Either way, add a case to `test-run.sh` that
removes the defect or changes the expected value and requires the run to fail
on that line or claim.

## What it does not catch

- Prose claims that no block or control exercises.
- Whether a stub in `preludes/` matches what the skill describes. A stub that
  is too loose can let a wrong block compile; `controls/types.ts` pins the
  inferred types of block 02 only.
- Fences in other files of either skill.
- Behavior at runtime beyond the claims in `runtime/`.
- The 4.1.4 column of "Names that changed from 4.1.4 to 4.2.1" and the
  release each change came in: the check installs only 4.2.1. The must-fail
  lines and runtime claims were run once by hand against 4.1.4: the
  must-fail lines for these rows compiled (4.1.4 has no `effect/ui`, so the
  two `Component` lines could not be tried), and every runtime claim of a
  changed behavior failed.
- String helpers that row covers beyond `replace`, `startsWith`, `padStart`
  and `repeat`.
- Whether a row's prose matches what the control encodes: a row edited
  without its control still passes.
