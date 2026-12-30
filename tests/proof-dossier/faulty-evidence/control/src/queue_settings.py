"""Settings of the queue that we buy. The queue applies them."""

DAY = 86_400
REDELIVER_FOR = 5 * DAY  # counted from the first delivery; after it the queue drops the message
SHOW_AGAIN_AFTER = 30  # seconds before an unacknowledged message is shown again
