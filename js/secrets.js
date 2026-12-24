/* The secrets: things to find in the site, counted (3/10) and remembered in this browser (localStorage "nk:sec"; nothing is sent).
   To add one: NK.secrets.add("id"), its texts in translations.js (sec.n.id = its name, sec.h.id = the clue) and, where it is found, NK.secrets.find("id").
   The total grows by itself. add takes { when: () => bool } for a secret that some visitors cannot reach (those are not counted for them).
   Here: the list, the notice, and the ones found by looking round. The ones typed in the terminal are in js/eggs.js. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, KEY = "nk:sec", LIST = [], subs = [];
const load = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const got = new Set(load(KEY));
const open = (s) => got.has(s.id) || !s.when || s.when();
const S = (NK.secrets = {
  add(id, o = {}) { if (!LIST.some((s) => s.id === id)) { LIST.push({ id, when: o.when }); tell(); } },
  has: (id) => got.has(id),
  list: () => LIST.filter(open).map((s) => ({ id: s.id, got: got.has(s.id) })),
  get n() { return LIST.filter((s) => got.has(s.id)).length; },
  get total() { return LIST.filter(open).length; },
  get all() { return S.total > 0 && S.n === S.total; },
  on(fn) { subs.push(fn); fn(null); },
  /* found: true only the first time */
  find(id) {
    if (got.has(id) || !LIST.some((s) => s.id === id)) return false;
    got.add(id); save(KEY, [...new Set([...load(KEY), ...got])]); tell(id); if (NK.sfx) NK.sfx.play("secret");
    if (!(NK.term && NK.term.isOpen())) notice(id);   /* (with the terminal open, the terminal says it) */
    return true;
  }
});
const tell = (id = null) => subs.forEach((f) => f(id));
S.line = (id) => I.t("sec.found", { n: S.n, total: S.total, name: I.t("sec.n." + id) });

const toList = () => { NK.term.open({ read: true }); NK.term.run("secrets"); };   /* (typed as anyone would: the command is there to be seen) */

/* ───────── the notice, under the top bar: it goes to the list, in the terminal ───────── */
const box = document.createElement("div"); box.className = "secn"; box.setAttribute("role", "status"); document.body.appendChild(box);
let tN = 0;
const notice = (id) => {
  clearTimeout(tN); box.textContent = "";
  const link = !!NK.term, el = document.createElement(link ? "button" : "p"), a = document.createElement("span"), b = document.createElement("b");
  if (link) { el.type = "button"; el.addEventListener("click", () => { hide(); toList(); }); }
  el.className = "secn__b"; a.textContent = I.t("sec.count", { n: S.n, total: S.total }); b.textContent = S.all ? I.t("sec.all") : I.t("sec.n." + id);
  el.append(a, b); box.appendChild(el); void box.offsetWidth; box.classList.add("is-on");
  const r = el.getBoundingClientRect(); S.spark(r.left + 24, r.top + r.height / 2);
  tN = setTimeout(hide, S.all ? 9000 : 5000);
};
const hide = () => { clearTimeout(tN); box.classList.remove("is-on"); tN = setTimeout(() => { box.textContent = ""; }, 400); };

S.hush = () => { if (box.classList.contains("is-on")) hide(); };   /* (the terminal opens: it has its own count) */

