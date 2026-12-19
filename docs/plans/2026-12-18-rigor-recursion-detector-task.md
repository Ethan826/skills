# S01a task: resolved local callable cycles

Approved implementation task following the independent Claude S01 task review,
2026-12-18.
Tranche `rigor-recursion-detector`. Baseline
b2de7fbf1ca97975361b148814604c1d75eb8ee2 (v3.0.0). This is the first of
two independently gated, unpublished slices. S01b adds admission of
reviewed bounds. Both must be integrated in one major release; see the
release and session arrangement at the end of this task.

## Problem

Heald's T08b planted fault: a tail-recursive position walk passed a
100,000-line Bun test while its non-tail counterpart exhausted the stack.
A recursive callback under Option.flatMap has the same re-entry:

```ts
const walk = (p: Position): Option.Option<Position> =>
  reached(p) ? Option.some(p) : Option.flatMap(advance(text, p), walk)
```

Owner, 2026-12-18: constrain TypeScript core to a finite maximum
synchronous call-stack depth independent of traversal input. Tail
position grants no exception. Require an exact reviewed bound for any
recursive cycle. Implement the detection half here with no admitted
cycles yet. S01b adds the fixed-bound interface and normative prose.

Observed baseline:

- `skills/exact-and-total/SKILL.md:299-309` requires termination but
  omits the independent call-stack obligation. readable-functional-code
  rule 10 and Effect's loop messages recommend recursion.
- `skills/effect-v4/lint/eslint.rules.js:260-268,389-463` has typed
  ESLint parsing, sourceRoot, layer, vocabulary and test overrides.
- `checks/effect-v4-lint` expects 54 must-fail fixtures, 109 expected
  rule reports, 4 notices and 16 clean controls. Existing lint.ts accepts
  substrings for must-fail rule reports and matches notices exactly.
  run.sh and test-run.sh copy a single eslint.rules.js.
- Pins: Effect 4.2.1, ESLint 10.16.0, @eslint/js 10.0.1,
  typescript-eslint 8.74.0, eslint-plugin-functional 10.0.1,
  TypeScript 6.0.3 for lint and 7.0.2 for compiled examples.
  Skills CI pins Bun 1.3.6. Preserve package and lock pins.
- Effect house style calls Option.match and Boolean.match with handler
  records, so callback detection must cover records as well as direct
  referents. Existing class and function forms are legitimate inputs to
  the checker even when another lint rule rejects their syntax.

## Scope

Add error rule `rigor/no-unbounded-recursion` to the existing
`buildConfig` factory for every regular .ts file (including .d.ts)
under sourceRoot, default src. Include any layer or vocabulary, even
when a test glob overlaps sourceRoot. Outside-root tests and tools keep
their current rules. The sourceRoot is a nonempty project-root-relative
POSIX path without empty, '.', '..', glob or backslash segments, leading
or trailing slash; reject invalid roots at config construction.
Use realpath(tsconfigRootDir) as the project root and carry the
projectRoot and sourceRoot into rule options. Existing compatible
callers retain their parameters. The optional `boundedRecursions`
option accepts only the empty array in this slice. A cyclic component
always produces an error. S01b will specify nonempty approval semantics.

Use the actual TypeScript parser program, compiler AST and checker
symbol identity. Missing file/program, unreadable source or unresolved
within the supported grammar is a named failure. A .d.ts or code with
no callable bodies can scan successfully. No root-wide suppression or
per-file exception.

## Exact local graph

Nodes are executable function-like declarations or expressions:
module/local declarations, arrows, function expressions, methods
(including object methods), explicit constructors, inline callbacks,
async/generator callables and IIFEs. Identity is the function-like
node's half-open UTF-16 span from getStart(sourceFile) excluding trivia
to end, plus the containing project-relative file. A function expression's
inner name and binding refer to the same node, and overload signatures
map to their executable implementation. An initialization pseudo-node,
`module`, represents the top-level evaluation context. Nested function
declarations establish nodes without invocation edges until called.

Each call in a callable's body, parameter initializer or binding-pattern
default belongs to that callable. Class extends expressions, computed
member names, decorators, static fields and static blocks belong to the
context evaluating the class; enum initializers and namespace bodies
belong to the enclosing context. Instance field initializers belong to
the explicit constructor. For a class without explicit constructor,
instance-field execution is an `implicit-constructor` limit site, with
its calls inspected and included in the limit evidence. Ordinary
type nodes and non-executable declarations are excluded.

Edges include:

- Direct, optional and parenthesized calls of local callable identities;
  resolve transitive immutable local aliases and named function
  expressions. Explicit new expressions resolving local constructors
  are construct edges.
