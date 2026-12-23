/* The game of chess of "about": the visitor against NK (its place on the page: js/play.js). The rules come from chess.js (js/vendor/chess.js) and NK's moves from
   Stockfish (assets/engine, GPL-3.0, a program of its own in a worker: they only send each other UCI lines), held to NK's level. The rules come with this script;
   the engine, 1.8 MB, only when the visitor touches the board.
   The board and its pieces are solid, seen from above and drawn in characters: a ray per character, by hand, on a canvas (no WebGL needed), and only when something moves.
   Over it, one button per square, for the keyboard (arrows and Enter) and whoever listens to the page; the mouse and the finger point at what is drawn (`pick`). */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, { clamp, reduced } = NK, T = I.t;
const root = document.querySelector("[data-duel]"); if (!root) return;
const ELO = 1800, THINK = 500, ENGINE = "assets/engine/stockfish-19-lite-single.js";
const box = root.querySelector("[data-board]"), status = root.querySelector("[data-status]"), list = root.querySelector("[data-moves]");
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/* ───────── the pieces, solid: each one a body of revolution (its outline: height, radius), plus what a lathe cannot make (the rook's teeth, the king's cross, the queen's
   crown, the bishop's cut and the whole knight, an outline swollen to a thickness). f(k, x, y, z) > 0 inside. One unit is one square ───────── */
const FT = [[0, 0.33], [0.08, 0.34], [0.12, 0.27], [0.16, 0.285], [0.22, 0.22]];
const TURN = {
  p: [...FT, [0.36, 0.15], [0.5, 0.115], [0.53, 0.2], [0.58, 0.2], [0.6, 0.13], [0.66, 0.19], [0.75, 0.215], [0.84, 0.19], [0.92, 0.1], [0.95, 0]],
  r: [...FT, [0.36, 0.2], [0.68, 0.175], [0.72, 0.27], [0.78, 0.29], [1.04, 0.3], [1.05, 0]],
  b: [...FT, [0.4, 0.15], [0.7, 0.115], [0.73, 0.21], [0.78, 0.21], [0.81, 0.13], [0.9, 0.2], [0.98, 0.215], [1.1, 0.17], [1.22, 0.07], [1.25, 0.075], [1.3, 0.07], [1.34, 0]],
  n: [...FT, [0.29, 0.25], [0.33, 0]],
  q: [...FT, [0.42, 0.165], [0.84, 0.125], [0.87, 0.24], [0.92, 0.24], [0.95, 0.15], [1.06, 0.18], [1.3, 0.31], [1.33, 0.2], [1.38, 0.13], [1.42, 0.09], [1.47, 0.09], [1.52, 0]],
  k: [...FT, [0.42, 0.175], [0.88, 0.135], [0.91, 0.25], [0.97, 0.25], [1, 0.16], [1.1, 0.19], [1.3, 0.26], [1.34, 0.24], [1.4, 0.08], [1.46, 0]]
};
const TOP = { p: 0.95, r: 1.05, b: 1.34, n: 1.2, q: 1.52, k: 1.86 }, YN = 128, TAB = {};
for (const k in TURN) { const P = TURN[k], o = (TAB[k] = new Float32Array(YN + 2)); for (let i = 0; i <= YN + 1; i++) { const y = (i / YN) * 1.8; let j = 1; while (j < P.length && P[j][0] < y) j++; o[i] = j < P.length ? P[j - 1][1] + ((P[j][1] - P[j - 1][1]) * (y - P[j - 1][0])) / (P[j][0] - P[j - 1][0]) : -0.2; } }
/* the knight: how thick it is at each point of its outline (looking left) */
const KG = 48, KNIGHT = (() => {
  const P = [[-0.05, 1.2], [0.03, 1.08], [0.18, 1.02], [0.28, 0.82], [0.29, 0.55], [0.24, 0.24], [-0.24, 0.24], [-0.2, 0.42], [-0.05, 0.58], [-0.03, 0.68], [-0.16, 0.64], [-0.26, 0.55], [-0.36, 0.6], [-0.35, 0.74], [-0.22, 0.98], [-0.12, 1.06]], o = new Float32Array(KG * KG);
  for (let j = 0; j < KG; j++) for (let i = 0; i < KG; i++) { const x = (i / (KG - 1)) * 0.9 - 0.45, y = (j / (KG - 1)) * 1.1 + 0.15; let ins = false, d = 9;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [x1, y1] = P[a], [x2, y2] = P[b], u = x2 - x1, v = y2 - y1, t = clamp(((x - x1) * u + (y - y1) * v) / (u * u + v * v)); d = Math.min(d, Math.hypot(x - x1 - t * u, y - y1 - t * v)); if (y1 > y !== y2 > y && x < (u * (y - y1)) / v + x1) ins = !ins; }
    o[j * KG + i] = ins ? Math.min(0.17, 0.03 + d * 1.5) : -d; }
  return o;
})();
const f = (k, x, y, z) => {
  if (y < 0) return y; const q = Math.sqrt(x * x + z * z), h = (y / 1.8) * YN, i = h | 0, T0 = TAB[k]; let v = i >= YN ? -0.2 : T0[i] + (T0[i + 1] - T0[i]) * (h - i) - q;
  if (k === "n") { if (y > 0.2) { const a = ((x + 0.45) / 0.9) * (KG - 1), b = ((y - 0.15) / 1.1) * (KG - 1); if (a > 0 && b > 0 && a < KG - 1 && b < KG - 1) { const m = a | 0, n = b | 0, s = a - m, t = b - n, e = n * KG + m, w = (KNIGHT[e] * (1 - s) + KNIGHT[e + 1] * s) * (1 - t) + (KNIGHT[e + KG] * (1 - s) + KNIGHT[e + KG + 1] * s) * t - Math.abs(z); if (w > v) v = w; } } }
  else if (k === "r") { if (y > 0.86) { v = Math.min(v, q - 0.17); const a = Math.abs((((Math.atan2(z, x) / 6.2832) * 6 + 6.25) % 1) - 0.5); v = Math.min(v, (0.33 - a) * 0.5); } }
  else if (k === "q") { if (y > 1.17 && y < 1.33 && q > 0.13) v = Math.min(v, 1.33 - (0.5 - 0.5 * Math.cos(Math.atan2(z, x) * 8)) * 0.15 - y); }
  else if (k === "b") { if (y > 0.84 && y < 1.2) v = Math.min(v, Math.abs(x * 0.75 + (y - 1.04) * 0.66 - 0.1) - 0.025); }
  else if (k === "k" && y > 1.36) v = Math.max(v, Math.min(0.08 - Math.abs(z), Math.max(Math.min(0.065 - Math.abs(x), 1.86 - y), Math.min(0.2 - Math.abs(x), 0.065 - Math.abs(y - 1.66)))));
  return v;
};

