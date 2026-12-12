# Design: a skill for exact types and total code

2026-12-12. Status: approved by the owner on 2026-12-12, with every
recommendation under "Decisions for the owner" accepted. Nothing is
built yet.

## What the owner asked for

Code that favors exact types, no implicit coercion, no silent cleanup,
no swallowed errors, no unhandled cases, no divergent code and no
partial functions, with strict handling of input ("more of a hardass on
input than Postel"). The rules must rest on published sources, which
outrank anything an agent derives. "Divergent" is meant in the sense of
the Wikipedia article: a computation that does not terminate or ends in
an exceptional state.

## The research

Four read-only research passes, each fetching and quoting its sources:

| Part | Report |
|---|---|
| Robustness and strict input | `.superpowers/audit-2026-12/rigor-research-robustness.md` |
| Exact types, coercion, silent normalization | `.superpowers/audit-2026-12/rigor-research-types.md` |
| Errors | `.superpowers/audit-2026-12/rigor-research-errors.md` |
| Totality, divergence, exhaustiveness | `.superpowers/audit-2026-12/rigor-research-totality.md` |

Each report gives author, title, year, URL, verbatim quotes with their
location, and whether the source was read first-hand. The skill cites
only first-hand sources. Citation errors found along the way (Wikipedia's
Hoare page number, the "Patch for Postel" paper's RFC number, Allman's
date, the LangSec paper that actually holds "full recognition before
processing") are recorded in BACKLOG.local.md and avoided.

## The principle

Every value has exactly one meaning, and every path is visible. When
code cannot tell what something means, it refuses and says why; it does
not guess, convert quietly or carry on.

## The rules

Each rule below lists its main sources. The skill states each in one or
two sentences, quotes the source briefly, and names the setting that
enforces it.

### 1. Input: recognize fully, then act; never pick a reading

- Parse input once, at the boundary, into a type that holds only valid
  values, before any of it is acted on. A check that returns a boolean
  throws away what it learned. (King, "Parse, don't validate", 2019;
  Bratus et al., "Curing the Vulnerable Parser", 2017, "full recognition
  before processing".)
- Input with more than one reading is an error, whatever the readings
  hold; do not choose the first or the last. (RFC 760 and RFC 791 permit
  tolerance only "where the meaning is still clear"; RFC 9413 rejects
  processing "according to the inferred intent of the sender"; Momot et
  al., "The Seven Turrets of Babel", 2016: "one should not be liberal,
  but definite".)
- Reject malformed input with an error that names what was wrong and is
  sent to whoever made it; do not repair it, and do not drop the bad
  part and keep the rest. (RFC 9413 sections 2.1 and 5.1; Seven Turrets
  remedy f; CWE-182.)
- Keep the raw input when refusing it, so nothing is lost. (RFC 1122
  section 1.2.3 on logging abnormalities.)

### 2. Exact types

- Give each domain value a type that admits only its legal values, and
  model state-dependent data as a tagged union in which each case holds
  only its own fields. (Minsky, "Effective ML", 2011 and 2013; Wlaschin,
  "Designing with types", 2013.)
- Where a constraint is not structural, wrap the primitive in a type
  whose raw constructor is hidden and whose public constructor returns
  failure as a value. (Wlaschin; HaskellWiki "Smart constructors"; King,
  "Names are not type safety", 2020.)
- No `any`; take `unknown` and narrow it with a parser or guard. No casts
  or assertions to narrow. (typescript-eslint `no-explicit-any`,
  `no-unsafe-*`, `no-unsafe-type-assertion`; mypy
  `--disallow-any-explicit`.)

### 3. No implicit coercion and no silent normalization

- Strict equality only; conditions take booleans only; one primitive type
  per `+` or template operand; no bool used as a number. (ECMAScript
  7.2.13, 7.1.2, 13.15.3; CWE-1024; CWE-704; MDN; Python's bool docs.)
- Do not trim, case-fold, Unicode-normalize, strip or default input
  unless a stated rule requires it. When one does, it happens in one named
  function whose output has its own type, the verbatim value is kept
  beside it, the function is idempotent and tested as such, and
  validation, comparison and action all use that same output. (W3C
  String Matching, 2026 draft, section 3.2.5; RFC 8264 sections 3 and 7;
  CWE-180, CWE-178; the Spotify username incident, 2013; the GitHub
  dotless-i incident, 2019.)
- Do not rely on a standard parser's leniency: Python's `int()` trims and
  accepts any Unicode digit, and JavaScript's `Number("")` is 0. Check
  the shape first. (Python and ECMAScript documentation.)

### 4. No swallowed errors

- Every error a call can signal is handled, propagated or turned into a
  defect where it arrives; nothing discards it, and `void` or
  `let _ =` does not count as handling. (CWE-390, CWE-252; Effective Go;
  Rust `#[must_use]`; typescript-eslint `no-floating-promises`.)
- A handler that is empty, or only logs and continues, counts as ignoring
  the error. (Yuan et al., OSDI 2014: 92% of catastrophic failures came
  from mishandled non-fatal errors, and a log-only handler counts as
  ignoring; CWE-1069.)
- Catch the most specific error the code can recover from; a catch-all
  belongs only in one top-level handler that reports. (Yuan; CWE-396;
  Shore, "Fail Fast", 2004.)
- Never substitute a default, null or weaker setting when an operation or
  required input fails. (Shore; CWE-636.)
- Keep the cause when wrapping an error; expected failures are typed
  values, and panics are for broken invariants; an `expect` or "cannot
  happen" branch says why. (Rust book 9.2 and 9.3; Effect v4 error docs;
  clippy `map_err_ignore`.)
- Every error handler in shipped code is reached by a test. (Yuan:
  23% of catastrophic failures would have been caught by statement
  coverage of handlers.)

### 5. Total code: no partial functions, no divergence in the core, no unhandled cases

- Core functions return a value of their declared type for every input of
  their declared type, and every way they can fail is in that type.
  (Turner, "Total Functional Programming", 2004; Hoare, 1969, p. 579, for
  divergence including abnormal termination.)
- Every case analysis over a closed type names every case, checked by
  the compiler or linter; no catch-all arm stands in for named cases,
  except one that proves the value impossible (`never`,
  `Match.exhaustive`). (Maranget, 2007; Real World OCaml, "Catch-All
  Cases"; typescript-eslint `switch-exhaustiveness-check` with
  `considerDefaultExhaustiveForUnions` off; Rust book 6.2.)
- No partial operations in core code (`head`, `fromJust`, `unwrap`,
  unchecked indexing, the non-null `!`); use a match, a total variant or
  a type such as `NonEmpty`. Do not check and then call the partial
  accessor; fuse them. (GHC base warnings; Haskell CLC guide; HaskellWiki
  "Avoiding partial functions"; `noUncheckedIndexedAccess`;
  `no-non-null-assertion`.)
- Divergence (process exit, panic, `Effect.die`) happens only at the
  program's edge or for a broken invariant, never for expected failures.
  (Rust book 9.3 and 12.3; Effect v4 docs.)

## Enforcement, by language

The skill has one table: TypeScript (`strict` plus
`exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, which
`strict` does not include, and the typescript-eslint and ESLint rules
named above); Python (mypy `--strict` with `--disallow-any-explicit` and
`--strict-equality`; Ruff BLE001, S110, E722, ANN401, PGH003, E721);
Haskell (`-Wall`, `-Wincomplete-patterns`, the `x-partial` warnings);
PureScript (exhaustiveness by default, the `Partial` constraint, hidden
constructors); Rust (clippy `unwrap_used`, `indexing_slicing`,
`wildcard_enum_match_arm`, `let_underscore_must_use`, `map_err_ignore`).
effect-v4's reference lint config is the model for how a project adopts
them, and gate-integrity's rule that a check holds only when it is
gated applies.

## Where leniency is right

Each of these comes from the sources: many independent senders who cannot be
asked again (HTML's error recovery, which is itself specified and still
reports errors); an unknown value in a field the format says to ignore
(RFC 1122's fifth error code); display-only paths; tests, examples and
prototypes (Rust book 9.3); a named suppression where continuing is known
to be correct (Python's `contextlib.suppress` docs); one top-level
handler that reports and moves to the next unit of work (Shore); a
normalization that is a stated product decision, done as rule 3 says.

## Where it lives

1. A new skill holds the principle, the five rule groups, the leniency
   list and the enforcement table, language-neutral. Proposed name:
   `exact-and-total`.
2. Existing skills keep their language detail and point to it instead of
   restating it: effect-v4 (Schema, `Match`, typed errors),
   purescript-rows-and-newtypes (smart constructors),
   decision-core-architecture (total core, decoding at the boundary),
   gate-integrity (fail closed), readable-functional-code.
3. No baseline-block bullet in this release. The behavior pilot can
   measure whether the skill alone changes what agents do; add the bullet
   only if it does not, since a block change is a major release.
4. It ships as a minor release (a new skill), built through a tarlatan
   session.

## Decisions for the owner (all recommendations accepted, 2026-12-12)

1. Log-and-continue. Yuan et al. count a log-only handler as ignoring the
   error; CWE-390 accepts "alert the user ... and let the program
   continue"; Ruff's S110 suggests logging as the fix. Recommendation:
   follow Yuan, with one top-level handler as the only place that may
   report and continue.
2. Vendor-advised normalization. Anthropic's structured-outputs docs
   advise comparing enum values case-insensitively. Recommendation: the
   skill says to choose enum values that do not differ only by case and to
   reject a casing mismatch, and records the vendor advice as a known
   disagreement.
3. Reject or repair. CWE-178 and CWE-182 allow "reject ... or transform";
   RFC 9413 and the W3C draft favor rejecting. Recommendation: reject,
   with the named-normalization exception in rule 3.
4. Defaulting and deduplication. No source addresses them directly; the
   rule extends RFC 9413 and the W3C draft by analogy. Recommendation:
   keep them inside rule 3 and say they are covered by extension.
5. Retry limits. No source requires a stated limit. Recommendation: leave
   it out, since no source supports it.
6. Totality by invented values. Turner defines 0/0 = 0 and a `head` with a
   default; the Haskell Core Libraries Committee prefers `Maybe` or
   `NonEmpty`. Recommendation: follow the CLC and record the disagreement.
7. The name: `exact-and-total`, or another.
