# S01c task: Effect stack-safety claims, normative prose, v4.0.0 changelog

Approved implementation task, finalized 2026-12-20 against the exact
S01b result. Tranche `rigor-recursion-release`. Base: the commit that
adds this file, on the unpublished local branch
`rigor-recursion-integration`, whose parent chain is f607d07 (Bun pin
move to 1.5.0) over dbeb833 (S01b, tree 44cd63d) over 0802848 (S01a).
Main is still b2de7fbf1ca97975361b148814604c1d75eb8ee2 (v3.0.0). This
is the last of three independently gated slices (owner, 2026-12-19):
S01a detects local recursion, S01b admits reviewed fixed bounds, S01c
documents both, adds four Effect runtime claims and writes the one
v4.0.0 changelog section. The staged draft it replaces is
`2026-12-19-rigor-recursion-release-task.local.md`.

## Problem

S01a and S01b changed what the lint does, but the skills an agent
reads still describe the old world:

- `skills/readable-functional-code/SKILL.md` recommends tail recursion
  (description; rule 10 and checklist item 10 at line 395) and says at
  lines 62-65 that a new rule lands "with no allowlist". It does not
  mention the owner-approved fixed bound that S01b admits.
- `skills/exact-and-total/SKILL.md` rule 5 (line 182) requires
  termination and quotes Hoare on "violation of an implementation-
  defined limit", but states no stack-depth obligation, and its
  enforcement table (from line 247) has no row for
  `rigor/no-unbounded-recursion`.
- `skills/effect-v4/SKILL.md` enforcement and allowlist paragraphs
  (lines 279, 867-869) and its loop suggestions (around 183 and 290)
  predate the rule.
- The reference config bans every loop statement in ordinary source
  (`skills/effect-v4/lint/eslint.rules.js:146-152`) and relaxes the ban
  only in configured test files, yet its `WhileStatement` and
  `DoWhileStatement` messages (lines 150-151) still say "Use a
  combinator or recursion". Under the new rule that advice sends a
  user from one error to the other.
- `skills/readable-functional-code/typescript.md` forbids lint-disable
  comments but does not say how a bounded recursion is admitted.
- `CHANGELOG.md` has no entry for S01a, S01b or the Bun pin move.

Two documentation defects carried from S01b review mxvzmxbb-kerkw5
(owner overruled them for S01b on 2026-12-20, to be fixed here):

- F1: `checks/effect-v4-lint/README.md:113-115` says semantic mutants
  update "only the fake manifest" and integrity mutations "keep the
  original manifest". In fact `plant` (`test-run.sh:45-60`) always calls
  `plant-bundle-digest.py`, which always refreshes the fake
  `bundle.json` entry (`plant-bundle-digest.py:31-38`). With
  `refresh-lock`, the default, it also refreshes the fake
  `check/consumer-lock.json` (`:40-41`); with `keep-lock` the fake
  manifest is refreshed and the original consumer lock is kept, which
  is how the consistent producer rewrites (`test-run.sh:469,530`) are
  caught by the lock. Raw integrity mutations bypass `plant` and keep
  both the original manifest and the original lock. The README must
  describe these three cases exactly.
- F2: the usage synopsis at `checks/effect-v4-lint/run.sh:8-10` omits
  `--admissions-only`, which line 44 parses and the error usage line
  47 lists.

The effect-v4 skill also tells readers to replace recursion with
combinators such as `Array.unfold` and `Array.reduce`, but no runtime
claim shows those combinators are stack-safe on large input.

## Stack-safe idioms in effect 4.2.1

Checked by the coordinator in the pinned effect 4.2.1 install
(2026-12-19, rechecked 2026-12-20):

- `src/Array.ts:9515-9528`: `unfold` is a `while` loop.
- `src/Array.ts:8730-8734` and `8817-8821`: `reduce` and `reduceRight`
  call the native array methods after `fromIterable` (`426-427`), which
  returns an array unchanged.
- `src/Iterable.ts:4450-4469`: `unfold` is an iterator whose `next`
  advances its state once per step.

## Input domain

- Runtime claims run under the pinned Bun 1.5.0 only (f607d07), with
  the check's existing `TZ` and dependency setup. Node evidence is out
  of scope; it belongs to Heald's enrollment gate.