/* ───────── the pieces of the flat board: an outline each (100 × 100, looking left), shaded as if turned on a lathe, in fine lines ───────── */
const FOOT = "M24 90L24 82Q24 77 31 76L69 76Q76 77 76 82L76 90Z";
const SHAPE = {
  p: "M50 22A13.5 13.5 0 0 1 57 47L64 51L64 55L57 55Q58 68 67 76L33 76Q42 68 43 55L36 55L36 51L43 47A13.5 13.5 0 0 1 50 22Z" + FOOT,
  r: "M27 18L37 18L37 25L45 25L45 18L55 18L55 25L63 25L63 18L73 18L73 36L65 42L67 76L33 76L35 42L27 36Z" + FOOT,
  b: "M50 7A5 5 0 0 1 53.5 15.5Q66 26 65 39Q64 47 58 50L64 53L64 57L57 57Q58 69 67 76L33 76Q42 69 43 57L36 57L36 53L42 50Q36 47 35 39Q34 26 46.5 15.5A5 5 0 0 1 50 7Z" + FOOT,
  q: "M50 8A4.5 4.5 0 0 1 52.6 16L58 34L70 19A4.5 4.5 0 1 1 74 21L66 50L61 53L61 57L58 57Q59 69 68 76L32 76Q41 69 42 57L39 57L39 53L34 50L26 21A4.5 4.5 0 1 1 30 19L42 34L47.4 16A4.5 4.5 0 0 1 50 8Z" + FOOT,
  k: "M46.5 4L53.5 4L53.5 10L60 10L60 17L53.5 17L53.5 24Q71 22 72 34Q72 43 62 51L62 57L58 57Q59 69 68 76L32 76Q41 69 42 57L38 57L38 51Q28 43 28 34Q29 22 46.5 24L46.5 17L40 17L40 10L46.5 10Z" + FOOT,
  n: "M43 10L49 18Q68 21 72 42Q74 60 69 76L32 76Q32 64 42 56Q47 52 47 46Q41 51 35 51Q33 57 28 57Q20 56 21 48Q29 35 32 27Q36 20 41 18Z" + FOOT
};
const CUT = { b: "M52 24L60 34L57 36.5L49 26.5Z", n: "M37 30A2.6 2.6 0 1 1 37 30.1ZM51 25Q64 30 65.5 52L63 52Q61 33 50 27Z", r: "M35 42L65 42L65 44.5L35 44.5Z", k: "M34 50L66 50L62 52.5L38 52.5Z", q: "M34 50L66 50L61 52.5L39 52.5Z" };
const ICON = {};
const icon = (id, px) => {   /* id: "wN", "bP"...; px: device pixels of its side */
  const key = id + px; if (ICON[key]) return ICON[key];
  const k = id[1].toLowerCase(), red = id[0] === "b", c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = px;
  x.setTransform(px / 100, 0, 0, px / 100, 0, 0); x.fill(new Path2D(SHAPE[k]));
  const im = x.getImageData(0, 0, px, px), d = im.data, row = Math.max(2, Math.round(px / 34));
  for (let y = 0; y < px; y++) { let a = 0; while (a < px) {   /* each stretch of a row is one turn of the lathe */
    while (a < px && !d[(y * px + a) * 4 + 3]) a++; if (a >= px) break; let b = a; while (b < px && d[(y * px + b) * 4 + 3]) b++;
    for (let i = a; i < b; i++) { const n = ((i + 0.5 - a) / (b - a)) * 2 - 1, l = Math.max(0, -0.55 * n + 0.83 * Math.sqrt(1 - n * n)), v = clamp((0.34 + 0.74 * l) * (y % row === row - 1 ? 0.66 : 1)), q = (y * px + i) * 4; d[q] = 255 * v; d[q + 1] = d[q + 2] = red ? 30 * v * v : 250 * v; }
    a = b; } }
  x.putImageData(im, 0, 0); if (CUT[k]) { x.fillStyle = red ? "#1c0000" : "#08080a"; x.fill(new Path2D(CUT[k])); }
  /* a black edge all round, so it stands out on any square */
  const o = document.createElement("canvas"), g = o.getContext("2d"); o.width = o.height = px; const e = Math.max(1, px * 0.022); for (let i = 0; i < 12; i++) g.drawImage(c, Math.cos(i * 0.5236) * e, Math.sin(i * 0.5236) * e); g.globalCompositeOperation = "source-in"; g.fillStyle = "#000"; g.fillRect(0, 0, px, px); g.globalCompositeOperation = "source-over"; g.drawImage(c, 0, 0);
  return (ICON[key] = o);
};

/* ───────── the board ───────── */
const cv = document.createElement("canvas"), g = cv.getContext("2d"), grid = document.createElement("div"); cv.className = "duel__cv"; cv.setAttribute("aria-hidden", "true"); grid.className = "duel__g"; box.append(cv, grid);
const M = 40, FILES = "abcdefgh"; let N = 0, NH = 0, dpr = 1, dirty = true, A = null;
let me = "w", game = null, over = null, sel = null, to = [], last = null, drag = null, thinking = false, cur = "e2", promo = null, hover = null, ring = false; const GR = [], MOVES = []; let fall = null, press = 0;
const sq = (c, r) => (me === "w" ? FILES[c] + (8 - r) : FILES[7 - c] + (r + 1));
const at = (s) => { const c = FILES.indexOf(s[0]), r = 8 - +s[1]; return me === "w" ? [c, r] : [7 - c, 7 - r]; };
const men = () => { if (game) return game.board().flat().filter(Boolean); const o = []; START.split("/").forEach((l, r) => { let c = 0; for (const h of l) if (+h) c += +h; else o.push({ square: FILES[c++] + (8 - r), type: h.toLowerCase(), color: h < "a" ? "w" : "b" }); }); return o; };
const cells = [];
for (let i = 0; i < 64; i++) { const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1; grid.appendChild(b); cells.push(b); }
const words = () => {   /* what each square says, and what the mouse can do on it */
  const on = {}; men().forEach((m) => { on[m.square] = m; });
  cells.forEach((b, i) => { const s = sq(i % 8, (i / 8) | 0), m = on[s]; b.dataset.s = s; b.tabIndex = s === cur ? 0 : -1; b.setAttribute("aria-label", s + (m ? ", " + T("duel.n." + m.type) + " " + T("duel." + m.color) : "")); b.setAttribute("aria-pressed", String(s === sel)); b.classList.toggle("is-mine", !!m && m.color === me && mine()); b.classList.toggle("is-to", to.includes(s)); });
};
const mine = () => !over && !thinking && (!game ? me === "w" : game.turn() === me);
/* the camera goes round the board: turn (0: white in front, PI: black in front) and pitch; the board always fits its box, whatever the turn */
const PITCH = () => (N < 420 ? 0.86 : 0.76), EDGE = 4.4, SLAB = 0.42, FAR = 15, cam = { turn: 0, pitch: 0.9, x: 0, y: 0, z: 0, f: 1, cx: 0, cy: 0, R: [0, 0, 0], U: [0, 0, 0], F: [0, 0, 0] }, lean = { x: 0, y: 0, tx: 0, ty: 0 }, home = () => (me === "w" ? 0 : Math.PI);
/* the visitor's own point of view: x, how far round; y, how high (null: the usual); t*: where it is going. VIEWS: what the button goes through. flat: the 2D board, which is the same one seen from
   straight above and from very far; fl goes from 0 to 1 */
