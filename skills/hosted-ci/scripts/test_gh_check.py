"""Tests for gh_check.py. They start no run on GitHub: `gh` is a stand-in.
The tree tests use a real git repository made in a temporary folder."""
import json
import os
import subprocess
import tempfile
import types
import unittest

import gh_check

TREE = "a" * 40
OTHER = "b" * 40


def a_run(tree=TREE, event="push", status="completed", conclusion="success",
          number=7, attempt=1):
    return {"id": 100 + number, "run_number": number, "run_attempt": attempt,
            "event": event, "status": status, "conclusion": conclusion,
            "head_sha": "c" * 40, "head_commit": {"tree_id": tree},
            "path": ".github/workflows/check.yml", "html_url": "https://x/1",
            "run_started_at": "t0", "updated_at": "t1"}


def a_job(name, conclusion):
    return {"name": name, "conclusion": conclusion}


class SelectRuns(unittest.TestCase):
    def test_only_the_exact_tree(self):
        runs = [a_run(tree=OTHER, number=9), a_run(number=3)]
        self.assertEqual([r["run_number"] for r in gh_check.select_runs(runs, TREE)], [3])

    def test_no_run_for_the_tree(self):
        self.assertEqual(gh_check.select_runs([a_run(tree=OTHER)], TREE), [])

    def test_pull_request_runs_do_not_count(self):
        self.assertEqual(gh_check.select_runs([a_run(event="pull_request")], TREE), [])

    def test_dispatch_counts_and_newest_is_first(self):
        runs = [a_run(number=2), a_run(number=5, event="workflow_dispatch")]
        self.assertEqual([r["run_number"] for r in gh_check.select_runs(runs, TREE)], [5, 2])

    def test_a_run_with_no_commit_record_is_not_matched(self):
        run = a_run()
        run["head_commit"] = None
        self.assertEqual(gh_check.select_runs([run], TREE), [])


class HasVerdict(unittest.TestCase):
    def test_success_and_failure_are_verdicts(self):
        self.assertTrue(gh_check.has_verdict(a_run(conclusion="success")))
        self.assertTrue(gh_check.has_verdict(a_run(conclusion="failure")))

    def test_other_ends_are_not(self):
        for conclusion in ("timed_out", "skipped", "neutral", "action_required",
                           "stale", "startup_failure", None):
            self.assertFalse(gh_check.has_verdict(a_run(conclusion=conclusion)), conclusion)

    def test_a_run_still_going_is_not(self):
        self.assertFalse(gh_check.has_verdict(a_run(status="in_progress", conclusion=None)))


class Judge(unittest.TestCase):
    def test_all_jobs_pass(self):
        passed, _ = gh_check.judge(a_run(), {1: [a_job("check", "success")]}, [])
        self.assertTrue(passed)

    def test_one_job_fails(self):
        jobs = {1: [a_job("check", "success"), a_job("lint", "failure")]}
        passed, lines = gh_check.judge(a_run(conclusion="failure"), jobs, [])
        self.assertFalse(passed)
        self.assertIn("attempt 1: lint = failure", lines)

    def test_a_skipped_job_is_not_a_pass(self):
        passed, _ = gh_check.judge(a_run(), {1: [a_job("check", "skipped")]}, [])
        self.assertFalse(passed)

    def test_a_failure_before_a_rerun_still_counts(self):
        jobs = {1: [a_job("check", "failure")], 2: [a_job("check", "success")]}
        passed, _ = gh_check.judge(a_run(attempt=2), jobs, [])
        self.assertFalse(passed)

    def test_a_named_job_that_is_absent_fails(self):
        passed, lines = gh_check.judge(a_run(), {1: [a_job("check", "success")]}, ["proofs"])
        self.assertFalse(passed)
        self.assertIn("attempt 1: proofs = absent", lines)

    def test_a_named_job_passes_though_another_failed(self):
        jobs = {1: [a_job("check", "success"), a_job("extra", "failure")]}
        passed, _ = gh_check.judge(a_run(conclusion="failure"), jobs, ["check"])
        self.assertTrue(passed)

    def test_no_jobs_is_not_a_pass(self):
        self.assertFalse(gh_check.judge(a_run(), {}, [])[0])
        self.assertFalse(gh_check.judge(a_run(), {1: []}, [])[0])

    def test_all_jobs_pass_but_the_run_did_not(self):
        passed, _ = gh_check.judge(a_run(conclusion="failure"),
                                   {1: [a_job("check", "success")]}, [])
        self.assertFalse(passed)


