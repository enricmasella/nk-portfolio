/* The boss of the chat mode (round 31). NK: "cuando le des al modo chat y le des a continue, la pantalla se atenúa y, como en los videojuegos cuando aparece un
   boss final, el símbolo de arriba a la izquierda usa su fuego para propulsarse hacia arriba, se sale de la pantalla, cae en picado dando una vuelta y se sale
   por abajo, y por último todo empieza a arder en fuego ASCII y popea el cornicello... se le abre un ojo".
   One canvas over the whole page draws the flying symbol, its exhaust, the fire and the big cornicello behind; the eye (eye.js) has its own canvas on top.
   The way in is a timeline of phases: dim, thrust, dive, blaze, pop, wake, then live. A click, Esc, Enter or Space skips it; the second time in a session it
   is short; with reduced motion it is a fade. The way out: the eye shuts, the cornicello sinks, the fire falls, the symbol drops back into its corner. */
(() => {
"use strict";
const NK = window.NK; if (!NK || !NK.Eye) return;
const { clamp, lerp, smooth: W, reduced } = NK, Q = NK.quality, root = document.documentElement, $ = NK.$;

const TL = {
  full: [["dim", 0.5], ["thrust", 0.9], ["dive", 1.2], ["blaze", 1.2], ["pop", 0.7], ["zoom", 1.0], ["wake", 0.9]],
  short: [["dim", 0.25], ["blaze", 0.5], ["pop", 0.3], ["zoom", 0.45], ["wake", 0.4]],
  still: [["dim", 0.3], ["pop", 0.5], ["wake", 0.4]]
};
const S = { on: false, phase: "off", tl: TL.full, t0: 0, t: 0, len: 0, leaving: false, l0: 0, fireH: 0, horn: 0, hornY: 0, fly: null, shake: 0, flare: 0, ready: null, gone: null, woke: false, wakeFns: [] };
let el, dim, cv, g, ecv, eye, fireA = null, dots = null, parts = [], zoomE = 1;
let ECY = 0, VW = 0, VH = 0, EW = 0, EX = 0, EY = 0, HW = 0, HH = 0, HX = 0, HY = 0, fcw = 9, fch = 15, fcols = 0, frows = 0;

const FIRE = ["rgba(115,8,8,.55)", "rgba(205,18,18,.75)", "rgba(255,48,28,.86)", "rgba(255,128,62,.92)"];
const rnd = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.65 * vn(x, y) + 0.35 * vn(x * 2.1 + 7.3, y * 2.1 + 3.1);

/* ───────── sizes: the eye in the middle, the cornicello behind it (bigger than the screen), the fire's cells ───────── */
const layout = () => {
  VW = NK.VW; VH = NK.VH; const d = Q.dpr;
  cv.width = Math.round(VW * d); cv.height = Math.round(VH * d); cv.style.width = VW + "px"; cv.style.height = VH + "px";
  EW = Math.round(NK.tall ? VW * 0.84 : Math.min(VW * 0.62, VH * 1.25, 1000));
  const cy = (ECY = VH * (NK.tall ? 0.3 : NK.short ? 0.36 : 0.38));
  const fsE = clamp(Math.round((EW / 118) * 2) / 2, 4.5, 7.5) + (Q.tier >= 2 ? 1 : 0); eye.size(EW, fsE); hFs = fsE;
  EX = Math.round((VW - EW) / 2 / eye.cw) * eye.cw; EY = Math.round((cy - eye.eh / 2) / eye.ch) * eye.ch;   /* (the eye's characters sit on the cornicello's own grid: one surface) */
  ecv.style.left = EX + "px"; ecv.style.top = EY + "px";
  HH = VH * (NK.tall ? 1.05 : 1.4); HW = (HH * 64) / 161; HX = VW / 2 - (HW * 33) / 64; HY = cy - HH * ((30 * 1.75) / 161);
  fcw = NK.tall ? 8 : 8.5; fch = Math.round(fcw * 1.6); if (Q.tier) { fcw *= 1.3; fch *= 1.3; }
  fcols = Math.ceil(VW / fcw); frows = Math.ceil(VH / fch); fireA = null; dots = null; hA = null;
};
/* the big cornicello (round 31, NK: "el cornicello tiene que ser más grande, el ojo tendría que estar dentro"): it pops whole, then the view closes in
   on its body under the crown until the eye fits inside it. It is drawn every frame as a grid of characters sampled from the symbol's own grid
   (so it stays fine-grained however close we are), dim: the eye is the face. Views: s = px per unit of the symbol (a cell is 1 wide, 1.75 high), x/y = its top left */
const SPOT = [33.5, 42.5 * 1.75], BODY = 25;   /* where the eye opens: the body under the crown, 25 cells wide */
const viewWhole = () => { const s = (VH * 0.92) / 161; return { s, x: VW / 2 - 33 * s, y: VH * 0.04 }; };
const viewEye = () => { const s = (EW * 1.08) / BODY; return { s, x: VW / 2 - SPOT[0] * s, y: ECY - SPOT[1] * s }; };
const viewAt = (e) => { const a = viewWhole(), b = viewEye(), s = a.s * Math.pow(b.s / a.s, e), px = lerp(a.x + SPOT[0] * a.s, VW / 2, e), py = lerp(a.y + SPOT[1] * a.s, ECY, e); return { s, x: px - SPOT[0] * s, y: py - SPOT[1] * s }; };
let hA = null, hD = null, hcols = 0, hrows = 0, hKey = "", hC = null, hFs = 7.5;
const drawHorn = (v, k, dy) => {
  const { SRC, GC, GR } = NK.logoMark;
  if (!hA || !hA.ok) { hA = NK.glyphs(hFs); hcols = Math.ceil(VW / hA.cw); hrows = Math.ceil(VH / hA.ch); hD = new Float32Array(hcols * hrows); hKey = ""; }
  if (!hC) { hC = document.createElement("canvas"); }
  const eyeIn = W(0.7, 1, zoomE), key = v.s.toFixed(3) + "|" + v.x.toFixed(1) + "|" + (v.y + dy).toFixed(1) + "|" + k.toFixed(2) + "|" + eyeIn.toFixed(2);
  if (key !== hKey) {   /* (only when the view or the light changes: while ??? talks it is one picture) */
    hKey = key; const cw = hA.cw, ch = hA.ch, gain = 0.6 * k;
    for (let r = 0; r < hrows; r++) { const vv = ((r + 0.5) * ch - v.y - dy) / v.s / 1.75 - 0.5;
      for (let c = 0; c < hcols; c++) { const u = ((c + 0.5) * cw - v.x) / v.s - 0.5, i = r * hcols + c;
        if (u < -1 || vv < -1 || u > GC || vv > GR) { hD[i] = 0; continue; }
        const x0 = Math.floor(u), y0 = Math.floor(vv), fx = u - x0, fy = vv - y0, at = (x, y) => (x < 0 || y < 0 || x >= GC || y >= GR ? 0 : SRC[y * GC + x]);
        const val = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
        let o = val < 0.1 ? 0 : Math.min(0.92, (0.18 + 0.82 * val) * gain * (0.8 + 0.4 * rnd(c, r)));
        if (o && eyeIn > 0.01) {   /* the socket: darker as it nears the eye (it is set into the horn), a brow of light over it */
          const ex = ((c + 0.5) * cw - VW / 2) / (EW * 0.56), ey = ((r + 0.5) * ch - ECY) / (EW * 0.25), dd = Math.hypot(ex, ey);
          o *= 1 - eyeIn * 0.7 * (1 - W(0.82, 1.35, dd)); if (ey < 0) o = Math.min(0.95, o + eyeIn * 0.22 * Math.exp(-Math.pow((dd - 1.45) / 0.16, 2)));
        }
        hD[i] = o; } }
    const d = Q.dpr; if (hC.width !== cv.width || hC.height !== cv.height) { hC.width = cv.width; hC.height = cv.height; }
    const x = hC.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, VW, VH); NK.stamp(x, hA, hD, null, hcols, hrows, hA.cw, hA.ch, 0.05);
  }
  g.drawImage(hC, 0, 0, VW, VH);
};
/* the small symbol, as in the corner (white dots), to fly */
const bakeDots = (h) => {
  const { DOTS } = NK.logoMark, w = h * 0.3975, d = Q.dpr, c = document.createElement("canvas"); c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
  const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); const cw = w / DOTS.c, ch = h / DOTS.r;
  for (let j = 0; j < DOTS.r; j++) for (let i = 0; i < DOTS.c; i++) { const v = DOTS.d[j * DOTS.c + i]; if (v < 0.07) continue; x.fillStyle = "rgba(255,255,255," + (0.2 + 0.8 * v).toFixed(3) + ")"; x.fillRect(i * cw + cw * 0.06, j * ch + ch * 0.07, cw * 0.88, ch * 0.86); }
  c.w = w; c.h = h; return c;
};

