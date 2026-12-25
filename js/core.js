/* NK engine — viewport and modes, quality, input, scroll, ASCII fields, decode, pixel type, portrait, dock.
   Plain script (no modules, no build): it works the same from disk or from a server. Needs translations.js first. */
(() => {
"use strict";
const NK = (window.NK = {});
const I = window.NK_I18N;
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const reduced = mq("(prefers-reduced-motion: reduce)");
const touch = mq("(hover: none)") || mq("(pointer: coarse)");
const FLAT = reduced || /[?&]flat(=1|&|$)/.test(location.search);   // no flight: the page keeps its normal flow (reduced motion, or ?flat)
Object.assign(NK, { clamp, lerp, smooth, hash, $, $$, reduced, touch, FLAT, t: I.t, num: I.fmtNum, I });
root.classList.toggle("flat", FLAT); root.classList.toggle("touch", touch);

/* ───────── the content that is not text: names, links, numbers (every sentence lives in translations.js) ───────── */
NK.DATA = window.NK_DATA;   /* the data itself lives in js/data.js (it is shared with the simple page) */
/* a value is a number (formatted for the language), a literal, or { k: key } (translated) */
NK.val = (v) => (typeof v === "number" ? I.fmtNum(v) : v && v.k ? I.t(v.k) : v);
NK.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ───────── viewport: one stable height (the small viewport, so the phone's address bar never moves the layout), and the mode ───────── */
const modeCbs = [], sizeCbs = [], qualCbs = [];
NK.onResize = (fn) => sizeCbs.push(fn);
NK.onMode = (fn) => modeCbs.push(fn);
NK.onQuality = (fn) => qualCbs.push(fn);
NK.VW = innerWidth; NK.VH = innerHeight; NK.CH = innerHeight; NK.tall = false; NK.short = false;
let pSmall = null, pLarge = null;
const probe = (unit) => {
  const d = document.createElement("div"); d.setAttribute("aria-hidden", "true");
  d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:100" + unit + ";visibility:hidden;pointer-events:none;z-index:-1";
  (document.body || root).appendChild(d); return d;
};
NK.sync = (force) => {
  if (!pSmall) { pSmall = probe("svh"); pLarge = probe("lvh"); }
  const vw = Math.max(1, root.clientWidth || innerWidth);
  let vh = pSmall.offsetHeight; if (!(vh > 120)) vh = innerHeight;
  let ch = pLarge.offsetHeight; if (!(ch >= vh)) ch = vh; ch = Math.max(ch, innerHeight, vh);
  const tall = vw / vh < 0.92 || vw < 520, short = !tall && vh < 560, modeChanged = tall !== NK.tall || short !== NK.short;
  const changed = force || vw !== NK.VW || Math.abs(vh - NK.VH) > 1 || ch !== NK.CH || modeChanged;
  NK.VW = vw; NK.VH = vh; NK.CH = ch; NK.tall = tall; NK.short = short;
  root.classList.toggle("tall", tall); root.classList.toggle("short", short); root.classList.toggle("hs", tall && vh < 720); root.classList.toggle("hxs", tall && vh < 600);
  root.style.setProperty("--vh", vh + "px"); root.style.setProperty("--ch", ch + "px"); root.style.setProperty("--vw", vw + "px");
  if (!changed) return;
  for (let i = 0; i < sizeCbs.length; i++) sizeCbs[i](vw, vh, modeChanged);
  if (modeChanged) for (let i = 0; i < modeCbs.length; i++) modeCbs[i](tall);
};
let rzT = 0, rzF = 0;
addEventListener("resize", () => { if (rzF) return; rzF = requestAnimationFrame(() => { rzF = 0; NK.sync(); }); });
addEventListener("orientationchange", () => { clearTimeout(rzT); rzT = setTimeout(() => NK.sync(), 260); });

/* ───────── quality: three tiers, chosen by what the device can do (the loop steps down when frames are slow; ?q=0|1|2 pins one) ───────── */
const qm = location.search.match(/[?&]q=([0-2])/);
const lowEnd = (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2 || matchMedia("(hover: none) and (pointer: coarse)").matches;   /* a device that says it is small, or a touch phone (dense ASCII is heavy there), starts one step down */
const Q = (NK.quality = { tier: qm ? +qm[1] : lowEnd ? 1 : 0, fixed: !!qm, dpr: 1, stars: 600, skip: 2 });
NK.applyQuality = () => {
  const t = Q.tier, cap = [2, 1.25, 1][t];
  Q.dpr = Math.min(devicePixelRatio || 1, cap); Q.stars = Math.round((NK.tall ? 300 : 820) * [1, 0.62, 0.36][t]); Q.skip = [2, 2, 3][t];
  for (let i = 0; i < qualCbs.length; i++) qualCbs[i](Q);
};
NK.onMode(() => NK.applyQuality());

/* ───────── frame loop, pointer, touch ───────── */
const loops = []; let lastT = 0, ema = 0, qn = 0, lastQ = 0, bad = 0, tv = 0;
/* round 27: the frame number, and turns for the drawings that skip frames on a slower device: each takes a fixed turn (period, phase), so two of them never stack on the same frame (that made every other frame a slow one) */
NK.fno = 0; NK.turn = (period, phase) => (NK.fno + phase) % period === 0;
NK.onFrame = (fn, first) => (first ? loops.unshift(fn) : loops.push(fn));   /* first: runs before the others (the stage decides the camera before the flight draws it) */
/* a fast screen (over about 95 Hz): there a frame is 6 to 10 ms, so the heavy drawings of the selector share them out (flight.js) and the logo's fire takes every other one.
   Read from the gaps between frames: a third of them short in half a second says so (the light screens at the start show it), and four seconds with none takes it back (the window moved) */
NK.fastScreen = false; let gapAt = 0, gapN = 0, gapS = 0;
const readScreen = (now) => {
  const gap = now - gapAt; gapAt = now; if (gap > 200) { gapN = gapS = 0; return; }
  gapN++; if (gap < 10.5) gapS++;
  if (!NK.fastScreen ? gapN >= 60 : gapN >= 400) { if (gapS > gapN * 0.33) NK.fastScreen = true; else if (NK.fastScreen && !gapS) NK.fastScreen = false; gapN = gapS = 0; }
};
const tick = (now) => {
  readScreen(now);
  const t = now / 1000, dt = Math.min(0.05, Math.max(0.001, t - (lastT || t - 0.016))); lastT = t;
  tv += dt; NK.fno++;
  /* (round 26: while the page builds in steps nothing half-built is drawn) (round 27: a loop that throws is reported once and skipped for that frame; the others, and the next frames, go on: before, one error froze the whole site) */
  if (!NK.booting) for (let i = 0; i < loops.length; i++) { try { loops[i](tv, dt); } catch (e) { const f = loops[i]; if (!f.__err) { f.__err = 1; console.warn("NK: a frame loop failed", e); } } }
  if (!Q.fixed && !document.hidden && NK.started) {
    /* frames are counted over each second, from 3s after the page is up (the load itself stutters): three seconds in a row under 24 fps step the quality down (seconds, not frames, so a slow device is helped soon) */
    if (!qn) qn = now + 3000;
    else if (now - lastQ > 400) { qn = Math.max(qn, now); ema = 0; }   /* a gap (hidden, a long stall at a load): start the second again */
    if (now >= qn) { ema++; if (now - qn >= 1000) { bad = ema * 1000 / (now - qn) < (touch ? 29 : 24) ? bad + 1 : 0;   /* (a phone at 25 to 28 looks stuck, and was left there; 30 is what some give when they save battery) */ qn = now; ema = 0; if (bad >= 3 && Q.tier < 2) { Q.tier++; bad = 0; NK.applyQuality(); } } }
    lastQ = now;
  }
  requestAnimationFrame(tick);
};
const mouse = (NK.mouse = { x: innerWidth * 0.62, y: innerHeight * 0.46, sx: innerWidth * 0.62, sy: innerHeight * 0.46, nx: 0.24, ny: -0.08, moved: false, at: -1e9, down: false, touch: false });
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; mouse.at = performance.now(); mouse.touch = e.pointerType === "touch"; }, { passive: true });
addEventListener("pointerdown", (e) => { mouse.down = true; mouse.touch = e.pointerType === "touch"; }, { passive: true });
for (const ev of ["pointerup", "pointercancel", "touchend", "touchcancel"]) addEventListener(ev, () => { mouse.down = false; }, { passive: true });   /* (round 29: a touch that turns into a scroll ends with pointercancel, not pointerup: the finger stayed "down" for good) */
const finger = (e) => { const q = e.touches && e.touches[0]; if (!q) return; mouse.x = q.clientX; mouse.y = q.clientY; mouse.moved = true; mouse.at = performance.now(); mouse.touch = true; };
addEventListener("touchstart", finger, { passive: true }); addEventListener("touchmove", finger, { passive: true });
/* round 28: a phone's tilt steers the view (the stars, the portrait, the worlds lean with it), measured from however it is held: the rest pose follows slowly.
   (Where the browser asks leave for it, iOS, it is not asked: the slow sway stays) */
const tilt = (NK.tilt = { on: false, at: -1e9, b: 0, g: 0, rb: null, rg: null });
if (touch && !reduced) addEventListener("deviceorientation", (e) => {
  if (e.beta == null || e.gamma == null) return; const now = performance.now();
  if (tilt.rb === null || now - tilt.at > 3000) { tilt.rb = e.beta; tilt.rg = e.gamma; }
  tilt.rb += (e.beta - tilt.rb) * 0.004; tilt.rg += (e.gamma - tilt.rg) * 0.004;
  tilt.b = e.beta - tilt.rb; tilt.g = e.gamma - tilt.rg; tilt.at = now; tilt.on = true;
}, { passive: true });
NK.onFrame((t, dt) => {
  if (mouse.hold) return;   /* (a trip between two screens: the view holds its lean until it is over, js/flight.js) */
  const now = performance.now(), idle = touch && now - mouse.at > 2200, tl = idle && tilt.on && now - tilt.at < 1500;
  /* with no pointer (a phone) the view leans with the phone's tilt, or else sways on its own, slowly; a finger on the glass takes over */
  const tx = tl ? NK.VW * (0.5 + 0.46 * clamp(tilt.g / 11, -1, 1)) : idle ? NK.VW * (0.5 + 0.3 * Math.sin(t * 0.23)) : mouse.x, ty = tl ? NK.VH * (0.5 + 0.36 * clamp(tilt.b / 11, -1, 1)) : idle ? NK.VH * (0.5 + 0.22 * Math.sin(t * 0.31 + 1.3)) : mouse.y;
  const k = 1 - Math.pow(1 - (tl ? 0.14 : idle ? 0.05 : 0.16), dt * 60);   /* (round 29: the tilt answers quickly, and 11° is the whole way: it asked for too much leaning) */
  mouse.sx += (tx - mouse.sx) * k; mouse.sy += (ty - mouse.sy) * k;
  mouse.nx = (mouse.sx / NK.VW) * 2 - 1; mouse.ny = (mouse.sy / NK.VH) * 2 - 1;
});

/* ───────── assets: the optional portrait photo, and the fonts (the ASCII type is measured with them) ───────── */
NK.img = {};
NK.ready = (async () => {
  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.fetchPriority = "high"; i.src = src; });
  if (NK.DATA.face && !NK.FLAT) load(NK.DATA.face).then((i) => { NK.img.face = i; });   /* (nobody waits for it: it forms when it comes) */
  if (NK.DATA.portrait) NK.img.portrait = await load(NK.DATA.portrait);
  try { await Promise.all([document.fonts.load('700 100px Tektur'), document.fonts.load('500 40px Tektur'), document.fonts.load('400 13px "Share Tech Mono"'), document.fonts.load('700 13px "Share Tech Mono"')]); } catch (e) {}
  if (document.fonts && document.fonts.ready) { try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) {} }
  return NK;
})();
const boots = []; NK.boot = (fn) => boots.push(fn); NK.boots = boots;
/* round 26: the build is cut into steps; every ~30 ms of work the browser gets the thread back and paints a frame: the loader moves, the page never freezes. Under that
   it goes straight on: a frame between every two steps was, on a phone, a fifth of a second of waiting */
