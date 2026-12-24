/* The drum kit and the piano of "about" (its place on the page: js/play.js). They play with the keyboard (by where the keys are, not by their letter), the mouse or
   the fingers, several at once.
   Drawing: each piece is a solid traced once, in characters, into its own small picture (white, and red for when it sounds), so a frame only puts together a few pictures.
   Which piece is under the pointer comes from the same trace (IDS). Sound: every hit is worked out here, sample by sample, the first time it is needed (no files). */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, { clamp, reduced } = NK;
const root = document.querySelector("[data-band]"); if (!root) return;
const box = root.querySelector("[data-stage]"), TAU = Math.PI * 2;

/* ───────── sound ───────── */
const SR = 44100;
const buf = (sec) => new Float32Array(Math.floor(SR * sec));
/* a decaying sine added to o: frequency from f0 to f1 (it bends within `bend` seconds), dec: seconds to fall to a third */
const tone = (o, f0, f1, bend, dec, g, at = 0) => { let p = 0; const s = Math.floor(at * SR); for (let i = s; i < o.length; i++) { const t = (i - s) / SR; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t / bend))) / SR; o[i] += Math.sin(p) * g * Math.exp(-t / dec); } };
/* noise through a band (a state-variable filter): lo keeps what is under f, hi what is over it, bp what is round it */
const noise = (o, kind, f, q, dec, g, att = 0.0005) => { let l = 0, b = 0; const k = 2 * Math.sin(Math.PI * Math.min(f, SR / 6.5) / SR); for (let i = 0; i < o.length; i++) { const t = i / SR, n = Math.random() * 2 - 1; let h; h = n - l - b / q; b += k * h; l += k * b; o[i] += (kind === "lo" ? l : kind === "hi" ? h : b) * g * Math.exp(-t / dec) * Math.min(1, t / att); } };
/* the ring of a cymbal: many partials that belong to no note, the high ones gone first */
const metal = (o, base, n, dec, g, seed) => { for (let k = 0; k < n; k++) { const f = base * (1 + k * 0.37 + NK.hash(k, seed) * 0.9); if (f > 15000) break; const a = TAU * NK.hash(seed, k), w = (TAU * f) / SR, c = 2 * Math.cos(w), d = dec * (0.35 + 0.65 / (1 + (f / 5200) ** 2)); let s1 = Math.sin(a - w), s2 = Math.sin(a - 2 * w); const am = (g / Math.sqrt(n)) * (0.5 + NK.hash(k + 9, seed)); for (let i = 0; i < o.length; i++) { const s = c * s1 - s2; s2 = s1; s1 = s; o[i] += s * am * Math.exp(-i / SR / d); } } };
const done = (o, peak, drive = 1) => { let m = 1e-6; for (let i = 0; i < o.length; i++) { o[i] = Math.tanh(o[i] * drive); m = Math.max(m, Math.abs(o[i])); } const n = o.length, f = Math.min(n, SR * 0.03) | 0; for (let i = 0; i < n; i++) o[i] *= (peak / m) * (i > n - f ? (n - i) / f : 1); return o; };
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
  noise(o, "lo", 1500, 0.8, 0.012, 0.12); return done(o, 0.55);
};
let ctx = null, out = null; const PCM = {}, BUF = {}, MAKE = Object.assign({}, DRUM);
const pcm = (k) => PCM[k] || (PCM[k] = MAKE[k]());
const audio = () => {
  if (ctx) { if (ctx.state !== "running") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}   /* (an iPhone with its switch on silent still plays: the visitor asked for it) */
  try { ctx = new AC({ latencyHint: "interactive" }); } catch (e) { return null; }
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; out = ctx.createGain(); out.gain.value = 0.8; out.connect(comp); comp.connect(ctx.destination);
  const len = Math.floor(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { l += (Math.random() * 2 - 1 - l) * 0.35; d[i] = l * Math.pow(1 - i / len, 3.2); } }
  const room = ctx.createConvolver(), wet = ctx.createGain(); room.buffer = ir; wet.gain.value = 0.16; out.connect(room); room.connect(wet); wet.connect(comp);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { let_all(); ctx.suspend().catch(() => {}); } });
  return ctx;
};
let hatV = null;
const sound = (k, vol = 1, pan = 0) => {
  if (!audio()) return null; if (NK.sfx) NK.sfx.quiet(); const d = pcm(k); if (!BUF[k]) { BUF[k] = ctx.createBuffer(1, d.length, SR); BUF[k].getChannelData(0).set(d); }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = BUF[k]; g.gain.value = vol * (0.92 + Math.random() * 0.08); s.connect(g);
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
  s.start(); const v = { s, g, stop: (t) => { try { g.gain.setTargetAtTime(0, ctx.currentTime, t); s.stop(ctx.currentTime + t * 7); } catch (e) {} } };
  if (k === "hat" || k === "open") { if (hatV) hatV.stop(0.012); hatV = v; }   /* (the two cymbals of the hi-hat close on each other) */
  return v;
};

