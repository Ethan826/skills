"""The wait before each new try of a charge."""


def wait_tenths(attempt, jitter):
    """Tenths of a second before try `attempt` (1 to 3), with jitter 0 to 15."""
    return 10 * 2**attempt + jitter
