#!/usr/bin/env bash
# Tests for run.sh. Each case builds a fake repository (the two checked skill
# files and anchors.json) and, where the defect is in the check itself, a copy
# of this directory, plants one defect, and runs run.sh against them. Every
# failing case shares its setup with "clean (reused deps)" and differs from it
# only by the planted defect, so that passing case is the reverted mutant of
# each of them. Usage: test-run.sh  (exit 0 when every case behaves as named)
set -uo pipefail

here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
scratch=$(mktemp -d "${TMPDIR:-/tmp}/effect-v4-test.XXXXXX")
trap 'rm -rf "$scratch"' EXIT

passed=0
failed=0

# One shared install for the cases that pass --deps; its cache is removed
# as soon as the install finishes.
mkdir -p "$scratch/deps"
cp "$here/package.json" "$here/bun.lock" "$scratch/deps/"
if ! (cd "$scratch/deps" && BUN_INSTALL_CACHE_DIR="$scratch/deps/cache" \
      bun install --frozen-lockfile >"$scratch/deps/install.log" 2>&1); then
  cat "$scratch/deps/install.log"
  echo "FAIL  shared dependency install"
  exit 1
fi
rm -rf "$scratch/deps/cache"

# setup NAME: fresh fake repo at $scratch/NAME/repo and check copy at
# $scratch/NAME/check; sets $r and $c.
setup() {
  r="$scratch/$1/repo"
  c="$scratch/$1/check"
  mkdir -p "$r/skills/effect-v4" "$r/skills/readable-functional-code"
  cp "$repo/anchors.json" "$r/"
  cp "$repo/skills/effect-v4/SKILL.md" "$r/skills/effect-v4/"
  cp "$repo/skills/readable-functional-code/typescript.md" "$r/skills/readable-functional-code/"
  mkdir -p "$c"
  (cd "$here" && tar -cf - --exclude node_modules --exclude blocks .) | (cd "$c" && tar -xf -)
}

# expect WANT REGEX NAME CMD...: run CMD; WANT is 0 or "fail" (any non-zero);
# the combined output must match the extended regex REGEX.
expect() {
  local want=$1 re=$2 name=$3 got ok=1
  shift 3
  "$@" >"$scratch/out" 2>&1
  got=$?
  if [ "$want" = 0 ]; then [ "$got" -eq 0 ] || ok=0; else [ "$got" -ne 0 ] || ok=0; fi
  grep -Eq -- "$re" "$scratch/out" || ok=0
  if [ "$ok" -eq 1 ]; then
    echo "PASS  $name (exit $got)"
    passed=$((passed + 1))
  else
    echo "FAIL  $name (wanted exit $want and /$re/, got exit $got)"
    sed 's/^/      /' "$scratch/out"
    failed=$((failed + 1))
  fi
}

ok_re='^effect-v4 check: OK \(13 \+ 8 blocks, 21 must-fail errors, 18 runtime claims hold\)$'
skill=skills/effect-v4/SKILL.md
tsmd=skills/readable-functional-code/typescript.md

# Line number of the Nth ```ts opening fence in FILE.
ts_fence() { grep -n '^```ts$' "$1" | sed -n "${2}p" | cut -d: -f1; }

setup clean
expect 0 "$ok_re" "clean (fresh install)" "$c/run.sh" --repo "$r"

setup clean-deps
expect 0 "$ok_re" "clean (reused deps)" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup v3-name
line=$(ts_fence "$r/$skill" 2)
sed -i.bak "${line}a\\
Effect.catchAll
" "$r/$skill"
expect fail 'blocks/effect-v4-02\.ts\([0-9]+,[0-9]+\): error TS2339' \
  "v3 name in block 02" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup ts-md-new-block-error
line=$(ts_fence "$r/$tsmd" 6)
sed -i.bak "${line}a\\
const typeError: number = \"invalid\"
" "$r/$tsmd"
expect fail 'blocks/typescript-06\.ts\([0-9]+,[0-9]+\): error TS2322' \
  "type error in typescript.md block 06" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup block-removed
open=$(ts_fence "$r/$skill" 12)
close=$(awk -v s="$open" 'NR > s && /^```$/ { print NR; exit }' "$r/$skill")
sed -i.bak "${open},${close}d" "$r/$skill"
expect fail 'expected 13 effect-v4 blocks, found 12' \
  "last effect-v4 block removed" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup ts-md-block-removed
open=$(ts_fence "$r/$tsmd" 8)
close=$(awk -v s="$open" 'NR > s && /^```$/ { print NR; exit }' "$r/$tsmd")
sed -i.bak "${open},${close}d" "$r/$tsmd"
expect fail 'expected 8 typescript blocks, found 7' \
  "typescript.md block removed" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup typescript-fence
