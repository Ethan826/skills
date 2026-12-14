"""Tests for changelog_gate.py: must-fail cases, each with a passing twin
that differs only in the defect, near misses and a scan minimum
(gate-integrity). Every negative case asserts the finding's line and
reason."""
import contextlib
import io
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SCRIPT = HERE / "changelog_gate.py"
sys.path.insert(0, str(HERE))
import changelog_gate as gate  # noqa: E402

NOT_RELEASE = "not a release heading: want '## v' and a SemVer 2.0.0 version, nothing after it"
DATE = "date heading: only v2026.12.07 is a legacy date heading"
LEGACY_ABOVE = "legacy heading v2026.12.07 must come after every SemVer heading"
UNCLOSED = "fence opened here never closes"
NONE = "no SemVer release heading outside fences"
CRLF = ("line ends in a carriage return: CRLF line endings are not checked; "
        "convert the file to LF")
UNCOMPARABLE = ("version cannot be compared: a numeric identifier is past "
                "Python's integer string limit")


def higher(this, above, line):
    return ("%s is above %s (line %d) in precedence; versions must strictly decrease"
            % (this, above, line))


def equal(this, above, line):
    return ("%s has equal precedence to %s (line %d); versions must strictly decrease"
            % (this, above, line))


def second_legacy(first):
    return "second legacy heading v2026.12.07 (first on line %d)" % first


def doc(*headings):
    """A changelog with a three-line intro and one four-line block per
    heading: heading i (from 0) is on line 5 + 4 * i."""
    text = "# Changelog\n\nIntro.\n"
    for heading in headings:
        text += "\n%s\n\n- An entry.\n" % heading
    return text


def line_of(index):
    return 5 + 4 * index


def run_main(argv):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = gate.main(argv)
    return code, out.getvalue()


def run_fixture(text):
    """Runs main on a temporary CHANGELOG.md holding text, byte for byte."""
    with tempfile.TemporaryDirectory() as room:
        Path(room, "CHANGELOG.md").write_bytes(text.encode("utf-8"))
        return run_main(["--root", room])


def diagnostic(line, reason):
    if line is None:
        return "CHANGELOG.md: %s" % reason
    return "CHANGELOG.md:%d: %s" % (line, reason)


class Base(unittest.TestCase):
    def assertFindings(self, text, expected):
        """check returns exactly the expected findings, and main exits 1
        printing exactly their diagnostic lines and a FAIL summary that
        counts them."""
        self.assertEqual(gate.check(text)[1], expected)
        code, out = run_fixture(text)
        self.assertEqual(code, 1, out)
        lines = out.splitlines()
        self.assertEqual(lines[:-1], [diagnostic(line, reason) for line, reason in expected])
        self.assertRegex(lines[-1], r"^changelog gate: \d+ versions, %d findings, FAIL$"
                         % len(expected))

    def assertPasses(self, text, versions=None):
        found_versions, findings = gate.check(text)
        self.assertEqual(findings, [])
        if versions is not None:
            self.assertEqual([v for _, v in found_versions], versions)
        code, out = run_fixture(text)
        self.assertEqual(code, 0, out)
        self.assertEqual(out, "changelog gate: %d versions, top %s, OK\n"
                         % (len(found_versions), found_versions[0][1]))

    def assertPair(self, bad, good, expected):
        """bad fails with exactly the expected findings; good, its twin,
        passes."""
        self.assertFindings(bad, expected)
        self.assertPasses(good)


