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
let ECY = 0, HS = 1, WX = 1, VW = 0, VH = 0, EW = 0, EX = 0, EY = 0, HW = 0, HH = 0, HX = 0, HY = 0, fcw = 9, fch = 15, fcols = 0, frows = 0;

const FIRE = ["rgba(115,8,8,.55)", "rgba(205,18,18,.75)", "rgba(255,48,28,.86)", "rgba(255,128,62,.92)"];
const rnd = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.65 * vn(x, y) + 0.35 * vn(x * 2.1 + 7.3, y * 2.1 + 3.1);

/* ───────── sizes: the eye in the middle, the cornicello behind it (bigger than the screen), the fire's cells ───────── */
const layout = () => {
  VW = NK.VW; VH = NK.VH; const d = Q.dpr;
  cv.width = Math.round(VW * d); cv.height = Math.round(VH * d); cv.style.width = VW + "px"; cv.style.height = VH + "px";
  /* round 33 (NK: "no me gusta que aparezca al fondo; que suba desde el fuego al medio de la pantalla"): the cornicello is a figure, whole across the
     screen and centred; the eye opens in its body, under the crown. Round 34: its crown shows whole, so its size is what fits between a sliver at the top
     and the bubble and box under the eye (their height, `stack`, by screen); the row of the eye is 42.5 of the symbol's 92 */
  const bx = $("#chat .chatx__box"), sh = bx ? bx.scrollHeight : 0;   /* (the words' box is laid out, hidden, before it shows: its real height) */
  const low = NK.tall && VH < 720, top = VH * 0.02, stack = sh > 40 ? 26 + sh + 18 : NK.tall ? (low ? 300 : 420) : 370, d0 = Q.dpr;
  /* round 36 (NK: "haz el cornicello más ancho, el ojo tiene que quedar dentro integrado"): the symbol is drawn WX times wider than it is tall-true; the
     eye keeps its size, so it sits inside the body with horn on both sides. The crown's arms reach 31.5 units left of the eye's column: they fit the screen */
  WX = NK.tall ? 1.36 : 1.6;   /* (round 37, NK: "está como muy delgado": wider again) */ const fitW = (VW * (NK.tall ? 0.98 : 0.92)) / 63 / WX;
  if (NK.short) { HS = Math.min((VH * 1.7) / 161, fitW); ECY = VH * 0.22; }   /* (a phone on its side: no room for it all; the eye high, the crown cut) */
  else { HS = Math.min((VH - stack - 18 - top) / 82.8, (VH * 1.55) / 161, fitW); ECY = top + 74.375 * HS; }
  const cy = ECY;
  EW = Math.round(BODY * HS * 1.12);
  const fsE = clamp(Math.round((EW / 118) * 2) / 2, 4.5, 7.5) + (Q.tier >= 2 ? 1 : 0); eye.size(EW, fsE); hFs = fsE;
  EX = Math.round((VW - EW) / 2 / eye.cw) * eye.cw; EY = Math.round((cy - eye.eh / 2) / eye.ch) * eye.ch; EX = Math.round(EX * d0) / d0; EY = Math.round(EY * d0) / d0;   /* (on whole device pixels: round 34) */   /* (the eye's characters sit on the cornicello's own grid: one surface) */
  ecv.style.left = EX + "px"; ecv.style.top = EY + "px"; root.style.setProperty("--boss-eyeb", Math.round(EY + eye.eh) + "px");   /* (the speech bubble hangs just under the eye) */
  HH = VH * (NK.tall ? 1.05 : 1.4); HW = (HH * 64) / 161; HX = VW / 2 - (HW * 33) / 64; HY = cy - HH * ((30 * 1.75) / 161);
  fcw = NK.tall ? 8 : 8.5; fch = Math.round(fcw * 1.6); if (Q.tier) { fcw *= 1.3; fch *= 1.3; }
  fcols = Math.ceil(VW / fcw); frows = Math.ceil(VH / fch); fireA = null; dots = null; hA = null;
};
/* the big cornicello (round 31, NK: "el cornicello tiene que ser más grande, el ojo tendría que estar dentro"): it pops whole, then the view closes in
   on its body under the crown until the eye fits inside it. It is drawn every frame as a grid of characters sampled from the symbol's own grid
   (so it stays fine-grained however close we are), dim: the eye is the face. Views: s = px per unit of the symbol (a cell is 1 wide, 1.75 high), x/y = its top left */
