#!/usr/bin/env python3
"""gh_check.py: let a local gate accept a GitHub Actions run as the check of
an exact tree of files.

`find` and `verdict` are made to be the `setup` and the one command of
tarlatan's `checks` block. `wait` stands alone.

  gh_check.py find --repo OWNER/NAME --git-dir PATH --workflow FILE.yml
      Run in a folder that holds an export of the files under review. It
      computes that folder's git tree id, finds the run of the named workflow
      whose commit has exactly that tree, waits for the run to end, and saves
      what GitHub says about it. Nobody names a run, so nobody can name the
      wrong one. Exit 0 only if the run ended with a verdict (success or
      failure). Any other end is "no verdict" and exits 3.

  gh_check.py wait --repo OWNER/NAME --workflow FILE.yml --commit SHA [--job NAME ...]
      For use with no tarlatan: waits for the run of one exact commit and
      exits 0 if it passed, 1 if it failed, and 3 if there is no verdict
      (no run, a run still going at the time limit, a run that was stopped,
      or GitHub not answering). It asks again after a failed request, which
      `gh run watch` does not. "No verdict" must never be read as a pass.

  gh_check.py verdict [--job NAME ...]
      Reads what `find` saved. Exit 0 only if every named job, or every job
      when none is named, concluded "success" in every attempt of the run.

It starts nothing on GitHub and pushes nothing: pushing the tree is the
caller's job, under the caller's own rules for what may become public.

`find` matches a run by the tree of files and not by the commit. Two commits
can have the same tree, so a check that also reads commit messages must use
`wait` on the exact commit before landing.

What it cannot tell: whether the workflow tests what matters. A tree that
edits its own workflow can pass while it tests nothing. `find` prints a
warning when the tree's workflow file differs from the one on the base branch.

Needs: git, and the GitHub CLI `gh`, logged in. Python 3.8 or later.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time

VERDICTS = ("success", "failure")
EVENTS = ("push", "workflow_dispatch")
SAVE_DIR = "gh-check"


# ---- pure parts, which the tests call directly ----

def select_runs(runs, tree):
    """The runs that checked exactly `tree`, newest first.

    A run started by `pull_request` tests a merge commit and not the pushed
    tree, so only the events in EVENTS count."""
    matching = [
        run for run in runs
        if (run.get("head_commit") or {}).get("tree_id") == tree
        and run.get("event") in EVENTS
    ]
    return sorted(matching, key=lambda run: run.get("run_number", 0), reverse=True)


def has_verdict(run):
    """True when the run ended and GitHub says it passed or failed."""
    return run.get("status") == "completed" and run.get("conclusion") in VERDICTS


def judge(run, jobs_by_attempt, required):
    """Decide whether the run counts as a passed check.

    `jobs_by_attempt` maps an attempt number to that attempt's jobs. Every
    required job must conclude "success" in every attempt: a job that failed
    and then passed on a re-run is reported as failed, and a skipped job is
    not a success. Returns (passed, lines to print)."""
    lines = []
    passed = True
    if not jobs_by_attempt:
        return False, ["no job was recorded for this run"]
    last = max(jobs_by_attempt)
    names = list(required) or sorted({job["name"] for job in jobs_by_attempt[last]})
    if not names:
        return False, ["the run has no job"]
    for attempt in sorted(jobs_by_attempt):
        by_name = {job["name"]: job for job in jobs_by_attempt[attempt]}
        for name in names:
            job = by_name.get(name)
            conclusion = job.get("conclusion") if job else "absent"
            lines.append(f"attempt {attempt}: {name} = {conclusion}")
            if conclusion != "success":
                passed = False
    if run.get("conclusion") != "success" and passed and not required:
        passed = False
        lines.append(f"the run as a whole concluded {run.get('conclusion')}")
    return passed, lines


def summary(run, repo, tree, passed):
    """The closing lines, which a reviewer reads and a later reader can check."""
    word = "passed" if passed else "FAILED"
    return [
        f"Checked on GitHub, {word}: run {run.get('id')}, "
        f"attempt {run.get('run_attempt')}, repository {repo}",
        f"  workflow {run.get('path')}, event {run.get('event')}",
        f"  commit {run.get('head_sha')}",
        f"  tree {tree}",
        f"  started {run.get('run_started_at')}, updated {run.get('updated_at')}",
        f"  {run.get('html_url')}",
    ]


# ---- parts that call git and gh ----

def run_command(argv, env=None, cwd=None):
    result = subprocess.run(argv, env=env, cwd=cwd, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, universal_newlines=True)
    return result.returncode, result.stdout, result.stderr


def ask(call, argv, tries=5, pause=10, sleep=time.sleep):
    """Run a gh command, and ask again when the request itself fails.

    A failed request is not an answer. After `tries` failures it returns None,
    and the caller must treat that as no verdict."""
    for attempt in range(tries):
        code, out, err = call(argv)
        if code == 0:
            return out
        print(f"gh failed (try {attempt + 1} of {tries}): {err.strip()[:200]}",
              file=sys.stderr)
        sleep(pause)
    return None


def clean_environment():
    """The environment without the caller's GIT_* variables, and with no
    user or system git configuration, so that git answers for the paths it
    is given and for nothing the caller happened to have set."""
    env = {key: value for key, value in os.environ.items()
           if not key.startswith("GIT_")}
    env.update({"GIT_CONFIG_GLOBAL": os.devnull, "GIT_CONFIG_NOSYSTEM": "1"})
    return env


def tree_of_folder(folder, scratch):
    """The git tree id of the files in `folder`, written nowhere but `scratch`.

    A scratch repository does the hashing, so the owner's repository is not
    touched, and the caller's GIT_* variables are left out. Every file is
    added, ignored or not, since an export holds exactly the files of the
    tree."""
    repo = os.path.join(scratch, "tree-repo")
    env = clean_environment()
    code, _, err = run_command(["git", "init", "--quiet", repo], env=env)
    if code != 0:
        raise RuntimeError(f"git init failed: {err}")
    env.update({"GIT_DIR": os.path.join(repo, ".git"),
                "GIT_WORK_TREE": os.path.abspath(folder),
                "GIT_INDEX_FILE": os.path.join(scratch, "tree-index")})
    base = ["git", "-c", "core.autocrlf=false", "-c", "core.fileMode=true",
            "-c", "core.excludesFile="]
    code, _, err = run_command(base + ["add", "--all", "--force", "."],
                               env=env, cwd=folder)
    if code != 0:
        raise RuntimeError(f"git add failed: {err}")
    code, out, err = run_command(base + ["write-tree"], env=env, cwd=folder)
    if code != 0:
        raise RuntimeError(f"git write-tree failed: {err}")
    return out.strip()


def tree_is_known(tree, git_dir):
    code, out, _ = run_command(["git", "--git-dir", git_dir, "cat-file", "-t", tree],
                               env=clean_environment())
    return code == 0 and out.strip() == "tree"


def workflow_differs(tree, git_dir, workflow, base):
    """True, False, or None when it cannot be told."""
    path = f".github/workflows/{workflow}"
    ids = []
    for rev in (f"{tree}:{path}", f"{base}:{path}"):
        code, out, _ = run_command(["git", "--git-dir", git_dir, "rev-parse",
                                    "--verify", "--quiet", rev],
                                   env=clean_environment())
        if code != 0:
            return None
        ids.append(out.strip())
    return ids[0] != ids[1]


def gh(argv):
    return run_command(["gh"] + argv)


def select_runs_of_commit(runs, commit):
    """The runs of exactly `commit`, newest first, with the same rule on
    events as `select_runs`."""
    matching = [run for run in runs
                if run.get("head_sha") == commit and run.get("event") in EVENTS]
    return sorted(matching, key=lambda run: run.get("run_number", 0), reverse=True)


def await_run(args, select, what, call, sleep, clock):
    """Ask GitHub for the workflow's runs until the newest one that `select`
    keeps has ended. Returns (run, None), or (None, why there is no run to
    judge). A request that fails is asked again and is never an answer."""
    listing = [
        "api", "-X", "GET",
        f"repos/{args.repo}/actions/workflows/{args.workflow}/runs",
        "-f", "per_page=100",
    ]
    deadline = clock() + args.wait_minutes * 60
    appear_by = clock() + args.appear_minutes * 60
    run = None
    while True:
        out = ask(call, listing, sleep=sleep)
        if out is None:
            return None, "GitHub did not answer"
        matching = select(json.loads(out).get("workflow_runs", []))
        if matching:
            run = matching[0]
            if run.get("status") == "completed":
                return run, None
        elif clock() > appear_by:
            return None, (f"no run of {args.workflow} in {args.repo} has "
                          f"{what}. Push it first.")
        if clock() > deadline:
            return None, (f"run {run['id'] if run else '(none)'} had not "
                          f"ended after {args.wait_minutes} minutes")
        sleep(args.poll_seconds)


def read_jobs(repo, run, call, sleep):
    """The jobs of every attempt of the run, or None if any cannot be read."""
    jobs_by_attempt = {}
    for attempt in range(1, int(run.get("run_attempt") or 1) + 1):
        out = ask(call, ["api", "-X", "GET",
                         f"repos/{repo}/actions/runs/{run['id']}"
                         f"/attempts/{attempt}/jobs", "-f", "per_page=100"],
                  sleep=sleep)
        if out is None:
            return None
        jobs_by_attempt[str(attempt)] = json.loads(out).get("jobs", [])
    return jobs_by_attempt


def read_failed_log(repo, run, call):
    code, out, _ = call(["run", "view", str(run["id"]), "-R", repo, "--log-failed"])
    return out[-20000:] if code == 0 else ""


def report(run, repo, tree, jobs_by_attempt, required, failed_log):
    """Print the verdict and its closing lines. Returns 0 for a pass and 1
    for a failure. The caller has already checked that the run has a verdict."""
    passed, lines = judge(run, jobs_by_attempt, required)
    if not has_verdict(run):
        passed = False
        lines.append(f"the run concluded {run.get('conclusion')}")
    if not passed and failed_log:
        print("--- the end of the failed jobs' log ---")
        print(failed_log[-6000:])
    print("\n".join(lines))
    print("\n".join(summary(run, repo, tree, passed)))
    return 0 if passed else 1


def wait(args, call=None, sleep=time.sleep, clock=time.monotonic):
    """Wait for the run of one exact commit and say passed (0), failed (1),
    or no verdict (3). It needs no local repository and no export."""
    call = call or gh
    run, problem = await_run(args, lambda runs: select_runs_of_commit(runs, args.commit),
                             f"commit {args.commit}", call, sleep, clock)
    if run is None:
        print(f"NO VERDICT: {problem}")
        return 3
    if not has_verdict(run):
        print(f"NO VERDICT: run {run['id']} concluded {run.get('conclusion')}, "
              "which is neither a pass nor a failure")
        return 3
    jobs_by_attempt = read_jobs(args.repo, run, call, sleep)
    if jobs_by_attempt is None:
        print("NO VERDICT: could not read the jobs of the run")
        return 3
    tree = (run.get("head_commit") or {}).get("tree_id")
    return report(run, args.repo, tree,
                  {int(key): jobs for key, jobs in jobs_by_attempt.items()},
                  args.job or [], read_failed_log(args.repo, run, call))


def find(args, call=gh, sleep=time.sleep, clock=time.monotonic):
    scratch = os.environ.get("TMPDIR") or tempfile.gettempdir()
    save = os.path.join(scratch, SAVE_DIR)
    os.makedirs(save, exist_ok=True)
    try:
        tree = tree_of_folder(args.folder, save)
    except (RuntimeError, OSError) as problem:
        print(f"NO VERDICT: {problem}")
        return 3
    if not tree_is_known(tree, args.git_dir):
        print(f"NO VERDICT: the folder's tree {tree} is not in the repository; "
              "the export and the repository disagree")
        return 3
    print(f"tree {tree}")
    differs = workflow_differs(tree, args.git_dir, args.workflow, args.base)
    if differs is None:
        print(f"WARNING: could not compare {args.workflow} with {args.base}")
    elif differs:
        print(f"WARNING: this tree changes {args.workflow} itself. Read the "
              "change: a workflow can be edited to test nothing.")

    run, problem = await_run(args, lambda runs: select_runs(runs, tree),
                             f"tree {tree}", call, sleep, clock)
    if run is None:
        print(f"NO VERDICT: {problem}")
        return 3
    jobs_by_attempt = read_jobs(args.repo, run, call, sleep)
    if jobs_by_attempt is None:
        print("NO VERDICT: could not read the jobs of the run")
        return 3
    failed_log = read_failed_log(args.repo, run, call)
    with open(os.path.join(save, "result.json"), "w") as handle:
        json.dump({"repo": args.repo, "tree": tree, "run": run,
                   "jobs_by_attempt": jobs_by_attempt,
                   "failed_log": failed_log}, handle)
    print(f"run {run['id']} ended: {run.get('conclusion')}  {run.get('html_url')}")
    if not has_verdict(run):
        print(f"NO VERDICT: the run concluded {run.get('conclusion')}, which "
              "is neither a pass nor a failure")
        return 3
    return 0


def verdict(args):
    scratch = os.environ.get("TMPDIR") or tempfile.gettempdir()
    path = os.path.join(scratch, SAVE_DIR, "result.json")
    try:
        with open(path) as handle:
            saved = json.load(handle)
    except (OSError, ValueError) as problem:
        print(f"FAILED: nothing usable was saved by `find`: {problem}")
        return 1
    run = saved["run"]
    jobs_by_attempt = {int(key): jobs
                       for key, jobs in saved["jobs_by_attempt"].items()}
    return report(run, saved["repo"], saved["tree"], jobs_by_attempt,
                  args.job or [], saved.get("failed_log"))


def parser():
    top = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    commands = top.add_subparsers(dest="command")
    commands.required = True
    finder = commands.add_parser("find")
    finder.add_argument("--repo", required=True, help="OWNER/NAME on GitHub")
    finder.add_argument("--git-dir", required=True,
                        help="the .git folder of the local repository")
    finder.add_argument("--workflow", required=True,
                        help="the workflow's file name, such as check.yml")
    finder.add_argument("--folder", default=".",
                        help="the export of the tree (default: here)")
    finder.add_argument("--base", default="origin/main",
                        help="compare the workflow file with this revision")
    finder.add_argument("--wait-minutes", type=float, default=45)
    finder.add_argument("--appear-minutes", type=float, default=3)
    finder.add_argument("--poll-seconds", type=float, default=20)
    finder.set_defaults(action=find)
    waiter = commands.add_parser("wait")
    waiter.add_argument("--repo", required=True, help="OWNER/NAME on GitHub")
    waiter.add_argument("--workflow", required=True,
                        help="the workflow's file name, such as check.yml")
    waiter.add_argument("--commit", required=True, help="the full commit id")
    waiter.add_argument("--job", action="append",
                        help="a job that must pass; repeat for more")
    waiter.add_argument("--wait-minutes", type=float, default=45)
    waiter.add_argument("--appear-minutes", type=float, default=3)
    waiter.add_argument("--poll-seconds", type=float, default=20)
    waiter.set_defaults(action=wait)
    judge_parser = commands.add_parser("verdict")
    judge_parser.add_argument("--job", action="append",
                              help="a job that must pass; repeat for more")
    judge_parser.set_defaults(action=verdict)
    return top


if __name__ == "__main__":
    arguments = parser().parse_args()
    sys.exit(arguments.action(arguments))
