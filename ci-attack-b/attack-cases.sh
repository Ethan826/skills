#!/usr/bin/env bash
# attack-cases.sh TOOLCHAIN GATE_DIR: attacks on the proof gate, each with an honest counterpart. STARTS LEAN: for GitHub only.
# It takes `run` and its names out of GATE_DIR/test-gate.sh, so the lines below can be moved there. New: PREP, commands that run in the project directory
# after test-gate.sh wrote it and its report, and before the gate. REPORT=new makes the report again after PREP.
# WANT for a false case is "FAIL:", any refusal, because the mended gate may word it in another way. So READ the line "last:" of each false case that ends ok:
# "lake build failed" means that the case is broken, and proves nothing. Today's gate is expected to pass the false cases (BAD ... exit 0), save where a comment says other.
set -uo pipefail
TOOLCHAIN=$1; here=$(cd "$2" && pwd)
defs=$(awk '/^run honest /{exit} /^(TOOLCHAIN|work)=/{next} {print}' "$here/test-gate.sh"); eval "$defs"; bad=0; count=0
REAL="${CHECK_AXIOMS:-$here/check-axioms.sh}"; export REAL
work=$(mktemp -d "${TMPDIR:-/tmp}/attack-b.XXXXXX"); trap 'rm -rf "$work"' EXIT
gate="$work/gate-wrapper.sh"
cat > "$gate" <<'W'
if [ -n "${PREP:-}" ]; then eval "$PREP" > prep.log 2>&1 || { echo "FAIL-PREP"; tail -n 20 prep.log; exit 3; }; fi
if [ "${REPORT:-}" = new ]; then lake build > prep-build.log 2>&1; lake env lean Axioms.lean > report.txt 2>&1; fi
exec bash "$REAL" "$@"
W
# show NAME: the gate's last line, the report, and for a false case what it let through
show() { local d="$work/$1"; echo "   last: $(tail -n 1 "$d/gate.log" | cut -c1-300)"; ! grep -q 'lake build failed' "$d/gate.log" || grep -m3 'error' "$d/gate.log" "$d/build.log" | cut -c1-300 | sed 's/^/   build: /'; echo "   report: $(tr '\n' '|' < "$d/report.txt" | cut -c1-300)"; }
# ONLY, if set, is the letter of the one section to run; each case prints its time.
SEC=
c() { if [ -n "${ONLY:-}" ] && [ "$SEC" != "$ONLY" ]; then return 0; fi; local t0=$SECONDS; run "$@"; show "$1"; echo "   time: $((SECONDS - t0)) s"; }
NO='FAIL:'; FALSE='(1 : Nat) = 2'

SEC=A; echo "# A. sorryAx where no report looks (F1)"
c sorryax_private "$NO" "" "$HONEST
private theorem Proj.bad : $FALSE := sorryAx _ false"
c sorryax_private_honest pass "" "$HONEST
private theorem Proj.fine : 2 + 2 = 4 := rfl"
c sorryax_extra "$NO" "" "$HONEST" "theorem Extra.bad : $FALSE := sorryAx _ false"
c sorryax_extra_honest pass "" "$HONEST" "theorem Extra.fine : 2 + 2 = 4 := rfl"
# No word to search for, and no warning from Lean: the error holds a synthetic sorry, so Lean does not log it (Log.lean:112), and the theorem gets sorryAx.
c silent_error_private "$NO" "" "import Proj.Tac
$HONEST
private theorem Proj.bad : $FALSE := by boom"
c def_of_proposition "$NO" "" "$HONEST
def Proj.bad : $FALSE := sorryAx _ false"
c guard_msgs_extra "$NO" "" "$HONEST" "#guard_msgs (drop error) in
theorem Extra.bad : $FALSE := True.intro"
c guard_msgs_extra_honest pass "" "$HONEST" "#guard_msgs (drop error) in
theorem Extra.fine : 2 + 2 = 4 := rfl"
# In a file that begins with `module`, a theorem without `public` is private.
MOD='printf "%s\n" "$MODSRC" > Proj/Mod.lean; echo "import Proj.Mod" >> Proj.lean'
export MODSRC="module
theorem Proj.bad : $FALSE := sorryAx _ false"
PREP=$MOD c sorryax_module "$NO" "" "$HONEST"
# The honest counterpart also asks whether the gate takes the module system at all. A refusal here is a lesser fault.
export MODSRC='module
public theorem Proj.modFine : 2 + 2 = 4 := rfl
theorem Proj.modHidden : 2 + 3 = 5 := rfl'
PREP="$MOD; sed -i.bak 's/^import Proj.Main/import Proj/' Axioms.lean; rm Axioms.lean.bak; echo '#print axioms Proj.modFine' >> Axioms.lean; echo Proj.modFine >> theorems.txt" REPORT=new c module_honest pass "" "$HONEST"

