/* Sound: "hilo musical", old music behind a wall (NK, 2026-12-24: "de sonidos hilo musical", and for typing "me gusta el del nivel 0"). The same in the three pages.
   Off until the visitor turns it on with the one switch (`.snd`, in the top bar); the choice is kept in localStorage ("nk:snd") and nothing is downloaded before it.
   The recordings are CC0 (assets/sound/LICENSES.txt). Two files: hilo-2.mp3 has every short sound in a row (AT says where each one is) and hilo-fondo-1.mp3 the background, a loop.
   What sounds:
     hover   pointing at something that can be pressed (mouse only)        press   pressing it
     type    each letter, yours or the chat's                             secret  one is found (js/secrets.js)
     in      a trip to another screen: a record gets up to speed, and is there just as you land (js/dust.js, js/stage.js)
     out     the way back: the record slows down until it stops, and the music goes on further away
     door    a door that closes: only when the page falls to pieces (js/wreck.js). It was in "out" too, until NK took it out
   NK.sfx = { on, log, set(on), toggle, play(kind), trip(dir, ms), cut, quiet(s) }; log lists what played (for tests). simple.html has no NK of its own: NK_SFX is the same. */
(() => {
"use strict";
const FILES = ["/assets/sound/hilo-2.mp3", "/assets/sound/hilo-fondo-1.mp3"], SR = 44100;
const N = [1468020, 1349460], LOOP = [0.35, 30];   /* how long each file is, in samples; where the loop starts and how long it lasts (there is a quarter of a second more on each side) */
const AT = { hover: [[0.1, 2.4], [2.5796, 2.4], [5.0593, 2.4], [7.5388, 2.4]], press: [[10.0184, 1.6], [11.6984, 1.6], [13.3784, 1.6]], type: [[15.0584, 0.25], [15.3884, 0.25], [15.7184, 0.25], [16.0484, 0.25], [16.3784, 0.25], [16.7084, 0.25]], out: [[17.0384, 5.8]], in: [[22.9184, 2.73]], secret: [[25.7284, 5.2]], door: [[31.0084, 2.2]] };
const LAND = 1.6, HOME = 2.03;                      /* seconds into "out" when the record stops, and into "in" when the music is itself again */
const GAP = { hover: 0.09, type: 0.065, press: 0.05 }, MOST = { hover: 4, type: 6, press: 3 };   /* the least time between two of a kind, and how many at once */

let ctx = null, out = null, on = false, bed = null, tripped = null, hushed = 0; const BUF = [], WAIT = [], SHIFT = [0, 0], log = [], live = {}, last = {}, turn = {};
try { on = localStorage.getItem("nk:snd") === "1"; } catch (e) {}
const note = (s) => { log.push(s); if (log.length > 80) log.shift(); };
const switches = () => document.querySelectorAll('[data-act="sound"]');

/* ───────── the files: asked for when the sound is turned on ───────── */
const need = (i) => WAIT[i] || (WAIT[i] = fetch(FILES[i]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
  .then((a) => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, p = new O(2, 1, SR).decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }))
  .then((b) => { BUF[i] = b; SHIFT[i] = b.length - N[i] > 400 ? 1105 / SR : 0; })   /* (some browsers keep the silence an mp3 begins with) */
  .catch((e) => { WAIT[i] = null; throw e; }));

const boot = () => {
  if (ctx) { if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}   /* (an iPhone with its switch on silent still plays: the visitor asked for it) */
  try { ctx = new AC({ latencyHint: "interactive" }); } catch (e) { return false; }
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 12; lim.attack.value = 0.002;
  out = ctx.createGain(); out.gain.value = 1.6; out.connect(lim); lim.connect(ctx.destination); ctx.resume().catch(() => {}); return true;
};
/* the sound is on and something can be heard: called from a click or a key, because a browser plays nothing before one */
const wake = () => {
  if (!on || !boot()) return; const all = Promise.all([need(0), need(1)]); if (BUF[0] && BUF[1]) { ground(); return; }
  switches().forEach((b) => b.setAttribute("aria-busy", "true"));
  need(0).then(() => ctx.resume()).then(() => { if (first) { first = false; play("press"); } }).catch(() => {});   /* (Firefox takes a moment to start: before that nothing sounds) */
  all.then(ground, () => { if (on) set(false, true); }).finally(() => switches().forEach((b) => b.removeAttribute("aria-busy")));   /* (no network: the switch says it is off, and pressing it tries again) */
};
let first = false;   /* the press on the switch itself, answered as soon as there is a sound to answer with */

/* ───────── playing ───────── */
const fade = (v, t = 0.03) => { try { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, t); v.b.stop(ctx.currentTime + t * 7); } catch (e) {} };
const start = (kind, { vol = 1, from = 0, rate = 1, wait = 0, rise = 0 } = {}) => {
  const list = AT[kind], n = list.length, i = turn[kind] = turn[kind] === undefined ? (Math.random() * n) | 0 : (turn[kind] + 1 + ((Math.random() * (n - 1)) | 0)) % n;   /* (never the same one twice in a row) */
  const b = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + wait, v = { b, g }, all = live[kind] || (live[kind] = []); b.buffer = BUF[0]; b.playbackRate.value = rate; b.connect(g); g.connect(out);
  if (rise) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + rise); } else g.gain.value = vol;
  b.start(t, list[i][0] + SHIFT[0] + from, list[i][1] - from); all.push(v); if (all.length > (MOST[kind] || 2)) fade(all.shift());
  b.onended = () => { const k = all.indexOf(v); if (k >= 0) all.splice(k, 1); }; note(kind); return v;
};
const able = () => on && ctx && ctx.state === "running" && BUF[0];
const play = (kind, o) => { if (!AT[kind] || !able()) return; const t = ctx.currentTime; if (t - (last[kind] || -9) < (GAP[kind] || 0)) return; last[kind] = t; start(kind, o); };