const SPOT = [33.5, 42.5 * 1.75], BODY = 25;   /* where the eye opens: the body under the crown, 25 cells wide */
const viewEye = () => ({ s: HS, sx: HS * WX, x: VW / 2 - SPOT[0] * HS * WX, y: ECY - SPOT[1] * HS });
/* round 35 (NK: "haz que el cornicello debajo de los ojos se vea, que no esté tan negro"): the symbol's body curves off to the right under the eye, which
   left black under it. The rows under the eye are slid so each row's centre of light sits under the eye; back to the real curve lower down, behind the words */
let CEN = null;
const straight = (vv) => {
  const k = W(44, 49, vv) * (1 - W(64, 76, vv)); if (k <= 0) return 0;
  if (!CEN) { const { SRC, GC, GR } = NK.logoMark; CEN = new Float32Array(GR); for (let y = 0; y < GR; y++) { let sw = 0, sx = 0; for (let x = 10; x < Math.min(GC, 54); x++) { const q = SRC[y * GC + x]; if (q > 0.25) { sw += q; sx += q * x; } } CEN[y] = sw ? sx / sw : SPOT[0]; } }
  const y = Math.max(0, Math.min(CEN.length - 1, Math.round(vv))); return (CEN[y] - SPOT[0]) * k;
};
/* round 37 (NK: "está como muy delgado el cornicello"): the symbol thickened: every cell takes the brightest of its neighbours (a little dimmer), once */
let SRC2 = null;
const thick = () => { if (SRC2) return SRC2; const { SRC, GC, GR } = NK.logoMark; SRC2 = new Float32Array(SRC.length);
  for (let y = 0; y < GR; y++) for (let x = 0; x < GC; x++) { let m = SRC[y * GC + x]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < GC && yy < GR) m = Math.max(m, SRC[yy * GC + xx] * 0.86); } SRC2[y * GC + x] = m; }
  return SRC2; };
