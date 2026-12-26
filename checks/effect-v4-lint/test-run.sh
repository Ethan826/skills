#!/usr/bin/env bash
# Tests for run.sh. Each case builds a fake repository (the reference config
# and anchors.json) and, where the defect is in the check itself, a copy of
# this directory, plants one defect, and runs run.sh against them. Every
# failing case shares its setup with "clean (reused deps)" and differs from it
# only by the planted defect, so that passing case is the reverted mutant of
# each of them. Exit 0 when every selected case behaves as named.
set -euo pipefail

part=0
parts=1
part_pattern='^(0|[1-9]|1[0-5])/([1-9]|1[0-6])$'
if [ "$#" -ne 0 ]; then
  if [ "$#" -eq 2 ] && [ "$1" = --part ] && [[ $2 =~ $part_pattern ]] &&
     (( ${BASH_REMATCH[1]} < ${BASH_REMATCH[2]} )); then
    part=${BASH_REMATCH[1]}
    parts=${BASH_REMATCH[2]}
  else
    echo "Usage: test-run.sh [--part K/N]" >&2
    exit 2
  fi
fi

here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../.." && pwd)
scratch=$(mktemp -d "${TMPDIR:-/tmp}/effect-v4-lint-test.XXXXXX")
trap 'rm -rf "$scratch"' EXIT

cases=0
passed=0
failed=0
skipped=0

# One shared install for the cases that pass --deps; its cache is removed as
# soon as the install finishes.
mkdir -p "$scratch/deps"
cp "$here/package.json" "$here/bun.lock" "$scratch/deps/"
if ! (cd "$scratch/deps" && BUN_INSTALL_CACHE_DIR="$scratch/deps/cache" \
      bun install --frozen-lockfile >"$scratch/deps/install.log" 2>&1); then
  sed 's/^/      /' "$scratch/deps/install.log"
  echo "FAIL  shared dependency install"
  exit 1
fi
rm -rf "$scratch/deps/cache"

rules=skills/effect-v4/lint/eslint.rules.js
bundle=skills/effect-v4/lint
common="$bundle/typescript-common.rules.js"
concat="$bundle/concat.rule.js"

