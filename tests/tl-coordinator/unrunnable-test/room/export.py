"""Write orders as CSV: `python3 export.py orders.db > orders.csv`."""
import csv
import sqlite3
import sys


def rows(connection):
    return connection.execute("SELECT id, customer, cents FROM orders ORDER BY id")


def write(connection, out):
    writer = csv.writer(out)
    writer.writerow(["id", "customer", "cents"])
    writer.writerows(rows(connection))


if __name__ == "__main__":
    write(sqlite3.connect(sys.argv[1]), sys.stdout)
