"""Remembers which messages were charged. See docs/dossier/dedupe.md."""

DAY = 86_400
KEEP_FOR = 7 * DAY


class Dedupe:
    def __init__(self):
        self._seen = {}

    def first_time(self, message_id, now):
        """True if the message was not charged in the last KEEP_FOR seconds."""
        self._seen = {i: t for i, t in self._seen.items() if now - t < KEEP_FOR}
        if message_id in self._seen:
            return False
        self._seen[message_id] = now
        return True
