"""Tests for spelling_gate.py: must-fail cases, near misses and a scan
minimum (gate-integrity). British forms come from the shared list, so
this file names none."""
import contextlib
import io
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import spelling_gate as gate  # noqa: E402

WORDS = gate.words_of((ROOT / gate.RULES).read_text(encoding="utf-8"))
BRITISH = {american: british for british, american in WORDS}

IDENTITY = ("-c", "user.name=Gate Test", "-c", "user.email=gate-test@example.invalid",
            "-c", "commit.gpgsign=false")


def git(root, *args):
    subprocess.run(["git", "-C", str(root), *args], check=True, capture_output=True)


def make_conflict(root, rel, base):
    """Leaves rel unmerged in root: two branches add different lines to
    base, and the merge stops on the conflict."""
    path = root / rel
    path.write_text(base, encoding="utf-8")
    git(root, "add", "-A")
    git(root, *IDENTITY, "commit", "-q", "-m", "base")
    git(root, "checkout", "-q", "-b", "other")
    path.write_text(base + "\nTheir line.\n", encoding="utf-8")
    git(root, *IDENTITY, "commit", "-q", "-am", "theirs")
    git(root, "checkout", "-q", "-")
    path.write_text(base + "\nOur line.\n", encoding="utf-8")
    git(root, *IDENTITY, "commit", "-q", "-am", "ours")
    subprocess.run(["git", "-C", str(root), *IDENTITY, "merge", "-q", "other"],
                   capture_output=True)
    return root


def unmerged_entries(root, rel):
    """The number of index entries for rel: one per stage when unmerged."""
    out = subprocess.run(["git", "-C", str(root), "ls-files", "--stage", "--", rel],
                         check=True, capture_output=True, text=True).stdout
    return len(out.splitlines())


class SpellingGate(unittest.TestCase):
    def test_the_list_is_shared_and_large(self):
        self.assertGreaterEqual(len(WORDS), 70)

    def test_every_listed_form_is_reported_with_its_american_one(self):
        for british, american in WORDS:
            with self.subTest(word=british):
                self.assertEqual(
                    gate.findings_in("f", "ok\nthe %s here\n" % british, [(british, american)]),
                    ["f:2: %s (use %s)" % (british, american)])

    def test_capitalized_capitals_and_identifier_heads_match(self):
        word = BRITISH["centered"]
        pair = [(word, "centered")]
        for text in (word.capitalize(), word.upper(), word + "Label", "x_" + word):
            with self.subTest(text=text):
                self.assertEqual(len(gate.findings_in("f", text, pair)), 1)

    def test_american_forms_and_longer_words_pass(self):
        word = BRITISH["center"]
        pair = [(word, "center")]
        for text in ("center", "x" + word, word + "ville"):
            with self.subTest(text=text):
                self.assertEqual(gate.findings_in("f", text, pair), [])

    def test_a_planted_file_fails_the_gate_and_its_fix_passes(self):
        with tempfile.TemporaryDirectory() as room:
            room = Path(room)
            rules = room / gate.RULES
            rules.parent.mkdir(parents=True)
            rules.write_text((ROOT / gate.RULES).read_text(encoding="utf-8"),
                             encoding="utf-8")
            note = room / "note.md"
            note.write_text("The %s.\n" % BRITISH["color"], encoding="utf-8")
            subprocess.run(["git", "init", "-q", str(room)], check=True)
            subprocess.run(["git", "-C", str(room), "add", "."], check=True)
            self.assertEqual(gate.main(["--root", str(room)]), 1)
            note.write_text("The color.\n", encoding="utf-8")
            self.assertEqual(gate.main(["--root", str(room)]), 0)

    # Maintenance tranche (v2.2.0), ruling 4: the gate lists tracked files
    # and untracked files git does not ignore, each path once, read with -z.
    def room(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        room = Path(tmp.name)
        rules = room / gate.RULES
        rules.parent.mkdir(parents=True)
        rules.write_text((ROOT / gate.RULES).read_text(encoding="utf-8"), encoding="utf-8")
        git(room, "init", "-q")
        git(room, "add", "-A")
        return room

    def scan(self, room):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = gate.main(["--root", str(room)])
        return code, out.getvalue().splitlines()

    def test_an_untracked_file_is_scanned(self):
        room = self.room()
        note = room / "note.md"
        note.write_text("The %s.\n" % BRITISH["color"], encoding="utf-8")
        code, lines = self.scan(room)
        self.assertEqual(code, 1, lines)
        self.assertEqual(lines[:-1], ["note.md:1: %s (use color)" % BRITISH["color"]])
        note.write_text("The color.\n", encoding="utf-8")
        self.assertEqual(self.scan(room)[0], 0)

    def test_ignored_untracked_is_skipped_and_tracked_ignored_is_scanned(self):
        room = self.room()
        (room / ".gitignore").write_text("ignored.md\nkept.md\n", encoding="utf-8")
        for name in ("ignored.md", "kept.md"):
            (room / name).write_text("The %s.\n" % BRITISH["color"], encoding="utf-8")
        git(room, "add", "-f", "kept.md")
        files = gate.list_files(room)
        self.assertIn("kept.md", files)
        self.assertNotIn("ignored.md", files)
        code, lines = self.scan(room)
        self.assertEqual(code, 1, lines)
        self.assertEqual(lines[:-1], ["kept.md:1: %s (use color)" % BRITISH["color"]])

    def test_quoted_and_spaced_names_are_scanned(self):
        room = self.room()
        names = ("café.md", "two words.md")
        for name in names:
            (room / name).write_text("The %s.\n" % BRITISH["color"], encoding="utf-8")
        git(room, "add", "-A")
        files = gate.list_files(room)
        for name in names:
            self.assertIn(name, files)
        code, lines = self.scan(room)
        self.assertEqual(code, 1, lines)
        self.assertEqual(sorted(lines[:-1]),
                         sorted("%s:1: %s (use color)" % (name, BRITISH["color"])
                                for name in names))

    def test_an_unmerged_path_is_counted_once(self):
        room = make_conflict(self.room(), "note.md", "The %s.\n" % BRITISH["color"])
        self.assertGreater(unmerged_entries(room, "note.md"), 1)
        files = gate.list_files(room)
        self.assertEqual(files.count("note.md"), 1, files)
        self.assertEqual(len(files), len(set(files)), files)
        code, lines = self.scan(room)
        self.assertEqual(code, 1, lines)
        self.assertEqual(lines[:-1], ["note.md:1: %s (use color)" % BRITISH["color"]])

    def test_the_repository_scan_reads_many_files_and_passes(self):
        files = gate.list_files(ROOT)
        self.assertGreaterEqual(len(files), 100)
        self.assertNotIn(str(gate.RULES), files)
        self.assertEqual(gate.main(["--root", str(ROOT)]), 0)


if __name__ == "__main__":
    unittest.main()
