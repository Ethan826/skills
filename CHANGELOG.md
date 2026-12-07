# Changelog

Each release is a date tag, `vYYYY.MM.DD`, cut after a batch of reviewed
pull requests lands on main. Entries are grouped by skill. Under
"Behavior changes" are the changes that make an agent following the
skill act differently. Under "Other changes" are changes to wording,
records or checks only.

## v2026.12.07

Pull requests 6 to 9.

### humanized-prose-review

Behavior changes:

- The review loop has four review sizes (S, M, L, XL), chosen from the
  word count, who will read the text, whether it is public, and the
  user's stated appetite. `clean_loop.py plan` prints the size, the round
  cap, the sections for XL and a rough token cost, which the reviewer
  states before dispatching any auditor. Size S has no loop.
- At sizes L and XL every round needs a targeted auditor, who checks the
  tell families in `scripts/review_families.json` (R25, A1, A5,
  antecedents, hidden actors) for every instance. At XL the general
  audit is split by section, and `record` refuses a round that leaves
  lines unread.
- CLEAN also fails when one weak tell pattern passes 3 per 1,000 words.
  A cap above a size's default needs the owner's approval.
- `good-patterns.md` is rebuilt from published style authorities. It has
  52 habits with source lines and confidence labels ("verified", "title
  verified", "known"). It gives conventions for six kinds of document,
  from commit messages to design docs, and an index from each tell to
  the habits that replace it. Habits with no published source are in a
  last section and are not grounds on their own for flagging a draft.
- The vendored Humanizer reference follows upstream through commit
  3e5f816: informal text is left alone unless two unrelated tells
  appear, "the part" is a §4 tell, and a restating "Overall" closer is a
  §2 tell. The rule against adding facts is kept.
- New lint rules: `shall-requirement`, `heavy-connective-opener`,
  `inanimate-agent` and the rules for researched tells R23 to R27. The
  participial-clause rule no longer fires on noun lists and no longer
  skips a run of clauses.

Other changes:

- The researched-tells catalog adds entries from a December 2026 survey,
  checked against their sources by an independent reader. The
  additional-tells catalog notes where published style guides recommend
  a practice close to a Humanizer pattern.

### dispatching-agents

Behavior changes:

- A brief cites only files inside the agent's worktree, copying or
  pasting anything else. An agent that tries git behavior runs
  `git -C <scratch path>` and checks the repository first. A scoped
  review lists every open ruling as well as its findings.

### effect-v4 and readable-functional-code

Behavior changes:

- Checked against effect and @effect/vitest 4.2.1. A new list, "Names
  that changed from 4.1.4 to 4.2.1", covers each rename or change of
  meaning, and the check compiles or runs every row.
- The TSDoc gate runs on TypeScript 7.0.2 through
  `typescript/unstable/ast`. A project that copies the gate needs
  TypeScript 7.0; TypeScript 7.1 renames those paths.

Other changes:

- The reference ESLint setup runs on eslint 10.16.0, typescript-eslint
  8.74.0 and eslint-plugin-functional 10.0.1, under TypeScript 6.0.3,
  the newest version typescript-eslint supports.

### purescript-gotchas

Other changes:

- Checked against registry package set 85.5.0 and spago 1.0.6. No
  anchored package changed version.

### Other skills

Other changes:

- Wording fixes for tells the new lint rules found, in gate-integrity,
  compose-published-primitives, public-api-argument-shape,
  readable-functional-code and subagent-plan-execution.

### Records

- `anchors.json` records installed humanizer a32f244,
  property-based-testing 123037e and writing-skills 22f0b46 (superpowers
  v7.0.2).
