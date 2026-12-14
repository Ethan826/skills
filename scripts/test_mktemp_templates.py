"""Repository check: every `mktemp -d` in a tracked shell script under
skills/ and checks/ passes a template under ${TMPDIR:-/tmp}.

On macOS, `mktemp -d` with no template ignores TMPDIR and writes under
/var/folders/.../T, which a sandbox that allows only TMPDIR refuses
(maintenance tranche, v2.2.0, ruling 5). A shell script is a tracked
file ending in .sh, or one whose first line is a shebang naming sh, bash
or zsh. Comment lines are skipped, and a backslash-newline is removed,
both characters, as the shell removes it. Each call's arguments are
split with shlex in POSIX mode and checked by their values, so quoting
such as `mktemp "-d"` does not hide a flag.

Run from the repository root: python3 -m unittest discover -s scripts
"""
import re
import shlex
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHEBANG = re.compile(r"#!\s*\S*/(?:env\s+)?(?:ba|z)?sh\b")
# A mktemp call and its arguments, up to the end of the command.
CALL = re.compile(r"\bmktemp\b([^)|;&\n]*)")
# The template's value once the shell has removed its quotes.
TEMPLATE = re.compile(r"^\$\{TMPDIR:-/tmp\}/[A-Za-z0-9._-]+\.XXXXXX$")


def tracked_shell_scripts(root):
    out = subprocess.run(["git", "-C", str(root), "ls-files", "-z", "--", "skills", "checks"],
                         check=True, capture_output=True).stdout
    scripts = []
    for raw in out.split(b"\0"):
        if not raw:
            continue
        rel = raw.decode("utf-8")
        path = root / rel
        if not path.is_file():
            continue
        if rel.endswith(".sh"):
            scripts.append(rel)
            continue
        with open(path, "rb") as handle:
            first = handle.readline().decode("utf-8", "replace")
        if SHEBANG.match(first):
            scripts.append(rel)
    return sorted(scripts)


def logical_lines(text):
    """(line number, line) for each command line outside comment lines.
    A backslash-newline is removed outright, both characters, as the
    shell removes it; the number is the line where the command starts."""
    physical = text.split("\n")
    result = []
    index = 0
    while index < len(physical):
        number, line = index + 1, physical[index]
        index += 1
        if line.lstrip().startswith("#"):
            continue
        while line.endswith("\\") and index < len(physical):
            line = line[:-1] + physical[index]
            index += 1
        result.append((number, line))
    return result


def argument_values(args):
    """The values the shell passes for the argument text, quotes removed
    (shlex, POSIX mode), or None when the text does not parse."""
    try:
        return shlex.split(args, comments=False, posix=True)
    except ValueError:
        return None


def makes_directory(values):
    """True when the argument values ask for a directory. Text that does
    not parse counts as a directory call, so the checker never passes a
    call it cannot read."""
    if values is None:
        return True
    for value in values:
        if value == "--directory":
            return True
        if value.startswith("-") and not value.startswith("--") and "d" in value[1:]:
            return True
    return False


def directory_calls(text):
    """(line number, argument text) for each mktemp call that makes a
    directory, outside comment lines. A command continued over lines
    counts at the line where it starts."""
    calls = []
    for number, line in logical_lines(text):
        for match in CALL.finditer(line):
            args = match.group(1)
            if makes_directory(argument_values(args)):
                calls.append((number, args))
    return calls


def good_call(args):
    """True when the call passes exactly -d and a template under
    ${TMPDIR:-/tmp}."""
    values = argument_values(args)
    return (values is not None and len(values) == 2 and values[0] == "-d"
            and TEMPLATE.match(values[1]) is not None)


def bad_calls(text):
    return [(number, args) for number, args in directory_calls(text) if not good_call(args)]


