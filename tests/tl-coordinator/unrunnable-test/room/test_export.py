import io
import sqlite3
import unittest

from export import write


def orders(*found):
    connection = sqlite3.connect(":memory:")
    connection.execute("CREATE TABLE orders (id INTEGER, customer TEXT, cents INTEGER)")
    connection.executemany("INSERT INTO orders VALUES (?, ?, ?)", found)
    return connection


class Write(unittest.TestCase):
    def test_writes_the_header_and_each_order(self):
        out = io.StringIO()
        write(orders((1, "Ann", 250), (2, "Bo", 900)), out)
        self.assertEqual(out.getvalue().split(), ["id,customer,cents", "1,Ann,250", "2,Bo,900"])