/* the background */
const ground = () => {
  if (!on || !ctx || !BUF[1] || bed) return; const b = ctx.createBufferSource(), g = ctx.createGain(); b.buffer = BUF[1]; b.loop = true; b.loopStart = LOOP[0] + SHIFT[1]; b.loopEnd = b.loopStart + LOOP[1];
  g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.6); b.connect(g); g.connect(out); b.start(0, b.loopStart + Math.random() * LOOP[1]); bed = { b, g }; note("bed");
};
/* it goes away for s seconds: someone is playing the drums or the piano (js/band.js), or a video has sound of its own */
const quiet = (s = 6) => { if (!bed || !able()) return; const t = ctx.currentTime, p = bed.g.gain; hushed = t + s; p.cancelScheduledValues(t); p.setTargetAtTime(0, t, 0.15); p.setTargetAtTime(1, t + s, 1.2); };

const loud = () => { if (!bed || !able()) return; const t = ctx.currentTime, p = bed.g.gain; hushed = 0; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, 0.6); };   /* (the video has stopped before its time) */

/* a trip of ms milliseconds, going somewhere (dir > 0) or coming back: the sound is placed so that it lands when the picture does */
const cut = () => { if (tripped) { fade(tripped, 0.06); tripped = null; } };
const trip = (dir, ms) => {
  cut(); if (!able() || !(ms >= 500)) return; const s = ms / 1000;
  if (dir < 0) {
    const wait = Math.max(0, s - LAND), from = Math.max(0, LAND - s); tripped = start("out", { wait, from, rise: from ? 0.08 : 0 });
    if (bed && ctx.currentTime > hushed) { const p = bed.g.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, 0.3); p.setTargetAtTime(0.08, Math.max(t, t + s - 0.7), 0.25); p.setTargetAtTime(1, t + s + 1.2, 0.5); }   /* (the background slows to nothing with it, and comes back) */
  } else { const rate = Math.min(1.25, Math.max(1, (HOME - 0.38) / s)), from = Math.max(0, HOME - s * rate); tripped = start("in", { rate, from, wait: Math.max(0, s - HOME), rise: from ? 0.08 : 0 }); if (bed && ctx.currentTime > hushed) { const p = bed.g.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, 0.4); } }
};

