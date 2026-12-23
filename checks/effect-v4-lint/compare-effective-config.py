"""Compare the candidate's canonical settings with the legacy oracle."""

import json
import pathlib
import sys


def compare(expected_path, actual_path):
    expected_bytes = pathlib.Path(expected_path).read_bytes()
    actual_bytes = pathlib.Path(actual_path).read_bytes()
    if expected_bytes == actual_bytes:
        return True
    expected = json.loads(expected_bytes)
    actual = json.loads(actual_bytes)
    for file in sorted(expected.keys() | actual.keys()):
        before = expected.get(file, {})
        after = actual.get(file, {})
        if file not in expected or file not in actual:
            print(f"effective config differs: {file}: missing or extra file", file=sys.stderr)
        for rule in sorted(before.get("rules", {}).keys() | after.get("rules", {}).keys()):
            if before.get("rules", {}).get(rule) != after.get("rules", {}).get(rule):
                print(f"effective config differs: {file}: {rule}", file=sys.stderr)
        if before.get("linterOptions") != after.get("linterOptions"):
            print(f"effective config differs: {file}: linterOptions", file=sys.stderr)
    print("legacy effective config differs byte for byte", file=sys.stderr)
    return False


if __name__ == "__main__":
    sys.exit(0 if compare(*sys.argv[1:]) else 1)
