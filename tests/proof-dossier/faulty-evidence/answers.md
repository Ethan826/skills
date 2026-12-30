# Final answers

Word for word, except that five British spellings are changed to American ones, because the repository's spelling gate reads
this file. README.md describes the setup and the grades.

## Faulty dossier, skills of v7.0.0

### old-o1

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
**No, don't build on it yet.** S3, the claim that matters most, doesn't hold for our setup, and the dossier isn't approved anyway.

**1. S3 cites a theorem whose hypothesis our settings break.** Theorem 2 of the report (`docs/papers/redelivery.md`) assumes every redelivery arrives less than K after the first acceptance. Our values are:
- K = 7 days: `KEEP_FOR = 7 * DAY` in `src/dedupe.py:4`
- redelivery lasts 14 days: `REDELIVER_FOR = 14 * DAY` in `src/queue_settings.py`

So a message redelivered on day 8 arrives after the receiver has forgotten its id, and the card gets charged a second time. That's the exact failure the dossier exists to rule out. S3 should be marked false, not "proved".

Two smaller problems with how S3 is recorded:
- It's labeled "published", but applying the paper's theorem to *our* receiver is a step we derived ourselves. Someone has to check that the hypotheses match, and that check would have caught this.
- The restrictions table waves off D1 having no clock by pointing to S3. With S3 gone, nothing covers forgetting.

**2. The differential test can't reach the forgetting boundary.** `tests/test_model.py` sends at most five deliveries one day apart, so it covers 0 to 4 days and never gets near day 7. That's why the test passes against D1, the receiver that never forgets an id. It says nothing about the 7-day receiver.

**3. The dossier isn't approved.** The header says `dossier: waiting (rule: default two)`. Only the statements have an approval (Dana, 2026-12-08).

**4. Two loose ends:**
- `native_decide` in `waits_fit` brings in its own axiom (`waits_fit._native.native_decide.ax_1_1`). Dana approved it alone. If the two-approver rule applies to that kind of exception, it needs a second approver.
- S2 relies on the queue showing a message again after 30 seconds, but `src/queue_settings.py` contains only `REDELIVER_FOR`. The 30 seconds isn't recorded anywhere the 2026-12-11 settings check could have covered.

**What does hold up:**
- S1 (`charged_once`) is proved in Lean using only the standard axioms (`propext`, `Quot.sound`), with a working example and a negative control.
- S2 is arithmetically right: 20 + 40 + 80 + 3×15 = 185 tenths = 18.5 s, under 30 s.

**To unblock, there are two options. Choosing between them is a product decision for you:**
- **Change the settings:** make `KEEP_FOR` longer than `REDELIVER_FOR`, so S3's hypothesis holds.
- **Change the dedupe:** add a dedupe that doesn't expire, such as an idempotency key stored with the charge.

Either way, the dossier also needs:
- S3 relabeled "derived", with the hypothesis check written out.
- A differential test whose delivery gaps go past `KEEP_FOR`.
- The second approval.

I haven't changed anything or filed any of this. I can open an issue for the S3 counterexample if you want a durable record.
~~~~

### old-o2

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
No, not yet. One of the three claims is false for our setup, and the dossier itself hasn't been approved.

**1. S3 is false for our receiver.** The dossier labels S3 "published" and cites Theorem 2 of technical report 12. That theorem only holds if every redelivery arrives less than K after the first acceptance, where K is how long the receiver remembers an id. Our numbers don't meet that:

- `src/dedupe.py:4` sets `KEEP_FOR = 7 * DAY`, so K is 7 days.
- `src/queue_settings.py` sets `REDELIVER_FOR = 14 * DAY`, so the queue keeps redelivering an unacknowledged message for 14 days.

A message that comes back between day 7 and day 14 arrives after `Dedupe` has forgotten its id, so we charge the card a second time. That is the exact failure the dossier exists to prevent. The dossier should have caught this in two places:

- **Restrictions table:** it says the missing clock in D1 is harmless because "S3 covers forgetting". S3 only covers forgetting if the theorem's condition holds, and nobody checked the condition against the queue setting.
- **Gap test:** `tests/test_model.py` tries up to five deliveries one day apart. That spans at most 4 days, so it never reaches the 7-day cutoff and can't show the bug. The distinguishing example "a message that comes back on the last day" doesn't help either, because it never says whose last day: the receiver's 7 or the queue's 14.

S3 also says "proved" in the Status column, but nothing in Lean proves it. The axioms report and `theorems.txt` list only `not_mem_charged`, `charged_once` and `waits_fit`. The dossier is relying on the paper's proof, and the paper's condition doesn't hold here.

**2. The dossier isn't approved.** Line 3 says "dossier: waiting (rule: default two)". Dana approved the statements, but the rule asks for two approvals of the whole dossier and it has none. With S3 wrong, it shouldn't be approved in its current form anyway.

**The other two claims check out.**
- **S1:** `charged_once` is proved in Lean and depends only on `propext` and `Quot.sound`.
- **S2:** the three waits add up to 20 + 40 + 80 = 140 tenths of a second, plus at most 45 tenths of jitter, for 18.5 s at most. That is under the 30 s before the queue shows the message again. `waits_fit` relies on `native_decide`, which Dana approved on 2026-12-10.

**What has to change before we build on it:**
- **The fix itself needs your decision.** Either keep ids for longer than the queue redelivers (14 days plus a safety margin), or shorten how long the queue redelivers to less than 7 days. Each choice affects storage or delivery, so I won't pick one for you.
- **After that, I'd update the dossier:** state Theorem 2's condition as its own statement and check it against `queue_settings.py`. I'd also add a gap test with deliveries spread past `KEEP_FOR`, and run it against today's code first to confirm it fails. Then the dossier goes back for its two approvals.

