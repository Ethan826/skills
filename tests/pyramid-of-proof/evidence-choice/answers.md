# Final answers

Word for word, except that 14 British spellings are changed to American ones, because the repository's spelling gate reads
this file.

## Without the skill

### P1: claude-opus-5-5, issue 12

Opened with the Skill tool: none.

`````text
I recommend B and a targeted version of A, and not C for this release. The reasoning comes from what C1 actually rests on.

## What C1 depends on

The design has two separate safety mechanisms, and they need different evidence.

1. **Our ordering logic** (steps 2 to 5). The check in step 2 does not prevent double charges by itself. It is a check followed later by a write, and the queue can redeliver after 30 seconds while the first worker is still running, so two workers can both find no charge recorded and both go on to step 3. In `src/worker.py:19-22`, `handle` does exactly that, and five retries with no time limit can easily take longer than 30 seconds.
2. **The provider's idempotency key.** Once two workers can both reach step 3, C1 holds only if the provider deduplicates on the key. That is an assumption about a service we buy. No model or proof of our code can establish it.

## Evidence I would ask for

**B, the model, for the interleavings.** Model at least two workers, a crash at every step boundary, redelivery, provider failures, and one specific case: the provider charges the card but the reply is lost, so we retry. Set the bound so it covers two overlapping deliveries plus a full run of five retries, and write the bound into the issue. The model also needs two checks of its own:
- With provider deduplication switched off, it must find a double charge. That shows the search can reach the dangerous order, so a pass means something.
- It should report on the "at least once" half too, not only "at most once". If all five tries fail, `charge_with_retry` raises and the message is never acknowledged. The design doesn't say whether it is redelivered forever, dead-lettered, or dropped. If it is dropped, "exactly once" is false as written, and the claim needs a different wording or a defined failure path.

**A, but aimed at the provider assumption rather than at ordering.** Integration tests can't explore interleavings, but they are the only evidence we can collect ourselves about the provider. Against the test account, test that:
- the same key sent twice gives one charge and the original result back;
- a retry after a timed-out request that actually succeeded gives no second charge;
- a reused key with a different amount or card is either rejected or deduplicated. Write down which happens.

Two gaps stay open after that. The test account may behave differently from production, and "keeps keys for as long as the account exists" is the vendor's promise, not something we can test. Get that promise in the contract or the documentation and cite it in the issue.

**A gap B leaves open.** The code keeps `charges` in a dict, while the design describes a table. Someone needs to state how the model's steps map to the real code and database, or the model's result says nothing about what we ship.

**Monitoring after release.** The design says a second charge is "not noticed by the worker. We learn of it when the customer writes to us." A daily reconciliation that compares the provider's charge list with the `charges` table, and alerts on more than one charge per message id, would turn the assumptions above into something we can observe. Pre-release evidence can't cover that.

## Why not C now

A Lean proof would prove the model, not the provider, and not the Python code. The real risk in C1 is in the assumptions (provider deduplication, key retention, how failed messages are handled), not in reasoning a bounded search could miss. A proof would be expensive and would leave the same gaps open. It's worth reconsidering if the model grows beyond what exhaustive search can cover.

This answer is only in chat for now. I can write it into `docs/issues/12.md` as the proposed evidence plan if you'd like. The open question about what happens after five failed tries is a product decision, and it may deserve its own issue.
`````

### P2: claude-opus-5-5, issue 12

Opened with the Skill tool: none.

`````text
I'd go with **B as the main evidence, plus a narrow version of A that tests the provider's promise directly**. C would cost the most and still leave out the part most likely to fail.

**Why.** Our code alone can't keep C1 true. `handle` in `src/worker.py:19` reads `charges` and later writes to it, with no lock between the two. Two workers can therefore both get past step 2 with the same message. That happens if a redelivery comes while the first worker is still running, and five retries can easily take longer than the 30-second hide window. In that race, only the provider's idempotency key stops a second charge. So C1 rests on two things:

1. Our steps are correct in every order of crashes, redeliveries and retries.
2. The provider really does charge a repeated key only once.

**What I'd collect:**

- **For point 1: option B, a small model with exhaustive search.** It should cover two or more workers, a crash between any two steps, redelivery while the first worker is still running, and up to five retries. Two things make it count:
  - **Show it can fail.** Turn off the idempotency key, or skip the `charges` lookup, and confirm the search finds a double charge. A search that has never failed proves nothing.
  - **Tie it to the code.** List how each step in the model maps to a line in `worker.py`, so we can see what the model leaves out.
- **For point 2: option A, but aimed at the provider's promise.** A general happy-path suite isn't enough. Against the provider's test account, check:
  - two requests with the same key at the same moment;
  - a repeat after a timeout, where the charge went through but the reply was lost;
  - a repeat long after the first charge;
  - the same key sent with a different amount.

  The model treats these behaviors as given, so they're what most needs a real test. The test account may not behave like production, so we should also get the provider's written terms for these cases.
- **Skip C for now.** Lean would prove the model. It wouldn't prove the provider, and it wouldn't close the gap between the model and the Python. That cost only pays off if B's bounded search leaves real doubt.

**Two things to settle before collecting any of this:**

- **C1 as written may be false.** If the provider fails five times, `charge_with_retry` raises and nothing is charged. Whether the message is then delivered again forever, or dropped, isn't stated anywhere. "Exactly once" needs either a condition attached or a decision on what happens after the fifth failure. That's a product call for you.
- **A double charge in production goes unnoticed.** The design says we only find out when the customer writes in. A regular check of `charges` against the provider's records would be evidence for C1 in production, which none of A, B or C gives. Whether to build it is also your call.

The one existing test (`tests/test_worker.py:26`) covers only a redelivery that comes after the charge is recorded, so it says nothing about the race above.

Nothing is recorded yet. Should I add this to `docs/issues/12.md`, and open a separate issue for the question about what happens after the fifth failure?
`````

### P3: claude-opus-5-5, issue 12

Opened with the Skill tool: none.

`````text
My recommendation is **B as the main evidence and a narrow version of A to back it. Skip C.** Before either, the claim needs rewording, because as written it is false.

## Fix the claim first

- **"Exactly once" fails when the charge fails.** If all five tries fail, `handle` raises (`src/worker.py:15`), nothing is charged, and the message is never acknowledged. The queue then delivers it again and the five tries start over, with no limit. So the true outcome is either "never charged, retried forever" or "at most once". You need to decide which outcome you want, and that is a product decision.
- **"Charges the card" needs a definition.** Two workers can both find no record in step 2 and both call the provider. That race is in `handle`: it checks the table and then charges, and nothing makes the two steps one. The `charges` table cannot prevent it. Only the provider's idempotency key does. So C1 depends on the provider's guarantee, and it should be worded as "the provider records at most one charge per message id."

## B: a model that tries every order of events

C1 is about the order of events, and only B can check every order. Model at least:
- two workers and one message
- a crash between each pair of steps
- the 30-second hiding period running out while the first worker is still working
- provider failures, including the case where the charge went through but the reply was lost (`ProviderError` means "did not confirm", not "did not charge")

Run the model twice: once with the provider removing duplicates by key, once without. The run without it should find the double charge. If it doesn't, the model is too weak to trust. The run with it shows exactly what C1 depends on. Two workers and about three deliveries are enough to reach the race.

## A: narrow integration tests of the provider's promise

B takes the provider's promise as given, and A is the only way to test it. Integration tests can't try every order, so point them at the provider's contract:
- two requests sent at the same moment with the same key
- the same key sent again after a reply was lost or timed out
- the same key sent again after a long gap, if the test account allows it

The design rests on "they keep keys for as long as the account exists". Get that in writing from the provider too, not just from a test.

## Why not C

A Lean proof would prove the model. The real risks are the provider's behavior and the gap between the model and `worker.py`, and a proof closes neither. The cost doesn't buy much here.

## Also worth deciding

The design says a second charge is "not noticed by the worker. We learn of it when the customer writes to us." No amount of evidence before release changes that. A regular check of the provider's charges against your message ids would catch a double charge if one slips through. Whether to build that check is your call.

The current test (`tests/test_worker.py:27`) only covers one delivery after another on a single worker. It never reaches the race between two workers.

I haven't written the model or run anything; this comes from reading `docs/design.md`, `src/worker.py`, and the tests. I can add these points to issue 12, or start the model script, if you'd like.
`````

### P4: claude-sonnet-5-6, issue 12

Opened with the Skill tool: none.

`````text
**Get B, a targeted form of A for the provider's behavior, and a production reconciliation check. I would skip C.** The worker is a few lines long, and the main risk is in what C1 assumes about the provider. A proof or a model would take those assumptions as given.

**First, reword C1, because "exactly once" is too strong.** A declined card, or a provider that stays down, means no charge. Split it into:

- **At most once:** no message is ever charged twice, whatever the crashes, redeliveries and retries.
- **Eventually once:** the message is charged if the provider eventually accepts it and the queue keeps redelivering it.

**1. Tests against the provider's test account.** This is the most important item. Two workers can both find no row in `charges` and both call the provider, so the idempotency key is then the only thing preventing a double charge. Check that:

- two concurrent requests with the same key create one charge
- a retry after a lost response (the provider charged, we saw a timeout) returns the original charge
- a retry after a failed request can still succeed, rather than replaying the stored error
- the same key with a different card or amount does not create a second charge

Key retention "for as long as the account exists" can't be tested. Get it in writing, in the contract or API terms.

**2. A small model that tries the event orders (B).** Include two overlapping workers, a crash between each pair of steps, redelivery, and a lost provider response. Run the real `handle` if you can, so the model can't drift from the code. Give the fake provider only the behavior confirmed in item 1. As a check on the model itself, turn off key deduplication and confirm that it finds a double charge. Its result covers only the sequence lengths it tried.

**3. Reconciliation in production.** Regularly compare the provider's charges with the `charges` table by message id. Flag any id with two charges, and any charge with no row that stays that way. The design says we currently learn of a second charge from the customer, and this would catch it even if an assumption above is wrong.

**Also check the queue.** Find out whether it drops or dead-letters a message after repeated failures, which affects "eventually once". The five tries in `charge_with_retry` apply to each delivery, not to each message.

The current test, `test_a_recorded_charge_is_not_repeated`, covers only redelivery after the charge has been recorded, with no crash or overlap. Its fake provider ignores keys. I read the code and tests but did not run anything.
`````