line=$(ts_fence "$r/$skill" 1)
sed -i.bak "${line}s/^\`\`\`ts\$/\`\`\`typescript/" "$r/$skill"
expect fail 'untyped-checked fence: .*SKILL\.md line [0-9]+ \(typescript\)' \
  "typescript fence" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup tsx-fence
line=$(ts_fence "$r/$tsmd" 1)
sed -i.bak "${line}s/^\`\`\`ts\$/\`\`\`tsx/" "$r/$tsmd"
expect fail 'untyped-checked fence: .*typescript\.md line [0-9]+ \(tsx\)' \
  "tsx fence" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup unterminated
printf '\n```ts\nconst x = 1\n' >>"$r/$tsmd"
expect fail 'unterminated fence' \
  "unterminated fence" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup orphan-prelude
cp "$c/preludes/effect-v4-13.ts" "$c/preludes/effect-v4-14.ts"
expect fail 'orphan prelude: preludes/effect-v4-14\.ts' \
  "orphan prelude" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup mustfail-fixed
sed -i.bak 's/^Effect\.catchAll$/Effect.catch/' "$c/mustfail-raw/must-fail.ts"
expect fail 'expected 21 must-fail errors, found 20' \
  "must-fail control stops failing" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup mustfail-moved
# The same errors, each moved down: a count-only check would pass.
awk '{ print } /^import / { print "" }' "$c/mustfail-raw/must-fail.ts" >"$c/mf.ts"
mv "$c/mf.ts" "$c/mustfail-raw/must-fail.ts"
expect fail 'must-fail errors differ' \
  "must-fail count kept, lines moved" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup runtime-claim
sed -i.bak 's/^const viaPromise = await Effect.runPromiseExit(Effect.promise(rejecting))$/const viaPromise = await Effect.runPromiseExit(Effect.tryPromise({ try: rejecting, catch: (reason) => new FetchFailed({ reason }) }))/' \
  "$c/runtime/promise-rejection.ts"
expect fail 'FAILS: a rejection in Effect\.promise is a defect' \
  "runtime claim broken" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

# swap FILE OLD NEW: replace the one occurrence of the fixed string OLD in
# FILE with NEW. Fails, without editing, when OLD occurs zero or several
# times, so a planted defect that matches nothing cannot pass as a case.
swap() {
  SWAP_FILE=$1 SWAP_OLD=$2 SWAP_NEW=$3 bun -e '
    const fs = require("node:fs")
    const { SWAP_FILE: file, SWAP_OLD: old, SWAP_NEW: replacement } = process.env
    const text = fs.readFileSync(file, "utf8")
    const count = text.split(old).length - 1
    if (count !== 1) { console.error(`swap: ${old} occurs ${count} times in ${file}`); process.exit(1) }
    fs.writeFileSync(file, text.replace(old, () => replacement))'
}

# mutant NAME FILE OLD NEW REGEX: in a fresh setup, swap OLD for NEW in FILE
# (relative to the check copy) and require run.sh to fail matching REGEX.
mutant() {
  local name=$1 file=$2 old=$3 new=$4 re=$5
  setup "$name"
  if ! swap "$c/$file" "$old" "$new" >"$scratch/out" 2>&1; then
    echo "FAIL  $name (planted defect did not apply)"
    sed 's/^/      /' "$scratch/out"
    failed=$((failed + 1))
    return
  fi
  expect fail "$re" "$name" "$c/run.sh" --repo "$r" --deps "$scratch/deps"
}

