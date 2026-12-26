# effect-v4-lint check

Lints the fixtures in `fixtures/` with the reference ESLint config,
`skills/effect-v4/lint/bundle.json`, at the versions in `package.json`
and `bun.lock` (eslint 10.16.0, @eslint/js 10.0.1, typescript-eslint 8.74.0,
eslint-plugin-functional 10.0.1, TypeScript 6.0.3, effect 4.2.1).
typescript-eslint 8.74.0 declares support for TypeScript below 6.1 and throws
"typescript-eslint does not support TS 7.0." under 7.0.2, so this check pins
TypeScript 6.0.3, the newest release in that range, while `checks/effect-v4`
compiles the skill's examples with 7.0.2.

```bash
checks/effect-v4-lint/run.sh        # the check; needs bun 1.5.0 on PATH
checks/effect-v4-lint/test-run.sh   # the check's own tests (planted defects)
```

Run `checks/effect-v4-lint/test-run.sh --part 0/4` from the repository
root to run cases whose numbers are divisible by four. Omit `--part`
to run every case. GitHub Actions runs all four parts with `CI` unset
and again with `CI=true`.

`run.sh` installs into a temporary directory, with bun's cache inside it, and
removes the directory on exit. `fixtures/eslint.config.js` calls
`buildConfig` with an example layer table and five example vocabularies. The
check fails when:

- `package.json` pins a range; a pin differs from its `anchors.json` `tool`
  entry (`check` `checks/effect-v4-lint`), or, for `effect`, from the
  `effect-v4/effect` entry; or the installed version differs from the pin;
- `bun install --frozen-lockfile` fails;
- the config's `effectModules` list differs from the namespaces that
  `effect/src/index.ts` exports;
- a `.ts` file under `fixtures/src`, `fixtures/test` or `fixtures/tools` is missing from
  `expected.json`, or listed twice, or listed but absent;
- a must-fail fixture lacks any expected report, matched by rule id and a
  substring of the message (the native-method fixtures list each method, so
  dropping one method from the config fails);
- an exact fixture lacks a report at severity 2 with the whole
  expected message, or has an extra report. Each actual report can satisfy
  only one expectation;
- an expected report is found only at a severity other than 2 (error); the
  failure names the file, the rule and the severity found;
- an expected notice does not match exactly one message, or any other
  message with no rule id is reported (the notice contract below);
- a clean control reports anything, or any fixture has a parse error.

The producer verifies the exact runtime inventory and every SHA-256
with the independent `bundle-preflight.py` before importing the bundle.
It repeats verification on the copied bundle in the temporary consumer
directory. All 97 must-fail fixtures (194 expected reports and four
notices) and 25 clean controls also expect zero recursion-rule reports.
The full run also compares nine effective configs with the committed
v5.0.0 oracle. The canonical rule digests and linter options must match
byte for byte. The comparison names every file and rule that differs.

The identity fixtures distinguish every seed kind, call form and module
name, empty literals and templates, the context-specific messages, and
scope in core, non-core, tools and vocabulary modules. A custom
`tools/fixtures-data/**/*.ts` test glob contains the same negative forms
as example data. The clean empty tagged-error class uses the default
type argument. A separate exact control with an explicit `<{}>` reports
the pre-existing `@typescript-eslint/no-empty-object-type` error alone.
`tsconfig.identities.json` compiles the replacements and clean identity
controls with the pinned compiler and Effect version before linting.
It also compiles the string concatenation replacements. The exact
concatenation fixtures isolate each string-like type, both operator
forms and operand positions, and mixed types. They check overlapping
typescript-eslint reports and the case with restrict-plus-operands off.
Separate clean controls cover numeric addition, string comparison,
number constraints and the two test globs.

## Recursion detector projects

