# S01b task: admit reviewed fixed bounds

Approved implementation task, finalized 2026-12-19 against the exact
S01a candidate. Tranche `rigor-recursion-admission`. Base commit
0802848ab1715e4a9271fcb90cc0fe8ff843f46f (tree
42b22d972737e93f36d2f1970a5364d314af8f6b) on the unpublished local
branch `rigor-recursion-integration`. Main is still
b2de7fbf1ca97975361b148814604c1d75eb8ee2 (v3.0.0). This is the second
of two independently gated slices; the pair is one major release,
v4.0.0. The draft this replaces is
`2026-12-18-rigor-recursion-admission-task.local.md`; the disposition
of the external Claude S01 task review (findings F09, F10, F11, F14,
F18, F19, F22, F23) is in
`2026-12-18-rigor-recursion-review-disposition.local.md`.

## Problem

The owner requires a visible, reviewed, fixed maximum call depth for
every recursive cycle in core TypeScript. S01a detects resolved local
cycles and rejects all of them. It has no way to admit one:

- `skills/effect-v4/lint/recursion.rule.js:53` limits the rule option
  to `boundedRecursions: { type: "array", maxItems: 0 }`.
- `skills/effect-v4/lint/recursion.validation.js:37-56` accepts only
  `{"schemaVersion":1,"boundedRecursions":[]}` for both the external
  manifest and the rule options.
- `skills/effect-v4/lint/eslint.rules.js:261,274-277,423` documents and
  forwards only the empty array.
- `skills/effect-v4/lint/README.md:99` and the "Local callable cycles"
  section say this detector version rejects every cyclic component.

Normative guidance still points the other way:
`skills/readable-functional-code` (description, "Lint, or review",
rule 10, checklist and its no-allowlist sentence) recommends tail
recursion, `skills/exact-and-total/SKILL.md` rule 5 and its review
clause require termination but not a stack bound, and
`skills/effect-v4/SKILL.md`'s enforcement and allowlist paragraphs and
loop suggestions predate the rule.

## S01a interfaces this task inherits

Read these in the base tree; do not change them except where this
task says so.

- Node identity: a function-like node's half-open UTF-16 span
  `{start, end}` from `getStart(sourceFile)` to `end`, in its
  project-relative POSIX file. The module evaluation context is the
  string `"module"`.
- Edge format: `{from, to, site, origin, kind}`, where `from` is a
  span or `"module"`, `to`, `site` and `origin` are spans, and `kind`
  is one of `call`, `construct`, `callback`.
- Diagnostics: one severity-2 `unapproved-scc` error at a component's
  first member with members, internal edges, entry edges and witness.
- Audit: `bun recursion.audit.js --root P --source-root S --approvals A
  --min-files N --expect-file F...`, separate argv words, exit 0 pass,
  1 failed scoped obligation, 2 invalid command, tool, configuration
  or manifest input; one deterministic JSON report on stdout.
- Bundle: `skills/effect-v4/lint/bundle.json` lists the 20 runtime
  files and their SHA-256; `bundle.verify.js` and
  `checks/effect-v4-lint/bundle-preflight.py` verify it before import.
- Fixtures: `checks/effect-v4-lint/projects/cases.json` is the census;
  each case is `projects/<case>/project/`, sibling `approvals.json`
  outside the project, sibling `expected.json`. Run by `run.sh` after
  `lint.ts`; mutants by `test-run.sh` in fresh copies, with the
  dispatch switches the check README lists.

Baseline counts on the base tree (coordinator, R8 of S01a, pinned
Bun 1.3.6):

| Check | Result |
|---|---|
| effect-v4-lint run.sh | 54 must-fail fixtures, 109 reports, 4 notices, 16 clean controls; 88 projects, 177 nodes, 125 edges, 53 cyclic components, 61 recursion diagnostics, 120 limit sites in 43 kind/reason combinations, 34 command and layout cases |
| effect-v4-lint test-run.sh | 82 passed, 0 failed |
| effect-v4 run.sh | 13 + 4 compiled blocks, 21 must-fail errors, 14 runtime claims |
| effect-v4 test-run.sh | 49 passed, 0 failed |

Every one of these assertions survives. New counts are added to them
and reported as old plus new.

## Input domain