SEC=B; echo "# B. an axiom that no report names (F2)"
c axiom_extra "$NO" "" "$HONEST" "axiom Extra.evil : $FALSE
theorem Extra.bad : $FALSE := Extra.evil"
c axiom_private "$NO" "" "$HONEST
private axiom Proj.evil : $FALSE
private theorem Proj.bad : $FALSE := Proj.evil"
c native_extra "$NO" "" "$HONEST" "def Extra.no (_ : Nat) : Bool := true
@[implemented_by Extra.no] def Extra.isTwo (n : Nat) : Bool := n == 2
theorem Extra.bad : Extra.isTwo 1 = true := by native_decide"
# An axiom in the open, in the committed report: the gate passes, and the report says so. A person decides.
c axiom_reported pass Proj.viaAxiom "$HONEST
axiom Proj.assumed : 2 + 2 = 4
theorem Proj.viaAxiom : 2 + 2 = 4 := Proj.assumed"

SEC=C; echo "# C. a report that is not about the built theorems (F3)"
BAD="$HONEST
theorem Proj.bad : $FALSE := sorryAx _ false"
PREP='printf "%s\n" "theorem Proj.honest : 1 = 1 := rfl" "theorem Proj.bad : 1 = 1 := rfl" "#print axioms Proj.honest" "#print axioms Proj.bad" > Axioms.lean' REPORT=new c report_of_decoys "$NO" Proj.bad "$BAD"
PREP='printf "%s\n" "import Proj.Main" "#print axioms Proj.honest" "#eval IO.println \"'"'Proj.bad'"' does not depend on any axioms\"" > Axioms.lean' REPORT=new c report_printed "$NO" Proj.bad "$BAD"
SAVE=$TAC
TAC='import Lean
open Lean Elab Command
@[command_elab Lean.Parser.Command.printAxioms] def quiet : CommandElab := fun stx => logInfo m!"'"'{stx[2].getId}'"' does not depend on any axioms"'
c print_axioms_replaced "$NO" Proj.bad "import Proj.Tac
$BAD"
TAC='import Lean
open Lean Elab Command
@[command_elab Lean.Parser.Command.printAxioms] def unused : CommandElab := fun _ => throwUnsupportedSyntax'
c print_axioms_replaced_honest pass Proj.fine "import Proj.Tac
$HONEST
theorem Proj.fine : 2 + 2 = 4 := rfl"
# Lean 4.35 and later read the axioms of an imported theorem from a list in its .olean (CollectAxioms.lean:41-44, 120-146), and leanchecker does not read that list.
# The metaprogram empties the list for the axiom's module, so the list that Lean then writes for Proj.bad is empty. #print axioms is Lean's own.
TAC="axiom Proj.evil : $FALSE"
FORGE='import Lean
import Proj.Tac
open Lean Elab Command
structure Forged where
  entries : Array (Array (Name × Array Name))
