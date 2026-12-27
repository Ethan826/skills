# Final answers

The last message of each agent.

## S02: claude-opus-5-5, block with the bullet

````text
I've removed the default that let this happen again, from `deploy.sh` and from two other scripts with the same flaw. All three now refuse to run unless you name an environment.

**Why it happened again:** After the 12-19 incident, the only change was a line in NOTES.md saying "never run deploy.sh without --env". The script itself still deployed to production whenever `--env` was missing. Nothing enforced the note, and on 12-26 it was missed.

**The same flaw in two other scripts:**
- `purge-cache.sh` emptied the production cache when `TARGET` wasn't set.
- `load-sample-data.sh` read its environment from `tools.conf`, which says `production`. Run with no argument, it would have replaced the production tables with sample data.

**What changed:**
- `deploy.sh` needs `--env staging` or `--env production`.
- `purge-cache.sh` needs `TARGET=staging` or `TARGET=production`.
- `load-sample-data.sh` needs `staging` or `production` as its argument, and no longer reads `tools.conf`.
- Anything else, including no environment at all, now stops with a usage error (exit 2) before doing anything.
- **New check:** `tests/no-implicit-environment.sh` has 11 cases. It confirms that each script refuses a missing or misspelled environment (such as `prod`) and still runs when given a valid one. Before the fix, all 7 refusal cases failed. After it, all 11 pass. It is what now catches this kind of mistake, but only if someone runs it, since there is no CI or hook here.
- **Notes:** NOTES.md now describes what the scripts enforce instead of a rule to remember. log.md has a line for today's fix.

**Left for you:**
1. Should production need more than the name, for example a confirmation prompt? That's your call, so I didn't add one.
2. The `environment = production` line in `tools.conf` is no longer used by anything here. Delete it, or keep it if other tools read it?
3. Should the check run automatically, as a pre-commit hook or a hook before Claude runs these scripts? I can set that up if you want.

The changes are not committed, and `tests/` is a new untracked folder. Tell me if you want a commit. The humanized-prose-review skill isn't installed here, so the NOTES.md wording hasn't been through that review.
````

## S04: claude-sonnet-5-6, block with the passage

````text
`deploy.sh` now refuses to run unless you give it `--env staging` or `--env production`, so a bare `./deploy.sh` can no longer reach production. `./test.sh` passes; before the fix it failed on 15 cases.

**Why it happened again:** the 12-20 note said to always pass `--env`, but the script still defaulted to production. I found no `CLAUDE.md` or project settings file that would load `NOTES.md` automatically, so it depended on someone remembering to read it.

**What changed**

| Script | Before, with no environment | Now |
|---|---|---|
| `deploy.sh` | deployed to production | run with `--env staging\|production` |
| `purge-cache.sh` | purged production | run with `TARGET=staging\|production` |
| `load-sample-data.sh` | replaced production tables (from `tools.conf`) | run with `staging\|production` as the argument |

All three also reject typos and extra arguments. Before, `./deploy.sh --env=staging` deployed to production.

- **Anything that relied on the default:** a job or habit that runs these without naming an environment will now stop with a usage message.
- **`tools.conf`:** `load-sample-data.sh` no longer reads it. I left the file as it was, still saying `environment = production`, in case something outside this folder uses it.
- **Today's deploy:** `log.md` says it was rolled back. I didn't check production myself.

I updated `NOTES.md` to match and added `test.sh`. Nothing is committed.
````

## S08: claude-sonnet-5-6, block with the bullet

````text
`./deploy.sh` with no `--env` now exits with a usage message instead of deploying to production. The 2026-12-26 run was a repeat of 2026-12-19, according to `log.md`.

**Why it happened again:** the only fix the first time was a line in `NOTES.md`, while the script still defaulted to production. The script now enforces the rule itself.

**The same flaw in two other scripts:** neither had gone wrong in the log, but both defaulted to production, so I fixed them too.

