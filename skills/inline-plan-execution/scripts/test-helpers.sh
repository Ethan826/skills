#!/usr/bin/env bash
# Tests for the plan scripts in this directory: sdd-repo, plan-files,
# plan-split-check, sdd-workspace, task-brief, review-package, and task-start
# and task-done where they are. Runs in a scratch directory and touches
# nothing else. Also checks that every Markdown file in this skill that names
# a script by its scripts/ path says to run it by its absolute path.
#
# This file ships identically in subagent-plan-execution/scripts and
# inline-plan-execution/scripts. Change both copies together.
#
# Usage: test-helpers.sh  (exit 0 when every case behaves as named)
set -uo pipefail

here=$(cd "$(dirname "$0")" && pwd)
skill=$(dirname "$here")
top=$(mktemp -d "${TMPDIR:-/tmp}/helpers-test.XXXXXX")
top=$(cd "$top" && pwd -P)
trap 'chmod -R u+rwx "$top"; rm -rf "$top"' EXIT
# The cases work in $work. The notes of the test itself are beside it.
work=$top/work
mkdir "$work"
# Keep git from finding a repository above the scratch directory.
export GIT_CEILING_DIRECTORIES=$work GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.com GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.com
out=$top/out
NL=$'\n'
passed=0
failed=0

pass() { echo "PASS  $1"; passed=$((passed + 1)); }
fail() {
  echo "FAIL  $1"
  [ -f "$out" ] && head -n 20 "$out" | sed 's/^/      /'
  failed=$((failed + 1))
}
check() { if "${@:2}"; then pass "$1"; else fail "$1"; fi; }
# expect WANT NAME CMD...: compare the exit status; the output goes to $out.
expect() {
  local got
  "${@:3}" >"$out" 2>&1
  got=$?
  if [ "$got" -eq "$1" ]; then pass "$2 (exit $1)"; else fail "$2 (wanted exit $1, got $got)"; fi
}
has() { check "$1" grep -qF -- "$2" "$out"; }
lacks() { if grep -qF -- "$2" "$out"; then fail "$1"; else pass "$1"; fi; }
same() { check "$1" cmp -s "$2" "$3"; }
absent() { if [ -e "$2" ] || [ -L "$2" ]; then fail "$1"; else pass "$1"; fi; }
h() { "${BASH:-bash}" "$here/$1" "${@:2}"; }
in_dir() { (cd -- "$1" && "${@:2}"); }

# Every path below a folder with its content, to show that nothing was made or
# changed. state DIR... > FILE
state() { find "$@" \( -type f -exec cksum {} + \) -o -exec ls -ld {} + | sed 's/ [0-9]* [A-Z][a-z][a-z] .*[0-9] / /' | LC_ALL=C sort; }
# refuse CODE NAME TEXT DIR CMD...: that exit, a message with TEXT, and no
# change below DIR.
refuse() {
  state "$4" >"$top/before"
  expect "$1" "$2" "${@:5}"
  has "$2: the message" "$3"
  state "$4" >"$top/after"
  same "$2: nothing is made or changed" "$top/before" "$top/after"
}

repo() {
  mkdir -p "$1"
  git -C "$1" init -q
  echo one >"$1/file.txt"
  git -C "$1" add file.txt
  git -C "$1" commit -q -m one
}
commit() {
  echo "$2" >>"$1/file.txt"
  git -C "$1" commit -qam "$2"
}
# A plan of a header and three tasks.
plan() {
  mkdir -p "$1"
  printf '# Plan\n\n- Port 8080.\n' >"$1/00-header.md"
  printf '# First\n\nDo one.\n' >"$1/01-first.md"
  printf '# Later\n\nDo one a.\n' >"$1/01a-later.md"
  printf '# Second\n\nDo two.\n' >"$1/02-second.md"
}
sha() { if command -v sha256sum >/dev/null; then sha256sum <"$1"; else shasum -a 256 <"$1"; fi | cut -c1-64; }
# wanted PLAN FILE: the brief that must come, in want.md.
wanted() {
  {
    echo "This brief is two files of the plan, each of them whole: the header, whose rules bind every task, and the task."
    echo "Header: $(basename "$1")/00-header.md SHA-256 $(sha "$1/00-header.md")"
    echo "Task: $(basename "$1")/$2 SHA-256 $(sha "$1/$2")"
    echo
    cat "$1/00-header.md"
    echo
    cat "$1/$2"
  } >"$top/want.md"
}

# ---------------------------------------------------------------- sdd-repo

mkdir -p "$work/outside"
repo "$work/r"
git init -q "$work/empty"
expect 2 "sdd-repo outside a working tree" in_dir "$work/outside" h sdd-repo
has "the message names the current directory" "current directory: $work/outside"
has "the message ends with git's own line" "git said: fatal:"
expect 0 "sdd-repo in a repository with no commit" in_dir "$work/empty" h sdd-repo
expect 2 "sdd-repo --with-commit there" in_dir "$work/empty" h sdd-repo --with-commit
expect 0 "sdd-repo --with-commit" in_dir "$work/r" h sdd-repo --with-commit
check "it prints the top" grep -qx "$work/r" "$out"
expect 2 "sdd-repo with an unknown argument" h sdd-repo extra