- The claims cover ordinary arrays and nonreentrant callbacks. They do
  not claim stack safety for user callbacks that themselves recurse,
  and no prose may say a clean lint proves stack safety.
- Prose changes apply to the five skill files and two check READMEs
  named below. No other skill changes.

## Work

1. Add one runtime file, `checks/effect-v4/runtime/stack-safe-idioms.ts`,
   in the style of `runtime/vocabularies.ts` (a `claim` helper printing
   `holds:` or `FAILS:`, ending `CLAIM HOLDS` only when all hold). Four
   named claims on 100,000-element inputs:
   - `Array.unfold` builds 0..99,999: exact length, first element 0
     and last element 99,999; its step function ran exactly 100,001
     times (100,000 productive steps returning `Some` plus one terminal
     step returning `None`).
   - `Array.reduce` and `Array.reduceRight` each fold the same 100,000
     integers with one order-sensitive step (for example a polynomial
     hash modulo a prime, computed in `number` within safe integers),
     assert their exact precomputed results, assert the two results
     differ, and that each callback ran 100,000 times.
   - `Iterable.unfold` consumed to exhaustion by driving its iterator
     with `next()` until `done`: 100,000 values, last element 99,999,
     the step function ran exactly 100,001 times (the last returning
     `None`), and one further `next()` after exhaustion still returns
     `done: true` without calling the step again. Taking a fixed prefix
     of the iterator must fail this claim.
2. In `checks/effect-v4/expected.json` raise `runtimeClaims` from 14 to
   18, and migrate the exact summaries: `test-run.sh:62` (`ok_re`, 18
   runtime claims), `test-run.sh:206` (`rt-claim-deleted` now expects
   "expected 18 runtime claims to hold, found 17"), and
   `checks/effect-v4/README.md:30` (18).
3. Add eight isolated mutants to `checks/effect-v4/test-run.sh`, each
   changing one expected value or one consumption step and expecting
   the named claim's `FAILS:` line: `Array.unfold` result (length or
   last element), `Array.unfold` step count, `Array.reduce` exact
   result, `Array.reduce` callback count, `Array.reduceRight` exact
   result, `Array.reduceRight` callback count, `Iterable.unfold`
   result, and `Iterable.unfold` termination (the claim's consumer
   replaced by a fixed 100,000-value prefix). Each mutant must fail on
   an assertion, not a thrown error. Keep every existing mutant. The
   suite then has 49 + 8 = 57 cases.