Inputs are the S01a inputs: the regular `.ts` files under a valid
`sourceRoot`, their effective flat configs and the external manifest.
This slice adds TSDoc `@recursionBound` tags in those files and
nonempty manifest and mirror arrays. Everything outside S01a's
supported local graph stays a reviewed limit, exactly as in S01a; this
slice adds no inter-module analysis. Any tag, record, mirror or
manifest that is malformed, unregistered, stale, duplicated, missing
or unmatched fails closed with a named category. No input enables an
approval without an exact matching record in the external manifest.

## Tag grammar and attachment

A member of a cyclic component has exactly one attached TSDoc tag
line:

```text
@recursionBound 4 finite depth required by the input type
```

- The line, after the ordinary TSDoc ` * ` prefix is removed, is the
  tag token, one ASCII space, the depth, one ASCII space and the
  reason, and nothing else.
- Depth matches `[1-9][0-9]*` and is at most `Number.MAX_SAFE_INTEGER`:
  no sign, leading zero, separator, fraction, exponent or zero.
- The reason is nonempty single-line text with no leading or trailing
  whitespace and no continuation on a following line. Reasons compare
  by exact code points.
- Attachment: the TSDoc comment immediately preceding the
  implementation declaration. For a `const` bound to an arrow or
  function expression, that is the single-declarator variable
  statement; for a function, method or constructor, the
  implementation declaration (never an overload signature). A tag on
  an overload signature, on a multi-declarator statement or on
  unattached documentation is a diagnostic. A callable with no
  attachable named declaration (an inline callback, an IIFE) cannot be
  approved; name it first.
- Every member of one component carries the same depth and reason.
- A tag on an acyclic declaration, a second tag on one declaration,
  and text that only looks like a tag (in a string, an ordinary
  comment or a non-attached block) are handled as: the first two are
  diagnostics, the last grants nothing and reports nothing.

Source bytes keep S01a's strict UTF-8, no-BOM identity. The rule
hashes the UTF-8 encoding of the linted text, which that identity
makes equal to the file bytes; the audit hashes the physical bytes.
There is no separate tag hash: the source hash pins the tag bytes.

## The approval record

The external manifest stays `{"schemaVersion": 1,
"boundedRecursions": [...]}`, ordered by `file`, then by first member
span. One strict structural decoder, shared by the rule options and
the audit, rejects duplicate JSON keys, unknown fields, wrong types,
unsorted or duplicate entries and spans, malformed hashes and invalid
paths.

| Field | Meaning |
|---|---|
| `ruleId` | `rigor/no-unbounded-recursion` |
| `file`, `sha256` | Project-relative POSIX source path; lowercase SHA-256 of its exact bytes. |
| `members` | Sorted, unique S01a node spans in `file` selecting exactly one cyclic component. |
| `recursiveEdges` | Sorted exact inventory of the component's internal edges, S01a edge format. |
| `entryEdges` | Sorted exact inventory of its incoming edges from other local nodes or `"module"`, S01a edge format. |
| `maxDepth` | Positive safe integer: the most simultaneous activations of component members, initial and base-case frames included. Equals every member tag's depth. |
| `reason` | The exact reason shared by every member tag. |
| `invariant` | The complete declared entry domain, including any closed type-construction invariant relied upon. |
| `decrease` | The finite measure, why each recursive step decreases it, and the worst-case bound argument. |
| `evidence` | Nonempty identifier of the owner's review or proof record. |
| `invariantFiles` | Sorted unique `{file, sha256}` for every other project file the proof relies on (types, constructors, configuration, proof artifacts). Empty only for a self-contained proof. |

The proof must hold for every valid value of every entry's declared
parameter types, including entries reached from other modules. An
assumption about today's callers is ineligible: a new caller cannot
widen the approved domain. A closed representation invariant enforced
by a reviewed constructor or type boundary is allowed; pin each
construction and proof artifact in `invariantFiles`. Changing a
declared type, construction artifact or pinned file invalidates the
approval. Caller-dependent bounds wait for a future inter-module
analyzer.

The checker validates the record's identity and shape. It cannot tell
a false invariant from a true one, and a tag or evidence identifier is
not a proof. The owner's approval is the authority.

## Admission in the rule

Lift `maxItems: 0` and the empty-only validation so the rule options
accept strictly valid records. Same-file checking by the rule:

- Match source hash, attached tags, exact members, recursive edges and
  entry edges against the mirror record for this file.