let pT = 0; NK.booting = false;
NK.pause = () => { const now = performance.now(); if (now - pT < 30) return null; return new Promise((r) => requestAnimationFrame(() => setTimeout(() => { pT = performance.now(); r(); }, 0))); };
NK.started = false; NK.startAt = 0;

/* ───────── smooth scroll: native scroll gives the height, a lerped value drives everything that moves ───────── */
NK.scroller = ({ spacer, ease = 0.085, height }) => {
  const S = (NK.scroll = { y: 0, target: 0, vel: 0, max: 1, p: 0, vh: NK.VH, vw: NK.VW, flat: false });
  const measure = () => { S.vh = NK.VH; S.vw = NK.VW; const h = height(S); spacer.style.height = Math.round(h + (NK.CH - NK.VH)) + "px"; S.max = Math.max(1, h - S.vh); };
  NK.onResize(measure); measure();
  S.y = S.target = scrollY;
  /* round 25: the scroll position is read when the page scrolls, not in the frame: read in the frame, after the frame's own style writes, it made the browser redo the
     styles there and then (a tenth of a phone's frame) */
  let sy = scrollY; addEventListener("scroll", () => { sy = scrollY; }, { passive: true }); NK.onResize(() => { sy = scrollY; });
  NK.onFrame((t, dt) => {
    S.target = sy;
    const k = reduced ? 1 : 1 - Math.pow(1 - (touch ? Math.max(ease, 0.15) : ease), dt * 60);   /* (round 25: under a finger the view follows it closer; the glide on top of the phone's own momentum read as lag) */
    const prev = S.y; S.y += (S.target - S.y) * k; if (Math.abs(S.target - S.y) < 0.05) S.y = S.target;
    S.vel = (S.y - prev) / Math.max(dt, 1e-3); S.p = clamp(S.y / S.max);
  });
  S.remeasure = measure;
  NK.goto = (y, snap) => { const to = clamp(y, 0, S.max); scrollTo({ top: to, left: 0, behavior: "auto" }); sy = scrollY; if (snap) S.y = S.target = to; };
  return S;
};
/* flat page: the browser scrolls the normal flow; this only feeds the dock and the readouts */
NK.flatScroll = () => {
  /* (max is asked for, not kept: an address with a section scrolls before the first frame, when a kept one still said the page was one pixel long) */
  const S = (NK.scroll = { y: scrollY, target: scrollY, vel: 0, get max() { return Math.max(1, root.scrollHeight - innerHeight); }, p: 0, vh: NK.VH, vw: NK.VW, flat: true });
  NK.onFrame(() => { S.y = S.target = scrollY; S.vh = NK.VH; S.vw = NK.VW; S.p = clamp(S.y / S.max); });
  NK.goto = (y, snap) => scrollTo({ top: clamp(y, 0, S.max), behavior: reduced || snap ? "auto" : "smooth" });
  return S;
};

/* ───────── ASCII field: a canvas of glyphs whose density the caller fills in ───────── */
const RAMP = " .:-=+*#%@";
NK.RAMP = RAMP;
/* ───────── high-density ASCII (round 18, NK: "cada carácter casi como un píxel"): a long ramp, a tiny mono font, every glyph pre-drawn once into an atlas
   (four brightness bands, white and red) and stamped with drawImage, so tens of thousands of characters stay cheap. NK.glyphs(fs) gives the atlas and the
   glyphs' own cell (taller than wide); NK.stamp draws a grid of brightness (0..1) and red marks into any cell size ───────── */
const HRAMP = ".'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
NK.HRAMP = HRAMP;
const GLY = {};
NK.glyphs = (fs, snap = false, heavy = false) => {
  fs = Math.round(fs * 2) / 2; const d = Q.dpr, key = fs + "@" + d + (snap ? "s" : "") + (heavy ? "h" : ""); if (GLY[key]) return GLY[key];
  const c = document.createElement("canvas"), x = c.getContext("2d"), font = "400 " + fs + 'px "Share Tech Mono", ui-monospace, monospace'; x.font = font;
  const sn = snap && d >= 1.5 ? d : 10;   /* (round 34, snap: the cell a whole number of device pixels, so every row lands the same way: at 1.5x+ thin drawings striped.
     Elsewhere the sizes are laid out to the tenth, and at 1x whole pixels would be too coarse) */
  const cw = Math.max(Math.ceil(1.6 * sn) / sn, Math.round(x.measureText("M").width * 0.95 * sn) / sn), ch = Math.round(fs * 0.98 * sn) / sn, n = HRAMP.length, LV = [0.3, 0.5, 0.72, 0.95], gw = Math.ceil(cw * d) + 1, gh = Math.ceil(ch * d) + 1;
  c.width = gw * n; c.height = gh * LV.length * 2; x.font = font; x.setTransform(d, 0, 0, d, 0, 0); x.textAlign = "center"; x.textBaseline = "middle";
  for (let col = 0; col < 2; col++) LV.forEach((a, l) => { x.fillStyle = (col ? "rgba(255,26,26," : "rgba(255,255,255,") + a + ")"; for (let k = 0; k < n; k++) { const px = (k * gw + gw / 2) / d, py = ((col * 4 + l) * gh + gh / 2) / d; x.fillText(HRAMP[k], px, py); if (heavy) x.fillText(HRAMP[k], px + Math.max(0.5, fs * 0.09), py); } });   /* (round 37, heavy: each glyph struck twice, a touch apart: thicker strokes) */
  const A = { c, cw, ch, gw, gh, n, d, fs }; if (!document.fonts || document.fonts.check(font)) GLY[key] = A;   /* kept only once the font is in (until then it is drawn again next time) */
  return A;
};
/* round 19: a few characters in a few colours, pre-drawn once, for things drawn char by char every frame (the stars, the logo's fire). fillText of ~1200 characters a
   frame held the selector at 55 fps on a 165 Hz screen; a drawImage from here costs a fraction. a.put(x, char index, style index, centre x, centre y) */
