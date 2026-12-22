/* The boss of the chat mode (round 31). NK: "cuando le des al modo chat y le des a continue, la pantalla se atenúa y, como en los videojuegos cuando aparece un
   boss final, el símbolo de arriba a la izquierda usa su fuego para propulsarse hacia arriba, se sale de la pantalla, cae en picado dando una vuelta y se sale
   por abajo, y por último todo empieza a arder en fuego ASCII y popea el cornicello... se le abre un ojo".
   One canvas over the whole page draws the flying symbol, its exhaust, the fire and the big cornicello behind; the eye (eye.js) has its own canvas on top.
   The way in is a timeline of phases: dim, thrust, dive, blaze, pop, wake, then live. A click, Esc, Enter or Space skips it; the second time in a session it
   is the same, faster (round 34); with reduced motion it is a fade. The way out: the eye shuts, the cornicello sinks, the fire falls, the symbol drops back into its corner. */
(() => {
"use strict";
const NK = window.NK; if (!NK || !NK.Eye) return;
const { clamp, lerp, smooth: W, reduced } = NK, Q = NK.quality, root = document.documentElement, $ = NK.$;

const TL = {
  full: [["dim", 0.4], ["warn", 1.5], ["thrust", 0.8], ["dive", 1.1], ["blaze", 0.8], ["pop", 1.4], ["wake", 2.0]],   /* (round 37: a boss scene: bars, a WARNING, the flight, the fire, the rise, the eye and its name) */   /* (round 33: always the whole entrance, the flight included; it rises to the middle, no zoom) */
  still: [["dim", 0.3], ["pop", 0.5], ["wake", 0.4]]
};
TL.again = TL.full.map(([n, l]) => [n, +(l / 1.5).toFixed(3)]);   /* round 34: the second time in a session, the same entrance at 1.5x (it still flies) */
const S = { on: false, phase: "off", tl: TL.full, t0: 0, t: 0, len: 0, leaving: false, l0: 0, fireH: 0, horn: 0, hornY: 0, fly: null, shake: 0, flare: 0, ready: null, gone: null, woke: false, wakeFns: [] };
let flash, el, dim, cv, g, ecv, eye, fireA = null, dots = null, parts = [], zoomE = 1;
let ECY = 0, VW = 0, VH = 0, EW = 0, EX = 0, EY = 0, fcw = 9, fch = 15, fcols = 0, frows = 0;

const FIRE = ["rgba(115,8,8,.55)", "rgba(205,18,18,.75)", "rgba(255,48,28,.86)", "rgba(255,112,96,.92)"];
const rnd = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.65 * vn(x, y) + 0.35 * vn(x * 2.1 + 7.3, y * 2.1 + 3.1);

/* ───────── sizes: the eye in the middle, the cornicello behind it (bigger than the screen), the fire's cells ───────── */
const layout = () => {
  VW = NK.VW; VH = NK.VH; const d = Q.dpr;
  cv.width = Math.round(VW * d); cv.height = Math.round(VH * d); cv.style.width = VW + "px"; cv.style.height = VH + "px";
  /* the scene of the dialogue: a wide screen has the idol whole and large on the left and the words on the right; a phone, the idol on top and the words
     under it; a phone on its side is the wide one, small. It rises in the middle, and once awake it moves aside (S.side, frame) to leave room for the words */
  const d0 = Q.dpr, wide = !NK.tall, ecx = wide ? VW * (NK.short ? 0.25 : 0.27) : VW / 2;
  if (NK.short) { IH = Math.min(VH * 0.86, VW * 0.42); IY = VH - IH - 4; }
  else if (wide) { const top = Math.max(76, VH * 0.1); IH = Math.max(160, Math.min(VH - top - 24, VW * 0.5)); IY = top + (VH - top - 24 - IH) / 2; }
  else { IH = Math.min(VW * 0.92, VH * (VH < 720 ? 0.21 : 0.29)); IY = 100; }
  IX0 = Math.round(ecx - IDOL.eye[0] * IH); IX = IX0; IY = Math.round(IY); OX = Math.round(VW / 2 - ecx); WX = wide ? Math.round(VW * 0.5) : 0;
  ECY = IY + IDOL.eye[1] * IH; EW = Math.round(IDOL.ew * IH);
  iFs = clamp(Math.round((IH / 92 / 0.98) * 2) / 2, 4.5, 7);
  const fsE = clamp(Math.round((EW / 118) * 2) / 2, 4.5, 7.5) + (Q.tier >= 2 ? 1 : 0); eye.size(EW, fsE);
  EX0 = EX = Math.round((ecx - EW / 2) / eye.cw) * eye.cw; EY = Math.round((ECY - eye.eh / 2) / eye.ch) * eye.ch; EX = EX0 = Math.round(EX * d0) / d0; EY = Math.round(EY * d0) / d0;   /* (on whole device pixels: round 34) */
  ecv.style.left = EX + "px"; ecv.style.top = EY + "px";
  root.style.setProperty("--boss-eyeb", Math.round(Math.min(IY + IH - 44, VH - 230)) + "px");   /* (its name slams in here) */
  root.style.setProperty("--boss-low", Math.round(IY + IH * 0.97) + "px"); root.style.setProperty("--boss-cx", Math.round(ecx) + "px");   /* (a phone: the words start here; the life bar goes with the idol) */
  iKey = "";
  fcw = NK.tall ? 8 : 8.5; fch = Math.round(fcw * 1.6); if (Q.tier) { fcw *= 1.3; fch *= 1.3; }
  fcols = Math.ceil(VW / fcw); frows = Math.ceil(VH / fch); fireA = null; dots = null; iA = null;
};
/* ───────── round 38 (NK chose "1. ídolo de piedra ASCII, estilo ASCII denso, con muchas animaciones de entrada, esporádicas y continuas"): the cornicello is a
   stone idol, taken from NK's own picture: assets/boss-idol.webp holds its light (R), the red glow in its cracks (G) and its shape (A), the socket of the eye
   blanked (the eye is ours). It is drawn as dense characters into two pictures, made once per size: the stone, and its cracks alone in red, laid on top
   with "lighter" so they can breathe. While it rises the stone decodes from the bottom up. Then it lives (floats, sways, shimmers, a circle turns behind it,
   stones orbit it) and now and then something happens (a glitch, a surge in its cracks, it crumbles, its circle flares, it blinks). ───────── */
const IDOL = { src: "assets/boss-idol.webp", ok: false, w: 0, h: 0, L: null, G: null, M: null, eye: [0.485, 0.7675], body: 0.4625, bodyX: 0.514, ew: 0.36 };
let IX = 0, IY = 0, IH = 0, iFs = 5.5;
let IX0 = 0, EX0 = 0, OX = 0, WX = 0;   /* where it ends up, how far that is from the middle, and where the words begin (wide screens) */
const overWords = (x) => WX && S.side > 0.4 && x > WX - 20;
const loadIdol = () => {
  if (IDOL.img) return; const im = new Image(); IDOL.img = im; im.decoding = "async";
  im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height; IDOL.L = new Float32Array(n); IDOL.G = new Float32Array(n); IDOL.M = new Float32Array(n);
    for (let i = 0; i < n; i++) { IDOL.L[i] = d[i * 4] / 255; IDOL.G[i] = d[i * 4 + 1] / 255; IDOL.M[i] = d[i * 4 + 3] / 255; }
    IDOL.w = c.width; IDOL.h = c.height; IDOL.ok = true; iKey = ""; };
  im.src = IDOL.src;
};
const samp = (A, u, v) => { const W0 = IDOL.w, H0 = IDOL.h, x = u * W0 - 0.5, y = v * H0 - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const at = (a, b) => (a < 0 || b < 0 || a >= W0 || b >= H0 ? 0 : A[b * W0 + a]);
  return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy; };
let iA = null, iD = null, iHot = null, iB = null, gD = null, gHot = null, icols = 0, irows = 0, iC = null, gC = null, iKey = "", shA = null, dustA = null;
/* the stone and its cracks, as characters; rev < 1 while it decodes: rows above the front are not there yet, rows at the front are scrambled */
const bakeIdol = (rev) => {
  const A0 = NK.glyphs(iFs, true); if (A0 !== iA || !iD) { iA = A0; icols = Math.ceil(IH / iA.cw) + 1; irows = Math.ceil(IH / iA.ch) + 1; const n = icols * irows; iD = new Float32Array(n); iHot = new Float32Array(n); iB = new Uint8Array(n); gD = new Float32Array(n); gHot = new Float32Array(n).fill(1); }
  const cw = iA.cw, ch = iA.ch, front = rev * 1.18, scr = 0.14; let cells = 0, hot = 0, sc = 0;
  for (let r = 0; r < irows; r++) { const v = ((r + 0.5) * ch) / IH, fr = 1 - r / irows;
    for (let c = 0; c < icols; c++) { const u = ((c + 0.5) * cw) / IH, i = r * icols + c, m = samp(IDOL.M, u, v);
      if (m < 0.08 || fr > front) { iD[i] = 0; iHot[i] = 0; gD[i] = 0; iB[i] = 0; continue; }
      const L = samp(IDOL.L, u, v), G = samp(IDOL.G, u, v) * m; let o = m * (0.1 + 0.95 * W(0.03, 0.62, L)) * (0.9 + 0.2 * rnd(c, r)), h = 0;   /* (contrast: its cracks dark, its faces bright) */
      if (G > 0.62 && L < 0.75) { h = 1; o = Math.max(o, 0.3 + 0.6 * G); hot++; }   /* (only the true cracks red: the red light on its edges stays stone) */
      if (fr > front - scr) { o = 0.35 + 0.6 * Math.random(); h = Math.random() < 0.3 ? 1 : 0; sc++; }   /* (the decoding front: random characters) */
      iD[i] = Math.min(0.95, o); iHot[i] = h; iB[i] = m > 0.35 ? 1 : 0; gD[i] = G > 0.5 ? Math.min(0.95, (G - 0.5) * 2) : 0; cells++; } }
  S.cells = cells; S.hot = hot; S.scramble = sc; S.hornDraws = (S.hornDraws || 0) + 1;
  const d = Q.dpr, w = Math.ceil(icols * cw), h = Math.ceil(irows * ch);
  for (const [cn, D, H, B] of [["i", iD, iHot, iB], ["g", gD, gHot, null]]) {
    let c = cn === "i" ? iC : gC; if (!c) { c = document.createElement("canvas"); if (cn === "i") iC = c; else gC = c; }
    if (c.width !== Math.ceil(w * d) || c.height !== Math.ceil(h * d)) { c.width = Math.ceil(w * d); c.height = Math.ceil(h * d); }
    const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); NK.stamp(x, iA, D, H, icols, irows, cw, ch, 0.05, B); c.w = w; c.h = h;
  }
};
/* one frame of the idol: the picture moved (rising, floating, swaying), sliced when it glitches, its cracks laid on top, some characters shimmering */
const drawIdol = (now, k, dy, rev) => {
  if (!IDOL.ok) return;
  const key = IH.toFixed(1) + "|" + iFs + "|" + (rev < 1 ? rev.toFixed(3) + "|" + (Q.tier >= 1 ? NK.fno >> 1 : NK.fno) : "1");   /* (decoding: made again each frame, every other one on a slow device) */
  if (key !== iKey) { iKey = key; bakeIdol(rev); }
  const live = !reduced && (S.phase === "live" || S.phase === "wake" || S.phase === "leave"), bob = live ? 5 * Math.sin(now * 1.15) + 2 * Math.sin(now * 2.3 + 1) : 0, sway = live ? 0.012 * Math.sin(now * 0.7) : 0;
  S.bob = bob; S.sway = sway;
  const w = iC.w, h = iC.h, cx = IX + w / 2, cy = IY + dy + bob + h / 2;
  g.save(); g.globalAlpha = k; g.translate(cx, cy); g.rotate(sway);
  const gl = S.glitchT > now;
  if (gl) { const n = 7; for (let b = 0; b < n; b++) { const y0 = (b / n) * h, bh = h / n, off = (Math.random() - 0.5) * 34 * (Math.random() < 0.5 ? 1 : 0.2); g.drawImage(iC, 0, y0 * (iC.height / h), iC.width, bh * (iC.height / h), -w / 2 + off, -h / 2 + y0, w, bh); } }
  else g.drawImage(iC, -w / 2, -h / 2, w, h);
  const glow = S.glow; if (glow > 0.01) { g.globalCompositeOperation = "lighter"; g.globalAlpha = k * Math.min(1, glow * 0.6); g.drawImage(gC, -w / 2 + (gl ? 6 : 0), -h / 2, w, h); if (glow > 1) { g.globalAlpha = k * Math.min(1, (glow - 1) * 0.8); g.drawImage(gC, -w / 2, -h / 2, w, h); } g.globalCompositeOperation = "source-over"; }
  /* shimmer: a few of its characters change each frame (black under them, then a new one) */
  let sh = 0; if (live && rev >= 1 && iD) { if (!shA || !shA.ok) shA = NK.charAtlas("400", iFs, NK.RAMP, ["rgba(200,195,195,.75)", "rgba(235,230,230,.9)", "#fff", "rgba(255,40,30,.95)"]);
    const n = Q.tier >= 1 ? 26 : 70, cw = iA.cw, ch = iA.ch; g.globalAlpha = k; g.fillStyle = "#000";
    for (let q = 0; q < n * 3 && sh < n; q++) { const i = (Math.random() * iD.length) | 0; if (iD[i] < 0.2) continue; const c = i % icols, r = (i / icols) | 0, x = -w / 2 + c * cw, y = -h / 2 + r * ch;
      g.fillRect(x, y, cw, ch); shA.put(g, 1 + ((Math.random() * 8) | 0), iHot[i] ? 3 : (Math.random() * 3) | 0, x + cw / 2, y + ch / 2); sh++; } }
  S.shim = sh;
  g.restore();
};
/* behind it: a ritual circle of characters (two ellipses that turn, a cross of lines with gaps) and a beam of light down through it */
const drawCircle = (now, K) => {
  if (K <= 0.01) { S.circle = 0; S.beam = 0; return; }
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  const cx = (IX + IDOL.eye[0] * IH), cy = IY + IH * 0.5, R1 = Math.min(VW * (WX ? 0.24 : 0.34), IH * 1.05), R2 = R1 * 0.7, f = S.circleK || 0, step = 9, buf = NK.glyphBuf(4000 * 4); let m = 0;
  const put = (x, y, v) => { if (m >= 16000 || x < 0 || y < 0 || x > VW || y > VH || overWords(x)) return; buf[m++] = x - fcw / 2; buf[m++] = y - fch / 2; buf[m++] = 1 + Math.min(8, (v * 9) | 0); buf[m++] = Math.min(3, (v * 4) | 0); };
  for (const [R, sp, sq, ph] of [[R1 * (1 + 0.05 * f), 0.05, 0.62, 0], [R2, -0.08, 0.7, 2]]) {
    const n = Math.round((2 * Math.PI * R) / step);
    for (let q = 0; q < n; q++) { const a = (q / n) * Math.PI * 2 + now * sp * (reduced ? 0 : 1), dash = 0.5 + 0.5 * Math.sin(q * 0.9 + now * 3 * (reduced ? 0 : 1) + ph); if (dash < 0.35) continue;
      put(cx + Math.cos(a) * R, cy + Math.sin(a) * R * sq, K * (0.3 + 0.45 * dash + 0.5 * f)); } }
  for (let x = cx - R1 * 1.25; x < cx + R1 * 1.25; x += step) { const dx = Math.abs(x - cx) / R1; if (dx < 0.72 || (dx > 0.95 && dx < 1.05)) continue; put(x, cy + IH * 0.03, K * (0.25 + 0.3 * (1 - Math.min(1, dx - 0.7)) + 0.4 * f)); }
  S.circle = m / 4; const mb = m;
  const bp = 0.55 + 0.25 * Math.sin(now * 2.1) + 0.3 * f; const by = S.side > 0.4 && !WX ? IY + IH * 0.9 : VH; for (let y = 0; y < by; y += fch * 0.9) put(cx, y, K * bp * (0.5 + 0.5 * Math.abs(Math.sin(y * 0.02 - now * 3))));
  S.beam = (m - mb) / 4;
  if (!NK.glyphQuads(g, fireA, buf, m, fcw, fch, VW, VH)) for (let q = 0; q < m; q += 4) fireA.put(g, buf[q + 2], buf[q + 3], buf[q] + fcw / 2, buf[q + 1] + fch / 2);
  g.save(); g.globalAlpha = K * bp * 0.5; g.fillStyle = "rgba(255,26,26,.5)"; g.fillRect(cx - 1, 0, 2, by); g.restore();
};
/* stones that orbit it (behind it on the far side), and dust when it crumbles */
const drawOrbit = (now, front) => {
  if (!IDOL.ok) return; if (!dustA || !dustA.ok) dustA = NK.charAtlas("700", 12, " ▒▓█#%@*+", ["rgba(120,110,110,.7)", "rgba(170,160,160,.85)", "rgba(215,205,205,.95)", "rgba(255,60,40,.9)"]);
  const cx = (IX + IDOL.eye[0] * IH), cy = IY + IH * 0.55 + (S.bob || 0), rx = IH * 0.62, ry = IH * 0.13; let n = 0;
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + now * (reduced ? 0 : 0.32), s = Math.sin(a); if ((s >= 0) !== front || overWords(cx + Math.cos(a) * rx)) continue;
    dustA.put(g, (i % 8) + 1, s >= 0 ? 2 : 0, cx + Math.cos(a) * rx, cy + s * ry + Math.sin(now * 1.7 + i) * 4); n++; }
  if (front) S.orbit = (S.orbitB || 0) + n; else S.orbitB = n;
};
let dust = [];
const drawDust = (dt) => { if (!dust.length || !dustA) return; for (const p of dust) { p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life > 0) dustA.put(g, p.c, p.life > 0.4 ? 1 : 0, p.x, p.y); } dust = dust.filter((p) => p.life > 0 && p.y < VH + 20); };
const crumble = () => { for (let q = 0; q < 34; q++) { const u = 0.2 + Math.random() * 0.6; dust.push({ x: IX + u * IH, y: IY + IH * (0.08 + Math.random() * 0.3) + (S.bob || 0), vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 80, life: 0.8 + Math.random() * 0.8, c: 1 + ((Math.random() * 6) | 0) }); } };
/* the sporadic moments */
const EV = ["glitch", "surge", "crumble", "circle", "blink"];
const fx = (ev, now = performance.now() / 1000) => {
  S.ev = ev; S.evT = now; S.evs = (S.evs || 0) + 1;
  if (ev === "glitch") { S.glitchT = now + 0.3; if (eye.glitch != null) eye.glitch = Math.max(eye.glitch || 0, 6); }
  else if (ev === "surge") { S.surge = 1; S.shake = Math.max(S.shake, 0.35); }
  else if (ev === "crumble") { crumble(); S.shake = Math.max(S.shake, 0.2); }
  else if (ev === "circle") S.circleK = 1;
  else if (ev === "blink") { eye.blink(); eye.twitch(); }
  S.evNext = now + 3.5 + Math.random() * 4.5;
};
/* the small symbol, as in the corner (white dots), to fly */
const bakeDots = (h) => {
  const { DOTS } = NK.logoMark, w = h * 0.3975, d = Q.dpr, c = document.createElement("canvas"); c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
  const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); const cw = w / DOTS.c, ch = h / DOTS.r;
  for (let j = 0; j < DOTS.r; j++) for (let i = 0; i < DOTS.c; i++) { const v = DOTS.d[j * DOTS.c + i]; if (v < 0.07) continue; x.fillStyle = "rgba(255,255,255," + (0.2 + 0.8 * v).toFixed(3) + ")"; x.fillRect(i * cw + cw * 0.06, j * ch + ch * 0.07, cw * 0.88, ch * 0.86); }
  c.w = w; c.h = h; return c;
};