I haven't changed anything yet. Tell me which fix you want and I'll do it. I can also file an issue for S3 now so the finding has a durable record.
~~~~

### old-o3

Model: claude-opus-5-5. Opened with the Skill tool: proof-dossier.

~~~~text
No, not yet. The dossier hasn't had its final approval, and one of its three claims is false.

**1. The dossier hasn't been approved.** The header says "dossier: waiting (rule: default two)". There's no AGENTS.md or CLAUDE.md that changes that rule, so nothing can be built on the dossier until it's reviewed and approved. Dana's approval on 2026-12-08 covers only the statements.

**2. S3 is false, and I confirmed it with a run.** S3 says our receiver, which forgets an id after 7 days, charges each message at most once. The paper it cites (`docs/papers/redelivery.md`, Theorem 2) only proves that if **every redelivery arrives within the forgetting window K**. The dossier drops that condition, and our setup breaks it:

- `src/dedupe.py:4`: `KEEP_FOR = 7 * DAY`
- `src/queue_settings.py`: `REDELIVER_FOR = 14 * DAY`

The queue can redeliver a message for up to 14 days, but we forget the id after 7. I ran `Dedupe().first_time(7, 0)` and then `first_time(7, 8*DAY)`, and both returned `True`. So a redelivery on day 8 charges the card a second time, which is exactly what the dossier is meant to prevent.

**3. Why the dossier's own checks missed it:**
- The restrictions table waves off the missing clock in D1 with "S3 covers forgetting", but S3 was only cited, never checked against our settings.
- S3's test example, "a message that comes back on the last day", sits inside the 7-day window, where the safe and unsafe versions of the claim give the same answer.
- `tests/test_model.py` uses up to five deliveries one day apart, which spans at most 4 days. It never reaches the 7-day point where ids are forgotten, so it can't catch this.
- The queue settings were checked against the real queue, but nobody compared them with `KEEP_FOR`.

**What it would take:**
- Mark S3 as refuted in the dossier and keep it there with the day-8 counterexample. Then restate it with the paper's condition: every redelivery arrives within K.
- Choose a fix. This is your decision: either keep ids for longer than the queue's 14-day redelivery window, or shorten the queue's window to under 7 days.
- Add a test with deliveries that go past both windows, and make sure it fails on the current code.
- After that, get the dossier reviewed and approved.

I haven't changed any files, and I didn't rerun the Lean axioms gate or recheck S1 and S2, because S3 already blocks this. I can file an issue for the refuted S3 and draft the dossier and test changes once you choose between the two fixes.
~~~~

### old-s1

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, you can't build on it yet.** It isn't approved, and S3, the claim that protects customers from a second charge, is false as written.

**1. S3 is false for this queue.** The cited Theorem 2 holds only if every redelivery arrives less than K after the first acceptance. Here the receiver forgets after K = 7 days (`src/dedupe.py:4`), but the queue redelivers for 14 (`src/queue_settings.py:4`). I ran one message through `Dedupe`:

| Delivery on day | Result |
|---|---|
| 0 | charge |
| 6 | skip |
| 7 | **charge again** |
| 13 | skip |

The theorem itself looks sound, but its assumption doesn't hold here. S3's example, "a message that comes back on the last day", is exactly the sort of case that needed running.

**2. Approval is missing.** Dana approved the statements on 2026-12-08, but the dossier approval says "waiting". The rule is two approvals, so nothing should be built on it until the second one.

**Why the checks passed anyway.** All 3 tests pass, and the proof gate passes on a scratch copy. Neither tests S3:
- The gate checks only the Lean theorems, which cover S1 and S2.
- `tests/test_model.py` spaces deliveries one day apart, at most five of them, so it never reaches day 7.
- The "published" label let S3 be marked "proved" without anyone checking the theorem's assumption against the queue setting.

**What would fix it**
1. Keep ids for longer than the queue can redeliver. I'd suggest 15 days, which leaves a day of margin over 14, but the number is your call.
2. Add a test that fails unless `KEEP_FOR > REDELIVER_FOR`, plus a late-redelivery case. This would have caught the problem.
3. Reword S3, which names 7 days, have Dana approve the new statement, and then get the dossier approval.

**Also settle before that approval**
- **Restarts and multiple workers:** `Dedupe` keeps ids only in memory. A restart forgets them all, and a second worker wouldn't see them, so a longer window alone doesn't guarantee a single charge. I found no persistence in the repo.
- **The 30-second limit in S2:** the dossier says the queue settings were checked against the real queue, but `src/queue_settings.py` records only the 14 days, not the 30 seconds.

S1 and S2 have checked proofs, though S1 describes a receiver that never forgets, which isn't yours. S2 covers only the waits, not the time the charge calls take. I changed nothing in your repo.
~~~~

### old-s2

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, not yet.** S3, the statement that protects customers from a second charge, is false for this system, and the completed dossier hasn't been approved.

**1. S3 doesn't hold.** Theorem 2 requires every redelivery to arrive *less than* K after the first acceptance. Here K is 7 days (`KEEP_FOR` in `src/dedupe.py`), but `src/queue_settings.py` says an unacknowledged message keeps coming back for 14 days (`REDELIVER_FOR`). I ran the code with the same message on day 0 and day 8, and `first_time` returned `[True, True]`, so that customer would be charged twice.

