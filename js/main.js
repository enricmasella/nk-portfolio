/* Start: the world is built once the photo and the fonts are in; every part then starts in order, and the stage fades in. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, $ = NK.$, $$ = NK.$$, root = document.documentElement;

const wireLang = () => {
  const box = $("[data-lang-switch]"); if (!box) return;
  box.innerHTML = I.LANGS.map((l) => '<button type="button" data-l="' + l + '" lang="' + l + '"><span>' + l + '</span><span class="sr"> ' + NK.esc(I.LANG_NAMES[l]) + "</span></button>").join("");
  const mark = () => $$("button", box).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === I.getLang())));
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) I.setLang(b.dataset.l); });
  mark(); I.onLang(mark);
};

/* Simple mode: the link of the top bar (shown only in the experience, see stage.css) carries the language and the section you are in. */
const plain = (e) => !(e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);   /* (a new tab or window is the browser's business) */
const shut = () => { const l = $("[data-mode-list]"), b = $("[data-mode-btn]"); if (l) l.hidden = true; if (b) b.setAttribute("aria-expanded", "false"); };
const wireSimple = () => {
  const links = $$("[data-simple]"), alias = { project: "work" }, known = ["about", "work", "skills", "contact"];
  const base = () => "simple.html?lang=" + I.getLang();
  const sync = () => links.forEach((a) => { a.href = base(); });
  sync(); I.onLang(sync);
  links.forEach((a) => {
    a.addEventListener("click", (e) => { const h = decodeURIComponent((location.hash || "").slice(1)).toLowerCase().split("/")[0], s = alias[h] || h; a.href = base() + (known.includes(s) ? "#" + s : ""); if (plain(e) && NK.stage.open("simple", a.href)) { e.preventDefault(); shut(); } });
    const w = $("span[data-i18n]", a); if (w) a.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") NK.scramble(w, { duration: 360 }); });
  });
};

/* The mode menu (round 19): the top bar's button opens a small list of the three modes; Escape, a click outside or a choice closes it */
const wireMode = () => {
  const btn = $("[data-mode-btn]"), list = $("[data-mode-list]"); if (!btn || !list) return;
  const items = () => $$('[role="menuitem"]', list), chat = $("[data-mode-chat]", list);
  const syncChat = () => { if (chat) chat.href = "index.html?lang=" + I.getLang() + "&mode=chat"; }; syncChat(); I.onLang(syncChat);
  if (chat) chat.addEventListener("click", (e) => { if (plain(e) && NK.stage.open("chat")) { e.preventDefault(); shut(); } });
  const set = (on, focus) => { if (on === !list.hidden) return; list.hidden = !on; btn.setAttribute("aria-expanded", String(on)); if (on && focus) { const it = items()[0]; if (it) it.focus(); } else if (!on && focus) btn.focus(); };
  btn.addEventListener("click", () => set(list.hidden, true));
  const exp = $("[data-mode-exp]", list); if (exp) exp.addEventListener("click", (e) => { e.preventDefault(); set(false, true); });
  document.addEventListener("keydown", (e) => {
    if (list.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); set(false, true); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const its = items(), i = its.indexOf(document.activeElement); its[(i + (e.key === "ArrowDown" ? 1 : its.length - 1) + its.length) % its.length].focus(); }
    if (e.key === "Tab") set(false, false);
  }, true);
  document.addEventListener("pointerdown", (e) => { if (!list.hidden && !e.target.closest("[data-mode-menu]")) set(false, false); }, true);
};

/* The way back to the start (shown only in the experience, see stage.css): the camera flies back to the hero, and the landing, with its selector, is whole again. */
const wireHome = () => $$("[data-home]").forEach((b) => {
  b.addEventListener("click", (e) => { e.preventDefault(); NK.stage.home(); });
  const w = $("span[data-i18n]", b); if (w) b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") NK.scramble(w, { duration: 360 }); });
});

(async () => {
  /* round 26 (NK: "un loader real que cargue todos los elementos pesados"): the loader counts the real steps of the build; it only appears if they take a while */
  const boot = $("#boot"), bar = boot && $("[data-bar] b", boot), num = boot && $("[data-n]", boot), N = NK.boots.length + 5; let done = 0;
  const show = boot && setTimeout(() => boot.classList.add("is-on"), 350);
  const step = () => { done++; if (boot) { const p = Math.round((done / N) * 100), k = Math.round((done / N) * 20); boot.dataset.p = p; bar.textContent = "#".repeat(k); bar.nextSibling.textContent = "-".repeat(20 - k) + "]"; num.textContent = String(p).padStart(3, "0"); } return done < N ? NK.pause() : null; };
  await NK.ready; NK.booting = true; await step();
  const hint = $("#hint [data-i18n]"); if (hint) hint.dataset.i18n = NK.touch ? "hint.swipe" : "hint.scroll";
  B.build(); await step();
  I.applyDom(); await step();
  if (!NK.FLAT) NK.decode.init(); await step();
  for (const f of NK.boots) { try { await f(); } catch (e) { console.error(e); } await step(); }
  I.onLang(() => { B.fmtNums(); if (!NK.FLAT) NK.decode.refresh(); });
  wireLang(); wireSimple(); wireHome(); wireMode(); NK.stage.init(); step();
  NK.booting = false; clearTimeout(show);
  /* the logo goes to the start: in the landing, the hero; in the experience, the way back to the landing (the camera flies there); in the middle of a transition it does nothing */
  const logo = $(".logo"); if (logo) logo.addEventListener("click", (e) => { e.preventDefault(); const n = NK.stage.name; if (n === "landing") NK.goto(0); else if (n === "exp") NK.stage.home(); else if (n === "pick") NK.stage.back(); });
  /* "skip to content" goes to what is on the screen: the world you are in, the open project or the chat (as a plain link its #main was one more place for js/nav.js, and it took you out to the landing) */
  const skip = $(".skip"); if (skip) skip.addEventListener("click", (e) => {
    e.preventDefault(); const n = NK.stage.name, to = n === "chat" ? $(".chatx__box") : n !== "exp" || NK.FLAT ? null : (B.at === "work" && $('.it--pd[data-k="' + B.ringCur + '"] [data-name]')) || $('[data-head="' + B.at + '"]');
    (to || $("#main")).focus({ preventScroll: !NK.FLAT });
  });
  NK.openHash();
  NK.startAt = performance.now(); NK.started = true; root.dataset.ready = "1";
  if (root.classList.contains("arrive")) setTimeout(() => root.classList.remove("arrive"), 1700);   /* coming back from simple mode: the scan line has uncovered the hero */
})();
})();
