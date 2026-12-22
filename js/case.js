/* A project told as a case: what the problem was, what Enric did, how it turned out, and a short video. For the flight and the chat (index.html), where a button
   opens it in a native <dialog>, and for the simple page (simple.html), where it is part of the project. Which projects have one, and how many points
   "what I did" has: `case` in data.js. The words: case.<project>.* in translations.js.
   The video costs nothing until it is asked for: the page only has a small picture (lazy); pressing it puts the <video> in its place. */
(() => {
"use strict";
const I = window.NK_I18N, D = window.NK_DATA;
const text = (key, tag) => "<" + tag + ' data-i18n="' + key + '"></' + tag + ">";
const list = (k, n) => '<ul class="case__l">' + Array.from({ length: n }, (_, i) => "<li>" + text(k + ".did" + (i + 1) + ".h", "b") + text(k + ".did" + (i + 1), "span") + "</li>").join("") + "</ul>";
const row = (key, inner) => '<div class="case__r">' + text(key, "h4") + "<div>" + inner + "</div></div>";
const film = (p) => { const v = p.case.video; return '<div class="case__v"><button type="button" class="case__p" data-film="' + p.id + '"><img src="' + v.poster + '" width="' + v.w + '" height="' + v.h + '" alt="" loading="lazy" decoding="async"><span class="btn btn--main">' +
  text("case.play", "span") + "<span>" + v.time + "</span></span></button>" + text("case." + p.id + ".video", "small") + "</div>"; };

const html = (p) => { const k = "case." + p.id; return '<div class="case">' + row("case.problem", text(k + ".problem", "p")) + row("case.did", list(k, p.case.did)) + (p.case.hard ? row("case.hard", text(k + ".hard", "p")) : "") + row("case.result", text(k + ".result", "p")) + (p.case.video ? row("case.video", film(p)) : "") + "</div>"; };
const button = (p) => (p.case ? '<button type="button" class="btn btn--ghost" data-case="' + p.id + '" aria-haspopup="dialog">' + text("case.open", "span") + "</button>" : "");

let box = null;
const stop = (e) => e.stopPropagation();
const build = () => {
  box = document.createElement("dialog"); box.className = "casebox"; document.body.appendChild(box);
  box.addEventListener("click", (e) => { if (e.target === box || e.target.closest("[data-close]")) box.close(); });
  box.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); box.close(); } });
  ["wheel", "touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup"].forEach((k) => box.addEventListener(k, stop, { passive: true }));   /* (behind it the flight reads them on the window) */
  box.addEventListener("close", () => { box.textContent = ""; document.documentElement.classList.remove("case-on"); });                                          /* (emptied: the video stops) */
};
const open = (id) => {
  const p = D.projects.find((q) => q.id === id); if (!p || !p.case) return;
  if (!box) build();
  box.innerHTML = '<div class="casebox__in"><header><h3>' + p.name + '</h3><button type="button" class="btn" data-close>' + text("shot.close", "span") + "</button></header>" + html(p) +
    (p.link ? '<p class="casebox__f"><a class="btn" href="' + p.link[0] + '" target="_blank" rel="noopener">' + text("paddock.cta", "span") + "</a></p>" : "") + "</div>";
  I.applyDom(box); box.setAttribute("aria-label", p.name);
  if (!box.open) { document.documentElement.classList.add("case-on"); box.showModal(); box.scrollTop = 0; box.querySelector("[data-close]").focus({ preventScroll: true }); }
};
const play = (b) => {
  const c = D.projects.find((q) => q.id === b.dataset.film).case.video, v = document.createElement("video");
  Object.assign(v, { controls: true, muted: true, playsInline: true, width: c.w, height: c.h, poster: c.poster, src: c.src }); v.setAttribute("aria-label", I.t("case." + b.dataset.film + ".video"));
  b.replaceWith(v); v.focus({ preventScroll: true }); const r = v.play(); if (r) r.catch(() => {});
};
document.addEventListener("click", (e) => {
  const f = e.target.closest && e.target.closest("[data-film]"); if (f) return play(f);
  const b = e.target.closest && e.target.closest("[data-case]"); if (b) open(b.dataset.case);
});
window.NK_CASE = { open, button, html };
})();
