#!/bin/bash
# as-gate.sh: `lake check` in the place of our gate, so that the same cases can judge it. Its arguments are not used.
# On a refusal it prints every reason that a case may ask for: here only "refused or not" is compared.
lake build > /dev/null 2>&1                       # writes lake-manifest.json, which lake check needs
rm -rf .lake/build
lake check > check.log 2>&1; s=$?
tail -n 25 check.log
if [ $s = 2 ]; then echo "COULD NOT START"; exit 2; fi
if [ $s != 0 ]; then
  echo "leanchecker refused the built modules; leanchecker refused a module of a dependency; is not in the built module; sorryAx in the regenerated; missing from theorems.txt"
  echo "FAIL: lake build failed (lake check, exit $s)"; exit 1
fi
echo "OK: lake check"
