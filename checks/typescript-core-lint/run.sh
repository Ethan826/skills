#!/usr/bin/env bash
# Check the plain TypeScript profile in an isolated consumer.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
deps=""
verbose=0
while [ $# -gt 0 ]; do
  case $1 in
    --repo) repo=$(cd "${2:?--repo needs a directory}" && pwd); shift 2 ;;
    --deps) deps=$(cd "${2:?--deps needs a directory}" && pwd); shift 2 ;;
    --verbose) verbose=1; shift ;;
    *) echo "usage: run.sh [--repo DIR] [--deps DIR] [--verbose]" >&2; exit 2 ;;
  esac
done

fail() { echo "typescript-core-lint check: FAIL: $*" >&2; exit 1; }
legacy="$repo/checks/effect-v4-lint"
bundle="$repo/skills/effect-v4/lint"
work=$(mktemp -d "${TMPDIR:-/tmp}/typescript-core-lint-check.XXXXXX")
trap 'rm -rf "$work"' EXIT
python3 "$legacy/bundle-preflight.py" "$bundle" || fail "bundle preflight"
mkdir "$work/bundle"
cp "$bundle"/*.js "$bundle/bundle.json" "$work/bundle/"
python3 "$legacy/bundle-preflight.py" "$work/bundle" || fail "consumer bundle preflight"
python3 - "$work/bundle" "$legacy/consumer-lock.json" <<'PY' || fail "consumer-lock-mismatch"
import hashlib
import json
import pathlib
import sys

bundle = pathlib.Path(sys.argv[1])
actual = [
    {"file": file.name, "sha256": hashlib.sha256(file.read_bytes()).hexdigest()}
    for file in sorted(bundle.iterdir())
]
if actual != json.loads(pathlib.Path(sys.argv[2]).read_text()):
    sys.exit("consumer-lock-mismatch")
PY
cp "$here"/{package.json,bun.lock,expected.json,lint.ts,options.ts,no-effect.ts} "$work/"
cp "$legacy/versions.ts" "$work/"
cp -R "$here/fixtures" "$work/"
cd "$work"
if [ -n "$deps" ]; then
  [ -d "$deps/node_modules" ] || fail "--deps has no node_modules"
  ln -s "$deps/node_modules" node_modules
elif ! BUN_INSTALL_CACHE_DIR="$work/cache" bun install --frozen-lockfile >install.log 2>&1; then
  cat install.log >&2
  fail "bun install --frozen-lockfile"
fi
if [ "$verbose" -eq 1 ]; then du -sh "$work" >&2; fi
[ ! -e node_modules/effect ] && [ ! -L node_modules/effect ] || fail "effect is installed"
bun --no-install versions.ts "$repo/anchors.json" package.json node_modules || fail "versions disagree"
bun --no-install no-effect.ts || fail "bundle module resolution"
option_summary=$(bun --no-install options.ts) || fail "option validation"
bun node_modules/typescript/bin/tsc --noEmit -p fixtures/definition-replacements/tsconfig.json || fail "definition fixture types"
fixture_summary=$(bun --no-install lint.ts) || fail "lint fixtures"
echo "typescript-core-lint check: OK ($fixture_summary; $option_summary; no Effect; consumer lock)"
