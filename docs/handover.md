# 引き継ぎ文書

## ツール概要

CTF参照ツール — オフラインで使える静的ブラウザベースのCTFチートシート。
2026年度NTTグループセキュリティコンテスト研修（AI Assisted部門）向け。

## ファイル構成

```
index.html          メインページ
style.css           スタイルシート（ライト/ダークテーマ対応）
app.js              アプリケーションロジック
config.js           設定（ジャンル一覧、テンプレート変数定義）
data/
  web.js            Web (7件)
  pentest.js        Pentest (14件)
  forensics.js      Forensics (9件)
  misc.js           Misc (6件)
  reversing.js      Reversing (6件)
tests/
  check.html        データ検証ページ
  check.js          検証スクリプト
docs/
  requirements.md   要件定義
  decisions.md      決定事項ログ（D0〜D4）
  sources.md        出典・ライセンス
  progress.md       進捗
  concept-memo-v1.1.md  構想メモ（原本）
  handover.md       本文書
```

## 技術仕様

- **形式**: 静的HTML/CSS/JavaScript。ビルドツール不要
- **外部依存**: なし。フレームワーク・ライブラリ不使用
- **動作要件**: Chrome 80+ / Edge 80+（Windows 11標準Edge対応済み）
- **プロトコル**: file:// で動作（fetch/XHRは使用していない）
- **CSP**: `default-src 'none'; script-src 'self' file:; style-src 'self' file:; base-uri 'none'; form-action 'none'`
- **データ格納**: JSファイル内の `window.CTF_DATA.push(...)` でデータを追加
- **保存**: localStorage（`ctfref.*` キーのみ。お気に入り・学習進捗・テーマ）

## 使い方

1. フォルダをブラウザで開く（`index.html` をダブルクリック、またはURLバーに `file:///path/to/index.html`）
2. ジャンルボタンで絞り込み、検索欄で横断検索
3. テンプレート変数欄にIPやポートを入力すると、コマンド例の `{{IP}}` 等が置換される
4. 「コピー」ボタンで置換済みコマンドをクリップボードにコピー
5. お気に入り・学習済みの状態はブラウザのlocalStorageに保存される

## エントリの追加方法

`data/` 内の該当ジャンルの `.js` ファイルに、以下の形式でオブジェクトを追加する。

```javascript
{
  id: "ユニークID",          // 重複不可
  genre: "Web",              // config.jsのジャンル一覧に合致すること
  category: "カテゴリ名",
  title: "タイトル",
  titleEn: "English title",
  summary: "1〜2行の説明",
  prerequisites: "使う場面・前提",
  usage: ["手順1", "手順2"],       // 任意
  examples: [
    { label: "説明", cmd: "コマンド {{IP}}" }
  ],
  cautions: ["注意点"],            // 任意
  refs: ["名前 URL"],
  tags: ["検索用タグ"],
  updated: "YYYY-MM-DD"
}
```

テンプレート変数（`{{IP}}`, `{{PORT}}`, `{{URL}}`, `{{FILE}}`, `{{WORDLIST}}`, `{{LHOST}}`）はコマンド例内で使える。

## 検証チェックリスト

追加・変更後に確認すること：

- [ ] `tests/check.html` をブラウザで開き、全項目PASSを確認
- [ ] IDの重複がないこと
- [ ] genre が `config.js` の定義と一致すること
- [ ] `file://` で開いて正常に表示・検索できること
- [ ] コマンドの構文に誤りがないこと

## セキュリティ上の制約（規約準拠）

- **AI機能は搭載しない**（コンテスト規約でAIエージェント使用は禁止）
- **外部通信しない**（fetch, XMLHttpRequest, WebSocket, EventSource は不使用）
- **問題データを入力・保存する機能はない**
- **攻撃を自動化する機能はない**
- **Gitリモートに push しない**（D4で決定）

## 未決事項

| ID | 内容 | 状態 |
|---|---|---|
| Q1〜Q4 | ツールの競技中使用可否（運営への確認待ち） | 手引き2到着後に問い合わせ |
| Q5 | 演習メモの取り込み範囲 | ユーザー判断待ち |

## 作業履歴

詳細は `docs/progress.md` を参照。

| 日付 | 内容 |
|---|---|
| 2026-12-22 | 要件定義〜MVP作成（24件） |
| 2026-12-22 | PDFチートシート取り込み（+9件＝33件） |
| 2026-12-22 | Stage 5検証完了、コマンド121件検証、参照リンク確認 |
| 2026-12-22 | 全ジャンル拡充（+9件＝42件）、Edge互換性確認 |
