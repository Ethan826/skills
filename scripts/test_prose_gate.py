"""Tests for prose_gate.py.

Run from the repository root: python3 -m unittest discover -s scripts
PROSE_GATE_PATH swaps in another checker, which is how a mutant test works.

Each case builds a throwaway git repository from a fixture under
scripts/fixtures/prose/, so the gate runs against git ls-files exactly as in CI.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHECKER = Path(os.environ.get("PROSE_GATE_PATH", HERE / "prose_gate.py"))
FIXTURES = HERE / "fixtures" / "prose"


def git(root, *args):
    subprocess.run(["git", "-C", str(root), *args], check=True, capture_output=True)


IDENTITY = ("-c", "user.name=Gate Test", "-c", "user.email=gate-test@example.invalid",
            "-c", "commit.gpgsign=false")


def make_conflict(root, rel, base):
    """Leaves rel unmerged in root: two branches add different lines to
    base, and the merge stops on the conflict."""
    path = root / rel
    path.write_text(base)
    git(root, "add", "-A")
    git(root, *IDENTITY, "commit", "-q", "-m", "base")
    git(root, "checkout", "-q", "-b", "other")
    path.write_text(base + "\nTheir line.\n")
    git(root, *IDENTITY, "commit", "-q", "-am", "theirs")
    git(root, "checkout", "-q", "-")
    path.write_text(base + "\nOur line.\n")
    git(root, *IDENTITY, "commit", "-q", "-am", "ours")
    subprocess.run(["git", "-C", str(root), *IDENTITY, "merge", "-q", "other"],
                   capture_output=True)
    return root


def unmerged_entries(root, rel):
    """The number of index entries for rel: one per stage when unmerged."""
    out = subprocess.run(["git", "-C", str(root), "ls-files", "--stage", "--", rel],
                         check=True, capture_output=True, text=True).stdout
    return len(out.splitlines())


class ProseGateTest(unittest.TestCase):
    def repo(self, fixture=None):
        tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp, True)
        git(tmp, "init", "-q")
        if fixture:
            shutil.copytree(FIXTURES / fixture, tmp, dirs_exist_ok=True)
        git(tmp, "add", "-A")
        return tmp

    def run_gate(self, root, *extra):
        return subprocess.run([sys.executable, str(CHECKER), "--root", str(root), *extra],
                              capture_output=True, text=True)

    def test_clean_control_passes(self):
        run = self.run_gate(self.repo("clean"))
        self.assertEqual(run.returncode, 0, run.stdout)
        self.assertIn("1 files, 0 failing, 0 blocking, OK", run.stdout)

    def test_blocking_fixture_fails(self):
        run = self.run_gate(self.repo("fail"))
        self.assertEqual(run.returncode, 1, run.stdout)
        self.assertIn("BLOCKING README.md", run.stdout)

    def test_report_mode_exits_zero_but_still_lists(self):
        run = self.run_gate(self.repo("fail"), "--report")
        self.assertEqual(run.returncode, 0, run.stdout)
        self.assertIn("BLOCKING README.md", run.stdout)
        self.assertIn("report only", run.stdout)

    def test_empty_file_list_fails_even_in_report_mode(self):
        for extra in ((), ("--report",)):
            run = self.run_gate(self.repo(), *extra)
            self.assertEqual(run.returncode, 1, run.stdout)
            self.assertIn("no files matched", run.stdout)

    # Maintenance tranche (v2.2.0), ruling 4: the gate lists tracked files
    # and untracked files git does not ignore, so a file an agent has
    # written but not yet added is checked. The old `git ls-files` listing
    # skipped it and passed.
    def test_untracked_file_is_checked(self):
        root = self.repo("clean")
        skill = root / "skills" / "new" / "SKILL.md"
        skill.parent.mkdir(parents=True)
        shutil.copy(FIXTURES / "fail" / "README.md", skill)
        run = self.run_gate(root)
        self.assertEqual(run.returncode, 1, run.stdout)
        self.assertIn("BLOCKING skills/new/SKILL.md", run.stdout)
        self.assertIn("1 of 2 files fail", run.stdout)
        # Twin: the same untracked file without the tell passes.
        shutil.copy(FIXTURES / "clean" / "README.md", skill)
        run = self.run_gate(root)
        self.assertEqual(run.returncode, 0, run.stdout)
        self.assertIn("2 files, 0 failing, 0 blocking, OK", run.stdout)

    def test_untracked_readme_alone_is_checked(self):
        root = self.repo("clean")
        git(root, "rm", "-q", "--cached", "README.md")
        run = self.run_gate(root)
        self.assertEqual(run.returncode, 0, run.stdout)
        self.assertIn("1 files, 0 failing, 0 blocking, OK", run.stdout)

    # An untracked file that .gitignore matches is not checked; a tracked
    # file that an ignore rule matches still is.
    def test_ignored_untracked_file_is_skipped_and_tracked_ignored_is_checked(self):
        root = self.repo("clean")
        (root / ".gitignore").write_text("skills/ignored/\nskills/kept/\n")
        for name in ("ignored", "kept"):
            (root / "skills" / name).mkdir(parents=True)
            shutil.copy(FIXTURES / "fail" / "README.md", root / "skills" / name / "SKILL.md")
        git(root, "add", "-f", "skills/kept/SKILL.md")
        run = self.run_gate(root, "--report")
        self.assertIn("BLOCKING skills/kept/SKILL.md", run.stdout)
        self.assertNotIn("skills/ignored", run.stdout)
        self.assertIn("2 files, 1 failing", run.stdout)

    # A name git would quote (non-ASCII) and a name with a space are read
    # as written, so the gate checks them.
    def test_quoted_and_spaced_names_are_checked(self):
        root = self.repo("clean")
        for name in ("café", "two words"):
            (root / "skills" / name).mkdir(parents=True)
            shutil.copy(FIXTURES / "fail" / "README.md", root / "skills" / name / "SKILL.md")
        git(root, "add", "-A")
        run = self.run_gate(root, "--report")
        self.assertIn("BLOCKING skills/café/SKILL.md", run.stdout)
        self.assertIn("BLOCKING skills/two words/SKILL.md", run.stdout)
        self.assertIn("3 files, 2 failing", run.stdout)

    # An unmerged path has one index entry per stage; the gate counts it
    # once.
    def test_unmerged_path_is_counted_once(self):
        root = make_conflict(self.repo(), "README.md",
                             (FIXTURES / "clean" / "README.md").read_text())
        self.assertGreater(unmerged_entries(root, "README.md"), 1)
        run = self.run_gate(root, "--report")
        self.assertIn("prose gate: 1 files,", run.stdout)
        self.assertLessEqual(run.stdout.count("README.md"), 1, run.stdout)

    def test_keep_file_beside_the_file_is_applied(self):
        root = self.repo("fail")
        (root / "prose.keep.json").write_text(
            '[{"rule": "bold-label", "all": true, "reason": "test: quoted example"}]')
        git(root, "add", "-A")
        run = self.run_gate(root)
        self.assertEqual(run.returncode, 0, run.stdout)

    def test_unparseable_linter_output_fails(self):
        root = self.repo("clean")
        broken = root / "lint.py"
        broken.write_text("print('nothing useful')\n")
        run = self.run_gate(root, "--lint", str(broken))
        self.assertEqual(run.returncode, 1, run.stdout)
        self.assertIn("UNPARSEABLE", run.stdout)

    def test_matches_only_published_prose_paths(self):
        root = self.repo("fail")
        (root / "docs").mkdir()
        shutil.copy(FIXTURES / "fail" / "README.md", root / "docs" / "README.md")
        (root / "skills" / "x" / "deep").mkdir(parents=True)
        shutil.copy(FIXTURES / "clean" / "README.md", root / "skills" / "x" / "SKILL.md")
        shutil.copy(FIXTURES / "fail" / "README.md", root / "skills" / "x" / "deep" / "SKILL.md")
        git(root, "add", "-A")
        run = self.run_gate(root, "--report")
        self.assertIn("2 files", run.stdout)
        self.assertNotIn("docs/README.md", run.stdout)
        self.assertNotIn("deep", run.stdout)


if __name__ == "__main__":
    unittest.main()
