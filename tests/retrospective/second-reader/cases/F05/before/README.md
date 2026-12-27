# Rooms

`free_minutes(bookings)` returns how many minutes of a day (0 to 1440) are free.

A list of bookings is valid when it has exactly 12 bookings `(start, end)` in whole minutes, each lasts from 15 to 90 minutes, they are in order, none overlap, and there are at least 5 minutes between one and the next.