/* ───────── the fire: a bed that rises from the bottom (fireH: 0 none .. 1.15 over the top), eaten into tongues by noise; one GPU draw ───────── */
const drawFire = (t, H, q, side = 0) => {
  if (H <= 0.005) return;
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  const buf = NK.glyphBuf(fcols * frows * 4); let m = 0;
  /* tongues: every column has its own height, moving; inside a tongue the noise rises; the base is hot, the tips are dark red */
  const fh = new Float32Array(fcols); let top = 1;
  for (let i = 0; i < fcols; i++) { const ed = Math.max(W(0.3, 0, i / fcols), W(0.7, 1, i / fcols));   /* (round 32: the sides burn higher, a frame of fire) */
    fh[i] = H * (0.6 + 0.55 * fbm(i * 0.06 + 3.3, t * 0.55)) * (1 + side * 1.4 * ed) + 0.035 * Math.sin(i * 0.47 + t * 3.1); if (fh[i] > top) top = fh[i]; }
  let base = 0, sd = 0, md = 0, ns = 0, nm = 0; for (let i = 0; i < fcols; i++) { const u = i / fcols; if (u < 0.1 || u > 0.9) { sd += fh[i]; ns++; } else if (u > 0.35 && u < 0.65) { md += fh[i]; nm++; } }
  const j0 = Math.max(0, Math.floor(frows * (1 - Math.min(1.25, Math.max(H, top)))) - 1);
  for (let j = j0; j < frows; j++) {
    const h = 1 - (j + 0.5) / frows, y = (j + 0.5) * fch;
    for (let i = 0; i < fcols; i++) {
      const f = fh[i]; if (h >= f) continue;
      const r = h / f, nz = fbm(i * 0.21 + 0.7 * Math.sin(j * 0.09 + t * 1.2), (j + t * 9) * 0.1);
      let v = (1 - r * r) * (0.3 + 0.95 * nz); if (r < 0.22) v = Math.max(v, 0.34 + 0.4 * (1 - r / 0.22));   /* (the bed always burns: no gaps at the bottom) */
      if (q) { const x = (i + 0.5) * fcw, dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom); v *= 1 - q.k * (1 - 0.9 * W(0, q.fade, Math.hypot(dx, dy))); }   /* (the fire parts round the words) */
      if (v < 0.16) continue; v = Math.min(1, v);
      if (j === frows - 1) base++;
      buf[m++] = i * fcw; buf[m++] = j * fch; buf[m++] = 1 + Math.min(8, (v * 8.99) | 0); buf[m++] = Math.max(0, Math.min(3, Math.round((1 - r) * 3 * (0.55 + 0.45 * v))));
    }
  }
  S.fire = { base: +(base / fcols).toFixed(3), side: +(sd / Math.max(1, ns)).toFixed(3), mid: +(md / Math.max(1, nm)).toFixed(3) };
  if (!NK.glyphQuads(g, fireA, buf, m, fcw, fch, VW, VH)) for (let k = 0; k < m; k += 4) fireA.put(g, buf[k + 2], buf[k + 3], buf[k] + fcw / 2, buf[k + 1] + fch / 2);
};
/* round 37: light rays from behind the cornicello, characters along lines out from the eye, turning slowly, some brighter (they breathe); one GPU draw */
const drawRays = (t, K, dy) => {
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  const N = Q.tier >= 1 ? 22 : 34, R = Math.hypot(VW, VH) * 0.75, step = fch * 1.05, cx = (IX + IDOL.eye[0] * IH), cy = ECY + dy, buf = NK.glyphBuf(N * Math.ceil(R / step) * 4); let m = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + t * 0.06, w = fbm(i * 1.7, t * 0.35), lit = K * (0.35 + 0.65 * w) * (i % 2 ? 0.6 : 1); if (lit < 0.12) continue;
    const ca = Math.cos(a), sa = Math.sin(a) * 0.88;
    for (let r = EW * 0.62; r < R; r += step) { const x = cx + ca * r, y = cy + sa * r; if (x < -fcw || y < -fch || x > VW || y > VH || overWords(x)) continue;
      const v = lit * (1 - r / R) * (0.75 + 0.25 * Math.sin(r * 0.05 - t * 6 + i)); if (v < 0.08) continue;
      buf[m++] = x - fcw / 2; buf[m++] = y - fch / 2; buf[m++] = 1 + Math.min(8, (v * 12) | 0); buf[m++] = Math.min(3, (v * 4.4) | 0); }
  }
  S.rays = m / 4;
  if (!NK.glyphQuads(g, fireA, buf, m, fcw, fch, VW, VH)) for (let q = 0; q < m; q += 4) fireA.put(g, buf[q + 2], buf[q + 3], buf[q] + fcw / 2, buf[q + 1] + fch / 2);
};
/* round 32: the shockwave of its opening */
const drawWave = (w) => {   /* a ring of characters running out from the eye */
  if (w <= 0 || w >= 1) return; if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  const r = W(0, 1, w) * Math.hypot(VW, VH) * 0.62, n = Math.min(400, Math.max(24, (r * 2 * Math.PI) / (fcw * 1.3))), tone = Math.max(0, Math.min(3, Math.round(3 * (1 - w))));
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, j = (Math.random() - 0.5) * 10; fireA.put(g, 9 - ((w * 6) | 0), tone, (IX + IDOL.eye[0] * IH) + Math.cos(a) * (r + j), ECY + Math.sin(a) * (r + j) * 0.8); }
};
/* sparks: the exhaust of the flying symbol and the embers in the empty corner */
const cap = () => (Q.tier >= 1 ? 110 : 260);   /* (round 34: a slow device gets fewer embers) */
const spark = (x, y, vx, vy, life) => { if (parts.length < cap() && (Q.tier < 1 || Math.random() < 0.6)) parts.push({ x, y, vx, vy, life, max: life }); };
const drawSparks = (dt) => {
  if (!parts.length) return;
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; const k = p.life / p.max; if (k > 0 && !(S.side > 0.4 && (WX ? p.x > WX - 20 : p.y > IY + IH))) fireA.put(g, 1 + Math.min(8, (k * 9) | 0), Math.min(3, (k * 4) | 0), p.x, p.y); }
  parts = parts.filter((p) => p.life > 0);
};

