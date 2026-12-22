// ツール全体の設定
window.CTF_CONFIG = {
  // コマンドテンプレートの変数置換。false にすると入力欄が消え、例は {{IP}} などの表示のままになる
  enableTemplateVars: true,
  genres: ["Web", "Pentest", "Forensics", "Misc", "Reversing"],
  // コマンド例の中では {{IP}} のように書く
  vars: [
    { key: "IP", label: "対象IP", placeholder: "10.10.10.1" },
    { key: "PORT", label: "単一ポート", placeholder: "8080" },
    { key: "PORTS", label: "複数ポート（nmap用）", placeholder: "22,80,443" },
    { key: "URL", label: "URL", placeholder: "http://10.10.10.1" },
    { key: "FILE", label: "ファイル名", placeholder: "target.bin" },
    { key: "WORDLIST", label: "単語リスト", placeholder: "/usr/share/wordlists/rockyou.txt", presets: [
      { label: "rockyou.txt（パスワード）", value: "/usr/share/wordlists/rockyou.txt" },
      { label: "common.txt（ディレクトリ）", value: "/usr/share/wordlists/dirb/common.txt" },
      { label: "medium（ディレクトリ大）", value: "/usr/share/wordlists/dirbuster/directory-list-2.3-medium.txt" },
      { label: "subdomains-5000", value: "/usr/share/wordlists/seclists/Discovery/DNS/subdomains-top1million-5000.txt" }
    ] },
    { key: "LHOST", label: "自分のIP", placeholder: "10.10.14.1" }
  ]
};
window.CTF_DATA = [];
