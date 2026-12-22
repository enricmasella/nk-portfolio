/* Solids: the pictures of the three modes as solid bodies in dense ASCII (the selector of the landing, the way into a mode and the 404 page).
   page     a slab with its lines of text, one of them being read
   tunnel   the stone ring of the worlds, with its worlds going round it
   chat     ???: its name, cut out of a block
   Every body is a cloud of surface points with their normals, worked out once per size; a frame turns them, keeps the nearest one of each cell
   (a depth buffer) and lights it: a white light from the upper left, a red one from the lower right. NK.art hands over here for these kinds. */
(() => {
"use strict";
const NK = window.NK, { clamp, lerp, hash, reduced, quality: Q } = NK, TAU = Math.PI * 2;
const norm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const KEY = norm(-0.42, -0.52, 0.78), RED = norm(0.78, 0.5, 0.3), FOC = 3.4;   /* FOC: the eye's distance, in heights of the picture */

/* ───────── bodies: flat lists of x, y, z, nx, ny, nz, tone (how light the stone is there), line (which line of text it belongs to, -1: none) ───────── */
const N = 8;
const quad = (out, o, a, b, n, s, tone) => {   /* a flat face: corner o, sides a and b, points every s */
  const la = Math.hypot(...a), lb = Math.hypot(...b), na = Math.max(1, Math.ceil(la / s)), nb = Math.max(1, Math.ceil(lb / s));
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const u = (i + 0.5) / na, v = (j + 0.5) / nb, q = tone ? tone(u, v) : null;
    out.push(o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v, n[0], n[1], n[2], q ? q[0] : 1, q ? q[1] : -1); }
};
const LINES = 9;
const slab = (s) => {
  const w = 0.6, h = 0.82, d = 0.11, x = -w / 2, y = -h / 2, z = d / 2, out = [];
  const text = (u, v) => {
    if (u < 0.1 || u > 0.9) return [0.62, -1];
    if (v > 0.09 && v < 0.19) return [u < 0.62 ? 0.02 : 0.62, -1];
    const k = Math.floor((v - 0.27) / 0.073), f = (v - 0.27) / 0.073 - k;
    return k >= 0 && k < LINES && f < 0.5 && u < 0.1 + 0.8 * (0.5 + 0.5 * hash(k, 3, 1)) ? [0.06, k] : [0.62, -1];
  };
  quad(out, [x, y, z], [w, 0, 0], [0, h, 0], [0, 0, 1], s, text); quad(out, [x, y, -z], [w, 0, 0], [0, h, 0], [0, 0, -1], s);
  quad(out, [x, y, -z], [0, 0, d], [0, h, 0], [-1, 0, 0], s); quad(out, [-x, y, -z], [0, 0, d], [0, h, 0], [1, 0, 0], s);
  quad(out, [x, y, -z], [w, 0, 0], [0, 0, d], [0, -1, 0], s); quad(out, [x, -y, -z], [w, 0, 0], [0, 0, d], [0, 1, 0], s);
  return new Float32Array(out);
};
const BLOCKS = 16;
const ring = (s) => {   /* a ring of stone blocks: the section is a rounded square, the joints are cut in */
  const R = 0.39, r = 0.085, na = Math.ceil((TAU * (R + r)) / s), nb = Math.ceil((TAU * r * 1.15) / s), out = [];
  for (let i = 0; i < na; i++) { const a = (i / na) * TAU, ca = Math.cos(a), sa = Math.sin(a), k = Math.floor((i / na) * BLOCKS), f = (i / na) * BLOCKS - k, cut = Math.min(f, 1 - f), joint = cut < 0.07, lift = 0.94 + 0.16 * hash(k, 5, 2);
    for (let j = 0; j < nb; j++) { const b = (j / nb) * TAU, cb = Math.cos(b), sb = Math.sin(b), sq = Math.pow(Math.pow(Math.abs(cb), 4) + Math.pow(Math.abs(sb), 4), -0.25), q = r * sq * (joint ? 0.72 : lift);
      const e = norm(Math.sign(cb) * Math.pow(Math.abs(cb), 3), Math.sign(sb) * Math.pow(Math.abs(sb), 3), 0);
      out.push(ca * (R + cb * q), sa * (R + cb * q), sb * q, ca * e[0], sa * e[0], e[1], joint ? 0.25 : 0.72 + 0.28 * hash(k, 9, 4), -1); } }
  return new Float32Array(out);
};
const ball = (s, r) => { const out = [], nv = Math.max(6, Math.ceil((Math.PI * r) / s));
  for (let i = 0; i < nv; i++) { const v = ((i + 0.5) / nv) * Math.PI, y = -Math.cos(v), q = Math.sin(v), nu = Math.max(4, Math.ceil((TAU * r * q) / s)); for (let j = 0; j < nu; j++) { const u = (j / nu) * TAU, x = Math.cos(u) * q, z = Math.sin(u) * q; out.push(x * r, y * r, z * r, x, y, z, 1, -1); } }
  return new Float32Array(out); };
const MARK = [".####.", "##..##", "....##", "...##.", "..##..", "..##..", "......", "..##.."];
const mark = (s) => {   /* one ? cut out of a block */
  const p = 0.76 / 8, d = 0.19, out = [], on = (c, r) => (MARK[r] || "")[c] === "#";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { if (!on(c, r)) continue; const x = (c - 3) * p, y = (r - 4) * p, z = d / 2, tone = () => [1, r === 7 ? 99 : -1];
    quad(out, [x, y, z], [p, 0, 0], [0, p, 0], [0, 0, 1], s, tone); quad(out, [x, y, -z], [p, 0, 0], [0, p, 0], [0, 0, -1], s, tone);
    if (!on(c - 1, r)) quad(out, [x, y, -z], [0, 0, d], [0, p, 0], [-1, 0, 0], s, tone);
    if (!on(c + 1, r)) quad(out, [x + p, y, -z], [0, 0, d], [0, p, 0], [1, 0, 0], s, tone);
    if (!on(c, r - 1)) quad(out, [x, y, -z], [p, 0, 0], [0, 0, d], [0, -1, 0], s, tone);
    if (!on(c, r + 1)) quad(out, [x, y + p, -z], [p, 0, 0], [0, 0, d], [0, 1, 0], s, tone); }
  return new Float32Array(out);
};

/* ───────── the scenes: which bodies, and where each one is at time t (body, x, y, z, yaw, pitch, roll, scale). fit: the picture's height, at most this many times its width ───────── */
const SCENES = {
  page: { fit: 1.25, make: (s) => [slab(s)], pose: (t, P) => { P(0, 0, 0, 0, -0.5 + 0.34 * Math.sin(t * 0.55), 0.16 + 0.05 * Math.sin(t * 0.4), -0.04, 1.06); }, line: (t) => Math.floor(t * 1.3) % LINES },
  tunnel: { fit: 0.74, make: (s) => [ring(s), ball(s, 0.075), ball(s, 0.05), ball(s, 0.13)], pose: (t, P) => {
    P(0, 0, 0, 0, 0.32 + 0.12 * Math.sin(t * 0.4), 0.98 + 0.06 * Math.sin(t * 0.33), t * 0.22, 1.1);
    P(3, 0, 0, 0, t * 0.5, 0, 0, 1);
    for (let k = 0; k < 4; k++) { const a = t * (0.5 - k * 0.05) + k * 1.7, q = 0.56 + 0.02 * k; P(k % 2 ? 2 : 1, Math.cos(a) * q, -Math.sin(a) * q * 0.42 + Math.cos(a) * 0.12, Math.sin(a) * q * 0.9, 0, 0, 0, 1); } } },
  chat: { fit: 0.64, make: (s) => [mark(s)], pose: (t, P) => {
    P(0, -0.56, 0, -0.75, 0.3 + 0.2 * Math.sin(t * 0.7 - 0.9), 0.05, 0.05, 0.92);
    P(0, 0.56, 0, -0.75, -0.3 + 0.2 * Math.sin(t * 0.7 + 0.9), 0.05, -0.05, 0.92);
    P(0, 0, 0.02 * Math.sin(t * 1.1), 0.25, 0.42 * Math.sin(t * 0.7), 0.08, 0, 1.04); }, line: () => 99 }
};

const art = (canvas, kind) => {
  const SC = SCENES[kind], x = canvas.getContext("2d");
  let W = 0, H = 0, A = null, cols = 0, rows = 0, cw = 1, ch = 1, D = null, HT = null, ZB = null, bodies = null, last = -9, lastM = -1, lastL = 0, IB = null, LO = null, side = 0.6, inst = 0, px = 0, py = 0, tx = 0, ty = 0, glow = 0, hot = 0, U = 1, curLine = -1, tier = -1;
  const size = () => {
    const d = Q.dpr, w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (w === W && h === H && A && A.d === d && tier === Q.tier)) return; W = w; tier = Q.tier; H = h; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0);
    A = NK.glyphs(Q.tier >= 2 ? 6 : H < 200 ? 4 : 5, false, true); cols = Math.max(12, Math.round(W / A.cw)); rows = Math.max(8, Math.round(H / A.ch)); cw = W / cols; ch = H / rows;
    D = new Float32Array(cols * rows); HT = new Uint8Array(cols * rows); ZB = new Float32Array(cols * rows); IB = new Uint8Array(cols * rows); LO = null; U = Math.min(H, W * SC.fit); bodies = SC.make((Math.min(cw, ch) / U) * 0.74); self.pts = null;   /* (a little under a cell apart: what comes near grows) */
    if (lastM >= 0) { const t = last; last = -9; self.draw(t, lastM); }   /* a new size empties the canvas: the same picture again */
  };
  const put = (b, X, Y, Z, yaw, pitch, roll, s) => {   /* one body: turned about z (roll), x (pitch), y (yaw), then the whole picture leans to the pointer */
    const P = bodies[b], yw = yaw + px * 0.5, pt = pitch - py * 0.2, cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pt), sp = Math.sin(pt), cy = Math.cos(yw), sy = Math.sin(yw), redK = 0.5 + 0.75 * glow;
    const m00 = cy * cr + sy * sp * sr, m01 = -cy * sr + sy * sp * cr, m02 = sy * cp, m10 = cp * sr, m11 = cp * cr, m12 = -sp, m20 = -sy * cr + cy * sp * sr, m21 = sy * sr + cy * sp * cr, m22 = cy * cp, me = inst++;
    for (let i = 0; i < P.length; i += N) {
      const a = P[i] * s, c = P[i + 1] * s, e = P[i + 2] * s, z = m20 * a + m21 * c + m22 * e + Z, k = FOC / (FOC - z), wx = m00 * a + m01 * c + m02 * e + X, wy = m10 * a + m11 * c + m12 * e + Y;
      const nx = P[i + 3], ny = P[i + 4], nz = P[i + 5], n0 = m00 * nx + m01 * ny + m02 * nz, n1 = m10 * nx + m11 * ny + m12 * nz, n2 = m20 * nx + m21 * ny + m22 * nz;
      if (n2 * (FOC - z) - n0 * wx - n1 * wy <= 0) continue;   /* it looks away */
      const C = ((wx * k * U + W / 2) / cw) | 0, R = ((wy * k * U + H / 2) / ch) | 0; if (C < 0 || R < 0 || C >= cols || R >= rows) continue;
      const j = R * cols + C; if (z <= ZB[j]) continue; ZB[j] = z; IB[j] = me;
      const w = Math.max(0, n0 * KEY[0] + n1 * KEY[1] + n2 * KEY[2]), r = Math.max(0, n0 * RED[0] + n1 * RED[1] + n2 * RED[2]) * redK, tone = P[i + 6], own = P[i + 7] >= 0 && P[i + 7] === curLine, wv = tone * (0.1 + 0.9 * w), rv = tone * r * 0.95;
      D[j] = clamp(own ? 0.75 + 0.2 * w : Math.max(wv, rv), 0.05, 0.97); HT[j] = own || rv > wv ? 1 : 0;
    }
  };
  const order = () => {   /* when each cell comes loose (0..1) */
    LO = new Float32Array(cols * rows); for (let i = 0; i < LO.length; i++) { const c = i % cols, r = (i / cols) | 0, a = Math.abs((((Math.atan2(((r + 0.5) * ch - H / 2) / 0.6, (c + 0.5) * cw - W / 2) - side) % TAU) + TAU * 1.5) % TAU - Math.PI) / Math.PI; LO[i] = 0.02 + 0.98 * (0.5 * a + 0.5 * hash(c, r, 17)); }
  };
  const self = {
    /* where the pointer is over it (-1..1 each way), and whether it is the one pointed at */
    fit: size,
    aim(ax, ay, on) { tx = ax; ty = ay; hot = on ? 1 : 0; },
    /* it is about to come apart (stage.js): from which side (an angle; the nearest cells go first, a little at random). Its cells as they are now, 6 numbers each:
       x, y, density, red, when it goes (0..1), which body it is of (0 the ring, 1 the one in the middle, 2.. the worlds) */
    loosen(from) {
      side = from; LO = null; if (!W) return null; order(); const out = [];
      for (let i = 0; i < D.length; i++) if (D[i] > 0.05) out.push(((i % cols) + 0.5) * cw, (((i / cols) | 0) + 0.5) * ch, D[i], HT[i], LO[i], IB[i]);
      return Float32Array.from(out);
    },
    /* t: seconds; m (0..1): how formed the picture is, cell by cell; gone (0..1): how much of it has come loose (burn: each cell goes red first) */
    draw(t, m = 1, gone = 0, burn = false) {
      if (!W || (m === lastM && gone === lastL && Math.abs(t - last) < 0.024 && t !== last) || (m === lastM && gone === lastL && t === last && glow === hot)) return;   /* about 40 times a second is enough; standing still (reduced motion), once */
      const dt = clamp(t - last, 0, 0.1), k = reduced ? 1 : 1 - Math.exp(-dt * 7); last = t; lastM = m; lastL = gone;
      px = lerp(px, tx, k); py = lerp(py, ty, k); glow = Math.abs(hot - glow) < 0.01 ? hot : lerp(glow, hot, k);
      D.fill(0); HT.fill(0); ZB.fill(-9); curLine = SC.line ? SC.line(t) : -1; inst = 0; SC.pose(t, put); if (!self.pts) { self.pts = []; for (let i = 0; i < D.length; i++) if (D[i] > 0.12) self.pts.push(((i % cols) + 0.5) * cw, (((i / cols) | 0) + 0.5) * ch, D[i], HT[i]); }   /* (its cells, for the characters of the hero that come to form it) */
      if (m < 1) { const tk = Math.floor(t * 8); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, q = NK.morph(m, c, r, cols, rows, 2); if (q === 0) D[i] = 0; else if (q === 2) { const hh = hash(c, r, tk); D[i] = hh > 0.35 ? 0.3 + 0.6 * hash(c, r, tk + 5) : 0; HT[i] = hh > 0.86 ? 1 : 0; } } }
      const tkB = Math.floor(t * 14); if (gone > 0 && !LO) order(); if (gone > 0) for (let i = 0; i < D.length; i++) { if (LO[i] <= gone) D[i] = 0; else if (burn && D[i] > 0 && LO[i] < gone + 0.14) { HT[i] = 1; D[i] = 0.35 + 0.6 * hash(i, tkB, 7); } }
      x.clearRect(0, 0, W, H); NK.stamp(x, A, D, HT, cols, rows, cw, ch);
    }
  };
  if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); size(); NK.onQuality(size);
  return self;
};
NK.solids = { kinds: Object.keys(SCENES), art };
})();
