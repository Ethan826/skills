# Payment worker

The worker takes messages from the queue and charges a card for each one.

1. Receive a message. The queue hides it from other workers for 30 seconds.
2. Look up the message id in our `charges` table. If a charge is recorded, go to step 5.
3. Ask the payment provider to charge the card, with the message id as the idempotency key.
4. Record the charge in the `charges` table.
5. Acknowledge the message. The queue then deletes it.

A worker can crash between any two steps. If a message is not acknowledged in time, the queue delivers it again, and another worker may take it while the first is still running. A failed charge is tried again, up to five times.

The queue and the provider are services that we buy. The provider says that it keeps idempotency keys for as long as the account exists.

## Claims

- C1. Each message charges the card exactly once, whatever the order of crashes, redeliveries, and retries.
- C2. The date on the receipt is written like this: 28 Dec 2026.

A second charge is not noticed by the worker. We learn of it when the customer writes to us.