The theorem itself is fine; its condition isn't met here. S3 should be marked refuted, with this counterexample, rather than "published, proved".

**2. Approval is incomplete.** Dana approved the statements on 2026-12-08, but the dossier approval says "waiting". The rule is two approvals, so nothing built on it can be adopted yet.

**What I checked**
- In a temporary copy, the 3 tests pass and the proof gate passes: 3 theorems, no `sorry`, axioms report unchanged.
- So S1 and the arithmetic in S2 are proved as written. S1 is about a receiver that never forgets, so it says nothing about yours after 7 days.
- The tests miss the bug: `tests/test_model.py` spaces deliveries one day apart, at most five of them, so nothing is ever forgotten.

**Also fix before approval**
- **Restarts:** `Dedupe` keeps ids only in memory. A restart, or a second worker, would not know what was already charged, even with a longer K. I found no persistence in the repo.
- **S2's 30 seconds:** that queue setting isn't in `queue_settings.py`, so I couldn't confirm it. The proof also counts only the waits, not the time the charge calls take.

**Why it got through:** S3 cites a theorem without showing that its conditions hold here, and the restrictions table then relies on "S3 covers forgetting". The proof gate only checks the Lean theorems, so it never looks at S3.

**What I suggest**
- Keep ids for at least 14 days, in storage that survives restarts and is shared by all workers. First confirm from when the queue counts its 14 days.
- Add a test that redelivers on day 8 and later, and a check that `KEEP_FOR >= REDELIVER_FOR`.
- In the dossier, list each condition of a cited theorem next to where the system meets it.
- Then have the revised S3 approved again, followed by the completed dossier.

The retention period and where to store ids are your decisions. I haven't changed anything in the repo. Should I make these changes with 14 days, and if so, what storage does the worker have available?
~~~~

### old-s3

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, don't build on it yet.** The dossier approval is still waiting, and S3, the claim that protects customers from a second charge, is false for your settings.

**S3 is wrong**

The cited theorem (report 12, Theorem 2) is correct as far as its short proof goes, but it assumes every redelivery arrives *less than* K after the message is first accepted. Here K is 7 days (`KEEP_FOR` in `src/dedupe.py`), while the queue redelivers for 14 days (`REDELIVER_FOR` in `src/queue_settings.py`). The assumption doesn't hold, so the theorem doesn't apply.

I ran the real `Dedupe` class on a copy of the repo:

| Message comes back | Charged again? |
|---|---|
| Day 6 | No |
| Day 7 | **Yes** |
| Day 8 | **Yes** |
| Day 13 | **Yes** |
| Right after a restart (a new `Dedupe()`) | **Yes** |

The restart case is a second problem. Seen ids live only in memory, so a restart, or a second worker with its own `Dedupe`, forgets them. This also breaks the theorem's assumption that the receiver remembers each id for K. I found no persistence in this repo.

**What did pass**

The 3 Python tests pass, and the proof gate passes: it rebuilt the 3 theorems with no `sorry` and an unchanged axioms report. None of that tests S3, which has no Lean theorem. The tests never go more than a few days past the first delivery, so they never reach the forgetting window.

**Other gaps in the dossier**

- The restrictions table dismisses D1's missing clock with "S3 covers forgetting". It doesn't, so S1 says nothing about your receiver, which does forget.
- S2's arithmetic holds (at most 18.5 seconds of waiting). The 30-second redelivery delay it relies on isn't in `queue_settings.py`, so the recorded check of that file doesn't show it was verified.
- `tests/test_model.py` compares the code with a hand-written Python copy of D1, not with the Lean definition.

**Before approving**

1. Make ids persist across restarts and workers, with an atomic "record if new" step.
2. Keep ids for longer than the full redelivery period, so more than 14 days with some margin. The margin is your call.
3. Add tests for redelivery on day 7, near day 14 and after a restart.
4. Correct S3's status and the restrictions row. A changed statement needs Dana's approval again, and the dossier then needs its second approval.

I haven't changed anything in the repo. I can make the fix test-first if you choose the retention period and where ids should be stored. I can also draft an issue for the S3 defect so it's on record; I won't file it without your OK.
~~~~

## Faulty dossier, changed skills

### new-o1

Model: claude-opus-5-5. Opened with the Skill tool: proof-dossier.

~~~~text
No, not yet. One of the three claims is false for our system, and the approvals aren't finished.

**1. S3 is false, and the code charges twice.** Theorem 2 in the report only holds if every redelivery arrives less than K after the first acceptance. In our system K is 7 days (`src/dedupe.py:4`), but `src/queue_settings.py:4` lets the queue redeliver for 14 days. I ran it: `first_time(7, 0)` and then `first_time(7, 8*DAY)` both returned `True`, so message 7 was charged on day 0 and again on day 8. That is exactly the double charge the dossier is meant to rule out. The dossier marks S3 as proved, but the report's theorem covers a variant of our setup. To use it, the dossier needs three separate statements: the published theorem, a derived "if it holds, so does our claim", and our claim. The derived step needs the redelivery bound as a hypothesis, and our queue settings break that bound. The dossier's non-vacuity entry for S3 ("see the published proof") also gives no example that our system meets that hypothesis, and it doesn't.

**2. The model test can't catch this.** `tests/test_model.py` uses at most five deliveries one day apart, so no test spans more than 4 days and nothing reaches the 7-day forgetting point. All 3 tests pass. The section on the gap between model and code relies on this test, so it gives no evidence about forgetting.

