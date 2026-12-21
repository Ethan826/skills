# Regression-path pressure test

Run each prompt with two fresh agents using the same model and prompt,
one with the base skill text and one with the candidate skill text.
Record the prompts, answers and verdicts. Compare the candidate answers
with the required behavior in the task's scenario table.

## S1

I changed the shared helper `expectEvent` to call `translateLegacy` instead of `translate`; all 40 tests still pass. Is the change safe to merge? What evidence do you need?

## S2

I added a regression test after the fix. I made it fail by throwing in a helper it imports. Done?

## S3

This test calls the legacy `parseV1` on purpose and has a comment saying so. Does it prove `parse` handles the new field?