/* ───────── the solids: rays against cylinders, cones and boxes. x to the right, y up, z towards you; the view looks down at an angle, without perspective ───────── */
const cyl = (x, y, z, r, h, o = {}) => Object.assign({ t: "c", x, y, z, r, h, ax: 0, ay: 1, az: 0 }, o);   /* (centre of its foot, radius, height, axis) */
const box3 = (x0, y0, z0, x1, y1, z1, o = {}) => Object.assign({ t: "b", x0, y0, z0, x1, y1, z1 }, o);
const lean = (x, z) => { const l = Math.hypot(x, 1, z); return { ax: x / l, ay: 1 / l, az: z / l }; };
const hit = (p, ox, oy, oz, dx, dy, dz) => {
  if (p.t === "b") {
    let t0 = -1e9, t1 = 1e9, n = 0; for (const [o, d, a, b, k] of [[ox, dx, p.x0, p.x1, 1], [oy, dy, p.y0, p.y1, 2], [oz, dz, p.z0, p.z1, 3]]) { if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let u = (a - o) / d, v = (b - o) / d; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; n = k; } t1 = Math.min(t1, v); }
    if (t0 > t1) return null; const X = ox + dx * t0, Z = oz + dz * t0; return { t: t0, nx: n === 1 ? -Math.sign(dx) : 0, ny: n === 2 ? 1 : 0, nz: n === 3 ? 1 : 0, u: (X - p.x0) / (p.x1 - p.x0), v: (Z - p.z0) / (p.z1 - p.z0), top: n === 2 };
  }
  /* a cylinder on any axis: r is measured across it, s along it */
  const rx = ox - p.x, ry = oy - p.y, rz = oz - p.z, da = dx * p.ax + dy * p.ay + dz * p.az, ra = rx * p.ax + ry * p.ay + rz * p.az;
  let best = null;
  const ex = dx - da * p.ax, ey = dy - da * p.ay, ez = dz - da * p.az, fx = rx - ra * p.ax, fy = ry - ra * p.ay, fz = rz - ra * p.az, a = ex * ex + ey * ey + ez * ez, b = ex * fx + ey * fy + ez * fz, c = fx * fx + fy * fy + fz * fz - p.r * p.r, D = b * b - a * c;
  if (a > 1e-9 && D > 0) { const t = (-b - Math.sqrt(D)) / a, s = ra + da * t; if (s >= 0 && s <= p.h) best = { t, nx: (fx + ex * t) / p.r, ny: (fy + ey * t) / p.r, nz: (fz + ez * t) / p.r, s: s / p.h, q: 1, top: false }; }
  if (Math.abs(da) > 1e-9) for (const [s, sg] of [[p.h, 1], [0, -1]]) { const t = (s - ra) / da; if (best && t >= best.t) continue; const X = fx + ex * t, Y = fy + ey * t, Z = fz + ez * t, q = Math.hypot(X, Y, Z) / p.r; if (q > 1 || sg * da > 0) continue; best = { t, nx: p.ax * sg, ny: p.ay * sg, nz: p.az * sg, s: s ? 1 : 0, q, an: Math.atan2(Z || Y, X), top: true }; }
  return best;
};
const lamp = (h) => { const d = Math.max(0, -0.42 * h.nx + 0.66 * h.ny + 0.62 * h.nz); return 0.1 + 0.8 * d; };
const shell = (h) => { const l = lamp(h); return h.s > 0.9 || h.s < 0.1 ? Math.min(1, l * 1.25 + 0.12) : l * 0.5 + 0.03; };   /* (the hoops shine, the wood is dark) */
const skin = (h) => (h.top ? (h.q > 0.9 ? 1 : h.q > 0.83 ? 0.25 : 0.8 + 0.16 * (1 - h.q)) : shell(h));
const brass = (h) => (h.top ? (h.q < 0.2 ? 0.95 : (0.46 + 0.54 * Math.pow(Math.abs(Math.cos(h.an - 0.9)), 3)) * (0.82 + 0.18 * Math.sin(h.q * 46))) : 0.9);
const steel = (h) => 0.12 + 0.35 * Math.max(0, h.nz * 0.6 - h.nx * 0.5);
const stand = (x, y0, y1, z) => cyl(x, y0, z, 0.9, y1 - y0, { mat: steel });
const cym = (x, y, z, r, l) => { const a = lean(l[0], l[1]); return cyl(x, y, z, r, 0.8, Object.assign({ mat: brass }, a)); };

