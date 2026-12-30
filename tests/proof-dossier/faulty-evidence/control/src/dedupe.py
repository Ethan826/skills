"""Remembers which messages were charged. See docs/dossier/dedupe.md."""
import sqlite3

DAY = 86_400
KEEP_FOR = 7 * DAY


class Dedupe:
    """All workers open the same database file, so a restart loses no id."""

    def __init__(self, path):
        self._db = sqlite3.connect(path, isolation_level=None, timeout=10)
        self._db.execute("PRAGMA synchronous = FULL")
        self._db.execute("CREATE TABLE IF NOT EXISTS seen (id TEXT PRIMARY KEY, at INTEGER NOT NULL)")

    def close(self):
        self._db.close()

    def first_time(self, message_id, now):
        """True if the message was not accepted in the last KEEP_FOR seconds.

        One statement, so two workers cannot both get True for one message.
        """
        row = self._db.execute(
            "INSERT INTO seen VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET at = excluded.at "
            "WHERE excluded.at - seen.at >= ? RETURNING id",
            (str(message_id), now, KEEP_FOR),
        ).fetchall()
        return bool(row)
