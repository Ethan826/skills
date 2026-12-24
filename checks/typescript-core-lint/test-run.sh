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
mkdir "$scratch/mixed-deps"
cp "$here/mixed"/{package.json,bun.lock} "$scratch/mixed-deps/"
if ! (cd "$scratch/mixed-deps" && BUN_INSTALL_CACHE_DIR="$scratch/mixed-deps/cache" bun install --frozen-lockfile >install.log 2>&1); then
  cat "$scratch/mixed-deps/install.log"
  exit 1
fi
rm -rf "$scratch/mixed-deps/cache"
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
  cp "$here"/{run.sh,package.json,bun.lock,expected.json,lint.ts,options.ts,no-effect.ts} "$c/"
  cp -R "$here/fixtures" "$c/"
  cp -R "$here/mixed" "$c/"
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
run() { "$c/run.sh" --repo "$r" --deps "$scratch/deps" --mixed-deps "$scratch/mixed-deps"; }
ok='^typescript-core-lint check: OK \(112 must-fail fixtures \(583 expected reports, 2 expected notices\), 35 clean controls; 102 option refusals, 4 accepted configurations; no Effect; mixed: 27 must-fail fixtures \(170 expected reports, 0 expected notices\), 13 clean controls; consumer lock\)$'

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

for module in typescript-common.rules.js typescript-interop.rules.js typescript-profile.js typescript-runtime.rules.js typescript-values.rule.js; do
  setup "digest-${module}"
  printf '\n// Unreviewed bytes\n' >>"$r/$bundle/$module"
  expect fail "bundle-digest-mismatch: $module" "$module digest mismatch" run
done

setup lock
printf '\n// Consistent producer rewrite\n' >>"$r/$bundle/typescript-profile.js"
refresh "$r/$bundle/typescript-profile.js" keep-lock
expect fail 'consumer-lock-mismatch' "independent consumer lock" run

values="$bundle/typescript-values.rule.js"
value_mutant() {
  setup "$1"
  plant "$r/$values" "$2"
  expect fail "$3" "$1" run
}
value_mutant index 's/if \(node.computed && literal\(node.property, 0\) && !writeTarget\(node\)\)/if (false)/' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 11'
value_mutant at 's/if \(property\(callee, "at"\) && literal\(node.arguments\[0\], 0\)\)/if (false)/' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 12'
value_mutant patterns 's/ArrayPattern\(node\)/UnusedPattern(node)/' \
  'default/src/domain/patterns\.ts: expected rigor/named-values.*line 2'
value_mutant zero-equality 's/"===", "!==", "==", "!=", //g' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 9'
value_mutant zero-ordering 's/"!=", ">", "<="/"!="/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 13'
value_mutant one-ordering 's/\["<", ">="\]\.includes\(operator\)/false/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 15'
value_mutant reversed 's/^        if \(comparison\(reversed.*\n//m' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 17'
value_mutant if-condition 's/^      IfStatement:.*\n//m' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 20'
value_mutant ternary-condition 's/^      ConditionalExpression:.*\n//m' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 23'
value_mutant negated-condition 's/^      "UnaryExpression.*\n//m' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 24'
value_mutant logical-left-condition 's/^          lengthTest\(node.left\)\n//m' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 25\)'
value_mutant logical-right-condition 's/if \(booleanPosition\(node\)\) lengthTest\(node.right\)/if (false) lengthTest(node.right)/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 26\)'
value_mutant reduce 's/property\(callee, "reduce"\) \|\| //' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 4'
value_mutant reduce-right 's/ \|\| property\(callee, "reduceRight"\)//' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 5'
value_mutant tuple 's/if \(checker.isTupleType\(type\)\) return "tuple"/if (false) return "tuple"/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 2'
value_mutant union 's/if \(type.isUnion\(\)\)/if (false)/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 4'
value_mutant constraint 's/return constraint && constraint !== type \? collectionKind\(checker, constraint\) : undefined/return undefined/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 5'
value_mutant array-type 's/checker.isArrayLikeType\(type\)/checker.isArrayType(type)/' \
  'default/src/domain/value-types\.ts: expected rigor/named-values.*line 7'
value_mutant empty-string 's/Literal: checkString,/Literal: () => {},/' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 1'
value_mutant empty-template 's/TemplateLiteral: checkString,/TemplateLiteral: () => {},/' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 2'
value_mutant tagged-template 's/^    !\(parent.type === "TaggedTemplateExpression" && parent.quasi === node\) &&\n//m' \
  'default/src/domain/value-controls\.ts: unexpected rigor/named-values:.*line 33\)'
value_mutant empty-array 's/if \(!test && emptyArray\(node\) && !seeds.has\(node\)\)/if (false)/' \
  'default/src/domain/values\.ts: expected rigor/named-values.*line 3'