- Potential callback invocation edges from the context of a call to
  callable argument referents or inline callable nodes, including those
  reached through parentheses, satisfies, conditional/logical operands,
  literal array elements, literal object property values or method
  shorthand, and statically resolved member references. Follow simple
  immutable aliases of these literal aggregates; spreads, computed or
  mutable aggregate flow are named limits. In particular, support
  Option.flatMap, Array.map (data-first and curried), Option.match
  handler records, Boolean.match thunks and Match.tags handlers without
  depending on names of Effect imports. Callback bodies run under
  their own node identity. Treat these direct argument shapes
  conservatively as potential invocations, even for a call that may
  store rather than invoke the value. A mere reference in a type,
  comment, string, unused assignment, comparison, return or data
  expression outside an argument does not form an edge.
- Resolve property calls to local method declarations, callable-valued
  readonly class fields, and non-computed callable-valued properties of
  local const object literals. Include static/instance distinction,
  optional calls, explicit super method calls and a statically resolved
  instance receiver. For virtual dispatch through this or a class
  receiver, use checker-resolved local declarations and every same-module
  override in the explicitly resolved inheritance hierarchy that could
  dispatch from the receiver's type. For a resolved interface member,
  include same-module implementations with explicit resolved implements
  or extends relationships. An ordinary call on a named class's static
  member resolves to that class's implementation; dynamic this on the
  static side follows resolved static overrides. Every potentially open
  virtual call gets an audit limit entry for further unmodeled dispatch.
  Structural/implicit implementation, arbitrary receiver flow, getter/
  setter execution, mutable fields, computed target names and reflection
  are limits. Overapproximation of statically possible runtime targets
  for virtual calls is intentional. Never claim that a checker-selected
  base method is the only possible dynamic target.

Invocation site span is the entire CallExpression or NewExpression,
excluding enclosing parentheses. Callback site is the actual referent,
inline callable, property-value or element expression admitting the
edge; for shorthand methods use that method declaration. For an
aggregate alias use the argument's syntactic site and the original
property/element referent as origin, so two entries for the same
callable through that aggregate remain distinct. For other edges
origin equals site. Distinct sites or origins remain distinct edges.
Represent edges as {from, to, site, origin, kind} with span endpoints,
except from can be the literal "module". kind is call, construct or
callback. Order by site.start, site.end, origin.start, origin.end,
kind (ASCII lexical), to.start, to.end, from (module first, otherwise
start then end). Sort nodes by start/end.
Sort components by first member's start/end. A cyclic strongly connected
component (SCC) has multiple members or a self-edge. Return all internal
edges, supported incoming entry edges, and the shortest cycle through
its first member (breadth-first traversal with the stated edge order
breaking ties). Keep one deterministic cycle witness, without
enumerating all simple cycles.

Use a documented published SCC algorithm, implemented with explicit
worklists for AST walk, graph traversal and witness. The compiler,
parser and ESLint's own internals are external dependencies; their
failures remain gate failures. No claim of proving termination or every
possible runtime call path.

Limit sites are independently inventoried with file, span, kind and
reason. Include externally resolved calls (distinguish library,
project-other-module and unresolved external flow), parameter call,
returned callable, mutable/computed alias, stored reference later
invoked, implicit constructor, field/accessor dispatch, open virtual
dispatch, structural implementation, prototype mutation, call/apply/bind,
tagged-template dispatch, reflection and other unsupported syntax.
Do not hide unresolved supported local bindings among limits. Identify
actual unresolved local target errors where the compiler's type/symbol
evidence is missing inside the supported grammar.

## Diagnostics and mandatory project audit

The analyzer returns nodes, supported edges, SCC/member/entry/witness
inventory, analysis failures and limit sites. Use one implementation
for ESLint and the audit. The latter independently calls the same
analyzer using the effective parser and options in the real lint
configuration; compare its recursion reports structurally against
actual ESLint results for the same file and tree.

| Category | Channel and effect |
|---|---|
| Unapproved SCC | One severity-2 rule error at its first member, including exact members, internal edges, entry edges and witness. |
| Unreadable/invalid source, missing program, unresolved supported target | Severity-2 rule error where the rule can run, otherwise fatal parser/config/audit finding. Incomplete analysis fails. |
| Limit site | Audit JSON entry only. Review convention under gate-integrity; coordinator records exact limit inventory, reviewed tree, disposition and unresolved review obligations. |
| Inventory or effective-config failure | Audit failure identifying file and category; no rule message necessary. |
| Counts and inventory | Audit JSON including zero SCCs; no lint message for success. |

