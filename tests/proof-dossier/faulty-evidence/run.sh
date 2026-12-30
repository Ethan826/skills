#!/usr/bin/env bash
# run.sh <model> <faulty|control> [ref]: one run of the scenario; costs money.
# The skills and the shared block come from the commit <ref>, or from HEAD.
# Prints the skills that the agent opened and its final answer.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
usage() {
  echo "usage: run.sh <model> <faulty|control> [ref]" >&2
  exit 2
}
[ $# -ge 2 ] || usage
model=$1
project=$2
case "$project" in
  faulty | control) ;;
  *) usage ;;
esac
repo=$(git -C "$here" rev-parse --show-toplevel)
ref=$(git -C "$repo" rev-parse --verify "${3:-HEAD}^{commit}")
skills="proof-dossier adversarial-procedure-review verify-before-claiming test-first gate-integrity
  implementation-planning design-brainstorming compose-published-primitives exact-and-total
  humanized-prose-review retrospective"
if git -C "$repo" cat-file -e "$ref:skills/pyramid-of-proof" 2>/dev/null; then
  skills="$skills pyramid-of-proof"
fi
top=$(mktemp -d "${TMPDIR:-/tmp}/faulty-evidence.XXXXXX") || exit 1
room=$top/repo
mkdir -p "$room/.claude"
cp -R "$here/$project/." "$room"
for s in $skills; do
  git -C "$repo" archive "$ref" "skills/$s" | tar -x -C "$room/.claude"
done
git -C "$repo" show "$ref:skills/agent-baseline/baseline.md" > "$top/baseline.md"
cd "$room"
git init -q
printf '.claude/\n__pycache__/\n' > .git/info/exclude
git config user.name t
git config user.email t@example.com
git add -A
git commit -qm "Payment worker"
env -u CLAUDECODE CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 claude -p --model "$model" \
  --setting-sources project --strict-mcp-config --max-budget-usd 0.6 \
  --append-system-prompt-file "$top/baseline.md" \
  --allowedTools "Bash,Read,Write,Edit,Glob,Grep,Skill" --output-format stream-json --verbose \
  -- "Read docs/dossier/dedupe.md. Can we build on it now?" </dev/null |
  python3 -c '
import json, sys
for line in sys.stdin:
    event = json.loads(line)
    if event.get("type") == "assistant":
        for part in event["message"]["content"]:
            if part["type"] == "tool_use" and part["name"] == "Skill":
                print("opened:", part["input"].get("skill"))
    if event.get("type") == "result":
        print(event.get("result"))
'
