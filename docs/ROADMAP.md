# 開発ロードマップ

## 箱庭への一本化と今後の計画

|版|Issue|内容|
|---|---|---|
|2.5|#55|箱庭だけで起動。社員をタップして会話・IT相談・担当選択|
|2.6|#56|マップを広く使い、経営操作を必要な時に開く|
|2.7|#57|自社サービスの企画・継続収入・維持費|
|2.8|#58|社員が自発的に持ちかける相談・提案|
|2.9|#59|オフィスと設備の拡張|
|3.0|#60|リアルタイム経営の統合検証|

#56以降は計画段階。既存の自作ドット絵と教材を活用する。

## Ver.2.3までの状況

箱庭経営が起動時の画面。クラシックと保存は独立している。[操作方法](../README.md) ・ [箱庭の仕様と保存](VER2.md)

|版|マージ済みの機能|関連Issue|
|---|---|---|
|2.0|社員が動くオフィス、受注から相談と納品、独立保存|#15〜#21、#28|
|2.1|高性能PC、技術書棚のフロア別配置、投資回収の検証|#31〜#33|
|2.2|社員の得意分野・経験、担当による手戻り費用の軽減|#37、#38|
|2.3|採用候補の選択、個性に合わせた案件ごとの育成|#41、#42|

Ver.2.0は実機確認済み。Ver.2.4の実機確認は #49 で完了。初版の #7 は別に管理する。

## Ver.2.4 箱庭と経営判断をつなぐ

案件・担当・育成・採用の選択が増えた。小さな画面で箱庭と開始操作を見失わず、誰に任せていくら残ったかを受注から決算まで追えるようにする。今回は既存の経営ルールと保存形式を維持する。

|実施順|改善と完了条件|依存先|
|---|---|---|
|1|[#46 受注画面](https://github.com/rikunemu/it-company-simulator/issues/46)　320×568でも担当・育成を選んで開始できる|#45|
|2|[#47 箱庭の表示](https://github.com/rikunemu/it-company-simulator/issues/47)　別階でも担当者、相談、昇級を追える|#46|
|3|[#48 利益見込み](https://github.com/rikunemu/it-company-simulator/issues/48)　正答・誤答の収支を決算で照合できる|#46|
|4|[#49 総合検証](https://github.com/rikunemu/it-company-simulator/issues/49)　10週以上の操作・保存復帰を確認し、Safari実機と自動検証を分けて記録する|#47、#48|

全件P1。個人開発のため上表の順に1件ずつ進める。#47と#48は互いに独立。新規案件や社員の追加、難易度調整は総合検証後に判断する。

## 過去の開発順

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
