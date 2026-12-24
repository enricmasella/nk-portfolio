/* The sounds of the drum kit and the piano (js/band.js), worked out sample by sample, no recordings. One file for two places: in the page it leaves NK.bandSound = { SR, MAKE },
   and as a worker it gets a list of names and answers with [name, samples], one at a time. */
(() => {
"use strict";
const SR = 48000, TAU = Math.PI * 2;   /* (what most devices play at: any other rate is stretched on the way out, and the cymbals lose their edge) */
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };   /* (as in js/core.js, which a worker does not have) */
const buf = (sec) => new Float32Array(Math.floor(SR * sec));
/* a decaying sine added to o: frequency from f0 to f1 (it bends within `bend` seconds), dec: seconds to fall to a third */
const tone = (o, f0, f1, bend, dec, g, at = 0) => { let p = 0; const s = Math.floor(at * SR); for (let i = s; i < o.length; i++) { const t = (i - s) / SR; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t / bend))) / SR; o[i] += Math.sin(p) * g * Math.exp(-t / dec); } };
/* noise through a band (a state-variable filter): lo keeps what is under f, hi what is over it, bp what is round it */
const noise = (o, kind, f, q, dec, g, att = 0.0005) => { let l = 0, b = 0; const k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6.5) / SR); for (let i = 0; i < o.length; i++) { const t = i / SR, n = Math.random() * 2 - 1; let h; h = n - l - b / q; b += k * h; l += k * b; o[i] += (kind === "lo" ? l : kind === "hi" ? h : b) * g * Math.exp(-t / dec) * Math.min(1, t / att); } };
/* the ring of a cymbal: many partials that belong to no note, the high ones gone first */
const metal = (o, base, n, dec, g, seed) => { for (let k = 0; k < n; k++) { const f = base * (1 + k * 0.37 + hash(k, seed) * 0.9); if (f > 15000) break; const a = TAU * hash(seed, k), w = (TAU * f) / SR, c = 2 * Math.cos(w), d = dec * (0.35 + 0.65 / (1 + (f / 5200) ** 2)); let s1 = Math.sin(a - w), s2 = Math.sin(a - 2 * w); const am = (g / Math.sqrt(n)) * (0.5 + hash(k + 9, seed)); for (let i = 0; i < o.length; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; o[i] += s * am * Math.exp(-i / SR / d); } } };
/* the finish: bent (drive; 0 leaves the wave as it is), brought to its peak, and let down slowly over its last third, so a sound never stops short */
const done = (o, peak, drive = 1) => { let m = 1e-6; const n = o.length, f = n * 0.35; for (let i = 0; i < n; i++) { if (drive) o[i] = Math.tanh(o[i] * drive); if (i > n - f) o[i] *= 0.5 - 0.5 * Math.cos((Math.PI * (n - i)) / f); m = Math.max(m, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] *= peak / m; return o; };
const tom = (f) => () => { const o = buf(0.9); tone(o, f * 1.7, f, 0.05, 0.26, 1); tone(o, f * 2.6, f * 1.59, 0.04, 0.12, 0.35); noise(o, "lo", 900, 0.8, 0.03, 0.6); return done(o, 0.8, 1.2); };
const DRUM = {
  kick: () => { const o = buf(0.6); tone(o, 170, 48, 0.035, 0.19, 1); tone(o, 1400, 300, 0.004, 0.006, 0.4); noise(o, "lo", 1800, 0.8, 0.008, 0.5); return done(o, 0.95, 1.7); },
  snare: () => { const o = buf(0.45); tone(o, 260, 186, 0.02, 0.08, 0.7); tone(o, 420, 331, 0.02, 0.05, 0.4); noise(o, "hi", 1500, 0.9, 0.1, 0.5); noise(o, "bp", 4200, 1.2, 0.07, 0.4); return done(o, 0.8, 1.3); },
  hat: () => { const o = buf(0.16); metal(o, 3300, 18, 0.05, 0.6, 3); noise(o, "hi", 6500, 0.8, 0.028, 0.6); return done(o, 0.42); },
  open: () => { const o = buf(1.1); metal(o, 3300, 18, 0.42, 0.6, 3); noise(o, "hi", 6500, 0.8, 0.26, 0.45); return done(o, 0.42); },
  tom1: tom(165), tom2: tom(124), floor: tom(82),
  crash: () => { const o = buf(2.6); metal(o, 620, 34, 1.0, 0.6, 7); noise(o, "hi", 4200, 0.8, 0.6, 0.5, 0.002); return done(o, 0.5); },
  ride: () => { const o = buf(2.2); metal(o, 820, 26, 0.95, 0.35, 11); tone(o, 3150, 3150, 1, 0.12, 0.35); tone(o, 4730, 4730, 1, 0.07, 0.25); noise(o, "hi", 7000, 0.8, 0.02, 0.4); return done(o, 0.42); }
};
/* a piano string: its partials a little sharper the higher they are, two strings slightly apart, the high ones gone first, and the knock of the hammer */
const string = (m) => () => {
  const f = 440 * Math.pow(2, (m - 69) / 12), o = buf(3.2), inh = 0.00038;
  for (let n = 1; n <= 11; n++) { const fn = f * n * Math.sqrt(1 + inh * n * n); if (fn > 12000) break; const am = (Math.pow(n, -1.15) * Math.exp(-n * 0.1) * (0.35 + 0.65 * Math.abs(Math.sin(Math.PI * n * 0.122)))), d = (2.1 * Math.pow(262 / f, 0.5)) / (1 + 0.42 * (n - 1));
    for (const [dt, g] of [[-0.00035, 0.55], [0.0004, 0.45]]) { const w = (TAU * fn * (1 + dt)) / SR, c = 2 * Math.cos(w); let s1 = 0, s2 = -Math.sin(w); const e1 = Math.exp(-1 / (SR * d * 0.3)), e2 = Math.exp(-1 / (SR * d)); let a = 0.6, b = 0.4; for (let i = 0; i < o.length; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; a *= e1; b *= e2; o[i] += s * am * g * (a + b) * Math.min(1, i / 90); } } }
  noise(o, "lo", 1500, 0.8, 0.012, 0.12); return done(o, 0.41, 0);   /* (not bent: its partials would grate on each other) */
};
const MAKE = Object.assign({}, DRUM); for (let m = 60; m <= 76; m++) MAKE["n" + m] = string(m);   /* (the piano: from C4 to E5, named by their MIDI number) */
if (typeof window !== "undefined") window.NK.bandSound = { SR, MAKE };
else self.onmessage = (e) => { for (const k of e.data) { const d = MAKE[k](); self.postMessage([k, d], [d.buffer]); } };
})();