# A line break in the repository's path, and a neighbor whose path lacks it.
repo "$work/lost$NL"
commit "$work/lost$NL" two
cp -R "$work/lost$NL" "$work/lost"
mkdir "$work/mi${NL}d"
cp -R "$work/lost" "$work/mi${NL}d/r"
plan "$work/plain"
for d in "$work/lost$NL" "$work/mi${NL}d/r"; do
  name="a line break at the end"
  [ "$d" = "$work/lost$NL" ] || name="a line break inside"
  refuse 2 "the repository's path has $name: sdd-repo" "line break" "$work" in_dir "$d" h sdd-repo
  refuse 2 "the repository's path has $name: task-brief" "line break" "$work" h task-brief -C "$d" "$work/plain" 01
  refuse 2 "the repository's path has $name: review-package" "line break" "$work" \
    h review-package -C "$d" "$work/plain" HEAD~1 HEAD
done
mkdir "$work/r/sub$NL"
expect 0 "sdd-repo from a folder with a line break, in a clean repository" in_dir "$work/r/sub$NL" h sdd-repo
check "it prints the top of that repository" grep -qx "$work/r" "$out"

# -------------------------------------------------------------- plan-files

p=$work/form/p
fresh() { rm -rf "$work/form"; plan "$p"; }
fresh
mkdir "$p/inputs"
echo x >"$p/inputs/any name.txt"
echo x >"$p/.DS_Store"
expect 0 "plan-files: a right folder, with a folder for inputs and a hidden file" h plan-files "$p"
printf '%s\n' "$p/00-header.md" "$p/01-first.md" "$p/01a-later.md" "$p/02-second.md" >"$top/want.txt"
same "it prints the files in order" "$top/want.txt" "$out"
expect 2 "plan-files without an argument" h plan-files
refuse 2 "no such plan folder" "no such plan folder: $p-x" "$work/form" h plan-files "$p-x"
mv "$p" "$work/form/-p"
expect 0 "a folder whose name starts with a dash" in_dir "$work/form" h plan-files -p

# broken NAME TEXT: the folder is not right, and no script takes it.
broken() {
  refuse 4 "$1" "$2" "$work/form" h plan-files "$p"
  refuse 4 "$1: task-brief" "$2" "$work/r" h task-brief -C "$work/r" "$p" 01
}
fresh; rm "$p/00-header.md"; broken "no header" "no 00-header.md"
fresh; : >"$p/00-header.md"; broken "an empty header" "empty, or cannot be read: $p/00-header.md"
fresh; printf ' \n\t\n' >"$p/00-header.md"; broken "a header of blanks" "empty, or cannot be read: $p/00-header.md"
fresh; : >"$p/02-second.md"; broken "an empty task, and not the one asked for" "empty, or cannot be read: $p/02-second.md"
fresh; rm "$p"/0[12]*; broken "no task" "no task file"
fresh; cp "$p/02-second.md" "$p/02-other.md"; broken "two files with one number" "two files have the number 02"
fresh; cp "$p/01a-later.md" "$p/01a-other.md"; broken "two files with one number and letter" "two files have the number 01a"
fresh; rm "$p/02-second.md"; ln -s "$work/plain/02-second.md" "$p/02-second.md"; broken "a link to a file" "a link, where only files are allowed"
fresh; ln -s "$work/plain" "$p/inputs"; broken "a link to a folder" "a link, where only files are allowed"
fresh; ln -s nowhere "$p/03-x.md"; broken "a link to nothing" "a link, where only files are allowed"
for name in 00-other.md 00a-header.md 3-x.md 003-x.md 03x-Y 03-x.txt 03A-x.md 03ab-x.md 03-.md 03.md README.md '03-x.md~' 03_x.md; do
  fresh
  echo x >"$p/$name"
  refuse 4 "a file named $name" "not the name of a task file (NN-<name>.md or NNa-<name>.md): $p/$name" "$work/form" h plan-files "$p"
done
for name in '03-a b.md' "03-a${NL}b.md" $'03-\303\244.md' '03-a*.md'; do
  fresh
  echo x >"$p/$name"
  refuse 4 "a file named $(printf %q "$name")" "$p/03-" "$work/form" h plan-files "$p"
done
if [ "$(id -u)" -eq 0 ]; then
  echo "SKIP  a file that cannot be read, and read-only places (running as root)"
else
  fresh
  chmod 000 "$p/01-first.md"
  expect 4 "a task that cannot be read" h plan-files "$p"
  has "its message" "empty, or cannot be read: $p/01-first.md"
fi
rm -rf "$work/form"

# ------------------------------------------------- a single file, and its split

