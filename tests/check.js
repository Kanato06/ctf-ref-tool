// データの形式を検査する。tests/check.html をブラウザで開くと結果が出る
(() => {
  const data = window.CTF_DATA, cfg = window.CTF_CONFIG, errors = [], ids = new Set(), keys = new Set(cfg.vars.map((v) => v.key));
  for (const e of data) {
    const bad = (m) => errors.push(`${e.id}: ${m}`);
    for (const k of ["id", "genre", "category", "title", "titleEn", "summary", "updated"]) if (!e[k]) bad(`${k} がない`);
    if (!e.refs?.length) bad("refs がない");
    if (ids.has(e.id)) bad("idが重複");
    ids.add(e.id);
    if (!cfg.genres.includes(e.genre)) bad(`不明なジャンル ${e.genre}`);
    if (!Array.isArray(e.usage) || !e.usage.length) bad("usage がない");
    if (e.defense != null && (typeof e.defense !== "string" || !/\[\[[\w-]+\|[^\]]+\]\]/.test(e.defense))) bad("防御・保全の確認先がない");
    if (e.quickReference) {
      if (!e.prerequisites?.trim()) bad("早見表の前提がない");
      if (!e.usage?.every((s, i) => s.startsWith(String.fromCodePoint(0x2460 + i)))) bad("早見表の手順番号が不正");
      if (!e.usage?.some((s) => s.includes("[["))) bad("早見表の確認先がない");
    }
    if (!Array.isArray(e.examples) || !e.examples.length) bad("examples がない");
    for (const x of e.examples || []) {
      if (!x.label || typeof x.cmd !== "string" || !x.cmd.trim()) { bad("不完全な操作例"); continue; }
      for (const m of x.cmd.matchAll(/\{\{(\w+)\}\}/g)) if (!keys.has(m[1])) bad(`未定義の変数 ${m[1]}`);
    }
  }
  for (const e of data) {
    const text = JSON.stringify([e.summary, e.prerequisites, e.usage, e.cautions, e.defense]);
    for (const m of text.matchAll(/\[\[([^|\]]+)\|[^\]]+\]\]/g)) if (!ids.has(m[1])) errors.push(`${e.id}: 存在しないリンク先 ${m[1]}`);
  }
  const counts = cfg.genres.map((g) => { const n = data.filter((e) => e.genre === g).length; if (!n) errors.push(`${g}: 0件（ファイルの書式エラーの可能性）`); return `${g}: ${n}`; });
  document.getElementById("out").textContent = `${data.length}件（${counts.join(" / ")}）\n${errors.length ? errors.join("\n") : "問題なし"}`;
})();