# The "Names that changed from 4.1.4 to 4.2.1" rows. Must-fail cases: each
# 4.1.4 form, rewritten in its 4.2.1 form, stops failing, and no other error
# appears, so each line fails for its own reason.
mf=mustfail-raw/must-fail.ts
gone() { printf 'must-fail errors differ: missing \\[%s\\], unexpected \\[\\]' "$1"; }
mutant mf-string-callback "$mf" 'counts.map(String.repeat)' 'counts.map((n) => String.repeat(n))' "$(gone 42:TS2345)"
mutant mf-glob-exclude "$mf" '{ exclude: ["dist/**"] }' '{ root: "." }' "$(gone 43:TS2353)"
mutant mf-glob-dot "$mf" '{ dot: true }' '{ root: "." }' "$(gone 44:TS2353)"
mutant mf-cookies-record "$mf" 'cookies.cookies["session"]' 'cookies.cookies[0]' "$(gone 45:TS7015)"
mutant mf-stdio-layer "$mf" '= RpcServer.layerProtocolStdio' '= RpcServer.layerProtocolStdio()' "$(gone 46:TS2322)"
mutant mf-stdio-make "$mf" 'yield* RpcServer.makeProtocolStdio }' 'yield* RpcServer.makeProtocolStdio() }' "$(gone 47:TS2488)"
mutant mf-rate-limiter "$mf" 'withRateLimiter(client, limits)' 'withRateLimiter(client, { ...limits, failsWith: "RateLimiterError" })' "$(gone 48:TS2322)"
mutant mf-pool-stats "$mf" '{ idle: 0, used: 0, pending: 0' '{ idle: 0, used: 0, acquiring: 0, pending: 0' "$(gone 49:TS2741)"
mutant mf-handler-context "$mf" '{ preliminary: () => Effect.void }' '{ preliminary: () => Effect.void, modelOutput: () => Effect.void }' "$(gone 50:TS2741)"
mutant mf-make-handle "$mf" 'makeHandle(withoutExitStatus)' 'makeHandle({ ...withoutExitStatus, exitStatus: Effect.never })' "$(gone 51:TS2741)"
mutant mf-system-error-tag "$mf" '= { AlreadyExists: "",' '= { AlreadyExists: "", DirectoryNotEmpty: "",' "$(gone 52:TS2741)"
mutant mf-shared-owner "$mf" 'Component.SharedOwner<' 'Component.SharedProvider<' "$(gone 53:TS2694)"
mutant mf-shared-owner-name "$mf" 'Component.Shared.Owner' 'Component.Shared.Provider' "$(gone 54:TS2694)"

# Compile cases: controls/names-4.2.ts stops compiling when a 4.2.1 form is
# swapped back to its 4.1.4 form or a pinned type is changed.
names=controls/names-4.2.ts
names_err() { printf 'controls/names-4\\.2\\.ts\\([0-9]+,[0-9]+\\): error %s' "$1"; }
mutant names-shared-provider "$names" 'Component.SharedProvider<' 'Component.SharedOwner<' "$(names_err TS2694)"
mutant names-stdio-layer "$names" 'RpcServer.layerProtocolStdio()' 'RpcServer.layerProtocolStdio' "$(names_err TS2322)"
mutant names-pool-stats "$names" 'acquiring: 0' 'acquired: 0' "$(names_err TS2353)"
mutant names-rate-limiter-plain "$names" 'With<HttpClientError.HttpClientError | RateLimiter.RateLimiterError>' 'With<RateLimiter.RateLimiterError>' "$(names_err TS2345)"
mutant names-rate-limiter-narrowed "$names" '...limits, failsWith: "RateLimiterError"' '...limits, failsWith: "HttpClientError"' "$(names_err TS2345)"

# Runtime cases: each claim in runtime/names-4.2.ts fails when the value it
# expects is changed, and the claim count catches a deleted claim.
rt=runtime/names-4.2.ts
mutant rt-string-dual "$rt" '=== "abab"' '=== "ab"' 'FAILS: String\.repeat, startsWith, replace and padStart run at once'
mutant rt-string-callback "$rt" '=== "x,xx"' '=== "x,x"' 'FAILS: a unary wrapper around String\.repeat'
mutant rt-yaml-result "$rt" 'bad.failure._tag === "EncodingError"' 'bad.failure._tag === "SyntaxError"' 'FAILS: Yaml\.parse returns a Result'
mutant rt-yaml-core "$rt" '{ a: "yes", b: "on", c: 17,' '{ a: true, b: true, c: 15,' 'FAILS: Yaml\.parse resolves scalars by YAML 1\.2 core rules'
mutant rt-result-json "$rt" '_tag: "Success", success: 1 }' '_tag: "Success", value: 1 }' 'FAILS: JSON\.stringify of a Result\.Success'
mutant rt-from-env-lazy "$rt" 'JSON.stringify(lookup(lazy))' 'JSON.stringify(lookup(snapshot))' 'FAILS: ConfigProvider\.fromEnv\(\) sees a variable'
mutant rt-from-env-record "$rt" 'lookup(snapshot) === undefined' 'lookup(lazy) === undefined' 'FAILS: ConfigProvider\.fromEnvRecord'
mutant rt-datetime-utc "$rt" '=== Date.UTC(2024, 0, 15))' '=== new Date(2024, 0, 15).getTime())' 'FAILS: DateTime\.make reads a zoneless string as UTC'
mutant rt-number-negative-zero "$rt" '(-0) === "-0"' '(-0) === "0"' 'FAILS: Schema\.NumberFromString encodes -0'
mutant rt-cookies-array "$rt" '=== "abc")' '=== "dark")' 'FAILS: Cookies\.cookies is an array'
mutant rt-claim-deleted "$rt" 'claim("Schema.NumberFromString' 'void ("Schema.NumberFromString' 'expected 18 runtime claims to hold, found 17'
voc=runtime/vocabularies.ts
mutant rt-member-order "$voc" '=== "urgent,low,normal"' '=== "low,normal,urgent"' 'FAILS: memberOrder sorts by the order the members are written'
mutant rt-enum-spread "$voc" '!Schema.is(Wider)("Low")' 'Schema.is(Wider)("Low")' "FAILS: a Schema\.Enum that spreads another's enums"
mutant rt-formatter-quotes "$voc" '"\"low\""' '"low"' 'FAILS: Schema\.toFormatter prints a string member in quotes'
mutant rt-utc-zone run.sh 'TZ=America/New_York bun' 'TZ=UTC bun' 'FAILS: DateTime\.make reads a zoneless string as UTC'