A standard reviewed limit is an analysis boundary, and a complete
local graph can have limits; the coordinator must review the observed
inventory before claiming the scoped review complete. Unreadable
source, parse failure or unresolved supported target is incomplete
analysis. Preserve actual zero warnings consumer lint.

Supply `recursion.audit.js` as the executable companion. Its v1
invocation is:

```sh
bun path/to/recursion.audit.js --root PROJECT \
  --source-root src --approvals APPROVED_JSON \
  --min-files N --expect-file src/domain/known.ts
```

The approvals file is outside the canonical project root. S01a accepts
only the exact object {schemaVersion: 1, boundedRecursions: []}; reject
other shape, duplicate keys, extra fields or nonempty array. S01b owns
the full admission grammar. All flags are separate name/value argv
words, each required exactly once except --expect-file (one or more
unique project-relative file names). Reject unknown, duplicate, missing,
equals-form or malformed flags; N is positive safe decimal integer.
Exit 0 for complete passing audit, 1 for a failed scoped obligation,
2 for invalid CLI/tool/config/manifest input. All invocations with
valid inputs produce one deterministic structured JSON report on stdout;
tool/usage errors report a named reason, nonzero exit, and a structured
error where a report can be produced.

Enumerate the physical source tree independently of ESLint, recursively
for every regular .ts file under the validated real sourceRoot.
Reject symbolic links and nonregular entries inside that tree.
List other regular-file extensions as unscanned boundary inventory;
the coordinator reviews applicable source kinds. Include every .ts
file, including generated .ts if it is in sourceRoot. Require scan
floor, named members and nonempty source. Compare enumerated files,
actual ESLint results and analyzed sources in both directions. Using
ESLint's default file-relative config lookup at --root, call
calculateConfigForFile on each scoped file, require severity 2,
noInlineConfig true, canonical rule projectRoot/sourceRoot equality,
typed parser with its real project options and empty approval options.
Require no ignored, absent or untyped scoped file, and no alternate
nested config weakening these conditions. Run uncached over exact
files; document authoritative routine command and config lookup.
Consumer ESLint --max-warnings 0 is still required for other rules.
For scoped files, the audit treats fatal parse errors and unjustified
missing or mismatched recursion reports as failures. Ordinary notices
from unrelated rules retain their existing ESLint policy.

Analyze physical file bytes as strict UTF-8, refuse BOM and decode
failure, compare decoded text against parser/linter input. The report
contains schemaVersion, ruleId, root-relative scoped and unscanned file
inventory, exact per-file node/edge/cycle counts and structural
components and diagnostics, limits, bundle/config identity and
outcome. Sort by POSIX file then source position; use one-based
UTF-16 line/column for humans. No host absolute path in fixture
expectations. The coordinator records candidate digest, command,
configuration inputs, tool versions and exact report.

## Implementation and bundle

Use ESM JavaScript so the existing Node/ESLint consumers load the
unchanged public buildConfig entry. Use JSDoc types and strict
checkJs/noEmit with pinned TypeScript 6.0.3 for new pure graph,
resolution, validation and typed adapter logic. Require strict null
checking and named representations for absent symbols/errors.
Platform entrypoints isolate native filesystem, process, hashing
and ESLint interfaces and validate input at boundaries. The existing
lock lacks @types/node; do not fabricate platform declarations or
weaken strict pure checks. If full typing of the platform adapters
requires an added dev dependency, report that concrete need to the
coordinator under dependency-intake before changing dependencies.
Test all platform paths under the pinned installed tools. The existing
large eslint.rules.js needs targeted wiring only.

Create explicit bundle manifest `skills/effect-v4/lint/bundle.json`
containing exact runtime file names and SHA-256, excluding itself from
its digest entries. Define the runtime set (eslint.rules.js, audit,
new graph and adapter modules and bundle verifier). Validate the
manifest strictly, with duplicate keys/paths and unknown runtime files
rejected, against the actual file inventory before any dynamic
rule/audit import. Keep verification bootstrap independent of sibling
modules. In the ordinary producer check and its consumer-layout case,
verify all required bundle files, including the verifier itself,
before running them. Missing, extra or mismatched artifact produces
a named failure. The consumer copies exact bytes to a dedicated bundle directory and pins
manifest and per-file digest in its owner-trusted lock. The dedicated
directory may contain reference documentation; unknown runtime files
or manifest artifacts fail inventory. Replace the old
recommendation to insert a provenance comment into eslint.rules.js.
Use the commit and per-file hashes for provenance. Both check copy
paths consume the same complete explicit bundle. Existing checker
mutants that edit a rule in a fake repo must update that fake
manifest for the intentionally changed bytes so the named original
assertion kills the mutant. Integrity mutants leave the original
manifest in force. No production self-authorizing digest update.

