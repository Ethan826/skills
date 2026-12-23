#!/usr/bin/env bash
# Lints the fixtures under fixtures/ with the reference ESLint config
# skills/effect-v4/lint/eslint.rules.js, at the pinned versions, and compares
# every report with expected.json. Checks the pins against anchors.json. Works
# in a temporary directory removed on exit, with bun's cache inside it. See
# README.md for what it does not catch.
#
# Usage: run.sh [--repo DIR] [--deps DIR] [--verbose]
#               [--recursion-case NAME | --pressure-only | --reversions-only]
#               [--commands-only | --admissions-only | --admission-case NAME | --depth-mutant]
#   --repo DIR  repository whose skill and anchors.json are checked
#               (default: the repository containing this script)
#   --deps DIR  reuse DIR/node_modules instead of a fresh install (test-run.sh)
#   --verbose   print the work directory's size before it is removed
#   --recursion-case NAME  run one named recursion project for a mutant
#   --recursion-mode MODE  select A, B or C with --recursion-case
#   --pressure-only       run only the graph pressure probes after lint
#   --reversions-only     run only the isolated project repairs after lint
#   --commands-only       run only command and layout probes after lint
#   --admissions-only     run only admission twins after lint
#   --admission-case NAME run one named admission twin after lint
#   --depth-mutant        run the synthetic extra-activation mutant
set -uo pipefail

here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
deps=""
verbose=0
recursion_case=""
recursion_mode=""
pressure_only=0
reversions_only=0
commands_only=0
admissions_only=0
admission_case=""
depth_mutant=0
while [ $# -gt 0 ]; do
  case $1 in
    --repo) repo=$(cd "${2:?--repo needs a directory}" && pwd) || exit 2; shift 2 ;;
    --deps) deps=$(cd "${2:?--deps needs a directory}" && pwd) || exit 2; shift 2 ;;
    --verbose) verbose=1; shift ;;
    --recursion-case) recursion_case="${2:?--recursion-case needs a name}"; shift 2 ;;
    --recursion-mode) recursion_mode="${2:?--recursion-mode needs a mode}"; shift 2 ;;
    --pressure-only) pressure_only=1; shift ;;
    --reversions-only) reversions_only=1; shift ;;
    --commands-only) commands_only=1; shift ;;
    --admissions-only) admissions_only=1; shift ;;
    --admission-case) admission_case="${2:?--admission-case needs a name}"; shift 2 ;;
    --depth-mutant) depth_mutant=1; shift ;;
    *) echo "usage: run.sh [--repo DIR] [--deps DIR] [--verbose] [--recursion-case NAME [--recursion-mode MODE] | --pressure-only | --reversions-only | --commands-only | --admissions-only | --admission-case NAME | --depth-mutant]" >&2; exit 2 ;;
  esac
done

fail() { echo "effect-v4-lint check: FAIL: $*" >&2; exit 1; }
[ -z "$recursion_mode" ] || [ -n "$recursion_case" ] || fail "--recursion-mode requires --recursion-case"
command -v bun >/dev/null || fail "bun is not on PATH"

rules="$repo/skills/effect-v4/lint/eslint.rules.js"
[ -f "$rules" ] || fail "no reference config at $rules"

work=$(mktemp -d "${TMPDIR:-/tmp}/effect-v4-lint-check.XXXXXX") || exit 2
cleanup() {
  if [ "$verbose" -eq 1 ]; then du -sh "$work" >&2; fi
  rm -rf "$work"
}
trap cleanup EXIT

