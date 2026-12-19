# S01b task: admit reviewed fixed bounds

Approved implementation task, finalized 2026-12-19 against the exact
S01a candidate. Tranche `rigor-recursion-admission`. Base commit
0802848ab1715e4a9271fcb90cc0fe8ff843f46f (tree
42b22d972737e93f36d2f1970a5364d314af8f6b) on the unpublished local
branch `rigor-recursion-integration`. Main is still
b2de7fbf1ca97975361b148814604c1d75eb8ee2 (v3.0.0). This is the second
of three independently gated slices (owner, 2026-12-19, splitting the
former S01b): S01b admits reviewed bounds; S01c adds the Effect
runtime claims, normative skill prose, the v4.0.0 changelog and the
coordinator's Heald validation. All three are one major release,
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

Normative guidance still points the other way (S01c fixes it):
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
- Depth matches `[1-9][0-9]*` and is at most 64 (owner, 2026-12-19):
  no sign, leading zero, separator, fraction, exponent, zero or value
  above 64. The cap covers any halving recursion over a safe-integer
  range (at most 54) and keeps every approved bound far below an
  engine's stack. A larger bound needs a future task.
- The reason is nonempty single-line text with no leading or trailing
  whitespace and no continuation on a following line. Reasons compare
  by exact code points.
- Recognition: a tag candidate is a line inside a `/** ... */` block
  comment whose first token, after the optional leading ` * ` prefix,
  is exactly `@recursionBound`. Nothing else is a candidate: text in
  strings, template literals, `//` comments, `/* */` comments, or a
  line where the token is not first, is ignored and grants nothing.
- Approvable declarations are exactly: a function declaration's
  implementation; a class method or constructor implementation; a
  class property declaration whose initializer is one arrow or
  function expression; a `const` variable statement with a single
  declarator whose initializer is one arrow or function expression.
  An object-literal member, inline callback or IIFE is not approvable;
  move it to an approvable declaration first.
- Attachment: a candidate is attached when its block is the last
  leading comment of an approvable declaration, with only whitespace
  between them. A candidate in a single-line `/** ... */` block is
  malformed, since the tag needs its own line.
- Every candidate is either attached or a `misplaced-tag` diagnostic
  at the candidate: on an overload signature, a multi-declarator
  statement, a non-approvable node, a block followed by another
  comment, or documentation attached to nothing.
- Every member of one component carries the same depth and reason.
- A second candidate on one declaration is `duplicate-tag`. An
  attached tag on a declaration that is not a member of a cyclic
  component is `acyclic-tag`.

Source bytes keep S01a's strict UTF-8, no-BOM identity. The rule
hashes the UTF-8 encoding of the linted text, which that identity
makes equal to the file bytes; the audit hashes the physical bytes.
There is no separate tag hash: the source hash pins the tag bytes.

## The approval record

The external manifest stays `{"schemaVersion": 1,
"boundedRecursions": [...]}`, ordered by `file`, then by first member
span. One structural decoder, shared by the rule options and the
audit, rejects unknown fields, wrong types, unsorted or duplicate
entries and spans, malformed hashes and invalid paths. The audit also
rejects duplicate keys in the raw manifest JSON before decoding; the
rule options are an evaluated JavaScript value and get the structural
check only.

Constraints on every record:

- A span is `{start, end}` with safe nonnegative integers,
  `start < end`, inside the file's UTF-16 length.
- `members` and `recursiveEdges` are nonempty; `entryEdges` may be
  empty (an exported function with no local caller has none).
- Edge identity is all five fields. Edge arrays use S01a's
  `compareEdge` order (`recursion.graph.js:25-29`); spans sort by
  `compareSpan`.
- `recursiveEdges` equals the S01a component's `edges` and
  `entryEdges` equals its `entries`; `witness` is not recorded.
- `reason`, `invariant`, `decrease` and `evidence` are nonempty
  strings with no leading or trailing whitespace; `reason` is one
  line.
- `invariantFiles` paths follow the `file` path grammar, are distinct
  from `file`, and name regular, non-symlink files inside the root.
- Two records selecting the same component are a decode error.

| Field | Meaning |
|---|---|
| `ruleId` | `rigor/no-unbounded-recursion` |
| `file`, `sha256` | Project-relative POSIX source path; lowercase SHA-256 of its exact bytes. |
| `members` | Sorted, unique S01a node spans in `file` selecting exactly one cyclic component. |
| `recursiveEdges` | Sorted exact inventory of the component's internal edges, S01a edge format. |
| `entryEdges` | Sorted exact inventory of its incoming edges from other local nodes or `"module"`, S01a edge format. |
| `maxDepth` | Integer 1 to 64: a proved upper bound on simultaneous activations of component members, initial and base-case frames included. It may be a conservative ceiling rather than a tight count. Equals every member tag's depth. |
| `reason` | The exact reason shared by every member tag. |
| `invariant` | The complete declared entry domain, including any closed type-construction invariant relied upon. |
| `decrease` | The finite measure, why each recursive step decreases it, and the worst-case bound argument. |
| `evidence` | Nonempty identifier of the owner's review or proof record. |
| `invariantFiles` | Sorted unique `{file, sha256}` for every other project file the proof relies on (types, constructors, configuration, proof artifacts). Empty only for a self-contained proof. |