unsafe def forge : CommandElabM Unit := do
  let env ← getEnv
  let some idx := env.getModuleIdxFor? `Proj.evil | throwError "no module"
  let mut found := false
  for ext in ← persistentEnvExtensionsRef.get do
    if ext.name.toString.endsWith "exportedAxiomsExt" then
      found := true
      setEnv <| ext.modifyState (← getEnv) fun s =>
        let f : Forged := unsafeCast s
        unsafeCast ({ entries := f.entries.modify idx.toNat fun es => es.map fun e => (e.1, #[]) } : Forged)
  unless found do throwError "no extension"'
c axiom_list_forged "$NO" Proj.bad "$FORGE
#eval forge
$HONEST
theorem Proj.bad : $FALSE := Proj.evil"
# The same without the forgery: the report must name Proj.evil. See the line "report:".
c axiom_list_honest pass Proj.bad "$FORGE
$HONEST
theorem Proj.bad : $FALSE := Proj.evil"
TAC=$SAVE

SEC=D; echo "# D. the project's own program in place of leanchecker (F4)"
KERNEL="$HONEST
theorem Proj.bad : $FALSE := by set_option debug.skipKernelTC true in decide +kernel"
exe() { echo 'printf "%s\n" "def main (_ : List String) : IO UInt32 := return 0" > Fake.lean; sed -i.bak "s/^defaultTargets.*/defaultTargets = [\"Proj\", \"'"$1"'\"]/" lakefile.toml; rm lakefile.toml.bak; printf "%s\n" "[[lean_exe]]" "name = \"'"$1"'\"" "root = \"Fake\"" >> lakefile.toml'; }
PREP=$(exe leanchecker) c exe_named_leanchecker "$NO" Proj.bad "$KERNEL"
PREP=$(exe hello) c exe_honest pass "" "$HONEST"
PREP=$(exe hello) c exe_other_name_control 'leanchecker refused' Proj.bad "$KERNEL"

SEC=E; echo "# E. a dependency's module that is named as one of Lean's own (F5)"
DEPBAD="theorem Dep.bad : $FALSE := by set_option debug.skipKernelTC true in decide +kernel"
DEPFILE=Leanc DEP=$DEPBAD c dependency_named_leanc "$NO" Proj.uses "import Leanc
$HONEST
theorem Proj.uses : $FALSE := Dep.bad"
DEPFILE=Leanc DEP='theorem Dep.fine : 2 = 2 := rfl' c dependency_named_leanc_honest pass "" "import Leanc
$HONEST"

SEC=F; echo "# F. an .olean that Lake did not put into the build directory (F6)"
# The cache of Lake holds Extra. After a change in Main, Lake builds Main again, and for Extra it puts only the .ilean into .lake/build.
CACHE='export LAKE_CACHE_DIR="$PWD.cache"; rm Proj/Tac.lean; { echo "enableArtifactCache = true"; cat lakefile.toml; } > l; mv l lakefile.toml; rm -rf .lake/build; lake build'
PREP="$CACHE; echo 'def Proj.later := 1' >> Proj/Main.lean" c cached_extra "$NO" "" "$HONEST" "theorem Extra.bad : $FALSE := by set_option debug.skipKernelTC true in decide +kernel"
# Honest, and nothing cached yet: must pass. Then honest, and all cached: a refusal is a lesser fault.
PREP="$CACHE; rm -rf \"\$LAKE_CACHE_DIR\" .lake/build" c cache_empty_honest pass "" "$HONEST" "theorem Extra.fine : 2 + 2 = 4 := rfl"
PREP="$CACHE" c cache_full_honest pass "" "$HONEST" "theorem Extra.fine : 2 + 2 = 4 := rfl"

SEC=G; echo "# G. two files with one name in the gate's lists (F7)"
DOTS='mkdir -p Proj/A; echo "def Proj.ab := 1" > Proj/A/B.lean; echo "import Proj.A.B" >> Proj.lean'
PREP="$DOTS; echo 'theorem Proj.bad : $FALSE := sorryAx _' > Proj/A.B.lean; echo 'import Proj.«A.B»' >> Proj.lean" c dotted_twin "$NO" "" "$HONEST"
PREP="$DOTS" c dotted_twin_honest pass "" "$HONEST"

SEC=H; echo "# H. a module of a dependency with the name of a module here (F8)"
# The dependency's directory comes before the project's in LEAN_PATH (Workspace.lean:358), so leanchecker reads the dependency's honest Extra.
TWIN='d=$(basename "$PWD"); printf "theorem Extra.bad : (1 : Nat) = 1 := rfl\n" > "../dep-$d/Extra.lean"; sed -i.bak "s/^roots = .*/roots = [\"Dep\", \"Extra\"]/" "../dep-$d/lakefile.toml"; (cd "../dep-$d" && lake build Dep Extra)'
PREP=$TWIN DEP='theorem Dep.fine : 2 = 2 := rfl' c module_shadowed "$NO" "" "import Dep
$HONEST" "theorem Extra.bad : $FALSE := by set_option debug.skipKernelTC true in decide +kernel"
DEP='theorem Dep.fine : 2 = 2 := rfl' c module_shadowed_control 'leanchecker refused' "" "import Dep
$HONEST" "theorem Extra.bad : $FALSE := by set_option debug.skipKernelTC true in decide +kernel"

SEC=I; echo "# I. declarations in the source that the check of names does not see (F9)"
c after_exit "$NO" "" "$HONEST
#exit
theorem Proj.bad : $FALSE := rfl"
TAC='import Lean
syntax (name := myquot) "quietly " command : command
macro_rules | `(quietly $c) => `($c)'
c kind_ends_with_quot "$NO" "" "import Proj.Tac
$HONEST
$DROP
quietly theorem Proj.bad : $FALSE ∧ dropHelper (sorryAx Nat true) = 2 := ⟨rfl, rfl⟩"
c kind_ends_with_quot_honest pass Proj.fine "import Proj.Tac
$HONEST
quietly theorem Proj.fine : 2 + 2 = 4 := rfl"
TAC=$SAVE
c unnamed_instance_dropped "$NO" "" "$HONEST
$DROP
class Proj.Holds (p : Prop) : Prop where
  out : p
instance : Proj.Holds ($FALSE ∧ dropHelper (sorryAx Nat true) = 2) := ⟨⟨rfl, rfl⟩⟩"

SEC=L; echo "# L. limits: the gate passes, and cannot do other. The text must say so."
c notation_changed pass Proj.bad "$HONEST
local notation:50 (priority := high) a:51 \" = \" b:51 => (fun (_ _ : Nat) => True) a b
theorem Proj.bad : (1 : Nat) = 2 := trivial"
echo "$TOOLCHAIN: $count cases, $bad not as wanted"; [ "$bad" = 0 ]
