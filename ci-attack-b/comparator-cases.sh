#!/bin/bash
# comparator-cases.sh TOOLCHAIN: does `lake comparator` see that a solution proves another statement, or nothing at all? For GitHub only.
set -u; bad=0
t() { # NAME accepted|rejected CHALLENGE SOLUTION
  d=$(mktemp -d "${TMPDIR:-/tmp}/cmp.XXXXXX"); cd "$d" || exit 2; echo "$TC" > lean-toolchain
  printf '%s\n' 'name = "p"' '[[lean_lib]]' 'name = "Challenge"' '[[lean_lib]]' 'name = "Solution"' > lakefile.toml
  printf '%s\n' "$3" > Challenge.lean; printf '%s\n' "$4" > Solution.lean
  echo '{"challenge_module":"Challenge","solution_module":"Solution","theorem_names":["goal"],"permitted_axioms":["propext","Quot.sound","Classical.choice"]}' > comparator.json
  lake update > /dev/null 2>&1; rm -rf .lake; lake comparator > out.log 2>&1; s=$?; case $s in 0) r=accepted;; 1) r=rejected;; *) r="could not start";; esac
  if [ "$r" = "$2" ]; then echo "ok: $1: $r"; else bad=$((bad+1)); echo "BAD: $1: $r, wanted $2"; fi; grep -v '^ *$' out.log | tail -n 3 | cut -c1-260 | sed 's/^/     /'; }
TC=$1; G='theorem goal : 1 + 1 = 2 := sorry'; F='theorem goal : (1 : Nat) = 2 := sorry'
t honest accepted "$G" 'theorem goal : 1 + 1 = 2 := rfl'
t other_statement rejected "$G" 'theorem goal : 2 + 2 = 4 := rfl'
t missing rejected "$G" 'theorem other : 1 + 1 = 2 := rfl'
t left_sorry rejected "$G" "$G"
t new_axiom rejected "$F" 'axiom cheat : (1 : Nat) = 2
theorem goal : (1 : Nat) = 2 := cheat'
t kernel_skipped rejected "$F" 'theorem goal : (1 : Nat) = 2 := by set_option debug.skipKernelTC true in decide +kernel'
t notation_changed rejected "$F" 'local notation:50 a " = " b => (fun _ _ => True) a b
theorem goal : (1 : Nat) = 2 := trivial'
t vanished rejected "$F" 'def dropHelper {a : Nat} (n : Nat) : Nat := (n, a).1
theorem goal : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩'
echo "comparator, $TC: $bad bad"; [ $bad = 0 ]