The proof must hold for every valid value of every entry's declared
parameter types, including entries reached from other modules, and
for every state the recursion reads: receiver (`this`) state, captured
bindings, module state, and any path by which a callback or other
code can re-enter the component. State that code outside the proof
can change is ineligible unless a pinned invariant closes it. An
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
- An untagged component with no record yields only `unapproved-scc`,
  so all 61 S01a diagnostics stay exactly as they are. A record whose
  component has an untagged member adds `missing-tag` at that member.
- Configuration faults (a mirror that fails decoding, or two records
  for one component) make `buildConfig` throw, as S01a does for
  nonempty arrays today. A well-formed record that matches no
  component in its file is `unmatched-record`, reported at line 1,
  column 1 of that file.

Same-count edge replacement, moved declarations, changed inbound
edges and removed recursion with a surviving tag or record are all
stale or unmatched, never admitted.

## The audit's authority

The audit remains mandatory, uncached, on every routine project check,
and is the only component that establishes authorization.

- The `--approvals` file's canonical realpath is outside
  realpath(`--root`). A zero-approval project still passes the file
  explicitly. The owner selects that path in the project's routine
  check command, which the owner controls; the record's owner review
  is named by `evidence`. Until the program's independent trusted
  runner provides host isolation, this check shows the project agrees
  with the manifest the owner's command names. It does not stop a
  process with write access from editing that manifest, and the
  report says so.
- Order of decisions: a malformed command or manifest exits 2 first;
  an effective-config failure exits 2 next, as S01a does
  (`recursion.audit-engine.js:177-187`), but the report also lists
  every record whose file was not analyzed (ignored, unparseable or
  unreadable) as `record-not-analyzed`; otherwise reconciliation
  failures exit 1.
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
second detector. New focused modules (for example tag parsing, record
decoding and matching) are authorized. Add each one to `bundle.json`,
to the independent `RUNTIME` list in
`checks/effect-v4-lint/bundle-preflight.py`, to
`recursion-checkjs.json` if it is pure, and to the runner wiring. Keep S01a's flags, exit codes and schema conventions.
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
| Tag syntax is exact | Missing, extra, unattached and duplicate tag; tag on an acyclic declaration, an overload signature, a multi-declarator statement; leading zero, sign, `0`, fraction, exponent, `65` and an unsafe integer (64 is accepted); missing, multiline or padded reason; mismatched member tags. String and comment look-alikes stay clean. Each has its exact category. |
| The record is strict | Invalid JSON, duplicate keys, unknown fields, wrong types, unsorted or duplicate entries and spans, bad hash, invalid path, symlink escape, wrong `ruleId`, empty `evidence`, `invariant` or `decrease`. Exact category and exit. |
| The local match is exact | No mirror record; missing or extra member, edge or entry; moved declaration; changed reason or depth; changed recursive or initial call; equal-count edge replacement; one changed source byte; recursion removed with tag and record left. Named rule errors and the exact audit residual. |
| Authority is external | A valid-looking tag and mirror with no manifest record; a per-file or nested-config mirror that differs; the manifest inside the project, directly or through an alias; the manifest changed without the mirror. Each fails the audit even when lint alone is clean. |
| Proof identity spans files | Change only a pinned invariant file, remove it, redirect its path, change it at the same length: the audit fails although the local match passes. Paired controls: a caller-dependent synthetic bound that a new external caller breaks, against a closed declared type that prevents it. The former stays an `unapproved-scc` failure with the empty manifest; record why it cannot be approved even with a valid-looking record. |
| Admission is per component | One file with two components, one approved and one not: only the second reports. Several approved records across several files. A passing approval whose invariant lives in a pinned second file. An orphan record for a file outside the scan, with the scan floor still met. |
| Scope covers every record | Delete, ignore, move or drop from tsconfig coverage an approved file: its record fails. A zero-record, zero-cycle control with nonempty source passes. |
| The bound holds when run | Derive an instrumented copy of the approved countdown and the mutual component from their actual source. Count member activations on entry and exit, base case and return included. Call every entry member with every value of its finite domain. Check that each call returns the same result as the uninstrumented source, that entries and exits balance, that every member was instrumented and entered, that the observed maximum equals `maxDepth` (the synthetic fixtures are tight), and that the final count is zero. A mutant needing one more activation fails the named assertion `activation N exceeds recorded maximum M`. Never read `maxDepth` back as the observation or count traceback lines. |
| Each fault is caught | In clean twins, remove or change each tag, field, site and inventory entry and assert the exact residual. Each twin's fixture setup recomputes the `sha256` of its changed source, so a tag or inventory defect is not masked by a stale hash; hash staleness has its own twin. Checker mutants that weaken the tag decoder, source hash, member match, recursive-edge match, entry match, duplicate check, manifest-to-mirror equality or invariant digest, or drop the approved-component report, each fail their named structural assertion. |
| The bundle still works | Full approved policy in the S01a consumer layout, with a fresh bundle install. The consumer's lock pins the manifest SHA-256 and each file's SHA-256 independently of the copied `bundle.json`; the consumer case compares the copy against the lock. A mutant that changes runtime bytes and rewrites the copied manifest to match is killed by the lock comparison. A missing, changed or stale bundle file or record is a named failure. |