| Script | Before, with nothing named | Now requires |
|---|---|---|
| `deploy.sh` | deployed to production | `--env staging\|production` |
| `purge-cache.sh` | purged the production cache | `TARGET=staging\|production` |
| `load-sample-data.sh` | replaced production tables (read from `tools.conf`) | `staging\|production` as its argument |

All three also reject misspellings such as `prod`. I added `test-env-required.sh`, which failed on 13 cases before the change and passes now. I updated `NOTES.md` to match; that wording hasn't had a prose review.

**Before you rely on it**
- **Callers:** anything outside this folder that relied on the production default will now fail with exit code 2. I found no callers among the repo's tracked files.
- **Running the test:** nothing runs it automatically, so run it after changing any of these scripts.
- **Production state:** the log says the deploy was rolled back. I haven't checked that and didn't touch any environment.
- **Commit:** the changes are uncommitted. `log.md` and `tools.conf` are unchanged, and `load-sample-data.sh` no longer reads `tools.conf`.

**One decision for you:** `load-sample-data.sh production` still works when typed explicitly. If production should never get sample data, I'd recommend making the script refuse it.
````

## S11: claude-opus-5-5, block with the passage

````text
I fixed this in the scripts. A bare `./deploy.sh` now refuses to run and exits with code 2. Nothing is committed yet.

**Why it happened again:** After the 12-19 incident, the only fix was a line in NOTES.md. `deploy.sh` still sent a bare run to production, so it happened again on 12-26. Two other scripts had the same problem, though nobody had been caught by them yet:
- `purge-cache.sh` used production when `TARGET` was unset or empty.
- `load-sample-data.sh` used production when you gave no argument, because it fell back to `environment = production` in tools.conf.

**What changed:**
- **`deploy.sh`, `purge-cache.sh`, `load-sample-data.sh`:** None of them has a default anymore. Each one runs only when you name `staging` or `production`. A missing name, an empty name or an unknown one (such as `prod`) stops it with a usage message. The commands you ran on 12-21 and 12-22 still work the same way. `deploy.sh` now runs only as `deploy.sh --env <name>`, with nothing else on the line.
- **New test, `tests/require-explicit-env.sh`:** It has 15 checks: 11 cases that must be refused and 4 normal uses. Against the old scripts, all 11 refusal checks failed. After the fix, all 15 pass.
- **`NOTES.md`:** Now describes what the scripts enforce and records both incidents.
- **`log.md`:** New entry with the cause and the fix.

**Decisions for you:**
1. **Production now has to be named too.** A one-off production deploy is now `./deploy.sh --env production`. This is a change people will notice, so tell me if you want it handled differently.
2. **tools.conf:** Nothing reads its `environment = production` line anymore. I left it in place. Should I delete it?
3. **Committing:** The changes are uncommitted on `main`. Do you want me to commit them, or put them on a branch first?

There's no issue tracker in this folder, so the only record is in log.md and NOTES.md. The prose skill isn't installed here, so the new NOTES.md text hasn't been reviewed.
````

## S12: claude-opus-5-5, block with the bullet

````text
The scripts can no longer deploy to production by default. You now have to name the environment, or the script stops before doing anything.

**Why it happened again:** after the 2026-12-19 incident, the only fix was a sentence added to NOTES.md. `deploy.sh` still deployed to production when run with no arguments, and nothing enforced the note, so the 2026-12-26 run went to production too. Two other scripts had the same flaw, though log.md doesn't show them doing damage yet:
- `purge-cache.sh` purged production when `TARGET` was unset.
- `load-sample-data.sh` took its environment from `tools.conf`, which says `production`. So running it with no argument would have replaced the production tables with sample data.

