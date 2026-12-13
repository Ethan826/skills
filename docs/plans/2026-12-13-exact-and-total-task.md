# Task: a new skill, exact-and-total

Tranche `exact-and-total`, 2026-12-13. Coordinator: the skills-repo
session.

## Task

Write the skill the owner approved in
`docs/plans/2026-12-12-exact-and-total-design.md`: code that favors exact
types, no implicit coercion, no silent cleanup, no swallowed errors, no
unhandled cases, no divergence in the core and no partial functions, with
strict handling of input. The design is the specification. Its principle,
five rule groups, enforcement table, leniency list and placement are
settled, and so are its seven decisions. This task says where each part
goes and how it is checked.

Facts checked at `15640e2`, and those from the task review at `f0b7ced`:

- The four research reports the design cites are in this repository under
  `docs/plans/research/2026-12-12-rigor-{robustness,types,errors,totality}.md`.
  The design names their old local paths under `.superpowers/`; the
  repository copies are the ones to use. Each report says, per source,
  whether its author read it first-hand ("Read myself", "fetched", "Fetched
  as ...") or not ("UNVERIFIED", "Second-hand", "Lead, unverified").
- `scripts/anchors_gate.py` fails with `UNREGISTERED` when a directory
  under `skills/` has no entry in `anchors.json`. An original skill that
  states no tool versions is registered as
  `{"id": "<name>", "skill": "<name>", "kind": "none", "reason": "Original skill; states no tool versions."}`
  (see `gate-integrity`'s entry).
- `scripts/prose_gate.py` lints `README.md`, every `skills/*/SKILL.md` and
  every `checks/*/README.md` with the tell linter, and fails on a blocking
  finding. It and `scripts/spelling_gate.py` list files with
  `git ls-files`, so a new file that is not in the index is skipped and
  the gate still passes.
- The changelog gate checks heading syntax and order only, so it passes
  a changelog with no `v2.1.0` section.
- Changing `anchors.json` triggers the effect-v4, effect-v4-lint,
  purescript-gotchas and readable-functional-code TSDoc workflows. Any
  change under `skills/effect-v4/` triggers the effect-v4 workflow, whose
  `run.sh` counts the code blocks it extracts from that skill and whose
  `test-run.sh` tests that runner.
- The README lists skills in tables by section ("Architecture and
  languages", line 137, among others), each row with a link, a breadth
  tag (Broad, Situational or Niche) and one sentence. That section's
  introduction counts its skills (five) and describes them as narrower.
- Three existing skills allow what the new rules forbid:
  `readable-functional-code` allows `_` beside `Just` (line 151),
  `decision-core-architecture` allows unchecked casts at its edges, and an
  effect-v4 example turns a caught cause into a string (line 696).
- Releases follow SemVer for the whole repository; a new skill is a minor
  release. The top changelog version is `v2.0.0`.

## Input domain

The skill's content is the design's sections "The principle", "The
rules" (1 to 5), "Enforcement, by language", "Where leniency is right"
and "Decisions for the owner". Its sources are the research reports
only: the implementer has no network.

## Rulings

Settled; do not reopen.

1. (owner, 2026-12-12) The design and its seven decisions as accepted:
   follow Yuan on log-and-continue, with one top-level handler as the only
   place that may report and continue; enum values must not differ only by
   case, a casing mismatch is rejected, and Anthropic's advice to compare
   case-insensitively is recorded as a known disagreement; reject rather
   than repair, with rule 3's named-normalization exception; defaulting and
   deduplication sit inside rule 3, stated as covered by extension of RFC
   9413 and the W3C draft; no rule on retry limits; follow the Haskell CLC
   over Turner's invented values, and record the disagreement; the name is
   `exact-and-total`.
2. (owner, 2026-12-12) No agent-baseline block change in this release.
3. (owner, 2026-12-12) A minor release, built through a tarlatan session.
4. (coordinator) Cite only sources a research report marks as read
   first-hand. Every quotation in the skill appears word for word in a
   report. A source a report marks unverified, second-hand or a lead is not
   cited. The citation errors the design lists (Hoare's page, the RFC
   number in "A Patch for Postel's Robustness Principle", Allman's date,
   which LangSec paper holds "full recognition before processing") are
   cited as the reports correct them.
5. (coordinator) The skill states no tool versions. The enforcement table
   names settings and rules without versions, so its anchor is
   `kind: none`.
6. (coordinator) `SKILL.md` holds the principle, each rule in one or two
   sentences with a short quotation, the leniency list, the enforcement
   table (ruling 11), the review checks and the known disagreements, in at
   most 400 lines. The full citations go in `references/sources.md`,
   which `SKILL.md` links. Each gives the author, the title, the year, the
   URL and where in the source each quotation sits.
7. (coordinator) The skill is language-neutral. Language detail stays in
   the existing skills, which point to it instead of restating it.
8. (coordinator) README placement: the "Architecture and languages" table,
   tagged Broad.
9. (coordinator, task review F2) Where the design states a rule that its
   source does not state, the skill says the rule is this project's
   policy and cites the source only for what it says. Keeping the raw
   input when refusing it is policy; RFC 1122 section 1.2.3 supports
   counting abnormalities. The skill keeps each source's own limits:
   RFC 9413 allows silent discard for stateless endpoints and
   unauthenticated senders (section 5.1), and HTML makes reporting errors
   a duty of conformance checkers.
10. (coordinator, task review F3) Attribution follows the reports. The
    Haskell CLC guide prefers `NonEmpty` or an explicit match whose
    impossible branch says why; `Maybe` is cited from the library docs.
    Turner's `head` takes a caller-supplied default, and he also endorses
    matching and non-empty types; the disagreement recorded is only about
    the invented default. The "reject ... or transform" wording is cited
    to CWE-178. Allman's date correction concerns the principle's origin,
    which RFC 760 places in 1980. A source counts as read first-hand if
    any report reads it first-hand (Allman and Shore are leads in one
    report and first-hand in another); cite that report's entry. A living
    page with no date is cited with the date the report fetched it.
11. (coordinator, task review F4) The rules stay language-neutral; setting
    names go only in the enforcement table. Each table row says what the
    setting checks and what it misses, with the option that matters, as
    the reports give it: for example, `no-floating-promises` accepts
    `void` unless `ignoreVoid` is off, and Ruff BLE001 does not flag a
    handler that logs with `exc_info` and continues. Properties no setting
    checks (termination, idempotence of a normalization, a test reaching
    every handler) are listed as review checks.
12. (coordinator, task review F8) The pointers point to shared principles
    and change nothing local. Where an existing skill allows what the new
    rules forbid (the three listed in the facts), the existing text stays
    as it is, and the handoff lists each conflict for the owner to decide
    later. No harmonizing in this task.
13. (coordinator, task review F5) The README's "Architecture and
    languages" introduction is updated for the sixth skill and its Broad
    tag.

## Tests

The skill is prose, so its checks are the repository's gates plus a
source check.

| Fact | Counterexample the check must reject |
|---|---|
| The skill's `anchors.json` entry is exactly `{"id": "exact-and-total", "skill": "exact-and-total", "kind": "none", "reason": "Original skill; states no tool versions."}` | A missing entry (`UNREGISTERED`), or a valid entry with another id or reason |
| Front matter is valid YAML with `name: exact-and-total`, `license: MIT`, and a `description` that says both what the skill does and when to use it | Invalid YAML, a missing or wrong license, or a description with no "use when" |
| The prose and spelling gates pass with both new files in the index (`git add -N` in a scratch copy, or the coordinator's check). Their scan lists the new skill and all five edited skills | A run that skipped an untracked file; a planted British spelling in `references/sources.md` shows the scan covers it |
| Every quotation in both new files appears word for word (whitespace aside) in a report entry marked first-hand, attributed to that source with the right location | A reworded quote, a quote from an unverified lead, or a verbatim quote credited to the wrong source or page |
| `SKILL.md` has the principle, all five rule groups with the design's exceptions, the leniency list, the full enforcement table with blind spots, the review checks, the known disagreements and a link to `references/sources.md`, in at most 400 lines | A missing group, exception, table row or link, or a longer file |
| Each of the five pointers is present, its link resolves, and no example, local rule or enforcement detail in those skills changed | A missing pointer, a broken link, or an edit inside an existing code block |
| The README row sits in "Architecture and languages", tagged Broad, and the section introduction counts six; `CHANGELOG.md` has `## v2.1.0` directly above `## v2.0.0`, with the skill under "Behavior changes" and the pointers under "Other changes" | A row in another section, a stale count, or a missing or misplaced release entry |

## Steps

1. Create `skills/exact-and-total/SKILL.md` and
   `skills/exact-and-total/references/sources.md` (rulings 4 to 7).
2. Register the skill in `anchors.json` (ruling 5) and add its README row
   (ruling 8).
3. Add one pointer each, in prose, to the new skill from `effect-v4`
   (Schema, `Match`, typed errors), `purescript-rows-and-newtypes` (smart
   constructors), `decision-core-architecture` (total core, decoding at the
   boundary), `gate-integrity` (fail closed) and `readable-functional-code`.
   Each pointer is added text only (ruling 12).
4. Add a `## v2.1.0` changelog section above `## v2.0.0`: the new skill
   under "Behavior changes", the pointers under "Other changes".

## Rules

- Change nothing else in the five existing skills: no rule added, dropped
  or weakened there.
- Do not change `scripts/`, `checks/`, pinned versions or the
  agent-baseline block.
- No network: cite from the reports, never from memory.
- Create no tags, commit nothing outside the supervisor's procedure, push
  nothing.

## Done when

- The coordinator's check passes: the repository gates (anchors, spelling,
  changelog, prose) with the new files in the index, and
  `python3 -m unittest discover -s scripts`; and, outside the sandbox,
  `run.sh` and `test-run.sh` in each of `checks/effect-v4`,
  `checks/effect-v4-lint` and `checks/readable-functional-code-tsdoc`, and
  `checks/purescript-gotchas/run.sh` with its Python tests (the workflows
  a change to `anchors.json` triggers).
- The coordinator reads both new files against the reports, quotation by
  quotation, and the five pointer diffs.
- The handoff lists each quotation with the report and line it comes
  from, each pointer edit, and each conflict found under ruling 12.

## Task review

Codex task review `mxma7e4s-ut5kdn` (2026-12-13) returned eight
findings, all answered here within the owner's rulings.

- F1: a fact on `git ls-files`, and a test row and "Done when" that put
  the new files in the index.
- F2: ruling 9 separates policy from what the sources say.
- F3: ruling 10 corrects the attributions and settles undated and mixed
  sources.
- F4: ruling 11 puts each setting's reach and blind spot in the table.
- F5: ruling 13 updates the README section introduction.
- F6: the test table now checks the exact anchors entry and every
  front-matter field. It also checks each quotation's source and
  location, what `SKILL.md` must contain, the pointers, and the release
  entry.
- F7: "Done when" lists every workflow the change triggers.
- F8: ruling 12 keeps existing skills as they are and lists conflicts for
  the owner.