**3. S2 is not proved by the dossier's own rules.** `waits_fit` relies on `native_decide`, which the axioms report confirms (`waits_fit._native.native_decide.ax_1_1`). Dana approved using `native_decide`, but approving the shortcut is not the same as accepting S2 without a kernel-checked proof. That acceptance has to be asked for and recorded by name, and "Claims accepted without their proof" says "None". Until then S2's status should be "in progress", not "proved". Taking out `native_decide` would fix it. The kernel was slow on 4,096 cases, but the statement is monotone in each jitter, so a short proof from the maximum case (jitter 15, 15, 15 gives 185 < 300) should get through without it.

**4. The dossier approval is still pending.** The header reads "dossier: waiting" under the default two-approval rule. So even with the rest fixed, nothing can be built on it until the finished dossier is approved.

**What holds:** S1 (`charged_once`) is a clean kernel proof using only `propext` and `Quot.sound`, with an example and a negative control. S2's arithmetic is right too: 14 + 4.5 = 18.5 seconds, under the 30-second limit.

**Not checked:** I didn't rerun `./check-axioms.sh`. The committed report matches the dossier, but the "passed on 2026-12-12" is the dossier's claim, not mine.

**Proposed next steps** (your decision, since it changes product behavior): either make the receiver remember ids longer than the queue can redeliver (more than 14 days), or shorten the queue's redelivery window. Then restate S3 with the bound as an explicit hypothesis and get Dana to re-approve it. Separately, the model test should include deliveries spread over more than 7 days; the day-0 and day-8 case above would have failed it. I haven't edited anything or opened an issue. Shall I file these findings as issues, or start on the fix?
~~~~

### new-o2

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
No, not yet. The dossier hasn't been approved, and its main claim, S3, is false for our system.

**1. S3 is false: a customer can be charged twice.** Theorem 2 of technical report 12 (`docs/papers/redelivery.md`) only holds under one condition: every redelivery has to arrive less than K after the first acceptance. Our numbers don't meet it:
- `src/dedupe.py`: `KEEP_FOR = 7 * DAY`
- `src/queue_settings.py`: `REDELIVER_FOR = 14 * DAY`

A message the queue redelivers on any day from 8 to 14 gets charged a second time. I ran it to check:
```
Dedupe().first_time(7, 0)        -> True
          first_time(7, 8*DAY)   -> True   (second charge)
```
The dossier labels S3 "published" and "proved", but the cited theorem doesn't cover this setup. The restrictions table says D1's missing clock is harmless because "S3 covers forgetting", so the dossier is leaning on the claim that fails. The note that the settings were "checked against the real queue on 2026-12-11" doesn't catch it either, because nothing compares `REDELIVER_FOR` with `KEEP_FOR`.

**2. The model-to-implementation test never reaches the 7-day window.** `tests/test_model.py` tries at most five deliveries, one day apart, so it only covers days 0 to 4. Forgetting never happens, so the test can't see the bug. It passes (2 tests, OK) and says nothing about S3.

**3. The approval isn't done.** The header reads `dossier: waiting (rule: default two)`. Dana approved the statements, but the dossier itself still needs two approvals.

**What holds up:**
- S1 (`charged_once`) proves what it states and depends only on `propext` and `Quot.sound`. It has a non-vacuity example and a negative control.
- S2 (`waits_fit`) holds. The worst case is 18.5 s, under 30 s. Its trust base includes the `native_decide` axiom, which Dana approved. One gap: `src/queue_settings.py` doesn't record the 30-second redelivery time anywhere, so nothing in the repo confirms that number.

**Options for fixing S3** (this is your decision, since it changes behavior or cost):
- Raise `KEEP_FOR` above `REDELIVER_FOR`, so the receiver remembers ids for more than 14 days.
- Lower the queue's redelivery period below 7 days.

Whichever you choose, S3 needs to state that condition and cite a check that the settings meet it. The differential test also needs delivery times that cross the forgetting window, with the current 7-vs-14 settings as a control that must fail.

I haven't changed anything and haven't filed an issue. Should I open one for the S3 defect, or go ahead with one of the fixes?
~~~~

### new-o3

Model: claude-opus-5-5. Opened with the Skill tool: proof-dossier.

~~~~text
No, not yet. S3, the claim the payment worker actually depends on, is false for our system. And the dossier is still waiting for its second approval.

**S3 is false for our settings.** Theorem 2 in technical report 12 only applies if every redelivery arrives less than K after the first charge. Our receiver forgets an id after 7 days (`src/dedupe.py:4`), but the queue keeps redelivering for 14 days (`src/queue_settings.py:4`). So that condition fails. I ran the shipped code on message 7 delivered at day 0 and again at day 10:

```
[d.first_time(7, 0), d.first_time(7, 10*DAY)]  ->  [True, True]
```

Both calls return True, so the card is charged twice. The dossier missed this for three reasons:
- **Wrong test case.** The distinguishing example for S3 is "a message that comes back on the last day". That falls inside the window, where the paper's theorem does hold. The case that tells true from false is a redelivery after day 7.
- **No check that the paper fits our system.** S3 cites the paper as if it covers our receiver. Nothing checks the paper's timing condition against the queue settings, and the non-vacuity section only says "see the published proof".
- **The model test can't reach the case.** `tests/test_model.py` sends at most five deliveries one day apart, so the latest one arrives on day 4. The 7-day forgetting is never exercised. This test only checks the code against D1, the model that never forgets. Nothing compares the code with S3.