const orb = { x: 0, y: null, tx: 0, ty: null, v: 0, own: false }, VIEWS = [[0, null], [0.62, 0.62], [Math.PI / 2, 0.72], [0, 0.4], [0, 1.12], [-0.62, 0.62]]; let flat = false, fl = 0, rolling = false, roll = null;
const see = (c, w, h) => {
  const s = Math.sin(c.turn), k = Math.cos(c.turn), p = Math.sin(c.pitch), q = Math.cos(c.pitch); c.F = [-s * q, -p, -k * q]; c.R = [k, 0, -s]; c.U = [-s * p, q, -k * p]; const far = c.far || FAR; [c.x, c.y, c.z] = c.F.map((v) => -v * far); c.f = 1; c.cx = c.cy = 0;
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const x of [-EDGE, EDGE]) for (const z of [-EDGE, EDGE]) for (const y of [-SLAB, 0]) { const o = proj(x, y, z, c); x0 = Math.min(x0, o[0]); x1 = Math.max(x1, o[0]); y0 = Math.min(y0, o[1]); y1 = Math.max(y1, o[1]); }
  for (const x of [-3.5, 3.5]) for (const z of [-3.5, 3.5]) y0 = Math.min(y0, proj(x, 1.55, z, c)[1]);
  c.f = Math.min(w / (x1 - x0), h / (y1 - y0)); c.cx = w / 2 - (c.f * (x0 + x1)) / 2; c.cy = h / 2 - (c.f * (y0 + y1)) / 2;
};
const proj = (x, y, z, c = cam) => { const a = x - c.x, b = y - c.y, d = z - c.z, { R, U, F } = c, t = a * F[0] + b * F[1] + d * F[2]; return [c.cx + (c.f * (a * R[0] + d * R[2])) / t, c.cy - (c.f * (a * U[0] + b * U[1] + d * U[2])) / t, t]; };
const ray = (px, py, c = cam) => { const u = (px - c.cx) / c.f, v = (c.cy - py) / c.f, { R, U, F } = c; return [F[0] + u * R[0] + v * U[0], F[1] + v * U[1], F[2] + u * R[2] + v * U[2]]; };
const spot = (s) => [FILES.indexOf(s[0]) - 3.5, 4.5 - +s[1]];
const under = (px, py, y = 0) => { const d = ray(px, py); if (d[1] > -0.02) return null; const t = (y - cam.y) / d[1]; return [cam.x + d[0] * t, cam.z + d[2] * t]; };
const LX = -0.5, LY = 0.8, LZ = 0.33, lamp = (a) => [LX * Math.cos(a) + LZ * Math.sin(a), LY, LZ * Math.cos(a) - LX * Math.sin(a)];   /* the light, over the left shoulder of whoever looks */
/* the parts that stay in the dark, or the king's cross and the queen's crown would be lost against the head behind them */
const dim = (k, x, y, z) => (k === "k" && y > 1.31 && y < 1.5 && Math.abs(x) + Math.abs(z) > 0.12 ? 0.48 : k === "q" && y > 1.12 && y < 1.36 && Math.hypot(x, z) < 0.18 ? 0.35 : 1);

/* one piece, traced: a ray per character, only where it can be. put(cell, brightness, distance) */
const trace = (k, x, y, z, c, cols, rows, cw, ch, ox, oy, tilt, dir, put) => {
  const top = TOP[k] * 1.01, W = 0.4, st = Math.sin(tilt), ct = Math.cos(tilt), sd = Math.sin(dir), cd = Math.cos(dir);
  const out = (a, b, d) => { const e = a * ct + b * st, h = b * ct - a * st; return [x + e * cd - d * sd, y + h, z + e * sd + d * cd]; };   /* (it leans towards dir, round the edge of its foot) */
  const px = tilt > 0 ? 0.3 : 0; let c0 = 1e9, c1 = -1, r0 = 1e9, r1 = -1;
  for (const a of [-W, W]) for (const b of [0, top]) for (const d of [-W, W]) { const q = proj(...out(a - px, b, d), c); c0 = Math.min(c0, (q[0] - ox) / cw); c1 = Math.max(c1, (q[0] - ox) / cw); r0 = Math.min(r0, (q[1] - oy) / ch); r1 = Math.max(r1, (q[1] - oy) / ch); }
  c0 = Math.max(0, Math.floor(c0)); r0 = Math.max(0, Math.floor(r0)); c1 = Math.min(cols - 1, Math.ceil(c1)); r1 = Math.min(rows - 1, Math.ceil(r1));
  const lo = (a, b, d) => { const e = a * cd + d * sd, g0 = d * cd - a * sd; return [e * ct - b * st, b * ct + e * st, g0]; }, O = lo(c.x - x, c.y - y, c.z - z); O[0] += px; const L = lo(...lamp(c.turn));
  for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) {
    const D = lo(...ray(ox + (q + 0.5) * cw, oy + (r + 0.5) * ch, c));
    const a = D[0] * D[0] + D[2] * D[2], b = O[0] * D[0] + O[2] * D[2], e = b * b - a * (O[0] * O[0] + O[2] * O[2] - W * W); if (e <= 0) continue; const s = Math.sqrt(e); let t0 = (-b - s) / a, t1 = (-b + s) / a;
    const y0 = -O[1] / D[1], y1 = (top - O[1]) / D[1]; t0 = Math.max(t0, Math.min(y0, y1)); t1 = Math.min(t1, Math.max(y0, y1));
    for (let t = t0; t < t1; t += 0.05) { if (f(k, O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t) <= 0) continue;
      let u = t - 0.05, v = t; for (let i = 0; i < 5; i++) { const m = (u + v) / 2; if (f(k, O[0] + D[0] * m, O[1] + D[1] * m, O[2] + D[2] * m) > 0) v = m; else u = m; }
      const X = O[0] + D[0] * v, Y = O[1] + D[1] * v, Z = O[2] + D[2] * v, h = 0.02; let nx = f(k, X - h, Y, Z) - f(k, X + h, Y, Z), ny = f(k, X, Math.max(0, Y - h), Z) - f(k, X, Y + h, Z), nz = f(k, X, Y, Z - h) - f(k, X, Y, Z + h); const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
      const l = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), edge = -(nx * D[0] + ny * D[1] + nz * D[2]);
      put(r * cols + q, (0.1 + 0.9 * l) * (0.5 + 0.5 * Math.min(1, Math.max(0, edge) * 2.2)) * dim(k, X, Y, Z), v); break; }
  }
};

