# IT社長物語

受注前に使用中の机をタップすると、ゲーム内資金で高性能PCを購入できます。1台60万円で案件費を最大5万円ずつ削減します。

起動すると箱庭経営が開きます。机をタップすると担当者と勤務状態が分かります。社員の作業が50%に達すると相談が届きます。回答後に作業を再開すると100%で自動納品されます。右上の「クラシック」で初版に切り替えられます。両モードは別々に保存されます。

[Ver.2.0 箱庭モードの設計案](docs/VER2.md) ・ [開発順](docs/ROADMAP.md)

小さなIT会社の経営を通じて、技術選択が収支にどう影響するかを学ぶ日本語のブラウザゲームです。社員を採用し、10案件・30問に挑戦して3年目の年商1億円を目指します。タップまたはTab・矢印・スペース・Enterで操作できます。同じ端末・ブラウザ・URLで開くと自動保存したところから再開します。サイトデータを削除すると進行も消えます。

<img src="docs/office-home.png" width="320" alt="箱庭経営の座席と担当社員">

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

[箱庭・クラシックの操作確認手順](docs/PLAYTEST.md)