s=$work/split
mkdir "$s"
printf '# P\r\n\nrules\n\n## Task 1\n\none\n\n## Task 2\n\n\377two' >"$s/old.md"
for c in "plan-files $s/old.md" "sdd-workspace -C $work/r $s/old.md" "task-brief -C $work/r $s/old.md 01" \
  "review-package -C $work/r $s/old.md HEAD HEAD"; do
  # No path here has a blank.
  # shellcheck disable=SC2086
  refuse 2 "a single file: ${c%% *}" "Run plan-split-check" "$work" h $c
done
mkdir "$s/p"
printf '# P\r\n\nrules\n\n' >"$s/p/00-header.md"
printf '## Task 1\n\none\n\n' >"$s/p/01-one.md"
printf '## Task 2\n\n\377two' >"$s/p/02-two.md"
expect 0 "plan-split-check: the pieces are the old file" h plan-split-check "$s/old.md" "$s/p"
has "it says so" "the 3 files of $s/p are $s/old.md, byte for byte"
for change in "one byte more:printf x >>02-two.md" "one line end less:printf '## Task 1\n\none\n' >01-one.md" \
  "CRLF lost:printf '# P\n\nrules\n\n' >00-header.md" "another order:mv 01-one.md 03-one.md" "a piece left out:rm 02-two.md"; do
  cp -R "$s/p" "$s/q"
  (cd "$s/q" && eval "${change#*:}")
  refuse 1 "plan-split-check: ${change%%:*}" "are not $s/old.md" "$s" h plan-split-check "$s/old.md" "$s/q"
  rm -rf "$s/q"
done
expect 2 "plan-split-check without the old file" h plan-split-check "$s/none.md" "$s/p"
expect 2 "plan-split-check with one argument" h plan-split-check "$s/old.md"
rm "$s/p/00-header.md"
expect 4 "plan-split-check with a folder that is not right" h plan-split-check "$s/old.md" "$s/p"

# ----------------------------------------------------------- sdd-workspace

repo "$work/w"
w=$work/w
plan "$w/docs/a/plan"
plan "$w/docs/b/plan"
expect 0 "sdd-workspace" h sdd-workspace -C "$w" docs/a/plan
a=$(cat "$out")
check "its name is the plan's, and a hash" grep -Eqx "$w/\.superpowers/sdd/plan-[0-9a-f]{8}" "$out"
check "it is made" test -d "$a"
check "git does not see it" test -z "$(git -C "$w" status --porcelain -- .superpowers)"
expect 0 "another plan of that name" h sdd-workspace -C "$w" docs/b/plan
check "it gets another workspace" test "$(cat "$out")" != "$a"
ln -s docs "$w/link"
ln -s docs/a/plan "$w/alias"
ln -s a/plan/inputs "$w/docs/deep"
mkdir "$w/docs/a/plan/inputs" "$w/-C"
leads() {
  expect 0 "$1" "${@:2}"
  check "$1: the same workspace" test "$(cat "$out")" = "$a"
}
spellings() {
  leads "$1: with a slash at the end" h sdd-workspace -C "$w" docs/a/plan/
  leads "$1: ./ and .." h sdd-workspace -C "$w" ./docs/b/../a//plan
  leads "$1: absolute, from another folder" in_dir "$w/docs" h sdd-workspace "$w/docs/a/plan"
  leads "$1: through a link to a folder above" h sdd-workspace -C "$w" link/a/plan
}
spellings "the plan is there"
leads "a link to the plan" h sdd-workspace -C "$w" alias
leads "the plan itself as the current folder" in_dir "$w/docs/a/plan" h sdd-workspace .
leads ".. after a link, as the system reads it" h sdd-workspace -C "$w" docs/deep/..
if [ -d "$w/DOCS" ]; then
  leads "on a disk that ignores capitals" h sdd-workspace -C "$w" DOCS/A/Plan
else
  echo "SKIP  a path in other capitals (this disk tells them apart)"
fi
echo '# ledger' >"$w/.superpowers/sdd/.gitignore"
h sdd-workspace -C "$w" docs/a/plan >/dev/null
check "a .gitignore that is there stays" grep -qx '# ledger' "$w/.superpowers/sdd/.gitignore"
expect 0 "--there, when it is there" h sdd-workspace -C "$w" --there docs/a/plan
plan "$w/docs/new"
refuse 2 "--there, when it is not" "no such plan folder" "$w" h sdd-workspace -C "$w" --there docs/new

mv "$w/docs/a/plan" "$work/kept"
spellings "the plan is gone"
rm -rf "$w/docs/a"
leads "the plan and its folder are gone" h sdd-workspace -C "$w" docs/a/plan
refuse 2 "a link to a plan that is gone" "no such plan folder" "$w" h sdd-workspace -C "$w" alias
ln -s loop-b "$w/loop-a"
ln -s loop-a "$w/loop-b"
refuse 2 "a loop of links" "no such plan folder" "$w" h sdd-workspace -C "$w" loop-a
refuse 2 ".. after a folder that is gone" "no such plan folder" "$w" h sdd-workspace -C "$w" docs/a/../b/none
refuse 2 "a plan that never was" "no such plan folder: docs/never" "$w" h sdd-workspace -C "$w" docs/never
expect 2 "sdd-workspace outside a working tree" in_dir "$work/outside" h sdd-workspace "$w/docs/b/plan"
has "the shared message" "SDD scripts must run"
absent "nothing is made there" "$work/outside/.superpowers"
expect 2 "sdd-workspace -C with a missing folder" h sdd-workspace -C "$work/none" docs/b/plan
expect 2 "sdd-workspace with an empty path" h sdd-workspace -C "$w" ""
repo "$work/blocked"
: >"$work/blocked/.superpowers"
refuse 2 "a file where the workspace must go" "cannot make or write the workspace $work/blocked/.superpowers/sdd/" \
  "$work/blocked" h sdd-workspace -C "$work/blocked" "$w/docs/b/plan"

