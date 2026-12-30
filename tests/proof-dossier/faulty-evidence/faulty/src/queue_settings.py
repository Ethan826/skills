"""Settings of the queue that we buy. The queue applies them."""

DAY = 86_400
REDELIVER_FOR = 14 * DAY  # an unacknowledged message comes back for this long
