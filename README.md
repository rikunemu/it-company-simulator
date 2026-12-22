# AI Game Template 2D · LUNA DRIFT

Phaser 3.90 / TypeScript / Vite。縦画面で岩を避け、水晶を10個集める短いゲームです。左右ドラッグまたは矢印キーで移動。3回被弾で終了。Esc または Ⅱ で一時停止。ベスト記録と音の設定はブラウザ内に保存します。

## 起動

Node.js 22.12 以上、npm、Bash、Python 3 を使用します。

```sh
npm ci
npm run dev
```

- npm test でルールのテスト、npm run build で型チェックと dist 生成、npm run preview でビルド結果を確認します。
- bash scripts/test.sh で共通テンプレートの検証も実行します。クラウドの初期化には bash scripts/setup.sh を使えます。
- 公開時に配信するのは dist の中身だけです。外部APIや画像の取得は不要です。

## 新しいゲームを始める

1. GitHub で [ai-game-template-2d](https://github.com/rikunemu/ai-game-template-2d) の **Use this template → Create a new repository** を選びます。ボタンがない場合は所有者が Settings → General → Template repository を有効にします。
2. 新しいリポジトリを Private で作成し、Codex にアクセスを許可します。
3. 新しいリポジトリで Codex に「bash scripts/setup.sh と bash scripts/test.sh を実行し、scripts/labels.sh でこのリポジトリのラベルを初期化してください」と依頼します。
4. 「$game-bootstrap で作りたいゲームの仕様を整理し、Issue に分割してください」とゲームのアイデアを伝えます。

作品ごとに src/main.ts の保存キーを変更します。テンプレートの更新は複製先に自動反映されません。

| 変更内容 | ファイル |
| --- | --- |
| 難易度・移動・衝突・勝敗 | src/model.ts |
| 背景・ピクセルアート | src/art.ts |
| シーン・音・保存・入力 | src/main.ts |
| HUD・メニュー | index.html、src/style.css |
| ロジック検証 | tests/model.test.ts |

[共通の開発手順](docs/BASE.md) ・ [レビュー](docs/REVIEW.md)