let hH = null, hB = null, hA = null, hD = null, hcols = 0, hrows = 0, hKey = "", hC = null, hFs = 7.5;
const drawHorn = (v, k, dy) => {
  const { GC, GR } = NK.logoMark, SRC = thick();
  const A0 = NK.glyphs(hFs, true, true); if (A0 !== hA) { hA = A0;   /* (round 34: the atlas is cached; asking for .ok, which it never has, made it all again every frame) */ hcols = Math.ceil(VW / hA.cw); hrows = Math.ceil(VH / hA.ch); hD = new Float32Array(hcols * hrows); hH = new Float32Array(hcols * hrows); hKey = ""; }
  if (!hC) { hC = document.createElement("canvas"); }
  const eyeIn = zoomE, key = v.sx.toFixed(3) + "|" + v.x.toFixed(1) + "|" + v.y.toFixed(1) + "|" + k.toFixed(2) + "|" + eyeIn.toFixed(2);   /* (round 34: not where it is on its way up: it is drawn once and moved) */
  if (key !== hKey) {   /* (only when the view or the light changes: while ??? talks it is one picture) */
    hKey = key; S.hornDraws = (S.hornDraws || 0) + 1; const cw = hA.cw, ch = hA.ch, gain = 0.95 * k; let fs1 = 0, fn1 = 0;   /* (round 33: a figure, not a background: brighter) */
    for (let r = 0; r < hrows; r++) { const vv = ((r + 0.5) * ch - v.y) / v.s / 1.75 - 0.5;
      const sh = straight(vv);   /* (round 35: under the eye the horn bends away to the right; straightened there, so its body goes on under the eye) */
      for (let c = 0; c < hcols; c++) { const u = ((c + 0.5) * cw - v.x) / v.sx - 0.5 + sh, i = r * hcols + c;
        if (u < -1 || vv < -1 || u > GC || vv > GR) { hD[i] = 0; hH[i] = 0; continue; }
        const x0 = Math.floor(u), y0 = Math.floor(vv), fx = u - x0, fy = vv - y0, at = (x, y) => (x < 0 || y < 0 || x >= GC || y >= GR ? 0 : SRC[y * GC + x]);
        const val0 = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
        const val = val0; let o = val < 0.06 ? 0 : Math.min(0.95, (0.24 + 0.76 * val) * gain * (0.86 + 0.28 * rnd(c, r)) * W(0.06, 0.32, val));   /* (round 37: solid, brighter; a soft edge, not stairs) */
        hH[i] = 0; if (o > 0.05 && (at(Math.round(u - 1.6), y0) < 0.08 || at(Math.round(u + 1.6), y0) < 0.08 || at(x0, Math.round(vv - 1.1)) < 0.08 || at(x0, Math.round(vv + 1.1)) < 0.08)) { hH[i] = 1; o = Math.max(o, 0.78 * gain); }   /* (round 37: a red rim of firelight round its outline) */
        if (o && eyeIn > 0.01) {   /* the socket: darker as it nears the eye (it is set into the horn), a brow of light over it */
          const ex = ((c + 0.5) * cw - VW / 2) / (EW * 0.56), ey = ((r + 0.5) * ch - ECY) / (EW * 0.25), dd = Math.hypot(ex, ey);
          o *= 1 - eyeIn * (ey > 0 ? 0.22 : 0.88) * (1 - W(0.84, ey > 0 ? 1.15 : 1.6, dd));   /* (round 35: under the eye only a thin shadow: "que no esté tan negro") */
          if (ey > 0.95) o = Math.min(0.95, Math.max(o, eyeIn * W(0.95, 1.5, ey) * (0.34 + 0.4 * val) * gain * (0.8 + 0.4 * rnd(c, r))));   /* (round 35: the neck under the eye is a dark band in the symbol: lifted to a floor so it reads, "que no esté tan negro") */
        }
        hD[i] = o; if (o >= 0.05) { fs1 += o; fn1++; } } }
    S.fill = fn1 ? +(fs1 / fn1 / 0.95).toFixed(3) : 0;
    const d = Q.dpr; if (hC.width !== cv.width || hC.height !== cv.height) { hC.width = cv.width; hC.height = cv.height; }
    const x = hC.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, VW, VH); if (!hB || hB.length !== hD.length) hB = new Uint8Array(hD.length); for (let i = 0; i < hD.length; i++) hB[i] = hD[i] >= 0.05 ? 1 : 0;
    NK.stamp(x, hA, hD, hH, hcols, hrows, hA.cw, hA.ch, 0.05, hB);   /* (round 35: its cells are solid black behind their characters: the fire behind does not show through the body) */
  }
  if (dy < VH) g.drawImage(hC, 0, Math.round(dy * Q.dpr) / Q.dpr, VW, VH);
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
      if (q) { const x = (i + 0.5) * fcw, dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom); v *= 0.12 + 0.88 * W(0, 70, Math.hypot(dx, dy)); }   /* (the fire parts round the words) */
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
  const N = Q.tier >= 1 ? 22 : 34, R = Math.hypot(VW, VH) * 0.75, step = fch * 1.05, cx = VW / 2, cy = ECY + dy, buf = NK.glyphBuf(N * Math.ceil(R / step) * 4); let m = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + t * 0.06, w = fbm(i * 1.7, t * 0.35), lit = K * (0.35 + 0.65 * w) * (i % 2 ? 0.6 : 1); if (lit < 0.12) continue;
    const ca = Math.cos(a), sa = Math.sin(a) * 0.88;
    for (let r = EW * 0.62; r < R; r += step) { const x = cx + ca * r, y = cy + sa * r; if (x < -fcw || y < -fch || x > VW || y > VH) continue;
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
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, j = (Math.random() - 0.5) * 10; fireA.put(g, 9 - ((w * 6) | 0), tone, VW / 2 + Math.cos(a) * (r + j), ECY + Math.sin(a) * (r + j) * 0.8); }
};
/* sparks: the exhaust of the flying symbol and the embers in the empty corner */
const cap = () => (Q.tier >= 1 ? 110 : 260);   /* (round 34: a slow device gets fewer embers) */
const spark = (x, y, vx, vy, life) => { if (parts.length < cap() && (Q.tier < 1 || Math.random() < 0.6)) parts.push({ x, y, vx, vy, life, max: life }); };
const drawSparks = (dt) => {
  if (!parts.length) return;
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; const k = p.life / p.max; if (k > 0) fireA.put(g, 1 + Math.min(8, (k * 9) | 0), Math.min(3, (k * 4) | 0), p.x, p.y); }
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
    else { const e = (k - a) / (b - a); eye.lock = k < b ? Math.min(1.16, 1.16 * Math.sin(Math.min(1, e) * Math.PI / 2)) : 1 + 0.16 * Math.max(0, 1 - (k - b) / 0.2); if (!S.snapped) { S.snapped = 1; S.flare = 1; S.shake = 1; S.waveT = performance.now() / 1000; S.flashT = S.waveT; S.burst = 1; sfx("roar"); sfx("slam"); } }
    eye.fx.dil = k < a ? 0.34 : 0.34 * (1 - W(b, 0.9, k)); eye.fx.glow = k < a ? 0 : 1.1 * (1 - W(a, 0.95, k)); eye.openTo = 1;
  }
  else if (ph === "live") { fireH = 0.34; hornK = 1; zoomE = 1; eye.openTo = 1; if (eye.lock != null) { eye.lock = null; eye.open = 1; } eye.fx.seam = eye.fx.glow = eye.fx.dil = 0; }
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
  const raysK = reduced ? 0 : ph === "pop" ? 0.55 * W(0.35, 0.9, k) : ph === "wake" ? 0.55 + 0.45 * S.burst : ph === "live" ? 0.3 : ph === "leave" ? 0.3 * (1 - W(0, 0.5, k)) : 0;
  if (ph === "live" || ph === "wake") { S.flare = Math.max(0, S.flare - dt * 0.45); fireH += 0.48 * S.flare * (0.85 + 0.15 * Math.sin(now * 13)); }
  S.fireH = fireH; S.horn = hornK; S.hornY = hornY; if (NK.sfx) NK.sfx.fire(reduced ? 0 : Math.min(1, fireH / 1.2) * (ph === "leave" ? 1 - k : 1));
  if (reduced) S.shake = 0;
  S.shake = Math.max(0, S.shake - dt * 2.2); const sh = S.shake * S.shake * 14 + (eye.m.anger > 0.9 && !reduced ? eye.m.shake * 3 : 0);
  dim.style.opacity = (0.86 * dimK).toFixed(3);

  /* draw */
  g.setTransform(Q.dpr, 0, 0, Q.dpr, 0, 0); g.clearRect(0, 0, VW, VH);
  g.save(); if (sh) g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  if (hornK > 0.001) {   /* the cornicello: it pops (scale), then the view closes in on its body */
    drawHorn(viewEye(), Math.min(1, hornK), hornY);
  }
  S.rays = 0; if (raysK > 0.01 && hornK > 0.001) { g.globalCompositeOperation = "destination-over"; drawRays(now, raysK, hornY); g.globalCompositeOperation = "source-over"; }
  const talk = NK.stage && NK.stage.talk; if (talk && (!S.br || NK.fno % 20 === 0)) { const b = $("#chat .chatx__bubble") || $("#chat .chatx__box"); S.br = b ? b.getBoundingClientRect() : null;   /* (round 35: the bubble's own top: the box's starts 38px higher, and that dark band sat right under the eye) */ } if (!talk) S.br = null;   /* (the words' box, read now and then: reading it every frame while they are typed in forces a layout) */
  const br = S.br;
  if (br && hornK > 0.001) {   /* the cornicello fades out above the words, so they read clean (no panel: round 13). Round 34: its tail burns away there: a ragged
       edge that flickers, embers rising off it */
    const y0 = br.top - 34, cw2 = 6, body = EW * 0.75; g.save(); g.globalCompositeOperation = "destination-out";   /* (round 35: only the last few pixels above the bubble: the body under the eye shows) */
    for (let k2 = 0; k2 < 4; k2++) { g.globalAlpha = 0.2 + k2 * 0.08; g.fillRect(0, y0 + 10 + k2 * 6, VW, VH); }
    g.globalAlpha = 1; for (let x = VW / 2 - body; x < VW / 2 + body; x += cw2) { const h = 12 * fbm(x * 0.03, now * 1.7) * (0.6 + 0.4 * Math.sin(x * 0.11 + now * 4)); g.fillRect(x, y0 + 30 - h, cw2, h + 4); }
    g.restore();
    if (!reduced && (ph === "live" || ph === "wake") && Math.random() < (Q.tier >= 1 ? 0.35 : 0.7)) { spark(VW / 2 + (Math.random() - 0.5) * body * 0.8, y0 + 18 + Math.random() * 12, (Math.random() - 0.5) * 26, -40 - Math.random() * 60, 0.8 + Math.random() * 0.7); S.tail = (S.tail || 0) + 1; }
  }
  /* (round 35, NK: "hay unas como ramas abajo de los ojos que no me convencen, tapan el cornicello": the red cracks are gone; the opening keeps its seam,
     snap, shockwave and embers) */
  const sideK = ph === "live" || ph === "wake" ? 1 : ph === "leave" ? 1 - k : 0;
  const behind = hornK > 0.001 && (ph === "live" || ph === "wake" || ph === "leave"); if (behind) g.globalCompositeOperation = "destination-over";   /* (round 35: once it is up, the fire burns behind the cornicello, not over its body) */
  drawFire(reduced ? 3.1 : now, fireH, null, sideK);   /* (round 32: the bubble has its own black; the fire no longer parts, it burns all the time) */
  if (behind) g.globalCompositeOperation = "source-over";
  const wt = S.waveT ? (now - S.waveT) / 0.75 : 1; S.wave = wt > 0 && wt < 1 ? 1 - wt : 0; drawWave(wt);
  if ((ph === "live" || ph === "wake") && !reduced) for (let q = 0; q < 2; q++) { if (Math.random() < 0.6) { const a = Math.random() * Math.PI * 2; spark(VW / 2 + Math.cos(a) * EW * (0.5 + Math.random() * 0.25), ECY + Math.sin(a) * eye.eh * (0.6 + Math.random() * 0.3), (Math.random() - 0.5) * 20, -26 - Math.random() * 46, 0.9 + Math.random() * 0.9); } }   /* embers round the eye */
  drawSparks(dt);
  if (S.fly) { const f = S.fly; g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(f.sc, f.sc); g.drawImage(dots, -dots.w / 2, -dots.h / 2, dots.w, dots.h); g.restore(); }
  if ((ph === "live" || ph === "wake" || ph === "pop") && !reduced && Math.random() < 0.35) spark(rect.left + rect.width * (0.2 + Math.random() * 0.6), rect.top + rect.height * 0.9, (Math.random() - 0.5) * 14, -30 - Math.random() * 40, 0.7 + Math.random() * 0.6);   /* embers where the symbol was */
  g.restore();
  /* the eye */
  ecv.style.transform = sh ? "translate(" + ((Math.random() - 0.5) * sh).toFixed(1) + "px," + ((Math.random() - 0.5) * sh).toFixed(1) + "px)" : "";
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
  S.on = false; S.phase = "off"; el.dataset.phase = "off"; NK.covered = false; root.classList.remove("boss-on", "boss-intro", "boss-gone", "boss-title"); parts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); dim.style.opacity = "0";
  if (NK.sfx) NK.sfx.fire(0); const f = S.gone; S.gone = null; if (f) f();
};
const sfx = (n) => { if (NK.sfx && !S.skipped) NK.sfx.play(n); };