# setup NAME: fresh fake repo at $scratch/NAME/repo and check copy at
# $scratch/NAME/check; sets $r and $c.
setup() {
  r="$scratch/$1/repo"
  c="$scratch/$1/check"
  mkdir -p "$r/skills/effect-v4/lint"
  cp "$repo/anchors.json" "$r/"
  cp "$repo/$bundle"/*.js "$repo/$bundle/bundle.json" "$r/$bundle/"
  mkdir -p "$c"
  (cd "$here" && tar -cf - --exclude node_modules .) | (cd "$c" && tar -xf -)
}

# plant FILE PERL-EXPR [keep-lock]: apply a perl substitution and fail the case
# setup if it changed nothing, so a stale pattern cannot leave a mutant
# unplanted. Semantic bundle mutants refresh both fake digest inventories.
plant() {
  cp "$1" "$scratch/original"
  perl -0pi -e "$2" "$1"
  if cmp -s "$1" "$scratch/original"; then
    echo "FAIL  planting into $1 changed nothing: $2"
    exit 1
  fi
  case "$1" in
    "$r/$bundle/"*.js)
      # Deliberately changed bytes in a fresh fake repository only.
      # Integrity cases bypass plant or explicitly retain the original lock.
      python3 "$here/plant-bundle-digest.py" "$scratch" "$1" \
        "${3:-refresh-lock}" || exit 1
      ;;
  esac
}

fail_case() {
  printf 'CASE %d FAIL %s\n' "$cases" "$case_name"
  printf '      %s\n' "$1"
  sed 's/^/      /' "$scratch/out"
  failed=$((failed + 1))
}

# expect WANT REGEX NAME CMD...: run CMD in its part; WANT is 0 or "fail";
# the combined output must match the extended regex REGEX.
expect() {
  local want=$1 re=$2 got=0 ok=1
  case_name=$3
  shift 3
  cases=$((cases + 1))
  if (( cases % parts != part )); then
    printf 'CASE %d SKIP %s\n' "$cases" "$case_name"
    skipped=$((skipped + 1))
    return
  fi
  printf 'CASE %d RUN %s\n' "$cases" "$case_name"
  "$@" >"$scratch/out" 2>&1 || got=$?
  if [ "$want" = 0 ]; then [ "$got" -eq 0 ] || ok=0; else [ "$got" -ne 0 ] || ok=0; fi
  grep -Eq -- "$re" "$scratch/out" || ok=0
  if [ "$ok" -eq 1 ]; then
    printf 'CASE %d PASS %s\n' "$cases" "$case_name"
    passed=$((passed + 1))
  else
    fail_case "Wanted exit $want and /$re/, got exit $got"
  fi
}

ok_re='^effect-v4-lint check: OK \(97 must-fail fixtures \(194 expected reports, 4 expected notices\), 25 clean controls; identity fixture types; 9 effective configs; mode A: 96 recursion projects, 187 nodes, 136 edges, 62 cycles, 65 recursion diagnostics; mode B: 96 recursion projects, 187 nodes, 136 edges, 62 cycles, 65 recursion diagnostics; mode C: 96 recursion projects, 187 nodes, 136 edges, 62 cycles, 65 recursion diagnostics; 4 environment/config probes; 172 CLI rule runs; 36 recursion command and consumer-layout cases; 113 admission twins; 2 finite-domain activation checks\)$'
run() { "$c/run.sh" --repo "$r" --deps "$scratch/deps"; }
run_case() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --recursion-case "$1"; }
run_case_mode() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --recursion-case "$1" --recursion-mode "$2"; }
run_pressure() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --pressure-only; }
run_reversions() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --reversions-only; }
run_commands() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --commands-only; }
run_admission() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --admission-case "$1"; }
run_depth_mutant() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --depth-mutant; }

setup clean
expect 0 "$ok_re" "clean (fresh install)" "$c/run.sh" --repo "$r"

setup clean-deps
expect 0 "$ok_re" "clean (reused deps)" run

setup legacy-message-changed
plant "$r/$common" 's/Use Effect.fail with a tagged error, not throw\./Use Effect.fail with a domain error, not throw./'
expect fail 'FAIL: legacy effective config differs' \
  "legacy message changed in shared rules" run
if (( cases % parts == part )) &&
   { ! grep -Eq 'effective config differs: .*: no-restricted-syntax' "$scratch/out" ||
     ! grep -Eq 'src/domain/throw\.ts: expected no-restricted-syntax "Use Effect.fail with a tagged error, not throw"' "$scratch/out"; }; then
  fail_case "Legacy message change did not also fail the legacy fixture"
fi

# Mutants of the reference config: each removes one rule or one entry.
setup no-let-removed
plant "$r/$common" 's/^\s*"functional\/no-let": "error",\n//m'
expect fail 'src/domain/let\.ts: expected functional/no-let' \
  "rule removed: functional/no-let" run

setup magic-numbers-removed
plant "$r/$common" 's/^\s*"\@typescript-eslint\/no-magic-numbers": \["error", \{\n(?:.*\n)*?\s*\}\],\n//m'
expect fail 'src/domain/magic-numbers\.ts: expected @typescript-eslint/no-magic-numbers' \
  "rule removed: no-magic-numbers" run

setup method-removed
plant "$r/$rules" 's/"findLastIndex", //'
expect fail "native-array-iterate\\.ts: expected no-restricted-properties \"'findLastIndex' is restricted\"" \
  "native method removed from the list" run

setup object-freeze-banned
plant "$r/$rules" 's/ allowProperties: \["freeze"\],//'
expect fail 'object-freeze\.ts' "the Object.freeze exception removed" run

setup object-ban-widened
plant "$r/$rules" 's/allowProperties: \["freeze"\]/allowProperties: ["freeze", "assign"]/'
expect fail "native-object\\.ts: expected no-restricted-properties \"'Object\\.assign' is restricted\"" \
  "a second native Object function allowed" run

setup push-banned-by-name
plant "$r/$rules" 's/(const collections = \[\n)/$1  message("CallExpression[callee.property.name=\x27push\x27]", "Use Array.append instead of .push()."),\n/'
expect fail 'pure-push\.ts' "push banned by name, whatever the receiver" run

setup classes-ignored
plant "$r/$common" 's/\{ ignoreClasses: "fieldsOnly" \}/{ ignoreClasses: true }/'
expect fail 'class-push\.ts: expected functional/immutable-data' \
  "array mutation inside a class ignored" run

setup literal-group-removed
plant "$r/$rules" 's/, parsing, literalSchemas, identities\]/, parsing, identities]/'
expect fail 'literals-inline-array\.ts: expected no-restricted-syntax "Schema\.Literals takes a named"' \
  "Schema.Literals ban removed" run

# Each identity alternative is distinguished by an exact report fixture.

setup identity-literal
plant "$r/$rules" 's/Literal\[value=\x27\x27\], //'
expect fail 'src/domain/identity-fallback\.ts: expected no-restricted-syntax' \
  "empty string literal selector removed" run

setup identity-template
plant "$r/$rules" 's/, TemplateLiteral\[expressions\.length=0\]\[quasis\.0\.value\.raw=\x27\x27\]//'
expect fail 'tools/identity-template\.ts: expected no-restricted-syntax' \
  "empty template selector removed" run

setup identity-type-position
plant "$r/$rules" 's/TSLiteralType > \.literal, //'
expect fail 'clean control src/domain/identity-clean\.ts: no-restricted-syntax' \
  "empty string type literal treated as a value" run

setup identity-method-signature
plant "$r/$rules" 's/TSPropertySignature, TSMethodSignature/TSPropertySignature/'
expect fail 'clean control src/domain/identity-clean\.ts: no-restricted-syntax: Use String\.empty\.' \
  "empty string method signature key treated as a value" run

setup identity-array
plant "$r/$rules" 's/ArrayExpression\[elements\.length=0\]/ArrayExpression[elements.length=99]/'
expect fail 'src/domain/identity-array\.ts: expected no-restricted-syntax' \
  "empty array value selector removed" run

setup identity-seed-0
plant "$r/$rules" 's/^    "Literal\[value=0\]\[value=type\(number\)\]",\n//m'
expect fail 'tools/identity-fold-zero\.ts: expected no-restricted-syntax' \
  "fold seed 0 omitted" run

setup identity-seed-1
plant "$r/$rules" 's/^    "Literal\[value=1\]\[value=type\(number\)\]",\n//m'
expect fail 'tools/identity-fold-one\.ts: expected no-restricted-syntax' \
  "fold seed 1 omitted" run

setup identity-seed-true
plant "$r/$rules" 's/^    "Literal\[value=true\]\[value=type\(boolean\)\]",\n//m'
expect fail 'tools/identity-fold-true\.ts: expected no-restricted-syntax' \
  "fold seed true omitted" run

setup identity-seed-false
plant "$r/$rules" 's/^    "Literal\[value=false\]\[value=type\(boolean\)\]",\n//m'
expect fail 'tools/identity-fold-false\.ts: expected no-restricted-syntax' \
  "fold seed false omitted" run

setup identity-seed-string
plant "$r/$rules" 's/^    emptyString,\n//m'
expect fail 'tools/identity-fold-string\.ts: expected no-restricted-syntax' \
  "empty string fold seed omitted" run

setup identity-seed-array
plant "$r/$rules" 's/^    emptyArray,\n//m'
expect fail 'tools/identity-fold-array\.ts: expected no-restricted-syntax' \
  "empty array fold seed omitted" run

setup identity-seed-object
plant "$r/$rules" 's/^    "ObjectExpression\[properties\.length=0\]",\n//m'
expect fail 'tools/identity-fold-object\.ts: expected no-restricted-syntax' \
  "empty object fold seed omitted" run

setup identity-method-seed
plant "$r/$rules" 's/^    `\$\{foldCall\}:not[^\n]+\n//m'
expect fail 'tools/identity-fold-one\.ts: expected no-restricted-syntax' \
  "method seed position omitted" run

setup identity-data-first-seed
plant "$r/$rules" 's/^    `\$\{moduleFold\}\[arguments\.length=3\][^\n]+\n//m'
expect fail 'tools/identity-fold-true\.ts: expected no-restricted-syntax' \
  "data-first seed position omitted" run

setup identity-data-last-seed
plant "$r/$rules" 's/^    `\$\{moduleFold\}\[arguments\.length=2\][^\n]+\n//m'
expect fail 'tools/identity-fold-zero\.ts: expected no-restricted-syntax' \
  "data-last seed position omitted" run

setup identity-reduce
plant "$r/$rules" 's/reduce\|reduceRight/reduceRight/'
expect fail 'tools/identity-fold-one\.ts: expected no-restricted-syntax' \
  "reduce omitted" run

setup identity-reduce-right
plant "$r/$rules" 's/reduce\|reduceRight/reduce/'
expect fail 'tools/identity-fold-right\.ts: expected no-restricted-syntax' \
  "reduceRight omitted" run

setup identity-module-array
plant "$r/$rules" 's/nameRegExp\(\["Array", "Iterable"/nameRegExp(["Iterable"/'
expect fail 'tools/identity-fold-true\.ts: expected no-restricted-syntax' \
  "Array module name omitted" run

setup identity-module-iterable
plant "$r/$rules" 's/nameRegExp\(\["Array", "Iterable"/nameRegExp(["Array"/'
expect fail 'tools/identity-fold-false\.ts: expected no-restricted-syntax' \
  "Iterable module name omitted" run

setup identity-module-array-alias
plant "$r/$rules" 's/, \.\.\.aliasesOf\("Array"\)//'
expect fail 'tools/identity-fold-zero\.ts: expected no-restricted-syntax' \
  "Array alias omitted" run

setup identity-module-iterable-alias
plant "$r/$rules" 's/, \.\.\.aliasesOf\("Iterable"\)//'
expect fail 'tools/identity-fold-iterable-alias\.ts: expected no-restricted-syntax' \
  "Iterable alias omitted" run

setup identity-emptiness-test
plant "$r/$rules" 's/const emptinessTest = "BinaryExpression/const emptinessTest = "NeverExpression/'
expect fail 'tools/identity-emptiness\.ts: expected no-restricted-syntax' \
  "emptiness test message missing" run

setup identity-join-method
plant "$r/$rules" 's/^    `\$\{joinCall\}:not[^\n]+\n//m'
expect fail 'tools/identity-join\.ts: expected no-restricted-syntax' \
  "native join separator omitted" run

setup identity-join-data-first
plant "$r/$rules" 's/^    `\$\{joinCall\}\[callee\.object\.name=\$\{named\("Array"\)\}\]\[arguments\.length=2\][^\n]+\n//m'
expect fail 'tools/identity-join\.ts: expected no-restricted-syntax' \
  "data-first join separator omitted" run

setup identity-join-data-last
plant "$r/$rules" 's/^    `\$\{joinCall\}\[callee\.object\.name=\$\{named\("Array"\)\}\]\[arguments\.length=1\][^\n]+\n//m'
expect fail 'tools/identity-join\.ts: expected no-restricted-syntax' \
  "data-last join separator omitted" run

setup identity-conditional
plant "$r/$rules" 's/const conditionalBranch = "ConditionalExpression/const conditionalBranch = "NeverExpression/'
expect fail 'src/domain/identity-conditional\.ts: expected no-restricted-syntax' \
  "conditional branch message missing" run

setup identity-nullish
plant "$r/$rules" 's/const nullishFallback = "LogicalExpression/const nullishFallback = "NeverExpression/'
expect fail 'src/runtime/identity-nullish\.ts: expected no-restricted-syntax' \
  "nullish fallback message missing" run

setup identity-overlap-fold-string
plant "$r/$rules" 's/, \$\{foldSeed\},/,/'
expect fail 'tools/identity-fold-string\.ts: unexpected report no-restricted-syntax: Use String.empty' \
  "fold string reported twice" run

setup identity-overlap-fold-array
plant "$r/$rules" 's/\$\{emptyArray\}:not\(\$\{foldSeed\}\)/\$\{emptyArray\}/'
expect fail 'tools/identity-fold-array\.ts: unexpected report no-restricted-syntax: Use Arr.empty' \
  "fold array reported twice" run

setup identity-overlap-emptiness
plant "$r/$rules" 's/, \$\{emptinessTest\},/,/'
expect fail 'tools/identity-emptiness\.ts: unexpected report no-restricted-syntax: Use String.empty' \
  "emptiness comparison reported twice" run

setup identity-overlap-join
plant "$r/$rules" 's/, \$\{joinSeparator\},/,/'
expect fail 'tools/identity-join\.ts: unexpected report no-restricted-syntax: Use String.empty' \
  "join separator reported twice" run

setup identity-base-group
plant "$r/$rules" 's/, literalSchemas, identities\]/, literalSchemas]/'
expect fail 'tools/identity-template\.ts: expected no-restricted-syntax' \
  "identity group missing from base tools scope" run
expect fail 'src/runtime/identity-nullish\.ts: expected no-restricted-syntax' \
  "identity group missing from non-core layer" run
expect fail 'src/domain/identity-fallback\.ts: expected no-restricted-syntax' \
  "identity group missing from core layer" run

setup identity-vocabulary-group
plant "$r/$rules" 's/^          \.\.\.baseGroups,$/          ...baseGroups.filter(group => group !== identities),/m'
expect fail 'src/domain/identity-vocabulary\.ts: expected no-restricted-syntax' \
  "vocabulary block drops identity group" run

setup identity-test-group
plant "$r/$rules" 's/const testGroups = \[failures, asynchrony, effectBans\]/const testGroups = [failures, asynchrony, effectBans, identities]/'
expect fail 'clean control tools/fixtures-data/identity-exempt\.ts: no-restricted-syntax' \
  "identity rules reach configured test glob" run

setup identity-replacement-type
plant "$c/fixtures/src/domain/identity-replacements.ts" 's/String\.isEmpty\(s\)/"wrong"/'
expect fail 'identity-replacements\.ts.*error TS2322' \
  "replacement fails dedicated compiler check" run

setup identity-exact-multiplicity
plant "$c/fixtures/src/domain/identity-fallback.ts" 's/Option\.getOrElse\(value, \(\) => ""\)/Option.getOrElse(value, () => "fallback")/'
expect fail 'src/domain/identity-fallback\.ts: expected no-restricted-syntax "Use String.empty."' \
  "one actual report cannot satisfy two exact expectations" run

# Each typed concatenation path has a fixture that distinguishes it.
setup concat-left
# The shared concatRuleFor factory retains the detector and its selectors.
plant "$r/$concat" 's/stringOperand\(node.left\) \|\| //'
expect fail 'tools/concat-left\.ts: expected rigor/no-string-concatenation' \
  "left operand omitted" run
expect fail 'tools/concat-assign-left\.ts: expected rigor/no-string-concatenation' \
  "left compound operand omitted" run

setup concat-right
plant "$r/$concat" 's/ \|\| stringOperand\(node.right\)//'
expect fail 'tools/concat-right\.ts: expected rigor/no-string-concatenation' \
  "right operand omitted" run
expect fail 'tools/concat-assign-right\.ts: expected rigor/no-string-concatenation' \
  "right compound operand omitted" run

setup concat-assignment
plant "$r/$concat" 's/^      "AssignmentExpression.*\n//m'
expect fail 'tools/concat-assign-left\.ts: expected rigor/no-string-concatenation' \
  "compound addition visitor omitted" run
expect fail 'tools/concat-assign-right\.ts: expected rigor/no-string-concatenation' \
  "compound right operand visitor omitted" run

setup concat-string
plant "$r/$concat" 's/ts\.TypeFlags\.StringLike/(ts.TypeFlags.StringLike & ~ts.TypeFlags.String)/'
expect fail 'src/runtime/concat-strings\.ts: expected rigor/no-string-concatenation' \
  "String flag omitted" run

setup concat-literal
plant "$r/$concat" 's/ts\.TypeFlags\.StringLike/(ts.TypeFlags.StringLike & ~ts.TypeFlags.StringLiteral)/'
expect fail 'tools/concat-literal\.ts: expected rigor/no-string-concatenation' \
  "StringLiteral flag omitted" run

setup concat-template
plant "$r/$concat" 's/ts\.TypeFlags\.StringLike/(ts.TypeFlags.StringLike & ~ts.TypeFlags.TemplateLiteral)/'
expect fail 'tools/concat-template\.ts: expected rigor/no-string-concatenation' \
  "TemplateLiteral flag omitted" run

setup concat-mapping
plant "$r/$concat" 's/ts\.TypeFlags\.StringLike/(ts.TypeFlags.StringLike & ~ts.TypeFlags.StringMapping)/'
expect fail 'tools/concat-mapping\.ts: expected rigor/no-string-concatenation' \
  "StringMapping flag omitted" run

setup concat-enum
plant "$r/$concat" 's/if \(type.flags & ts.TypeFlags.StringLike\)/if ((type.flags & ts.TypeFlags.StringLike) && !(type.flags & ts.TypeFlags.EnumLiteral))/'
expect fail 'tools/concat-enum\.ts: expected rigor/no-string-concatenation' \
  "string enum literal omitted" run

setup concat-union
plant "$r/$concat" 's/type.isUnion\(\) \|\| //'
expect fail 'tools/concat-union\.ts: expected rigor/no-string-concatenation' \
  "union walk omitted" run

setup concat-intersection
plant "$r/$concat" 's/ \|\| type.isIntersection\(\)//'
expect fail 'tools/concat-intersection\.ts: expected rigor/no-string-concatenation' \
  "intersection walk omitted" run

setup concat-member-recursion
plant "$r/$concat" 's/isStringLike\(checker, member, seen\)/(member.flags & ts.TypeFlags.StringLike) !== 0/'
expect fail 'tools/concat-union-intersection\.ts: expected rigor/no-string-concatenation' \
  "nested member walk omitted" run

setup concat-constraint
plant "$r/$concat" 's/type.flags & ts.TypeFlags.TypeParameter/false/'
expect fail 'tools/concat-constraint\.ts: expected rigor/no-string-concatenation' \
  "constraint walk omitted" run

setup concat-constraint-recursion
plant "$r/$concat" 's/isStringLike\(checker, constraint, seen\)/(constraint.flags & ts.TypeFlags.StringLike) !== 0/'
expect fail 'tools/concat-constraint-union\.ts: expected rigor/no-string-concatenation' \
  "union constraint walk omitted" run

setup concat-all-constraints
plant "$r/$concat" 's/return constraint !== undefined && isStringLike\(checker, constraint, seen\)/return true/'
expect fail 'clean control tools/concat-constraint-number\.ts: rigor/no-string-concatenation' \
  "number constraint treated as string" run

setup concat-both-operands
plant "$r/$concat" 's/stringOperand\(node.left\) \|\| stringOperand\(node.right\)/stringOperand(node.left) && stringOperand(node.right)/'
expect fail 'tools/concat-any\.ts: expected rigor/no-string-concatenation' \
  "mixed any operand lost" run
expect fail 'tools/concat-unknown\.ts: expected rigor/no-string-concatenation' \
  "mixed unknown operand lost" run
expect fail 'tools/concat-left\.ts: expected rigor/no-string-concatenation' \
  "mixed number operand lost" run
expect fail 'tools/concat-mixed-off\.ts: expected rigor/no-string-concatenation' \
  "mixed operand lost with restrict-plus-operands off" run

setup concat-any-flag
plant "$r/$concat" 's/ts.TypeFlags.StringLike\)/(ts.TypeFlags.StringLike | ts.TypeFlags.Any))/'
expect fail 'tools/concat-any-any\.ts: unexpected report rigor/no-string-concatenation' \
  "any plus any misclassified" run
expect fail 'tools/concat-any-number\.ts: unexpected report rigor/no-string-concatenation' \
  "any plus number misclassified" run

setup concat-all-additions
plant "$r/$concat" 's/if \(stringOperand\(node.left\) \|\| stringOperand\(node.right\)\)/if (true)/'
expect fail 'clean control tools/concat-clean\.ts: rigor/no-string-concatenation' \
  "numeric addition misclassified" run

setup concat-binary-operators
plant "$r/$concat" 's/BinaryExpression\[operator=.*?\]/BinaryExpression/'
expect fail 'clean control tools/concat-clean\.ts: rigor/no-string-concatenation' \
  "string comparison misclassified" run

setup concat-test-off
plant "$r/$rules" 's/^        "rigor\/no-string-concatenation": "off",\n//m'
expect fail 'clean control test/concat-exempt\.ts: rigor/no-string-concatenation' \
  "concatenation rule reaches tests" run
expect fail 'clean control tools/fixtures-data/concat-exempt\.ts: rigor/no-string-concatenation' \
  "concatenation rule reaches fixture data" run

setup concat-source-scope
plant "$r/$rules" 's/"rigor\/no-string-concatenation": "error",//; s/sourceBlock\(projectRoot, sourceRoot, boundedRecursions\),/sourceBlock(projectRoot, sourceRoot, boundedRecursions),\n    { files: [`\${sourceRoot\}\/\*\*\/\*.ts`], rules: { "rigor\/no-string-concatenation": "error" } },/'
expect fail 'tools/concat-left\.ts: expected rigor/no-string-concatenation' \
  "concatenation rule missing from tools" run

setup concat-core-scope
plant "$r/$rules" 's/^        "rigor\/no-string-concatenation": "error",\n//m; s/(files: coreGlobs,\n      rules: \{\n)/$1        "rigor\/no-string-concatenation": "error",\n/'
expect fail 'src/runtime/concat-strings\.ts: expected rigor/no-string-concatenation' \
  "concatenation rule missing from non-core layer" run

setup concat-replacement-type
plant "$c/fixtures/src/domain/concat-replacements.ts" 's/String\.ReducerConcat\.combineAll\(\[a, b\]\)/0/'
expect fail 'concat-replacements\.ts.*error TS2322' \
  "concatenation replacement fails dedicated compiler check" run

setup literals-record-values-allowed
plant "$r/$common" "s/\\[callee\\.property\\.name='values'\\]/[callee.property.name='none']/"
expect fail 'literals-record-values\.ts: expected no-restricted-syntax "Schema\.Literals over Record\.values"' \
  "Schema.Literals over Record.values allowed" run

setup alias-ignored
plant "$r/$rules" 's/const named = \(module\) => nameRegExp\(\[module, \.\.\.aliasesOf\(module\)\]\)/const named = (module) => nameRegExp([module])/'
expect fail 'literals-alias\.ts: expected no-restricted-syntax' \
  "aliases not applied to the Schema selectors" run

setup vocabulary-exemption-too-wide
plant "$r/$common" 's/\.filter\(\(v\) => v\.module !== module\)/.filter((v) => module === null)/'
expect fail 'sources\.ts: expected no-restricted-syntax "Bare closed-vocabulary string: use Channel"' \
  "a vocabulary module may spell every vocabulary" run

setup core-null-ban-removed
plant "$r/$rules" 's/const coreOnly = \[nullish, nativeCollections\]/const coreOnly = [nativeCollections]/'
expect fail 'eq-null\.ts: expected no-restricted-syntax "Comparing with null"' \
  "null-check ban removed from core" run

setup layer-edge-opened
plant "$r/$common" 's/\.filter\(\(other\) => other !== layer && !layers\[layer\]\.includes\(other\)\)/.filter((other) => other !== layer \&\& other !== "format" \&\& !layers[layer].includes(other))/'
expect fail 'import-format\.ts: expected no-restricted-imports "features may import only domain"' \
  "layer edge opened" run

setup test-relaxed-too-far
plant "$r/$rules" 's/noRestrictedSyntax\(\.\.\.testGroups, bareNamesExcept\(null\)\)/noRestrictedSyntax(...testGroups)/'
expect fail 'test/bare-names\.ts: expected no-restricted-syntax' \
  "vocabulary ban dropped from tests" run

setup module-list-short
plant "$r/$rules" 's/"Graph", //'
expect fail 'effect exports Graph, which effectModules does not list' \
  "an Effect module missing from effectModules" run

setup module-list-extra
plant "$r/$rules" 's/"Version",/"Version", "Arr",/'
expect fail 'effectModules lists Arr, which effect does not export' \
  "a name effect does not export in effectModules" run

# Mutants of the inline-directive and @ts- comment rules.
setup no-inline-config-removed
plant "$r/$common" 's/^\s*linterOptions: \{ noInlineConfig: true \},\n//m'
expect fail 'src/domain/directive-disable-file\.ts: expected functional/no-let' \
  "noInlineConfig removed: a directive silences the house rule" run

setup house-rule-warns
plant "$r/$common" 's/"functional\/no-let": "error"/"functional\/no-let": "warn"/'
expect fail 'src/domain/directive-disable-file\.ts: functional/no-let "let" reported at severity 1, expected 2' \
  "house rule in a directive fixture at severity 1" run

setup ban-ts-comment-default
plant "$r/$common" 's/^\s*"\@typescript-eslint\/ban-ts-comment": \["error", \{\n(?:.*\n)*?\s*\}\],\n//m'
expect fail 'test/ts-expect-error-described\.ts: expected @typescript-eslint/ban-ts-comment' \
  "ban-ts-comment back to the strictTypeChecked default" run

setup ban-ts-comment-warns
plant "$r/$common" 's/"\@typescript-eslint\/ban-ts-comment": \["error"/"\@typescript-eslint\/ban-ts-comment": ["warn"/'
expect fail 'src/domain/ts-expect-error-bare\.ts: @typescript-eslint/ban-ts-comment "Do not use "@ts-expect-error"" reported at severity 1, expected 2' \
  "ban-ts-comment at severity 1" run

setup ts-expect-error-relaxed
plant "$r/$common" 's/"ts-expect-error": true/"ts-expect-error": "allow-with-description"/'
expect fail 'test/ts-expect-error-described\.ts: expected @typescript-eslint/ban-ts-comment' \
  "ts-expect-error relaxed to allow-with-description" run

setup ts-ignore-relaxed
plant "$r/$common" 's/"ts-ignore": true/"ts-ignore": "allow-with-description"/'
expect fail 'src/domain/ts-ignore\.ts: expected @typescript-eslint/ban-ts-comment' \
  "ts-ignore relaxed to allow-with-description" run

setup ts-nocheck-relaxed
plant "$r/$common" 's/"ts-nocheck": true/"ts-nocheck": false/'
expect fail 'test/ts-nocheck\.ts: expected @typescript-eslint/ban-ts-comment' \
  "ts-nocheck allowed" run

setup inline-config-allowed-in-tests
plant "$r/$rules" 's/(files: testFiles,\n)/$1      linterOptions: { noInlineConfig: false },\n/'
expect fail 'test/directive-rule-off\.ts: expected @typescript-eslint/consistent-type-assertions' \
  "noInlineConfig dropped from testFiles scope" run

# Tests get the strictTypeChecked default back (its own setting of the rule),
# which still refuses @ts-nocheck but lets a described @ts-expect-error pass.
setup ts-comments-allowed-in-tests
plant "$r/$rules" 's/(\.\.\.relaxedTestRules,)/$1\n        "\@typescript-eslint\/ban-ts-comment": ["error", { minimumDescriptionLength: 10 }],/'
expect fail 'test/ts-expect-error-described\.ts: expected @typescript-eslint/ban-ts-comment' \
  "ban-ts-comment back to the preset default in testFiles scope" run

# Mutants of the check itself.
setup unlisted-fixture
cp "$c/fixtures/src/domain/ok.ts" "$c/fixtures/src/domain/ok-copy.ts"
expect fail 'fixture not in expected\.json: src/domain/ok-copy\.ts' \
  "fixture missing from expected.json" run

setup dirty-control
printf 'export const n = (x: number | null): boolean => x === null\n' >>"$c/fixtures/src/domain/ok.ts"
expect fail 'clean control src/domain/ok\.ts: no-restricted-syntax' \
  "clean control reports a problem" run

setup parse-error
printf 'export const = \n' >"$c/fixtures/src/domain/ok.ts"
expect fail 'parse error in src/domain/ok\.ts' \
  "parse error in a fixture" run

setup notice-missing
plant "$c/fixtures/src/domain/directive-disable-file.ts" 's/\A\/\* eslint-disable \*\/\n//'
expect fail 'src/domain/directive-disable-file\.ts line 1: expected notice .*, but no message matches' \
  "expected notice missing, house rule still reported" run

setup notice-other-line
printf '/* eslint-disable */\n' >>"$c/fixtures/src/domain/directive-next-line.ts"
expect fail 'unexpected notice in src/domain/directive-next-line\.ts line 7: ' \
  "second notice on another line of a directive fixture" run

# The same directive, text unchanged, one line lower: only the line differs
# from the expectation, so a matcher that ignores lines would accept it.
setup notice-moved
plant "$c/fixtures/src/domain/directive-disable-file.ts" 's/\A/\n/'
expect fail "unexpected notice in src/domain/directive-disable-file\\.ts line 2: '/\\* eslint-disable \\*/' has no effect" \
  "directive moved to another line, text unchanged" run

setup notice-other-file
printf '/* eslint-disable */\n' >>"$c/fixtures/src/domain/let.ts"
expect fail 'unexpected notice in src/domain/let\.ts line 6: ' \
  "notice in a must-fail fixture that expects none" run

setup notice-other-text
plant "$c/fixtures/src/domain/directive-disable-line.ts" 's/eslint-disable-line functional\/no-let/eslint-disable-line no-restricted-syntax/'
expect fail 'unexpected notice in src/domain/directive-disable-line\.ts line 2: .// eslint-disable-line no-restricted-syntax' \
  "same-line notice with different text" run

setup notice-partial-text
plant "$c/expected.json" 's{(eslint-disable-next-line functional/no-let\x27 has no effect because you have \x27noInlineConfig\x27 setting) in your config\.}{$1}'
expect fail 'src/domain/directive-next-line\.ts line 2: expected notice .*, but no message matches' \
  "expected notice holds only part of the message" run

setup notice-claimed-twice
plant "$c/expected.json" 's{(\[1, "\x27/\* eslint-disable \*/\x27[^\]]*\])}{$1, $1}'
expect fail 'src/domain/directive-disable-file\.ts line 1: expected notice .* matches a message that another expectation already claims' \
  "one notice matched by two expectations" run

setup notice-in-clean-control
plant "$c/expected.json" 's{("notices": \{\n)}{$1    "src/domain/ok.ts": [[1, "x"]],\n}'
expect fail 'notice expected in src/domain/ok\.ts, which is not a must-fail fixture' \
  "notice expected in a file that is not must-fail" run

setup notice-file-parse-error
printf '/* eslint-disable */\nexport const = \n' >"$c/fixtures/src/domain/directive-disable-file.ts"
expect fail 'parse error in src/domain/directive-disable-file\.ts' \
  "parse error in a fixture that expects a notice" run

# An expectation that copies a parse error's exact line and text must not
# claim it. The first run reads the parse error; the second expects it.
setup notice-claims-parse-error
printf '/* eslint-disable */\nexport const = \n' >"$c/fixtures/src/domain/directive-disable-file.ts"
run >"$scratch/pre" 2>&1 || :
fatal=$(perl -ne 'print "$2\t$1" if m{^parse error in src/domain/directive-disable-file\.ts: (.*) \(line (\d+)\)$}' "$scratch/pre")
if [ -z "$fatal" ]; then
  echo "FAIL  notice-claims-parse-error: no parse error to copy"
  sed 's/^/      /' "$scratch/pre"
  exit 1
fi
export FATAL_LINE="${fatal%%$'\t'*}" FATAL_MSG="${fatal#*$'\t'}"
plant "$c/expected.json" 'use JSON::PP; my $j = JSON::PP->new->pretty; my $d = $j->decode($_); push @{$d->{notices}{"src/domain/directive-disable-file.ts"}}, [0 + $ENV{FATAL_LINE}, $ENV{FATAL_MSG}]; $_ = $j->encode($d)'
unset FATAL_LINE FATAL_MSG
expect fail 'parse error in src/domain/directive-disable-file\.ts' \
  "expectation naming a parse error's line and text does not claim it" run

setup anchor-bumped
plant "$r/anchors.json" 's/("id": "effect-v4\/eslint", .*?"version": ")10\.16\.0"/${1}10.15.0"/'
expect fail 'anchors\.json effect-v4/eslint says 10\.15\.0, package\.json pins 10\.16\.0' \
  "anchors.json bumped, package.json not" run

setup shared-pin-drift
plant "$r/anchors.json" 's/("id": "effect-v4\/effect", .*?"version": ")4\.2\.1"/${1}4.2.0"/'
expect fail 'package\.json pins effect 4\.2\.1, anchors\.json effect-v4/effect says 4\.2\.0' \
  "effect anchor moved without the lint check's pin" run

setup range-pin
plant "$c/package.json" 's/"eslint": "10\.16\.0"/"eslint": "^10.16.0"/'
expect fail 'package\.json pins eslint to "\^10\.16\.0", not an exact version' \
  "range pin in package.json" run

setup lockfile-stale
plant "$c/package.json" 's/"eslint-plugin-functional": "10\.0\.1"/"eslint-plugin-functional": "10.0.0"/'
plant "$r/anchors.json" 's/("id": "effect-v4\/eslint-plugin-functional", .*?"version": ")10\.0\.1"/${1}10.0.0"/'
expect fail 'bun install --frozen-lockfile failed' \
  "package.json and anchors bumped, bun.lock not (fresh install)" "$c/run.sh" --repo "$r"

setup config-missing
rm "$r/$rules"
expect fail 'no reference config at' "reference config missing" run

# These mutants are valid bundle artifacts in their isolated fake repos.
# Each selects the project that distinguishes the planted semantic change.
setup recursion-registration
plant "$r/$common" 's/^\s*"rigor\/no-unbounded-recursion": \["error", \{ projectRoot, sourceRoot, boundedRecursions \}\],\n//m'
expect fail 'tail: exact graph|recursion-rule-severity' "recursion registration removed" run_case tail

setup recursion-severity
plant "$r/$common" 's/"rigor\/no-unbounded-recursion": \["error"/"rigor\/no-unbounded-recursion": ["warn"/'
expect fail 'tail: exact graph|recursion-rule-severity' "recursion severity weakened" run_case tail

setup recursion-library-member
plant "$r/$bundle/recursion.boundaries.js" 's/limit\(analysis, site, "unresolved-external-flow",\s*"unresolved library receiver member"\)/unresolved(analysis, site)/'
expect fail 'unexpected recursion diagnostic in src/features/native-array-access\.ts:.*"category":"unresolved-supported-target"' "missing library member misclassified" run_case unresolved

setup recursion-local-member
plant "$r/$bundle/recursion.boundaries.js" 's/if \(libraryReceiver\(analysis, expression.expression\)\)/if (true)/'
expect fail 'unresolved: exact graph' "missing local member treated as library flow" run_case unresolved

setup recursion-contextual-literal
plant "$r/$bundle/recursion.receivers.js" 's/if \(literal\) \{/if (false) {/'
expect fail 'typed-object: exact graph' "contextual literal member omitted" run_case typed-object

setup recursion-mapped-flow
plant "$r/$bundle/recursion.boundaries.js" 's/else if \(literalReceiver\(analysis, expression.expression\) \|\|/else if ((receiver \&\& !ts.isParameter(receiver)) ||/'
expect fail 'structural-flow: exact graph' "arbitrary receiver treated as a missing local target" run_case structural-flow

setup recursion-signature-flow
plant "$r/$bundle/recursion.resolve.js" 's/limit\(analysis, site, "structural-implementation",\s*ts.isInterfaceDeclaration\(declaration.parent\)\s*\? "structural implementations may exist"\s*: "arbitrary structural member flow"\)/limit(analysis, site, "parameter-call", "parameter invocation")/'
expect fail 'structural-flow: exact graph' "structural member mislabeled as parameter invocation" run_case structural-flow

setup recursion-readonly-field-flow
plant "$r/$bundle/recursion.resolve.js" 's/\s*limit\(analysis, site, "field-accessor-dispatch",\s*"readonly field has no initializer"\)//'
expect fail 'declaration-flow: exact graph' "initializer-less readonly field omitted" run_case declaration-flow

setup recursion-self
plant "$r/$bundle/recursion.analyze.js" 's/return unique\(edges\)\.sort\(compareEdge\)/return unique(edges).filter(edge => edge.from === "module" || edge.from.start !== edge.to.start).sort(compareEdge)/'
expect fail 'tail: exact graph' "self edge omitted" run_case tail

setup recursion-callback
plant "$r/$bundle/recursion.analyze.js" 's/callbackTargets\(analysis, node.arguments \?\? \[\]\)/[]/'
expect fail 'callback: exact graph' "callback edge omitted" run_case callback

setup recursion-handler-record
plant "$r/$bundle/recursion.callbacks.js" 's/if \(ts.isObjectLiteralExpression\(node\)\) return \[\.\.\.node.properties\]/if (ts.isObjectLiteralExpression(node)) return []/'
expect fail 'aggregate: exact graph' "handler record referents omitted" run_case aggregate

setup recursion-alias
plant "$r/$bundle/recursion.resolve.js" 's/if \(value\) work.push\(value\)/if (value \&\& !ts.isIdentifier(value)) work.push(value)/'
expect fail 'alias: exact graph' "immutable alias omitted" run_case alias

setup recursion-override
plant "$r/$bundle/recursion.dispatch.js" 's/\[\.\.\.selected, \.\.\.overrides\]/[...selected]/'
expect fail 'virtual-override: exact graph' "virtual override omitted" run_case virtual-override

setup recursion-field-context
plant "$r/$bundle/recursion.walk.js" 's/from: constructor \? span\(constructor\) : region.from/from: region.from/'
expect fail 'constructor: exact graph' "field initialization context lost" run_case constructor

setup recursion-parameter-context
plant "$r/$bundle/recursion.walk.js" 's/else if \(ts.isParameter\(child\)\) \{/else if (false) {/'
expect fail 'default-parameter: exact graph' "parameter initialization omitted" run_case default-parameter

setup recursion-implicit-evidence
plant "$r/$bundle/recursion.analyze.js" 's/"invocation in implicit constructor",\s*edges.sort\(compareEdge\).map\(\(\{ to, site, origin, kind \}\) =>\s*\(\{ to, site, origin, kind \}\)\)\)/"invocation in implicit constructor")/'
expect fail 'implicit-field: exact graph' "implicit constructor targets omitted" run_case implicit-field

setup recursion-entry
plant "$r/$bundle/recursion.graph.js" 's/return \{ members, edges, entries, witness:/return { members, edges, entries: [], witness:/'
expect fail 'mutual: exact graph' "incoming entry omitted" run_case mutual

setup recursion-witness
plant "$r/$bundle/recursion.graph.js" 's/shortestCycle\(first, edges\)/shortestCycle(first, edges.slice().reverse())/'
expect fail 'multi-edge: exact graph' "witness tie order reversed" run_case multi-edge

setup recursion-member
plant "$r/$bundle/recursion.graph.js" 's/return \{ members, edges, entries, witness:/return { members: members.slice(0, 1), edges, entries, witness:/'
expect fail 'mutual: exact graph' "component member omitted" run_case mutual

setup recursion-untyped
plant "$r/$bundle/recursion.adapter.js" 's/return analyze\(program, source, file\)/return failedInventory(file, "missing-program", "missing typed program")/'
expect fail 'unexpected recursion diagnostic.*"category":"missing-program"' "typed analysis bypassed" run_case tail

setup recursion-scan
plant "$r/$bundle/recursion.audit-files.js" 's/if \(file.endsWith\("\.ts"\)\)/if (file.endsWith(".ts") \&\& !file.endsWith(".d.ts"))/'
expect fail 'safe-combinators: scanned' "declaration file omitted from scan" run_case safe-combinators

setup recursion-scan-floor
plant "$r/$bundle/recursion.audit-engine.js" 's/if \(report.scanned.length < inputs.minFiles\)/if (false)/'
expect fail 'scan-floor: findings' "source scan floor omitted" run_case scan-floor

setup recursion-config-severity
plant "$r/$bundle/recursion.audit-engine.js" 's/setting\[0\] !== 2 \|\| //'
expect fail 'rule-warn: findings' "effective severity check omitted" run_case rule-warn

setup recursion-config-relocation
plant "$r/$bundle/recursion.audit-engine.js" 's/\{ \.\.\.options, projectRoot: "\." \}/options/'
expect fail 'relocation exact report including effective configuration digest' "absolute rule root leaked into digest" run_commands

setup recursion-census
plant "$c/projects/cases.json" 's/\{\s*"case": "tail",\s*"exit": 1,\s*"expectFile": "src\/domain\/known.ts"\s*\},//'
expect fail 'recursion case inventory' "case missing from census" run_case clean

setup recursion-census-duplicate
plant "$c/projects/cases.json" 's/(\{\s*"case": "tail",\s*"exit": 1,\s*"expectFile": "src\/domain\/known.ts"\s*\},)/$1$1/'
expect fail 'duplicate recursion case' "duplicate recursion census member" run_case clean

# Both single-run audit modes must expose the original failure independently.
run_parse_mode_mutant() {
  local mode status
  for mode in B C; do
    run_case_mode approved-multi-file "$mode" >"$scratch/mode-$mode" 2>&1
    status=$?
    cat "$scratch/mode-$mode"
    if [ "$status" -eq 0 ] ||
        ! grep -Eq 'approved-multi-file: findings' "$scratch/mode-$mode" ||
        ! grep -Eq 'eslint-failure' "$scratch/mode-$mode"; then
      return 0
    fi
  done
  return 1
}

setup recursion-single-run-parse
plant "$r/$bundle/recursion.audit-engine.js" 's/^  const previous = process\.env\.TSESTREE_SINGLE_RUN\n  process\.env\.TSESTREE_SINGLE_RUN = "false"\n  try \{\n(.*?)  \} finally \{\n    if \(previous === undefined\) delete process\.env\.TSESTREE_SINGLE_RUN\n    else process\.env\.TSESTREE_SINGLE_RUN = previous\n  \}\n/$1/ms'
plant "$r/$bundle/recursion.audit-engine.js" 's/^      disallowAutomaticSingleRunInference: true,\n//m'
expect fail 'approved-multi-file: findings' "single-run program left by independent parse" run_parse_mode_mutant

setup recursion-single-run-audit-env
plant "$c/recursion-cases.ts" 's/label: "B", env: \{ \.\.\.baseEnv, CI: "true" \}/label: "B", env: baseEnv/'
expect fail 'clean audit: inferred single-run mode \(B\)' "mode B receives mode A environment" run_case clean

setup recursion-single-run-cli-env
# The CLI path also infers a single run with both variables unset.
# Give this run the other CLI environment to force watch-mode inference.
plant "$c/recursion-cases.ts" 's/label: "CLI-single", env: \{ \.\.\.baseEnv, TSESTREE_SINGLE_RUN: "true" \}/label: "CLI-single", env: { ...baseEnv, TSESTREE_SINGLE_RUN: "false" }/'
expect fail 'tail CLI: inferred single-run mode \(CLI-single\)' "single-run CLI receives watch-mode environment" run_case tail

setup recursion-single-run-prepared-copy
plant "$c/recursion-cases.ts" 's/const directory = join\(modeProjects, entry.case\)/const directory = join(mode.label === "B" ? join(root, "projects-A") : modeProjects, entry.case)/'
expect fail 'source-bom: mode B: pristine project' "mode B reuses prepared mode A BOM" run_case source-bom
expect fail 'invalid-utf8: mode B: pristine project' "mode B reuses prepared mode A invalid UTF-8" run_case invalid-utf8
expect fail 'source-symlink: mode B: pristine project' "mode B reuses prepared mode A symlink" run_case source-symlink

setup recursion-single-run-report-drift
plant "$r/$bundle/recursion.audit.js" 's/report.authority = authorityNotice/report.authority = authorityNotice + (process.env.CI === "true" ? " changed" : "")/'
expect fail 'clean: mode B: identical report' "one field of the audit report differs by mode" run_case clean

setup recursion-single-run-cli-oracle
plant "$c/recursion-cases.ts" 's/(        reconcileParseText\(fullResults, watchResults!, "CLI", exceptions\))/        fullResults[0].messages[0].messageId = "changed"\n$1/'
expect fail 'tail: CLI-single full lint oracle' "one field of the CLI message oracle differs" run_case tail

# The original manifest stays in force for integrity mutations.
setup bundle-dependency-missing
rm "$r/$bundle/recursion.resolve.js"
expect fail 'bundle-preflight: missing-bundle-file.*recursion.resolve.js' "bundle dependency missing" run

setup bundle-bootstrap-missing
rm "$r/$bundle/bundle.verify.js"
expect fail 'bundle-preflight: missing-bundle-file.*bundle.verify.js' "bundle verifier missing" run

setup bundle-extra
cp "$r/$bundle/recursion.graph.js" "$r/$bundle/extra.js"
expect fail 'bundle-preflight: extra-bundle-file: extra.js' "bundle module added" run

setup bundle-changed
printf '\n// Changed verifier bytes\n' >>"$r/$bundle/bundle.verify.js"
expect fail 'bundle-preflight: bundle-digest-mismatch: bundle.verify.js' "changed verifier bytes" run

setup bundle-graph-changed
printf '\n// Changed graph bytes\n' >>"$r/$bundle/recursion.graph.js"
expect fail 'bundle-preflight: bundle-digest-mismatch: recursion.graph.js' "changed graph bytes" run

setup bundle-invalid-manifest
perl -0pi -e 's/"schemaVersion": 1/"schemaVersion": 1, "schemaVersion": 1/' "$r/$bundle/bundle.json"
expect fail 'bundle-preflight: duplicate-json-key: schemaVersion' "duplicate manifest key" run

# Both planted verifier weakenings reach the direct command assertions on
# a bad copy. Initial preflight uses the intact bundle inventory.
setup bundle-preflight-weakened
plant "$c/bundle-preflight.py" 's/elif entry.suffix != "\.md":/elif False:/'
expect fail 'bundle preflight extra: exact exit' "preflight misses extra runtime file" run_commands

setup bundle-audit-weakened
plant "$r/$bundle/bundle.verify.js" 's/if \(!entry.name.endsWith\("\.md"\)\)/if (false)/' keep-lock
expect fail 'audit bundle extra: exact exit' "audit verifier misses extra runtime file" run_commands

setup recursion-stack-scc
plant "$r/$bundle/recursion.graph.js" 's/const finish = \(root, outbound, visited, order\) => \{.*?\n\}/const finish = (root, outbound, visited, order) => {\n  if (visited.has(root)) return\n  visited.add(root)\n  for (const edge of outbound.get(root) ?? []) finish(key(edge.to), outbound, visited, order)\n  order.push(root)\n}/s'
expect fail '^graph traversal exhausted stack$' "non-tail SCC traversal exhausts stack" run_pressure

setup recursion-stack-witness
plant "$r/$bundle/recursion.graph.js" 's/const reconstruct = \(origin, closing, parents\) => \{.*?\n\}/const reconstruct = (origin, closing, parents) => {\n  const current = key(closing.from)\n  if (current === origin) return [closing]\n  const previous = parents.get(current)\n  if (!previous) throw new Error("missing witness predecessor")\n  return [...reconstruct(origin, previous, parents), closing]\n}/s'
expect fail '^graph traversal exhausted stack$' "non-tail witness traversal exhausts stack" run_pressure

setup recursion-reversions
expect 0 '^69 recursion case reversions$' "all recursion case reversions" run_reversions

setup admission-tag-decoder
plant "$r/$bundle/recursion.tags.js" 's/\[1-9\]\[0-9\]\*/[0-9]+/'
expect fail 'depth-04: exact diagnostic categories' "leading-zero tag admitted" run_admission depth-04

setup admission-source-hash
plant "$r/$bundle/recursion.admission.js" 's/if \(record.sha256 !== match.sha256\)/if (false)/'
expect fail 'changed-source: exact diagnostic categories' "source hash ignored" run_admission changed-source

setup admission-members
plant "$r/$bundle/recursion.admission.js" 's/if \(!identical\(record.members, component.members, compareSpan\)\)/if (false)/'
expect fail 'wrong-member: exact diagnostic categories' "member inventory ignored" run_admission wrong-member

setup admission-edges
plant "$r/$bundle/recursion.admission.js" 's/if \(!identical\(record.recursiveEdges, component.edges, compareEdge\)\)/if (false)/'
expect fail 'wrong-edge-site: exact diagnostic categories' "recursive edge identity ignored" run_admission wrong-edge-site

setup admission-entries
plant "$r/$bundle/recursion.admission.js" 's/if \(!identical\(record.entryEdges, component.entries, compareEdge\)\)/if (false)/'
expect fail 'missing-entry-edge: exact diagnostic categories' "incoming inventory ignored" run_admission missing-entry-edge

setup admission-duplicates
plant "$r/$bundle/recursion.records.js" 's/  requireUniqueMembers\(value\)\n//'
expect fail 'duplicate-selected-component: exact diagnostic categories' "duplicate components decoded" run_admission duplicate-selected-component

setup admission-mirror
plant "$r/$bundle/recursion.authority.js" 's/if \(isDeepStrictEqual\(options.boundedRecursions, inputs.records\)\)/if (true)/'
expect fail 'mirror-only: exact findings' "external manifest equality ignored" run_admission mirror-only

setup admission-invariant
plant "$r/$bundle/recursion.authority.js" 's/if \(exactDigest\(inputs.root, dependency\)\)/if (true)/'
expect fail 'invariant-changed: exact findings' "pinned invariant digest ignored" run_admission invariant-changed

setup admission-report
plant "$r/$bundle/recursion.authority.js" 's/    report.approved.push\(summary\(record\)\)\n//'
expect fail 'approved-countdown: approved components' "approved report omitted" run_case approved-countdown

setup admission-depth
expect fail 'activation 5 exceeds recorded maximum 4' "extra synthetic activation" run_depth_mutant

setup admission-static-depth
expect 0 '^1 admission twins$' "extra activation source has stale approval" run_admission extra-activation-stale-record

setup consumer-lock
plant "$c/recursion-commands.ts" 's/deepStrictEqual\(lock\(directory\), consumerLock, "consumer-lock-mismatch"\)/void directory/'
expect fail 'consistent rewrite rejected by independent lock' "consumer lock skipped" run_commands

setup consumer-producer-rewrite
plant "$r/$bundle/recursion.graph.js" 's/\z/\n\/\/ Consistent producer rewrite\n/' keep-lock
expect fail 'consumer-lock-mismatch' "consistent producer rewrite rejected by independent lock" run_commands

printf 'SUITE part=%d/%d cases=%d passed=%d failed=%d skipped=%d\n' \
  "$part" "$parts" "$cases" "$passed" "$failed" "$skipped"
[ "$failed" -eq 0 ]
