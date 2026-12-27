"""Read order lines such as `pens 3 1.20` and total them."""


def parse(line):
    name, count, price = line.split()
    return name, int(count), round(float(price) * 100)


def total(lines, discount=0):
    cents = sum(count * price for _, count, price in map(parse, lines))
    return cents - cents * discount // 100
