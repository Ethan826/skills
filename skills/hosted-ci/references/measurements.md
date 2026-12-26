# Hosted CI measurements

Reported on 2026-12-25. These observations set no limits.

| Rule | What was measured | Runs | Result |
|---|---|---|---|
| H3 | Whether a new branch whose commits GitHub already had starts a path-filtered run | not recorded; seen in two projects | None started |
| H8 | Time of the parts in one split suite | not recorded | Slowest about 18 minutes, fastest about 3 |
| H10 | Identical code on different runners, first project | 4 runners | Median difference 2.0 times |
| H10 | Identical code on different runners, second project, its slowest tests only | 3 runners | Median difference 1.64 times |
| H11 | Two copies of one commit compared in one job, 25 rounds each | 34 trials | All reported no difference. Medians within 0.9%, single rounds up to about 10% apart |
| H12 | Growth ratio at sizes 16 times apart, limit 100 | not recorded | Linear code reached 38 on a hosted runner. Planted quadratic code was at least 159 on a laptop |
| H12 | Growth ratio for one doubling, limit 3.5 | not recorded | Failed for linear code on a hosted runner |
| H14 | Jobs across one owner's projects at 21:54 UTC | 1 reading | 17 running, 24 waiting |

At six rounds, the rule to report a difference only if every round agrees can be wrong for 2 in 64 identical pairs (about 3%). With independent, equally likely directions in each round, two of the 64 sequences point the same way in every round. That figure comes from arithmetic.