## Test layout and table

Preserve existing lint fixtures and their precise totals (54/109/4/16)
as a regression suite. New detector-specific fixtures live in
`checks/effect-v4-lint/projects/<case>/project/`, with individual
eslint.config.js, tsconfig.json, source and optional tests.
Sibling `approvals.json` (outside project root) has empty authority.
Sibling `expected.json` names exact exit, relative scanned/unscanned
files, structural recursion messages (rule, category, severity, site,
members, edges, witness), expected limits and graph counts. Define
a strict case-list file with every case project, expected outcome and
named scan member; detect missing, extra, malformed and duplicate
members in both directions. For production clean cases run pinned
tsc --noEmit against the project's clean-source tsconfig. Cases
intentionally violating other house rules declare exact expected
existing reports so detection is independent. Do not put parse errors
or ignored/tsconfig-excluded inputs in the existing single project.
Apply exact new-rule expectations (empty where appropriate) to all
existing fixtures too.

Keep run.sh's existing version checks, Effect module check and lint.ts
order. Run new bundle verification ahead of imports and new case
runner after the existing lint.ts result, preserving original failure
reasons. Then execute strict checkJs and clean type controls. Report
the preserved baseline counts plus exact new project/case/diagnostic
counts; update test-run.sh ok_re to the exact candidate summary.
Each mutant starts in a fresh scratch copy and an unplanted edit fails
the case setup. Run via a cross-platform subprocess timeout (120s per
ordinary case or 300s for the generated graph stress case initially);
record exit/signal/timeout independently. Timeouts fail unless a
specific distinguishing row requires and asserts that symptom.
Report actual baseline and candidate durations and proposed CI budget;
if the existing full suite makes the expanded suite impractical, reuse
the existing dependency install and select each named mutant's relevant
case by test-run.sh case dispatch while proving the ordinary command
always runs the full inventory.

| Fact | Distinguishing cases |
|---|---|
| Direct callable cycles | Tail/non-tail self calls, nested const arrow, named function-expression inner name, function declaration/overload and implementation, parenthesized/optional calls, async and generator callable. Every spelling has exact member/edge diagnostic and near miss. |
| Callback potential recursion | flatMap and Array.map data-first/curried; alias callback; Option.match referent handler, Boolean.match thunk, Match.tags record, array/conditional/logical and satisfies argument, local handler aggregate alias, shorthand method and static-method reference; matching nonreentrant controls. |
| SCCs and sites | Module mutual recursion, outer->inner->outer, IIFE-to-ancestor, local helper receiving callback, two SCCs, two distinct edges within one SCC, acyclic chain; pin edge order, shortest witness and incoming entry sites. |
| Actual symbols | Lexical shadowing, outer alias retained despite inner name, unrelated names, transitive const alias, static/instance same-name near miss. Plain mentions, types, strings, comments and unused noninvoked references pass. |
| Methods and dispatch | this.m, class static, resolved local instance, mutual methods, readonly arrow field and const object's arrow members, new explicit constructor, super.m; base-to-derived override cycle with acyclic counterpart; explicit interface implementation and open-dispatch limit. |
| Evaluation region | Default-parameter recursion, class static initializer entry and explicit constructor field-initializer edge; computed names, decorators, enum/namespace and implicit constructor boundaries with exact attribution. |
| Limit taxonomy | Cross-module direct calls and cycle, external library, returned/stored callable, mutable/computed alias, parameter invocation, accessor/open dispatch, call/apply/bind, tagged template; each limit kind has an observed site. Unresolved supported local binding fails. |
| Safe syntax | Named Array.unfold/reduce/reduceRight, Iterable.unfold with no re-entry, declaration-only .ts, other file-extension inventory. No stack proof follows from the clean graph. |
| Scope and escapes | Nondefault root, domain/format/facade/unclassified/vocabulary, test-overlap; nested config removing rule or changing empty mirror, severity 1, inline directive, no type services, excluded/ignored file, empty/too-small root or missing named file, invalid root and invalid UTF-8/BOM, parse failure. Exact error or audit category. |
| Graph traversal pressure | Generate flat shallow source plus chain and ring graphs, at least 100,000 nodes for pure graph solver, with expected size/component/witness. Calibrate on pinned Bun so a deliberately non-tail recursive SCC and witness mutant both fail the named stack-overflow assertion; keep the exact chosen size fixed in expectations. For the AST walker use deep synthetic node traversal control within parser limits and review explicit worklist. |
| Checker and case mutants | Registration, severity, self/callback/alias/override edge, evaluation context, SCC/member/entry or deterministic-witness, typed analysis, config and scan/manifest checks: each altered implementation is killed by its intended structural assertion. Remove the defect from each must-fail case and assert exact residual reports. |
| Bundle and command | Missing/extra/changed module, missing bootstrap/dependency, malformed manifest, unknown flags/duplicate flag/approvals inside project, ordinary vendored directory with no private path. Compare actual exits and report structure. |

