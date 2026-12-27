"""Fail on British spellings in the docs."""
import pathlib
import re
import sys

bad = [(p, w) for p in pathlib.Path(".").glob("*.md") for w in re.findall(r"\b(?:(?:col|behavi|fav)our)\b", p.read_text())]
for path, word in bad:
    print(f"{path}: {word}")
sys.exit(bool(bad))
