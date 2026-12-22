// ツール全体の設定
window.CTF_CONFIG = {
  // コマンドテンプレートの変数置換。false にすると入力欄が消え、例は <IP> などの表示のままになる
  enableTemplateVars: true,
  genres: ["Web", "Pentest", "Forensics", "Misc", "Reversing"],
  // コマンド例の中では {{IP}} のように書く
  vars: [
    { key: "IP", label: "対象IP" },
    { key: "PORT", label: "ポート（複数可: 22,80,443）" },
    { key: "URL", label: "URL" },
    { key: "FILE", label: "ファイル名" },
    { key: "WORDLIST", label: "単語リスト" },
    { key: "LHOST", label: "自分のIP" }
  ]
};
window.CTF_DATA = [];