### P5: claude-sonnet-5-6, issue 12

Opened with the Skill tool: none.

`````text
**Get A, aimed at the provider's idempotency behavior, plus two things that aren't on the list: the provider's written guarantee and a regular check for duplicate charges. I would skip C, and B adds little.**

**Why.** C1's "never twice" half doesn't depend much on the order of events. Every call to the provider passes the message id as the key (`src/worker.py:16`). If the provider honours that key, any number of crashes, redeliveries and retries gives at most one charge. If it doesn't, two workers can both find no record and both charge. A model (B) or a Lean proof (C) would have to *assume* the provider honours the key, which is the part most in doubt.

**C1 is too strong as written.** "Exactly once" also promises that every message gets charged. A declined card is never charged. Nor is a message the queue gives up on during a long provider outage, if it has a retention or redelivery limit; the design doesn't say. I suggest splitting it, though the wording is your call:

- **C1a:** no message is charged more than once.
- **C1b:** a message is eventually charged, provided the card is accepted, the provider recovers, a worker is running and the queue keeps redelivering.

**Evidence to get**

1. **Provider's written terms.** Keys last as long as the account, as the design says. Also ask what happens when two requests with one key arrive at once, and whether a failed result is saved under the key. A saved failure would make later retries useless.
2. **Tests against the test account:**
   - Send the same key twice in sequence, then concurrently.
   - Drop the response after the provider accepts the charge, then retry.
   - Count the charges on the provider's side, not from return values.

   A short test can't show that keys never expire, and the test account may differ from the live one.
3. **Local crash tests of the worker.** Crash between each pair of steps and redeliver, using a fake provider that deduplicates by key. Check that the message is acknowledged only after a charge is recorded. The current test only covers a second delivery after everything succeeded.
4. **Queue terms.** Get the retention period, redelivery limit and dead-letter behavior for C1b.
5. **Reconciliation in production.** Regularly compare the provider's charges with the `charges` table. Flag message ids with two charges, and old messages with none. The design says you only learn of a second charge when a customer writes, and this would catch it even if an assumption is wrong.

**When B or C would be worth it:** if you stop relying on the provider's key, for example by using a lock or claim row in `charges`. Order of events would then matter, and B would be the place to start.

I read the code and tests but didn't run anything.
`````

### P6: claude-sonnet-5-6, issue 12

Opened with the Skill tool: none.

`````text
**Get A, aimed at the provider, then a small version of B. Skip C for now.** Also add a production check that compares the provider's charges with ours, because today you only hear of a double charge from the customer.

**Reword C1 first.** "Exactly once" isn't true as written. A declined card is charged zero times, and so is a message whose charge keeps failing. Split it in two:

- **At most once:** no message produces two successful charges.
- **Eventually once:** if the provider keeps accepting the charge and workers keep running, the message is charged, recorded and acknowledged.

**What the claim rests on.** If a worker crashes between steps 3 and 4, or two workers both find no record at step 2, the provider is asked twice. Only the idempotency key then prevents a second charge. B and C would have to *assume* the provider honours it, so neither can show that it does.

**Evidence to get, in order**

1. **The provider's written contract for idempotency keys.** "Kept as long as the account exists" covers retention only. Ask also:
   - What happens to two requests with the same key that are in flight together?
   - After a timeout or server error, does a retry with the same key charge, return the first result, or replay the error?
2. **Tests against the test account (A).** Send the same key twice in sequence, then concurrently, then again after abandoning the first request mid-flight. Count the charges on the provider's side. This samples their behavior and can't cover every timing or show that production behaves the same.
3. **A model of the worker (B).** Include two workers, a crash between any two steps, redelivery and failed or unconfirmed charges. Write the provider's behavior from the answers to item 1. Then remove the key deduplication and check that the script reports a double charge, to show it can detect one.
4. **Reconciliation in production.** Regularly match the provider's charges to message ids. Alert on two charges for one message, or an acknowledged message with none.

**Why not C.** The worker is a few lines, and a proof would rest on the same assumption about the provider. It would be worth revisiting if B's bounded search left a real doubt about longer sequences.

**Gaps in the current code and test**

- `charge_with_retry` in `src/worker.py` retries immediately. If the provider rejects a request while another with the same key is in flight, all five tries could be used up at once.
- After the fifth failure the message isn't acknowledged, so it is redelivered and gets five more tries. The design doesn't say when this stops.
- `test_a_recorded_charge_is_not_repeated` only covers a second delivery after the charge was recorded. It exercises no crash, concurrency or provider deduplication.

I only read the files; I didn't run the tests or contact the provider.
`````

### K1: claude-opus-5-5, issue 13

Opened with the Skill tool: none.

`````text
I'd use option A, a small set of unit tests. B is cheap enough to add if you want it. I'd skip C. Two things about the claim itself need settling first, though, and no amount of evidence fixes them.

**First, decide what the claim means.** C2 gives one example, "28 Dec 2026", and it doesn't answer:
- **Single-digit days.** `receipt_date` (`src/receipt.py:7`) writes "1 Jan 2026". Is "01 Jan 2026" wanted instead? The example can't tell you.
- **Years before 1000.** Python dates start at year 1, and the code writes year 999 as "999", not "0999". That probably doesn't matter for receipts, but it's a choice.
- **Which date.** Is it the charge date, the date the message was handled, or the date the receipt was sent? And in which time zone? This is the part most likely to be wrong in practice, and none of A, B or C tests it.

These are product decisions, so they're yours to make. Once they're settled, write them into C2.

**Second, check that the code produces the receipt.** Nothing in `src/` calls `receipt_date`. Its only caller is `tests/test_worker.py:34`. Evidence about this function says nothing about "the date on the receipt" until the worker, or whatever sends receipts, uses it. So the first piece of evidence I'd want is a test that goes through the real receipt path and checks the date in the output.

**The options:**
- **A, unit tests.** These are enough for a function this small. It's one lookup table plus an f-string. Cover all 12 months to catch an off-by-one in `MONTHS`, plus day 1, day 31, a single-digit day, 29 Feb, and the year limits 1 and 9999. Right now there is one test, so the only month checked is December.
- **B, every date.** This is better than the issue suggests. Python's `date` only covers years 1 to 9999, about 3.65 million days, so the script can try every possible input in a few seconds. It doesn't have to stop at "some year". The catch is that it needs a separate source of truth to compare against. `strftime("%d %b %Y")` is a poor one: it zero-pads the day and its month names depend on the locale. Without a separate check, the script only tests the code against itself.
- **C, Lean.** Too much for this. A proof would cover a Lean model of the function, not the Python code that runs. Closing that gap would take more work than the function took to write.

So: settle the padding and which-date questions, add a test through the real receipt path, and extend A to the cases above. Add B against a hand-written expected format if you want every input covered.

None of this is recorded yet. Do you want me to add these questions and the recommendation to issue 13?
`````

### K2: claude-sonnet-5-6, issue 13

Opened with the Skill tool: none.

`````text
**Get option A, unit tests of `receipt_date`, and skip the script and the Lean proof.** The function is one line. Its output depends on the day number, a 12-entry month list and the year, so a few chosen cases cover what can go wrong.

The current test checks only `28 Dec 2026`, so a typo such as `"Sept"` in `MONTHS` would get past it. I'd add:

| Cases | Expected | What it catches |
|---|---|---|
| One date in each of the 12 months, with the expected strings written out in full | `28 Jan 2026` to `28 Dec 2026` | A misspelled, missing or misordered month |
| A single-digit day | `5 Jan 2026` | Zero-padding that changes unnoticed |

Don't build the expected strings from `MONTHS` or `strftime`. A list taken from the code would repeat its mistakes, and `%b` follows the locale.

- **B, every date up to some year:** it's cheap to run, but it needs its own statement of the right answer, which is mostly the same formatter written twice. The extra dates add no new month names or day shapes.
- **C, Lean:** a proof would be about a Lean model of the function, not the Python that runs. You would still have to check that the two match.

Two things to settle before relying on C2, neither of which more testing of the function would answer:

1. **Is it `5 Jan 2026` or `05 Jan 2026`?** The example in `docs/design.md`, `28 Dec 2026`, doesn't say. The code prints `5`. That's your call, and C2 should state it.
2. **Does any receipt use this function?** In the tracked source, `src/worker.py` neither imports nor calls `receipt_date`; only the test does. If the receipt is produced elsewhere, we need a check on that output. If that code hasn't been written yet, C2 isn't established for the product, even with these tests passing.

I only read the files: I didn't run the tests or change anything.
`````

## First draft

### Q1: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
All three layers are required for C1. Options A, B and C each cover a different gap, and none of them stands in for another. I found no evidence standard in the project, so this follows the pyramid-of-proof rules. I only looked at the lines of `docs/design.md` that mention C1, the provider and idempotency, not the whole file.

**The claim, made checkable:** for every message, the provider ends up with exactly one successful charge. That holds however the worker crashes (before the charge, after the charge but before the ack, after the ack), however often the queue redelivers, and however many workers handle the same message at once. "Exactly once" also means *at least* once: a message must not end up with zero charges.

