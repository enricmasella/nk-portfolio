/* The dust: how one screen becomes the next (NK, 2026-12-22: "que la animación sea la de partículas... una transición personalizada, y si en la pantalla destino también
   hay nav a esa directa, pues la animación pero invertida").
   A transition has two pictures: the screen you leave (a) and the one you go to (b), each drawn once by js/flight.js. Both are read as cells; a few thousand cells of a
   fly and land as cells of b. Each cell of a goes out when its grain leaves, each cell of b lights when its grain lands. Everything is a function of ONE clock, c
   (0 = all of a, 1 = all of b), so the way back between the same two screens is the same transition with the clock running backwards.
   WAYS: the way of each pair of screens, written once, in one direction.
   It runs on the graphics card, on a canvas of its own: the pictures and the grains are uploaded once and a frame costs a few numbers, less than drawing either screen. */
(() => {
"use strict";
const NK = window.NK, { clamp, lerp, hash, FLAT, reduced } = NK, TAU = Math.PI * 2, Q = NK.quality;
const D = (NK.dust = { on: false, c: 0, dir: 1, a: "", b: "", ways: 0 });

/* ───────── the ways ─────────
   Each screen has a middle (C.a, C.b: x, y, r). ua, ub: the order of its cells (0..1), so what goes first in one is what goes first in the other: "ang" round the middle
   (0.5 = to the right), "y" down the screen, "x" across it. sw: how late a stretch of that order leaves (0..1); fl: how long a grain flies, as a part of the clock; ms: how long it all takes.
   The path: either polar (turn: radians round the middle; out: how far it swells, in heights of the screen; flip: how much the ring opens towards you on the way), or a
   guide g(u, s, C, o): the line that the whole body follows (s: 0..1 along the way), each grain keeping its own distance to it */
const up = (u) => u, ends = (u) => Math.abs(u * 2 - 1), mid = (u) => 1 - Math.abs(u * 2 - 1);
/* a ring that is cut on its left and straightens into a column (s: 0 the ring round a, 1 the column of b); roll: turns it as it opens */
const unroll = (u, s, a, b, H, o, roll = 0) => {
  const th = TAU * Math.max(1e-3, 1 - s), L = lerp(TAU * a.r, H * 1.04, s), ro = L / th, f = (u - 0.5) * th, X = lerp(a.x + a.r, b.x, s), q = 1 - 0.5 * (1 - s) * (1 - s);
  let x = -(ro - ro * Math.cos(f)), y = ro * Math.sin(f) * lerp(0.62, 1, q); if (roll) { const c = Math.cos(roll), n = Math.sin(roll), cx = x + ro * (1 - s), t = cx * c - y * n; y = cx * n + y * c; x = t - ro * (1 - s); }
  o[0] = X + x; o[1] = lerp(a.y, H / 2, s) + y;
};
const WAYS = {
  /* the portrait, NK and the name unravel from the bottom up and wind into the ring (so, going to the start, the ring unwinds and draws them from the top down) */
  "hero hub": { ua: (x, y, C) => 1 - y / C.H, ub: "ang", sw: up, fl: 0.42, ms: 1900, turn: 1.5, out: 0.1 },
  /* the portrait turns on itself, once round, and is the helix */
  "hero about": { ua: "y", ub: "y", sw: ends, fl: 0.5, ms: 1700, spin: 1 },
  /* it opens like a hand fan into the five pieces of the ring */
  "hero work": { ua: "ang", ub: "ang", sw: up, fl: 0.46, ms: 1700, turn: -1.9, out: 0.16, five: 0.1 },
  /* it falls into one point and bursts into the groups */
  "hero skills": { ua: "ang", ub: "ang", sw: (u) => (u * 7) % 1, fl: 0.6, ms: 1700, turn: 0.7, out: -0.34 },
  /* the ring of the name drops, flips over and is the ring of the call */
  "hero hello": { ua: "ang", ub: "ang", sw: mid, fl: 0.5, ms: 1700, turn: -1.1, out: 0.06, flip: 0.55, drop: 0.2 },
  /* the ring is cut, straightens and twists into the strand */
  "hub about": { ua: "ang", ub: "y", sw: ends, fl: 0.54, ms: 1600, g: (u, s, C, o) => { unroll(u, s, C.a, C.b, C.H, o); o[0] += Math.sin(u * TAU * 1.6 + s * 5) * C.W * 0.05 * Math.sin(Math.PI * s); } },
  /* the ring breaks into five pieces; each goes its way round and they close again as the five projects */
  "hub work": { ua: "ang", ub: "ang", sw: (u) => Math.floor(u * 5) / 5, fl: 0.56, ms: 1500, turn: 2.1, out: 0.06, five: 0.17 },
  /* the ring bursts, and every stone falls into orbit with its group */
  "hub skills": { ua: "ang", ub: "ang", sw: (u) => (u * 11) % 1, fl: 0.56, ms: 1500, turn: 1, out: 0.3 },
  /* the ring flips over like a coin and lands round the call */
  "hub hello": { ua: "ang", ub: "ang", sw: up, fl: 0.54, ms: 1500, turn: 0.5, out: 0.1, flip: 0.62, drop: -0.16 },
  /* the strand rolls up, turning like a wheel, into the ring of the projects */
  "about work": { ua: "y", ub: "ang", sw: up, fl: 0.5, ms: 1600, g: (u, s, C, o) => unroll(u, 1 - s, C.b, C.a, C.H, o, (1 - s) * s * 5) },
  /* the bars of the strand come loose, one yes and one no, and swing across to the groups at their height */
  "about skills": { ua: "y", ub: "y", sw: (u) => (Math.floor(u * 16) % 4) / 3, fl: 0.54, ms: 1500, g: (u, s, C, o) => { const k = Math.floor(u * 16), n = Math.sin(Math.PI * s); o[0] = lerp(C.a.x, C.b.x, s) + (k % 2 ? 1 : -1) * n * C.W * 0.2; o[1] = u * C.H - n * C.H * 0.05 * (k % 3); } },
  /* the strand pours down like water, and the pool rises as the ring of the call */
  "about hello": { ua: (x, y, C) => 1 - y / C.H, ub: "ang", sw: up, fl: 0.46, ms: 1700, g: (u, s, C, o) => { const n = Math.sin(Math.PI * s), a = (u - 0.5) * TAU; o[0] = lerp(C.a.x, C.b.x + Math.cos(a) * C.b.r * (1 + 0.25 * n), s * s); o[1] = lerp((1 - u) * C.H, C.b.y + Math.sin(a) * C.b.r * 0.35, s) + n * C.H * (0.1 + 0.42 * u); } },
  /* the five pieces fly off as comets, against the clock, and split into the groups */
  "work skills": { ua: "ang", ub: "ang", sw: (u) => 1 - Math.floor(u * 5) / 5, fl: 0.54, ms: 1500, turn: -1.7, out: 0.18, five: 0.13 },
  /* the ring of the projects tips over and lies down round the call */
  "work hello": { ua: "ang", ub: "ang", sw: mid, fl: 0.54, ms: 1500, turn: -0.9, out: 0.04, flip: -0.42 },
  /* the constellation turns like a galaxy, closes on its middle and opens as the ring of the call */
  "skills hello": { ua: "ang", ub: "ang", sw: up, fl: 0.54, ms: 1600, turn: 3.4, out: -0.2 },
  /* to chat: the ring closes on itself and is the three marks; the strand wrings itself out; the five pieces fall in, one by one; the groups are swallowed; the call flips shut */
  "hub chat": { ua: "ang", ub: "ang", sw: mid, fl: 0.54, ms: 1500, turn: 2.6, out: -0.12 },
  "about chat": { ua: "y", ub: "y", sw: mid, fl: 0.54, ms: 1500, spin: -1.5 },
  "work chat": { ua: "ang", ub: "ang", sw: (u) => (Math.floor(u * 5) * 2 % 5) / 4, fl: 0.5, ms: 1600, turn: -2.4, out: -0.06, five: 0.08 },
  "skills chat": { ua: "ang", ub: "ang", sw: (u) => (u * 7) % 1, fl: 0.56, ms: 1500, turn: 1.5, out: -0.24 },
  "hello chat": { ua: "ang", ub: "ang", sw: ends, fl: 0.54, ms: 1500, turn: -1.4, out: -0.04, flip: 0.7 },
  /* to simple: everything is laid out as a page. The ring unrolls into it; the strand is cut into lines; the five pieces are dealt like sheets; the groups are written line by line; the call is folded */
  "hub simple": { ua: "ang", ub: "y", sw: ends, fl: 0.54, ms: 1500, g: (u, s, C, o) => { unroll(u, s, C.a, C.b, C.H, o); o[1] = lerp(o[1], C.b.y + (u - 0.5) * C.b.r * 2, s); } },
  "about simple": { ua: "y", ub: "y", sw: (u) => (Math.floor(u * 14) % 3) / 2, fl: 0.54, ms: 1500, g: (u, s, C, o) => { const n = Math.sin(Math.PI * s); o[0] = lerp(C.a.x, C.b.x, s) + (Math.floor(u * 14) % 2 ? 1 : -1) * n * C.W * 0.26; o[1] = lerp(u * C.H, C.b.y + (u - 0.5) * C.b.r * 2, s); } },
  "work simple": { ua: "ang", ub: "y", sw: (u) => Math.floor(u * 5) / 5, fl: 0.54, ms: 1600, turn: 1.8, out: 0.04, five: 0.14 },
  "skills simple": { ua: "x", ub: (x, y, C) => { const l = Math.floor((y / C.H) * 26); return (l + x / C.W) / 26; }, sw: up, fl: 0.4, ms: 1700, turn: -0.5, out: 0.02 },
  "hello simple": { ua: "x", ub: "x", sw: ends, fl: 0.54, ms: 1500, g: (u, s, C, o) => { const n = Math.sin(Math.PI * s); o[0] = lerp(u * C.W, C.b.x + (u - 0.5) * C.b.r * 2, s); o[1] = lerp(C.a.y, C.b.y, s) - Math.sin(u * Math.PI) * n * C.H * 0.22; } }
};
const FREE = { ua: "ang", ub: "ang", sw: (u) => (u * 5) % 1, fl: 0.56, ms: 1350, turn: 1.2, out: 0.08 };   /* turned aside in the middle of another one: from wherever everything is */
D.wayOf = (a, b) => (a === "sel" && (a = "hero"), b === "sel" && (b = "hero"), WAYS[a + " " + b] ? [WAYS[a + " " + b], false] : WAYS[b + " " + a] ? [WAYS[b + " " + a], true] : [FREE, false]);

/* ───────── the graphics card ───────── */
let cv = null, gl = null, ok = null, PP, PG, PS, U = {}, va, vb, gb, texs, fbo, small, pbo, job = null, cols = 0, rows = 0, A = null, M = 0, TR = 3;
const HEAD = "#version 300 es\nprecision highp float;";
const FULL = HEAD + "layout(location=0) in vec2 q;out vec2 uv;void main(){uv=vec2(q.x,1.-q.y);gl_Position=vec4(q*2.-1.,0.,1.);}";
/* the pictures: a cell of a shows until its grain leaves (th.r), one of b from when its grain lands (th.g); as they do, they flash */
const PICT = HEAD + `uniform highp sampler2D a,b,th;uniform vec2 res,cell;uniform float c;out vec4 o;
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);ivec2 i=ivec2(p);vec2 t=texelFetch(th,ivec2(p/cell),0).rg;
vec4 A=texelFetch(a,i,0)*step(c,t.r),B=texelFetch(b,i,0)*step(t.g,c);
float ga=1.-smoothstep(0.,.03,t.r-c),gb=1.-smoothstep(0.,.08,c-t.g);
A.rgb=mix(A.rgb,max(max(A.r,A.g),A.b)*vec3(1.,.55,.55),ga*.8);B.rgb=mix(B.rgb,min(vec3(B.a),max(max(B.r,B.g),B.b)*vec3(1.6,.5,.5)),gb*.75);
o=A+B*(1.-A.a);}`;
/* a cell of a picture, as one point: its mean */
const SHR = HEAD + "in vec2 uv;uniform sampler2D a;uniform vec2 px;uniform float lod;out vec4 o;void main(){vec2 p=vec2(uv.x,1.-uv.y);o=.5*(textureLod(a,p-vec2(0.,px.y*.25),lod)+textureLod(a,p+vec2(0.,px.y*.25),lod));}";
/* the grains: four points of each one's path (where it leaves, two on the way, where it lands) and one smooth curve through them; behind it, dimmer and red, where it just was */
const GRV = HEAD + `layout(location=0) in vec2 q;layout(location=1) in vec4 ab;layout(location=2) in vec4 mm;layout(location=3) in vec4 t;
uniform vec2 res,gsz,tsz,gpx;uniform float c,n,dir,kick;uniform int tr;out vec2 uv;out float al;
void main(){int k=gl_InstanceID%tr;float f=(c-t.x)/t.y,h=fract(float(gl_InstanceID/tr)*.61803);gl_Position=vec4(2.,2.,0.,1.);if(f<=0.||f>=1.)return;
f-=dir*.045*float(k);if(f<=0.||f>=1.)return;float e=mix(f*f*(3.-2.*f),f*(2.-f),kick),x=e-1./3.,y=e-2./3.,z=e-1.;
vec2 p=-4.5*x*y*z*ab.xy+13.5*e*y*z*mm.xy-13.5*e*x*z*mm.zw+4.5*e*x*y*ab.zw;
float ha=step(2.,t.z),hb=step(2.,t.w),v=mix(t.z-2.*ha,t.w-2.*hb,e);v=mix(v,.92,.7*sin(3.14159*f));if(k>0)v*=.62-.17*float(k);
float hot=k>0?1.:f<.12?ha:f>.8?hb:step(.84,h);vec2 g=vec2(min(n-1.,floor(v*n)),hot*4.+(v<.3?0.:v<.55?1.:v<.8?2.:3.));
p+=(q-.5)*gsz;uv=(g+q)*gpx/tsz;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;
const GRF = HEAD + "in vec2 uv;uniform sampler2D t;out vec4 o;void main(){o=texture(t,uv);}";
const init = () => {
  try {
    cv = document.createElement("canvas"); cv.className = "field dustcv"; cv.setAttribute("aria-hidden", "true"); cv.style.display = "none";
    gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }); if (!gl) return false;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = (v, f, us, id) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); U[id] = {}; for (const u of us) U[id][u] = gl.getUniformLocation(p, u); return p; };
    PP = prog(FULL, PICT, ["a", "b", "th", "res", "cell", "c"], "p"); PS = prog(FULL, SHR, ["a", "px", "lod"], "s"); PG = prog(GRV, GRF, ["t", "res", "gsz", "tsz", "gpx", "c", "n", "dir", "kick", "tr"], "g");
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    va = gl.createVertexArray(); gl.bindVertexArray(va); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    vb = gl.createVertexArray(); gl.bindVertexArray(vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gb); for (let i = 1; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i - 1) * 16); }
    texs = [0, 1, 2, 3].map(() => gl.createTexture()); fbo = gl.createFramebuffer(); small = gl.createTexture(); pbo = [gl.createBuffer(), gl.createBuffer()];   /* a, b, the times, the characters */
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ok = false; });
    const r = document.getElementById("ring"); r.parentNode.insertBefore(cv, r.nextSibling); return true;
  } catch (e) { return false; }
};
D.ok = () => { if (FLAT || reduced || NK.noGL) return false; if (ok === null) ok = init(); return ok; };
D.canvas = () => cv;
const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
const wrap = (min, mag) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
/* a picture goes to the card: k 0 = a, 1 = b */
D.photo = (k, canvas) => { bind(k, texs[k]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); wrap(gl.LINEAR_MIPMAP_NEAREST, gl.NEAREST); };
const cells = (k) => {   /* its cells: [r, g, b, a] each. Asked for here, read when the card has them (D.step): waiting for them would stop the page */
  bind(k, texs[k]); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); bind(2, small); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); wrap(gl.NEAREST, gl.NEAREST);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small, 0); gl.viewport(0, 0, cols, rows); gl.disable(gl.BLEND); gl.useProgram(PS); gl.bindVertexArray(va); gl.uniform1i(U.s.a, k); gl.uniform2f(U.s.px, 1 / cols, 1 / rows); gl.uniform1f(U.s.lod, Math.max(0, Math.log2(A.cw * D.dpr)));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo[k]); gl.bufferData(gl.PIXEL_PACK_BUFFER, cols * rows * 4, gl.STREAM_READ); gl.readPixels(0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
};
const taken = (k) => { const out = new Uint8Array(cols * rows * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo[k]); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return out;
};

/* ───────── the grains of a transition ───────── */
const ang = (x, y, m) => 0.5 + Math.atan2((y - m.y) / 0.62, x - m.x) / TAU;
const NB = 1024;
/* the cells of a picture in the order of its way: ids (the lit ones, in that order) and u (the place of every cell that holds something, 0..1; -1: nothing there) */
const order = (px, how, C, m, keep) => {
  const N = cols * rows, u = new Float32Array(N).fill(-1), K = new Int16Array(N).fill(-1), H = new Uint32Array(NB + 1), cw = A.cw, ch = A.ch;
  const f = typeof how === "function" ? (x, y) => how(x, y, C) : how === "y" ? (x, y) => y / C.H : how === "x" ? (x) => x / C.W : (x, y) => ang(x, y, m);
  for (let i = 0; i < N; i++) { const a = px[i * 4 + 3]; if (a < 5) continue; const x = ((i % cols) + 0.5) * cw, y = (((i / cols) | 0) + 0.5) * ch, v = f(x, y), k = Math.min(NB - 1, Math.max(0, ((how === "ang" ? (v + (hash(i, 7, 94) + hash(i, 8, 94) - 1) * 0.07 + 1) % 1 : v) * NB) | 0)); u[i] = k;   /* (round a middle, the first and the last are neighbours: they mix, or the seam would be a straight cut) */
    if (Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) < 12 || (keep && !keep(x, y, hash(i, 3, 91)))) continue; K[i] = k; H[k + 1]++; }
  for (let k = 0; k < NB; k++) H[k + 1] += H[k]; const n = H[NB], ids = new Int32Array(n), w = H.slice();
  for (let i = 0; i < N; i++) if (K[i] >= 0) ids[w[K[i]]++] = i;
  for (let i = 0; i < N; i++) if (u[i] >= 0) u[i] = n ? (H[u[i]] + H[u[i] + 1]) / 2 / n : u[i] / NB;
  return { ids, n, u, px };
};
const light = (px, i) => { const r = px[i * 4], v = Math.max(r, px[i * 4 + 1], px[i * 4 + 2]); return Math.min(0.99, 0.22 + v / 150) + (r > 40 && px[i * 4 + 1] < r * 0.55 ? 2 : 0); };   /* (+2: red) */
const weave = (W, C, Pa, Pb) => {
  const N = cols * rows, T = new Uint8Array(N * 4), cw = A.cw, ch = A.ch;
  M = Pa.n && Pb.n ? (Q.tier >= 2 ? 1500 : Q.tier >= 1 ? 3000 : 9000) : 0; TR = Q.tier >= 1 ? 2 : 3;
  const SP = 0.96 - 0.02 - 0.07 - 0.06 - W.fl, dp = (u, h) => 0.02 + SP * clamp(W.sw(u)) + 0.07 * h, ta = new Float32Array(N), tb = new Float32Array(N), F = new Float32Array(M * 12), g0 = [0, 0], g1 = [0, 0], gs = [0, 0], k3 = [1 / 3, 2 / 3];
  for (let q = 0; q < M; q++) {
    const u = (q + 0.5) / M, h = hash(q, 1, 92), h2 = hash(q, 2, 92), ia = Pa.ids[Math.floor(u * Pa.n)], ib = Pb.ids[Math.min(Pb.n - 1, Math.floor(clamp(u + (hash(q, 3, 92) - 0.5) * 0.02) * Pb.n))];
    const ax = ((ia % cols) + 0.5) * cw, ay = (((ia / cols) | 0) + 0.5) * ch, bx = ((ib % cols) + 0.5) * cw, by = (((ib / cols) | 0) + 0.5) * ch, t0 = dp(u, h), fl = W.fl + 0.06 * h2, o = q * 12;
    F[o] = ax; F[o + 1] = ay; F[o + 2] = bx; F[o + 3] = by; F[o + 8] = t0; F[o + 9] = fl; F[o + 10] = light(Pa.px, ia); F[o + 11] = light(Pb.px, ib); ta[ia] = Math.max(ta[ia], t0); if (!tb[ib] || tb[ib] > t0 + fl) tb[ib] = t0 + fl;
    if (W.g) { W.g(u, 0, C, g0); W.g(u, 1, C, g1); for (let e = 0; e < 2; e++) { const s = k3[e]; W.g(u, s, C, gs); F[o + 4 + e * 2] = gs[0] + lerp(ax - g0[0], bx - g1[0], s) + (h2 - 0.5) * C.H * 0.06; F[o + 5 + e * 2] = gs[1] + lerp(ay - g0[1], by - g1[1], s) + (h - 0.5) * C.H * 0.06; } continue; }
    if (W.spin) { for (let e = 0; e < 2; e++) { const s = k3[e], c = Math.cos(TAU * W.spin * s + (h - 0.5) * 0.9), x = lerp(ax - C.a.x, bx - C.b.x, s); F[o + 4 + e * 2] = lerp(C.a.x, C.b.x, s) + x * c * 1.25 + (h2 - 0.5) * C.W * 0.03; F[o + 5 + e * 2] = lerp(ay, by, s) + Math.sin(TAU * s) * x * 0.16; } continue; }
    const sq = 0.62, a0 = Math.atan2((ay - C.a.y) / sq, ax - C.a.x), a1 = Math.atan2((by - C.b.y) / sq, bx - C.b.x), r0 = Math.hypot(ax - C.a.x, (ay - C.a.y) / sq), r1 = Math.hypot(bx - C.b.x, (by - C.b.y) / sq), n = 0.866;
    let tr = a1 - a0; tr -= TAU * Math.round((tr - W.turn) / TAU); const piece = W.five ? (((Math.floor(u * 5) * 2) % 5) / 4) * W.five * C.H : 0, bulge = (W.out * (0.5 + h) + (W.out > 0 ? 0.3 * h2 * h2 * h2 : 0)) * C.H + piece;
    for (let e = 0; e < 2; e++) { const s = k3[e], a = a0 + tr * s, r = Math.max(4 + 40 * h, lerp(r0, r1, s) + bulge * n), q2 = sq + (W.flip || 0) * n; F[o + 4 + e * 2] = lerp(C.a.x, C.b.x, s) + Math.cos(a) * r; F[o + 5 + e * 2] = lerp(C.a.y, C.b.y, s) + Math.sin(a) * r * q2 + (W.drop || 0) * C.H * n; }
  }
  /* the cells that no grain leaves or lands on go with the ones of their place in the order */
  for (let i = 0; i < N; i++) { const h = hash(i, 5, 93), a = ta[i] || (Pa.u[i] >= 0 ? dp(Pa.u[i], h) : 0.5), b = tb[i] || (Pb.u[i] >= 0 ? dp(Pb.u[i], h) + W.fl + 0.06 * hash(i, 6, 93) : 0.5); T[i * 4] = Math.round(clamp(a, 0.01, 0.98) * 255); T[i * 4 + 1] = Math.round(clamp(b, 0.01, 0.985) * 255); T[i * 4 + 3] = 255; }
  bind(2, texs[2]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, T); wrap(gl.NEAREST, gl.NEAREST);
  bind(3, texs[3]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A.c); wrap(gl.LINEAR, gl.LINEAR);
  gl.bindVertexArray(vb); for (let i = 1; i < 4; i++) gl.vertexAttribDivisor(i, TR); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, F, gl.STATIC_DRAW); D.M = M;
};

/* one frame of it */
const draw = () => {
  const d = D.dpr; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
  for (let k = 0; k < 4; k++) bind(k, texs[k]);
  gl.useProgram(PP); gl.bindVertexArray(va); gl.uniform1i(U.p.a, 0); gl.uniform1i(U.p.b, 1); gl.uniform1i(U.p.th, 2); gl.uniform2f(U.p.res, cv.width, cv.height); gl.uniform2f(U.p.cell, A.cw * d, A.ch * d); gl.uniform1f(U.p.c, D.phase < 2 ? -1 : D.c);   /* (-1: only what you leave) */
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (D.phase < 2 || !M || D.c <= 0 || D.c >= 1) return;
  gl.enable(gl.BLEND); gl.useProgram(PG); gl.bindVertexArray(vb); gl.uniform1i(U.g.t, 3); gl.uniform2f(U.g.res, cv.width / d, cv.height / d); gl.uniform2f(U.g.gsz, A.gw / A.d, A.gh / A.d); gl.uniform2f(U.g.tsz, A.c.width, A.c.height); gl.uniform2f(U.g.gpx, A.gw, A.gh);
  gl.uniform1f(U.g.c, D.c); gl.uniform1f(U.g.n, A.n); gl.uniform1f(U.g.dir, D.dir); gl.uniform1f(U.g.kick, D.way === FREE ? 1 : 0); gl.uniform1i(U.g.tr, TR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M * TR);
};

/* ───────── its life: start (with what you see), aim (with where you go), then the clock ─────────
   from, to: names of screens (from "": the middle of another transition). k: how far on the way to where you are going (0..1) */
D.start = (from, canvas) => {
  if (!D.ok()) return false; const w = canvas.width, h = canvas.height; D.dpr = Q.dpr; A = NK.glyphs(NK.tall ? 5 : Q.tier >= 2 ? 7 : 6, false, true); cols = Math.ceil(w / D.dpr / A.cw); rows = Math.ceil(h / D.dpr / A.ch);
  D.photo(0, canvas); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = w / D.dpr + "px"; cv.style.height = h / D.dpr + "px";
  bind(1, texs[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); bind(2, texs[2]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); wrap(gl.NEAREST, gl.NEAREST);
  Object.assign(D, { on: true, phase: 0, c: 0, dir: 1, from, to: "", k: 0, tl: 0, done: false }); cv.style.display = "block"; draw(); return true;
};
/* C: { W, H, from: {x, y, r, keep}, to: {...} }. The clock runs the way its pair is written, or backwards */
D.aim = (to, canvas, C) => {
  const [way, rev] = D.wayOf(D.from, to); D.way = way; D.to = to; D.pure = D.from !== "";
  D.photo(1, canvas); cells(0); cells(1); job = { rev, n: 0, C: { W: C.W, H: C.H, a: rev ? C.to : C.from, b: rev ? C.from : C.to }, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) }; gl.flush();
  D.dir = rev ? -1 : 1; D.c = rev ? 1 : 0; D.phase = 1; D.tl = 0; D.ways++;
};
/* getting ready, a part in each frame so that none is long: the cells of both pictures, their orders, the grains */
const ready = () => {
  const J = job, W = D.way, ia = J.rev ? 1 : 0;
  if (!J.px) { if (gl.getSyncParameter(J.sync, gl.SYNC_STATUS) !== gl.SIGNALED && ++J.n < 12) return; gl.deleteSync(J.sync); J.px = [taken(ia), taken(1 - ia)]; return; }
  if (!J.b) { J.a = order(J.px[0], W.ua, J.C, J.C.a, J.C.a.keep); J.b = order(J.px[1], W.ub, J.C, J.C.b, J.C.b.keep); return; }
  if (J.rev) { const t = texs[0]; texs[0] = texs[1]; texs[1] = t; } weave(W, J.C, J.a, J.b); job = null; D.phase = 2; D.tl = 0; if (NK.sfx) NK.sfx.trip(D.dir, W.ms);   /* (its sound: js/sound.js) */
};
/* the programs are compiled before anyone needs them */
D.warm = () => { if (D.on || !D.ok()) return; try { gl.useProgram(PP); gl.useProgram(PS); gl.useProgram(PG); } catch (e) {} };
D.snap = (x) => { draw(); x.drawImage(cv, 0, 0); };   /* the transition as it is now, as a picture: what the next one starts from */
D.turn = () => { const t = D.from; D.from = D.to; D.to = t; D.dir = -D.dir; D.k = 1 - D.k; if (NK.sfx) NK.sfx.trip(D.dir, (1 - D.k) * D.way.ms); };   /* back the way it came */
D.step = (now) => {
  if (!D.on) return; if (!ok) { D.k = 1; D.done = true; return; }
  if (D.phase === 1) ready();
  if (D.phase >= 2 && !D.done) { const span = D.tl ? Math.min(100, now - D.tl) : 0; D.tl = now; D.c = clamp(D.c + (D.dir * span) / D.way.ms); D.k = D.dir > 0 ? D.c : 1 - D.c; if (D.k >= 1) D.done = true; }
  draw();
};
D.stop = () => { if (!D.on) return; D.on = false; D.phase = 0; if (cv) cv.style.display = "none"; };
})();