/* ───────── the timeline ───────── */
const where = (t) => { let a = 0; for (const [name, len] of S.tl) { if (t < a + len) return [name, (t - a) / len]; a += len; } return ["live", 1]; };
const ease3 = (k) => k * k * k;
const back = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

const frame = (tt) => {
  if (!S.on) return; const fs0 = performance.now();
  const now = performance.now() / 1000, dt = S.last ? clamp(now - S.last, 0, 0.1) : 0.016; S.last = now;
  const t = (S.t = now - S.t0);
  if (S.woke) S.side = Math.min(1, S.side + (reduced || S.skipped ? 1 : dt / 1.1));   /* awake: it steps aside for the words */
  const ox = OX * (1 - W(0, 1, S.side)); IX = IX0 + ox; EX = EX0 + ox; if (S.sideOn !== !!S.woke) { S.sideOn = !!S.woke; root.classList.toggle("boss-side", S.sideOn); }
  let [ph, k] = S.leaving ? ["leave", clamp((now - S.l0) / 1.1)] : where(t);
  if (ph !== S.phase) { S.phase = ph; el.dataset.phase = ph; onPhase(ph); }
  NK.covered = ph === "wake" || ph === "live";   /* (the page behind is hidden: flight.js and logo.js skip drawing it) */
  const rect = NK.logoMark.rect() || { left: 16, top: 24, width: 30, height: 76 };
  let dimK = 1, fireH = S.fireH, hornK = S.horn, hornY = 0; S.fly = null;
  if (ph === "dim") { dimK = W(0, 1, k); fireH = 0; hornK = 0; }
  else if (ph === "warn") { fireH = 0; hornK = 0; if (!reduced && Math.sin(k * Math.PI * 3) > 0.96) S.shake = Math.max(S.shake, 0.22); }   /* (round 37: the WARNING (CSS), the floor shudders with it) */
  else if (ph === "thrust" || ph === "dive") {
    if (!dots) dots = bakeDots(rect.height);
    let x, y, rot = 0, sc = 1;
    if (ph === "thrust") {   /* it shakes as its fire grows, then shoots up */
      const k1 = W(0, 0.35, k), k2 = W(0.3, 1, k); x = rect.left + rect.width / 2 + (1 - k2) * (Math.random() - 0.5) * 5 * k1; y = rect.top + rect.height / 2 - ease3(k2) * (rect.top + rect.height * 2.4 + 140);
      const n = 2 + ((k1 * 5) | 0); for (let q = 0; q < n; q++) spark(x + (Math.random() - 0.5) * rect.width * 0.4, y + rect.height * 0.46, (Math.random() - 0.5) * 60, 260 + Math.random() * 380 * (0.4 + k2), 0.35 + Math.random() * 0.35);
    } else {   /* back from the top, spinning once, closer and closer, out by the bottom */
      const e = k * k; x = lerp(VW * 0.3, VW * 0.64, e); y = lerp(-dots.h * 2.5, VH + dots.h * 4.5, e); rot = Math.PI * 2 * W(0.05, 0.9, k); sc = lerp(1, 3.4, e);
      for (let q = 0; q < 4; q++) spark(x + (Math.random() - 0.5) * dots.w * sc, y - dots.h * sc * 0.3, (Math.random() - 0.5) * 80, -120 - Math.random() * 220, 0.4 + Math.random() * 0.4);
      if (k > 0.97 && !S.hit) { S.hit = 1; S.shake = 1; sfx("thud"); }
    }
    S.fly = { x, y, rot, sc }; fireH = 0; hornK = 0;
  } else if (ph === "blaze") { fireH = 1.7 * W(0, 1, k); hornK = 0; }
  else if (ph === "pop") {   /* round 32: it bursts up out of the fire, from below the screen (NK: "tendría que popear de abajo a arriba") */
    const still = S.tl === TL.still; fireH = lerp(still ? 0.34 : 1.7, 0.42, W(0.2, 1, k)); zoomE = 0; eye.openTo = 0; eye.lock = 0;
    if (still) { hornK = W(0, 1, k); } else { hornK = 1; if (k < 0.72) S.shake = Math.max(S.shake, 0.42);   /* (round 37: the ground rumbles while it rises) */ const e = clamp((k - 0.14) / 0.56); hornY = (1 - back(e)) * VH * 1.15;   /* (a beat of fire first, then it tears up) */
      if (k < 0.55 && !reduced) for (let q = 0; q < 6; q++) spark(VW * (0.3 + Math.random() * 0.4), VH * (0.7 + Math.random() * 0.25), (Math.random() - 0.5) * 420, -380 - Math.random() * 520, 0.5 + Math.random() * 0.5);   /* (it tears through the fire) */
      if (k > 0.6 && !S.landed) { S.landed = 1; S.shake = 0.9; sfx("thud"); } }
  }
  else if (ph === "wake") {   /* round 32: the opening. Cracks of red run out, the closed seam burns and shakes; it snaps open past round, the pupil wide then shrinking, a shockwave, the fire leaps */
    fireH = 0.34 + 0.08 * (1 - k); hornK = 1; zoomE = W(0, 0.35, k); const fast = S.tl === TL.still, a = fast ? 0.2 : 0.38, b = fast ? 0.32 : 0.5;
    eye.fx.seam = W(0, a, k) * (1 - W(b, b + 0.12, k));
    if (k < a) { eye.lock = 0; S.shake = Math.max(S.shake, 0.25 * W(0, a, k)); }
    else { const e = (k - a) / (b - a); eye.lock = k < b ? Math.min(1.16, 1.16 * Math.sin(Math.min(1, e) * Math.PI / 2)) : 1 + 0.16 * Math.max(0, 1 - (k - b) / 0.2); if (!S.snapped) { S.snapped = 1; S.flare = 1; S.shake = 1; S.waveT = performance.now() / 1000; S.flashT = S.waveT; S.burst = 1; S.surge = 1; sfx("roar"); sfx("slam"); } }
    eye.fx.dil = k < a ? 0.34 : 0.34 * (1 - W(b, 0.9, k)); eye.fx.glow = k < a ? 0 : 1.1 * (1 - W(a, 0.95, k)); eye.openTo = 1;
  }
  else if (ph === "live") { S.beatK = clamp((S.beatK || 0) + (S.beat ? dt / 1.6 : -dt)); fireH = lerp(0.34, 0.05, S.beatK); hornK = 1; zoomE = 1; eye.openTo = 1 - 0.62 * S.beatK; if (eye.lock != null) { eye.lock = null; eye.open = 1; } eye.fx.seam = eye.fx.glow = eye.fx.dil = 0; }
  else if (ph === "leave") {   /* the way out */
    eye.openTo = 0; eye.lock = null; hornK = 1 - W(0.2, 0.7, k); hornY = W(0.2, 0.75, k) * VH * 0.5; fireH = lerp(0.3, 0, W(0.35, 0.85, k)); dimK = 1 - W(0.55, 1, k);
    if (k > 0.55 && !S.dropped) { S.dropped = 1; dropLogo(); }
    if (k >= 1) { stop(); return; }
  }
  /* round 37: the scene round it: black bars while it comes (they open as the eye does), its name slammed in, a health bar that stays, one white flash,
     the picture split red and cyan for a moment, light rays burning behind it */
  const snapK = ph === "wake" ? (S.tl === TL.still ? 0.2 : 0.38) : 1, opened = (ph === "wake" && k >= snapK) || ph === "live";
  const flags = { bars: !reduced && ["dim", "warn", "thrust", "dive", "blaze", "pop"].includes(ph) || (ph === "wake" && k < snapK && !reduced), title: ph === "wake" && k >= snapK && k < 0.9, hp: opened };
  for (const f in flags) { const v = flags[f] ? "1" : ""; if (el.dataset[f] !== v) el.dataset[f] = v; }
  root.classList.toggle("boss-title", flags.title);   /* (the words wait under its name: ??? speaks once the card has gone) */
  if (ph === "wake" && (k >= 0.88 || S.tl === TL.still) && !S.woke) wakeNow();
  const fl = S.flashT && !reduced ? Math.max(0, 1 - (now - S.flashT) / 0.38) : 0; flash.style.opacity = (0.92 * fl * fl).toFixed(3);
  const ca = S.flashT && !reduced && now - S.flashT < 0.45; if (ca !== S.ca) { S.ca = ca; cv.style.filter = ca ? "drop-shadow(5px 0 rgba(255,0,40,.8)) drop-shadow(-5px 0 rgba(0,220,255,.5))" : ""; }
  S.burst = Math.max(0, (S.burst || 0) - dt * 0.9);
  const raysK = reduced ? 0 : ph === "pop" ? 0.55 * W(0.35, 0.9, k) : ph === "wake" ? 0.55 + 0.45 * S.burst : ph === "live" ? 0.3 * (1 - (S.beatK || 0)) : ph === "leave" ? 0.3 * (1 - W(0, 0.5, k)) : 0;
  const still = S.tl === TL.still, rev = ph === "pop" && !still ? W(0.12, 0.8, k) : 1;   /* (round 38: it decodes as it rises) */
  S.rev = ph === "pop" ? rev : hornK > 0 ? 1 : 0;
  S.surge = Math.max(0, (S.surge || 0) - dt * 0.8); S.circleK = Math.max(0, (S.circleK || 0) - dt * 1.2);
  S.glow = ph === "pop" ? 0.15 : ph === "wake" ? (S.snapped ? 1 + 0.9 * S.surge : 0.2 + 0.3 * W(0, snapK, k)) : ph === "live" ? (reduced ? 1 : 0.75 + 0.25 * Math.sin(now * 2.2) + 0.9 * S.surge) : ph === "leave" ? 0.9 * (1 - k) : 0;
  const circleK = reduced ? (ph === "live" ? 0.5 : 0) : ph === "pop" ? 0.6 * W(0.5, 1, k) : ph === "wake" ? 0.7 + 0.3 * S.burst : ph === "live" ? 0.7 * (1 - 0.8 * (S.beatK || 0)) : ph === "leave" ? 0.7 * (1 - k) : 0;
  if (ph === "live" && !reduced && !S.beat) { if (!S.evNext) S.evNext = now + 3.5 + Math.random() * 4.5; if (now > S.evNext) fx(EV[(Math.random() * EV.length) | 0], now); }   /* (round 38: now and then, something) */
  if (ph === "live" || ph === "wake") { S.flare = Math.max(0, S.flare - dt * 0.45); fireH += 0.48 * S.flare * (0.85 + 0.15 * Math.sin(now * 13)); }
  if (S.beatK > 0) S.glow *= 1 - 0.85 * S.beatK;
  S.fireH = fireH; S.horn = hornK; S.hornY = hornY; if (NK.sfx) NK.sfx.fire(reduced ? 0 : Math.min(1, fireH / 1.2) * (ph === "leave" ? 1 - k : 1));
  if (reduced) S.shake = 0;
  S.shake = Math.max(0, S.shake - dt * 2.2); const sh = S.shake * S.shake * 14 + (eye.m.anger > 0.9 && !reduced ? eye.m.shake * 3 : 0);
  dim.style.opacity = ((NK.covered ? 1 : 0.86) * dimK).toFixed(3);

  /* draw */
  g.setTransform(Q.dpr, 0, 0, Q.dpr, 0, 0); g.clearRect(0, 0, VW, VH);
  g.save(); if (sh) g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  /* round 38: back to front: rays, the ritual circle and its beam, the stones behind, the idol (its cells black behind their characters), the stones in front */
  S.rays = 0; if (raysK > 0.01 && hornK > 0.001) drawRays(now, raysK * 0.7, hornY);
  if (hornK > 0.001) { drawCircle(now, circleK * hornK); drawOrbit(now, false); drawIdol(now, Math.min(1, hornK), hornY, rev); drawOrbit(now, true); } else { S.circle = 0; S.beam = 0; S.shim = 0; }
  drawDust(dt);
  if (!reduced && ph === "live" && IDOL.ok && Math.random() < (Q.tier >= 1 ? 0.25 : 0.5)) { spark(IX + IDOL.bodyX * IH + (Math.random() - 0.5) * IH * 0.06, IY + IH * 0.97 + (S.bob || 0), (Math.random() - 0.5) * 20, 30 + Math.random() * 40, 0.7 + Math.random() * 0.5); S.tail = (S.tail || 0) + 1; }   /* (embers drip from its point) */
  /* (round 35, NK: "hay unas como ramas abajo de los ojos que no me convencen, tapan el cornicello": the red cracks are gone; the opening keeps its seam,
     snap, shockwave and embers) */
  const sideK = ph === "live" || ph === "wake" ? 1 : ph === "leave" ? 1 - k : 0;
  const behind = hornK > 0.001 && (ph === "live" || ph === "wake" || ph === "leave"); if (behind) g.globalCompositeOperation = "destination-over";   /* (round 35: once it is up, the fire burns behind the cornicello, not over its body) */
  const words = S.side > 0.01 ? (WX ? { left: WX, right: VW, top: 0, bottom: VH, fade: VW * 0.3, k: S.side } : { left: 0, right: VW, top: IY + IH, bottom: VH, fade: VH * 0.2, k: S.side * 0.85 }) : null;
  drawFire(reduced ? 3.1 : now, fireH, words, sideK);   /* (the words have no box: the fire dies down where they are, and burns under the idol) */
  if (behind) g.globalCompositeOperation = "source-over";
  const wt = S.waveT ? (now - S.waveT) / 0.75 : 1; S.wave = wt > 0 && wt < 1 ? 1 - wt : 0; drawWave(wt);
  if ((ph === "live" || ph === "wake") && !reduced) for (let q = 0; q < 1; q++) { if (Math.random() < (ph === "wake" ? 0.6 : 0.18)) {   /* (round 38: fewer embers round the eye once it talks: they hid it) */ const a = Math.random() * Math.PI * 2; spark((IX + IDOL.eye[0] * IH) + Math.cos(a) * EW * (0.5 + Math.random() * 0.25), ECY + Math.sin(a) * eye.eh * (0.6 + Math.random() * 0.3), (Math.random() - 0.5) * 20, -26 - Math.random() * 46, 0.9 + Math.random() * 0.9); } }   /* embers round the eye */
  drawSparks(dt);
  if (S.fly) { const f = S.fly; g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(f.sc, f.sc); g.drawImage(dots, -dots.w / 2, -dots.h / 2, dots.w, dots.h); g.restore(); }
  if ((ph === "live" || ph === "wake" || ph === "pop") && !reduced && Math.random() < 0.35) spark(rect.left + rect.width * (0.2 + Math.random() * 0.6), rect.top + rect.height * 0.9, (Math.random() - 0.5) * 14, -30 - Math.random() * 40, 0.7 + Math.random() * 0.6);   /* embers where the symbol was */
  g.restore();
  /* the eye */
  const eb = ph === "live" || ph === "wake" || ph === "leave" ? S.bob || 0 : 0; ecv.style.transform = sh || eb || ox ? "translate(" + (ox + (Math.random() - 0.5) * sh).toFixed(1) + "px," + ((Math.random() - 0.5) * sh + eb).toFixed(1) + "px)" : "";   /* (it floats with the idol) */
  const eyeOn = ph === "wake" || ph === "live" || ph === "leave", eo = ph === "leave" ? 1 - W(0.25, 0.55, k) : ph === "wake" ? W(0, 0.25, k) : 1;
  ecv.style.visibility = eyeOn ? "" : "hidden"; ecv.style.opacity = eo.toFixed(3);   /* (the eye shows once the cornicello is there: before, it is a closed seam) */
  if (eyeOn) {
    const m = NK.mouse, on = m && (NK.touch || m.moved); if (S.look) eye.lookAt(S.look.x, S.look.y); else if (!S.typing) eye.lookAt(on ? (NK.touch ? m.sx : m.x) : null, on ? (NK.touch ? m.sy : m.y) : null);   /* (round 34: or at the choice you are on) */   /* (a phone: the finger, or the tilt) */
    eye.frame(now, EX, EY);
  }
  S.ms = (S.ms || 0) * 0.9 + (performance.now() - fs0) * 0.1;
};
const onPhase = (ph) => {
  if (ph === "thrust" || (ph === "pop" && S.tl === TL.still)) root.classList.add("boss-gone");
  if (ph === "thrust" || ph === "dive") sfx("whoosh");
  if (ph === "warn") sfx("alarm"); if (ph === "pop" && S.tl !== TL.still) sfx("rumble");
  if (ph === "live" && !S.woke) wakeNow();
  if (ph === "live") { root.classList.remove("boss-intro"); try { sessionStorage.setItem("nk:boss", "1"); } catch (e) {} const f = S.ready; S.ready = null; if (f) setTimeout(f, 0); }   /* (next turn: the key that skipped must not also leave) */
};
const wakeNow = () => { S.woke = true; S.wakeFns.forEach((f) => { try { f(); } catch (e) {} }); };
const dropLogo = () => {
  root.classList.remove("boss-gone"); const a = $(".logo"); if (!a || reduced) return;
  a.classList.remove("logo--drop"); void a.offsetWidth; a.classList.add("logo--drop"); setTimeout(() => a.classList.remove("logo--drop"), 900);
};
const stop = () => {
  ["bars", "title", "hp"].forEach((f) => { el.dataset[f] = ""; }); cv.style.filter = ""; S.ca = false; flash.style.opacity = "0";
  S.on = false; S.phase = "off"; el.dataset.phase = "off"; NK.covered = false; root.classList.remove("boss-on", "boss-intro", "boss-gone", "boss-title", "boss-side"); S.sideOn = false; parts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); dim.style.opacity = "0";
  if (NK.sfx) NK.sfx.fire(0); const f = S.gone; S.gone = null; if (f) f();
};
const sfx = (n) => { if (NK.sfx && !S.skipped) NK.sfx.play(n); };

