/* The eye of ??? (round 31): the chat mode's mascot is the cornicello, and what lives in it is one eye, drawn in characters every frame.
   It is made here from nothing (inspired by an ASCII eye NK showed, not copied from it): a white ball with red veins, a red iris of fibres,
   a black pupil with a glint, lids that blink, squint and frown, skin around it, and blood that runs from the lower lid when it is angry.
   Everything it does is a few numbers eased toward targets: where it looks, how open it is, how angry, how much it laughs.
   NK.Eye(canvas) draws into its own canvas; the caller places the canvas (boss.js) and tells it what to feel. */
(() => {
"use strict";
const NK = window.NK; if (!NK || !NK.stamp) return;
const { clamp, smooth } = NK, Q = NK.quality;

const rnd = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const ease = (a, b, k) => a + (b - a) * k;
const bump = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t));

/* ───────── the veins: drawn once as lines on a small canvas (branches that start at the corners and the lids and thin out toward the iris), read back as a map ───────── */
const VW = 520, VH = 240, VX = 1.25, VY = 0.56;   /* the map covers X in [-VX, VX], Y in [-VY, VY] (the eye's own units: X is -1..1 across) */
const veinMap = (() => {
  let M = null;
  return () => {
    if (M) return M;
    const c = document.createElement("canvas"); c.width = VW; c.height = VH; const g = c.getContext("2d");
    const px = (X) => ((X + VX) / (2 * VX)) * VW, py = (Y) => ((Y + VY) / (2 * VY)) * VH;
    let s = 7; const R = () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
    g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineJoin = "round";
    const grow = (X, Y, ang, w, len, depth) => {
      g.beginPath(); g.moveTo(px(X), py(Y));
      for (let k = 0; k < len; k++) {
        ang += (R() - 0.5) * 1.1; X += Math.cos(ang) * 0.026; Y += Math.sin(ang) * 0.026;
        g.lineTo(px(X), py(Y));
        if (depth < 3 && R() < 0.2) { g.lineWidth = w; g.stroke(); grow(X, Y, ang + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.7), w * 0.6, (len - k) * 0.7, depth + 1); g.beginPath(); g.moveTo(px(X), py(Y)); }
        w *= 0.965;
      }
      g.lineWidth = Math.max(0.7, w); g.stroke();
    };
    for (let i = 0; i < 12; i++) {   /* from the two corners, and from under the lids, toward the middle */
      const side = i % 2 ? 1 : -1, fromLid = i % 3 === 0;
      const X = fromLid ? (R() - 0.5) * 1.4 : side * (0.86 + R() * 0.12), Y = fromLid ? (R() < 0.5 ? -0.24 : 0.22) : (R() - 0.5) * 0.3;
      const ang = fromLid ? (Y < 0 ? 1.2 : -1.2) + (R() - 0.5) * 0.8 : side < 0 ? (R() - 0.5) * 0.9 : Math.PI + (R() - 0.5) * 0.9;
      grow(X, Y, ang, 1.3 + R() * 1.1, 12 + R() * 16, 0);
    }
    const d = g.getImageData(0, 0, VW, VH).data; M = new Float32Array(VW * VH);
    for (let i = 0; i < M.length; i++) M[i] = d[i * 4 + 3] / 255;
    return M;
  };
})();
const veinAt = (M, X, Y) => { const i = ((X + VX) / (2 * VX)) * VW, j = ((Y + VY) / (2 * VY)) * VH; if (i < 0 || j < 0 || i >= VW - 1 || j >= VH - 1) return 0; return M[(j | 0) * VW + (i | 0)]; };

/* ───────── the eye ─────────
   Moods (mood(name, ms)): calm, amused (a little smile under it), laugh (a crescent that shakes), angry (the lid comes down slanted, the pupil
   shrinks, the veins swell), rage (angry, and it bleeds and shakes), summon (rage, and the iris burns: boss.js raises the fire). */