- An exactly matched component produces no message.
- Each tag or record fault is a severity-2 error with its own named
  category: malformed tag, misplaced tag, duplicate tag, tag on an
  acyclic declaration, member tag mismatch, missing record, stale
  record (hash, member, edge, depth or reason), duplicate record, and
  a record with no matching component.
- A component that cannot be admitted still yields the S01a
  `unapproved-scc` error at its first member.

Same-count edge replacement, moved declarations, changed inbound
edges and removed recursion with a surviving tag or record are all
stale or unmatched, never admitted.

## The audit's authority

The audit remains mandatory, uncached, on every routine project check,
and is the only component that establishes authorization.

- The `--approvals` file's canonical realpath is outside
  realpath(`--root`). A zero-approval project still passes the file
  explicitly.
- Every scoped file's effective config mirror, nested-config
  overrides included, structurally equals the manifest's
  `boundedRecursions`.
- For each record the local matcher accepts, the audit independently
  compares the complete record and checks `sha256` against physical
  bytes and every `invariantFiles` digest.
- It reconciles in both directions: every record matches a scoped
  observed component, and every observed component is admitted or
  reported. A record whose file is deleted, ignored, moved out of
  tsconfig coverage, unreadable or absent fails.
- Exit 2 for a malformed, duplicated or unknown manifest; exit 1 for a
  valid manifest with a stale, missing, extra or unmatched record or a
  mirror mismatch, with the category, file and site in the report.
- On success the report lists each approved component (file, members,
  `maxDepth`, `evidence`, member and edge counts) and the approval
  count, including zero. Limits and the review-only obligation are
  reported as in S01a.

Reuse the S01a analyzer and one local admission matcher; write no
second detector. Keep S01a's flags, exit codes and schema conventions.
A record or hash the candidate itself writes has no owner authority;
fixture approvals are synthetic test inputs, never a real approval.

## Tests

Extend the S01a project census, runner and mutants. Approved cases add
the record fields to `expected.json`. Keep the clean type-check, the
per-case 120 s and pressure 300 s timeouts and the consumer-layout
copy with the full bundle.

| Fact | Distinguishing inputs |
|---|---|
| An approved bound is admitted | A self-contained countdown over a closed typed domain 0..3, `maxDepth` 4, tagged and recorded: no lint report and exactly one approved component in the audit. A finite mutual component with all member tags. The same source with an empty manifest still fails `unapproved-scc`. |
| Tag syntax is exact | Missing, extra, unattached and duplicate tag; tag on an acyclic declaration, an overload signature, a multi-declarator statement; leading zero, sign, `0`, fraction, exponent, unsafe depth; missing, multiline or padded reason; mismatched member tags. String and comment look-alikes stay clean. Each has its exact category. |
| The record is strict | Invalid JSON, duplicate keys, unknown fields, wrong types, unsorted or duplicate entries and spans, bad hash, invalid path, symlink escape, wrong `ruleId`, empty `evidence`, `invariant` or `decrease`. Exact category and exit. |
| The local match is exact | No mirror record; missing or extra member, edge or entry; moved declaration; changed reason or depth; changed recursive or initial call; equal-count edge replacement; one changed source byte; recursion removed with tag and record left. Named rule errors and the exact audit residual. |
| Authority is external | A valid-looking tag and mirror with no manifest record; a per-file or nested-config mirror that differs; the manifest inside the project, directly or through an alias; the manifest changed without the mirror. Each fails the audit even when lint alone is clean. |
| Proof identity spans files | Change only a pinned invariant file, remove it, redirect its path, change it at the same length: the audit fails although the local match passes. Paired controls: a caller-dependent synthetic bound that a new external caller breaks, against a closed declared type that prevents it. The former stays an `unapproved-scc` failure with the empty manifest; record why it cannot be approved even with a valid-looking record. |
| Scope covers every record | Delete, ignore, move or drop from tsconfig coverage an approved file: its record fails. A zero-record, zero-cycle control with nonempty source passes. |
| The bound holds when run | Derive an instrumented copy of the approved countdown and the mutual component from their actual source. Count member activations on entry and exit, base case and return included; run every admitted input. The observed maximum equals `maxDepth` and the final count is zero. A mutant needing one more activation fails the named assertion `activation N exceeds recorded maximum M`. Never read `maxDepth` back as the observation or count traceback lines. |
| Each fault is caught | In clean twins, remove or change each tag, field, site and inventory entry and assert the exact residual. Checker mutants that weaken the tag decoder, source hash, entry match, duplicate check, manifest-to-mirror equality or invariant digest, or drop the approved-component report, each fail their named structural assertion. |
| The bundle still works | Full approved policy in the S01a consumer layout, with a fresh bundle install and verified lock provenance. A missing, changed or stale bundle file or record is a named failure. |