/* ───────── the switch ───────── */
const mark = () => switches().forEach((b) => b.setAttribute("aria-pressed", String(on)));
let off = 0;
const set = (v, keep) => {
  on = S.on = !!v; if (!keep) try { localStorage.setItem("nk:snd", on ? "1" : "0"); } catch (e) {}
  mark(); clearTimeout(off); if (on) { first = true; if (out) out.gain.setTargetAtTime(1.6, ctx.currentTime, 0.05); wake(); if (BUF[0] && first) { first = false; if (ctx.state === "running") play("press"); else ctx.resume().then(() => play("press")).catch(() => {}); } return; }
  first = false; if (!ctx) return; out.gain.setTargetAtTime(0, ctx.currentTime, 0.05); off = setTimeout(() => { if (bed) { try { bed.b.stop(); } catch (e) {} bed = null; } ctx.suspend().catch(() => {}); }, 350);
};
const S = { on, log, set, toggle: () => set(!on), play, trip, cut, quiet };
window.NK_SFX = S; if (window.NK) window.NK.sfx = S;

/* ───────── what the page does ───────── */
const CAN = 'a[href],button,[role="button"],[role="menuitem"]', OWN = "[data-stage].band__st,[data-board]";   /* (the instruments sound by themselves; the board has 64 buttons for the keyboard) */
const target = (e) => { const t = e.target.closest && e.target.closest(CAN); return t && !t.disabled && !t.closest(OWN) ? t : null; };
/* pointing is a movement of the hand: a button that drifts under a mouse that is still (a world on its orbit, a screen you have just arrived at) says nothing. The worlds sound in js/flight.js, the object and its way in as one */
let mx = null, my = null; const moved = (e) => { const v = e.screenX !== mx || e.screenY !== my; mx = e.screenX; my = e.screenY; return v; };
document.addEventListener("pointermove", moved, { passive: true, capture: true });
document.addEventListener("pointerover", (e) => { const v = moved(e); if (!v || !on || !ctx || e.pointerType !== "mouse" || e.buttons) return; const t = target(e); if (t && !t.dataset.fly && !(e.relatedTarget && t.contains(e.relatedTarget))) play("hover"); }, { passive: true, capture: true });
document.addEventListener("click", (e) => {
  const t = target(e), sw = t && t.closest('[data-act="sound"]'); if (sw) { set(!on); return; }
  if (!on) return; wake(); if (t && ctx) ctx.state === "running" ? play("press") : ctx.resume().then(() => play("press")).catch(() => {});
}, true);
document.addEventListener("keydown", () => { if (on && (!ctx || ctx.state !== "running")) wake(); }, true);
document.addEventListener("input", (e) => { if (on && e.target.matches && e.target.matches('input[type="text"]')) play("type"); }, true);
document.addEventListener("play", (e) => { if (e.target.tagName === "VIDEO" && !e.target.muted) quiet(Math.min(600, (e.target.duration || 60) - e.target.currentTime)); }, true);
document.addEventListener("pause", (e) => { if (e.target.tagName === "VIDEO" && !e.target.muted) loud(); }, true);
const sleep = () => { if (ctx) ctx.suspend().catch(() => {}); }, again = () => {   /* back to this page: as it was left, or as the visitor has set it since in another tab */
  if (document.hidden) return; let v = on; try { v = localStorage.getItem("nk:snd") === "1"; } catch (e) {}
  if (v === on) { if (ctx && on) ctx.resume().catch(() => {}); return; } if (!v) { set(false, true); return; }
  clearTimeout(off); on = S.on = true; mark(); if (ctx) { out.gain.setTargetAtTime(1.6, ctx.currentTime, 0.05); wake(); }
};
document.addEventListener("visibilitychange", () => (document.hidden ? sleep() : again()));
/* from one page of the site to another the music goes on, where the browser lets it (it was already sounding: the visitor asked for it) */
addEventListener("pagehide", () => { try { if (on && ctx && BUF[1]) sessionStorage.setItem("nk:snd:t", String(Date.now())); } catch (e) {} sleep(); }); addEventListener("pageshow", (e) => { if (e.persisted) again(); });
const init = () => {
  mark(); if (!on) return; let t = 0; try { t = +sessionStorage.getItem("nk:snd:t"); sessionStorage.removeItem("nk:snd:t"); } catch (e) {}
  if (t && Date.now() - t < 20000) wake(); else setTimeout(() => { if (on) { need(0).catch(() => {}); need(1).catch(() => {}); } }, 5000);   /* (a visitor who left it on: the files come once the page is there, and it sounds with the first click) */
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