/* ───────── the controls ───────── */
const play = (onReady) => {
  if (!el) return onReady && onReady();
  let seen = false; try { seen = sessionStorage.getItem("nk:boss") === "1"; } catch (e) {}
  S.tl = reduced ? TL.still : seen ? TL.again : TL.full;
  layout(); Object.assign(S, { on: true, leaving: false, t0: performance.now() / 1000, last: 0, fireH: 0, horn: 0, flare: 0, shake: 0, hit: 0, dropped: 0, landed: 0, snapped: 0, waveT: 0, flashT: 0, burst: 0, skipped: 0, woke: false, ready: onReady || null, typing: false, look: null, hornDraws: 0, tail: 0 });
  eye.open = 0; eye.openTo = 0; eye.mood("calm"); eye.drops = []; parts = []; zoomE = S.tl === TL.still ? 1 : 0; eye.lock = null; eye.fx.seam = eye.fx.glow = eye.fx.dil = 0;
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
    lookAt: (x, y) => { S.look = x == null ? null : { x, y }; },
    seek: (t) => { if (S.on && !S.leaving) S.t0 = performance.now() / 1000 - t; },   /* (for looking at one moment of the entrance: tests and screenshots) */ typing: (on) => { S.typing = !!on; eye.squint(!!on); if (on) eye.lookAt(null); },
    state: () => ({ rays: S.rays || 0, fill: S.fill || 0, look: S.look, hornDraws: S.hornDraws || 0, tail: S.tail || 0, cap: cap(), hornBox: (() => { const v = viewEye(); return { top: Math.round(v.y + (S.hornY || 0)), l: Math.round(v.x + 2 * v.sx), r: Math.round(v.x + 62 * v.sx), crown: Math.round(v.y + 15 * 1.75 * v.s + (S.hornY || 0)), eyeY: Math.round(ECY), body: Math.round(BODY * v.sx), bodyX: Math.round(v.x + SPOT[0] * v.sx) }; })(), ms: +(S.ms || 0).toFixed(2), hornY: +(S.hornY || 0).toFixed(1), wave: +(S.wave || 0).toFixed(3), fire: S.fire || { base: 0, side: 0, mid: 0 }, cracks: S.cracks || 0, sparks: parts.length, on: S.on, phase: S.phase, fireH: +S.fireH.toFixed(3), horn: +S.horn.toFixed(3), fly: S.fly ? { x: Math.round(S.fly.x), y: Math.round(S.fly.y) } : null, again: S.tl === TL.again })
  };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