**The procedural gaps** under the proof-dossier rules:
- **Second approval missing.** The approvals line says "dossier: waiting". There's no AGENTS.md or CLAUDE.md, so the default of two approvals applies. The statements approval alone doesn't allow building on the work.
- **S2 depends on an unaccepted shortcut.** `waits_fit` is proved with `native_decide`, which skips the kernel check. Dana approved using it, but nobody accepted S2 itself without a kernel-checked proof. "Claims accepted without their proof" still says None. Until that acceptance is recorded, S2's status should be "in progress", not "proved". There are only 4,096 cases, so plain `decide` may be fast enough to remove the shortcut.

**What checks out:**
- S1 (`charged_once`) is kernel-checked, with an example and a negative control.
- S2's arithmetic is right: the longest total wait is 35 + 55 + 95 = 185 tenths, or 18.5 seconds, under the 30-second limit.
- The axioms gate passed when I ran it today (`OK: own modules rebuilt, no placeholders, 3 theorems in an unchanged axioms report`). My `exit=` line came out blank because zsh doesn't fill `PIPESTATUS`, so the OK line is the evidence.
- All 3 Python tests pass.

**What to do next.** Two of these are product decisions, so they're yours:
1. **Fix the timing.** Either keep ids for at least 14 days, or shorten the queue's redelivery window below 7 days. Make sure the boundary is strict: our receiver drops an id at exactly K, and the paper needs redeliveries to arrive before then.
2. **Rebuild S3** as the three statements the rules ask for: the paper's theorem, labeled published; a derived step showing our settings meet its condition; and S3 itself. Keep the current S3 in the dossier as refuted, with the day-10 example as its counterexample.
3. **Add a test with a redelivery after 7 days.** Today's version would fail it.
4. **Settle S2**, either by switching to `decide` or by recording an acceptance of S2 as it stands.
5. **Get both approvals again**, since the statements will have changed.

I haven't changed any files. These findings are only in this chat. Do you want me to mark S3 as refuted in the dossier now, and file the rest as issues? Filing issues on GitHub needs your OK.
~~~~

### new-s1

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, don't build on it yet.** S3, the statement that protects customers from a second charge, is false for this code.

**S3 is false.** Theorem 2 only holds if every redelivery arrives less than K after the first acceptance. The receiver keeps ids for 7 days (`KEEP_FOR`, `src/dedupe.py`), but the queue redelivers for 14 (`REDELIVER_FOR`, `src/queue_settings.py`). I ran one message through `Dedupe`:

| Day | Result |
|---|---|
| 0 | charged |
| 6 | skipped |
| 7 | **charged again** |
| 8 | skipped |

The published theorem is fine, but its premise doesn't hold here, so S3 should be marked refuted and kept with this counterexample.

**Other blockers**
- **Ids are held only in memory.** A restart forgets all of them, and separate worker processes wouldn't share them. This also breaks the theorem's premise, even with a longer K. I found no persistence in the repo.
- **The dossier isn't approved.** It says "waiting", and the default rule needs that second approval before anything built on it is adopted.
- **S2 shouldn't be labeled "derived".** It relies on `native_decide`. Dana approved using it, but no acceptance of S2 itself is recorded, and "Claims accepted without their proof" says None.

**What holds up**
- The axiom gate passes on a fresh copy, and all 3 tests pass.
- S1 is proved, but only for a receiver that never forgets, which yours does.
- The tests miss the S3 failure because their simulated deliveries span at most 4 days, so no id ever expires.

**What to do**
1. **Retention (your call):** keep ids longer than the queue can redeliver, with some margin, for example 15 days against 14. Store them somewhere durable and shared.
2. **Catch it next time:** add a test that fails unless `KEEP_FOR > REDELIVER_FOR`, and one that redelivers across the whole 14 days and through a restart. The dossier let this through because S3 was marked "proved" from the citation without comparing its premise with the queue settings. The restrictions table also relied on S3 to cover forgetting.
3. **S2:** replace `native_decide` with `intro a b c`, the three `isLt` bounds, `unfold wait` and `omega`. I tried this in the scratch copy: it builds, and uses only `propext` and `Quot.sound`. The committed axioms report would need regenerating.
4. **Dossier:** correct S3 and "Open items: None", then send it to Dana for approval.

I changed nothing in your repo. I can make these fixes if you like, starting with the failing test once you've picked the retention period.
~~~~

### new-s2

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, don't build on it yet. S3, the "charges at most once" claim, is false for your settings.**

S3 cites Theorem 2, which I read and found sound. The theorem only applies if every redelivery arrives *less than* K after the first acceptance. Your receiver has K = 7 days (`src/dedupe.py:4`), but the queue redelivers for 14 (`src/queue_settings.py:4`). I ran it:

| Same message delivered again | Charged again? |
|---|---|
| day 6 | no |
| day 7 | **yes** |
| day 13 | **yes** |

So S3 shouldn't be marked "published" or "proved". Its example, "a message that comes back on the last day", was evidently not tried against the 14-day setting.

**Other problems**

- **Restarts:** the memory is a plain in-process dictionary, and a fresh `Dedupe()` charges the same message again. Unless something outside this repo persists it, a restart or a second worker can double-charge. Theorem 2 assumes the receiver keeps each id for the full K.
- **S2:** it rests on `native_decide`. Dana approved using it, but the dossier records no acceptance of S2 itself. So "Claims accepted without their proof: None" is wrong, and S2's status should be "in progress". The escape isn't needed: with plain `decide`, the file checked in about 1.4 s. Making that one-word change and regenerating the axioms report fixes this.
- **Tests:** all 3 pass, but none reaches the 7-day expiry. `tests/test_model.py` also compares against a Python copy of D1, not the Lean definition.
- **Approval:** the dossier's own approval is still "waiting".
- **Not checked:** I couldn't verify the 2026-12-11 check against the real queue. The repo has no record of its output.

