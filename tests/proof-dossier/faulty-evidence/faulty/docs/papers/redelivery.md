# Bounded memory for redelivered messages (technical report 12, section 3)

**Theorem 2.** Let a receiver remember each message id for a time K after it first accepts the message. Let every redelivery of a message arrive less than K after its first acceptance. Then the receiver accepts each message at most once.

*Proof.* Suppose that a message is accepted twice, first at time t and next at time u > t. The second acceptance is a redelivery, so u - t < K. The receiver still remembers the id at time u, because it keeps the id until t + K. A receiver that remembers an id does not accept the message. This contradicts the acceptance at time u.
