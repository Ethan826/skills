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

Facts checked at `15640e2`:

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
  finding.
- The README lists skills in tables by section ("Architecture and
  languages", line 137, among others), each row with a link, a breadth
  tag (Broad, Situational or Niche) and one sentence.
- Any change under `skills/effect-v4/` triggers
  `.github/workflows/check-effect-v4.yml`, whose `run.sh` counts the code
  blocks it extracts from that skill.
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
   sentences with a short quotation and the setting that enforces it, the
   leniency list, the enforcement table and the known disagreements, in at
   most 400 lines. The full citations go in `references/sources.md`,
   which `SKILL.md` links. Each gives the author, the title, the year, the
   URL and where in the source each quotation sits.
7. (coordinator) The skill is language-neutral. Language detail stays in
   the existing skills, which point to it instead of restating it.
8. (coordinator) README placement: the "Architecture and languages" table,
   tagged Broad.

## Tests

The skill is prose, so its checks are the repository's gates plus a
source check.

| Fact | Counterexample the check must reject |
|---|---|
| The new skill is registered in `anchors.json` | A skill directory with no entry (`UNREGISTERED`) |
| `SKILL.md` has YAML front matter with `name: exact-and-total`, a `description` that says what the skill does and when to use it, and `license: MIT` | A missing or mismatched name |
| `SKILL.md` and the README pass the prose gate, and every changed file passes the spelling gate | A blocking tell or a British spelling |
| Every quotation in `SKILL.md` and `references/sources.md` appears word for word in one of the four reports, and its source is marked read first-hand there | A quotation reworded from memory, or taken from a source a report marks unverified |
| The five pointer edits are prose only; `checks/effect-v4/run.sh` still passes | A new code block in effect-v4's SKILL.md that changes the extracted count |

## Steps

1. Create `skills/exact-and-total/SKILL.md` and
   `skills/exact-and-total/references/sources.md` (rulings 4 to 7).
2. Register the skill in `anchors.json` (ruling 5) and add its README row
   (ruling 8).
3. Add one pointer each, in prose, to the new skill from `effect-v4`
   (Schema, `Match`, typed errors), `purescript-rows-and-newtypes` (smart
   constructors), `decision-core-architecture` (total core, decoding at the
   boundary), `gate-integrity` (fail closed) and `readable-functional-code`.
   Where one of these restates a rule the new skill now holds, replace the
   restatement with the pointer; keep its language detail.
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
  changelog, prose), `python3 -m unittest discover -s scripts`, and,
  outside the sandbox, `checks/effect-v4/run.sh`.
- The handoff lists each quotation in the skill with the report and line
  it comes from, and each of the five pointer edits.