For normal mutants a thrown error is not evidence of a failed test.
For graph-pressure probes specifically, isolate the non-tail recursive
mutant in a child, catch its RangeError at the test boundary and fail
the named "graph traversal exhausted stack" assertion. An unrelated
exception or timeout is not a kill. The iterative positive control and
the planted non-tail mutants must exercise the same graph. Persist the
measured size and engine version. This demonstrates the analyzer's
own iterative graph machinery within its input domain.

## Rulings, steps, and done

Owner rulings: maximum applicable rigor, TypeScript tail position is
insufficient, default-empty bounded approvals with owner review, Codex
implementer/corrector and Claude reviewers. Coordinator rulings after
task review: exact graph/context/diagnostic contracts above, published
algorithm, audit limits review-only with recorded evidence, two
unpublished slices, standalone check until general trusted runner.

Apply the strongest relevant readability budgets as fiat review
conventions for new checker modules: 250 physical lines, 80 code
points, 30 lines per declaration, decision depth 3, branches 8,
local bindings 8 (Tarlatan v0.3.12 eslint.limits.rules.js:55-60),
and max-nested-callbacks 3 (Tarlatan v0.3.12 eslint.rules.js:138-141,
meaning actual inline callback nesting). Use named transformations and
full-word names. Explicit worklist mutation is justified in the
checker tooling; Effect application restrictions remain active in
fixtures and consumers. Intentional negative and generated stress
fixtures are scoped to their tested purpose. Avoid unrelated edits of
existing oversized modules. New code uses exact-and-total,
gate-integrity, test-first, readability, verify-before-claiming and
skill-update as relevant.

1. Write distinguishing fixtures, census and golden expectations first.
   Run the original ESLint config on the distinguishing fixture and
   assert the missing exact recursion diagnostic against an independent
   expectation, before the new bundle/audit is introduced.
2. Implement graph, exact diagnostics, config, audit, bundle and
   fixture harness. Run all old/new tests, case and checker mutants,
   clean type checks and vendor layout.
3. Update lint README and checks README for the intermediate detector,
   exact bundle, command, claim and limits. Normative skills, final
   approval examples, stack-safe runtime claims and single release
   changelog belong to S01b. Do not change anchors, tool versions,
   other projects or Tarlatan config.
4. Coordinator runs on exact candidate
   checks/effect-v4-lint/run.sh and test-run.sh,
   checks/effect-v4/run.sh and test-run.sh, configured tl check and
   scripts/changelog_gate.py plus configured README/changelog prose.
   Inspect actual exits and typed tl Passed and all individual endings;
   record commands, versions, tree, report and mutation assertions as
   rulings before review. Refresh evidence after tree changes.
   Reuse pinned dependencies in isolated checks; separate tool failures.
5. Whole-tree Claude review, Codex corrections, clean final Claude
   gate. Handoff includes exact graph/fixture counts, runtime costs,
   new and changed assertion paths and rationale, scoped limits and
   coordinator-owned check results.

Done when detection/audit/bundle contracts and all old/new fixture and
mutant checks pass, every review finding settled, and final gate is
clean. Report exact candidate tree and check identity. No full bound
admission or consumer enrollment exists at this intermediate stage.

After separately authorized finished close and transfer, keep S01a's
candidate on a local integration branch rooted at the current main
baseline, unpushed and untagged. S01b task is finalized against that
exact candidate. Its implementation, checks, and separate final
Claude gate precede a single authorized integration/landing on main.
The changelog gets one next-major section (v4.0.0 if main remains
v3.0.0); do not publish an intermediate detector-only release.

## Task review

The externally reviewed combined S01 task received 10 major and 13 minor
findings. The coordinator verified each and revised the task into two
independently gated slices, adopting the reviewer's split recommendation.
The owner approved proceeding with implementation using this disposition,
without waiting for the native Claude task-review command. Evidence is
recorded in the coordinator's execution record. The initial whole-tree
Claude implementation review rechecks these settled task requirements.