The independent project census is `projects/cases.json`. Each case has
its own config, TypeScript project, source tree, external approvals
file and structural graph expectation. S01b adds eight projects to the
88 S01a projects, for 96 expected projects, 177 + 10 callable nodes,
125 + 11 supported edges, 53 + 9 cyclic components, 61 + 4 recursion
diagnostics and 120 + 1 limit sites. The coordinator verifies the
expected counts on the candidate tree.
The full run also checks the exact counts by kind and reason in
`limit-census.json`. Every emitted limit kind and reason has a named site
in the project expectations.
The case runner checks the exact inventory, graph, diagnostics, outcome
and audit findings, including approved component counts and identities,
and type-checks the clean source controls with the
pinned compiler. Each audit invocation has a 120-second subprocess
timeout.

The runner copies the pristine project fixtures for each of three modes.
Before preparation, it checks each project's directory inventory and
file bytes against the source fixture.
Each performs the complete 96-project census, including 187 nodes,
136 edges, 62 cycles, 65 recursion diagnostics and 121 limit sites.

| Mode | subprocess environment | Inferred single run |
| --- | --- | --- |
| A | `CI` and `TSESTREE_SINGLE_RUN` unset | false |
| B | `CI=true`, `TSESTREE_SINGLE_RUN` unset | true |
| C | `CI` unset, `TSESTREE_SINGLE_RUN=true` | true |

A preload calls the pinned typescript-estree inference function inside
each audit subprocess. The runner asserts its observed value, then
compares the 96 complete JSON reports byte for byte across modes after
normalizing the physical project roots. The sole exception is the text
of a fatal message with a null rule ID that starts with `Parsing error:`
in both reports. The runner requires the exception at exactly one lint
message and its copy in the tool details for `tsconfig-excluded` in each
single-run mode. All other fields, including the presence and locations
of fatal messages, tool details and the effective configuration identity,
must match. The audit's private parse passes
`disallowAutomaticSingleRunInference: true` and temporarily sets
`TSESTREE_SINGLE_RUN=false` to avoid leaving a single-run TypeScript
program for ESLint to reuse. It restores the variable's previous value
or absence in `finally` after each synchronous parser call.

Four probes use `approved-multi-file`. Three set `CI=false`, `CI=1`, or
`CI=true TSESTREE_SINGLE_RUN=false` and compare with A. The fourth sets
`disallowAutomaticSingleRunInference: false` in the consumer config and
compares modes A, B and C with that same configuration.

The CLI check runs ESLint with `--no-cache --format json` on the exact
scoped files of 86 projects, once with `TSESTREE_SINGLE_RUN=true` and
once with `TSESTREE_SINGLE_RUN=false`. Each of the 172 runs checks the
inferred mode, the scoped file inventory, the reviewed `expected.json`
recursion diagnostics, other-rule messages and fatal parse findings.
The two CLI runs must agree on every result and message field, with the
same fatal parse text exception, required exactly once for
`tsconfig-excluded`. Ten projects are excluded for the following reasons.

| Project | Reason |
| --- | --- |
| `empty-root` | No scoped files |
| `source-symlink` | Source inventory rejects the symbolic link before lint |
| `rule-off` | Recursion rule disabled |
| `rule-warn` | Recursion rule at warning severity |
| `inline-config` | Inline configuration enabled |
| `no-types` | Type services missing |
| `ignored` | Scoped file ignored |
| `nested-rule-off` | Nested effective configuration disables the rule |
| `invalid-config-root` | Invalid effective source root |
| `nested-approval` | Invalid bounded recursion options |

`baseline.ts` compares the tail-recursion project's independent
diagnostic expectation with an unchanged baseline configuration. The
coordinator observed the missing diagnostic on the v3.0.0 baseline.