const MOODS = {
  calm: { anger: 0, laugh: 0, blood: 0, glow: 0, shake: 0, dil: 0 },
  amused: { anger: 0, laugh: 0.38, blood: 0, glow: 0, shake: 0, dil: 0.08 },
  laugh: { anger: 0, laugh: 1, blood: 0, glow: 0.2, shake: 1, dil: 0.1 },
  angry: { anger: 0.75, laugh: 0, blood: 0, glow: 0.25, shake: 0.15, dil: -0.18 },
  rage: { anger: 1, laugh: 0, blood: 1, glow: 0.55, shake: 0.6, dil: -0.28 },
  summon: { anger: 1, laugh: 0, blood: 0.6, glow: 1, shake: 0.9, dil: -0.34 }
};

class Eye {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext("2d");
    this.open = 0; this.openTo = 0;              /* how open the lids are (0 shut, 1 open) */
    this.gx = 0; this.gy = 0; this.tx = 0; this.ty = 0; this.nextSac = 0;   /* where it looks (eye units) and where it wants to */
    this.sq = 0; this.sqTo = 0;                    /* squint: looking at what you type */
    this.m = Object.assign({}, MOODS.calm); this.mTo = MOODS.calm; this.moodName = "calm"; this.moodUntil = 0;
    this.blinkAt = 0; this.nextBlink = 2.5; this.drops = []; this.t = 0; this.lastT = 0; this.jx = 0; this.jy = 0; this.look = null;
    this.w = 0; this.h = 0; this.fx = { dil: 0, glow: 0, seam: 0 }; this.lock = null; this.glitch = 0; this.bands = [];
  }
  /* w: the eye's width (css px); the canvas is w wide and the eye's height plus room for the blood below */
  size(w, fsIn) {
    const d = Q.dpr, fs = fsIn || clamp(Math.round((w / 118) * 2) / 2, 4.5, 7.5) + (Q.tier >= 2 ? 1 : 0);   /* (about 200 characters across, whatever the size; the slowest devices a little coarser) */
    this.w = Math.round(w); this.eh = Math.round(w * 0.6); this.h = Math.round(this.eh * 1.6);   /* (round 32: rounder: 0.6 as tall as wide, was 0.44) */
    this.c.width = Math.round(this.w * d); this.c.height = Math.round(this.h * d); this.c.style.width = this.w + "px"; this.c.style.height = this.h + "px";
    this.A = NK.glyphs(fs, true); this.cw = this.A.cw; this.ch = this.A.ch;
    this.cols = Math.ceil(this.w / this.cw); this.rows = Math.ceil(this.h / this.ch); const n = this.cols * this.rows;
    this.D = new Float32Array(n); this.H = new Float32Array(n); this.B = new Uint8Array(n);
    this.x.setTransform(d, 0, 0, d, 0, 0);
  }
  mood(name, ms = 0) { const m = MOODS[name] ? name : "calm"; this.mTo = MOODS[m]; this.moodName = m; this.moodUntil = ms ? this.t + ms / 1000 : 0; if (m === "laugh") this.laughAt = this.t; }
  blink() { this.blinkAt = this.t; this.nextBlink = this.t + 2.2 + Math.random() * 3.8; }
  /* where to look, in page px (null: let it wander) */
  lookAt(px, py) { this.look = px == null ? null : [px, py]; }
  squint(on) { this.sqTo = on ? 1 : 0; }
  twitch() { this.tw = this.t; }
  state() { return { open: +this.open.toFixed(3), gx: +this.gx.toFixed(3), gy: +this.gy.toFixed(3), mood: this.moodName, sq: +this.sq.toFixed(3), drops: this.drops.length, anger: +this.m.anger.toFixed(3), laugh: +this.m.laugh.toFixed(3) }; }

  /* one frame: t in seconds; ox, oy: where the eye's box is on the page (to turn the pointer into a gaze) */
  frame(t, ox, oy) {
    const dt = this.lastT ? clamp(t - this.lastT, 0, 0.1) : 0.016; this.lastT = t; this.t = t;
    if (!this.w) return;
    /* the targets */
    if (this.moodUntil && t > this.moodUntil) this.mood("calm");
    const k = 1 - Math.exp(-dt * 5), kq = 1 - Math.exp(-dt * 9);
    for (const key in this.m) this.m[key] = ease(this.m[key], this.mTo[key], key === "laugh" || key === "shake" ? kq : k);
    this.open = this.lock != null ? this.lock : ease(this.open, this.openTo, 1 - Math.exp(-dt * 6));   /* (lock: the boss drives the opening itself) */
    if (this.glitch) this.glitch--; else if (!NK.reduced && this.open > 0.8 && Math.random() < dt * (0.22 + 0.8 * this.m.anger)) { this.glitch = 4 + ((Math.random() * 6) | 0); const n = 1 + ((Math.random() * 3) | 0); this.bands = []; for (let k = 0; k < n; k++) { const r0 = (Math.random() * this.rows * 0.6) | 0; this.bands.push([r0, r0 + 1 + ((Math.random() * 4) | 0), ((Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 7)) | 0]); } }
    this.sq = ease(this.sq, this.sqTo, kq);
    if (t > this.nextBlink && this.open > 0.6) this.blink();
    /* the gaze: toward the pointer, in quick jumps (saccades), with a tremor */
    if (this.look) {
      const cx = ox + this.w / 2, cy = oy + this.eh / 2;
      this.tx = clamp((this.look[0] - cx) / (this.w * 0.9), -1, 1) * 0.5; this.ty = clamp((this.look[1] - cy) / (this.w * 0.5), -1, 1) * 0.13;
    } else if (t > this.nextSac) { this.tx = (Math.random() - 0.5) * 0.7; this.ty = (Math.random() - 0.5) * 0.18; this.nextSac = t + 0.6 + Math.random() * 1.8; }
    if (this.sqTo) { this.ty = 0.13; }
    const ks = 1 - Math.exp(-dt * 22);
    this.gx = ease(this.gx, this.tx, ks); this.gy = ease(this.gy, this.ty, ks);
    /* the blood: drops leave the lower lid while it bleeds, and run down */
    if (this.m.blood > 0.3 && Math.random() < dt * 5 * this.m.blood && this.drops.length < 14) this.drops.push({ x: (Math.random() - 0.5) * 1.3, y: 0, len: 0, sp: 0.05 + Math.random() * 0.12, born: t });
    for (const p of this.drops) { p.y += p.sp * dt; p.len = Math.min(0.5, p.len + p.sp * dt * 0.9); }
    this.drops = this.drops.filter((p) => p.y < 0.9 && (this.m.blood > 0.05 || t - p.born < 4));
    /* the shake (laughing, raging) */
    const sh = NK.reduced ? 0 : this.m.shake * (this.w * 0.006);   /* (reduced motion: it feels, it does not shake) */
    this.jx = sh ? (Math.random() - 0.5) * 2 * sh : 0; this.jy = sh ? (Math.random() - 0.5) * 2 * sh * 0.6 : 0;
    this.paint();
  }

  paint() {
    const { cols, rows, cw, ch, D, H, B, w, eh, t, m } = this, M = veinMap(), half = w / 2;
    D.fill(0); H.fill(0); B.fill(0);
    /* the lids: how open (blink, squint, mood), the shape of each */
    const bl = this.blinkAt ? bump((t - this.blinkAt) / 0.17) : 0, o = this.open * (1 - bl);
    const y0 = 0.06, LU = 0.52 * o * (1 - 0.26 * this.sq) * (1 - 0.3 * m.anger), LL = 0.4 * o * (1 - 0.15 * this.sq);
    const laugh = m.laugh * (0.85 + 0.15 * Math.sin((t - (this.laughAt || 0)) * 26));
    const gx = this.gx + (Math.random() - 0.5) * 0.004, gy = this.gy + (Math.random() - 0.5) * 0.004, R = 0.36, breath = Math.sin(t * 1.7);
    const fx = this.fx, pr = R * clamp(0.42 + m.dil + fx.dil + 0.02 * breath, 0.12, 0.78), vth = 0.42 - 0.18 * m.anger - 0.04 * breath, glow = Math.min(1.4, m.glow * (0.75 + 0.25 * Math.sin(t * 9)) + fx.glow);
    const sF = (X, e) => Math.pow(Math.max(0, 1 - X * X), e), uF = (X) => y0 - 0.54 * sF(X, 0.62), lF = (X) => y0 + 0.4 * sF(X, 0.7);   /* (the eye's whole opening: what the lids cover when they close) */
    const upper = (X) => { const s = Math.pow(Math.max(0, 1 - X * X), 0.62); return y0 - (LU + 0.02) * s + m.anger * 0.11 * o * (0.55 + 0.45 * X) * s; };
    const lower = (X) => { const s = Math.pow(Math.max(0, 1 - X * X), 0.7); return y0 + LL * s - laugh * 0.2 * o * s; };
    const gb = this.glitch ? this.bands : null;
    /* (the lid curves depend on the column only: worked out once a frame per column, not per character) */
    const nc = cols + 24, CU = this._cu && this._cu.length === nc ? this._cu : (this._cu = new Float32Array(nc)), CL = this._cl && this._cl.length === nc ? this._cl : (this._cl = new Float32Array(nc)), FU = this._fu && this._fu.length === nc ? this._fu : (this._fu = new Float32Array(nc)), FL = this._fl && this._fl.length === nc ? this._fl : (this._fl = new Float32Array(nc));
    for (let k = 0; k < nc; k++) { const X = ((k - 12 + 0.5) * cw - half) / half; CU[k] = upper(X); CL[k] = lower(X); FU[k] = uF(X); FL[k] = lF(X); }
    for (let r = 0; r < rows; r++) {
      const Y = ((r + 0.5) * ch - eh / 2) / half; let sh = 0, gr = false;
      if (gb) for (const b of gb) if (r >= b[0] && r < b[1]) { sh = b[2]; gr = true; }
      for (let c = 0; c < cols; c++) {
        const X = ((c + 0.5 - sh) * cw - half) / half, i = r * cols + c;
        const ck = Math.max(0, Math.min(nc - 1, c - sh + 12)), yu = CU[ck], yl = CL[ck], ax = Math.abs(X);
        if (ax < 1 && Y > yu && Y < yl) {
          B[i] = 1;
          const dx = X - gx, dy = Y - gy, d = Math.hypot(dx, dy * 1.05);
          if (d < pr) {   /* the pupil, with a glint */
            const hx = X - (gx - pr * 0.42), hy = Y - (gy - pr * 0.5);
            if (Math.hypot(hx, hy) < pr * 0.2) { D[i] = 0.98; } else { D[i] = 0.045 + 0.05 * rnd(c, r + ((t * 3) | 0)); }
          } else if (d < R) {   /* the iris: red fibres, a dark rim, a bright ring round the pupil */
            const a = Math.atan2(dy, dx), f = vn(a * 7.5 + 40, d * 9) * 0.6 + vn(a * 19 + 3, d * 22) * 0.4;
            let v = 0.46 + 0.46 * f + 0.16 * (1 - (d - pr) / (R - pr));
            if (d > R * 0.86) v *= 0.5; if (d < pr * 1.3) v = Math.min(1, v + 0.2);
            v = Math.min(1, v * (1 + 0.6 * glow) + 0.15 * glow); D[i] = v; H[i] = 1;
          } else {   /* the white, shaded into the lids and the corners, with veins */
            const lid = smooth(0, 0.12, Y - yu) * (0.65 + 0.35 * smooth(0, 0.07, yl - Y));
            let v = (0.84 + 0.16 * vn(X * 14 + 9, Y * 14)) * (0.5 + 0.5 * lid) * (1 - 0.45 * smooth(0.72, 1, ax)) * (1 - 0.2 * (dx * dx * 0.5 + Y * Y * 2.5));
            const vv = veinAt(M, X - gx * 0.35, Y - gy * 0.35);
            if (vv > vth) { H[i] = 1; v = 0.4 + 0.45 * vv + 0.15 * m.anger; }
            else if (d < R * 1.12) v *= 0.6;   /* the shadow round the iris */
            D[i] = clamp(v, 0.05, 1);
          }
          if (Y - yu < 0.022 || yl - Y < 0.016) { D[i] = 0.3 + 0.65 * fx.seam; H[i] = fx.seam > 0.2 || (m.blood > 0.4 && yl - Y < 0.016) ? 1 : 0; }   /* the lid line (red where it bleeds, burning while it is about to open) */
          if (gr && D[i] > 0.5) H[i] = 1;
        } else if (ax < 1 && Y > FU[ck] && Y < FL[ck]) {   /* round 32: a shut (or half-shut) eye is covered by its lids: skin of the cornicello's grey, darker towards the seam */
          const seamD = Math.min(Math.abs(Y - yu), Math.abs(Y - yl)), up = Y <= yu;
          D[i] = (0.36 + 0.18 * vn(X * 26 + (up ? 0 : 9), Y * 34) + 0.12 * Math.sin((up ? yu - Y : Y - yl) * 90)) * (0.55 + 0.45 * smooth(0, 0.05, seamD)); H[i] = 0; B[i] = 1;
          if (seamD < 0.02 && fx.seam > 0.05) { D[i] = 0.45 + 0.55 * fx.seam; H[i] = 1; }   /* (the seam burns red before it opens) */
        } else if (Y < 0.64 && Y > -0.66 && ax < 1.1) {   /* the lids: the cornicello's own grey, folded round the eye (round 31, NK: "más integrado"), fading into it */
          const out = Y <= yu ? yu - Y : Y - yl, fold = Math.exp(-Math.pow((out - 0.035) / 0.03, 2)), crease = Y < yu ? Math.exp(-Math.pow((yu - 0.1 - Y) / 0.016, 2)) * smooth(1, 0.35, ax) : 0;
          const fade = (1 - smooth(0.04, 0.12, out)) * (1 - smooth(0.85, 1.1, ax));
          if (fade < 0.05 && crease < 0.2) continue;
          D[i] = Math.min(0.75, (0.2 + 0.4 * fold + 0.12 * vn(X * 22, Y * 30)) * fade + 0.18 * crease); H[i] = m.blood > 0.4 && Y > yl && out < 0.03 ? 1 : 0; if (fade > 0.55) B[i] = 1;
        }
      }
    }
    /* the blood: trails from the lower lid down */
    for (const p of this.drops) {
      const c = Math.round(((p.x + 1) * half) / cw), X = p.x, top = lower(X), y1 = top + p.y, y0d = Math.max(top, y1 - p.len);
      if (c < 0 || c >= cols) continue;
      for (let r = 0; r < rows; r++) { const Y = ((r + 0.5) * ch - eh / 2) / half; if (Y < y0d || Y > y1) continue; const i = r * cols + c; D[i] = Y > y1 - 0.02 ? 0.95 : 0.6; H[i] = 1; B[i] = 1; }
    }
    const x = this.x; x.setTransform(Q.dpr, 0, 0, Q.dpr, 0, 0); x.clearRect(0, 0, this.w, this.h);
    x.save(); x.translate(this.jx, this.jy);
    NK.stamp(x, this.A, D, H, cols, rows, cw, ch, 0.04, B);
    x.restore();
  }
}
NK.Eye = Eye;
})();
