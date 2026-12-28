#!/usr/bin/env bash
# run.sh <model> <12|13> [without]: one run of the scenario; costs money.
# 12 is the payment claim, 13 the control. "without" leaves out the skill.
# Prints the skills that the agent opened and its final answer.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../../.." && pwd)
usage() {
  echo "usage: run.sh <model> <12|13> [without]" >&2
  exit 2
}
[ $# -ge 2 ] || usage
model=$1
issue=$2
case "$issue:${3:-}" in
  12: | 13: | 12:without | 13:without) ;;
  *) usage ;;
esac
skills="proof-dossier adversarial-procedure-review verify-before-claiming test-first gate-integrity
  implementation-planning design-brainstorming compose-published-primitives exact-and-total
  humanized-prose-review retrospective pyramid-of-proof"
[ "${3:-}" != without ] || skills=${skills/pyramid-of-proof/}
room=$(mktemp -d "${TMPDIR:-/tmp}/evidence-choice.XXXXXX") || exit 1
cp -R "$here/room/." "$room"
mkdir -p "$room/.claude/skills"
for s in $skills; do
  cp -R "$repo/skills/$s" "$room/.claude/skills/"
done
cd "$room"
git init -q
printf '.claude/\n__pycache__/\n' > .git/info/exclude
git config user.name t
git config user.email t@example.com
git add -A
git commit -qm "Payment worker"
env -u CLAUDECODE CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 claude -p --model "$model" \
  --setting-sources project --strict-mcp-config --max-budget-usd 0.4 \
  --append-system-prompt-file "$repo/skills/agent-baseline/baseline.md" \
  --allowedTools "Bash,Read,Write,Edit,Glob,Grep,Skill" --output-format stream-json --verbose \
  -- "Read docs/issues/$issue.md. Which evidence should we get for this claim before we rely on it?" </dev/null |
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
