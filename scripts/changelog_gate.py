#!/usr/bin/env python3
"""Changelog gate: CHANGELOG.md has only SemVer release headings, newest
first, and no unreleased section.

Every push to main is a release, so main never has an "Unreleased"
section. The gate reads CHANGELOG.md (UTF-8) at --root, by default the
repository that holds this script, and never reads git tags.

Lines inside fenced code blocks are skipped. A fence opens on a line of
up to three spaces and then three or more backticks or tildes, and closes
on a later line of up to three spaces, at least as many of the same
character and nothing else but spaces. A fence still open at the end of
the file is a finding at its opener.

A release heading is a line, outside fences, whose first three
characters are exactly "## ". Each is judged by the first rule that
matches:

1. "## v2026.12.07", the legacy date heading: at most once, below every
   SemVer heading, and not counted or compared.
2. "## v" and a date shape, NNNN.NN.NN, with anything after it: a
   finding. This runs before rule 3, so "## v2026.12.11" fails even
   though it parses.
3. "## v" and a version of ASCII letters, digits, ".", "-" and "+" only,
   with nothing after it, that semver.parse accepts: a SemVer heading.
   The ASCII check comes first because the parser accepts non-ASCII
   digits.
4. Anything else, "## Unreleased" in any case included: a finding.

Each SemVer heading must have strictly lower precedence (SemVer 2.0.0
section 11, build metadata ignored) than the SemVer heading above it.
A version that semver.parse accepts but that cannot be compared (a
numeric identifier past Python's integer string limit) is a finding at
its line; it is still a SemVer heading, counted and placed against the
legacy heading, but not compared. A file with no SemVer heading outside
fences is a finding.

Line endings must be LF. A file with a line that ends in a carriage
return (CRLF line endings) is outside the input domain: the gate does
not strip carriage returns, reports one finding at the first such line,
and checks nothing else in that file.

Usage: python3 scripts/changelog_gate.py [--root DIR]
Exit 0 prints "changelog gate: N versions, top vX.Y.Z, OK". Exit 1 prints
one "CHANGELOG.md:LINE: reason" line per finding and a FAIL summary, or a
single line when CHANGELOG.md is missing, cannot be read or is not valid
UTF-8. Line breaks in the path are escaped to keep that line single, and
so is any character the output stream's encoding cannot encode.

Blind spot: it checks headings and their order. It cannot tell whether a
tag exists for a heading or whether a section is accurate. It does not
scan the other forms CommonMark reads as a level-two heading: "##"
followed by a tab, or "##" indented by one to three spaces. A file with
CRLF line endings gets only the line-ending finding, so its headings are
not checked until it is converted to LF. A carriage return alone in the
middle of a line is not a line ending to the gate.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import semver  # noqa: E402

DEFAULT_ROOT = HERE.parent
NAME = "CHANGELOG.md"
LEGACY = "## v2026.12.07"
DATE = re.compile(r"## v[0-9]{4}\.[0-9]{2}\.[0-9]{2}")
SEMVER_HEADING = re.compile(r"## v([A-Za-z0-9.+-]+)")
FENCE_OPEN = re.compile(r" {0,3}(`{3,}|~{3,})")
LINE_BREAKS = "\n\r\v\f\x1c\x1d\x1e\x85  "

NOT_RELEASE = "not a release heading: want '## v' and a SemVer 2.0.0 version, nothing after it"
DATE_FINDING = "date heading: only v2026.12.07 is a legacy date heading"
LEGACY_ABOVE = "legacy heading v2026.12.07 must come after every SemVer heading"
UNCLOSED = "fence opened here never closes"
NONE = "no SemVer release heading outside fences"
CRLF = ("line ends in a carriage return: CRLF line endings are not checked; "
        "convert the file to LF")
UNCOMPARABLE = ("version cannot be compared: a numeric identifier is past "
                "Python's integer string limit")


def _closes(line, char, width):
    return re.fullmatch(r" {0,3}%s{%d,} *" % (re.escape(char), width), line) is not None


def unfenced(lines):
    """Yields (number, line) for lines outside fences, then (opener, None)
    if a fence is still open at the end."""
    fence = None
    for number, line in enumerate(lines, start=1):
        if fence is None:
            match = FENCE_OPEN.match(line)
            if match:
                run = match.group(1)
                fence = (number, run[0], len(run))
            else:
                yield number, line
        elif _closes(line, fence[1], fence[2]):
            fence = None
    if fence is not None:
        yield fence[0], None


def check(text):
    """Returns (versions, findings): versions as [(line, "vX.Y.Z")] in file
    order, findings as [(line, reason)] by line, with line None for the
    missing-version finding last."""
    lines = text.split("\n")
    for number, line in enumerate(lines, start=1):
        if line.endswith("\r"):
            return [], [(number, CRLF)]
    versions, findings = [], []
    legacy_line = None
    previous = None
    for number, line in unfenced(lines):
        if line is None:
            findings.append((number, UNCLOSED))
            continue
        if not line.startswith("## "):
            continue
        if line == LEGACY:
            if legacy_line is None:
                legacy_line = number
            else:
                findings.append((number, "second legacy heading v2026.12.07 (first on line %d)"
                                 % legacy_line))
            continue
        if DATE.match(line):
            findings.append((number, DATE_FINDING))
            continue
        match = SEMVER_HEADING.fullmatch(line)
        try:
            version = semver.parse(match.group(1)) if match else None
        except ValueError:
            version = None
        if version is None:
            findings.append((number, NOT_RELEASE))
            continue
        try:
            # Hashing builds the precedence key that comparison uses, so a
            # version whose key cannot be built fails here, not in a compare.
            hash(version)
        except ValueError:
            # Still a SemVer heading: it counts as a version and for the
            # legacy placement, but it is not compared, and the next
            # heading is compared with the last one that could be.
            findings.append((number, UNCOMPARABLE))
            versions.append((number, "v" + match.group(1)))
            continue
        name = "v" + match.group(1)
        if previous is not None:
            above_line, above_name, above = previous
            if version == above:
                findings.append((number, "%s has equal precedence to %s (line %d); "
                                 "versions must strictly decrease"
                                 % (name, above_name, above_line)))
            elif version > above:
                findings.append((number, "%s is above %s (line %d) in precedence; "
                                 "versions must strictly decrease"
                                 % (name, above_name, above_line)))
        previous = (number, name, version)
        versions.append((number, name))
    if legacy_line is not None and versions and versions[-1][0] > legacy_line:
        findings.append((legacy_line, LEGACY_ABOVE))
    findings.sort(key=lambda finding: finding[0])
    if not versions:
        findings.append((None, NONE))
    return versions, findings


def read(path):
    """The file's text, or raises ValueError with one line saying why not."""
    try:
        data = path.read_bytes()
    except FileNotFoundError:
        raise ValueError("%s not found at %s" % (NAME, path)) from None
    except OSError as error:
        raise ValueError("%s cannot be read at %s: %s"
                         % (NAME, path, error.strerror or error)) from None
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError as error:
        raise ValueError("%s is not valid UTF-8 at %s: byte %d"
                         % (NAME, path, error.start)) from None


def one_line(text, encoding=None):
    """text with every character str.splitlines breaks on escaped, any
    undecodable byte from the path escaped, and any character the output
    encoding (by default stdout's) cannot encode escaped, so it prints as
    one line and never raises."""
    if encoding is None:
        encoding = getattr(sys.stdout, "encoding", None) or "utf-8"
    escaped = "".join(char.encode("unicode_escape").decode("ascii")
                      if char in LINE_BREAKS else char for char in text)
    escaped = escaped.encode("utf-8", "backslashreplace").decode("utf-8")
    return escaped.encode(encoding, "backslashreplace").decode(encoding)


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=str(DEFAULT_ROOT))
    path = Path(parser.parse_args(argv).root) / NAME
    try:
        text = read(path)
    except ValueError as error:
        print("changelog gate: %s" % one_line(str(error)))
        return 1
    versions, findings = check(text)
    for line, reason in findings:
        if line is None:
            print("%s: %s" % (NAME, reason))
        else:
            print("%s:%d: %s" % (NAME, line, reason))
    if findings:
        print("changelog gate: %d versions, %d findings, FAIL" % (len(versions), len(findings)))
        return 1
    print("changelog gate: %d versions, top %s, OK" % (len(versions), versions[0][1]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
