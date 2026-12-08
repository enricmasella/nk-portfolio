/* The flight: camera, the sky of characters, the constellation of skills, and the loop that hangs every item at its depth.
   Three ways to run (see NK.FLAT, NK.tall): wide flight, tall flight (phones), flat page (reduced motion). */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, $$ = NK.$$, B = NK.B;
const { clamp, lerp, smooth, hash, FLAT, reduced, RAMP } = NK;
const world = B.world, view = $("#view"), sk = D.skills, P = 900, Q = NK.quality;

NK.boot(() => {
  NK.decode.gain = reduced ? 1 : 0;
  /* the camera: [from, to, weight]. weight = how much scroll the leg takes, in screens; a leg with equal ends is a hold */
  /* every leg is derived from the depth table (world.js), so moving a stop there moves its camera stop here */
  const Z = B.Z, ZA = -Z.about, ZM = -Z.me, ZH = -Z.hub, ZW = -Z.work, ZC = -Z.card0, ZR = Z.ring, ZS = -Z.skillsWord, ZP = -Z.scap, ZE = -Z.contact, LEG = [
    [0, ZA, 1.0], [ZA, ZA, 0.3],                                                                      /* 0-1  hero → about: the path */
    [ZA, ZM, 0.9], [ZM, ZM, 0.5],                                                                     /* 2-3  → about: a bit more about me */
    [ZM, ZH, 0.9], [ZH, ZH, 0.8],                                                                     /* 4-5  → the system: the three structures together */
    [ZH, ZW, 0.9], [ZW, ZW, 0.45],                                                                    /* 6-7  → WORK: the word holds, alone */
    [ZW, ZC, 0.8], [ZC, ZC + 1000, 0.7], [ZC + 1000, ZC + 2000, 0.7], [ZC + 2000, ZC + 3000, 0.7], [ZC + 3000, ZR, 0.8],   /* 8-12 → the four cards, the ring */
    [ZR, ZR, 1.1],                                                                                    /* 13   the ring */
    [ZR, ZS, 0.9], [ZS, ZS, 0.45],                                                                    /* 14-15 → SKILLS: the word holds, alone */
    [ZS, ZP, 1.1], [ZP, ZP, 1.3], [ZP, ZE, 0.9]                                                       /* 16-18 → the constellation, → contact */
  ];
  const SUM = LEG.reduce((s, l) => s + l[2], 0), CUM = []; { let a = 0; for (const l of LEG) { CUM.push(a); a += l[2]; } }
  /* two ways to fly the same world (stage.js chooses). The landing: the hero, then the mode selector, and the scroll ends there.
     The experience: this same flight without the hero, so it starts at ABOUT and the camera path is the old one from there on.
     ZSEL is where the camera rests at the selector; PUSH is how far a chosen mode pushes it (the explainer), and confirming the experience carries it on to ABOUT. */
  const ZSEL = 560, PUSH = 240;
  const mkPlan = (name, legs) => { const cum = []; let a = 0; for (const l of legs) { cum.push(a); a += l[2]; } return { name, legs, cum, sum: a }; };
  const PLANS = { land: mkPlan("land", [[0, ZSEL, 1.0], [ZSEL, ZSEL, 0.3]]), exp: mkPlan("exp", LEG.slice(1)) };
  let plan = PLANS[NK.entry];
  /* camOv: a camera the stage drives during its transitions (null = the scroll drives it); warp: streaks on the stars; restK: how much of the flight (everything but the hero) is shown */
  Object.assign(B, { LEG, CUM, SUM, PLANS, plan: plan.name, ZSEL, PUSH, cam: 0, camOv: null, warp: 0, restK: plan.name === "exp" ? 1 : 0, ringVis: 0, contactK: 0, constK: 0,
    hubK: 0, sys: ["work", "skills", "hello"].map((key) => ({ key, sx: 0, sy: 0, r: 0, a: 0, zc: -9e3 })), sysHov: null, pan: { x: 0, y: 0 }, fly: null, dolly: 0, dollyT: 0, flyDim: 0 });

  const items = $$(".it", world).map((el, i) => {
    const d = el.dataset, pos = (s) => (s || "0,0,-0.5,0").split(",").map(Number), hero = el.matches(".it--nameL,.it--nameR,.it--frame,.it--rows");
    el.classList.toggle("it--h", hero);   /* the hero belongs to the landing (the flat page hides by this class) */
    return { el, i, z: +d.z, pw: pos(d.pw), pt: pos(d.pt || d.pw), fi: +d.fi || 1350, fo: +d.fo || 120, zt: d.zt === undefined ? null : +d.zt, zs: d.zs === undefined ? null : +d.zs, ps: d.ps ? pos(d.ps) : null, k: 1, vis: true, hero, frame: el.classList.contains("it--frame"), word: el.classList.contains("word"), dc: !!el.querySelector("[data-dc]"), art: null, at: null, hov: 0, g: 1, gT: 1, pdl: el.classList.contains("pdl") };
  });
  $$("[data-art]").forEach((cv) => { const it = items.find((q) => q.el.contains(cv)); if (it) it.art = NK.art(cv, cv.dataset.art); });
  B.items = items;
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
        { key: "nav.about", hash: "about", dock: true, y: at(".it--about") }, { key: "nav.work", hash: "work", dock: true, y: at(".pj") },
        { key: "nav.skills", hash: "skills", dock: true, y: at(".it--scap") }, { key: "nav.contact", hash: "contact", dock: true, y: () => NK.scroll.max }
      ]
    };
    B.setPlan = (name) => { B.plan = name; NK.sections = FS[name]; NK.dock.rebuild(); };
    NK.sections = FS[plan.name];
    NK.dock();
    NK.onFrame((t) => { for (const it of items) if (it.art) { const r = it.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < NK.VH) it.art.draw(reduced ? 0 : t); } });
    return;
  }

  /* ───────── the flight ───────── */
  items.forEach((it) => { if (it.el.dataset.at) { it.at = new B.AT_(it.el, it.el.dataset.at); B.ATs.push(it.at); } });
  /* on a phone the stops that hold several pieces are stacked by their real heights (so no language or font size makes two of them overlap) */
  const stacks = [[".it--about", ".it--tg1", ".it--tg2", ".it--tg3"], [".it--me", ".it--me1", ".it--me2"]].map((g) => g.map((s) => items.find((it) => it.el.matches(s))).filter(Boolean));
  const singles = items.filter((it) => it.el.matches(".pj, .it--contact"));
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
  const yAt = (leg, off = 0) => () => NK.scroll.vh * (plan.cum[leg] + off);
  /* the sections of each plan (leg numbers are those of the experience plan: the old table minus the hero leg); the landing's two are not in the dock, they only name the hash */
  const SECS = {
    land: [{ key: "nav.index", hash: "top", dock: false, y: () => 0 }, { key: "nav.index", hash: "modes", dock: false, y: () => NK.scroll.max }],
    exp: [
      { key: "nav.about", hash: "about", dock: true, y: yAt(0, 0.02) }, { key: "sys.head", hash: "system", dock: false, y: yAt(4, 0.4) }, { key: "nav.work", hash: "work", dock: true, y: yAt(6, 0.02) },
      { key: "nav.project", hash: "project", dock: false, y: yAt(12, 0.5) }, { key: "nav.skills", hash: "skills", dock: true, y: yAt(14, 0.02) },
      { key: "nav.contact", hash: "contact", dock: true, y: () => NK.scroll.max }
    ]
  };
  /* change plan: the legs, the sections (and so the dock) and the length of the page; the caller puts the scroll where it wants it */
  B.setPlan = (name) => { plan = PLANS[name]; B.plan = name; NK.sections = SECS[name]; NK.dock.rebuild(); NK.scroll.remeasure(); };
  NK.sections = SECS[plan.name];
  NK.dock();

  /* ───────── flying into a structure of the system: the camera turns toward it, then flies in to its section (the scroll is locked meanwhile) ───────── */
  const FLY = { work: yAt(12, 0.5), skills: yAt(16, 0.5), hello: () => NK.scroll.max };
  const camAtY = (y) => camAt({ p: clamp(y / Math.max(1, NK.scroll.max)) });
  B.flyTo = (key) => {
    if (B.fly || B.camOv !== null || plan.name !== "exp" || !FLY[key]) return;
    const y1 = clamp(FLY[key](), 0, NK.scroll.max), cam0 = B.cam, cam1 = camAtY(y1), d = B.sysL()[key], dist = Math.abs(cam1 - cam0);
    B.fly = { key, y1, cam0, cam1, px: d.x * NK.VW, py: d.y * NK.VH, t0: performance.now(), dur: reduced ? 1 : clamp(1000 + 0.12 * dist, 1500, 2700), end: 0 };
    html.classList.add("stage-lock"); B.sysHov = null; html.style.cursor = "";
  };
  const stepFly = (now) => {
    const f = B.fly;
    if (f.end) { if (++f.end > 2) { B.camOv = null; B.fly = null; } return; }   /* the scroll has taken over: give it a frame before letting go of the camera */
    const e = clamp((now - f.t0) / f.dur), ez = e * e * e * (e * (e * 6 - 15) + 10), turn = smooth(0, 0.22, e) * (1 - smooth(0.42, 0.85, e));
    B.camOv = lerp(f.cam0, f.cam1, ez); B.pan.x = f.px * turn; B.pan.y = f.py * turn * 0.6;
    B.warp = 0.9 * Math.sin(Math.PI * clamp((e - 0.08) / 0.9)); B.flyDim = smooth(0.12, 0.3, e) * (1 - smooth(0.72, 0.94, e));
    if (e >= 1) { B.camOv = f.cam1; B.pan.x = B.pan.y = 0; B.warp = 0; B.flyDim = 0; html.classList.remove("stage-lock"); NK.goto(f.y1, true); f.end = 1; }
  };
  /* the camera moves through depth at the ring when a project is chosen (ring.js sets dollyT): one even move from where it is */
  let dTw = null, dTlast = 0, dVel = 0;
  const stepDolly = (now, dt) => {
    if (B.dollyT !== dTlast) { dTlast = B.dollyT; dTw = { a: B.dolly, b: B.dollyT, t0: now, dur: reduced ? 1 : clamp(650 + 0.36 * Math.abs(B.dollyT - B.dolly), 650, 1400) }; }
    const was = B.dolly;
    if (dTw) { const e = clamp((now - dTw.t0) / dTw.dur), ez = e * e * e * (e * (e * 6 - 15) + 10); B.dolly = lerp(dTw.a, dTw.b, ez); if (e >= 1) { B.dolly = dTw.b; dTw = null; } }
    dVel = (B.dolly - was) / Math.max(dt, 1e-3);
  };

  /* ───────── sky: ASCII stars streaming toward the camera, and the red heat the pointer leaves ───────── */
  const sky = $("#sky"), g = sky.getContext("2d"), HC = 8, HR = 14, L = 13000, SP = 6.06;
  let VW = 0, VH = 0, CH = 0, dpr = 1, hcols = 0, hrows = 0, heat = new Float32Array(1), N = 0, stars = [];
  const FW = [], FR = []; for (let a = 0; a <= 12; a++) { FW.push("rgba(255,255,255," + (a / 12).toFixed(2) + ")"); FR.push("rgba(255,26,26," + (a / 12).toFixed(2) + ")"); }
  const sizeSky = () => {
    VW = NK.VW; VH = NK.VH; CH = NK.CH; dpr = Q.dpr;
    sky.width = Math.round(VW * dpr); sky.height = Math.round(CH * dpr); sky.style.width = VW + "px"; sky.style.height = CH + "px";
    hcols = Math.ceil(VW / HC); hrows = Math.ceil(CH / HR); heat = new Float32Array(hcols * hrows);
    N = Q.stars; stars = []; for (let i = 0; i < N; i++) stars.push({ u: hash(i, 1, 2) * 2 - 1, v: hash(i, 2, 2) * 2 - 1, z0: -hash(i, 3, 2) * L, b: hash(i, 4, 2), hot: hash(i, 5, 2) > 0.955 });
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
  addEventListener("keydown", (e) => { if (e.key === "Escape" && selCat >= 0 && B.constK > 0.3) { selCat = -1; selNode = null; } });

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
        const al = LK.a * k, br = reduced ? 0 : Math.sin(t * 3.2) * 1.6, bx0 = LK.x0 - br, by0 = LK.y0 - br, bx1 = LK.x1 + br, by1 = LK.y1 + br, L = Math.max(6, Math.min(20, (bx1 - bx0) / 4, (by1 - by0) / 4));
        g.fillStyle = "rgba(255,26,26," + (0.045 * al).toFixed(3) + ")"; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
        g.setLineDash([2, 5]); g.strokeStyle = "rgba(255,26,26," + (0.4 * al).toFixed(3) + ")"; g.strokeRect(bx0, by0, bx1 - bx0, by1 - by0); g.setLineDash([]);
        g.strokeStyle = "rgba(255,26,26," + (0.95 * al).toFixed(3) + ")"; g.lineWidth = 2; g.beginPath();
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

  /* ───────── the system: the three structures float together; the pointer lights one, a click (or its button) flies into it ───────── */
  const SYSN = { work: () => [I.t("nav.work"), D.projects.length], skills: () => [I.t("nav.skills"), sk.worked.reduce((a, w) => a + w[1].length, 0)], hello: () => [I.t("footer.cta"), 0] };
  const sysAt = (x, y) => { let best = null, bd = 1; for (const s of B.sys) { if (s.a < 0.5) continue; const dx = x - s.sx, dy = y - s.sy, q = s.key === "hello" ? Math.hypot(dx / (s.r * 1.12), dy / (s.r * 0.6)) : Math.hypot(dx, dy) / (s.r * 1.06); if (q < bd) { bd = q; best = s.key; } } return best; };
  addEventListener("click", (e) => { if (B.hubK < 0.5 || B.fly || own(e.target)) return; const k = sysAt(e.clientX, e.clientY); if (k) B.flyTo(k); });
  world.addEventListener("click", (e) => { const b = e.target.closest("[data-fly]"); if (b) B.flyTo(b.dataset.fly); });
  const sysBtns = $$("[data-fly]", world);
  let sysCur = false, sysFA = 0, sysFK = null;
  const drawMini = (T, s, lit) => {   /* the constellation, small: the same points and lines, turning slowly */
    let ext = 1; for (const n of nodes) { const e = Math.max(Math.abs(n.x), Math.abs(n.y)); if (e > ext) ext = e; }
    const k = s.r / (ext + 40), yaw = T * 0.16 + 0.6, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(-0.3), sp = Math.sin(-0.3), al = s.a * (lit ? 1 : 0.85);
    for (const n of nodes) { const x1 = n.x * cyw + n.z * syw, z1 = -n.x * syw + n.z * cyw, y2 = n.y * cp - z1 * sp, z2 = n.y * sp + z1 * cp; n.mx = s.sx + x1 * k; n.my = s.sy + y2 * k; n.md = clamp(0.62 + z2 / 1500, 0.3, 1); }
    g.lineWidth = 1; g.setLineDash([]); g.strokeStyle = "rgba(255,255,255," + ((lit ? 0.3 : 0.17) * al).toFixed(3) + ")"; g.beginPath();
    for (const [a, b] of edges) { g.moveTo(a.mx, a.my); g.lineTo(b.mx, b.my); } g.stroke();
    for (const n of nodes) {
      const a = al * n.md;
      if (n.kind === "core") { g.strokeStyle = "rgba(255,26,26," + (0.8 * a).toFixed(3) + ")"; g.beginPath(); g.arc(n.mx, n.my, 5 + 2 * Math.sin(T * 2.2), 0, 6.283); g.stroke(); }
      else if (n.kind === "hub") { g.fillStyle = "rgba(255,26,26," + a.toFixed(3) + ")"; g.fillRect(n.mx - 2.5, n.my - 2.5, 5, 5); }
      else { g.fillStyle = "rgba(255,255,255," + (a * (lit ? 1 : 0.85)).toFixed(3) + ")"; g.fillRect(n.mx - 1.2, n.my - 1.2, 2.4, 2.4); }
    }
  };
  const drawOrbit = (T, s, lit) => {   /* say hello: the wave of the contact, closed into an orbit round its name */
    const rx = s.r, ry = s.r * 0.36, N = NK.tall ? 56 : 72, al = s.a, beat = 0.55 + 0.45 * Math.sin(T * 2.6), tk = ((T * 5) | 0) & 3;
    g.font = "400 " + (NK.tall ? 11 : 12) + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < N; i++) {
      const th = (i / N) * 6.2832 + T * 0.3, sp = Math.pow(Math.max(0, Math.sin(i * 0.52 + T * 7.3) * Math.sin(i * 0.33 - T * 2.1)), 2) * beat * (lit ? 1.5 : 1);
      const w = 0.05 * Math.sin(3 * th + T * 0.9) + 0.035 * Math.sin(5 * th - T * 0.6) + 0.22 * sp, front = 0.5 + 0.5 * Math.sin(th);
      for (let j = 0; j < 3; j++) {
        const rr = 1 + w - j * 0.085, d = j ? (0.42 - j * 0.12) * (0.6 + 0.4 * hash(i, j, tk)) : 1, a = al * d * (0.3 + 0.7 * front) * (lit ? 1 : 0.85); if (a < 0.03) continue;
        const hot = !j && (sp > 0.28 || (lit && front > 0.8));
        g.fillStyle = (hot ? "rgba(255,26,26," : "rgba(255,255,255,") + a.toFixed(3) + ")"; g.fillText(RAMP[Math.min(9, Math.max(1, (d * 9) | 0))], s.sx + Math.cos(th) * rx * rr, s.sy + Math.sin(th) * ry * rr);
      }
    }
  };
  const drawSysFrame = (T) => {   /* the lit structure: the same red frame and name tag as a lit group of the constellation */
    const want = B.sysHov && !B.fly ? B.sysHov : null; if (want) sysFK = want; sysFA += ((want ? 1 : 0) - sysFA) * 0.2; if (sysFA < 0.03 || !sysFK) return;
    const s = B.sys.find((q) => q.key === sysFK), al = sysFA * s.a; if (al < 0.03) return;
    const hx = s.r * 1.1, hy = s.key === "hello" ? s.r * 0.62 : s.r * 1.1, br = reduced ? 0 : Math.sin(T * 3.2) * 1.6, x0 = s.sx - hx - br, y0 = s.sy - hy - br, x1 = s.sx + hx + br, y1 = s.sy + hy + br, L = Math.min(20, hx / 3, hy / 3);
    g.fillStyle = "rgba(255,26,26," + (0.04 * al).toFixed(3) + ")"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = "rgba(255,26,26," + (0.95 * al).toFixed(3) + ")"; g.lineWidth = 2; g.beginPath();
    g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.moveTo(x1 - L, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + L);
    g.moveTo(x1, y1 - L); g.lineTo(x1, y1); g.lineTo(x1 - L, y1); g.moveTo(x0 + L, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - L); g.stroke(); g.lineWidth = 1;
    const [nm, n] = SYSN[sysFK](), txt = nm.toUpperCase() + (n ? "  " + (n < 10 ? "0" : "") + n : ""), fs = NK.tall ? 10 : 11;
    g.font = "700 " + fs + 'px "Space Mono", ui-monospace, monospace'; g.textAlign = "left"; g.textBaseline = "middle";
    const tw = g.measureText(txt).width + 14, th = fs + 9, tx = clamp(x0, 6, VW - tw - 6), ty = y0 - th - 1 < 60 ? y0 + 2 : y0 - th - 1;
    g.fillStyle = "rgba(255,26,26," + (0.96 * al).toFixed(3) + ")"; g.fillRect(tx, ty, tw, th); g.fillStyle = "rgba(0,0,0," + al.toFixed(3) + ")"; g.fillText(txt, tx + 7, ty + th / 2 + 0.5);
  };

  /* ───────── frame ───────── */
  const hint = $("#hint");
  NK.onFrame((t, dt) => {
    const S = NK.scroll; if (!S) return; const m = NK.mouse, now = performance.now(), T = reduced ? 0 : t;
    if (B.fly) stepFly(now); stepDolly(now, dt);
    VW = NK.VW; VH = NK.VH; const cam = B.camOv !== null ? B.camOv : camAt(S), tall = NK.tall; B.cam = cam; if (tall && ((B.fc = (B.fc || 0) + 1) % 90 === 0)) B.measureC();
    /* what is shown: in the landing the hero leaves early and the rest of the flight waits (the stage lets it in when the experience is confirmed); in the experience the hero is not part of it */
    const heroG = plan.name === "land" ? 1 - smooth(0.3, 0.58, S.p) : 0, restG = B.restK;
    B.ringVis = smooth(Z.ring - 600, Z.ring - 50, cam) * (1 - smooth(Z.ring + 50, Z.ring + 500, cam));
    B.contactK = smooth(-1000, -350, B.Z.contact + cam);
    /* the constellation only exists once the word SKILLS has gone by: nothing of it shows through the cards, the ring or the title */
    const ck = (1 - B.ringVis) * (1 - smooth(-150, 330, CZ + cam)) * smooth(ZS + 300, ZS + 900, cam); B.constK = ck * smooth(-4200, -1500, CZ + cam);
    NK.decode.gain = reduced ? 1 : smooth(0, 1, (now - NK.startAt - 500) / 1800);
    portrait.ascii = smooth(0.1, 0.85, cam / 1100);
    if (hint) hint.style.opacity = S.y > 40 ? 0 : 1;
    const cx = VW * (0.5 + m.nx * (tall ? 0.015 : 0.03)), cy = VH * (0.5 + m.ny * (tall ? 0.012 : 0.03));
    /* the system: where each structure is on screen (it is a body at its depth, so flying past it makes it grow and slide out), and which one the pointer is on */
    const dk = B.dolly * B.ringVis;
    B.hubK = smooth(ZH - 650, ZH - 150, cam) * (1 - smooth(ZH + 150, ZH + 650, cam)) * restG;
    { const Ls = B.sysL(); for (const s of B.sys) { const d = Ls[s.key], zc = Z.hub + d.dz + cam, sc = zc < 860 ? P / (P - zc) : 22; s.zc = zc; s.sx = cx + (VW / 2 + d.x * VW - B.pan.x - cx) * sc; s.sy = cy + (VH / 2 + d.y * VH - B.pan.y - cy) * sc; s.r = B.sysR(d) * sc; s.a = smooth(-1300, -450, zc) * (1 - smooth(160, 560, zc)) * restG; } }
    {
      const ptr = B.hubK > 0.5 && !B.fly && !NK.touch && !m.touch && m.moved ? sysAt(m.x, m.y) : null, ae = document.activeElement, fk = B.hubK > 0.5 && !B.fly && ae && ae.dataset && ae.dataset.fly ? ae.dataset.fly : null, sh = ptr || fk;
      if (sh !== B.sysHov) { B.sysHov = sh; sysBtns.forEach((b) => b.classList.toggle("on", b.dataset.fly === sh)); }
      if (!!ptr !== sysCur) { sysCur = !!ptr; html.style.cursor = ptr ? "pointer" : ""; }
    }
    view.style.perspectiveOrigin = (50 + m.nx * (tall ? 2 : 3)).toFixed(2) + "% " + (50 + m.ny * (tall ? 2 : 3)).toFixed(2) + "%";
    /* the sky */
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, CH); g.textAlign = "center"; g.textBaseline = "middle";
    const streak = Math.max(clamp(Math.abs(S.vel) / 8000), B.warp, clamp(Math.abs(dVel) / 2600)) * 0.2, drift = reduced ? 0 : t * 26, camS = cam + dk;
    for (let pass = 0; pass < 2; pass++) {
      g.font = pass ? '700 17px "Space Mono", ui-monospace, monospace' : '400 10px "Space Mono", ui-monospace, monospace';
      for (let i = 0; i < N; i++) {
        const s = stars[i]; let tt = (s.z0 + camS + drift) % L; if (tt < 0) tt += L; const zc = tt - L + 450, sc = P / (P - zc), x = cx + (s.u * (VW / 2) * SP - B.pan.x) * sc, y = cy + (s.v * (VH / 2) * SP - B.pan.y) * sc;
        if (x < -20 || x > VW + 20 || y < -20 || y > CH + 20) continue;
        const near = clamp(1 + zc / 5200); if ((near > 0.62) !== !!pass) continue;
        const a = (0.1 + 0.62 * near) * (0.45 + 0.55 * s.b); if (a < 0.04) continue;
        const lv = 1 + Math.floor(near * 7 * (0.45 + 0.55 * s.b)), q = Math.round(a * 12);
        g.fillStyle = s.hot ? FR[q] : FW[q];
        if (streak > 0.004 && near > 0.2) { g.strokeStyle = s.hot ? "rgba(255,26,26,.35)" : "rgba(255,255,255,.22)"; g.beginPath(); g.moveTo(x, y); g.lineTo(x - (x - cx) * streak, y - (y - cy) * streak); g.stroke(); }
        g.fillText(RAMP[Math.min(9, lv)], x, y);
      }
    }
    if (B.constK < 0.03 && (selCat >= 0 || V.yaw || V.pit)) { selCat = -1; selNode = null; V.yaw = V.pit = 0; }
    drawConst(t, cam, cx, cy, ck, dt);
    if (B.sys[1].a > 0.01) drawMini(T, B.sys[1], B.sysHov === "skills");
    if (B.sys[2].a > 0.01) drawOrbit(T, B.sys[2], B.sysHov === "hello");
    drawSysFrame(T);
    if (!reduced && Q.tier < 2) {
      for (let i = 0; i < heat.length; i++) heat[i] *= 0.9;
      if (m.moved && now - m.at < 450) { const mc = (m.sx / HC) | 0, mr = (m.sy / HR) | 0, tk = Math.floor(t * 5); for (let dr = -4; dr <= 4; dr++) for (let dc = -8; dc <= 8; dc++) { const c = mc + dc, r = mr + dr; if (c < 0 || c >= hcols || r < 0 || r >= hrows) continue; const dd = Math.hypot(dc / 1.9, dr); if (dd < 4) { const i = r * hcols + c, v = (1 - dd / 4) * (0.6 + 0.4 * hash(c, r, tk)); if (v > heat[i]) heat[i] = v; } } }
      g.font = '400 12px "Space Mono", ui-monospace, monospace'; g.textAlign = "center";
      for (let i = 0; i < heat.length; i++) { const hv = heat[i]; if (hv < 0.06) continue; const c = i % hcols, r = (i / hcols) | 0; g.fillStyle = hv > 0.35 ? "rgba(255,26,26," + Math.min(0.9, hv).toFixed(2) + ")" : "rgba(255,255,255," + (hv * 0.8).toFixed(2) + ")"; g.fillText(RAMP[Math.min(9, (hv * 10) | 0)], (c + 0.5) * HC, (r + 0.5) * HR); }
    }
    /* the ASCII titles answer the pointer: is it on one? (a tight box round the cells that are drawn, read from the element as it stands; a finger does not count) */
    let hovIt = null;
    if (!reduced && !NK.touch && !m.touch && m.moved) {
      let bd = 1e9;
      for (const it of items) {
        if (!it.at || it.hero || !it.vis || +it.el.style.opacity < 0.3) continue;
        const rc = it.el.getBoundingClientRect(); if (rc.width < 8) continue;
        const bx = it.at.box, kx = rc.width / it.at.W, ky = rc.height / it.at.H, pad = it.hov > 0.2 ? 34 : 4, l = rc.left + bx.x0 * kx - pad, r = rc.left + bx.x1 * kx + pad, t = rc.top + bx.y0 * ky - pad, b = rc.top + bx.y1 * ky + pad;
        if (m.x >= l && m.x <= r && m.y >= t && m.y <= b) { const d = Math.hypot(m.x - (l + r) / 2, m.y - (t + b) / 2); if (d < bd) { bd = d; hovIt = it; } }
      }
    }
    /* the panels */
    for (const it of items) {
      const zc = (tall && it.zt !== null ? it.zt : NK.short && it.zs !== null ? it.zs : it.z) + cam + dk, fi = it.fi, fo = it.fo; let op = (it.word ? (1 - smooth(150, 520, zc)) * 0.95 * smooth(-1250, -400, zc) * (1 - B.ringVis) : (1 - smooth(fo, fo + 360, zc)) * smooth(-fi, -fi * 0.333, zc)) * (it.hero ? heroG : restG);
      if (it.pdl) { it.g += (it.gT - it.g) * (1 - Math.exp(-Math.min(dt, 0.05) * 9)); op *= it.g * B.ringVis; }   /* the ring's layers: only at the ring, and only the ones in play */
      if (B.flyDim) op *= 1 - 0.92 * B.flyDim;
      const vis = op > 0.01 && zc > -5200 && zc < 700;
      if (vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
      if (!vis) { it.hov = 0; continue; }
      let hs = 0; if (it.at) { const on = it === hovIt ? 1 : 0; it.hov += (on - it.hov) * (1 - Math.exp(-Math.min(dt, 0.05) * (on ? 10 : 3.4))); hs = it.hov * it.hov * (3 - 2 * it.hov); }   /* quick to answer, slow to let go */
      const sc = it.k * (1 - 0.38 * hs), ps = tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, w = 1 - Math.min(1, Math.abs(zc) / 900), X = ps[0] * VW - B.pan.x, Y = ps[1] * VH + Math.sin(t * 0.6 + it.i * 1.7) * 6 * (it.frame ? 1 : 0.7) - B.pan.y;
      it.el.style.transform = "translate(" + ps[2] * 100 + "%,-50%) translate3d(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px," + zc.toFixed(1) + "px) rotateY(" + (ps[3] + m.nx * 7 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg) rotateX(" + (-m.ny * 5 * w * (tall ? 0.6 : 1)).toFixed(2) + "deg)" + (sc < 0.999 ? " scale(" + sc.toFixed(3) + ")" : "");
      it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.6 && Math.abs(zc) < 520 ? "auto" : "none";
      if (it.dc) NK.decode.setGroup(it.el, smooth(-fi * 0.85, -fi * 0.22, zc) * (1 - smooth(60, 380, zc)) * NK.decode.gain);
      if (it.art) it.art.draw(T);
      if (it.at) {
        const p = (it.word ? smooth(-1300, -300, zc) * (1 - smooth(150, 480, zc)) : smooth(-fi * 1.11, -fi * 0.333, zc) * (1 - smooth(60, 400, zc))) * NK.decode.gain; let mc = null, mr = 0;
        if (!reduced && m.moved && now - m.at < 450 && op > 0.3 && Math.abs(zc) < 700) { const rc = it.el.getBoundingClientRect(); if (m.sx >= rc.left && m.sx <= rc.right && m.sy >= rc.top && m.sy <= rc.bottom) { mc = Math.floor(((m.sx - rc.left) / rc.width) * it.at.cols); mr = Math.floor(((m.sy - rc.top) / rc.height) * it.at.rows); } }
        it.at.tick(p, T, now, mc, mr, hs);
      }
    }
  });
});
})();
