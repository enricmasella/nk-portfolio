/* The two last stops of "about", where the visitor plays: a drum kit and a piano (js/band.js), and a game of chess against NK (js/duel.js).
   Here is only their place on the page and what brings the rest: each script comes when its stop is near, and the chess engine (assets/engine) only when a game starts. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, $ = NK.$;
const text = (key, tag = "span", cls = "") => "<" + tag + (cls ? ' class="' + cls + '"' : "") + ' data-i18n="' + key + '"></' + tag + ">";
const band = '<div class="band" data-band><p class="tag">' + text("play.tag") + '</p><div class="band__t" role="group" data-i18n-attr="aria-label:play.pick">' +
  [["drums", true], ["keys", false]].map(([k, on]) => '<button type="button" data-inst="' + k + '" aria-pressed="' + on + '" data-i18n="play.' + k + '"></button>').join("") +
  '</div><div class="band__st" data-stage role="group"></div><p class="small band__p" data-i18n="' + (NK.touch ? "play.hint.touch" : "play.hint") + '"></p></div>';
const duel = '<div class="duel" data-duel><div class="duel__h"><p class="tag">' + text("play.tag") + "</p>" + text("duel.h", "h3", "big2") + text("duel.p", "p", "small") +
  '<div class="duel__v" role="group" data-i18n-attr="aria-label:duel.dim"><button type="button" class="btn" data-dim="2">2D</button><button type="button" class="btn" data-dim="3">3D</button><button type="button" class="btn" data-view data-i18n-attr="aria-label:duel.view.l">' + text("duel.view") + "</button></div>" + text(NK.touch ? "duel.turn.touch" : "duel.turn", "p", "small duel__tip") +
  '</div><div class="duel__b" data-board role="group" data-i18n-attr="aria-label:duel.board"></div><div class="duel__s"><p class="duel__st" data-status role="status"></p><ol class="duel__m" data-moves></ol><p class="duel__k"><button type="button" class="btn" data-new>' + text("duel.new") +
  '</button><button type="button" class="btn" data-side>' + text("duel.side") + '</button></p><p class="duel__c">' + text("duel.engine") + ' <a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noopener">Stockfish</a> (<a href="assets/engine/LICENSE-GPL-3.0.txt" target="_blank" rel="noopener">GPL-3.0</a>)</p></div></div>';

const asked = {}, tries = {};
const load = (name) => asked[name] || (asked[name] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "js/" + name + ".js"; s.onload = ok; s.onerror = () => { tries[name] = (tries[name] || 0) + 1; if (tries[name] < 3) delete asked[name]; s.remove(); no(new Error(name)); }; document.head.appendChild(s); }));
/* whether the visitor is at the stop that holds el: the flight only lets you touch an item once it is there (js/flight.js); on the flat page, whether it is on the screen */
const at = (el) => {
  if (NK.FLAT) { const r = el.getBoundingClientRect(); return r.bottom > 80 && r.top < NK.VH - 80; }
  const it = el.closest(".it"); return !!it && NK.stage.name === "exp" && NK.B.at === "about" && !NK.B.fly && it.style.visibility !== "hidden" && it.style.pointerEvents === "auto";
};
/* whether a key pressed now is for the page, and not for a dialog, the terminal or a field */
const free = (e) => !e.ctrlKey && !e.metaKey && !e.altKey && !document.documentElement.classList.contains("term-on") && !document.querySelector("dialog[open]") && !(e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"));
NK.play = { band, duel, at, free };
NK.boot(() => { if (NK.secrets) NK.secrets.add("band"); });   /* (a secret of js/secrets.js, where there are secrets: play the two instruments) */

const bring = () => { load("band").catch(() => {}); load("duel").catch(() => {}); };
/* the ways straight to them, from the first stop of "about" */
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-go]"); if (!b) return; bring();
  const B = NK.B, el = $(".it--" + b.dataset.go); if (NK.FLAT) B.glideTo(el.getBoundingClientRect().top + scrollY - 70); else B.glideTo(B.stops("about").slice(b.dataset.go === "band" ? -2 : -1)[0]);
  if (e.detail) b.blur(); else { el.tabIndex = -1; going = el; }   /* (asked with the keyboard: the focus goes along) */
});
let going = null;
NK.onFrame(() => { if (going && at(going.firstElementChild)) { going.focus({ preventScroll: true }); going = null; } });
let t0 = 0;
NK.onFrame((t) => {
  if (asked.band && asked.duel || t - t0 < 0.4) return; t0 = t;
  if (NK.FLAT ? [...document.querySelectorAll("[data-band],[data-duel]")].some((e) => { const r = e.getBoundingClientRect(); return r.height && r.top < NK.VH * 2; }) : NK.stage && NK.stage.name === "exp" && NK.B.at === "about" && !NK.B.fly && NK.scroll && NK.scroll.p > 0.2) bring();
});
})();
