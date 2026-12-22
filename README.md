# IT社長物語

小さなIT会社の経営を通じて、技術選択が収支にどう影響するかを学ぶ日本語のブラウザゲームです。試作版は通販と予約の2案件で4週間を体験できます。再読み込みで初期化されます。

## 起動と検証

Node.js 22.12以上、npm、Python 3、Bashを用意します。

```sh
npm ci --no-audit --no-fund
npm run dev
# 別のターミナルで検証
bash scripts/test.sh
```

iPhoneで確認する場合は信頼できる同一Wi-Fi内で開発機から `npm run dev -- --host 0.0.0.0` を実行し、表示されたNetworkのURLをSafariで開きます。確認後はサーバーを終了します。GitHub MobileではIssuesの ai:review から対応PRの差分と検証結果を確認できます。

[要件](docs/PRODUCT.md) / [ルール](docs/GAME.md) / [設計](docs/TECH_STACK.md) / [開発順](docs/ROADMAP.md)
