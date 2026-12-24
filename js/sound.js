/* Sound (round 34). Off until the visitor turns it on (the switch is in the chat for now; NK wants sound for the whole site later, and this is where it
   will grow from). Everything is made here with Web Audio, no files: the blip of the words and the pluck of the chat's line.
   The choice is kept in localStorage ("nk:snd"). NK.sfx = { on, log, set(on), play(name) }; log lists what played (tests). */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;
let ctx = null, out = null;
let on = false; try { on = localStorage.getItem("nk:snd") === "1"; } catch (e) {}
const log = [];
const note = (name) => { log.push(name); if (log.length > 80) log.splice(0, log.length - 80); };

const boot = () => {
  if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { ctx = new AC(); } catch (e) { return null; }
  out = ctx.createGain(); out.gain.value = 0.5; const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {}); });
  return ctx;
};
const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };

const SFX = {
  blip(t) {   /* one character of the answer: a short low square, a little different each time */
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = 150 + Math.random() * 60; env(g, t, 0.004, 0.05, 0.045); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
  },
  pluck(t) {   /* a question is sent: the line, plucked */
    [110, 220.6].forEach((hz, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(hz * 1.02, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.08); env(g, t, 0.004, 0.4 / (i + 1), 0.7 - i * 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.8); });
  }
};
const play = (name) => {
  if (!on || !SFX[name] || !boot()) return; note(name);
  try { SFX[name](ctx.currentTime + 0.01); } catch (e) {}
};
const set = (v) => {
  on = !!v; try { localStorage.setItem("nk:snd", on ? "1" : "0"); } catch (e) {}
  if (on) boot(); else { if (ctx) ctx.suspend().catch(() => {}); }
  NK.sfx.on = on; document.querySelectorAll('[data-act="sound"]').forEach((b) => b.setAttribute("aria-pressed", on ? "true" : "false"));
};
NK.sfx = { on, log, set, toggle: () => set(!on), play };
const init = () => {
  document.querySelectorAll('[data-act="sound"]').forEach((b) => b.setAttribute("aria-pressed", on ? "true" : "false"));
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest('[data-act="sound"]'); if (b) set(!on); });
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
