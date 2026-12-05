/* Simple mode: the portfolio as a plain page. It reads the same text (translations.js) and the same data (data.js) as the flight,
   and only draws what is data: the projects and the skills. No canvas, no loop, nothing moves. */
(() => {
"use strict";
const I = window.NK_I18N, D = window.NK_DATA;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const has = (k) => k in I.dict.en;
const val = (v) => (typeof v === "number" ? I.fmtNum(v) : v && v.k ? I.t(v.k) : v);   /* a number (formatted for the language), a literal, or { k: key } */

/* ───────── the parts that are data ───────── */
const projects = () => D.projects.map((p) => {
  const k = "proj." + p.id + ".";
  const flow = Array.from({ length: p.strip }, (_, i) => { const b = k + "s" + (i + 1) + "."; return '<li><b data-i18n="' + b + 'name"></b>' + (has(b + "bottom") ? '<small data-i18n="' + b + 'bottom"></small>' : "") + "</li>"; }).join("");
  const stats = p.stats.map(([v, key]) => "<div><dt>" + esc(val(v)) + '</dt><dd data-i18n="' + key + '"></dd></div>').join("");
  const foot = p.link
    ? '<a class="btn" href="' + p.link[0] + '" target="_blank" rel="noopener"><i class="dot"></i><span data-i18n="paddock.cta"></span></a><small>' + esc(p.link[1]) + ' · <span data-i18n="paddock.credit"></span></small>'
    : '<small data-i18n="access.private"></small>';
  return '<article class="pj" aria-labelledby="pj-' + p.id + '"><header><p class="pj__tags"><span class="st"><i class="dot' + (p.live ? "" : " dim") + '"></i><span data-i18n="' + (p.live ? "hero.p1.live" : "hero.p1.dev") + '"></span></span><span class="type" data-i18n="' + k + 'type"></span></p>' +
    '<h3 class="pj__name" id="pj-' + p.id + '">' + esc(p.name) + '</h3></header><div class="pj__b"><div class="pj__main"><p class="pj__sum" data-i18n="' + k + 'summary"></p>' +
    '<ul class="chips">' + p.stack.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + '</ul><div class="how"><p class="tag" data-i18n="' + k + 'strip"></p><ol class="flow">' + flow + '</ol></div></div>' +
    '<dl class="pj__stats">' + stats + '</dl></div><footer class="pj__f">' + foot + "</footer></article>";
}).join("");

const skills = () => '<p class="sub"><span class="tag"><i class="dot"></i><span data-i18n="skills.worked"></span></span></p>' +
  '<dl class="skills">' + D.skills.worked.map(([k, list]) => '<div class="sk"><dt data-i18n="' + k + '"></dt><dd><ul class="chips">' + list.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + "</ul></dd></div>").join("") +
  '<div class="sk sk--x"><dt data-i18n="skills.exploring"></dt><dd><ul class="chips">' + D.skills.exploring.map((s) => '<li class="chip chip--x">' + esc(s) + "</li>").join("") + '</ul><small data-i18n="skills.exploringNote"></small></dd></div></dl>';

const render = () => {
  const pj = $("[data-projects]"), sk = $("[data-skills]");
  if (pj) pj.innerHTML = projects();
  if (sk) sk.outerHTML = '<div data-skills>' + skills() + "</div>";
  I.applyDom();
  meta();
  $$("[data-full]").forEach((a) => { a.href = "index.html?lang=" + I.getLang() + "&mode=experience"; });   /* you already chose: the full version opens the experience, not the selector */
};

/* the title and the description of this page are its own (translations.js only knows the flight's) */
const meta = () => {
  document.title = I.t("simple.title");
  const set = (sel, v) => { const el = $(sel); if (el) el.setAttribute("content", v); };
  set('meta[name="description"]', I.t("simple.desc")); set('meta[property="og:title"]', I.t("simple.title")); set('meta[property="og:description"]', I.t("simple.desc"));
  set('meta[name="twitter:title"]', I.t("simple.title")); set('meta[name="twitter:description"]', I.t("simple.desc"));
};

/* ───────── language ───────── */
const wireLang = () => {
  const box = $("[data-lang-switch]"); if (!box) return;
  box.innerHTML = I.LANGS.map((l) => '<button type="button" data-l="' + l + '" lang="' + l + '" aria-label="' + esc(I.LANG_NAMES[l]) + '"><span aria-hidden="true">' + l + "</span></button>").join("");
  const mark = () => $$("button", box).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === I.getLang())));
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) I.setLang(b.dataset.l); });
  mark(); I.onLang(mark);
};

/* ───────── small things: the mark, the mail, copy, the section you are in ───────── */
const mark = () => { const img = $(".brand__mark"), ic = $('link[rel="icon"]'); if (img && ic) img.src = ic.href; };
const mail = () => $$("[data-mail]").forEach((a) => { a.href = "mailto:" + D.email; if (!a.classList.contains("btn")) a.textContent = D.email; });   /* a button keeps its label; a plain link shows the address */
const copy = () => {
  const b = $("[data-copy]"), live = $("[data-live]"), s = b && $("span", b); if (!b) return;
  b.addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(D.email); ok = true; } catch (e) { const r = document.createRange(), a = $(".mail__a"); if (a) { r.selectNodeContents(a); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } }
    const key = ok ? "common.copied" : "common.copyFail"; s.dataset.i18n = key; s.textContent = I.t(key); if (live) live.textContent = I.t(key);
    setTimeout(() => { s.dataset.i18n = "common.copy"; s.textContent = I.t("common.copy"); if (live) live.textContent = ""; }, 1800);
  });
};
const spy = () => {
  const links = $$(".jump a"), secs = links.map((a) => $(a.getAttribute("href"))).filter(Boolean); if (!("IntersectionObserver" in window) || !secs.length) return;
  const on = (id) => links.forEach((a) => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) on(e.target.id); }); }, { rootMargin: "-25% 0px -65% 0px" });
  secs.forEach((s) => io.observe(s));
};

mark(); mail(); wireLang(); render(); copy(); spy();
/* the arrival (simple.css) lasts a little over a second; then its layer is taken away */
if (document.documentElement.classList.contains("arrive")) setTimeout(() => document.documentElement.classList.remove("arrive"), 1700);
I.onLang(render);
})();