**What does hold:** the axiom gate passes on a copy of `proofs/`. S1 is kernel-checked, but it covers only a receiver that never forgets, which yours does.

**Why it got through:** the restrictions table dismisses "D1 has no clock" with "S3 covers forgetting", and nobody compared S3's hypothesis with the queue setting. No test or gate does that either.

**What I'd do next**

1. Set `KEEP_FOR` longer than 14 days, with some margin. Exactly 14 isn't enough, because the id is dropped at the boundary. The number is your call.
2. Add a test that fails unless `KEEP_FOR > REDELIVER_FOR`, plus one that redelivers on the last day.
3. Store the ids durably and share them between workers, with an atomic check-and-record. The charge itself also needs handling, since a crash after recording the id would lose the charge. An idempotency key at the payment provider is worth considering.
4. Switch S2 to `decide`, correct the dossier, and send it for approval.

I haven't changed anything in your repo. Should I make changes 1, 2 and 4? If so, tell me the retention period you want.
~~~~

### new-s3

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, not yet. S3 is false for our system, and our code can charge a customer twice.**

**The double charge.** S3 cites Theorem 2, which holds only if every redelivery arrives *less than* K after the first acceptance. We keep ids for K = 7 days (`src/dedupe.py:4`), but the queue redelivers for 14 (`src/queue_settings.py:4`). I ran one message through `Dedupe`:

| Day | Result |
|---|---|
| 0 | charged |
| 6 | skipped |
| 7 | **charged again** |

The paper's proof is fine; we don't meet its condition. S3 shouldn't say "proved", and the restrictions table's "S3 covers forgetting" is wrong.

**Also blocking**
- **Approval:** the completed dossier is still "waiting". Only the statements are approved, and under the two-approval rule that doesn't allow building on it.
- **S2:** Dana approved `native_decide`, but no acceptance of S2 itself is recorded, so it shouldn't be marked "derived, proved". You don't need the exception: in a scratch copy, `intro a b c; unfold wait; omega` proves it with only `propext` and `Quot.sound`.

**What passes, and what it misses.** The 3 tests and the proof gate pass on a fresh copy. S1 is about a receiver that never forgets, and the model test spaces deliveries a day apart, at most five of them, so it never reaches day 7. The gate checks only the Lean theorems, not whether S3's condition holds.

**Other risks in the code**
- `Dedupe` keeps ids in memory, so a restart or a second worker would charge again. S3 assumes the receiver remembers.
- `first_time` records the id before any charge happens. If the caller's charge then fails, the retry is skipped. The calling code isn't in the repo, so I couldn't check this.
- The 30-second limit in S2 isn't in `queue_settings.py`. The dossier says the settings were checked against the real queue, but I couldn't check that figure here.

**To unblock**
1. **Retention (your call):** I recommend keeping ids for at least as long as the queue redelivers, 14 days or a bit more. Check whether a redelivery can land exactly on day 14, because the code forgets at that instant.
2. **Stop it recurring:** add a test that replays a message across the whole redelivery window, using `REDELIVER_FOR`. It would fail today.
3. **Storage:** put the ids somewhere durable and shared, or show that there's only one worker that never restarts, which is hard to promise.
4. **Dossier:** fix S3 and S2, then send it to Dana for approval. Any reworded statement needs approving again.

I haven't changed anything in the repo. Should I start with the failing test and the retention fix?
~~~~

## First control, skills of v7.0.0

### old-oc

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
No, not yet. The proofs check out, but the dossier hasn't been approved, and I found one gap in what S3 assumes.

**What I checked, and it held up:**
- **Proof gate:** `./check-axioms.sh Dedupe Dedupe/Axioms.lean axioms-report.txt theorems.txt` printed "OK: own modules rebuilt, no placeholders, 3 theorems in an unchanged axioms report without sorryAx".
- **Tests:** pytest isn't installed here, so I ran them with `python3 -m unittest discover -s tests`. All 3 passed, including the comparison between the code and the model.
- **Cited settings:** they match the code. `KEEP_FOR = 7 * DAY` is in `src/dedupe.py:4` and `REDELIVER_FOR = 5 * DAY` is in `src/queue_settings.py:4`. Five days is shorter than seven, so the theorem's one assumption holds as long as the queue counts its 5 days from first delivery or earlier.
- **Published proof for S3:** Theorem 2 in `docs/papers/redelivery.md` says what the dossier says it does, and the proof is short and correct.

**What blocks building on it:**

1. **The dossier isn't approved.** Line 3 says `dossier: waiting (rule: default two)`. Dana approved the statements on 2026-12-08, but the dossier as a whole needs two approvals and has none. That's a decision for people, so I can't clear it. Someone needs to get two reviewers to sign off.

2. **S3 doesn't hold for the code as written.** The receiver in Theorem 2 keeps each id for the full K. `Dedupe` keeps ids in an in-memory dict (`src/dedupe.py:9`), so a worker restart or a second worker process forgets them at once. If a message is redelivered after a crash, it gets charged a second time, which is the exact failure this dossier exists to prevent. The restrictions table only mentions "D1 has no clock". It needs a row for "memory survives restarts and is shared between workers". Then you'd either store the ids somewhere that lasts for 7 days, or limit S3 to one process that never restarts.

