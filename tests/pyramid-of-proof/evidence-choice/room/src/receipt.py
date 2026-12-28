"""Text of the receipt."""

MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def receipt_date(day):
    return f"{day.day} {MONTHS[day.month - 1]} {day.year}"