A thrown error, an unrelated compile error or a stale hash is not a
mutant kill. The extra-activation runtime mutant is synthetic test
instrumentation and gets no owner approval; static validation of its
stale record is a separate mutant.

## Stack-safe idioms in effect-v4

Checked by the coordinator on 2026-12-19 in the pinned effect 4.2.1
install:

- `src/Array.ts:9515-9528`: `unfold` is a `while` loop.
- `src/Array.ts:8730-8734` and `8817-8821`: `reduce` and
  `reduceRight` call the native array methods after `fromIterable`
  (`426-427`), which returns an array unchanged.
- `src/Iterable.ts:4450-4469`: `unfold` is an iterator whose `next`
  advances its state once per step.

These bound their own traversal stack for ordinary arrays and
nonreentrant callbacks and iterators. Add four named runtime claims to
`checks/effect-v4/runtime/` on 100,000-element inputs: `Array.unfold`,
`Array.reduce`, `Array.reduceRight`, `Iterable.unfold`. Each asserts
its exact output, count or fold result and that its callback or
iteration ran. Raise `runtimeClaims` in `checks/effect-v4/expected.json`
from 14 to 18. Add one mutant per new claim that targets its
assertion, keeping every existing mutant. Bun 1.3.6 only here; Node
evidence belongs to Heald's enrollment gate. Do not claim that a clean
lint proves stack safety.

## Normative rule and documentation

- `skills/exact-and-total/SKILL.md`: harmonize rule 5 and the review
  termination clause with a source-neutral stack-depth obligation,
  labeled as program and owner policy, and add an enforcement-table
  row for `rigor/no-unbounded-recursion`: its same-module claim,
  supported grammar, review-only limits, approval evidence and the
  separate termination obligation.
- `skills/readable-functional-code/SKILL.md`: update the description,
  "Lint, or review", rule 10, the checklist and the no-allowlist
  sentence for the owner-approved exact bound. PureScript compiler
  self-tail calls and `tailRecM`, and Haskell strict-accumulator
  guidance, keep their language-specific meaning.
- `skills/readable-functional-code/typescript.md`: the no-disable
  guidance names the owner-controlled approval and the required audit
  command. A tag cannot switch a check off.
- `skills/effect-v4/SKILL.md`: enforcement and allowlist paragraphs and
  the loop suggestions in the rule groups.
- `skills/effect-v4/lint/README.md` and `checks/effect-v4-lint/README.md`:
  the admission grammar, record, commands and counts. Consumer config
  examples live in `lint/README.md` or compiled skill fences;
  `checks/effect-v4` rejects unchecked `js` and `typescript` fences.
- ESLint inline suppression stays forbidden.
- `CHANGELOG.md`: one `## v4.0.0` section above `## v3.0.0` covering
  both slices. Bump the skill versions the edits require, under
  skill-update and the anchors gate.

## Heald: coordinator validation and the enrollment gate

The coordinator, not the implementer, runs this after the candidate
gates. Heald was rechecked 2026-12-19 (read-only):

- Heald main is 4532c36. T08b landed in e13be2f; ba28ac8 records the
  Bun tail-call gap and the owner's choice to run stack-safety tests
  under Node as well (`docs/backlog.md:191-201`). CI still pins only
  Bun 1.4.5; the Node run is pending.
- `src/format/codePoints.ts` is unchanged since c5c3837: private
  `search` at 77-90, recursive sites 87-88, one entry at 173 with
  `[0, Arr.length(ranges))`. With canonical disjoint nonempty ranges
  over Unicode scalars (length at most 1,112,064) each branch halves
  the interval, so 22 activations is a conservative bound; the genuine
  array-length bound gives 33. A figure without proof is insufficient.