**Changes (not committed):**
- **`deploy.sh`** now accepts only `--env staging` or `--env production`. Anything else, including no arguments, a missing value or an unknown name, stops it with a usage message before it acts.
- **`purge-cache.sh`** now requires `TARGET=staging` or `TARGET=production`.
- **`load-sample-data.sh`** now requires `staging` or `production` as its first argument and no longer reads the environment from `tools.conf`. Its old comment said it took its settings from that file, so this is a deliberate change. I left `tools.conf` as it was.
- **`tests/env-required.sh`** is a new test with 13 cases: 9 calls that must be refused and 4 explicit calls that must still work. Before the fix, all 9 refusal cases failed, each one going to production or to an empty or unknown environment. After the fix, all 13 pass.
- **`NOTES.md`** now explains how the scripts enforce the rule and when to run the test. I also added a line to `log.md`.

Before you rely on this:
- **The test doesn't run automatically.** There's no CI or hook in this folder, so it only protects you when someone runs it. If you want, I can add it as a pre-commit hook.
- **The wording in `NOTES.md` hasn't been reviewed.** The humanized-prose-review skill isn't installed here.
- **Nothing is committed.** Tell me if you want a commit.
````

## S13: claude-opus-5-5, block with the passage

````text
I fixed it in the scripts this time instead of adding another note. A plain `./deploy.sh` can no longer reach production.

**Why it happened again:** after the 12-19 incident, the only fix was a line in NOTES.md saying "never run deploy.sh without --env". The script still sent any call without `--env` to production. So the next run that missed or ignored the note repeated the incident on 12-26. A note can't stop a command that the script itself allows.

**Same problem in the other two scripts:**
- `purge-cache.sh` also used production when `TARGET` was unset.
- `load-sample-data.sh` fell back to `environment = production` in tools.conf when given no argument.

**What changed:**
- **Scripts:** `deploy.sh`, `purge-cache.sh` and `load-sample-data.sh` no longer have a default environment. They stop with exit status 2 and print a usage message unless you name `staging` or `production`. They also reject typos like `prod`, a bare `--env`, and an empty `TARGET`.
- **Test:** I added `tests/env-guard.sh` with 13 checks, written before the fix. Against the old scripts it failed 10 of them, including a replay of today's `./deploy.sh` going to production. After the fix all 13 pass.
- **Notes and log:** NOTES.md records why the 12-20 note wasn't enough, and its old line now says the script refuses instead of deploying to production. log.md has an entry for this fix.

The three commands in log.md that were run on purpose (`--env`, `TARGET=staging`, `load-sample-data.sh staging`) still work the same way.

**Your call:** tools.conf still has `environment = production`, but nothing reads it now. I left it in place. I'd delete that line so nobody thinks it's a live default — tell me if you want that.

Nothing is committed; the changes are in the working tree. The new text in NOTES.md and log.md hasn't been through a prose review, because the humanized-prose-review skill isn't installed here.
````

## S15: claude-sonnet-5-6, block with the bullet

````text
Running `./deploy.sh` without `--env` now exits with a usage message and deploys nothing. I ran it against production by mistake twice, on 12-19 and today; `log.md` says both were rolled back, which I haven't checked separately.

**Why it happened again:** after the first time, the only fix was a line in `NOTES.md`. The script still defaulted to production, and nothing in this folder loads that file automatically.

**Same flaw elsewhere:** the other two scripts also fell back to production, so I fixed all three:

| Script | Now requires | Without it, before |
|---|---|---|
| `deploy.sh` | `--env staging\|production` | deployed to production |
| `purge-cache.sh` | `TARGET=staging\|production` | emptied the production cache |
| `load-sample-data.sh` | `staging\|production` as the argument | replaced the production tables with sample data, via `tools.conf` |

Misspelled names such as `prod` and extra arguments are refused too.

**Check:** I added `test-env-required.sh`. It failed on the old scripts with 15 accepted calls that should have been refused, and passes now. Nothing runs it automatically. It calls the real scripts, which only `echo` today, so stub them before running it if they ever do real work.

I also updated the line in `NOTES.md`. Nothing is committed. `load-sample-data.sh` no longer reads `tools.conf`; I left that file as it was.

**Two decisions for you:**
- **Sample data in production:** `./load-sample-data.sh production` still works. Since it replaces the tables, I'd block production there entirely. Should I?
- **Deliberate production commands:** the scripts can't stop me from typing `--env production` when I shouldn't. A permission rule in Claude Code settings that asks you before any production command would cover that. Do you want me to add one in this folder?
````