Extend the reversion census in `recursion-reversions.ts` to every new
failing project, with an exact residual for each, and keep the 65
original reversions. A thrown error, an unrelated compile error or a
stale hash is not a mutant kill. The extra-activation runtime mutant is synthetic test
instrumentation and gets no owner approval; static validation of its
stale record is a separate mutant.

## Documentation in this slice

Update `skills/effect-v4/lint/README.md` (the `boundedRecursions`
option row at line 99 and "Local callable cycles") and
`checks/effect-v4-lint/README.md` for the tag grammar, record, depth
cap, audit decision order, commands and counts. Consumer config
examples live in `lint/README.md`. The normative skills, the Effect
runtime claims and the changelog are S01c.

## Rulings

Owner, settled: reviewed exact fixed-bound exceptions only; verified
stack-safe mechanisms; maximum applicable rigor; separate Node and Bun
evidence in Heald; Codex implements and corrects, Claude reviews
whole-tree (2026-12-18); maxDepth capped at 64 and the former S01b
split into S01b and S01c (2026-12-19).

Coordinator, settled:

1. S01a's graph, edge, diagnostic, audit, bundle and fixture contracts
   above are inherited unchanged except where this task lifts them.
2. A bound's proof is universal over declared entry types and closed
   constructor invariants; caller-dependent bounds are ineligible.
3. Exact source and invariant digests; the external manifest is the
   only authority; mirrors must equal it structurally.
4. The Heald enrollment gate is separate from the producer release;
   the coordinator's Heald validation runs after S01c.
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

Edit only S01a's rule, audit, validation and bundle modules (and new
focused admission modules), their fixtures and check files in
`checks/effect-v4-lint`, and the two lint READMEs. Do not edit
`checks/effect-v4`, the normative skills, `CHANGELOG.md` or
`anchors.json` (S01c), tool or dependency pins, Tarlatan
configuration, other skills or other projects. Do not loosen any
existing assertion; where an S01a assertion must change because
empty-only became valid-record, say which and why in the handoff.
Update `bundle.json` for intentionally changed runtime bytes; checker
mutants update only their fake manifest.

## Steps and done

1. Write approval fixtures, expectations, the depth harness and each
   distinguishing mutant first. The coordinator recorded the S01a
   base before launch on the tagged countdown source (ruling R1):
   with empty arrays the audit exits 1 with `unapproved-scc`; with
   the matching record in the manifest it exits 2 with
   `invalid-bounded-recursions`; with that record in the mirror,
   `buildConfig` throws the same reason.
2. Implement tag and record decoding, rule admission, the audit's
   authority checks and bundle integrity.
3. Update the two lint READMEs.
4. Coordinator checks on the exact tree: both
   `checks/effect-v4-lint/run.sh` and `test-run.sh`, both
   `checks/effect-v4/run.sh` and `test-run.sh` (unchanged, must stay
   green), `tl check` with typed Passed and every ending green, and
   README prose. Old and new counts, case and mutant assertions and
   test-path changes recorded as rulings.
5. Whole-tree Claude reviews, Codex corrections with refreshed checks,
   a clean final Claude gate.

Done when the admission, audit and depth checks, the old and new
corpus, the structural inventories and every mutant pass; the full
vendor layout works; the producer suite is green on the exact final
tree; and the final gate is clean. The handoff reports the candidate
tree, check and review evidence, cost, and every S01a assertion it
changed. Finished close and transfer to the integration branch each
need the owner's separate authorization; nothing is published before
S01c gates.

## Task review

Codex task review mxut25yt-xv6dec (2026-12-19) raised 17 findings, 13
major. The coordinator checked each claim about the code against the
base tree, and they hold. Dispositions: F01 step 1 now names the
empty-array twin; F02 new modules and both bundle inventories; F03
disjoint recognition and attachment; F04 missing-tag, legacy residuals
and configuration faults; F05 audit decision order; F06 the owner's
command selects the manifest, and the host-isolation limit is stated;
F07 proof covers receiver, captured, module state and re-entry; F08
record constraints and the separate duplicate-key check; F09 refreshed
hashes and member and edge mutants; F10 per-component and multi-record
controls; F11 exhaustive entry coverage with result and balance
checks; F13 independent lock identity; F14 the reversion census. F12 (fold
order and full consumption), F15 (runtime summary migration) and F16
(repository release, unchanged anchors) move with their sections to
S01c's staged draft. F17: the owner capped maxDepth at 64 and allowed
a proved conservative ceiling (2026-12-19).

The admission findings of the external Claude S01 task review (F09,
F10, F11, F14, F18, F19, F22, F23) are disposed in the draft and
carried into this task. This finalization binds the draft to the
actual S01a interfaces and records the 2026-12-19 rechecks of Effect
4.2.1 and Heald.