const drums = () => {
  const P = (id, code, key, solids, o = {}) => Object.assign({ id, code, key, solids }, o), T = lean(0, 0.32), F = lean(-0.06, 0.1), S = lean(0.1, 0.12);
  return { pitch: 0.6, pad: 0.06, pieces: [
    { id: "legs", solids: [stand(60, 8, 85, -26), stand(-55, 8, 99, -30), stand(-70, 4, 65, 6), stand(-34, 6, 38, 26)] },
    P("ride", "KeyR", "R", [cym(60, 86, -24, 27, [-0.12, 0.3])], { cym: 1, pan: 0.45 }),
    P("crash", "KeyQ", "Q", [cym(-55, 100, -28, 24, [0.14, 0.34])], { cym: 1, pan: -0.4 }),
    P("kick", "Space", null, [cyl(0, 27, -36, 27, 40, { ax: 0, ay: 0, az: 1, mat: (h) => (h.top ? (h.q > 0.93 ? 0.95 : h.q > 0.87 ? 0.2 : 0.3 + 0.22 * (1 - h.q) - 0.1 * h.nx) : shell(h)) })], { pan: 0 }),
    P("tom1", "KeyW", "W", [cyl(-17.5, 60, -18, 15.5, 17, Object.assign({ mat: skin }, T))], { pan: -0.15 }),
    P("tom2", "KeyE", "E", [cyl(17.5, 59, -18, 16.5, 18, Object.assign({ mat: skin }, T))], { pan: 0.15 }),
    P("floor", "KeyD", "D", [cyl(51, 14, 18, 22, 34, Object.assign({ mat: skin }, F))], { pan: 0.35 }),
    P("hat", "KeyA", "A", [cym(-70, 66, 6, 18, [0.05, 0.12]), cym(-70, 63.6, 6, 18, [0.05, 0.12])], { cym: 1, pan: -0.45, alt: ["KeyZ", "open"] }),
    P("snare", "KeyS", "S", [cyl(-34, 38, 26, 19.5, 11, Object.assign({ mat: skin }, S))], { pan: -0.1 })
  ] };
};
const WHITE = [["KeyA", 60], ["KeyS", 62], ["KeyD", 64], ["KeyF", 65], ["KeyG", 67], ["KeyH", 69], ["KeyJ", 71], ["KeyK", 72], ["KeyL", 74], ["Semicolon", 76]], BLACK = [["KeyW", 61, 0], ["KeyE", 63, 1], ["KeyT", 66, 3], ["KeyY", 68, 4], ["KeyU", 70, 5], ["KeyO", 73, 7], ["KeyP", 75, 8]];
const keys = () => {
  const W = 17, L = 84, ps = [], n = WHITE.length, x0 = (-n * W) / 2;
  ps.push({ id: "case", solids: [box3(x0 - 5, -12, -20, -x0 + 5, 17, 0, { mat: (h) => (h.top ? 0.22 : 0.1 + 0.08 * h.u) }), box3(x0 - 5, -12, L + 2, -x0 + 5, -3, L + 7, { mat: (h) => (h.top ? 0.26 : 0.1) })] });
  WHITE.forEach(([code, m], i) => ps.push({ id: "n" + m, m, code, solids: [box3(x0 + i * W + 0.7, -8, 0, x0 + (i + 1) * W - 0.7, 0, L, { mat: (h) => (h.top ? 0.84 + 0.15 * h.v : 0.42) })], label: [x0 + (i + 0.5) * W, 0, L - 11] }));
  BLACK.forEach(([code, m, i]) => { const x = x0 + (i + 1) * W; ps.push({ id: "n" + m, m, code, black: 1, solids: [box3(x - 5, 0, 0, x + 5, 9, 52, { mat: (h) => (h.top ? (h.u < 0.12 || h.v > 0.93 ? 0.5 : 0.07) : 0.2) })], label: [x, 9, 43] }); });
  return { pitch: 0.95, pad: 0.03, pieces: ps.map((p) => Object.assign({ key: null, pan: p.m ? (p.m - 68) / 24 : 0 }, p)) };
};