/* a piece as it is seen from a height (elev) and a side (turn), traced once and kept: its shape and shadows in fine dots, and over them the characters. A body of revolution
   looks the same from every side, so only the camera going round (the knight, the crowns) or the king falling ask for more of them */
const SAME = { p: 1, r: Math.PI / 3, n: 2 * Math.PI, b: 2 * Math.PI, q: Math.PI / 4, k: Math.PI };   /* how far each one turns to look the same again */
const PIC = new Map(), SEEN = [], elev = (x, z) => { const p = cam.pitch - lean.y * (1 - fl), a = cam.turn - lean.x * (1 - fl), d = FAR * Math.cos(p) - (rolling ? 0 : z * Math.cos(a) + x * Math.sin(a)); return Math.min(1.5, Math.round(Math.atan2(FAR * Math.sin(p), d) * 10) / 10); };
const sprite = (k, col, el, side, tilt) => {
  tilt = Math.round(tilt / 0.08); const rough = rolling, q0 = tilt ? 0.2 : SAME[k] / Math.round(SAME[k] / 0.2); side = k === "p" ? 0 : Math.round((((side % SAME[k]) + SAME[k]) % SAME[k]) / q0) % Math.round(SAME[k] / q0); const key = k + col + el + "|" + side + "|" + tilt + rough; let S = PIC.get(key); if (S) return S;
  const u = Math.max(36, (N / 9.4) * 1.1), wide = tilt ? 1.9 : 0.46, up = tilt ? 1.95 : TOP[k] * Math.cos(el) + 0.5, down = tilt ? 1.2 : 0.5, w = Math.ceil(2 * wide * u), h = Math.ceil((up + down) * u), m = tilt || rough ? 1 : Math.min(1.5, dpr), mw = Math.ceil(w * m), mh = Math.ceil(h * m), ox = w / 2, oy = up * u;
  const C = { turn: side * q0, pitch: el, far: 60 }; see(C, w, h); C.f = u * 60; C.cx = ox; C.cy = oy;
  const V = new Float32Array(mw * mh); trace(k, 0, 0, 0, C, mw, mh, 1 / m, 1 / m, 0, 0, tilt * 0.08, 0.5, (i, v) => { V[i] = Math.min(1, 0.14 + 0.96 * v); });
  const red = col === "b", low = document.createElement("canvas"), x = low.getContext("2d"), im = x.createImageData(mw, mh), d = im.data; low.width = mw; low.height = mh; for (let i = 0; i < V.length; i++) if (V[i]) { const v = V[i] * V[i]; d[i * 4] = (red ? 135 : 92) * v; d[i * 4 + 1] = (red ? 6 : 92) * v; d[i * 4 + 2] = (red ? 6 : 96) * v; d[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  const c = document.createElement("canvas"), t = c.getContext("2d"); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); t.scale(dpr, dpr);
  const G = NK.glyphs(N < 420 ? 5 : 6), n = Math.ceil(w / G.cw), q = Math.ceil(h / G.ch), E = new Float32Array(n * q), H = red ? new Float32Array(n * q).fill(1) : null; for (let j = 0; j < q; j++) for (let i = 0; i < n; i++) E[j * n + i] = V[Math.min(mh - 1, ((j + 0.5) * G.ch * m) | 0) * mw + Math.min(mw - 1, ((i + 0.5) * G.cw * m) | 0)];
  t.drawImage(low, 0, 0, w, h); NK.stamp(t, G, E, H, n, q); t.globalCompositeOperation = "destination-in"; t.drawImage(low, 0, 0, w, h);
  /* a black edge all round, so it stands out on any square */
  t.globalCompositeOperation = "destination-over"; const e = document.createElement("canvas"), b = e.getContext("2d"); e.width = mw; e.height = mh; b.drawImage(low, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = "#000"; b.fillRect(0, 0, mw, mh); for (let i = 0; i < 12; i++) t.drawImage(e, Math.cos(i * 0.5236) * 1.6, Math.sin(i * 0.5236) * 1.6, w, h);
  S = { c, u, w, h, ox, oy, m, mw, mh, mask: Uint8Array.from(V, (v) => (v ? 1 : 0)) }; if (PIC.size > 220) PIC.clear(); PIC.set(key, S); return S;
};

let turn = 0, cols = 0, rows = 0, D0 = null, HOT = null; const LM = 10, SHN = 100, SH = new Float32Array(SHN * SHN);
const shade = (k, x, y, z, L) => { for (let h = 0; h < TOP[k]; h += 0.12) { const q = (h + y) / LY, cx = (x - L[0] * q + 5) * LM, cz = (z - L[2] * q + 5) * LM, r = Math.max(0.1, k === "n" && h > 0.3 ? 0.17 : TAB[k][((h / 1.8) * YN) | 0]) * LM + 0.4; for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(SHN - 1, cz + r); j++) for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(SHN - 1, cx + r); i++) if ((i - cx) * (i - cx) + (j - cz) * (j - cz) < r * r) SH[j * SHN + i] = 1; } };
const layout = () => {   /* the buttons, each on its square, for the keyboard and for whoever listens to the page */
  cells.forEach((b, i) => { const [x, z] = spot(sq(i % 8, (i / 8) | 0)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) { const p = proj(x + u, 0, z + v); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } b.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${(x1 - x0).toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px`; });
};
const size = () => {
  const w = box.clientWidth, h = box.clientHeight, d = NK.quality.dpr; if (!w || (w === N && h === NH && d === dpr && A)) return; N = w; NH = h; dpr = d; A = NK.glyphs(N < 420 ? 4.5 : N < 560 ? 5.5 : 6);
  cv.width = Math.ceil((N + 2 * M) * dpr); cv.height = Math.ceil((NH + 2 * M) * dpr); cv.style.width = N + 2 * M + "px"; cv.style.height = NH + 2 * M + "px"; cv.style.left = cv.style.top = -M + "px";
  cols = Math.ceil((N + 2 * M) / A.cw); rows = Math.ceil((NH + 2 * M) / A.ch); const n = cols * rows; D0 = new Float32Array(n); HOT = new Float32Array(n); PIC.clear(); for (const k in ICON) delete ICON[k]; look(); layout(); dirty = true;
};
const tall = () => (orb.y === null ? PITCH() : orb.y), look = () => { const e = fl * fl * (3 - 2 * fl), k = 1 - e, p = tall() + lean.y * k; cam.turn = turn + (orb.x + lean.x) * k; cam.pitch = p + (Math.PI / 2 - p) * e; cam.far = FAR / (1 - 0.95 * e); see(cam, N, NH); };
const CH = "#%@&*+=:.", STY = ["#fff", "#ff1a1a", "#8f9199"];
const burst = (s, col, n, v) => { if (reduced) return; const [x, z] = spot(s); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = v * (0.2 + Math.random()), p = proj(x + (Math.random() - 0.5) * 0.5, Math.random() * 1.2, z + (Math.random() - 0.5) * 0.5); GR.push({ x: p[0], y: p[1], vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.5, l: 0, d: 0.5 + Math.random() * 0.9, k: (Math.random() * CH.length) | 0, s: Math.random() < 0.18 ? 2 : col === "w" ? 0 : 1 }); } };
const draw = (dt) => {
  let busy = false; const { cw, ch } = A, M0 = men(), MEN = [], hid = new Set(); D0.fill(0); HOT.fill(0); SH.fill(0);
  /* where each piece is */
  for (let i = MOVES.length - 1; i >= 0; i--) { const a = MOVES[i], m = M0.find((q) => q.square === a.to); a.l = reduced ? 1 : Math.min(1, a.l + dt / 0.34); const e = a.l * a.l * (3 - 2 * a.l), p = spot(a.from), q = spot(a.to); if (m) { hid.add(a.to); MEN.push({ m, x: p[0] + (q[0] - p[0]) * e, z: p[1] + (q[1] - p[1]) * e, y: (m.type === "n" || a.hop ? 1.1 : 0.22) * Math.sin(Math.PI * e) }); } busy = true; if (a.l >= 1) MOVES.splice(i, 1); }
  for (const m of M0) { if (hid.has(m.square)) continue; const [x, z] = spot(m.square), o = { m, x, z, y: 0 };
    if (drag && drag.on && drag.from === m.square) { const p = under(drag.x, drag.y, 0.2); if (p) { o.x = clamp(p[0], -4.4, 4.4); o.z = clamp(p[1], -4.4, 4.4); } o.y = 0.2; }
    else if (sel === m.square) o.y = 0.16;
    if (fall && fall.square === m.square) { fall.l = reduced ? 1 : Math.min(1, fall.l + dt / 0.9); const e = fall.l; o.tilt = 1.5 * (e < 0.62 ? Math.pow(e / 0.62, 2.2) : 1 - 0.1 * Math.abs(Math.sin(((e - 0.62) / 0.38) * 6.283)) * (1 - e) * 2.6); if (e < 1) busy = true; }
    if (intro < 1) { const e = clamp(intro * 2 - (0.5 * (x + 3.5)) / 7 - (0.5 * Math.abs(z)) / 3.5); o.y += 3 * (1 - e) * (1 - e); o.a = e; }
    MEN.push(o); }
  const L = lamp(cam.turn); for (const o of MEN) if (!o.tilt) shade(o.m.type, o.x, o.y, o.z, L);
  /* the board */
  const chk = game && game.inCheck() && !fall ? M0.find((m) => m.type === "k" && m.color === game.turn()) : null, mark = {}, full = new Set(M0.map((m) => m.square)); if (last) { mark[last.from] = 1; mark[last.to] = 1; } const dots = new Set(to);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, d = ray((c + 0.5) * cw - M, (r + 0.5) * ch - M); if (d[1] > -0.02) continue; const t = -cam.y / d[1], x = cam.x + d[0] * t, z = cam.z + d[2] * t, ax = Math.abs(x), az = Math.abs(z);
    if (ax > EDGE || az > EDGE) {   /* the side of the board */
      let b = 1e9, v = 0; const tz = ((cam.z > 0 ? EDGE : -EDGE) - cam.z) / d[2], tx = ((cam.x > 0 ? EDGE : -EDGE) - cam.x) / d[0], yz = cam.y + d[1] * tz, yx = cam.y + d[1] * tx;
      if (tz > 0 && yz <= 0 && yz > -SLAB && Math.abs(cam.x + d[0] * tz) <= EDGE) { b = tz; v = 0.17; } if (tx > 0 && tx < b && yx <= 0 && yx > -SLAB && Math.abs(cam.z + d[2] * tx) <= EDGE) { b = tx; v = 0.12; } if (b < 1e9) D0[i] = v; continue; }
    if (ax > 4 || az > 4) { D0[i] = ax < 4.1 && az < 4.1 ? 0.4 : 0.09; continue; }
    const q = Math.floor(x + 4), k = Math.floor(z + 4), s = FILES[q] + (8 - k), lt = (q + k) % 2 === 0, u = Math.abs(x + 4 - q - 0.5), w = Math.abs(z + 4 - k - 0.5), rim = Math.max(u, w), lit = 1 - 0.7 * (1 - fl) * SH[((z + 5) * LM + 0.5 | 0) * SHN + ((x + 5) * LM + 0.5 | 0)];
    let v = (lt ? 0.42 : 0.1) + (mark[s] ? 0.24 : 0); v *= lit;
    if (chk && chk.square === s) { HOT[i] = 1; v = rim > 0.4 ? 0.95 : 0.4; }
    if (sel === s && rim > 0.4) v = 0.95; else if (ring && cur === s && rim > 0.36) v = 1; else if (dots.has(s)) { if (full.has(s) ? rim > 0.39 : u * u + w * w < 0.035) v = 1; else if (hover === s) v = Math.max(v, 0.5); }
    D0[i] = v;
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); NK.stamp(g, A, D0, HOT, cols, rows, cw, ch, 0.04);
  g.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr);
  g.font = "400 " + (N > 420 ? 11 : 9) + 'px "Share Tech Mono", monospace'; g.fillStyle = "#d3d4d9"; g.textAlign = "center"; g.textBaseline = "middle"; const back = Math.cos(cam.turn) >= -0.001 ? 1 : -1;
  for (let i = 0; i < 8; i++) { let p = proj(i - 3.5, 0, 4.22 * back); g.fillText(FILES[i], p[0], p[1]); p = proj(-4.22 * back, 0, i - 3.5); g.fillText(8 - i, p[0], p[1]); }
  /* the pieces, the furthest first */
  SEEN.length = 0; for (const o of MEN) o.p = proj(o.x, o.y, o.z); MEN.sort((a, b) => b.p[2] - a.p[2]);
  const ink = clamp(fl * 2.4 - 1.2);   /* from solid to flat */
  for (const o of MEN) { if (o.a === 0) continue; if (ink > 0) { const u = (cam.f / o.p[2]) * (1 + 0.16 * Math.min(1, o.y)) * (hover === o.m.square && !drag && !o.tilt ? 1.06 : 1); g.save(); g.globalAlpha = ink * (o.a === undefined ? 1 : o.a); g.translate(o.p[0], o.p[1]); if (o.tilt) g.rotate(o.tilt); g.drawImage(icon(o.m.color + o.m.type.toUpperCase(), Math.round(((cam.f / cam.far) || 1) * dpr)), -u / 2, -u / 2, u, u); g.restore(); if (ink === 1) continue; g.globalAlpha = 1 - ink; }
    const S = sprite(o.m.type, o.m.color, elev(o.x, o.z), cam.turn - lean.x * (1 - fl), o.tilt || 0), k = (cam.f / o.p[2] / S.u) * (hover === o.m.square && !drag && !o.tilt ? 1.06 : 1), q = { s: o.m.square, S, k, x: o.p[0] - S.ox * k, y: o.p[1] - S.oy * k }; if (fl < 0.5) SEEN.push(q); g.drawImage(S.c, q.x, q.y, S.w * k, S.h * k); g.globalAlpha = 1; }
  if (GR.length) { const K = NK.charAtlas(400, 11, CH, STY); for (let i = GR.length - 1; i >= 0; i--) { const p = GR[i]; p.l += dt / p.d; if (p.l >= 1) { GR[i] = GR[GR.length - 1]; GR.pop(); continue; } p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.l * p.l; K.put(g, p.k, p.s, p.x, p.y); } g.globalAlpha = 1; busy = true; }
  return busy;
};
let intro = reduced ? 1 : 0;
/* what is at a point of the board: the piece drawn there (they are tall: its head may be over another square) or the square itself */
const able = (s) => !!game && game.moves({ square: s }).length > 0;
const pick = (px, py) => {
  let p = null; for (let i = SEEN.length - 1; i >= 0 && !p; i--) { const q = SEEN[i], x = Math.floor(((px - q.x) / q.k) * q.S.m), y = Math.floor(((py - q.y) / q.k) * q.S.m); if (x >= 0 && y >= 0 && x < q.S.mw && y < q.S.mh && q.S.mask[y * q.S.mw + x]) p = q.s; }
  const o = under(px, py), s = o && Math.abs(o[0]) < 4 && Math.abs(o[1]) < 4 ? FILES[Math.floor(o[0] + 4)] + (8 - Math.floor(o[1] + 4)) : null;
  if (sel) { if (p && to.includes(p)) return p; if (s && to.includes(s)) return s; }
  return p && s && p !== s && !able(p) && able(s) ? s : p || s;   /* (at the start the king's head is over the pawn before it: the click is for the pawn, which can move) */
};
const portrait = (k, col, px) => { const c = document.createElement("canvas"), S = sprite(k, col, 0.5, 0.25, 0), q = Math.min((0.9 * px) / S.h, px / S.w); c.width = c.height = px; c.getContext("2d").drawImage(S.c, (px - S.w * q) / 2, (px - S.h * q) / 2, S.w * q, S.h * q); return c; };

/* ───────── the engine ───────── */
let Chess = null, rules = null, eng = null, ready = null, waiting = null, token = 0;
const bringRules = () => rules || (rules = import("./vendor/chess.js").then((m) => { Chess = m.Chess; if (!game) { game = new Chess(); } dirty = true; }, (e) => { rules = null; throw e; }));
const quit = () => { if (eng) eng.terminate(); eng = ready = null; if (waiting) { waiting.no(new Error("engine")); waiting = null; } };
const engine = () => ready || (ready = new Promise((ok, no) => {
  try { eng = new Worker(ENGINE); } catch (e) { ready = null; return no(e); }
  const late = setTimeout(() => { quit(); no(new Error("engine")); }, 45000);
  eng.onerror = () => { clearTimeout(late); quit(); no(new Error("engine")); };
  eng.onmessage = (e) => { const l = String(e.data);
    if (l === "uciok") ["setoption name UCI_LimitStrength value true", "setoption name UCI_Elo value " + ELO, "setoption name Hash value 16", "isready"].forEach((c) => eng.postMessage(c));
    else if (l === "readyok") { clearTimeout(late); ok(); }
    else if (l.startsWith("bestmove") && waiting) { const w = waiting; waiting = null; w.ok(l.split(" ")[1]); } };
  eng.postMessage("uci");
}));
const ask = async () => { await engine(); const ms = game.history({ verbose: true }).map((m) => m.lan); return new Promise((ok, no) => { waiting = { ok, no }; eng.postMessage("position " + (fen0 ? "fen " + fen0 : "startpos") + (ms.length ? " moves " + ms.join(" ") : "")); eng.postMessage("go movetime " + THINK); }); };

/* ───────── the game ───────── */
let said = "", fen0 = "";   /* fen0: a game that starts from another position (the tests) */
const say = (k) => { said = k; status.textContent = k ? T(k) : ""; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const moves = () => { const h = game ? game.history() : [], o = []; for (let i = 0; i < h.length; i += 2) o.push(i / 2 + 1 + ". " + h[i] + (h[i + 1] ? " " + h[i + 1] : "")); list.start = 1; list.replaceChildren(...o.slice(-12).map((t) => { const li = document.createElement("li"); li.textContent = t; return li; })); };
const shut = () => { if (promo) { promo.remove(); promo = null; } };
const show = () => { words(); moves(); dirty = true; };
const finish = () => {   /* true when the game is over */
  if (game.isCheckmate()) { const c = game.turn(), k = men().find((m) => m.type === "k" && m.color === c); over = c === me ? "lose" : "win"; setTimeout(() => { if (!over) return; fall = { square: k.square, l: 0 }; setTimeout(() => { if (fall) { burst(k.square, c, 200, 240); dirty = true; } }, reduced ? 0 : 560); dirty = true; if (!NK.FLAT && !reduced) spin += 1.6; }, reduced ? 0 : 420); say("duel." + over); return true; }
  if (game.isDraw()) { over = "draw"; say("duel.draw"); return true; }
  return false;
};
const make = (m, slide = true) => { const d = game.move(m); last = { from: d.from, to: d.to }; if (d.captured) burst(d.isEnPassant() ? d.to[0] + d.from[1] : d.to, d.color === "w" ? "b" : "w", 46, 150); if (slide) MOVES.push({ from: d.from, to: d.to, l: 0 }); if (d.isKingsideCastle() || d.isQueensideCastle()) { const r = d.to[1], k = d.isKingsideCastle(); MOVES.push({ from: (k ? "h" : "a") + r, to: (k ? "f" : "d") + r, l: 0, hop: true }); } sel = null; to = []; show(); };
const reply = async () => {
  const id = ++token; thinking = true; say(ready && eng ? "duel.think" : "duel.load"); words();
  try { const t0 = performance.now(); await engine(); if (id !== token) return; say("duel.think"); const m = await ask(); await wait(Math.max(0, 650 + Math.random() * 500 - (performance.now() - t0))); if (id !== token) return;
    thinking = false; make(m); if (!finish()) say(game.inCheck() ? "duel.check" : "duel.you"); words(); }
  catch (e) { if (id === token) { thinking = false; over = "err"; say("duel.err"); words(); } }
};
const fresh = async () => { token++; shut(); try { await bringRules(); } catch (e) { say("duel.err"); return; } if (waiting) { waiting = null; quit(); } game = new Chess(); fen0 = ""; over = sel = last = fall = drag = null; to = []; thinking = false; GR.length = MOVES.length = 0; cur = me === "w" ? "e2" : "e7"; show(); if (me === "b") reply(); else say("duel.you"); };
const play = (from, dest, slide) => {
  const opt = game.moves({ square: from, verbose: true }).filter((m) => m.to === dest); if (!opt.length) return;
  if (opt[0].promotion) { choose(from, dest); return; }
  make({ from, to: dest }, slide); if (!finish()) reply();
};
const choose = (from, dest) => {   /* a pawn at the end of the board */
  shut(); const P = spot(dest), q0 = proj(P[0], 0, P[1]), S = clamp(N / 8, 44, 64); promo = document.createElement("div"); promo.className = "duel__pr"; promo.setAttribute("role", "group"); promo.setAttribute("aria-label", T("duel.promo")); promo.style.left = clamp(q0[0] - 2 * S, 0, N - 4 * S - 2) + "px"; promo.style.top = Math.max(0, q0[1] - S * 0.5) + "px"; promo.style.setProperty("--ps", S + "px");
  for (const k of "qrbn") { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", T("duel.n." + k)); b.appendChild(flat ? icon(me + k.toUpperCase(), Math.round(S * dpr) + 1) : portrait(k, me, Math.round(S * dpr))); b.addEventListener("click", () => { shut(); make({ from, to: dest, promotion: k }); if (!finish()) reply(); }); promo.appendChild(b); }
  promo.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); sel = null; to = []; show(); } });
  box.appendChild(promo); promo.firstChild.focus({ preventScroll: true });
};
const take = (s) => { const m = men().find((q) => q.square === s); if (!m || m.color !== me || !mine()) return false; sel = s; to = game ? [...new Set(game.moves({ square: s, verbose: true }).map((q) => q.to))] : []; show(); return true; };
const touch = (s) => {   /* a square chosen: with a click, a finger or Enter */
  shut(); cur = s; if (!game) { bringRules().then(() => touch(s), () => say("duel.err")); return; } engine().catch(() => {});   /* (it comes while the visitor thinks of the first move) */
  if (sel && to.includes(s)) { play(sel, s, true); return; } if (sel === s || !take(s)) { sel = null; to = []; show(); }
};

const where = (e) => { const r = grid.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * N, ((e.clientY - r.top) / r.height) * NH]; };
const sqAt = (p) => pick(p[0], p[1]);
grid.addEventListener("pointerdown", (e) => { if (e.button || e.pointerType === "touch" || !game) return; const p = where(e), s = sqAt(p); const was = sel; if (s && !(sel && to.includes(s)) && take(s)) { drag = { from: s, x: p[0], y: p[1], x0: p[0], y0: p[1], on: false, was }; engine().catch(() => {}); } });
/* going round the board: by dragging it, anywhere but a piece of one's own (with a finger, sideways and from anywhere: up and down still moves the page) */
grid.addEventListener("pointerdown", (e) => { if (e.button || flat || drag || !e.isPrimary) return; roll = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
const letGo = (e) => { if (!roll || e.pointerId !== roll.id) return; if (roll.on) { press = performance.now(); grid.style.cursor = ""; } roll = null; };
addEventListener("pointerup", letGo, { passive: true }); addEventListener("pointercancel", letGo, { passive: true });
addEventListener("pointermove", (e) => {
  if (roll && e.pointerId === roll.id) { const dx = e.clientX - roll.x, dy = e.clientY - roll.y; if (!roll.on && Math.hypot(dx, dy) > 6) { roll.on = orb.own = true; shut(); hover = null; grid.style.cursor = "grabbing"; } if (roll.on) { roll.x = e.clientX; roll.y = e.clientY; orb.tx -= dx * 0.009; orb.ty = clamp((orb.ty === null ? PITCH() : orb.ty) + dy * 0.006, 0.3, 1.4); return; } }
  if (e.pointerType === "touch") return; if (drag) { [drag.x, drag.y] = where(e); if (!drag.on && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 5) drag.on = true; if (drag.on) dirty = true; return; }
  if (!was) return; lean.tx = clamp(e.clientX / NK.VW) - 0.5; lean.ty = clamp(e.clientY / NK.VH) - 0.5;
  const s = A && grid.contains(e.target) ? sqAt(where(e)) : null; if (s !== hover) { hover = s; dirty = true; const m = s && men().find((q) => q.square === s); grid.style.cursor = s && to.includes(s) ? "pointer" : m && m.color === me && mine() ? "grab" : ""; }
}, { passive: true });
addEventListener("pointerup", (e) => { if (!drag) return; const d = drag; drag = null; dirty = true; press = performance.now(); if (!d.on) { if (d.was === d.from) { sel = null; to = []; show(); } return; } const o = under(...where(e), 0.2), n = o && Math.abs(o[0]) < 4 && Math.abs(o[1]) < 4 ? FILES[Math.floor(o[0] + 4)] + (8 - Math.floor(o[1] + 4)) : null, s = n && to.includes(n) ? n : sqAt(where(e)); if (s && to.includes(s)) play(d.from, s, false); }, { passive: true });
addEventListener("pointercancel", () => { drag = null; dirty = true; });
grid.addEventListener("click", (e) => {   /* (the mouse has already chosen on the way down; a key or a screen reader says the button itself) */
  if (e.detail && performance.now() - press < 60) return; const b = e.target.closest("[data-s]"), s = e.detail && A ? sqAt(where(e)) : b && b.dataset.s; if (s) touch(s);
});
grid.addEventListener("focusin", (e) => { ring = e.target.matches(":focus-visible"); dirty = true; }); grid.addEventListener("focusout", () => { ring = false; dirty = true; });
grid.addEventListener("keydown", (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); e.stopPropagation(); const [c, r] = at(cur); cur = sq(clamp(c + d[0], 0, 7), clamp(r + d[1], 0, 7)); words(); const b = cells.find((q) => q.dataset.s === cur); if (b) b.focus({ preventScroll: true }); dirty = true; }
  else if (e.key === "Escape" && sel) { e.preventDefault(); e.stopPropagation(); sel = null; to = []; show(); }
});
root.querySelector("[data-new]").addEventListener("click", fresh);
root.querySelector("[data-side]").addEventListener("click", () => { me = me === "w" ? "b" : "w"; if (reduced) turn = home(); moved = true; dirty = true; fresh(); });

/* flat or solid, and the view */
const dims = [...root.querySelectorAll("[data-dim]")], show3 = () => { dims.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.dim === "2") === flat))); root.classList.toggle("is-2d", flat); };
dims.forEach((b) => b.addEventListener("click", () => { flat = b.dataset.dim === "2"; shut(); roll = null; show3(); size(); moved = true; try { localStorage.setItem("nk-duel", flat ? "2" : "3"); } catch (e) {} }));
root.querySelector("[data-view]").addEventListener("click", () => { shut(); orb.v = orb.own ? 0 : (orb.v + 1) % VIEWS.length; orb.own = false; orb.x -= Math.round(orb.x / (2 * Math.PI)) * 2 * Math.PI; [orb.tx, orb.ty] = VIEWS[orb.v]; moved = true; });
try { flat = localStorage.getItem("nk-duel") === "2"; } catch (e) {} fl = flat ? 1 : 0; show3();

let was = false, chk = 0, spin = 0, moved = false, layoutAt = null, slow = 0;   /* slow: what a drawing costs, in ms; on a slow machine the camera keeps still */
/* on the way to it, its pieces are traced one in each frame: all in the first one, it stopped the scroll that brings it */
let early = 0; const ahead = (t) => { if (!A) { if (t - chk > 0.4) { chk = t; size(); } return; } const m = men()[early++]; if (m) { const [x, z] = spot(m.square); sprite(m.type, m.color, elev(x, z), cam.turn - lean.x * (1 - fl), 0); } };
NK.onFrame((t, dt) => {
  if (spin > 0.001) { const d = spin * (1 - Math.exp(-dt * 2.4)); spin -= d; B.hph += d; }
  const it = root.closest(".it"); if (!NK.play.at(root) && !(B.at === "about" && it.style.visibility !== "hidden")) { was = false; if (early < 32 && NK.turn(4, 1) && it && B.at === "about" && !B.fly) ahead(t); return; }
  if (!was || t - chk > 0.6) { chk = t; size(); if (!was) bringRules().catch(() => {}); was = true; } if (!A) return;
  if (intro < 1) { intro = Math.min(1, intro + dt / 1.1); dirty = true; }
  /* the camera: round to the other side when the visitor changes colour, and a little after the mouse */
  const goal = orb.ty === null ? PITCH() : orb.ty, y0 = tall(), far = Math.abs(home() - turn), away = Math.abs(orb.tx - orb.x) + Math.abs(goal - y0), e = 1 - Math.exp(-dt * 5), k = 1 - Math.exp(-dt * 11);
  if (reduced) { if (moved || away || fl !== +flat) { turn = home(); orb.x = orb.tx; orb.y = goal; fl = +flat; moved = true; } }
  else {
    if (far > 0.001) { turn += clamp(home() - turn, -dt * 3.2, dt * 3.2) * Math.min(1, 0.12 + far * 1.6); moved = true; }
    if (away > 0.001) { const q = roll ? k : e; orb.x += (orb.tx - orb.x) * q; orb.y = y0 + (goal - y0) * q; moved = true; }
    if (fl !== +flat) { fl = clamp(fl + (flat ? 1 : -1) * dt / 0.7); moved = true; }
    if (!drag && !(roll && roll.on) && !flat && slow < 14) { const u = lean.tx * -0.16 - lean.x, v = lean.ty * -0.07 - lean.y; if (Math.abs(u) + Math.abs(v) > 0.002) { lean.x += u * e; lean.y += v * e; moved = true; } }
  }
  const busy = !reduced && (far > 0.02 || away > 0.02 || fl !== +flat); if (busy !== rolling) { rolling = busy; dirty = true; }   /* (while it turns, the pieces are traced more roughly) */
  if (moved) { look(); dirty = true; moved = false; layoutAt = t + 0.15; } if (layoutAt !== null && t >= layoutAt) { layout(); layoutAt = null; }
  if (dirty) { const t0 = performance.now(), n = PIC.size; dirty = draw(dt) || !!(drag && drag.on); if (PIC.size === n) slow += (performance.now() - t0 - slow) * 0.1; }   /* (a drawing that had to trace new pieces does not count) */
});
I.onLang(() => { words(); say(said); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { A = null; dirty = true; });
words(); say("duel.you");
NK.duel = { get game() { return game; }, get over() { return over; }, get thinking() { return thinking; }, load: async (fen) => { await fresh(); game.load(fen); fen0 = fen; show(); }, touch, get cost() { return slow; }, get view() { return { turn: cam.turn, pitch: cam.pitch, flat: fl, rolling }; }, point: (s) => { const [x, z] = spot(s), p = proj(x, 0, z), r = grid.getBoundingClientRect(); return [r.left + (p[0] / N) * r.width, r.top + (p[1] / NH) * r.height]; } };
})();
