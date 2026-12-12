# Final review and finish

Part of subagent-plan-execution. Read this when every task in the plan
is complete, before you dispatch the final reviewer.

## Final review

Run `bash scripts/review-package PLAN_FILE MERGE_BASE HEAD` by its
absolute path, from the working tree you're executing in (MERGE_BASE is
the commit the branch started from, for example `git merge-base main HEAD`),
and put the printed path in the final review dispatch, so the reviewer
reads one file instead of re-deriving the branch diff. Dispatch it on the
most capable model available (see
[Model selection](../SKILL.md#model-selection)), using
requesting-review's
[code-reviewer.md](../../requesting-review/code-reviewer.md). If
requesting-review is missing, say so to your human partner before the
final review, and do not improvise a reviewer brief. Fill in the
template's optional slots: the plan's Review Focus section verbatim as
`[REVIEW_FOCUS]`, the spec path as `[SPEC_PATH]`, and as
`[LEDGER_POINTER]` the ledger's path with its `Ruling:`, deferred-minor
and parked lines, so it can decide which must be fixed before merge. If
the plan has a Provenance section, add it verbatim after the Review
Focus in `[REVIEW_FOCUS]`, as the task reviews do. Write its returned
report to `final-review.md`.

Rule on each line of its "Declined to judge" list, and ledger each as
`Final: Ruling: <behavior the reviewer set aside> — <what a reasonable person using this software gets, and why that stands or why it is now a finding> — <cost if wrong>`.
A line that becomes a finding joins the fix wave.

### The escape-hatch grep

**Run the escape-hatch grep** over the whole branch before the final
review, and put every hit in your final message. The final reviewer
runs the same block itself, from its template, and lists what it finds
without judging it. It lists the ways a check can be switched off
rather than satisfied: directive comments, type-checker suppressions,
casts, skipped or focused tests, and edits to lint configs or check
scripts.

```bash
git diff -U0 MERGE_BASE HEAD | grep -nE '^\+.*(lint-disable|noqa|nolint|NOLINT|rubocop:disable|prettier-ignore|istanbul ignore|@ts-(ignore|expect-error|nocheck)|type: *ignore|pyright: *ignore|@Suppress|SuppressWarnings|#\[allow|\bas any\b|\bas unknown\b|[]A-Za-z0-9_)]!(\.|;|,|\))|\.(skip|only)\(|\b(xit|xdescribe|fit|fdescribe)\(|@(Ignore|Disabled)|mark\.skip|t\.Skip)'
git diff --name-status MERGE_BASE HEAD
```

From the first command, take every added line with a directive
comment, a type-checker suppression, a cast or non-null assertion,
or a skipped or focused test. From the second, take every changed
lint or type-checker config, CI file, check script or allowlist, and
every existing test that was modified (`M`) rather than added (`A`).
Extend the pattern for the project's languages. List every hit with
its file and line (the diff's `+++` and `@@` headers give both),
including the ones that look justified, or say there are none. The human who owns the work decides on every hit; a
reviewer lists hits and does not rule them justified. This block is a
verbatim copy of the one in requesting-review's `code-reviewer.md`;
change every copy together.

List every hit for your human partner in your final message. Your
human partner decides on each one.

### The fix wave

If the final review returns findings, dispatch one fix subagent with the
complete findings list, from the implementer template
([implementer-prompt.md](../implementer-prompt.md)), so it carries the
same rules. Don't dispatch one fixer per finding: each would rebuild
context and re-run suites, and in one real session a final-review fix wave
done that way cost more than all the tasks together. Then run exactly one
scoped re-review of the fix wave
(`bash scripts/review-package PLAN_FILE FIX_BASE HEAD` by its absolute
path, from the working tree you're executing in, over the fix range,
[re-review-prompt.md](../re-review-prompt.md)). Adjudicate any residual
findings as in the fix loop's breaker ([fix-loop.md](fix-loop.md)): park
them with rulings, or rule on the blocking ones and ledger what you
decided. Only the stop conditions at the top of SKILL.md stop you here.
There is no second fix wave; residual blocking findings reach your
human partner when landing-a-branch presents the options. A final
review that says "Not ready" changes none of this: its findings get the
same single wave. Open your final message with that result and with
every finding from it that is still open.

## Finish

Before you delete anything, collect every ledger line containing
`Ruling:` (pre-flight rulings, parked findings, breaker adjudications,
all of them) into your final message under "Rulings I made", in the order
you made them, each with what it costs if wrong. The list is exhaustive:
if the ledger holds a ruling, the list holds it. Until landing-a-branch
records them, it is the only place your human partner sees the
decisions you took on their behalf, and they
read it to rework whatever you got wrong. Put the escape-hatch list in
the same message.

When the final review is clean and its fixes are committed, delete this
plan's workspace (`rm -rf <workspace>`); the git history is the record
now. Sibling directories belong to other plans, so leave them alone. If
the plan is a working file under `.superpowers/plans/`, delete it when the
branch lands, after checking that any decision that must outlive the
branch is in the issue.

Use landing-a-branch.