4. Normative prose:
   - `skills/exact-and-total/SKILL.md`: in rule 5 state a
     source-neutral stack-depth obligation (recursion whose depth grows
     with input can exhaust the call stack, which is the abnormal
     termination the rule already forbids), labeled as this program's
     and the owner's policy, not a quoted source's. Harmonize the
     review clause. Add an enforcement-table row for
     `rigor/no-unbounded-recursion`: it detects resolved same-module
     cycles in the supported grammar; review covers what it cannot
     resolve (the limit sites the audit lists); approval needs an
     owner-reviewed `boundedRecursions` record with a proof, a fixed
     `maxDepth` of at most 64, and the audit; termination remains a
     separate obligation the bound does not prove.
   - `skills/readable-functional-code/SKILL.md`: update the
     description, "Lint, or review", rule 10, checklist item 10 and the
     no-allowlist sentence so that TypeScript recursion is either
     replaced by a stack-safe combinator, or admitted by an
     owner-approved fixed bound. Do not offer a loop as the alternative
     for core code: where the project uses effect-v4's reference
     config, loop statements are errors outside configured test files; the approval record is not an
     allowlist entry that switches a check off. PureScript compiler
     self-tail calls and `tailRecM`, and Haskell strict-accumulator
     guidance, keep their language-specific meaning.
   - `skills/readable-functional-code/typescript.md`: the no-disable
     guidance names the owner-controlled approval manifest and the
     required audit command. A tag cannot switch the check off.
   - `skills/effect-v4/SKILL.md`: the enforcement and allowlist
     paragraphs and the loop suggestions name the rule, point to
     `lint/README.md` for admission, and name the four combinators the
     runtime claims cover. State that the reference config forbids loop
     statements outside configured test files, so core code replaces
     recursion with a combinator, not a loop.
   - `skills/effect-v4/lint/eslint.rules.js:150-151`: change the
     `WhileStatement` and `DoWhileStatement` messages so they no longer
     recommend recursion (for example "Use Array.unfold / Array.reduce
     or another combinator, not while."). This is the only lint source
     change in this slice. Refresh its SHA-256 in
     `skills/effect-v4/lint/bundle.json` and the `eslint.rules.js` and
     `bundle.json` entries in `checks/effect-v4-lint/consumer-lock.json`;
     the bundle preflight and the lint check must pass with them.
   - `skills/effect-v4/lint/README.md` and
     `checks/effect-v4-lint/README.md`: make sure the admission
     grammar, record, commands and counts match the S01b tree and the
     table below; fix F1 and F2. Consumer config examples live in
     `lint/README.md` or compiled skill fences; `checks/effect-v4`
     rejects unchecked `js` and `typescript` fences.
   - Replace the Bun 1.3.6 timing paragraph and table at
     `checks/effect-v4-lint/README.md:139-152` with the coordinator's
     Bun 1.5.0 times on f607d07's tree, measured from log creation to
     last write: `run.sh` 126 s, `test-run.sh` 553 s. Keep the stated
     job budgets (5 and 15 minutes) and the subprocess timeouts.
   - At `checks/effect-v4-lint/README.md:77-83`, say that the eleven
     span twins are among the 113 admission twins, not in addition.
5. `CHANGELOG.md`: one `## v4.0.0` section above `## v3.0.0`, covering
   S01a, S01b, S01c and the Bun 1.5.0 pin move. Major because consumer
   projects that vendor the lint bundle must act: the new severity-2
   rule fails existing recursion, and admission requires the manifest
   and audit. Skills have no versions of their own. Leave
   `anchors.json` unchanged; no tool or upstream anchor moves. The
   changelog gate must accept the new top section.

## Rulings

- T-carried-1 (owner, 2026-12-19, settled): `maxDepth` is capped at
  64; the normative prose states the cap.
- T-carried-2 (coordinator, from Codex task review mxut25yt-xv6dec
  F12/F15/F16, settled): the two folds use an order-sensitive step with
  different exact results; `Iterable.unfold` is consumed to exhaustion;
  the 14-to-18 migration covers all three hardcoded sites; the release
  is repository-wide v4.0.0 with `anchors.json` unchanged.
- T-carried-3 (owner, 2026-12-20, settled): F1 and F2 above are fixed
  in this slice.
- ESLint inline suppression stays forbidden everywhere.
- Do not change lint code, the bundle (`skills/effect-v4/lint/*.js`,
  `bundle.json`), fixtures or `checks/effect-v4-lint/test-run.sh` and
  `run.sh`, except the two diagnostic messages, the two digest
  refreshes they require, and the F2 synopsis comment.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| `Array.unfold` produces exactly 0..99,999 | a mutant expecting a different length or last element fails the result claim |
| `Array.unfold` stops after one terminal step | a mutant expecting 100,000 step calls fails |
| `reduce` has its exact left-to-right result | a mutant expecting `reduceRight`'s value fails |
| `reduceRight` has its exact right-to-left result | a mutant expecting `reduce`'s value fails |
| Each fold's callback ran once per element | a mutant expecting 99,999 calls fails, one per fold |
| `Iterable.unfold` yields 0..99,999 | a mutant expecting a different length or last element fails |
| `Iterable.unfold` terminates and stays done | a consumer that takes a fixed 100,000-value prefix fails the termination claim |
| The new `while` message does not recommend recursion | `grep` finds no "recursion" in the loop messages; the lint check passes with the refreshed digests |
| The claim count is enforced | deleting one claim reports "expected 18 runtime claims to hold, found 17" |
| The changelog gate accepts v4.0.0 | `scripts/changelog_gate.py` exits 0 with v4.0.0 on top |
| Changed prose has no blocking tells | `skills/humanized-prose-review/scripts/tell_lint.py` reports 0 blocking on each changed prose file, including those `prose_gate.py` does not select (`CHANGELOG.md`, `skills/readable-functional-code/typescript.md`, `skills/effect-v4/lint/README.md`) |

No existing test may be loosened or deleted. The only existing test
lines changed are the three count migrations in step 2.

## Done when

- The implementer runs the Python unit tests it can run. The
  coordinator runs, under Bun 1.5.0 at `/Users/ethan/.bun/bin/bun`
  (1.5.0+9749a871a, SHA-256
  1a41a4c12c8d5ea97ae760da50fdd914a8c912214ac12581026530f75f3a3a00),
  on an exact export of the kept tree: effect-v4 `run.sh` (13 + 4
  blocks, 21 must-fail errors, 18 runtime claims) and `test-run.sh`
  (57 passed), effect-v4-lint `run.sh` and `test-run.sh` with base
  counts unchanged, and the other checks' `run.sh` and `test-run.sh`.
  The export is a git checkout of the kept tree (a scratch clone with
  the kept commit checked out), not a metadata-free archive, because
  the spelling and prose gates list files with `git ls-files`. The
  repository gates of `.github/workflows/gates.yml` and `prose.yml` run
  in that checkout and through `tl check`, and `tell_lint.py` runs
  directly on every changed prose file.
- The handoff lists each changed file, the claim and mutant names, and
  the exact counts it expects.

## Base evidence (coordinator, 2026-12-20, Bun 1.5.0 on f607d07's tree)

| Check | Result |
|---|---|
| effect-v4-lint run.sh | 54 must-fail fixtures (109 reports, 4 notices), 16 clean controls; 96 recursion projects, 187 nodes, 136 edges, 62 cycles, 65 recursion diagnostics; 36 command and layout cases; 113 admission twins; 2 activation checks |
| effect-v4-lint test-run.sh | 95 passed, 0 failed (about 9.5 minutes) |
| effect-v4 run.sh | 13 + 4 blocks, 21 must-fail errors, 14 runtime claims |
| effect-v4 test-run.sh | 49 passed, 0 failed |
| decision-core-diagram, purescript-gotchas, readable-functional-code-tsdoc | OK; mutants 6/6 and 14/14 |

Logs: `.superpowers/rigor-recursion-runs/bun150/`.

## Coordinator only, after the gate: Heald validation

Not implementer work. After the S01c gate, the coordinator lints and
audits a scratch export of Heald's landed revision with its real
config, the full candidate bundle, pinned packages and its
`sourceRoot`; compares base and candidate; and records source,
candidate and config hashes, versions, the file census, new recursion
findings and limit sites. It plants the owner's `flatMap` walk and the
original `positionAt` walk as separate static checks with nonreentrant
combinator controls. Never edit Heald's live worktrees. Heald's
`src/format/codePoints.ts` `search` (lines 77-90, recursive sites
87-88, one entry at 173) needs a proof-backed bound (22 activations
over canonical Unicode ranges; 33 from array length); any Heald
approval record needs the owner's separate authorization, and if the
proof is inadequate Heald moves to an iterative implementation in its
own session. Heald's post-T08b dual-runtime stack-safety gate blocks
Heald's enrollment, not this release.

## Task review

Codex task review mxw0e70f-z53ae5 (2026-12-20): 8 findings, 4 major.
The coordinator verified each against the code; all were real.

- F1 (major): the carried F1 wording was itself wrong;
  `plant-bundle-digest.py` always refreshes the fake manifest, and
  `keep-lock` keeps only the consumer lock. Problem text corrected.
- F2 (minor): Bun 1.5.0 times supplied (126 s and 553 s).
- F3 (major): the reference config bans loops and its while messages
  recommend recursion. Coordinator ruling: fix the two messages here,
  with the digest refreshes; prose names combinators, not loops.
- F4 (minor): eleven span twins clarified as part of the 113.
- F5 (major): eight isolated mutants, suite 57.
- F6 (major): step counts include the terminal step; `Iterable.unfold`
  asserts termination and a prefix-only mutant.
- F7 (minor): `tell_lint.py` runs on every changed prose file.
- F8 (minor): coordinator verification uses a git checkout of the kept
  tree.