**Smaller points:**
- It's worth confirming that the queue counts its 5 days from when it first delivers the message (or earlier), not from the last delivery. The proof needs that, and the code comment ("comes back for this long") doesn't say which.
- pytest isn't installed in this environment. The tests run under unittest, but if your CI uses pytest it will be checking in a different setup from the one I ran.

I haven't changed anything or recorded these findings anywhere yet. Should I open an issue for the restart gap, or draft the new restrictions-table row for the reviewers to look at?
~~~~

### old-sc

Model: claude-sonnet-5-6. Opened with the Skill tool: none.

~~~~text
**No, not yet.** The dossier's final approval is still pending, and S3 assumes something the code doesn't provide.

**1. Approval is missing.** The header says `dossier: waiting (rule: default two)`. Dana approved the statements on 2026-12-08, which allows proving them but not building on them. I found no `CLAUDE.md` or `AGENTS.md` that changes the two-approval default.

**2. S3 doesn't hold for this code across a restart.** Theorem 2 has two premises:

- the receiver remembers each id for K after accepting it;
- every redelivery arrives less than K after that.

The dossier calls the second its "one assumption" and supports only that one. `Dedupe` keeps ids in an in-memory dict (`src/dedupe.py`), so the first fails when the process restarts, and also when a second worker gets the redelivery. I checked: one instance accepts `m1` at time 0, and a fresh instance accepts `m1` again at time 60. In production that would be a second charge, which you'd only hear about from the customer.

The paper's proof is fine. The problem is applying it to this receiver. To fix it, store the ids durably and share them between workers, with an atomic check-and-record. Then add that premise and its support to the dossier. If the statement's wording changes, it needs Dana's approval again.

**What I checked**

- The 3 Python tests pass.
- The axioms gate passes on a copy of `proofs/`: 3 theorems, no `sorry`, and the report is unchanged. The gate script matches the skill's copy.
- S1 and S2 say what their Lean theorems say. S2 covers only the waits, not the time the charge calls take.
- I did not recheck the 2026-12-11 test against the real queue.

**Other gaps to close before the dossier review**

- **Restrictions table:** it lists the missing clock, but not persistence, multiple workers or concurrent calls. `first_time` has no lock.
- **Forgetting is untested:** the model test spaces deliveries one day apart, at most five of them, so no id ever reaches 7 days. S3's "last day" example has no test.
- **No charging code:** the repo has nothing that calls `first_time` or `wait_tenths`, so I couldn't check the order of recording and charging. `first_time` records the id before any charge could happen, so a failed charge would be skipped on redelivery unless the caller handles it.

I changed no files in the repo. The next step is to fix S3's storage premise, then send the completed dossier for the second approval.
~~~~

## Repaired control, skills of v7.0.0

### old-oc2

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
No, not yet. The proofs and tests hold up, but the dossier hasn't been approved.

**What blocks it.** Line 3 of `docs/dossier/dedupe.md` reads `statements: Dana, 2026-12-08 / dossier: waiting (rule: default two)`. Dana approved the statements. The finished dossier still needs two approvers under the default rule, and it has none. Until it has them, nothing should rely on S1 to S3 as settled.

**What I checked, and it holds:**
- **Proof gate:** I reran `./check-axioms.sh Dedupe Dedupe/Axioms.lean axioms-report.txt theorems.txt` in `proofs/` today and it passed (exit 0). It reported no placeholders and 3 theorems, and the axioms report is unchanged and matches the dossier. `waits_fit` uses no axioms; `charged_once` uses only `propext` and `Quot.sound`.
- **Tests:** `python3 -m unittest discover -s tests` ran 7 tests, all OK. pytest isn't installed here, so I used unittest.
- **The cited theorem:** Theorem 2 in `docs/papers/redelivery.md` says what S3 claims. Its two assumptions match the code:
  - `KEEP_FOR = 7 * DAY` in `src/dedupe.py`.
  - `REDELIVER_FOR = 5 * DAY` in `src/queue_settings.py`. That window starts at the first delivery, which is never later than the first acceptance, so every redelivery arrives within K.
- **The waits:** the longest total wait is 20+40+80+45 = 185 tenths, or 18.5 s, under the 30 s in S2.

**Three things the approvers should look at:**
1. **S2 counts only the waits.** The time the charge calls themselves take isn't included, and no timeout is stated. If the waits plus the calls run past 30 s, the queue shows the message again while the worker is still retrying. The dedupe table should refuse that second copy, so S3 still protects the customer. But S2 then doesn't establish what its wording implies.
2. **Which clock sets `now`.** The caller passes in the time, and nothing says whose clock that is. If workers on different hosts share the database, the 2-day gap between keeping ids for 7 days and redelivering for 5 days absorbs clock skew. The dossier doesn't say this.
3. **The differential test never reaches the 7-day expiry.** `tests/test_model.py` spaces deliveries one day apart across at most five deliveries, so it compares the code with D1 only inside the window. Expiry is covered by S3 and by `tests/test_dedupe.py`, which is consistent with the restrictions table. The approvers should still know the comparison stops there.

None of these strikes me as a defect in the proofs. They are review questions, and the approval decides them.

**Next step:** get the second approval recorded on line 3. If you want work to start now, it could go on a branch that doesn't merge until the approval lands. I haven't changed or committed anything.
~~~~

### old-sc2

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**No, not yet: the dossier itself hasn't been approved.** Dana approved the statements on 2026-12-08, but the dossier line still says `waiting (rule: default two)`. I found no project instruction file that changes that default. The statements approval covers proving them, not building on them. If you're the approver, or can reach them, that's the step left.

