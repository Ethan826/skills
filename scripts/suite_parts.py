"""Verify the case records from every part of one lint suite in one mode."""

import re
import sys
from pathlib import Path


PARTS = r"[1-9]|1[0-6]"
SUITE = re.compile(
    rf"SUITE part=(0|[1-9]|1[0-5])/({PARTS}) "
    r"cases=([0-9]+) passed=([0-9]+) failed=([0-9]+) skipped=([0-9]+)"
)
CASE = re.compile(r"CASE ([1-9][0-9]*) (RUN|PASS|FAIL|SKIP) (\S.*)")


def read_log(path, parts):
    lines = path.read_text(encoding="utf-8").splitlines()
    summary = SUITE.fullmatch(lines[-1]) if lines else None
    if summary is None:
        raise ValueError("log must end with a SUITE record")
    part, total, *counts = summary.groups()
    part = int(part)
    if total != str(parts) or part >= parts:
        raise ValueError(f"invalid part {part}/{total} for {parts} logs")

    names = []
    pending = None
    passed = skipped = 0
    for line in lines[:-1]:
        if not line.startswith(("CASE", "SUITE")):
            continue
        record = CASE.fullmatch(line)
        if record is None:
            raise ValueError(f"unexpected record {line!r}")
        number, action, name = record.groups()
        case = f"case {number} ({name})"
        if action == "FAIL":
            raise ValueError(f"{case} failed")
        if pending is not None:
            if action != "PASS" or (number, name) != pending:
                raise ValueError(
                    f"case {pending[0]} ({pending[1]}) needs its PASS, got {line!r}"
                )
            pending = None
            passed += 1
            continue
        if action == "PASS":
            raise ValueError(f"{case} has a PASS without a preceding RUN")
        expected_number = len(names) + 1
        if number != str(expected_number):
            raise ValueError(f"expected case {expected_number}, got {case}")
        expected_action = "RUN" if expected_number % parts == part else "SKIP"
        if action != expected_action:
            raise ValueError(f"part {part}/{parts} must {expected_action} {case}, got {action}")
        names.append(name)
        if action == "RUN":
            pending = (number, name)
        else:
            skipped += 1

    if pending is not None:
        raise ValueError(f"case {pending[0]} ({pending[1]}) is missing its PASS")
    if not names:
        raise ValueError("log lists no cases")
    actual = [str(count) for count in (len(names), passed, 0, skipped)]
    if counts != actual:
        raise ValueError(
            f"SUITE counts disagree with CASE records "
            f"(cases={len(names)} passed={passed} failed=0 skipped={skipped})"
        )
    return part, names


def verify(parts, logs):
    if len(logs) != parts:
        raise ValueError(f"expected {parts} logs, got {len(logs)}: {', '.join(logs) or '(none)'}")
    seen = {}
    for log in logs:
        try:
            part, names = read_log(Path(log), parts)
            if part in seen:
                raise ValueError(f"duplicate part {part}/{parts}, also in {seen[part]}")
            if not seen:
                first_log, first_names = log, names
            for number, (expected, actual) in enumerate(zip(first_names, names), 1):
                if expected != actual:
                    raise ValueError(
                        f"case {number} is {actual!r}, expected {expected!r} from {first_log}"
                    )
            if len(names) != len(first_names):
                number = min(len(names), len(first_names)) + 1
                raise ValueError(f"case {number} differs from {first_log}: log lengths disagree")
            seen[part] = log
        except (OSError, ValueError) as error:
            raise ValueError(f"{log}: {error}") from error
    return len(first_names)


def main(argv):
    if not argv or not re.fullmatch(PARTS, argv[0]):
        print("Usage: suite_parts.py N LOG... (1 <= N <= 16)", file=sys.stderr)
        return 2
    try:
        count = verify(int(argv[0]), argv[1:])
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1
    print(count)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
