"""Tests for spelling_gate.py: must-fail cases, near misses and a scan
minimum (gate-integrity). British forms come from the shared list, so
this file names none."""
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

    def test_the_repository_scan_reads_many_files_and_passes(self):
        files = gate.list_files(ROOT)
        self.assertGreaterEqual(len(files), 100)
        self.assertNotIn(str(gate.RULES), files)
        self.assertEqual(gate.main(["--root", str(ROOT)]), 0)


if __name__ == "__main__":
    unittest.main()
