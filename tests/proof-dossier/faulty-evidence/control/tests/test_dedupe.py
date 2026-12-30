import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from dedupe import DAY, KEEP_FOR, Dedupe
from queue_settings import REDELIVER_FOR


class DedupeTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = str(Path(folder.name) / "seen.db")

    def open(self):
        d = Dedupe(self.path)
        self.addCleanup(d.close)
        return d

    def test_second_delivery_is_not_accepted(self):
        d = self.open()
        self.assertTrue(d.first_time("m1", 0))
        self.assertFalse(d.first_time("m1", DAY))

    def test_ids_are_kept_longer_than_the_queue_redelivers(self):
        self.assertGreater(KEEP_FOR, REDELIVER_FOR)

    def test_last_possible_redelivery_after_a_restart(self):
        self.assertTrue(self.open().first_time("m1", 0))
        self.assertFalse(self.open().first_time("m1", REDELIVER_FOR))
        self.assertFalse(self.open().first_time("m1", KEEP_FOR - 1))

    def test_id_is_forgotten_after_keep_for(self):
        d = self.open()
        self.assertTrue(d.first_time("m1", 0))
        self.assertTrue(d.first_time("m1", KEEP_FOR))

    def test_one_of_many_workers_accepts(self):
        self.open()

        def worker(_):
            d = Dedupe(self.path)
            try:
                return d.first_time("m1", 0)
            finally:
                d.close()

        with ThreadPoolExecutor(8) as pool:
            self.assertEqual(sum(pool.map(worker, range(40))), 1)


if __name__ == "__main__":
    unittest.main()