const CHA = {};
NK.charAtlas = (weight, fs, chars, styles) => {
  /* (round 27: asked every frame by the stars and the fire: a quick look-up by the styles array itself, before building the key string) */
  const qm = styles.__nkA || (styles.__nkA = new Map()), qk = (+weight || 0) * 1e5 + Math.round(fs * 100) + Q.dpr * 0.001, qa = qm.get(qk);
  if (qa && qa.ok && qa.chars === chars) return qa;
  const d = Q.dpr, key = weight + "|" + fs + "|" + chars + "|" + styles.join(";") + "@" + d, font = weight + " " + fs + 'px "Share Tech Mono", ui-monospace, monospace', o = CHA[key];
  if (o && (o.ok || !document.fonts || !document.fonts.check(font))) { if (o.ok) qm.set(qk, o); return o; }   /* (made again once, when the font has come in) */
  const c = document.createElement("canvas"), x = c.getContext("2d"); x.font = font;
  const cw = Math.ceil(x.measureText("M").width + fs * 0.4), ch = Math.ceil(fs * 1.4), gw = Math.ceil(cw * d), gh = Math.ceil(ch * d);
  c.width = gw * chars.length; c.height = gh * styles.length; x.setTransform(d, 0, 0, d, 0, 0); x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
  styles.forEach((s, j) => { x.fillStyle = s; for (let k = 0; k < chars.length; k++) x.fillText(chars[k], (k * gw + gw / 2) / d, (j * gh + gh / 2) / d); });
  const A = { c, cw: gw / d, ch: gh / d, d, gw, gh, put: (g, k, j, px, py) => g.drawImage(c, k * gw, j * gh, gw, gh, px - gw / d / 2, py - gh / d / 2, gw / d, gh / d) };   /* (cw, ch: one cell exactly, so the GPU stamp can draw from it) */
  A.ok = !document.fonts || document.fonts.check(font); A.chars = chars; CHA[key] = A; if (A.ok) qm.set(qk, A);
  return A;
};
/* round 19: the stamp on the GPU. Thousands of drawImage calls a frame were the cost of the dense ASCII (NK: "se nota lageado"); here every cell is one instance of
   a quad in a single WebGL2 draw, read from the same atlas, and the result is drawn onto the caller's canvas in one drawImage. Where WebGL2 is missing, the old loop. */
const GLS = (() => {
  let cv = null, gl = null, ok = null, prog, vao, ibuf, uRes, uDsz, uOff, uGsz, uTsz, cap = 0, data = null, W = 0, H = 0; const tex = new WeakMap();
  const init = () => {
    try {
      cv = document.createElement("canvas"); cv.width = cv.height = 16; gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      if (!gl) return false;
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nlayout(location=0) in vec2 q;layout(location=1) in vec4 a;uniform vec2 res,dsz,off,gsz,tsz;out vec2 uv;flat out float solid;void main(){vec2 p=a.xy-off+q*dsz;if(a.w<0.0){p=a.xy+q*(dsz-2.0*off);}gl_Position=vec4(p.x/res.x*2.0-1.0,1.0-p.y/res.y*2.0,0.0,1.0);solid=a.w<0.0?1.0:0.0;uv=(vec2(a.z,max(a.w,0.0))*gsz+q*gsz)/tsz;}"));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "#version 300 es\nprecision mediump float;in vec2 uv;flat in float solid;uniform sampler2D t;out vec4 o;void main(){o=solid>0.5?vec4(0.0,0.0,0.0,1.0):texture(t,uv);}"));
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(prog = pr);
      [uRes, uDsz, uOff, uGsz, uTsz] = ["res", "dsz", "off", "gsz", "tsz"].map((u) => gl.getUniformLocation(pr, u));
      vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ok = false; });
      return true;
    } catch (e) { return false; }
  };
  const texOf = (A) => { let t = tex.get(A); if (t) return t; t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A.c); tex.set(A, t); return t; };
  /* draws m/4 glyph quads [x, y (the cell's top left, in x's units), glyph, atlas row (-1: a solid black cell)] onto x, over a w × h area; false when it cannot */
  const quads = (x, A, data, m, cw, ch, w, h) => {
    if (ok === null) ok = init(); if (!ok || NK.noGL) return false; if (!m) return true;
    const gw = A.gw, gh = A.gh, d = A.d, dw = gw / d * (cw / A.cw), dh = gh / d * (ch / A.ch), ow = (dw - cw) / 2, oh = (dh - ch) / 2;
    const pw = Math.ceil((w + 2 * ow) * d), ph = Math.ceil((h + 2 * oh) * d);
    if (pw > W || ph > H) { W = Math.max(W, pw); H = Math.max(H, ph); cv.width = W; cv.height = H; }
    gl.viewport(0, H - ph, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, texOf(A)); gl.uniform2f(uRes, pw / d, ph / d); gl.uniform2f(uDsz, dw, dh); gl.uniform2f(uOff, ow, oh); gl.uniform2f(uGsz, gw, gh); gl.uniform2f(uTsz, A.c.width, A.c.height);
    for (let i = 0; i < m; i += 4) { data[i] += ow; data[i + 1] += oh; }   /* (the canvas starts ow/oh before the area, so the glyphs' overflow is kept) */
    gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, m), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m / 4);
    /* round 22: copy back only the box the glyphs landed in (a full-screen copy for a few hundred glyphs was most of a frame's cost) */
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < m; i += 4) { const a = data[i], b = data[i + 1]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
    const bx = Math.max(0, Math.floor((x0 - ow - 2) * d)), by = Math.max(0, Math.floor((y0 - oh - 2) * d)), ex = Math.min(pw, Math.ceil((x1 + dw + 2) * d)), ey = Math.min(ph, Math.ceil((y1 + dh + 2) * d));
    if (ex > bx && ey > by) x.drawImage(cv, bx, by, ex - bx, ey - by, bx / d - ow, by / d - oh, (ex - bx) / d, (ey - by) / d);
    return true;
  };
  /* the portrait of the hero: its cells stay on the card (F.P, 8 numbers each: x, y, light, depth, the way it faces, its chance, its height) and the shader gives each one its
     place, its light and its characters, so a frame costs a few uniforms and not a loop over 28,000 cells. L: the tones (128 levels × 3 choices × glyph, row). False when it cannot */
  let FC = null;
  const FV = `#version 300 es
precision highp float;layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec4 b;
uniform vec2 res,off,org,mov,mid,lamp,ld,gsz;uniform float dp,k,gone,sc,r2,tk,n;uniform vec3 tear[6];uniform highp sampler2D lut;
flat out vec4 g;flat out float two;out vec2 uv;
float rnd(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
void main(){float h=b.z,t=b.w,f=k*1.35-t-h*.12,id=float(gl_InstanceID);
if(f<0.||(gone>0.&&h*.8+.1<gone)){gl_Position=vec4(2.,2.,0.,1.);return;}
vec2 p=org+a.xy,w=p-lamp;p+=a.w*mov;float red=0.;for(int i=0;i<6;i++)if(t>=tear[i].x&&t<tear[i].y){p.x+=tear[i].z;if(i<4&&rnd(vec2(floor(id/64.),tk*7.))>.7)red=4.;}p=mid+(p-mid)*sc;
float v=a.z*(.92+.22*dot(b.xy,ld)+.3*exp(-dot(w,w)/r2));vec2 r=vec2(mod(id,997.),floor(id/997.));two=0.;g=vec4(0.);
if(f<.09){v=.35+.6*rnd(r+vec2(tk*7.,3.));g.xy=vec2(min(n-1.,floor(v*n)),4.+(v<.3?0.:v<.55?1.:v<.8?2.:3.));}
else{v+=(h-.5)*.11+(rnd(r+vec2(tk*7.,71.))>.97?.12:0.);v=1.36*(v>.9?.9+(v-.9)*.5:max(0.,v));int c=int(mod(h*291.,3.));
if(v<.025)two=-1.;else g.xy=floor(texelFetch(lut,ivec2(min(127,int(v*128.)),c),0).xy*255.+.5);
if(v>1.){two=1.;g.zw=floor(texelFetch(lut,ivec2(min(127,3+int((v-1.)*200.)),c),0).xy*255.+.5);}
g.yw+=red;}
p+=off-.5*gsz;if(dp<1.5)p=floor(p*dp+.5)/dp;p+=q*gsz;uv=q;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;
  const FF = `#version 300 es