class Headings(Base):
    # Row: a valid changelog passes with the summary line.
    def test_valid_changelog_passes_with_summary_line(self):
        with tempfile.TemporaryDirectory() as room:
            Path(room, "CHANGELOG.md").write_text(
                doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"), encoding="utf-8")
            code, out = run_main(["--root", room])
        self.assertEqual(code, 0)
        self.assertEqual(out, "changelog gate: 2 versions, top v1.1.0, OK\n")

    # Row: `## Unreleased` as the top heading is reported with its line.
    def test_unreleased_top_heading_is_reported(self):
        self.assertPair(doc("## Unreleased", "## v1.0.0"),
                        doc("## v1.1.0", "## v1.0.0"),
                        [(line_of(0), NOT_RELEASE)])

    # Row: `## unreleased` lower in the file is reported.
    def test_unreleased_lower_in_file_any_case_is_reported(self):
        for heading in ("## unreleased", "## UNRELEASED", "## Unreleased"):
            with self.subTest(heading=heading):
                self.assertPair(doc("## v1.1.0", "## v1.0.0", heading, "## v0.9.0"),
                                doc("## v1.1.0", "## v1.0.0", "## v0.9.5", "## v0.9.0"),
                                [(line_of(2), NOT_RELEASE)])

    # Row: `## v1.1.0` above `## v1.1.0` is not strictly decreasing.
    def test_repeated_version_is_reported(self):
        self.assertPair(doc("## v1.1.0", "## v1.1.0", "## v1.0.0"),
                        doc("## v1.1.0", "## v1.0.5", "## v1.0.0"),
                        [(line_of(1), equal("v1.1.0", "v1.1.0", line_of(0)))])

    def test_rise_after_a_fall_is_reported(self):
        self.assertPair(doc("## v1.1.0", "## v1.0.0", "## v1.1.0"),
                        doc("## v1.1.0", "## v1.0.0", "## v0.9.0"),
                        [(line_of(2), higher("v1.1.0", "v1.0.0", line_of(1)))])

    # Row: `## v1.0.0` above `## v1.1.0` is reported; numeric, not string, order.
    def test_rising_versions_are_reported(self):
        self.assertPair(doc("## v1.0.0", "## v1.1.0"),
                        doc("## v1.1.0", "## v1.0.0"),
                        [(line_of(1), higher("v1.1.0", "v1.0.0", line_of(0)))])

    def test_numeric_order_near_miss(self):
        self.assertPair(doc("## v1.9.0", "## v1.10.0"),
                        doc("## v1.10.0", "## v1.9.0"),
                        [(line_of(1), higher("v1.10.0", "v1.9.0", line_of(0)))])

    # Row: a pre-release ranks below its release.
    def test_prerelease_below_its_release(self):
        self.assertPair(doc("## v1.2.0-rc.1", "## v1.2.0"),
                        doc("## v1.2.0", "## v1.2.0-rc.1"),
                        [(line_of(1), higher("v1.2.0", "v1.2.0-rc.1", line_of(0)))])

    # Row: `## v1.1` and `## 1.1.0` are each reported.
    def test_short_version_and_missing_v_are_reported(self):
        for heading in ("## v1.1", "## 1.1.0", "## v01.1.0", "## V1.1.0"):
            with self.subTest(heading=heading):
                self.assertPair(doc("## v2.0.0", heading, "## v1.0.0"),
                                doc("## v2.0.0", "## v1.1.0", "## v1.0.0"),
                                [(line_of(1), NOT_RELEASE)])

    # Row: `## v1.1.0 (beta)` is reported.
    def test_trailing_text_is_reported(self):
        self.assertPair(doc("## v2.0.0", "## v1.1.0 (beta)", "## v1.0.0"),
                        doc("## v2.0.0", "## v1.1.0", "## v1.0.0"),
                        [(line_of(1), NOT_RELEASE)])

    # Row: `## v2026.12.07` after SemVer headings passes, not counted;
    # above `## v1.0.0` it is reported.
    def test_legacy_heading_after_semver_passes_and_above_fails(self):
        self.assertPasses(doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"),
                          versions=["v1.1.0", "v1.0.0"])
        self.assertPair(doc("## v1.1.0", "## v2026.12.07", "## v1.0.0"),
                        doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"),
                        [(line_of(1), LEGACY_ABOVE)])

    def test_legacy_heading_at_top_is_reported(self):
        self.assertPair(doc("## v2026.12.07", "## v1.0.0"),
                        doc("## v1.0.0", "## v2026.12.07"),
                        [(line_of(0), LEGACY_ABOVE)])

    # Row: `## v2026.12.20` anywhere is reported.
    def test_other_date_heading_is_reported_anywhere(self):
        date = "## v2026.12.20"
        cases = (
            (doc(date, "## v1.0.0"), doc("## v1.1.0", "## v1.0.0"), 0),
            (doc("## v2.0.0", date, "## v1.0.0"),
             doc("## v2.0.0", "## v1.1.0", "## v1.0.0"), 1),
            (doc("## v1.1.0", "## v1.0.0", date),
             doc("## v1.1.0", "## v1.0.0", "## v0.1.0"), 2),
            (doc("## v1.1.0", "## v1.0.0", "## v2026.12.07", date),
             doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"), 3),
        )
        for bad, good, index in cases:
            with self.subTest(index=index):
                self.assertPair(bad, good, [(line_of(index), DATE)])

    def test_date_heading_with_a_suffix_is_reported(self):
        # These parse as SemVer, so a date rule that matched the whole line
        # only would let them through as versions above v1.0.0.
        for date, twin in (("## v2026.12.20-rc.1", "## v1.1.0-rc.1"),
                           ("## v2026.12.20+build.1", "## v1.1.0+build.1"),
                           ("## v2026.12.07-rc.1", "## v1.1.0-rc.1")):
            with self.subTest(heading=date):
                self.assertPair(doc(date, "## v1.0.0"),
                                doc(twin, "## v1.0.0"),
                                [(line_of(0), DATE)])

    # Maintenance tranche (v2.2.0), from the semver-gate session: a suffix
    # that starts with a digit is still a suffix, so `## v2026.12.200` is a
    # date heading. A date rule with a negative lookahead for a third digit
    # would judge it as SemVer v2026.12.200 and pass it. The twin differs
    # only in the minor field's width, which makes it not date-shaped.
    def test_date_heading_with_a_digit_suffix_is_reported(self):
        self.assertPair(doc("## v2026.12.200", "## v1.0.0"),
                        doc("## v2026.1.200", "## v1.0.0"),
                        [(line_of(0), DATE)])

    # Review mxkrxsp9 F3: the date shape takes ASCII digits only, and two
    # in each of the last two fields. A non-ASCII digit makes the line a
    # generic invalid heading, not a date heading; a one-digit final field
    # is not date-shaped, so the line is judged as SemVer.
    def test_date_shape_is_ascii_digits_two_in_the_last_field(self):
        self.assertPair(doc("## v2026.12.2٠", "## v1.0.0"),
                        doc("## v2026.12.2", "## v1.0.0"),
                        [(line_of(0), NOT_RELEASE)])
        self.assertPasses(doc("## v2026.12.2", "## v1.0.0"),
                          versions=["v2026.12.2", "v1.0.0"])

    # Review mxksd5nk F1: the date shape takes exactly four digits in the
    # first field and exactly two in the second. A three- or five-digit
    # major, or a one- or three-digit minor, is not date-shaped, so the
    # line is judged as SemVer and passes. Each near miss is the passing
    # twin of a date heading that differs only in that field's width.
    def test_date_shape_field_widths_are_exact(self):
        for date, near_miss in (("## v2026.12.20", "## v999.12.20"),
                                ("## v2026.12.20", "## v12026.12.20"),
                                ("## v2026.12.20", "## v2026.2.20"),
                                ("## v2026.12.20", "## v2026.123.20")):
            with self.subTest(heading=near_miss):
                self.assertPair(doc(date, "## v1.0.0"),
                                doc(near_miss, "## v1.0.0"),
                                [(line_of(0), DATE)])
                self.assertPasses(doc(near_miss, "## v1.0.0"),
                                  versions=[near_miss[3:], "v1.0.0"])

    # Review mxksxc22 F1: the date rule is about the shape, not the year or
    # month of the two date releases. Each heading varies the year, the
    # month, or both, away from 2026 and 12, and is reported at the top and
    # in the middle; its passing twin puts a SemVer version in its place.
    def test_date_rejection_is_not_tied_to_2026_or_december(self):
        for date in ("## v2025.12.20", "## v2027.12.07", "## v2026.01.20",
                     "## v2026.11.07", "## v1999.06.30", "## v2030.10.15"):
            with self.subTest(heading=date, place="top"):
                self.assertPair(doc(date, "## v1.0.0"),
                                doc("## v1.1.0", "## v1.0.0"),
                                [(line_of(0), DATE)])
            with self.subTest(heading=date, place="middle"):
                self.assertPair(doc("## v2.0.0", date, "## v1.0.0"),
                                doc("## v2.0.0", "## v1.1.0", "## v1.0.0"),
                                [(line_of(1), DATE)])

    # Review mxksxc22 F2: the legacy heading is the exact line. The same
    # heading with trailing whitespace is a date heading, reported at its
    # line after valid releases; its twin is the exact legacy heading.
    def test_legacy_heading_with_trailing_whitespace_is_a_date_heading(self):
        for heading in ("## v2026.12.07 ", "## v2026.12.07\t", "## v2026.12.07  "):
            with self.subTest(heading=heading):
                self.assertPair(doc("## v1.1.0", "## v1.0.0", heading),
                                doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"),
                                [(line_of(2), DATE)])

    # Row: an arbitrary `## Notes` is reported; deeper headings are ignored.
    def test_other_level_two_heading_is_reported(self):
        self.assertPair(doc("## v1.1.0", "## Notes", "## v1.0.0"),
                        doc("## v1.1.0", "### Notes", "## v1.0.0"),
                        [(line_of(1), NOT_RELEASE)])

    def test_deeper_and_level_one_headings_are_ignored(self):
        self.assertPasses(doc("## v1.1.0", "### v9.9.9", "#### Unreleased",
                              "# Unreleased", "## v1.0.0"),
                          versions=["v1.1.0", "v1.0.0"])

    # Review mxksd5nk F2: only a line whose first three characters are
    # exactly "## " is a release heading. CommonMark also reads up to three
    # spaces before "##", or a tab after it, as a level-two heading; the
    # gate does not scan those (its blind spot). Each such line passes, and
    # its twin with the literal "## " prefix is reported.
    def test_indented_and_tab_level_two_headings_are_not_scanned(self):
        cases = []
        for rest, reason in (("Unreleased", NOT_RELEASE),
                             ("v9.9.9", higher("v9.9.9", "v1.1.0", line_of(0)))):
            for prefix in (" ## ", "  ## ", "   ## ", "##\t", " ##\t"):
                cases.append((prefix + rest, "## " + rest, reason))
        for unscanned, scanned, reason in cases:
            with self.subTest(heading=unscanned):
                self.assertPasses(doc("## v1.1.0", unscanned, "## v1.0.0"),
                                  versions=["v1.1.0", "v1.0.0"])
                self.assertFindings(doc("## v1.1.0", scanned, "## v1.0.0"),
                                    [(line_of(1), reason)])

    # Row: build metadata is accepted and ignored for precedence.
    def test_build_metadata_passes(self):
        self.assertPasses(doc("## v1.1.0+build.5", "## v1.0.0"),
                          versions=["v1.1.0+build.5", "v1.0.0"])

    def test_build_metadata_only_difference_is_equal_precedence(self):
        self.assertPair(doc("## v1.1.0+a", "## v1.1.0+b"),
                        doc("## v1.1.0+a", "## v1.0.0+b"),
                        [(line_of(1), equal("v1.1.0+b", "v1.1.0+a", line_of(0)))])

    # Row: trailing space, tab and a non-ASCII digit are each reported.
    def test_trailing_whitespace_and_non_ascii_digit_are_reported(self):
        cases = (("## v1.1.0 ", "## v1.1.0"),
                 ("## v1.1.0\t", "## v1.1.0"),
                 ("## v1.1.1٤", "## v1.1.14"))
        for bad, good in cases:
            with self.subTest(heading=bad):
                self.assertPair(doc("## v2.0.0", bad, "## v1.0.0"),
                                doc("## v2.0.0", good, "## v1.0.0"),
                                [(line_of(1), NOT_RELEASE)])

    def test_semver_parse_alone_accepts_the_non_ascii_digit(self):
        # Why the gate checks ASCII first: the parser takes it as 1.1.14.
        self.assertEqual(gate.semver.parse("1.1.1٤"), gate.semver.parse("1.1.14"))

    # Row: two legacy headings are reported at the second.
    def test_second_legacy_heading_is_reported(self):
        self.assertPair(doc("## v1.1.0", "## v1.0.0", "## v2026.12.07", "## v2026.12.07"),
                        doc("## v1.1.0", "## v1.0.0", "## v2026.12.07"),
                        [(line_of(3), second_legacy(line_of(2)))])

    # Ruling R9: a version that parses but cannot be compared is a finding.
    @unittest.skipUnless(getattr(sys, "get_int_max_str_digits", lambda: 0)(),
                         "this Python has no integer string limit")
    def test_identifier_past_the_integer_limit_is_reported(self):
        limit = sys.get_int_max_str_digits()
        self.assertPair(doc("## v1.0.0-" + "9" * (limit + 1), "## v1.0.0-2"),
                        doc("## v1.0.0-" + "9" * limit, "## v1.0.0-2"),
                        [(line_of(0), UNCOMPARABLE)])

    @unittest.skipUnless(getattr(sys, "get_int_max_str_digits", lambda: 0)(),
                         "this Python has no integer string limit")
    def test_uncomparable_version_still_counts_past_the_integer_limit(self):
        # Review mxkrgtyu F1, the reviewer's case: legacy heading above a
        # version past the limit gives the R9 finding and the legacy
        # placement finding, and no missing-version finding.
        limit = sys.get_int_max_str_digits()
        self.assertFindings(doc("## v2026.12.07", "## v1.0.0-" + "9" * (limit + 1)),
                            [(line_of(0), LEGACY_ABOVE), (line_of(1), UNCOMPARABLE)])
        self.assertFindings(doc("## v2026.12.07", "## v1.0.0-" + "9" * limit),
                            [(line_of(0), LEGACY_ABOVE)])

    def test_comparison_failure_is_a_finding_on_any_python(self):
        # The same path without depending on the interpreter's limit: an
        # identifier whose precedence key cannot be built.
        with self.broken_key():
            self.assertPair(doc("## v1.1.0", "## v1.0.0-broken", "## v1.0.0-2"),
                            doc("## v1.1.0", "## v1.0.0-fixed", "## v1.0.0-2"),
                            [(line_of(1), UNCOMPARABLE)])

    def test_uncomparable_version_still_counts_on_any_python(self):
        # Review mxkrgtyu F1: an uncomparable heading is still a SemVer
        # heading. Alone, it gives no missing-version finding; below the
        # legacy heading, the legacy placement finding still appears.
        with self.broken_key():
            self.assertPair(doc("## v1.0.0-broken"),
                            doc("## v1.0.0-fixed"),
                            [(line_of(0), UNCOMPARABLE)])
            self.assertFindings(doc("## v2026.12.07", "## v1.0.0-broken"),
                                [(line_of(0), LEGACY_ABOVE), (line_of(1), UNCOMPARABLE)])
            self.assertFindings(doc("## v2026.12.07", "## v1.0.0-fixed"),
                                [(line_of(0), LEGACY_ABOVE)])
            self.assertPair(doc("## v1.0.0-broken", "## v2026.12.07"),
                            doc("## v1.0.0-fixed", "## v2026.12.07"),
                            [(line_of(0), UNCOMPARABLE)])
            # The summary counts it.
            code, out = run_fixture(doc("## v1.1.0", "## v1.0.0-broken"))
            self.assertEqual(code, 1)
            self.assertEqual(out.splitlines()[-1], "changelog gate: 2 versions, 1 findings, FAIL")

    @staticmethod
    def broken_key():
        real = gate.semver._identifier_key

        def key(identifier):
            if identifier == "broken":
                raise ValueError("cannot convert")
            return real(identifier)

        return mock.patch.object(gate.semver, "_identifier_key", key)

    # Row: `## v2026.12.11` is reported as the top heading and as the last.
    def test_v2026_12_11_is_a_date_heading_top_and_last(self):
        heading = "## v2026.12.11"
        self.assertPair(doc(heading, "## v1.0.0"),
                        doc("## v1.1.0", "## v1.0.0"),
                        [(line_of(0), DATE)])
        self.assertPair(doc("## v1.1.0", "## v1.0.0", heading),
                        doc("## v1.1.0", "## v1.0.0", "## v0.1.0"),
                        [(line_of(2), DATE)])


class Fences(Base):
    # Row: a heading inside a fence is ignored; an unclosed fence is reported.
    FENCED = ("# Changelog\n"        # 1
              "\n"                   # 2
              "## v1.1.0\n"          # 3
              "\n"                   # 4
              "```text\n"            # 5
              "## v9.9.9\n"          # 6
              "```\n"                # 7
              "\n"                   # 8
              "## v1.0.0\n")         # 9

    def test_heading_inside_fence_is_ignored(self):
        self.assertPasses(self.FENCED, versions=["v1.1.0", "v1.0.0"])
        unfenced = self.FENCED.replace("```text\n", "\n").replace("```\n", "\n")
        self.assertFindings(unfenced, [(6, higher("v9.9.9", "v1.1.0", 3))])

    def test_unclosed_fence_after_a_release_is_reported(self):
        unclosed = self.FENCED.replace("```\n", "\n")
        self.assertPair(unclosed, self.FENCED, [(5, UNCLOSED)])

    # Row: fence closing rules.
    def test_four_backticks_are_not_closed_by_three(self):
        text = ("## v1.1.0\n"     # 1
                "````\n"          # 2
                "```\n"           # 3
                "## v9.9.9\n"     # 4
                "````\n"          # 5
                "## v1.0.0\n")    # 6
        self.assertPasses(text, versions=["v1.1.0", "v1.0.0"])
        # Twin: with three-backtick fences, line 3 closes the fence.
        self.assertFindings(text.replace("````", "```"),
                            [(4, higher("v9.9.9", "v1.1.0", 1)), (5, UNCLOSED)])

    def test_tilde_fence_is_not_closed_by_backticks(self):
        text = ("## v1.1.0\n"     # 1
                "~~~\n"           # 2
                "```\n"           # 3
                "## v9.9.9\n"     # 4
                "~~~\n"           # 5
                "## v1.0.0\n")    # 6
        self.assertPasses(text, versions=["v1.1.0", "v1.0.0"])
        # Twin: with backtick fences, line 3 closes the fence.
        self.assertFindings(text.replace("~~~", "```"),
                            [(4, higher("v9.9.9", "v1.1.0", 1)), (5, UNCLOSED)])
        self.assertFindings("## v1.0.0\n~~~\n```\n", [(2, UNCLOSED)])

    def test_closer_with_trailing_text_does_not_close(self):
        self.assertPair("## v1.0.0\n```\n``` x\n",
                        "## v1.0.0\n```\n```  \n",
                        [(2, UNCLOSED)])

    # Review mxkrgtyu F3: the closer may be indented up to three spaces and
    # wider than its opener; four spaces or a trailing tab do not close.
    def test_indented_closer_wider_than_its_opener_closes(self):
        text = ("## v1.1.0\n"     # 1
                "```\n"           # 2
                "## v9.9.9\n"     # 3
                "   `````\n"      # 4
                "## v1.0.0\n")    # 5
        self.assertPasses(text, versions=["v1.1.0", "v1.0.0"])
        for closer in ("  ````", " ````", "```` "):
            with self.subTest(closer=closer):
                self.assertPasses(text.replace("   `````", closer),
                                  versions=["v1.1.0", "v1.0.0"])

    def test_closer_indented_four_spaces_does_not_close(self):
        good = "## v1.1.0\n```\n## v9.9.9\n   ```\n## v1.0.0\n"
        self.assertPair(good.replace("   ```", "    ```"), good, [(2, UNCLOSED)])

    def test_closer_with_trailing_tab_does_not_close(self):
        good = "## v1.1.0\n```\n## v9.9.9\n```  \n## v1.0.0\n"
        self.assertPair(good.replace("```  ", "```\t"), good, [(2, UNCLOSED)])
        self.assertPair(good.replace("```  ", "``` \t"), good, [(2, UNCLOSED)])

    # Review mxkrxsp9 F2: two backticks or two tildes do not open a fence,
    # so the headings after them are still scanned.
    def test_two_character_marker_is_not_a_fence(self):
        for marker in ("``", "~~", "``text", "  ~~"):
            with self.subTest(marker=marker):
                text = "## v1.1.0\n%s\n## v1.0.0\n" % marker
                self.assertPasses(text, versions=["v1.1.0", "v1.0.0"])
                # The release below the marker is scanned: a defect there
                # is reported, and its twin above passes.
                self.assertPair("## v1.1.0\n%s\n## Unreleased\n" % marker, text,
                                [(3, NOT_RELEASE)])

    def test_four_space_indent_is_not_a_fence(self):
        self.assertPasses("## v1.1.0\n    ```\n## v1.0.0\n", versions=["v1.1.0", "v1.0.0"])
        self.assertFindings("## v1.1.0\n   ```\n## v1.0.0\n", [(2, UNCLOSED)])

    # Row: the only SemVer heading inside a fence counts as none.
    def test_only_semver_heading_inside_fence_is_none(self):
        self.assertPair("# Changelog\n\n```\n## v1.0.0\n```\n",
                        "# Changelog\n\n\n## v1.0.0\n\n",
                        [(None, NONE)])


class LineEndings(Base):
    # Ruling R8: CRLF is outside the input domain; one finding, at the
    # first line that ends in a carriage return, and nothing else checked.
    def test_crlf_file_is_reported_once_at_its_first_line(self):
        good = doc("## v1.1.0", "## v1.0.0")
        self.assertPair(good.replace("\n", "\r\n"), good, [(1, CRLF)])

    def test_first_carriage_return_is_named_and_nothing_else_is_checked(self):
        # Line 9 ends in a carriage return; the Unreleased heading on
        # line 13 below it is not reported, and no carriage return is
        # stripped to make line 9 pass.
        lines = doc("## v1.1.0", "## v1.0.0", "## Unreleased").split("\n")
        self.assertEqual(lines[line_of(2) - 1], "## Unreleased")
        lines[line_of(1) - 1] += "\r"
        self.assertFindings("\n".join(lines), [(line_of(1), CRLF)])
        self.assertPair(doc("## v1.1.0", "## v1.0.0\r"),
                        doc("## v1.1.0", "## v1.0.0"),
                        [(line_of(1), CRLF)])

    def test_carriage_return_inside_a_fence_is_reported(self):
        good = "## v1.0.0\n```\ncode\n```\n"
        self.assertPair(good.replace("code\n", "code\r\n"), good, [(3, CRLF)])


class Minimum(Base):
    # Row: only the legacy heading, or no `## ` heading, is reported.
    def test_only_legacy_heading_is_reported(self):
        self.assertPair("# Changelog\n\n## v2026.12.07\n",
                        "# Changelog\n\n## v1.0.0\n\n## v2026.12.07\n",
                        [(None, NONE)])

    def test_no_heading_is_reported(self):
        for text in ("# Changelog\n\nText.\n", ""):
            with self.subTest(text=text):
                self.assertFindings(text, [(None, NONE)])
        self.assertPasses("# Changelog\n\n## v1.0.0\n")


class Command(unittest.TestCase):
    def cli(self, args, cwd=None, env=None):
        return subprocess.run([sys.executable, str(SCRIPT)] + args, cwd=cwd, env=env,
                              capture_output=True, text=True)

    # Row: the repository's own CHANGELOG.md passes.
    def test_repository_changelog_passes(self):
        text = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
        versions, findings = gate.check(text)
        self.assertEqual(findings, [])
        names = [v for _, v in versions]
        self.assertGreaterEqual(len(names), 2)
        self.assertIn("v1.0.0", names)
        code, out = run_main(["--root", str(ROOT)])
        self.assertEqual(code, 0)
        self.assertRegex(out, r"^changelog gate: \d+ versions, top v\S+, OK\n$")

    # Row: two distinct defects exit 1 and print both findings. The passing
    # twin differs from the failing file only at the two defects (the top
    # and bottom headings); the middle heading and every other line are
    # unchanged (maintenance tranche, v2.2.0).
    def test_cli_reports_every_finding_and_exits_1(self):
        bad = doc("## Unreleased", "## v1.0.0", "## v1.1.0")
        good = doc("## v1.1.0", "## v1.0.0", "## v0.9.0")
        bad_lines, good_lines = bad.split("\n"), good.split("\n")
        self.assertEqual(len(bad_lines), len(good_lines))
        changed = [number for number, (b, g) in enumerate(zip(bad_lines, good_lines), start=1)
                   if b != g]
        self.assertEqual(changed, [line_of(0), line_of(2)])
        self.assertEqual(good_lines[line_of(1) - 1], bad_lines[line_of(1) - 1])
        self.assertEqual(good_lines[line_of(1) - 1], "## v1.0.0")
        with tempfile.TemporaryDirectory() as room:
            path = Path(room, "CHANGELOG.md")
            path.write_text(bad, encoding="utf-8")
            result = self.cli(["--root", room])
            self.assertEqual(result.returncode, 1)
            self.assertIn("CHANGELOG.md:%d: %s" % (line_of(0), NOT_RELEASE), result.stdout)
            self.assertIn("CHANGELOG.md:%d: %s"
                          % (line_of(2), higher("v1.1.0", "v1.0.0", line_of(1))),
                          result.stdout)
            path.write_text(good, encoding="utf-8")
            result = self.cli(["--root", room])
            self.assertEqual(result.returncode, 0)
            self.assertEqual(result.stdout, "changelog gate: 3 versions, top v1.1.0, OK\n")

    # Row: missing, directory, not UTF-8: exit 1 with one line each.
    def test_unreadable_changelog_exits_1_with_one_line(self):
        with tempfile.TemporaryDirectory() as room:
            cases = {}
            missing = Path(room, "missing")
            missing.mkdir()
            cases["not found"] = missing
            folder = Path(room, "folder")
            (folder / "CHANGELOG.md").mkdir(parents=True)
            cases["cannot be read"] = folder
            binary = Path(room, "binary")
            binary.mkdir()
            (binary / "CHANGELOG.md").write_bytes(b"## v1.0.0\n\xff\xfe\n")
            cases["not valid UTF-8"] = binary
            for words, root in cases.items():
                with self.subTest(case=words):
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 1)
                    output = (result.stdout + result.stderr).splitlines()
                    self.assertEqual(len(output), 1, output)
                    self.assertIn(words, output[0])
                    self.assertNotIn("Traceback", output[0])
            # Passing twins (review mxkrgtyu F4): each root passes once its
            # CHANGELOG.md is a readable UTF-8 file.
            (folder / "CHANGELOG.md").rmdir()
            for words, root in cases.items():
                (root / "CHANGELOG.md").write_bytes(b"## v1.0.0\n")
                with self.subTest(twin=words):
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                    self.assertEqual(result.stdout, "changelog gate: 1 versions, top v1.0.0, OK\n")
                    self.assertEqual(result.stderr, "")

    # Review mxkrgtyu F2: a line break in --root is escaped, so a missing
    # file is still one line; the same root with the file present passes.
    def test_line_break_in_root_stays_on_one_line(self):
        with tempfile.TemporaryDirectory() as room:
            for name in ("a\nb", "a\rb", "a b"):
                root = Path(room, name)
                with self.subTest(root=name):
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 1)
                    output = (result.stdout + result.stderr).splitlines()
                    self.assertEqual(len(output), 1, output)
                    self.assertIn("not found", output[0])
                    self.assertIn(name.encode("unicode_escape").decode("ascii"), output[0])
                    root.mkdir()
                    (root / "CHANGELOG.md").write_bytes(b"## v1.0.0\n")
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                    self.assertEqual(result.stdout, "changelog gate: 1 versions, top v1.0.0, OK\n")

    # Review F2: an error from the read itself, here a path component past
    # the file system's name limit, is one line, not a traceback.
    def test_overlong_root_exits_1_with_one_line(self):
        with tempfile.TemporaryDirectory() as room:
            for root, words in ((Path(room, "x" * 300), "cannot be read"),
                                (Path(room, "x" * 30), "not found")):
                with self.subTest(length=len(root.name)):
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 1)
                    output = (result.stdout + result.stderr).splitlines()
                    self.assertEqual(len(output), 1, output)
                    self.assertIn(words, output[0])
                    self.assertNotIn("Traceback", output[0])
            # Passing twins (review mxkrxsp9 F4): a root at the name limit,
            # and the 30-character root, each holding a valid changelog.
            for root in (Path(room, "y" * 255), Path(room, "x" * 30)):
                with self.subTest(twin=len(root.name)):
                    root.mkdir()
                    (root / "CHANGELOG.md").write_bytes(b"## v1.0.0\n")
                    result = self.cli(["--root", str(root)])
                    self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
                    self.assertEqual(result.stdout, "changelog gate: 1 versions, top v1.0.0, OK\n")
                    self.assertEqual(result.stderr, "")

    # Review mxkrxsp9 F1: a non-ASCII root on an ASCII-only stdout is
    # escaped, not a UnicodeEncodeError; the same root passes once the
    # file is there.
    def test_non_ascii_root_on_ascii_stdout_stays_one_line(self):
        env = dict(os.environ, PYTHONIOENCODING="ascii:strict")
        with tempfile.TemporaryDirectory() as room:
            root = Path(room, "café")
            result = self.cli(["--root", str(root)], env=env)
            self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
            output = (result.stdout + result.stderr).splitlines()
            self.assertEqual(len(output), 1, output)
            self.assertIn("not found", output[0])
            self.assertIn("caf\\xe9", output[0])
            self.assertEqual(result.stderr, "")
            root.mkdir()
            (root / "CHANGELOG.md").write_bytes(b"## v1.0.0\n")
            result = self.cli(["--root", str(root)], env=env)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertEqual(result.stdout, "changelog gate: 1 versions, top v1.0.0, OK\n")
            self.assertEqual(result.stderr, "")

    # Row: with no --root, from another directory, it reads this repository.
    def test_default_root_is_the_repository_not_the_working_directory(self):
        with tempfile.TemporaryDirectory() as room:
            Path(room, "CHANGELOG.md").write_text("## Unreleased\n", encoding="utf-8")
            result = self.cli([], cwd=room)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertRegex(result.stdout, r"^changelog gate: \d+ versions, top v\S+, OK\n$")
        self.assertEqual(gate.DEFAULT_ROOT, ROOT)


if __name__ == "__main__":
    unittest.main()