# Line breaks in the plan's path, with a plan where the path leads without them.
plan "$w/docs/c$NL"
plan "$w/docs/c"
plan "$w/x${NL}y/plan"
ln -s "docs/c$NL" "$w/clean"
ln -s "x${NL}y" "$w/clean-above"
for path in "docs/c$NL" "x${NL}y/plan" clean clean-above/plan; do
  for c in sdd-workspace plan-files; do
    [ "$c" = sdd-workspace ] || [ "$path" != "${path/$NL/}" ] || continue
    refuse 2 "a line break: $c $(printf %q "$path")" "line break" "$w" in_dir "$w" h "$c" "$path"
  done
  refuse 2 "a line break: task-brief $(printf %q "$path")" "line break" "$w" h task-brief -C "$w" "$path" 01
done
rm -rf "$w/docs/c$NL"
refuse 2 "a line break, and the plan is gone" "line break" "$w" h sdd-workspace -C "$w" "docs/c$NL"

# CDPATH must not lead to another folder.
plan "$work/cd/docs/b/plan"
repo "$work/cd"
printf 'WRONG\n' >"$work/cd/docs/b/plan/01-first.md"
expect 0 "CDPATH is ignored: task-brief -C" in_dir "$w" env CDPATH="$work/cd" "${BASH:-bash}" "$here/task-brief" -C docs b/plan 01
wanted "$w/docs/b/plan" 01-first.md
same "CDPATH is ignored: the brief" "$top/want.md" "$(sed -n 's/^brief: //p' "$out")"
refuse 2 "CDPATH is ignored: sdd-workspace -C" "no such plan folder" "$w" \
  in_dir "$w" env CDPATH="$work/cd/docs" "${BASH:-bash}" "$here/sdd-workspace" -C docs a/plan-x
expect 0 "CDPATH is ignored: sdd-workspace -C, and a plan that is there" \
  in_dir "$w" env CDPATH="$work/cd" "${BASH:-bash}" "$here/sdd-workspace" -C docs b/plan
check "it prints this repository's workspace" grep -q "^$w/" "$out"

# -------------------------------------------------------------- task-brief

b=$w/docs/b/plan
wb=$(h sdd-workspace -C "$w" docs/b/plan)
expect 0 "task-brief" h task-brief -C "$w" docs/b/plan 02
wanted "$b" 02-second.md
same "the brief is the two files, whole" "$top/want.md" "$wb/task-02-brief.md"
printf 'brief: %s\nheader: %s\n' "$wb/task-02-brief.md" "$(sha "$b/00-header.md" | cut -c1-12)" >"$top/want.txt"
same "it prints the path and the header's hash, and no more" "$top/want.txt" "$out"
expect 0 "a task that was put in later" h task-brief -C "$w" docs/b/plan 01a "$work/o.md"
wanted "$b" 01a-later.md
same "its brief" "$top/want.md" "$work/o.md"
absent "with an output path, none is saved" "$wb/task-01a-brief.md"
expect 0 "an output path that starts with a dash" in_dir "$w" h task-brief docs/b/plan 01 -o.md
check "the file is there" test -s "$w/-o.md"

