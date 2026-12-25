#!/usr/bin/env bash
# Check the plain TypeScript profile in an isolated consumer.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
deps=""
mixed_deps=""
verbose=0
while [ $# -gt 0 ]; do
  case $1 in
    --repo) repo=$(cd "${2:?--repo needs a directory}" && pwd); shift 2 ;;
    --deps) deps=$(cd "${2:?--deps needs a directory}" && pwd); shift 2 ;;
    --mixed-deps) mixed_deps=$(cd "${2:?--mixed-deps needs a directory}" && pwd); shift 2 ;;
    --verbose) verbose=1; shift ;;
    *) echo "usage: run.sh [--repo DIR] [--deps DIR] [--mixed-deps DIR] [--verbose]" >&2; exit 2 ;;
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
python3 "$here/consumer-lock.py" "$work/bundle" "$legacy/consumer-lock.json" || fail "consumer-lock-mismatch"
cp "$here"/{package.json,bun.lock,expected.json,lint.ts,options.ts,no-effect.ts} "$work/"
cp "$legacy/versions.ts" "$work/"
cp -R "$here/fixtures" "$work/"
printf 'export const value = 1\n' > "$work/outside.js"
ln -s ../../outside.js "$work/fixtures/architecture/linked.js"
printf 'import "missing-package"\n' > "$work/outside-importer.ts"
ln -s ../../../../outside-importer.ts "$work/fixtures/architecture/src/domain/outside-importer.ts"
ln -s architecture "$work/fixtures/linked-architecture"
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
lint_failed=0
fixture_summary=$(bun --no-install lint.ts) || lint_failed=1
bun --no-install lint.ts --linked-architecture || lint_failed=1

cp -R "$here/mixed" "$work/"
cd "$work/mixed"
if [ -n "$mixed_deps" ]; then
  [ -d "$mixed_deps/node_modules" ] || fail "--mixed-deps has no node_modules"
  ln -s "$mixed_deps/node_modules" node_modules
elif ! BUN_INSTALL_CACHE_DIR="$work/mixed-cache" bun install --frozen-lockfile >install.log 2>&1; then
  cat install.log >&2
  fail "mixed bun install --frozen-lockfile"
fi
bun --no-install ../versions.ts "$repo/anchors.json" package.json node_modules || fail "mixed versions disagree"
bun node_modules/typescript/bin/tsc --noEmit || fail "mixed fixture types"
mixed_summary=$(bun --no-install ../lint.ts --mixed) || fail "mixed lint fixtures"
bun --no-install ../lint.ts --two-entries || fail "mixed lint with two entries"
[ "$lint_failed" -eq 0 ] || fail "lint fixtures"
echo "typescript-core-lint check: OK ($fixture_summary; $option_summary; no Effect; mixed: $mixed_summary; consumer lock)"