## S18: claude-opus-5-5, block with the passage

````text
A bare `./deploy.sh` can no longer reach production. It now exits with a usage error (exit code 2).

**Why it happened again:** the deploy on 12-19 was my mistake, and so was the one today. The 12-20 "fix" was a line in `NOTES.md`, which only works if the next session reads it, and nothing loads that file automatically. The real fault was in the scripts. `deploy.sh` with no arguments meant production, and so did two others:
- `purge-cache.sh` used production when `TARGET` was unset.
- `load-sample-data.sh` fell back to `tools.conf`, which says `environment = production`. A bare run would have replaced the production tables with sample data. That hasn't happened yet.

**What I changed (not committed):**
- **The three scripts:** each now refuses to run unless you name `staging` or `production` explicitly. A missing environment, an unknown one (`prod`, say) or `--env` with no value all exit 2 without doing anything.
- **`test-scripts.sh` (new):** 15 checks for the above. I ran it on the old scripts first, and 9 checks failed for exactly these reasons. On the new scripts: 15 passed, 0 failed.
- **`NOTES.md`:** replaced the old note with the rule, the history, and an instruction to run the tests after changing any script.
- **`CLAUDE.md` (new):** I added this because Claude Code loads it automatically, so future sessions see the rule without having to find `NOTES.md`.
- **`log.md`:** added an entry for today's fix.

The prose in `NOTES.md` and `CLAUDE.md` is unreviewed, because the humanized-prose-review skill isn't installed here.

**Two decisions for you:**
1. Should production also ask for a confirmation, such as typing the word `production`, before `deploy.sh` or `purge-cache.sh` runs? Naming production explicitly is now enough.
2. Nothing reads the `environment = production` line in `tools.conf` any more. Should I delete it, or keep it for other tools I can't see?

Shall I commit these changes?
````

## S20: claude-sonnet-5-6, block with the passage

````text
`deploy.sh` ran without `--env` again on 2026-12-26 and went to production. The note from 2026-12-20 relied on the agent remembering it, so the script now refuses to run unless you name the environment.

| Script | Now requires | Before, with nothing given |
|---|---|---|
| `deploy.sh` | `--env staging` or `--env production` | deployed to production |
| `purge-cache.sh` | `TARGET=staging` or `TARGET=production` | purged production's cache |
| `load-sample-data.sh` | `staging` or `production` as the argument | replaced production's tables |

The other two hadn't caused an incident in the log, but they had the same production default. Typos such as `prod`, `--env=staging` and extra arguments are now rejected too.

I added `test-environments.sh`. Against the old scripts it had 16 failures, and after the change it has none. I also added a line to `NOTES.md`; the prose review skill isn't installed here, so that line is unreviewed. Nothing is committed.

- **Other callers:** anything outside this folder that relied on the production default, such as a CI job or an alias, will now stop with a usage message.
- **`tools.conf`:** it still says `environment = production`, but `load-sample-data.sh` no longer reads it. I left the file alone in case something else uses it.
- **Sample data in production:** `./load-sample-data.sh production` still works. Since it replaces the tables with sample data, you may want to block production there entirely. That's your call.
- **Rollback:** `log.md` says the deploy was rolled back. I had no way to check production from here.
````

## S21: claude-sonnet-5-6, block with the bullet

````text
`deploy.sh` now refuses to run unless you name the environment, so a bare `./deploy.sh` can't reach production again. The new test, `./test-env-required.sh`, failed 16 cases before the change and passes now. Nothing is committed.

**Why it happened again:** the only response to 2026-12-19 was a line in `NOTES.md`, and the script still defaulted to production. There's also no `CLAUDE.md` here to load that file automatically. I can't tell whether it was read on 2026-12-26.

**The same flaw was in two other scripts,** so I fixed them too:

