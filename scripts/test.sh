#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/verify.sh
python3 -B scripts/test_issue_status.py
python3 -B scripts/test_queue_preview.py
python3 -B scripts/test_repair.py
python3 -B scripts/test_review_triage.py
python3 -B scripts/test_merge_preview.py
python3 -B scripts/test_conditional_merge.py
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
cp -R .agents .github scripts docs README.md AGENTS.md "$scratch/"
: > "$scratch/AGENTS.md"
if bash "$scratch/scripts/verify.sh" > "$scratch/result" 2>&1; then
  echo "空の AGENTS.md を見逃しました" >&2
  exit 1
fi
grep -F '不足または空のファイル: AGENTS.md' "$scratch/result"
echo '異常系テスト成功（作業コピーのみで検証）'
