/* The flight: camera, the sky of characters, the constellation of skills, and the loop that hangs every item at its depth.
   Three ways to run (see NK.FLAT, NK.tall): wide flight, tall flight (phones), flat page (reduced motion). */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, $$ = NK.$$, B = NK.B;
const { clamp, lerp, smooth, hash, FLAT, reduced, RAMP } = NK;
const world = B.world, view = $("#view"), sk = D.skills, Q = NK.quality;
let P = 900;   /* the lens: 900 px of perspective; a flight opens it wider (B.fov) */

NK.boot(async () => {
  NK.decode.gain = reduced ? 1 : 0;
  /* the camera: every place is a plan of legs [from, to, weight] (weight = how much scroll the leg takes, in screens; equal ends = a hold).
     land: the hero, then the mode selector (the scroll ends there). Then the experience: hub = the selector of worlds (nothing to scroll), and the four worlds,
     each a short flight of its own. ZSEL is where the camera rests at the mode selector; PUSH is how far a chosen mode pushes it (the explainer);
     confirming the experience carries it on, through space, to the hub. */
  const Z = B.Z, ZH = -Z.hub, ZA = -Z.about, ZA1 = -Z.about1, ZM = -Z.me, ZM1 = -Z.me1, ZR = Z.ring, PD = B.PD, ZP = -Z.scap, ZE = -Z.contact, ZSEL = 560, PUSH = 240, NP = D.projects.length;
  const mkPlan = (name, legs) => { const cum = []; let a = 0; for (const l of legs) { cum.push(a); a += l[2]; } return { name, legs, cum, sum: a }; };
  const workLegs = [[ZR, ZR, 0.45]]; for (let k = 0; k < NP; k++) workLegs.push([ZR + k * PD, ZR + (k + 1) * PD, 0.6], [ZR + (k + 1) * PD, ZR + (k + 1) * PD, 0.45]);
  const PLANS = {
    land: mkPlan("land", [[0, ZSEL, 1.0], [ZSEL, ZSEL, 0.3]]), hub: mkPlan("hub", [[ZH, ZH, 0.2]]),
    about: mkPlan("about", [[ZA, ZA, 0.4], [ZA, ZA1, 0.8], [ZA1, ZA1, 0.4], [ZA1, ZM, 0.8], [ZM, ZM, 0.4], [ZM, ZM1, 0.8], [ZM1, ZM1, 0.5]]), work: mkPlan("work", workLegs), skills: mkPlan("skills", [[ZP, ZP, 0.5]]), hello: mkPlan("hello", [[ZE, ZE, 0.5]])
  };
  const START = { hub: ZH, about: ZA, work: ZR, skills: ZP, hello: ZE }, HASHW = { system: "hub", about: "about", work: "work", project: "work", skills: "skills", contact: "hello" };
  const h0 = decodeURIComponent((location.hash || "").slice(1)).toLowerCase();
  let plan = PLANS[NK.entry === "exp" ? HASHW[h0.split("/")[0]] || "hub" : "land"];
  /* camOv: a camera that a trip or the stage drives (null = the scroll drives it); fov: how much wider the lens is (0..1, a little in the stage's flights); warp, roll: kept for the stage, unused
     (the stars trail by the camera's real speed, and nothing rolls: rotating the page every frame cost a third of the frame rate);
     restK: how much of the experience is shown (the landing only shows the hero and the selector); at: the world the camera is in */
  Object.assign(B, { PLANS, plan: plan.name, at: plan.name === "land" ? null : plan.name, ZSEL, PUSH, HUB: ZH, cam: 0, camOv: null, warp: 0, fov: 0, roll: 0, restK: plan.name === "land" ? 0 : 1, ringVis: 0, contactK: 0, constK: 0, ringCur: -1,
    hubK: 0, orb: 0, spinK: 1, sys: B.WORLDS.map((key, i) => ({ key, i, sx: 0, sy: 0, r: 0, a: 0, zc: -9e3, sc: 1, th: 0 })), sysHov: null, fly: null, flyDim: 0,
    obj: Object.fromEntries(B.WORLDS.map((k) => [k, { x: 0, y: 0, r: 0, h: 0, a: 0, ph: 0, zc: -9e3 }])), hph: 0, ringScale: 0,
    /* the camera in the one space: z is the depth it has travelled (B.cam), x and y where it stands sideways; par: how far the pointer leans it on the selector */
    cam3: { x: 0, y: 0, z: 0 }, par: { x: 0, y: 0 }, labK: 1, focusDim: 0, cDraws: 0 });

  const items = $$(".it", world).map((el, i) => {
    const d = el.dataset, pos = (s) => (s || "0,0,-0.5,0").split(",").map(Number), hero = el.matches(".it--nameL,.it--nameR,.it--frame,.it--rows");
    el.classList.toggle("it--h", hero);   /* the hero belongs to the landing (the flat page hides by this class) */
    return { el, i, w: d.w || null, sys: d.sys ? B.WORLDS.indexOf(d.sys) : -1, btn: el.classList.contains("it--sysb"), blur: "", z: +d.z, pw: pos(d.pw), pt: pos(d.pt || d.pw), fi: +d.fi || 1350, fo: +d.fo || 120, zt: d.zt === undefined ? null : +d.zt, zs: d.zs === undefined ? null : +d.zs, ps: d.ps ? pos(d.ps) : null, k: 1, vis: true, hero, frame: el.classList.contains("it--frame"), word: el.classList.contains("word"), dc: !!el.querySelector("[data-dc]"), art: null, at: null, hov: 0, g: 1, gT: 1, pdl: el.classList.contains("pdl") };
  });
  $$("[data-art]").forEach((cv) => { const it = items.find((q) => q.el.contains(cv)); if (it) it.art = NK.art(cv, cv.dataset.art); });
  B.items = items;
  /* round 25 (NK: "simétrico y estructurado"): the names of the hero mirrored about the frame. Wide (and a phone on its side): ENRIC ending where the frame begins, MASELLA
     beginning where it ends, as far from it each, level with its middle, and floating with it. Upright phone: both centred, above and under it (style.css) */
  const heroPlace = () => {
    const F = items.find((q) => q.el.classList.contains("it--frame")), nl = items.find((q) => q.el.classList.contains("it--nameL")), nr = items.find((q) => q.el.classList.contains("it--nameR"));
    if (!F || !nl || !nr) return; const fw = F.el.offsetWidth || NK.VW * 0.23, VW = NK.VW, gap = B.heroGap();
    for (const [it, side] of [[nl, -1], [nr, 1]]) { const sN = 900 / (900 - it.z);
      it.pw = [(side * (fw / 2 + gap)) / sN / VW, F.pw[1] / sN, side < 0 ? -1 : 0, 0];
      /* a phone on its side: the words of the hero stand right of the frame, so the two names stack on its left, ENRIC over MASELLA, both ending where it begins */
      if (it.ps && F.ps) { const h = Math.max(nl.el.offsetHeight, nr.el.offsetHeight) || 50, dy = (h * sN) / 2 + 4; it.ps = [-(fw / 2 + gap) / sN / VW, (F.ps[1] * NK.VH + side * dy) / sN / NK.VH, -1, 0]; }
      it.pt = [0, 0, -0.5, 0]; it.bobI = F.i; it.bobA = 6 / sN; }
  };
  heroPlace(); setTimeout(heroPlace, 400); NK.onResize(() => { setTimeout(heroPlace, 0); setTimeout(heroPlace, 200); }); NK.onMode(() => setTimeout(heroPlace, 60));
  items.forEach((it, j) => { if (it.btn) it.pair = items.findIndex((q) => q.sys === it.sys && !q.btn); });   /* each way in knows its name */
  const portrait = new NK.Portrait($("[data-frame]"));
  B.portrait = portrait;

  /* ───────── flat page: normal flow, nothing flies ───────── */
  if (FLAT) {
    NK.flatScroll();
    const at = (sel) => () => { const e = $(sel); return e ? e.getBoundingClientRect().top + scrollY - 70 : 0; };
    /* the landing page (the hero, then the selector) has no dock buttons; the experience page is the flat page without the hero */
    const FS = {
      land: [{ key: "nav.index", hash: "top", dock: false, y: () => 0 }, { key: "nav.index", hash: "modes", dock: false, y: at("#sel") }],
      exp: [
        { key: "nav.about", hash: "about", dock: true, y: at(".it--about") }, { key: "nav.work", hash: "work", dock: true, y: at(".it--pd") },
        { key: "nav.skills", hash: "skills", dock: true, y: at(".it--scap") }, { key: "nav.contact", hash: "contact", dock: true, y: () => NK.scroll.max }
      ]
    };
    const fsOf = (name) => FS[name === "land" ? "land" : "exp"];
    B.setPlan = (name) => { B.plan = name; B.at = name === "land" ? null : name; NK.sections = fsOf(name); NK.dock.rebuild(); };
    B.travel = (k) => { const h = { hub: "about", about: "about", work: "work", skills: "skills", hello: "contact" }[k], s = FS.exp.find((q) => q.hash === h); if (s) NK.goto(s.y()); };
    B.glideTo = (y) => NK.goto(y); B.workY = () => 0;
    NK.sections = fsOf(plan.name);
    NK.dock();
    NK.onFrame((t) => { for (const it of items) if (it.art) { const r = it.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < NK.VH) it.art.draw(reduced ? 0 : t); } });
    return;
  }

  /* ───────── the flight ───────── */
  for (const it of items) if (it.el.dataset.at) { it.at = new B.AT_(it.el, it.el.dataset.at); B.ATs.push(it.at); await NK.pause(); }   /* (round 26: one piece of ASCII type at a time, the browser breathes between them) */
  heroPlace();   /* (the names are placed again once their type is built: the timer above may have come between two steps) */
  /* on a phone the stops that hold several pieces are stacked by their real heights (so no language or font size makes two of them overlap) */
  const stacks = [[".it--about", ".it--tg1"], [".it--tg2", ".it--tg3"], [".it--me", ".it--me1"], [".it--me2"]].map((g) => g.map((s) => items.find((it) => it.el.matches(s))).filter(Boolean));
  const singles = items.filter((it) => it.el.matches(".it--contact"));
  B.stack = () => {
    items.forEach((it) => { it.k = 1; });
    if (!NK.tall) { if (B.measureC) B.measureC(); return; }
    const VH = NK.VH, dock = ($("#dock") || {}).offsetHeight || 44, top = 66, bot = VH - dock - 14, gap = VH < 720 ? 10 : 16, avail = bot - top;
    stacks.forEach((its) => {
      const hs = its.map((it) => it.el.offsetHeight), sum = hs.reduce((a, b) => a + b, 0) || 1, k = clamp((avail - gap * (its.length - 1)) / sum, 0.72, 1), total = sum * k + gap * (its.length - 1);
      let y = Math.max(top, (top + bot - total) / 2);
      its.forEach((it, i) => { const h = hs[i] * k; it.k = k; it.pt[1] = (y + h / 2 - VH / 2) / VH; y += h + gap; });
    });
    singles.forEach((it) => { const h = it.el.offsetHeight; if (h > 0) it.k = clamp(2 * Math.min(VH / 2 - top, bot - VH / 2) / h, 0.72, 1); });
    if (B.measureC) B.measureC();
  };
  B.stack(); NK.onMode(() => requestAnimationFrame(B.stack)); I.onLang(() => setTimeout(B.stack, 60));
  NK.onResize((w, h, modeChanged) => { if (modeChanged) B.ATs.forEach((a) => a.layout()); else B.relayout(140); setTimeout(B.stack, 160); });
  NK.onQuality(() => B.relayout(0));
  I.onLang(() => B.relayout(0));
  NK.scroller({ spacer: $("#spacer"), height: (S) => S.vh * (plan.sum + 1) });
  const camAt = (S) => {
    const L = plan.legs, C = plan.cum, u = clamp(S.p) * plan.sum;
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (u <= C[i] + l[2] || i === L.length - 1) { const f = clamp((u - C[i]) / l[2]), s = lerp(f, f * f * (3 - 2 * f), 0.6); return lerp(l[0], l[1], s); } }
    return 0;
  };
  /* the sections: the landing's two only name the hash; in the experience the dock names the worlds (and the way back to the selector) and flies there */
  const W5 = [["hub", "sys.head", "system"], ["about", "nav.about", "about"], ["work", "nav.work", "work"], ["skills", "nav.skills", "skills"], ["hello", "nav.contact", "contact"]];
  /* one set of world sections shared by every world plan, so the dock (built once) can always find the one you are in */
  const W5S = W5.map(([k, key, hash]) => ({ key, hash, dock: true, y: () => 0, go: () => B.travel(k), here: () => (B.fly ? B.fly.key : B.at) === k }));
  const worldSecs = (name) => W5S.concat(name === "work" ? [{ key: "nav.project", hash: "project", dock: false, y: () => B.workY(0) }] : []);
  const SECS = { land: [{ key: "nav.index", hash: "top", dock: false, y: () => 0 }, { key: "nav.index", hash: "modes", dock: false, y: () => NK.scroll.max }] };
  for (const k of Object.keys(START)) SECS[k] = worldSecs(k);
  /* change plan: the legs, the sections (and so the dock, only when it changes between the landing and the experience) and the length of the page; the caller puts the scroll where it wants it */
  B.setPlan = (name) => { const was = plan.name; plan = PLANS[name]; B.plan = name; B.at = name === "land" ? null : name; NK.sections = SECS[name]; if ((was === "land") !== (name === "land")) NK.dock.rebuild(); NK.scroll.remeasure(); };
  B.workY = (k) => (k < 0 ? 0 : NK.scroll.vh * (PLANS.work.cum[2 + 2 * k] + 0.225));
  NK.sections = SECS[plan.name];
  NK.dock();

  /* ───────── trips: the worlds stand in one space (see "one space" below); a trip is the camera travelling to where it looks at the world, and back.
     The camera follows its target on a soft spring: it answers at once, never jolts and settles slowly; a new destination (the dock, or Escape to turn back)
     is taken from wherever it is, at the speed it has. The scroll is locked meanwhile. Nothing else happens: the objects are where they are, and grow as you come near ───────── */
  const q5 = (e) => e * e * e * (e * (e * 6 - 15) + 10);
  let glide = null, lastKey = 0, lastPtr = 0;
  addEventListener("keydown", () => { lastKey = performance.now(); }, true);
  addEventListener("pointerdown", () => { lastPtr = performance.now(); }, true);
  /* arriving says where you are (and, after a trip made from the keyboard, the focus goes to the world's heading) */
  const live = document.createElement("p"); live.className = "sr"; live.setAttribute("aria-live", "polite"); live.setAttribute("role", "status"); live.dataset.live = ""; document.body.appendChild(live);
  const HEAD = { hub: "sys.head", about: "nav.about", work: "nav.work", skills: "nav.skills", hello: "nav.contact" };
  const arrived = (key, kb) => {
    live.textContent = I.t(HEAD[key] || "sys.head");
    if (kb) { const h = $('[data-head="' + key + '"]', world); if (h) { try { h.focus({ preventScroll: true }); } catch (e) {} } }
  };
  /* per axis: how stiff the camera's spring is, and how far behind its target the target lags (sideways a little quicker than in depth) */
  const AX = [["x", 7.5, 0.12], ["y", 7.5, 0.12], ["z", 6.5, 0.15]];
  const v3 = (o) => ({ x: o.x, y: o.y, z: o.z }), len3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  B.travel = (key, instant) => {
    if (!PLANS[key] || key === "land" || NK.stage.name !== "exp") return;
    glide = null;
    const f = B.fly;
    if (f) {   /* in the middle of a trip: go there instead, from here, at the speed it has (the world you were heading to is now the one you leave) */
      if (f.end || key === f.key) return;
      const old = f.key; f.from = key === f.from || f.k > 0.5 ? old : f.from; f.key = key; f.dst = B.view(key); f.g = v3(f.p); f.d0 = Math.max(1, len3(f.dst, f.p)); f.k = f.e = 0;
      f.src = objNow(f.from); f.kb = lastKey > lastPtr; return;
    }
    if (key === B.at) { if (!instant && key !== "hub") B.glideTo(0); return; }
    if (instant || reduced) { B.camOv = null; B.setPlan(key); NK.goto(0, true); arrived(key, false); return; }
    const p = v3(B.cam3), dst = B.view(key);
    B.fly = { key, from: B.at || "hub", p, v: { x: 0, y: 0, z: 0 }, g: v3(p), dst, d0: Math.max(1, len3(dst, p)), k: 0, e: 0, end: 0, t0: performance.now(), kb: lastKey > lastPtr, src: objNow(B.at) };
    B.camOv = p.z; html.classList.add("stage-lock"); B.sysHov = null; html.style.cursor = "";
  };
  const stepFly = (t, dt) => {
    const f = B.fly;
    if (f.end) { if (++f.end > 2) { B.camOv = null; B.fly = null; } return; }   /* the scroll has taken over: give it a frame before letting go of the camera */
    /* its own clock (the frames' time, not clamped like the rest): a slow frame does not slow the trip down, it only shows fewer steps of it */
    const span = f.tl ? Math.min(0.12, Math.max(0.001, t - f.tl)) : Math.min(dt || 0.016, 0.05); f.tl = t;
    const n = Math.max(2, Math.ceil(span / 0.006)), h = span / n;
    for (let i = 0; i < n; i++) for (const [a, w, tau] of AX) {
      f.g[a] += (f.dst[a] - f.g[a]) * (1 - Math.exp(-h / tau));
      f.v[a] += (w * w * (f.g[a] - f.p[a]) - 2 * w * f.v[a]) * h; f.p[a] += f.v[a] * h;
    }
    const d = len3(f.dst, f.p); f.k = f.e = clamp(1 - d / f.d0);
    B.cam3.x = f.p.x; B.cam3.y = f.p.y; B.cam3.z = f.p.z; B.camOv = f.p.z;
    if (d < Math.max(0.5, 0.0015 * f.d0) && Math.hypot(f.v.x, f.v.y, f.v.z) < Math.max(3, 0.02 * f.d0)) {
      B.cam3.x = f.dst.x; B.cam3.y = f.dst.y; B.cam3.z = f.dst.z; B.camOv = f.dst.z; f.k = f.e = 1;
      html.classList.remove("stage-lock"); B.setPlan(f.key); NK.goto(0, true); f.end = 1; arrived(f.key, f.kb);
    }
  };
  /* inside a world: a glide of the scroll (a project chosen in the work, the dock on the world you are in); any hand on the scroll takes over */
  /* the glide is eased in camera depth, not in scroll: the scroll is then put where that depth is, so the camera never pauses at the projects it passes */
  const yOfCam = (c) => {
    const L = plan.legs, C = plan.cum, S = NK.scroll;
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (l[0] === l[1] || (c - l[0]) * (c - l[1]) > 0) continue;
      const s = (c - l[0]) / (l[1] - l[0]); let lo = 0, hi = 1; for (let j = 0; j < 22; j++) { const f = (lo + hi) / 2, v = lerp(f, f * f * (3 - 2 * f), 0.6); if (v < s) lo = f; else hi = f; }
      return ((C[i] + ((lo + hi) / 2) * l[2]) / plan.sum) * S.max; }
    return null;
  };
  B.glideTo = (y) => { const S = NK.scroll, b = clamp(y, 0, S.max), ca = camAt(S), cb = camAt({ p: S.max ? b / S.max : 0 }), d = Math.abs(cb - ca);
    glide = { a: S.y, b, ca, cb, cam: d > 1, t0: performance.now(), dur: reduced ? 1 : d > 1 ? clamp(900 + d * 0.32, 1100, 2200) : clamp(700 + Math.abs(b - S.y) * 0.3, 800, 1800) }; };
  const stepGlide = (now) => { const e = clamp((now - glide.t0) / glide.dur), q = q5(e); let y = lerp(glide.a, glide.b, q);
    if (glide.cam && e < 1) { const v = yOfCam(lerp(glide.ca, glide.cb, q)); if (v !== null) y = v; }
    NK.goto(y, true); if (e >= 1) glide = null; };
  addEventListener("wheel", () => { glide = null; }, { passive: true }); addEventListener("touchstart", () => { glide = null; }, { passive: true });
  addEventListener("keydown", (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key === " ") glide = null; });

  /* ───────── sky: ASCII stars streaming toward the camera, and the red heat the pointer leaves ───────── */
  let g = $("#sky").getContext("2d");   /* (where the sky is drawn: its canvas, or for a moment a layer of it: onLayer) */
  const sky = $("#sky"), HC = 4, HR = 8, L_ = 13000, SP = 6.06;
  const TRC = 9, TRR = 4; B.trail = { rx: TRC * HC, ry: TRR * HR };   /* the pointer's trail: its brush, in cells (round 21, NK: "un poco más pequeño"; was 14 × 7) */
  let VW = 0, VH = 0, CH = 0, dpr = 1, hcols = 0, hrows = 0, heat = new Float32Array(1), N = 0, stars = [];
  const FW = [], FR = []; for (let a = 0; a <= 12; a++) { FW.push("rgba(255,255,255," + (a / 12).toFixed(2) + ")"); FR.push("rgba(255,26,26," + (a / 12).toFixed(2) + ")"); }
  const FST = FW.concat(FR);   /* the stars' 26 inks (white then red, 13 strengths each), for their atlas */
  const sizeSky = () => {
    VW = NK.VW; VH = NK.VH; CH = NK.CH; dpr = Q.dpr;
    sky.width = Math.round(VW * dpr); sky.height = Math.round(CH * dpr); sky.style.width = VW + "px"; sky.style.height = CH + "px";
    hcols = Math.ceil(VW / HC); hrows = Math.ceil(CH / HR); heat = new Float32Array(hcols * hrows);
    N = Q.stars; stars = []; for (let i = 0; i < N; i++) stars.push({ u: hash(i, 1, 2) * 2 - 1, v: hash(i, 2, 2) * 2 - 1, z0: -hash(i, 3, 2) * L_, b: hash(i, 4, 2), hot: hash(i, 5, 2) > 0.955 });
  };
  NK.onResize(sizeSky); NK.onQuality(sizeSky); sizeSky();
  /* the selector on a fast screen: all of it took 8 ms a frame, more than a frame has at 120 Hz or more, so frames were missed. There its slow, heavy parts keep their
     last picture on a layer and are drawn again every other frame, by turns: the portal and the planet on one, the names and the stars on the next. Everything else
     (the beam, the points, the pointer) goes on every frame */
  const SPL = { on: false, a: true, b: true, wdt: 0 }, LAY = { stars: null, words: null };
  const onLayer = (k, redraw, draw) => {
    let l = LAY[k]; if (!l) { const c = document.createElement("canvas"); l = LAY[k] = { c, x: c.getContext("2d") }; }
    if (l.c.width !== sky.width || l.c.height !== sky.height) { l.c.width = sky.width; l.c.height = sky.height; redraw = true; }
    if (redraw) { const s = g; g = l.x; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, l.c.width, l.c.height); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = "center"; g.textBaseline = "middle"; try { draw(); } finally { g = s; } }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(l.c, 0, 0); g.restore();
  };

  /* ───────── the constellation of skills (world coordinates around its own centre); one layout for wide screens, one for tall ones ───────── */
  const CW = { hx: 390, hy: 250, hoff: 60, hz: 160, sr: 125, sv: 85, skx: 1.25, sky: 0.9, skz: 1.2, ex: 270, ey: 175, ez: -720, ey0: -40, cx: 0.13, cy: 0 };
  const CT = { hx: 150, hy: 215, hoff: 34, hz: 130, sr: 48, sv: 44, skx: 1.2, sky: 1, skz: 1.2, ex: 150, ey: 150, ez: -720, ey0: -30, cx: 0, cy: -0.045 };
  const html = document.documentElement, CDZ = 0.32;
  let nodes = [], edges = [], CZ = B.Z.const, C = CW, selCat = -1, selNode = null, hoverCat = -1, hoverNode = null, chipNode = null;
  const V = { zoom: 1, cx: 0, cy: 0, cz: 0, yaw: 0, pit: 0, spin: 0, turn: 1, fit: 1, fk: "", fr: 1 }; B.constV = V;   /* the view: focus zoom, the point it turns around, and what the pointer has dragged */
  const LK = { x0: 0, y0: 0, x1: 0, y1: 0, a: 0, cat: -2 }, LGR = { r: null, cat: -2, n: 0 };   /* the lock: the frame round the lit group, and where its entry sits in the legend */
  B.lock = LK;
  const RET = { lw: 0.6, a: 0.45, L: 6 }; B.reticle = RET;   /* the focus corners (subtle) */
  const lg = $$("[data-lg] button"), pick = $("[data-pick]");
  const buildConst = () => {
    C = NK.tall ? CT : CW; nodes = []; edges = [];
    const core = { label: "enric", x: 0, y: 0, z: 0, kind: "core", cat: -1, la: 0, use: [] }; nodes.push(core);
    /* round 19: the categories stand on a slow spiral round the vertical axis, each at its own height, so as the cloud turns no two names ever meet; the skills of a
       category sit on a small sphere round it and only show when it is chosen */
    const cats = sk.worked.map(([key, list], k) => ({ key, list, k, exp: false })).concat([{ key: "skills.exploring", list: sk.exploring, k: 6, exp: true }]), NC = cats.length;
    const hubs = cats.map(({ key, list, k, exp }, q) => {
      const v = NC > 1 ? q / (NC - 1) : 0.5, y = (v * 2 - 1) * C.hy * (NK.tall ? 1 : 1.2), a = q * 2.39996 + 0.4, rr = C.hx * (0.62 + 0.16 * Math.sin(q * 1.3 + 0.5));
      const hub = { label: I.t(key).toLowerCase(), x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, kind: "hub", cat: k, key, exp, la: 0, use: [], cnt: list.length, tl: 0.5 + 0.7 * hash(k, 5, 47) * (k % 2 ? 1 : -1) }; nodes.push(hub); edges.push([core, hub, exp ? 2 : 0]);
      list.forEach((s, j) => { const yy = 1 - ((j + 0.5) / list.length) * 2, r2 = Math.sqrt(1 - yy * yy), ph = j * 2.39996 + k * 1.3, r = C.sr * 0.8 + hash(k, j, 43) * C.sv * 0.6;
        const n = { label: s, x: hub.x + Math.cos(ph) * r2 * r * C.skx, y: hub.y + yy * r * C.sky, z: hub.z + Math.sin(ph) * r2 * r * C.skz, kind: "skill", cat: k, exp, hub, j, la: 0, vis: 0, use: D.projects.filter((p) => p.stack.some((q) => q.toLowerCase() === s.toLowerCase())).map((p) => p.name) }; nodes.push(n); edges.push([hub, n, exp ? 2 : 0]); });
      return hub;
    });
    hubs.forEach((h, i) => { if (i) edges.push([hubs[i - 1], h, 1]); });   /* the spiral itself, faint */
    selNode = null; hoverNode = null; chipNode = null; pickCat = -2;
  };
  let pickCat = -2;
  buildConst(); NK.onMode(buildConst); B.nodes = () => nodes;
  /* on a phone the constellation lives between the title and the legend: its centre and size follow that free band */
  const scapIt = items.find((it) => it.el.classList.contains("it--scap")), fitC = { on: false, cy: 0, fy: 1, fx: 1, a: 0, b: 0 };
  B.measureC = () => {
    fitC.on = false; if (!NK.tall || !scapIt) return;
    const el = scapIt.el, tp = $(".scap__top", el), bt = $(".scap__bot", el); if (!tp || !bt) return;
    const a = 64 + tp.offsetHeight + 12, b = 64 + el.offsetHeight - bt.offsetHeight - 12; if (b - a < 90) return;
    fitC.on = true; fitC.a = a; fitC.b = b; fitC.cy = (a + b) / 2; fitC.fx = fitC.fy = Math.min(clamp((b - a) / 470, 0.5, 1.2), clamp(NK.VW / 390, 0.8, 1.15));
  };
  B.measureC();

  /* the name tag that follows a point, and the chips of the lit group in the legend */
  const tip = document.createElement("div"); tip.className = "sktip"; tip.setAttribute("aria-hidden", "true"); document.body.appendChild(tip);
  let tipNode = null, tipW = 0, tipH = 0;
  const tipHTML = (n) => "<b>" + NK.esc(n.label) + "</b><span>" + NK.esc(n.exp ? I.t("skills.exploring") : I.t(sk.worked[n.cat][0]) + " · " + I.t("skills.worked")) + "</span>" + (n.use.length ? '<span class="sktip__u">' + NK.esc(I.t("skills.usedIn")) + " " + NK.esc(n.use.join(" · ")) + "</span>" : "");
  const renderPick = (cat) => {
    const key = cat + (cat >= 0 && selCat === cat ? "s" : ""); if (!pick || key === pickCat) return; pickCat = key;
    pick.innerHTML = cat < 0 ? "" : nodes.map((n, i) => (n.kind === "skill" && n.cat === cat ? '<button type="button" class="chip" data-n="' + i + '">' + NK.esc(n.label) + "</button>" : "")).join("") + (selCat === cat ? '<button type="button" class="chip chip--x" data-clear>&times; ' + NK.esc(I.t("ring.close")) + "</button>" : "");
  };
  I.onLang(() => { for (const n of nodes) if (n.key) n.label = I.t(n.key).toLowerCase(); tipNode = null; pickCat = -2; });
  const focusCat = (k) => { selNode = null; selCat = selCat === k ? -1 : k; };
  const focusNode = (n) => { if (selNode === n || (n.kind === "hub" && selCat === n.cat)) { selNode = null; selCat = -1; } else { selNode = n.kind === "skill" ? n : null; selCat = n.cat; } };
  /* a group lit from the legend stays lit for a moment after the pointer leaves, so the pointer can go down to its chips */
  let hoverT = 0; const hoverSet = (k) => { clearTimeout(hoverT); hoverCat = k; }, hoverLeave = () => { clearTimeout(hoverT); hoverT = setTimeout(() => { hoverCat = -1; }, 450); };
  lg.forEach((b) => {
    b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") hoverSet(+b.dataset.k); }); b.addEventListener("pointerleave", hoverLeave);
    b.addEventListener("focus", () => { if (b.matches(":focus-visible")) hoverSet(+b.dataset.k); }); b.addEventListener("blur", hoverLeave);
    b.addEventListener("click", () => focusCat(+b.dataset.k));
  });
  if (pick) {
    pick.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-n]"); if (b && e.pointerType !== "touch") chipNode = nodes[+b.dataset.n] || null; });
    pick.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") clearTimeout(hoverT); }); pick.addEventListener("pointerleave", () => { chipNode = null; hoverLeave(); });
    pick.addEventListener("click", (e) => { if (e.target.closest("[data-clear]")) { selCat = -1; selNode = null; return; } const b = e.target.closest("[data-n]"); if (b && nodes[+b.dataset.n]) focusNode(nodes[+b.dataset.n]); });
  }
  /* a click or tap on a point lights and focuses its group, a click on the empty sky lets go; a mouse can also drag the cloud round */
  const own = (el) => !(el instanceof Element) || el.closest("a,button,.dock,.hud-top,.pdl,.skills__lg,.skills__pick,.sktip");
  const pickAt = (x, y, r) => { let best = null, bd = r; for (const n of nodes) { if (n.kind === "core" || n.a < 0.3) continue; const d = Math.hypot(n.sx - x, n.sy - y); if (d < bd) { bd = d; best = n; } } return best; };
  const drag = { on: false, x: 0, y: 0, moved: false, mouse: false };
  addEventListener("pointerdown", (e) => { if (B.constK < 0.5 || e.button || own(e.target)) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = false; drag.mouse = e.pointerType === "mouse"; }, { passive: true });
  addEventListener("pointermove", (e) => { if (!drag.on || !drag.mouse) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true; V.yaw += dx * 0.006; V.pit = clamp(V.pit + dy * 0.004, -0.45, 0.45); drag.x = e.clientX; drag.y = e.clientY; html.classList.add("sk-drag"); }, { passive: true });
  addEventListener("pointerup", (e) => {
    if (!drag.on) return; drag.on = false; html.classList.remove("sk-drag"); if (drag.moved) return;
    const n = pickAt(e.clientX, e.clientY, e.pointerType === "touch" ? 46 : 32); if (n) focusNode(n); else if (selCat >= 0) { selCat = -1; selNode = null; }
  }, { passive: true });
  addEventListener("pointercancel", () => { drag.on = false; html.classList.remove("sk-drag"); });
  /* Escape, in the experience: lets go of a focused group, or of a project, or else flies back out to the selector of worlds */
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || NK.stage.name !== "exp") return;
    if (B.fly) { if (!B.fly.end) B.travel(B.fly.from); return; }   /* in the middle of a trip: turn back */
    if (selCat >= 0 && B.constK > 0.3) { selCat = -1; selNode = null; return; }
    if (B.at === "work" && B.ringCur >= 0 && B.workGo) { B.workGo(-1); return; }
    if (B.at && B.at !== "hub") B.travel("hub");
  });

  const hubOf = (k) => nodes.find((n) => n.kind === "hub" && n.cat === k);
  /* o: where the constellation stands this frame (seen from the camera): ax, ay its centre on the screen, base its depth, cam the camera of its world, al how present it is,
     lit (pointed at on the selector), rs its size against its size in its world, r its half width on the screen. k: how much it is the live one (its world) */
  /* round 40 (the skills in 3D): a moon of a group, on its leaning orbit round the sphere: [x, y, how near (-1..1)] */
  const moonAt = (h, j, t) => { const a = (j / h.cnt) * 6.2832 + (reduced ? 0 : t * 0.42) + h.cat, c = Math.cos(a) * h.rad * 1.55, d = Math.sin(a), e = d * h.rad * 0.5, ct = Math.cos(h.tl * 0.5), st = Math.sin(h.tl * 0.5); return [h.sx + c * ct - e * st, h.sy + c * st + e * ct, d]; };
  const cell = (A, v, hot, x, y) => { if (gbM + 8 >= GBN) glFlush(true); GB[gbM++] = x - A.cw / 2; GB[gbM++] = y - A.ch / 2; GB[gbM++] = 0; GB[gbM++] = -1; gl(A, v, hot, x, y); };   /* a solid cell: black behind its character */
  /* a sphere of dense characters, solid, lit from the upper left like the ring of the selector: banded ground that turns; red with its group lit. What is still being explored is an
     unfinished one: only pieces of its shell */
  const orb = (A, x, y, r, al, seed, spin, hot, part, core) => {
    const cw = A.cw, ch = A.ch, c0 = Math.ceil((x - r) / cw - 0.5), c1 = Math.floor((x + r) / cw - 0.5), r0 = Math.ceil((y - r) / ch - 0.5), r1 = Math.floor((y + r) / ch - 0.5);
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const px = (i + 0.5) * cw, py = (j + 0.5) * ch, nx = (px - x) / r, ny = (py - y) / r, q = nx * nx + ny * ny; if (q > 1 || px < 0 || py < 0 || px > VW || py > VH) continue;
      const nz = Math.sqrt(1 - q), lon = (Math.atan2(nx, nz) + spin) / 6.2832, gr = vnP(lon * 10 + 40, ny * 3 + 9, seed, 10), lam = Math.max(0, -0.55 * nx - 0.68 * ny + 0.48 * nz), rim = Math.pow(1 - nz, 3) * 0.3;
      if (part && gr < 0.5 && q < 0.86) { cell(A, 0, 0, px, py); continue; }
      const v = core ? 0.45 + 0.55 * nz * (0.8 + 0.2 * gr) : 0.2 + 0.95 * Math.pow(lam, 0.85) * (0.6 + 0.4 * smooth(0.3, 0.62, gr)) + rim;
      cell(A, clamp(v) * al, hot || (core && gr > 0.35), px, py);
    } };
  const drawConst = (t, k, dt, o) => {
    const base = o.base; B.cDraws = 0; if (o.al < 0.01 || base < -9800 || base > 560) { B.constPic.names = 0; return; }
    B.cDraws = 1; const mini = o.rs < 0.8, kS = smooth(0.5, 0.85, o.rs);
    const tall = NK.tall, sm = NK.short && VW < 760, small = tall || sm, fsm = sm ? Math.min(clamp((VW - 200) / 640, 0.55, 1), clamp((VH - 110) / 470, 0.5, 1)) : 1, ft = tall && fitC.on, m = NK.mouse;
    /* on a wide screen the cloud grows with the screen; on a phone it follows the free band */
    const zx = small ? 1 : clamp(VW / 1600, 0.7, 1.25), zy = small ? 1 : Math.min(zx, clamp((VH - 150) / 660, 0.7, 1.25));
    /* focus: the view eases to the chosen group (zoom, and the point the cloud turns around) */
    const foc = selCat >= 0, hubF = foc ? hubOf(selCat) : null, ek = 1 - Math.pow(0.9, Math.min(dt || 0.016, 0.05) * 60);
    V.zoom += ((foc ? (tall ? 1.3 : sm ? 1.2 : 1.42) : 1) - V.zoom) * ek; V.cx += ((hubF ? hubF.x : 0) - V.cx) * ek; V.cy += ((hubF ? hubF.y : 0) - V.cy) * ek; V.cz += ((hubF ? hubF.z : 0) - V.cz) * ek;
    /* round 19: it turns while nothing is chosen, and stands still once a category is (its skills show then) */
    V.turn += ((foc || reduced ? 0 : 1) - V.turn) * ek; V.spin += Math.min(dt || 0.016, 0.05) * 0.06 * V.turn;
    const yaw = V.spin + ZP * 0.0003 + (o.cam - ZP) * 0.00008 + V.yaw + (tall ? 0 : m.nx * 0.3), cyw = Math.cos(yaw), syw = Math.sin(yaw), pit = -0.08 + V.pit + (tall ? 0 : m.ny * 0.04), cp = Math.cos(pit), sp = Math.sin(pit), ox = o.ax;   /* (round 19: seen nearly level, so the categories' heights keep their names apart) */
    B.constYaw = yaw;
    let near = null, nd = 30; const le = 0.17 * VW + 150 + (NK.short ? 26 : 0), lsm = 0.04 * VW + Math.min(280, 0.34 * VW) + 10;   /* where the legend ends: wide screens / a phone on its side */
    /* it never leaves the screen: the room it has (right of the legend, clear of the bars; a phone: its free band), and the scale at which every name it shows fits there,
       over a whole turn while it turns (so it does not breathe), for the view it stands in once a category is chosen */
    {
      const rL = small ? (ft ? 8 : sm ? lsm + 46 : 8) : le + 90, rR = VW - 14, rT = ft ? fitC.a + 22 : sm ? 90 : 96, rB = ft ? fitC.b - 22 : sm ? VH - 96 : VH - 100, fsN = small ? (tall ? 13.5 : 12) : 15;   /* (inside where it fades out near the legend and the bars) */
      const fx0 = (ft ? fitC.fx : fsm) * zx * V.zoom, fy0 = (ft ? fitC.fy : fsm) * zy * V.zoom;
      const ext = (ys, pt, list) => { let xr = 1, xl = 1, yt = 1, yb = 1, sH = 9, sV = 9; const c2 = Math.cos(pt), s2 = Math.sin(pt), R = rR - ox, L = ox - rL, T = cyy - rT, Bm = rB - cyy;
        for (const y0 of ys) { const c1 = Math.cos(y0), s1 = Math.sin(y0); for (const n of list) { const dx = n.x - V.cx, dy = n.y - V.cy, dz = n.z - V.cz, x1 = dx * c1 + dz * s1, z1 = -dx * s1 + dz * c1, y2 = dy * c2 - z1 * s2, zc = dy * s2 + z1 * c2 + base;
          if (zc > 480) continue; const sc = P / (P - (base + (zc - base) * CDZ)), X = x1 * sc * fx0, Y = y2 * sc * fy0, w = n.label.length * fsN * 0.62 * Math.min(1.25, sc) + (n.kind === "hub" ? (small ? 36 : 70) : 24);   /* (round 40: with the room its sphere and orbit take) */
          /* (round 29: on a phone a name stands on the inner side of its point, as it is drawn: the right half's to its left, the left half's to its right; it was counted always to the right, which held the cloud at half its room) */
          if (tall) {   /* exactly: the scale at which this point and its name (on the point's inner side, a fixed width) still fit; a point near the middle limits nothing by its position */
            const inR = X > VW * 0.02, wr = inR ? 12 : w, wl = inR ? w : 12;
            if (X > 0.5) sH = Math.min(sH, (R - wr) / X); else if (X < -0.5) sH = Math.min(sH, (L - wl) / -X);
            if (Y > 0.5) sV = Math.min(sV, (Bm - fsN) / Y); else if (Y < -0.5) sV = Math.min(sV, (T - fsN) / -Y);
          } else { xr = Math.max(xr, X + w); xl = Math.max(xl, -X + 10); yt = Math.max(yt, -Y + fsN); yb = Math.max(yb, Y + fsN); } } }
        const fh = tall ? Math.min(2.6, sH) : Math.min(1.2, R / xr, L / xl); extH = Math.min(extH, fh);
        return Math.min(fh, tall ? sV : Math.min(T / yt, Bm / yb)); };   /* (round 29: on a phone, names stand on the inner side of their points, as they are drawn; counted always to the right, as on a wide screen, they held the cloud at half its room) */
      let extH = 9;
      const cyy = ft ? lerp(o.ay, fitC.cy, smooth(0.5, 1, k)) : o.ay; let tgt;   /* (round 29: on a phone, once there, it stands in the middle of its band: it stood 50 px low, and the bottom held it small) */
      if (!foc) { const key = VW + "x" + VH + ":" + Math.round(base / 40) + ":" + fx0.toFixed(2) + ":" + nodes.length + ":" + V.pit.toFixed(2); if (key !== V.fk) { V.fk = key; const ys = []; for (let q = 0; q < 24; q++) ys.push((q / 24) * Math.PI * 2); V.fr = Math.min(ext(ys, -0.12, nodes.filter((n) => n.kind !== "skill")), ext(ys, -0.04, nodes.filter((n) => n.kind !== "skill"))); V.frH = extH; } tgt = V.fr; extH = V.frH; }
      else tgt = ext([yaw], pit, nodes.filter((n) => n.cat === selCat));
      V.fit += (Math.max(0.3, tgt) - V.fit) * (V.fit > tgt ? 0.35 : ek);
      /* (round 29: on a phone the cloud also widens on its own to the width it has, up to 2.6 times as wide as tall: it is a tall cloud, and stood in a narrow column in the middle) */
      const tgtH = tall ? Math.min(extH, tgt * 2.6) : tgt; V.fitH = V.fitH || tgtH; V.fitH += (Math.max(0.3, tgtH) - V.fitH) * (V.fitH > tgtH ? 0.35 : ek);
    }
    const fx = (ft ? fitC.fx : fsm) * zx * V.zoom * (tall ? V.fitH || V.fit : V.fit), fy = (ft ? fitC.fy : fsm) * zy * V.zoom * V.fit, cyy = ft ? lerp(o.ay, fitC.cy, smooth(0.5, 1, k)) : o.ay;
    for (const n of nodes) {
      const dx = n.x - V.cx, dy = n.y - V.cy, dz = n.z - V.cz, x1 = dx * cyw + dz * syw, z1 = -dx * syw + dz * cyw, y2 = dy * cp - z1 * sp, z2 = dy * sp + z1 * cp, zc = z2 + base;
      n.zc = zc; if (zc > 560) { n.sx = 1e5; n.a = 0; continue; }
      const sc = P / (P - (base + z2 * CDZ)); n.sc = sc; n.rad = (n.kind === "hub" ? (small ? 19 : 36) * (0.84 + 0.04 * n.cnt) : n.kind === "core" ? (small ? 13 : 22) : small ? 7 : 12) * clamp(sc * (small ? 1 : zx), 0.6, 1.5) * (foc ? 1.12 : 1) * Math.min(1, o.rs); n.sx = ox + x1 * sc * fx; n.sy = cyy + y2 * sc * fy;   /* (round 19: a gentler perspective, so the categories' heights stay in order) */
      n.a = smooth(-9800, -7000, zc) * (1 - smooth(260, 540, zc)) * o.al * (k > 0.5 || !o.lit ? 1 : 1.15) * (k > 0.5 ? 1 : 0.88) * smooth(-6, 56, n.sx) * smooth(VW + 6, VW - 56, n.sx);
      let mk = 1;   /* in its world, where its legend and the bars are, it keeps clear (the selector has no legend) */
      if (!small) mk = smooth(le - 10, le + 90, n.sx) * smooth(40, 96, n.sy) * smooth(VH, VH - 100, n.sy);   /* nothing under the legend, the bar or the dock */
      else if (ft) mk = smooth(fitC.a - 6, fitC.a + 22, n.sy) * smooth(fitC.b + 6, fitC.b - 22, n.sy);   /* a phone: only inside the free band */
      else if (sm) mk = smooth(lsm - 14, lsm + 46, n.sx) * smooth(44, 90, n.sy) * smooth(VH - 36, VH - 96, n.sy);   /* a phone on its side: right of the legend, clear of the bar and the dock */
      n.a *= lerp(1, mk, k);
      if (n.kind === "skill") { n.vis += ((selCat === n.cat ? 1 : 0) - n.vis) * ek; n.a *= n.vis; }   /* a category's skills show only once it is chosen */
      if (!tall && !drag.moved && k > 0.5) { const d = Math.hypot(n.sx - m.x, n.sy - m.y); if (d < nd && n.a > 0.3 && n.kind !== "core") { nd = d; near = n; } }
    }
    /* round 40: at rest the skills of a group are the moons that circle its sphere; chosen, each moon flies out to its place, and back */
    for (const n of nodes) if (n.kind === "skill" && n.vis > 0.001 && n.vis < 0.995 && n.zc <= 560) { const q = moonAt(n.hub, n.j, t), e = 1 - Math.pow(1 - n.vis, 3); n.sx = lerp(q[0], n.sx, e); n.sy = lerp(q[1], n.sy, e); }
    for (const n of nodes) if (n.kind === "skill" && n.vis > 0.001 && n.zc <= 560) { const h = n.hub, dx = n.sx - h.sx, dy = n.sy - h.sy, d = Math.hypot(dx, dy) || 1, m0 = (h.rad * 1.3 + n.rad) * n.vis; if (d < m0) { n.sx = h.sx + (dx / d) * m0; n.sy = h.sy + (dy / d) * m0; } }   /* (never lost in front of its sphere or behind it) */
    hoverNode = chipNode || near;
    const auto = small && selCat < 0 && k > 0.5 ? Math.floor(t / 2.6) % 7 : -1;
    const hc = k < 0.3 ? -1 : selCat >= 0 ? selCat : hoverNode ? hoverNode.cat : hoverCat >= 0 ? hoverCat : auto;
    lg.forEach((b) => { const k = +b.dataset.k, p = String(k === selCat); b.classList.toggle("on", k === hc); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); }); renderPick(hc);
    if (pick) for (const c of pick.children) c.classList.toggle("on", nodes[+c.dataset.n] === (selNode || hoverNode));
    html.classList.toggle("sk-live", !tall && B.constK > 0.5); html.classList.toggle("sk-hover", !tall && B.constK > 0.5 && !!near && !drag.moved);
    /* the lock: a frame round the lit group with its name, and a line from its entry in the legend, so it is plain which part is pointed at */
    {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, c = 0;
      if (hc >= 0) for (const n of nodes) { if (n.cat !== hc || n.a < 0.2) continue; c++; if (n.sx < x0) x0 = n.sx; if (n.sx > x1) x1 = n.sx; if (n.sy < y0) y0 = n.sy; if (n.sy > y1) y1 = n.sy; }
      const pd = small ? 22 : 38, ke = 1 - Math.pow(0.78, Math.min(dt || 0.016, 0.05) * 60);
      if (c > 1) {
        const tx0 = Math.max(6, x0 - pd), ty0 = Math.max(62, y0 - pd * 0.75), tx1 = Math.min(VW - 6, x1 + pd * 1.7), ty1 = Math.max(ty0 + 24, Math.min(VH - 50, y1 + pd * 0.75));   /* kept inside the screen: clear of the top bar and the dock */
        if (LK.a < 0.05 || LK.cat < 0) { LK.x0 = tx0; LK.y0 = ty0; LK.x1 = tx1; LK.y1 = ty1; } else { LK.x0 += (tx0 - LK.x0) * ke; LK.y0 += (ty0 - LK.y0) * ke; LK.x1 += (tx1 - LK.x1) * ke; LK.y1 += (ty1 - LK.y1) * ke; }
        LK.cat = hc; LK.a += (1 - LK.a) * 0.18;
      } else { LK.a *= 0.8; if (LK.a < 0.02) LK.cat = -2; }
      late.push(() => {   /* (drawn over the objects: a frame and words) */
      if (LK.a > 0.03 && LK.cat >= 0) {
        const al = LK.a * k, bx0 = LK.x0, by0 = LK.y0, bx1 = LK.x1, by1 = LK.y1, L = Math.max(6, Math.min(RET.L * 1.2, (bx1 - bx0) / 4, (by1 - by0) / 4));
        g.fillStyle = "rgba(255,26,26," + (0.025 * al).toFixed(3) + ")"; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
        g.setLineDash([2, 6]); g.strokeStyle = "rgba(255,26,26," + (0.18 * al).toFixed(3) + ")"; g.strokeRect(bx0, by0, bx1 - bx0, by1 - by0); g.setLineDash([]);
        g.strokeStyle = "rgba(255,26,26," + (RET.a * al).toFixed(3) + ")"; g.lineWidth = RET.lw; g.beginPath();
        g.moveTo(bx0, by0 + L); g.lineTo(bx0, by0); g.lineTo(bx0 + L, by0); g.moveTo(bx1 - L, by0); g.lineTo(bx1, by0); g.lineTo(bx1, by0 + L);
        g.moveTo(bx1, by1 - L); g.lineTo(bx1, by1); g.lineTo(bx1 - L, by1); g.moveTo(bx0 + L, by1); g.lineTo(bx0, by1); g.lineTo(bx0, by1 - L); g.stroke(); g.lineWidth = 1;
        /* its name and how many skills it holds */
        const hubN = hubOf(LK.cat), cnt = LK.cat === 6 ? sk.exploring.length : sk.worked[LK.cat] ? sk.worked[LK.cat][1].length : 0, txt = (hubN ? hubN.label : "").toUpperCase() + "  " + (cnt < 10 ? "0" : "") + cnt, tfs = small ? 10 : 11;
        g.font = "700 " + tfs + 'px "Share Tech Mono", ui-monospace, monospace'; g.textAlign = "left"; g.textBaseline = "middle";
        const tw = g.measureText(txt).width + 14, th = tfs + 9, tx = clamp(bx0, 6, Math.max(6, VW - tw - 6)), ty = by0 - th - 1 < 62 ? by0 + 2 : by0 - th - 1;   /* above the frame, or just inside its corner when there is no room above */
        g.fillStyle = "rgba(255,26,26," + (0.96 * al).toFixed(3) + ")"; g.fillRect(tx, ty, tw, th); g.fillStyle = "rgba(0,0,0," + al.toFixed(3) + ")"; g.fillText(txt, tx + 7, ty + th / 2 + 0.5);
        /* the line from its entry in the legend (the row beside it, the chip below it on a phone) */
        const lgb = lg[LK.cat];
        if (lgb) {
          if (LGR.cat !== LK.cat || ++LGR.n % 24 === 0) { LGR.cat = LK.cat; LGR.r = lgb.getBoundingClientRect(); }
          const r = LGR.r;
          if (r && r.width > 0) {
            const px = tall ? r.left + r.width / 2 : r.right + 4, py = tall ? r.top - 3 : r.top + r.height / 2, ex = tall ? clamp(px, bx0 + 8, bx1 - 8) : bx0, ey = tall ? by1 : clamp(py, by0 + 6, by1 - 6);
            if (Math.hypot(ex - px, ey - py) > 14 && (tall ? ey < py - 8 : ex > px + 8)) {
              g.setLineDash([5, 5]); g.strokeStyle = "rgba(255,26,26," + (0.75 * al).toFixed(3) + ")"; g.beginPath(); g.moveTo(px, py); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
              g.fillStyle = "rgba(255,26,26," + al.toFixed(3) + ")"; g.fillRect(px - 2.5, py - 2.5, 5, 5); g.fillRect(ex - 2.5, ey - 2.5, 5, 5);
            }
          }
        }
      }
      });
    }
    g.lineWidth = 1;
    for (const [a, b, kind] of edges) {
      const al = Math.min(a.a, b.a); if (al < 0.02) continue; const hot = hc >= 0 && (a.cat === hc || b.cat === hc) && (a.cat === hc || a.kind === "core") && (b.cat === hc || b.kind === "core");
      g.setLineDash(kind ? [3, 7] : []); g.strokeStyle = hot ? "rgba(255,26,26," + (0.95 * al).toFixed(3) + ")" : "rgba(255,255,255," + ((kind === 2 ? 0.14 : kind === 1 ? 0.2 : 0.3) * al * (hc >= 0 ? (foc ? 0.35 : 0.6) : 1)).toFixed(3) + ")";
      g.lineWidth = hot ? 1.5 : 1; g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy); g.stroke();
    }
    g.lineWidth = 1;
    g.setLineDash([]); const order = nodes.filter((n) => n.a > 0.02).sort((a, b) => a.zc - b.zc), sel = selNode || hoverNode;
    if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
    const ls = small ? 1 : clamp(zx * V.zoom, 1, 1.5);
    for (const n of order) {
      const on = hc >= 0 && n.cat === hc, dim = hc >= 0 && !on && n.kind !== "core", al = n.a * (n.exp ? 0.85 : 1) * (dim ? (foc ? 0.2 : 0.5) : 1), s = clamp(n.sc * (small ? 1 : ls), 0.5, 1.7);
      n.op = al; n.on = on;
      if (n.kind === "hub" && al > 0.05) {   /* its orbit: the far half now, the near half over the sphere (below) */
        g.strokeStyle = (on ? "rgba(255,26,26," : "rgba(255,255,255,") + (al * (on ? 0.5 : 0.2)).toFixed(3) + ")"; g.lineWidth = 0.7; g.beginPath(); g.ellipse(n.sx, n.sy, n.rad * 1.55, n.rad * 0.5, n.tl * 0.5, 0, 6.2832); g.stroke(); g.lineWidth = 1; }
      if (n.kind === "core") { const r = n.rad * (1.5 + 0.12 * Math.sin(t * 2.2)); g.strokeStyle = "rgba(255,26,26," + (0.5 * al).toFixed(3) + ")"; g.beginPath(); g.arc(n.sx, n.sy, r, 0, 6.283); g.stroke(); }
      if (n === sel) { g.strokeStyle = "rgba(255,26,26," + al.toFixed(3) + ")"; g.lineWidth = 1.4; g.beginPath(); g.arc(n.sx, n.sy, n.rad + 5, 0, 6.283); g.stroke(); g.lineWidth = 1; }
    }
    {   /* the bodies, back to front, in one draw */
      const A = NK.glyphs(Q.tier >= 2 ? 6 : small ? 4.5 : 5, false, true), sT = reduced ? 0 : t; glBegin(A);
      const moons = (n, back) => { for (let j = 0; j < n.cnt; j++) { const q = moonAt(n, j, t); if (q[2] < 0 !== back) continue; const v = n.op * (0.72 + 0.28 * q[2]) * (selCat === n.cat ? 0 : 1); if (v < 0.05) continue; for (let e = -1; e <= 1; e++) cell(A, v * (e ? 0.75 : 1), n.on, q[0] + e * A.cw, q[1]); if (!small) cell(A, v * 0.6, n.on, q[0], q[1] + A.ch); } };
      for (const n of order) { if (n.op < 0.05) continue; if (n.kind === "hub") { moons(n, true); orb(A, n.sx, n.sy, n.rad, n.op, 31 + n.cat, sT * 0.35 + n.cat, n.on, n.exp); moons(n, false); }
        else orb(A, n.sx, n.sy, n.rad, n.op, 50, sT * 0.6, n.kind === "core" ? 0 : n.on, false, n.kind === "core"); }
      glFlush(); }
    /* the names: most important first (the pointed point, the hubs, the lit group, then the rest nearest first); a name that would land on another one waits */
    late.push(() => {   /* the names: written over the objects */
    const want = [], tag = (n) => (n === sel ? 0 : on_(n) ? 1 : n.kind === "hub" ? 2 : 3), on_ = (n) => hc >= 0 && n.cat === hc;   /* (round 19: the chosen category's names first, then the other categories) */
    for (const n of order) { const lit = on_(n) || n === sel; if (n.kind === "core" || (foc && n.kind === "hub" && n.cat === selCat) || (n.kind === "skill" && !lit && (small || hc >= 0 || kS < 0.02))) { n.la += (0 - n.la) * 0.3; continue; } want.push(n); }   /* (a chosen category is named on its frame) */
    want.sort((a, b) => tag(a) - tag(b) || b.zc - a.zc);
    const px_ = mini ? 3 : 5, py_ = mini ? 0 : 2, rects = [], fits = (x0, y0, w, h) => { for (const r of rects) if (x0 < r[2] + px_ && x0 + w > r[0] - px_ && y0 < r[3] + py_ && y0 + h > r[1] - py_) return false; return true; };
    g.textBaseline = "middle"; g.lineJoin = "round"; let names = 0; const shownNames = [];
    for (const n of want) {
      const lit = on_(n) || n === sel, dim = hc >= 0 && !lit && n.kind !== "core" && n.kind !== "hub", s0 = clamp(n.sc * (small ? 1 : ls), 0.9, 1.25), fs0 = (small ? (tall ? 13.5 * clamp(s0, 0.95, 1.3) : 12 * clamp(s0, 0.85, 1.3) * (ft ? clamp(fy * 1.3, 0.82, 1) : 1)) : 14 * s0)   /* (round 29: on a phone 13.5 px, whatever the band) */ * (n.kind === "hub" ? 0.94 : 1), lbl = n.kind === "hub" ? n.label.toUpperCase() : n.label;
      /* far away (on the selector) its names keep a size you can read, and step aside from each other */
      const fs = Math.round(mini ? Math.max(n.kind === "skill" ? 7 : 8, fs0 * o.rs) : fs0), s = mini ? Math.max(0.6, o.rs) : s0;
      const w = lbl.length * fs * 0.6, y0 = n.sy - fs * 0.62;
      const ofs = mini ? 9 * s : n.kind === "hub" ? n.rad * 1.55 + 7 : n.rad + 6;
      let right = mini ? n.sx > ox + o.r * 0.55 : n.sx > VW * (tall ? 0.52 : 0.86) || (!tall && n.sx + ofs + 1 + w > VW - 14), x0 = right ? n.sx - ofs - w : n.sx + ofs, ok = fits(x0, y0, w, fs * 1.24) || n === sel;
      if (ok && !mini && n !== sel) { const hit = (xa) => order.some((q) => q !== n && q.rad && (q.kind !== "skill" || q.op > 0.2) && q.op > 0.05 && xa < q.sx + q.rad && xa + w > q.sx - q.rad && y0 < q.sy + q.rad * 0.8 && y0 + fs * 1.24 > q.sy - q.rad * 0.8), x1 = right ? n.sx + ofs : n.sx - ofs - w;   /* (round 40: a name that would lie on another sphere takes the other side, if that one is free) */
        if (hit(x0) && !hit(x1) && x1 > (small ? 8 : le) && x1 + w < VW - 14 && fits(x1, y0, w, fs * 1.24)) { right = !right; x0 = x1; } }
      if (!ok) { const x1 = right ? n.sx + ofs : n.sx - ofs - w; if (fits(x1, y0, w, fs * 1.24) && (mini || (x1 > 14 && x1 + w < VW - 14))) { right = !right; x0 = x1; ok = true; } }   /* a name that does not fit on its side tries the other one */   /* small and far: a name that does not fit on its side tries the other one */
      if (ok) rects.push([x0, y0, x0 + w, y0 + fs * 1.24]); n.la += ((ok ? 1 : 0) - n.la) * 0.28;
      let a = n.la * n.a * (n.exp ? 0.85 : 1) * (dim ? 0.32 : 1) * (n.kind === "skill" ? kS : 1); if (a < 0.03) continue; names++;
      if (!mini && !dim) { if (a < 0.16) { names--; continue; } a = Math.max(a, 0.5 * Math.min(1, n.la * 1.6)); }   /* a name is either readable (far ones dim, never below a readable grey) or not there: no half-seen ghosts */
      g.font = (n.kind === "hub" || n === sel ? "700 " : "400 ") + fs + 'px "Share Tech Mono", ui-monospace, monospace'; g.textAlign = right ? "right" : "left";
      /* the name stays on screen, clear of the top bar and the dock (a point near an edge keeps its name inside) */
      const sx = mini ? n.sx : clamp(n.sx + (right ? -ofs : ofs), right ? 14 + w : 14, right ? VW - 14 : VW - 14 - w), tx = mini ? n.sx + (right ? -ofs : ofs) : sx, ty = mini ? n.sy + 0.5 : clamp(n.sy + 0.5, 72, VH - (NK.dockH || 64) - fs);
      if (!mini) shownNames.push([right ? tx - w : tx, ty - fs * 0.62, right ? tx : tx + w, ty + fs * 0.62, +a.toFixed(2), lbl]);
      g.lineWidth = fs > 10 ? 3.2 : 2.2; g.strokeStyle = "rgba(0,0,0," + Math.min(0.9, a * 0.95).toFixed(3) + ")"; g.strokeText(lbl, tx, ty); g.lineWidth = 1;
      g.fillStyle = "rgba(255,255,255," + Math.min(1, a * (n.kind === "hub" ? 1 : lit || n.kind === "core" ? 1.05 : 0.97)).toFixed(3) + ")"; g.fillText(lbl, tx, ty);
    }
    B.constPic.names = names; B.constPic.rects = shownNames;
    /* the name tag of the pointed or chosen point */
    const tn = sel && sel.kind === "skill" && B.constK > 0.4 && sel.a > 0.3 ? sel : null;
    if (tn !== tipNode) { tipNode = tn; if (tn) { tip.innerHTML = tipHTML(tn); tipW = tip.offsetWidth; tipH = tip.offsetHeight; } }
    if (tn) { const above = tn.sy - tipH - 18 > 64, X = clamp(tn.sx - tipW / 2, 8, VW - tipW - 8), Y = above ? tn.sy - tipH - 18 : Math.min(tn.sy + 18, VH - 60 - tipH); tip.style.transform = "translate(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px)"; tip.style.opacity = "1"; } else tip.style.opacity = "0";
    });
  };

  /* ───────── the selector of worlds: four structures standing in space (each at its own height and depth), floating; the pointer lights one (and stills them), a click (or its way in) flies into it.
     Each structure is the world's own object: flying into a world, it grows into the big thing of that world (and shrinks back on the way out) ───────── */
  const SYSN = { about: () => [I.t("nav.about"), 0], work: () => [I.t("nav.work"), D.projects.length], skills: () => [I.t("nav.skills"), sk.worked.reduce((a, w) => a + w[1].length, 0)], hello: () => [I.t("footer.cta"), 0] };
  const SHAPE = { about: [0.62, 1.0], hello: [1.15, 0.5], skills: [1.04, 0.72] };   /* how far the pointer reaches round a structure: [x, y] times its radius (a circle for the others) */
  const sysAt = (x, y) => { let best = null, bd = 1; for (const s of B.sys) { if (s.a < 0.5 || (s.ov || 0) > 0.5) continue; const q = Math.hypot(x - s.sx, y - s.sy) / 34; if (q < bd) { bd = q; best = s.key; } if (!best && s.lb && x >= s.lb[0] && x <= s.lb[2] && y >= s.lb[1] && y <= s.lb[3]) best = s.key; } return best; };   /* the point (30 px round it) or its name */
  addEventListener("click", (e) => { if (B.hubK < 0.5 || B.fly || own(e.target)) return; const k = sysAt(e.clientX, e.clientY); if (k) B.travel(k); });
  world.addEventListener("click", (e) => { const b = e.target.closest("[data-fly]"); if (b) B.travel(b.dataset.fly); });
  { const bw = $("[data-back-worlds]"); if (bw) bw.addEventListener("click", () => { if (B.at !== "hub" || B.fly) B.travel("hub"); }); }
  const sysBtns = $$("[data-fly]", world);
  let sysCur = false, sysFA = 0, sysFK = null;
  const rgba = (red, a) => (red ? "rgba(255,26,26," : "rgba(255,255,255,") + clamp(a).toFixed(3) + ")";
  /* about: two strands of characters turning round each other, the rungs between them. o = where and how big (r: its half width is r/2, h: its height); ph = how far it has turned;
     mark (0..1, or -1): the rung of the stop you are at in the world, in red */
  const PAIRS = [["A", "T"], ["T", "A"], ["G", "C"], ["C", "G"]];
  /* one dense character (round 18), centred at x, y: v = how bright (0..1), picks both the glyph of the long ramp and its band */
  /* (round 22, NK: "al hacer zoom en contact se me peta"): the DNA and the ring of say hello gather their characters (up to ~7000 a frame, flying into contact) and draw
     them in one GPU call at the end, off-screen ones left out; a drawImage each where there is no WebGL2 */
  const GBN = 24000 * 4; let GB = null, gbA = null, gbM = 0;
  const glFlush = (more) => { const A = gbA; if (!A) return;
    if (gbM && !NK.glyphQuads(g, A, GB, gbM, A.cw, A.ch, VW, VH)) { const w = A.gw / A.d, h = A.gh / A.d; g.fillStyle = "#000"; for (let j = 0; j < gbM; j += 4) if (GB[j + 3] < 0) g.fillRect(GB[j], GB[j + 1], A.cw, A.ch); else g.drawImage(A.c, GB[j + 2] * A.gw, GB[j + 3] * A.gh, A.gw, A.gh, GB[j] + A.cw / 2 - w / 2, GB[j + 1] + A.ch / 2 - h / 2, w, h); }
    gbM = 0; if (!more) gbA = null; };
  const glBegin = (A) => { gbA = A; gbM = 0; GB = NK.glyphBuf(GBN); };
  const gl = (A, v, hot, x, y) => { if (v < 0.04) return; const n = A.n, k = Math.min(n - 1, (v * n) | 0), row = (hot ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3);
    if (gbA === A) { if (x < -24 || x > VW + 24 || y < -24 || y > VH + 24) return; GB[gbM++] = x - A.cw / 2; GB[gbM++] = y - A.ch / 2; GB[gbM++] = k; GB[gbM++] = row; if (gbM >= GBN) glFlush(true); return; }
    const w = A.gw / A.d, h = A.gh / A.d; g.drawImage(A.c, k * A.gw, row * A.gh, A.gw, A.gh, x - w / 2, y - h / 2, w, h); };
  const drawHelix = (T, o, lit, ph, mark) => {   /* the DNA in dense characters: two tubes (shaded across, brighter where nearer) and the rungs between them, back to front */
    const h = o.h || o.r * 1.9, w = o.r * 0.5, al = o.a * (o.lum || 1) * (lit ? 1 : 0.9), fs = Q.tier >= 2 ? 8 : clamp(o.r / 30, 5, 8), A = NK.glyphs(fs), cw = A.cw, N = clamp(Math.round(h / A.ch), 24, 260), tw = 2.45 * (h / Math.max(w, 1)), mk = mark >= 0 ? Math.round(mark * (N - 1)) : -9;
    const TW = Math.max(2, Math.round(o.r * 0.045 / cw));   /* the tube's half width, in characters */
    glBegin(A);
    for (let i = 0; i < N; i++) {
      const v = i / (N - 1), y = o.y - h / 2 + v * h, an = v * tw + ph, on = Math.abs(i - mk) <= 2, ca = Math.cos(an), rung = i % 3 === 0;
      const st = [0, 1].map((k) => { const a = an + k * Math.PI; return { k, x: o.x + Math.cos(a) * w, dep: 0.5 + 0.5 * Math.sin(a) }; }).sort((p, q) => p.dep - q.dep);
      const tube = (s0) => { const hot = on || (s0.k === 1 && (i % 18) < 3); for (let t = -TW; t <= TW; t++) { const q = t / (TW + 0.5), sh = Math.sqrt(Math.max(0, 1 - q * q)); gl(A, al * (0.12 + 0.85 * s0.dep) * (0.35 + 0.65 * sh) * (0.9 + 0.1 * hash(i, t, 7)), hot, s0.x + t * cw, y); } };
      tube(st[0]);
      if (rung) { const x0 = st[0].x, x1 = st[1].x, n = Math.max(1, Math.round(Math.abs(x1 - x0) / cw)); if (n > TW * 2) for (let j = TW + 1; j < n - TW; j++) gl(A, al * (on ? 0.9 : 0.14 + 0.3 * Math.abs(ca)) * (0.85 + 0.15 * hash(i, j, 3)), on || (lit && i % 12 === 0), lerp(x0, x1, j / n), y); }
      tube(st[1]);
    }
    glFlush();
  };
  /* skills: the real constellation (its points, lines and names, turning as it turns in its world), only smaller. o.r is the half width it has on the screen;
     in its world it is the real one at its full size (r = R0), so flying in it simply grows into the live one. am: how much of it, as the live one takes over */
  const cview = (cxp, cyp) => {   /* where and how big the live constellation stands at rest (as drawConst places it, with no focus) */
    const tall = NK.tall, sm = NK.short && VW < 760, small = tall || sm, fsm = sm ? Math.min(clamp((VW - 200) / 640, 0.55, 1), clamp((VH - 110) / 470, 0.5, 1)) : 1, ft = tall && fitC.on;
    const zx = small ? 1 : clamp(VW / 1600, 0.7, 1.25), zy = small ? 1 : Math.min(zx, clamp((VH - 150) / 660, 0.7, 1.25));
    return { fx: (ft ? fitC.fx : fsm) * zx, fy: (ft ? fitC.fy : fsm) * zy, x: cxp + (sm ? 0.17 : C.cx) * VW, y: ft ? fitC.cy + (cyp - VH / 2) : cyp + C.cy * VH, ls: small ? 1 : clamp(zx, 1, 1.5), small };
  };
  let r0Key = "", r0 = 1, r0a = 0.7;   /* r0a: its half height against its half width (a wide cloud on a wide screen, a tall one on a phone) */
  const constR0 = (v) => {   /* its half width on the screen at full size (the mean over a turn, so it does not breathe) */
    const key = VW + "x" + VH + ":" + nodes.length + ":" + v.fx.toFixed(3); if (key === r0Key) return r0; r0Key = key;
    const base = CZ + ZP, cp = Math.cos(-0.18), sp = Math.sin(-0.18); let sum = 0, sy = 0;   /* (the size its world gives it: kept as it was, so the worlds keep their depths in the space) */
    for (let a = 0; a < 12; a++) { const cyw = Math.cos(a * 0.5236), syw = Math.sin(a * 0.5236); let mx = 0, my = 0; for (const n of nodes) { if (n.exp) continue; const x1 = n.x * cyw + n.z * syw, z1 = -n.x * syw + n.z * cyw, y2 = n.y * cp - z1 * sp, z2 = n.y * sp + z1 * cp, sc = P0 / (P0 - z2 - base); mx = Math.max(mx, Math.abs(x1 * sc)); my = Math.max(my, Math.abs(y2 * sc)); } sum += mx; sy += my; }
    r0 = Math.max(40, (sum / 12) * v.fx); r0a = clamp(((sy / 12) * v.fy) / r0, 0.4, 2.2); return r0;
  };
  B.constPic = { names: 0 };
  /* say hello: the wave of the contact closed into a ring, seen a little from above; each point of it is a bar of a level meter, standing out from the ring.
     The same ring is small on the selector and big round SAY HELLO in its world (the characters grow with it); the front half is brighter than the back */
  const drawAudioRing = (T, o, lit, react) => {
    const rx = o.r, ry = o.r * (o.t || 0.34), fs = Q.tier >= 2 ? 8 : clamp(o.r / 44, 5, 9), A = NK.glyphs(fs), step = A.ch * 0.9, N = clamp(Math.round((Math.PI * (rx + ry) * 1.6) / step), 90, Q.tier >= 2 ? 300 : 620), al = o.a * (o.lum || 1) * (lit ? 1 : 0.9), beat = 0.55 + 0.45 * Math.sin(T * 2.6), tk = ((T * 5) | 0) & 3, kk = 72 / N, m = NK.mouse;
    const big = clamp((o.r - 120) / 380), Lm = 1 + Math.round(11 * big);   /* how tall a bar can get: a few characters on the selector, up to twelve (dense ones) round the words */
    glBegin(A);
    for (let i = 0; i < N; i++) {
      const th = (i / N) * 6.2832 + T * 0.12, c = Math.cos(th), sn = Math.sin(th), x0 = o.x + c * rx, y0 = o.y + sn * ry;
      const near = big > 0 ? Math.exp(-Math.pow(Math.hypot(x0 - m.sx, y0 - m.sy) / 240, 2)) : 0;
      const sp = Math.pow(Math.max(0, Math.sin(i * 0.52 * kk + T * 7.3) * Math.sin(i * 0.131 * kk - T * 2.1)), 2) * beat * (0.6 + 1.1 * near + react) * (lit ? 1.4 : 1);
      const lvl = clamp(0.24 + 0.09 * Math.sin(3 * th + T * 0.9) + 0.07 * Math.sin(5 * th - T * 0.6) + 0.95 * sp), n = 1 + Math.round(lvl * (Lm - 1)), front = 0.5 + 0.5 * sn;
      for (let j = 0; j < n; j++) {
        const rr = 1 + (j * step) / rx, d = j ? (0.75 - (j / (Lm + 1)) * 0.55) * (0.6 + 0.4 * hash(i, j, tk)) : 1, a = al * d * (0.32 + 0.68 * front); if (a < 0.03) continue;
        gl(A, Math.min(1, a * (j ? 1 : 0.7 + 0.3 * lvl)), (!j && (sp > 0.28 || (lit && front > 0.8))) || (j === n - 1 && n > 2 && sp > 0.4), o.x + c * rx * rr, o.y + sn * ry * rr);
      }
    }
    glFlush();
  };
  /* ───────── the selector's scene (round 18, after NK's reference): a portal ring of characters, tilted, in the middle; a thin red beam through it and a sight at its
     centre; the edge of a planet low on the left; the worlds as red points round it. Drawn in characters on the sky, behind everything; it goes as you leave the selector ───────── */
  const PC = document.createElement("canvas"), px = PC.getContext("2d"), PL = document.createElement("canvas"), plx = PL.getContext("2d");
  const portalGeo = () => { const L = B.sysL(), pr = L.pr || [0.5, 0.27, 0.4, 0.2], rx = B.portalAt(L).rx, ry = rx * pr[2]; return { x: VW / 2, y: pr[0] * VH, rx, ry, tilt: pr[3], inc: Math.acos(pr[2]) }; };
  /* the magic circle in the portal's plane: fine rings, ticks, a hexagram and a ring of runes (the site's own words) turning slowly; seen through the same tilt as the ring */
  const RUNES = " NK · ENRIC MASELLA · FULL-STACK · GIRONA · CODE · CRAFT · ";
  const RC = document.createElement("canvas"); let runeK = "";
  const drawMagic = (x, R, RB, T, ci, tilt, ox, oy) => {   /* RB: its size at rest */
    x.save(); x.translate(ox, oy); x.rotate(tilt); x.scale(1, ci);
    const lw = 0.7, rot = T * 0.05, W1 = "rgba(255,255,255,", R1 = "rgba(255,26,26,";
    const ring = (r, a, dash) => { x.setLineDash(dash || []); x.strokeStyle = W1 + a + ")"; x.lineWidth = lw; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.stroke(); };
    ring(R * 0.8, 0.34); ring(R * 0.71, 0.26); ring(R * 0.6, 0.12, [2, 7]);   /* (round 20: all of the magic inside the rock, so the ring's footprint holds it) */
     ring(R * 0.22, 0.3); ring(R * 0.16, 0.18, [1, 4]);
    x.setLineDash([]);
    if (!reduced) for (let q = 0; q < 3; q++) { const f = (T * 0.16 + q / 3) % 1, a = Math.sin(f * Math.PI) * 0.22; x.strokeStyle = (q === 1 ? R1 : W1) + a.toFixed(3) + ")"; x.beginPath(); x.arc(0, 0, R * (0.23 + 0.5 * f), 0, Math.PI * 2); x.stroke(); }   /* ripples running out from the heart */
    /* ticks on the outer ring and between the two inner ones */
    x.beginPath(); for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2 + rot * 0.5, r0 = R * (k % 6 ? 0.575 : 0.55), r1 = R * 0.6; x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); }
    x.strokeStyle = W1 + "0.16)"; x.stroke();
    /* the hexagram, turning the other way */
    x.beginPath(); for (let t = 0; t < 2; t++) for (let k = 0; k <= 3; k++) { const a = -rot * 0.8 + t * Math.PI / 3 + (k * Math.PI * 2) / 3 - Math.PI / 2, px2 = Math.cos(a) * R * 0.7, py2 = Math.sin(a) * R * 0.7; k ? x.lineTo(px2, py2) : x.moveTo(px2, py2); }
    x.strokeStyle = W1 + "0.15)"; x.stroke();
    /* spokes from the inner circle */
    x.beginPath(); for (let k = 0; k < 12; k++) { const a = rot * 1.4 + (k * Math.PI) / 6; x.moveTo(Math.cos(a) * R * 0.23, Math.sin(a) * R * 0.23); x.lineTo(Math.cos(a) * R * (k % 3 ? 0.34 : 0.46), Math.sin(a) * R * (k % 3 ? 0.34 : 0.46)); } x.strokeStyle = R1 + "0.3)"; x.stroke();
    /* the ring of runes between the inner rings */
    const rr = RB * 0.755, n = Math.floor((Math.PI * 2 * rr) / 11), fs = Math.max(8, Math.min(12, RB * 0.03));   /* (made at its size at rest and stretched from there: in a flight the size changes every frame, and it was drawn again on each: 5 ms) */
    {   /* (drawn once into its own canvas and turned as one: ~110 rotated fillText a frame weighed on the selector, round 19) */
      const hs = Math.ceil(rr + fs * 1.5), d = Q.dpr, key = n + "|" + rr.toFixed(1) + "|" + fs.toFixed(1) + "|" + d + "|" + (!document.fonts || document.fonts.check("10px \"Share Tech Mono\""));
      if (key !== runeK) { runeK = key; RC.width = RC.height = Math.ceil(hs * 2 * d); const r = RC.getContext("2d"); r.setTransform(d, 0, 0, d, hs * d, hs * d);
        r.font = "400 " + fs.toFixed(1) + 'px "Share Tech Mono", ui-monospace, monospace'; r.textAlign = "center"; r.textBaseline = "middle";
        for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, ch = RUNES[k % RUNES.length]; if (ch === " ") continue;
          r.save(); r.translate(Math.cos(a) * rr, Math.sin(a) * rr); r.rotate(a + Math.PI / 2); r.fillStyle = ch === "·" ? R1 + "0.7)" : W1 + "0.42)"; r.fillText(ch, 0, 0); r.restore(); } }
      x.rotate(rot); x.scale(R / RB, R / RB); x.drawImage(RC, -hs, -hs, hs * 2, hs * 2);
    }
    x.restore();
  };
  /* high-density ASCII (round 18, NK: "cada carácter casi como un píxel"): a long ramp, a tiny mono font, glyphs pre-drawn once into an atlas (by brightness band and
     colour) and stamped with drawImage, so tens of thousands of characters stay cheap; cells keep the glyphs' own aspect (taller than wide) */
  /* (the dense characters come from NK.glyphs / NK.stamp, in core.js) */
  const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), e = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  const contrast = (v) => clamp(Math.pow(clamp((v - 0.5) * 1.4 + 0.5), 1.15));
  /* (round 19: tables for the per-point curves of the portal, which runs them on ~100 000 points a frame) */
  const LP = new Float32Array(257), LC = new Float32Array(1025); for (let i = 0; i <= 256; i++) LP[i] = Math.pow(i / 256, 1.35); for (let i = 0; i <= 1024; i++) LC[i] = contrast(i / 512);
  const lp = (v) => LP[(v * 256) | 0], lc = (v) => LC[v <= 0 ? 0 : v >= 2 ? 1024 : (v * 512) | 0];
  /* the portal is a real ring (round 18, NK: "tiene que ser real, no 2d, moverse, animaciones, profundidad"): a torus of rock sampled once per size into points
     (position, normal, texture, place on the ring), then every redraw turned round its own axis, leaned by the pointer and breathing, seen in perspective,
     lit from the beam, with pulses of red running round it and loose rocks orbiting (the inner ones faster). The cells behind the beam's plane go to one canvas,
     those in front to another, so the beam and the magic pass through the ring */
  const PC2 = document.createElement("canvas"), PCH = 3;   /* two canvases: one shown while the other is being drawn; a redraw takes PCH frames */
  let PG = null, pgK = "", pcLast = -1e9, oInc = null, oTilt = 0, pInc = null, pTilt = null, pcPh = 0, pcFront = PC, pcCost = 0, pcN = 0, pcTry = 0, pcOk = false;
  const portalGeom = (R, fs) => {
    const key = Math.round(R) + "x" + fs + "x" + Q.tier + (NK.tall ? "t" : ""); if (key === pgK) return PG; pgK = key;
    const A = NK.glyphs(fs), tr = R * 0.135, step = Math.min(A.cw, A.ch) * (Q.tier >= 1 ? 0.6 : 0.5);
    const NT = Math.min(Q.tier >= 1 ? 1500 : 2300, Math.ceil((Math.PI * 2 * (R + tr)) / step)), NP = Math.min(Q.tier >= 1 ? 48 : 68, Math.ceil((Math.PI * 2 * tr * 1.3) / step)), N = NT * NP, TAU = Math.PI * 2;
    const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N), TX = new Float32Array(N), TH = new Float32Array(N);
    /* round 39: the ring is built of worn stone blocks (squared section, uneven heights, deep joints, chipped edges), and each point's normal is the one of that
       surface, not of a smooth torus: the light catches every face and falls into every joint. The noise wraps round, so the ring has no seam */
    const NB = 22, H = new Float32Array(N);
    for (let a = 0, i = 0; a < NT; a++) {
      const f = a / NT, th = f * TAU, bk = f * NB, bi = bk | 0, bf = bk - bi, joint = smooth(0.09, 0.025, Math.min(bf, 1 - bf)), bh = 0.86 + 0.24 * hash(bi, 3, 71), cth = Math.cos(th), sth = Math.sin(th);
      for (let b = 0; b < NP; b++, i++) {
        const v = b / NP, ph = v * TAU, cp = Math.cos(ph), sp = Math.sin(ph), sq = Math.pow(Math.pow(Math.abs(cp), 3.6) + Math.pow(Math.abs(sp), 3.6), -1 / 3.6);
        const big = vnP(f * 40, v * 3, 7, 40), fine = vnP(f * 150, v * 14, 12, 150), chip = smooth(0.62, 0.8, vnP(f * 70, v * 7, 9, 70));
        const hgt = Math.min(1.1, bh * (0.8 + 0.3 * big + 0.09 * fine) - 0.16 * chip - 0.3 * joint), rr = tr * sq * hgt;
        X[i] = (R + rr * cp) * cth; Y[i] = (R + rr * cp) * sth; Z[i] = rr * sp; H[i] = hgt;
        TX[i] = (0.7 + 0.3 * fine) * (1 - 0.72 * joint) * (1 - 0.35 * chip) * (0.86 + 0.14 * hash(bi, 5, 71)); TH[i] = th;
      }
    }
    for (let a = 0, i = 0; a < NT; a++) for (let b = 0; b < NP; b++, i++) {   /* the normals: across the neighbours along the ring and round its section */
      const a0 = ((a + NT - 1) % NT) * NP + b, a1 = ((a + 1) % NT) * NP + b, b0 = a * NP + ((b + NP - 1) % NP), b1 = a * NP + ((b + 1) % NP);
      const ux = X[a1] - X[a0], uy = Y[a1] - Y[a0], uz = Z[a1] - Z[a0], wx = X[b1] - X[b0], wy = Y[b1] - Y[b0], wz = Z[b1] - Z[b0];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1; NX[i] = nx / l; NY[i] = ny / l; NZ[i] = nz / l;
    }
    const NR = NK.tall ? 420 : Q.tier >= 1 ? 700 : 1100, rk = [];
    for (let k = 0; k < NR; k++) { const off = (hash(k, 3, 31) - 0.5) * 2, rad = R * (1 + off * Math.abs(off) * (off > 0 ? 0.12 : 0.45)); rk.push({ th: hash(k, 1, 31) * Math.PI * 2, rad, z: (hash(k, 4, 31) - 0.5) * tr * 2.2, v: 0.16 * Math.pow(R / rad, 1.5) * (0.85 + 0.3 * hash(k, 2, 31)), big: hash(k, 7, 31) > 0.86 ? 2 : 1, tx: 0.6 + 0.4 * hash(k, 8, 31), nx: hash(k, 5, 31) - 0.5, ny: hash(k, 6, 31) - 0.5 }); }
    return (PG = { A, N, X, Y, Z, NX, NY, NZ, TX, TH, rk, tr });
  };
  const portalBox = (R) => [2 * Math.ceil(R * 1.52), 2 * Math.ceil(R * 1.08)];
  const drawPortalChars = (P, T, now, spin, inc, tilt, to) => {   /* the ring in one canvas: its far rock under the beam, its near rock over it */
    const fs = NK.tall ? 5 : Q.tier >= 2 ? 7 : 6, R = P.rx, G = portalGeom(R, fs), A = G.A, cw = A.cw, ch = A.ch, [W, H] = portalBox(R), d = Q.dpr;
    const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), n = cols * rows;
    if (PC.width !== Math.round(W * d) || PC.height !== Math.round(H * d)) { for (const c of [PC, PC2]) { c.width = Math.round(W * d); c.height = Math.round(H * d); } pcLast = -1e9; pcPh = 0; pcOk = false; }
    /* a redraw is spread over a few frames (so no frame carries all of it): the first works out the ring, the next ones stamp a band of rows each into the hidden
       canvas, the last makes the near rock solid and shows it */
    if (pcPh > 0 && !G.DB) pcPh = 0;   /* round 39: the quality changed in the middle of a redraw, and the ring is a new one: start over (it broke the selector for good) */
    if (pcPh > 0) {
      const back = pcFront === PC ? PC2 : PC, bx2 = back.getContext("2d"), rpc = Math.ceil(rows / PCH), r0 = (pcPh - 1) * rpc, r1 = Math.min(rows, r0 + rpc);
      if (pcPh === 1) { bx2.setTransform(1, 0, 0, 1, 0, 0); bx2.clearRect(0, 0, back.width, back.height); }
      bx2.setTransform(d, 0, 0, d, G.gx0 * d, r0 * ch * d); if (r1 > r0) NK.stamp(bx2, A, G.DB.subarray(r0 * cols, r1 * cols), G.HB.subarray(r0 * cols, r1 * cols), cols, r1 - r0, cw, ch, 0.04, G.BK.subarray(r0 * cols, r1 * cols));   /* (the near rock is solid: black behind its characters hides the beam) */
      if (++pcPh > PCH) {
        pcFront = back; pcPh = 0; G.yF = G.nyF; G.yN = G.nyN; }
      return;
    }
    /* round 19 (NK: "se nota lageado"): where a whole redraw is cheap (a fast machine), the ring is redrawn whole every frame; else it is spread as above */
    if (Q.tier === 0 && pcCost >= 7 && now - pcTry > 4000 && pcPh === 0) { pcTry = now; pcCost = 0; pcN = 0; }   /* every few seconds a slow machine tries again (the first frames are slow everywhere) */
    const fast = Q.tier === 0 && pcCost < 7, t0 = performance.now();
    if (fast && SPL.on && pcOk && !SPL.a) return false;   /* (not its turn: its last picture stays) */
    const iv = fast ? 0 : Q.tier >= 2 ? 90 : Q.tier >= 1 ? 66 : 48; if (now - pcLast < iv) return; pcLast = now; pcPh = 1;   /* (the ring turns slowly, under a cell per redraw: 11–20 redraws a second are plenty) */
    if (!G.Zb || G.Zb.length !== n) { G.Zb = new Float32Array(n); G.DB = new Float32Array(n); G.DF = new Float32Array(n); G.HB = new Uint8Array(n); G.HF = new Uint8Array(n); G.V = new Float32Array(n); G.HT = new Uint8Array(n); }
    const Zb = G.Zb, V = G.V, HT = G.HT; Zb.fill(-1e9); V.fill(0); HT.fill(0);
    const cs = Math.cos(spin), ss = Math.sin(spin), ci = Math.cos(inc), si = Math.sin(inc), ct = Math.cos(tilt), st = Math.sin(tilt), F = R * 5, ox = W / 2, oy = H / 2, lx = -0.5, ly = -0.78, lz = 0.37;   /* round 39: a low key light from the upper left, so the relief throws its shade */
    const cb = Math.floor((ox + 0.5) / cw), gx0 = ox + 0.5 - (cb + 0.5) * cw;   /* the grid is shifted so one column of cells is centred on the beam */
    const pulse = reduced ? -9 : T * 0.55, X0 = G.X, Y0 = G.Y, Z0 = G.Z, NX0 = G.NX, NY0 = G.NY, NZ0 = G.NZ, TX = G.TX, TH = G.TH, TWO = Math.PI * 2;
    for (let i = 0; i < G.N; i++) {
      const nx1 = NX0[i] * cs - NY0[i] * ss, ny1 = NX0[i] * ss + NY0[i] * cs, ny2 = ny1 * ci - NZ0[i] * si, nz2 = ny1 * si + NZ0[i] * ci; if (nz2 < -0.2) continue;   /* facing away */
      const x1 = X0[i] * cs - Y0[i] * ss, y1 = X0[i] * ss + Y0[i] * cs, y2 = y1 * ci - Z0[i] * si, z2 = y1 * si + Z0[i] * ci, pz = F / (F - z2);
      const sx = (x1 * ct - y2 * st) * pz, sy = (x1 * st + y2 * ct) * pz, c = Math.floor((ox + sx - gx0) / cw), r = ((oy + sy) / ch) | 0; if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
      const k = r * cols + c; if (z2 <= Zb[k]) continue; Zb[k] = z2;
      const NXs = nx1 * ct - ny2 * st, NYs = nx1 * st + ny2 * ct, lam = Math.max(0, NXs * lx + NYs * ly + nz2 * lz), near = 1 - smooth(0, R * 0.5, Math.abs(sx));
      /* the beam lights the stone too: the faces turned to it, the closer the stronger, in red */
      const bd = Math.hypot(sx, z2) || 1, bl = Math.max(0, -(NXs * sx + nz2 * z2) / bd) * Math.min(1, (R * 0.42) / bd), dep = 0.74 + 0.26 * clamp(z2 / R + 0.5);
      let pp = (TH[i] + spin - pulse) * (3 / TWO); pp -= Math.floor(pp); const hot = pp < 0.025 ? 1 : 0;   /* three pulses of red running round the ring, faster than it turns */
      const key = 0.96 * lp(lam > 1 ? 1 : lam) * TX[i], red = 0.85 * bl * TX[i];
      V[k] = lc((0.1 + 0.05 * TX[i] + key + red + 0.45 * hot) * dep * (0.88 + 0.12 * pz));
      HT[k] = hot || (red > 0.1 && red > key * 0.8) ? 1 : 0;
    }
    for (let q = 0; q < G.rk.length; q++) {   /* the loose rocks orbit: the inner ones faster */
      const o = G.rk[q], th = o.th + (reduced ? 0 : T * o.v), x1 = o.rad * Math.cos(th), y1 = o.rad * Math.sin(th), y2 = y1 * ci - o.z * si, z2 = y1 * si + o.z * ci, pz = F / (F - z2);
      const sx = (x1 * ct - y2 * st) * pz, sy = (x1 * st + y2 * ct) * pz, lam = clamp(0.55 + o.nx * 0.5 - o.ny * 0.6);
      for (let e = 0; e < o.big * o.big; e++) { const c = Math.floor((ox + sx - gx0) / cw + (e % o.big)), r = ((oy + sy) / ch + ((e / o.big) | 0)) | 0; if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const k = r * cols + c; if (z2 <= Zb[k]) continue; Zb[k] = z2; V[k] = contrast((0.1 + 0.75 * lam * o.tx) * (0.8 + 0.2 * pz) * 0.9); HT[k] = 0; }
    }
    /* one pass: the near rock where there is any; else, in the beam's column, the beam itself (a red bar, so it runs over the far rock); else the far rock */
    if (!G.BK || G.BK.length !== n) G.BK = new Uint8Array(n);
    const BAR = (NK.HRAMP.indexOf("|") + 0.5) / A.n, D = G.DB, HO = G.HB, BK = G.BK, half = (H / 2) | 0;
    for (let k = 0; k < n; k++) { const f = Zb[k] > 0; BK[k] = f && V[k] > 0.04 ? 1 : 0; if (f) { D[k] = V[k]; HO[k] = HT[k]; } else if (k % cols === cb) { const ry = Math.abs(((k / cols) | 0) * ch - oy) / half; D[k] = ry < 1 && V[k] > 0.04 ? BAR : 0; HO[k] = 1; } else { D[k] = V[k]; HO[k] = HT[k]; } }
    G.gx0 = gx0;
    { let bf = 1e9, bn = 1e9; for (let q = 0; q < 720; q++) { const th = (q / 720) * TWO, x1 = R * Math.cos(th), y1 = R * Math.sin(th), zt = G.tr * 0.5, y2 = y1 * ci - zt * si, z2 = y1 * si + zt * ci, pz = F / (F - z2), sx = (x1 * ct - y2 * st) * pz, sy = (x1 * st + y2 * ct) * pz;
        if (z2 > 0 && Math.abs(sx) < bn) { bn = Math.abs(sx); G.nyN = sy; } if (z2 < 0 && Math.abs(sx) < bf) { bf = Math.abs(sx); G.nyF = sy; } } }   /* where the ring's upper face (the side you see) crosses the beam, far and near */
    if (fast) {   /* straight onto the screen's canvas: no canvas in between */
      pcPh = 0; pcOk = SPL.on; if (SPL.on) { pcFront = PC; px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, PC.width, PC.height); }   /* (by turns: onto its own canvas, which is what shows until the next one) */
      const X = SPL.on ? px : to.x; X.save(); if (SPL.on) X.setTransform(dpr, 0, 0, dpr, gx0 * dpr, 0); else { X.setTransform(dpr * to.s, 0, 0, dpr * to.s, (to.l + gx0 * to.s) * dpr, to.t * dpr); X.globalAlpha = to.a; } NK.stamp(X, A, G.DB, G.HB, cols, rows, cw, ch, 0.04, G.BK); X.restore();
      G.yF = G.nyF; G.yN = G.nyN;
      const dt = performance.now() - t0; pcCost = pcN++ ? pcCost * 0.8 + dt * 0.2 : dt; return !SPL.on; }   /* (a slow machine finds out within a few frames and goes back to the spread redraw) */
    return false;
  };
  /* the ring forms out of the space (round 20, NK: "que se forme el anillo con partículas del espacio"): as you arrive on the selector, a few thousand of the ring's
     own grains start scattered all over the space round it, as faint as stars, then are drawn in, spiralling, each to its place on the turning ring (a sweep runs round
     it), bright as they land and trailing two dimmer ones; the rock itself fades in under them as they arrive, a ring of light runs out when it closes, and the magic
     unfolds inside. Drawn on the GPU (one instanced draw), with a drawImage loop where there is no WebGL2 */
  let FP = null;
  const formParts = (G) => {
    if (FP && FP.G === G) return FP;
    const M = Math.min(G.N, NK.tall ? 1400 : Q.tier >= 1 ? 1800 : 3200), st = G.N / M, I = new Int32Array(M), A0 = new Float32Array(M), R0 = new Float32Array(M), DL = new Float32Array(M), HT = new Uint8Array(M), TW = new Float32Array(M);
    for (let q = 0; q < M; q++) { const i = Math.min(G.N - 1, Math.floor(q * st + hash(q, 9, 41) * st)); I[q] = i; A0[q] = hash(q, 1, 41) * Math.PI * 2; R0[q] = 0.55 + 0.75 * Math.sqrt(hash(q, 2, 41));
      DL[q] = 0.38 * hash(q, 3, 41) + 0.16 * (((G.TH[i] / (Math.PI * 2)) % 1 + 1) % 1); HT[q] = hash(q, 4, 41) > 0.82 ? 1 : 0; TW[q] = (0.6 + 0.8 * hash(q, 5, 41)) * (hash(q, 6, 41) > 0.5 ? 1 : -1); }
    return (FP = { G, M, I, A0, R0, DL, HT, TW });
  };
  const easeIO = (f) => (f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2);
  const drawForm = (FM, al, R, spin, inc, tilt, cx, cy) => {
    if (!PG || al < 0.01) return; const G = PG, Fp = formParts(G), A = G.A, n = A.n, cw = A.cw, ch = A.ch, M = Fp.M, buf = NK.glyphBuf(M * 12); let m = 0;
    const cs = Math.cos(spin), ss = Math.sin(spin), ci = Math.cos(inc), si = Math.sin(inc), ct = Math.cos(tilt), st = Math.sin(tilt), F = R * 5, D = Math.max(VW, VH) * 0.62;
    const put = (x, y, v, hot) => { if (x < -cw || x > VW || y < -ch || y > VH) return; buf[m++] = x - cw / 2; buf[m++] = y - ch / 2; buf[m++] = Math.min(n - 1, (v * n) | 0); buf[m++] = (hot ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3); };
    for (let q = 0; q < M; q++) {
      const i = Fp.I[q], f = clamp((FM - Fp.DL[q]) / 0.4); if (f >= 1) continue;   /* (landed: it is the rock now) */
      const X = G.X[i], Y = G.Y[i], Z = G.Z[i], x1 = X * cs - Y * ss, y1 = X * ss + Y * cs, y2 = y1 * ci - Z * si, z2 = y1 * si + Z * ci, pz = F / (F - z2);
      const tx = (x1 * ct - y2 * st) * pz, ty = (x1 * st + y2 * ct) * pz, at = Math.atan2(ty, tx), rt = Math.hypot(tx, ty), as = Fp.A0[q], rs = Fp.R0[q] * D, tw = Fp.TW[q];
      const at2 = at + (((as - at) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;   /* (the start's angle, taken the short way round, plus a turn of spiral) */
      const pos = (e) => { const a = at2 + (as - at2 + tw * 1.4) * 0 + (at - at2) * e + tw * 1.4 * (1 - e), r = rs + (rt - rs) * e; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * (0.55 + 0.45 * e)]; };
      if (f <= 0) { const p = pos(0); put(p[0], p[1], 0.18 + 0.1 * Fp.R0[q], Fp.HT[q]); continue; }   /* waiting out in the space, faint as a star */
      const e = easeIO(f), p = pos(e), v = 0.3 + 0.68 * e; put(p[0], p[1], v, Fp.HT[q] || e < 0.35);
      for (let k = 1; k <= 2; k++) { const e2 = easeIO(clamp(f - 0.06 * k)); if (e2 <= 0) break; const p2 = pos(e2); put(p2[0], p2[1], v * (0.55 - 0.2 * k), true); }   /* its trail */
    }
    if (!m) return; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = al;
    if (!NK.glyphQuads(g, A, buf, m, cw, ch, VW, VH)) { const gw = A.gw, gh = A.gh, d = A.d; for (let j = 0; j < m; j += 4) g.drawImage(A.c, buf[j + 2] * gw, buf[j + 3] * gh, gw, gh, buf[j], buf[j + 1], gw / d, gh / d); }
    g.restore();
  };
  let formOn = false, formT0 = 0, formDur = 2400, formN = 0;
  /* round 24: is a world's words' box (last frame's) clear of the ring's footprint (with a hair to spare) and of the bars? Where not, its words fade away */
  const clearBox = (b) => { if (!b) return true; if (b[1] < 4 || b[3] > (B.dockTop || VH - 48) - 2 || b[0] < 4 || b[2] > VW - 4) return false; for (const r of B.chromeR || []) if (b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]) return false; const F = B.orbFoot; if (!F) return true;
    const c = Math.cos(F.tilt), sn = Math.sin(F.tilt);
    for (let q = 0; q < 48; q++) { const e = q / 12 | 0, f = (q % 12) / 12, x = e === 0 ? lerp(b[0], b[2], f) : e === 1 ? b[2] : e === 2 ? lerp(b[2], b[0], f) : b[0], yy = e === 0 ? b[1] : e === 1 ? lerp(b[1], b[3], f) : e === 2 ? b[3] : lerp(b[3], b[1], f);
      const dx = x - F.x, dy = yy - F.y, u = dx * c + dy * sn, v = -dx * sn + dy * c; if (Math.hypot(u / (F.ax + 14), v / (F.ay + 14)) < 1) return false; }   /* (14 px early: gone before they get there) */
    return true; };
  /* round 24 · the carousel (NK: "haz a y b juntas"): the worlds turn on their own, slowly; a drag (mouse), a swipe (finger), the wheel or the arrow keys turn them
     by hand; let go and they glide on and settle with one world right in front, and hold there a while before they drift on. QT: the orbit's clock between two worlds in front */
  const QT = Math.PI / 2 / B.ORBW, CAR = { snap: null, hold: 0, auto: 1, drag: null, wAcc: 0, wT: 0, eat: 0 };
  const carOn = () => NK.stage && NK.stage.name === "exp" && !FLAT && B.at === "hub" && !B.fly;
  const carPx = () => { const F = B.orbFoot, o = B.sysL().orb[0]; return Math.max(80, F && o ? F.ax + o[1] : VW * 0.3); };   /* px a world in front travels for one radian */
  const carTo = (t) => { CAR.snap = t; CAR.hold = 0; CAR.auto = 0; };
  const carStep = (n) => { if (!carOn()) return; const base = CAR.snap !== null ? CAR.snap : Math.round((B.orbT || 0) / QT) * QT; carTo(base + n * QT); };
  const carDown = (x, y, kind) => { if (!carOn()) return; CAR.drag = { x0: x, y0: y, t0: B.orbT || 0, x, tl: performance.now(), v: 0, on: false, kind }; };
  const carMove = (x, y) => { const d = CAR.drag; if (!d) return; const dx = x - d.x0, dy = y - d.y0;
    if (!d.on) { if (Math.abs(dx) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { CAR.drag = null; return; } d.on = true; CAR.snap = null; CAR.auto = 0; html.classList.add("car-drag"); }
    const now = performance.now(), t = d.t0 - dx / (carPx() * B.ORBW), dt = Math.max(1, now - d.tl) / 1000; d.v = lerp(d.v, (t - (B.orbT || 0)) / dt, 0.4); d.tl = now; B.orbT = t; };
  const carUp = () => { const d = CAR.drag; CAR.drag = null; if (!d || !d.on) return; html.classList.remove("car-drag"); CAR.eat = performance.now(); CAR.buzz = d.kind === "t";
    carTo(Math.round(((B.orbT || 0) + clamp(d.v, -60, 60) * 0.22) / QT) * QT); };
  const carOwn = (el) => !(el instanceof Element) || el.closest("a,button,input,textarea,.dock,.hud-top,.chat,[data-fly]");
  addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.button && !carOwn(e.target)) carDown(e.clientX, e.clientY, "m"); }, { passive: true });
  addEventListener("pointermove", (e) => { if (CAR.drag && CAR.drag.kind === "m") carMove(e.clientX, e.clientY); }, { passive: true });
  addEventListener("pointerup", () => { if (CAR.drag && CAR.drag.kind === "m") carUp(); }, { passive: true });
  addEventListener("touchstart", (e) => { if (e.touches.length === 1 && !carOwn(e.target)) carDown(e.touches[0].clientX, e.touches[0].clientY, "t"); else CAR.drag = null; }, { passive: true });
  addEventListener("touchmove", (e) => { if (CAR.drag && e.touches.length === 1) carMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  addEventListener("touchend", () => { if (CAR.drag) carUp(); }, { passive: true }); addEventListener("touchcancel", () => { if (CAR.drag) carUp(); }, { passive: true });
  addEventListener("click", (e) => { if (performance.now() - CAR.eat < 250) { e.stopPropagation(); e.preventDefault(); } }, true);   /* (a drag is not a click on a world) */
  addEventListener("wheel", (e) => { if (!carOn() || carOwn(e.target)) return; const now = performance.now(); if (now - CAR.wT > 400) CAR.wAcc = 0; CAR.wAcc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(CAR.wAcc) > 40 && now - CAR.wT > 380) { carStep(Math.sign(CAR.wAcc)); CAR.wAcc = 0; CAR.wT = now; } }, { passive: true });
  addEventListener("keydown", (e) => { if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && carOn() && !(e.target instanceof Element && e.target.closest("input,textarea"))) carStep(e.key === "ArrowRight" ? 1 : -1); });
  const carTick = (dt) => {
    if (!carOn()) { CAR.drag = null; return; }
    if (CAR.drag && CAR.drag.on) return;
    if (CAR.snap !== null) { const d = CAR.snap - (B.orbT || 0); B.orbT = (B.orbT || 0) + d * (1 - Math.exp(-dt * (reduced ? 30 : 3.6))); if (Math.abs(d) < 0.004) { B.orbT = CAR.snap; CAR.snap = null; CAR.hold = 5; if (CAR.buzz && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} } CAR.buzz = false; } return; }   /* (round 25: on a phone a tiny tap of the motor as a world settles in front) */
    if (CAR.hold > 0) { CAR.hold -= dt; return; }
    if (reduced) return;
    CAR.auto = Math.min(1, CAR.auto + dt * 0.4); B.orbT = (B.orbT || 0) + dt * B.spinK * CAR.auto * CAR.auto;
  };
  /* a planet's edge, low on the left (round 22, NK: "tendría que tener alguna animación, y que se salga más por el borde"): dense shaded characters with bands and
     craters that turn slowly past, light clouds drifting faster over them, a lit limb that breathes (no red on it: round 23). Its canvas runs PM px past every edge, so the pointer's parallax never
     shows where it ends. Its cells' geometry is worked out once per size; the surface is drawn again about 12 times a second (7 on slower devices, never under reduced motion) */
  const PM = 32; let plG = null, plLast = -1e9, plCost = 0;
  /* the surface, worked out once as two maps that wrap round (period PU along the turn): the ground (bands less craters) and the clouds; each redraw only looks them up,
     shifted by how far each has turned (noise per cell, 20 times a second, was too much for slower machines) */
  const PU = 6, PR = 48, PSY = 3.3;
  const vnP = (x, y, s, px) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px;
    const a = hash(x0, yi, s), b = hash(x1, yi, s), c = hash(x0, yi + 1, s), e = hash(x1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v; };
  let PMAP = null;
  const planetMaps = () => {
    if (PMAP) return PMAP; const W = PU * PR, H = Math.ceil(2 * PSY * PR), GR = new Float32Array(W * H), CL = new Float32Array(W * H);
    for (let j = 0; j < H; j++) { const sy = j / PR - PSY; for (let i = 0; i < W; i++) { const sx = i / PR;
      const band = 0.72 + 0.18 * Math.sin(sy * 26 + vnP(sx * 4, sy * 4, 21, PU * 4) * 3) + 0.1 * vnP(sx * 18, sy * 18, 22, PU * 18), crater = smooth(0.62, 0.7, vnP(sx * 7, sy * 7, 23, PU * 7)) * 0.25;
      GR[j * W + i] = band - crater; CL[j * W + i] = smooth(0.6, 0.85, vnP(sx * 5, sy * 11, 24, PU * 5)) * 0.32; } }
    return (PMAP = { W, H, GR, CL });
  };
  const pmAt = (M, T, sx, sy) => { let u = ((sx % PU) + PU) % PU * PR, v = (sy + PSY) * PR; if (v < 0) v = 0; else if (v > M.H - 1.001) v = M.H - 1.001;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, i1 = (i + 1) % M.W, r0 = j * M.W, r1 = r0 + M.W; return (T[r0 + i] * (1 - fu) + T[r0 + i1] * fu) * (1 - fv) + (T[r1 + i] * (1 - fu) + T[r1 + i1] * fu) * fv; };
  const planetGeo = () => {
    const key = VW + "x" + VH + "x" + Q.dpr + (NK.tall ? "t" : ""); if (plG && plG.key === key) return plG;
    /* (its canvas holds only the planet's own box, from PM px past the left and bottom edges: a full-screen canvas was mostly empty to draw and copy) */
    const d = Q.dpr, A = NK.glyphs(NK.tall ? 5 : 6), R = NK.tall ? VW * 0.95 : VW * 0.6, X0 = NK.tall ? -VW * 0.3 : -VW * 0.14, Y0 = NK.tall ? VH * 1.25 : VH * 1.67;
    const ox = -PM, oy = Math.max(-PM, Math.floor(Y0 - R - 12)), W = Math.min(VW + PM, Math.ceil(X0 + R + 12)) - ox, H = VH + PM - oy; PL.width = Math.round(W * d); PL.height = Math.round(H * d);
    const cxp = X0 - ox, cyp = Y0 - oy, cols = Math.ceil(W / A.cw), rows = Math.ceil(H / A.ch);
    const I = [], G = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * A.cw, y = (r + 0.5) * A.ch, dx = (x - cxp) / R, dy = (y - cyp) / R, r2 = dx * dx + dy * dy; if (r2 > 1) continue;
      const dz = Math.sqrt(1 - r2), lam = Math.max(0, dx * 0.55 - dy * 0.62 + dz * 0.56), rim = smooth(0.93, 1, Math.sqrt(r2));
      I.push(r * cols + c); G.push(dx / (dz + 0.35), dy / (dz + 0.35), Math.pow(lam, 1.9), rim * lam, Math.atan2(dy, dx));
    }
    return (plG = { key, A, W, H, ox, oy, cxp, cyp, R, cols, rows, I: Int32Array.from(I), G: Float32Array.from(G), D: new Float32Array(cols * rows), HOT: new Uint8Array(cols * rows) });
  };
  const drawPlanet = (T) => {
    const P = planetGeo(), fresh = !P.drawn; const every = (Q.tier >= 1 ? 0.14 : 0.08) * (plCost > 10 ? 12 : plCost > 4 ? 6 : 1);   /* (12 times a second, 7 on slower devices; where a redraw is dear, a few times a second) */
    if (!fresh && (reduced || T - plLast < every || (SPL.on && !SPL.a))) return; const t0 = performance.now();
    P.drawn = true; plLast = T; const t = reduced ? 0 : T; B.planetT = +t.toFixed(3); B.planetCv = PL;
    const { A, I, G, D, HOT, cols, rows, cxp, cyp, R } = P, M = planetMaps(), rot = t * 0.016, cl = t * 0.045, br = 0.85 + 0.15 * Math.sin(t * 0.8); B.planetDisc = { x: cxp, y: cyp, r: R };
    for (let q = 0, n = I.length; q < n; q++) {
      const j = q * 5, sy = G[j + 1], lamP = G[j + 2], rl = G[j + 3], an = G[j + 4];
      const ground = pmAt(M, M.GR, G[j] + rot, sy), cloud = pmAt(M, M.CL, G[j] + cl, sy);   /* the ground turning past, light clouds drifting faster over it */
      const lim = 0.4 * rl * br * (0.75 + 0.25 * Math.sin(an * 9 - t * 1.3));         /* the lit limb, breathing, a pulse running along it */
      D[I[q]] = contrast((0.02 + 0.72 * lamP * (ground + cloud) + lim) * 0.85);
    }
    const d = Q.dpr; plx.setTransform(d, 0, 0, d, 0, 0); plx.clearRect(0, 0, P.W, P.H);
    NK.stamp(plx, A, D, HOT, cols, rows);
    const c = performance.now() - t0; plCost = fresh ? c : plCost * 0.8 + c * 0.2; B.planetCost = plCost; if (SPL.on && pcOk) SPL.a = false;   /* (this turn was the planet's; the portal waits for the next) */
  };
  /* round 40: each world's point is its world in small, so you see where you go before you go: the helix, the ring of projects, the constellation, the wave. In the same
     dense characters, turning, with one red part (the point it was); pointed at, faster and brighter */
  const miniR = () => (NK.tall ? 20 : NK.short ? 16 : clamp(VW * 0.026, 26, 42));
  const mZ = new Float32Array(48 * 48), mV = new Float32Array(48 * 48), mH = new Uint8Array(48 * 48);
  const MINI = {
    about: (A, x, y, R, T, al, on) => { const n = Math.floor((R * 0.95) / A.ch);
      for (let i = -n; i <= n; i++) { const an = (i / n) * 3 + T * 0.9, w = R * 0.58, yy = y + i * A.ch, xa = Math.cos(an) * w, da = 0.5 + 0.5 * Math.sin(an), m = Math.max(1, Math.round(Math.abs(xa * 2) / A.cw)), hot = Math.abs(((i + T * 2.2) % (2 * n + 1) + 2 * n + 1) % (2 * n + 1) - n) < 1;
        if (i % 2 === 0) for (let j = 1; j < m; j++) gl(A, al * (on ? 0.6 : 0.42), hot, x - Math.abs(xa) + j * A.cw, yy);
        for (const [q, d] of da < 0.5 ? [[xa, da], [-xa, 1 - da]] : [[-xa, 1 - da], [xa, da]]) for (let e = -1; e <= 1; e++) cell(A, al * (0.45 + 0.55 * d) * (e ? 0.85 : 1), hot, x + q + e * A.cw, yy); } },
    work: (A, x, y, R, T, al, on) => { const N = 48, k = R / 3, cb = Math.cos(-0.38), sb = Math.sin(-0.38), ca = Math.cos(1.0), sa = Math.sin(1.0); mZ.fill(-99); mV.fill(0);
      for (let a = 0; a < 88; a++) { const f = a / 88, sg = f * 4 - Math.floor(f * 4); if (sg < 0.1 || sg > 0.9) continue; const ph = f * 6.2832 + T * 0.5, cp = Math.cos(ph), sp = Math.sin(ph);
        for (let b = 0; b < 26; b++) { const th = (b / 26) * 6.2832, ct = Math.cos(th), st = Math.sin(th), rr = 2.1 + 0.85 * ct, X = rr * cp, Y0 = rr * sp, Z0 = 0.85 * st, Y = Y0 * sa - Z0 * ca, Z = Y0 * ca + Z0 * sa, X2 = X * cb - Y * sb, Y2 = X * sb + Y * cb, c = Math.floor((X2 * k) / A.cw + N / 2), r = Math.floor((Y2 * k) / A.ch + N / 2); if (c < 0 || r < 0 || c >= N || r >= N) continue; const q = r * N + c; if (Z <= mZ[q]) continue; mZ[q] = Z;
          const nx = ct * cp, ny0 = ct * sp, ny = ny0 * sa - st * ca, nz = ny0 * ca + st * sa; mV[q] = 0.24 + 0.76 * Math.pow(Math.max(0, -0.5 * (nx * cb - ny * sb) - 0.6 * (nx * sb + ny * cb) + 0.6 * nz), 0.8); mH[q] = f < 0.25 ? 1 : 0; } }
      for (let q = 0; q < N * N; q++) if (mV[q] > 0) cell(A, al * Math.min(1, mV[q] * (on ? 1.2 : 1)), mH[q], x + ((q % N) - N / 2 + 0.5) * A.cw, y + (((q / N) | 0) - N / 2 + 0.5) * A.ch); },
    skills: (A, x, y, R, T, al, on) => { const P = []; for (let i = 0; i < 5; i++) { const v = (i / 4) * 2 - 1, a = i * 2.39996 + T * 0.45, r = R * 0.8 * Math.sqrt(1 - v * v * 0.8); P.push([x + Math.cos(a) * r, y + v * R * 0.68, Math.sin(a)]); }
      g.globalAlpha = al; g.lineWidth = 0.7; g.strokeStyle = on ? "rgba(255,26,26,0.8)" : "rgba(255,255,255,0.42)"; g.beginPath(); for (const p of P) { g.moveTo(x, y); g.lineTo(p[0], p[1]); } g.stroke(); g.globalAlpha = 1; P.sort((p, q) => p[2] - q[2]);
      let mid = false; const core = () => { if (!mid) { mid = true; orb(A, x, y, R * 0.26, al, 50, T, 1, false, true); } }; for (const p of P) { if (p[2] > 0) core(); orb(A, p[0], p[1], R * (0.27 + 0.05 * p[2]), al * (0.72 + 0.28 * p[2]), 31, T, 0, false); } core(); },
    hello: (A, x, y, R, T, al, on) => { const N = Math.round((R * 5) / A.cw / 1.6);
      for (let i = 0; i < N; i++) { const th = (i / N) * 6.2832 - Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), sp = Math.pow(Math.abs(Math.sin(i * 0.9 + T * 1.7) * Math.sin(i * 0.37 - T * 1.1)), 1.3), n = 1 + Math.round(sp * (R * 0.75) / A.ch * (on ? 1.3 : 1)), f = 0.6 + 0.4 * (0.5 + 0.5 * sn);
        for (let j = 0; j < n; j++) gl(A, al * f * (j ? 0.85 - 0.12 * j : 1), n > 2 && j === n - 1, x + c * R * 0.86, y + R * 0.18 + sn * R * 0.36 - j * A.ch); } }
  };
  const drawHub = (T, now) => {
    const k = (B.restK || 0) * (B.hubP || 0), P = portalGeo(), m = NK.mouse, gx = reduced ? 0 : m.nx * 6, gy = reduced ? 0 : m.ny * 4, bx = Math.round(P.x + gx) + 0.5;
    /* the ring breathes and leans toward the pointer (eased), and turns round its own axis */
    { const ti = P.inc + (reduced ? 0 : 0.05 * Math.sin(T * 0.27) - m.ny * 0.09), tt = P.tilt + (reduced ? 0 : 0.035 * Math.sin(T * 0.19) + m.nx * 0.05);   /* (round 20: a gentler lean, so the worlds keep their room round it) */
      if (pInc === null || reduced) { pInc = ti; pTilt = tt; } else { pInc += (ti - pInc) * 0.06; pTilt += (tt - pTilt) * 0.06; }
      /* round 20: the orbits keep clear of the ring as the pointer leans it; they follow its lean (eased) but not its breathing, which their margin covers, so a world
         holds still while it is pointed at */
      const oi = P.inc - (reduced ? 0 : m.ny * 0.09), ot = P.tilt + (reduced ? 0 : m.nx * 0.05); if (oInc === null || reduced) { oInc = oi; oTilt = ot; } else if (!B.sysHov) { oInc += (oi - oInc) * 0.06; oTilt += (ot - oTilt) * 0.06; }
      const of = B.ringFoot(P.rx, oInc - 0.05); B.orbFoot = { x: P.x + gx, y: P.y + gy, tilt: oTilt, ax: of.ax + 8, ay: of.ay + 8 }; }
    const spin = reduced ? 0 : T * 0.14, grow = 1 + 0.35 * (1 - k), cyw = (y) => P.y + gy + y * grow;
    B.portal = { x: P.x, y: P.y, rx: P.rx, ry: P.ry, tilt: P.tilt, a: k, bx, spin, inc: pInc, near: 1, every: Q.tier === 0 && pcCost < 7, cost: pcCost, yF: PG && PG.yF != null ? cyw(PG.yF) : P.y - P.ry, yN: PG && PG.yN != null ? cyw(PG.yN) : P.y + P.ry,
      foot: B.orbFoot && k > 0.98 ? B.orbFoot : Object.assign({ x: P.x + gx, y: P.y + gy, tilt: pTilt }, B.ringFoot(P.rx, pInc, grow)) };   /* (on the selector: the room the orbits keep, which holds the live ring) */   /* round 20: where the ring is on screen (the worlds orbit outside it) */
    { const hp = B.hubP || 0; if (hp > 0.05 && !formOn) { formOn = true; formT0 = now; formDur = formN++ ? 1500 : 2400; } if (hp < 0.01) formOn = false; }
    const FM = reduced ? 1 : formOn ? clamp((now - formT0) / formDur) : 0; B.portal.form = FM; B.formA = smooth(0.8, 1, FM);   /* round 20: the ring forming as you arrive */
    if (k < 0.01) return;
    const sx = P.x + gx, sy = P.y + gy;   /* leaving, the portal comes at you and fades (grow) */
    drawPlanet(T); g.globalAlpha = k; { const P = plG; g.drawImage(PL, P.ox - gx * 1.6, P.oy - gy * 1.6, P.W, P.H); }
    /* fine lines: from each world's point to the sight, and the dotted orbit they stand on */
    g.lineWidth = 0.6; g.setLineDash([2, 5]); g.strokeStyle = "rgba(255,255,255,0.2)"; g.beginPath();
    for (const s of B.sys) if (s.a > 0.01) { g.moveTo(s.sx, s.sy); g.lineTo(sx, sy); } g.stroke(); g.setLineDash([]);
    /* the worlds' points, each in its own small magic circle (it turns; faster and brighter when pointed at) */
    const pts = (back) => { for (const s of B.sys) { if (s.a < 0.01 || ((s.oz || 0) < 0) !== back) continue; const on = B.sysHov === s.key && !B.fly, K = s.k || 1, R = miniR() * K, rot = T * (on ? 0.9 : 0.25) + s.i; g.globalAlpha = s.a * (back ? 0.55 : 1) * (0.55 + 0.45 * clamp((K - 0.7) / 0.3));   /* (round 23: nearer, bigger and brighter) */
      g.fillStyle = "#000"; g.beginPath(); g.arc(s.sx, s.sy, R * 1.12, 0, Math.PI * 2); g.fill();   /* round 40: solid, so the lines and the dust pass behind it */
      g.lineWidth = 0.6; g.strokeStyle = "rgba(255,255,255," + (on ? 0.6 : 0.26) + ")"; g.beginPath(); g.arc(s.sx, s.sy, R * 1.12, 0, Math.PI * 2); g.stroke();
      g.beginPath(); for (let q = 0; q < 8; q++) { const a = rot + (q * Math.PI) / 4, r0 = (q % 2 ? 1.12 : 1.04) * R; g.moveTo(s.sx + Math.cos(a) * r0, s.sy + Math.sin(a) * r0); g.lineTo(s.sx + Math.cos(a) * 1.24 * R, s.sy + Math.sin(a) * 1.24 * R); }
      g.strokeStyle = on ? "rgba(255,26,26,0.8)" : "rgba(255,255,255,0.25)"; g.stroke(); } };   /* (their bodies: with the names, in one draw: drawWords) */
    /* round 23: the orbits themselves, as faint paths of dots, brighter on their near side: the worlds visibly go round in depth */
    { const L = B.sysL(), seen = {}, Pd = (Math.PI * 2) / B.ORBW; let np = 0; g.fillStyle = "#fff";
      for (const s of B.sys) { const o = L.orb && L.orb[s.i]; if (!o || s.a < 0.01) continue; const key = o.slice(0, o.length - 1).join(","); if (seen[key]) continue; seen[key] = 1; np++;
        for (let q = 0; q < 120; q++) { const p = B.orbAt(L, s.i, (q / 120) * Pd), x = VW / 2 + p[0] * VW + gx * 0, y = VH / 2 + p[1] * VH, z = clamp((p[2] + 1) / 2); g.globalAlpha = s.a * (0.06 + 0.16 * z); const d = 0.6 + 0.7 * z; g.fillRect(x - d / 2, y - d / 2, d, d); } }
      B.orbPaths = np; }
    pts(true);   /* the worlds behind the portal: under it */
    /* the beam across the whole screen and the sparks rising along it, then the portal over them (it carries its own piece of the beam, between its far and near halves) */
    const grd = g.createLinearGradient(0, 0, 0, VH); grd.addColorStop(0, "rgba(255,26,26,0.14)"); grd.addColorStop(clamp(sy / VH - 0.15), "rgba(255,26,26,0.5)"); grd.addColorStop(clamp(sy / VH), "rgba(255,26,26,0.85)"); grd.addColorStop(clamp(sy / VH + 0.15), "rgba(255,26,26,0.5)"); grd.addColorStop(1, "rgba(255,26,26,0.14)");
    g.globalAlpha = k * smooth(0, 0.2, FM); g.strokeStyle = grd; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, VH); g.stroke();   /* (the beam lights first) */
    if (!reduced) for (let q = 0; q < 26; q++) { const sp = 40 + 70 * hash(q, 1, 61), yy = sy + VH * 0.45 - ((T * sp + hash(q, 2, 61) * VH) % VH), dd = Math.abs(yy - sy) / (VH * 0.5), al = k * (1 - dd) * (0.35 + 0.5 * hash(q, 3, 61));
      if (al < 0.04) continue; g.globalAlpha = 1; g.fillStyle = (hash(q, 4, 61) > 0.7 ? "rgba(255,255,255," : "rgba(255,40,40,") + al.toFixed(2) + ")"; g.fillRect(bx - 0.5 + Math.sin(T * 2 + q) * 2.5 * dd, yy, 1, 1 + 2 * hash(q, 5, 61)); }
    const mg = smooth(0.5, 0.95, FM); g.globalAlpha = k * 0.95 * mg; if (mg > 0.01) drawMagic(g, P.rx * grow * (0.55 + 0.45 * (1 - Math.pow(1 - mg, 3))), P.rx, T, Math.cos(pInc), pTilt, sx, sy);   /* (it unfolds once the ring is nearly whole) */   /* the magic in the ring's plane, and the sight at its heart */
    g.globalAlpha = k * smooth(0.7, 1, FM); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 0.8; g.beginPath(); g.arc(sx, sy, 11, 0, Math.PI * 2);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(sx + ax * 15, sy + ay * 15); g.lineTo(sx + ax * 22, sy + ay * 22); } g.stroke(); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(sx - 1, sy - 1, 2, 2);
    { const cx = Math.round(sx), cy = Math.round(sy), [W, H] = portalBox(P.rx), l = cx - (W * grow) / 2, t = cy - (H * grow) / 2;
      const ra = k * smooth(0.42, 0.92, FM);   /* the rock comes as its grains land */
      if (ra > 0.005 && !drawPortalChars(P, T, now, spin, pInc, pTilt, { x: g, l, t, s: grow, a: ra })) { g.globalAlpha = ra; g.drawImage(pcFront, l, t, W * grow, H * grow); }
      else if (ra <= 0.005) portalGeom(P.rx, NK.tall ? 5 : Q.tier >= 2 ? 7 : 6);
      if (FM < 1) drawForm(FM, k * (1 - smooth(0.86, 1, FM)), P.rx * grow, spin, pInc, pTilt, sx, sy);
      if (FM > 0.66 && FM < 1) { const q = (FM - 0.66) / 0.34, ci = Math.cos(pInc);   /* the ring of light running out as it closes */
        for (const [d0, col] of [[0, "255,26,26"], [0.12, "255,255,255"]]) { const u = clamp((q - d0) / (1 - d0)); if (u <= 0) continue; g.globalAlpha = k * Math.pow(1 - u, 2) * 0.6; g.strokeStyle = "rgba(" + col + ",1)"; g.lineWidth = 1.4 - u;
          g.beginPath(); g.ellipse(sx, sy, P.rx * (1.02 + 0.75 * u), P.rx * ci * (1.02 + 0.75 * u), pTilt, 0, Math.PI * 2); g.stroke(); } } }
    pts(false);   /* and the ones in front of it */
    g.globalAlpha = 1; g.lineWidth = 1;
  };
  /* round 39 (NK: "hacerlo más 3d el anillo o las letras en el selector de mundos"): the names of the worlds as solid letters. The words in the page stay where they are
     (they give the size, the place and the pointer), but unseen; here each one is drawn as a block: its face crisp, so it reads, and its walls in the site's dense
     characters, lit by their own direction. A word is bent round the ring and turned outward with its place on the orbit, on a spring: a drag of the carousel swings it,
     and pointing at it brings it to face you, deeper and red */
  const WL = [], WG = new Map(), WS = {}, WF = 620; let wBuf = null;
  const wordGeo = (el) => {
    const n = el.firstElementChild, sz = VW + "x" + VH + NK.tall + NK.short; if (n.__sz !== sz) { n.__sz = sz; n.__px = parseFloat(getComputedStyle(n).fontSize) || 32; }   /* (the size is read once per screen size: reading a style every frame costs) */
    const px = n.__px, font = "700 " + px + "px Tektur", txt = n.textContent.toLowerCase(), ok = !document.fonts || document.fonts.check(font), key = txt + "|" + px + "|" + ok; let G = WG.get(key); if (G) return G;
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), S = 1, tr = px * 0.02; x.font = font; const fm = x.measureText("Hg"), base = ((fm.fontBoundingBoxAscent || px * 0.95) - (fm.fontBoundingBoxDescent || px * 0.25)) / 2;
    let w = 0; const L = []; for (const ch of txt) { const cw = x.measureText(ch).width; L.push({ ch, x: w + cw / 2 }); w += cw + tr; } w -= tr;
    const pad = 4, W = Math.ceil((w + pad * 2) * S), Hh = Math.ceil(px * 1.7 * S); c.width = W; c.height = Hh; x.setTransform(S, 0, 0, S, 0, 0); x.font = font; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.fillStyle = "#fff";
    for (const l of L) x.fillText(l.ch, pad + l.x, Hh / S / 2 + base);
    /* the outline of the letters, with the way each piece of it faces */
    const D = x.getImageData(0, 0, W, Hh).data, al = (i, j) => (i < 0 || j < 0 || i >= W || j >= Hh ? 0 : D[(j * W + i) * 4 + 3]), P = [];
    for (let j = 1; j < Hh - 1; j++) for (let i = 1; i < W - 1; i++) { if (al(i, j) < 128 || (al(i - 1, j) >= 128 && al(i + 1, j) >= 128 && al(i, j - 1) >= 128 && al(i, j + 1) >= 128)) continue;
      let gx = 0, gy = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const q = al(i + u, j + v); gx -= u * q; gy -= v * q; } const l = Math.hypot(gx, gy) || 1; P.push(i / S - pad - w / 2, j / S - Hh / S / 2, gx / l, gy / l); }
    for (const l of L) l.x -= w / 2;
    const R = Math.max(w * 0.95, px * 3), n8 = P.length / 4, Q8 = new Float32Array(n8 * 6);   /* per point: sin and cos of its place on the bend, its height, its normal */
    for (let i = 0; i < n8; i++) { const f = P[i * 4] / R, sf = Math.sin(f), cf = Math.cos(f), nx = P[i * 4 + 2]; Q8.set([sf, cf, P[i * 4 + 1], nx * cf, P[i * 4 + 3], -nx * sf], i * 6); }
    G = { px, font, w, base, L, P: Q8, R }; if (ok) { if (WG.size > 40) WG.clear(); WG.set(key, G); } return G;
  };
  const drawWords = (dt) => {
    if (!WL.length && !B.sys.some((s) => s.a > 0.01)) return;
    /* the worlds in small and the walls of their names go in one draw (each trip to the GPU's canvas costs a copy; the orbits keep clear of the ring, so both can come last) */
    const A = NK.glyphs(NK.tall || NK.short ? 4 : 4.5, false, true); g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); glBegin(A);
    for (const s of B.sys) { if (s.a < 0.01) continue; const on = B.sysHov === s.key && !B.fly, K = s.k || 1; s.mt = (s.mt || s.i * 1.7) + (reduced ? 0 : dt * (on ? 2 : 1)); MINI[s.key](A, s.sx, s.sy, miniR() * K * 0.92, s.mt, s.a * (0.6 + 0.4 * clamp((K - 0.56) / 0.44)), on); }
    const m = NK.mouse, F = B.orbFoot, L0 = B.sysL(), o0 = L0.orb && L0.orb[0], span = (F && o0 ? F.ax + o0[1] : VW * 0.3) || 1, vo = dt > 0 && WS.t !== undefined ? clamp((B.orbT - WS.t) / dt, -40, 40) : 0; WS.t = B.orbT || 0;
    WL.sort((p, q) => (p.b.oz || 0) - (q.b.oz || 0));
    for (const it of WL) {
      const key = it.b.key, s = WS[key] || (WS[key] = { yaw: 0, v: 0, on: 0 }), on = B.sysHov === key && !B.fly, G = wordGeo(it.el);
      s.on += ((on ? 1 : 0) - s.on) * (1 - Math.exp(-dt * 9));
      const want = on ? 0 : clamp((it.b.sx - VW / 2) / span, -1, 1) * 0.62 + (reduced ? 0 : m.nx * 0.12 - vo * 0.014);
      if (reduced) s.yaw = want; else for (let q = 0, h = Math.min(dt, 0.05) / 2; q < 2; q++) { s.v += ((want - s.yaw) * 70 - s.v * 8.5) * h; s.yaw += s.v * h; }
      const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), pt = 0.52 - (reduced ? 0 : m.ny * 0.14) - 0.06 * s.on, cp = Math.cos(pt), sp = Math.sin(pt), K = it.k, E = G.px * (0.78 + 0.3 * s.on), R = G.R;
      const X = (x, e) => { const f = x / R, r = R - e, a = r * Math.sin(f), b = r * Math.cos(f) - R; return [a * cy + b * sy, b * cy - a * sy]; };
      const pj = (x, y, e) => { const q = X(x, e), y2 = y * cp + q[1] * sp, z2 = q[1] * cp - y * sp, u = (WF / (WF - z2)) * K; return [q[0] * u, y2 * u, z2]; };
      /* the walls, in characters */
      const cw = A.cw, ch = A.ch, x0 = Math.floor((it.x - (G.w * 0.62 + E) * K - 6) / cw) * cw, y0 = Math.floor((it.y - (G.px * 0.9 + E) * K) / ch) * ch, cols = Math.ceil(((G.w * 1.24 + 2 * E) * K + 12) / cw), rows = Math.ceil(((G.px * 1.8 + 2 * E) * K) / ch) + 1, n = cols * rows;
      if (!wBuf || wBuf.n < n) wBuf = { n, Z: new Float32Array(n), V: new Float32Array(n), H: new Uint8Array(n), B: new Uint8Array(n) };
      const Z = wBuf.Z.subarray(0, n).fill(-1e9), V = wBuf.V.subarray(0, n).fill(0), H = wBuf.H.subarray(0, n).fill(s.on > 0.35 ? 1 : 0), BK = wBuf.B.subarray(0, n).fill(0), P = G.P, ST = Math.max(3, Math.min(14, Math.ceil((E * K) / 2.6)));
      const ox = it.x - x0, oy = it.y - y0;
      for (let i = 0; i < P.length; i += 6) {
        const sf = P[i], cf = P[i + 1], y = P[i + 2], nx = P[i + 3], ny = P[i + 4], n0 = P[i + 5], nZ = n0 * cy - nx * sy, nz = nZ * cp - ny * sp; if (nz <= 0) continue;   /* (a wall turned away) */
        const lit = 0.3 + 0.68 * Math.max(0, -0.5 * (nx * cy + n0 * sy) - 0.78 * (ny * cp + nZ * sp) + 0.37 * nz);
        for (let q = 0; q <= ST; q++) { const w = q / ST, r8 = R - w * E, a = r8 * sf, b = r8 * cf - R, zz = b * cy - a * sy, z2 = zz * cp - y * sp, u = (WF / (WF - z2)) * K, c = ((ox + (a * cy + b * sy) * u) / cw) | 0, r = ((oy + (y * cp + zz * sp) * u) / ch) | 0;
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue; const k = r * cols + c; if (z2 <= Z[k]) continue; Z[k] = z2; V[k] = Math.min(1, lit * (1 - 0.55 * w) + 0.2 * s.on); BK[k] = 1; }
      }
      for (let k = 0; k < n; k++) if (BK[k]) { const x = x0 + ((k % cols) + 0.5) * cw, y = y0 + (((k / cols) | 0) + 0.5) * ch; if (x > 0 && y > 0 && x < VW && y < VH) cell(A, V[k] * it.a, H[k], x, y); }
      it.G = G; it.pj = pj;
    }
    glFlush(); g.restore();
    /* the faces: each letter in its own plane */
    for (const it of WL) { const G = it.G, pj = it.pj;
      g.save(); g.globalAlpha = it.a;
      g.font = G.font; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
      for (const l of G.L) { const o = pj(l.x, 0, 0), a = pj(l.x + 4, 0, 0), b = pj(l.x - 4, 0, 0), d = pj(l.x, 4, 0), u = pj(l.x, -4, 0);
        g.setTransform(((a[0] - b[0]) / 8) * dpr, ((a[1] - b[1]) / 8) * dpr, ((d[0] - u[0]) / 8) * dpr, ((d[1] - u[1]) / 8) * dpr, (it.x + o[0]) * dpr, (it.y + o[1]) * dpr);
        g.strokeStyle = "#000"; g.lineWidth = 1.6; g.strokeText(l.ch, 0, G.base); g.fillStyle = "#fff"; g.fillText(l.ch, 0, G.base); }
      g.restore();
    }
  };
  /* the focus corners: thin, faint and short, so they mark without shouting (the same on the selector and round a lit group of the constellation) */
  const drawSysFrame = (T) => {   /* the lit structure: the same red corners as a lit group of the constellation (its name already stands beside it) */
    const want = B.sysHov && !B.fly ? B.sysHov : null; if (want) sysFK = want; sysFA += ((want ? 1 : 0) - sysFA) * 0.2; if (sysFA < 0.03 || !sysFK) return;
    const s = B.sys.find((q) => q.key === sysFK), al = sysFA * s.a; if (al < 0.03) return;
    const hx = miniR() * 1.3 * (s.k || 1), hy = hx, x0 = s.sx - hx, y0 = s.sy - hy, x1 = s.sx + hx, y1 = s.sy + hy, L = RET.L;   /* round the point */
    g.strokeStyle = rgba(true, RET.a * al); g.lineWidth = RET.lw; g.beginPath();
    g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.moveTo(x1 - L, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + L);
    g.moveTo(x1, y1 - L); g.lineTo(x1, y1); g.lineTo(x1 - L, y1); g.moveTo(x0 + L, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - L); g.stroke(); g.lineWidth = 1;
  };

  /* ───────── one space ─────────
     The four worlds stand in one space. Each keeps its own inner depths (B.Z and its plan); the space only places it: from the selector's camera its object is exactly
     where (and as big as) the selector shows it, and from the world's own camera it is where (and as big as) the world shows it. So an object that looks small on the
     selector but is big in its world stands far away, and one that is nearly as big in both stands near. A trip is the camera moving from one view to the other.
     SPC[k]: Xg, Yg, Zo its object's place (zc = Zo + camera z), R and H its true size (on screen: × P / (P − zc)), vx vy vz the camera that looks at the world,
     wx wy wz the world's offset in the space (its items are placed with it) */
  const P0 = 900, SPC = { hub: { wx: 0, wy: 0, wz: 0, vx: 0, vy: 0, vz: ZH } }, OB3 = {};
  B.view = (k) => { const s = SPC[k] || SPC.hub; return { x: s.vx, y: s.vy, z: s.vz }; };
  const camL = (w) => B.cam3.z - (w && SPC[w] ? SPC[w].wz : 0);   /* the camera as a world counts it (its plan's depths) */
  B.camL = camL; B.space = SPC;
  const objNow = (k) => (k && OB3[k] ? Object.assign({}, OB3[k]) : null);
  /* say hello: the ring stands round the pixel words (measured from the layout, so it is known before the camera gets there) */
  let hw = null, hwAt = 0;
  NK.onResize(() => { hw = null; }); I.onLang(() => { setTimeout(() => { hw = null; }, 80); });
  const chromeM = () => { const g = (q) => { const e = $(q); return e ? e.getBoundingClientRect() : null; }, lo = g(".logo"), hr = g(".hud-r"), dk = g("#dock");
    B.chromeTop = Math.max(lo ? lo.bottom : 0, hr ? hr.bottom : 0, 40); B.chromeR = [lo, hr].filter(Boolean).map((r) => [r.left - 6, r.top, r.right + 6, r.bottom + 6]); B.barTop = Math.max(hr ? hr.bottom : 0, 40); B.dockTop = dk && dk.height ? dk.top : NK.VH - 48; B.labMax = null; };
  NK.onResize(() => setTimeout(chromeM, 60)); I.onLang(() => setTimeout(chromeM, 120)); setTimeout(chromeM, 300);
  const helloWP = (now) => {
    const it = singles[0], px = it && $("[data-px]", it.el);
    if (px && (!hw || (B.at === "hello" && !B.fly && now - hwAt > 600))) {   /* measured once, then again only while you are in the world (a measure forces a layout) */
      hwAt = now; const ps = NK.tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, W = it.el.offsetWidth, H = it.el.offsetHeight, k = it.k || 1;
      const cxI = NK.VW / 2 + ps[0] * NK.VW + (ps[2] + 0.5) * W, cyI = NK.VH / 2 + ps[1] * NK.VH;
      let ox = 0, oy = 0; for (let e = px; e && e !== it.el; e = e.offsetParent) { ox += e.offsetLeft; oy += e.offsetTop; }
      hw = { x: cxI + (ox + px.offsetWidth / 2 - W / 2) * k, y: cyI + (oy + px.offsetHeight / 2 - H / 2) * k, w: px.offsetWidth * k };
    }
    const c = hw || { x: NK.VW / 2, y: NK.VH * 0.42, w: NK.VW * 0.6 }, r = NK.tall ? NK.VW * 0.58 : NK.short ? Math.max(NK.VW * 0.4, c.w * 0.58) : Math.max(NK.VW * 0.44, c.w * 0.6);
    return { x: c.x, y: c.y, r, h: r * 1.9, a: 1, t: NK.tall ? 0.5 : NK.short ? 0.28 : 0.34 };
  };
  const WP = (k, now, aboutK) => {
    const vw = NK.VW, vh = NK.VH, t = NK.tall, sh = NK.short;
    if (k === "about") { const r = t ? vw * 0.19 : sh ? vh * 0.36 : Math.min(vh * 0.37, vw * 0.22), z = 1 + 0.1 * aboutK; return { x: vw * (t ? 0.985 : sh ? 0.78 : 0.74), y: vh * 0.5, r: r * z, h: vh * 1.08, a: 1 }; }   /* (round 19: the DNA runs the whole height of the screen, off both edges) */
    if (k === "work") { const w = B.ringWP || { x: vw * (t ? 0.5 : 0.7), y: vh * (t ? 0.4 : 0.52), r: t ? Math.min(vw * 0.42, vh * 0.27) : Math.min(vw * 0.25, vh * 0.36) }; return { x: w.x, y: w.y, r: w.r, h: w.r * 1.9, a: 1 }; }
    if (k === "skills") { const v = cview(vw / 2, vh / 2), r = constR0(v); return { x: v.x, y: v.y, r, h: r * 1.9, a: 1 }; }   /* exactly where the live one stands (the pointer's lean is added where it is drawn) */
    return helloWP(now);
  };
  /* a world's own picture of its object, with the pointer at rest */
  const WPn = (k, now) => (k === "skills" ? (() => { const v = cview(VW / 2, VH / 2); return { x: v.x, y: v.y, r: constR0(v), a: 1 }; })() : WP(k, now, 0));
  const layout = (now) => {
    const L = B.sysL(), R0h = B.sysR(L);
    B.WORLDS.forEach((k, i) => {
      const w = WPn(k, now), zw = k === "skills" ? CZ + ZP : 0, scw = P0 / (P0 - zw);
      const R = w.r / scw, H = (w.h || w.r * 1.9) / scw, X = (w.x - VW / 2) / scw, Y = (w.y - VH / 2) / scw;
      const rh = R0h * ((L.sz && L.sz[i]) || 1) * (k === "skills" ? 1.12 / Math.max(1, r0a) : 1), sch = Math.min(0.92, rh / R), zch = P0 - P0 / sch;
      const oa = B.orbAt(L, i, undefined, true), Xg = (oa[0] * VW) / sch, Yg = (oa[1] * VH) / sch, Zo = zch - ZH, vz = zw - Zo;
      SPC[k] = { Xg, Yg, Zo, R, H, t: w.t, zw, scw, sch, rh, vx: Xg - X, vy: Yg - Y, vz, wx: Xg - X, wy: Yg - Y, wz: vz - START[k] };
    });
  };
  /* where a world's object is this frame: at its place in the space (floating a little on the selector); in its own world it stays where the world shows it while you
     scroll through the world; the one you leave goes back to its place while you fly away */
  const lerp3 = (a, b, k) => ({ X: lerp(a.X, b.X, k), Y: lerp(a.Y, b.Y, k), Z: lerp(a.Z, b.Z, k), R: lerp(a.R, b.R, k), H: lerp(a.H, b.H, k) });
  const place3 = (k, i, now, aboutK, L) => {
    if (!B.fly && B.camOv !== null && OB3[k] && plan.name === "land") return OB3[k];   /* the way back to the hero: the objects stay where they were while the stage flies the camera out */
    const s = SPC[k], f = B.fly, home = { X: s.Xg, Y: s.Yg + ((L.fl || 0) * VH * Math.sin(B.orb + i * 1.9) * B.hubK) / s.sch, Z: s.Zo, R: s.R, H: s.H };
    if (!f && B.at === k) { const w = k === "skills" ? WPn(k, now) : WP(k, now, aboutK), sc = P0 / (P0 - s.zw); return { X: B.cam3.x + (w.x - VW / 2) / sc, Y: B.cam3.y + (w.y - VH / 2) / sc, Z: s.zw - B.cam3.z, R: w.r / sc, H: (w.h || w.r * 1.9) / sc }; }
    if (f && f.from === k && f.src) return lerp3(f.src, home, smooth(0.05, 0.9, f.k));
    return home;
  };
  /* how much a world is shown: the one you are in; in a flight, the one you leave (only at the start) and the one you go to (only at the end). Nothing of the worlds in between */
  const wv = (k) => { const f = B.fly; if (!f) return B.at === k ? 1 : 0; const e = f.e || 0; return k === f.key ? smooth(0.55, 0.95, e) : k === f.from ? 1 - smooth(0.03, 0.3, e) : 0; };
  B.wv = wv;

  /* ───────── frame ───────── */
  const hint = $("#hint"), canBlur = "filter" in g;
  /* the hint flies you on: on the landing to the selector at its end, inside a world to its next stop */
  if (hint) hint.addEventListener("click", () => { const S = NK.scroll; if (!S) return; const P = B.at && B.PLANS[B.at], vh = S.vh;
    let to = S.max; if (P && B.at !== "hub" && NK.stage && NK.stage.name === "exp") { const stops = P.legs.map((l, i) => (l[0] === l[1] ? (P.cum[i] + l[2] / 2) * vh : -1)).filter((y) => y > S.y + 20); to = stops.length ? stops[0] : S.max; }
    NK.goto(Math.min(S.max, to)); });
  /* the dust is drawn from small pre-blurred sprites: a canvas blur per glyph per frame costs a whole layer each time */
  const SPR = new Map(), SPB = 64, SPZ = 160, BL = [0.06, 0.1, 0.18];
  const sprite = (c, hot, lv) => { const k = c + (hot ? 1 : 0) + lv; let e = SPR.get(k); if (e) return e;
    e = document.createElement("canvas"); e.width = e.height = SPZ; const x = e.getContext("2d");
    if (canBlur) x.filter = "blur(" + (BL[lv] * SPB).toFixed(1) + "px)";
    x.font = "400 " + SPB + 'px "Share Tech Mono", ui-monospace, monospace'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = hot ? "#ff1a1a" : "#fff"; x.fillText(c, SPZ / 2, SPZ / 2);
    SPR.set(k, e); return e; };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => SPR.clear());
  /* dust: a few big characters right in front of the camera, out of focus; they stream past in a flight and give the space its depth */
  /* the far sky: far behind everything, a field of fine points thickening along a band (made once per size). It barely moves (the far moves little), so against it
     the stars, the dust and the worlds show how near they are. No haze: the space is black, and only what gives light breaks it */
  const noise2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash(xi, yi, sd), hash(xi + 1, yi, sd), u), lerp(hash(xi, yi + 1, sd), hash(xi + 1, yi + 1, sd), u), v); };
  const fbm = (x, y, sd) => noise2(x, y, sd) * 0.55 + noise2(x * 2.07, y * 2.07, sd + 1) * 0.28 + noise2(x * 4.31, y * 4.31, sd + 2) * 0.17;
  let neb = null, nebKey = "", nebT = 0, deepW = "", deepO = "";
  const deep = document.createElement("canvas"); deep.className = "field deep"; deep.setAttribute("aria-hidden", "true"); sky.parentNode.insertBefore(deep, sky);
  const makeNeb = () => {
    const W = Math.round(VW * 1.7), H = Math.round(VH * 1.7), c = deep; c.width = W; c.height = H; c.style.width = W + "px"; c.style.height = H + "px"; const x = c.getContext("2d"); x.clearRect(0, 0, W, H);
    const n = Math.round((W * H) / 520);
    for (let i = 0; i < n; i++) {
      const u = hash(i, 61, 9), v = hash(i, 62, 9), band = Math.exp(-Math.pow((v - (0.28 + 0.44 * u)) / 0.16, 2)), d = band * (0.35 + 0.65 * smooth(0.35, 0.75, fbm(u * 5, v * 5, 71)));
      if (hash(i, 63, 9) > 0.22 + 0.78 * d) continue;
      x.fillStyle = "rgba(255,255,255," + (0.05 + 0.2 * hash(i, 64, 9) * (0.4 + 0.6 * d)).toFixed(3) + ")"; x.fillRect(u * W, v * H, 1, 1);
    }
    for (let i = 0; i < 34; i++) { const u = hash(i, 65, 9), v = hash(i, 66, 9), a = 0.35 + 0.45 * hash(i, 67, 9); x.fillStyle = (hash(i, 68, 9) > 0.86 ? "rgba(255,60,60," : "rgba(255,255,255,") + a.toFixed(2) + ")"; x.fillRect(u * W - 0.75, v * H - 0.75, 1.5, 1.5); }
    return c;
  };
  const late = [];

  /* the stars: two passes (far ones, then near ones over them), each star one character from a pre-drawn atlas, with a short trail when the camera moves fast */
  const drawStars = (cam, drift, W2, H2, cmx, cmy, cx, cy, fv, MB) => {
    for (let pass = 0; pass < 2; pass++) {
      const SA = NK.charAtlas(pass ? "700" : "400", pass ? 17 : 10, RAMP, FST);   /* (pre-drawn: ~740 fillText a frame held the selector at 55 fps) */
      for (let i = 0; i < N; i++) {
        const s = stars[i]; let tt = (s.z0 + cam + drift) % L_; if (tt < 0) tt += L_; const zc = tt - L_ + 450, sc = P / (P - zc), lx = s.u * W2 - cmx * 0.3, ly = s.v * H2 - cmy * 0.3, x = cx + lx * sc, y = cy + ly * sc;
        if (x < -20 || x > VW + 20 || y < -20 || y > CH + 20) continue;
        const near = clamp(1 + zc / 5200); if ((near > 0.62) !== !!pass) continue;
        const a = (0.1 + 0.62 * near) * (0.45 + 0.55 * s.b); if (a < 0.04) continue;
        const lv = 1 + Math.floor(near * 7 * (0.45 + 0.55 * s.b)), q = Math.round(a * 12);
        if (fv && near > 0.2) {   /* a short trail toward where it just was (never longer than a few characters) */
          const zb = zc - fv.z * MB; if (zb < P * 0.8) { const sb = P / (P - zb); let dx = (lx + fv.x * MB * 0.3) * sb - lx * sc, dy = (ly + fv.y * MB * 0.3) * sb - ly * sc; const ln = Math.hypot(dx, dy);
            if (ln > 2) { const k = Math.min(1, 34 / ln); dx *= k; dy *= k; g.strokeStyle = s.hot ? "rgba(255,26,26,.26)" : "rgba(255,255,255,.15)"; g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x, y); g.stroke(); } } }
  
        SA.put(g, Math.min(9, lv), (s.hot ? 13 : 0) + q, x, y);   /* (kept as drawImage: stars are spread over the whole screen, a GPU copy of all of it costs as much; round 25 measured it again on a phone) */
      }
    }
  };
  /* the pointer's trail: a field of heat (one cell per 4×8 px) that fades every frame; drawn in dense characters in one GPU draw. Once it has faded out (no pointer for a moment) it costs nothing */
  let warm = 0;
  const drawTrail = (t, now, m) => {
    if (m.moved && now - m.at < 450) warm = 45; else if (warm > 0) warm--; else return;
    for (let i = 0; i < heat.length; i++) heat[i] *= 0.9;
    if (!warm) heat.fill(0);
    if (m.moved && now - m.at < 450) { const mc = (m.sx / HC) | 0, mr = (m.sy / HR) | 0, tk = Math.floor(t * 5); for (let dr = -TRR; dr <= TRR; dr++) for (let dc = -TRC; dc <= TRC; dc++) { const c = mc + dc, r = mr + dr; if (c < 0 || c >= hcols || r < 0 || r >= hrows) continue; const d = Math.hypot(dc / TRC, dr / TRR); if (d > 1) continue; const i = r * hcols + c; heat[i] = Math.max(heat[i], (1 - d) * (0.5 + 0.5 * hash(c, r, tk))); } }
    { const A = NK.glyphs(7.5), n = A.n, dw = A.gw / A.d * (HC / A.cw), dh = A.gh / A.d * (HR / A.ch);   /* the pointer's trail, in dense characters */
      const QB = NK.glyphBuf(heat.length * 4); let qm = 0;   /* (round 22: in one GPU draw) */
      for (let i = 0; i < heat.length; i++) { const hv = heat[i]; if (hv < 0.06) continue; const c = i % hcols, r = (i / hcols) | 0, hot = hv > 0.35, row = (hot ? 4 : 0) + (hv < 0.3 ? 0 : hv < 0.55 ? 1 : hv < 0.8 ? 2 : 3);
        QB[qm++] = c * HC; QB[qm++] = r * HR; QB[qm++] = Math.min(n - 1, (hv * n) | 0); QB[qm++] = row; }
      if (qm && !NK.glyphQuads(g, A, QB, qm, HC, HR, VW, VH)) for (let j = 0; j < qm; j += 4) g.drawImage(A.c, QB[j + 2] * A.gw, QB[j + 3] * A.gh, A.gw, A.gh, QB[j], QB[j + 1], dw, dh); }
  };
  const dust = []; for (let i = 0; i < 18; i++) dust.push({ u: hash(i, 7, 3) * 2 - 1, v: hash(i, 8, 3) * 2 - 1, z0: hash(i, 9, 3) * 2600, c: RAMP[4 + ((hash(i, 10, 3) * 5) | 0)], hot: hash(i, 11, 3) > 0.82 });
  let perW = "", porW = "";
  NK.onFrame((t, dt) => {
    if (NK.covered) return;   /* (round 31: under the boss of the chat mode nothing of the flight shows) */
    const S = NK.scroll; if (!S) return; const m = NK.mouse, now = performance.now(), T = reduced ? 0 : t, dtc = Math.min(dt || 0.016, 0.05);
    VW = NK.VW; VH = NK.VH; P = 900 - 330 * B.fov;
    { const pv = P.toFixed(1) + "px"; if (pv !== perW) { perW = pv; view.style.perspective = pv; } }
    const tall = NK.tall; if (tall && ((B.fc = (B.fc || 0) + 1) % 90 === 0)) B.measureC();
    const L = B.sysL();
    { const v = cview(VW / 2, VH / 2); constR0(v); SHAPE.skills[1] = r0a * 1.02; }   /* the constellation is wider than tall on a wide screen, taller on a phone: its name goes under it either way */
    if (!B.fly) layout(now);   /* (held still during a trip: the place it flies to does not move) */
    /* the camera: a trip moves it; else the scroll moves it through the world it is in, and on the selector the pointer leans it a little (so the near and the far show) */
    if (B.fly) stepFly(t, dt); else if (glide) stepGlide(now);
    if (!B.fly) {
      const w = B.at && SPC[B.at] ? SPC[B.at] : SPC.hub, onHub = B.at === "hub" && B.camOv === null, ke = 1 - Math.exp(-dtc * 5);
      const px = onHub && !NK.touch && !m.touch && m.moved ? m.nx * 0.07 * VW : 0, py = onHub && !NK.touch && !m.touch && m.moved ? m.ny * 0.045 * VH : 0;
      B.par.x += (px - B.par.x) * ke; B.par.y += (py - B.par.y) * ke;
      if (B.camOv !== null) { B.cam3.z = B.camOv; B.cam3.x += (B.par.x - B.cam3.x) * ke; B.cam3.y += (B.par.y - B.cam3.y) * ke; }   /* a transition of the stage drives it (straight, in depth) */
      else { B.cam3.z = camAt(S) + (B.at ? w.wz : 0); B.cam3.x = w.vx + B.par.x; B.cam3.y = w.vy + B.par.y; }
    } else { B.par.x *= 0.9; B.par.y *= 0.9; }
    const cam = B.cam3.z; B.cam = cam;
    { const cv = B.cv || (B.cv = { x: 0, y: 0, z: 0, px: B.cam3.x, py: B.cam3.y, pz: cam }), k = 1 - Math.exp(-dtc * 18), id = 1 / Math.max(dtc, 0.008);
      cv.x += ((B.cam3.x - cv.px) * id - cv.x) * k; cv.y += ((B.cam3.y - cv.py) * id - cv.y) * k; cv.z += ((cam - cv.pz) * id - cv.z) * k; cv.px = B.cam3.x; cv.py = B.cam3.y; cv.pz = cam; }
    /* what is shown: in the landing the hero leaves early and the experience waits (the stage lets it in when it is confirmed); in the experience the hero is not part of it */
    const heroG = plan.name === "land" ? 1 - smooth(0.3, 0.58, S.p) : 0, restG = B.restK, ZRe = ZR + NP * PD, cW = camL("work"), cS = camL("skills");
    B.ringVis = smooth(ZR - 600, ZR - 50, cW) * (1 - smooth(ZRe + 60, ZRe + 520, cW)) * wv("work");
    B.contactK = smooth(-1000, -350, Z.contact + camL("hello")) * wv("hello");
    const ck = smooth(ZP - 1100, ZP - 250, cS) * (1 - smooth(ZP + 250, ZP + 900, cS)) * wv("skills"); B.constK = ck;
    B.ringCur = B.ringVis > 0.5 ? clamp(Math.round((cW - ZR) / PD) - 1, -1, NP - 1) : -1;
    NK.decode.gain = reduced ? 1 : smooth(0, 1, (now - NK.startAt - 500) / 1800);
    portrait.ascii = smooth(0.1, 0.85, cam / 1100);
    { const inW = NK.stage && NK.stage.name === "exp" && !FLAT && (B.fly ? B.fly.key !== "hub" : B.at && B.at !== "hub"); if (inW !== B.inWorld) { B.inWorld = inW; html.classList.toggle("in-world", inW); } }   /* the way back to the worlds shows inside one */
    if (hint) { const lnd = NK.stage && NK.stage.name === "landing", hk = lnd ? (NK.touch ? "hint.modesSwipe" : "hint.modes") : NK.touch ? "hint.swipe" : "hint.scroll", ht = hint._t || (hint._t = $("[data-i18n]", hint));   /* round 25: on the landing the scroll leads to the modes, and says so */
      if (ht && ht.dataset.i18n !== hk) { ht.dataset.i18n = hk; ht.textContent = I.t(hk); } }
    if (hint) { const on = !(S.y > 40 || plan.sum < 1 || B.fly); if (hint._on !== on) { hint._on = on; hint.style.opacity = on ? 1 : 0; hint.style.pointerEvents = on ? "" : "none"; hint.tabIndex = on ? 0 : -1; } }
    const cx = VW * (0.5 + m.nx * (tall ? 0.015 : 0.03)), cy = VH * (0.5 + m.ny * (tall ? 0.012 : 0.03));
    /* the selector: how present it is (the camera at its place), its float (stilled while one is pointed at), its names (gone at once when a trip leaves it, back at the end of one to it) */
    B.spinK += ((B.sysHov ? 0 : 1) - B.spinK) * (1 - Math.exp(-dtc * 5)); if (!reduced) B.orb += dtc * L.spin * B.spinK;
    carTick(dtc);   /* the worlds turn on the selector (on their own, or by hand: round 24); they hold still while one is pointed at, and during a trip */
    B.hubK = smooth(ZH - 650, ZH - 150, cam) * (1 - smooth(ZH + 150, ZH + 650, cam)) * (1 - smooth(260, 900, Math.hypot(B.cam3.x - B.par.x, B.cam3.y - B.par.y))) * restG;
    { const f = B.fly, lt = !f ? (B.at === "hub" ? 1 : 0) : f.key === "hub" ? smooth(0.75, 0.98, f.k) : 0; B.labK += (lt - B.labK) * (1 - Math.exp(-dtc * (lt > B.labK ? 6 : 16))); }
    /* round 18: the selector shows the worlds as points round a portal; a world's own object shows only as you fly into it (and in it), alone */
    { const f = B.fly; B.hubP = f ? (f.key === "hub" ? smooth(0.45, 0.95, f.k) : f.from === "hub" ? 1 - smooth(0.04, 0.4, f.k) : 0) : B.at === "hub" ? 1 : 0; }
    const objShow = (k) => { const f = B.fly; if (!f) return B.at === k ? 1 : 0; if (k === f.key) return f.from === "hub" ? smooth(0.06, 0.42, f.k) : smooth(0.25, 0.65, f.k); if (k === f.from) return f.key === "hub" ? 1 - smooth(0.35, 0.8, f.k) : 1 - smooth(0.05, 0.3, f.k); return 0; };
    /* each world's object: one body at its place in the space, seen from the camera; the near ones grow fast as you come, the far ones slowly */
    {
      const f = B.fly, aboutK = B.at === "about" && !f ? S.p : 0;
      if (!B._hy && B._hy !== 0) B._hy = S.y;
      const inA = B.at === "about" && !f; B.hph += (inA ? ((S.y - B._hy) / VH) * 2.6 : 0) + (reduced ? 0 : dt * (inA ? 0.06 : 0.9)); B._hy = S.y;   /* the helix turns with the scroll in its world, and back when you scroll back */
      const R0h = B.sysR(L);
      for (const s of B.sys) {
        const k = s.key, o = B.obj[k], q = place3(k, s.i, now, aboutK, L); OB3[k] = q;
        const zc = q.Z + cam, sc = zc < P * 0.95 ? P / (P - zc) : 20,  ty = (SPC[k] && SPC[k].t) || 0.34;
        o.x = VW / 2 + (q.X - B.cam3.x) * sc; o.y = VH / 2 + (q.Y - B.cam3.y) * sc; o.r = q.R * sc; o.h = q.H * sc; o.zc = zc; o.sc = sc; o.t = ty; o.ph = B.hph;
        o.a = restG * (1 - smooth(140, 560, zc)) * objShow(k); o.lum = lerp(1, 0.42, smooth(-1500, -7200, zc));
        s.th = B.orb + s.i; s.zc = zc; s.sc = o.r / R0h; s.sx = o.x; s.sy = o.y; s.r = o.r; s.a = restG * B.hubP * (B.formA === undefined ? 1 : B.formA);   /* s: the world's point on the selector (round 20: once the ring has formed) */
        s.hx = s.hy = 6; s.up = false; s.oz = B.orbAt(L, s.i)[2];   /* the point's own size; how near it is on its orbit */
      }
      { const pin = B.hubP; if (pin > 0) for (const s of B.sys) { const oa = B.orbAt(L, s.i); s.sx = lerp(s.sx, VW / 2 + oa[0] * VW, pin); s.sy = lerp(s.sy, VH / 2 + oa[1] * VH, pin); }
        for (const s of B.sys) { const z = clamp(((s.oz || 0) + 1) / 2); s.k = 0.56 + 0.44 * Math.pow(z, 1.4); }   /* round 24: how near on the orbit, as a size: the one in front big, the one behind small */ }   /* round 20: on the selector a point flies exactly its orbit round the ring (clear of it) */
      const sk = SPC.skills; B.constScale = sk ? B.obj.skills.sc / sk.scw : 0;   /* how big the constellation is against itself in its world (1 there) */
    }
    {
      const live = B.hubK > 0.5 && !B.fly, ptr = live && !NK.touch && !m.touch && m.moved ? sysAt(m.x, m.y) : null, ae = document.activeElement, fk = live && ae && ae.dataset && ae.dataset.fly ? ae.dataset.fly : null, sh = ptr || fk;
      if (sh !== B.sysHov) { B.sysHov = sh; sysBtns.forEach((b) => b.classList.toggle("on", b.dataset.fly === sh)); }
      if (!!ptr !== sysCur) { sysCur = !!ptr; html.style.cursor = ptr ? "pointer" : ""; }
    }
    { const po = (50 + m.nx * (tall ? 2 : 3)).toFixed(2) + "% " + (50 + m.ny * (tall ? 2 : 3)).toFixed(2) + "%"; if (po !== porW) { porW = po; view.style.perspectiveOrigin = po; } }
    /* the sky */
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, CH); g.textAlign = "center"; g.textBaseline = "middle";
    const drift = reduced ? 0 : t * 26, W2 = (VW / 2) * SP, H2 = (VH / 2) * SP, cmx = B.cam3.x, cmy = B.cam3.y;
    {   /* the far sky (made once per size, a moment after the page is up) */
      const key = VW + "x" + VH; if (key !== nebKey && now - nebT > 400) { nebKey = key; nebT = now; setTimeout(() => { neb = makeNeb(); }, neb ? 120 : 700); }
      const ga = smooth(0.8, 1, restG);   /* it is the experience's: it opens as you arrive in the space (the landing keeps only its stars) */
      if (neb) {
        const ox = Math.round(VW / 2 + m.nx * VW * 0.012 - cmx * 0.035), oy = Math.round(VH / 2 + m.ny * VH * 0.012 - cmy * 0.035), tr = "translate3d(" + (ox - (neb.width >> 1)) + "px," + (oy - (neb.height >> 1)) + "px,0)", op = ga.toFixed(2);
        if (tr !== deepW) { deepW = tr; deep.style.transform = tr; } if (op !== deepO) { deepO = op; deep.style.opacity = op; deep.style.visibility = ga > 0.005 ? "visible" : "hidden"; } B.deep = { x: ox, y: oy };
      }
    }
    const wrapS = (v, lo, hi) => { const w = hi - lo; return lo + ((((v - lo) % w) + w) % w); }, fv = Math.abs(B.cv.z) + Math.abs(B.cv.x) * 0.3 > 500 ? B.cv : null, MB = 0.02;
    { const on = NK.fastScreen && !reduced && Q.tier === 0 && B.at === "hub" && !B.fly && B.camOv === null && B.hubK > 0.98 && B.portal && B.portal.form >= 1, tn = NK.turn(2, 0);
      if (on && !SPL.on) { SPL.a = SPL.b = true; pcOk = false; } else { SPL.a = tn; SPL.b = !tn; } SPL.on = on; }   /* (the first frame draws it all) */
    const starsNow = () => drawStars(cam, drift, W2, H2, cmx, cmy, cx, cy, fv, MB);
    if (SPL.on) onLayer("stars", SPL.b, starsNow); else starsNow();   /* (round 27: its own small function, which the engine can optimize: inside the frame's long function every number of every star became garbage) */
    if (!reduced && Q.tier < 2) {
      const LD = 2600;
      for (const d of dust) {
        let tt = (d.z0 + cam + t * 34) % LD; if (tt < 0) tt += LD; const zc = tt - LD + 640, sc = P / (P - zc), dcx = VW * (0.5 + m.nx * 0.06), dcy = VH * (0.5 + m.ny * 0.06), x = dcx + wrapS(d.u * VW * 0.8 - cmx, -VW * 0.8, VW * 0.8) * sc, y = dcy + wrapS(d.v * VH * 0.8 - cmy, -VH * 0.8, VH * 0.8) * sc;
        if (x < -260 || x > VW + 260 || y < -260 || y > VH + 260) continue;
        const a = 0.1 * smooth(-1900, -300, zc) * (1 - smooth(380, 630, zc)); if (a < 0.006) continue;
        const fs = Math.min(280, 24 * sc), r = Math.min(9, 1.2 + sc * 1.1) / fs, lv = r < 0.075 ? 0 : r < 0.14 ? 1 : 2, w = (fs * SPZ) / SPB;
        g.globalAlpha = clamp(a); g.drawImage(sprite(d.c, d.hot, lv), x - w / 2, y - w / 2, w, w);
      }
      g.globalAlpha = 1;
    }
    const lit = (k) => B.sysHov === k && !B.fly && B.hubK > 0.5;
    drawHub(T, now);
    {   /* each world's object (where it is, how present) */
      const LT = []; for (const k of B.WORLDS) { const o = B.obj[k]; if (OB3[k]) LT.push({ k, x: o.x, y: o.y, zc: o.zc, p: o.a }); }
      B.lights = LT; B.glows = LT.filter((l) => l.p > 0.02).length;
    }
    if (B.constK < 0.03 && (selCat >= 0 || V.yaw || V.pit)) { selCat = -1; selNode = null; V.yaw = V.pit = 0; }
    {
      const O = B.obj, ab = B.at === "about" && !B.fly, os = O.skills, sk = SPC.skills;
      drawConst(t, ck, dt, { ax: os.x + (cx - VW / 2) * ck, ay: os.y + (cy - VH / 2) * ck, base: os.zc, cam: cS, al: os.a * os.lum, lit: lit("skills"), rs: B.constScale, r: os.r });
      if (O.about.a > 0.01) drawHelix(T, O.about, lit("about"), B.hph, ab ? S.p : -1);
      if (O.hello.a > 0.01) drawAudioRing(T, O.hello, lit("hello"), clamp(Math.abs(S.vel) / 2500));
    }
    for (const fn of late) fn(); late.length = 0;   /* the words of the sky, over the objects */
    drawSysFrame(T);
    if (!reduced && Q.tier < 2) {
      drawTrail(t, now, m);   /* (round 27: its own small function; and nothing at all once the trail has faded) */
    }
    /* the worlds' words while they orbit: behind the portal a little dimmer; when two meet, the one further back steps aside (fades, can't be pressed) until they part */
    { const ov = (a, c) => a && c && a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
      for (const s of B.sys) s.ovT = 0;
      for (let i = 0; i < B.sys.length; i++) for (let j = i + 1; j < B.sys.length; j++) { const a = B.sys[i], c = B.sys[j]; if (ov(a.lb, c.lb)) ((a.oz || 0) < (c.oz || 0) ? a : c).ovT = 1; }
      if (B.hubP > 0.05) for (const s of B.sys) if (!clearBox(s.lb)) s.ovT = 2;   /* round 24: words that would touch the ring or leave the screen (passing the sides) fade away */
      for (const s of B.sys) { s.ov = (s.ov || 0) + (Math.min(1, s.ovT) - (s.ov || 0)) * (1 - Math.exp(-dtc * (s.ovT > 1 ? 18 : 9))); } }   /* (out of room: gone quicker) */
    /* the pieces: each at its depth; what is far from the plane in focus goes soft (depth of field); everything within reading distance of a stop stays sharp */
    const dof = !reduced && Q.tier < 2; let labW = 0, labH = 0; WL.length = 0;
    for (const it of items) {
      if (it.sys >= 0) {   /* the names and ways in of the worlds ride on their structure */
        const b = B.sys[it.sys], op = b.a * b.a * B.labK * (1 - 0.92 * B.flyDim) * (1 - (b.ov || 0)) * (0.62 + 0.38 * clamp(((b.oz || 0) + 1) / 2)), vis = op > 0.01;   /* (further, dimmer) */
        if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
        if (!vis && (it.btn || b.a < 0.01)) continue;   /* (a name faded for want of room still keeps its box up to date, so it comes back once there is room) */
        /* the name and the way in stand on the outer side of their structure, the name always first: above it for the upper ones and below it for the others,
           or (phones on their side, short of height) beside it, to the left of the left ones and to the right of the right ones */
        const ss = Math.round((b.k || 1) * 20) / 20;   /* round 23: nearer bigger (in steps, so the words stay crisp) */
        const dim = (q) => { if (!q.hh || now - q.hht > 500) { q.hh = q.el.offsetHeight; q.ww = q.el.offsetWidth; q.hht = now; } return q; };
        const tIt = dim(it.btn ? B.items[it.pair] : it), bIt = it.btn ? dim(it) : null, tH = tIt.hh * ss, tW = tIt.ww * ss, bW = bIt ? bIt.ww : 104, bH = 44;
        /* round 19: the worlds orbit, so their words go where there is room: on phones under the point, centred; elsewhere on the outer side of it */
        /* round 24: on a phone held upright under the point in the front half and over it in the back half (away from the ring); elsewhere beside it, on the side it is on (held
           a little past the middle, so a world passing the front does not flick its words across) */
        if (!it.btn) { const c = b.sx - VW / 2; b.side = Math.abs(c) > 36 || !b.side ? (c < 0 ? -1 : 1) : b.side; b.over = tall ? ((b.oz || 0) < -0.05 ? true : (b.oz || 0) > 0.05 ? false : !!b.over) : false; }
        const G = Math.round(miniR() * 1.24 * (b.k || 1)) + 8, under = tall,   /* (round 40: clear of the world in small) */ over = under && b.over, side = under ? 0 : b.side, gw = Math.max(tW, bW), w0 = it.btn ? bW : tW;
        let dx = under ? 0 : side * (G + w0 / 2); const dy = over ? -(G + bH + tH / 2) + (it.btn ? tH / 2 + bH / 2 - 6 : 0) : under ? G + tH / 2 + (it.btn ? tH / 2 + bH / 2 - 6 : 0) : it.btn ? tH / 2 + bH / 2 - 6 : 0;
        if (under) dx = clamp(b.sx, gw / 2 + 10, VW - gw / 2 - 10) - b.sx;   /* (kept on the screen) */
        if (!it.btn) { labW = Math.max(labW, gw); labH = Math.max(labH, tH); const lm = B.labMax || (B.labMax = { w: 0, h: 0 }); if (labW > lm.w || labH > lm.h) { lm.w = Math.max(lm.w, labW); lm.h = Math.max(lm.h, labH); } }   /* (the words' room, for the orbits) */
        if (!it.btn) it.el.style.zIndex = String(10 + Math.round((b.oz || 0) * 5));   /* (the nearer in front) */
        if (!it.btn) b.lb = over ? [b.sx + dx - gw / 2 - 4, b.sy - G - bH - tH, b.sx + dx + gw / 2 + 4, b.sy - G + 4] : under ? [b.sx + dx - gw / 2 - 4, b.sy + G - 4, b.sx + dx + gw / 2 + 4, b.sy + G + tH + bH] : side > 0 ? [b.sx + G - 4, b.sy - tH / 2 - 4, b.sx + G + gw + 4, b.sy + tH / 2 + bH] : [b.sx - G - gw - 4, b.sy - tH / 2 - 4, b.sx - G + 4, b.sy + tH / 2 + bH];
        if (!vis) continue;
        it.el.style.textAlign = side < 0 ? "right" : "";
        /* whole pixels and a stepped scale: the words stay crisp and a pointer can land on a way in while the orbit drifts; the way in itself keeps its size */
        it.el.style.transform = "translate(-50%,-50%) translate3d(" + Math.round(b.sx - VW / 2 + dx) + "px," + Math.round(b.sy - VH / 2 + dy) + "px,0)" + (it.btn ? "" : " scale(" + ss.toFixed(2) + ")");
        if (!it.btn) WL.push({ b, el: it.el, x: Math.round(b.sx + dx), y: Math.round(b.sy + dy), k: ss, a: op });
        it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.45 && (b.ov || 0) < 0.5 && !B.fly ? "auto" : "none";
        if (it.at) it.at.tick(b.a * NK.decode.gain, T, now, null, 0, 0);
        continue;
      }
      const wo = it.w && SPC[it.w] ? SPC[it.w] : SPC.hub, zc = (tall && it.zt !== null ? it.zt : NK.short && it.zs !== null ? it.zs : it.z) + cam - wo.wz, fi = it.fi, fo = it.fo;
      /* (round 29: on a phone a layer of work the camera passes is gone in a short way: it grew over the next one, half there, its words across the project) */
      const fo0 = tall && it.pdl ? fo * 0.4 : fo, foW = tall && it.pdl ? 150 : 360;
      let op = (1 - smooth(fo0, fo0 + foW, zc)) * smooth(-fi, -fi / 3, zc) * (it.hero ? heroG : restG);
      if (it.pdl) op *= B.ringVis * (B.pdFade === undefined ? 1 : B.pdFade);   /* the ring's layers: only in the work (and fading in after a jump to a project) */
      if (it.w) op *= wv(it.w);   /* and every piece only in its own world */
      if (B.flyDim) op *= 1 - 0.92 * B.flyDim;
      const vis = op > 0.01 && zc > -5200 && zc < 700;
      if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
      if (!vis) continue;
      const ps = tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, w = 1 - Math.min(1, Math.abs(zc) / 900), X = ps[0] * VW + wo.wx - B.cam3.x, Y = ps[1] * VH + Math.sin(t * 0.6 + (it.bobI !== undefined ? it.bobI : it.i) * 1.7) * (it.bobA || 6 * (it.frame ? 1 : 0.7)) + wo.wy - B.cam3.y;
      it.el.style.transform = "translate(" + ps[2] * 100 + "%,-50%) translate3d(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px," + zc.toFixed(1) + "px) rotateY(" + (ps[3] + m.nx * 7 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg) rotateX(" + (-m.ny * 5 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg)" + (it.k !== 1 ? " scale(" + it.k.toFixed(3) + ")" : "");
      it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.6 && Math.abs(zc) < 520 ? "auto" : "none";
      if (dof) { const bl = clamp((Math.abs(zc) - 300) / 260) * 4.5, f = bl > 0.25 ? "blur(" + bl.toFixed(1) + "px)" : ""; if (f !== it.blur) { it.blur = f; it.el.style.filter = f; } }
      if (it.dc) NK.decode.setGroup(it.el, smooth(-fi * 0.85, -fi * 0.22, zc) * (1 - smooth(60, 380, zc)) * NK.decode.gain);
      if (it.art) it.art.draw(T);
      if (it.at) {
        const p = smooth(-fi * 1.11, -fi * 0.333, zc) * (1 - smooth(60, 400, zc)) * NK.decode.gain; let mc = null, mr = 0;
        if (!reduced && m.moved && now - m.at < 450 && op > 0.3 && Math.abs(zc) < 700) { if (!m.touch || !it.rcT || now - it.rcT > 120) { it.rc = it.el.getBoundingClientRect(); it.rcT = now; } const rc = it.rc;   /* (round 25: under a finger the box is read a few times a second, not every frame: a read there forces the layout) */ if (m.sx >= rc.left && m.sx <= rc.right && m.sy >= rc.top && m.sy <= rc.bottom) { mc = Math.floor(((m.sx - rc.left) / rc.width) * it.at.cols); mr = Math.floor(((m.sy - rc.top) / rc.height) * it.at.rows); } }
        it.at.tick(p, T, now, mc, mr, 0);
      }
    }
    if (SPL.on) { SPL.wdt += dtc; onLayer("words", SPL.b, () => { drawWords(SPL.wdt); SPL.wdt = 0; }); } else { SPL.wdt = 0; drawWords(dtc); }   /* the worlds' names, over everything of the sky */
  });
});
})();
