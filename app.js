(() => {
  "use strict";
  const cfg = window.CTF_CONFIG, data = window.CTF_DATA;
  const $ = (id) => document.getElementById(id);
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };

  // お気に入り・学習済み・表示テーマを保存する。コマンドの変数は選択した場合だけ保存する
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem("ctfref." + k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem("ctfref." + k, JSON.stringify(v)); } catch { toast("保存できませんでした"); } };
  const remove = (k) => { try { localStorage.removeItem("ctfref." + k); } catch { toast("保存データを削除できませんでした"); } };
  const fav = new Set(load("fav", [])), done = new Set(load("done", []));

  // 全角/半角、大文字/小文字、カタカナ/ひらがなの違いを吸収する
  const norm = (s) => s.normalize("NFKC").toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const index = new Map(data.map((e) => [e.id, {
    title: norm([e.title, e.titleEn, ...(e.tags || []), e.quickReference ? "早見表" : ""].join(" ")),
    all: norm([e.genre, e.category, e.title, e.titleEn, ...(e.tags || []), e.summary, e.prerequisites || "",
      ...(e.usage || []), ...(e.cautions || []), e.quickReference ? "早見表" : "",
      ...(e.examples || []).flatMap((x) => [x.label, x.cmd, e.quickReference ? x.note : ""])].join(" "))
  }]));

  const vars = {};
  const fill = (cmd, quickReference) => cmd.replace(/\{\{(\w+)\}\}/g, (match, k) => {
    if (!cfg.enableTemplateVars || !vars[k]) return match;
    // 早見表の FILE はシェルの単一引用符の中に挿入する。
    return quickReference && k === "FILE" ? vars[k].replaceAll("'", "'\\''") : vars[k];
  });
  const missingVars = (cmd) => [...new Set([...cmd.matchAll(/\{\{(\w+)\}\}/g)]
    .map((m) => m[1]).filter((k) => cfg.vars.some((v) => v.key === k) && !vars[k]))];
  const state = { genre: "すべて", cat: null, id: null };

  // 調査・記録の読み方を扱う項目の中で、手順の参照先、カテゴリ、タグを照合する。
  const analysisIds = new Set([
    "for-first-look", "for-magic", "for-image", "for-pcap", "for-windows-log", "for-memory",
    "for-disk", "for-linux-log", "for-timeline", "for-audio", "misc-encoding", "misc-cli",
    ...data.filter((e) => e.quickReference).map((e) => e.id)
  ]);
  const analysis = data.filter((e) => analysisIds.has(e.id));
  function relatedEntries(e) {
    if (!analysisIds.has(e.id)) return [];
    const mentions = (a, b) => a.usage.some((step) => step.includes("[[" + b.id + "|"));
    const score = (other) => (mentions(e, other) ? 4 : 0) + (mentions(other, e) ? 2 : 0)
      + (e.genre === other.genre && e.category === other.category ? 3 : 0)
      + other.tags.filter((tag) => e.tags.includes(tag)).length;
    return analysis.filter((other) => other !== e && score(other) > 0)
      .sort((a, b) => score(b) - score(a)).slice(0, 3);
  }

  let timer;
  function toast(msg) {
    $("toast").textContent = msg;
    $("toast").classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => $("toast").classList.remove("show"), 1400);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("コピーしました"); return; } catch { /* 下の方法を試す */ }
    const t = el("textarea");
    t.value = text;
    document.body.append(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { /* 手動選択へ案内する */ }
    t.remove();
    toast(ok ? "コピーしました" : "コピーできません。手動で選択してください");
  }

  const inGenre = (e) => state.genre === "すべて" || (state.genre === "★" ? fav.has(e.id) : e.genre === state.genre);
  function results() {
    const words = norm($("q").value).split(/\s+/).filter(Boolean);
    const hits = data.filter((e) => inGenre(e) && (!state.cat || e.category === state.cat) &&
      words.every((w) => index.get(e.id).all.includes(w)));
    const score = (e) => words.filter((w) => index.get(e.id).title.includes(w)).length;
    return words.length ? hits.sort((a, b) => score(b) - score(a)) : hits;
  }
  function toggle(label, pressed, onClick) {
    const b = el("button", label);
    b.type = "button";
    b.setAttribute("aria-pressed", pressed);
    b.onclick = onClick;
    return b;
  }

  function renderNav() {
    $("genres").replaceChildren(...["すべて", ...cfg.genres, "★"].map((g) =>
      toggle(g === "★" ? "★ お気に入り" : g, state.genre === g, () => { state.genre = g; state.cat = null; render(); })));
    const cats = [...new Set(data.filter(inGenre).map((e) => e.category))];
    $("cats").replaceChildren(...[null, ...cats].map((c) =>
      toggle(c || "全カテゴリ", state.cat === c, () => { state.cat = c; render(); })));
    $("progress").replaceChildren(el("b", "学習済み"), ...cfg.genres.map((g) => {
      const all = data.filter((e) => e.genre === g), row = el("div");
      row.append(el("span", g), el("span", `${all.filter((e) => done.has(e.id)).length} / ${all.length}`));
      return row;
    }));
  }
  function renderList() {
    const hits = results();
    if (!hits.some((e) => e.id === state.id)) state.id = hits[0]?.id ?? null;
    const count = el("div", `${hits.length}件`, "count");
    if (hits.length > 1) count.append(el("span", "J 次へ　K 前へ", "shortcuts"));
    $("list").replaceChildren(count, ...hits.map((e) => {
      const b = el("button", null, "item");
      b.type = "button";
      b.dataset.id = e.id;
      b.setAttribute("aria-current", e.id === state.id);
      b.append(el("b", (fav.has(e.id) ? "★ " : "") + (done.has(e.id) ? "✓ " : "") + e.title),
        el("small", `${e.titleEn} ・ ${e.genre}`));
      b.onclick = () => select(e.id);
      return b;
    }));
    if (!hits.length) $("list").append(el("p", state.genre === "★" && !fav.size
      ? "項目の「お気に入り」を押すと、ここに並びます。" : "見つかりません。語を減らすか、ジャンルを「すべて」にしてください。"));
  }
  function revealSelection() {
    const list = $("list"), current = list.querySelector('[aria-current="true"]');
    if (!current) return;
    const row = current.getBoundingClientRect(), bounds = list.getBoundingClientRect();
    if (row.top < bounds.top) list.scrollTop += row.top - bounds.top - 4;
    else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom + 4;
  }
  // 一覧を作り直さず、選択表示だけ更新する（スクロール位置とフォーカスを保つ）
  function select(id) {
    if (!results().some((e) => e.id === id)) {
      state.genre = "すべて";
      state.cat = null;
      $("q").value = "";
      state.id = id;
      renderNav();
      renderList();
    }
    state.id = id;
    document.querySelectorAll(".item").forEach((b) => b.setAttribute("aria-current", b.dataset.id === id));
    revealSelection();
    renderDetail();
    $("detail").scrollTop = 0;
  }
  function renderDetail() {
    const d = $("detail"), e = data.find((x) => x.id === state.id);
    d.replaceChildren();
    if (!e) return;
    const acts = el("div", null, "acts");
    const mark = (set, key, on, off) => toggle(set.has(e.id) ? on : off, set.has(e.id), () => {
      set.has(e.id) ? set.delete(e.id) : set.add(e.id);
      save(key, [...set]);
      render();
    });
    acts.append(mark(fav, "fav", "★ お気に入り", "☆ お気に入り"), mark(done, "done", "✓ 学習済み", "学習済みにする"));
    d.append(el("h2", e.title), el("div", `${e.titleEn} ・ ${e.genre} / ${e.category}`, "meta"), acts, el("p", e.summary));
    const linkify = (text) => {
      const parts = text.split(/\[\[([^\]]+)\]\]/g);
      if (parts.length === 1) return document.createTextNode(text);
      const span = el("span");
      for (let i = 0; i < parts.length; i++) {
        if (i % 2 === 0) { if (parts[i]) span.append(parts[i]); }
        else {
          const [id, label] = parts[i].includes("|") ? parts[i].split("|", 2) : [parts[i], parts[i]];
          const a = el("a", label, "ref-link");
          a.href = "#";
          a.onclick = (ev) => {
            ev.preventDefault();
            select(id);
            $("detail").focus({ preventScroll: true });
            $("detail").scrollIntoView({ block: "start" });
          };
          span.append(a);
        }
      }
      return span;
    };
    const section = (title, items, tag, cls) => {
      if (!items?.length) return;
      const l = el(tag, null, cls);
      l.append(...items.map((t) => { const li = el("li"); li.append(linkify(t)); return li; }));
      d.append(el("h3", title, cls === "related" ? "related-title" : ""), l);
    };
    const steps = () => section(e.quickReference ? "結果の読み方・次の確認" : "確認の手順",
      e.usage, "ol", e.usage.every((s) => /^[①-⑳]/.test(s)) ? "numbered" : "");
    if (e.quickReference) {
      d.append(el("p", e.prerequisites, "meta"));
    } else {
      if (e.prerequisites) d.append(el("h3", "使う場面・前提"), el("p", e.prerequisites));
      steps();
    }
    if (e.examples?.length) {
      d.append(el("h3", "操作例"));
      for (const x of e.examples) {
        const box = el("div", null, "ex"), row = el("div", null, "cmd"), pre = el("pre", fill(x.cmd, e.quickReference)), b = el("button", "コピー");
        pre.dataset.cmd = x.cmd;
        b.type = "button";
        b.setAttribute("aria-label", `コピー: ${x.label}`);
        b.onclick = () => {
          const missing = cfg.enableTemplateVars ? missingVars(x.cmd) : [];
          if (missing.length) {
            $("vars").open = true;
            $("varInputs").querySelector(`input[data-key="${missing[0]}"]`)?.focus();
            toast(`コピー前に ${missing.map((k) => `<${k}>`).join("、")} を入力してください`);
            return;
          }
          if (cfg.enableTemplateVars && x.cmd.includes("{{PORT}}") &&
              (!/^\d+$/.test(vars.PORT) || Number(vars.PORT) < 1 || Number(vars.PORT) > 65535)) {
            $("vars").open = true;
            $("varInputs").querySelector('input[data-key="PORT"]')?.focus();
            toast("単一ポートには1〜65535の数字を入力してください");
            return;
          }
          copy(pre.textContent);
        };
        row.append(pre, b);
        box.append(el("div", x.label, "meta"), row);
        if (x.note) box.append(el("div", x.note, "ex-note"));
        d.append(box);
      }
    }
    if (e.quickReference) steps();
    if (e.defense) {
      const note = el("p", null, "defense");
      note.append(linkify(e.defense));
      d.append(el("h3", "防御・保全の判断"), note);
    }
    section("注意", e.cautions, "ul", "caution");
    section("参照元", e.refs, "ul", "refs");
    section("関連エントリ", relatedEntries(e).map((x) => `[[${x.id}|${x.title}]]`), "ul", "related");
    d.append(el("p", `更新日 ${e.updated}`, "meta"));
  }
  function render() { renderNav(); renderList(); revealSelection(); renderDetail(); }

  const setTheme = (t) => { document.documentElement.dataset.theme = t; };
  setTheme(load("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("theme").onclick = () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(t);
    save("theme", t);
  };

  const refill = () => {
    const current = data.find((e) => e.id === state.id);
    document.querySelectorAll("pre[data-cmd]").forEach((p) => { p.textContent = fill(p.dataset.cmd, current?.quickReference); });
  };
  if (cfg.enableTemplateVars) {
    const loadedVars = load("vars", {}), savedVars = loadedVars && typeof loadedVars === "object" && !Array.isArray(loadedVars) ? loadedVars : {};
    const remember = $("varRemember");
    remember.checked = load("rememberVars", Object.keys(savedVars).length > 0);
    if (remember.checked && typeof savedVars.PORT === "string" && savedVars.PORT.includes(",") && !savedVars.PORTS) {
      savedVars.PORTS = savedVars.PORT;
      delete savedVars.PORT;
      save("vars", savedVars);
    }
    remember.onchange = () => {
      save("rememberVars", remember.checked);
      if (remember.checked) save("vars", vars);
      else remove("vars");
    };
    for (const v of cfg.vars) {
      const field = el("div", null, "var-field");
      const l = el("label", `${v.label} <${v.key}>`), i = el("input");
      const row = el("div", null, "var-row");
      i.id = `var-${v.key}`;
      l.htmlFor = i.id;
      i.autocomplete = "off";
      i.spellcheck = false;
      i.dataset.key = v.key;
      if (v.placeholder) i.placeholder = v.placeholder;
      i.oninput = () => { vars[v.key] = ["PORT", "PORTS"].includes(v.key) ? i.value.replace(/\s/g, "") : i.value.trim(); if (remember.checked) save("vars", vars); refill(); };
      if (remember.checked && typeof savedVars[v.key] === "string") { i.value = savedVars[v.key]; vars[v.key] = savedVars[v.key]; }
      row.append(i);
      if (v.presets?.length) {
        const presets = el("select", null, "preset-select");
        presets.setAttribute("aria-label", `${v.key}のプリセット`);
        const prompt = el("option", "プリセット");
        prompt.value = "";
        prompt.disabled = true;
        presets.append(prompt);
        for (const preset of v.presets) {
          const option = el("option", preset.label);
          option.value = preset.value;
          presets.append(option);
        }
        presets.value = "";
        presets.onchange = () => {
          i.value = presets.value;
          i.dispatchEvent(new Event("input"));
          presets.value = "";
        };
        row.append(presets);
      }
      field.append(l, row);
      $("varInputs").append(field);
    }
    $("varClear").onclick = () => {
      document.querySelectorAll("#varInputs input").forEach((i) => { i.value = ""; vars[i.dataset.key] = ""; });
      if (remember.checked) save("vars", {});
      else remove("vars");
      refill();
    };
  } else $("vars").hidden = true;

  $("q").oninput = () => { renderList(); revealSelection(); renderDetail(); $("detail").scrollTop = 0; };
  document.addEventListener("keydown", (ev) => {
    if (ev.defaultPrevented || ev.isComposing || ev.keyCode === 229 || ev.ctrlKey || ev.metaKey || ev.altKey ||
        ev.target.isContentEditable || ev.target.closest?.("input,textarea,select")) return;
    if (ev.key === "/") { ev.preventDefault(); $("q").focus(); $("q").select(); return; }
    const key = ev.key.toLowerCase();
    if (key !== "j" && key !== "k") return;
    const current = $("list").querySelector('[aria-current="true"]');
    const next = key === "j" ? current?.nextElementSibling : current?.previousElementSibling;
    if (!next?.classList.contains("item")) return;
    ev.preventDefault();
    select(next.dataset.id);
    next.focus({ preventScroll: true });
  });
  render();
})();
