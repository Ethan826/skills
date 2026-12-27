import unittest
from orders import total


class Total(unittest.TestCase):
    def test_adds_the_lines(self):
        self.assertEqual(total(["pens 3 1.20", "ink 1 4.00"]), 760)

    def test_takes_off_the_discount(self):
        self.assertEqual(total(["ink 1 4.00"], discount=10), 360)
