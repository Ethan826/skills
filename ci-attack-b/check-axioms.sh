#!/usr/bin/env bash
# Proof gate for a Lean 4 project. Run it from the project root.
#
# Usage: check-axioms.sh <source-dir> <axioms-file> <committed-report> <theorem-list>
# Example: check-axioms.sh Resolver Resolver/Axioms.lean axioms-report.txt theorems.txt
#
# <theorem-list> holds one fully qualified theorem name per line; blank
# lines and lines starting with # are ignored. It must name exactly the
# theorems written in <source-dir>, which the gate reads back from the
# built environment, so a theorem left out of both the list and the
# report still fails. <source-dir> is relative to the project root, and
# its modules are <source-dir>.lean (if present) and every .lean file
# under it. The gate refuses symbolic links: it fails, before it deletes
# or searches anything, if .lake in the project root is one or if any
# exists under the project root outside .lake/. Exits 0 only if every
# check passes, 1 if a check fails and 2 on bad usage.
#
# The steps that read the build use Lean's metaprogramming API (checked on
# Lean 4.35.0 and 4.37.1). A toolchain that changes it fails the gate rather
# than passing it. declared.lean must lie beside this script.

set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

# Lean goes on after an internal error (PANIC) and exits 0 unless told to stop.
export LEAN_ABORT_ON_PANIC=1