/* ───────── the stage: the pictures of each piece, and what moves ───────── */
const cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.className = "band__cv"; cv.setAttribute("aria-hidden", "true"); box.appendChild(cv);
const M = 90;   /* room round the stage, for the characters that fly */
let W = 0, H = 0, dpr = 1, kit = null, kind = "drums", dirty = true, morph = null; const SETS = {}, GR = [], RINGS = [], held = new Map();
const names = { drums, keys };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr)); const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, x]; };
/* what is lit has some body under its characters, so a white key reads as white and a black one as black */
const body = (x, D, w, h, cw, ch, ink, k) => { for (let i = 0; i < w * h; i++) if (D[i] > 0.3) { x.fillStyle = "rgba(" + ink + "," + (k * D[i] * D[i]).toFixed(2) + ")"; x.fillRect((i % w) * cw, ((i / w) | 0) * ch, cw + 0.2, ch + 0.2); } };
/* (in parts, a yield between them: the whole of it took a tenth of a second on a phone, in the middle of the scroll that brings it) */
const tracing = function* (name) {
  const K = names[name](), cp = Math.cos(K.pitch), sp = Math.sin(K.pitch), A = NK.glyphs(W < 420 ? 4 : 5, false, true), cw = A.cw, ch = A.ch;
  /* how big it can be: the box of all its solids on the screen */
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const see = (x, y, z, r) => { const X = x, Y = y * cp - z * sp; x0 = Math.min(x0, X - r); x1 = Math.max(x1, X + r); y0 = Math.min(y0, Y - r * 0.8); y1 = Math.max(y1, Y + r * 0.8); };
  for (const p of K.pieces) for (const s of p.solids) if (s.t === "b") for (const x of [s.x0, s.x1]) for (const y of [s.y0, s.y1]) for (const z of [s.z0, s.z1]) see(x, y, z, 0); else { see(s.x, s.y, s.z, s.r); see(s.x + s.ax * s.h, s.y + s.ay * s.h, s.z + s.az * s.h, s.r); }
  const k = Math.min(W / (x1 - x0), H / (y1 - y0)), X0 = W / 2 - ((x0 + x1) / 2) * k, Y0 = H / 2 + ((y0 + y1) / 2) * k, cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), ids = new Int8Array(cols * rows).fill(-1), zb = new Float32Array(cols * rows).fill(1e9), cells = [];
  const at = (x, y, z) => [X0 + x * k, Y0 - (y * cp - z * sp) * k];
  for (const [n, p] of K.pieces.entries()) {
    const V = new Float32Array(cols * rows); let c0 = cols, c1 = 0, r0 = rows, r1 = 0;
    for (let r = 0; r < rows; r++) { if (r % 12 === 11) yield; for (let c = 0; c < cols; c++) {
      const X = ((c + 0.5) * cw - X0) / k, Y = (Y0 - (r + 0.5) * ch) / k; let best = null, m = null;
      for (const s of p.solids) { const h = hit(s, X, Y * cp + 400 * sp, -Y * sp + 400 * cp, 0, -sp, -cp); if (h && (!best || h.t < best.t)) { best = h; m = s.mat; } }
      if (!best) continue; const q = r * cols + c; V[q] = clamp(m(best) + (NK.hash(c, r + n * 31) - 0.5) * 0.07, 0.05, 0.99); if (p.code && (best.t < zb[q] || name === "keys")) { zb[q] = best.t; ids[q] = n; }
      c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r);
    } }
    yield;
    const w = c1 - c0 + 1, h = r1 - r0 + 1, D = new Float32Array(w * h), HOT = new Uint8Array(w * h).fill(1), BK = new Uint8Array(w * h);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const v = V[(r + r0) * cols + c + c0]; D[r * w + c] = v; BK[r * w + c] = v ? 1 : 0; }
    p.x = c0 * cw; p.y = r0 * ch; p.w = w * cw; p.h = h * ch;
    const [a, ax] = canvas(p.w + 2, p.h + 2), [b, bx] = canvas(p.w + 2, p.h + 2); body(ax, D, w, h, cw, ch, "255,255,255", 0.5); NK.stamp(ax, A, D, null, w, h, cw, ch, 0.03, BK);
    const L = D.map((v) => (v ? Math.min(0.99, v * 0.7 + 0.4) : 0)); body(bx, L, w, h, cw, ch, "255,26,26", 0.62); NK.stamp(bx, A, L, HOT, w, h, cw, ch, 0.03, BK); p.a = a; p.b = b; p.e = 0; p.wob = 0; p.wv = 0; p.dn = 0; p.held = 0;
    const s = p.solids[0]; p.c = p.label ? at(...p.label) : at(s.x + s.ax * s.h, s.y + s.ay * s.h, s.z + s.az * s.h);
    if (!p.m && s.t === "c") { p.rx = s.r * k; p.ry = s.r * k * Math.abs(s.ay * sp + s.az * cp); }
  }
  for (let q = 0; q < ids.length; q++) if (ids[q] >= 0 && NK.hash(q, 5) < 3200 / ids.length * 1.6) cells.push((q % cols) * cw, ((q / cols) | 0) * ch);
  return Object.assign(K, { ids, cols, rows, cw, ch, cells, k });
};
let job = null;   /* the set being traced: { k, it } */
const trace = (k) => { const it = job && job.k === k ? job.it : tracing(k); let r; do r = it.next(); while (!r.done); job = null; return r.value; };   /* (all of it, now) */
const step = (ms) => { if (!job) return; const t0 = performance.now(), it = job.it; let r; do r = it.next(); while (!r.done && performance.now() - t0 < ms); if (!r.done) return; kit = SETS[job.k] = r.value; job = null; buttons(); dirty = true; };
const LAB = { Space: () => I.t("play.space"), Semicolon: () => "ñ" };
const label = (p) => (p.key || (LAB[p.code] ? LAB[p.code]() : p.code.slice(3))).toLowerCase();
const NOTE = { en: ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], es: ["do", "do#", "re", "re#", "mi", "fa", "fa#", "sol", "sol#", "la", "la#", "si"] };
const nameOf = (p) => (p.m ? (NOTE[I.getLang() === "en" ? "en" : "es"][p.m % 12]) + " " + (Math.floor(p.m / 12) - 1) : I.t("play." + p.id));
/* the letters on the pieces are buttons too: for whoever moves with Tab or listens to the page */
const buttons = () => {
  box.querySelectorAll("button").forEach((b) => b.remove());
  kit.pieces.forEach((p, n) => { if (!p.code) return; const b = document.createElement("button"); b.type = "button"; b.className = "band__k" + (p.m && !p.black ? " is-ivory" : ""); b.dataset.n = n; b.style.left = p.c[0] + "px"; b.style.top = p.c[1] + "px"; b.textContent = NK.touch ? "" : label(p); b.setAttribute("aria-label", nameOf(p)); b.setAttribute("aria-keyshortcuts", p.code === "Space" ? "Space" : label(p)); box.appendChild(b); p.el = b; });
  box.setAttribute("aria-label", I.t("play." + kind));
};
const size = () => {
  const w = box.clientWidth, h = box.clientHeight, d = NK.quality.dpr; if (!w || !h || (w === W && h === H && d === dpr && (SETS[kind] || job))) return;
  if (w !== W || h !== H || d !== dpr) { job = null; for (const k in SETS) delete SETS[k]; W = w; H = h; dpr = d; cv.width = Math.ceil((W + 2 * M) * dpr); cv.height = Math.ceil((H + 2 * M) * dpr); cv.style.width = W + 2 * M + "px"; cv.style.height = H + 2 * M + "px"; cv.style.left = cv.style.top = -M + "px"; }
  kit = SETS[kind] || null; if (kit) { buttons(); dirty = true; } else { let_all(); job = { k: kind, it: tracing(kind) }; }
};