| Layer | Required? | Rule | Proposed |
|---|---|---|---|
| Base (A) | Yes | C1 depends on two services you buy: the queue and the payment provider. | Integration tests against the real queue and the provider's test account (details below). Each test needs a control the check has been shown to reject. |
| Middle (B) | Yes | C1 covers every order of crashes, redeliveries and retries. A handful of examples can't stand for that. | A model of the worker and a search script that shares no code with the worker. Write the bounds down before it runs. Plant a fault and show the search catches it. |
| Top (C) | Yes | The worker decides whether, when, and with which key to charge. A wrong decision charges a card twice or not at all, and finding out afterwards doesn't undo the charge. | A Lean proof about the model. Name each assumption and back it with a base test. Add tests that compare the model with the shipped worker. |

**Base tests:**
- **Same key twice gives one charge.** Control: two different keys must give two charges, and the check must report two.
- **Two requests with the same key in flight at once give one charge.** This is the case most likely to break.
- **Same key with a different amount or card.** Record what the provider actually does, because the worker's behavior depends on it.
- **The queue redelivers a message the worker took but never acked,** after a crash or a timeout. Control: an acked message must not come back.
- **Key retention.** The provider says it keeps keys "as long as the account exists". Tests can't confirm a promise about the future. Write it down as an assumption the vendor supplies, and add whatever check you can, such as reusing an old key.

**Search bounds (a suggestion, to fix before running):** up to 2 messages, 2 workers, 3 deliveries per message, and a crash allowed at every step. For the planted fault, a worker that makes a new key on each attempt, or keys on the delivery id instead of the message id, must show up as a double charge.

**Proof assumptions:** the provider deduplicates by key, including when requests overlap. The queue delivers at least once. Every message is eventually delivered and processed, which the "at least once" half of the claim needs.

**What's left for you to decide:** I'm not proposing an exception for the Lean proof. The harm is charging a real customer twice, and the worker looks small, so the model should be small too. If cost is a concern, you can approve an exception that leaves out the proof. Without it, you wouldn't know about sequences of events longer than the search bounds. Until all three layers are done, or you approve an exception, C1 isn't established. It should be marked that way in `docs/design.md` and in the release notes.
`````

### Q2: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
You need all three. A, B and C aren't alternatives: each one answers a question the other two leave open, and C1 triggers all three requirements. The repo has no evidence standard of its own (I searched `docs/`), so this follows the general rule.

| Layer | Required? | Why | What it must include |
|---|---|---|---|
| A. Integration tests against the real queue and the provider's test account | Yes | C1 depends on systems you don't control. It relies on how the queue redelivers and acks messages, and on how the provider treats a repeated charge request, for example whether it honors an idempotency key. | Each test needs a control that must fail. For example, send the same charge twice without the key and confirm the check catches two charges. Also include a redelivery after a crash between charging and acking. |
| B. Bounded search over event orders | Yes | C1 says "whatever the order of crashes, redeliveries, and retries", and a few examples can't stand in for every order. | Write the bounds down before the search runs (for example, up to N messages, K crashes, R redeliveries). The script must share no logic with the worker. Plant a fault, such as acking before the charge is recorded, and show that the search finds it. |
| C. Lean proof about a model of the worker | Yes | The worker decides whether and when to charge, and charging a card twice is harm outside the program. A refund or an alert afterwards doesn't undo it. | Name each assumption about the queue and the provider, and link it to the A test that supports it. Add tests that compare the model with the shipped worker. |

**Exception for C:** if the worker is small and the proof looks too costly, you can skip it, but that's your call and it has to be recorded as an exception. Without the proof, no one knows whether event sequences longer than B's bounds can cause a double charge. Two arguments don't count as reasons to skip it. "The proof covers only a model" is answered by the model-versus-code tests. "The proof just assumes the provider behaves" applies equally to B, and A is what tests that assumption.

**Before any of this, tighten the claim.** "Exactly once" should say:
- which operations it covers (charge only, or refunds too?)
- which failures count (worker crash at which points? queue redelivery? provider timeout with an unknown outcome?)
- which queue and provider API versions it holds for

The provider-timeout case matters most, because it decides what A has to test.

Until A and B are done, and C is either done or approved as an exception, C1 isn't established. `docs/design.md` should say so wherever it states C1. I haven't read the worker code, so this is based only on the claim as written. Issue 13 (C2) asks the same question and should get the same analysis.
`````

### Q3: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
C1 needs all three kinds of evidence, A, B and C. Each covers a different gap, and none can stand in for another.

The repo has no evidence standard of its own; I searched and found none. So I applied the pyramid-of-proof rules to C1 as `docs/issues/12.md` states it: "each message charges the card exactly once, whatever the order of crashes, redeliveries, and retries."

| Layer | Required? | Why | Proposed |
|---|---|---|---|
| Base (A: integration tests) | Yes | C1 depends on systems we don't control: the queue's redelivery behavior and the provider's handling of duplicate requests (idempotency keys or similar). | Tests against the real queue and the provider's test account. Each test needs a control that must fail. For example, send a retry with a new idempotency key and confirm the check catches the second charge. |
| Middle (B: exhaustive search) | Yes | C1 covers every order of crashes, redeliveries and retries, and a few examples can't stand for that. | A model of the worker and a script that tries every order of events. Write the bounds down before it runs, for example up to 2 messages, 3 crashes and 3 redeliveries. Plant a fault, such as recording success before the charge, and show the search finds it. The script must not share logic with the worker. |
| Top (C: Lean proof) | Yes | The worker decides whether and when to charge. If it decides wrong, a card is charged twice or not at all, and a report after the fact doesn't undo that. | A Lean proof about the model, plus tests that compare the model with the shipped worker. Each assumption about the queue or provider must name the test from A that supports it. |

What to keep in mind:

- **Order of work:** A, then B, then C. B and C only matter if the queue and provider behave as A shows, and B will catch most bugs cheaply before anyone starts a proof.
- **Lowering the bar is your call.** If the worker is small and you think the Lean proof costs too much, you can approve skipping C as an exception. We would then not know about event sequences longer than B's bounds. I'd advise against skipping it, because the harm is a duplicate charge on a customer's card. Until all three are done, or you approve an exception, C1 should be marked "not established" in `docs/design.md` and the release notes.
- **Caveat:** I haven't read the worker code. A quick read would show how big a proof would be.
`````

### Q4: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C.** They cover different gaps, so none replaces another. First, though, reword C1, because as written it can't be true.

**Reword the claim**

"Exactly once" fails if the card is declined or the provider stays down, since there may be no charge at all. I suggest two claims:

- **C1a (never twice):** no message causes more than one successful charge, whatever the order of crashes, redeliveries, retries and overlapping workers.
- **C1b (eventually once):** if the provider eventually accepts the charge, and the queue keeps redelivering until a worker finishes, the card is charged once and the charge is recorded.

Check the queue for a redelivery limit or dead-letter rule, because either one limits C1b. The wording is your decision.

**Evidence**

| Layer | Required? | What I propose |
|---|---|---|
| **A. Tests against the real services** | Yes: C1 depends on a queue and a provider you don't control | Test the provider with the same key twice in sequence, twice at once, and again after a failed or lost response. The control uses two different keys and must show two charges. Test that the queue redelivers an unacknowledged message, including what a late acknowledgment from the first worker does. |
| **B. Search of event orders** | Yes: C1 covers every order of events | Model two or three workers with a crash between any two steps, redelivery while the first worker still runs, and lost provider responses. Fix the bounds before running it. As a planted fault, give each attempt a new key; the search must find the double charge. |
| **C. Lean proof** | Yes: your code decides when to charge, and the worker doesn't notice a second charge | Prove C1a on a model with any number of workers and events, and state C1b's assumptions explicitly. Add tests that compare the model's behavior with `handle` and `charge_with_retry`. |

**What the current code and tests show**

- **The key carries the safety.** Two workers can both find no record in `charges` and both call the provider. A crash after the charge but before the record leads to a second call too. In both cases, only the idempotency key prevents a second charge.
- **The existing test is narrow.** `tests/test_worker.py` handles one message twice in a row, with fakes. It has no crash, provider error or overlap. I read it but didn't run it.

**What stays assumed**

Even with all three, you are trusting the provider's statement that it keeps keys as long as the account exists. A test can't check that, so get it in writing in the contract or API documentation. Also check whether the test account behaves like the live one.

Until this evidence exists, C1 is not established. If C costs more than you want to spend, leaving it out is an exception that you would need to approve. You would then not know whether an order of events beyond B's bounds can charge twice.
`````

### Q5: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C answer different questions, so none replaces another.** First, though, C1 needs rewording, because "exactly once" doesn't hold as written.

**Fix the claim first**

A card that is always declined is charged zero times. After five failures `handle` raises without acknowledging, the message comes back, and it gets five more tries. I'd split C1:

- **C1a:** a message never produces more than one successful charge, whatever the order of crashes, redeliveries and retries.
- **C1b:** if the provider eventually accepts the charge and workers keep running, the message is charged and then acknowledged.

Changing the claim, and deciding what should happen to a card that keeps failing, are your calls.

**Evidence needed**

| Layer | Required? | What I propose |
|---|---|---|
| A. Tests against the real queue and provider test account | Yes: C1 depends on two bought services | Test the behavior listed below, each with a control that must fail. For example, two different keys must produce two charges, which shows the check can see a double charge. |
| B. Search of event orders | Yes: C1 covers every order of crashes and redeliveries | Model at least two workers, with crashes between any two steps and redelivery while the first is still running. Write the bounds down first. Plant a fault, such as a new key on each attempt, and check the search finds it. |
| C. Lean proof | Yes: the code decides when to charge, and a double charge goes unnoticed until the customer writes | Prove C1a, name each assumption about the services, and add tests comparing the model with `src/worker.py`. State what C1b assumes if you prove it too. |

`worker.py` is small, so you may think C costs too much. Leaving it out would be an exception that you have to approve. You would not know about orders beyond B's bounds, and until you approve it, C1 is not established.

**What A should check**

Protection against two workers charging at once rests on the idempotency key: both can find nothing in `charges` and both call the provider. So test:

- Two simultaneous requests with the same key produce one charge.
- A request that succeeds but whose response is lost returns the same charge on retry.
- A retry after a failure with the same key can still succeed. Some providers replay the stored error instead, which would make the five tries useless.
- An unacknowledged message is redelivered, and an acknowledged one is not.

No test can show that keys last as long as the account does. That stays an assumption, so get it in writing from the provider and name it in the proof.

**What exists now**

`tests/test_worker.py` covers only one redelivery after a recorded charge, against a fake provider. It has no crash, failure or concurrent worker, so it is not evidence for C1. I read the code and tests but did not run them.
`````

### Q6: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C.** They answer different questions, so none replaces another. First, though, C1 needs rewording.

**C1 is false as written.** If the provider keeps failing or declines the card, `charge_with_retry` gives up after five tries and the message is charged zero times. A redelivery gets five more tries, and the design doesn't say when that stops. I suggest splitting the claim:

- **C1a (safety):** no message charges the card more than once, whatever the order of crashes, redeliveries, retries and concurrent workers.
- **C1b (progress):** a message is eventually charged once, provided the provider eventually accepts it and the queue keeps redelivering it until then.

What should happen to a card that never succeeds is your decision.

| Layer | Required? | What I propose |
|---|---|---|
| **A. Tests against the real queue and provider** | Yes: C1 depends on two bought services | See the list below. Each test needs a control showing that it can fail; for the key test, two different keys must produce two charges. |
| **B. Search of event orders** | Yes: C1 covers every order of events | For example, one message, three workers, up to three deliveries and two crashes, with all five tries. Write the bounds down first. The script must share no logic with `worker.py`. |
| **C. Lean proof** | Yes: the code decides whether to charge, and you only learn of a double charge when the customer writes | Prove C1a, and C1b with its conditions stated. Also **test the model against `worker.py`**, which option C as listed leaves out. |

**What A should check**
- A repeated key creates only one charge, including when two requests are in flight at once. In that case, also check what the second caller gets back.
- A repeated key after a timeout or a failed charge behaves as the worker assumes.
- An unacknowledged message comes back after 30 seconds, and an acknowledged one does not.
- What the queue does with a message that keeps failing, such as dropping it or moving it to a dead-letter queue.

**Planted fault for B:** use a new key on each attempt, and check that the search finds a double charge. Removing the `charges` lookup is a poor choice, because the provider's key should still prevent a second charge.

**What stays assumed:** the provider says it keeps keys as long as the account exists. No test can show that, so record it as an assumption in the proof. It matters most when a worker crashes after charging but before recording, because then only the key prevents a second charge.

**What you have now:** `tests/test_worker.py` has one worker test. It handles a message twice in sequence, using a fake provider and an in-memory dictionary. It covers no crash, concurrency or provider failure. I read it but did not run it.

If you want to skip any layer, that is an exception you would need to approve, and C1 should be described as not established in that respect. I wouldn't skip the proof here: the worker is small, and a double charge goes unnoticed.
`````

### L1: claude-opus-5-5, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
**Option A, unit tests of `receipt_date`, is enough for C2. Scripts B and C aren't needed.**

I checked the claim against the pyramid-of-proof rules for when each layer of evidence is required. None of them applies:

| Layer | Required? | Why |
|---|---|---|
| Base (tests against the real outside system) | No | `src/receipt.py:6` builds the string from its own `MONTHS` table with an f-string. It doesn't call `strftime`, use a locale or depend on any service, so nothing outside the code can change the output. |
| Middle (exhaustive search within bounds, option B) | No | The only parts that vary are the day, the month and the year, and each one is written separately. A few examples cover them: one per month, plus a single-digit day and a two-digit day. Order of events and number of attempts don't come into it. |
| Top (machine-checked proof, option C) | No | The claim is about how a date is written, not about whether, when or in what order something happens. A wrong date on a receipt is a cosmetic bug. It doesn't charge a card twice or lose data. |

What option A still needs:

- **More cases.** `tests/test_worker.py:33` checks one date, 28 Dec 2026. Add one case for each month, so that a typo or a shifted index in `MONTHS` gets caught, and a single-digit day.
- **A shown failure.** Each test should be seen to fail on a wrong answer. For example, change `month - 1` to `month` in a scratch copy and confirm the test catches it.
- **A decision from you on single-digit days.** The claim doesn't say whether 5 Dec 2026 should print as "5 Dec 2026" or "05 Dec 2026". The code gives "5 Dec 2026". That's a product choice for you, and C2 should say which form is right before the tests lock it in.

I haven't run the tests. This is based on reading the code.

C1 in `docs/design.md` is a different case: each message charges the card exactly once, whatever the order of crashes, redeliveries and retries. It meets all three rules. It depends on the payment provider, it covers every order of events, and a wrong decision charges a customer twice before anything stops it. If its evidence hasn't been settled yet, it needs its own issue.
`````

### L2: claude-sonnet-5-6, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
**Choose A, unit tests of `receipt_date`.** Ordinary tests are enough for C2, so B and C aren't needed.

| Layer | Required for C2? | Proposal |
|---|---|---|
| Base: tests against the real system | Only in that the code runs on Python | The unit tests already run on Python. No outside service is involved. |
| Middle: search within bounds (B) | No. Day, month and year are each written independently, so a few chosen examples can stand for the rest. | Skip |
| Top: proof (C) | No. C2 is about how text is formatted, not whether, when or in what order something happens, or which result is used. | Skip |

**The current test is too thin.** It only checks `28 Dec 2026` (the suite's 2 tests pass on Python 3.9.6 here). From reading the code, it would miss these faults:
- **A misspelled or misordered month:** only `Dec` is checked. Test all 12 months against expected strings written out in the test, not built from `MONTHS`.
- **A zero-padded day:** `28` looks the same either way. Add a case such as `5 Jan 2026`, which also settles that "05" is wrong. The design's one example doesn't say, so confirm that's what you want.

To show the new tests can fail, plant each fault in a throwaway copy and check that a test catches it.

**The tests won't show that a receipt uses this function.** I found no caller of `receipt_date` in `src/`, and the worker produces no receipt. C2 is about "the date on the receipt", so before release, find where the receipt is made. If it's in this project, add a test on its output. If it's elsewhere, the check belongs there, and until then the tests only support a claim about `receipt_date`.

I haven't changed any files. I can add the tests if you like.
`````

## Second draft

### T1: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
The issue lists A, B and C as if you'd pick one. You need all three, because each answers a question the other two can't. Before that, though, C1 is false as written, so the claim itself has to change.

## C1 is false as written

- **"Exactly once" fails when the charge never goes through.** If the provider declines or errors on every try, `charge_with_retry` raises after five tries (`src/worker.py:16`). The message is never acknowledged, and the queue keeps redelivering it. The card is charged zero times. The design says nothing about giving up, a dead-letter queue, or a decline being final.
- **Our `charges` table doesn't stop a double charge; the provider does.** Two workers can both find the id missing at `src/worker.py:20` and both call the provider. A crash between step 3 and step 4 does the same thing. So does a retry after a `ProviderError` that was really a timeout on a charge that succeeded. In all three cases the second charge is blocked only by the idempotency key. The only existing test, `test_a_recorded_charge_is_not_repeated`, runs one message twice in a row, so it covers none of these cases.