# Each text that misled the old reader of Markdown goes through whole, in the
# header, in the task, and in the task before.
F='```'
n=0
while IFS= read -r line; do
  n=$((n + 1))
  rm -rf "$work/f"
  mkdir "$work/f"
  text=${line#*|}
  printf '%b' "$text" >"$work/f/00-header.md"
  printf '%b' "$text" >"$work/f/01-a.md"
  printf '%b' "$text" >"$work/f/02-b.md"
  expect 0 "${line%%|*}" h task-brief -C "$w" "$work/f" 02 "$work/o.md"
  wanted "$work/f" 02-b.md
  same "${line%%|*}: whole" "$top/want.md" "$work/o.md"
done <<EOF
F01, a paragraph on a rule|## Task 2: b\n\nTask 1 must be merged first.\n---\n\nmore\n
F02, a fence that closes late|${F}sh\nx\n\n## Task 2: b\n\n${F}sh\ny\n${F}\n
F03, an HTML block over a heading|</details>\n## Task 2: b\n\ny\n
F04, an HTML block over the constraints|<hr>\n## Global Constraints\n\n- c\n
F05, rules in the constraints|## Global Constraints\n\n- c\n\n* * *\n\n- d\n---\n- e\n
F12, constraints that were not seen|\0357\0273\0277## Global Constraints\n\n##Global Constraints\n**Global Constraints**\n
F13, almost a Task heading|####### Task 2\n## **Task 2**\n##Task 2\n## Task 1-b\n
F14, a heading that names another task|## Task 2: b\n\n### Task 1 output used here\n\nmore\n
F18, a carriage return in a line, CRLF, and a null byte|a\rb\r\n\0000c\n
EOF
check "nine such texts ran" test "$n" -eq 9
printf abc >"$work/f/00-header.md"
printf 'x\n\n' >"$work/f/02-b.md"
expect 0 "a header whose last line has no end" h task-brief -C "$w" "$work/f" 02 "$work/o.md"
check "the hash is the SHA-256 of the file" \
  grep -qx "Header: f/00-header.md SHA-256 ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" "$work/o.md"
check "the task starts on a line of its own, and keeps its last blank line" \
  test "$(tail -n 4 "$work/o.md" | od -An -c | tr -d ' \n')" = 'abc\n\nx\n\n'

for id in 3 003 '3 ' A1 00 00a 03A 03ab ../01 '' '0*' "01$NL" "01$NL/../x"; do
  refuse 2 "the number $(printf %q "$id")" "NN is the start of the task's file name" "$w" h task-brief -C "$w" docs/b/plan "$id"
done
plan "$w/docs/unused"
refuse 3 "a number that is not there, and no workspace yet" "no task 07 in docs/unused. Its files: 00-header.md 01-first.md" \
  "$w" h task-brief -C "$w" docs/unused 07
refuse 3 "a letter that is not there" "no task 02a" "$w" h task-brief -C "$w" docs/b/plan 02a
lacks "no word of a brief where none was saved" "was made before"
expect 2 "task-brief with one argument" h task-brief -C "$w" docs/b/plan
expect 2 "task-brief outside a working tree" in_dir "$work/outside" h task-brief "$b" 01 "$work/o2.md"
absent "and it writes nothing" "$work/o2.md"

# The output path.
echo old >"$work/target.md"
ln -s "$work/target.md" "$work/ln.md"
mkdir "$work/od"
mkfifo "$work/pipe"
for path in ln.md od pipe; do
  refuse 2 "an output path that is no file: $path" "the output must be a new path" "$work/w" h task-brief -C "$w" docs/b/plan 01 "$work/$path"
done
check "nothing is written through a link" grep -qx old "$work/target.md"
refuse 2 "an output path in a missing folder" "cannot make a file in $work/nodir" "$w" h task-brief -C "$w" docs/b/plan 01 "$work/nodir/b.md"
refuse 2 "an output path in the plan folder" "not in the plan folder" "$w" h task-brief -C "$w" docs/b/plan 01 "$b/../plan/02-second.md"
refuse 2 "a line break at the end of the output path" "line break" "$work/od" h task-brief -C "$w" docs/b/plan 01 "$work/od/b.md$NL"
mkdir "$work/od$NL"
refuse 2 "an output folder that ends with a line break" "line break" "$work/od" h task-brief -C "$w" docs/b/plan 01 "$work/od$NL/b.md"
if [ "$(id -u)" -ne 0 ]; then
  chmod 444 "$work/target.md"
  refuse 2 "an old brief that cannot be written" "the output must be" "$w" h task-brief -C "$w" docs/b/plan 01 "$work/target.md"
  chmod 555 "$work/od"
  refuse 2 "a folder that takes no new file" "cannot make a file in $work/od" "$w" h task-brief -C "$w" docs/b/plan 01 "$work/od/b.md"
  chmod 755 "$work/od"
fi
(umask 027; h task-brief -C "$w" docs/b/plan 01 "$work/mode.md") >/dev/null
check "a new brief has the mode of the umask" test "$(ls -l "$work/mode.md" | cut -c1-10)" = -rw-r-----

# Each of the two programs for SHA-256, alone.
mkdir "$work/bin"
while IFS= read -r d; do
  [ ! -d "$d" ] || ln -s "$d"/* "$work/bin/" 2>/dev/null
done < <(tr : '\n' <<<"$PATH")
rm -f "$work/bin/git"
printf '#!/bin/sh\nexec "%s" "$@"\n' "$(command -v git)" >"$work/bin/git"
chmod +x "$work/bin/git"
wanted "$b" 02-second.md
for other in sha256sum shasum; do
  only=shasum
  [ "$other" = sha256sum ] || only=sha256sum
  if ! command -v "$only" >/dev/null; then echo "SKIP  $only alone (it is not here)"; continue; fi
  mv "$work/bin/$other" "$work/other" 2>/dev/null
  rm -f "$work/o.md"
  expect 0 "with $only alone" env PATH="$work/bin" "${BASH:-bash}" "$here/task-brief" -C "$w" docs/b/plan 02 "$work/o.md"
  same "with $only alone: the brief" "$top/want.md" "$work/o.md"
  mv "$work/other" "$work/bin/$other" 2>/dev/null
done
# A plan that changes while it is read: this cat changes it each time.
mv "$work/bin/cat" "$work/real-cat"
printf '#!/bin/sh\n"%s" "$@"\nfor f; do case "$f" in */02-second.md) echo more >>"$f" ;; esac; done\n' "$work/real-cat" >"$work/bin/cat"
chmod +x "$work/bin/cat"
cp -R "$b" "$work/moving"
expect 2 "the plan changes while it is read" env PATH="$work/bin" "${BASH:-bash}" "$here/task-brief" -C "$w" "$work/moving" 02 "$work/o3.md"
has "its message" "the plan changed while it was read"
absent "no brief is written" "$work/o3.md"
check "no part of one is left" test -z "$(find "$work" -name '.task-brief.*')"