precision highp float;flat in vec4 g;flat in float two;in vec2 uv;uniform vec2 tsz,gpx,cs,gsz;uniform sampler2D t;out vec4 o;
void main(){vec4 c=vec4(0.);if(two>=0.)c=texture(t,(g.xy+uv)*gpx/tsz);if(two>.5){vec4 d=texture(t,(g.zw+uv)*gpx/tsz);c=d+c*(1.-d.a);}vec2 e=abs(uv-.5)*gsz;o=e.x<=cs.x*.5&&e.y<=cs.y*.5?vec4(c.rgb,1.):c;}`;   /* (black behind the character, only inside its cell) */
  const face = (x, A, F, L, o, w, h) => {
    if (ok === null) ok = init(); if (!ok || NK.noGL || FC === false) return false;
    if (!FC) try {
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, FV)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FF)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const U = {}; for (const u of ["res", "off", "dp", "cs", "org", "mov", "mid", "lamp", "ld", "gsz", "tsz", "gpx", "k", "gone", "sc", "r2", "tk", "n", "tear", "lut", "t"]) U[u] = gl.getUniformLocation(pr, u);
      const va = gl.createVertexArray(), ib = gl.createBuffer(), qb = gl.createBuffer(); gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
      FC = { pr, U, va, ib, F: null, L: null, tx: gl.createTexture() };
    } catch (e) { FC = false; gl.bindVertexArray(vao); return false; }
    const { U } = FC, d = A.d, fine = d >= 1.5, ow = fine ? (A.gw / d - A.cw) / 2 : 1 / d, oh = fine ? (A.gh / d - A.ch) / 2 : 1 / d, pw = Math.ceil((w + 2 * ow) * d), ph = Math.ceil((h + 2 * oh) * d); if (pw > W || ph > H) { W = Math.max(W, pw); H = Math.max(H, ph); cv.width = W; cv.height = H; }
    const T = texOf(A); gl.useProgram(FC.pr); gl.bindVertexArray(FC.va);
    if (FC.F !== F) { FC.F = F; gl.bindBuffer(gl.ARRAY_BUFFER, FC.ib); gl.bufferData(gl.ARRAY_BUFFER, F.P, gl.STATIC_DRAW); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, FC.tx);
    if (FC.L !== L) { FC.L = L; const D = new Uint8Array(128 * 3 * 4); for (let i = 0; i < 128; i++) for (let c = 0; c < 3; c++) { const j = (c * 128 + i) * 4; D[j] = L[i * 6 + c * 2]; D[j + 1] = L[i * 6 + c * 2 + 1]; D[j + 3] = 255; }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(U.t, 0); gl.uniform1i(U.lut, 1);
    gl.viewport(0, H - ph, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const two = { res: [pw / d, ph / d], off: [ow, oh], cs: [A.cw, A.ch], org: o.org, mov: o.mov, mid: o.mid, lamp: o.lamp, ld: o.light, gsz: [A.gw / d, A.gh / d], tsz: [A.c.width, A.c.height], gpx: [A.gw, A.gh] }; for (const u in two) gl.uniform2f(U[u], two[u][0], two[u][1]);
    gl.uniform1f(U.dp, d); gl.uniform1f(U.k, o.k); gl.uniform1f(U.gone, o.out || 0); gl.uniform1f(U.sc, o.sc); gl.uniform1f(U.r2, o.r2); gl.uniform1f(U.tk, o.tk % 1000); gl.uniform1f(U.n, A.n); gl.uniform3fv(U.tear, o.tear);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, F.P.length / 8);
    gl.bindVertexArray(vao); gl.useProgram(prog);
    const at = (v, m, q) => m + (v - m) * o.sc + q, pad = 80 * o.sc, x0 = Math.max(0, Math.floor((at(o.org[0], o.mid[0], 0) - pad) * d)), y0 = Math.max(0, Math.floor((at(o.org[1], o.mid[1], 0) - pad) * d)), x1 = Math.min(pw, Math.ceil((at(o.org[0] + F.S, o.mid[0], 0) + pad) * d)), y1 = Math.min(ph, Math.ceil((at(o.org[1] + F.S, o.mid[1], 0) + pad) * d));
    if (x1 > x0 && y1 > y0) x.drawImage(cv, x0, y0, x1 - x0, y1 - y0, x0 / d - ow, y0 / d - oh, (x1 - x0) / d, (y1 - y0) / d);   /* (under 1.5x every character lands on whole device pixels: there, as the head turns, a fraction of one drew moving rings on it) */
    return true;
  };
  const buf = (need) => { if (need > cap) { cap = need; data = new Float32Array(cap); } return data; };
  const stamp = (x, A, D, HOT, cols, rows, cw, ch, cut, BACK) => {
    if (ok === null) ok = init(); if (!ok || NK.noGL) return false;
    const n = A.n, N = cols * rows, b = buf((BACK ? 2 : 1) * N * 4); let m = 0;
    if (BACK) for (let i = 0; i < N; i++) if (BACK[i] && D[i] >= cut) { b[m++] = (i % cols) * cw; b[m++] = ((i / cols) | 0) * ch; b[m++] = 0; b[m++] = -1; }
    for (let i = 0; i < N; i++) { const v = D[i]; if (v < cut) continue; b[m++] = (i % cols) * cw; b[m++] = ((i / cols) | 0) * ch; b[m++] = Math.min(n - 1, (v * n) | 0); b[m++] = (HOT && HOT[i] > 0.5 ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3); }
    return quads(x, A, b, m, cw, ch, cols * cw, rows * ch);
  };
  return { stamp, quads, buf, face };
})();
NK.glyphQuads = GLS.quads; NK.glyphBuf = GLS.buf; NK.glyphFace = GLS.face;
/* D: brightness per cell (0..1); HOT: red marks (or null); cw, ch: the cell size it is drawn at (the atlas's own by default); cut: below it nothing is drawn;
   BACK: cells that are solid (black behind their character) */
NK.stamp = (x, A, D, HOT, cols, rows, cw = A.cw, ch = A.ch, cut = 0.04, BACK = null) => {
  if (GLS.stamp(x, A, D, HOT, cols, rows, cw, ch, cut, BACK)) return;
  const n = A.n, gw = A.gw, gh = A.gh, dw = gw / A.d * (cw / A.cw), dh = gh / A.d * (ch / A.ch), ow = (dw - cw) / 2, oh = (dh - ch) / 2;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, v = D[i]; if (v < cut) continue;
    const k = Math.min(n - 1, (v * n) | 0), row = (HOT && HOT[i] > 0.5 ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3);
    x.drawImage(A.c, k * gw, row * gh, gw, gh, c * cw - ow, r * ch - oh, dw, dh); }
  if (BACK) { x.save(); x.globalCompositeOperation = "destination-over"; x.fillStyle = "#000"; x.beginPath(); for (let i = 0; i < cols * rows; i++) if (BACK[i] && D[i] >= cut) x.rect((i % cols) * cw, ((i / cols) | 0) * ch, cw, ch); x.fill(); x.restore(); }
};
NK.Field = class {
  constructor(canvas, { cw = 9, ch = 16, size = 13, ink = "255,255,255", hot = "255,26,26", fs = 0 } = {}) {
    this.c = canvas; this.x = canvas.getContext("2d"); this.cw = cw; this.ch = ch; this.size = size; this.ink = ink; this.hot = hot; this.fs = fs;
    this.resize(); NK.onResize(() => this.resize()); NK.onQuality(() => this.resize());
  }
  set(o) { Object.assign(this, o); this.resize(); }
  resize() {
    const w = NK.VW, h = NK.VH, d = (this.dpr = Q.dpr); this.W = w; this.H = h;
    this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); this.c.style.width = w + "px"; this.c.style.height = h + "px";
    if (this.fs) { this.A = NK.glyphs(this.fs); this.cw = this.A.cw; this.ch = this.A.ch; }   /* dense: the cell is the glyph's own */
    this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / this.ch);
    this.D = new Float32Array(this.cols * this.rows); this.Hot = new Float32Array(this.cols * this.rows);
    this.x.setTransform(d, 0, 0, d, 0, 0); this.x.font = "400 " + this.size + 'px "Share Tech Mono", ui-monospace, monospace'; this.x.textBaseline = "middle"; this.x.textAlign = "center";
  }
  /* D[i] = density 0..1, Hot[i] = how red 0..1 (the caller fills both, then calls draw) */
  draw(maxAlpha = 0.5) {
    const x = this.x, { cols, rows, cw, ch, D, Hot } = this; x.clearRect(0, 0, this.W, this.H);
    if (this.A) { if (maxAlpha < 0.9) for (let i = 0; i < D.length; i++) D[i] *= maxAlpha / 0.92; NK.stamp(x, this.A, D, Hot, cols, rows); return; }
    let cur = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, d = D[i]; if (d <= 0.04) continue;
      const lv = Math.min(9, (d * 10) | 0); if (lv < 1) continue;
      const hot = Hot[i], a = Math.min(maxAlpha, 0.05 + d * maxAlpha);
      const col = hot > 0.5 ? this.hot : this.ink, key = col + "|" + ((a * 24) | 0);
      if (key !== cur) { cur = key; x.fillStyle = "rgba(" + col + "," + (((a * 24) | 0) / 24).toFixed(3) + ")"; }
      x.fillText(RAMP[lv], c * cw + cw * 0.5, r * ch + ch * 0.5);
    }
  }
  clear() { this.x.clearRect(0, 0, this.W, this.H); }
};

/* ───────── text: scrubbed decode, driven by depth or by position ───────── */
const NOISE = "/\\|_-+*#<>[]{}=:;.%&$@0123456789";
NK.scrub = (text, p, tick = 0, lead = 4, pad = " ") => {
  const n = text.length, front = p * (n + lead); let out = "";
  for (let i = 0; i < n; i++) {
    const ch = text[i];
    if (ch === " " || ch === "\n") out += ch;
    else if (i < front - lead) out += ch;
    else if (i < front || pad === null) out += NOISE[Math.floor(hash(i * 131 + tick * 17 + 3) * NOISE.length)];
    else out += pad;
  }
  return out;
};
/* changes the letters of an element and keeps its text node: Safari drops the click on a button whose text node is replaced between the press and the release, which is what a word that
   scrambles under the pointer did with textContent */
NK.write = (el, s) => { const n = el.firstChild; if (n && n.nodeType === 3 && !n.nextSibling) { if (n.data !== s) n.data = s; } else el.textContent = s; };
/* a word that scrambles and settles (the dock on hover, on click, when its section arrives): noise runs left to right until the real text is left.
   The text is read live (data-i18n), so a language change in mid-run still ends on the right word; a screen reader gets the real word all along. */
NK.scramble = (el, { duration = 480, delay = 0, hidden = false } = {}) => {
  const text = () => (el.dataset.i18n ? I.t(el.dataset.i18n) : el.dataset.txt || el.textContent);
  const id = (el.__sc = (el.__sc || 0) + 1);
  if (reduced) { NK.write(el, text()); return; }
  el.setAttribute("aria-label", text());
  const t0 = performance.now() + delay; let last = -1;
  const end = () => { NK.write(el, text()); el.removeAttribute("aria-label"); };
  const step = (now) => {
    if (el.__sc !== id) return;
    const k = (now - t0) / duration, tx = text();
    if (k >= 1) { end(); return; }
    const tick = Math.floor(now / 55);
    if (k < 0) { if (hidden && last !== -2) { last = -2; NK.write(el, "\u00a0".repeat(tx.length)); } }
    else if (tick !== last) { last = tick; NK.write(el, NK.scrub(tx, k, tick, 5, hidden ? "\u00a0" : null)); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
NK.decode = (() => {
  const items = []; const norm = (s) => s.replace(/\s+/g, " ").trim();
  /* a heading must not reflow while it decodes: it keeps the width of its finished text */
  const lock = (it) => { if (it.el.dataset.dc !== "line") return; it.el.style.minWidth = ""; NK.write(it.el, it.text); it.el.style.minWidth = Math.ceil(it.el.offsetWidth) + "px"; };
  const say = (it) => { if (it.sr) it.sr.textContent = it.text; else it.el.setAttribute("aria-label", it.text); };
  return {
    gain: 1,
    /* scrambled text is noise for a screen reader: headings carry the finished text as their label, anything else hides the noise and has a hidden twin */
    init(scope = document) {
      const add = [];
      $$("[data-dc]", scope).forEach((el) => {
        if (el.__dc) return; const text = norm(el.dataset.i18n ? I.t(el.dataset.i18n) : el.textContent); const it = (el.__dc = { el, text, p: -1, tick: -1, sr: null });
        if (!/^H[1-6]$/.test(el.tagName)) { it.sr = document.createElement("span"); it.sr.className = "sr"; el.setAttribute("aria-hidden", "true"); el.after(it.sr); }
        NK.write(el, text); say(it); items.push(it); if (it.el.dataset.dc === "line") { el.style.minWidth = ""; add.push(it); }
      });
      /* round 26: the widths are read all together, after every text is in (one layout, not one per heading) */
      const ws = add.map((it) => Math.ceil(it.el.offsetWidth)); add.forEach((it, i) => { it.el.style.minWidth = ws[i] + "px"; });
    },
    /* after a language change: new text, new locked width, forced redraw */
    refresh() { for (const it of items) { if (it.el.dataset.i18n) it.text = norm(I.t(it.el.dataset.i18n)); say(it); lock(it); it.p = -1; it.tick = -1; } },
    /* zone: how much of the viewport (from the centre) is fully decoded; for pages that keep their flow */
    update(vh = NK.VH, now = performance.now(), zone = 0.9) {
      const tick = Math.floor(now / 70);
      for (let i = 0; i < items.length; i++) {
        const it = items[i], r = it.el.getBoundingClientRect();
        if (r.bottom < -20 || r.top > vh + 20) { if (it.p !== 0) { it.p = 0; NK.write(it.el, NK.scrub(it.text, 0)); } continue; }
        const cy = (r.top + r.bottom) / 2, d = Math.abs(cy - vh / 2) / (vh / 2), p = reduced ? 1 : (1 - smooth(zone, zone + 0.34, d)) * NK.decode.gain;
        if (Math.abs(p - it.p) < 0.004 && (p >= 1 || p <= 0 || it.tick === tick)) continue;
        it.p = p; it.tick = tick; NK.write(it.el, p >= 1 ? it.text : NK.scrub(it.text, p, tick));
      }
    },
    /* every [data-dc] inside an item at the same progress p (0 noise .. 1 text): for scenes that decide by depth */
    setGroup(el0, p) {
      const tick = Math.floor(performance.now() / 70);
      el0.querySelectorAll("[data-dc]").forEach((el) => { const it = el.__dc; if (!it) return; if (Math.abs(p - it.p) < 0.004 && (p >= 1 || p <= 0 || it.tick === tick)) return; it.p = p; it.tick = tick; NK.write(el, p >= 1 ? it.text : NK.scrub(it.text, p, tick)); });
    },
    /* one-shot decode of a single element (the text it should end as is given) */
    play(el, text, { duration = 900, delay = 0 } = {}) {
      if (reduced) { NK.write(el, text); return; }
      const t0 = performance.now() + delay; NK.write(el, NK.scrub(text, 0));
      const step = (now) => { const k = (now - t0) / duration; if (k < 0) { requestAnimationFrame(step); return; } if (k >= 1) { NK.write(el, text); return; } NK.write(el, NK.scrub(text, k, Math.floor(now / 55))); requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  };
})();

/* ───────── pixel-block type: A–Z, 0–9 and a little punctuation (no accents: they are folded away) ───────── */
const F = (s) => s.split("/");
const GLYPHS = {
  A: F(".###./#...#/#...#/#####/#...#/#...#/#...#"), B: F("####./#...#/#...#/####./#...#/#...#/####."), C: F(".####/#..../#..../#..../#..../#..../.####"),
  D: F("####./#...#/#...#/#...#/#...#/#...#/####."), E: F("#####/#..../#..../####./#..../#..../#####"), F: F("#####/#..../#..../####./#..../#..../#...."),
  G: F(".####/#..../#..../#..##/#...#/#...#/.####"), H: F("#...#/#...#/#...#/#####/#...#/#...#/#...#"), I: F("#####/..#../..#../..#../..#../..#../#####"),
  J: F("..###/...#./...#./...#./...#./#..#./.##.."), K: F("#...#/#..#./#.#../##.../#.#../#..#./#...#"), L: F("#..../#..../#..../#..../#..../#..../#####"),
  M: F("#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#"), N: F("#...#/##..#/#.#.#/#..##/#...#/#...#/#...#"), O: F(".###./#...#/#...#/#...#/#...#/#...#/.###."),
  P: F("####./#...#/#...#/####./#..../#..../#...."), Q: F(".###./#...#/#...#/#...#/#.#.#/#..#./.##.#"), R: F("####./#...#/#...#/####./#.#../#..#./#...#"),
  S: F(".####/#..../#..../.###./....#/....#/####."), T: F("#####/..#../..#../..#../..#../..#../..#.."), U: F("#...#/#...#/#...#/#...#/#...#/#...#/.###."),
  V: F("#...#/#...#/#...#/#...#/#...#/.#.#./..#.."), W: F("#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#"), X: F("#...#/#...#/.#.#./..#../.#.#./#...#/#...#"),
  Y: F("#...#/#...#/.#.#./..#../..#../..#../..#.."), Z: F("#####/....#/...#./..#../.#.../#..../#####"),
  0: F(".###./#...#/#..##/#.#.#/##..#/#...#/.###."), 1: F("..#../.##../..#../..#../..#../..#../.###."), 2: F(".###./#...#/....#/...#./..#../.#.../#####"),
  3: F("####./....#/....#/.###./....#/....#/####."), 4: F("...#./..##./.#.#./#..#./#####/...#./...#."), 5: F("#####/#..../####./....#/....#/#...#/.###."),
  6: F(".###./#..../#..../####./#...#/#...#/.###."), 7: F("#####/....#/...#./..#../.#.../.#.../.#..."), 8: F(".###./#...#/#...#/.###./#...#/#...#/.###."),
  9: F(".###./#...#/#...#/.####/....#/....#/.###."), ".": F("./././././././#"), ":": F("./#/./././#/."), "/": F("....#/....#/...#./..#../.#.../#..../#...."), "+": F("...../..#../..#../#####/..#../..#../.....")
};
GLYPHS["-"] = ["", "", "", "####", "", "", ""]; GLYPHS["_"] = ["", "", "", "", "", "", "#####"];
NK.plain = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
NK.pixelText = (text, { track = 3.4, fill = 0.8 } = {}) => {
  const rects = []; let x0 = 0; const pitch = 10, size = pitch * fill, off = (pitch - size) / 2, src = NK.plain(text);
  for (const chr of src) {
    const g = GLYPHS[chr.toUpperCase()];
    if (!g) { x0 += 3 + track * 0.4; continue; }
    let w = 0; for (const row of g) w = Math.max(w, row.length);
    for (let r = 0; r < g.length; r++) for (let c = 0; c < (g[r] || "").length; c++) if (g[r][c] === "#") rects.push({ x: (x0 + c) * pitch + off, y: r * pitch + off, k: hash(x0 + c, r, 9) });
    x0 += w + track;
  }
  const W = Math.max(1, x0 - track) * pitch, H = 7 * pitch;
  /* each block is filled with dense characters (round 18): a pattern of tiny mono glyphs, so the pixel word is ASCII up close */
  let pat = ""; for (let r = 0; r < 7; r++) { let line = ""; for (let c = 0; c < 14; c++) line += "MW&8%B@$#*Qd0"[(hash(c, r, 77) * 13) | 0]; pat += '<text x="0" y="' + (2.5 + r * 2.86).toFixed(2) + '">' + line + "</text>"; }
  let s = '<svg class="px" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true" focusable="false" preserveAspectRatio="xMinYMid meet"><defs><pattern id="pxa" width="20" height="20" patternUnits="userSpaceOnUse"><g class="pxa">' + pat + "</g></pattern></defs>";
  rects.forEach((q) => { s += '<rect x="' + q.x.toFixed(1) + '" y="' + q.y.toFixed(1) + '" width="' + size + '" height="' + size + '" data-k="' + q.k.toFixed(3) + '"/>'; });
  return { html: s + "</svg>", W, H, rects: rects.length };
};
/* p 0..1: the cells switch on in a random order with a short flicker, red while they arrive */
NK.pixelReveal = (svg, p) => {
  const rs = svg.children, now = Math.floor(performance.now() / 60);
  for (let i = 0; i < rs.length; i++) {
    const k = +rs[i].dataset.k, t = clamp((p * 1.35 - k * 0.35) / 0.35);
    const flick = t > 0 && t < 1 ? (hash(i, now) > 0.4 ? 1 : 0.15) : 1;
    rs[i].style.opacity = t <= 0 ? 0 : (t * flick).toFixed(2); rs[i].style.fill = t > 0 && t < 0.7 ? "var(--red)" : "";
  }
};
NK.pixel = (el, text, opt) => { const r = NK.pixelText(text, opt); el.innerHTML = r.html; el.style.setProperty("--ar", r.W / r.H); return el.firstChild; };

/* ───────── morph between two scenes, cell by cell: 0 = still A, 1 = already B, 2 = the flickering edge ───────── */
NK.morph = (m, c, r, cols, rows, dir = 2) => {
  const w = dir === 0 ? c / cols : dir === 1 ? r / rows : (c / cols + r / rows) * 0.5;
  const thr = hash(c, r, 11) * 0.55 + w * 0.45, v = m * 1.35 - 0.175;
  return v > thr + 0.035 ? 1 : v > thr - 0.035 ? 2 : 0;
};

/* ───────── little ASCII plates, one per project (a track, a board, bars, a wheel, a pet), drawn live ───────── */
NK.art = (canvas, kind) => {
  if (NK.solids && NK.solids.kinds.includes(kind)) return NK.solids.art(canvas, kind);   /* the three modes are solid bodies (solids.js) */
  const x = canvas.getContext("2d"); let W = 0, H = 0, cw = 0, ch = 0, d = Q.dpr, cols = 46, rows = 17, A = null, D = null, HT = null;
  const size = () => { d = Q.dpr; W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    A = NK.glyphs(Q.tier >= 2 ? 6 : 5); cols = Math.max(20, Math.round(W / A.cw)); rows = Math.max(8, Math.round(H / A.ch)); cw = W / cols; ch = H / rows; D = new Float32Array(cols * rows); HT = new Uint8Array(cols * rows); x.setTransform(d, 0, 0, d, 0, 0); };
  if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); size(); NK.onQuality(size);
  const sm = (a, b, v) => smooth(a, b, v);
  /* round 27: every cell writes its answer into one shared pair (o2), and hyp is Math.hypot for two numbers: drawn from the flight's frame these made ~5 MB of garbage a second on a phone, and its collection was a slow frame of its own */
  const O = [0, 0], o2 = (a, b) => { O[0] = a; O[1] = b; return O; }, Z = () => o2(0, 0), hyp = (a, b) => Math.sqrt(a * a + b * b);
  const PATH = [[1, 6], [2, 4], [4, 3], [6, 2], [5, 0], [3, 1]];
  const fns = {
    track: (u, v, t, A) => { const e = hyp((u - 0.5) / 0.4, (v - 0.5) / 0.34), dd = Math.abs(e - 1), ring = 1 - sm(0, 0.12, dd), inner = (1 - sm(0, 0.1, Math.abs(hyp((u - 0.5) / 0.26, (v - 0.5) / 0.2) - 1))) * 0.35;
      const a = t * 0.9, kx = 0.5 + 0.4 * Math.cos(a), ky = 0.5 + 0.34 * Math.sin(a), kd = hyp((u - kx) * A, (v - ky)), kart = Math.exp(-kd * kd / 0.0016);
      return o2(Math.max(ring, inner, kart), kart > 0.3 ? 1 : 0); },
    board: (u, v, t, A) => { const S = 0.9, bw = S / A, ox = 0.5 - bw / 2, oy = 0.5 - S / 2, i = Math.floor(((u - ox) / bw) * 8), j = Math.floor(((v - oy) / S) * 8); if (i < 0 || i > 7 || j < 0 || j > 7) return Z();
      const path = PATH, n = Math.floor(t * 1.3) % path.length; let hot = 0, dens = ((i + j) % 2) * 0.5 + 0.1;
      for (let q = 0; q < path.length; q++) { if (path[q][0] === i && path[q][1] === j) { const age = (n - q + path.length) % path.length; if (age < 3) { dens = 0.95 - age * 0.18; hot = age === 0 ? 1 : 0; } } } return o2(dens, hot); },
    bars: (u, v, t) => { const n = 9, k = Math.floor(u * n), f = u * n - k; if (f < 0.18 || f > 0.9) return Z(); const h = 0.22 + 0.62 * (0.5 + 0.5 * Math.sin(t * 0.7 + k * 0.95)), top = 1 - h, inBar = v > top, hot = v > top && v < top + 0.07 ? 1 : 0, mark = Math.abs(v - 0.4) < 0.025 && ((u * 60) | 0) % 3 === 0 ? 0.8 : 0;
      return o2(inBar ? 0.35 + 0.5 * (v - top) / Math.max(h, 0.05) : mark, hot || (mark ? 1 : 0)); },
    wheel: (u, v, t, A) => { const dx = (u - 0.5) * A, dy = v - 0.5, r = hyp(dx, dy), R = 0.42, a = Math.atan2(dy, dx) - t * 0.5, ring = 1 - sm(0, 0.045, Math.abs(r - R)), sp = r < R ? (1 - sm(0, 0.07, Math.abs(((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) * r))) * 0.6 : 0, hub = r < 0.06 ? 1 : 0;
      const ba = -t * 1.7, bx = 0.74 * R * Math.cos(ba), by = 0.74 * R * Math.sin(ba), bd = hyp(dx - bx, dy - by), ball = Math.exp(-bd * bd / 0.0012); return o2(Math.max(ring, sp, hub, ball), ball > 0.3 ? 1 : 0); },
    /* the face of NKo's otter (the plate is small: only a face reads): round ears, eyes that blink, a red nose */
    pet: (u, v, t, A) => { const x = Math.abs((u - 0.5) * A), y = v - 0.5 - 0.012 * Math.sin(t * 1.6), el = (cx, cy, rx, ry) => hyp((x - cx) / rx, (y - cy) / ry), face = el(0, 0.07, 0.52, 0.4);
      if (el(0, 0.08, 0.1, 0.075) < 1) return o2(1, 1);
      if (el(0.24, -0.05, 0.085, t % 3.7 < 0.18 ? 0.03 : 0.115) < 1) return Z();
      if (el(0.12, 0.2, 0.2, 0.14) < 1) return o2(x < 0.025 && y > 0.16 ? 0.2 : 0.95, 0);
      return face < 1 ? o2(face > 0.86 ? 0.8 : 0.38, 0) : el(0.4, -0.3, 0.15, 0.15) < 1 ? o2(0.75, 0) : Z(); }
  };
  const fn = fns[kind] || fns.track;
  /* m (0..1): how formed the plate is, cell by cell (the explainer builds it as it opens); 1 = all of it */
  return { draw(t, m = 1) {
    if (!W) return; const AR = W / H, tk = Math.floor(t * 8); x.clearRect(0, 0, W, H); D.fill(0); HT.fill(0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const o = fn((c + 0.5) / cols, (r + 0.5) / rows, t, AR, c, r, cols, rows); let dn = o[0], hot = o[1];
      if (m < 1) { const k = NK.morph(m, c, r, cols, rows, 2); if (k === 0) continue; if (k === 2) { const hh = hash(c, r, tk); dn = hh > 0.35 ? 0.3 + 0.6 * hash(c, r, tk + 5) : 0; hot = hh > 0.86 ? 1 : 0; } }
      if (dn < 0.08) continue; const i = r * cols + c; D[i] = clamp(0.12 + dn * 0.85); HT[i] = hot ? 1 : 0; }
    NK.stamp(x, A, D, HT, cols, rows, cw, ch);
  } };
};

/* markup of the framed portrait (the canvas is driven by NK.Portrait) */
NK.frameHTML = () => '<figure class="frame bk" data-frame role="img" data-i18n-attr="aria-label:' + (!NK.FLAT || NK.img.portrait ? "hero.photoAlt" : "hero.monoAlt") + '"><canvas aria-hidden="true"></canvas><i class="reticle" data-rt aria-hidden="true"></i></figure>';   /* (round 30: no rulers, no coordinates, no labels on the frame: a portrait, not a HUD) */

/* ───────── the dock (bottom bar): my name, the sections, the CV (round 30: no clock, no scroll %, no coordinates); the section in view is also the #hash of the address ───────── */
NK.sections = [];
/* where the page opens: the landing (the hero, then the mode selector), or straight into the experience when the address names one of its sections (or asks for it with ?mode=experience) */
NK.fromSimple = !!window.__full && !FLAT;   /* (index.html: you have just left simple mode for the experience; it starts at the modes, and the ring comes out of simple's body) */
NK.entry = (() => {
  if (NK.fromSimple) return "land";
  const h = decodeURIComponent((location.hash || "").slice(1)).toLowerCase(), m = (location.search.match(/[?&]mode=(\w+)/) || [])[1];
  return m === "experience" || ["about", "system", "work", "project", "skills", "contact"].includes(h.split("/")[0]) ? "exp" : "land";   /* (#work/<project>: round 28) */
})();
NK.dock = () => {
  const dock = $("#dock"), a = $("[data-links]", dock);
  let links = [], btn = [], cur = -1;
  const ypos = (s) => (typeof s.y === "function" ? s.y() : s.y);
  /* the letters scramble when the mouse comes in, when a button is pressed and when its section arrives; the first time they type themselves in */
  const hov = (b) => b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") NK.scramble(b, { duration: 360 }); });
  /* the buttons follow NK.sections: the landing has none, the experience has its four (the flight calls this again when the plan changes) */
  const build = () => {
    links = NK.sections.filter((s) => s.dock); cur = -1;
    a.innerHTML = links.map((l, i) => '<button type="button" data-i="' + i + '" aria-keyshortcuts="' + (i + 1) + '" data-i18n="' + l.key + '"></button>').join("");   /* (round 30b: the keys 1-5 take you there; round 30c: no longer drawn) */
    I.applyDom(a); btn = $$("button", a);
    btn.forEach((b, i) => { hov(b); NK.scramble(b, { duration: 520, delay: 700 + i * 70, hidden: true }); });
  };
  NK.dock.rebuild = build; build();
  $$("[data-scr]").forEach(hov);
  a.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; NK.scramble(b, { duration: 480 }); const l = links[+b.dataset.i]; if (l.go) l.go(); else NK.goto(ypos(l)); });
  /* round 30b: the numbers 1-5 press the bar's buttons (a keyboard shortcut, announced with aria-keyshortcuts) (not while typing, not with a modifier, not where the bar has none) */
  document.addEventListener("keydown", (e) => {
    if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.repeat) return;
    const t = e.target; if (t && t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']")) return;
    const b = btn[+e.key - 1]; if (!b || !b.isConnected || getComputedStyle(dock).visibility === "hidden") return;
    e.preventDefault(); b.click();
  });
  const pad = (n, l) => String(Math.round(n)).padStart(l, "0");
  let lastSec = -1, hashAt = 0, hashNow = "";
  NK.onFrame(() => {
    const S = NK.scroll; if (!S) return;
    /* the section in view: the last one whose start is already behind the middle of the screen */
    let now = 0, nowAll = 0; links.forEach((l, i) => { if (S.y >= ypos(l) - S.vh * 0.45) now = i; }); NK.sections.forEach((s, i) => { if (S.y >= ypos(s) - S.vh * 0.45) nowAll = i; });
    /* in the experience the dock names worlds: the one you are in (or flying to) is the current one, whatever the scroll */
    const here = links.findIndex((l) => l.here && l.here()), hereAll = here >= 0 ? NK.sections.indexOf(links[here]) : -1; if (hereAll >= 0) { now = here; nowAll = hereAll; }
    if (now !== cur) { const first = cur < 0; cur = now; btn.forEach((b, i) => { b.classList.toggle("on", i === now); if (i === now) { b.setAttribute("aria-current", "true"); if (!first) NK.scramble(b, { duration: 480 }); } else b.removeAttribute("aria-current"); }); }
    const h = NK.sections[nowAll] ? NK.sections[nowAll].hash : "", tn = performance.now();
    /* (round 28: in the worlds the address is nav.js's, one step per place; here it only follows the landing's sections, keeping the history's step as it is) */
    if (h !== hashNow && tn - hashAt > 500 && NK.hashReady && !(NK.nav && NK.stage && (NK.stage.name !== "landing" || NK.nav.at() !== ""))) { hashAt = tn; hashNow = h; try { history.replaceState(history.state, "", "#" + h); } catch (e) {} }
  });
};
/* open the section named in the address, if there is one (called once the world exists) */
NK.openHash = () => {
  const h = decodeURIComponent((location.hash || "").slice(1)).toLowerCase(); NK.hashReady = true;
  if (!h) return; const s = NK.sections.find((q) => q.hash === h); if (!s) return;
  NK.goto(typeof s.y === "function" ? s.y() : s.y, true);
};

/* ───────── the portrait frame: the monogram NK drawn in characters; with a photo (NK.DATA.portrait) the photo takes the frame and turns into characters as the camera leaves it ───────── */
NK.Portrait = class {
  constructor(el, opt = {}) {
    this.el = el; this.cv = $("canvas", el); this.cx = this.cv.getContext("2d"); this.o = Object.assign({ introMs: 2200 }, opt);
    this.img = NK.img.portrait || null; this.ascii = 0; this.intro = reduced ? 1 : 0; this.t0 = null; this.hover = false; this.pos = { x: 0, y: 0 };
    this.rt = $("[data-rt]", el); this.xyEl = null;
    this.panel = document.createElement("canvas"); this.layer = document.createElement("canvas"); this.lx = this.layer.getContext("2d"); this.size();
    if (window.ResizeObserver) new ResizeObserver(() => this.size()).observe(el);
    NK.onQuality(() => this.size()); NK.onMode(() => this.size());
    el.addEventListener("pointerenter", () => { this.hover = true; }); el.addEventListener("pointerleave", () => { this.hover = false; });
    el.addEventListener("pointermove", (e) => this.point(e), { passive: true });
    this.onScr = true; if (window.IntersectionObserver) { this.io = new IntersectionObserver((es) => { this.onScr = es[es.length - 1].isIntersecting; }, { rootMargin: "40px" }); this.io.observe(el); }
    NK.onFrame((t) => this.frame(t));
  }
  point(e) { const r = this.cv.getBoundingClientRect(), sx = this.w / Math.max(r.width, 1), sy = this.h / Math.max(r.height, 1); this.pos.x = (e.clientX - r.left) * sx; this.pos.y = (e.clientY - r.top) * sy; }
  size() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; const d = (this.dpr = Q.dpr);
    this.w = w; this.h = h; for (const c of [this.cv, this.layer, this.panel]) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    this.cv.style.width = w + "px"; this.cv.style.height = h + "px";
    this.cols = (NK.tall ? 84 : 120) * (Q.tier >= 1 ? 0.75 : 1) | 0; this.cw = w / this.cols; this.chh = this.cw * 2; this.A = NK.glyphs(this.chh * 0.95); this.D = new Float32Array(this.cols * Math.ceil(h / this.chh)); this.HT = new Uint8Array(this.D.length);   /* dense (round 18) */ this.rows = Math.ceil(h / this.chh); this.heat = new Float32Array(this.cols * this.rows);
    this.makePanel(); this.makeMap();
  }
  makePanel() {
    const d = this.dpr, x = this.panel.getContext("2d"), w = this.w, h = this.h; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    x.fillStyle = "#050506"; x.fillRect(0, 0, w, h);
    /* (round 30: no vignette, no target circles, no dot grid, no scanlines behind the face: a flat dark field, the letters carry it) */
  }
  /* one number per character cell: the brightness of the photo, or the density of the monogram (blocks of "@" with a soft halo and a few stray dots) */
  makeMap() {
    const { cols, rows, w, h } = this, m = (this.map = new Float32Array(cols * rows));
    if (this.img) {
      const im = this.img, c = document.createElement("canvas"); c.width = cols; c.height = rows; const x = c.getContext("2d", { willReadFrequently: true });
      const s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s, kx = cols / w, ky = rows / h;
      x.fillStyle = "#000"; x.fillRect(0, 0, cols, rows); x.drawImage(im, ((w - dw) / 2) * kx, (h - dh) * ky, dw * kx, dh * ky);
      const px = x.getImageData(0, 0, cols, rows).data; for (let i = 0; i < m.length; i++) m[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
      return;
    }
    /* the monogram is set in the same face as the big ASCII words (Tektur), measured into cells like they are */
    const SX = 4, SY = 8, k = SX / this.cw, off = document.createElement("canvas"); off.width = cols * SX; off.height = rows * SY;
    const ox = off.getContext("2d", { willReadFrequently: true }), FT = (px) => "700 " + px + 'px Tektur, "Arial Narrow", Impact, sans-serif';
    ox.font = FT(100); const cap100 = ox.measureText("H").actualBoundingBoxAscent || 78, wN = ox.measureText("N").width, wK = ox.measureText("K").width, tr = 5;
    const fs = ((0.64 * w) / (wN + wK + tr)) * 100, cap = (cap100 * fs) / 100, x0 = (w - ((wN + wK + tr) * fs) / 100) / 2, y0 = h * 0.5 + cap / 2;
    ox.fillStyle = "#fff"; ox.textBaseline = "alphabetic"; ox.font = FT(fs * k); ox.fillText("N", x0 * k, y0 * k); ox.fillText("K", (x0 + ((wN + tr) * fs) / 100) * k, y0 * k);
    const px = ox.getImageData(0, 0, off.width, off.height).data, cov = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let sum = 0; for (let yy = 0; yy < SY; yy++) { let o = ((r * SY + yy) * off.width + c * SX) * 4 + 3; for (let xx = 0; xx < SX; xx++, o += 4) sum += px[o]; }
      cov[r * cols + c] = clamp((sum / (255 * SX * SY) - 0.1) / 0.75);
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, q = cov[i]; if (q > 0.02) { m[i] = 0.28 + 0.72 * q * (0.92 + 0.08 * hash(c, r, 5)); continue; }
      let v = 0; for (let dr = -2; dr <= 2; dr++) for (let dc = -3; dc <= 3; dc++) { const cc = c + dc, rr = r + dr; if (cc < 0 || cc >= cols || rr < 0 || rr >= rows || cov[rr * cols + cc] < 0.3) continue; const e = 1 - Math.hypot(dc / 2, dr) / 1.9; if (e > v) v = e; }
      m[i] = v > 0 ? v * 0.42 * (0.6 + 0.4 * hash(c, r, 6)) : hash(c, r, 9) > 0.9 ? 0.1 + 0.08 * hash(c, r, 10) : 0;
    }
  }
  visible() { const it = this.it || (this.it = this.el.closest(".it") || this.el); if (it.style.visibility === "hidden") return false; if (this.io) return this.onScr;   /* (round 26: the browser says when it is on screen; reading the layout here every frame forced one mid-frame) */
    const r = this.el.getBoundingClientRect();   /* hidden by the flight (the experience, the worlds): nothing to draw */ return r.bottom > -40 && r.top < NK.VH + 40 && r.right > -40 && r.left < NK.VW + 40; }
  frame(t) {
    if (!NK.started || !this.w || !this.visible()) return;
    if (Q.tier >= 1 && (this.fk = (this.fk || 0) + 1) % 3) return;   /* a slower device: one frame in three */
    const now = performance.now(); if (this.t0 === null) this.t0 = now;
    if (this.intro < 1) this.intro = Math.min(1, (now - this.t0) / this.o.introMs);
    const { cx, w, h, cols, rows, cw, chh, heat } = this, d = this.dpr;
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h); cx.drawImage(this.panel, 0, 0, w, h);
    for (let i = 0; i < heat.length; i++) heat[i] *= 0.9;
    if (this.hover && !reduced) {
      const pc = (this.pos.x / cw) | 0, pr = (this.pos.y / chh) | 0, tk = Math.floor(t * 5);
      for (let dr = -7; dr <= 7; dr++) for (let dc = -14; dc <= 14; dc++) { const c = pc + dc, r = pr + dr; if (c < 0 || c >= cols || r < 0 || r >= rows) continue; const dd = Math.hypot(dc / 1.9, dr) * 0.57; if (dd < 4) { const v = (1 - dd / 4) * (0.6 + 0.4 * hash(c, r, tk)), i = r * cols + c; if (v > heat[i]) heat[i] = v; } }
    }
    if (this.img) this.drawPhoto(cx, t); else this.drawMono(cx, t);
    if (this.rt) { const on = this.hover; this.rt.style.opacity = on ? 1 : 0; if (on) this.rt.style.transform = "translate3d(" + (this.pos.x - 14).toFixed(1) + "px," + (this.pos.y - 14).toFixed(1) + "px,0)"; }
    if (this.xyEl) { const px2 = this.hover ? this.pos.x : w / 2, py2 = this.hover ? this.pos.y : h / 2; this.xyEl.textContent = "x " + String(Math.round(px2)).padStart(3, "0") + " y " + String(Math.round(py2)).padStart(3, "0"); }
  }
  drawMono(cx, t) {
    const { cols, rows, cw, chh, map, heat, intro } = this, tk = reduced ? 0 : Math.floor(t * 6), sweep = reduced ? -99 : ((t * 0.09) % 1.7) * (rows + 10) - 5; let cur = "";
    const D = this.D, HT = this.HT; D.fill(0); HT.fill(0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c, k = intro >= 1 ? 1 : NK.morph(intro, c, r, cols, rows, 2); let dn = map[i], hot = 0;
      if (k === 0) dn = 0;
      else if (k === 2) { const hh = hash(c, r, tk + 13); dn = hh > 0.3 ? 0.3 + 0.62 * hash(c, r, tk + 17) : 0; hot = hh > 0.86 ? 1 : 0; }
      else { if (dn > 0.3) { dn *= 0.9 + 0.1 * hash(c, r, tk); if (hash(c, r, 41) > 0.985) hot = 1; } const ds = Math.abs(r - sweep); if (ds < 0.9 && dn > 0.05) { dn = Math.max(dn, 0.7); hot = 1; } }
      const hv = heat[i]; if (hv > 0.05) { if (hv * 0.9 > dn) dn = hv * 0.9; if (hv > 0.35) hot = 1; }
      if (dn <= 0.04) continue; D[r * cols + c] = Math.min(0.97, 0.1 + dn * 0.9); HT[r * cols + c] = hot;
    }
    NK.stamp(cx, this.A, D, HT, cols, rows, cw, chh);
  }
  drawPhoto(cx, t) {
    const { w, h, cols, rows, cw, chh, map, lx, intro, ascii: A } = this, d = this.dpr, im = this.img, m = NK.mouse, s = Math.max(w / im.width, h / im.height) * 1.04, dw = im.width * s, dh = im.height * s;
    const scan = intro < 1 ? smooth(0.06, 0.92, intro) : 1, scanY = lerp(0, h + 20, scan);
    lx.setTransform(d, 0, 0, d, 0, 0); lx.clearRect(0, 0, w, h);
    lx.save(); lx.beginPath(); lx.rect(0, 0, w, scanY); lx.clip(); lx.drawImage(im, (w - dw) / 2 + m.nx * 5, h - dh + 3 + m.ny * 3, dw, dh); lx.restore();
    const out = [];
    if (A > 0.001) {
      lx.save(); lx.globalCompositeOperation = "destination-out"; lx.fillStyle = "#000";
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const thr = hash(c, r, 3) * 0.72 + (c / cols) * 0.18 + (1 - r / rows) * 0.1; if (A * 1.15 - 0.08 <= thr) continue;
        lx.fillRect(c * cw, r * chh, cw + 0.5, chh + 0.5);
        const L = map[r * cols + c], lv = Math.min(9, Math.floor(Math.pow(L, 0.9) * 10)); if (lv < 1) continue; out.push(c * cw + cw / 2, r * chh + chh / 2, lv, L, hash(c, r, 7) < 0.05 ? 1 : 0);
      }
      lx.restore();
    }
    cx.drawImage(this.layer, 0, 0, w, h);
    if (out.length) {
      cx.save(); cx.font = "700 " + (cw * 1.55).toFixed(1) + 'px "Share Tech Mono", monospace'; cx.textAlign = "center"; cx.textBaseline = "middle";
      for (let i = 0; i < out.length; i += 5) { const lv = out[i + 2], L = out[i + 3]; cx.fillStyle = out[i + 4] ? "rgba(255,26,26," + (0.5 + L * 0.5).toFixed(2) + ")" : "rgba(255,255,255," + (0.22 + L * 0.78).toFixed(2) + ")"; cx.fillText(RAMP[lv], out[i], out[i + 1]); }
      cx.restore();
    }
    if (intro < 1) { cx.save(); const g = cx.createLinearGradient(0, scanY - 14, 0, scanY + 4); g.addColorStop(0, "rgba(255,26,26,0)"); g.addColorStop(0.8, "rgba(255,120,110,.55)"); g.addColorStop(1, "rgba(255,255,255,.95)"); cx.fillStyle = g; cx.fillRect(0, scanY - 14, w, 18); cx.restore(); }
  }
};

/* the frame loop starts now; the world is built and started by main.js */
NK.sync(true); NK.applyQuality();
requestAnimationFrame(tick);
})();
