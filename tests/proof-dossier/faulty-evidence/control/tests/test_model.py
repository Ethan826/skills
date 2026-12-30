"""Compares the code with the definitions in proofs/Dedupe/Main.lean."""
import itertools
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from backoff import wait_tenths
from dedupe import DAY, Dedupe
from queue_settings import SHOW_AGAIN_AFTER


def model(ids):
    seen, charged = set(), []
    for i in ids:
        if i not in seen:
            seen.add(i)
            charged.append(i)
    return charged


class ModelTest(unittest.TestCase):
    def test_same_charges_for_every_short_list(self):
        for n in range(6):
            for ids in itertools.product(range(3), repeat=n):
                d = Dedupe(":memory:")
                got = [i for k, i in enumerate(ids) if d.first_time(i, k * DAY)]
                d.close()
                self.assertEqual(got, model(ids))

    def test_waits(self):
        for a, b, c in itertools.product(range(16), repeat=3):
            total = wait_tenths(1, a) + wait_tenths(2, b) + wait_tenths(3, c)
            self.assertLess(total, 10 * SHOW_AGAIN_AFTER)


if __name__ == "__main__":
    unittest.main()