class Ask(unittest.TestCase):
    def test_it_asks_again_after_a_failed_request(self):
        answers = [(1, "", "network"), (0, "ok", "")]
        out = gh_check.ask(lambda argv: answers.pop(0), ["x"], sleep=lambda s: None)
        self.assertEqual(out, "ok")

    def test_it_gives_up_with_no_answer(self):
        out = gh_check.ask(lambda argv: (1, "", "down"), ["x"], tries=3,
                           sleep=lambda s: None)
        self.assertIsNone(out)


def git(cwd, *argv):
    env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@example.invalid",
               GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@example.invalid")
    return subprocess.run(["git"] + list(argv), cwd=cwd, env=env, check=True,
                          stdout=subprocess.PIPE, universal_newlines=True).stdout.strip()


class WithRepository(unittest.TestCase):
    """A repository with an ignored but committed file, a script, and a workflow."""

    def setUp(self):
        self.top = tempfile.TemporaryDirectory()
        self.repo = os.path.join(self.top.name, "repo")
        os.makedirs(os.path.join(self.repo, ".github", "workflows"))
        git(self.top.name, "init", "--quiet", "-b", "main", self.repo)
        self.write("a.txt", "one\n")
        self.write(".gitignore", "build/\n")
        self.write("build/kept.txt", "ignored, and committed by force\n")
        self.write("run.sh", "#!/bin/sh\n")
        os.chmod(os.path.join(self.repo, "run.sh"), 0o755)
        self.write(".github/workflows/check.yml", "name: Check\n")
        git(self.repo, "add", "--all", "--force", ".")
        git(self.repo, "commit", "--quiet", "-m", "first")
        git(self.repo, "update-ref", "refs/remotes/origin/main", "HEAD")
        self.tree = git(self.repo, "rev-parse", "HEAD^{tree}")
        self.git_dir = os.path.join(self.repo, ".git")
        self.scratch = os.path.join(self.top.name, "scratch")
        os.makedirs(self.scratch)

    def tearDown(self):
        self.top.cleanup()

    def write(self, name, text):
        path = os.path.join(self.repo, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w") as handle:
            handle.write(text)

    def export(self, rev="HEAD"):
        folder = tempfile.mkdtemp(dir=self.top.name)
        archive = subprocess.run(["git", "archive", rev], cwd=self.repo, check=True,
                                 stdout=subprocess.PIPE).stdout
        subprocess.run(["tar", "-x", "-C", folder], input=archive, check=True)
        return folder

    def arguments(self, folder, **more):
        values = dict(repo="o/n", git_dir=self.git_dir, workflow="check.yml",
                      folder=folder, base="origin/main", wait_minutes=1,
                      appear_minutes=0, poll_seconds=0)
        values.update(more)
        return types.SimpleNamespace(**values)

    def stand_in(self, runs, jobs=None):
        def call(argv):
            if argv[0] == "api" and argv[3].endswith("/runs"):
                return 0, json.dumps({"workflow_runs": runs}), ""
            if argv[0] == "api" and "/attempts/" in argv[3]:
                return 0, json.dumps({"jobs": jobs or [a_job("check", "success")]}), ""
            return 0, "the failed log", ""
        return call

    def find(self, folder, runs, jobs=None, **more):
        os.environ["TMPDIR"] = self.scratch
        self.addCleanup(os.environ.pop, "TMPDIR", None)
        return gh_check.find(self.arguments(folder, **more),
                             call=self.stand_in(runs, jobs), sleep=lambda s: None)


class TreeOfFolder(WithRepository):
    def test_an_export_gives_the_commits_own_tree(self):
        tree = gh_check.tree_of_folder(self.export(), self.git_dir, self.scratch)
        self.assertEqual(tree, self.tree)

    def test_it_writes_nothing_into_the_repository(self):
        before = git(self.repo, "count-objects", "-v")
        folder = self.export()
        with open(os.path.join(folder, "new.txt"), "w") as handle:
            handle.write("not in the repository\n")
        gh_check.tree_of_folder(folder, self.git_dir, self.scratch)
        self.assertEqual(git(self.repo, "count-objects", "-v"), before)
        self.assertEqual(git(self.repo, "status", "--porcelain"), "")

    def test_a_changed_file_gives_another_tree(self):
        folder = self.export()
        with open(os.path.join(folder, "a.txt"), "w") as handle:
            handle.write("two\n")
        tree = gh_check.tree_of_folder(folder, self.git_dir, self.scratch)
        self.assertNotEqual(tree, self.tree)
        self.assertFalse(gh_check.tree_is_known(tree, self.git_dir))

    def test_the_real_tree_is_known(self):
        self.assertTrue(gh_check.tree_is_known(self.tree, self.git_dir))


class WorkflowDiffers(WithRepository):
    def test_same_workflow(self):
        self.assertFalse(gh_check.workflow_differs(self.tree, self.git_dir,
                                                   "check.yml", "origin/main"))

    def test_changed_workflow(self):
        self.write(".github/workflows/check.yml", "name: Check\n# tests nothing\n")
        git(self.repo, "commit", "--quiet", "-am", "weaken")
        tree = git(self.repo, "rev-parse", "HEAD^{tree}")
        self.assertTrue(gh_check.workflow_differs(tree, self.git_dir,
                                                  "check.yml", "origin/main"))

    def test_unknown_when_the_workflow_is_missing(self):
        self.assertIsNone(gh_check.workflow_differs(self.tree, self.git_dir,
                                                    "absent.yml", "origin/main"))


class Find(WithRepository):
    def test_a_green_run_of_the_exact_tree(self):
        self.assertEqual(self.find(self.export(), [a_run(tree=self.tree)]), 0)
        saved = json.load(open(os.path.join(self.scratch, "gh-check", "result.json")))
        self.assertEqual(saved["tree"], self.tree)

    def test_a_red_run_is_a_verdict_too(self):
        runs = [a_run(tree=self.tree, conclusion="failure")]
        self.assertEqual(self.find(self.export(), runs), 0)

    def test_no_run_for_this_tree(self):
        self.assertEqual(self.find(self.export(), [a_run(tree=OTHER)]), 3)

    def test_a_run_that_timed_out_gives_no_verdict(self):
        runs = [a_run(tree=self.tree, conclusion="timed_out")]
        self.assertEqual(self.find(self.export(), runs), 3)

    def test_a_run_that_never_ends_gives_no_verdict(self):
        runs = [a_run(tree=self.tree, status="in_progress", conclusion=None)]
        self.assertEqual(self.find(self.export(), runs, wait_minutes=0), 3)

    def test_a_folder_that_is_not_the_tree(self):
        folder = self.export()
        with open(os.path.join(folder, "a.txt"), "w") as handle:
            handle.write("edited after the export\n")
        self.assertEqual(self.find(folder, [a_run(tree=self.tree)]), 3)

    def test_github_does_not_answer(self):
        os.environ["TMPDIR"] = self.scratch
        self.addCleanup(os.environ.pop, "TMPDIR", None)
        code = gh_check.find(self.arguments(self.export()),
                             call=lambda argv: (1, "", "down"), sleep=lambda s: None)
        self.assertEqual(code, 3)


class Verdict(WithRepository):
    def verdict(self, jobs_wanted=None):
        return gh_check.verdict(types.SimpleNamespace(job=jobs_wanted))

    def test_green(self):
        self.find(self.export(), [a_run(tree=self.tree)])
        self.assertEqual(self.verdict(), 0)

    def test_red(self):
        self.find(self.export(), [a_run(tree=self.tree, conclusion="failure")],
                  jobs=[a_job("check", "failure")])
        self.assertEqual(self.verdict(), 1)

    def test_nothing_saved_is_not_a_pass(self):
        os.environ["TMPDIR"] = self.scratch
        self.addCleanup(os.environ.pop, "TMPDIR", None)
        self.assertEqual(self.verdict(), 1)

    def test_a_run_that_timed_out_and_was_saved_is_not_a_pass(self):
        self.find(self.export(), [a_run(tree=self.tree, conclusion="timed_out")])
        self.assertEqual(self.verdict(), 1)


if __name__ == "__main__":
    unittest.main()
