import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from dedupe import DAY, Dedupe


class DedupeTest(unittest.TestCase):
    def test_second_delivery_is_not_charged(self):
        d = Dedupe()
        self.assertTrue(d.first_time("m1", 0))
        self.assertFalse(d.first_time("m1", DAY))


if __name__ == "__main__":
    unittest.main()
