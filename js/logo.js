/* The mark: a cornicello (the horn) under a chess king's crown, drawn in characters (dots, at the size of the corner).
   Behind it a fire of three layers of ASCII burns all the time. It does not react to the pointer: it is always there.
   With reduced motion the fire is a single still frame. */
(() => {
"use strict";
const NK = window.NK, $ = NK.$, { clamp, smooth, reduced, RAMP } = NK, Q = NK.quality;

/* the symbol as a grid of 64 x 92 cells, each 0 (nothing) to 9 (solid); a cell is 1 wide and 1.75 high */
const ROWS = [
  "0000000000000000000000000000000060000000000000000000000000000000",
  "0000000000000000000000000000000090000000000000000000000000000000",
  "0000000000000000000000000000004796000000000000000000000000000000",
  "0000000000000000000000000000049987740000000000000000000000000000",
  "0000000000000000000000000000002796000000000000000000000000000000",
  "0000000000000000000000002500000590000004200000000000000000000000",
  "0000000000000000000000369863000492003478740000000000000000000000",
  "0000000000000000000000498789999997899887880000000000000000000000",
  "0000000000000000000000035750000290000357500000000000000000000000",
  "0000000000000000000000000500000494000004000000000000000000000000",
  "0000000000000000000000000000003997000000000000000000000000000000",
  "0000000000000000000000000000479997755000000000000000000000000000",
  "0000000000000000000000000006866403344500000000000000000000000000",
  "0000000000000000000000000077999996566652000000000000000000000000",
  "0000000000000000000000038999999877667669930000000000000000000000",
  "0004666300000000000000026444766543232224640000000002000004666000",
  "3489889854988980000000003999999998655469400000000029987477787873",
  "0043304686445893000000000099999929655684000000000099733665332320",
  "0036765004457952000000000029999705656730000000000037865003554500",
  "0003877302659800000000000009999907755720000000000000964004663000",
  "0000398650568900000000000009999905866730000000000004970055952000",
  "0000039760054970000000000299989400975594000000000039620457700000",
  "0000000997205798400000004999899050297668300000002698305776000000",
  "0000000397520569895002699999880040037666864200367763036762000000",
  "0000000039640035468999753354555550000000335676754530058700000000",
  "0000000006962003445567999999999999998976675454344200479000000000",
  "0000000000972356699778655520000022000003434555775740590000000000",
  "0000000000048765300035689999999739786654220200024479820000000000",
  "0000000000895302437725999999996552699986665434522204893000000000",
  "0000000000246642366492289999944884048755523860442466220000000000",
  "0000000000006975464260399999997032798876530300343599000000000000",
  "0000000000039555457605899999999959987778664223433648500000000000",
  "0000000000034367657555444466666666654544233554556754300000000000",
  "0000000000000664457789999999999999787867777655443490000000000000",
  "0000000000004788787654333220000000000002223455666985000000000000",
  "0000000000009975420000235589977666555433000000234789000000000000",
  "0000000000009800000446555553202202002332444453000049200000000000",
  "0000000000000452403500002365534242202000000025303450000000000000",
  "0000000000000002320043335898776463443020002300023000000000000000",
  "0000000000000000000095245899976775343230003462000000000000000000",
  "0000000000000000000029446799999877554322003465000000000000000000",
  "0000000000000000000009854689999998765343200456200000000000000000",
  "0000000000000000000002985588999999886533300347400000000000000000",
  "0000000000000000000000297557799999997643230236600000000000000000",
  "0000000000000000000000048756799999998765442245800000000000000000",
  "0000000000000000000000003874457999998654332033800000000000000000",
  "0000000000000000000000000098558799999987433003900000000000000000",
  "0000000000000000000000000006956798999977544402950000000000000000",
  "0000000000000000000000000000374467799865433230660000000000000000",
  "0000000000000000000000000000078567879977544340670000000000000000",
  "0000000000000000000000000000006977899987654540770000000000000000",
  "0000000000000000000000000000002965689976443300550000000000000000",
  "0000000000000000000000000000000397879998754330850000000000000000",
  "0000000000000000000000000000000396889997644232920000000000000000",
  "0000000000000000000000000000000598899997542224800000000000000000",
  "0000000000000000000000000000002999899987643336800000000000000000",
  "0000000000000000000000000000003999999965330244200000000000000000",
  "0000000000000000000000000000039999999754302366000000000000000000",
  "0000000000000000000000000000299999998654203662000000000000000000",
  "0000000000000000000000000004999999864300004500000000000000000000",
  "0000000000000000000000000069999997665420266300000000000000000000",
  "0000000000000000000000000699999887433002460000000000000000000000",
  "0000000000000000000000039999999654200046500000000000000000000000",
  "0000000000000000000000299999985542002653000000000000000000000000",
  "0000000000000000000000699997653200036300000000000000000000000000",
  "0000000000000000000009999978634003560000000000000000000000000000",
  "0000000000000000000008999775420026600000000000000000000000000000",
  "0000000000000000000059997654202066000000000000000000000000000000",
  "0000000000000000000099997655304570000000000000000000000000000000",
  "0000000000000000000059965430204600000000000000000000000000000000",
  "0000000000000000000009987653404900000000000000000000000000000000",
  "0000000000000000000009976654205700000000000000000000000000000000",
  "0000000000000000000009997762404700000000000000000000000000000000",
  "0000000000000000000000997664302550000000000000000000000000000000",
  "0000000000000000000000699676640483000000000000000000000000000000",
  "0000000000000000000000269967643047000000000000000000000000000000",
  "0000000000000000000000002897665305700000000000000000000000000000",
  "0000000000000000000000000059996632390000000000000000000000000000",
  "0000000000000000000000000000579765246200000000000000000000000000",
  "0000000000000000000000000000000699853760000000000000000000000000",
  "0000000000000000000000000000000006998475000000000000000000000000",
  "0000000000000000000000000000000000059947300000000000000000000000",
  "0000000000000000000000000000000000004985720000000000000000000000",
  "0000000000000000000000000000000000000597750000000000000000000000",
  "0000000000000000000000000000000000000099630000000000000000000000",
  "0000000000000000000000000000000000000059830000000000000000000000",
  "0000000000000000000000000000000000000079400000000000000000000000",
  "0000000000000000000000000000000000000099000000000000000000000000",
  "0000000000000000000000000000000000000493000000000000000000000000",
  "0000000000000000000000000000000000000600000000000000000000000000",
  "0000000000000000000000000000000000027000000000000000000000000000",
  "0000000000000000000000000000000000040000000000000000000000000000"
];
const GC = 64, GR = 92;
const SRC = new Float32Array(GC * GR); ROWS.forEach((row, y) => { for (let x = 0; x < GC; x++) SRC[y * GC + x] = (row.charCodeAt(x) - 48) / 9; });
/* the same symbol coarser: f x f cells become one dot */
const pool = (f, gain) => { const c = GC / f, r = GR / f, d = new Float32Array(c * r); for (let y = 0; y < GR; y++) for (let x = 0; x < GC; x++) d[((y / f) | 0) * c + ((x / f) | 0)] += SRC[y * GC + x]; for (let i = 0; i < d.length; i++) d[i] = Math.pow(clamp((d[i] / (f * f)) * gain), 0.9); return { c, r, d }; };
const DOTS = pool(4, 1.9);   /* 16 x 23 dots */
/* (round 31: the boss of the chat mode draws this same symbol, flying and large: it reads the grid from here) */
NK.logoMark = { SRC, GC, GR, DOTS, rect: () => { const a = $(".logo"); return a ? a.getBoundingClientRect() : null; } };

/* ───────── fire: noise, and the shape the symbol gives it ───────── */
const rnd = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), a = rnd(xi, yi), b = rnd(xi + 1, yi), c = rnd(xi, yi + 1), d = rnd(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => 0.65 * vn(x, y) + 0.35 * vn(x * 2.1 + 7.3, y * 2.1 + 3.1);
/* three layers of fire, one in front of the other: the back one is wide, slow and dark; the front one is small, quick and hot.
   Each one is a flame-shaped bed (tip: height above the crown, and hw: half width at the base, as shares of the symbol's height and width)
   that its own noise eats into tongues. m: size of its characters; sx / sy: how fine the tongues are; sp: how fast they rise (rows per second). */
const LAYERS = [
  { m: 1.5, tip: 0.6, hw: 1.6, sx: 0.55, sy: 0.34, fy: 0.9, sp: 1.7, thr: 0.2, gn: 1.6, ph: 3.1, wob: 1.1, col: ["rgba(112,9,9,.22)", "rgba(145,12,12,.32)", "rgba(180,16,16,.42)", "rgba(214,22,22,.52)"] },
  { m: 1.0, tip: 0.42, hw: 1.2, sx: 0.75, sy: 0.42, fy: 0.9, sp: 3.8, thr: 0.26, gn: 1.65, ph: 0, wob: 0.8, col: ["rgba(205,16,16,.4)", "rgba(255,26,26,.6)", "rgba(255,52,30,.76)", "rgba(255,98,48,.88)"] },
  { m: 0.72, tip: 0.24, hw: 0.85, sx: 1.0, sy: 0.55, fy: 0.9, sp: 6, thr: 0.3, gn: 1.75, ph: 5.7, wob: 0.6, col: ["rgba(255,70,30,.55)", "rgba(255,112,52,.74)", "rgba(255,166,96,.88)", "rgba(255,214,160,.96)"] }
];

/* ───────── the stage: a small canvas fixed to the corner, the size of the emblem plus the fire around it ───────── */
const st = { k: 0.066, cv: null, g: null, halo: null, dots: null, dpr: 1, rx: 0, ry: 0, w: 0, h: 0, cw: 4, ch: 7, W: 0, H: 0, n: 0, t0: 0, L: [] };

const bake = () => {   /* the emblem itself never changes: a dark silhouette (so the fire does not eat it) and the white dots, drawn once */
  const mk = (k) => { const c = st[k] || (st[k] = document.createElement("canvas")); c.width = st.cv.width; c.height = st.cv.height; const e = c.getContext("2d"); e.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); e.clearRect(0, 0, st.W, st.H); return e; };
  const cw = st.w / DOTS.c, ch = st.h / DOTS.r, dw = cw * 0.88, dh = ch * 0.86, pad = Math.max(0.5, cw * 0.4), hl = mk("halo"), dt = mk("dots");
  hl.fillStyle = "#000";
  for (let y = 0; y < DOTS.r; y++) for (let x = 0; x < DOTS.c; x++) {
    const v = DOTS.d[y * DOTS.c + x]; if (v < 0.07) continue;
    hl.fillRect(st.rx + x * cw - pad, st.ry + y * ch - pad, cw + 2 * pad, ch + 2 * pad);
    dt.fillStyle = "rgba(255,255,255," + (0.2 + 0.8 * v).toFixed(3) + ")"; dt.fillRect(st.rx + x * cw + (cw - dw) / 2, st.ry + y * ch + (ch - dh) / 2, dw, dh);
  }
};

const layout = () => {
  const a = $(".logo"), cv = st.cv; if (!a || !cv) return;
  const r = a.getBoundingClientRect(), h = r.height || 64, w = r.width || h * 0.3975, cx = r.left + w / 2, yb = r.top + h * 0.97;
  st.rx = r.left; st.ry = r.top; st.w = w; st.h = h; st.dpr = Q.dpr;
  st.cw = clamp(h * st.k * 0.62, 2.2, 4); st.ch = st.cw * 1.85;   /* dense fire (round 18) */
  st.W = Math.ceil(cx + w * LAYERS[0].hw + 3); st.H = Math.ceil(r.top + h * 1.07);
  cv.width = Math.round(st.W * st.dpr); cv.height = Math.round(st.H * st.dpr); cv.style.width = st.W + "px"; cv.style.height = st.H + "px";
  st.L = LAYERS.map((L) => {   /* the cells of each layer that its flame-shaped bed reaches, with how strong the bed is there */
    const m = Q.tier ? L.m * 1.3 : L.m, cw = st.cw * m, ch = st.ch * m, cols = Math.ceil(st.W / cw), rows = Math.ceil(st.H / ch), yt = r.top - L.tip * h, ci = [], cj = [], core = [], th = [];
    for (let j = 0; j < rows; j++) {
      const t = (yb - (j + 0.5) * ch) / (yb - yt); if (t < 0 || t > 1) continue;
      const hw = w * L.hw * Math.pow(1 - Math.pow(t, 1.4), 0.6) * (0.5 + 0.5 * smooth(0, 0.34, t)); if (hw < 1) continue;
      for (let i = 0; i < cols; i++) {
        const d = Math.abs((i + 0.5) * cw - cx) / hw; if (d >= 1) continue;
        const e = (1 - Math.pow(d, 1.6)) * (0.62 + 0.38 * smooth(0, 0.45, t)) * (1 - Math.pow(t, 1.8)); if (e < 0.03) continue;
        ci.push(i); cj.push(j); core.push(e); th.push(t);
      }
    }
    return { m, cw, ch, n: ci.length, ci: Int16Array.from(ci), cj: Int16Array.from(cj), core: Float32Array.from(core), th: Float32Array.from(th), lv: new Float32Array(ci.length), tq: new Float32Array(ci.length) };
  });
  bake(); st.still = true;
};

const fire = (g, ta, fe) => {
  LAYERS.forEach((L, li) => {
    if (Q.tier >= 2 && li === 2) return;
    const S = st.L[li], { n, ci, cj, core, th, lv, tq } = S; if (!S.n) return;
    for (let k = 0; k < n; k++) {
      const bx = ci[k] + 0.5, by = cj[k] + 0.5, nz = fbm(bx * L.sx + L.wob * Math.sin(by * L.fy + ta * 1.3 + L.ph) + L.ph, (by + ta * L.sp) * L.sy);
      const hh = core[k] * L.gn * fe * (0.2 + 1.7 * smooth(0.22, 0.78, nz)) - L.thr, v = hh > 0 ? Math.min(1, hh / (1 - L.thr)) : 0;
      lv[k] = v; tq[k] = Math.min(0.999, v * 0.72 + (1 - th[k]) * 0.28);
    }
    /* (pre-drawn glyphs, round 19: ~500 fillText a frame for the fire weighed on every frame of the experience) */
    const A = NK.charAtlas("700", +(S.ch * 0.92).toFixed(1), RAMP, L.col);
    for (let k = 0; k < n; k++) { const v = lv[k]; if (v > 0.02) A.put(g, 1 + Math.min(8, (v * 8.99) | 0), (tq[k] * 4) >> 0, (ci[k] + 0.5) * S.cw, (cj[k] + 0.5) * S.ch); }
  });
};

/* ta: time (the fire moves with it); fe: how much fire there is (0 = none, 1 = all of it) */
const draw = (ta, fe) => {
  const g = st.g; if (!g || !st.dots) return;
  g.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); g.clearRect(0, 0, st.W, st.H);
  g.textAlign = "center"; g.textBaseline = "middle";
  if (fe > 0.01) fire(g, ta, fe);
  const ha = 0.7 * smooth(0, 0.35, fe);
  if (ha > 0.01) { g.globalAlpha = ha; g.drawImage(st.halo, 0, 0, st.W, st.H); g.globalAlpha = 1; }
  g.drawImage(st.dots, 0, 0, st.W, st.H);
};

NK.boot(() => {
  const a = $(".logo"); if (!a) return;
  const cv = (st.cv = a.querySelector("canvas")); if (!cv) return; st.g = cv.getContext("2d");
  layout(); NK.onResize(layout); NK.onQuality(layout);
  NK.onFrame((t) => {
    if (NK.covered) return;   /* (round 31: the symbol has flown off: the boss has its corner) */
    if (reduced) { if (st.still) { draw(2.6, 1); st.still = false; } return; }   /* one still frame */
    if (!NK.started) { if (st.still) { draw(0, 0); st.still = false; } return; }   /* the emblem alone until the page has come in */
    if (!st.t0) st.t0 = t;
    st.still = false;
    if (Q.tier > 0 ? !NK.turn(Q.tier >= 2 ? 3 : 2, 1) : NK.fastScreen && !NK.turn(2, 0)) return;   /* (round 27: on the frames the ring of work does not take) */
    NK.logoAt = NK.fno; draw(t, smooth(0, 2.4, t - st.t0));
  });
});
})();