`recursion-commands.ts` covers invalid CLI and approval inputs, direct
audit and preflight bundle verification failures, and the ordinary copied
consumer layout. The approved consumer installs the whole bundle and
compares its manifest and runtime bytes to the recorded
`consumer-lock.json` before running its audit. Consistent rewrites of
either the producer bundle or the copied bundle and their manifests must
fail with `consumer-lock-mismatch`. When changing reviewed bundle bytes,
update both the bundle manifest and the recorded consumer lock.
The expected command and consumer-layout census
is 34 + 2.
`recursion-admissions.ts` plants 113 isolated synthetic fault and control
twins. The tag syntax is exact, with depths from 1 to 64 and the same
single-line reason for all members. The record pins members, recursive
and entry edges, source bytes and every proof dependency. Tag and
inventory changes refresh the source digest to isolate their faults.
Eleven of the 113 admission twins check member and edge limits against
UTF-16 source length, including unmatched and external-only records.
The audit checks the external manifest before effective configurations,
then reconciles all scoped records and verifies the digests. Invalid
inputs or configurations exit 2, scoped failures exit 1 and success
exits 0. The caller-dependent fixture accepts a number of arbitrary
magnitude and has an external caller. A fixed bound inferred from
earlier callers is ineligible even if a record looks structurally valid.
The closed Digit-domain fixtures constrain every entry by its type.

`recursion-depth.ts` derives instrumented copies from the actual
countdown and mutual source, checks every entry member at all four
Digit values against the original, and counts balanced activations
including base cases. Its extra-activation mutant extends the synthetic
domain by one step. It must fail with
`activation 5 exceeds recorded maximum 4`.

`graph-pressure.ts` exercises the same
100,000-node chain and ring with iterative Kosaraju-Sharir traversal and
breadth-first witness construction. It also covers a flat parsed source
and deep synthetic AST. The graph subprocess has a 300-second timeout.
`recursion-checkjs.json` checks the pure compiler, graph, validation and
adapter modules with strict TypeScript 6.0.3 checking.

The command cases include identical copied consumer configurations
evaluated at different physical roots. They require equal structured
reports, including the effective configuration digest. The audit checks
the actual canonical roots before normalizing their representation.
The implicit field case records the local call and callback sites and
targets in its limit inventory.

`test-run.sh` uses fresh isolated copies for planted defects. For
bundle changes made through `plant`, the helper always refreshes the
fake `bundle.json`. The default `refresh-lock` mode also refreshes the
fake `check/consumer-lock.json` for the semantic mutants. The
`keep-lock` mode refreshes the fake manifest and keeps the original
consumer lock, so the lock catches consistent producer rewrites. Raw
integrity mutations bypass `plant` and keep both the original manifest
and original consumer lock. The targeted dispatch in `test-run.sh`
exercises the distinguishing project for a checker mutation.
The two graph traversal mutations must report the named stack-exhaustion
assertion. The case-reversion runner checks residual recursion
diagnostics after repairing each failed project in a fresh copy.
The reversion census is 65 + 4.
Six further mutants remove the private parse option and scoped environment
override, give mode B the
environment of A, give the single-run CLI the watch-mode environment,
reuse mode A's prepared fixture in B, change one report field
in B, and change one CLI message ID in single-run mode. The private parse
mutant must fail in both B and C. The prepared-copy mutant must fail the
named pristine-project assertion for the BOM, invalid UTF-8 and symlink
fixtures in three separate cases. The expected mutation summary is
172 passing cases, including a shared-rule message change that fails
both the effective-config comparison and the legacy fixture. The
identity mutants remove individual selectors,
change their scope or overlap, break the dedicated replacement typecheck
and test exact report multiplicity. The concatenation mutants remove
individual string-like flags, operator and operand paths, member and
constraint traversal and the test exemption. Others change the rule's
scope, make it report non-string additions or break its replacement
typecheck.

The dispatch switches are for targeted test runs. All still perform
bundle verification, version and module checks, and the original lint
regression suite first.

- `--repo DIR` selects the reference bundle and anchors.
- `--deps DIR` reuses pinned dependencies from `DIR/node_modules`.
- `--verbose` prints temporary directory sizes.
- `--recursion-case NAME` selects one project from the census.
- `--recursion-mode MODE` selects A, B or C for that named project.
- `--pressure-only` selects the graph and AST pressure tests.
- `--reversions-only` selects the independent case repairs.
- `--commands-only` selects the command and consumer-layout probes.
- `--admissions-only` selects the admission twins.
- `--admission-case NAME` selects a named admission twin.
- `--depth-mutant` runs the extra-activation runtime mutant.