/* ───────── the fire: a bed that rises from the bottom (fireH: 0 none .. 1.15 over the top), eaten into tongues by noise; one GPU draw ───────── */
const drawFire = (t, H, q) => {
  if (H <= 0.005) return;
  if (!fireA || !fireA.ok) fireA = NK.charAtlas("700", +(fch * 0.9).toFixed(1), NK.RAMP, FIRE);
  const buf = NK.glyphBuf(fcols * frows * 4); let m = 0;
  /* tongues: every column has its own height, moving; inside a tongue the noise rises; the base is hot, the tips are dark red */
  const fh = new Float32Array(fcols); let top = 1;
  for (let i = 0; i < fcols; i++) { fh[i] = H * (0.6 + 0.55 * fbm(i * 0.06 + 3.3, t * 0.55)) + 0.035 * Math.sin(i * 0.47 + t * 3.1); if (fh[i] > top) top = fh[i]; }
  const j0 = Math.max(0, Math.floor(frows * (1 - Math.min(1.25, Math.max(H, top)))) - 1);
  for (let j = j0; j < frows; j++) {
    const h = 1 - (j + 0.5) / frows, y = (j + 0.5) * fch;
    for (let i = 0; i < fcols; i++) {
      const f = fh[i]; if (h >= f) continue;
      const r = h / f, nz = fbm(i * 0.21 + 0.7 * Math.sin(j * 0.09 + t * 1.2), (j + t * 9) * 0.1);
      let v = (1 - r * r) * (0.3 + 0.95 * nz);
      if (q) { const x = (i + 0.5) * fcw, dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom); v *= 0.12 + 0.88 * W(0, 70, Math.hypot(dx, dy)); }   /* (the fire parts round the words) */
      if (v < 0.16) continue; v = Math.min(1, v);
      buf[m++] = i * fcw; buf[m++] = j * fch; buf[m++] = 1 + Math.min(8, (v * 8.99) | 0); buf[m++] = Math.max(0, Math.min(3, Math.round((1 - r) * 3 * (0.55 + 0.45 * v))));
    }
  }
  if (!NK.glyphQuads(g, fireA, buf, m, fcw, fch, VW, VH)) for (let k = 0; k < m; k += 4) fireA.put(g, buf[k + 2], buf[k + 3], buf[k] + fcw / 2, buf[k + 1] + fch / 2);
};
/* sparks: the exhaust of the flying symbol and the embers in the empty corner */
const spark = (x, y, vx, vy, life) => { if (parts.length < 260) parts.push({ x, y, vx, vy, life, max: life }); };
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
  else if (ph === "thrust" || ph === "dive") {
    if (!dots) dots = bakeDots(rect.height);
    let x, y, rot = 0, sc = 1;
    if (ph === "thrust") {   /* it shakes as its fire grows, then shoots up */
      const k1 = W(0, 0.35, k), k2 = W(0.3, 1, k); x = rect.left + rect.width / 2 + (1 - k2) * (Math.random() - 0.5) * 5 * k1; y = rect.top + rect.height / 2 - ease3(k2) * (rect.top + rect.height * 2.4 + 140);
      const n = 2 + ((k1 * 5) | 0); for (let q = 0; q < n; q++) spark(x + (Math.random() - 0.5) * rect.width * 0.4, y + rect.height * 0.46, (Math.random() - 0.5) * 60, 260 + Math.random() * 380 * (0.4 + k2), 0.35 + Math.random() * 0.35);
    } else {   /* back from the top, spinning once, closer and closer, out by the bottom */
      const e = k * k; x = lerp(VW * 0.3, VW * 0.64, e); y = lerp(-dots.h * 2.5, VH + dots.h * 4.5, e); rot = Math.PI * 2 * W(0.05, 0.9, k); sc = lerp(1, 3.4, e);
      for (let q = 0; q < 4; q++) spark(x + (Math.random() - 0.5) * dots.w * sc, y - dots.h * sc * 0.3, (Math.random() - 0.5) * 80, -120 - Math.random() * 220, 0.4 + Math.random() * 0.4);
      if (k > 0.97 && !S.hit) { S.hit = 1; S.shake = 1; }
    }
    S.fly = { x, y, rot, sc }; fireH = 0; hornK = 0;
  } else if (ph === "blaze") { fireH = 1.7 * W(0, 1, k); hornK = 0; }
  else if (ph === "pop") { fireH = lerp(S.tl === TL.still ? 0.34 : 1.7, 0.4, W(0.1, 1, k)); hornK = clamp(back(clamp(k / 0.85))); zoomE = S.tl === TL.still ? 1 : 0; eye.openTo = 0; }
  else if (ph === "zoom") { fireH = 0.4 - 0.06 * k; hornK = 1; const e = W(0, 1, k); zoomE = e * e * (3 - 2 * e); eye.openTo = 0; }
  else if (ph === "wake") { fireH = 0.34; hornK = 1; zoomE = 1; eye.openTo = 1; }
  else if (ph === "live") { fireH = 0.34; hornK = 1; zoomE = 1; eye.openTo = 1; }
  else if (ph === "leave") {   /* the way out */
    eye.openTo = 0; hornK = 1 - W(0.2, 0.7, k); hornY = W(0.2, 0.75, k) * VH * 0.5; fireH = lerp(0.3, 0, W(0.35, 0.85, k)); dimK = 1 - W(0.55, 1, k);
    if (k > 0.55 && !S.dropped) { S.dropped = 1; dropLogo(); }
    if (k >= 1) { stop(); return; }
  }
  if (ph === "live" || ph === "wake") { S.flare = Math.max(0, S.flare - dt * 0.45); fireH += 0.48 * S.flare * (0.85 + 0.15 * Math.sin(now * 13)); }
  S.fireH = fireH; S.horn = hornK; S.hornY = hornY;
  if (reduced) S.shake = 0;
  S.shake = Math.max(0, S.shake - dt * 2.2); const sh = S.shake * S.shake * 14 + (eye.m.anger > 0.9 && !reduced ? eye.m.shake * 3 : 0);
  dim.style.opacity = (0.86 * dimK).toFixed(3);

  /* draw */
  g.setTransform(Q.dpr, 0, 0, Q.dpr, 0, 0); g.clearRect(0, 0, VW, VH);
  g.save(); if (sh) g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  if (hornK > 0.001) {   /* the cornicello: it pops (scale), then the view closes in on its body */
    const v = viewAt(zoomE), ps = ph === "pop" && S.tl !== TL.still ? 0.6 + 0.4 * hornK : 1, c0 = [VW / 2, VH * 0.5];
    drawHorn({ s: v.s * ps, x: c0[0] + (v.x - c0[0]) * ps, y: c0[1] + (v.y - c0[1]) * ps }, Math.min(1, hornK), hornY);
  }
  const talk = NK.stage && NK.stage.talk; if (talk && (!S.br || NK.fno % 20 === 0)) { const b = $("#chat .chatx__box"); S.br = b ? b.getBoundingClientRect() : null; } if (!talk) S.br = null;   /* (the words' box, read now and then: reading it every frame while they are typed in forces a layout) */
  const br = S.br;
  if (br && hornK > 0.001) {   /* the cornicello fades out above the words, so they read clean (no panel: round 13) */
    g.save(); g.globalCompositeOperation = "destination-out"; for (let k2 = 0; k2 < 6; k2++) { g.globalAlpha = 0.16 + k2 * 0.04; g.fillRect(0, br.top - 60 + k2 * 10, VW, VH); } g.restore();
  }
  drawFire(reduced ? 3.1 : now, fireH, br);
  drawSparks(dt);
  if (S.fly) { const f = S.fly; g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.scale(f.sc, f.sc); g.drawImage(dots, -dots.w / 2, -dots.h / 2, dots.w, dots.h); g.restore(); }
  if ((ph === "live" || ph === "wake" || ph === "pop") && !reduced && Math.random() < 0.35) spark(rect.left + rect.width * (0.2 + Math.random() * 0.6), rect.top + rect.height * 0.9, (Math.random() - 0.5) * 14, -30 - Math.random() * 40, 0.7 + Math.random() * 0.6);   /* embers where the symbol was */
  g.restore();
  /* the eye */
  ecv.style.transform = sh ? "translate(" + ((Math.random() - 0.5) * sh).toFixed(1) + "px," + ((Math.random() - 0.5) * sh).toFixed(1) + "px)" : "";
  const eyeOn = ph === "wake" || ph === "live" || ph === "leave", eo = ph === "leave" ? 1 - W(0.25, 0.55, k) : ph === "wake" ? W(0, 0.25, k) : 1;
  ecv.style.visibility = eyeOn ? "" : "hidden"; ecv.style.opacity = eo.toFixed(3);   /* (the eye shows once the cornicello is there: before, it is a closed seam) */
  if (eyeOn) {
    const m = NK.mouse, on = m && (NK.touch || m.moved); if (!S.typing) eye.lookAt(on ? (NK.touch ? m.sx : m.x) : null, on ? (NK.touch ? m.sy : m.y) : null);   /* (a phone: the finger, or the tilt) */
    eye.frame(now, EX, EY);
  }
  S.ms = (S.ms || 0) * 0.9 + (performance.now() - fs0) * 0.1;
};
const onPhase = (ph) => {
  if (ph === "thrust" || (ph === "blaze" && S.tl !== TL.full) || (ph === "pop" && S.tl === TL.still)) root.classList.add("boss-gone");
  if (ph === "wake" && !S.woke) { S.woke = true; S.wakeFns.forEach((f) => { try { f(); } catch (e) {} }); }
  if (ph === "live") { root.classList.remove("boss-intro"); try { sessionStorage.setItem("nk:boss", "1"); } catch (e) {} const f = S.ready; S.ready = null; if (f) setTimeout(f, 0); }   /* (next turn: the key that skipped must not also leave) */
};
const dropLogo = () => {
  root.classList.remove("boss-gone"); const a = $(".logo"); if (!a || reduced) return;
  a.classList.remove("logo--drop"); void a.offsetWidth; a.classList.add("logo--drop"); setTimeout(() => a.classList.remove("logo--drop"), 900);
};
const stop = () => {
  S.on = false; S.phase = "off"; el.dataset.phase = "off"; NK.covered = false; root.classList.remove("boss-on", "boss-intro", "boss-gone"); parts = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); dim.style.opacity = "0";
  const f = S.gone; S.gone = null; if (f) f();
};