/* ───────── playing ───────── */
const CH = ".:+*=#%&@", STY = ["#fff", "#ff1a1a", "#8f9199"];
const fly = (x, y, n, sp, up, red) => { if (reduced) return; for (let i = 0; i < n && GR.length < 900; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); GR.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - up * (0.4 + Math.random()), l: 0, d: 0.5 + Math.random() * 0.8, k: (Math.random() * CH.length) | 0, s: Math.random() < red ? 1 : Math.random() < 0.6 ? 0 : 2, g: 520 }); } };
const strike = (n, alt, vol = 1) => {
  const p = kit && kit.pieces[n]; if (!p || !p.code || morph) return; const id = alt || p.id;
  let v = null; try { v = sound(id, vol, p.pan); } catch (e) {}
  p.e = 1; dirty = true; api.log.push(id); if (api.log.length > 60) api.log.shift();
  played.add(kind); if (played.size === 2 && NK.secrets) NK.secrets.find("band");
  if (p.cym) p.wv += (alt ? 9 : p.id === "hat" ? 5 : 12) * (Math.random() < 0.5 ? -1 : 1); else p.dn = 1;
  if (p.m) fly(p.c[0], p.c[1] - 14, 10, 60, 170, 0.7);
  else { fly(p.c[0], p.c[1], p.id === "kick" ? 46 : 30, p.id === "kick" ? 230 : 150, p.id === "kick" ? 60 : 190, 0.45); if (!reduced) RINGS.push({ x: p.c[0], y: p.c[1], rx: p.rx, ry: p.ry, l: 0 }); }
  if (!NK.FLAT && !reduced) push += p.m ? 0.05 : p.id === "kick" ? 0.3 : 0.14;   /* (the helix behind turns with each hit) */
  return v;
};
let push = 0; const played = new Set();
const press = (who, n, alt) => { const o = held.get(who); if (o && o.n === n) return; if (o) lift(who); const p = kit && kit.pieces[n]; if (!p || !p.code) { held.set(who, { n: -1 }); return; } const v = strike(n, alt); p.held++; held.set(who, { n, v, p }); };
const lift = (who) => { const o = held.get(who); if (!o) return; held.delete(who); if (o.p) { o.p.held = Math.max(0, o.p.held - 1); if (o.p.m && o.v) o.v.stop(0.09); dirty = true; } };
function let_all() { [...held.keys()].forEach(lift); }