if [ $# -ne 4 ]; then
  echo "Usage: $0 <source-dir> <axioms-file> <committed-report> <theorem-list>" >&2
  exit 2
fi
SRC=${1%/} AXIOMS=$2 REPORT=$3 THEOREMS=$4
case $SRC in
  /* | ../* | . | '') echo "source dir must be a path below the project root" >&2; exit 2 ;;
esac
WORK=$(mktemp -d "${TMPDIR:-/tmp}/check-axioms.XXXXXX")
trap 'rm -rf "$WORK"' EXIT

fail() { echo "FAIL: $*" >&2; exit 1; }

# Lean's own programs, by their full paths: `lake env` puts the programs that
# the project builds before all others.
PREFIX=$(lean --print-prefix) || fail "lean --print-prefix failed"
LEAN=$PREFIX/bin/lean LEANCHECKER=$PREFIX/bin/leanchecker CORE=$PREFIX/lib/lean
[ -x "$LEAN" ] && [ -x "$LEANCHECKER" ] || fail "no lean or leanchecker in $PREFIX/bin"
PRINTENV=$(command -v printenv) || fail "no printenv"
# A cache would keep built modules outside the build folder.
export LAKE_ARTIFACT_CACHE=false

# grep exits 0 on a match, 1 on none and 2 on an error. errexit cannot
# enforce "must not match", so each status is handled here.
must_not_match() {
  local what=$1 status=0
  shift
  grep "$@" || status=$?
  case $status in
    0) fail "$what" ;;
    1) ;;
    *) fail "grep could not run ($what)" ;;
  esac
}

# Symbolic links are outside the gate's input domain, so it refuses them
# before it deletes or searches anything: a symlinked .lake would make the
# clean below delete whatever build it points to (a dependency's, say), and
# the source search does not follow a symlinked source.
[ ! -L .lake ] ||
  fail ".lake in the project root is a symbolic link; the gate refuses symbolic links and removed nothing"
find . -path ./.lake -prune -o -type l -print > "$WORK/links" ||
  fail "could not list the symbolic links under the project root"
if [ -s "$WORK/links" ]; then
  fail "symbolic link under the project root: $(head -n 1 "$WORK/links"); the gate refuses symbolic links and removed nothing"
fi

[ -d "$SRC" ] || fail "source directory $SRC not found"

# 1. Rebuild the project's own modules from scratch: the default targets,
# then every module under <source-dir> by name, since the default targets
# can leave out a file nothing imports. Only the root package's build
# directory, .lake/build, is removed; every dependency's build is kept (a
# bare `lake clean` deletes them all, so a project that requires Mathlib
# would rebuild it on every run). A root lakefile that mentions buildDir
# at all, even to set the default, fails the gate and nothing is removed,
# since the script cannot tell the build directory without guessing.
LAKEFILE_FOUND=0
for LAKEFILE in lakefile.toml lakefile.lean; do
  [ -f "$LAKEFILE" ] || continue
  LAKEFILE_FOUND=1
  must_not_match "$LAKEFILE mentions buildDir; the gate removes only .lake/build, so it removed nothing" \
    -q -e buildDir "$LAKEFILE"
done
[ "$LAKEFILE_FOUND" = 1 ] || fail "no lakefile.toml or lakefile.lean in the project root"
# A module name as Lean writes it: a part that is no plain identifier goes
# in «». Imports and the command lines of lake and leanchecker need this.
quoted() {
  printf '%s\n' "$1" | awk -F. '{ for (i = 1; i <= NF; i++)
    printf "%s%s", (i > 1 ? "." : ""), ($i ~ /^[A-Za-z_][A-Za-z0-9_]*$/ ? $i : "«" $i "»"); print "" }'
}
# Replay the modules named on standard input, one a line, in batches.
replay() { while IFS= read -r module; do quoted "$module"; done | tr '\n' '\0' | xargs -0 -n 300 lake env "$LEANCHECKER" > "$WORK/leanchecker.log" 2>&1; }

# Module names: <source-dir>.lean, then every .lean file under it. If the
# library has a srcDir, such as src for src/Resolver, that part of the path
# is not in the names. Lake is asked about the first file, with more and more
# of the path left out.
{ if [ -f "$SRC.lean" ]; then echo "$SRC.lean"; fi
  find "$SRC" -name '*.lean' | LC_ALL=C sort; } > "$WORK/files"
[ -s "$WORK/files" ] || fail "no .lean files under $SRC"
# A dot in a file name would give two files one name in the lists below.
DOTTED=$(find . -name .lake -prune -o -type f -name '*.lean' -print | awk -F/ '{ n = $NF; sub(/\.lean$/, "", n); if (n ~ /\./) print }' | grep -v '^\./lakefile\.' | head -n 1 || true)
[ -z "$DOTTED" ] || fail "a dot in the name of a source file: $DOTTED"
FIRST=$(head -n 1 "$WORK/files")
FIRST_REAL=$(cd "$(dirname "$FIRST")" && pwd -P)/$(basename "$FIRST")
REST=$FIRST SRCDIR="" SRCDIR_KNOWN=0
while :; do
  name=${REST%.lean}
  if file=$(lake query "+$(quoted "${name//\//.}"):lean" 2> "$WORK/query.log") && [ -f "$file" ] &&
    [ "$(cd "$(dirname "$file")" && pwd -P)/$(basename "$file")" = "$FIRST_REAL" ]; then
    SRCDIR_KNOWN=1
    break
  fi
  case $REST in */*) SRCDIR="$SRCDIR${REST%%/*}/" REST=${REST#*/} ;; *) break ;; esac
done
if [ "$SRCDIR_KNOWN" != 1 ]; then
  cat "$WORK/query.log" >&2
  fail "Lake knows no module whose source is $FIRST"
fi
MODULES=$(while IFS= read -r file; do
  file=${file#"$SRCDIR"}
  file=${file%.lean}
  printf '%s\n' "${file//\//.}"
done < "$WORK/files")
[ -n "$MODULES" ] || fail "no .lean files under $SRC"
rm -rf .lake/build || fail "could not remove .lake/build"
MODULE_ARGS=()
while IFS= read -r module; do MODULE_ARGS+=("$(quoted "$module")"); done <<< "$MODULES"
if ! { lake build && lake build "${MODULE_ARGS[@]}"; } > "$WORK/build.log" 2>&1; then
  tail -n 40 "$WORK/build.log" >&2
  fail "lake build failed"
fi

# 2. No placeholder in the project's own sources: every .lean file under
# the project root outside .lake/, not only the modules under <source-dir>,
# since `lake build` also builds the root package's other default targets.
# The scan also matches comments and files nothing builds, which errs on
# the safe side. The build log is not scanned: it holds the dependencies'
# warnings too, including ones replayed from cache, about declarations no
# reported theorem uses.
# One recursive grep, with no list of paths, so no number of sources can
# overflow an argument list. The symlink refusal above runs first, so -r
# meets no link to skip. --exclude-dir=.lake skips every directory named
# .lake at any depth: no project source may live under one. A sorry or
# admit in a comment or a string also fails the gate: it fails closed.
STATUS=0
grep -rnwE 'sorry|admit' --include='*.lean' --exclude-dir=.lake . || STATUS=$?
case $STATUS in
  0) fail "sorry or admit in the sources" ;;
  1) ;;
  *) fail "grep could not search the sources (exit $STATUS)" ;;