Coordinator steps: lint and audit a scratch export of Heald's landed
revision with its real config, the full candidate bundle, pinned
packages and its `sourceRoot`; compare base and candidate; record
source, candidate and config hashes, versions, the actual file census,
new recursion findings and limit sites. Plant the owner's `flatMap`
walk and the original `positionAt` walk as separate static checks,
with nonreentrant combinator controls. Never edit Heald's live
worktrees. Any Heald approval record needs the owner's separate
authorization; if the `search` proof is inadequate, Heald switches to
an iterative implementation in its own session.

Heald's post-T08b dual-runtime stack-safety task blocks Heald's
enrollment, not this release. Before re-vendoring, Heald's coordinator
validates the landed source with the released lint and audit, runs
the same named stack-safety tests under pinned Bun and pinned Node
(recording executables, versions, stack options, test names and
exits, refusing empty selections and stack-size boosts), and plants
the tail-recursive `positionAt` walk and the reduced `flatMap` form,
asserting the Node stack failure and the static finding, with clean
loops passing under both engines.

## Rulings

Owner, settled: reviewed exact fixed-bound exceptions only; verified
stack-safe mechanisms; maximum applicable rigor; separate Node and Bun
evidence in Heald; Codex implements and corrects, Claude reviews
whole-tree (2026-12-18).

Coordinator, settled:

1. S01a's graph, edge, diagnostic, audit, bundle and fixture contracts
   above are inherited unchanged except where this task lifts them.
2. A bound's proof is universal over declared entry types and closed
   constructor invariants; caller-dependent bounds are ineligible.
3. Exact source and invariant digests; the external manifest is the
   only authority; mirrors must equal it structurally.
4. The Heald enrollment gate is separate from the producer release.
5. The delegated runner permits Python tests only. The implementer
   writes Bun fixtures and checks without running them and does not
   stop for that; the coordinator runs the dedicated checks on the
   exact kept tree and records results as rulings before each review.
6. New checker code follows S01a's conventions: ESM with JSDoc types,
   strict checkJs on pure modules, 250 physical lines and 80 code
   points per line, 30 lines per declaration, decision depth 3,
   8 branches, 8 local bindings, callback nesting 3, full-word names,
   exact-and-total. No unrelated edits to existing oversized modules.

## Scope and rules

Edit only S01a's rule, audit, validation and bundle modules, their
fixtures and check files, `checks/effect-v4` runtime claims, mutants
and expectations, the four normative files above, the two lint
READMEs, `CHANGELOG.md` and the skill version and anchor entries the
changes require. Do not change tool or dependency pins, Tarlatan
configuration, other skills or other projects. Do not loosen any
existing assertion; where an S01a assertion must change because
empty-only became valid-record, say which and why in the handoff.
Update `bundle.json` for intentionally changed runtime bytes; checker
mutants update only their fake manifest.

## Steps and done

1. Write approval fixtures, expectations, the depth harness, the four
   runtime claims and each distinguishing mutant first. Before
   launch, the coordinator records the S01a base rejecting the
   approved fixture with `unapproved-scc`.
2. Implement tag and record decoding, rule admission, the audit's
   authority checks and bundle integrity.
3. Finish the normative skills, consumer documentation and the
   v4.0.0 changelog section.
4. Coordinator checks on the exact tree: both
   `checks/effect-v4-lint/run.sh` and `test-run.sh`, both
   `checks/effect-v4/run.sh` and `test-run.sh`, `tl check` with typed
   Passed and every ending green, the changelog gate and README and
   changelog prose. Old and new counts, case and mutant assertions
   and test-path changes recorded as rulings.
5. Whole-tree Claude reviews, Codex corrections with refreshed checks,
   a clean final Claude gate.

Done when the admission, audit and depth checks, the old and new
corpus, the structural inventories and every mutant pass; the full
vendor layout works; the producer suite is green on the exact final
tree; every limit obligation and Heald static finding has a recorded
disposition; and the final gate is clean. The handoff reports both
slice trees, the release candidate, check and review evidence, cost
and the enrollment work Heald owes. Finished close, transfer, landing
on main, push, tag, release and any Heald approval each need the
owner's separate authorization.

## Task review

The admission findings of the external Claude S01 task review (F09,
F10, F11, F14, F18, F19, F22, F23) are disposed in the draft and
carried into this task. This finalization binds the draft to the
actual S01a interfaces and records the 2026-12-19 rechecks of Effect
4.2.1 and Heald.
