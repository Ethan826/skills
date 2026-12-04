#!/usr/bin/env python3
"""Spelling gate: American spelling in every tracked text file.

The British forms are the `words` of the humanized-prose-review rule
`british-spelling` (skills/humanized-prose-review/scripts/tell_rules.json),
so the linter and this gate share one list. The files are listed with git
ls-files and filtered by suffix (Markdown, Python, shell, TypeScript,
JavaScript, JSON, YAML, TOML, text). A form matches in lower case,
capitalized or in capitals when no letter stands before it and no
lower-case letter after it, so for a listed `word`, `wordLine` and `Word`
match and `words` does not (the list holds plurals as their own entries).

The rules file is the list's home and is not read. Tests take their
British forms from the list, so they need no exemption. There is no other
exemption.

Usage: python3 scripts/spelling_gate.py [--root DIR]
Exit 0 prints "spelling gate: N files, OK". Exit 1 prints one
"path:line: form (use american)" line per finding, and also when the
list or the file list is empty.

Blind spot: it knows only the listed words, not a dictionary, and a
quotation of a British source would fail it; quote such a source in a
file it does not read, or paraphrase it.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

RULES = Path("skills/humanized-prose-review/scripts/tell_rules.json")
SUFFIXES = (".md", ".py", ".sh", ".ts", ".js", ".mjs", ".json", ".yml",
            ".yaml", ".toml", ".txt")


def words_of(rules_text):
    rules = json.loads(rules_text)
    rule = next(r for r in rules if r["id"] == "british-spelling")
    return [(w["british"], w["american"]) for w in rule["words"]]


def pattern_of(british):
    forms = (british, british[:1].upper() + british[1:], british.upper())
    return re.compile("(?<![A-Za-z])(?:%s)(?![a-z])" % "|".join(forms))


def findings_in(path, text, words):
    compiled = [(british, american, pattern_of(british))
                for british, american in words]
    found = []
    for number, line in enumerate(text.split("\n"), start=1):
        for british, american, pattern in compiled:
            if pattern.search(line):
                found.append("%s:%d: %s (use %s)" % (path, number, british, american))
    return found


def list_files(root):
    out = subprocess.run(["git", "-C", str(root), "ls-files"], capture_output=True,
                         text=True, check=True).stdout.splitlines()
    return sorted(f for f in out
                  if f.endswith(SUFFIXES) and Path(f) != RULES)


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=".")
    root = Path(parser.parse_args(argv).root)
    words = words_of((root / RULES).read_text(encoding="utf-8"))
    files = list_files(root)
    found = []
    for rel in files:
        path = root / rel
        if path.is_file():
            found += findings_in(rel, path.read_text(encoding="utf-8"), words)
    for line in found:
        print(line)
    if not words or not files or found:
        print("spelling gate: %d files, %d words, %d findings, FAIL"
              % (len(files), len(words), len(found)))
        return 1
    print("spelling gate: %d files, OK" % len(files))
    return 0


if __name__ == "__main__":
    sys.exit(main())
