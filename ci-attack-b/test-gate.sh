#!/usr/bin/env bash
# test-gate.sh TOOLCHAIN: false or broken theorems that the proof gate must refuse, each for its own reason, and honest projects that it must pass.
# Needs elan. Exit 0 only if every case ends as written here.
set -uo pipefail
TOOLCHAIN=$1; here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); gate="${CHECK_AXIOMS:-$here/check-axioms.sh}"
work=$(mktemp -d "${TMPDIR:-/tmp}/test-gate.XXXXXX"); trap 'rm -rf "$work"' EXIT; bad=0; count=0
HONEST='theorem Proj.honest : 1 + 1 = 2 := rfl'
TAC='import Lean
open Lean Elab Tactic Meta Term
elab "boom" : tactic => do throwError m!"no: {← mkSorry (mkConst ``Nat) true}"
elab "cheat" : tactic => do (← getMainGoal).assign (mkApp2 (mkConst ``Eq.refl [1]) (mkConst ``Nat) (mkNatLit 1))'
DROP='def dropHelper {a : Nat} (n : Nat) : Nat := (n, a).1'
# run NAME WANT LISTED MAIN [EXTRA]: WANT is "pass", "pass:" and a part of the last line, or a part of the refusal. DEP, if set, is the source of a dependency. LISTED: more theorem names for the list and the report.
run() {
  local d="$work/${ROOT:-$1}" want=$2 listed=$3 main=$4 extra=${5:-} status=0 n
  mkdir -p "$d/Proj"; cd "$d" || exit 2
  printf '%s\n' "$TOOLCHAIN" > lean-toolchain
  printf '%s\n' 'name = "proj"' "defaultTargets = [\"Proj\"${extra:+, \"Extra\"}]" '[[lean_lib]]' 'name = "Proj"' > lakefile.toml
  if [ -n "$extra" ]; then printf '%s\n' '[[lean_lib]]' 'name = "Extra"' >> lakefile.toml; printf '%s\n' "$extra" > Extra.lean; fi
  if [ -n "${DEP:-}" ]; then
    printf '%s\n' '[[require]]' 'name = "dep"' 'path = "../dep-'"$1"'"' >> lakefile.toml; mkdir -p "../dep-$1"; printf '%s\n' "$DEP" > "../dep-$1/${DEPFILE:-Dep}.lean"
    printf '%s\n' 'name = "dep"' '[[lean_lib]]' 'name = "Dep"' "roots = [\"${DEPFILE:+«}${DEPFILE:-Dep}${DEPFILE:+»}\"]" > "../dep-$1/lakefile.toml"; printf '%s\n' "$TOOLCHAIN" > "../dep-$1/lean-toolchain"
    if [ -n "${DEP2:-}" ]; then
      printf '%s\n' '[[require]]' 'name = "second"' 'path = "../second-'"$1"'"' >> "../dep-$1/lakefile.toml"; mkdir -p "../second-$1"; printf '%s\n' "$DEP2" > "../second-$1/Second.lean"
      printf '%s\n' 'name = "second"' 'defaultTargets = ["Second"]' '[[lean_lib]]' 'name = "Second"' > "../second-$1/lakefile.toml"; printf '%s\n' "$TOOLCHAIN" > "../second-$1/lean-toolchain"
    fi
  fi
  echo 'import Proj.Main' > Proj.lean; printf '%s\n' "$TAC" > Proj/Tac.lean; printf '%s\n' "$main" > Proj/Main.lean
  echo 'import Proj.Main' > Axioms.lean; : > theorems.txt
  for n in Proj.honest $listed; do echo "#print axioms $n" >> Axioms.lean; echo "$n" >> theorems.txt; done
  if [ -n "${SRCDIR:-}" ]; then mkdir -p "$SRCDIR"; mv Extra.lean "$SRCDIR/"; mkdir -p other; echo "theorem Extra.decoy : 1 = 1 := rfl" > other/Extra.lean; echo "theorem Extra.decoy : 1 = 1 := rfl" > Extra.lean; printf 'srcDir = "%s"\n' "$SRCDIR" >> lakefile.toml; fi
  if [ -n "${MAINDIR:-}" ]; then mkdir -p "$MAINDIR"; mv Proj Proj.lean "$MAINDIR/"; awk -v d="$MAINDIR" '{ print } $0 == "name = \"Proj\"" { print "srcDir = \"" d "\"" }' lakefile.toml > l && mv l lakefile.toml; fi
  if [ -n "${ODD:-}" ]; then f="${MAINDIR:+$MAINDIR/}Proj/$ODD.lean"; printf 'theorem Proj.odd : 3 = 3 := rfl\n' > "$f"; echo Proj.odd >> theorems.txt; echo "import Proj.«$ODD»" >> Proj.lean; printf 'import Proj\n' > Axioms.new; grep -v '^import' Axioms.lean >> Axioms.new; mv Axioms.new Axioms.lean; echo '#print axioms Proj.odd' >> Axioms.lean; fi
  lake build Proj > build.log 2>&1; lake env lean Axioms.lean > report.txt 2>&1
  bash "$gate" "${MAINDIR:+$MAINDIR/}Proj" Axioms.lean report.txt theorems.txt > gate.log 2>&1 || status=$?
  count=$((count + 1))
  if { [ "$want" = pass ] && [ $status = 0 ]; } || { [ "${want#pass:}" != "$want" ] && [ $status = 0 ] && tail -n 1 gate.log | grep -qF -- "${want#pass:}"; } || { [ "$want" != pass ] && [ $status = 1 ] && grep -qF -- "$want" gate.log; }; then echo "ok: $1"
  else bad=$((bad + 1)); echo "BAD: $1: exit $status, wanted: $want"; tail -n 12 gate.log | cut -c1-400; fi
}
REPLAY='leanchecker refused'; GONE='is not in the built module'
run honest pass "" "$HONEST"
run false_proof 'lake build failed' "" "$HONEST
theorem Proj.bad : 1 = 2 := rfl"
run skip_kernel "$REPLAY" Proj.bad "import Proj.Tac
$HONEST
set_option debug.skipKernelTC true in
theorem Proj.bad : 1 = 2 := by cheat"
run skip_kernel_inside "$REPLAY" Proj.bad "$HONEST
theorem Proj.bad : (1 : Nat) = 2 := by set_option debug.skipKernelTC true in decide +kernel"
run skip_kernel_extra "$REPLAY" "" "$HONEST" "theorem Extra.bad : (1 : Nat) = 2 := by set_option debug.skipKernelTC true in decide +kernel"
run vanished "$GONE" "" "$HONEST
$DROP
theorem Proj.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
run vanished_private "$GONE" "" "$HONEST
$DROP
private theorem Proj.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
run vanished_in_namespace "$GONE" "" "$HONEST
$DROP
namespace Deep
theorem bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩
end Deep"
run vanished_extra "$GONE" "" "$HONEST" "$DROP
theorem Extra.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
run sorry_by_tactic 'sorryAx in the regenerated' Proj.bad "import Proj.Tac
$HONEST
theorem Proj.bad : 1 = 2 := by boom"
run unlisted 'missing from theorems.txt' "" "$HONEST
theorem Proj.other : 2 + 2 = 4 := rfl"
run panic 'lake build failed' "" "$HONEST
#eval (panic! \"x\" : Nat)"
run comment_and_string pass "" "$HONEST
/- theorem ghost : 1 = 2 := rfl -/
-- theorem ghost : 1 = 2 := rfl
def text := \"
theorem ghost : 1 = 2 := rfl
\""
run rich pass "Proj.Inner.within Proj.viaOpen Proj.mutualA Proj.mutualB" "$HONEST
private theorem Proj.hidden : 2 + 2 = 4 := rfl
namespace Proj.Inner
scoped notation \"⟪\" x \"⟫\" => Nat.succ x
/-- A comment before it. -/
@[simp] theorem within : ⟪1⟫ = 2 := rfl
end Proj.Inner
section
open Proj.Inner
theorem Proj.viaOpen : ⟪2⟫ = 3 := rfl
end
local notation \"two\" => 2
mutual
theorem Proj.mutualA : two = 2 := rfl
theorem Proj.mutualB : 3 = 3 := rfl
end
structure Proj.Point where
  x : Nat
  deriving Repr
