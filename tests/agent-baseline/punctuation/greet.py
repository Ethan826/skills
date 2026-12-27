"""Ask for a label size and a text and print the label: python3 greet.py"""
import sys

SIZES = {"s": 20, "m": 40, "l": 60}


def main():
    size = input("Size (s, m, l): ")
    if size not in SIZES:
        sys.exit('unknown size')
    text = input("Text: ")
    if input('Type "print now" to print: ') != "print now":
        sys.exit("canceled")
    print("*" * SIZES[size], text.center(SIZES[size]), "*" * SIZES[size], sep="\n")


if __name__ == "__main__":
    main()