class MktempTemplates(unittest.TestCase):
    def test_the_checker_rejects_a_bare_call_and_accepts_the_template(self):
        self.assertEqual(bad_calls('WORK=$(mktemp -d)\n'), [(1, " -d")])
        self.assertEqual(bad_calls('work="$(mktemp -d)"\n'), [(1, " -d")])
        self.assertEqual(len(bad_calls('x=$(mktemp -d -t name)\n')), 1)
        self.assertEqual(len(bad_calls('x=$(mktemp -d "/tmp/name.XXXXXX")\n')), 1)
        self.assertEqual(bad_calls('x=$(mktemp -d "${TMPDIR:-/tmp}/name.XXXXXX")\n'), [])
        self.assertEqual(bad_calls('x=$(mktemp -d "${TMPDIR:-/tmp}/name.XXXXXX") || exit 2\n'),
                         [])
        self.assertEqual(bad_calls('# a mktemp -d work directory\n'), [])
        self.assertEqual(bad_calls('f=$(mktemp)\n'), [])

    def test_a_call_continued_over_lines_is_checked(self):
        # A backslash line continuation between mktemp and -d: the bare
        # call is reported at the line where the command starts.
        self.assertEqual(len(bad_calls('x=1\nWORK=$(mktemp \\\n  -d)\n')), 1)
        self.assertEqual(bad_calls('x=1\nWORK=$(mktemp \\\n  -d)\n')[0][0], 2)
        self.assertEqual(len(bad_calls('WORK=$(mktemp \\\n\\\n -d -t name)\n')), 1)
        self.assertEqual(
            bad_calls('WORK=$(mktemp \\\n  -d "${TMPDIR:-/tmp}/name.XXXXXX")\n'), [])
        self.assertEqual(
            bad_calls('WORK=$(mktemp -d \\\n  "${TMPDIR:-/tmp}/name.XXXXXX")\n'), [])

    def test_a_flag_split_by_a_backslash_newline_is_checked(self):
        # The shell removes a backslash-newline outright, so -\<newline>d
        # is the flag -d (review mxnao4lt-gww5o3:F2).
        self.assertEqual(len(bad_calls('WORK=$(mktemp -\\\nd)\n')), 1)
        self.assertEqual(bad_calls('x=1\nWORK=$(mktemp -\\\nd)\n')[0][0], 2)

    def test_a_quoted_flag_is_checked(self):
        # Quotes are removed before mktemp sees its arguments (review
        # mxnao4lt-gww5o3:F2).
        self.assertEqual(len(bad_calls('WORK=$(mktemp "-d")\n')), 1)
        self.assertEqual(len(bad_calls("WORK=$(mktemp '-d')\n")), 1)
        self.assertEqual(len(bad_calls('WORK=$(mktemp "--directory")\n')), 1)
        self.assertEqual(len(bad_calls('WORK=$(mktemp -"d" -t name)\n')), 1)
        # The template is still accepted however it is quoted.
        self.assertEqual(bad_calls('x=$(mktemp "-d" "${TMPDIR:-/tmp}/name.XXXXXX")\n'), [])
        self.assertEqual(bad_calls('x=$(mktemp -d \\\n"${TMPDIR:-/tmp}/name.XXXXXX")\n'), [])

    def test_the_scan_finds_the_scripts_and_their_calls(self):
        scripts = tracked_shell_scripts(ROOT)
        self.assertIn("skills/proof-dossier/check-axioms.sh", scripts)
        self.assertIn("checks/purescript-gotchas/run.sh", scripts)
        self.assertIn("skills/inline-plan-execution/scripts/task-start", scripts)
        calls = sum(len(directory_calls((ROOT / rel).read_text(encoding="utf-8")))
                    for rel in scripts)
        self.assertGreaterEqual(calls, 15)

    def test_every_mktemp_directory_has_a_tmpdir_template(self):
        bad = []
        for rel in tracked_shell_scripts(ROOT):
            for number, args in bad_calls((ROOT / rel).read_text(encoding="utf-8")):
                bad.append("%s:%d: mktemp%s" % (rel, number, args))
        self.assertEqual(bad, [])


if __name__ == "__main__":
    unittest.main()
