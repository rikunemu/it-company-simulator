#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci --no-audit --no-fund

# 個人用の GitHub リポジトリで、本人の CLI 認証を確認できた場合だけ設定する。
remote=$(git remote get-url origin 2>/dev/null || true)
case "$remote" in
  https://github.com/rikunemu/*|git@github.com:rikunemu/*) ;;
  *) echo '対象外のため Git 設定を維持します'; exit 0 ;;
esac
if [[ $(gh api --hostname github.com user --jq .id 2>/dev/null || true) != 50669045 ]]; then
  echo '本人認証を確認できないため Git 設定を維持します'
  exit 0
fi
git config --local user.name rikunemu
git config --local user.email 50669045+rikunemu@users.noreply.github.com
