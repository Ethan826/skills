"""Prices of the shop, read from prices.csv."""
import csv
import pathlib

PRICES = pathlib.Path(__file__).with_name("prices.csv")


def price(item):
    with open(PRICES) as source:
        return {row["item"]: float(row["price"]) for row in csv.DictReader(source)}[item]