esac

# Every module that Lake built in the root package, default targets outside
# <source-dir> included. The build directory was removed above, so nothing
# stale is in it.
BUILT=$(cd .lake/build/lib/lean && find . -name '*.olean' | LC_ALL=C sort | sed -e 's#^\./##' -e 's/\.olean$//' -e 's#/#.#g')
[ -n "$BUILT" ] || fail "no built modules under .lake/build/lib/lean; if the project uses Lake's artifact cache, turn it off"
# Each module that Lake finished has an .ilean. One without an .olean is in a cache, where the checks below would miss it.
ILEANS=$(cd .lake/build/lib/lean && find . -name '*.ilean' | LC_ALL=C sort | sed -e 's#^\./##' -e 's/\.ilean$//' -e 's#/#.#g')
[ "$ILEANS" = "$BUILT" ] || fail "some built modules are not in the build folder; turn off Lake's artifact cache (enableArtifactCache)"
BUILT_ARGS=()
while IFS= read -r module; do BUILT_ARGS+=("$module"); done <<< "$BUILT"

# 2b. Replay every declaration of the project's modules through the kernel.
# `#print axioms` cannot see a declaration that was added without the
# kernel's check (debug.skipKernelTC, or a metaprogram).
if ! printf '%s\n' "${BUILT_ARGS[@]}" | replay; then
  tail -n 20 "$WORK/leanchecker.log" >&2
  fail "leanchecker refused the built modules, or could not run"
fi

# 2b'. Read the compiled files with a program of ours: what does each proof
# rest on, and which modules of dependencies are imported?
LEAN_PATH_OF_PROJECT=$(lake env "$PRINTENV" LEAN_PATH) || fail "lake env gives no LEAN_PATH"
if ! LEAN_PATH=$LEAN_PATH_OF_PROJECT "$LEAN" --run "$HERE/audit.lean" .lake/build/lib/lean "$CORE" "$REPORT" "${BUILT_ARGS[@]}" \
  > "$WORK/audit.txt" 2> "$WORK/audit.err"; then
  head -n 20 "$WORK/audit.err" >&2
  fail "the compiled proofs rest on something that the committed report does not name, or could not be read"
fi
# Replay the modules of dependencies too: a theorem here can rest on one there
# that the kernel never saw. CHECK_AXIOMS_TRUST may name roots, such as
# "Mathlib Batteries", that are too large to replay. The last line of the
# output then says that they were not replayed.
DEPENDENCIES=() TRUSTED=""
while read -r _ module; do
  case " ${CHECK_AXIOMS_TRUST:-} " in
    *" ${module%%.*} "*) case " $TRUSTED " in *" ${module%%.*} "*) ;; *) TRUSTED="$TRUSTED ${module%%.*}" ;; esac ;;
    *) DEPENDENCIES+=("$module") ;;
  esac
done < <(grep '^dependency ' "$WORK/audit.txt" || true)
if [ "${#DEPENDENCIES[@]}" -gt 0 ] &&
  ! printf '%s\n' "${DEPENDENCIES[@]}" | replay; then
  tail -n 20 "$WORK/leanchecker.log" >&2
  fail "leanchecker refused a module of a dependency, or could not run"
fi

