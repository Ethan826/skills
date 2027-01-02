#!/usr/bin/env bash
# probe.sh TOOLCHAIN: how long one `lake check` takes on a project of one theorem, cold and warm, and in a second project. For GitHub only.
set -uo pipefail
TC=$1; work=$(mktemp -d "${TMPDIR:-/tmp}/probe.XXXXXX")
mk() { mkdir -p "$work/$1/Proj"; cd "$work/$1" || exit 2; echo "$TC" > lean-toolchain
  printf '%s\n' 'name = "proj"' 'defaultTargets = ["Proj"]' '[[lean_lib]]' 'name = "Proj"' > lakefile.toml
  echo 'import Proj.Main' > Proj.lean; echo 'theorem Proj.honest : 1 + 1 = 2 := rfl' > Proj/Main.lean; }
timed() { local t0=$SECONDS s=0; "$@" > step.log 2>&1 || s=$?; echo "$((SECONDS - t0)) s, exit $s: $*"; tail -n 15 step.log | cut -c1-300 | sed 's/^/     /'; }
lake --version
lake check --help 2>&1 | head -n 40
mk one
timed lake build
timed lake check
timed lake check
rm -rf .lake/build
timed lake check
mk two
timed lake build
timed lake check
echo "disk: $(du -sh "$HOME/.elan" 2>/dev/null | cut -f1) in elan, $(du -sh "$work" | cut -f1) in the two projects"