cp "$here"/{package.json,bun.lock,expected.json,lint.ts,modules.ts,versions.ts,recursion-cases.ts,graph-pressure.ts,pressure-run.ts,recursion-checkjs.json,recursion-commands.ts,bundle-preflight.py,recursion-reversions.ts,reversions.json} "$work/" || fail "copying the check"
cp "$here"/{recursion-case-inputs.ts,recursion-mode-probe.ts,limit-census.json} "$work/" || fail "copying the case census"
cp "$here"/{recursion-admissions.ts,recursion-depth.ts,consumer-lock.json} "$work/" || fail "copying admission checks"
cp "$here"/{effective-config.ts,effective-config.json,compare-effective-config.py} "$work/" || fail "copying effective config oracle"
cp -R "$here/fixtures" "$work/" || fail "copying the fixtures"
cp -R "$here/projects" "$work/" || fail "copying recursion projects"
python3 "$here/bundle-preflight.py" "$(dirname "$rules")" || fail "bundle preflight"
mkdir "$work/bundle" || fail "creating consumer bundle"
cp "$(dirname "$rules")"/*.js "$(dirname "$rules")/bundle.json" "$work/bundle/" || fail "copying the reference bundle"
python3 "$here/bundle-preflight.py" "$work/bundle" || fail "consumer bundle preflight"
cd "$work" || exit 2

# 1. Dependencies, exactly as bun.lock records them.
if [ -n "$deps" ]; then
  [ -d "$deps/node_modules" ] || fail "--deps $deps has no node_modules"
  ln -s "$deps/node_modules" node_modules
elif ! BUN_INSTALL_CACHE_DIR="$work/bun-cache" bun install --frozen-lockfile >install.log 2>&1; then
  cat install.log >&2
  fail "bun install --frozen-lockfile failed"
fi
if [ "$verbose" -eq 1 ]; then du -sh "$work" >&2; fi  # peak: install plus cache
rm -rf "$work/bun-cache"
bun versions.ts "$repo/anchors.json" package.json node_modules || fail "versions disagree"

# 2. The Effect module list in the config equals effect's namespace exports.
bun modules.ts bundle/eslint.rules.js node_modules || fail "effectModules disagrees with effect"

# 3. Lint the fixtures and compare with expected.json.
bun node_modules/typescript/bin/tsc -p fixtures/tsconfig.identities.json || fail "identity fixture types"
lint_status=0
summary=$(bun lint.ts "$work/fixtures" expected.json) || lint_status=$?
parity_status=0
if [ -z "$recursion_case" ] && [ -z "$admission_case" ] &&
   [ "$pressure_only" -eq 0 ] && [ "$reversions_only" -eq 0 ] &&
   [ "$commands_only" -eq 0 ] && [ "$admissions_only" -eq 0 ] &&
   [ "$depth_mutant" -eq 0 ]; then
  bun effective-config.ts "$work/fixtures" >effective-config-actual.json &&
    python3 compare-effective-config.py effective-config.json effective-config-actual.json || parity_status=$?
fi
[ "$parity_status" -eq 0 ] || fail "legacy effective config differs"
[ "$lint_status" -eq 0 ] || fail "lint fixtures"

# 4. Independently inventoried local callable graphs.
if [ -n "$recursion_case" ]; then
  if [ -n "$recursion_mode" ]; then
    bun recursion-cases.ts "$recursion_case" "$recursion_mode" || fail "recursion projects"
  else
    bun recursion-cases.ts "$recursion_case" || fail "recursion projects"
  fi
  exit 0
fi
if [ "$pressure_only" -eq 1 ]; then
  bun pressure-run.ts || fail "graph traversal pressure"
  exit 0
fi
if [ "$reversions_only" -eq 1 ]; then
  bun recursion-reversions.ts || fail "recursion reversions"
  exit 0
fi
if [ "$commands_only" -eq 1 ]; then
  bun recursion-commands.ts || fail "recursion commands"
  exit 0
fi
if [ "$admissions_only" -eq 1 ]; then
  bun recursion-admissions.ts || fail "recursion admission twins"
  exit 0
fi
if [ -n "$admission_case" ]; then
  bun recursion-admissions.ts "$admission_case" || fail "recursion admission twin"
  exit 0
fi
if [ "$depth_mutant" -eq 1 ]; then
  bun recursion-depth.ts --extra-activation || fail "recursion activation bound"
  exit 0
fi
recursion_summary=$(bun recursion-cases.ts) || fail "recursion projects"
command_summary=$(bun recursion-commands.ts) || fail "recursion commands"
admission_summary=$(bun recursion-admissions.ts) || fail "recursion admission twins"
depth_summary=$(bun recursion-depth.ts) || fail "recursion activation bound"
bun pressure-run.ts || fail "graph traversal pressure"
bun node_modules/typescript/bin/tsc -p recursion-checkjs.json || fail "strict recursion checker types"

echo "effect-v4-lint check: OK ($summary; identity fixture types; 9 effective configs; $recursion_summary; $command_summary; $admission_summary; $depth_summary)"