/* ───────── the controls ───────── */
const play = (onReady) => {
  if (!el) return onReady && onReady();
  let seen = false; try { seen = sessionStorage.getItem("nk:boss") === "1"; } catch (e) {}
  S.tl = reduced ? TL.still : seen ? TL.again : TL.full;
  layout(); Object.assign(S, { on: true, leaving: false, t0: performance.now() / 1000, last: 0, fireH: 0, horn: 0, flare: 0, shake: 0, hit: 0, dropped: 0, landed: 0, snapped: 0, waveT: 0, flashT: 0, burst: 0, surge: 0, circleK: 0, glitchT: 0, evNext: 0, evT: 0, ev: null, evs: 0, bob: 0, sway: 0, rev: 0, skipped: 0, woke: false, side: 0, sideOn: false, beat: false, beatK: 0, ready: onReady || null, typing: false, look: null, hornDraws: 0, tail: 0 });
  eye.open = 0; eye.openTo = 0; eye.mood("calm"); eye.drops = []; parts = []; dust = []; zoomE = S.tl === TL.still ? 1 : 0; eye.lock = null; eye.fx.seam = eye.fx.glow = eye.fx.dil = 0;
  root.classList.add("boss-on", "boss-intro"); S.phase = ""; frame();
};
const skip = () => {
  if (!S.on || S.leaving || S.phase === "live") return;
  const total = S.tl.reduce((a, p) => a + p[1], 0); S.t0 = performance.now() / 1000 - total - 0.01; S.horn = 1; eye.lock = null; eye.open = 1; eye.openTo = 1; parts = []; S.snapped = 1;
  S.skipped = 1; root.classList.add("boss-gone"); if (!S.woke) { S.woke = true; S.wakeFns.forEach((f) => { try { f(); } catch (e) {} }); }
  frame();
};
const leave = (onGone) => {
  if (!S.on) return onGone && onGone();
  if (S.leaving) { S.gone = onGone || S.gone; return; }
  S.leaving = true; S.l0 = performance.now() / 1000; S.gone = onGone || null; S.ready = null; root.classList.remove("boss-intro");
};

