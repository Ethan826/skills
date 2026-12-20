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
- `skills/readable-functional-code/typescript.md` forbids lint-disable
  comments but does not say how a bounded recursion is admitted.
- `CHANGELOG.md` has no entry for S01a, S01b or the Bun pin move.

Two documentation defects carried from S01b review mxvzmxbb-kerkw5
(owner overruled them for S01b on 2026-12-20, to be fixed here):

- F1: `checks/effect-v4-lint/README.md:113-115` says semantic mutants
  update "only the fake manifest" and integrity mutants "keep the
  original manifest". In fact `test-run.sh:45-60` calls
  `plant-bundle-digest.py` with `refresh-lock` by default, which also
  refreshes the fake `check/consumer-lock.json`
  (`plant-bundle-digest.py:40-41`), and `keep-lock` keeps both the
  original manifest and the original lock.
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
   - `Array.unfold` builds 0..99,999: exact length, first and last
     element, and its step ran exactly 100,000 times before the `None`.
   - `Array.reduce` and `Array.reduceRight` each fold the same 100,000
     integers with one order-sensitive step (for example a polynomial
     hash modulo a prime, computed in `number` within safe integers),
     assert their exact precomputed results, assert the two results
     differ, and that each callback ran 100,000 times.
   - `Iterable.unfold` consumed to exhaustion: length 100,000 and last
     element 99,999.
2. In `checks/effect-v4/expected.json` raise `runtimeClaims` from 14 to
   18, and migrate the exact summaries: `test-run.sh:62` (`ok_re`, 18
   runtime claims), `test-run.sh:206` (`rt-claim-deleted` now expects
   "expected 18 runtime claims to hold, found 17"), and
   `checks/effect-v4/README.md:30` (18).
3. Add one mutant per new claim to `checks/effect-v4/test-run.sh`,
   each altering the expected value its assertion checks and expecting
   that claim's `FAILS:` line. Keep every existing mutant.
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
     replaced by a stack-safe combinator or loop, or admitted by an
     owner-approved fixed bound; the approval record is not an
     allowlist entry that switches a check off. PureScript compiler
     self-tail calls and `tailRecM`, and Haskell strict-accumulator
     guidance, keep their language-specific meaning.
   - `skills/readable-functional-code/typescript.md`: the no-disable
     guidance names the owner-controlled approval manifest and the
     required audit command. A tag cannot switch the check off.
   - `skills/effect-v4/SKILL.md`: the enforcement and allowlist
     paragraphs and the loop suggestions name the rule, point to
     `lint/README.md` for admission, and name the four combinators the
     runtime claims cover.
   - `skills/effect-v4/lint/README.md` and
     `checks/effect-v4-lint/README.md`: make sure the admission
     grammar, record, commands and counts match the S01b tree and the
     table below; fix F1 and F2. Consumer config examples live in
     `lint/README.md` or compiled skill fences; `checks/effect-v4`
     rejects unchecked `js` and `typescript` fences.
   - Refresh the timing paragraph at `checks/effect-v4-lint/README.md:139`
     with the Bun 1.5.0 times in the evidence section below.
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
  `run.sh` beyond the F2 synopsis comment. The bundle manifest SHA-256
  must stay as on the base.

## Tests

| Fact | Counterexample the test must catch |
|---|---|
| `Array.unfold` produces exactly 100,000 elements | a mutant expecting 99,999 or a different last element fails the claim |
| `reduce` and `reduceRight` are distinguished | a mutant that swaps the expected values fails both claims |
| Each fold's callback ran once per element | a mutant expecting 99,999 calls fails |
| `Iterable.unfold` is consumed to exhaustion | a mutant expecting a different length or last element fails |
| The claim count is enforced | deleting one claim reports "expected 18 runtime claims to hold, found 17" |
| The changelog gate accepts v4.0.0 | `scripts/changelog_gate.py` exits 0 with v4.0.0 on top, and `scripts/prose_gate.py` reports zero blocking findings on the changed prose |

No existing test may be loosened or deleted. The only existing test
lines changed are the three count migrations in step 2.

## Done when

- The implementer runs the Python unit tests it can run. The
  coordinator runs, under Bun 1.5.0 at `/Users/ethan/.bun/bin/bun`
  (1.5.0+9749a871a, SHA-256
  1a41a4c12c8d5ea97ae760da50fdd914a8c912214ac12581026530f75f3a3a00),
  on an exact export of the kept tree: effect-v4 `run.sh` (13 + 4
  blocks, 21 must-fail errors, 18 runtime claims) and `test-run.sh`
  (49 + 4 = 53 passed), effect-v4-lint `run.sh` and `test-run.sh` with
  base counts unchanged, the other checks' `run.sh` and `test-run.sh`,
  and the repository gates of `.github/workflows/gates.yml` and
  `prose.yml` (spelling, changelog, anchors, prose); then `tl check`.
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

(Filled after the task review.)
