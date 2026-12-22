---
name: implementation
description: 指定されたGitHub Issueを実装する
---

1. 対象リポジトリとIssue番号、未解決の依存、既存PRを確認する。重複作業は開始しない。
2. 最新の既定ブランチから専用ブランチを作り、受け入れ条件に対応するテストと最小の変更を加える。
3. bash scripts/verify.sh と個別テストを実行し、Closes #番号、検証結果、残存リスクをPRに書く。