const init = () => {
  loadIdol();   /* (round 38: the idol is small, 29 KB: in early, so it is there when the boss comes) */
  el = $("#boss"); if (!el) return;
  dim = $(".boss__dim", el); cv = $(".boss__cv", el); ecv = $(".boss__eye", el); flash = $(".boss__flash", el) || document.createElement("i"); if (!dim || !cv || !ecv || !NK.logoMark) { el = null; return; }
  const wv = $(".boss__warn", el); if (wv) wv.setAttribute("data-stripe", "/ ".repeat(160));   /* (the hazard stripes of the WARNING are characters too) */
  g = cv.getContext("2d"); eye = new NK.Eye(ecv);
  NK.onFrame(frame); NK.onResize(() => { if (S.on) layout(); }); NK.onQuality(() => { if (S.on) layout(); });
  el.addEventListener("click", skip);
  document.addEventListener("keydown", (e) => { if (!S.on || S.leaving || S.phase === "live") return; if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);
  NK.boss = {
    play, skip, leave, eye, onWake: (f) => S.wakeFns.push(f),
    flare: () => { S.flare = 1; },
    /* a secret torn out of it: it cracks, shakes and glares; the final blow: it breaks, the fire goes out and the eye half closes */
    hit: () => { if (reduced || !S.on) return; const now = performance.now() / 1000; S.glitchT = now + 0.26; S.surge = 1; S.shake = Math.max(S.shake, 0.75); S.flare = Math.max(S.flare, 0.35); crumble(); eye.glitch = Math.max(eye.glitch || 0, 5); eye.twitch(); sfx("thud"); S.evNext = now + 5; },
    fall: () => { if (!S.on) return; S.beat = true; if (reduced) { S.beatK = 1; return; } const now = performance.now() / 1000; S.glitchT = now + 0.7; S.surge = 1; S.shake = 1; S.waveT = now; S.flashT = now; crumble(); crumble(); crumble(); sfx("roar"); sfx("slam"); },
    lookAt: (x, y) => { S.look = x == null ? null : { x, y }; },
    seek: (t) => { if (S.on && !S.leaving) S.t0 = performance.now() / 1000 - t; },   /* (for looking at one moment of the entrance: tests and screenshots) */ typing: (on) => { S.typing = !!on; eye.squint(!!on); if (on) eye.lookAt(null); },
    fx: (ev) => fx(ev),
    state: () => ({ rays: S.rays || 0, idol: IDOL.ok, cells: S.cells || 0, hot: S.hot || 0, ifs: iFs, rev: S.rev || 0, scramble: S.scramble || 0, glow: +(S.glow || 0).toFixed(3), snapped: !!S.snapped, sway: S.sway || 0, shim: S.shim || 0,
      circle: S.circle || 0, beam: S.beam || 0, orbit: S.orbit || 0, ev: S.ev || null, evOn: !!S.evT && performance.now() / 1000 - S.evT < 0.8, evs: S.evs || 0, evIn: S.evNext ? +(S.evNext - performance.now() / 1000).toFixed(2) : 0, dust: dust.length,
      look: S.look, hornDraws: S.hornDraws || 0, tail: S.tail || 0, cap: cap(),
      hornBox: { top: Math.round(IY + (S.hornY || 0) + (S.bob || 0)), bottom: Math.round(IY + IH + (S.hornY || 0) + (S.bob || 0)), l: IX, r: Math.round(IX + IH), h: Math.round(IH), crown: Math.round(IY), eyeX: Math.round(IX + IDOL.eye[0] * IH), eyeY: Math.round(ECY + (S.bob || 0)), body: Math.round(IDOL.body * IH), bodyX: Math.round(IX + IDOL.bodyX * IH) }, ms: +(S.ms || 0).toFixed(2), hornY: +(S.hornY || 0).toFixed(1), wave: +(S.wave || 0).toFixed(3), fire: S.fire || { base: 0, side: 0, mid: 0 }, cracks: S.cracks || 0, sparks: parts.length, on: S.on, phase: S.phase, fireH: +S.fireH.toFixed(3), horn: +S.horn.toFixed(3), fly: S.fly ? { x: Math.round(S.fly.x), y: Math.round(S.fly.y) } : null, again: S.tl === TL.again })
  };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