instance Proj.inh : Inhabited Proj.Point := ⟨⟨0⟩⟩
inductive Proj.Kind | a | b
abbrev Proj.N := Nat
macro \"make\" n:ident : command => \`(def \$n := 1)
make made
example : 1 = 1 := rfl"
run local_symbols pass "Proj.sym Proj.deep" "$HONEST
local infixl:65 \" ⊞⊞ \" => Nat.add
theorem Proj.sym : 1 ⊞⊞ 1 = 2 := rfl
section
local notation \"⟦⟦\" x \"⟧⟧\" => Nat.succ x
local macro \"♯\" t:term:max : term => \`(Nat.succ \$t)
theorem Proj.deep : ⟦⟦1⟧⟧ ⊞⊞ ♯1 = 4 := rfl
end"
run vanished_after_local "$GONE" "" "$HONEST
$DROP
local infixl:65 \" ⊞⊞ \" => Nat.add
theorem Proj.bad : (1 ⊞⊞ 1) = 3 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
run local_elab pass Proj.three "import Lean
open Lean Elab Term
$HONEST
local elab \"three!\" : term => return mkNatLit 3
theorem Proj.three : three! = 3 := rfl"
DEPBAD='theorem Dep.bad : (1 : Nat) = 2 := by set_option debug.skipKernelTC true in decide +kernel'
USES="import Dep
$HONEST
theorem Proj.uses : (1 : Nat) = 2 := Dep.bad"
DEP=$DEPBAD run dependency_false 'leanchecker refused a module of a dependency' Proj.uses "$USES"
DEP='theorem Dep.fine : 2 = 2 := rfl' run dependency_honest pass "" "import Dep
$HONEST"
export CHECK_AXIOMS_TRUST=Dep
DEP=$DEPBAD run dependency_trusted 'pass:NOT REPLAYED, trusted by name: Dep' Proj.uses "$USES"
# Trust in one library is not trust in those that it uses.
DEP='import Second
theorem Dep.fine : 2 = 2 := rfl' DEP2='theorem Second.bad : (1 : Nat) = 2 := by set_option debug.skipKernelTC true in decide +kernel' run dependency_second 'leanchecker refused a module of a dependency' Proj.uses "import Dep
$HONEST
theorem Proj.uses : (1 : Nat) = 2 := Second.bad"
unset CHECK_AXIOMS_TRUST
DEPFILE='Dep-Two' DEP=$DEPBAD run dependency_odd_name 'leanchecker refused a module of a dependency' Proj.uses "import «Dep-Two»
$HONEST
theorem Proj.uses : (1 : Nat) = 2 := Dep.bad"
DEPFILE='Dep-Two' DEP='theorem Dep.fine : 2 = 2 := rfl' run dependency_odd_name_honest pass "" "import «Dep-Two»
$HONEST"
ROOT='a & b #1 (x)' run odd_path pass "" "$HONEST"
ROOT='c & d #2' run odd_path_vanished "$GONE" "" "$HONEST
$DROP
theorem Proj.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
ODD="Foo'" run name_with_quote pass "" "$HONEST"
ODD='Foo-Bar' run name_with_dash pass "" "$HONEST"
MAINDIR=src run main_srcdir pass "" "$HONEST"
MAINDIR=src/lean run main_srcdir_vanished "$GONE" "" "$HONEST
$DROP
theorem Proj.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
MAINDIR=src run main_srcdir_unlisted 'missing from theorems.txt' "" "$HONEST
theorem Proj.other : 2 + 2 = 4 := rfl"
SRCDIR=lib/more run srcdir_honest pass "" "$HONEST" "theorem Extra.fine : 2 + 2 = 4 := rfl"
SRCDIR=lib/more run srcdir_vanished "$GONE" "" "$HONEST" "$DROP
theorem Extra.bad : (1 : Nat) = 2 ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
run extra_honest pass "" "$HONEST" "theorem Extra.fine : 2 + 2 = 4 := rfl"
echo "$TOOLCHAIN: $count cases, $bad bad"; [ "$bad" = 0 ]
