---
name: game-bootstrap
description: Phaserの2Dテンプレートからオリジナルのブラウザゲームを立ち上げる。
---

1. ゲーム名、1プレイの長さ、操作、勝敗、対象外を docs/GAME.md にまとめる。
2. ルール、入力と描画、素材、端末検証の順で受け入れ条件付きのIssue案に分ける。
3. src/model.ts と tests/model.test.ts で描画なしに勝敗を再現する。乱数と経過秒を引数にする。
4. src/art.ts、src/main.ts、index.html とスタイルを更新する。保存キーを作品ごとに変える。
5. bash scripts/test.sh を実行し、タッチ・キー・画面離脱・再開・リトライを検証する。利用権のある素材だけ使い、出所を記録する。