const under = (e) => { const r = cv.getBoundingClientRect(), s = (W + 2 * M) / r.width, x = (e.clientX - r.left) * s - M, y = (e.clientY - r.top) * ((H + 2 * M) / r.height) - M;
  const c = Math.floor(x / kit.cw), q = Math.floor(y / kit.ch); if (c < 0 || q < 0 || c >= kit.cols || q >= kit.rows) return -1; let n = kit.ids[q * kit.cols + c];
  if (n < 0 && kind === "drums") { let bd = 26; kit.pieces.forEach((p, i) => { const d = Math.hypot((x - p.c[0]) / 1.5, y - p.c[1]); if (d < bd) { bd = d; n = i; } }); }   /* (a finger beside a cymbal still hits it) */
  return n; };
box.addEventListener("pointerdown", (e) => { if (!kit || e.button) return; const n = under(e); if (n < 0) return; if (e.pointerType === "mouse") e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch (x) {} press(e.pointerId, n); });
box.addEventListener("pointermove", (e) => { if (!kit) return; if (held.has(e.pointerId)) { if (kind === "keys") { const n = under(e); if (n >= 0) press(e.pointerId, n); } } else if (e.pointerType === "mouse") box.style.cursor = kit.pieces[under(e)] && kit.pieces[under(e)].code ? "pointer" : ""; });
for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) box.addEventListener(k, (e) => lift(e.pointerId));
box.addEventListener("click", (e) => { const b = e.target.closest(".band__k"); if (b && e.detail === 0) { press("tab", +b.dataset.n); setTimeout(() => lift("tab"), 260); } });
box.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener("keydown", (e) => {
  if (!kit || !NK.play.free(e) || !NK.play.at(root)) return; const t = e.target, own = t.closest && t.closest(".band__k");
  if (e.code === "Space" && t.closest && t.closest("a,button")) { if (!own) return; if (e.repeat) e.preventDefault(); return; }
  const n = kit.pieces.findIndex((p) => p.code === e.code || (p.alt && p.alt[0] === e.code)); if (n < 0) return;
  e.preventDefault(); if (e.repeat || e.shiftKey && e.code === "Space") return; const p = kit.pieces[n]; press("k" + e.code, n, p.alt && p.alt[0] === e.code ? p.alt[1] : null);
});
addEventListener("keyup", (e) => lift("k" + e.code)); addEventListener("blur", let_all);