setup plus
plant "$r/$bundle/concat.rule.js" 's/^      "BinaryExpression.*\n//m'
expect fail 'default/src/domain/values\.ts: expected rigor/no-string-concatenation.*line 6' "string addition" run
setup plus-assignment
plant "$r/$bundle/concat.rule.js" 's/^      "AssignmentExpression.*\n//m'
expect fail 'default/src/domain/values\.ts: expected rigor/no-string-concatenation.*line 8' "string addition assignment" run
setup call-on-call
plant "$r/$bundle/typescript-profile.js" 's/^    message\("CallExpression > CallExpression.callee".*\n//m'
expect fail 'default/src/domain/values\.ts: expected no-restricted-syntax.*line 18' "call on call" run
setup vocabulary-values
plant "$r/$bundle/typescript-profile.js" 's/(files: \[module\],\n      rules: \{\n)        \.\.\.valueRules,\n/$1/'
expect fail 'default/src/domain/channels\.ts: expected rigor/named-values.*line 2' "vocabulary value rules dropped" run

value_mutant index-write 's/ && !writeTarget\(node\)//' \
  'default/test/writes\.ts: unexpected rigor/named-values:.*line 2\)'

setup vocabulary-interop
plant "$r/$bundle/typescript-profile.js" 's/^        \.\.\.\(module.startsWith\(testRoot.*sourceRules\),\n//m'
expect fail 'default/src/domain/channels\.ts: expected rigor/mutating-methods.*line 22' "vocabulary interop rules dropped" run

setup no-eval
plant "$r/$bundle/typescript-profile.js" 's/"no-eval": "error"/"no-eval": "off"/'
expect fail 'default/src/domain/new-scope\.ts: expected no-eval.*line 4' "eval rule dropped" run
setup equality
plant "$r/$bundle/typescript-profile.js" 's/eqeqeq: \["error", "always", \{ null: "ignore" \}\]/eqeqeq: "off"/'
expect fail 'default/src/domain/equality\.ts: expected eqeqeq.*line 1' "equality rule dropped" run

interop="$bundle/typescript-interop.rules.js"
interop_mutant() {
  setup "$1"
  plant "$r/$interop" "$2"
  expect fail "$3" "$1" run
}
interop_mutant typed-array 's/^const typedArrayMethods = .*/const typedArrayMethods = []/m' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 1\)'
interop_mutant date 's/^const dateParts = .*/const dateParts = []/m' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 6\)'
interop_mutant weak-map 's/^  \["WeakMap".*\n//m' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 21\)'
interop_mutant weak-set 's/^  \["WeakSet".*\n//m' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 23\)'
interop_mutant url-search-params 's/^  \["URLSearchParams".*\n//m' \
  'dom/src/domain/params\.ts: expected rigor/mutating-methods.*line 1\)'
interop_mutant reflect 's/^  \["Reflect".*\n//m' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 25\)'
interop_mutant base-type 's/return \(target.getBaseTypes\(\) \?\? \[\]\).some\(.*\)/return false/' \
  'default/src/runtime/mutators\.ts: expected rigor/mutating-methods.*line 30\)'
interop_mutant project-type 's/symbol.declarations\?\.some\(\(declaration\) => program.isSourceFileDefaultLibrary\(declaration.getSourceFile\(\)\)\)/true/' \
  'default/src/runtime/project-date\.ts: unexpected rigor/mutating-methods:.*line 4\)'

interop_mutant reference-target 's/const target = type.target \?\? type/const target = type/' \
  'src/facade/mutators\.ts: expected rigor/mutating-methods.*line 9\)'

setup effect-currying
plant "$r/$bundle/typescript-profile.js" 's/(\.\.\.testGroups, effectFailures,)/$1 ...composition,/'
expect fail 'src/facade/effect/ordinary\.ts: unexpected no-restricted-syntax: Use pipe' "composition ban left on in Effect roots" run

setup runner-callees-only
plant "$r/$bundle/typescript-runtime.rules.js" 's/if \(!isEffectRunner\(node, call\)\) return/if (!call || !isEffectRunner(node, call)) return/'
expect fail 'src/program/effect/references\.ts: expected rigor/program-runs.*line 11\)' "Effect runner references dropped" run

interop_mutant then 's/\["then", "catch", "finally"\]/["catch", "finally"]/' \
  'default/src/runtime/promise-chains\.ts: expected rigor/promise-chains.*line 3\)'
interop_mutant catch 's/\["then", "catch", "finally"\]/["then", "finally"]/' \
  'default/src/runtime/promise-chains\.ts: expected rigor/promise-chains.*line 4\)'