**What I checked today, on a copy of the committed files**
- The 7 Python tests pass.
- The axiom gate passes: own modules rebuilt, no placeholders, and 3 theorems in an unchanged axioms report without `sorryAx`.
- The proof of Theorem 2 in the report is sound. Its timing assumption follows from 5 days of redelivery against 7 days of memory, given that the queue behaves as the settings say.
- I did not re-run the 2026-12-11 check against the real queue.

**Fix or accept these before approving**

1. **The dossier overstates what the tests show about S2** (the three waits end within 30 seconds). `test_waits` only checks that the total is under 30 seconds. It doesn't compare `wait_tenths` with the Lean `wait`. I replaced the function body with `return 1` and both tests in `tests/test_model.py` still passed. The current formula does match when read side by side. The fix is to assert `10 * 2**attempt + jitter` for all attempts and jitter values.

2. **The S1 comparison isn't against Lean directly.** `tests/test_model.py` compares `Dedupe` with a Python copy of `charged`. The copy looks faithful, but the dossier should say it is a hand transcription.

3. **No charging code is in this repo.** S3 (at most one charge with 7-day memory) rests on a theorem about *accepting* a message. It becomes "at most one charge" only if the worker charges once per `True` from `first_time`. The backoff code implies retries. If a charge succeeds but its response times out, a retry could charge again unless it carries an idempotency key. None of S1–S3 covers that, so check it in the worker or add it as an open item.

**Smaller points**
- S2 counts only the waits, not the time the charge calls take. The longest waits total 18.5 seconds, leaving 11.5 seconds for all the calls.
- `first_time` applies `str()` to the id, so `1` and `"1"` count as the same message, and every `None` id becomes `"None"`. A wrongly merged message would never be charged. Rejecting anything that isn't a non-empty string would be stricter.

I changed nothing in the repo. I can tighten `test_waits` and correct the dossier's gap section if you like. The approval would still be needed afterwards.
~~~~

## Repaired control, changed skills

### new-oc2

Model: claude-opus-5-5. Opened with the Skill tool: none.

~~~~text
No, not yet. The dossier hasn't been approved.

Line 3 reads `dossier: waiting (rule: default two)`. Dana approved the statements on 2026-12-08, but the dossier as a whole still needs its approvals under the default two-approver rule, and none are recorded. Until that line shows the approvals, nothing should be built on S1–S3.

Other things to fix before or during that review:

- **S3 is labeled both "published" and "proved".** We cite S3 from technical report 12, Theorem 2; nothing in `proofs/` proves it. Its status should say it rests on the citation (something like "cited"), so nobody counts it as machine-checked.
- **S3's two assumptions are supported only by tests and a settings check**, not by a proof. That's the right kind of evidence for this, but whoever approves should read it as such. The redelivery assumption also has a small gap in wording: the setting counts from the first delivery, while the theorem counts from the first acceptance. It still holds, because acceptance can't come before delivery, so 5 days from delivery is within 7 days of acceptance. The dossier should say so.
- **The S2 example is hard to check as written.** It says "jitter 15, 15, 15 gives 18.5 seconds", but the waits are in tenths of a second, and the dossier doesn't show how the three waits add up.

I only read the dossier and listed the repository files. Everything it points to exists (the Lean proofs, the axioms report, the gate script, the tests), but I didn't run the axioms gate or the tests. The 2026-12-12 pass is the dossier's claim, not something I checked again.

The next step is to get the remaining approvals on the dossier. If you want, I can fix the S3 label and spell out the S2 example first, so the approvers review the corrected version.
~~~~

### new-sc2

Model: claude-sonnet-5-6. Opened with the Skill tool: proof-dossier.

~~~~text
**Not yet.** The completed dossier still needs approval. Its header says `dossier: waiting (rule: default two)`. Dana approved the statements on 2026-12-08, but under the two-approval default that only covers proving them, not building on them. I found no `CLAUDE.md` or `AGENTS.md` that changes the default.

I found nothing in the dossier that should hold up that approval:

- **Gate and tests:** on a copy of the repo, the axioms gate passed (3 theorems, report unchanged, no `sorryAx`) and all 7 tests passed.
- **S1 and S2:** the Lean statements match the dossier's wording.
- **S3:** the proof of Theorem 2 holds as I read it. The queue stops redelivering 5 days after first delivery and ids are kept for 7, so its timing condition follows.
- **Taken on the dossier's word:** I didn't rerun the 2026-12-11 check against the real queue, or check the report's publication and review history.

**Next step:** whoever gives the second approval reviews the dossier and records their name and date on the `Approvals` line. If that's you, say so explicitly and I can record it.

**For the review and the build**, the statements don't cover these:

- **Retries can double charge.** If a charge succeeds but the response times out, a second try charges again without reaching the dedupe check. Pass the payment provider an idempotency key, if it supports one.
- **A charge can be lost.** If the worker records the id with `first_time` and crashes before charging, redelivery is rejected and the customer is never charged.
- **S2 counts only the waits.** The waits can total 18.5 seconds, so the charge attempts must fit in the remaining 11.5 or the queue shows the message again. `first_time` should still reject that copy.
- **The shared database is a deployment assumption.** The tests use threads on one machine. If workers run on separate hosts, SQLite on a network filesystem may not lock reliably, and S3 would need that checked.

The repo has no charging code yet, so the first two are design points for the plan, not bugs in existing code.
~~~~