/* ───────── the controls ───────── */
const play = (onReady) => {
  if (!el) return onReady && onReady();
  let seen = false; try { seen = sessionStorage.getItem("nk:boss") === "1"; } catch (e) {}
  S.tl = reduced ? TL.still : seen ? TL.short : TL.full;
  layout(); Object.assign(S, { on: true, leaving: false, t0: performance.now() / 1000, last: 0, fireH: 0, horn: 0, flare: 0, shake: 0, hit: 0, dropped: 0, woke: false, ready: onReady || null, typing: false });
  eye.open = 0; eye.openTo = 0; eye.mood("calm"); eye.drops = []; parts = []; zoomE = S.tl === TL.still ? 1 : 0;
  root.classList.add("boss-on", "boss-intro"); S.phase = ""; frame();
};
const skip = () => {
  if (!S.on || S.leaving || S.phase === "live") return;
  const total = S.tl.reduce((a, p) => a + p[1], 0); S.t0 = performance.now() / 1000 - total - 0.01; S.horn = 1; eye.open = 1; eye.openTo = 1; parts = [];
  root.classList.add("boss-gone"); if (!S.woke) { S.woke = true; S.wakeFns.forEach((f) => { try { f(); } catch (e) {} }); }
  frame();
};
const leave = (onGone) => {
  if (!S.on) return onGone && onGone();
  if (S.leaving) { S.gone = onGone || S.gone; return; }
  S.leaving = true; S.l0 = performance.now() / 1000; S.gone = onGone || null; S.ready = null; root.classList.remove("boss-intro");
};