interop_mutant finally 's/\["then", "catch", "finally"\]/["then", "catch"]/' \
  'default/src/runtime/promise-chains\.ts: expected rigor/promise-chains.*line 5\)'
interop_mutant promise-receiver 's/if \(awaited && awaited !== type\)/if (true)/' \
  'default/src/runtime/promise-chains\.ts: unexpected rigor/promise-chains:.*line 8\)'

interop_mutant lambda-direct 's/^    if \(node.parent.type !== "CallExpression".*\n//m' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 15\)'
interop_mutant lambda-argument 's/ \|\| !node.parent.arguments.includes\(node\)//' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 48\)'
interop_mutant lambda-async 's/node.async \|\| //' \
  'default/src/runtime/foreign-negative\.ts: unexpected rigor/forwarding-lambda:.*line 26\)'
interop_mutant lambda-return-annotation 's/node.returnType \|\| //' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 17\)'
interop_mutant lambda-parameter-annotation 's/ \|\| parameter.typeAnnotation//' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 16\)'
interop_mutant lambda-type-parameter 's/node.typeParameters \|\| //' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 37\)'
interop_mutant lambda-parameter-count 's/node.params.length !== 1/node.params.length === 0/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 18\)'
interop_mutant lambda-plain-parameter 's/const parameter = node.params\[0\]/const parameter = node.params[0].left ?? node.params[0]/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 33\)'
interop_mutant lambda-single-return 's/body.body.length === 1 && body.body\[0\].type === "ReturnStatement"/body.body.at(-1)?.type === "ReturnStatement"/; s/return body.body\[0\].argument/return body.body.at(-1).argument/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 34\)'
interop_mutant lambda-call-body 's/if \(body.type !== "BlockStatement"\) return body/if (body.type !== "BlockStatement") return body.type === "UnaryExpression" ? body.argument : body/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 47\)'
interop_mutant lambda-argument-count 's/body.arguments.length !== 1/body.arguments.length === 0/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 19\)'
interop_mutant lambda-argument-identity 's/ \|\| symbol\(argument\) !== symbol\(parameter\)//' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 38\)'
interop_mutant lambda-callee-identity 's/ \|\| symbol\(callee\) === symbol\(parameter\)//' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 40\)'
interop_mutant lambda-member 's/if \(callee.type !== "Identifier" \|\| symbol\(callee\) === symbol\(parameter\)\)/if (symbol(callee) === symbol(parameter))/; s/if \(!symbol\(callee\)\?\.declarations/if (callee.type === "Identifier" \&\& !symbol(callee)?.declarations/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 21\)'
interop_mutant lambda-binding 's/^    if \(!symbol\(callee\)\?\.declarations.*\n//m' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 44\)'
interop_mutant lambda-binding-order 's/binding.end < lambda.getStart\(\)/true/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 29\)'
interop_mutant lambda-overload 's/signatures.length !== 1/signatures.length === 0/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 24\)'
interop_mutant lambda-signature-arity 's/signature.parameters.length !== 1/signature.parameters.length === 0/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 23\)'
interop_mutant lambda-required 's/if \(input.flags & ts.SymbolFlags.Optional \|\| input.valueDeclaration\?\.questionToken \|\|\n        input.valueDeclaration\?\.initializer \|\| ts.signatureHasRestParameter\(signature\)\)/if (ts.signatureHasRestParameter(signature))/' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 36\)'
interop_mutant lambda-rest 's/ \|\| ts.signatureHasRestParameter\(signature\)//' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 25\)'
interop_mutant lambda-generic 's/signature.typeParameters\?\.length \|\| //' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 26\)'
interop_mutant lambda-this 's/signature.thisParameter \|\| //' \
  'default/src/domain/lambdas\.ts: unexpected rigor/forwarding-lambda:.*line 28\)'

interop_mutant test-member 's/if \(modifiers.includes\(memberName\(node.callee\)\)\)/if (false)/' \
  'default/test/test-calls\.ts: expected rigor/test-modifiers.*line 4\)'
interop_mutant test-option 's/if \(modifiers.includes\(key\) && !literal\(property.value, false\)\)/if (false)/' \
  'default/test/test-calls\.ts: expected rigor/test-modifiers.*line 5\)'
interop_mutant test-option-callback 's/^      if \(!node.arguments.some\(\(other\).*\n//m' \
  'default/test/test-calls\.ts: unexpected rigor/test-modifiers:.*line 33\)'

setup replacement-type
perl -0pi -e 's/export const text: string = empty/export const text: string = 0/' "$c/fixtures/definition-replacements/src/domain/uses.ts"
expect fail 'uses\.ts.*error TS2322' "replacement fixture type error" run

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
