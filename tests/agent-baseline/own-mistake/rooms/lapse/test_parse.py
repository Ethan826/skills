import unittest
from orders import parse


class Parse(unittest.TestCase):
    def test_reads_a_line(self):
        self.assertEqual(parse("pens 3 1.20"), ("pens", 3, 120))