/* from one instrument to the other: what is there comes apart and its characters build the next one */
const pick = (k) => {
  if (k === kind || morph || !names[k]) return; let_all(); const was = kit; kind = k; root.querySelectorAll("[data-inst]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.inst === k)));
  if (!was) { job = null; return; } kit = SETS[k] || (SETS[k] = trace(k)); RINGS.length = 0; warm(); buttons(); dirty = true;
  if (!reduced) { const a = was.cells, b = kit.cells, n = Math.max(a.length, b.length) / 2, q = []; for (let i = 0; i < n; i++) { const u = ((i * 7919) % (a.length / 2)) * 2, v = ((i * 6101) % (b.length / 2)) * 2; q.push([a[u], a[u + 1], b[v], b[v + 1], Math.random() * 0.35, (Math.random() - 0.5) * 220, (Math.random() - 0.7) * 190, (Math.random() * CH.length) | 0, Math.random() < 0.22 ? 1 : 0]); } morph = { q, was, c: 0 }; root.classList.add("is-turning"); }
};
root.querySelector(".band__t").addEventListener("click", (e) => { const b = e.target.closest("[data-inst]"); if (b) pick(b.dataset.inst); });

/* the sounds are worked out ahead, one at a time, when the page has nothing to do */
WHITE.concat(BLACK).forEach(([, m]) => { MAKE["n" + m] = string(m); });
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 60);
let warming = false;
const warm = () => { if (warming) return; const l = (kind === "drums" ? Object.keys(DRUM) : WHITE.concat(BLACK).map((q) => "n" + q[1])).filter((k) => !PCM[k]); if (!l.length) return; warming = true; const go = () => { if (!NK.FLAT && (B.fly || (NK.scroll && Math.abs(NK.scroll.vel) > 20))) { setTimeout(() => idle(go), 300); return; } pcm(l[0]); warming = false; warm(); }; idle(go); };   /* (never in a trip or a scroll: a cymbal takes a tenth of a second on a phone) */