On v6.0.0, the Effect lint job took 62 minutes in GitHub Actions run
51741274598. The check took 14.5 minutes and the planted-defect suite
took 47 minutes. The trial workflow ran both lint suites in four parts
and both modes. Runs 51838279868 and 51842312155 took 28 and 24 minutes
including queue time. The slowest part took about 18 minutes. Those runs
had no six-job limit. A run now takes longer.

A push can run up to six jobs at once. The Effect lint suite can run two
jobs at a time, and the TypeScript core lint suite can run one. That leaves
one job each for `gates`, `prose` and `check-effect-v4`.

The reusable `lint-suite.yml` workflow gives each job 45 minutes.
Individual audit and type-check subprocesses have a 120-second timeout,
and graph pressure has a 300-second timeout.

The authoritative consumer command and the local analysis claim are
documented in the [reference lint README](../../skills/effect-v4/lint/README.md).
Limit inventories are review evidence and must be recorded and disposed
by the coordinator. They cover unsupported runtime dispatch and other
source-kind boundaries. Analysis failures, missing files and mismatched
effective configurations or recursion diagnostics fail the audit.

Notices. With `noInlineConfig`, ESLint ignores each inline directive and
reports, on the directive's line, a message with no rule id: `'<the whole
comment>' has no effect because you have 'noInlineConfig' setting in your
config.` `expected.json` lists these under `notices`, keyed by fixture, each
as `[line, whole message]`. The contract fails closed:

- the fixture must also be a must-fail fixture in `expected.json`;
- an expectation matches a non-fatal message with no rule id in that
  fixture, on that line, whose text equals the expected message exactly (a
  substring does not match);
- each expectation must match exactly one message, and no message may be
  claimed by two expectations;
- every fatal message fails the check as a parse error, in any file. No
  expectation can claim one, even with its exact line and text, so a parse
  error in a fixture that expects a notice still fails as a parse error;
- every other message with no rule id that no expectation claims fails the
  check as an unexpected notice, in any file.

`test-run.sh` plants a defect per case, in the config or in a copy of the
check, and requires the named failure: a rule removed, a native method
removed, the `Object.freeze` exception removed or widened, `push` banned
by name whatever the receiver, array mutation inside a class ignored, the
`Schema.Literals` ban removed, `Schema.Literals` over `Record.values`
allowed, aliases ignored, a vocabulary
module allowed to spell every vocabulary, the null-check ban removed, a layer
edge opened, the vocabulary ban dropped from tests, an Effect module missing
from or added to `effectModules`, an unlisted fixture, a dirty control, a
parse error, and each kind of version disagreement. For the comment rules:
`noInlineConfig` removed, the house rule at severity 1, `ban-ts-comment` back
to its default, at severity 1, or with one option relaxed (each of the three
in its own case), and either rule dropped from test files (for
`ban-ts-comment`, set back to the `strictTypeChecked` default there, which
lets the described `@ts-expect-error` in `test/` through). For the notice
contract: a notice missing, one on another line, a directive moved to
another line with its text unchanged, one in a fixture that expects none,
one with other text on the expected line, an expectation that holds part of
the message, one notice claimed twice, a notice expected in a clean control,
a parse error in a fixture that expects a notice, and an expectation that
names a parse error's exact line and text.

## Adding a rule or a fixture

A new rule group needs a must-fail fixture and an `expected.json` entry in the
same change. A new option of `buildConfig` needs a fixture that fails when the
option is ignored. A fixture holding an inline directive needs its notice in
`notices`, and one directive form per file, so a file-wide directive cannot
hide another.

## What it does not catch

- Code a rule should reject but no fixture contains. The fixtures show each
  group can fail; they do not show a list is complete.
- Every blind spot listed at the top of `eslint.rules.js`.
- A project's own copy of the config drifting from this one.
- The preset rules from `@eslint/js`, `strictTypeChecked` and
  `stylisticTypeChecked`, beyond the ones a fixture happens to trip.
