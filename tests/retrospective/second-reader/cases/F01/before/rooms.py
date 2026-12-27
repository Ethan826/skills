"""Free time in a day of bookings."""

DAY = 1440


def free_minutes(bookings):
    return DAY - sum(end - start for start, end in bookings)
