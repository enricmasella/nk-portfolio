/* Sound (round 34). Off until the visitor turns it on (the switch is in the chat for now; NK wants sound for the whole site later, and this is where it
   will grow from). Everything is made here with Web Audio, no files: a whoosh, a thud, ???'s roar, the fire's crackle, the blip of its words.
   The choice is kept in localStorage ("nk:snd"). NK.sfx = { on, log, set(on), play(name), fire(level 0..1) }; log lists what played (tests). */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;
let ctx = null, out = null, noise = null, fireG = null, fireOn = false, crackT = 0;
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
  thud(t) {   /* it hits the bottom, or lands: a low drop and a dull burst */
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.4); env(g, t, 0.005, 0.8, 0.45); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
    const s = src(t, 0.3), f = ctx.createBiquadFilter(), h = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 260; env(h, t, 0.004, 0.5, 0.25); s.connect(f); f.connect(h); h.connect(out);
  },
  alarm(t) {   /* round 37: the WARNING: a two-tone klaxon, three times */
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = "square"; f.type = "lowpass"; f.frequency.value = 1800;
    for (let i = 0; i < 6; i++) o.frequency.setValueAtTime(i % 2 ? 520 : 740, t + i * 0.24);
    g.gain.setValueAtTime(0.0001, t); for (let i = 0; i < 3; i++) { const s0 = t + i * 0.48; g.gain.exponentialRampToValueAtTime(0.1, s0 + 0.03); g.gain.setValueAtTime(0.1, s0 + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, s0 + 0.47); }
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 1.5);
  },
  rumble(t) {   /* round 37: the ground as it rises: deep noise and a slow low tone */
    const s = src(t, 1.5), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "lowpass"; f.frequency.value = 140; env(g, t, 0.25, 0.9, 1.2); s.connect(f); f.connect(g); g.connect(out);
    const o = ctx.createOscillator(), h = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(38, t); o.frequency.linearRampToValueAtTime(52, t + 1.3); env(h, t, 0.3, 0.5, 1.1); o.connect(h); h.connect(out); o.start(t); o.stop(t + 1.5);
  },
  slam(t) {   /* round 37: its name slammed in: a hit and a ringing, metal-like */
    SFX.thud(t); [220, 331, 467].forEach((hz, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = hz; env(g, t, 0.005, 0.12 / (i + 1), 1.4); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.6); });
  },
  roar(t) {   /* the eye snaps open: three rough low saws, bent down, through a growl (fast tremolo) and a little distortion, with breath on top */
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), ws = ctx.createWaveShaper(), trem = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    const cur = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cur[i] = Math.tanh(x * 3); } ws.curve = cur;
    f.type = "lowpass"; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(380, t + 1.6);
    lfo.frequency.value = 13; lg.gain.value = 0.35; trem.gain.value = 0.65; lfo.connect(lg); lg.connect(trem.gain); lfo.start(t); lfo.stop(t + 1.9);
    [52, 55.5, 78].forEach((hz) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(hz * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.25); o.frequency.exponentialRampToValueAtTime(hz * 0.8, t + 1.7); o.connect(ws); o.start(t); o.stop(t + 1.9); });
    ws.connect(f); f.connect(trem); trem.connect(g); g.connect(out); env(g, t, 0.06, 0.5, 1.6);
    const s = src(t, 1.6), bf = ctx.createBiquadFilter(), bg = ctx.createGain(); bf.type = "bandpass"; bf.frequency.value = 520; bf.Q.value = 0.8; env(bg, t, 0.08, 0.25, 1.3); s.connect(bf); bf.connect(bg); bg.connect(out);
  }
};
const crackle = () => {   /* the fire: a soft roar of filtered noise and random cracks */
  if (!fireOn || !ctx) return; const t = ctx.currentTime;
  if (Math.random() < 0.7) { const s = src(t, 0.04), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = "highpass"; f.frequency.value = 1800 + Math.random() * 2400; env(g, t, 0.002, 0.04 + Math.random() * 0.1, 0.02 + Math.random() * 0.04); s.connect(f); f.connect(g); g.connect(out); }
  crackT = setTimeout(crackle, 40 + Math.random() * 160);
};
const play = (name) => {
  if (!on || !SFX[name] || !boot()) return; note(name);
  try { SFX[name](ctx.currentTime + 0.01); } catch (e) {}
};
const fire = (level) => {
  if (!on || !boot()) { if (fireG) fireG.gain.value = 0; fireOn = false; return; }
  if (!fireG) { fireG = ctx.createGain(); fireG.gain.value = 0; const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 700; f.Q.value = 0.6; s.connect(f); f.connect(fireG); fireG.connect(out); s.start(); }
  const lv = Math.max(0, Math.min(1, level)); fireG.gain.setTargetAtTime(lv * 0.16, ctx.currentTime, 0.15);
  if (lv > 0.01 && !fireOn) { fireOn = true; note("fire"); clearTimeout(crackT); crackle(); } else if (lv <= 0.01 && fireOn) { fireOn = false; clearTimeout(crackT); }
};
const set = (v) => {
  on = !!v; try { localStorage.setItem("nk:snd", on ? "1" : "0"); } catch (e) {}
  if (on) boot(); else { fire(0); if (ctx) ctx.suspend().catch(() => {}); }
  NK.sfx.on = on; document.querySelectorAll('[data-act="sound"]').forEach((b) => b.setAttribute("aria-pressed", on ? "true" : "false"));
};
NK.sfx = { on, log, set, toggle: () => set(!on), play, fire };
const init = () => {
  document.querySelectorAll('[data-act="sound"]').forEach((b) => b.setAttribute("aria-pressed", on ? "true" : "false"));
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest('[data-act="sound"]'); if (b) set(!on); });
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