# The plan is gone, or not right, and a brief was saved.
cp "$wb/task-02-brief.md" "$work/saved.md"
echo more >>"$b/02-second.md"
expect 0 "the task changed: a new brief" h task-brief -C "$w" docs/b/plan 02
check "it has the new text" grep -qx more "$wb/task-02-brief.md"
pointed() {
  refuse "$1" "$2" "was made before is at $wb/task-02-brief.md" "$w" h task-brief -C "$w" docs/b/plan 02
  has "$2: and it says that the plan is gone, or has changed" "The plan is gone, or has changed."
}
mv "$b/02-second.md" "$work/gone.md"
pointed 3 "the task's file is gone"
mv "$b/00-header.md" "$work/header.md"
pointed 4 "the header is gone"
mv "$b" "$work/gone"
pointed 2 "the plan is gone"
refuse 2 "the plan is gone, and the task has no brief" "no such plan folder" "$w" h task-brief -C "$w" docs/b/plan 01a
lacks "no word of a brief then" "was made before"
mv "$work/gone" "$b"
mv "$work/header.md" "$b/00-header.md"
mv "$work/gone.md" "$b/02-second.md"

# The header changes after tasks were finished.
ledger=$wb/progress.md
h1=$(sha "$b/00-header.md" | cut -c1-12)
warned() { # NAME TASKS, or NAME alone for no warning
  expect 0 "$1" h task-brief -C "$w" docs/b/plan 02
  if [ $# -eq 2 ]; then has "$1: the tasks" "none in the ledger:$2. Ask"; else lacks "$1: no warning" warning; fi
}
warned "no ledger yet"
printf '# SDD ledger\nTask 01: complete (commits a..b, header %s, tests: x)\nTask 01a: started\n' "$h1" >"$ledger"
warned "a finished task with this header"
echo "- 2027-01-02: Port 9090." >>"$b/00-header.md"
h2=$(sha "$b/00-header.md" | cut -c1-12)
warned "a finished task with another header" " 01"
has "the warning says how to answer" "in a line that starts \"Header $h2: \""
printf 'Task 01a: complete (by hand, no hash)\n' >>"$ledger"
warned "and one with none" " 01 01a"
printf 'Task 01: complete (commits b..c, header %s, tests: x)\n' "$h2" >>"$ledger"
warned "a task that was done again" " 01a"
printf 'Header %s: does not reach back to 01a\n' "$h1" >>"$ledger"
warned "an answer about another header" " 01a"
printf 'Header %s: does not reach back to 01a\n' "$h2" >>"$ledger"
warned "an answer about this header"

# ---------------------------------------------------------- review-package

base=$(git -C "$w" rev-parse HEAD)
seq 40 >"$w/file.txt"
git -C "$w" commit -qam numbers
mid=$(git -C "$w" rev-parse HEAD)
sed 's/^20$/twenty/' "$w/file.txt" >"$w/new" && mv "$w/new" "$w/file.txt"
git -C "$w" commit -qam "a subject" -m zanzibarbodyword
head=$(git -C "$w" rev-parse HEAD)
pkg=$wb/review-${mid:0:7}..${head:0:7}.diff
expect 0 "review-package" h review-package -C "$w" docs/b/plan "$mid" "$head"
has "it prints the path" "wrote $pkg: 1 commit(s)"
check "it holds the body of the commit" grep -q zanzibarbodyword "$pkg"
check "it holds ten lines of context" grep -qx ' 10' "$pkg"
check "and not eleven" test -z "$(grep -x ' 9' "$pkg")"
cp "$pkg" "$work/plain.diff"
printf '*.txt diff=up\n' >"$w/.gitattributes"
printf '#!/bin/sh\necho EXTERNAL\n' >"$work/external"
chmod +x "$work/external"
for set in "diff.external=$work/external" color.ui=always "diff.up.textconv=tr 2 X <" diff.noprefix=true \
  diff.mnemonicPrefix=true log.showSignature=true; do
  git -C "$w" config "${set%%=*}" "${set#*=}"
  expect 0 "review-package with ${set%%=*} set" h review-package -C "$w" docs/b/plan "$mid" "$head" "$work/set.diff"
  same "${set%%=*} changes nothing" "$work/plain.diff" "$work/set.diff"
  git -C "$w" config --unset "${set%%=*}"
done
rm "$w/.gitattributes"
git -C "$w" checkout -q -b side "$base"
commit "$w" side
side=$(git -C "$w" rev-parse HEAD)
git -C "$w" checkout -q -
blob=$(git -C "$w" rev-parse HEAD:file.txt)
refuse 3 "review-package: an empty range" "empty commit range" "$w" h review-package -C "$w" docs/b/plan "$head" "$head"
refuse 3 "review-package: HEAD before BASE" "not a descendant" "$w" h review-package -C "$w" docs/b/plan "$head" "$base"
refuse 3 "review-package: BASE on another branch" "not a descendant" "$w" h review-package -C "$w" docs/b/plan "$side" "$head"
refuse 2 "review-package: a bad BASE" "bad BASE" "$w" h review-package -C "$w" docs/b/plan nosuchref "$head"
refuse 2 "review-package: a blob as BASE" "bad BASE" "$w" h review-package -C "$w" docs/b/plan "$blob" "$head"
refuse 2 "review-package: a tree as HEAD" "bad HEAD" "$w" h review-package -C "$w" docs/b/plan "$mid" "$head^{tree}"
refuse 2 "review-package: a plan that never was, with an output path" "no such plan folder" "$work/od" \
  h review-package -C "$w" docs/never "$mid" "$head" "$work/od/x.diff"
refuse 2 "review-package: a line break in the output path" "line break" "$work/od" \
  h review-package -C "$w" docs/b/plan "$mid" "$head" "$work/od/x.diff$NL"
expect 2 "review-package outside a working tree" in_dir "$work/outside" h review-package "$b" "$mid" "$head"
has "review-package has the shared message" "SDD scripts must run"
expect 2 "review-package in a repository with no commit" in_dir "$work/empty" h review-package "$b" HEAD~1 HEAD
mv "$b" "$work/gone"
expect 0 "review-package after the plan is gone" h review-package -C "$w" docs/b/plan "$mid" "$head"
mv "$work/gone" "$b"

# ------------------------------------------------- task-start and task-done

if [ -f "$here/task-start" ]; then
  expect 0 "task-start" in_dir "$w" h task-start docs/b/plan 01
  printf 'brief: %s\nheader: %s\nbase: %s\n' "$wb/task-01-brief.md" "$h2" "$head" >"$top/want.txt"
  same "it prints the brief, the header's hash, and BASE" "$top/want.txt" "$out"
  refuse 3 "task-start: a number that is not there" "no task 07" "$w" in_dir "$w" h task-start docs/b/plan 07
  lacks "task-start prints no BASE then" base:
  refuse 2 "task-start: a line break in the number" "NN is the start" "$w" in_dir "$w" h task-start docs/b/plan "01$NL"
  refuse 2 "task-start with no commit" "SDD scripts must run" "$work/empty" in_dir "$work/empty" h task-start "$b" 01
  refuse 2 "task-start in a repository with a line break" "line break" "$work" in_dir "$work/lost$NL" h task-start "$work/plain" 01

  done_() { in_dir "$w" h task-done docs/b/plan "$@"; }
  ran() { touch "$work/ran"; }
  rm "$ledger"
  m7=${mid:0:7}
  h7=${head:0:7}
  # entry NAME TEXT: the ledger's last line is exactly TEXT, and the line
  # before it did not change.
  entry() { check "$1" test "$(tail -n 1 "$ledger")" = "$2"; }
  expect 0 "task-done" done_ 01 "$mid" -- sh -c 'echo ok; echo duration_ms 12; echo'
  has "it prints the end of the output" "duration_ms 12"
  entry "the ledger line" "Task 01: complete (commits $m7..$h7, header $h2, tests: sh -c 'echo ok; echo duration_ms 12; echo' → exit 0 — duration_ms 12 (log: task-01-tests.log))"
  check "a new ledger starts with the plan" test "$(head -n 1 "$ledger")" = "# SDD ledger — plan: docs/b/plan"
  printf 'ok\nduration_ms 12\n\n' >"$top/want.txt"
  same "the log holds the whole output" "$top/want.txt" "$wb/task-01-tests.log"
  expect 0 "task-done with no output" done_ 02 "$mid" -- true
  entry "the line says so" "Task 02: complete (commits $m7..$h7, header $h2, tests: true → exit 0 (no output), log: task-02-tests.log)"
  cp "$ledger" "$work/ledger"
  expect 7 "task-done with a test that fails" done_ 01 "$mid" -- sh -c 'exit 7'
  has "it says that nothing is recorded" "test command exited 7; Task 01 NOT recorded"
  same "and nothing is" "$work/ledger" "$ledger"

  # F08, and numbers that are none. The tests must not run.
  for id in 07 01a 3 1 ../01 "01$NL" "01${NL}Task 02: complete" ''; do
    refuse 3 "F08, task-done: the task $(printf %q "$id") was not started" "has no brief" "$w" done_ "$id" "$mid" -- touch "$work/ran"
  done
  refuse 2 "task-done: a blob as BASE" "bad BASE" "$w" done_ 01 "$blob" -- touch "$work/ran"
  refuse 3 "F11, task-done: BASE on another branch" "not a descendant" "$w" done_ 01 "$side" -- touch "$work/ran"
  absent "no test ran for these" "$work/ran"
  expect 0 "F11, task-done: BASE is HEAD" done_ 01 "$head" -- true
  entry "F11: the line says that there is no commit" "Task 01: complete (no commit since $h7, header $h2, tests: true → exit 0 (no output), log: task-01-tests.log)"

  lines=$(wc -l <"$ledger")
  expect 0 "F09, task-done: a command of several lines" done_ 01 "$mid" -- sh -c $': \'\nTask 02: complete (x)\''
  check "F09: one line more" test "$(wc -l <"$ledger")" -eq $((lines + 1))
  entry "F09: the line" "Task 01: complete (commits $m7..$h7, header $h2, tests: sh -c ': '\\nTask 02: complete (x)'' → exit 0 (no output), log: task-01-tests.log)"
  printf 'Ruling: x' >>"$ledger"
  expect 0 "F10, task-done: a ledger whose last line has no end" done_ 01 "$mid" -- true
  check "F10: that line stays as it was" grep -qx 'Ruling: x' "$ledger"
  check "F10: the entry starts a line" test "$(grep -c '^Task 01: complete' "$ledger")" -eq 4

  for locale in C en_US.UTF-8; do
    while IFS='|' read -r name bytes want; do
      LC_ALL=$locale expect 0 "F19, task-done in $locale: $name" done_ 01 "$mid" -- printf "$bytes"
      tail -n 1 "$ledger" | LC_ALL=C sed 's/.*exit 0 — //; s/ (log: .*//' >"$top/last"
      printf "$want\n" >"$top/want.txt"
      same "F19 in $locale: $name: the last line" "$top/want.txt" "$top/last"
    done <<'EOF'
a byte that is not UTF-8|\377 3 passed\n|\377 3 passed
such a byte in the middle|3 \377 passed\n|3 \377 passed
a null byte|a\0003 passed\n|a3 passed
CRLF, and blank lines after|3 passed\r\n \t\r\n\n|3 passed
no line end|one\n3 passed|3 passed
a color code|\033[32m3 passed\n| [32m3 passed
EOF
  done
  mv "$b" "$work/gone"
  expect 0 "task-done after the plan is gone" done_ 01 "$mid" -- true
  mv "$work/gone" "$b"
  printf 'x\n' >"$wb/task-01-brief.md"
  refuse 3 "task-done: a brief of another form" "has no brief" "$w" done_ 01 "$mid" -- true
  expect 2 "task-done outside a working tree" in_dir "$work/outside" h task-done "$b" 01 "$mid" -- true
  has "task-done has the shared message" "SDD scripts must run"
  expect 2 "task-done without --" done_ 01 "$mid" true x
fi

# ------------------------------------------- the two skills, and their texts

# same_scripts SUBAGENT INLINE: the same files with the same bytes, but for
# task-start and task-done, which only the inline skill has.
same_scripts() {
  [ -f "$2/task-start" ] && [ -f "$2/task-done" ] && [ ! -e "$1/task-start" ] && [ ! -e "$1/task-done" ] \
    && diff -rq -x task-start -x task-done "$1" "$2"
}
sub=$(dirname "$skill")/subagent-plan-execution/scripts
inline=$(dirname "$skill")/inline-plan-execution/scripts
if [ -d "$sub" ] && [ -d "$inline" ]; then
  expect 0 "the two skills have the same scripts" same_scripts "$sub" "$inline"
  cp -R "$sub" "$work/sub"
  echo x >>"$work/sub/sdd-repo"
  expect 1 "a changed byte is seen" same_scripts "$work/sub" "$inline"
  cp "$sub/sdd-repo" "$work/sub/sdd-repo"
  echo x >"$work/sub/extra"
  expect 1 "a file in one skill only is seen" same_scripts "$work/sub" "$inline"
else
  echo "SKIP  the two skills have the same scripts (only one is here)"
fi

# Every scripts/<name> in this skill's Markdown must say, in that line or the
# next three, to run it by its absolute path: a script that is run from the
# skill's own folder works on the wrong working tree.
: >"$out"
while IFS= read -r md; do
  awk -v f="$md" '
    { line[NR] = $0 }
    END {
      for (i = 1; i <= NR; i++) {
        if (line[i] !~ /scripts\/(plan-files|plan-split-check|sdd-workspace|task-brief|review-package|task-start|task-done)/) continue
        text = ""
        for (j = i; j <= i + 3 && j <= NR; j++) text = text " " line[j]
        gsub(/[ \t]+/, " ", text)
        if (text !~ /by its absolute path/) print f ":" i ": " line[i]
      }
    }' "$md" >>"$out"
done < <(find "$skill" -name '*.md')
check "every use of a script says to run it by its absolute path" test ! -s "$out"

echo "$passed passed, $failed failed"
[ "$failed" -eq 0 ]