const init = () => {
  el = $("#boss"); if (!el) return;
  dim = $(".boss__dim", el); cv = $(".boss__cv", el); ecv = $(".boss__eye", el); if (!dim || !cv || !ecv || !NK.logoMark) { el = null; return; }
  g = cv.getContext("2d"); eye = new NK.Eye(ecv);
  NK.onFrame(frame); NK.onResize(() => { if (S.on) layout(); }); NK.onQuality(() => { if (S.on) layout(); });
  el.addEventListener("click", skip);
  document.addEventListener("keydown", (e) => { if (!S.on || S.leaving || S.phase === "live") return; if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);
  NK.boss = {
    play, skip, leave, eye, onWake: (f) => S.wakeFns.push(f),
    flare: () => { S.flare = 1; },
    seek: (t) => { if (S.on && !S.leaving) S.t0 = performance.now() / 1000 - t; },   /* (for looking at one moment of the entrance: tests and screenshots) */ typing: (on) => { S.typing = !!on; eye.squint(!!on); if (on) eye.lookAt(null); },
    state: () => ({ ms: +(S.ms || 0).toFixed(2), on: S.on, phase: S.phase, fireH: +S.fireH.toFixed(3), horn: +S.horn.toFixed(3), fly: S.fly ? { x: Math.round(S.fly.x), y: Math.round(S.fly.y) } : null, short: S.tl === TL.short })
  };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
