/* The flight: camera, the sky of characters, the constellation of skills, and the loop that hangs every item at its depth.
   Three ways to run (see NK.FLAT, NK.tall): wide flight, tall flight (phones), flat page (reduced motion). */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, $$ = NK.$$, B = NK.B;
const { clamp, lerp, smooth, hash, FLAT, reduced, RAMP } = NK;
const world = B.world, view = $("#view"), sk = D.skills, Q = NK.quality;
let P = 900;   /* the lens: 900 px of perspective; a flight opens it wider (B.fov) */

NK.boot(() => {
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
  let plan = PLANS[NK.entry === "exp" ? HASHW[h0] || "hub" : "land"];
  /* camOv: a camera that a flight drives (null = the scroll drives it); warp: streaks on the stars; fov: how much wider the lens is (0..1); roll: the bank of the camera, in degrees;
     restK: how much of the experience is shown (the landing only shows the hero and the selector); at: the world the camera is in */
  Object.assign(B, { PLANS, plan: plan.name, at: plan.name === "land" ? null : plan.name, ZSEL, PUSH, HUB: ZH, cam: 0, camOv: null, warp: 0, fov: 0, roll: 0, restK: plan.name === "land" ? 0 : 1, ringVis: 0, contactK: 0, constK: 0, ringCur: -1,
    hubK: 0, orb: 0, spinK: 1, sys: B.WORLDS.map((key, i) => ({ key, i, sx: 0, sy: 0, r: 0, a: 0, zc: -9e3, sc: 1, th: 0, ox: 0, oy: 0 })), sysHov: null, pan: { x: 0, y: 0 }, fly: null, flyDim: 0,
    obj: Object.fromEntries(B.WORLDS.map((k) => [k, { x: 0, y: 0, r: 0, h: 0, a: 0, ph: 0 }])), hph: 0, ringScale: 0 });

  const items = $$(".it", world).map((el, i) => {
    const d = el.dataset, pos = (s) => (s || "0,0,-0.5,0").split(",").map(Number), hero = el.matches(".it--nameL,.it--nameR,.it--frame,.it--rows");
    el.classList.toggle("it--h", hero);   /* the hero belongs to the landing (the flat page hides by this class) */
    return { el, i, w: d.w || null, sys: d.sys ? B.WORLDS.indexOf(d.sys) : -1, btn: el.classList.contains("it--sysb"), blur: "", z: +d.z, pw: pos(d.pw), pt: pos(d.pt || d.pw), fi: +d.fi || 1350, fo: +d.fo || 120, zt: d.zt === undefined ? null : +d.zt, zs: d.zs === undefined ? null : +d.zs, ps: d.ps ? pos(d.ps) : null, k: 1, vis: true, hero, frame: el.classList.contains("it--frame"), word: el.classList.contains("word"), dc: !!el.querySelector("[data-dc]"), art: null, at: null, hov: 0, g: 1, gT: 1, pdl: el.classList.contains("pdl") };
  });
  $$("[data-art]").forEach((cv) => { const it = items.find((q) => q.el.contains(cv)); if (it) it.art = NK.art(cv, cv.dataset.art); });
  B.items = items;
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
  items.forEach((it) => { if (it.el.dataset.at) { it.at = new B.AT_(it.el, it.el.dataset.at); B.ATs.push(it.at); } });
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

  /* ───────── flights between the selector and the worlds: the camera turns toward the structure and flies into it (and back out of it); the scroll is locked meanwhile ───────── */
  const q5 = (e) => e * e * e * (e * (e * 6 - 15) + 10);
  let glide = null;
  B.travel = (key, instant) => {
    if (!PLANS[key] || key === "land" || NK.stage.name !== "exp" || B.fly) return;
    glide = null;
    if (key === B.at) { if (!instant && key !== "hub") B.glideTo(0); return; }
    if (instant || reduced) { B.camOv = null; B.setPlan(key); NK.goto(0, true); return; }
    const from = B.at, cam0 = B.cam, cam1 = START[key], dist = Math.abs(cam1 - cam0), toHub = key === "hub", body = (from === "hub" || toHub) ? B.sys.find((q) => q.key === (toHub ? from : key)) : null;
    B.fly = { key, from, cam0, cam1, toHub, px: body ? body.ox : 0, py: body ? body.oy : 0, side: body ? Math.sign(body.ox) || 1 : cam1 > cam0 ? 1 : -1, t0: performance.now(), dur: clamp(1300 + 0.16 * dist, 1700, 3000), end: 0, e: 0,
      /* the objects: the one you fly to starts where it is now (on the selector, or far ahead), the one you leave starts where it lives in its world */
      p0: from === "hub" ? Object.assign({}, B.obj[key]) : { x: NK.VW / 2, y: NK.VH * 0.48, r: 4, h: 7.6, a: 0 }, ws: from !== "hub" && B.obj[from] ? Object.assign({}, B.obj[from]) : null, p1: toHub ? hubPose(from) : null };
    html.classList.add("stage-lock"); B.sysHov = null; html.style.cursor = "";
  };
  const stepFly = (now) => {
    const f = B.fly;
    if (f.end) { if (++f.end > 2) { B.camOv = null; B.fly = null; } return; }   /* the scroll has taken over: give it a frame before letting go of the camera */
    const e = clamp((now - f.t0) / f.dur), u = f.toHub ? 1 - e : e; f.e = e; const turn = smooth(0, 0.22, u) * (1 - smooth(0.42, 0.85, u)), bump = Math.sin(Math.PI * e);
    B.camOv = lerp(f.cam0, f.cam1, q5(e)); B.pan.x = f.px * turn; B.pan.y = f.py * turn * 0.6;
    B.fov = 0.9 * bump * bump; B.roll = -f.side * 2.4 * Math.sin(2 * Math.PI * e) * (f.px ? 1 : 0.55);
    B.warp = 0.9 * Math.sin(Math.PI * clamp((e - 0.06) / 0.9)); B.flyDim = smooth(0.1, 0.28, e) * (1 - smooth(0.74, 0.95, e));
    if (e >= 1) { B.camOv = f.cam1; B.pan.x = B.pan.y = 0; B.warp = 0; B.flyDim = 0; B.fov = 0; B.roll = 0; html.classList.remove("stage-lock"); B.setPlan(f.key); NK.goto(0, true); f.end = 1; }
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
  const sky = $("#sky"), g = sky.getContext("2d"), HC = 8, HR = 14, L_ = 13000, SP = 6.06;
  let VW = 0, VH = 0, CH = 0, dpr = 1, hcols = 0, hrows = 0, heat = new Float32Array(1), N = 0, stars = [];
  const FW = [], FR = []; for (let a = 0; a <= 12; a++) { FW.push("rgba(255,255,255," + (a / 12).toFixed(2) + ")"); FR.push("rgba(255,26,26," + (a / 12).toFixed(2) + ")"); }
  const sizeSky = () => {
    VW = NK.VW; VH = NK.VH; CH = NK.CH; dpr = Q.dpr;
    sky.width = Math.round(VW * dpr); sky.height = Math.round(CH * dpr); sky.style.width = VW + "px"; sky.style.height = CH + "px";
    hcols = Math.ceil(VW / HC); hrows = Math.ceil(CH / HR); heat = new Float32Array(hcols * hrows);
    N = Q.stars; stars = []; for (let i = 0; i < N; i++) stars.push({ u: hash(i, 1, 2) * 2 - 1, v: hash(i, 2, 2) * 2 - 1, z0: -hash(i, 3, 2) * L_, b: hash(i, 4, 2), hot: hash(i, 5, 2) > 0.955 });
  };
  NK.onResize(sizeSky); NK.onQuality(sizeSky); sizeSky();

  /* ───────── the constellation of skills (world coordinates around its own centre); one layout for wide screens, one for tall ones ───────── */
  const CW = { hx: 390, hy: 250, hoff: 60, hz: 160, sr: 125, sv: 85, skx: 1.25, sky: 0.9, skz: 1.2, ex: 270, ey: 175, ez: -720, ey0: -40, cx: 0.13, cy: 0 };
  const CT = { hx: 150, hy: 215, hoff: 34, hz: 130, sr: 48, sv: 44, skx: 1.2, sky: 1, skz: 1.2, ex: 150, ey: 150, ez: -720, ey0: -30, cx: 0, cy: -0.045 };
  const html = document.documentElement;
  let nodes = [], edges = [], CZ = B.Z.const, C = CW, selCat = -1, selNode = null, hoverCat = -1, hoverNode = null, chipNode = null;
  const V = { zoom: 1, cx: 0, cy: 0, cz: 0, yaw: 0, pit: 0 };   /* the view: focus zoom, the point it turns around, and what the pointer has dragged */
  const LK = { x0: 0, y0: 0, x1: 0, y1: 0, a: 0, cat: -2 }, LGR = { r: null, cat: -2, n: 0 };   /* the lock: the frame round the lit group, and where its entry sits in the legend */
  B.lock = LK;
  const RET = { lw: 1, a: 0.55, L: 10 }; B.reticle = RET;   /* the focus corners (subtle) */
  const lg = $$("[data-lg] button"), pick = $("[data-pick]");
  const buildConst = () => {
    C = NK.tall ? CT : CW; nodes = []; edges = [];
    const core = { label: "enric", x: 0, y: 0, z: 0, kind: "core", cat: -1, la: 0, use: [] }; nodes.push(core);
    const hubs = sk.worked.map(([key, list], k) => {
      const a = (k * Math.PI * 2) / 6 + 0.3, hub = { label: I.t(key).toLowerCase(), x: Math.cos(a) * C.hx, y: Math.sin(a) * C.hy + (k % 2 ? C.hoff : -C.hoff), z: Math.sin(a * 1.7) * C.hz, kind: "hub", cat: k, key, la: 0, use: [] }; nodes.push(hub); edges.push([core, hub, 0]);
      /* the skills of a group sit evenly on a sphere around their hub, so their names do not pile up */
      list.forEach((s, j) => { const yy = 1 - ((j + 0.5) / list.length) * 2, rr = Math.sqrt(1 - yy * yy), ph = j * 2.39996 + k * 1.3, r = C.sr + hash(k, j, 43) * C.sv; const n = { label: s, x: hub.x + Math.cos(ph) * rr * r * C.skx, y: hub.y + yy * r * C.sky, z: hub.z + Math.sin(ph) * rr * r * C.skz, kind: "skill", cat: k, la: 0, use: D.projects.filter((p) => p.stack.some((q) => q.toLowerCase() === s.toLowerCase())).map((p) => p.name) }; nodes.push(n); edges.push([hub, n, 0]); });
      return hub;
    });
    hubs.forEach((h, i) => edges.push([h, hubs[(i + 1) % hubs.length], 1]));
    const ex = { label: I.t("skills.exploring").toLowerCase(), x: 0, y: C.ey0, z: C.ez, kind: "hub", cat: 6, exp: true, key: "skills.exploring", la: 0, use: [] }; nodes.push(ex); edges.push([core, ex, 2]);
    sk.exploring.forEach((s, j) => { const a = (j * Math.PI * 2) / 5, n = { label: s, x: Math.cos(a) * C.ex, y: Math.sin(a) * C.ey + C.ey0, z: C.ez + Math.sin(a * 2) * 120, kind: "skill", cat: 6, exp: true, la: 0, use: D.projects.filter((p) => p.stack.some((q) => q.toLowerCase() === s.toLowerCase())).map((p) => p.name) }; nodes.push(n); edges.push([ex, n, 2]); });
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
    if (e.key !== "Escape" || e.defaultPrevented || NK.stage.name !== "exp" || B.fly) return;
    if (selCat >= 0 && B.constK > 0.3) { selCat = -1; selNode = null; return; }
    if (B.at === "work" && B.ringCur >= 0 && B.workGo) { B.workGo(-1); return; }
    if (B.at && B.at !== "hub") B.travel("hub");
  });

  const hubOf = (k) => nodes.find((n) => n.kind === "hub" && n.cat === k);
  const drawConst = (t, cam, cx, cy, k, dt) => {
    const base = CZ + cam; if (k < 0.01 || base < -14500 || base > 1600) return;
    const tall = NK.tall, sm = NK.short && VW < 760, small = tall || sm, fsm = sm ? Math.min(clamp((VW - 200) / 640, 0.55, 1), clamp((VH - 110) / 470, 0.5, 1)) : 1, ft = tall && fitC.on, m = NK.mouse;
    /* on a wide screen the cloud grows with the screen; on a phone it follows the free band */
    const zx = small ? 1 : clamp(VW / 1600, 0.7, 1.25), zy = small ? 1 : Math.min(zx, clamp((VH - 150) / 660, 0.7, 1.25));
    /* focus: the view eases to the chosen group (zoom, and the point the cloud turns around) */
    const foc = selCat >= 0, hubF = foc ? hubOf(selCat) : null, ek = 1 - Math.pow(0.9, Math.min(dt || 0.016, 0.05) * 60);
    V.zoom += ((foc ? (tall ? 1.3 : sm ? 1.2 : 1.42) : 1) - V.zoom) * ek; V.cx += ((hubF ? hubF.x : 0) - V.cx) * ek; V.cy += ((hubF ? hubF.y : 0) - V.cy) * ek; V.cz += ((hubF ? hubF.z : 0) - V.cz) * ek;
    const fx = (ft ? fitC.fx : fsm) * zx * V.zoom, fy = (ft ? fitC.fy : fsm) * zy * V.zoom, cyy = ft ? fitC.cy + (cy - VH / 2) : cy + C.cy * VH;
    const yaw = t * 0.06 + cam * 0.0003 + V.yaw + (tall ? 0 : m.nx * 0.3), cyw = Math.cos(yaw), syw = Math.sin(yaw), pit = -0.18 + V.pit + (tall ? 0 : m.ny * 0.1), cp = Math.cos(pit), sp = Math.sin(pit), ox = cx + (sm ? 0.17 : C.cx) * VW;
    let near = null, nd = 30; const le = 0.17 * VW + 150 + (NK.short ? 26 : 0), lsm = 0.04 * VW + Math.min(280, 0.34 * VW) + 10;   /* where the legend ends: wide screens / a phone on its side */
    for (const n of nodes) {
      const dx = n.x - V.cx, dy = n.y - V.cy, dz = n.z - V.cz, x1 = dx * cyw + dz * syw, z1 = -dx * syw + dz * cyw, y2 = dy * cp - z1 * sp, z2 = dy * sp + z1 * cp, zc = z2 + base;
      n.zc = zc; if (zc > 560) { n.sx = 1e5; n.a = 0; continue; }
      const sc = P / (P - zc); n.sc = sc; n.sx = ox + x1 * sc * fx; n.sy = cyy + y2 * sc * fy;
      n.a = smooth(-4200, -1500, zc) * (1 - smooth(260, 540, zc)) * k * smooth(-6, 56, n.sx) * smooth(VW + 6, VW - 56, n.sx);
      if (!small) n.a *= smooth(le - 10, le + 90, n.sx) * smooth(40, 96, n.sy) * smooth(VH, VH - 100, n.sy);   /* nothing under the legend, the bar or the dock */
      else if (ft) n.a *= smooth(fitC.a - 6, fitC.a + 44, n.sy) * smooth(fitC.b + 6, fitC.b - 44, n.sy);   /* a phone: only inside the free band */
      else if (sm) n.a *= smooth(lsm - 14, lsm + 46, n.sx) * smooth(44, 90, n.sy) * smooth(VH - 36, VH - 96, n.sy);   /* a phone on its side: right of the legend, clear of the bar and the dock */
      if (!tall && !drag.moved) { const d = Math.hypot(n.sx - m.x, n.sy - m.y); if (d < nd && n.a > 0.3 && n.kind !== "core") { nd = d; near = n; } }
    }
    hoverNode = chipNode || near;
    const auto = small && selCat < 0 ? Math.floor(t / 2.6) % 7 : -1;
    const hc = selCat >= 0 ? selCat : hoverNode ? hoverNode.cat : hoverCat >= 0 ? hoverCat : auto;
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
      if (LK.a > 0.03 && LK.cat >= 0) {
        const al = LK.a * k, bx0 = LK.x0, by0 = LK.y0, bx1 = LK.x1, by1 = LK.y1, L = Math.max(6, Math.min(RET.L * 1.2, (bx1 - bx0) / 4, (by1 - by0) / 4));
        g.fillStyle = "rgba(255,26,26," + (0.025 * al).toFixed(3) + ")"; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
        g.setLineDash([2, 6]); g.strokeStyle = "rgba(255,26,26," + (0.18 * al).toFixed(3) + ")"; g.strokeRect(bx0, by0, bx1 - bx0, by1 - by0); g.setLineDash([]);
        g.strokeStyle = "rgba(255,26,26," + (RET.a * al).toFixed(3) + ")"; g.lineWidth = RET.lw; g.beginPath();
        g.moveTo(bx0, by0 + L); g.lineTo(bx0, by0); g.lineTo(bx0 + L, by0); g.moveTo(bx1 - L, by0); g.lineTo(bx1, by0); g.lineTo(bx1, by0 + L);
        g.moveTo(bx1, by1 - L); g.lineTo(bx1, by1); g.lineTo(bx1 - L, by1); g.moveTo(bx0 + L, by1); g.lineTo(bx0, by1); g.lineTo(bx0, by1 - L); g.stroke(); g.lineWidth = 1;
        /* its name and how many skills it holds */
        const hubN = hubOf(LK.cat), cnt = LK.cat === 6 ? sk.exploring.length : sk.worked[LK.cat] ? sk.worked[LK.cat][1].length : 0, txt = (hubN ? hubN.label : "").toUpperCase() + "  " + (cnt < 10 ? "0" : "") + cnt, tfs = small ? 10 : 11;
        g.font = "700 " + tfs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = "left"; g.textBaseline = "middle";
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
      const on = hc >= 0 && n.cat === hc, dim = hc >= 0 && !on && n.kind !== "core", al = n.a * (n.exp ? 0.85 : 1) * (dim ? (foc ? 0.12 : 0.22) : 1), s = clamp(n.sc * (small ? 1 : ls), 0.5, 1.7);
      g.fillStyle = on ? "rgba(255,26,26," + al.toFixed(3) + ")" : n.kind === "hub" ? "rgba(255,26,26," + (al * 0.9).toFixed(3) + ")" : "rgba(255,255,255," + al.toFixed(3) + ")";
      if (n.kind === "core") { const r = 7 + 3 * Math.sin(t * 2.2); g.strokeStyle = "rgba(255,26,26," + (0.7 * al).toFixed(3) + ")"; g.beginPath(); g.arc(n.sx, n.sy, r * s, 0, 6.283); g.stroke(); g.fillStyle = "rgba(255,26,26," + al.toFixed(3) + ")"; g.fillRect(n.sx - 2.5, n.sy - 2.5, 5, 5); }
      else if (n.kind === "hub") { g.fillRect(n.sx - 3.5 * s, n.sy - 3.5 * s, 7 * s, 7 * s); if (on) { g.strokeStyle = "rgba(255,26,26," + (al * 0.8).toFixed(3) + ")"; g.strokeRect(n.sx - 7.5 * s, n.sy - 7.5 * s, 15 * s, 15 * s); } }
      else { if (on) { g.fillStyle = "rgba(255,26,26," + (al * 0.22).toFixed(3) + ")"; g.fillRect(n.sx - 6 * s, n.sy - 6 * s, 12 * s, 12 * s); g.fillStyle = "rgba(255,26,26," + al.toFixed(3) + ")"; } g.fillRect(n.sx - 2.2 * s, n.sy - 2.2 * s, 4.4 * s, 4.4 * s); }
      if (n === sel) { g.strokeStyle = "rgba(255,26,26," + al.toFixed(3) + ")"; g.lineWidth = 1.4; g.beginPath(); g.arc(n.sx, n.sy, (n.kind === "hub" ? 9 : 7.5) * s, 0, 6.283); g.stroke(); g.lineWidth = 1; }
    }
    /* the names: most important first (the pointed point, the hubs, the lit group, then the rest nearest first); a name that would land on another one waits */
    const want = [], tag = (n) => (n === sel ? 0 : n.kind === "hub" ? 1 : n.kind === "core" ? 1 : on_(n) ? 2 : 3), on_ = (n) => hc >= 0 && n.cat === hc;
    for (const n of order) { const lit = on_(n) || n === sel; if (n.kind === "skill" && !lit && (small || hc >= 0)) { n.la += (0 - n.la) * 0.3; continue; } want.push(n); }
    want.sort((a, b) => tag(a) - tag(b) || b.zc - a.zc);
    const rects = [], fits = (x0, y0, w, h) => { for (const r of rects) if (x0 < r[2] + 5 && x0 + w > r[0] - 5 && y0 < r[3] + 2 && y0 + h > r[1] - 2) return false; return true; };
    g.textBaseline = "middle"; g.lineJoin = "round";
    for (const n of want) {
      const lit = on_(n) || n === sel, dim = hc >= 0 && !lit && n.kind !== "core" && n.kind !== "hub", s = clamp(n.sc * (small ? 1 : ls), 0.9, 1.25), fs = Math.round((small ? 12 * clamp(s, 0.85, 1.3) * (ft ? clamp(fy * 1.3, 0.82, 1) : 1) : 14 * s) * (n.kind === "hub" ? 0.94 : 1)), lbl = n.kind === "hub" ? n.label.toUpperCase() : n.label;
      const w = lbl.length * fs * 0.6, right = n.sx > VW * (tall ? 0.52 : 0.86) || (!tall && n.sx + 10 + w > VW - 14), x0 = right ? n.sx - 9 * s - w : n.sx + 9 * s, y0 = n.sy - fs * 0.62, ok = fits(x0, y0, w, fs * 1.24) || n === sel;
      if (ok) rects.push([x0, y0, x0 + w, y0 + fs * 1.24]); n.la += ((ok ? 1 : 0) - n.la) * 0.28;
      const a = n.la * n.a * (n.exp ? 0.85 : 1) * (dim ? 0.32 : 1); if (a < 0.03) continue;
      g.font = (n.kind === "hub" || n === sel ? "700 " : "400 ") + fs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = right ? "right" : "left";
      const tx = n.sx + (right ? -9 : 9) * s, ty = n.sy + 0.5;
      g.lineWidth = 3.2; g.strokeStyle = "rgba(0,0,0," + Math.min(0.9, a * 0.95).toFixed(3) + ")"; g.strokeText(lbl, tx, ty); g.lineWidth = 1;
      g.fillStyle = "rgba(255,255,255," + Math.min(1, a * (n.kind === "hub" ? 1 : lit || n.kind === "core" ? 1.05 : 0.97)).toFixed(3) + ")"; g.fillText(lbl, tx, ty);
    }
    /* the name tag of the pointed or chosen point */
    const tn = sel && sel.kind === "skill" && B.constK > 0.4 && sel.a > 0.3 ? sel : null;
    if (tn !== tipNode) { tipNode = tn; if (tn) { tip.innerHTML = tipHTML(tn); tipW = tip.offsetWidth; tipH = tip.offsetHeight; } }
    if (tn) { const above = tn.sy - tipH - 18 > 64, X = clamp(tn.sx - tipW / 2, 8, VW - tipW - 8), Y = above ? tn.sy - tipH - 18 : Math.min(tn.sy + 18, VH - 60 - tipH); tip.style.transform = "translate(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px)"; tip.style.opacity = "1"; } else tip.style.opacity = "0";
  };

  /* ───────── the selector of worlds: four structures standing in space (each at its own height and depth), floating; the pointer lights one (and stills them), a click (or its way in) flies into it.
     Each structure is the world's own object: flying into a world, it grows into the big thing of that world (and shrinks back on the way out) ───────── */
  const SYSN = { about: () => [I.t("nav.about"), 0], work: () => [I.t("nav.work"), D.projects.length], skills: () => [I.t("nav.skills"), sk.worked.reduce((a, w) => a + w[1].length, 0)], hello: () => [I.t("footer.cta"), 0] };
  const SHAPE = { about: [0.62, 1.0], hello: [1.15, 0.5], skills: [1.04, 0.72] };   /* how far the pointer reaches round a structure: [x, y] times its radius (a circle for the others) */
  const sysAt = (x, y) => { let best = null, bd = 1; for (const s of B.sys) { if (s.a < 0.5) continue; const sh = SHAPE[s.key] || [1.06, 1.06], q = Math.hypot((x - s.sx) / (s.r * sh[0]), (y - s.sy) / (s.r * sh[1])); if (q < bd) { bd = q; best = s.key; } } return best; };
  addEventListener("click", (e) => { if (B.hubK < 0.5 || B.fly || own(e.target)) return; const k = sysAt(e.clientX, e.clientY); if (k) B.travel(k); });
  world.addEventListener("click", (e) => { const b = e.target.closest("[data-fly]"); if (b) B.travel(b.dataset.fly); });
  const sysBtns = $$("[data-fly]", world);
  let sysCur = false, sysFA = 0, sysFK = null;
  const rgba = (red, a) => (red ? "rgba(255,26,26," : "rgba(255,255,255,") + clamp(a).toFixed(3) + ")";
  /* about: two strands of characters turning round each other, the rungs between them. o = where and how big (r: its half width is r/2, h: its height); ph = how far it has turned;
     mark (0..1, or -1): the rung of the stop you are at in the world, in red */
  const PAIRS = [["A", "T"], ["T", "A"], ["G", "C"], ["C", "G"]];
  const drawHelix = (T, o, lit, ph, mark) => {
    const h = o.h || o.r * 1.9, w = o.r * 0.5, al = o.a * (lit ? 1 : 0.9), fs = clamp(o.r / 14, 8, 16) | 0, N = clamp(Math.round(h / (fs * 0.98)), 18, 64), tw = 2.45 * (h / Math.max(w, 1)), mk = mark >= 0 ? Math.round(mark * (N - 1)) : -9;
    g.font = "400 " + fs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < N; i++) {
      const v = i / (N - 1), y = o.y - h / 2 + v * h, an = v * tw + ph, on = Math.abs(i - mk) <= 1, ca = Math.cos(an);
      /* the rung between the two strands: dashes, with the pair of bases at its ends (A–T, G–C); it reads best when the strands are apart */
      const x0 = o.x + ca * w, x1 = o.x - ca * w, n = Math.max(1, Math.round(Math.abs(x1 - x0) / (fs * 0.62))), ra = al * (on ? 0.95 : 0.12 + 0.22 * Math.abs(ca)), pr = PAIRS[(hash(i, 3, 7) * 4) | 0];
      if (n > 2) for (let j = 1; j < n; j++) { const end = j === 1 || j === n - 1; g.fillStyle = rgba(on || (lit && i % 4 === 0), ra * (end ? 1.6 : 1)); g.fillText(end && fs >= 10 ? pr[j === 1 ? 0 : 1] : on ? "=" : "-", lerp(x0, x1, j / n), y); }
      for (let k = 0; k < 2; k++) {
        const a = an + k * Math.PI, c = Math.cos(a), x = o.x + c * w, dep = 0.5 + 0.5 * Math.sin(a), lv = 3 + ((dep * 6.9) | 0), hot = on || (k === 1 && i % 6 === 2);
        g.fillStyle = rgba(hot, al * (0.2 + 0.8 * dep)); g.fillText(RAMP[Math.min(9, lv)], x, y);
        if (dep > 0.45) { g.fillStyle = rgba(hot, al * 0.5 * dep); g.fillText(RAMP[Math.min(9, lv - 2)], x + Math.sign(c || 1) * fs * 0.6, y); }   /* the strand is thicker where it is nearer */
      }
    }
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
    const base = CZ + ZP, cp = Math.cos(-0.18), sp = Math.sin(-0.18); let sum = 0, sy = 0;
    for (let a = 0; a < 12; a++) { const cyw = Math.cos(a * 0.5236), syw = Math.sin(a * 0.5236); let mx = 0, my = 0; for (const n of nodes) { if (n.exp) continue; const x1 = n.x * cyw + n.z * syw, z1 = -n.x * syw + n.z * cyw, y2 = n.y * cp - z1 * sp, z2 = n.y * sp + z1 * cp, sc = P0 / (P0 - z2 - base); mx = Math.max(mx, Math.abs(x1 * sc)); my = Math.max(my, Math.abs(y2 * sc)); } sum += mx; sy += my; }
    r0 = Math.max(40, (sum / 12) * v.fx); r0a = clamp(((sy / 12) * v.fy) / r0, 0.4, 2.2); return r0;
  };
  const cpx = () => { const m = NK.mouse, tall = NK.tall; return [VW * (0.5 + m.nx * (tall ? 0.015 : 0.03)), VH * (0.5 + m.ny * (tall ? 0.012 : 0.03))]; };
  B.constPic = { names: 0 };
  const drawConstPic = (t, o, lit, am) => {
    const c0 = cpx(), v = cview(c0[0], c0[1]), R0 = constR0(v), s = o.r / R0, al0 = o.a * am; if (al0 < 0.01) { B.constPic.names = 0; return; }
    const m = NK.mouse, tall = NK.tall, base = CZ + ZP, yaw = t * 0.06 + ZP * 0.0003 + (tall ? 0 : m.nx * 0.3), pit = -0.18 + (tall ? 0 : m.ny * 0.1), cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const z = clamp(s, 0.5, 1), lk = lit ? 1.25 : 1;   /* the points keep a size you can see when it is small */
    for (const n of nodes) {
      const x1 = n.x * cyw + n.z * syw, z1 = -n.x * syw + n.z * cyw, y2 = n.y * cp - z1 * sp, z2 = n.y * sp + z1 * cp, zc = z2 + base, sc = P0 / (P0 - zc);
      n.px = o.x + x1 * sc * v.fx * s; n.py = o.y + y2 * sc * v.fy * s; n.psc = sc; n.pz = zc; n.pa = smooth(-4200, -1500, zc) * (1 - smooth(260, 540, zc)) * al0 * smooth(-6, 56, n.px) * smooth(VW + 6, VW - 56, n.px) * smooth(50, 90, n.py) * smooth(VH - 40, VH - 90, n.py);
    }
    g.lineWidth = 1;
    for (const [a, b, kind] of edges) {
      const al = Math.min(a.pa, b.pa); if (al < 0.02) continue;
      g.setLineDash(kind ? [3 * z, 7 * z] : []); g.strokeStyle = rgba(false, (kind === 2 ? 0.14 : kind === 1 ? 0.2 : 0.3) * al * lk); g.beginPath(); g.moveTo(a.px, a.py); g.lineTo(b.px, b.py); g.stroke();
    }
    g.setLineDash([]);
    const order = nodes.filter((n) => n.pa > 0.02).sort((a, b) => a.pz - b.pz);
    for (const n of order) {
      const al = n.pa * (n.exp ? 0.85 : 1), q = clamp(n.psc * v.ls, 0.5, 1.7) * z;
      if (n.kind === "core") { g.strokeStyle = rgba(true, 0.7 * al); g.beginPath(); g.arc(n.px, n.py, (7 + 3 * Math.sin(t * 2.2)) * q, 0, 6.283); g.stroke(); g.fillStyle = rgba(true, al); g.fillRect(n.px - 2.5 * z, n.py - 2.5 * z, 5 * z, 5 * z); }
      else if (n.kind === "hub") { g.fillStyle = rgba(true, al * 0.9); g.fillRect(n.px - 3.5 * q, n.py - 3.5 * q, 7 * q, 7 * q); }
      else { g.fillStyle = rgba(false, al * lk); g.fillRect(n.px - 2.2 * q, n.py - 2.2 * q, 4.4 * q, 4.4 * q); }
    }
    /* the names: the groups always (as on the real one); the skills come in as it grows */
    const kS = smooth(0.5, 0.85, s), rects = [], fits = (x0, y0, w, h) => { for (const r of rects) if (x0 < r[2] + 4 && x0 + w > r[0] - 4 && y0 < r[3] + 1 && y0 + h > r[1] - 1) return false; return true; };
    const want = order.filter((n) => n.kind !== "skill" || kS > 0.02).sort((a, b) => (a.kind === "skill") - (b.kind === "skill") || b.pz - a.pz);
    let names = 0; g.textBaseline = "middle"; g.lineJoin = "round"; if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
    for (const n of want) {
      const hub = n.kind === "hub" || n.kind === "core", q = clamp(n.psc * v.ls, 0.9, 1.25), fs = Math.max(hub ? 8 : 7, Math.round(14 * q * (n.kind === "hub" ? 0.94 : 1) * s)), lbl = n.kind === "hub" ? n.label.toUpperCase() : n.label;
      const w = lbl.length * fs * 0.6, right = n.px > o.x + R0 * s * 0.55, gap = 9 * Math.max(z, 0.6), x0 = right ? n.px - gap - w : n.px + gap, y0 = n.py - fs * 0.62;
      if (!fits(x0, y0, w, fs * 1.24)) continue; rects.push([x0, y0, x0 + w, y0 + fs * 1.24]);
      const a = n.pa * (n.exp ? 0.85 : 1) * (hub ? 1 : kS); if (a < 0.03) continue; names++;
      g.font = (n.kind === "hub" ? "700 " : "400 ") + fs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = right ? "right" : "left";
      const tx = right ? n.px - gap : n.px + gap;
      g.lineWidth = fs > 10 ? 3.2 : 2.2; g.strokeStyle = "rgba(0,0,0," + Math.min(0.9, a * 0.95).toFixed(3) + ")"; g.strokeText(lbl, tx, n.py + 0.5); g.lineWidth = 1;
      g.fillStyle = rgba(false, Math.min(1, a * (lit || hub ? 1 : 0.9))); g.fillText(lbl, tx, n.py + 0.5);
    }
    B.constPic.names = names;
  };
  /* say hello: the wave of the contact closed into a ring, seen a little from above; each point of it is a bar of a level meter, standing out from the ring.
     The same ring is small on the selector and big round SAY HELLO in its world (the characters grow with it); the front half is brighter than the back */
  const drawAudioRing = (T, o, lit, react) => {
    const rx = o.r, ry = o.r * (o.t || 0.34), fs = clamp(o.r / 26, 8, 16) | 0, step = fs * 0.92, N = clamp(Math.round((Math.PI * (rx + ry) * 0.9) / step), 56, 240), al = o.a * (lit ? 1 : 0.9), beat = 0.55 + 0.45 * Math.sin(T * 2.6), tk = ((T * 5) | 0) & 3, kk = 72 / N, m = NK.mouse;
    const big = clamp((o.r - 120) / 380), Lm = 1 + Math.round(5 * big);   /* how tall a bar can get: a few characters on the selector, up to six round the words */
    g.font = "400 " + fs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < N; i++) {
      const th = (i / N) * 6.2832 + T * 0.12, c = Math.cos(th), sn = Math.sin(th), x0 = o.x + c * rx, y0 = o.y + sn * ry;
      const near = big > 0 ? Math.exp(-Math.pow(Math.hypot(x0 - m.sx, y0 - m.sy) / 240, 2)) : 0;
      const sp = Math.pow(Math.max(0, Math.sin(i * 0.52 * kk + T * 7.3) * Math.sin(i * 0.131 * kk - T * 2.1)), 2) * beat * (0.6 + 1.1 * near + react) * (lit ? 1.4 : 1);
      const lvl = clamp(0.24 + 0.09 * Math.sin(3 * th + T * 0.9) + 0.07 * Math.sin(5 * th - T * 0.6) + 0.95 * sp), n = 1 + Math.round(lvl * (Lm - 1)), front = 0.5 + 0.5 * sn;
      for (let j = 0; j < n; j++) {
        const rr = 1 + (j * step) / rx, d = j ? (0.75 - (j / (Lm + 1)) * 0.55) * (0.6 + 0.4 * hash(i, j, tk)) : 1, a = al * d * (0.32 + 0.68 * front); if (a < 0.03) continue;
        g.fillStyle = rgba((!j && (sp > 0.28 || (lit && front > 0.8))) || (j === n - 1 && n > 2 && sp > 0.4), a); g.fillText(RAMP[Math.min(9, Math.max(1, j ? (d * 9) | 0 : 5 + ((lvl * 4.9) | 0)))], o.x + c * rx * rr, o.y + sn * ry * rr);
      }
    }
  };
  /* the focus corners: thin, faint and short, so they mark without shouting (the same on the selector and round a lit group of the constellation) */
  const drawSysFrame = (T) => {   /* the lit structure: the same red corners as a lit group of the constellation (its name already stands beside it) */
    const want = B.sysHov && !B.fly ? B.sysHov : null; if (want) sysFK = want; sysFA += ((want ? 1 : 0) - sysFA) * 0.2; if (sysFA < 0.03 || !sysFK) return;
    const s = B.sys.find((q) => q.key === sysFK), al = sysFA * s.a; if (al < 0.03) return;
    const sh = SHAPE[s.key] || [1.1, 1.1], hx = s.r * sh[0] + 6, hy = s.r * sh[1] + 6, x0 = s.sx - hx, y0 = s.sy - hy, x1 = s.sx + hx, y1 = s.sy + hy, L = Math.min(RET.L, hx / 4, hy / 4);
    g.strokeStyle = rgba(true, RET.a * al); g.lineWidth = RET.lw; g.beginPath();
    g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.moveTo(x1 - L, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + L);
    g.moveTo(x1, y1 - L); g.lineTo(x1, y1); g.lineTo(x1 - L, y1); g.moveTo(x0 + L, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - L); g.stroke(); g.lineWidth = 1;
  };

  /* ───────── where each world's object is: on the selector (a body in the line-up), and where it lives in its world ───────── */
  const P0 = 900, lp = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), r: lerp(a.r, b.r, k), h: lerp(a.h || a.r * 1.9, b.h || b.r * 1.9, k), a: lerp(a.a, b.a, k), t: lerp(a.t || 0.34, b.t || 0.34, k) });
  /* a body of the line-up seen from the camera at cam (pan: the camera turned aside; cx, cy: the point the view turns round) */
  const bodyAt = (s, L, cam, cx, cy, pan) => {
    const at = L.at[s.i], dz = (L.dz && L.dz[s.i]) || 0, base = P0 / (P0 - L.zm), sc0 = P0 / (P0 - L.zm - dz), fl = (L.fl || 0) * Math.sin(B.orb + s.i * 1.9);
    const ox = (at[0] * NK.VW) / sc0, oy = ((at[1] + fl) * NK.VH) / sc0, zc = Z.hub + L.zm + dz + cam, sc = zc < 860 ? P / (P - zc) : 22;
    return { ox, oy, zc, sc, sx: cx + (NK.VW / 2 + ox - pan.x - cx) * sc, sy: cy + (NK.VH / 2 + oy - pan.y - cy) * sc, r: B.sysR(L) * (s.key === "skills" ? 1.12 / Math.max(1, r0a) : 1) * (sc / base) };
  };
  /* where a body will be when the camera is back on the selector (the end of a flight back) */
  const hubPose = (k) => { const s = B.sys.find((q) => q.key === k), q = bodyAt(s, B.sysL(), ZH, NK.VW / 2, NK.VH / 2, { x: 0, y: 0 }); return { x: q.sx, y: q.sy, r: q.r, h: q.r * 1.9, a: 1 }; };
  /* say hello: the ring stands round the pixel words (measured from the layout, so it is known before the camera gets there) */
  let hw = null, hwAt = 0;
  const helloWP = (now) => {
    const it = singles[0], px = it && $("[data-px]", it.el);
    if (px && (!hw || now - hwAt > 600)) {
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
    if (k === "about") { const r = t ? vw * 0.36 : sh ? vh * 0.36 : Math.min(vh * 0.37, vw * 0.22), z = 1 + 0.1 * aboutK; return { x: vw * (t ? 0.8 : sh ? 0.78 : 0.74), y: vh * (t ? 0.5 : 0.52), r: r * z, h: (t ? vh * 0.6 : r * 1.9) * z, a: 1 }; }
    if (k === "work") { const w = B.ringWP || { x: vw * (t ? 0.5 : 0.7), y: vh * (t ? 0.4 : 0.52), r: t ? Math.min(vw * 0.42, vh * 0.27) : Math.min(vw * 0.25, vh * 0.36) }; return { x: w.x, y: w.y, r: w.r, h: w.r * 1.9, a: 1 }; }
    if (k === "skills") { const c0 = cpx(), v = cview(c0[0], c0[1]), r = constR0(v); return { x: v.x, y: v.y, r, h: r * 1.9, a: 1 }; }   /* exactly where the live one stands */
    return helloWP(now);
  };
  /* how much a world is shown: the one you are in; in a flight, the one you leave (only at the start) and the one you go to (only at the end). Nothing of the worlds in between */
  const wv = (k) => { const f = B.fly; if (!f) return B.at === k ? 1 : 0; const e = f.e || 0; return k === f.key ? smooth(0.55, 0.95, e) : k === f.from ? 1 - smooth(0.03, 0.3, e) : 0; };
  B.wv = wv;

  /* ───────── frame ───────── */
  const hint = $("#hint"), canBlur = "filter" in g;
  /* the dust is drawn from small pre-blurred sprites: a canvas blur per glyph per frame costs a whole layer each time */
  const SPR = new Map(), SPB = 64, SPZ = 160, BL = [0.06, 0.1, 0.18];
  const sprite = (c, hot, lv) => { const k = c + (hot ? 1 : 0) + lv; let e = SPR.get(k); if (e) return e;
    e = document.createElement("canvas"); e.width = e.height = SPZ; const x = e.getContext("2d");
    if (canBlur) x.filter = "blur(" + (BL[lv] * SPB).toFixed(1) + "px)";
    x.font = "400 " + SPB + 'px "Space Mono", ui-monospace, monospace'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = hot ? "#ff1a1a" : "#fff"; x.fillText(c, SPZ / 2, SPZ / 2);
    SPR.set(k, e); return e; };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => SPR.clear());
  /* dust: a few big characters right in front of the camera, out of focus; they stream past in a flight and give the space its depth */
  const dust = []; for (let i = 0; i < 18; i++) dust.push({ u: hash(i, 7, 3) * 2 - 1, v: hash(i, 8, 3) * 2 - 1, z0: hash(i, 9, 3) * 2600, c: RAMP[4 + ((hash(i, 10, 3) * 5) | 0)], hot: hash(i, 11, 3) > 0.82 });
  let rollW = "";
  NK.onFrame((t, dt) => {
    const S = NK.scroll; if (!S) return; const m = NK.mouse, now = performance.now(), T = reduced ? 0 : t;
    if (B.fly) stepFly(now); else if (glide) stepGlide(now);
    VW = NK.VW; VH = NK.VH; P = 900 - 330 * B.fov; view.style.perspective = P.toFixed(1) + "px";
    { const r = Math.abs(B.roll) < 0.005 ? "" : B.roll.toFixed(3); if (r !== rollW) { rollW = r; html.style.setProperty("--roll", (r || 0) + "deg"); html.style.setProperty("--rs", (1 + Math.abs(B.roll) * 0.025).toFixed(4)); } }
    const cam = B.camOv !== null ? B.camOv : camAt(S), tall = NK.tall; B.cam = cam; if (tall && ((B.fc = (B.fc || 0) + 1) % 90 === 0)) B.measureC();
    /* what is shown: in the landing the hero leaves early and the experience waits (the stage lets it in when it is confirmed); in the experience the hero is not part of it */
    const heroG = plan.name === "land" ? 1 - smooth(0.3, 0.58, S.p) : 0, restG = B.restK, ZRe = ZR + NP * PD;
    B.ringVis = smooth(ZR - 600, ZR - 50, cam) * (1 - smooth(ZRe + 60, ZRe + 520, cam)) * wv("work");
    B.contactK = smooth(-1000, -350, Z.contact + cam) * wv("hello");
    const ck = smooth(ZP - 1100, ZP - 250, cam) * (1 - smooth(ZP + 250, ZP + 900, cam)) * wv("skills"); B.constK = ck;
    B.ringCur = B.ringVis > 0.5 ? clamp(Math.round((cam - ZR) / PD) - 1, -1, NP - 1) : -1;
    NK.decode.gain = reduced ? 1 : smooth(0, 1, (now - NK.startAt - 500) / 1800);
    portrait.ascii = smooth(0.1, 0.85, cam / 1100);
    if (hint) hint.style.opacity = S.y > 40 || plan.sum < 1 || B.fly ? 0 : 1;
    const cx = VW * (0.5 + m.nx * (tall ? 0.015 : 0.03)), cy = VH * (0.5 + m.ny * (tall ? 0.012 : 0.03));
    /* the selector of worlds: each structure is a body at its depth in the line-up, so flying past it makes it grow and slide out; they float gently, and still while one is pointed at */
    const L = B.sysL();
    { const c0 = cpx(); constR0(cview(c0[0], c0[1])); SHAPE.skills[1] = r0a * 1.02; }   /* the constellation is wider than tall on a wide screen, taller on a phone: its name goes under it either way */
    B.spinK += ((B.sysHov ? 0 : 1) - B.spinK) * (1 - Math.exp(-Math.min(dt, 0.05) * 5)); if (!reduced) B.orb += Math.min(dt, 0.05) * L.spin * B.spinK;
    B.hubK = smooth(ZH - 650, ZH - 150, cam) * (1 - smooth(ZH + 150, ZH + 650, cam)) * restG;
    for (const s of B.sys) {
      const q = bodyAt(s, L, cam, cx, cy, B.pan); s.th = B.orb + s.i; s.ox = q.ox; s.oy = q.oy; s.zc = q.zc; s.sc = q.sc; s.sx = q.sx; s.sy = q.sy; s.r = q.r;
      s.hx = s.r * (SHAPE[s.key] || [1, 1])[0]; s.hy = s.r * (SHAPE[s.key] || [1, 1])[1]; s.up = false; s.a = smooth(-1300, -450, q.zc) * (1 - smooth(160, 560, q.zc)) * restG;
    }
    /* each world's own object: on the selector it is its body; in its world it is the big thing of the world; in a flight it grows from one to the other (and back) */
    {
      const f = B.fly, E = f ? q5(f.e || 0) : 0, aboutK = B.at === "about" && !f ? S.p : 0;
      if (!B._hy && B._hy !== 0) B._hy = S.y;
      const inA = B.at === "about" && !f; B.hph += (inA ? ((S.y - B._hy) / VH) * 2.6 : 0) + (reduced ? 0 : dt * (inA ? 0.06 : 0.9)); B._hy = S.y;   /* the helix turns with the scroll in its world, and back when you scroll back */
      for (const s of B.sys) {
        const k = s.key, o = B.obj[k], hp = { x: s.sx, y: s.sy, r: s.r, h: s.r * 1.9, a: s.a };
        let p;
        if (!f) p = B.at === k ? WP(k, now, aboutK) : hp;
        else if (f.key === k) p = f.from === "hub" ? lp(f.p0, WP(k, now, 0), E) : Object.assign(lp(f.p0, WP(k, now, 0), E), { a: smooth(0, 0.25, f.e) });
        else if (f.from === k) p = f.toHub ? lp(f.ws, f.p1, E) : Object.assign({}, f.ws, { r: f.ws.r * (1 + 2.2 * E), h: f.ws.h * (1 + 2.2 * E), a: 1 - smooth(0.05, 0.45, f.e) });
        else p = hp;
        o.x = p.x; o.y = p.y; o.r = p.r; o.h = p.h; o.a = clamp(p.a); o.t = p.t || 0.34; o.ph = B.hph;
      }
      { const c0 = cpx(); B.constScale = B.obj.skills.r / constR0(cview(c0[0], c0[1])); }   /* how big the constellation is against the live one (1 in its world) */
    }
    {
      const live = B.hubK > 0.5 && !B.fly, ptr = live && !NK.touch && !m.touch && m.moved ? sysAt(m.x, m.y) : null, ae = document.activeElement, fk = live && ae && ae.dataset && ae.dataset.fly ? ae.dataset.fly : null, sh = ptr || fk;
      if (sh !== B.sysHov) { B.sysHov = sh; sysBtns.forEach((b) => b.classList.toggle("on", b.dataset.fly === sh)); }
      if (!!ptr !== sysCur) { sysCur = !!ptr; html.style.cursor = ptr ? "pointer" : ""; }
    }
    view.style.perspectiveOrigin = (50 + m.nx * (tall ? 2 : 3)).toFixed(2) + "% " + (50 + m.ny * (tall ? 2 : 3)).toFixed(2) + "%";
    /* the sky */
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, CH); g.textAlign = "center"; g.textBaseline = "middle";
    const streak = Math.max(clamp(Math.abs(S.vel) / 8000), B.warp) * 0.2, drift = reduced ? 0 : t * 26;
    for (let pass = 0; pass < 2; pass++) {
      g.font = pass ? '700 17px "Space Mono", ui-monospace, monospace' : '400 10px "Space Mono", ui-monospace, monospace';
      for (let i = 0; i < N; i++) {
        const s = stars[i]; let tt = (s.z0 + cam + drift) % L_; if (tt < 0) tt += L_; const zc = tt - L_ + 450, sc = P / (P - zc), x = cx + (s.u * (VW / 2) * SP - B.pan.x) * sc, y = cy + (s.v * (VH / 2) * SP - B.pan.y) * sc;
        if (x < -20 || x > VW + 20 || y < -20 || y > CH + 20) continue;
        const near = clamp(1 + zc / 5200); if ((near > 0.62) !== !!pass) continue;
        const a = (0.1 + 0.62 * near) * (0.45 + 0.55 * s.b); if (a < 0.04) continue;
        const lv = 1 + Math.floor(near * 7 * (0.45 + 0.55 * s.b)), q = Math.round(a * 12);
        g.fillStyle = s.hot ? FR[q] : FW[q];
        if (streak > 0.004 && near > 0.2) { g.strokeStyle = s.hot ? "rgba(255,26,26,.35)" : "rgba(255,255,255,.22)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (x - cx) * streak, y - (y - cy) * streak); g.stroke(); }
        g.fillText(RAMP[Math.min(9, lv)], x, y);
      }
    }
    if (!reduced && Q.tier < 2) {
      const LD = 2600;
      for (const d of dust) {
        let tt = (d.z0 + cam + t * 34) % LD; if (tt < 0) tt += LD; const zc = tt - LD + 640, sc = P / (P - zc), x = cx + (d.u * VW * 0.8 - B.pan.x * 1.3) * sc, y = cy + (d.v * VH * 0.8 - B.pan.y * 1.3) * sc;
        if (x < -260 || x > VW + 260 || y < -260 || y > VH + 260) continue;
        const a = 0.1 * smooth(-1900, -300, zc) * (1 - smooth(380, 630, zc)); if (a < 0.006) continue;
        const fs = Math.min(280, 24 * sc), r = Math.min(9, 1.2 + sc * 1.1) / fs, lv = r < 0.075 ? 0 : r < 0.14 ? 1 : 2, w = (fs * SPZ) / SPB;
        g.globalAlpha = clamp(a); g.drawImage(sprite(d.c, d.hot, lv), x - w / 2, y - w / 2, w, w);
      }
      g.globalAlpha = 1;
    }
    if (B.constK < 0.03 && (selCat >= 0 || V.yaw || V.pit)) { selCat = -1; selNode = null; V.yaw = V.pit = 0; }
    drawConst(t, cam, cx, cy, ck, dt);
    {
      const O = B.obj, lit = (k) => B.sysHov === k && !B.fly && B.hubK > 0.5, ab = B.at === "about" && !B.fly;
      if (O.about.a > 0.01) drawHelix(T, O.about, lit("about"), B.hph, ab ? S.p : -1);
      if (O.skills.a > 0.01) drawConstPic(t, O.skills, lit("skills"), 1 - B.constK); else B.constPic.names = 0;
      if (O.hello.a > 0.01) drawAudioRing(T, O.hello, lit("hello"), clamp(Math.abs(S.vel) / 2500));
    }
    drawSysFrame(T);
    if (!reduced && Q.tier < 2) {
      for (let i = 0; i < heat.length; i++) heat[i] *= 0.9;
      if (m.moved && now - m.at < 450) { const mc = (m.sx / HC) | 0, mr = (m.sy / HR) | 0, tk = Math.floor(t * 5); for (let dr = -4; dr <= 4; dr++) for (let dc = -8; dc <= 8; dc++) { const c = mc + dc, r = mr + dr; if (c < 0 || c >= hcols || r < 0 || r >= hrows) continue; const d = Math.hypot(dc / 8, dr / 4); if (d > 1) continue; const i = r * hcols + c; heat[i] = Math.max(heat[i], (1 - d) * (0.5 + 0.5 * hash(c, r, tk))); } }
      g.font = '400 12px "Space Mono", ui-monospace, monospace'; g.textAlign = "center";
      for (let i = 0; i < heat.length; i++) { const hv = heat[i]; if (hv < 0.06) continue; const c = i % hcols, r = (i / hcols) | 0; g.fillStyle = hv > 0.35 ? "rgba(255,26,26," + Math.min(0.9, hv).toFixed(2) + ")" : "rgba(255,255,255," + (hv * 0.8).toFixed(2) + ")"; g.fillText(RAMP[Math.min(9, 2 + ((hv * 8) | 0))], c * HC + HC / 2, r * HR + HR / 2); }
    }
    /* the pieces: each at its depth; what is far from the plane in focus goes soft (depth of field); everything within reading distance of a stop stays sharp */
    const dof = !reduced && Q.tier < 2;
    for (const it of items) {
      if (it.sys >= 0) {   /* the names and ways in of the worlds ride on their structure */
        const b = B.sys[it.sys], op = b.a * b.a * (1 - 0.92 * B.flyDim), vis = op > 0.01;
        if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
        if (!vis) continue;
        /* the name and the way in stand on the outer side of their structure, the name always first: above it for the upper ones and below it for the others,
           or (phones on their side, short of height) beside it, to the left of the left ones and to the right of the right ones */
        const sc = clamp(Math.sqrt(b.sc), 0.72, 1.4), ss = Math.round(sc * 50) / 50, gap = NK.short ? 6 : 8;
        const dim = (q) => { if (!q.hh || now - q.hht > 500) { q.hh = q.el.offsetHeight; q.ww = q.el.offsetWidth; q.hht = now; } return q; };
        const tIt = dim(it.btn ? B.items[it.pair] : it), bIt = it.btn ? dim(it) : null, tH = tIt.hh * ss, tW = tIt.ww * ss, bW = bIt ? bIt.ww : 104, bH = 44;
        let dx = 0, dy;
        if (B.sysL().lab === "h") { const side = b.sx < VW / 2 ? -1 : 1, w = Math.max(tW, bW), h = tH + 2 + bH; dx = side * (b.hx + gap + w / 2); dy = it.btn ? h / 2 - bH / 2 : -h / 2 + tH / 2; }
        else if (b.up) dy = it.btn ? -(b.hy + gap + bH / 2) : -(b.hy + gap + bH + 2 + tH / 2);
        else dy = it.btn ? b.hy + gap + tH + 2 + bH / 2 : b.hy + gap + tH / 2;
        /* whole pixels and a stepped scale: the words stay crisp and a pointer can land on a way in while the orbit drifts; the way in itself keeps its size */
        it.el.style.transform = "translate(-50%,-50%) translate3d(" + Math.round(b.sx - VW / 2 + dx) + "px," + Math.round(b.sy - VH / 2 + dy) + "px,0)" + (it.btn ? "" : " scale(" + ss.toFixed(2) + ")");
        it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.6 && !B.fly ? "auto" : "none";
        if (it.at) it.at.tick(b.a * NK.decode.gain, T, now, null, 0, 0);
        continue;
      }
      const zc = (tall && it.zt !== null ? it.zt : NK.short && it.zs !== null ? it.zs : it.z) + cam, fi = it.fi, fo = it.fo;
      let op = (1 - smooth(fo, fo + 360, zc)) * smooth(-fi, -fi / 3, zc) * (it.hero ? heroG : restG);
      if (it.pdl) op *= B.ringVis;   /* the ring's layers: only in the work */
      if (it.w) op *= wv(it.w);   /* and every piece only in its own world */
      if (B.flyDim) op *= 1 - 0.92 * B.flyDim;
      const vis = op > 0.01 && zc > -5200 && zc < 700;
      if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
      if (!vis) continue;
      const ps = tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, w = 1 - Math.min(1, Math.abs(zc) / 900), X = ps[0] * VW - B.pan.x, Y = ps[1] * VH + Math.sin(t * 0.6 + it.i * 1.7) * 6 * (it.frame ? 1 : 0.7) - B.pan.y;
      it.el.style.transform = "translate(" + ps[2] * 100 + "%,-50%) translate3d(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px," + zc.toFixed(1) + "px) rotateY(" + (ps[3] + m.nx * 7 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg) rotateX(" + (-m.ny * 5 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg)" + (it.k !== 1 ? " scale(" + it.k.toFixed(3) + ")" : "");
      it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.6 && Math.abs(zc) < 520 ? "auto" : "none";
      if (dof) { const bl = clamp((Math.abs(zc) - 300) / 260) * 4.5, f = bl > 0.25 ? "blur(" + bl.toFixed(1) + "px)" : ""; if (f !== it.blur) { it.blur = f; it.el.style.filter = f; } }
      if (it.dc) NK.decode.setGroup(it.el, smooth(-fi * 0.85, -fi * 0.22, zc) * (1 - smooth(60, 380, zc)) * NK.decode.gain);
      if (it.art) it.art.draw(T);
      if (it.at) {
        const p = smooth(-fi * 1.11, -fi * 0.333, zc) * (1 - smooth(60, 400, zc)) * NK.decode.gain; let mc = null, mr = 0;
        if (!reduced && m.moved && now - m.at < 450 && op > 0.3 && Math.abs(zc) < 700) { const rc = it.el.getBoundingClientRect(); if (m.sx >= rc.left && m.sx <= rc.right && m.sy >= rc.top && m.sy <= rc.bottom) { mc = Math.floor(((m.sx - rc.left) / rc.width) * it.at.cols); mr = Math.floor(((m.sy - rc.top) / rc.height) * it.at.rows); } }
        it.at.tick(p, T, now, mc, mr, 0);
      }
    }
  });
});
})();
