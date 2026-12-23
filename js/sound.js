/* Sound (round 34). Off until the visitor turns it on (the switch is in the chat for now; NK wants sound for the whole site later, and this is where it
   will grow from). Everything is made here with Web Audio, no files: a whoosh, a thud, the eye opening, a gulp, the blip of its words.
   The choice is kept in localStorage ("nk:snd"). NK.sfx = { on, log, set(on), play(name) }; log lists what played (tests). */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;
let ctx = null, out = null, noise = null;
let on = false; try { on = localStorage.getItem("nk:snd") === "1"; } catch (e) {}
const log = [];
const note = (name) => { log.push(name); if (log.length > 80) log.splice(0, log.length - 80); };

const boot = () => {
  if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { ctx = new AC(); } catch (e) { return null; }
  out = ctx.createGain(); out.gain.value = 0.5; const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
  const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; noise = b;
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {}); });
  return ctx;
};
const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
const src = (t, dur) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s; };

const SFX = {
  blip(t) {   /* one character of ???'s words: a short low square, a little different each time */
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = 150 + Math.random() * 60; env(g, t, 0.004, 0.05, 0.045); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
  },
  whoosh(t) {   /* the symbol shooting past: noise through a band that sweeps up */
    const s = src(t, 0.8), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.6);
    env(g, t, 0.18, 0.35, 0.55); s.connect(f); f.connect(g); g.connect(out);
  },
  open(t) {   /* the lids part: something wet, and a low note that opens */
    const s = src(t, 0.35), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "bandpass"; f.Q.value = 5; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(1900, t + 0.22); env(g, t, 0.02, 0.4, 0.25); s.connect(f); f.connect(g); g.connect(out);
    [65, 98].forEach((hz) => { const o = ctx.createOscillator(), h = ctx.createGain(); o.type = "sine"; o.frequency.value = hz; env(h, t, 0.12, 0.35, 1.1); o.connect(h); h.connect(out); o.start(t); o.stop(t + 1.4); });
  },
  gulp(t) {   /* it swallows your question */
    [0, 0.13].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(260 - i * 60, t + d); o.frequency.exponentialRampToValueAtTime(70, t + d + 0.14); env(g, t + d, 0.01, 0.5, 0.15); o.connect(g); g.connect(out); o.start(t + d); o.stop(t + d + 0.2); });
  },
  thud(t) {   /* it hits the bottom, or lands: a low drop and a dull burst */
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.4); env(g, t, 0.005, 0.8, 0.45); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
    const s = src(t, 0.3), f = ctx.createBiquadFilter(), h = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 260; env(h, t, 0.004, 0.5, 0.25); s.connect(f); f.connect(h); h.connect(out);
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