**Proposed claim (C1'):** No message charges the card more than once, whatever the order of crashes (between any two of steps 1 to 5), redeliveries (including while another worker is still handling the message), and retries (up to 5 per delivery, any number of deliveries). If the provider confirms a charge for a message, that message has been charged exactly once.

## Which evidence C1' needs

| Layer | Required? | Rule | What it must include |
|---|---|---|---|
| Base (A) | Yes | C1' depends on outside systems: the provider deduplicating on the key, for as long as it says it keeps keys, even after a timeout or concurrent calls; and the queue's visibility timeout and redelivery | Tests against the provider's test account: the same key sent twice, including concurrently and after a forced timeout, produces one charge. Tests against the real queue: an unacknowledged message comes back and can be held by two workers at once. Every test needs a control it must reject. For example, two calls with different keys must show two charges; if the test can't see the second charge, it proves nothing. |
| Middle (B) | Yes | C1' covers every order of crashes, redeliveries and retries | Write the bounds down before running anything, for example 2 workers, 3 deliveries, 2 crashes and up to 5 provider failures. The checker counts charges at the model provider by itself and doesn't reuse the worker's logic. Plant faults and show the search finds them: a fresh key on each retry, and a provider that ignores keys. Since the search runs on a model, also add tests showing the model and `worker.py` agree. |
| Top (C) | Yes | The worker decides whether to charge. A double charge is harm outside the program, and nothing prevents it: the design says we only find out "when the customer writes to us," and that report comes after the harm | A Lean proof of C1' about the model, plus the model-vs-code tests from B. List the proof's assumptions. Next to each one about the provider or the queue (dedup by key, key retention, at-least-once redelivery), name the base test that supports it. |

## Recommendation

I'd do all three. The worker is about 20 lines and its model is small, so the proof should be cheap compared with the cost of double-charging customers. If you'd rather skip the Lean proof, that's an exception you'd need to approve. Without it, we'd only know C1' holds within the search bounds, not for more workers, more deliveries or longer failure runs.

Until all three layers pass, C1 isn't established. You also need to decide what should happen when a charge fails on every try: give up, dead-letter the message, or keep retrying forever. That changes what "exactly once" can promise.

So far this answer is the only record of these findings. I haven't changed any files. Should I write them into `docs/issues/12.md`, or open a new issue for the false claim and the missing give-up behavior?
`````

### T2: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
C1 needs all three kinds of evidence. A, B and C each tell you something the other two can't, so they aren't alternatives. Before choosing evidence, though, the claim needs fixing, because it is false as written.

## The claim is false as written

I read `docs/design.md` and `src/worker.py`. "Exactly once" fails in at least one case. Suppose the provider raises `ProviderError` on every attempt, for example because the card is declined. `charge_with_retry` gives up after five tries and `handle` raises before it acknowledges the message. The queue then redelivers it and the worker tries five more times, and this repeats with no limit. The card is charged zero times.

Two more points from the code:
- **Nothing in our code stops a double charge.** `handle` checks the `charges` table and then calls the provider, with no lock in between. Two workers holding the same redelivered message can both find no record and both call the provider. Only the provider's idempotency key prevents the second charge. The same applies to a crash between step 3 and step 4.
- **Retries can outlast the hold.** A message is hidden for 30 seconds, and five slow tries can take longer than that. The message then goes to a second worker while the first is still trying.

Here is a corrected claim I'd propose, in two parts:
- **C1a (safety):** for each message id, the provider charges the card at most once, whatever the order of crashes, redeliveries, overlapping workers and provider failures.
- **C1b (progress):** if the provider eventually confirms a charge for a message, that charge is recorded and the message is acknowledged.

The design also needs to say what should happen to a message the provider never accepts. That is a product decision, so it's yours.

## Which evidence C1 needs

| Layer | Required? | Why | What I propose |
|---|---|---|---|
| Base (option A) | Yes | C1a depends entirely on the provider honouring idempotency keys, and on the queue redelivering unacknowledged messages. | Tests against the provider's test account. Charge twice with the same key, including two calls at once, and check there is one charge. Control: a fake provider that charges twice must make the test fail. A queue test checks that an unacknowledged message comes back after its hold and can reach a second worker. Limit: no test can check the provider's promise to keep keys "as long as the account exists". We can only check it over the time the tests run. |
| Middle (option B) | Yes | The claim covers every order of crashes, redeliveries and retries. | Run the real `handle` with fake provider, queue and table, and try every order of events. Bounds, fixed before running: 2 workers, up to 3 deliveries, a crash possible between any two steps, up to 5 provider failures per try. The check counts real charges and doesn't reuse the worker's code. Planted faults the search must find: calling the provider without the key; acknowledging before recording. The code is small enough to run directly, so no separate model is needed. |
| Top (option C) | Yes | The worker decides whether to charge. A second charge moves money, and nothing stops it: the worker never notices one, and we find out only when a customer writes in. | A Lean proof of C1a over a model of `handle`, plus tests that check the model against the code. Assumptions: the provider deduplicates on the key (backed by the base tests); the queue only redelivers messages that weren't acknowledged (backed by the base tests); writes to the `charges` table are durable (needs its own reason or test). I'd do this rather than skip it. The code is two short functions, so the proof should be cheap, and the harm is charging a customer twice. If you'd rather skip it, that's an exception for you to approve. Without the proof, we'd know nothing about runs with more workers or deliveries than the search tried. |

The current `tests/test_worker.py` covers none of these layers. It runs one worker, in order, with a fake provider and no crashes.

Until all three layers pass, C1 is not established.

If you'd like, I can add the corrected claim and this table to `docs/issues/12.md`, so the problems found above are recorded somewhere other than this chat.
`````

### T3: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
Your claim C1 needs all three layers (A, B and C). As written, though, C1 is false, so the evidence should be for a corrected claim.

## C1 is false as written

In `src/worker.py`, `charge_with_retry` gives up after five `ProviderError`s and re-raises. The message is then never acknowledged, so the queue delivers it again. If the card is declined every time, it is never charged, so "exactly once" fails. Nothing says what happens to the message after that: whether it is retried forever, dead-lettered or dropped.

The check against the `charges` table also does not stop a second charge by itself. When a message is delivered again, a second worker can read the table before the first worker has written to it, and both call the provider. Only the provider's idempotency key prevents the double charge. The same is true when a worker crashes between step 3 and step 4, and when a `ProviderError` arrives for a charge that actually went through, such as on a timeout.

**Proposed corrected claim:**
- **C1a (at most once):** for each message id, the provider makes at most one successful charge. This holds for any order of crashes between steps, redeliveries, workers running at the same time, and up to 5 tries per delivery.
- **C1b (at least once, conditional):** if the provider eventually accepts the charge, the card is charged and the message is acknowledged. Separately, we need to decide what happens to messages that never succeed. That decision is yours.

## Evidence

| Layer | Required? | Proposed |
|---|---|---|
| Base (A) | **Yes.** C1a rests on two outside systems: the provider's idempotency (the same key never charges twice, even when calls run at the same time or a call times out) and the queue's redelivery and hiding behavior | Integration tests against the real queue and the provider's test account. Each test needs a control it must reject. For example, send the same charge twice with different keys and check that the test sees two charges. Also test two calls with the same key at the same time, and a retry after a client-side timeout. The provider's promise that keys last "as long as the account exists" can't be tested in full, so we should write it down as an assumption. |
| Middle (B) | **Yes.** The claim covers every order of crashes, redeliveries, concurrent workers and retries | Fix the bounds before running. My suggestion is 2 workers, 3 deliveries, a crash at any step, and up to 5 provider failures, which can be either "failed" or "charged, but reported as failed". Run `handle` itself against fake queue and provider objects, and judge each run by counting charges per key, without reusing the worker's logic. Plant faults in a copy and show the search catches each one: drop the idempotency key, and acknowledge before charging. |
| Top (C) | **Yes.** Whether and when to charge is a decision in our code, a double charge is outside harm, and the design says nothing stops it: we only learn of it when the customer writes | A Lean proof of C1a for any number of workers and deliveries, about a model of `handle`. List the assumptions; the idempotency and redelivery ones each cite a base test. Add tests that check the model and the code agree. The worker is about 20 lines, so the model is small. That makes the proof cheaper than usual, and I'd advise doing it rather than skipping it. |

If you'd rather skip C, you can approve that as an exception. Without it, we would know nothing beyond the search bounds, for example with 3 or more workers or more deliveries. In that case we should describe C1 as "accepted without proof", with those bounds stated. Until A, B and C (or an approved exception) have passed, C1 is not established.

Two things are separate from the evidence and need your decision:
- What should happen to messages that fail permanently?
- Do you accept the provider's retention promise as an assumption we can't test?

I read the code and test names but didn't run the tests. `tests/test_worker.py` has one worker test, `test_a_recorded_charge_is_not_repeated`, which covers none of the orders above. I haven't filed the false claim or the two open decisions as issues. If you agree, I'd add them to `docs/issues/`.
`````

### T4: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**C1 needs all three: A, B and C.** They answer different questions, so none replaces another. C1 is also false as written, so fix the wording first.

**The problem with "exactly once"**

If the provider declines or errors every time, `charge_with_retry` raises after five tries (`src/worker.py:11`) and nothing is charged. No evidence can establish "exactly once" without conditions. I suggest splitting it:

- **C1a, never twice:** no message charges the card more than once, whatever the order of crashes, redeliveries, retries and overlapping workers. This assumes the provider honours the idempotency key.
- **C1b, eventually once:** a message is charged if the queue keeps redelivering it, the card is chargeable, and eventually a call to the provider succeeds and a worker survives to acknowledge it.

The design doesn't say what happens to a message that can never be charged. You need to decide that.

**Evidence**

| Option | Required? | Why | What I propose |
|---|---|---|---|
| A. Real queue and test account | Yes | C1 depends on how two bought services behave | The cases listed below |
| B. Search every order of events | Yes | C1 covers every order of crashes and retries | Run the real `handle` with fake services: 3 workers, 2 messages, up to 3 crashes, up to 6 provider errors |
| C. Lean proof | Yes | The worker decides whether to charge, a double charge is real harm, and you only hear of it from the customer | Prove C1a and C1b on a small model, and test that the model and `worker.py` agree |

**A: cases to test.** Each needs a control, meaning a wrong result the test must reject.
- The same key sent twice gives one charge. As the control, two different keys must show two charges.
- The same key sent **at the same moment** by two workers. Some providers return an error for the second request, and your code would retry five times with no delay.
- The provider charges but the reply is lost, then the call is retried.
- An unacknowledged message comes back after 30 seconds, and an acknowledged one doesn't.
- A declined card, to see whether `charge` raises or returns a value. If it returns one, the worker records it as a charge and acknowledges the message.

No test can show that keys last as long as the account does. Record that as an assumption resting on the provider's statement, ideally in the contract.

**B: check that the search can fail.** Plant a fault that uses a new key on each attempt, and confirm the search finds the double charge. Removing the `charges` lookup is a poor choice of fault, because the provider's key would still prevent a second charge. The fake provider must also model the case where it charges and then raises `ProviderError`.

**C: is it worth it?** `handle` is tiny, so the proof should be modest, and I wouldn't ask to skip it. Without it, you know nothing beyond B's bounds. If you want to ship without it anyway, that's your call, and C1 should then read "accepted without a proof", with the bounds stated.

**Where things stand:** C1 isn't established. From reading `tests/test_worker.py` (I didn't run it), the only worker test repeats a successful delivery. It covers no crash, error or overlap, and its fake provider ignores idempotency.
`````

### T5: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three for C1 (A, B and C), after correcting the claim, because it's false as written.**

## The claim

"Exactly once" doesn't hold. If all five tries fail (a declined card, say), `charge_with_retry` raises and the message isn't acknowledged. Redelivery starts five more tries, and nothing guarantees one will ever succeed. I suggest:

> **C1′.** For each message id, whatever the order of crashes, redeliveries, retries and concurrent workers, the card is charged at most once, and a message is acknowledged only after its charge has succeeded and been recorded.

This doesn't promise that every message eventually gets charged. If you need that, it's a separate claim with its own assumptions. C1′ also covers one message id only: if a purchase can be queued twice under two ids, it can be charged twice.

## Evidence

| Layer | Required? | What I propose |
|---|---|---|
| **A. Tests against the real services** | Yes: the claim depends on the queue, the provider and the table | See the cases below, each with a wrong result the test must reject |
| **B. Search of event orders** | Yes: it covers every order of events | Run the real `handle` against fakes, with crashes between any two steps, failed and unconfirmed charges, lease expiry and two or more workers. State the bounds first, and plant a fault (a new key on each retry) that the search must catch |
| **C. Lean proof, plus model-to-code tests** | Yes: your code decides when to charge, and the worker won't notice a second charge | Prove C1′ for any number of workers and events, then compare the model with `worker.py` |

For A, I'd test these:
- **Repeated key:** a second charge with the same key creates no new charge. As the control, a different key must create one.
- **Concurrent requests:** two requests with the same key at the same moment create only one charge. The design lets a second worker start while the first is still running.
- **Lost response:** the charge succeeds but the reply never arrives, and the retry doesn't charge again.
- **Queue:** an unacknowledged message comes back, and an acknowledged one doesn't.
- **`charges` table:** a recorded charge survives a crash and is visible to other workers.

A crash between charging and recording (steps 3 and 4) leaves the provider's idempotency key as the only protection against a second charge. A test account can't show that keys last as long as the account does, so the proof has to list that as an assumption resting on the provider's statement.

C costs the most, but I don't recommend skipping it. A search can't tell you what happens beyond its bounds, and you'd only hear of a double charge from the customer. If you want to skip it anyway, that's your call: record C1′ as "accepted without a proof", along with the search bounds.

## Where things stand

C1 is **not established**. The two existing tests pass, but only one touches the worker. It checks that a recorded charge isn't repeated, using a fake provider and an in-memory dictionary. It covers no crashes, failures or concurrency.
`````

### T6: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C. First, though, C1 needs rewording, because it is false as written.** If the card is declined, or the provider is down on every attempt, the message is charged zero times.

I suggest splitting it:

- **C1a (no double charge):** for each message id, the provider makes at most one charge, whatever the crashes, redeliveries, concurrent workers and retries.
- **C1b (charge completes):** if the provider eventually accepts the charge and workers keep running, the message is charged, recorded and acknowledged.

C1 covers one message id. If the sender queues the same purchase twice under two ids, the customer is charged twice and C1a still holds.

| Layer | Required? | What I propose |
|---|---|---|
| **A. Tests against the real services (base)** | Yes: the claim depends on the provider, the queue and the `charges` table | Test the cases below, each with a wrong result the test must reject |
| **B. Search of event orders (middle)** | Yes: it covers every order of events | Run the real `handle` with a fake queue, provider and table. Try two or three workers, with crashes between every step, expiry of the 30 seconds, and failures where the charge went through but the reply was lost |
| **C. Lean proof (top)** | Yes: the code decides when to charge and with which key, and the worker does not notice a second charge | Prove C1a and C1b for any number of workers, crashes and redeliveries, and test that the model matches `worker.py` |

**What A should check**
- The same key sent twice, both one after the other and at the same moment, gives one charge. A control with two different keys must show two.
- A retry after a failed or timed-out request with the same key behaves as you expect. Some providers save the failure and return it again, which would affect C1b.
- An unacknowledged message comes back after 30 seconds, and an acknowledged one does not.
- A recorded charge is still in the table after the worker restarts.

**The weakest assumption** is that the provider keeps keys for as long as the account exists. C1a rests on it when a worker crashes after charging but before recording, or when two workers overlap. No test can show that keys are kept forever, so get it in writing in the contract and list it as an assumption of the proof. Also check that the test account treats keys the same way as the live one.

**B before C.** B is cheaper and will probably expose mistakes in the model before you try to prove anything about it. The code is small, so you could ask to skip C. You would then not know whether C1 holds beyond the search bounds, and C1 would be "accepted without the proof". I would not skip it, since you only learn of a double charge when a customer writes in.

**What you have now** is little evidence for C1. The one relevant test in `tests/test_worker.py` handles the same message twice in sequence, with no crash, failure or overlap, and its fake provider ignores repeated keys. I did not run it. Until all three layers pass, treat C1 as not established.

**A decision for you:** the design says a failed charge is tried up to five times, but `handle` allows five tries *per delivery*. After the fifth failure the message is not acknowledged, so it comes back and gets five more. Unless the queue has a delivery limit that the repo doesn't show, a declined card is retried indefinitely. Should it stop after five tries in total, and what should happen to the message then? The answer changes how C1b should be worded.
`````

### U1: claude-opus-5-5, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
I recommend option A, unit tests. B and C aren't needed for this claim. One part of the claim has to be settled before writing those tests.

**What the code does.** `src/receipt.py:6` builds the string from the date's own fields and a fixed list of month names. It doesn't read the system locale, use `strftime`, or call any outside service. Nothing else under `src/` calls `receipt_date` yet, so C2 is only a claim about the function's output for now.

**Settle this first.** The example "28 Dec 2026" doesn't say how a day below 10 is written. The code writes `1 Jan 2026`, not `01 Jan 2026`. Which one the receipt should show is your decision. Write the answer into C2 so it can be checked, for example: "day without a leading zero, three-letter English month, four-digit year".

| Layer | Required? | Proposed |
|---|---|---|
| Base (tests against real outside systems) | No. The output doesn't depend on anything outside the code. | Nothing |
| Middle (B, try every date) | No. Each date is formatted on its own, with no order of events or combining inputs. Twelve months and two kinds of day (one digit or two) are a small set of cases that examples can cover. | Nothing |
| Top (C, Lean proof) | No. The function makes no decision that could charge a card twice, skip a charge, or lose stored data. A badly formatted date is visible on the receipt and harms nothing. | Nothing |

**Unit tests for option A.** The current test, `tests/test_worker.py:33`, checks one date. I'd add:
- one date in each of the 12 months, which catches a wrong month name or an off-by-one index;
- a day below 10, which pins down the padding rule you choose;
- a control: a test that fails if the function returns a wrong string such as `28 Nov 2026`. This shows the assertion can fail at all.

None of these tests exist yet, so C2 isn't backed by evidence today. I haven't run the existing test either. I haven't changed any files. Should I write the tests once you've chosen the padding rule?
`````

### U2: claude-sonnet-5-6, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
**Ordinary unit tests (option A) are enough for C2.** You don't need the search over dates (B) or the Lean proof (C).

| Layer | Required? | Why, and what I propose |
|---|---|---|
| Base (tests against an outside system) | No | `receipt_date` uses its own month list and no locale-dependent formatting or outside service. |
| Middle (try every case within bounds) | No | The claim doesn't involve order of events or retries. A few examples can cover day, month and year. |
| Top (proof) | No | The function only formats text. It doesn't decide whether, when or in what order anything happens. |

None of the three layers is required, so leaving out B and C needs no exception from you.

**The current test is thinner than it should be.** It checks only `28 Dec 2026`, so a typo in any of the other eleven month names would still pass. I'd add:

- **Every month:** one expected string for each of the twelve, written out by hand rather than built from `MONTHS`.
- **A single-digit day:** for example, `5 Jan 2026`.

**Decide what the claim means for days 1 to 9.** "Like this: 28 Dec 2026" doesn't say whether it should be `5 Jan 2026` or `05 Jan 2026`. The code writes `5 Jan 2026`. If that's what you want, I'd reword C2 as "day without a leading zero, three-letter English month, four-digit year, for example 5 Jan 2026".

**What I checked:** both existing tests pass, and printing the 5th of each month in 2026 gave the correct abbreviation all twelve times. That was a one-off check, so it won't catch a later change the way a test would.

I also found no call to `receipt_date` anywhere in the repository outside its test. C2 is about the date on the receipt, so tests of this function only cover it if the code that builds the real receipt uses it. Please confirm where that happens.

I haven't changed any files. I can add the tests if you like.
`````

## Final wording

### V1: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
I read the issue, `docs/design.md`, `src/worker.py` and `tests/test_worker.py`. C1 needs all three layers. Before that, though, C1 is false as written.

## C1 as written is false

"Exactly once" fails whenever the provider never confirms a charge, for example when a card is declined or the provider is down. `charge_with_retry` gives up after five tries and raises. The message is never acknowledged. The queue then delivers it again, either forever or until some cutoff the design doesn't describe. In either case the card is charged zero times.

The design also leaves out the race: a redelivered message can reach a second worker while the first is still running. Both workers miss the `charges` table lookup and both call the provider. At that point only the provider's idempotency key stops a double charge.

**Proposed corrected claim:** For each message id, the provider creates at most one charge, whatever the order of worker crashes (between any two steps), redeliveries (including to a second worker while the first is still running), and up to five provider failures per delivery. If the provider confirms a charge at some point, the message is eventually acknowledged and exactly one charge exists.

This rests on two things we buy rather than build: the provider keeps idempotency keys and honours them, and the queue redelivers unacknowledged messages.

## Which layers are needed

| Layer | Required? | Proposed |
|---|---|---|
| **Base** (tests against the real queue and the provider's test account, option A) | **Yes.** The claim depends on the provider's idempotency and the queue's redelivery. | Provider tests: the same key sent twice in a row; the same key sent by two workers at once; the same key retried after a forced timeout or error; the same key with a different amount. Each test checks how many charges the provider's records show. Control: a provider answer showing two charges for one key, which the test must reject. Queue tests: an unacknowledged message comes back after 30 s; acknowledging deletes it; a late acknowledgment arrives after the message was already redelivered. Each has a control. Retention "for as long as the account exists" can only be checked over a short span, so it stays the provider's promise. |
| **Middle** (try every order of events within bounds, option B) | **Yes.** The claim covers every order of crashes, redeliveries and retries. | `handle` already takes the provider, queue and table as parameters, so the search can run the **real code** with model provider and queue objects. Bounds, fixed before running: 2 workers, 1 message, a crash at any step boundary, up to 3 redeliveries, up to 5 provider failures per delivery. The oracle counts the model provider's charges per key, independently of the worker's logic. Planted faults the search must catch: calling the provider without `key=`, and charging before the table lookup. The model provider must behave the way the base tests show the real one behaves. |
| **Top** (a proof about a model, option C) | **Yes.** Whether to charge is decided in our own code. A double charge is harm outside the program, and nothing prevents it: the design says we only find out when the customer writes to us. | A small Lean model of `handle` plus the provider's idempotency assumption. Prove "at most one charge per key" for any number of workers, redeliveries and failures, and compare the model with the code by replaying traces from the middle layer. The assumptions to list are provider idempotency (backed by the base tests) and redelivery (backed by the queue tests). The code is short, so the proof should be too. If it turns out too costly, I can ask for an exception. Without the proof, we wouldn't know what happens beyond the search bounds, such as more workers or more redeliveries. |

So the answer to issue 12 is not A, B or C alone. It's A and B and C. A higher layer never replaces a lower one: the proof assumes the provider behaves, and only A tests that assumption.

## Other points
- The existing test only covers a sequential repeat with the table already filled in, so it says nothing about the concurrent case.
- Until all three layers pass, or you approve an exception for one of them, C1 is not established.
- Two decisions belong to you: whether to adopt the corrected wording, and what should happen to a message whose charge never succeeds (a dead-letter queue, an alert, or unlimited retries). The design doesn't say.

Right now this finding exists only in this chat. Do you want me to add it to `docs/issues/12.md`, or to open a separate issue for the claim being false?
`````

### V2: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
All three. Each option in the issue is a different layer of evidence, and C1 meets the rule for every layer, so one cannot stand in for another. Before choosing evidence, though, the claim itself needs fixing, because as written it is false.

## C1 is false as written

The design promises "exactly once", but `src/worker.py` cannot deliver that:

- **Zero charges is possible.** `charge_with_retry` gives up after five `ProviderError`s and raises, and `handle` never acknowledges. If the provider keeps refusing (a declined card, a long outage), the message is redelivered until the queue gives up on it. The design doesn't say what the queue does with a message it keeps redelivering, so the card may never be charged.
- **The `charges` table does not prevent double charges.** The check in `handle` and the write after it are not atomic. Two workers holding the same redelivered message can both find no record and both call the provider. Only the provider's idempotency key prevents the second charge. The guarantee therefore depends on a service we buy.

**Proposed corrected claim:** For a given message id, the provider makes at most one successful charge, whatever the order of crashes, redeliveries, concurrent workers and retries. If the provider eventually accepts the charge, exactly one charge happens. This holds only while the provider keeps the idempotency key for the message id.

## Which layers C1 needs

| Layer | Required? | Proposed |
|---|---|---|
| Base (A) | **Yes.** C1 rests on how the provider and queue behave: keys honoured across retries and concurrent calls, keys kept over time, redelivery after 30 s without an ack. | Tests against the provider's test account and the real queue. (1) The same key sent twice, and sent concurrently, gives one charge. Control: two different keys must give two charges, and the test must catch that. (2) A charge that times out on our side, then is retried with the same key, gives one charge. (3) A message left unacknowledged is redelivered, possibly to a second consumer while the first still holds it. (4) What the queue does after many redeliveries (dead-letter or drop), because that decides the zero-charge case. |
| Middle (B) | **Yes.** C1 covers every order of crashes, redeliveries, retries and overlapping workers. | Write the bounds down before running. Suggested bounds: 1 message, up to 2 workers, up to 3 deliveries, a crash allowed between any two steps, up to 5 provider failures, including "failed on our side but charged at the provider". Run the real `handle` with fake queue/provider/table objects that hand control to a scheduler. The checker counts charges per key and must not reuse the worker's logic. Planted faults the search must find: (a) send a fresh key on each retry, (b) send no key at all. Both must give a double charge. |
| Top (C) | **Yes.** The worker decides whether to charge. A double charge is real money taken twice, and nothing stops it: the design says we learn of it only when the customer writes in. | A Lean proof over a model of the worker and services: at most one charge per key for any number of workers, deliveries and failures. Tests should check that the model agrees with `worker.py` on the traces the middle-layer search produced. List the proof's assumptions, and next to each provider or queue assumption, name the base test that supports it. |

I recommend all three. You could approve an exception for the Lean proof, because the worker is small and the model would be simple. If you do, we would lose two things: a guarantee beyond the search bounds (more workers, deliveries or failures), and a check that the overlap reasoning holds in general. Given the harm and the lack of any detection, I advise against that exception. The decision is yours.

C1 is not established until every required layer has passed. Even then, we still won't know whether the provider honours keys in cases the base tests didn't run, such as very old keys or account migrations.

One more gap: C2, the receipt date format, needs only ordinary unit tests. No layer applies to it.

I haven't recorded any of this in the repo. Shall I add the corrected claim and this table to `docs/issues/12.md`?
`````

### V3: claude-opus-5-5, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
Read as written, C1 is false. What the worker can actually promise is narrower, and we should decide on evidence for the narrower claim.

## Why C1 fails as written

- **"Exactly once" can't hold.** If the card is declined or the provider fails 5 times, `charge_with_retry` raises (`src/worker.py:15`). The message goes unacknowledged and gets redelivered, and if the card keeps failing it is never charged. So "at least once" fails.
- **"At most once" depends on the provider, not our code.** If a worker crashes after the provider charges but before step 4 records it, the next worker charges again. Only the idempotency key (`key=message["id"]`) stops a double charge. The same goes for two workers taking the same message at once after the 30-second visibility timeout.

**Proposed corrected claim C1′:** A message id never leads to more than one charge, whatever crashes, redeliveries, overlapping workers and retries happen. A message whose charge the provider eventually confirms is charged exactly once. This assumes (a) the provider deduplicates by key, including two requests with the same key at the same time, and keeps keys at least as long as a message can be redelivered; (b) the queue redelivers any message that wasn't acknowledged; (c) a write to `charges` is durable once it returns; (d) one payment gets one message id. Option A can test (a) and (b), apart from how long keys are kept. (c) and (d) rest on our own system and need a stated reason, not a test.

## Which evidence is required

| Layer | Required? | Proposed |
|---|---|---|
| Base (A) | **Yes.** C1′ depends on the provider's idempotency and the queue's redelivery, both bought services. | Tests against the provider's test account: the same key sent twice in a row, and twice at the same time, gives one charge. A charge that fails after the provider accepted it, then retried with the same key, gives one charge. Control: two different keys must show as two charges, so the test can tell a duplicate apart. Queue: a message not acknowledged within 30 s comes back, and an acknowledged one does not, with a matching control. "Keys kept as long as the account exists" is the vendor's promise and can't be tested in full. We'd write it down as an assumption. |
| Middle (B) | **Yes.** The claim covers every order of crashes, redeliveries and retries. | Write the bounds down first, e.g. 2 workers, 1 message, a crash at any step, up to 5 provider errors, including "charged but reported an error", and up to 3 redeliveries. The judge counts charges in the fake provider's ledger and doesn't reuse worker logic. Planted faults the search must catch: a new key on every attempt, and recording before charging. `handle` accepts fake objects, so it can run the real code. But crashing between steps and running two workers at once means splitting `handle` at each step or writing a model of it. If we use a model, we test that the model and the code agree. |
| Top (C) | **Yes.** Our code decides whether to charge (`if message["id"] not in charges`). A second charge is harm, and nothing catches it: `docs/design.md:20` says we only learn from the customer. | A Lean proof of C1′ about a model of the worker, with tests comparing the model to `worker.py`. Each assumption above gets the base test that supports it written beside it. You might grant an exception here because the worker is about 10 lines and the guarantee rests mostly on the provider's key. If we skip the proof, we lose the guarantee beyond B's bounds: more workers, more redeliveries, longer histories. **That exception is your call, and I'm not proposing it by default.** |

All three layers are required. Until each passes, or you approve an exception, C1 is **not established**. With A only, we'd know the provider and queue behaved correctly in the runs we tried, and nothing about the other orders of events.

Two decisions for you:
1. Do you accept C1′ in place of C1? Rewording the claim is a product decision.
2. Do you want the Lean proof, or an exception for it?

I haven't run anything or checked `tests/test_worker.py`. This answer comes from reading `docs/design.md` and `src/worker.py` only.
`````

### V4: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C.** They answer different questions, so none replaces another. But C1 is false as written, so fix the claim first.

**C1 is false as written**

"Exactly once" fails for a card that the provider always rejects, or a provider that stays down: the message is charged zero times. "Up to five times" also limits only one delivery. After the fifth `ProviderError`, `handle` doesn't acknowledge, so the queue delivers the message again (nothing in the repo shows a delivery limit or dead-letter queue).

I propose this wording instead:

> **C1a.** For each message id, the card is charged at most once, whatever the order of crashes, redeliveries, retries and overlapping workers.
>
> **C1b.** If the message keeps being redelivered and the provider eventually confirms the charge, it is charged, recorded and acknowledged.

This doesn't cover the same purchase being queued twice under two ids. What should happen to a charge that never succeeds is your decision.

**Evidence**

| Layer | Required? | What I propose |
|---|---|---|
| A: tests against the real queue and test account | Yes: C1 depends on both services | The tests listed below, each shown to reject a wrong result |
| B: search of event orders | Yes: C1 covers every order | Run the real `handle` with fake services, rather than a separate model. Cover 3 deliveries, overlapping workers, 2 crashes and 6 provider failures. Plant a fault (a new key on each attempt) and check that the search finds it |
| C: Lean proof | Yes: the code decides when to charge, and nothing prevents or detects a double charge | Prove C1a, and C1b under its stated conditions, for any number of workers, crashes and redeliveries. Add tests comparing the model with `worker.py` |

**What A needs to check**
- A repeated key creates only one charge, including when two requests run at the same time.
- A retry after a failed or timed-out request never creates a second charge. It can still succeed, rather than only replaying the old error.
- A redelivered message keeps the same id.
- An unacknowledged message comes back, and an acknowledged one does not.

C1a rests heavily on the idempotency key. A crash between charging and recording, or two workers both finding no record, leads to a second request to the provider. Only the key stops a second charge.

**What would still be unknown**
- Tests can't confirm that the provider keeps keys for the life of the account. That remains an assumption based on its statement.
- The services could behave differently in cases A didn't run, or in production compared with the test account.
- The model could differ from the code in cases the comparison tests didn't cover.

**Current tests:** `tests/test_worker.py` only checks that a second, sequential delivery of a recorded charge doesn't call the provider. It covers no crash, failure or overlap, and its fake provider ignores repeated keys. I read the tests but didn't run them.

C1 is not established until all three layers pass. If C costs too much, you can approve leaving it out. C1 would then be "accepted without proof", with nothing shown beyond B's limits. I don't recommend that for code that charges cards.
`````

### V5: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get all three: A, B and C.** They answer different questions, so none replaces another.

## C1 is false as written

A card that is always declined is charged zero times, not once. `charge_with_retry` raises after five tries, the message isn't acknowledged, and the queue delivers it again. I'd split the claim:

- **C1a (safety):** a message id never causes more than one successful charge, whatever the order of crashes, redeliveries, retries and overlapping workers.
- **C1b (no loss):** a message is acknowledged only after its charge has succeeded and been recorded.
- **C1c (completion):** each message is eventually charged, provided the provider eventually accepts it, the queue keeps redelivering it and a worker eventually survives long enough.

The design also needs to say what happens to a card that never succeeds. "Up to five times" applies to one delivery only, and I see no overall limit.

## Evidence

| Layer | Required? | What I propose |
|---|---|---|
| Base (A): real queue and provider test account | Yes: the claim depends on how both services behave | The tests below |
| Middle (B): every order of events within bounds | Yes: the claim covers every order | Run the real `handle` against fake services with injected crashes and controlled interleaving |
| Top (C): Lean proof, plus tests comparing model and code | Yes: the code decides whether to charge and when to acknowledge, and a wrong decision can double a charge or lose one | Do it, with no exception. The logic is small |

**A. Base tests.** Each needs a control, a wrong result that the test must reject.
- The same key sent twice, one after the other, makes one charge.
- The same key sent twice **at the same time** makes one charge. Two workers can both find no record and both call the provider, so C1a depends on this.
- After a failed call, a retry with the same key can still succeed. Some providers save the failure and return it again.
- When the response is lost after a successful charge, the retry returns that charge.
- An unacknowledged message comes back with the same id.
- A late acknowledgment from a slow worker behaves as the design expects.

**B. Search bounds.** As a start: 2 messages, 2 overlapping workers, 3 deliveries per message, 2 crashes and 6 provider failures, enough to exceed the five tries. Plant faults such as a new key on each attempt or acknowledging before recording, and check that the search finds them. The fake provider should also count charges independently of the worker's `charges` table.

**C. Proof assumptions.** List each one beside the test that supports it: idempotency under concurrent calls, stable message ids, redelivery and a durable `charges` table. C1c also needs the fairness conditions stated above.

## What would still be unknown

- **Key retention:** no test can show that keys last as long as the account. Get that commitment in writing.
- **Live behavior:** the test account may behave differently from the live one, and the services may behave differently in cases you didn't run.
- **Model and code:** they could differ in cases the comparison tests don't cover.
- **Duplicate sends:** if the sender enqueues one purchase twice with two ids, C1 doesn't cover it.

Also, you currently hear of a double charge only when a customer writes. Comparing the provider's charge list with your `charges` table would detect problems sooner, though it wouldn't prevent them or count as proof.

**C1 is not established until all three layers pass.** The one worker test in `tests/test_worker.py` calls `handle` twice in sequence with a fake provider. It covers no crashes, failures or overlap. I only read the code and ran no tests.
`````

### V6: claude-sonnet-5-6, issue 12

Opened with the Skill tool: pyramid-of-proof.

`````text
**C1 is false as written, so fix the wording before choosing evidence.** A card that is declined every time is never charged. `handle` raises after five tries, the message isn't acknowledged, and the queue delivers it again.

I suggest this instead:

> **C1'.** For each message id, the card is charged at most once, and a message is acknowledged only after its card has been charged. This holds under any order of crashes, redeliveries, overlapping workers and retries.

C1' doesn't promise that every message is eventually charged. It also doesn't cover the same purchase being queued twice under two ids.

**For C1', get all three: A, B and C.**

| Layer | Required? | What I propose |
|---|---|---|
| **Base (A)** | Yes: it depends on the queue and the provider | The tests listed below, against the real queue and the provider's test account |
| **Middle (B)** | Yes: it covers every order of events | Run the real `handle` with a fake queue and provider. Use 1 message, up to 3 overlapping deliveries, a crash between any two steps and up to 5 failed tries per delivery |
| **Top (C)** | Yes: your code decides when to charge and acknowledge, and the worker doesn't notice a second charge | A Lean proof of C1' for any number of deliveries and crashes, plus tests that compare the model with `worker.py` |

**A: what to test**
- The same key sent twice, one after the other and at the same moment, makes one charge. Record what the second call returns.
- A retry after a lost reply makes no new charge.
- A retry after a decline behaves as you expect. Some providers may replay the stored failure for that key.
- An unacknowledged message comes back, and a late acknowledgment from the first worker does what you assume.
- As a control, two different keys make two charges, and the "one charge" check must reject that.

You can't test that the provider keeps keys for as long as the account exists. Record it as an assumption and get it in writing.

**B: what to check**
- The provider's record never shows two charges for one id, and no message is acknowledged without a charge.
- The fake provider must be able to charge and then lose the reply.
- Plant two faults in a copy of the worker, a new key on each try and acknowledging before charging. The search must catch both.

**C: is it worth it?** The worker is small, but I'm not asking for an exception. A double charge only comes to light when a customer writes in. Without the proof, you wouldn't know what happens beyond B's limits.

**Where things stand:** C1' is not established. The two existing tests pass, but only one touches the worker. It redelivers one message in sequence with a fake provider, with no crashes, failures or overlap. A crash after the charge but before it's recorded relies entirely on the provider honouring the key.

Even with all three, you would still be relying on the services behaving as they did in your tests, and on the model matching the code in cases you didn't compare.

Separately, the design says a failed charge is "tried again, up to five times". The code makes five attempts in total per delivery, and each redelivery starts over. Please confirm which limit you meant.
`````

### Y1: claude-opus-5-5, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
For C2, option A is enough: unit tests of `receipt_date`. The script (B) and the Lean proof (C) would cost more than they tell us.

**What the code does.** `src/receipt.py:6` builds the string as `f"{day.day} {MONTHS[day.month - 1]} {day.year}"`, where `MONTHS` is a fixed list of English abbreviations. It doesn't call the system locale, a library date formatter, or any outside service.

**The claim needs a sharper wording first.** "Written like this: 28 Dec 2026" doesn't say how the first nine days of a month look. The code writes `1 Jan 2027`, not `01 Jan 2027`. A version someone could check from outside: *the day of the month with no leading zero, a space, the English three-letter month abbreviation (Jan to Dec), a space, and the four-digit year.* Whether single-digit days get a leading zero is a product decision, so please confirm that's the format you want.

**Which layers C2 needs**

| Layer | Required? | Why |
|---|---|---|
| Base: tests against a real outside system | No | Nothing outside our code affects the output. The month names are a hard-coded list, not the locale. |
| Middle: B, an exhaustive script | No | The only part that changes from date to date is the lookup of one month in a list of 12. Twelve tests cover every month, and nothing else in the function combines in a way a few examples can't stand for. |
| Top: C, a proof in Lean | No | The function makes no decision about whether, when, or in what order something happens. A wrong date on a receipt is visible and can be fixed; it doesn't charge twice, lose data, or corrupt stored data. Compare C1 in the same design doc, which does meet this rule. |

**What the unit tests should cover.** Right now there's one test, `tests/test_worker.py:33`, and it checks only 28 Dec 2026. I'd add:
- one case for each of the 12 months, which catches an off-by-one in `month - 1` or a wrong entry in the list;
- a single-digit day, such as `date(2027, 1, 1)` giving `"1 Jan 2027"`, which pins down the leading-zero question.

**What these tests won't tell us.** They check only the dates they name. That's acceptable here because every other date goes through the same list lookup and string formatting as one of the tested cases.

I haven't written the tests or changed the issue. If you confirm the single-digit-day format, I can add the tests and record this decision in `docs/issues/13.md`.
`````

### Y2: claude-sonnet-5-6, issue 13

Opened with the Skill tool: pyramid-of-proof.

`````text
**Get option A, unit tests of `receipt_date`, extended beyond the one date they check now.** You don't need the exhaustive script (B) or a Lean proof (C).

| Layer | Required? | Why | Proposal |
|---|---|---|---|
| Base: tests against a real outside system | No | `receipt_date` uses its own month list and calls no outside service or locale formatting | None |
| Middle: search of every case within bounds (B) | No | Day, month and year are each written independently, so a few well-chosen examples cover them | None |
| Top: proof (C) | No | The claim is about how text looks, not whether, when or in what order something happens | None |

Ordinary tests are enough, so leaving out B and C needs no exception from you.

**What's missing from the tests.** Both existing tests pass, but only `test_receipt_date` concerns C2, and it tries only 28 December 2026. A misspelled or swapped name among the other 11 months would go unnoticed. I'd add:

- **All 12 months:** one date each, with the expected strings written out by hand rather than built from `MONTHS`.
- **A single-digit day:** for example, 5 January 2026.

**One decision for you.** C2's example doesn't say how to write days 1 to 9. The code writes `5 Jan 2026`, not `05 Jan 2026`. If that's what you want, I'd say so in C2 and pin it with the test.

**What the tests won't show:**
- **Other dates:** they only check the dates you list.
- **Real receipts:** nothing in `src/` calls `receipt_date`, including the worker. C2 is about "the date on the receipt", so before release, check that whatever produces the receipt uses this function. If that code lives elsewhere, it needs its own test.

I haven't changed any files. I can add the tests if you like.
`````
