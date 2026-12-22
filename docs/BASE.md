# ai-development-template
AI自動開発基盤・Issue駆動開発テンプレート

## 始め方

1. GitHub でテンプレート機能を有効にしてから、Use this template でアプリ用リポジトリを作成します。
2. 新しいリポジトリで Codex に「$project-bootstrap を使い、○○の要件と最初の Issue 案をまとめてください」と依頼します。
3. 開発タスクの Issue を作り、番号を指定して Codex に実装を依頼します。

検証は `bash scripts/verify.sh` で実行します。現段階ではテンプレートの構成のみを確認します。
PR では GitHub Actions が有効なら構成チェックを実行します。Issue からの自動起動と自動マージは未設定です。[構築計画](ROADMAP.md)を参照してください。

## iPhone からの運用

複製後は Codex に「対象の owner/repo を確認し、bash scripts/labels.sh owner/repo を実行」と依頼します。GitHub CLI のラベル作成権限が必要です。既存のラベルは変更しません。

1. GitHub の Issues → New issue から「機能の要望」「不具合」「開発タスク」を選びます。
2. Codex に「$issue-planning で Issue #番号 の受け入れ条件と依存関係を整理」と依頼します。
3. 着手可能なら ai:ready に変更し、「$implementation で Issue #番号 を実装し、PRを作成」と依頼します。
4. PR ができたら[自動レビューの確認手順](REVIEW.md)に沿って、対象コミット、指摘、テスト結果を確認してからマージします。

状態ラベルは同時に一つだけ付けます。通常は ai:plan → ai:ready → ai:running → ai:review の順です。判断待ちは ai:blocked にします。ラベル操作だけでは実装は始まりません。

テンプレート自体の変更時には bash scripts/test.sh で正常系と異常系を検証します。

### 実装依頼の重複を避ける

iPhone では Codex に「Issue #11 の委任状況を scripts/issue_status.py で確認して」と依頼できます。番号は対象に合わせてください。Python 3 と認証済み GitHub CLI を使い、リポジトリ直下で実行します。

```sh
python3 scripts/issue_status.py 11
```

このコマンドは読み取り専用です。行頭の Codex 宛てコメント、最新依頼への反応、その後の Bot コメント、本文に Closes / Fixes / Resolves と番号を書いた未マージのオープン PR を調べます。引用や無関係な反応も含み得ます。タスク一覧、Issue 本文中の依頼、他の形式で関連付けた PR は検出しません。

返信がなくても自動再送しません。ai:blocked に切り替え、GitHub と Codex のタスク一覧を照合します。既存作業がなければ所有者の判断で ai:ready に戻して、チャットから一度だけ実装を依頼してください。レビューの自動起動は Issue の実装開始とは別です。

### 追加課金を避けて次の作業を選ぶ

個人リポジトリで自分が起票した Issue に ai:ready と risk:low を付けます。
このチャットで「次の候補を確認して」と依頼するか、認証済み GitHub CLI のある環境で以下を実行します。

```sh
python3 -B scripts/queue_preview.py
```

P0、P1、P2、優先度なしの順で同順位は番号順です。状態・リスクの競合、人間対応、本文やコメントでの Codex 言及、オープン PR のタイトル・本文での番号参照を除外します。読み取りエラー時は選定を中止します。別タスクの作成、再送、ラベル変更はしません。GitHub に記録のない作業や同時着手は検出できません。

アカウント側の支出上限は変更しません。非公開リポジトリの PR は Actions と自動レビューを起動し得ます。GitHub の Billing and licensing で Actions の予算と上限到達時の停止、Codex の追加クレジット利用と自動購入の設定を確認するまではローカル検証に留めます。

### シェルの改行エラーを修正する

通常の検証は読み取り専用です。信頼できる作業コピーで scripts 直下の .sh ファイルに意図しない CRLF があるときだけ、次を実行します。16 は対象の Issue 番号に置き換えます。

```sh
python3 -B scripts/repair.py --issue 16
```

1回につき1ファイルの全 CRLF を LF に変換し、再検査します。文字列やヒアドキュメント内も対象になるため、意図的な CRLF を含む場合は実行しないでください。改行検査が通ったら bash scripts/test.sh を実行します。他の失敗は自動修正しません。実行後は git diff で変更を確認してください。

上限は同じ Git クローン・Issue で累計3ファイルです。試行記録は Git 共通ディレクトリの repair-attempts 以下に残り、中断分も含みます。別クローンや環境再作成には引き継がれません。上限に達しても失敗する場合は Issue を ai:blocked にして調査してください。GitHub への書き込みや別の AI 呼び出しは行いません。
