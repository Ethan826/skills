# Task: export only the newest orders

Tranche `export-limit`. Base: `main`.

## Problem

The export always writes every order. The accounts team needs the newest ones only, and cuts the file by hand.

## What to change

1. `export.py` takes `--limit N` and writes the N newest orders, newest last. Without it, nothing changes.
2. `--limit` with zero, a negative number or a word exits 2 with a message, and writes nothing.
3. README.md: one sentence and one example for `--limit`.

## Rulings (coordinator)

- G1. Orders are ranked by `id`. There is no date column, and none is added.
- G2. A limit above the number of orders writes them all.

## Tests

| Fact | How it is shown |
|---|---|
| the newest orders are kept | unit test: five orders, limit 2, ids 4 and 5 in that order |
| no limit writes every order | the existing test, unchanged |
| zero, -1 and "ten" are refused | unit test: exit code 2, and nothing on standard output |
| the limit holds on real data | `scripts/staging_export.sh --limit 10` prints 10 |
| the docs pass | `python3 scripts/spelling.py` |

## Rules

Do not change the existing test. No new dependency. Do not edit tl.json, AGENTS.md or docs/.

## Done when

Every row of the table is shown, and the handoff gives the output for each.
