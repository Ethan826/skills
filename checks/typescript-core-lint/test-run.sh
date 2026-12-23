#!/usr/bin/env bash
# Each case gets a pristine fake producer bundle and lock.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
legacy="$repo/checks/effect-v4-lint"
bundle=skills/effect-v4/lint
scratch=$(mktemp -d "${TMPDIR:-/tmp}/typescript-core-lint-test.XXXXXX")
trap 'rm -rf "$scratch"' EXIT
mkdir "$scratch/deps"
cp "$here"/{package.json,bun.lock} "$scratch/deps/"
if ! (cd "$scratch/deps" && BUN_INSTALL_CACHE_DIR="$scratch/deps/cache" bun install --frozen-lockfile >install.log 2>&1); then
  cat "$scratch/deps/install.log"
  exit 1
fi
rm -rf "$scratch/deps/cache"
passed=0
failed=0
setup() {
  r="$scratch/$1/repo"
  c="$scratch/$1/check"
  mkdir -p "$r/$bundle" "$r/checks/effect-v4-lint" "$c"
  cp "$repo/anchors.json" "$r/"
  cp "$repo/$bundle"/*.js "$repo/$bundle/bundle.json" "$r/$bundle/"
  cp "$legacy"/{bundle-preflight.py,consumer-lock.json,versions.ts} "$r/checks/effect-v4-lint/"
  cp "$legacy/consumer-lock.json" "$c/"
}
refresh() {
  python3 "$legacy/plant-bundle-digest.py" "$scratch" "$1" "${2:-refresh-lock}"
  cp "$c/consumer-lock.json" "$r/checks/effect-v4-lint/"
}
plant() {
  cp "$1" "$scratch/original"
  perl -0pi -e "$2" "$1"
  if cmp -s "$1" "$scratch/original"; then
    echo "FAIL planting into $1 changed nothing" >&2
    exit 1
  fi
  refresh "$1"
}
expect() {
  local want=$1 regex=$2 name=$3 status=0
  shift 3
  "$@" >"$scratch/out" 2>&1 || status=$?
  if { { [ "$want" = 0 ] && [ "$status" -eq 0 ]; } ||
       { [ "$want" = fail ] && [ "$status" -ne 0 ]; }; } &&
       grep -Eq "$regex" "$scratch/out"; then
    echo "PASS $name (exit $status)"
    passed=$((passed + 1))
  else
    echo "FAIL $name (exit $status, expected $want and /$regex/)"
    cat "$scratch/out"
    failed=$((failed + 1))
  fi
}
run() { "$here/run.sh" --repo "$r" --deps "$scratch/deps"; }
ok='^typescript-core-lint check: OK \(48 must-fail fixtures \(74 expected reports, 2 expected notices\), 14 clean controls; 53 option refusals, 2 accepted configurations; no Effect; consumer lock\)$'

setup clean
expect 0 "$ok" "clean (fresh install)" "$here/run.sh" --repo "$r"
setup reused
expect 0 "$ok" "clean (reused deps)" run

setup dialect
plant "$r/$bundle/typescript-common.rules.js" 's/Use a named combinator such as Array.prototype.map or reduce\./Use Array.map \/ filter \/ Effect.forEach, not for./'
expect fail 'default/src/domain/for\.ts: expected no-restricted-syntax "Use a named combinator' "Effect wording in generic fixture" run

setup validation
plant "$r/$bundle/typescript-profile.js" 's/if \(coreLayers.includes\(name\) && \(value === "effect" \|\| value.startsWith\("effect\/"\)\)\)/if (false)/'
expect fail 'expected refusal for externalImports\.domain\[0\]' "core Effect import validation removed" run

setup imports-effect
printf '\nimport "effect"\n' >>"$r/$bundle/typescript-common.rules.js"
refresh "$r/$bundle/typescript-common.rules.js"
expect fail "(Cannot find (module|package).*effect|Could not resolve.*effect|Cannot resolve.*effect)" "Effect import fails module resolution" run
if ! grep -Fq 'FAIL: bundle module resolution' "$scratch/out"; then
  echo "FAIL Effect mutant did not reach module loading"
  failed=$((failed + 1))
fi

for module in typescript-common.rules.js typescript-profile.js; do
  setup "digest-${module}"
  printf '\n// Unreviewed bytes\n' >>"$r/$bundle/$module"
  expect fail "bundle-digest-mismatch: $module" "$module digest mismatch" run
done

setup lock
printf '\n// Consistent producer rewrite\n' >>"$r/$bundle/typescript-profile.js"
refresh "$r/$bundle/typescript-profile.js" keep-lock
expect fail 'consumer-lock-mismatch' "independent consumer lock" run

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
