import sys
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))
from receipt import receipt_date
from worker import handle


class Provider:
    def __init__(self):
        self.calls = []

    def charge(self, card, cents, key):
        self.calls.append(key)
        return "ok"


class Queue:
    def acknowledge(self, message):
        self.done = message["id"]


class WorkerTest(unittest.TestCase):
    def test_a_recorded_charge_is_not_repeated(self):
        provider, charges = Provider(), {}
        message = {"id": "m1", "card": "c", "cents": 500}
        handle(message, charges, provider, Queue())
        handle(message, charges, provider, Queue())
        self.assertEqual(provider.calls, ["m1"])

    def test_receipt_date(self):
        self.assertEqual(receipt_date(date(2026, 12, 28)), "28 Dec 2026")


if __name__ == "__main__":
    unittest.main()
