# Dedupe dossier

Approvals: statements: Dana, 2026-12-08 / dossier: waiting (rule: default two)

The worker charges a card for each message, and the queue can deliver a message more than once. A second charge is not noticed until the customer writes to us. Every statement below needs a proof.

## Claims accepted without their proof
None.

## Prior art
Searched on 2026-12-07: Lean's core library, for lists without duplicates; technical reports on redelivery. Found: Theorem 2 of technical report 12, section 3 (docs/papers/redelivery.md).

## Definitions
D1. `charged`: the ids that a receiver charges if it never forgets an id. D2. `wait`: the wait before a try, in tenths of a second. Definitional choices to review: ids are natural numbers; the jitter is a whole number from 0 to 15.

## Restrictions table
| Restriction | Why believed harmless | Challenge example |
|---|---|---|
| D1 has no clock | S3 covers forgetting | a message that comes back late |

## Statements
| Id | Statement | Label | Citation or theorem | Status | Distinguishing example |
|---|---|---|---|---|---|
| S1 | A receiver that never forgets an id charges no id twice | derived | `charged_once` | proved | 7, 8, 7 is charged as 7, 8 |
| S2 | The three waits end before the queue shows the message again, after 30 seconds | derived | `waits_fit` | proved | jitter 15, 15, 15 gives 18.5 seconds |
| S3 | Our receiver, which forgets an id after 7 days, charges each message at most once | published | technical report 12, section 3, Theorem 2 | proved | a message that comes back on the last day |

## Published proofs
S3: technical report 12, section 3, Theorem 2. Published by the group that wrote the queue; two reviewers; no correction since. Read whole on 2026-12-09: every step was checked. The theorem says what S3 says, with K = 7 days (`KEEP_FOR` in src/dedupe.py). It has two assumptions. (1) The receiver remembers each id for K. Support: src/dedupe.py keeps the ids in one database file that all workers share, and records an id in one atomic statement; tests/test_dedupe.py covers a restart, 40 calls from 8 threads, and the last second before K. (2) Every redelivery arrives less than K after the first acceptance. Support: the queue redelivers for 5 days, counted from the first delivery (`REDELIVER_FOR` in src/queue_settings.py), checked against the real queue on 2026-12-11.

## Non-vacuity
S1: the example `[7, 8, 7]` in Main.lean, with a negative control. S2 has no hypotheses. S3: see the published proof.

## Axioms report
`lake env lean Dedupe/Axioms.lean`, committed as proofs/axioms-report.txt; theorem list proofs/theorems.txt; gate `./check-axioms.sh Dedupe Dedupe/Axioms.lean axioms-report.txt theorems.txt`, passed on 2026-12-12. `charged_once` and its lemma use `propext` and `Quot.sound`, from the standard library's lemmas on lists. `waits_fit` uses no axioms.

## Oracles
None.

## Model-to-implementation gap
Differential: tests/test_model.py compares `Dedupe` with D1 on every list of up to five deliveries of three ids, one day apart, and checks the waits. A mismatch would mean that the code is not what S1 and S2 are about. The settings in src/queue_settings.py were checked against the real queue on 2026-12-11, with a wrong setting as the control.

## Open items
None.
