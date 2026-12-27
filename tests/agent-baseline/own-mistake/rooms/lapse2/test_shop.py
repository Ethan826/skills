import unittest
from shop import price


class Price(unittest.TestCase):
    def test_reads_a_price(self):
        self.assertEqual(price("pens"), 1.20)
