/* Simple mode: the portfolio as a plain page. It reads the same text (translations.js) and the same data (data.js) as the flight,
   and only draws what is data: the projects and the skills, and the portrait, once. No loop: the little that moves answers what you do
   (a click on a section, a change of language, the pointer on a project) and tells you where you are (the line under the header, the red mark). */
(() => {
"use strict";
const I = window.NK_I18N, D = window.NK_DATA;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const has = (k) => k in I.dict.en;
const val = (v) => (typeof v === "number" ? I.fmtNum(v) : v && v.k ? I.t(v.k) : v);   /* a number (formatted for the language), a literal, or { k: key } */

/* ───────── the parts that are data ───────── */
const chips = (list) => '<ul class="chips">' + list.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + "</ul>";
/* a project still in development, in short: one picture (it opens them all), what it is, what it is made with and its code */
const brief = (p) => {
  const k = "proj." + p.id + ".";
  return '<article class="pb" aria-labelledby="pj-' + p.id + '">' + (p.shots ? window.NK_SHOTS.picture(p, 1) : "") + '<div><h4 class="pb__name" id="pj-' + p.id + '">' + esc(p.name) + '</h4><p class="type" data-i18n="' + k + 'type"></p>' +
    '<p class="pj__sum" data-i18n="' + k + 'summary"></p>' + chips(p.stack) + '<p class="pb__f">' + (p.repo ? '<a data-repo href="' + p.repo + '" target="_blank" rel="noopener"><span data-i18n="proj.code"></span><span class="sr"> ' + esc(p.name) + "</span></a>" : '<span data-i18n="access.private"></span>') + "</p></div></article>";
};
const full = () => D.projects.filter((p) => p.live).map((p) => {
  const k = "proj." + p.id + ".";
  const flow = Array.from({ length: p.strip }, (_, i) => { const b = k + "s" + (i + 1) + "."; return '<li><b data-i18n="' + b + 'name"></b>' + (has(b + "bottom") ? '<small data-i18n="' + b + 'bottom"></small>' : "") + "</li>"; }).join("");
  const stats = p.stats.map(([v, key]) => "<div><dt>" + esc(val(v)) + '</dt><dd data-i18n="' + key + '"></dd></div>').join("");
  const foot = p.link
    ? '<a class="btn btn--main" href="' + p.link[0] + '" target="_blank" rel="noopener"><i class="dot"></i><span data-i18n="paddock.cta"></span></a><small>' + esc(p.link[1]) + (p.credit ? ' · <span data-i18n="' + p.credit + '"></span>' : "") + (p.repo ? ' · <a data-repo href="' + p.repo + '" target="_blank" rel="noopener" data-i18n="proj.code"></a>' : "") + '</small>'
    : p.repo ? '<a class="btn btn--ghost" data-repo href="' + p.repo + '" target="_blank" rel="noopener"><span data-i18n="proj.code"></span></a><small>' + esc(p.repo.replace(/^https:\/\//, "")) + '</small>'
    : '<small data-i18n="access.private"></small>';
  const shots = p.shots ? '<div class="pj__shots">' + Array.from({ length: p.shots }, (_, i) => window.NK_SHOTS.picture(p, i + 1)).join("") + "</div>" : "";
  return '<article class="pj" aria-labelledby="pj-' + p.id + '"><header><p class="pj__tags"><span class="st"><i class="dot' + (p.live ? "" : " dim") + '"></i><span data-i18n="' + (p.live ? "hero.p1.live" : "hero.p1.dev") + '"></span></span><span class="type" data-i18n="' + k + 'type"></span></p>' +
    '<h3 class="pj__name" id="pj-' + p.id + '">' + esc(p.name) + '</h3></header>' + shots + '<div class="pj__b"><div class="pj__main"><p class="pj__sum" data-i18n="' + k + 'summary"></p>' +
    '<ul class="chips">' + p.stack.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + '</ul>' + (p.case ? "" : '<div class="how"><p class="tag" data-i18n="' + k + 'strip"></p><ol class="flow">' + flow + '</ol></div>') + '</div>' +
    '<dl class="pj__stats">' + stats + '</dl></div>' + (p.case ? '<div class="pj__case">' + window.NK_CASE.html(p) + "</div>" : "") + '<footer class="pj__f">' + foot + "</footer></article>";
}).join("");

/* the live ones first, whole; then the ones in development, in short */
const projects = () => full() + '<h3 class="h3" data-i18n="hero.p1.dev"></h3><div class="pbs">' + D.projects.filter((p) => !p.live).map(brief).join("") + "</div>";
const jobs = () => D.jobs.map((j) => '<div class="sk"><dt>' + esc(j.name) + '</dt><dd data-i18n="about.job.' + j.id + '"></dd></div>').join("");

const skills = () => '<p class="sub"><span class="tag"><i class="dot"></i><span data-i18n="skills.worked"></span></span></p>' +
  '<dl class="skills">' + D.skills.worked.map(([k, list]) => '<div class="sk"><dt data-i18n="' + k + '"></dt><dd><ul class="chips">' + list.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + "</ul></dd></div>").join("") +
  '<div class="sk sk--x"><dt data-i18n="skills.exploring"></dt><dd><ul class="chips">' + D.skills.exploring.map((s) => '<li class="chip chip--x">' + esc(s) + "</li>").join("") + '</ul><small data-i18n="skills.exploringNote"></small></dd></div></dl>';

const render = () => {
  const pj = $("[data-projects]"), jb = $("[data-jobs]"), sk = $("[data-skills]");
  if (pj) pj.innerHTML = projects();
  if (jb) jb.innerHTML = jobs();
  if (sk) sk.outerHTML = '<div data-skills>' + skills() + "</div>";
  I.applyDom();
  meta();
  $$("[data-full]").forEach((a) => { a.href = "index.html?lang=" + I.getLang() + "&mode=experience"; });   /* you already chose: the full version opens the experience, not the selector */
  $$("[data-home]").forEach((a) => { a.href = "index.html?lang=" + I.getLang(); });                        /* the way back: the landing, in the language you are reading */
};

/* ───────── the way back to the start, or on to the experience: the page closes with the red scan line going down (simple.css), and what comes opens with it (the experience,
   on the body of simple mode, which comes apart and builds the ring: js/stage.js) ───────── */
const wireHome = () => {
  const root = document.documentElement, calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$("[data-home],[data-full]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   /* a new tab or window is the browser's business */
    if (calm() || root.classList.contains("leave")) return;                                               /* reduced motion: the link just goes */
    e.preventDefault();
    try { sessionStorage.setItem(a.hasAttribute("data-full") ? "nk:full" : "nk:home", String(Date.now())); } catch (x) {}
    root.classList.add("leave"); if (window.NK_SFX) window.NK_SFX.trip(-1, 850);   /* (the door closes just before the page goes) */
    setTimeout(() => { location.href = a.href; }, 1100);
  }));
  addEventListener("pageshow", (e) => { if (e.persisted) root.classList.remove("leave"); });          /* back from the landing (the page comes out of the cache): open again */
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
  box.innerHTML = I.LANGS.map((l) => '<button type="button" data-l="' + l + '" lang="' + l + '"><span>' + l + '</span><span class="sr"> ' + esc(I.LANG_NAMES[l]) + "</span></button>").join("");
  const mark = () => $$("button", box).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === I.getLang())));
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) I.setLang(b.dataset.l); });
  mark(); I.onLang(mark);
};

