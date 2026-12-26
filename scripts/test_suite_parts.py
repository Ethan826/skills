import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
VERIFIER = ROOT / "scripts" / "suite_parts.py"


def make_log(part, parts=3, overrides=None):
    overrides = overrides or {}
    lines = ["CI is unset"]
    passed = 0
    for number in range(1, 8):
        if overrides.get(number, number % parts == part):
            lines.extend([f"CASE {number} RUN sample {number}", f"CASE {number} PASS sample {number}"])
            passed += 1
        else:
            lines.append(f"CASE {number} SKIP sample {number}")
    lines.append(f"SUITE part={part}/{parts} cases=7 passed={passed} failed=0 skipped={7 - passed}")
    return "\n".join(lines) + "\n"


class SuitePartsTests(unittest.TestCase):
    def setUp(self):
        self.logs = [make_log(part) for part in range(3)]

    def verify(self, logs, parts=3):
        with tempfile.TemporaryDirectory() as directory:
            paths = []
            for index, log in enumerate(logs):
                path = Path(directory) / f"part-{index}.log"
                path.write_text(log, encoding="utf-8")
                paths.append(path)
            return subprocess.run(
                [sys.executable, VERIFIER, str(parts), *paths],
                capture_output=True,
                text=True,
            )

    def assert_invalid(self, logs, message):
        result = self.verify(logs)
        self.assertEqual(result.returncode, 1, result)
        self.assertEqual(result.stdout, "")
        self.assertIn(message, result.stderr)

    def test_valid_logs(self):
        for parts, logs in ((3, self.logs[::-1]), (1, [make_log(0, 1)])):
            with self.subTest(parts=parts):
                result = self.verify(logs, parts)
                self.assertEqual(result.returncode, 0, result)
                self.assertEqual(result.stdout, "7\n")

    def test_log_count(self):
        self.assert_invalid(self.logs + [self.logs[0]], "expected 3 logs, got 4")
        self.assert_invalid(self.logs[:-1], "expected 3 logs, got 2")

    def test_distinct_parts(self):
        self.logs[2] = self.logs[1]
        self.assert_invalid(self.logs, "part-2.log: duplicate part 1/3")

    def test_case_skipped_by_all_parts(self):
        self.logs[1] = make_log(1, overrides={7: False})
        self.assert_invalid(self.logs, "must RUN case 7")

    def test_case_run_in_two_parts(self):
        self.logs[0] = make_log(0, overrides={5: True})
        self.assert_invalid(self.logs, "must SKIP case 5")

    def test_parts_exchange_cases(self):
        self.logs[1] = make_log(1, overrides={1: False, 2: True})
        self.logs[2] = make_log(2, overrides={1: True, 2: False})
        self.assert_invalid(self.logs, "must RUN case 1")

    def test_missing_result(self):
        self.logs[1] = self.logs[1].replace("CASE 7 PASS sample 7\n", "")
        self.assert_invalid(self.logs, "case 7 (sample 7) is missing its PASS")

    def test_result_matches_run(self):
        passed = "CASE 5 PASS sample 5\n"
        for replacement in (passed * 2, "CASE 4 PASS sample 5\n", "CASE 5 PASS sample 4\n"):
            with self.subTest(replacement=replacement):
                logs = self.logs.copy()
                logs[2] = logs[2].replace(passed, replacement)
                self.assert_invalid(logs, "case 5 (sample 5)")

    def test_failure_after_pass(self):
        passed = "CASE 5 PASS sample 5\n"
        self.logs[2] = self.logs[2].replace(passed, passed + "CASE 5 FAIL sample 5\n")
        self.assert_invalid(self.logs, "case 5 (sample 5) failed")

    def test_parts_list_same_cases(self):
        first = "CASE 1 SKIP sample 1\n"
        second = "CASE 2 SKIP sample 2\n"
        for changed in (
            self.logs[0].replace(first, "CASE 1 SKIP renamed\n"),
            self.logs[0].replace(first + second, second + first),
        ):
            with self.subTest(changed=changed):
                self.assert_invalid([changed, *self.logs[1:]], "case 1")

    def test_suite_finished(self):
        self.assert_invalid([log.split("CASE 6 ")[0] for log in self.logs], "part-0.log")
        self.logs[2] = self.logs[2].split("SUITE ")[0]
        self.assert_invalid(self.logs, "part-2.log: log must end with a SUITE record")

    def test_counts_agree(self):
        self.logs[0] = self.logs[0].replace("passed=2", "passed=3")
        self.assert_invalid(self.logs, "part-0.log: SUITE counts disagree")

    def test_empty_input(self):
        self.assert_invalid([""] * 3, "part-0.log: log must end with a SUITE record")
        self.assert_invalid(
            [f"SUITE part={part}/3 cases=0 passed=0 failed=0 skipped=0\n" for part in range(3)],
            "part-0.log: log lists no cases",
        )

    def test_usage(self):
        for args in ([], ["0"], ["17"], ["03"], ["x"]):
            with self.subTest(args=args):
                result = subprocess.run(
                    [sys.executable, VERIFIER, *args], capture_output=True, text=True
                )
                self.assertEqual(result.returncode, 2, result)
                self.assertIn("Usage:", result.stderr)


class SuiteArgumentTests(unittest.TestCase):
    def test_invalid_parts_do_not_install(self):
        invalid = [
            ["--part"],
            *(
                ["--part", part]
                for part in ("0/0", "4/4", "-1/4", "+1/4", "08/16", "00/4", "0/17", "x", "1/4/2")
            ),
            ["--part", "1/4", "extra"],
            ["--unknown"],
        ]
        with tempfile.TemporaryDirectory() as directory:
            bun = Path(directory) / "bun"
            bun.write_text('#!/bin/sh\nprintf "%s\\n" "$*" >> "$BUN_CALLS"\nexit 91\n', encoding="utf-8")
            bun.chmod(0o755)
            for suite in ("effect-v4-lint", "typescript-core-lint"):
                for index, args in enumerate(invalid):
                    with self.subTest(suite=suite, args=args):
                        calls = Path(directory) / f"{suite}-{index}.calls"
                        env = {**os.environ, "PATH": f"{directory}:{os.environ['PATH']}", "BUN_CALLS": str(calls)}
                        result = subprocess.run(
                            ["bash", ROOT / "checks" / suite / "test-run.sh", *args],
                            capture_output=True,
                            text=True,
                            env=env,
                        )
                        self.assertFalse(calls.exists(), result)
                        self.assertEqual(result.returncode, 2, result)
                        self.assertIn("Usage:", result.stderr)


if __name__ == "__main__":
    unittest.main()
