# 開発順

## Ver.1 の確認状況

#1〜#6 はマージ済み。通常プレイでエラーの報告なし。#7 は実機での離脱・復帰・決算・再挑戦などの個別確認が残る。[検証手順のPR](https://github.com/rikunemu/it-company-simulator/pull/14) とVer.2の準備は独立して進める。


依存先のマージ後に着手する。各Issueの受け入れ条件はリンク先に記載。1件ごとにブランチ、検証、PR、レビューを行う。

|優先度|作業|先に完了するIssue|
|---|---|---|
|P1|[経営とIT判断を体験できる4週間の試作版と初版設計](https://github.com/rikunemu/it-company-simulator/issues/1)|なし|
|P1|[156週間の経営ルールと採用を実装](https://github.com/rikunemu/it-company-simulator/issues/2)|#1|
|P1|[案件10件・障害10件・学習問題30問を整備](https://github.com/rikunemu/it-company-simulator/issues/3)|#1|
|P1|[本編の受注・採用・学習・決算画面を接続](https://github.com/rikunemu/it-company-simulator/issues/4)|#2、#3|
|P1|[週ごとの自動保存と中断復帰](https://github.com/rikunemu/it-company-simulator/issues/5)|#4|
|P2|[オフィスのドット絵と社員の演出を追加](https://github.com/rikunemu/it-company-simulator/issues/6)|#4|
|P1|[iPhone Safariで初版を検証](https://github.com/rikunemu/it-company-simulator/issues/7)|#5、#6|

## Ver.2.0 箱庭モード

[設計案と検証条件](VER2.md) を参照。全件P1。#16 と #17 は互いに独立。まず時間計算を検証し、固定マップと統合する。

|Issue|作業|先に完了するIssue|
|---|---|---|
|[#15](https://github.com/rikunemu/it-company-simulator/issues/15)|初版整理と設計|なし|
|[#16](https://github.com/rikunemu/it-company-simulator/issues/16)|作業時間・停止・倍速|#15|
|[#17](https://github.com/rikunemu/it-company-simulator/issues/17)|見下ろし型オフィス|#15|
|[#18](https://github.com/rikunemu/it-company-simulator/issues/18)|社員の移動・着席・休憩|#16、#17|
|[#19](https://github.com/rikunemu/it-company-simulator/issues/19)|受注・相談・納品・決算|#18|
|[#20](https://github.com/rikunemu/it-company-simulator/issues/20)|独立保存と中断復帰|#19|
|[#21](https://github.com/rikunemu/it-company-simulator/issues/21)|Safari実機とPC確認|#20|

## Ver.2.1 設備投資

Ver.2の最終確認は #21 で完了。実機でも問題なしとの報告を受けた。

|Issue|作業|依存先|
|---|---|---|
|[#31](https://github.com/rikunemu/it-company-simulator/issues/31)|座席ごとの高性能PC購入、決算と保存|#21|
|[#32](https://github.com/rikunemu/it-company-simulator/issues/32)|共用設備の自由配置・移動と通路の保護|#31|
|[#33](https://github.com/rikunemu/it-company-simulator/issues/33)|複数階での配置・収支・実機検証|#32|