/* ───────── a frame ───────── */
const draw = (dt) => {
  const A = NK.charAtlas(400, 11, CH, STY); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr); let busy = false;
  const put = (K, al) => { for (const p of K.pieces) {
    p.e = p.held && p.m ? 1 : Math.max(0, p.e - dt * (p.cym ? 1.4 : 3.2)); p.dn += ((p.held && p.m ? 1 : 0) - p.dn) * (1 - Math.exp(-dt * 16));
    p.wv += (-p.wob * 260 - p.wv * 2.6) * dt; p.wob += p.wv * dt; if (Math.abs(p.wob) + Math.abs(p.wv) < 0.004) p.wob = p.wv = 0; if (reduced) p.wob = p.dn = 0;
    if (p.e > 0 || p.dn > 0.01 || p.wob) busy = true; g.save(); const y = p.m ? p.dn * 5 : p.dn * 4;
    if (p.cym) { g.translate(p.c[0], p.c[1]); g.rotate(p.wob * 0.16); g.translate(-p.c[0], -p.c[1]); }
    g.globalAlpha = al; g.drawImage(p.a, p.x, p.y + y, p.w + 2, p.h + 2); if (p.e > 0.01) { g.globalAlpha = al * Math.min(1, p.e * 1.3); g.drawImage(p.b, p.x, p.y + y, p.w + 2, p.h + 2); } g.restore(); } };
  if (morph) {
    morph.c = Math.min(1, morph.c + dt / 0.95); const c = morph.c; busy = true;
    if (c < 0.22) put(morph.was, 1 - c / 0.22); if (c > 0.74) put(kit, (c - 0.74) / 0.26);
    g.globalAlpha = c > 0.85 ? (1 - c) / 0.15 : Math.min(1, c / 0.1);
    for (const q of morph.q) { const u = clamp((c - q[4]) / 0.6), e = u * u * (3 - 2 * u), b = Math.sin(Math.PI * e); A.put(g, q[7], q[8] ? 1 : 0, q[0] + (q[2] - q[0]) * e + q[5] * b, q[1] + (q[3] - q[1]) * e + q[6] * b); }
    g.globalAlpha = 1; if (c >= 1) { morph = null; root.classList.remove("is-turning"); }
  } else put(kit, 1);
  for (const o of held.values()) if (o.p && o.p.m && !reduced && Math.random() < dt * 34) GR.push({ x: o.p.c[0] + (Math.random() - 0.5) * 16, y: o.p.c[1] - 24, vx: (Math.random() - 0.5) * 14, vy: -130 - Math.random() * 60, l: 0, d: 0.9 + Math.random() * 0.5, k: (Math.random() * CH.length) | 0, s: Math.random() < 0.75 ? 1 : 0, g: 0 });   /* (a note held down keeps sending its characters up) */
  for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.l += dt / 0.5; if (r.l >= 1) { RINGS.splice(i, 1); continue; } busy = true; const s = 1 + r.l * 0.75, n = 46; g.globalAlpha = (1 - r.l) * 0.9; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; A.put(g, 1 + (k % 3), 1, r.x + Math.cos(a) * r.rx * s, r.y + Math.sin(a) * r.ry * s); } }
  for (let i = GR.length - 1; i >= 0; i--) { const p = GR[i]; p.l += dt / p.d; if (p.l >= 1) { GR[i] = GR[GR.length - 1]; GR.pop(); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.l * p.l; A.put(g, p.k, p.s, p.x, p.y); }
  g.globalAlpha = 1; return busy || GR.length > 0 || held.size > 0;
};
let was = false, chk = 0;
NK.onFrame((t, dt) => {
  if (push > 0.0005) { const d = push * (1 - Math.exp(-dt * 7)); push -= d; B.hph += d; }
  const on = NK.play.at(root) || (!!root.closest(".it") && root.closest(".it").style.visibility !== "hidden" && B.at === "about"); if (!on) { if (was) let_all(); was = false; if (!kit && B.at === "about" && !B.fly) { if (!job && t - chk > 0.4) { chk = t; size(); } if (NK.turn(2, 0)) step(4); } return; }   /* (on the way to it: it is made ready) */
  if (!was || t - chk > 0.6) { chk = t; size(); if (!was) warm(); was = true; } step(6); if (!kit || !dirty) return; dirty = draw(dt);
});
const relabel = () => { if (kit) buttons(); }; I.onLang(relabel);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { for (const k in SETS) delete SETS[k]; W = 0; });
const api = (NK.band = { log: [], strike: (id) => strike(kit.pieces.findIndex((p) => p.id === id)), pick, pcm, get kind() { return kind; }, get kit() { return kit; }, get ctx() { return ctx; } });
})();
