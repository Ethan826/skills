"""Split a lint test suite by case, and check the parts afterwards.

shard.py make <suite dir> <n> <k>   write shard.sh, which runs the cases whose number mod n is k
shard.py verify <logs dir> <n>      every case ran once and passed, in each suite and mode
"""
import pathlib
import re
import sys

MARK = "\nsetup clean\n"
# Lines that the suites look for again after one case. A skipped case leaves them.
AFTER = (
    "FAIL: bundle module resolution",
    "effective config differs: skipped: no-restricted-syntax",
    'src/domain/throw.ts: expected no-restricted-syntax "Use Effect.fail with a tagged error, not throw"',
)


def make(directory, n, k):
    text = (directory / "test-run.sh").read_text()
    assert text.count(MARK) == 1, "no single place for the hook"
    after = "\n".join(AFTER)
    hook = f"""
eval "real_$(declare -f expect)"
case_no=0
expect() {{
  case_no=$((case_no + 1))
  if [ $((case_no % {n})) -eq {k} ]; then
    echo "CASE $case_no RUN $3"
    real_expect "$@"
  else
    echo "CASE $case_no SKIP $3"
    cat >"$scratch/out" <<'SKIPPED'
{after}
SKIPPED
  fi
}}
"""
    (directory / "shard.sh").write_text(text.replace(MARK, hook + MARK))


def verify(logs, n):
    bad = False
    for suite in ("typescript-core-lint", "effect-v4-lint"):
        for mode in ("unset", "ci"):
            parts = sorted(logs.glob(f"**/{suite}-{mode}-*.txt"))
            names, runs, passed, failed = [], [], 0, 0
            for part in parts:
                text = part.read_text()
                cases = re.findall(r"^CASE (\d+) (RUN|SKIP) (.*)$", text, re.M)
                names.append([(number, name) for number, _, name in cases])
                runs += [number for number, state, _ in cases if state == "RUN"]
                passed += len(re.findall(r"^PASS ", text, re.M))
                failed += len(re.findall(r"^FAIL ", text, re.M))
            total = len(names[0]) if names else 0
            ok = (len(parts) == n[suite] and total > 0 and all(x == names[0] for x in names)
                  and sorted(map(int, runs)) == list(range(1, total + 1))
                  and passed == total and failed == 0)
            bad |= not ok
            print(f"{'OK  ' if ok else 'FAIL'} {suite} {mode}: parts={len(parts)} cases={total} "
                  f"ran={len(runs)} pass={passed} fail={failed}")
    sys.exit(bad)


if sys.argv[1] == "make":
    make(pathlib.Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]))
else:
    verify(pathlib.Path(sys.argv[2]), {"typescript-core-lint": int(sys.argv[3]), "effect-v4-lint": int(sys.argv[4])})
