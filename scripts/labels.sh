#!/usr/bin/env bash
set -euo pipefail
repo=${1:?対象の owner/repo を指定してください}
existing=$(gh api --paginate "repos/$repo/labels" --jq '.[].name')
while read -r name color description; do
  if ! grep -Fxiq "$name" <<< "$existing"; then
    gh label create "$name" -R "$repo" --color "$color" --description "$description"
  fi
done <<'LABELS'
ai:plan 8250df 要件整理
ai:ready 0969da 着手可能
ai:running fbca04 実装中
ai:review 0e8a16 PR確認待ち
ai:blocked b60205 判断待ち
risk:low c2e0c6 文書等の軽微な変更
risk:medium fef2c0 動作変更
risk:high b60205 権限・課金・CI・データ変更
priority:P0 b60205 緊急
priority:P1 d93f0b 優先
priority:P2 0969da 通常
LABELS