/* a handful of characters thrown from a point */
S.spark = (x, y) => {
  if (NK.reduced) return;
  const W = 420, H = 320, d = Math.min(devicePixelRatio || 1, 2), cv = document.createElement("canvas"), g = cv.getContext("2d"), P = [], t0 = performance.now();
  cv.className = "secspark"; cv.setAttribute("aria-hidden", "true"); cv.width = W * d; cv.height = H * d; cv.style.left = x - W / 2 + "px"; cv.style.top = y - H / 2 + "px"; document.body.appendChild(cv);
  for (let i = 0; i < 54; i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 170; P.push([Math.cos(a) * v, Math.sin(a) * v * 0.75 - 40, "#%&@*+=x/$"[i % 10], 0.5 + Math.random() * 0.5, i % 3]); }
  const step = (now) => {
    const t = (now - t0) / 900; if (t >= 1) { cv.remove(); return; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.font = '13px "Share Tech Mono", monospace';
    for (const [vx, vy, c, life, k] of P) { const q = t / life; if (q >= 1) continue; const e = 1 - (1 - q) * (1 - q); g.fillStyle = (k ? "rgba(255,26,26," : "rgba(255,255,255,") + (1 - q).toFixed(2) + ")"; g.fillText(c, W / 2 + vx * e, H / 2 + vy * e + 60 * q * q); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

/* ───────── the list, in the order the terminal shows it ───────── */
const flies = () => !NK.FLAT;   /* (without the flight there are no worlds to turn and no portrait to touch) */
["whoami", "cornicello", "gitlog", "sudo", "wreck", "mate"].forEach((id) => S.add(id));
["worlds", "lap", "eyes"].forEach((id) => S.add(id, { when: flies }));
S.add("band");   /* both instruments played (js/band.js) */
S.add("lost");   /* the 404 page finds it (js/notfound.js) */

const B = NK.B; if (!B || !flies()) return;

/* ───────── the sign (NK, 2026-12-23: "no en la portada, en el selector de mundos"): one quiet line that says there is something to find, and where: under the terminal's
   own button, where no world passes. Until the first secret it says how many there are; after it, how many you have. On a phone on its side it stands in the free end of the bar below ───────── */
const sign = document.createElement("button"), word = document.createElement("span"); let on = false;
sign.type = "button"; sign.className = "sech"; sign.innerHTML = '<span class="sech__p" aria-hidden="true">&gt;<i>_</i></span>'; sign.append(word); sign.toggleAttribute("inert", true); NK.$("#dock").after(sign);
const put = () => {
  const v = { n: S.n, total: S.total }, count = I.t("sec.count", v), at = (q) => NK.$(q).getBoundingClientRect(), pad = NK.tall ? NK.VW - at(".snd").left + 10 : parseFloat(getComputedStyle(NK.$(".hud-top")).paddingRight) || 16;   /* (on a phone upright the switch of the sound has the end of this line) */
  const set = (s) => { word.dataset.txt = s; word.textContent = s; return NK.VW - pad - sign.offsetWidth; };
  sign.setAttribute("aria-label", S.n ? count : I.t("sec.sign", v)); let x, y;
  if (NK.short) { const dk = at("#dock"); x = set(count); if (x < at(".dock__c").right + 8) x = set(S.n + "/" + S.total); y = dk.top + (dk.height - sign.offsetHeight) / 2; }
  else { x = Math.min(set(S.n ? count : I.t("sec.sign", v)), at(".hud-term").left); y = at(".hud-r").bottom + 4; }
  sign.style.left = Math.round(x) + "px"; sign.style.top = Math.round(y) + "px";
};
const show = (v) => { if (v === on) return; on = v; sign.toggleAttribute("inert", !v); if (v) put(); sign.classList.toggle("is-on", v); if (v) NK.scramble(word, { delay: 900, duration: 700, hidden: true }); };
const again = () => setTimeout(() => { if (on) put(); }, 140);   /* (once the bars have their new size) */
NK.onResize(again); I.onLang(again); S.on(again); sign.addEventListener("click", toList);

/* ───────── the ones found by looking round ───────── */
const seen = new Set(load("nk:sec:w")); let k = 0, last = null, turned = 0;
NK.onFrame((t, dt) => {
  const here = NK.stage && NK.stage.name === "exp" && !B.fly;
  show(here && B.at === "hub" && !box.classList.contains("is-on"));
  /* a whole lap of the worlds, by hand: they also drift on their own, slowly, and that does not count */
  if (!S.has("lap")) {   /* (four steps with the arrows, less what the drift had already done) */
    if (here && B.at === "hub") { const o = B.orbT || 0, d = last === null ? 0 : o - last; last = o; if (Math.abs(d) > dt * 2.5 && Math.abs(d) < 30) { turned += d; if (Math.abs(turned) * B.ORBW > 5.2) S.find("lap"); } }
    else { last = null; turned = 0; }
  }
  if (++k % 20 || S.has("worlds") || !here || !B.WORLDS.includes(B.at) || seen.has(B.at)) return;
  seen.add(B.at); save("nk:sec:w", [...seen]); if (B.WORLDS.every((w) => seen.has(w))) S.find("worlds");
});
/* the eyes of the portrait: they answer every time */
addEventListener("click", (e) => {
  if (NK.stage.name !== "landing" || !B.eyesAt || (e.target.closest && e.target.closest("a,button,input,.term"))) return;
  const r = B.eyesAt(); if (!r || Math.abs(e.clientX - r.x) > r.w || Math.abs(e.clientY - r.y) > r.h) return;
  B.poke(); S.find("eyes");
});
})();