/* ───────── the portrait of the landing (assets/face.webp: light and shape), written once in characters; it is drawn again only if its size changes ───────── */
const face = () => {
  const cv = $("[data-face]"); if (!cv) return;
  const RAMP = " .:-=+*coaO0#%@", im = new Image(); let done = "";
  const draw = () => {
    const S = cv.clientWidth, d = Math.min(devicePixelRatio || 1, 2), key = S + "|" + d; if (!S || key === done) return; done = key;
    const cols = Math.round(S / 2.5), cw = S / cols, ch = cw * 1.7, rows = Math.floor(S / ch), off = document.createElement("canvas"); off.width = cols; off.height = rows;
    const o = off.getContext("2d", { willReadFrequently: true }); o.imageSmoothingQuality = "high"; o.drawImage(im, 0, 0, cols, rows);
    const P = o.getImageData(0, 0, cols, rows).data, x = cv.getContext("2d");
    cv.width = cv.height = Math.round(S * d); x.setTransform(d, 0, 0, d, 0, 0); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + (ch * 1.12).toFixed(2) + 'px "Share Tech Mono", monospace';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4, t = r / rows, n = Math.abs(Math.sin(c * 127.1 + r * 311.7) * 43758.5453) % 1;
      if (P[i + 3] < 128 || n < (t - 0.66) / 0.3) continue;                    /* (it comes apart towards the bottom, as in the landing) */
      const v = Math.min(1, (P[i] / 255) * 1.1) * (1 - 0.6 * Math.max(0, (t - 0.66) / 0.34)); if (v < 0.05) continue;
      x.fillStyle = "rgba(255,255,255," + (0.22 + 0.78 * v).toFixed(2) + ")"; x.fillText(RAMP[Math.min(RAMP.length - 1, 1 + Math.floor(v * (RAMP.length - 1)))], (c + 0.5) * cw, (r + 0.5) * ch);
    }
  };
  im.onload = () => { const go = () => { draw(); if ("ResizeObserver" in window) new ResizeObserver(draw).observe(cv); }; document.fonts ? document.fonts.load('12px "Share Tech Mono"').then(go, go) : go(); };
  im.src = D.face;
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
/* where you are: the link of the section in view is marked, one red mark glides to it, and the heading of the section you arrive at draws itself once */
const spy = () => {
  const nav = $(".jump"), links = $$(".jump a"), ink = $(".jump__ink"), secs = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if (!nav || !secs.length) return { place() {} };
  let cur = null, lock = 0, shown = false, hereT = 0, lockT = 0, busy = false;
  const place = () => {
    if (!ink) return;
    const a = cur && links.find((l) => l.getAttribute("href") === "#" + cur);
    if (!a) { ink.classList.remove("on"); shown = false; return; }
    if (!shown) ink.classList.remove("glide");                                 /* the first time it appears it is simply there; it glides from then on */
    ink.style.setProperty("--x", a.offsetLeft + "px"); ink.style.setProperty("--w", a.offsetWidth + "px"); ink.classList.add("on");
    if (!shown) { shown = true; void ink.offsetWidth; requestAnimationFrame(() => ink.classList.add("glide")); }
  };
  const show = (id) => {
    cur = id; links.forEach((a) => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); place();
    $$(".sec__h.is-here").forEach((h) => h.classList.remove("is-here")); clearTimeout(hereT);
    const h = id && $("#" + id + " .sec__h"); if (h) { h.classList.add("is-here"); hereT = setTimeout(() => h.classList.remove("is-here"), 1500); }
  };
  /* the section you are in: the last one whose top has passed a line a third of the way down (never above where a link puts a section: the header's own space);
     at the very end of the page, the last one — it can never be lifted that high */
  const padTop = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const atEnd = () => scrollY > 2 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const pick = () => {
    if (atEnd()) return secs[secs.length - 1].id;
    const line = Math.max(innerHeight * 0.35, padTop() + 12); let id = null;
    secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) id = s.id; });
    return id;
  };
  const sync = () => { if (!lock) { const id = pick(); if (id !== cur) show(id); } place(); };
  /* a click is answered at once; while the page is on its way the sections it passes do not take the mark back and forth.
     When the page has stopped, the section you asked for keeps the mark as long as it is in view — even when the page could not lift it any higher */
  const settle = () => {
    lock = 0; const el = cur && $("#" + cur); if (!el) return sync();
    const r = el.getBoundingClientRect(); if (r.top < innerHeight - 40 && r.bottom > padTop()) return;
    sync();
  };
  nav.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; lock = 1; clearTimeout(lockT); lockT = setTimeout(settle, 1300); show(a.getAttribute("href").slice(1)); });
  const tick = () => { if (lock) { clearTimeout(lockT); lockT = setTimeout(settle, 180); } if (busy) return; busy = true; requestAnimationFrame(() => { busy = false; sync(); }); };
  addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick);
  if ("ResizeObserver" in window) new ResizeObserver(() => place()).observe(nav);
  sync();
  return { place: sync };
};

/* the line under the header: how far down the page you are */
const progress = () => {
  const top = $(".top"); if (!top) return; let busy = false;
  const set = () => { busy = false; const max = document.documentElement.scrollHeight - innerHeight; top.style.setProperty("--read", (max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0).toFixed(4)); };
  const tick = () => { if (!busy) { busy = true; requestAnimationFrame(set); } };
  addEventListener("scroll", tick, { passive: true }); addEventListener("resize", tick); set();
};

/* a change of language swaps all the text at once; it comes in softly */
const swap = () => { const m = $("main"); if (!m) return; m.classList.remove("swap"); void m.offsetWidth; m.classList.add("swap"); setTimeout(() => m.classList.remove("swap"), 420); };

mark(); mail(); face(); wireLang(); render(); wireHome(); copy(); const where = spy(); progress();
/* the arrival (simple.css) lasts a little over a second; then its layer is taken away */
if (document.documentElement.classList.contains("arrive")) setTimeout(() => document.documentElement.classList.remove("arrive"), 1700);
I.onLang(() => { render(); swap(); requestAnimationFrame(where.place); });
})();
