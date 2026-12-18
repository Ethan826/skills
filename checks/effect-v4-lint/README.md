# effect-v4-lint check

Lints the fixtures in `fixtures/` with the reference ESLint config,
`skills/effect-v4/lint/eslint.rules.js`, at the versions in `package.json`
and `bun.lock` (eslint 10.16.0, @eslint/js 10.0.1, typescript-eslint 8.74.0,
eslint-plugin-functional 10.0.1, TypeScript 6.0.3, effect 4.2.1).
typescript-eslint 8.74.0 declares support for TypeScript below 6.1 and throws
"typescript-eslint does not support TS 7.0." under 7.0.2, so this check pins
TypeScript 6.0.3, the newest release in that range, while `checks/effect-v4`
compiles the skill's examples with 7.0.2.

```bash
checks/effect-v4-lint/run.sh        # the check; needs bun 1.3.6 on PATH
checks/effect-v4-lint/test-run.sh   # the check's own tests (planted defects)
```

`run.sh` installs into a temporary directory, with bun's cache inside it, and
removes the directory on exit. `fixtures/eslint.config.js` calls
`buildConfig` with an example layer table and four example vocabularies. The
check fails when:

- `package.json` pins a range; a pin differs from its `anchors.json` `tool`
  entry (`check` `checks/effect-v4-lint`), or, for `effect`, from the
  `effect-v4/effect` entry; or the installed version differs from the pin;
- `bun install --frozen-lockfile` fails;
- the config's `effectModules` list differs from the namespaces that
  `effect/src/index.ts` exports;
- a `.ts` file under `fixtures/src` or `fixtures/test` is missing from
  `expected.json`, or listed twice, or listed but absent;
- a must-fail fixture lacks any expected report, matched by rule id and a
  substring of the message (the native-method fixtures list each method, so
  dropping one method from the config fails);
- an expected report is found only at a severity other than 2 (error); the
  failure names the file, the rule and the severity found;
- an expected notice does not match exactly one message, or any other
  message with no rule id is reported (the notice contract below);
- a clean control reports anything, or any fixture has a parse error.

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
