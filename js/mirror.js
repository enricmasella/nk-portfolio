/* The mirror (NK, 2026-12-23: "el 3 mola"): on the hero, whoever is looking can put their own face where NK's portrait is. Their camera, drawn live in the same
   characters, the same light and the same place (js/flight.js draws it: drawHero).
   Only if they press the button and their browser lets it. Every picture is turned into characters here, in the page: nothing is recorded, kept or sent anywhere.
   The camera goes off with the button, with Escape, when you leave the hero and when the tab is hidden.
   The face is looked for on this device too, so the eyes land where NK's are: "pico", by Nenad Markus (MIT, assets/face/LICENSE.txt), fetched only when the camera is asked for. */
(() => {
"use strict";
const NK = window.NK, B = NK.B, I = NK.I, { clamp, lerp, smooth, hash } = NK, root = document.documentElement;
const M = (NK.mirror = { on: false, k: 0, dir: 0, toggle: () => {}, stop: () => {}, step: () => {}, cells: () => null });
if (NK.FLAT || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;   /* (no camera to ask for, or a page that does not move: NK's portrait stays alone) */

/* ───────── the button: by the portrait, or over it on a phone (only the words: a click on the portrait never asks for the camera) ───────── */
const el = document.createElement("div"); el.className = "mir"; el.hidden = true;
el.innerHTML = '<button type="button" class="mir__b" aria-pressed="false" aria-describedby="mir-s"><span class="mir__t"><i aria-hidden="true">[</i><span data-t></span><i aria-hidden="true">]</i></span></button><p class="mir__s" id="mir-s" role="status"></p>';
document.body.insertBefore(el, NK.$("#hint"));
const btn = NK.$(".mir__b", el), label = NK.$("[data-t]", el), sub = NK.$(".mir__s", el);
let state = "off", said = "";
const write = () => { const lit = state === "ask" || state === "on"; el.dataset.state = state; btn.setAttribute("aria-pressed", lit); label.textContent = I.t(lit ? "mirror.off" : "mirror.on"); const s = I.t("mirror.s." + state); if (s !== said) sub.textContent = said = s; };
const set = (s) => { if (s !== state) { state = s; write(); } };
write(); I.onLang(write);
let box = "";
const place = (show) => {
  if (el.hidden === show) el.hidden = !show; if (!show) return;
  const h = B.heroBox, k = h.cx + "|" + h.y + "|" + h.S; if (k === box) return; box = k;
  el.style.setProperty("--x", h.cx + "px"); el.style.setProperty("--y", h.y + "px"); el.style.setProperty("--s", h.S + "px");
};

/* ───────── the camera ───────── */
const video = document.createElement("video"); video.muted = true; video.playsInline = true; video.setAttribute("playsinline", ""); video.className = "mir__v"; video.setAttribute("aria-hidden", "true"); document.body.appendChild(video);
let stream = null, turn = 0, fresh = false, seenT = -1;   /* turn: which press this is (an answer that comes after you changed your mind closes the camera again) */
const close = (s) => { if (s) for (const t of s.getTracks()) { t.onended = null; t.stop(); } };
const start = async () => {
  const me = ++turn; set("ask"); finder(); let s = null;
  try {
    s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    if (me !== turn) { close(s); return; }
    stream = s; s.getVideoTracks()[0].onended = () => { if (me === turn) M.stop(); }; video.srcObject = s; await video.play();
    if (me !== turn) return;
    seenT = -1; fresh = true; F2.x = F2.to = F2.may = null; F2.seen = performance.now(); F2.t = 0; hist.lo = -1; M.on = true; set("on");
  } catch (e) {
    if (me !== turn) return; const n = (e && e.name) || ""; M.stop();
    set(n === "NotAllowedError" || n === "SecurityError" ? "no" : n === "NotFoundError" || n === "OverconstrainedError" ? "none" : "busy");
  }
};
M.stop = () => { turn++; close(stream); stream = null; video.srcObject = null; M.on = false; if (state === "ask" || state === "on" || state === "lost") set("off"); };
M.toggle = () => { if (state === "ask" || state === "on" || state === "lost") M.stop(); else if (!el.hidden) start(); };
btn.addEventListener("click", M.toggle);
addEventListener("keydown", (e) => { if (e.key === "Escape" && (M.on || state === "ask") && !root.classList.contains("term-on")) M.stop(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && M.on) M.stop(); });   /* (not while it asks: some browsers hide the page behind their question) */
addEventListener("pagehide", M.stop);

/* ───────── where the face is: the detector "pico" (a cascade of small trees that compare pairs of pixels), over a small grey picture, ten times a second ───────── */
let cas = null, asked = false;
const finder = () => {
  if (asked) return; asked = true;
  fetch("assets/face/facefinder.bin").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((buf) => {
    const V = new DataView(buf), depth = V.getInt32(8, true), n = V.getInt32(12, true), leaves = 1 << depth, codes = new Int8Array(n * leaves * 4), preds = new Float32Array(n * leaves), cut = new Float32Array(n);
    for (let t = 0, p = 16; t < n; t++) {
      codes.set(new Int8Array(buf, p, 4 * leaves - 4), t * leaves * 4 + 4); p += 4 * leaves - 4;
      for (let i = 0; i < leaves; i++, p += 4) preds[t * leaves + i] = V.getFloat32(p, true);
      cut[t] = V.getFloat32(p, true); p += 4;
    }
    cas = { depth, n, leaves, codes, preds, cut };
  }).catch(() => { asked = false; });   /* (without it the middle of the picture is used) */
};
const score = (r, c, s, px, w) => {   /* how much the square of side s round (r, c) looks like a face; under 0, it does not */
  const { depth, n, leaves, codes, preds, cut } = cas; r *= 256; c *= 256; let o = 0;
  for (let t = 0; t < n; t++) {
    let i = 1; const b = t * leaves;
    for (let d = 0; d < depth; d++) { const q = (b + i) * 4; i = 2 * i + (px[((r + codes[q] * s) >> 8) * w + ((c + codes[q + 1] * s) >> 8)] <= px[((r + codes[q + 2] * s) >> 8) * w + ((c + codes[q + 3] * s) >> 8)] ? 1 : 0); }
    o += preds[b + i - leaves]; if (o <= cut[t]) return -1;
  }
  return o - cut[n - 1];
};
const SM = document.createElement("canvas"), sx = SM.getContext("2d", { willReadFrequently: true }), SW = 160; let grey = new Uint8Array(0);
const look = (vw, vh) => {   /* the clearest face, as [x, y, side] in pixels of the camera; null when there is none */
  const w = SW, h = Math.max(1, Math.round(SW * vh / vw)); if (SM.width !== w || SM.height !== h) { SM.width = w; SM.height = h; grey = new Uint8Array(w * h); }
  sx.drawImage(video, 0, 0, w, h); const D = sx.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) grey[i] = (D[i * 4] * 77 + D[i * 4 + 1] * 150 + D[i * 4 + 2] * 29) >> 8;
  const all = [], m = Math.min(w, h);
  for (let s = Math.round(m * 0.2); s <= m * 0.98; s = Math.ceil(s * 1.12)) { const st = Math.max(2, (s * 0.09) | 0), o = (s >> 1) + 1; for (let r = o; r <= h - o; r += st) for (let c = o; c <= w - o; c += st) { const q = score(r, c, s, grey, w); if (q > 0) all.push([c, r, s, q]); } }
  if (!all.length) return null;
  /* the squares that agree with the best one, added up: the group with the most behind it is the face */
  let best = null; all.sort((a, b) => b[3] - a[3]);
  for (const a of all.slice(0, 12)) { let x = 0, y = 0, s = 0, q = 0; for (const b of all) if (Math.abs(a[0] - b[0]) < a[2] * 0.3 && Math.abs(a[1] - b[1]) < a[2] * 0.3 && b[2] < a[2] * 1.5 && a[2] < b[2] * 1.5) { x += b[0] * b[3]; y += b[1] * b[3]; s += b[2] * b[3]; q += b[3]; } if (!best || q > best[3]) best = [x / q, y / q, s / q, q]; }
  if (best[3] < 12) return null; const u = vw / w; return [best[0] * u, best[1] * u, best[2] * u];
};

/* ───────── its cells: the same grid as NK's portrait (faceGeo, js/flight.js), a head and its shoulders that come apart towards the edges ───────── */
const EYE = 0.347, WIDE = 2.3;   /* where NK's eyes are; how many faces wide the picture is, so that both heads are the same size */
const CV = document.createElement("canvas"), cx = CV.getContext("2d", { willReadFrequently: true });
const F2 = { x: null, y: 0, s: 0, t: 0, to: null, may: null, at: 0, seen: 0 }, hist = { lo: -1, hi: 0, g: 1 };   /* the frame that follows the face; the light of the picture, evened out in time */
let G = null, L = null, sum = null;
const geo = (S, A) => {
  const key = S + "|" + A.cw + "|" + A.ch; if (G && G.key === key) return G;
  const ch = A.ch * 0.88, cols = Math.ceil(S / A.cw), rows = Math.ceil(S / ch), P = [], at = [], dim = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const u = (q + 0.5) / cols, t = (r + 0.5) / rows, h = hash(q, r, 21), ex = (u - 0.5) / 0.29, ey = (t - 0.33) / 0.31, e = ex * ex + ey * ey;
    const head = Math.hypot((u - 0.5) / 0.3, (t - 0.35) / 0.35), body = t < 0.56 ? 9 : Math.abs(u - 0.5) / (0.2 + 0.28 * smooth(0.56, 0.74, t)), m = Math.min(head, body), low = smooth(0.66, 0.94, t);
    if (h < Math.max(low, smooth(0.78, 1.12, m))) continue;
    P.push((q + 0.5) * A.cw, (r + 0.5) * ch, 0, e < 1 ? Math.sqrt(1 - e) : 0, e < 1 ? ex : clamp((u - 0.5) * 1.6, -0.8, 0.8), e < 1 ? ey * 0.8 : -0.25, h, t);
    at.push(r * cols + q); dim.push((1 - 0.75 * low) * (1 - 0.8 * smooth(0.66, 1.1, m)));   /* (the room behind goes dark) */
  }
  CV.width = cols; CV.height = rows; L = new Float32Array(cols * rows); sum = new Float32Array((cols + 1) * (rows + 1));
  return (G = { key, S, cols, rows, v: 0, P: Float32Array.from(P), at: Int32Array.from(at), dim: Float32Array.from(dim), core: [Math.floor(cols * 0.36), Math.ceil(cols * 0.64), Math.floor(rows * 0.16), Math.ceil(rows * 0.56)] });
};
const HI = new Uint32Array(256);
const read = (g) => {   /* one picture of the camera, into light */
  const vw = video.videoWidth, vh = video.videoHeight, now = performance.now(), dt = Math.min(0.2, (now - (F2.t || now)) / 1000); F2.t = now; if (!vw || !vh) return false;
  if (cas && now - F2.at > 100) { F2.at = now; const f = look(vw, vh); const near = (p) => p && Math.hypot(p[0] - f[0], p[1] - f[1]) < f[2] * 0.6 && Math.abs(p[2] / f[2] - 1) < 0.4;
    if (f) { if (!F2.to || near(F2.to) || near(F2.may)) { F2.to = f; F2.seen = now; } F2.may = f; } }   /* (a face that turns up somewhere else has to be there twice: once can be a mistake) */
  const lost = now - F2.seen > 2500, s0 = Math.min(vw, vh) * 0.42, to = !lost && F2.to ? F2.to : [vw / 2, vh * 0.47, s0], side = to[2] * WIDE, tx = to[0], ty = to[1] - to[2] * 0.12 + side * (0.5 - EYE);
  if (F2.x === null) { F2.x = tx; F2.y = ty; F2.s = side; } else { const d = Math.hypot(tx - F2.x, ty - F2.y) / side, k = 1 - Math.exp(-dt * (4 + 70 * d)); F2.x += (tx - F2.x) * k; F2.y += (ty - F2.y) * k; F2.s += (side - F2.s) * k; }   /* (still when you are still, quick when you move) */
  if (cas) set(lost ? "lost" : "on");
  const { cols, rows } = g, n = cols * rows, s = F2.s, X = F2.x - s / 2, Y = F2.y - s / 2;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = "#000"; cx.fillRect(0, 0, cols, rows); cx.imageSmoothingQuality = "high";
  cx.setTransform(-cols / s, 0, 0, rows / s, cols + X * cols / s, -Y * rows / s); cx.drawImage(video, 0, 0, vw, vh);   /* (turned round, as a mirror does) */
  const D = cx.getImageData(0, 0, cols, rows).data, [c0, c1, r0, r1] = g.core; HI.fill(0); let m = 0;
  for (let i = 0; i < n; i++) sum[i] = (D[i * 4] * 77 + D[i * 4 + 1] * 150 + D[i * 4 + 2] * 29) / 256;
  const lm = fresh ? 1 : 1 - Math.exp(-dt * 25); for (let i = 0; i < n; i++) L[i] += (sum[i] - L[i]) * lm;   /* (a little of the picture before stays: it quietens the grain of a dark room) */
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) { HI[L[r * cols + c] | 0]++; m++; }
  const pct = (p) => { let a = 0; for (let i = 0; i < 256; i++) { a += HI[i]; if (a >= m * p) return i; } return 255; }, lo = pct(0.02), hi = Math.max(pct(0.97), lo + 45), mid = clamp((pct(0.5) - lo) / (hi - lo), 0.12, 0.88), ga = clamp(Math.log(0.52) / Math.log(mid), 0.55, 1.7), hk = hist.lo < 0 ? 1 : 1 - Math.exp(-dt * 3);
  hist.lo = lerp(Math.max(hist.lo, 0), lo, hk); hist.hi = lerp(hist.hi, hi, hk); hist.g = lerp(hist.g, ga, hk); fresh = false;
  /* the light around each cell (a running sum), to bring out what stands out from it: eyes, mouth, hair */
  const W = cols + 1; sum.fill(0, 0, W); for (let r = 0; r < rows; r++) { let a = 0; sum[(r + 1) * W] = 0; for (let c = 0; c < cols; c++) { a += L[r * cols + c]; sum[(r + 1) * W + c + 1] = sum[r * W + c + 1] + a; } }
  const { P, at, dim } = g, R = Math.max(2, Math.round(cols / 22)), Rr = Math.max(2, Math.round(rows / 22)), sp = hist.hi - hist.lo;
  for (let j = 0; j < at.length; j++) {
    const i = at[j], r = (i / cols) | 0, c = i - r * cols, a = Math.max(0, c - R), b = Math.min(cols, c + R + 1), d = Math.max(0, r - Rr), f = Math.min(rows, r + Rr + 1), mean = (sum[f * W + b] - sum[d * W + b] - sum[f * W + a] + sum[d * W + a]) / ((b - a) * (f - d));
    P[j * 8 + 2] = clamp(Math.pow(clamp((L[i] - hist.lo) / sp), hist.g) + 0.9 * (L[i] - mean) / sp) * dim[j];
  }
  g.v++; return true;
};
/* the cells as they are now (flight.js draws them); null until there is something to see. When the camera goes off the last picture stays, only to come apart */
M.cells = (S, A) => {
  const g = geo(S, A); if (!M.on) return g.v ? g : null;
  if (video.readyState >= 2 && video.currentTime !== seenT && (NK.quality.tier < 2 || NK.turn(2, 1))) { seenT = video.currentTime; read(g); }
  return g.v ? g : null;
};
/* the change of one face for the other: k goes from 0 (NK) to 1 (you), and turns round only at its ends */
M.step = (dt, ready) => {
  if (M.k === 0) M.dir = M.on && ready ? 1 : 0; else if (M.k === 1) M.dir = M.on ? 0 : -1;
  if (M.dir) M.k = clamp(M.k + M.dir * dt / 1.6);
};
NK.onFrame(() => {
  const land = NK.stage && NK.stage.name === "landing" && !B.fly, here = !!(land && B.heroBox && NK.scroll.p < 0.04);
  place(here && NK.started);
  if ((M.on || state === "ask") && !(land && NK.scroll.p < 0.3)) M.stop();
  if (!M.on && M.k && !(land && NK.scroll.p < 0.3)) { M.k = M.dir = 0; if (G) { G.v = 0; G.P.fill(0); } }
  if (!M.on && M.k === 0 && G && G.v) { G = null; if (cx) cx.clearRect(0, 0, CV.width, CV.height); sx.clearRect(0, 0, SM.width, SM.height); grey.fill(0); }   /* (gone: no picture of you stays, not even in here) */
});
})();