stack=runtime/stack-safe-idioms.ts
mutant rt-array-unfold-result "$stack" 'values.length === 100_000' 'values.length === 99_999' 'FAILS: Array\.unfold builds the complete sequence'
mutant rt-array-unfold-steps "$stack" 'arraySteps === 100_001' 'arraySteps === 100_000' 'FAILS: Array\.unfold builds the complete sequence'
mutant rt-reduce-result "$stack" 'left === 282_060_600' 'left === 50_098_119' 'FAILS: Array\.reduce folds the sequence'
mutant rt-reduce-calls "$stack" 'leftCalls === 100_000' 'leftCalls === 99_999' 'FAILS: Array\.reduce folds the sequence'
mutant rt-reduce-right-result "$stack" 'right === 50_098_119' 'right === 282_060_600' 'FAILS: Array\.reduceRight folds the sequence'
mutant rt-reduce-right-calls "$stack" 'rightCalls === 100_000' 'rightCalls === 99_999' 'FAILS: Array\.reduceRight folds the sequence'
mutant rt-iterable-unfold-result "$stack" 'last === 99_999' 'last === 99_998' 'FAILS: Iterable\.unfold yields the complete sequence'
mutant rt-iterable-unfold-prefix "$stack" 'while (!exhausted)' 'while (!exhausted && iterableCount < 100_000)' 'FAILS: Iterable\.unfold yields the complete sequence'

# The effect pin, read from package.json so these cases follow a version bump,
# and another published version to move it to (4.1.2, or 4.1.3 if the pin is
# 4.1.2). A planted edit that matches nothing leaves the case passing, so the
# pin is checked to be a plain version first.
pin=$(sed -n 's/^ *"effect": "\([0-9]*\.[0-9]*\.[0-9]*\)",\{0,1\}$/\1/p' "$here/package.json")
case $pin in
  [0-9]*.[0-9]*.[0-9]*) ;;
  *) echo "FAIL  cannot read the effect pin from package.json"; exit 1 ;;
esac
other=4.1.2
[ "$pin" = 4.1.2 ] && other=4.1.3
pin_re=$(printf '%s' "$pin" | sed 's/\./\\./g')
other_re=$(printf '%s' "$other" | sed 's/\./\\./g')

setup anchor-bumped
sed -i.bak "s/\"id\": \"effect-v4\/effect\", \(.*\)\"version\": \"$pin_re\"/\"id\": \"effect-v4\/effect\", \1\"version\": \"$other\"/" "$r/anchors.json"
expect fail "anchors\\.json effect-v4/effect says $other_re, package\\.json pins $pin_re" \
  "anchors.json bumped, package.json not" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup package-bumped-deps
sed -i.bak "s/\"effect\": \"$pin_re\"/\"effect\": \"$other\"/" "$c/package.json"
sed -i.bak "s/\"version\": \"$pin_re\", \"row\": \"effect\"/\"version\": \"$other\", \"row\": \"effect\"/g" "$r/anchors.json"
expect fail "installed effect is $pin_re, package\\.json pins $other_re" \
  "package.json and anchors bumped, deps not (reused deps)" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

setup package-bumped-fresh
sed -i.bak "s/\"effect\": \"$pin_re\"/\"effect\": \"$other\"/" "$c/package.json"
sed -i.bak "s/\"version\": \"$pin_re\", \"row\": \"effect\"/\"version\": \"$other\", \"row\": \"effect\"/g" "$r/anchors.json"
expect fail 'bun install --frozen-lockfile failed' \
  "package.json and anchors bumped, bun.lock not (fresh install)" "$c/run.sh" --repo "$r"

setup range-pin
sed -i.bak 's/"vitest": "5\.1\.0"/"vitest": "^5.1.0"/' "$c/package.json"
expect fail 'package\.json pins vitest to "\^5\.1\.0", not an exact version' \
  "range pin in package.json" "$c/run.sh" --repo "$r" --deps "$scratch/deps"

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
