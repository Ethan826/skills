"""Payment worker. See docs/design.md."""

MAX_TRIES = 5


class ProviderError(Exception):
    """The provider did not confirm the charge."""


def charge_with_retry(provider, message):
    for attempt in range(1, MAX_TRIES + 1):
        try:
            return provider.charge(message["card"], message["cents"], key=message["id"])
        except ProviderError:
            if attempt == MAX_TRIES:
                raise


def handle(message, charges, provider, queue):
    if message["id"] not in charges:
        charges[message["id"]] = charge_with_retry(provider, message)
    queue.acknowledge(message)