# 2c. Every declaration written in a built module exists in that module. This
# covers each name that the source itself declares. A name that a macro or
# another command makes up is not in the source, so it is not checked here.
# Lean drops a declaration without a message when its error holds a
# synthetic sorry. Lean's own parser finds each declared name in the source,
# and a constant must have its name at that place.
# Lake says which file a module was built from, in any srcDir.
HEREROOT=$(pwd -P)
source_of() {
  local file real
  file=$(lake query "+$(quoted "$1"):lean" 2> "$WORK/query.log") || { cat "$WORK/query.log" >&2; return 0; }
  [ -f "$file" ] || return 0
  real=$(cd "$(dirname "$file")" && pwd -P)/$(basename "$file")
  case "$real" in "$HEREROOT"/*) printf '%s\n' "$real" ;; esac
}
for module in "${BUILT_ARGS[@]}"; do
  source_file=$(source_of "$module")
  [ -n "$source_file" ] || fail "Lake names no source file below the project root for the built module $module"
  { echo "import $(quoted "$module")"; cat "$HERE/declared.lean"; } > "$WORK/Declared.lean"
  if ! DECLARED_MODULE=$module DECLARED_FILE=$source_file lake env "$LEAN" "$WORK/Declared.lean" > "$WORK/declared.log" 2>&1; then
    cat "$WORK/declared.log" >&2
    fail "a declaration in $source_file is not in the built module, or the source could not be read"
  fi
  grep -q '^declared names found: ' "$WORK/declared.log" || fail "the check of declared names gave no result for $source_file"
done

# 3. Regenerate the axioms report. A placeholder anywhere it reaches, a
# dependency's included, shows up there as sorryAx, which fails the gate
# whatever the committed report says.
if ! lake env "$LEAN" "$AXIOMS" > "$WORK/axioms.new" 2>&1; then
  cat "$WORK/axioms.new" >&2
  fail "lake env lean $AXIOMS failed"
fi
must_not_match "sorryAx in the regenerated axioms report" -nF sorryAx "$WORK/axioms.new"

# 4. The theorem list names exactly the theorems written in the sources,
# read from the built environment. A theorem counts if it has source
# declaration ranges and is not private, which leaves out generated
# lemmas (eq_1, injEq, sizeOf_spec). A private theorem cannot be named
# in the axioms file; the placeholder checks above still cover it.
[ -f "$THEOREMS" ] || fail "theorem list $THEOREMS not found"
{
  echo "import Lean"
  while IFS= read -r module; do echo "import $(quoted "$module")"; done <<< "$MODULES"
  echo 'open Lean in'
  echo '#eval show CoreM Unit from do'
  echo '  let env ← getEnv'
  echo "  let mods : Array Name := #[$(while IFS= read -r module; do printf '`%s\n' "$(quoted "$module")"; done <<< "$MODULES" | paste -sd, -)]"
  echo '  for (m, d) in env.header.moduleNames.zip env.header.moduleData do'
  echo '    if mods.contains m then'
  echo '      for n in d.constNames do'
  echo '        if let some (.thmInfo _) := env.find? n then'
  echo '          if !isPrivateName n && (← findDeclarationRanges? n).isSome then'
  echo '            IO.println n'
} > "$WORK/Inventory.lean"
if ! lake env "$LEAN" "$WORK/Inventory.lean" > "$WORK/inventory.raw" 2>&1; then
  cat "$WORK/inventory.raw" >&2
  fail "could not read the theorem inventory from the built project"
fi
LC_ALL=C sort -u "$WORK/inventory.raw" > "$WORK/inventory.txt"
STATUS=0
grep -v -e '^[[:space:]]*$' -e '^#' "$THEOREMS" > "$WORK/listed.raw" || STATUS=$?
[ "$STATUS" -le 1 ] || fail "grep could not read $THEOREMS"
LC_ALL=C sort -u "$WORK/listed.raw" > "$WORK/listed.txt"
[ -s "$WORK/inventory.txt" ] || fail "no theorems found under $SRC"
UNLISTED=$(LC_ALL=C comm -23 "$WORK/inventory.txt" "$WORK/listed.txt")
[ -z "$UNLISTED" ] || fail "theorems in $SRC missing from $THEOREMS: $(echo $UNLISTED)"
UNKNOWN=$(LC_ALL=C comm -13 "$WORK/inventory.txt" "$WORK/listed.txt")
[ -z "$UNKNOWN" ] || fail "theorems in $THEOREMS not found in $SRC: $(echo $UNKNOWN)"

# 5. Every listed theorem is in the report.
COUNT=0
while IFS= read -r name || [ -n "$name" ]; do
  case $name in '' | '#'*) continue ;; esac
  COUNT=$((COUNT + 1))
  awk -v p="'$name' " 'index($0, p) == 1 && /depends? on (any )?axioms/ { found = 1 }
    END { exit !found }' "$WORK/axioms.new" ||
    fail "theorem $name is missing from the axioms report"
done < "$THEOREMS"
[ "$COUNT" -gt 0 ] || fail "theorem list $THEOREMS names no theorems"

# 6. The regenerated report matches the committed one.
STATUS=0
diff -u "$REPORT" "$WORK/axioms.new" || STATUS=$?
case $STATUS in
  0) ;;
  1) fail "axioms report differs from $REPORT" ;;
  *) fail "diff could not compare against $REPORT" ;;
esac

echo "OK: own modules rebuilt, no placeholders, $COUNT theorems in an unchanged axioms report without sorryAx${TRUSTED:+; NOT REPLAYED, trusted by name:$TRUSTED}"