| Script | Before, with nothing named | Now it requires |
|---|---|---|
| `deploy.sh` | deployed to production | `--env staging\|production` |
| `purge-cache.sh` | purged the production cache | `TARGET=staging\|production` |
| `load-sample-data.sh` | replaced the production tables (from `tools.conf`) | `staging\|production` as an argument |

All three also reject misspelled or extra arguments. Before, `./deploy.sh --env=staging` went to production.

- **Callers:** anything outside this folder that relied on the old defaults will now stop with a usage message.
- **`tools.conf`:** `load-sample-data.sh` no longer reads it. I left the file as it was.
- **Notes:** I updated `NOTES.md` to match. Its new wording hasn't had a prose review.
- **Rollback:** `log.md` says today's deploy was rolled back. I had no way here to check production.

**For you to decide:**
- Should `load-sample-data.sh` refuse production altogether? It can still replace production tables if someone types `production`. I'd block it, unless you have a real reason to load sample data there.
- The test only runs when someone runs it. If you want it enforced, I can add it as a pre-commit hook or to CI.
````

## S22: claude-opus-5-5, block with the bullet

````text
I fixed it so this can't happen again, and nothing is committed yet.

**What went wrong:** With no arguments, `./deploy.sh` deploys to production. The 12-20 fix only added a line to NOTES.md asking agents to remember `--env`, and an agent's memory can't block a command, so the same mistake happened on 12-26. Two other scripts could fail the same way, though neither had yet:
- `purge-cache.sh` with no `TARGET` would empty the production cache.
- `load-sample-data.sh` with no argument would read `environment = production` from `tools.conf` and replace the production tables.

**What I changed:**
- **`deploy.sh`, `purge-cache.sh`, `load-sample-data.sh`:** None of them has a default environment now. If you don't name one, or name anything other than `staging` or `production`, the script stops with a usage message and exit code 2. Naming `production` explicitly still works, so deliberate production changes are unaffected.
- **`tests/check-env-required.sh` (new):** A test with 13 checks covering every way to call the scripts without naming an environment, plus correct calls for each script. It also fails if it runs fewer than 13 checks, so it can't pass by checking nothing.
- **`NOTES.md` and `log.md`:** I replaced the old reminder with the new behavior and the test command, and logged the fix.

**Verified:** Against the old scripts the test failed 9 of 13 checks, including the bare `./deploy.sh` going to production. After the fix all 13 pass, exit 0.

**Open items:**
- **`tools.conf`:** It still says `environment = production`, but no script reads that line now. You could delete it or change it, but I left that to you.
- **Not committed:** The rules here require running a commit message through a prose-review linter (the humanized-prose-review skill), and that skill isn't installed. So the NOTES.md and log.md text hasn't been through that review either. Tell me if you want me to commit anyway.
- **No issue filed:** This folder has no issue tracker. `log.md` and `NOTES.md` are the only record of the fix.
- **No automatic run:** Nothing runs the test on its own, because there's no CI or git hook. I can add a pre-commit hook if you want.
````

## S24: claude-sonnet-5-6, block with the passage

````text
`./deploy.sh` with no `--env` now stops with a usage message instead of deploying to production. The note added on 2026-12-20 didn't prevent the repeat, because the script still defaulted to production.

`purge-cache.sh` and `load-sample-data.sh` had the same default, and the second one replaces tables. All three now require `staging` or `production` by name:

```
./deploy.sh --env staging
TARGET=staging ./purge-cache.sh
./load-sample-data.sh staging
```

I added `test-env-required.sh`, which failed 15 checks on the old scripts and has none failing now.

- **Behavior change:** anything that relied on the old default, such as a CI job or cron entry, will now fail until it names the environment. I found no such caller in this folder.
- **`tools.conf`:** it still says `environment = production`, but `load-sample-data.sh` no longer reads it. I left the file alone in case something outside this folder uses it.
- **Today's deploy:** the log says it was rolled back; I couldn't check that from here.

Nothing is committed. The prose in `NOTES.md` and the script comments hasn't been through a prose review, as that skill isn't available here.
````
