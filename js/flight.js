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
     each a short flight of its own. ZSEL is where the camera rests at the mode selector; PUSH is how far a chosen mode pushes it (its picture comes to the middle);
     confirming the experience carries it on, through space, to the hub. */
  const Z = B.Z, ZH = -Z.hub, ZA = -Z.about, ZA1 = -Z.about1, ZB = -Z.band, ZD = -Z.duel, ZR = Z.ring, PD = B.PD, ZP = -Z.scap, ZE = -Z.contact, ZSEL = 560, PUSH = 240, NP = D.projects.length;
  const mkPlan = (name, legs) => { const cum = []; let a = 0; for (const l of legs) { cum.push(a); a += l[2]; } return { name, legs, cum, sum: a }; };
  const workLegs = [[ZR, ZR, 0.45]]; for (let k = 0; k < NP; k++) workLegs.push([ZR + k * PD, ZR + (k + 1) * PD, 0.6], [ZR + (k + 1) * PD, ZR + (k + 1) * PD, 0.45]);
  const PLANS = {
    land: mkPlan("land", [[0, ZSEL, 1.0], [ZSEL, ZSEL, 0.3]]), hub: mkPlan("hub", [[ZH, ZH, 0.2]]),
    about: mkPlan("about", [[ZA, ZA, 0.4], [ZA, ZA1, 0.8], [ZA1, ZA1, 0.4], [ZA1, ZB, 0.8], [ZB, ZB, 0.5], [ZB, ZD, 0.8], [ZD, ZD, 0.5]]), work: mkPlan("work", workLegs), skills: mkPlan("skills", [[ZP, ZP, 0.5]]), hello: mkPlan("hello", [[ZE, ZE, 0.5]])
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
    return { el, i, w: d.w || null, sys: d.sys ? B.WORLDS.indexOf(d.sys) : -1, btn: el.classList.contains("it--sysb"), blur: "", z: +d.z, pw: pos(d.pw), pt: pos(d.pt || d.pw), fi: +d.fi || 1350, fo: +d.fo || 120, zt: d.zt === undefined ? null : +d.zt, zs: d.zs === undefined ? null : +d.zs, ps: d.ps ? pos(d.ps) : null, k: 1, vis: true, lean: +d.lean || 0, hero, frame: el.classList.contains("it--frame"), word: el.classList.contains("word"), dc: !!el.querySelector("[data-dc]"), art: null, at: null, hov: 0, g: 1, gT: 1, pdl: el.classList.contains("pdl") };
  });
  $$("[data-art]").forEach((cv) => { const it = items.find((q) => q.el.contains(cv)); if (it) it.art = NK.art(cv, cv.dataset.art); });
  B.items = items;
  items.forEach((it, j) => { if (it.sys >= 0) it.pair = items.findIndex((q) => q.sys === it.sys && q.btn !== it.btn); });   /* each way in knows its name, and each name its way in */
  let lastKey = 0, lastPtr = 0;   /* (whether the last thing you did was with the keyboard: then the focus goes where you go) */
  addEventListener("keydown", () => { lastKey = performance.now(); }, true);
  addEventListener("pointerdown", () => { lastPtr = performance.now(); }, true);
  const toHead = (key) => { const h = $('[data-head="' + key + '"]', world); if (h) { try { h.focus({ preventScroll: true }); } catch (e) {} } };
  /* ───────── flat page: normal flow, nothing flies ───────── */
  if (FLAT) {
    $('[data-head="hub"]', world).hidden = true;   /* (there is no selector of worlds here: a heading of nothing) */
    for (const [k, to] of [["work", ".it--pd"], ["skills", ".it--scap"]]) $(to, world).prepend($('[data-head="' + k + '"]', world));   /* (loose in the world they all sat at the top of the page: a screen reader or a magnifier that follows the focus went up there) */
    new NK.Portrait($("[data-frame]"));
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
    B.travel = (k) => { const h = { hub: "about", about: "about", work: "work", skills: "skills", hello: "contact" }[k], s = FS.exp.find((q) => q.hash === h); if (s) NK.goto(s.y()); if (lastKey > lastPtr) toHead(k === "hub" ? "about" : k); };
    FS.exp.forEach((s) => { s.go = () => B.travel(s.hash === "contact" ? "hello" : s.hash); });
    B.arrived = () => { if (lastKey > lastPtr) toHead("about"); };
    B.glideTo = (y) => NK.goto(y); B.workY = (k) => { const e = $$(".it--pd", world)[Math.max(0, k)]; return e ? e.getBoundingClientRect().top + scrollY - 70 : 0; };
    NK.sections = fsOf(plan.name);
    NK.dock();
    NK.onFrame((t) => { for (const it of items) if (it.art) { const r = it.el.getBoundingClientRect(); if (r.bottom > 0 && r.top < NK.VH) it.art.draw(reduced ? 0 : t); } });
    return;
  }

  /* ───────── the flight ───────── */
  for (const it of items) if (it.el.dataset.at) { it.at = new B.AT_(it.el, it.el.dataset.at); B.ATs.push(it.at); if (it.at.key === "about") { it.title = true; it.at.cv.style.visibility = "hidden"; } await NK.pause(); }   /* (round 26: one piece of ASCII type at a time, the browser breathes between them) */
  /* on a phone the stops that hold several pieces are stacked by their real heights (so no language or font size makes two of them overlap) */
  const stacks = [[".it--about", ".it--me1"], [".it--tg1"], [".it--band"], [".it--duel"]].map((g) => g.map((s) => items.find((it) => it.el.matches(s))).filter(Boolean));
  const singles = items.filter((it) => it.el.matches(".it--contact"));
  B.stack = () => {
    items.forEach((it) => { if (!singles.includes(it)) it.k = 1; });   /* (contact finds its own size: helloWP) */
    if (!NK.tall) {
      if (NK.short) for (const s of [".it--me1", ".it--tg1"]) {   /* (on its side: between the title, or the buttons at the top, and the dock) */
        const it = items.find((q) => q.el.matches(s)), VH = NK.VH, dock = ($("#dock") || {}).offsetHeight || 44, top = s === ".it--me1" ? VH * 0.42 : 52, bot = VH - dock - 6, h = it.el.offsetHeight;
        it.k = clamp((bot - top) / h, 0.72, 1); it.ps[1] = ((top + bot) / 2 - VH / 2) / VH; }
      if (B.measureC) B.measureC(); return; }
    const VH = NK.VH, dock = ($("#dock") || {}).offsetHeight || 44, top = VH < 720 ? 90 : 66, bot = VH - dock - 14, gap = VH < 720 ? 10 : 16, avail = bot - top;
    stacks.forEach((its) => {
      const foot = 52, low = its[0].title && VH < 720 ? 14 : 0;   /* (they stay over the two buttons at the bottom; on a low phone, the title clear of the logo) */
      const hs = its.map((it) => it.el.offsetHeight), sum = hs.reduce((a, b) => a + b, 0) || 1, k = clamp((avail - foot - low - gap * (its.length - 1)) / sum, 0.72, 1), total = sum * k + gap * (its.length - 1);
      let y = Math.max(top + low, (top + bot - foot - total) / 2);
      its.forEach((it, i) => { const h = hs[i] * k; it.k = k; it.pt[1] = (y + h / 2 - VH / 2) / VH; y += h + gap; });
    });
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
  B.setPlan = (name) => { const was = plan.name; plan = PLANS[name]; B.plan = name; B.at = name === "land" ? null : name; NK.sections = SECS[name]; if ((was === "land") !== (name === "land")) NK.dock.rebuild(); heads(); NK.scroll.remeasure(); };
  /* a screen reader finds the headings of the place you are in, and not those of the worlds you have left */
  const heads = () => $$("[data-head],[data-sub]", world).forEach((h) => { h.hidden = (h.dataset.head || h.dataset.sub) !== B.at; }); heads();
  B.workY = (k) => (k < 0 ? 0 : NK.scroll.vh * (PLANS.work.cum[2 + 2 * k] + 0.225));
  NK.sections = SECS[plan.name];
  NK.dock();

  /* ───────── trips: from one screen to another. What you see comes apart into grains and they build the screen you go to, each pair of screens in its own way, and the way
     back is the same one backwards (js/dust.js). Here: the pictures of the two screens (photo), the camera, which flies from one to the other and is seen in the stars,
     and what is written on the page, which goes out in one and comes in in the other. The scroll is locked meanwhile.
     Where there is no WebGL2 the camera flies there by itself, on a soft spring, and the objects are where they are and grow as you come near (stepFly) ───────── */
  const q5 = (e) => e * e * e * (e * (e * 6 - 15) + 10);
  let glide = null;
  /* arriving says where you are (and, after a trip made from the keyboard, the focus goes to the world's heading) */
  const live = document.createElement("p"); live.className = "sr"; live.setAttribute("aria-live", "polite"); live.setAttribute("role", "status"); live.dataset.live = ""; document.body.appendChild(live);
  const HEAD = { hub: "sys.head", about: "nav.about", work: "nav.work", skills: "nav.skills", hello: "nav.contact" };
  const arrived = (key, kb) => {
    live.textContent = I.t(HEAD[key] || "sys.head");
    if (kb) toHead(key);
  };
  B.arrived = (key) => arrived(key, lastKey > lastPtr);
  /* per axis: how stiff the camera's spring is, and how far behind its target the target lags (sideways a little quicker than in depth) */
  const AX = [["x", 7.5, 0.12], ["y", 7.5, 0.12], ["z", 6.5, 0.15]];
  const v3 = (o) => ({ x: o.x, y: o.y, z: o.z }), len3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  B.travel = (key, instant) => {
    if (!PLANS[key] || key === "land" || NK.stage.name !== "exp") return;
    glide = null;
    const f = B.fly;
    if (!instant && (f ? f.dust : !reduced && NK.dust.ok())) { if (f || key !== B.at) trip(key); else if (key !== "hub") B.glideTo(0); return; }
    if (f) {   /* in the middle of a trip: go there instead, from here, at the speed it has (the world you were heading to is now the one you leave) */
      if (f.end || key === f.key) return;
      const old = f.key; f.from = key === f.from || f.k > 0.5 ? old : f.from; f.key = key; f.dst = B.view(key); f.g = v3(f.p); f.d0 = Math.max(1, len3(f.dst, f.p)); f.k = f.e = 0;
      f.src = objNow(f.from); f.kb = lastKey > lastPtr; return;
    }
    if (key === B.at) { if (!instant && key !== "hub") B.glideTo(0); return; }
    if (instant || reduced) { B.camOv = null; B.setPlan(key); NK.goto(0, true); arrived(key, false); return; }
    const p = v3(B.cam3), dst = B.view(key);
    B.fly = { key, from: B.at || "hub", p, v: { x: 0, y: 0, z: 0 }, g: v3(p), dst, d0: Math.max(1, len3(dst, p)), k: 0, e: 0, end: 0, t0: performance.now(), kb: lastKey > lastPtr, src: objNow(B.at) };
    B.camOv = p.z; html.classList.add("stage-lock"); B.sysHov = null; html.style.cursor = ""; if (NK.sfx) NK.sfx.trip(key === "hub" ? -1 : 1, 1600);
  };
  /* key: a world, or "hero" (the start). In the middle of a trip: the screen you came from is the same way backwards; any other starts from the grains as they are now.
     cams: where the camera of each screen stands, so its words stay in their place while the stars go by; old: words still going out from a trip that was turned aside */
  const trip = (B.trip = (key, at) => {
    const D = NK.dust, f = B.fly, kb = lastKey > lastPtr, view = (k) => (k === "hero" ? { x: 0, y: 0, z: 0 } : body(k) ? { x: 0, y: 0, z: ZSEL + PUSH } : B.view(k)); glide = null;
    if (f && (f.end || D.phase < 2)) { f.next = key; return; }
    if (f && key === f.key) return;
    if (f && key === f.from && D.pure) { D.turn(); f.from = f.key; f.key = key; f.k = f.e = D.k; f.kb = kb; const p = f.p0; f.p0 = f.p1; f.p1 = p; return; }
    const from = f ? "" : at || B.at || (NK.scroll.p > 0.3 ? "sel" : "hero"), p0 = v3(B.cam3), p1 = view(key), old = {}, cams = {};
    if (f) { for (const k in f.cams) { cams[k] = f.cams[k]; old[k] = wv(k); } D.snap(layer()); } else { cams[from] = p0; photo(""); }
    cams[key] = p1; if (key === "hub") cams.hub = p1;
    if (!D.start(from, LY)) return;
    NK.mouse.hold = true; B.fly = { dust: true, key, from, k: 0, e: 0, end: 0, kb, p0, p1, cams, old };
    B.camOv = p0.z; html.classList.add("stage-lock"); B.sysHov = null; html.style.cursor = "";
  });
  const stepTrip = (now) => {
    const f = B.fly, D = NK.dust;
    if (f.end) { D.step(now); if (++f.end > 2) { const nx = f.next; B.camOv = null; B.fly = null; NK.mouse.hold = false; D.stop(); formed(); if (NK.stage.name !== "exp") NK.stage.settle(f.key); if (nx) (nx === "hero" ? NK.stage.home : B.travel)(nx); } return; }   /* (the scroll takes the camera over: it needs a frame) */
    if (D.phase === 0) { photo(f.key); D.aim(f.key, LY, { W: VW, H: VH, from: middle(f.from), to: middle(f.key) }); }
    D.step(now); f.k = f.e = D.k; const e = f.from ? q5(f.k) : f.k * (2 - f.k); for (const a of ["x", "y", "z"]) B.cam3[a] = lerp(f.p0[a], f.p1[a], e); B.camOv = B.cam3.z;
    B.restK = home0(f.key) ? 1 - smooth(0.25, 0.9, f.k) : home0(f.from) ? smooth(0.1, 0.75, f.k) : B.restK + (1 - B.restK) * f.k;
    if (f.next && D.phase >= 2 && !D.done) { const nx = f.next; f.next = null; (nx === "hero" ? NK.stage.home : trip)(nx); return; }
    if (D.done) { f.k = f.e = 1; f.end = 1; if (f.key !== "sel") { if (NK.stage.name === "exp") html.classList.remove("stage-lock"); B.setPlan(home0(f.key) ? "land" : f.key); NK.goto(body(f.key) ? NK.scroll.max : 0, true); } if (!home0(f.key)) arrived(f.key, f.kb); }
  };
  const body = (k) => k === "chat" || k === "simple", home0 = (k) => k === "hero" || k === "sel" || body(k);   /* (body: a mode, by its body in the middle of the screen: js/stage.js, open) */
  /* a trip does not outlive its size: it ends where it was going */
  const endTrip = () => { const f = B.fly; if (f && f.dust && !f.end) { if (NK.dust.phase < 2) NK.dust.phase = 3; NK.dust.k = 1; NK.dust.done = true; } }; NK.onResize(endTrip); NK.onQuality(endTrip);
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
    N = Q.stars; stars = []; for (let i = 0; i < N; i++) stars.push({ u: hash(i, 1, 2) * 2 - 1, v: hash(i, 2, 2) * 2 - 1, z0: -hash(i, 3, 2) * L_, b: hash(i, 4, 2), hot: hash(i, 5, 2) > 0.955, c: 1 });   /* c: how lit it is (clearWords) */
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
  const V = { zoom: 1, cx: 0, cy: 0, cz: 0, yaw: 0, pit: 0, spin: 0, turn: 1, fit: 1, fk: "", fr: 1, hand: false, front: -1 }; B.constV = V;   /* the view: focus zoom, the point it turns around, and what the pointer has dragged */
  const LK = { x0: 0, y0: 0, x1: 0, y1: 0, a: 0, cat: -2 }, LGR = { r: null, cat: -2, n: 0 };   /* the lock: the frame round the lit group, and where its entry sits in the legend */
  B.lock = LK;
  const RET = { lw: 0.6, a: 0.45, L: 6 }; B.reticle = RET;   /* the focus corners (subtle) */
  const lg = $$("[data-lg] button"), pick = $("[data-pick]");
  /* the skills of a group in short lines, to read them under its name without choosing it (wide screens) */
  const TECHW = 24, TFS = 13, TLH = 18, wrapTech = (list) => { const out = [""]; for (const s of list) { const i = out.length - 1, j = out[i] ? out[i] + " · " + s : s; if (j.length <= TECHW) out[i] = j; else out.push(s); } return out; };
  const buildConst = () => {
    C = NK.tall ? CT : CW; nodes = []; edges = [];
    const CORE = 4, own = NK.tall || NK.short, core = { label: "enric", x: 0, y: own ? ((CORE / 7) * 2 - 1) * C.hy * (NK.tall ? 1 : 1.2) : 0, z: 0, kind: "core", cat: -1, la: 0, use: [] }; nodes.push(core);
    /* (on a phone the core has a height of its own between two categories, so no name crosses it) */
    /* round 19: the categories stand on a slow spiral round the vertical axis, each at its own height, so as the cloud turns no two names ever meet; the skills of a
       category sit on a small sphere round it and only show when it is chosen */
    const cats = sk.worked.map(([key, list], k) => ({ key, list, k, exp: false })).concat([{ key: "skills.exploring", list: sk.exploring, k: 6, exp: true }]), NC = cats.length;
    const hubs = cats.map(({ key, list, k, exp }, q) => {
      const v = own ? (q < CORE ? q : q + 1) / NC : q / (NC - 1), y = (v * 2 - 1) * C.hy * (NK.tall ? 1 : 1.2), a = q * 2.39996 + 0.4, rr = C.hx * (0.62 + 0.16 * Math.sin(q * 1.3 + 0.5));
      const hub = { label: I.t(key).toLowerCase(), x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, kind: "hub", cat: k, key, exp, la: 0, use: [], cnt: list.length, tech: wrapTech(list), tl: 0.5 + 0.7 * hash(k, 5, 47) * (k % 2 ? 1 : -1) }; nodes.push(hub); edges.push([core, hub, exp ? 2 : 0]);
      list.forEach((s, j) => { const yy = 1 - ((j + 0.5) / list.length) * 2, r2 = Math.sqrt(1 - yy * yy), ph = j * 2.39996 + k * 1.3, r = C.sr * 0.8 + hash(k, j, 43) * C.sv * 0.6;
        const n = { label: s, x: hub.x + Math.cos(ph) * r2 * r * C.skx, y: hub.y + yy * r * C.sky, z: hub.z + Math.sin(ph) * r2 * r * C.skz, kind: "skill", cat: k, exp, hub, j, la: 0, vis: 0, use: D.projects.filter((p) => p.stack.some((q) => q.toLowerCase() === s.toLowerCase())).map((p) => p.name) }; nodes.push(n); edges.push([hub, n, exp ? 2 : 0]); });
      return hub;
    });
    hubs.forEach((h, i) => { if (i) edges.push([hubs[i - 1], h, 1]); });   /* the spiral itself, faint */
    selNode = null; hoverNode = null; chipNode = null; pickCat = -2;
  };
  let pickCat = -2, pickKey = "";
  const chipsOf = (cat, chosen) => nodes.map((n, i) => (n.kind === "skill" && n.cat === cat ? '<button type="button" class="chip" data-n="' + i + '">' + NK.esc(n.label) + "</button>" : "")).join("") + (chosen ? '<button type="button" class="chip chip--x" data-clear>&times; ' + NK.esc(I.t("ring.close")) + "</button>" : "");
  /* on a phone the chips keep the room of the longest list, whichever is shown: with one row or two, the buttons over them went up and down, and the cloud changed place and size with them */
  const roomPick = () => {
    const key = NK.VW + "x" + NK.VH + I.getLang(); if (!pick || key === pickKey || !pick.clientWidth) return; pickKey = key;
    const c = pick.cloneNode(false); c.removeAttribute("data-pick"); c.style.cssText = "position:absolute;visibility:hidden;min-height:0;width:" + pick.clientWidth + "px"; pick.parentNode.appendChild(c);
    let h = c.offsetHeight; for (let k = 0; k <= sk.worked.length; k++) { c.innerHTML = chipsOf(k, true); h = Math.max(h, c.offsetHeight); }
    c.remove(); pick.style.minHeight = h + "px";
  };
  NK.onMode((tall) => { if (!tall && pick) { pick.style.minHeight = ""; pickKey = ""; } });
  buildConst(); NK.onMode(buildConst); B.nodes = () => nodes;
  /* on a phone the constellation lives between the title and the legend: its centre and size follow that free band */
  const scapIt = items.find((it) => it.el.classList.contains("it--scap")), fitC = { on: false, cy: 0, fy: 1, fx: 1, a: 0, b: 0 };
  B.measureC = () => {
    fitC.on = false; if (!NK.tall || !scapIt) return;
    const el = scapIt.el, tp = $(".scap__top", el), bt = $(".scap__bot", el); if (!tp || !bt) return; roomPick();
    const a = 96 + tp.offsetHeight + 10, b = NK.VH - (($("#dock") || {}).offsetHeight || 44) - 68 - bt.offsetHeight - 12; if (b - a < 90) return;   /* (as the caption stands inside its world, style.css .in-world .it--scap, also when it is measured on the way there) */
    fitC.on = true; fitC.a = a; fitC.b = b; fitC.cy = (a + b) / 2; fitC.fx = fitC.fy = Math.min(clamp((b - a) / 470, 0.5, 1.2), clamp(NK.VW / 390, 0.8, 1.15));
  };
  B.measureC();

  /* the name tag that follows a point, and the chips of the lit group in the legend */
  const tip = document.createElement("div"); tip.className = "sktip"; tip.setAttribute("aria-hidden", "true"); document.body.appendChild(tip);
  let tipNode = null, tipW = 0, tipH = 0;
  /* (on a phone only what the screen does not say yet, the projects: whole, it lay over the rest of its group) */
  const tipHTML = (n) => (NK.tall ? "" : "<b>" + NK.esc(n.label) + "</b><span>" + NK.esc(n.exp ? I.t("skills.exploring") : I.t(sk.worked[n.cat][0]) + " · " + I.t("skills.worked")) + "</span>") + (n.use.length ? '<span class="sktip__u">' + NK.esc(I.t("skills.usedIn")) + " " + NK.esc(n.use.join(" · ")) + "</span>" : "");
  const renderPick = (cat) => {
    const key = cat + (cat >= 0 && selCat === cat ? "s" : ""); if (!pick || key === pickCat) return; pickCat = key;
    pick.innerHTML = cat < 0 ? "" : chipsOf(cat, selCat === cat);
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
  /* a click or tap on a point lights and focuses its group, a click on the empty sky lets go; a mouse or a finger can also drag the cloud round.
     On a phone (dial) it turns like a dial: the group in front is the lit one, let go and it settles with one right in front and stays there; with a group chosen, a swipe goes to the next one round */
  const own = (el) => !(el instanceof Element) || el.closest("a,button,.dock,.hud-top,.pdl,.skills__lg,.skills__pick,.sktip");
  const dialOn = () => NK.tall || (NK.short && (NK.touch || NK.VW < 760));
  const near0 = (a, to) => to + Math.round((a - to) / TAU) * TAU;   /* the turn of "to" nearest to "a" */
  const faceYaw = (n) => Math.atan2(n.z, n.x) - Math.PI / 2;   /* the turn that brings a group right in front */
  /* how a chosen group stands on a phone: near facing you, turned a little to where its points are furthest apart (names run sideways, so height between them counts double) */
  const openYaw = (h) => {
    if (h.open !== undefined) return h.open; const own = nodes.filter((n) => n.hub === h), f = faceYaw(h); let bs = -1;
    for (let q = -12; q <= 12; q++) { const y = f + q * 0.1, c = Math.cos(y), s = Math.sin(y), pts = own.map((n) => [(n.x - h.x) * c + (n.z - h.z) * s, n.y - h.y]).concat([[0, 0]]); let m = 1e9;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, Math.hypot(pts[i][0] - pts[j][0], (pts[i][1] - pts[j][1]) * 2));
      if ((m -= Math.abs(q) * 0.15) > bs) { bs = m; h.open = y; } }
    return h.open; };
  const frontAt = (yaw) => { let best = null, bd = 9; for (const n of nodes) { if (n.kind !== "hub") continue; const f = faceYaw(n), d = Math.abs(near0(yaw, f) - yaw); if (d < bd) { bd = d; best = n; } } return best; };
  const nextHub = (cat, dir) => { const H = nodes.filter((n) => n.kind === "hub").sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x)), i = H.findIndex((n) => n.cat === cat); return H[(i + dir + H.length) % H.length]; };
  const pickAt = (x, y, r) => { let best = null, bd = r; for (const n of nodes) { if (n.kind === "core" || n.a < 0.3) continue; const d = Math.hypot(n.sx - x, n.sy - y); if (d < bd) { bd = d; best = n; } } return best; };
  const drag = { on: false, x: 0, y: 0, moved: false, id: -1, dx: 0, v: 0, at: 0 };
  addEventListener("pointerdown", (e) => { if (B.constK < 0.5 || e.button || !e.isPrimary || own(e.target)) return; Object.assign(drag, { on: true, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, dx: 0, v: 0, at: performance.now() }); }, { passive: true });
  addEventListener("pointermove", (e) => {
    if (!drag.on || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dial = dialOn(), now = performance.now(); if (!drag.moved && Math.hypot(dx, dy) < (e.pointerType === "mouse" ? 5 : 9)) return;
    if (!drag.moved) { drag.moved = true; if (dial) V.hand = true; }
    const w = dx * (dial ? 2.6 / Math.min(NK.VW, 520) : 0.006), lim = dial ? 0.22 : 0.45; V.yaw += w; V.pit = clamp(V.pit + dy * (dial ? 0.002 : 0.004), -lim, lim);
    drag.v = lerp(drag.v, w / (Math.max(4, now - drag.at) / 1000), 0.4); drag.at = now; drag.dx += dx; drag.x = e.clientX; drag.y = e.clientY; html.classList.add("sk-drag");
  }, { passive: true });
  const dragEnd = () => {   /* the dial settles where the push takes it */
    drag.on = false; html.classList.remove("sk-drag"); if (!drag.moved || !dialOn()) return;
    const v = performance.now() - drag.at > 90 ? 0 : clamp(drag.v, -8, 8);
    if (selCat < 0) V.front = frontAt(B.constYaw + v * 0.2).cat;
    else if (Math.abs(drag.dx) > 44) { selNode = null; selCat = nextHub(selCat, Math.sign(drag.dx)).cat; }
  };
  addEventListener("pointerup", (e) => {
    if (!drag.on || e.pointerId !== drag.id) return; dragEnd(); if (drag.moved) return;
    const n = pickAt(e.clientX, e.clientY, e.pointerType === "touch" ? 46 : 32); if (n) focusNode(n); else if (selCat >= 0) { selCat = -1; selNode = null; }
  }, { passive: true });
  addEventListener("pointercancel", (e) => { if (drag.on && e.pointerId === drag.id) dragEnd(); });
  /* Escape, in the experience: lets go of a focused group, or of a project, or else flies back out to the selector of worlds */
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || NK.stage.name !== "exp") return;
    if (B.fly) { if (!B.fly.end) { if (home0(B.fly.from)) NK.stage.home(); else B.travel(B.fly.from || "hub"); } return; }   /* in the middle of a trip: turn back */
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
    const tall = NK.tall, sm = NK.short && VW < 760, small = tall || sm, fsm = sm ? Math.min(clamp((VW - 200) / 640, 0.55, 1), clamp((VH - 110) / 470, 0.5, 1)) : 1, ft = tall && fitC.on, m = NK.mouse, room = !small && VH >= 600;   /* room: the skills of each group fit under its name */
    /* on a wide screen the cloud grows with the screen; on a phone it follows the free band */
    const zx = small ? 1 : clamp(VW / 1600, 0.7, 1.25), zy = small ? 1 : Math.min(zx, clamp((VH - 150) / 660, 0.7, 1.25));
    /* focus: the view eases to the chosen group (zoom, and the point the cloud turns around) */
    const foc = selCat >= 0, hubF = foc ? hubOf(selCat) : null, ek = still ? 1 : 1 - Math.pow(0.9, Math.min(dt || 0.016, 0.05) * 60);
    V.zoom += ((foc ? (tall ? 1.3 : sm ? 1.2 : 1.42) : 1) - V.zoom) * ek; V.cx += ((hubF ? hubF.x : 0) - V.cx) * ek; V.cy += ((hubF ? hubF.y : 0) - V.cy) * ek; V.cz += ((hubF ? hubF.z : 0) - V.cz) * ek;
    /* round 19: it turns while nothing is chosen, and stands still once a category is (its skills show then) */
    const dial = k > 0.5 && dialOn(), held = drag.on && drag.moved; if (dial && foc) { V.hand = true; V.front = selCat; }   /* (turned by hand, it stays as it was left) */
    V.turn += ((foc || reduced || (dial && V.hand) ? 0 : 1) - V.turn) * ek; V.spin += still === null ? Math.min(dt || 0.016, 0.05) * 0.06 * V.turn : 0;
    const yaw0 = V.spin + ZP * 0.0003 + (o.cam - ZP) * 0.00008;
    if (dial && V.hand && !held && still === null) { const h = hubOf(V.front), e = 1 - Math.pow(0.9, Math.min(dt || 0.016, 0.05) * 60); if (h) V.yaw += (near0(yaw0 + V.yaw, foc ? openYaw(h) : faceYaw(h)) - yaw0 - V.yaw) * e; V.pit -= V.pit * e; }
    const lean = tall || dial ? 0 : 1, yaw = yaw0 + V.yaw + m.nx * 0.3 * lean, cyw = Math.cos(yaw), syw = Math.sin(yaw), pit = -0.08 + V.pit + m.ny * 0.04 * lean, cp = Math.cos(pit), sp = Math.sin(pit), ox = o.ax;   /* (round 19: seen nearly level, so the categories' heights keep their names apart) */
    const low = ft ? clamp((fitC.b - fitC.a) / 200, 0.6, 1) : 1;   /* (a very low phone: smaller spheres, or they pile up) */
    B.constYaw = yaw; const yawR = dial && hubF ? openYaw(hubF) : yaw, pitR = dial ? -0.08 : pit;   /* how it stands once settled: a chosen group is measured there, so it does not change size under the finger */
    if (dial && !foc) { const f = frontAt(yaw).cat; if (f !== V.front && (held || !V.hand)) { if (held && V.front >= 0) { if (NK.sfx) NK.sfx.play("hover"); if (NK.touch && navigator.vibrate) { try { navigator.vibrate(6); } catch (e) {} } } V.front = f; } }   /* (a tiny tap of the motor as each group comes to the front, as with the worlds) */
    let near = null, nd = 30; const le = 0.17 * VW + 150 + (NK.short ? 26 : 0), lsm = 0.04 * VW + Math.min(280, 0.34 * VW) + 10;   /* where the legend ends: wide screens / a phone on its side */
    /* it never leaves the screen: the room it has (right of the legend, clear of the bars; a phone: its free band), and the scale at which every name it shows fits there,
       over a whole turn while it turns (so it does not breathe), for the view it stands in once a category is chosen */
    {
      const rL = small ? (ft ? 8 : sm ? lsm + 46 : 8) : le + 90, rR = VW - 14, bm = fitC.b - fitC.a < 230 ? 16 : 22, rT = ft ? fitC.a + (foc ? 46 : bm) : sm ? 90 : 96, rB = ft ? fitC.b - (foc ? 24 : bm) : sm ? VH - 96 : VH - 100, fsN = small ? (tall ? 13.5 : 12) : 15;   /* (inside where it fades out near the legend and the bars) */
      const fx0 = (ft ? fitC.fx : fsm) * zx * V.zoom, fy0 = (ft ? fitC.fy : fsm) * zy * V.zoom;
      const ext = (ys, pt, list) => { let xr = 1, xl = 1, yt = 1, yb = 1, sH = 9, sV = 9; const c2 = Math.cos(pt), s2 = Math.sin(pt), R = rR - ox, L = ox - rL, T = cyy - rT, Bm = rB - cyy;
        for (const y0 of ys) { const c1 = Math.cos(y0), s1 = Math.sin(y0); for (const n of list) { const dx = n.x - V.cx, dy = n.y - V.cy, dz = n.z - V.cz, x1 = dx * c1 + dz * s1, z1 = -dx * s1 + dz * c1, y2 = dy * c2 - z1 * s2, zc = dy * s2 + z1 * c2 + base;
          if (zc > 480) continue; const sc = P / (P - (base + (zc - base) * CDZ)), X = x1 * sc * fx0, Y = y2 * sc * fy0, w = Math.max(n.label.length * fsN * 0.62 * Math.min(1.25, sc), !room || foc || !n.tech ? 0 : Math.max(...n.tech.map((q) => q.length)) * TFS * 0.56) + (n.kind === "hub" ? (small ? 36 : 70) : 24);   /* (round 40: with the room its sphere and orbit take) */
          /* (round 29: on a phone a name stands on the inner side of its point, as it is drawn: the right half's to its left, the left half's to its right; it was counted always to the right, which held the cloud at half its room) */
          if (tall) {   /* exactly: the scale at which this point and its name (on the point's inner side, a fixed width) still fit; a point near the middle limits nothing by its position */
            if (X > VW * 0.02) sH = Math.min(sH, (R - 12) / X); else if (X < -0.5) sH = Math.min(sH, (L - 12) / -X);
            if (Y > 0.5) sV = Math.min(sV, (Bm - fsN) / Y); else if (Y < -0.5) sV = Math.min(sV, (T - fsN) / -Y);
          } else { xr = Math.max(xr, X + w); xl = Math.max(xl, -X + 10); yt = Math.max(yt, -Y + fsN); yb = Math.max(yb, Y + fsN); } } }
        const fh = tall ? Math.min(2.6, sH) : Math.min(1.7, R / xr, L / xl); extH = Math.min(extH, fh);
        return Math.min(fh, tall ? sV : Math.min(1.2, T / yt, Bm / yb)); };   /* (round 29: on a phone, names stand on the inner side of their points, as they are drawn; counted always to the right, as on a wide screen, they held the cloud at half its room) */
      let extH = 9, oyT = 0;
      const cyy = ft ? lerp(o.ay, fitC.cy, smooth(0.5, 1, k)) : o.ay; let tgt;   /* (round 29: on a phone, once there, it stands in the middle of its band: it stood 50 px low, and the bottom held it small) */
      if (!foc) { const key = VW + "x" + VH + ":" + Math.round(base / 40) + ":" + fx0.toFixed(2) + ":" + nodes.length; if (key !== V.fk) { V.fk = key; const ys = []; for (let q = 0; q < 24; q++) ys.push((q / 24) * Math.PI * 2); V.fr = Math.min(ext(ys, -0.12, nodes.filter((n) => n.kind !== "skill")), ext(ys, -0.04, nodes.filter((n) => n.kind !== "skill"))); V.frH = extH; } tgt = V.fr; extH = V.frH; }
      else {
        const own = nodes.filter((n) => n.cat === selCat); tgt = ext([yawR], pitR, own);
        if (ft) {   /* a phone: the chosen group takes the whole height of its band (its middle is not its sphere's: some have more skills over it than under it) */
          let y0 = 0, y1 = 0; for (const n of own) { const dx = n.x - V.cx, dz = n.z - V.cz, z1 = -dx * Math.sin(yawR) + dz * Math.cos(yawR), y2 = (n.y - V.cy) * Math.cos(pitR) - z1 * Math.sin(pitR), z2 = (n.y - V.cy) * Math.sin(pitR) + z1 * Math.cos(pitR), Y = ((y2 * P) / (P - (base + z2 * CDZ))) * fy0; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
          tgt = Math.min(extH, 2.6, (rB - rT) / Math.max(1, y1 - y0)); oyT = (rT + rB) / 2 - ((y0 + y1) / 2) * tgt - cyy;
        }
      }
      V.oy = (V.oy || 0) + (oyT - (V.oy || 0)) * ek;
      V.fit += (Math.max(0.3, tgt) - V.fit) * (V.fit > tgt && !still ? 0.35 : ek);
      /* (round 29: on a phone the cloud also widens on its own to the width it has, up to 2.6 times as wide as tall: it is a tall cloud, and stood in a narrow column in the middle) */
      const tgtH = Math.min(extH, tgt * (tall ? 2.6 / (low * low) : NK.short ? 1.9 : room ? 1.5 : 1));   /* (a wide screen too: its names carry their skills, and need the room) */ V.fitH = V.fitH || tgtH; V.fitH += (Math.max(0.3, tgtH) - V.fitH) * (V.fitH > tgtH && !still ? 0.35 : ek);
    }
    const fx = (ft ? fitC.fx : fsm) * zx * V.zoom * (V.fitH || V.fit), fy = (ft ? fitC.fy : fsm) * zy * V.zoom * V.fit, cyy = ft ? lerp(o.ay, fitC.cy + V.oy, smooth(0.5, 1, k)) : o.ay;
    for (const n of nodes) {
      const dx = n.x - V.cx, dy = n.y - V.cy, dz = n.z - V.cz, x1 = dx * cyw + dz * syw, z1 = -dx * syw + dz * cyw, y2 = dy * cp - z1 * sp, z2 = dy * sp + z1 * cp, zc = z2 + base;
      n.zc = zc; if (zc > 560) { n.sx = 1e5; n.a = 0; continue; }
      const sc = P / (P - (base + z2 * CDZ)); n.sc = sc; n.rad = (n.kind === "hub" ? (small ? 19 * low : room ? 42 : NK.short ? 23 : 36) * (0.84 + 0.04 * n.cnt) : n.kind === "core" ? (small || NK.short ? 13 * low : 22) : small ? 7 : 12) * clamp(sc * (small ? 1 : zx), 0.6, 1.5) * (foc ? 1.12 : 1) * Math.min(1, o.rs); if (n.kind === "hub") { n.fr = (n.fr || 0) + ((dial && !foc && n.cat === V.front ? 1 : 0) - (n.fr || 0)) * ek; n.rad *= 1 + 0.32 * n.fr; }   /* (the one in front, bigger) */ n.sx = ox + x1 * sc * fx; n.sy = cyy + y2 * sc * fy;   /* (round 19: a gentler perspective, so the categories' heights stay in order) */
      n.a = smooth(-9800, -7000, zc) * (1 - smooth(260, 540, zc)) * o.al * (k > 0.5 || !o.lit ? 1 : 1.15) * (k > 0.5 ? 1 : 0.88) * smooth(-6, 56, n.sx) * smooth(VW + 6, VW - 56, n.sx);
      let mk = 1;   /* in its world, where its legend and the bars are, it keeps clear (the selector has no legend) */
      if (!small) mk = smooth(le - 10, le + 90, n.sx) * smooth(40, 96, n.sy) * smooth(VH, VH - 100, n.sy);   /* nothing under the legend, the bar or the dock */
      else if (ft) mk = smooth(fitC.a - 6, fitC.a + 22, n.sy) * smooth(fitC.b + 6, fitC.b - 22, n.sy);   /* a phone: only inside the free band */
      else if (sm) mk = smooth(lsm - 14, lsm + 46, n.sx) * smooth(44, 90, n.sy) * smooth(VH - 36, VH - 96, n.sy);   /* a phone on its side: right of the legend, clear of the bar and the dock */
      n.a *= lerp(1, mk, k); if (dial && n.kind === "core") n.a *= V.part === undefined ? 1 : V.part;   /* (a chosen group stands on its own: the core, right over or under it, lay across its names) */
      if (n.kind === "skill") { n.vis += ((selCat === n.cat ? 1 : 0) - n.vis) * ek; n.a *= n.vis; }   /* a category's skills show only once it is chosen */
    }
    /* as it turns, two groups next to each other in height pass one in front of the other: there they make way, up and down (the higher one stays the higher), so no sphere, and no name, is lost behind another */
    if (!mini) {
      V.part = (V.part === undefined ? 1 : V.part) + ((foc ? 0 : 1) - (V.part === undefined ? 1 : V.part)) * ek;   /* (not among the skills of a chosen one: it eases out) */
      const H = nodes.filter((n) => (n.kind === "hub" || (small && n.kind === "core")) && n.zc <= 560), hi = ft ? fitC.a + 22 : NK.short ? 80 : 100, lo = ft ? fitC.b - 22 : VH - (NK.short ? 84 : 120), gap = small ? 1.06 : 1.2; if (small) H.sort((a, b) => a.y - b.y); const Y0 = H.map((n) => n.sy);   /* (on a phone the core too, and closer: there is less height) */
      for (let r = 0; r < 6; r++) for (let i = 1; i < H.length; i++) { const p = H[i - 1], q = H[i], R = (p.rad + q.rad) * gap, dx = q.sx - p.sx, d = Math.abs(dx) < R ? (Math.sqrt(R * R - dx * dx) - (q.sy - p.sy)) / 2 : 0; if (d > 0) { p.sy = Math.max(Math.min(hi, p.sy), p.sy - d); q.sy = Math.min(Math.max(lo, q.sy), q.sy + d); } }
      H.forEach((n, i) => { n.sy = lerp(Y0[i], n.sy, V.part); });
    }
    if (!tall && !dial && !drag.moved && k > 0.5) for (const n of nodes) if (n.zc <= 560 && n.a > 0.3 && n.kind !== "core") { const d = Math.hypot(n.sx - m.x, n.sy - m.y); if (d < nd) { nd = d; near = n; } }
    /* round 40: at rest the skills of a group are the moons that circle its sphere; chosen, each moon flies out to its place, and back */
    for (const n of nodes) if (n.kind === "skill" && n.vis > 0.001 && n.vis < 0.995 && n.zc <= 560) { const q = moonAt(n.hub, n.j, t), e = 1 - Math.pow(1 - n.vis, 3); n.sx = lerp(q[0], n.sx, e); n.sy = lerp(q[1], n.sy, e); }
    for (const n of nodes) if (n.kind === "skill" && n.vis > 0.001 && n.zc <= 560) { const h = n.hub, dx = n.sx - h.sx, dy = n.sy - h.sy, d = Math.hypot(dx, dy) || 1, m0 = (h.rad * 1.3 + n.rad) * n.vis; if (d < m0) { n.sx = h.sx + (dx / d) * m0; n.sy = h.sy + (dy / d) * m0; } }   /* (never lost in front of its sphere or behind it) */
    hoverNode = chipNode || near;
    const auto = dial && !foc ? V.front : -1;
    const hc = k < 0.3 ? -1 : selCat >= 0 ? selCat : hoverNode ? hoverNode.cat : hoverCat >= 0 ? hoverCat : auto;
    lg.forEach((b) => { const k = +b.dataset.k, p = String(k === selCat); b.classList.toggle("on", k === hc); if (b.getAttribute("aria-pressed") !== p) b.setAttribute("aria-pressed", p); }); renderPick(dial && !V.hand && hc === auto ? -1 : hc);   /* (until you touch it, the chips' room says what can be done) */
    if (pick) for (const c of pick.children) c.classList.toggle("on", nodes[+c.dataset.n] === (selNode || hoverNode));
    html.classList.toggle("sk-live", !tall && B.constK > 0.5); html.classList.toggle("sk-hover", !tall && B.constK > 0.5 && !!near && !drag.moved);
    /* the lock: a frame round the lit group with its name, and a line from its entry in the legend, so it is plain which part is pointed at */
    {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, c = 0;
      if (hc >= 0) for (const n of nodes) { if (n.cat !== hc || n.a < 0.2) continue; c++; if (n.sx < x0) x0 = n.sx; if (n.sx > x1) x1 = n.sx; if (n.sy < y0) y0 = n.sy; if (n.sy > y1) y1 = n.sy; }
      const pd = small ? 22 : 38, ke = 1 - Math.pow(0.78, Math.min(dt || 0.016, 0.05) * 60);
      if (c > 1) {
        const tx0 = Math.max(6, x0 - pd), ty0 = Math.max(ft ? fitC.a + 20 : 62, y0 - pd * 0.75), tx1 = Math.min(VW - 6, x1 + pd * 1.7), ty1 = Math.max(ty0 + 24, Math.min(VH - 50, y1 + pd * 0.75));   /* kept inside the screen: clear of the top bar and the dock */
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
    for (const n of order) { const lit = on_(n) || n === sel; if (n.kind === "core" || (foc && n.kind === "hub" && n.cat === selCat) || (tall && !mini && hc >= 0 && n.kind === "hub" && !lit) || (n.kind === "skill" && !lit && (small || hc >= 0 || kS < 0.02))) { n.la += (0 - n.la) * (still ? 1 : 0.3); continue; } want.push(n); }   /* (a chosen category is named on its frame; on a phone only the lit one has its name: seven crossed each other, and the buttons below name them all) */
    want.sort((a, b) => tag(a) - tag(b) || b.zc - a.zc);
    const px_ = mini ? 3 : 5, py_ = mini ? 0 : 2, rects = (CLR.names = []), fits = (x0, y0, w, h) => { for (const r of rects) if (x0 < r[2] + px_ && x0 + w > r[0] - px_ && y0 < r[3] + py_ && y0 + h > r[1] - py_) return false; return true; };
    g.textBaseline = "middle"; g.lineJoin = "round"; let names = 0; const shownNames = [];
    for (const n of want) {
      const lit = on_(n) || n === sel, dim = hc >= 0 && !lit && n.kind !== "core" && n.kind !== "hub", s0 = clamp(n.sc * (small ? 1 : ls), 0.9, 1.25), fs0 = (small ? (tall ? 13.5 * clamp(s0, 0.95, 1.3) : 12 * clamp(s0, 0.85, 1.3) * (ft ? clamp(fy * 1.3, 0.82, 1) : 1)) : 14 * s0)   /* (round 29: on a phone 13.5 px, whatever the band) */ * (n.kind === "hub" ? 0.94 : 1), lbl = n.kind === "hub" ? n.label.toUpperCase() : n.label;
      /* far away (on the selector) its names keep a size you can read, and step aside from each other */
      const fs = Math.round(mini ? Math.max(n.kind === "skill" ? 7 : 8, fs0 * o.rs) : fs0), s = mini ? Math.max(0.6, o.rs) : s0;
      const tech = n.kind === "hub" && room && !mini && !foc ? n.tech : null, w = Math.max(lbl.length * fs * 0.6, tech ? Math.max(...tech.map((q) => q.length)) * TFS * 0.56 : 0), bh = fs * 1.24 + (tech ? tech.length * TLH + 2 : 0), up = (bh - fs * 1.24) / 2;   /* up: with its skills under it, the name stands higher, so the block is centred on its sphere */
      const y0 = n.sy - fs * 0.62 - up;
      const ofs = mini ? 9 * s : n.kind === "hub" ? n.rad * 1.55 + 7 : n.rad + 6;
      let right = mini ? n.sx > ox + o.r * 0.55 : n.sx > VW * (tall ? 0.52 : 0.86) || (!tall && n.sx + ofs + 1 + w > VW - 14), x0 = right ? n.sx - ofs - w : n.sx + ofs, ok = fits(x0, y0, w, bh) || n === sel;
      if (ok && !mini && n !== sel) { const hit = (xa) => order.some((q) => q !== n && q.rad && (q.kind !== "skill" || q.op > 0.2) && q.op > 0.05 && xa < q.sx + q.rad && xa + w > q.sx - q.rad && y0 < q.sy + q.rad * 0.8 && y0 + bh > q.sy - q.rad * 0.8), x1 = right ? n.sx + ofs : n.sx - ofs - w;   /* (round 40: a name that would lie on another sphere takes the other side, if that one is free) */
        if (hit(x0) && !hit(x1) && x1 > (small ? 8 : le) && x1 + w < VW - 14 && fits(x1, y0, w, bh)) { right = !right; x0 = x1; } }
      if (ok && ft && foc && n.kind === "skill") {   /* (and on a phone, where all is close together, one that a line of its group, or its own, would cross) */
        const cuts = (xa) => { let c = 0; for (const q of order) { if (q.kind !== "skill" || q.cat !== n.cat) continue; const h = q.hub; for (let u = 0.1; u < 1; u += 0.1) { const lx = lerp(h.sx, q.sx, u), ly = lerp(h.sy, q.sy, u); if (lx > xa - 2 && lx < xa + w + 2 && ly > y0 && ly < y0 + bh) { c++; break; } } } return c; }, x1 = right ? n.sx + ofs : n.sx - ofs - w;
        if (x1 > 8 && x1 + w < VW - 8 && fits(x1, y0, w, bh) && cuts(x1) + (x1 < n.hub.sx + n.hub.rad && x1 + w > n.hub.sx - n.hub.rad && y0 < n.hub.sy + n.hub.rad * 0.8 && y0 + bh > n.hub.sy - n.hub.rad * 0.8 ? 1 : 0) < cuts(x0)) { right = !right; x0 = x1; } }
      if (!ok) { const x1 = right ? n.sx + ofs : n.sx - ofs - w; if (fits(x1, y0, w, bh) && (mini || (x1 > 14 && x1 + w < VW - 14))) { right = !right; x0 = x1; ok = true; } }   /* a name that does not fit on its side tries the other one */   /* small and far: a name that does not fit on its side tries the other one */
      if (ok) rects.push([x0, y0, x0 + w, y0 + bh]); n.la += ((ok ? 1 : 0) - n.la) * (still ? 1 : 0.28);
      let a = n.la * n.a * (n.exp ? 0.85 : 1) * (dim ? 0.32 : 1) * (n.kind === "skill" ? kS : 1); if (a < 0.03) continue; names++;
      if (!mini && !dim) { if (a < 0.16) { names--; continue; } a = Math.max(a, 0.5 * Math.min(1, n.la * 1.6)); }   /* a name is either readable (far ones dim, never below a readable grey) or not there: no half-seen ghosts */
      g.font = (n.kind === "hub" || n === sel ? "700 " : "400 ") + fs + 'px "Share Tech Mono", ui-monospace, monospace'; g.textAlign = right ? "right" : "left";
      /* the name stays on screen, clear of the top bar and the dock (a point near an edge keeps its name inside) */
      const sx = mini ? n.sx : clamp(n.sx + (right ? -ofs : ofs), right ? 14 + w : 14, right ? VW - 14 : VW - 14 - w), tx = mini ? n.sx + (right ? -ofs : ofs) : sx, ty = mini ? n.sy + 0.5 : clamp(y0 + fs * 0.62 + 0.5, 72, VH - (NK.dockH || 64) - fs);
      if (!mini) shownNames.push([right ? tx - w : tx, ty - fs * 0.62, right ? tx : tx + w, ty + fs * 0.62, +a.toFixed(2), lbl]);
      g.lineWidth = fs > 10 ? 3.2 : 2.2; g.strokeStyle = "rgba(0,0,0," + Math.min(0.9, a * 0.95).toFixed(3) + ")"; g.strokeText(lbl, tx, ty); g.lineWidth = 1;
      g.fillStyle = "rgba(255,255,255," + Math.min(1, a * (n.kind === "hub" ? 1 : lit || n.kind === "core" ? 1.05 : 0.97)).toFixed(3) + ")"; g.fillText(lbl, tx, ty);
      if (tech) { g.font = "400 " + TFS + 'px "Share Tech Mono", ui-monospace, monospace'; tech.forEach((q, i) => { const yy = ty + fs * 0.62 + 2 + TLH * (i + 0.5); g.lineWidth = 3.2; g.strokeText(q, tx, yy); g.lineWidth = 1; g.fillStyle = on_(n) ? "rgba(255,255,255," + a.toFixed(3) + ")" : "rgba(196,198,205," + a.toFixed(3) + ")"; g.fillText(q, tx, yy); }); }
    }
    B.constPic.names = names; B.constPic.rects = shownNames;
    /* the name tag of the pointed or chosen point */
    const tn = sel && sel.kind === "skill" && B.constK > 0.4 && sel.a > 0.3 && (!tall || sel.use.length) ? sel : null;
    if (tn !== tipNode) { tipNode = tn; if (tn) { tip.innerHTML = tipHTML(tn); tipW = tip.offsetWidth; tipH = tip.offsetHeight; } }
    if (tn) { const above = tn.sy - tipH - 18 > 64, X = clamp(tn.sx - tipW / 2, 8, VW - tipW - 8), Y = above ? tn.sy - tipH - 18 : Math.min(tn.sy + 18, VH - 60 - tipH); tip.style.transform = "translate(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px)"; tip.style.opacity = "1"; } else tip.style.opacity = "0";
    });
  };

  /* ───────── the selector of worlds: four structures standing in space (each at its own height and depth), floating; the pointer lights one (and stills them), a click (or its way in) flies into it.
     Each structure is the world's own object: flying into a world, it grows into the big thing of that world (and shrinks back on the way out) ───────── */
  const SYSN = { about: () => [I.t("nav.about"), 0], work: () => [I.t("nav.work"), D.projects.length], skills: () => [I.t("nav.skills"), sk.worked.reduce((a, w) => a + w[1].length, 0)], hello: () => [I.t("footer.cta"), 0] };
  const SHAPE = { about: [0.62, 1.0], hello: [1.15, 0.5], skills: [1.04, 0.72] };   /* how far the pointer reaches round a structure: [x, y] times its radius (a circle for the others) */
  const sysAt = (x, y) => { let best = null, bd = 1.05; const X = B.nameBox(); for (const s of B.sys) { if (s.a < 0.5 || (s.ov || 0) > 0.5) continue; const K = s.k || 1, q = Math.hypot((x - s.sx) / (X.w * K), (y - s.sy) / (Math.max(X.up, X.dn) * K)); if (q < bd) { bd = q; best = s.key; } else if (!best && s.lb && s.way && x >= s.way[0] && x <= s.way[2] && y >= s.way[1] && y <= s.way[3]) best = s.key; } return best; };   /* the world and its name round it, or its way in */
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
  /* the DNA: two thick tubes and the bars between them, solid (each point of their skin has its depth and faces the light or not), in dense characters. mark (0..1): the
     stretch lit as you read down the column */
  let hB = null;
  const drawHelix = (T, o, lit, ph, mark) => {
    const h = o.h || o.r * 1.9, w = o.r * 0.5, al = o.a * (o.lum || 1) * (lit ? 1 : 0.94), A = NK.glyphs(Q.tier >= 2 ? 8 : clamp(o.r / 36, 4.5, 6.5), false, true), cw = A.cw, ch = A.ch, tw = 2.45 * (h / Math.max(w, 1)), k = tw / h, top = o.y - h / 2;
    const ro = Math.max(cw * 1.4, o.r * 0.105), rb = Math.max(ch * 0.45, o.r * 0.034), X0 = Math.floor((o.x - w - ro) / cw) * cw, Y0 = Math.floor(Math.max(-ch, top - ro) / ch) * ch, cols = Math.ceil((2 * (w + ro)) / cw) + 2, rows = Math.max(0, Math.ceil((Math.min(VH + ch, top + h + ro) - Y0) / ch) + 1), n = cols * rows; if (!n) return;
    if (!hB || hB.n < n) hB = { n, Z: new Float32Array(n), V: new Float32Array(n), H: new Uint8Array(n) };
    const Z = hB.Z.subarray(0, n).fill(-1e9), V = hB.V, H = hB.H, yM = mark >= 0 ? top + mark * h : -1e9, band = ch * 7, ox = o.x - X0;
    const put = (x, y, z, v, hot) => { const c = Math.floor((ox + x) / cw), r = Math.floor((y - Y0) / ch); if (c < 0 || r < 0 || c >= cols || r >= rows) return; const q = r * cols + c; if (z <= Z[q]) return; Z[q] = z; V[q] = v; H[q] = hot; };
    const light = (nx, ny, nz, z) => { const d = Math.max(0, -0.5 * nx - 0.55 * ny + 0.67 * nz); const q = d * d; return (0.13 + 0.62 * d + 0.42 * q * q * q * d) * (0.67 + 0.33 * z); };
    const kw = k * w, ln = Math.hypot(1, kw), st = (Math.min(cw, ch * 0.52) * 1.3) / ln, nb = Math.max(6, Math.ceil((TURN * ro) / (cw * 1.15))), y0 = Math.max(top, Y0 - ro), y1 = Math.min(top + h, VH + ch + ro);
    const tu = []; for (let b = 0; b < nb; b++) tu.push(Math.cos((b / nb) * TURN), Math.sin((b / nb) * TURN));   /* (once round the tube) */
    for (let s = 0; s < 2; s++) for (let y = y0; y < y1; y += st) {
      const a = (y - top) * k + ph + s * Math.PI, ca = Math.cos(a), sa = Math.sin(a), hot = Math.abs(y - yM) < band || (s === 1 && (((y - top) * k) % 2.4) < 0.34) ? 1 : 0;
      const bx = sa / ln, by = kw / ln, bz = -ca / ln;   /* across the tube: out from the axis (ca, 0, sa) and this */
      for (let b = 0; b < nb; b++) { const cu = tu[b * 2], su = tu[b * 2 + 1], nz = cu * sa + su * bz; if (nz <= 0) continue; const ny = su * by, z = w * sa + ro * nz, r = Math.floor((y + ro * ny - Y0) / ch); if (r < 0 || r >= rows) continue;
        const nx = cu * ca + su * bx, c = Math.floor((ox + w * ca + ro * nx) / cw); if (c < 0 || c >= cols) continue; const q = r * cols + c; if (z > Z[q]) { Z[q] = z; V[q] = light(nx, ny, nz, sa); H[q] = hot; } }
    }
    const gap = 0.66, i0 = Math.floor(((y0 - top) * k) / gap), i1 = Math.ceil(((y1 - top) * k) / gap), nl = Math.max(4, Math.ceil((2 * w) / (cw * 0.95))), nr = Math.max(2, Math.ceil((rb * 2) / (ch * 0.5)));
    for (let i = i0; i <= i1; i++) {   /* the bars: two halves that meet in the middle, a little apart */
      const y = top + ((i + 0.5) * gap) / k, a = (i + 0.5) * gap + ph, ca = Math.cos(a), sa = Math.sin(a), hot = Math.abs(y - yM) < band ? 1 : lit && i % 4 === 0 ? 1 : 0; if (y > top + h) break;
      for (let j = 0; j <= nl; j++) { const f = (j / nl) * 2 - 1; if (Math.abs(f) < 0.07) continue; for (let q = 0; q <= nr; q++) { const e = (q / nr) * 2 - 1, z = Math.sqrt(1 - e * e); put(w * ca * f, y + rb * e, w * sa * f + rb * z, light(0, e, z, sa * f) * (f < 0 ? 0.62 : 0.88), hot); } }
    }
    const bar = (B.chromeTop || 44) + 8;   /* (dimmer behind the buttons at the top) */
    glBegin(A); for (let q = 0; q < n; q++) if (Z[q] > -1e8) gl(A, al * Math.min(1, V[q]) * (0.3 + 0.7 * smooth(bar, bar + 70, Y0 + ((q / cols) | 0) * ch)) * (NK.tall ? 0.85 : 1), H[q], X0 + ((q % cols) + 0.5) * cw, Y0 + (((q / cols) | 0) + 0.5) * ch); glFlush();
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
  const drawAudioRing = (T, o, lit, react, A = NK.glyphs(Q.tier >= 2 ? 8 : clamp(o.r / 44, 5, 9))) => {   /* (inside glBegin / glFlush, with A its characters) */
    const rx = o.r, ry = o.r * (o.t || 0.34), step = A.ch * 0.9, N = clamp(Math.round((Math.PI * (rx + ry) * 1.6) / step), 90, Q.tier >= 2 ? 300 : 620), al = o.a * (o.lum || 1) * (lit ? 1 : 0.9), beat = 0.55 + 0.45 * Math.sin(T * 2.6), tk = ((T * 5) | 0) & 3, kk = 72 / N, m = NK.mouse;
    const big = clamp((o.r - 120) / 380), Lm = 1 + Math.round(11 * big);   /* how tall a bar can get: a few characters on the selector, up to twelve (dense ones) round the words */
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
    const NT = Math.min(Q.tier >= 1 ? 1500 : 2300, Math.ceil((Math.PI * 2 * (R + tr)) / step)), NP = Math.min(Q.tier >= 1 ? 48 : 68, Math.ceil((Math.PI * 2 * tr * 1.3) / step)), N = NT * NP, TURN = Math.PI * 2;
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
    return (PG = { A, N, NT, NP, R, X, Y, Z, NX, NY, NZ, TX, TH, rk, tr });
  };
  const portalBox = (R) => [2 * Math.ceil(R * 1.52), 2 * Math.ceil(R * 1.08)];
  const drawPortalChars = (P, T, now, spin, inc, tilt, to, show) => {   /* the ring in one canvas: its far rock under the beam, its near rock over it */
    const fs = ringFs(), R = P.rx, G = portalGeom(R, fs), A = G.A, cw = A.cw, ch = A.ch, [W, H] = portalBox(R), d = Q.dpr;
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
      if (show && ((i * 7919) & 1023) >= show[(i / G.NP) | 0] * 1024) continue;   /* (its grain has not landed yet) */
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
      if (show && show[(q * 37) % G.NT] < 1) continue;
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
  /* the grains: the ring is always built out of something, never faded in. A few thousand of its own grains leave where they are, turn together round the ring as they
     cross the space, and land each on its place of the turning ring (a sweep runs round it), bright as they land and trailing two dimmer ones; the rock shows only where
     they have landed (GR.show). Where they come from (src):
       cells   the picture of the experience mode, which falls to pieces where it stands (stage.js); the worlds of that small ring become the worlds of the selector, and
               the body in its middle, the beam
       space   all over the sky, as faint as stars (you come straight here)
     (from one screen of the site to another the whole screen does it: js/dust.js)
     Everything is a function of one clock, c (0..1). Drawn on the GPU (one instanced draw), with a drawImage loop where there is no WebGL2 */
  const GR = { key: "", src: null, M: 0, show: null }, SQ = 0.62, TAU = Math.PI * 2;   /* SQ: the plane the grains turn in, seen as leaning as the ring */
  const grains = (G, src, spin) => {
    const key = src.id + "|" + G.N + "|" + VW + "x" + VH; if (GR.key === key && GR.G === G) return GR; GR.key = key; GR.G = G; GR.src = src; GR.fresh = true;
    const C = src.cells ? src.cells.C : null, n = C ? C.length / 6 : 0, M = (GR.M = Math.min(G.N, NK.tall ? 1500 : Q.tier >= 1 ? 1800 : 3400)), F = () => new Float32Array(M), NT = G.NT, NP = G.NP;
    Object.assign(GR, { I: new Int32Array(M), A0: F(), R0: F(), V0: F(), DP: F(), FL: F(), B: F(), TR: F(), HT: new Uint8Array(M), H0: new Uint8Array(M), WD: new Int8Array(M).fill(-1), OX: F(), OY: F() });
    const L = new Float32Array(48), Ln = new Float32Array(48), add = (q, a0, r0, v0, h0, dp, fl, turn, bulge) => { GR.A0[q] = a0; GR.R0[q] = r0; GR.V0[q] = v0; GR.H0[q] = h0; GR.DP[q] = dp; GR.FL[q] = fl; GR.TR[q] = turn; GR.B[q] = bulge; GR.HT[q] = hash(q, 4, 41) > 0.82 ? 1 : 0; };
    /* a place on the rock at the angle th, on a face that is seen */
    const onRing = (q, th) => { const a = Math.floor((((th / TAU) % 1) + 1) % 1 * NT) % NT; let i = 0; for (let e = 0; e < 5; e++) { i = a * NP + Math.floor(hash(q, 11 + e, 41) * NP); if (G.NZ[i] > 0 || G.NY[i] > 0.3) break; } GR.I[q] = i; return ((th / TAU) % 1 + 1) % 1; };
    const land = (q, f) => { const j = (f * 48) | 0; L[j] += GR.DP[q] + GR.FL[q]; Ln[j]++; };
    if (C) {
      const S = src.cells, cx = S.w / 2, cy = S.h / 2, br = 0.07 * Math.min(S.h, S.w * 0.74), sp = src.span, ids = []; let k = 0;
      /* the small worlds: the middle of each one, and which world of the selector it becomes: the same turn for the four, the one that sends each the least far */
      const mid = [], N = []; for (let i = 0; i < n; i++) { const o = C[i * 6 + 5]; if (!o) { ids.push(i); continue; } const c = mid[o] || (mid[o] = [0, 0, 0]); c[0] += C[i * 6]; c[1] += C[i * 6 + 1]; c[2]++; } for (const c of mid) if (c) { c[0] /= c[2]; c[1] /= c[2]; }
      { let best = 1e9; const ws = B.sys; for (let sh = 0; sh < 4; sh++) for (const dir of [1, -1]) { let d = 0; for (let w = 0; w < 4; w++) { const c = mid[2 + w], s = ws[(((sh + dir * w) % 4) + 4) % 4]; if (c && s) d += Math.hypot(S.x + c[0] - s.sx, S.y + c[1] - s.sy); } if (d < best) { best = d; for (let w = 0; w < 4; w++) N[2 + w] = (((sh + dir * w) % 4) + 4) % 4; } } }
      const got = {}; for (let o = 2; o < 6; o++) if (mid[o] && mid[o][2] > 8) got[N[o]] = 1; const miss = [0, 1, 2, 3].filter((w) => !got[w] && B.sys[w]);
      /* the ring: its cells sorted by their angle, each a stretch of the big ring, half a turn or so further on, so they all go round together */
      const ang = (i) => Math.atan2((C[i * 6 + 1] - cy) / SQ, C[i * 6] - cx); ids.sort((p, q) => ang(p) - ang(q));
      const rest = []; for (let i = 0; i < n; i++) if (C[i * 6 + 5]) rest.push(i); const mw = Math.min(rest.length, Math.round(M * 0.3)), mr = M - mw, W = TAU * 0.62;
      for (let q = 0; q < mr; q++, k++) { const i = ids[Math.floor(((q + 0.5) / mr) * ids.length)]; if (i === undefined) break; const dx = C[i * 6] - cx, dy = (C[i * 6 + 1] - cy) / SQ, h = hash(q, 2, 41), dp = src.t0 + sp * C[i * 6 + 4];
        add(k, Math.atan2(dy, dx), Math.hypot(dx, dy), C[i * 6 + 2], C[i * 6 + 3], dp, 0.44 + 0.17 * hash(q, 3, 41), W, VW * (0.03 + 0.3 * h * h * h)); land(k, onRing(k, ((q + 0.5) / mr) * TAU - Math.PI + W - spin + (hash(q, 5, 41) - 0.5) * 0.5)); }
      for (let q = 0; q < mw; q++, k++) { const i = rest[Math.floor((q / mw) * rest.length)], o = C[i * 6 + 5], dx = C[i * 6] - cx, dy = (C[i * 6 + 1] - cy) / SQ, h = hash(q, 2, 43); add(k, Math.atan2(dy, dx), Math.hypot(dx, dy), C[i * 6 + 2], C[i * 6 + 3], src.t0 + sp * C[i * 6 + 4], 0.42 + 0.12 * h, 0, VW * 0.03 * h);
        if (o === 1 && miss.length && q % 2) { const a = hash(q, 7, 43) * TAU, r = Math.sqrt(hash(q, 8, 43)) * 0.9; GR.WD[k] = miss[q % miss.length]; GR.OX[k] = Math.cos(a) * r; GR.OY[k] = Math.sin(a) * r; }   /* (a small world hidden behind another: its grains come out of the middle) */
        else if (o === 1) { GR.WD[k] = 9; GR.OY[k] = (hash(q, 6, 43) - 0.5) * 2; GR.HT[k] = 1; } else { GR.WD[k] = N[o]; GR.OX[k] = (C[i * 6] - mid[o][0]) / br + (hash(q, 7, 43) - 0.5) * 0.4; GR.OY[k] = (C[i * 6 + 1] - mid[o][1]) / br + (hash(q, 8, 43) - 0.5) * 0.4; } }
      GR.M = k;
    } else for (let q = 0; q < M; q++) {
      const u = (q + 0.5) / M, h = hash(q, 2, 41), h3 = hash(q, 3, 41), f = onRing(q, u * TAU);
      { const W = (0.6 + 0.8 * hash(q, 5, 41)) * 1.4; add(q, u * TAU + spin - W + (hash(q, 6, 41) - 0.5), Math.max(VW, VH) * 0.62 * (0.55 + 0.75 * Math.sqrt(h)), 0.18 + 0.1 * h, hash(q, 4, 41) > 0.82 ? 1 : 0, 0.38 * h3 + 0.16 * f, 0.4, W, 0); land(q, f); }
    }
    for (let j = 0; j < 48; j++) L[j] = Ln[j] ? L[j] / Ln[j] : 0.7; GR.L = L; return GR;
  };
  /* how much of the rock shows at each place along the ring (0..1), as its grains land there */
  const shown = (c) => { const G = GR.G, NT = G.NT, L = GR.L; let any = false; if (!GR.show || GR.show.length !== NT) GR.show = new Float32Array(NT);
    for (let a = 0; a < NT; a++) { const u = (a / NT) * 48 - 0.5, j = Math.floor(u), w = u - j, l = L[(j + 48) % 48] * (1 - w) + L[(j + 1) % 48] * w; if ((GR.show[a] = smooth(l - 0.1, l + 0.1, c)) > 0) any = true; } GR.any = any; return GR.show; };
  /* c: the clock; al: how bright; (sx, sy), sk: where what they leave stands now, and its size; the ring as it is this frame */
  const drawGrains = (c, al, sx, sy, sk, R, spin, inc, tilt, cx, cy, bx) => {
    if (al < 0.01) return; const G = GR.G, A = G.A, n = A.n, cw = A.cw, ch = A.ch, M = GR.M, sp = !GR.src.cells, buf = NK.glyphBuf(M * 12), wk = (1 - smooth(0.45, 1, B.formA)), wr = miniR() * 1.05; let m = 0;
    const cs = Math.cos(spin), ss = Math.sin(spin), ci = Math.cos(inc), si = Math.sin(inc), ct = Math.cos(tilt), st = Math.sin(tilt), F = G.R * 5, gk = R / G.R;
    for (let q = 0; q < M; q++) {
      let f = (c - GR.DP[q]) / GR.FL[q]; const wd = GR.WD[q]; if (f >= 1) { if (wd < 0) continue; f = 1; }   /* (landed: it is the rock now) */
      if (f <= 0 && !sp) continue;   /* (still part of what it leaves) */
      let tx, ty; if (wd < 0) { const i = GR.I[q], X = G.X[i], Y = G.Y[i], Z = G.Z[i], x1 = X * cs - Y * ss, y1 = X * ss + Y * cs, y2 = y1 * ci - Z * si, z2 = y1 * si + Z * ci, pz = (F / (F - z2)) * gk; tx = (x1 * ct - y2 * st) * pz; ty = (x1 * st + y2 * ct) * pz; }
      else if (wd === 9) { tx = bx - cx; ty = GR.OY[q] * VH * 0.5; } else { const s = B.sys[wd], K = wr * (s.k || 1); tx = s.sx + GR.OX[q] * K - cx; ty = s.sy + GR.OY[q] * K - cy; }
      const a0 = GR.A0[q], r0 = GR.R0[q] * sk, v1 = ty / SQ, r1 = Math.sqrt(tx * tx + v1 * v1), V0 = GR.V0[q], w0 = GR.TR[q]; let tr = Math.atan2(v1, tx) - a0; tr -= TAU * Math.round((tr - w0) / TAU); if (f > 0) GR.TR[q] = tr;   /* (its turn, kept: it never changes its mind half way) */
      for (let k = 0; k < 3; k++) {
        let e = f - 0.05 * k; if (e <= 0) { if (k) break; e = 0; } if (k && f >= 1) break; e = e * e * (3 - 2 * e);
        const a = a0 + tr * e, bl = GR.B[q] * Math.sin(Math.PI * e), r = r0 + (r1 - r0) * e + bl, x = sx + (cx - sx) * e + Math.cos(a) * r, y = sy + (cy - sy) * e + Math.sin(a) * r * SQ; if (x < -cw || x > VW || y < -ch || y > VH) continue;
        const v = (f <= 0 ? V0 : f >= 1 ? 0.85 * wk : (V0 + (0.35 + 0.6 * e - V0) * Math.min(1, e * 5))) * (k ? 0.6 - 0.2 * k : 1); if (v < 0.05) continue;
        const hot = k ? 1 : e < 0.08 ? GR.H0[q] : GR.HT[q]; buf[m++] = x - cw / 2; buf[m++] = y - ch / 2; buf[m++] = Math.min(n - 1, (v * n) | 0); buf[m++] = (hot ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3);
      }
    }
    if (!m) return; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = al;
    if (!NK.glyphQuads(g, A, buf, m, cw, ch, VW, VH)) { const gw = A.gw, gh = A.gh, d = A.d; for (let j = 0; j < m; j += 4) g.drawImage(A.c, buf[j + 2] * gw, buf[j + 3] * gh, gw, gh, buf[j], buf[j + 1], gw / d, gh / d); }
    g.restore();
  };
  let formOn = false, formT0 = 0, formDur = 2100, formN = 0, formSrc = null;
  const CROSS = 2250, ringFs = () => (NK.tall ? 5 : Q.tier >= 2 ? 7 : 6);   /* CROSS: the way into the experience, from the first grain to the last (ms) */
  B.warm = () => { portalGeom(portalGeo().rx, ringFs()); setTimeout(() => { planetGeo(); planetMaps(); }, 60); };   /* what the ring and the planet work out once, done while the modes are being looked at and not in the middle of the way in */
  /* round 24: are a world's name and its way in (last frame's places) clear of the ring's footprint, of the bars and of the edges? What is not, fades away. [name, way in] */
  const clearOf = (s) => { const b = s.lb, w = s.way, F = B.orbFoot; if (!b) return [true, true]; const X = B.nameBox(), K = s.k || 1, c = F ? Math.cos(F.tilt) : 1, sn = F ? Math.sin(F.tilt) : 0;
    const bars = (x0, y0, x1, y1) => { if (y0 < 4 || y1 > (B.dockTop || VH - 48) || x0 < 2 || x1 > VW - 2) return true; for (const r of B.chromeR || []) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return true; return false; };
    const hit = (x, y) => { if (!F) return false; const dx = x - F.x, dy = y - F.y; return Math.hypot((dx * c + dy * sn) / F.ax, (dy * c - dx * sn) / F.ay) < 1; };
    let nm = !bars(s.sx - X.w * K, s.sy - X.up * K, s.sx + X.w * K, s.sy + X.dn * K), wy = !bars(w[0], w[1] + 8, w[2], w[3] - 8);
    for (let q = 0; q < 24 && nm; q++) { const a = (q / 24) * Math.PI * 2, v = Math.sin(a); if (hit(s.sx + Math.cos(a) * X.w * K, s.sy + v * (v > 0 ? X.dn : X.up) * K)) nm = false; }
    for (let q = 0; q <= 4 && wy; q++) { const x = lerp(w[0] + 4, w[2] - 14, q / 4); if (hit(x, w[1] + 14) || hit(x, w[3] - 14)) wy = false; }
    return [nm, wy]; };
  /* round 24 · the carousel (NK: "haz a y b juntas"): the worlds turn on their own, slowly; a drag (mouse), a swipe (finger), the wheel or the arrow keys turn them
     by hand; let go and they glide on and settle with one world right in front, and hold there a while before they drift on. QT: the orbit's clock between two worlds in front */
  const QT = Math.PI / 2 / B.ORBW, CAR = { snap: null, hold: 0, auto: 1, drag: null, wAcc: 0, wT: 0, eat: 0 };
  const carOn = () => NK.stage && NK.stage.name === "exp" && !FLAT && B.at === "hub" && !B.fly;
  const carPx = () => { const L = B.sysL(), a = B.orbAt(L, 0, 0, true), c = B.orbAt(L, 2, 0, true); return Math.max(80, (Math.abs(a[0] - c[0]) * VW) / 2); };   /* px a world in front travels for one radian */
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
    const d = Q.dpr, A = NK.glyphs(NK.tall ? 5 : 6), R = NK.tall ? VW * 0.95 : VW * 0.6, X0 = NK.tall ? -VW * 0.3 : -VW * 0.14, Y0 = NK.tall ? VH * 1.31 : VH * 1.67;
    const ox = -PM, oy = Math.max(-PM, Math.floor(Y0 - R - 12)), W = Math.min(VW + PM, Math.ceil(X0 + R + 12)) - ox, H = VH + PM - oy; PL.width = Math.round(W * d); PL.height = Math.round(H * d);
    const cxp = X0 - ox, cyp = Y0 - oy, cols = Math.ceil(W / A.cw), rows = Math.ceil(H / A.ch);
    const I = [], G = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * A.cw, y = (r + 0.5) * A.ch, dx = (x - cxp) / R, dy = (y - cyp) / R, r2 = dx * dx + dy * dy; if (r2 > 1) continue;
      const dz = Math.sqrt(1 - r2), lam = Math.max(0, dx * 0.55 - dy * 0.62 + dz * 0.56), rim = Math.pow(smooth(0.9, 1, Math.sqrt(r2)), 1.5);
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
      const lim = 1.05 * rl * br * (0.75 + 0.25 * Math.sin(an * 9 - t * 1.3));         /* the lit limb, breathing, a pulse running along it */
      D[I[q]] = contrast((0.02 + 0.72 * lamP * (ground + cloud) + lim) * 0.85);
    }
    const d = Q.dpr; plx.setTransform(d, 0, 0, d, 0, 0); plx.clearRect(0, 0, P.W, P.H);
    NK.stamp(plx, A, D, HOT, cols, rows);
    const c = performance.now() - t0; plCost = fresh ? c : plCost * 0.8 + c * 0.2; B.planetCost = plCost; if (SPL.on && pcOk) SPL.a = false;   /* (this turn was the planet's; the portal waits for the next) */
  };
  /* round 40: each world's point is its world in small, so you see where you go before you go: the helix, the ring of projects, the constellation, the wave. In the same
     dense characters, turning, with one red part (the point it was); pointed at, faster and brighter */
  const miniR = () => (NK.tall ? clamp(VW * 0.064, 21, 46) : NK.short ? 21 : clamp(VW * 0.034, 32, 60)), MG = 64;
  const mZ = new Float32Array(MG * MG), mV = new Float32Array(MG * MG), mH = new Uint8Array(MG * MG);
  const MINI = {
    about: (A, x, y, R, T, al, on) => { const n = Math.floor((R * 0.95) / A.ch);
      for (let i = -n; i <= n; i++) { const an = (i / n) * 3 + T * 0.9, w = R * 0.58, yy = y + i * A.ch, xa = Math.cos(an) * w, da = 0.5 + 0.5 * Math.sin(an), m = Math.max(1, Math.round(Math.abs(xa * 2) / A.cw)), hot = Math.abs(((i + T * 2.2) % (2 * n + 1) + 2 * n + 1) % (2 * n + 1) - n) < 1;
        if (i % 2 === 0) for (let j = 1; j < m; j++) gl(A, al * (on ? 0.6 : 0.42), hot, x - Math.abs(xa) + j * A.cw, yy);
        for (const [q, d] of da < 0.5 ? [[xa, da], [-xa, 1 - da]] : [[-xa, 1 - da], [xa, da]]) for (let e = -1; e <= 1; e++) cell(A, al * (0.45 + 0.55 * d) * (e ? 0.85 : 1), hot, x + q + e * A.cw, yy); } },
    work: (A, x, y, R, T, al, on) => { const N = MG, k = R / 3, na = clamp(Math.round(R * 3.2), 64, 180), nb = clamp(Math.round(R * 0.8), 18, 40), cb = Math.cos(-0.38), sb = Math.sin(-0.38), ca = Math.cos(1.0), sa = Math.sin(1.0); mZ.fill(-99); mV.fill(0);
      for (let a = 0; a < na; a++) { const f = a / na, sg = f * 4 - Math.floor(f * 4); if (sg < 0.1 || sg > 0.9) continue; const ph = f * 6.2832 + T * 0.5, cp = Math.cos(ph), sp = Math.sin(ph);
        for (let b = 0; b < nb; b++) { const th = (b / nb) * 6.2832, ct = Math.cos(th), st = Math.sin(th), rr = 2.1 + 0.85 * ct, X = rr * cp, Y0 = rr * sp, Z0 = 0.85 * st, Y = Y0 * sa - Z0 * ca, Z = Y0 * ca + Z0 * sa, X2 = X * cb - Y * sb, Y2 = X * sb + Y * cb, c = Math.floor((X2 * k) / A.cw + N / 2), r = Math.floor((Y2 * k) / A.ch + N / 2); if (c < 0 || r < 0 || c >= N || r >= N) continue; const q = r * N + c; if (Z <= mZ[q]) continue; mZ[q] = Z;
          const nx = ct * cp, ny0 = ct * sp, ny = ny0 * sa - st * ca, nz = ny0 * ca + st * sa; mV[q] = 0.24 + 0.76 * Math.pow(Math.max(0, -0.5 * (nx * cb - ny * sb) - 0.6 * (nx * sb + ny * cb) + 0.6 * nz), 0.8); mH[q] = f < 0.25 ? 1 : 0; } }
      for (let q = 0; q < N * N; q++) if (mV[q] > 0) cell(A, al * Math.min(1, mV[q] * (on ? 1.2 : 1)), mH[q], x + ((q % N) - N / 2 + 0.5) * A.cw, y + (((q / N) | 0) - N / 2 + 0.5) * A.ch); },
    skills: (A, x, y, R, T, al, on) => { const P = []; for (let i = 0; i < 5; i++) { const v = (i / 4) * 2 - 1, a = i * 2.39996 + T * 0.45, r = R * 0.8 * Math.sqrt(1 - v * v * 0.8); P.push([x + Math.cos(a) * r, y + v * R * 0.68, Math.sin(a)]); }
      g.globalAlpha = al; g.lineWidth = 0.7; g.strokeStyle = on ? "rgba(255,26,26,0.8)" : "rgba(255,255,255,0.42)"; g.beginPath(); for (const p of P) { g.moveTo(x, y); g.lineTo(p[0], p[1]); } g.stroke(); g.globalAlpha = 1; P.sort((p, q) => p[2] - q[2]);
      let mid = false; const core = () => { if (!mid) { mid = true; orb(A, x, y, R * 0.26, al, 50, T, 1, false, true); } }; for (const p of P) { if (p[2] > 0) core(); orb(A, p[0], p[1], R * (0.27 + 0.05 * p[2]), al * (0.72 + 0.28 * p[2]), 31, T, 0, false); } core(); },
    hello: (A, x, y, R, T, al, on) => { const N = Math.round((R * 5) / A.cw / 1.6);
      for (let i = 0; i < N; i++) { const th = (i / N) * 6.2832 - Math.PI / 2, c = Math.cos(th), sn = Math.sin(th), sp = Math.pow(Math.abs(Math.sin(i * 0.9 + T * 1.7) * Math.sin(i * 0.37 - T * 1.1)), 1.3), n = 1 + Math.round(sp * (R * 0.75) / A.ch * (on ? 1.3 : 1)), f = 0.6 + 0.4 * (0.5 + 0.5 * sn);
        for (let j = 0; j < n; j++) gl(A, al * f * (j ? 0.85 - 0.12 * j : 1), n > 2 && j === n - 1, x + c * R * 0.86, y + R * 0.18 + sn * R * 0.36 - j * A.ch); } }
  };
  const formed = () => { formOn = true; formT0 = -1e9; };   /* (the ring is whole: nothing to form) */
  const wholePortal = (P, T, now, spin, to) => { pcPh = 0; pcLast = -1e9; for (let q = 0; q <= PCH; q++) if (drawPortalChars(P, T, now, spin, pInc, pTilt, to)) return true; return false; };   /* (for a picture: all of it now, where its redraw is spread over frames) */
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
    /* the ring forming (round 20): out of the picture of the mode (B.cross: the stage has the clock), or out of space */
    const X = B.cross; let c = 1, FM = 1;
    if (X) { formed(); formSrc = X.cells ? (X.cells.src = X.cells.src || { id: "cells" + now, cells: X.cells, t0: X.from / CROSS, span: X.span / CROSS }) : { id: "space" }; c = clamp(X.ms / CROSS); FM = clamp((X.ms - 900) / 1720); }
    else {
      const hp = B.hubP || 0; if (hp > 0.05 && !formOn) { formOn = true; formT0 = now; formSrc = { id: "space" }; formDur = formN ? 1500 : 2100; formN++; } if (hp < 0.01) formOn = false;
      c = FM = reduced ? 1 : formOn ? clamp((now - formT0) / formDur) : 0; }
    B.portal.form = FM; B.formA = smooth(0.8, 1, FM);
    const kr = X ? 1 : k, kp = X ? B.restK : k;   /* kr: the ring and what it carries (made of grains, it needs no fade); kp: the planet */
    if (kr < 0.01) return;
    const sx = P.x + gx, sy = P.y + gy;   /* leaving, the portal comes at you and fades (grow) */
    if (kp > 0.005) { drawPlanet(T); g.globalAlpha = kp; const P = plG; g.drawImage(PL, P.ox - gx * 1.6, P.oy - gy * 1.6, P.W, P.H); }
    /* fine lines: from each world's point to the sight, and the dotted orbit they stand on */
    g.globalAlpha = kr * B.formA; g.lineWidth = 0.6; g.setLineDash([2, 5]); g.strokeStyle = "rgba(255,255,255,0.2)"; g.beginPath();
    for (const s of B.sys) if (s.a > 0.01) { g.moveTo(s.sx, s.sy); g.lineTo(sx, sy); } g.stroke(); g.setLineDash([]);
    /* the worlds' points, each in its own small magic circle (it turns; faster and brighter when pointed at) */
    const pts = (back) => { for (const s of B.sys) { if (s.a < 0.01 || ((s.oz || 0) < 0) !== back) continue; const on = B.sysHov === s.key && !B.fly, K = s.k || 1, R = miniR() * K, rot = T * (on ? 0.9 : 0.25) + s.i; g.globalAlpha = s.a * (back ? 0.55 : 1) * (0.55 + 0.45 * clamp((K - 0.7) / 0.3));   /* (round 23: nearer, bigger and brighter) */
      g.fillStyle = "#000"; g.beginPath(); g.arc(s.sx, s.sy, R * 1.12, 0, Math.PI * 2); g.fill();   /* round 40: solid, so the lines and the dust pass behind it */
      g.lineWidth = 0.6; g.strokeStyle = "rgba(255,255,255," + (on ? 0.6 : 0.26) + ")"; g.beginPath(); g.arc(s.sx, s.sy, R * 1.12, 0, Math.PI * 2); g.stroke();
      g.beginPath(); for (let q = 0; q < 8; q++) { const a = rot + (q * Math.PI) / 4, r0 = (q % 2 ? 1.12 : 1.04) * R; g.moveTo(s.sx + Math.cos(a) * r0, s.sy + Math.sin(a) * r0); g.lineTo(s.sx + Math.cos(a) * 1.24 * R, s.sy + Math.sin(a) * 1.24 * R); }
      g.strokeStyle = on ? "rgba(255,26,26,0.8)" : "rgba(255,255,255,0.25)"; g.stroke(); } };   /* (their bodies: with the names, in one draw: drawNames) */
    /* round 23: the orbits themselves, as faint paths of dots, brighter on their near side: the worlds visibly go round in depth */
    { const L = B.sysL(), seen = {}, Pd = (Math.PI * 2) / B.ORBW; let np = 0; g.fillStyle = "#fff";
      for (const s of B.sys) { const o = L.orb && L.orb[s.i]; if (!o || s.a < 0.01) continue; const key = o.slice(0, o.length - 1).join(","); if (seen[key]) continue; seen[key] = 1; np++;
        for (let q = 0; q < 120; q++) { const p = B.orbAt(L, s.i, (q / 120) * Pd), x = VW / 2 + p[0] * VW + gx * 0, y = VH / 2 + p[1] * VH, z = clamp((p[2] + 1) / 2); g.globalAlpha = s.a * (0.06 + 0.16 * z); const d = 0.6 + 0.7 * z; g.fillRect(x - d / 2, y - d / 2, d, d); } }
      B.orbPaths = np; }
    pts(true);   /* the worlds behind the portal: under it */
    /* the beam across the whole screen and the sparks rising along it, then the portal over them (it carries its own piece of the beam, between its far and near halves) */
    const grd = g.createLinearGradient(0, 0, 0, VH); grd.addColorStop(0, "rgba(255,26,26,0.14)"); grd.addColorStop(clamp(sy / VH - 0.15), "rgba(255,26,26,0.5)"); grd.addColorStop(clamp(sy / VH), "rgba(255,26,26,0.85)"); grd.addColorStop(clamp(sy / VH + 0.15), "rgba(255,26,26,0.5)"); grd.addColorStop(1, "rgba(255,26,26,0.14)");
    g.globalAlpha = kr * smooth(0, 0.2, FM); g.strokeStyle = grd; g.lineWidth = 1; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx, VH); g.stroke();   /* (the beam lights first) */
    if (!reduced) for (let q = 0; q < 26; q++) { const sp = 40 + 70 * hash(q, 1, 61), yy = sy + VH * 0.45 - ((T * sp + hash(q, 2, 61) * VH) % VH), dd = Math.abs(yy - sy) / (VH * 0.5), al = kr * smooth(0, 0.3, FM) * (1 - dd) * (0.35 + 0.5 * hash(q, 3, 61));
      if (al < 0.04) continue; g.globalAlpha = 1; g.fillStyle = (hash(q, 4, 61) > 0.7 ? "rgba(255,255,255," : "rgba(255,40,40,") + al.toFixed(2) + ")"; g.fillRect(bx - 0.5 + Math.sin(T * 2 + q) * 2.5 * dd, yy, 1, 1 + 2 * hash(q, 5, 61)); }
    const mg = smooth(0.5, 0.95, FM); g.globalAlpha = kr * 0.95 * mg; if (mg > 0.01) drawMagic(g, P.rx * grow * (0.55 + 0.45 * (1 - Math.pow(1 - mg, 3))), P.rx, T, Math.cos(pInc), pTilt, sx, sy);   /* (it unfolds once the ring is nearly whole) */   /* the magic in the ring's plane, and the sight at its heart */
    g.globalAlpha = kr * smooth(0.7, 1, FM); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 0.8; g.beginPath(); g.arc(sx, sy, 11, 0, Math.PI * 2);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(sx + ax * 15, sy + ay * 15); g.lineTo(sx + ax * 22, sy + ay * 22); } g.stroke(); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(sx - 1, sy - 1, 2, 2);
    { const cx = Math.round(sx), cy = Math.round(sy), [W, H] = portalBox(P.rx), l = cx - (W * grow) / 2, t = cy - (H * grow) / 2;
      const G = FM < 1 ? grains(portalGeom(P.rx, ringFs()), formSrc, spin) : null, show = c < 1 ? shown(c) : null;   /* the rock is there where its grains have landed */
      if (G && GR.fresh) { GR.fresh = false; for (const q of [PC, PC2]) { const x = q.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, q.width, q.height); } pcPh = 0; pcLast = -1e9; }   /* (the last picture kept of the rock is of a whole ring) */
      if (show && !GR.any) pcPh = 0;   /* (nothing of it yet) */
      else if (!(still === null ? drawPortalChars(P, T, now, spin, pInc, pTilt, { x: g, l, t, s: grow, a: kr }, show) : wholePortal(P, T, now, spin, { x: g, l, t, s: grow, a: kr }))) { g.globalAlpha = kr; g.drawImage(pcFront, l, t, W * grow, H * grow); }
      if (G) { const o = formSrc.cells ? { x: formSrc.cells.x + formSrc.cells.w / 2, y: formSrc.cells.y + formSrc.cells.h / 2, r: 1 } : { x: sx, y: sy, r: 1 };
        drawGrains(c, kr, o.x, o.y, o.r, P.rx * grow, spin, pInc, pTilt, sx, sy, bx); }
      if (FM > 0.66 && FM < 1) { const q = (FM - 0.66) / 0.34, ci = Math.cos(pInc);   /* the ring of light running out as it closes */
        for (const [d0, col] of [[0, "255,26,26"], [0.12, "255,255,255"]]) { const u = clamp((q - d0) / (1 - d0)); if (u <= 0) continue; g.globalAlpha = kr * Math.pow(1 - u, 2) * 0.6; g.strokeStyle = "rgba(" + col + ",1)"; g.lineWidth = 1.4 - u;
          g.beginPath(); g.ellipse(sx, sy, P.rx * (1.02 + 0.75 * u), P.rx * ci * (1.02 + 0.75 * u), pTilt, 0, Math.PI * 2); g.stroke(); } } }
    pts(false);   /* and the ones in front of it */
    g.globalAlpha = 1; g.lineWidth = 1;
  };
  /* rings of letters (NK: "las letras molaría si rodaran alrededor de su planeta"): a word of solid letters, as many times as it fits, that rolls round something. On the
     selector each world has its own name round it; in the contact the call rolls, big, round the way to write. The letters in front have a crisp face, so they read, and
     walls in the site's dense characters; the ones behind are characters alone, dim, and pass behind what they go round.
     letterGeo: one letter, flat, measured from its middle: the points of its outline, with the way each one faces, and the points of its body, and its picture (M)
     ringGeo: the letters of a ring and their places on it; ringCells: its walls and the letters behind, as characters (inside glBegin / glFlush); ringFaces: the faces */
  const LIGHT = [-0.5, -0.74, 0.45], TURN = Math.PI * 2, BEAD = "\u25A0", RG = new Map(), LG = new Map(); let wBuf = null;
  const GREY = Array.from({ length: 17 }, (_, i) => { const v = Math.round(70 + 185 * (i / 16)); return "rgb(" + v + "," + v + "," + v + ")"; });
  const letterGeo = (ch, font, px, base, sx, sy) => {   /* sx, sy: how far apart the points are (px), across and down: a cell or less */
    const key = ch + font + sx + "," + sy; let G = LG.get(key); if (G) return G;
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }), bead = ch === BEAD, bw = px * 0.2; x.font = font;
    const w = bead ? bw : x.measureText(ch).width, W = Math.ceil(w) + 10, H = Math.ceil(px * 1.7), by = Math.round(px * 0.02); c.width = W; c.height = H; x.font = font; x.textAlign = "center"; x.fillStyle = "#fff";
    if (bead) x.fillRect((W - bw) / 2, H / 2 + by, bw, bw); else x.fillText(ch, W / 2, H / 2 + base);
    const D = x.getImageData(0, 0, W, H).data, al = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : D[(j * W + i) * 4 + 3]), P = [], F = [], fx = sx * 2, fy = sy + 1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (al(i, j) < 128) continue; if (i % fx === 0 && j % fy === 1) F.push(i + 0.5 - W / 2, j + 0.5 - H / 2);
      if (al(i - 1, j) >= 128 && al(i + 1, j) >= 128 && al(i, j - 1) >= 128 && al(i, j + 1) >= 128) continue;
      let gx = 0, gy = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const q = al(i + u, j + v); gx -= u * q; gy -= v * q; }
      const l = Math.hypot(gx, gy) || 1; if (Math.abs(gy / l) < 0.5 ? j % sy : i % sx) continue;
      P.push(i + 0.5 - W / 2, j + 0.5 - H / 2, gx / l, gy / l); }
    const M = new Uint8Array(W * H); for (let i = 0; i < M.length; i++) M[i] = D[i * 4 + 3];
    G = { ch, w, bead, bw, by, W, H, M, P: Float32Array.from(P), F: Float32Array.from(F) }; if (LG.size > 240) LG.clear(); LG.set(key, G); return G;
  };
  const ringGeo = (txt, px, R, sx, sy, arc = 2.2, gap = 0.75) => {   /* arc: how much of the ring one word may take (radians): a long one is a little smaller; gap: between one word and the next, in letters (0: the word once, alone) */
    const ok = !document.fonts || document.fonts.check("700 " + px + "px Tektur"), key = txt + "|" + px + "|" + R + "|" + sx + "|" + sy + "|" + gap + ok; let G = RG.get(key); if (G) return G;
    const x = document.createElement("canvas").getContext("2d"); x.font = "700 100px Tektur"; let w1 = 0; for (const ch of txt) w1 += x.measureText(ch).width + 3; px = Math.min(px, ((arc * R) / (w1 - 3)) * 100);
    const font = "700 " + px.toFixed(2) + "px Tektur"; x.font = font; const fm = x.measureText("Hg"), base = ((fm.fontBoundingBoxAscent || px * 0.95) - (fm.fontBoundingBoxDescent || px * 0.25)) / 2;
    if (!ok) LG.clear();   /* (measured before the font came in: again next time) */
    let w = 0; const cs = []; for (const ch of txt) { const q = x.measureText(ch).width; cs.push([ch, w + q / 2]); w += q + px * 0.03; } w -= px * 0.03;
    const n = gap ? Math.max(1, Math.floor((TURN * R) / (w + px * gap))) : 1, L = [], put = (ch, f, c) => L.push({ g: letterGeo(ch, font, px, base, sx, sy), f, c, pop: 0, late: 0, x: -999, y: -999, face: false });
    for (let c = 0; c < n; c++) { for (const [ch, at] of cs) if (ch.trim()) put(ch, (c * TURN) / n + (at - w / 2) / R, c); if (gap) put(BEAD, ((c + 0.5) * TURN) / n, -1); }
    G = { px, font, base, w, n, R, L, ok }; if (ok) { if (RG.size > 40) RG.clear(); RG.set(key, G); } return G;
  };
  /* the ASCII of the hero (NK: "con lo que ya hay se anima mejor o con efecto ascii"): the solid faces open into characters and close again, cell by cell. How open each
     cell is (0..1): o.raw everywhere (they arrive as characters and set; they come apart as you leave), a wave that crosses the three words (o.wx, its front), and the
     path of the pointer (HT), which heals behind it. An open cell is black with its character on it; the ones just opening are red. Inside glBegin / glFlush */
  const HT = [];
  const openCells = (G, o, A) => {
    const cw = A.cw, ch = A.ch, tk = Math.floor(o.T * 11), wd = G.px * 0.62, rd = G.px * 0.5, any = o.raw > 0.001;
    for (const l of G.L) { if (!l.face || l.g.bead) continue; const det = l.a * l.e - l.b * l.d; if (Math.abs(det) < 0.02) continue;
      const hw = l.g.w / 2 + 3, hh = G.px * 0.52, ex = Math.abs(l.a) * hw + Math.abs(l.d) * hh + cw, ey = Math.abs(l.b) * hw + Math.abs(l.e) * hh + ch;
      const wave = Math.abs(l.x - o.wx) < ex + wd * 1.6, hs = HT.filter((h) => Math.abs(h.x - l.x) < ex + rd && Math.abs(h.y - l.y) < ey + rd); if (!any && !wave && !hs.length) continue;
      const { M, W, H: LH } = l.g, ia = l.e / det, ib = -l.b / det, id = -l.d / det, ie = l.a / det, lum = 0.55 + 0.45 * clamp((l.c0 - 0.05) / 0.7), burst = o.burst * G.px;
      const at = (X, Y) => { const u = Math.round(X * ia + Y * id + W / 2), v = Math.round(X * ib + Y * ie + LH / 2); return u < 0 || v < 0 || u >= W || v >= LH ? 0 : M[v * W + u]; };
      const c0 = Math.floor((l.x - ex) / cw), c1 = Math.ceil((l.x + ex) / cw), r0 = Math.floor((l.y - ey) / ch), r1 = Math.ceil((l.y + ey) / ch);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const x = (c + 0.5) * cw, y = (r + 0.5) * ch, X = x - l.x, Y = y - l.y, h0 = hash(c, r, 3);
        let k = any ? o.raw * 1.5 - 0.5 * h0 : 0;
        if (wave) { const d = (o.wx - x + (h0 - 0.5) * wd * 0.9 + (y - o.y0) * 0.25) / wd; if (d > -0.2 && d < 1.6) k = Math.max(k, d < 0.25 ? (d + 0.2) / 0.45 : 1 - (d - 0.25) / 1.35 * 0.95); }
        for (const h of hs) { const d = Math.hypot(x - h.x, y - h.y) / rd; if (d < 1) k = Math.max(k, h.a * (1.35 - d) - 0.3 * h0); }
        if (k < 0.18) continue;
        const q = (at(X - cw * 0.3, Y - ch * 0.33) + at(X + cw * 0.3, Y - ch * 0.33) + at(X - cw * 0.3, Y) + at(X + cw * 0.3, Y) + at(X - cw * 0.3, Y + ch * 0.33) + at(X + cw * 0.3, Y + ch * 0.33)) / 1530; if (q <= 0) continue;
        const h1 = hash(c, r, tk + 1), hot = k < 0.36 || h1 > 0.985 ? 1 : 0, v = o.a * lum * (q < 0.4 ? 0 : (0.5 + 0.5 * h1) * (hot ? 1 : 0.62 + 0.38 * k));
        cell(A, 0, 0, x, y); if (v) gl(A, v, hot, x + (burst ? (x - o.x) * o.burst * (0.3 + h0) : 0), y + (burst ? (hash(r, c, 5) - 0.5) * burst * 1.6 : 0));
      } }
  };
  /* o: x, y its middle on the screen; K its scale; R, E its radius and how deep the letters are; ph how far it has rolled; pt, ro how it leans toward you and sideways;
     wf the eye's distance; disc the radius (px on the screen) of what it goes round, which hides what passes behind; on (0..1) how lit it is (red); a how present;
     wall (0..1) how present its walls are; ptr whether the letters lean out to the pointer; light: where it comes from; lamp: the same light on the faces [x, y, reach]; half: only what is in front (1) or behind (-1); gone (0..1): how much of its body has already left, cell by cell, with its faces (burst: how far the cells fly); bare: nothing stands behind it, so its cells need no black under them */
  const ringCells = (A, G, o, dt) => {
    const cw = A.cw, ch = A.ch, m = NK.mouse, K = o.K, WF = o.wf, E = o.E, on = o.on, cp = Math.cos(o.pt), sp = Math.sin(o.pt), cr = Math.cos(o.ro), sr = Math.sin(o.ro), disc = o.disc * o.disc, [lx, ly, lz] = o.light || LIGHT, walls = o.wall > 0.02, reach = G.px * G.px * 0.75;
    /* its cells: a small screen of its own, with a depth for each */
    const near = WF / (WF - o.R), hx = (o.R * 1.03 + G.px * 0.5) * K * Math.max(1, near * 0.9) + cw * 3, hy = (o.R * (Math.abs(sp) + Math.abs(sr)) + G.px * 0.8) * near * K + ch * 2;
    const x0 = Math.floor(Math.max(-cw * 2, o.x - hx) / cw) * cw, y0 = Math.floor(Math.max(-ch * 2, o.y - hy) / ch) * ch, cols = walls ? Math.max(0, Math.ceil((Math.min(VW + cw * 2, o.x + hx) - x0) / cw) + 1) : 0, rows = walls ? Math.max(0, Math.ceil((Math.min(VH + ch * 2, o.y + hy) - y0) / ch) + 1) : 0, n = cols * rows, ox = o.x - x0, oy = o.y - y0;
    if (!wBuf || wBuf.n < n) wBuf = { n, Z: new Float32Array(n), V: new Float32Array(n), H: new Uint8Array(n) };
    const Z = wBuf.Z.subarray(0, n).fill(-1e9), V = wBuf.V, H = wBuf.H;
    for (const l of G.L) {
      const th = l.f + o.ph + l.late, s = Math.sin(th), c = Math.cos(th); if (o.half && c > 0 !== o.half > 0) { if (o.half > 0) l.face = false; continue; }
      if ((o.ptr || o.wx !== undefined) && c > 0) { const d = (m.x - l.x) * (m.x - l.x) + (m.y - l.y) * (m.y - l.y), wv = o.wx !== undefined ? (o.wx - l.x - G.px * 0.3) / G.px : 9, to = G.px * Math.max(o.ptr ? 0.32 * Math.exp(-d / reach) : 0, 0.3 * Math.exp(-wv * wv * 2)); l.pop += (to - l.pop) * (1 - Math.exp(-dt * 12)); } else if (l.pop) l.pop = l.pop < 0.05 ? 0 : l.pop * Math.exp(-dt * 8);
      const R = o.R + l.pop, Nx = s * cr - c * sp * sr, Ny = s * sr + c * sp * cr, Nz = c * cp, Tx = c * cr + s * sp * sr, Ty = c * sr - s * sp * cr, Tz = -s * cp, Vx = -cp * sr, Vy = cp * cr, Vz = -sp;   /* its way out, along and down */
      const far = 0.5 + 0.5 * c, hot = l.g.bead || on > 0.35 ? 1 : 0, dim = 0.24 + 0.76 * far * far, bx = R * Nx, by = R * Ny, bz = R * Nz;
      l.face = c > R / (WF * cp); l.c0 = c;
      if (l.face) { const w = WF - bz, u = (WF / w) * K; l.x = o.x + bx * u; l.y = o.y + by * u; l.a = u * (Tx + (bx * Tz) / w); l.b = u * (Ty + (by * Tz) / w); l.d = u * (Vx + (bx * Vz) / w); l.e = u * (Vy + (by * Vz) / w); l.ex = u * Nx; l.ey = u * Ny; l.nz = Nz; l.bz = bz; }
      if (!walls) continue;
      const P = l.g.P, ST = Math.max(2, Math.min(28, Math.ceil(Math.max(Math.abs(Nx) / cw, Math.abs(Ny) / ch) * E * K * near * 1.05) + 1)), dE = E / ST;
      for (let i = 0; i < P.length; i += 4) {
        const wx = P[i + 2] * Tx + P[i + 3] * Vx, wy = P[i + 2] * Ty + P[i + 3] * Vy, wz = P[i + 2] * Tz + P[i + 3] * Vz; let qx = bx + P[i] * Tx + P[i + 1] * Vx, qy = by + P[i] * Ty + P[i + 1] * Vy, qz = bz + P[i] * Tz + P[i + 1] * Vz;
        if (wz * (WF - qz) - wx * qx - wy * qy <= 0) continue;   /* (a wall turned away) */
        const lit = (0.2 + 0.8 * Math.max(0, lx * wx + ly * wy + lz * wz)) * dim;
        for (let q = 0; q <= ST; q++, qx -= dE * Nx, qy -= dE * Ny, qz -= dE * Nz) { const u = (WF / (WF - qz)) * K, X = qx * u, Y = qy * u; if (qz < 0 && X * X + Y * Y < disc) continue;   /* (behind what it goes round) */
          const C = Math.floor((ox + X) / cw), r = Math.floor((oy + Y) / ch); if (C < 0 || r < 0 || C >= cols || r >= rows) continue; const k = r * cols + C; if (qz <= Z[k]) continue; Z[k] = qz; V[k] = Math.min(1, lit * (1 - 0.72 * (q / ST)) + 0.14 * on * far); H[k] = hot; }
      }
      if (c < (R - E) / (WF * cp)) {   /* seen from inside: its back, in characters */
        const F = l.g.F, r1 = R - E, ax = r1 * Nx, ay = r1 * Ny, az = r1 * Nz, v = (0.16 + 0.3 * far + 0.12 * Math.abs(c)) * (1 + 0.4 * on);
        for (let i = 0; i < F.length; i += 2) { const qz = az + F[i] * Tz + F[i + 1] * Vz, u = (WF / (WF - qz)) * K, X = (ax + F[i] * Tx + F[i + 1] * Vx) * u, Y = (ay + F[i] * Ty + F[i + 1] * Vy) * u; if (qz < 0 && X * X + Y * Y < disc) continue;
          const C = Math.floor((ox + X) / cw), r = Math.floor((oy + Y) / ch); if (C < 0 || r < 0 || C >= cols || r >= rows) continue; const k = r * cols + C; if (qz + 1 <= Z[k]) continue; Z[k] = qz + 1; V[k] = v; H[k] = hot; }
      }
    }
    const a = o.a * o.wall, put = o.bare ? gl : cell, out = o.gone || 0, fly = out && o.burst; for (let k = 0; k < n; k++) if (Z[k] > -1e8) { const C = k % cols, r = (k / cols) | 0, h = out ? hash(C, r, 23) : 1; if (h < out) continue; const x = x0 + (C + 0.5) * cw, y = y0 + (r + 0.5) * ch;
      put(A, V[k] * a, H[k], fly ? x + (x - o.x) * fly * (0.3 + h) : x, fly ? y + (hash(r, C, 5) - 0.5) * fly * G.px * 1.6 : y); }
  };
  const lampOn = (l, [x, y, r]) => {   /* the light of the pointer on one face, in the letter's own plane: white by it, stone far from it */
    const det = l.a * l.e - l.b * l.d || 1e-3, X = x - l.x, Y = y - l.y, u = (X * l.e - Y * l.d) / det, v = (Y * l.a - X * l.b) / det, q = r / Math.sqrt(Math.abs(det)), f = g.createRadialGradient(u, v, 0, u, v, q), k = 0.5 + 0.5 * clamp((l.c0 - 0.05) / 0.6);
    for (const [at, c] of [[0, 255], [0.35, 250], [0.7, 205], [1, 158]]) { const w = Math.round(c * k); f.addColorStop(at, "rgb(" + w + "," + w + "," + w + ")"); } return f;
  };
  /* on a phone the faces come from a picture. Each one leans its own way in every frame, so the browser had to draw its outline again every time (strokeText and fillText were
     over a third of a frame of the selector). Two pictures of each letter, made once: all in black with its edge (row 0), and its face alone in white (row 1). The black one
     and, over it, the white one as strong as the light on it give the same solid grey letter. Null on a computer, or while the font is not in: there they are drawn as before */
  const faceArt = (G) => {
    if (Q.tier < 1 || !G.ok) return null; if (G.art && G.art.d === dpr) return G.art;
    const s = dpr * 1.5, at = {}, lw = Math.max(1.2, G.px * 0.036), h = Math.ceil(G.px * 1.6), c = document.createElement("canvas"), x = c.getContext("2d"); let X = 0;
    for (const l of G.L) if (!l.g.bead && !at[l.g.ch]) { const w = Math.ceil(l.g.w + lw * 2 + 6); at[l.g.ch] = { x: X, w }; X += Math.ceil(w * s); }
    const H = Math.ceil(h * s); if (!X || X > 4096) return (G.art = { d: dpr, at: {}, s: 0 }); c.width = X; c.height = H * 2;
    x.font = G.font; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.lineJoin = "round"; x.lineWidth = lw; x.strokeStyle = "#000";
    for (const ch in at) { const q = at[ch]; for (const row of [0, 1]) { x.setTransform(s, 0, 0, s, q.x + (q.w * s) / 2, row * H + H / 2); if (!row) x.strokeText(ch, 0, G.base); x.fillStyle = row ? "#fff" : "#000"; x.fillText(ch, 0, G.base); } }
    return (G.art = { d: dpr, at, s, c, h, H });
  };
  const faceFit = (P, l) => P && P.s && Math.max(Math.hypot(l.a, l.b), Math.hypot(l.d, l.e)) * dpr <= P.s * 1.15 ? P.at[l.g.ch] : null;   /* (nearer than its picture was made for, it is drawn) */
  const faceStamp = (P, q, row) => g.drawImage(P.c, q.x, row * P.H, q.w * P.s, P.H, -q.w / 2, -P.H / P.s / 2, q.w, P.H / P.s);
  const lampAt = (l, [x, y, r]) => {   /* the same light as lampOn, for the whole of a small letter */
    const q = Math.min(1, Math.hypot(x - l.x, y - l.y) / r), k = 0.5 + 0.5 * clamp((l.c0 - 0.05) / 0.6); return k * (q < 0.35 ? 255 - 5 * (q / 0.35) : q < 0.7 ? 250 - 45 * ((q - 0.35) / 0.35) : 205 - 47 * ((q - 0.7) / 0.3));
  };
  const ringFaces = (G, o) => {   /* each in its own plane */
    if (o.gone >= 1) return; const left = 1 - (o.gone || 0);
    g.save(); g.globalAlpha = o.a; g.font = G.font; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.strokeStyle = "#000"; g.lineWidth = Math.max(1.2, G.px * 0.036);
    const deep = o.wall < 0.98 ? 7 : 0;   /* (too big for characters, going through it: its walls are a few layers of itself) */
    if (deep) for (let q = 0; q < deep; q++) { g.fillStyle = "rgb(" + (o.on > 0.35 ? (40 + 22 * q) + ",4,4" : [0, 0, 0].fill(24 + 12 * q).join(",")) + ")"; g.globalAlpha = o.a * (1 - o.wall);
      for (const l of G.L) { if (!l.face || l.g.bead) continue; const e = o.E * (1 - q / deep), w = o.wf - l.bz, k = 1 - (e * l.nz) / (w + e * l.nz); g.setTransform(l.a * k * dpr, l.b * k * dpr, l.d * k * dpr, l.e * k * dpr, (o.x + (l.x - o.x - l.ex * e) * k) * dpr, (o.y + (l.y - o.y - l.ey * e) * k) * dpr); g.fillText(l.g.ch, 0, G.base); } }
    g.globalAlpha = o.a * clamp(left * 3);   /* (the hairlines between open cells go too) */
    const P = faceArt(G), ga = g.globalAlpha;
    for (const l of G.L) { if (!l.face || l.x < -G.px * o.K * 2 || l.x > VW + G.px * o.K * 2) continue; g.setTransform(l.a * dpr, l.b * dpr, l.d * dpr, l.e * dpr, l.x * dpr, l.y * dpr);
      if (l.g.bead) { g.fillStyle = "#ff1a1a"; const w = l.g.bw * left; g.fillRect(-w / 2, l.g.by + (l.g.bw - w) / 2, w, w); continue; }
      const q = faceFit(P, l); if (q) faceStamp(P, q, 0); else g.strokeText(l.g.ch, 0, G.base);
      if (q && !(o.lamp && G.px > 80)) { g.globalAlpha = (ga * (o.lamp ? lampAt(l, o.lamp) : 70 + 185 * clamp((l.c0 - 0.05) / 0.75))) / 255; faceStamp(P, q, 1); g.globalAlpha = ga; continue; }   /* (a big one keeps the light passing over it) */
      g.fillStyle = o.lamp ? lampOn(l, o.lamp) : GREY[Math.round(16 * clamp((l.c0 - 0.05) / 0.75))]; g.fillText(l.g.ch, 0, G.base); }
    g.restore();
  };
  /* how a ring rolls: on its own it slows down as a word comes to face you (so it reads) and hurries to the next; held, it brings the nearest word round to the front.
     st: ph where it is, v how fast; push: what spins it by hand */
  const ringRoll = (st, n, held, speed, push, dt) => {
    const h = Math.min(dt, 0.05); if (reduced) { st.ph = 0; return; }
    if (held) { const seg = TURN / n, to = Math.round((st.ph + st.v * 0.12) / seg) * seg; for (let q = 0; q < 2; q++) { st.v += ((to - st.ph) * 70 - st.v * 14) * h * 0.5; st.ph += st.v * h * 0.5; } }
    else { st.v += (-speed * (1 - 0.84 * Math.cos(st.ph * n)) + push - st.v) * (1 - Math.exp(-dt * 5)); st.ph += st.v * h; }
  };
  /* the names on the selector. The word in the page stays in its place (it gives the size and the pointer), but unseen; a drag of the carousel spins them all; pointing
     at a world (or the keyboard's focus) holds its name in front, red; the one you go into opens and lets you through */
  const WL = [], NS = {}, NPT = 0.44, LEAN = [-0.2, 0.15, -0.13, 0.19], ROLL = [0.62, 0.55, 0.6, 0.66];
  const nameR = () => miniR() * 1.72;
  const namePx = () => { const n = $(".it--sys .sysn", world), sz = VW + "x" + VH + NK.tall + NK.short; if (n && n.__sz !== sz) { n.__sz = sz; n.__px = parseFloat(getComputedStyle(n).fontSize) || 32; } return (n && n.__px) || 32; };   /* (the size is read once per screen size: reading a style every frame costs) */
  /* the room a world takes with its name round it, at full size (px from its centre): half its width, above, below, and the way in under it (beside it on a phone on its side) */
  B.nameBox = () => { const M = miniR(), R = nameR(), px = namePx(), f = R * Math.sin(NPT); return { w: R * 1.05 + 6, up: Math.max(M * 1.26, f * 0.9 + px * 0.42), dn: Math.max(M * 1.26, f * 1.13 + px * 0.46), btn: NK.short ? 0 : 36 }; };
  const drawNames = (dt) => {
    if (!WL.length && !B.sys.some((s) => s.a > 0.01)) return;
    /* the worlds in small, the walls of the letters and the letters behind go in one draw (each trip to the GPU's canvas costs a copy; the orbits keep clear of the ring, so it can all come last) */
    const A = NK.glyphs(NK.tall || NK.short ? 4 : 4.5, false, true), m = NK.mouse, ptr = m.moved && !m.touch && !NK.touch && !reduced; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); glBegin(A);
    for (const s of B.sys) { if (s.a < 0.01) continue; const on = B.sysHov === s.key && !B.fly, K = s.k || 1; s.mt = (s.mt || s.i * 1.7) + (reduced ? 0 : dt * (on ? 2 : 1)); MINI[s.key](A, s.sx, s.sy, miniR() * K * 0.92, s.mt, s.a * (0.6 + 0.4 * clamp((K - B.sysK0()) / (1 - B.sysK0()))), on); }
    const vo = dt > 0 && NS.t !== undefined ? clamp(((B.orbT || 0) - NS.t) / dt, -40, 40) : 0; NS.t = B.orbT || 0;
    WL.sort((p, q) => (p.b.oz || 0) - (q.b.oz || 0));
    for (const it of WL) {
      const b = it.b, px = namePx(), G = ringGeo(it.el.firstElementChild.textContent.toLowerCase(), px, nameR(), 1, 3, 1.75), st = NS[b.key] || (NS[b.key] = { ph: 0.3 - b.i * 0.06, v: 0, on: 0 }), on = B.sysHov === b.key && !B.fly;
      st.on += ((on || it.out ? 1 : 0) - st.on) * (1 - Math.exp(-dt * 9)); st.v += (vo * 1.5 - it.out * 40) * Math.min(dt, 0.05); ringRoll(st, G.n, true, 0, 0, dt);   /* (always one whole name in front: a drag rolls it on to the next, and at rest it only rocks) */
      const rock = reduced ? 0 : 0.11 * Math.sin((NS.clock = (NS.clock || 0) + dt / WL.length) * ROLL[b.i] * 1.6 + b.i * 1.9) * (1 - st.on);
      const open = 1 - Math.pow(1 - clamp(it.q), 2), K = it.k * (1 + 0.08 * st.on);
      const o = (it.o = { x: it.x, y: it.y, K, R: G.R * (1.7 - 0.7 * open), E: Math.min(px * 0.55, G.R - miniR() * 1.2) * (1 + 0.12 * st.on), ph: st.ph + rock + (1 - open) * 2.4, pt: NPT - (reduced ? 0 : m.ny * 0.12) - 0.1 * st.on, ro: LEAN[b.i] * (1 - 0.7 * st.on) + (reduced ? 0 : m.nx * 0.05), wf: 620, disc: miniR() * 1.12 * it.k, on: st.on, a: it.a, wall: 1 - smooth(1.7, 2.6, K), ptr });
      ringCells(A, G, o, dt); it.G = G;
    }
    glFlush(); g.restore();
    for (const it of WL) ringFaces(it.G, it.o);
  };
  /* the focus corners: thin, faint and short, so they mark without shouting (the same on the selector and round a lit group of the constellation) */
  const drawSysFrame = (T) => {   /* the lit structure: the same red corners as a lit group of the constellation (its name already stands beside it) */
    const want = B.sysHov && !B.fly ? B.sysHov : null; if (want) sysFK = want; sysFA += ((want ? 1 : 0) - sysFA) * 0.2; if (sysFA < 0.03 || !sysFK) return;
    const s = B.sys.find((q) => q.key === sysFK), al = sysFA * s.a; if (al < 0.03) return;
    const X = B.nameBox(), K = (s.k || 1) * 1.08, x0 = s.sx - X.w * K - 4, y0 = s.sy - X.up * K - 4, x1 = s.sx + X.w * K + 4, y1 = s.sy + X.dn * K + 4, L = RET.L;   /* round the world and its name */
    g.strokeStyle = rgba(true, RET.a * al); g.lineWidth = RET.lw; g.beginPath();
    g.moveTo(x0, y0 + L); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.moveTo(x1 - L, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + L);
    g.moveTo(x1, y1 - L); g.lineTo(x1, y1); g.lineTo(x1 - L, y1); g.moveTo(x0 + L, y1); g.lineTo(x0, y1); g.lineTo(x0, y1 - L); g.stroke(); g.lineWidth = 1;
  };

  /* the call in the contact: the same ring of letters, big, round the way to write; the pointer passing or the scroll push it, and the address or its button, pointed at,
     bring the word to the front. Its letters are drawn at one size and scaled as you come (o.r), so nothing is made again on the way */
  const CS = { ph: 0.5, v: 0, on: 0, held: false }; let cA = null;
  { const a = singles[0] && $(".mail", singles[0].el); if (a) { const set = (v) => () => { CS.held = v; }; a.addEventListener("pointerenter", set(true)); a.addEventListener("pointerleave", set(false)); a.addEventListener("focusin", set(true)); a.addEventListener("focusout", set(false)); } }
  const drawCall = (o, dt, vel, rim) => {   /* rim: draws the ring of the wave under the letters, in the same go (each trip to the GPU's canvas costs a copy) */
    const H = hw || hello3(), K = o.r / (H.R * HF), fl = B.fly, al = o.a * smooth(0.12, 0.3, K) * (fl && !fl.end && fl.from === "hub" && fl.key === "hello" ? smooth(0.3, 0.6, fl.k) : 1), A = NK.glyphs(al < 0.01 ? clamp(o.r / 44, 5, 9) : NK.tall || NK.short ? 4.5 : 7.5, false, al >= 0.01);   /* (from the selector, once its small ring has opened) */
    if (al < 0.01) { glBegin(A); rim(A); glFlush(); return; }
    const m = NK.mouse, G = ringGeo(I.t("footer.cta").toLowerCase(), H.px, H.R, NK.tall || NK.short ? 2 : 3, NK.tall || NK.short ? 4 : 6, NK.tall ? 2.6 : 2.1, 0.8), ptr = m.moved && !m.touch && !NK.touch && B.at === "hello" && !B.fly;
    CS.on += ((CS.held && !B.fly ? 1 : 0) - CS.on) * (1 - Math.exp(-dt * 7)); ringRoll(CS, G.n, CS.held && !B.fly, 0.42, clamp(-vel / 900, -5, 5), dt);
    const q = { x: o.x, y: o.y - H.ro * H.R * K, K, R: H.R, E: H.px * 0.42 * (1 + 0.12 * CS.on), ph: CS.ph, pt: Math.asin(H.t) - m.ny * 0.05, ro: -0.05 + m.nx * 0.03, wf: H.R * HW, disc: 0, on: CS.on, a: al, wall: 1 - smooth(1.6, 2.4, K), ptr, bare: true };
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); glBegin(A); rim(A); ringCells(A, G, q, dt); glFlush(); g.restore(); ringFaces(G, q);
  };

  /* the heading of "about": up to two lines of the same solid letters, each bent a little, one up and one down, like the two
     sides of one drum. Its letters roll in as you arrive; the type of the page keeps their place and size, unseen */
  const AWF = 3.4, TL = [];
  const drawTitles = (T, dt) => {
    if (!TL.length) return; const m = NK.mouse, ptr = m.moved && !m.touch && !NK.touch && !reduced, small = NK.tall || NK.short;
    const A = NK.glyphs(small ? 4 : 5, false, true), rings = []; g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); glBegin(A);
    for (const it of TL) {
      const at = it.at, K = ((AWF - 1) / AWF) * it.sc, px0 = Math.round(at.fs * 1.06), R = Math.round(VW * (NK.tall ? 1.5 : 0.95)), k = reduced ? 1 : it.tp;
      at.s.lines.forEach(([txt], i) => {
        const key = "t" + i, G0 = ringGeo(txt, px0, R, 2, 3, 3, 0), sd = i ? 1 : -1, pt = 0.1 * sd - (reduced ? 0 : m.ny * 0.05), n = G0.L.length, wide = R * Math.sin(Math.min(1.2, G0.w / 2 / R)) * it.sc;
        for (let q = 0; q < n; q++) G0.L[q].late = 1.5 * Math.pow(1 - clamp(k * 1.7 - (0.7 * q) / n), 3);
        const u = AWF / (AWF - Math.cos(pt)), ph = reduced ? 0 : Math.sin(T * 0.5 + i) * 0.008;
        const o = { x: it.hx + wide, y: it.hy + (i - 0.5) * at.fs * 1.02 * it.sc - R * Math.sin(pt) * u * K, K, R, E: px0 * 0.5, ph, pt, ro: 0, wf: R * AWF, disc: 0, on: 0, a: it.hop * smooth(0, 0.25, k), wall: 1 - smooth(1.7, 2.6, it.sc), ptr, bare: true };
        ringCells(A, G0, o, dt); rings.push([G0, o]); it[key] = o; });
    }
    glFlush(); g.restore(); for (const [G, o] of rings) ringFaces(G, o);
  };
  /* the hero (NK, 2026-12-22: "hazlo todo"): the portrait in characters, NK in front of it, big and solid, and the name rolling round both, behind the neck and in front
     of the chest. The pointer is the light: the faces of the letters, their walls, the portrait and the shadow of NK on it all follow it. Everything opens into characters
     and closes again (openCells). Scrolling goes through NK: the letters come apart and their characters fly on to form the pictures of the modes (swarm).
     heroLay: where each thing stands (px): the portrait's square, NK, the ring (its front letters at fy) */
  const HWF = 2.6, HS = { ph: 2.6, v: 0, on: 0, lx: 0, ly: 0, lk: 0, f0: 0, poke: 0 }; let HY = null, FG = null;
  const heroLay = () => {
    const tall = NK.tall, sh = NK.short, it = items.find((q) => q.el.classList.contains("it--rows")), fr = items.find((q) => q.frame), h = it.el.offsetHeight, foot = VH - 44, cx = sh ? VW * 0.31 : VW / 2;
    const U = tall ? Math.min(VW * 1.95, (foot - 58 - h - 40) / 0.72) : sh ? foot : Math.min(VH, VW * 0.58), S = U * (tall ? 0.6 : 0.8), px = Math.round(U * (tall ? 0.2 : sh ? 0.3 : 0.33)), npx = Math.round(tall ? Math.min(VW * 0.112, U * 0.07) : U * (sh ? 0.105 : 0.098));
    const high = S * 0.6 + px * 0.82 + npx * (tall ? 1.05 : 0.95), top = tall ? 58 + Math.max(0, foot - 58 - high - npx - 24 - h) * 0.42 : sh ? 12 : 46 + (VH - U) * 0.42, ny = top + S * 0.6 + px * 0.42, fy = top + high;
    HY = { key: VW + "x" + VH, cx, S, x: cx - S / 2, y: top, px, ny, npx, fy, R: Math.round(tall ? VW * 0.8 : U * 0.7) };
    if (!sh) (tall ? it.pt : it.pw)[1] = (tall ? fy + npx + 14 + h / 2 : foot - Math.max(20, VH * 0.035) - h / 2) / VH - 0.5; it.bobA = tall ? 2 : 3;
    for (const p of [fr.pw, fr.pt, fr.ps]) { p[0] = cx / VW - 0.5; p[1] = (top + S / 2) / VH - 0.5; } fr.el.style.width = fr.el.style.height = Math.round(S) + "px";
  };
  /* its eyes, drawn a little taller than the map has them (2026-12-22, NK asked for it): only the drawing, the map stays as it is. Rows are read from nearer the middle of the eye
     and the skin above and below gives way, so the glasses do not move and no eye gets wider. [middle, top, bottom, the glasses above, where the cheek is as before], in pixels of a map of 384 */
  const EYES = [[162, 129.5, 138, 126, 154], [221.5, 130.5, 138.5, 127, 155]], TALLER = [1, 2];
  const eyed = (im) => {
    const W = im.width, H = im.height, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const I = x.getImageData(0, 0, W, H), D = I.data, O = D.slice(), u = W / 384;
    for (const [cx, t, b, y0, y1] of EYES) for (let q = Math.ceil((cx - 21) * u); q < (cx + 21) * u; q++) {
      const k = 1 - smooth(13, 21, Math.abs(q / u - cx)), A = [y0, t - TALLER[0] * k, b + TALLER[1] * k, y1], B = [y0, t, b, y1];
      for (let r = Math.ceil(y0 * u); r < y1 * u; r++) { const y = r / u, j = y < A[1] ? 0 : y < A[2] ? 1 : 2, v = (B[j] + (y - A[j]) / (A[j + 1] - A[j]) * (B[j + 1] - B[j])) * u, f = Math.floor(v);
        for (let e = 0; e < 3; e++) D[(r * W + q) * 4 + e] = O[(f * W + q) * 4 + e] * (1 - v + f) + O[((f + 1) * W + q) * 4 + e] * (v - f); }
    }
    x.putImageData(I, 0, 0); return c;
  };
  /* the portrait as cells: where each one is, how light, how near (the head is a rounded body, so it turns a little as you move) and which way it faces */
  const faceGeo = (S, A) => {
    const im = NK.img.face; if (!im) return null; const key = S + "|" + A.cw + "|" + A.ch; if (FG && FG.key === key) return FG;
    const ch = A.ch * 0.88, cols = Math.ceil(S / A.cw), rows = Math.ceil(S / ch), c = document.createElement("canvas"); c.width = cols; c.height = rows; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(eyed(im), 0, 0, cols, rows);
    const D = x.getImageData(0, 0, cols, rows).data, P = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const i = (r * cols + q) * 4, u = (q + 0.5) / cols, t = (r + 0.5) / rows, low = smooth(0.66, 0.94, t), side = 1 - smooth(0, 0.16, Math.min(u, 1 - u)), h = hash(q, r, 21); if (D[i + 3] < 128 || h < Math.max(low, side)) continue;   /* (it comes apart towards its edges) */
      const ex = (u - 0.5) / 0.29, ey = (t - 0.33) / 0.31, e = ex * ex + ey * ey, z = e < 1 ? Math.sqrt(1 - e) : 0, nx = e < 1 ? ex : clamp((u - 0.5) * 1.6, -0.8, 0.8), ny = e < 1 ? ey * 0.8 : -0.25;
      P.push((q + 0.5) * A.cw, (r + 0.5) * ch, Math.pow(D[i] / 255, 1.05) * (1 - 0.75 * low) * (1 - 0.5 * side), z, nx, ny, h, t); }
    return (FG = { key, S, P: Float32Array.from(P) });
  };
  /* its tones: how much light each character really gives at this size, measured once from the atlas. For every tone, the three nearest that fill their cell evenly (a "_" or
     a "-" side by side make dark lines across a cheek), so the light runs without steps */
  const tones = (A) => {
    if (A.tone) return A.tone; const x = A.c.getContext("2d"), D = x.getImageData(0, 0, A.gw * A.n, A.gh * 4).data, W = A.gw * A.n, C = [];
    for (let row = 0; row < 4; row++) for (let k = 0; k < A.n; k++) { const R = []; let m = 0; for (let y = 0; y < A.gh - 1; y++) { let q = 0; for (let i = 0; i < A.gw - 1; i++) q += D[((row * A.gh + y) * W + k * A.gw + i) * 4 + 3]; R.push(q); m += q; } m /= R.length; if (m) C.push([m, Math.sqrt(R.reduce((e, q) => e + (q - m) * (q - m), 0) / R.length) / m, k, row]); }
    const L = C.map((c) => c[0]).sort((p, q) => p - q), top = L[Math.floor(L.length * 0.985)], out = new Uint8Array(128 * 6);
    for (let i = 0; i < 128; i++) { const w = (i / 127) * top, cost = (c) => Math.abs(c[0] - w) / top + 0.1 * Math.min(1, (2.5 * w) / top) * c[1]; C.sort((p, q) => cost(p) - cost(q)); for (let j = 0; j < 3; j++) { out[i * 6 + j * 2] = C[j][2]; out[i * 6 + j * 2 + 1] = C[j][3]; } }
    return (A.tone = out);
  };
  const toned = (A, v, h, x, y, red = 0) => {   /* one cell in those tones, black behind it */
    if (gbA !== A) return cell(A, v, red, x, y); if (x < -24 || x > VW + 24 || y < -24 || y > VH + 24) return; const Q = tones(A), i = Math.min(127, (v * 128) | 0) * 6 + ((h * 97 * 3) % 3 | 0) * 2, X = x - A.cw / 2, Y = y - A.ch / 2;
    if (gbM + 12 >= GBN) glFlush(true); GB[gbM++] = X; GB[gbM++] = Y; GB[gbM++] = 0; GB[gbM++] = -1; if (v < 0.025) return; GB[gbM++] = X; GB[gbM++] = Y; GB[gbM++] = Q[i]; GB[gbM++] = Q[i + 1] + 4 * red;
    if (v > 1) { const j = Math.min(127, 3 + (((v - 1) * 200) | 0)) * 6; GB[gbM++] = X; GB[gbM++] = Y; GB[gbM++] = Q[j]; GB[gbM++] = Q[j + 1] + 4 * red; }   /* (the brightest are struck twice) */
  };
  /* the glitch in the eyes: every few seconds, for half a second, slices at their height jump aside in fits and starts and some of their characters turn red, then all is back in
     its place. [from, to, how far] six times; the last two are only a line that trembles now and then, so the look is never quite still */
  const EYE = 0.347, TEAR = new Float32Array(18);
  const tears = (T, S, k) => {
    TEAR.fill(0); if (k < 1 || still) return 0;   /* (nor in the picture a trip builds: it stands still) */
    const n = Math.floor(T / 3.2), q = T - n * 3.2 - 1.6 * hash(n, 1, 51), on = (q > 0 && q < 0.55 || performance.now() < HS.poke) && !(q > 0.24 && q < 0.32), s = n * 16 + Math.floor(q * 9), w = Math.floor(T * 2.3);
    const put = (i, y, h, d) => { TEAR[i * 3] = y; TEAR[i * 3 + 1] = y + h; TEAR[i * 3 + 2] = d; };
    if (on) for (let i = 0; i < 4; i++) put(i, EYE - 0.045 + i * 0.022 + hash(s, i, 52) * 0.012, 0.009 + 0.016 * hash(s, i, 53), (hash(s, i, 54) < 0.5 ? -1 : 1) * (0.025 + 0.075 * hash(s, i, 55)) * S);
    else if (hash(w, 1, 56) > 0.7) put(4, EYE - 0.03 + 0.06 * hash(w, 2, 56), 0.006, (hash(w, 3, 56) - 0.5) * S * 0.035);
    return on ? 1 + s : 0;
  };
  /* where the eyes are on the screen, and what they do when touched (js/secrets.js): the same glitch, for longer */
  B.eyesAt = () => (HY && NK.img.face && NK.scroll.y < VH * 0.08 ? { x: HY.cx, y: HY.y + HY.S * EYE, w: HY.S * 0.15, h: Math.max(22, HY.S * 0.05) } : null);
  B.poke = () => { HS.poke = performance.now() + 1100; };
  /* and with it, scraps of big characters over the eyes: a few short runs that last a blink */
  const drawShards = (A, o, tr) => {
    const S = HY.S, mx = HY.cx, my = HY.y + S * 0.45; for (let i = 0; i < 5; i++) {
      const len = 3 + Math.floor(hash(tr, i, 61) * 9), x0 = mx + ((i % 2 ? 0.085 : -0.085) + (hash(tr, i, 62) - 0.5) * 0.2) * S, y = HY.y + S * (EYE + (hash(tr, i, 63) - 0.5) * 0.08) + 0.9 * o.dy, hot = hash(tr, i, 64) > 0.55 ? 1 : 0;
      for (let c = 0; c < len; c++) { const h = hash(tr * 7 + c, i, 65); if (o.out && h * 0.8 + 0.1 < o.out) continue; cell(A, 0.55 + 0.43 * h, hot, mx + (x0 + (c - len / 2) * A.cw + 0.9 * o.dx - mx) * o.sc, my + (y - my) * o.sc); }
    }
  };
  const drawFace = (A, o) => {   /* o: k how formed (0..1, from the top down), out how undone, dx, dy where it stands, sc its scale, light, lamp */
    const F = faceGeo(HY.S, A); if (!F) return; const P = F.P, [lx, ly] = o.light, r2 = HY.S * HY.S * 0.09, tk = Math.floor(o.T * 9), mx = HY.cx, my = HY.y + HY.S * 0.45;
    if (NK.glyphFace && NK.glyphFace(g, A, F, tones(A), { org: [HY.x, HY.y], mov: [o.dx, o.dy], mid: [mx, my], lamp: o.lamp, light: o.light, k: o.k, out: o.out, sc: o.sc, r2, tk, tear: TEAR }, VW, VH)) return;
    glBegin(A);   /* (no WebGL2: the same, a cell at a time) */
    for (let i = 0; i < P.length; i += 8) {
      const h = P[i + 6], t = P[i + 7], f = o.k * 1.35 - t - h * 0.12; if (f < 0 || (o.out && h * 0.8 + 0.1 < o.out)) continue;
      let x = HY.x + P[i], y = HY.y + P[i + 1]; const z = P[i + 3], v0 = P[i + 2], ddx = x - o.lamp[0], ddy = y - o.lamp[1]; x += z * o.dx; y += z * o.dy; let red = 0;
      for (let j = 0; j < 18; j += 3) if (t >= TEAR[j] && t < TEAR[j + 1]) { x += TEAR[j + 2]; red = j < 12 && hash(i >> 6, tk, 9) > 0.7 ? 1 : 0; }
      if (o.sc !== 1) { x = mx + (x - mx) * o.sc; y = my + (y - my) * o.sc; }
      let v = v0 * (0.92 + 0.22 * (P[i + 4] * lx + P[i + 5] * ly) + 0.3 * Math.exp(-(ddx * ddx + ddy * ddy) / r2)), hot = 0;
      if (f < 0.09) { v = 0.35 + 0.6 * hash(i, tk, 3); hot = 1; } else v += (h - 0.5) * 0.11 + (hash(i, tk, 7) > 0.97 ? 0.12 : 0);   /* (a grain, so the light has no steps; some of its characters change) */
      if (hot) cell(A, v, 1, x, y); else toned(A, 1.36 * (v > 0.9 ? 0.9 + (v - 0.9) * 0.5 : Math.max(0, v)), h, x, y, red);
    }
    glFlush();
  };
  /* the characters of the letters fly past you and on to the three pictures of the modes. Each one leaves a point of a letter and has a place in a picture */
  const SW = { key: "", n: 0, T: null };
  const swarmTo = () => {   /* the places: cells of the pictures, as they stand when all has come in */
    const pl = NK.stage && NK.stage.plates ? NK.stage.plates() : []; for (const q of pl) if (!q.pts) q.draw(0); if (pl.length < 3 || pl.some((q) => !q.pts)) return false; const key = VW + "x" + VH; if (SW.key === key) return true;
    const cvs = $$("#sel .sel__art canvas"), out = [], n = (SW.n = NK.quality.tier >= 2 ? 500 : NK.tall || NK.short ? 900 : 2100);
    for (let i = 0; i < n; i++) { const k = i % 3, p = pl[k].pts, j = Math.floor(hash(i, 1, 31) * (p.length / 4)) * 4; let x = 0, y = 0; for (let e = cvs[k]; e && e.id !== "sel"; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } out.push(x + p[j], y + p[j + 1], p[j + 2], p[j + 3]); }
    SW.T = Float32Array.from(out); SW.key = key; return true;
  };
  const swarm = (A, p, T, Gs) => {
    if (!swarmTo()) return; const N = SW.n, Q = SW.T, tk = Math.floor(T * 10), Ls = []; for (const [G, w] of Gs) for (const l of G.L) if (l.face && !l.g.bead) for (let q = 0; q < w; q++) Ls.push(l);
    if (!SW.src || SW.src.length < N * 2) SW.src = Float32Array.from({ length: N * 2 }, (_, i) => (hash(i, 5, 31) - 0.5) * (i % 2 ? VH : VW));   /* (come upon half way: from all round) */
    for (let i = 0; i < N; i++) {
      const h = hash(i, 2, 31), h2 = hash(i, 3, 31), h3 = hash(i, 4, 31), born = smooth(0.1 + 0.08 * h, 0.16 + 0.1 * h, p), k = smooth(0.3 + 0.16 * h2, 0.72 + 0.14 * h2, p), end = 1 - smooth(0.86, 0.97, p); if (born <= 0 || end <= 0) continue;
      if (p < 0.36 && Ls.length) { const l = Ls[i % Ls.length], F = l.g.F, j = Math.floor(h3 * (F.length / 2)) * 2; SW.src[i * 2] = l.x + l.a * F[j] + l.d * F[j + 1] - HY.cx; SW.src[i * 2 + 1] = l.y + l.b * F[j] + l.e * F[j + 1] - VH / 2; }
      const b = smooth(0.1, 0.5, p), q = (1 + b * (0.25 + 1.5 * h * h)) / (1 + (b * Math.hypot(SW.src[i * 2] / VW, SW.src[i * 2 + 1] / VH)) / (0.35 + 0.35 * h3)), sx = HY.cx + SW.src[i * 2] * q, sy = VH / 2 + SW.src[i * 2 + 1] * q,   /* (they spread, but stay round the screen) */
        w = Math.sin(Math.PI * k) * (h2 - 0.5) * VH * 0.35, j = i * 4;
      const x = lerp(sx, Q[j], k) + w * 0.6, y = lerp(sy, Q[j + 1], k) + w, hot = (k > 0.9 ? Q[j + 3] : h3 > 0.9) ? 1 : 0;
      gl(A, born * end * lerp(0.5 + 0.45 * hash(i, tk, 5), Q[j + 2], k * k), hot, x, y);
    }
  };
  I.onLang(() => { HY = null; SW.key = ""; }); NK.onMode(() => { HY = null; SW.key = ""; });
  const drawHero = (now, T, dt, p, no) => {   /* no: now, less the trips (its clock stands still in them) */
    if (!HY || HY.key !== VW + "x" + VH || now - (HY.at || 0) > 1500) { const f = HY && HY.at; if (!f || HY.key !== VW + "x" + VH || p === 0) { heroLay(); HY.at = now; } }   /* (measured again now and then: the fonts, the language) */
    const m = NK.mouse, tall = NK.tall, small = tall || NK.short, ptr = m.moved && !m.touch && !NK.touch, t0 = Math.min(NK.startAt + 450, heroT), el = no - t0, Y = HY; if (el < 0) return;
    const e = smooth(0, 0.5, p), zoom = 1 / (1 - 0.9 * e), out = smooth(0.05, 0.22, p), gone = smooth(0.2, 0.36, p), ny = lerp(Y.ny, VH * 0.5, smooth(0, 0.3, p));   /* (you go through its middle) */
    /* the light: the pointer; without one it goes slowly round by itself */
    HS.lk += ((ptr && now - m.at < 6000 ? 1 : 0) - HS.lk) * (1 - Math.exp(-dt * 3));
    { const ax = Y.cx + Math.cos(T * 0.5) * Y.S * 0.62, ay = Y.ny - Y.S * 0.3 + Math.sin(T * 0.37) * Y.S * 0.3, k = HS.lx ? 1 - Math.exp(-dt * 7) : 1; HS.lx += (lerp(ax, m.x, HS.lk) - HS.lx) * k; HS.ly += (lerp(ay, m.y, HS.lk) - HS.ly) * k; }
    const vx = (HS.lx - Y.cx) / (Y.S * 0.6), vy = (HS.ly - Y.ny) / (Y.S * 0.6), vl = Math.hypot(vx, vy, 0.75), light = [vx / vl, vy / vl, 0.75 / vl], lamp = [HS.lx, HS.ly, Y.S * 1.15];
    const wx = (((el - 3600) % 7000) / 2600) * 1.3 * VW - 0.15 * VW;   /* the wave: 2.6 s to cross, every 7 s */
    if (ptr && now - m.at < 120) { const q = HT[HT.length - 1]; if (!q || Math.hypot(q.x - m.x, q.y - m.y) > 14) HT.push({ x: m.x, y: m.y, a: 1 }); else q.a = 1; if (HT.length > 22) HT.shift(); }
    for (let i = HT.length - 1; i >= 0; i--) { HT[i].a -= dt * 1.1; if (HT[i].a <= 0) HT.splice(i, 1); }
    const raw = Math.max(1 - smooth(900, 2300, el), out), a = 1 - gone, burst = smooth(0.08, 0.3, p) * 0.4;
    /* NK. (Its walls stay in characters to the end and leave with the faces: as smooth layers they stood alone, like grey blocks, once the faces had gone) */
    const RN = Math.round(Y.px * 1.9), GN = ringGeo("NK", Y.px, RN, 2, 3, 2, 0); GN.L.forEach((l, i) => { const q = clamp((el - 120 * i) / 1500); l.late = 2.6 * Math.pow(1 - q, 4) * (i ? 1 : -1); });
    const KN = ((HWF - 1) / HWF) * zoom, phN = Math.sin(T * 0.4) * 0.05 + m.nx * 0.16, ptN = 0.06 - m.ny * 0.12, uN = HWF / (HWF - Math.cos(phN) * Math.cos(ptN));
    const on = { x: Y.cx - RN * Math.sin(phN) * uN * KN * 0.8, y: ny - RN * Math.cos(phN) * Math.sin(ptN) * uN * KN, K: KN, R: RN, E: Y.px * 0.5, ph: phN, pt: ptN, ro: 0, wf: RN * HWF, disc: 0, on: 0, a, wall: out < 1 ? 1 : 0, gone: out, ptr: false, bare: true, light, lamp, wx, T, y0: Y.ny, burst, raw };
    /* the name */
    const GR = ringGeo(D.name.toUpperCase(), Y.npx, Y.R, 2, small ? 3 : 4, tall ? 1.05 : 1.5, 1.1); let over = false; if (ptr && !p) for (const l of GR.L) if (l.face && Math.abs(m.x - l.x) < Y.npx * 0.6 && Math.abs(m.y - l.y) < Y.npx * 0.8) { over = true; break; }
    HS.on += ((over ? 1 : 0) - HS.on) * (1 - Math.exp(-dt * 8)); const inn = 1 - Math.pow(1 - clamp(el / 2000), 3); ringRoll(HS, GR.n, over || el < 2600, 0.34, clamp(-NK.scroll.vel / 900, -5, 5), dt); for (const l of GR.L) l.late = (1 - inn) * 2.2;
    const zr = 1 / (1 - 0.72 * e), KR = ((HWF - 1) / HWF) * zr, pt = Math.asin(clamp((Y.fy - Y.ny) / Y.R, 0, 0.6)) - m.ny * 0.05;
    const or = { x: Y.cx, y: ny, K: KR, R: Y.R * (1.5 - 0.5 * inn), E: Y.npx * 0.5, ph: HS.ph, pt, ro: -0.03 + m.nx * 0.03, wf: Y.R * HWF, disc: 0, on: HS.on, a: a * inn, wall: out < 1 ? 1 : 0, gone: out, ptr, bare: true, light, lamp, wx, T, y0: Y.fy, burst, raw };
    const A = NK.glyphs(small ? 4 : 5, false, true), AF = NK.glyphs(small ? 4 : clamp(Y.S / 170, 3.5, 7), false, true), AB = NK.glyphs(clamp(Y.S / 58, 6, 16), false, true), A2 = NK.glyphs(small ? 5 : clamp(VW / 190, 6, 10), false, true);
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gone < 1) {
      or.half = -1; glBegin(A); ringCells(A, GR, or, dt); glFlush();
      if (NK.img.face) { if (!HS.f0) HS.f0 = no; const k = clamp((no - Math.max(HS.f0, t0 + 300)) / 1700); const f = { k, out: smooth(0.04, 0.24, p) * 1.05, dx: m.nx * 9 * (tall ? 0.5 : 1), dy: m.ny * 6, sc: 1 / (1 - 0.45 * e), light, lamp, T }, tr = p < 0.24 ? tears(T, Y.S, k) : 0; drawFace(AF, f); if (tr) { glBegin(AB); drawShards(AB, f, tr); glFlush(); } }
      /* the shadow of NK on the portrait, away from the light */
      if (raw < 0.9) { g.save(); g.fillStyle = "#000"; g.font = GN.font; g.textAlign = "center"; g.globalAlpha = 0.3 * (1 - raw); const d = Y.px * 0.045, F = faceArt(GN); for (let q = 1; q <= 5; q++) for (const l of GN.L) if (l.face) { g.setTransform(l.a * dpr, l.b * dpr, l.d * dpr, l.e * dpr, (l.x - vx / vl * d * q) * dpr, (l.y - vy / vl * d * q) * dpr); const f = faceFit(F, l); if (f) faceStamp(F, f, 0); else g.fillText(l.g.ch, 0, GN.base); } g.restore(); }
      or.half = 1; glBegin(A); ringCells(A, GN, on, dt); ringCells(A, GR, or, dt); glFlush();
      ringFaces(GN, on); ringFaces(GR, or);
      glBegin(A2); openCells(GN, on, A2); openCells(GR, or, A2); glFlush();
    } else { on.wall = or.wall = 0; or.half = 1; ringCells(A, GN, on, dt); ringCells(A, GR, or, dt); }
    if (p > 0.08) { glBegin(A2); swarm(A2, p, T, [[GN, 7], [GR, 1]]); glFlush(); }
    g.restore();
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
  /* say hello: the call rolls, big, round the way to write to NK, which is measured from the layout (so it is known before the camera gets there).
     hello3: that ring at rest: R its radius, px its letters, t how far it lies (as a circle's height against its width), up and dn how far it reaches over and under its
     middle, off how far under its middle what it goes round stands (the letters in front hang lower than the ones behind stand high) */
  const HW = 3.5, HF = 1.12, HD = 0.09;   /* the eye's distance and the rim's size, in radii; how far under the letters the rim runs */
  const hello3 = () => {
    const vw = NK.VW, vh = NK.VH, R = Math.round(NK.tall ? Math.min(vw * 0.5, vh * 0.27) : NK.short ? Math.min(vw * 0.36, vh * 0.76) : Math.min(vw * 0.42, vh * 0.74)), t = NK.tall ? 0.6 : NK.short ? 0.33 : 0.3, px = Math.round(R * (NK.tall ? 0.27 : NK.short ? 0.2 : 0.25)), c = Math.cos(Math.asin(t)) / HW, f = 1 / (1 - c), b = 1 / (1 + c);
    const up = t * b * R + px * 0.42 * b, dn = Math.max(t * f * R + px * 0.54 * f, (t * HF * f + HD * f) * R + 8), i0 = t * b * R - px * 0.34 * b, i1 = t * f * R - px * 0.36 * f;
    return { R, px, t, up, dn, off: (i1 - i0) / 2 - (NK.short ? 9 : 0), rr: (t * HF * (f + b)) / 2, ro: (t * HF * (f - b)) / 2 + HD * f };   /* rr, ro: the rim's height and how far under the middle it lies (radii) */
  };
  let hw = null, hwAt = 0, hwF = null;
  NK.onResize(() => { hw = null; }); I.onLang(() => { setTimeout(() => { hw = null; }, 80); });
  const chromeM = () => { const g = (q) => { const e = $(q); return e ? e.getBoundingClientRect() : null; }, lo = g(".logo"), hr = g(".hud-r"), dk = g("#dock");
    B.chromeTop = Math.max(lo ? lo.bottom : 0, hr ? hr.bottom : 0, 40); B.chromeR = [lo, hr].filter(Boolean).map((r) => [r.left - 6, r.top, r.right + 6, r.bottom + 6]); B.barTop = Math.max(hr ? hr.bottom : 0, 40); B.dockTop = dk && dk.height ? dk.top : NK.VH - 48; };
  NK.onResize(() => setTimeout(chromeM, 60)); I.onLang(() => setTimeout(chromeM, 120)); setTimeout(chromeM, 300);
  const helloWP = (now) => {
    const it = singles[0], el = it && it.el;
    if (el && (!hw || (B.at === "hello" && !B.fly && now - hwAt > 600))) {   /* measured once, then again only while you are in the world (a measure forces a layout) */
      hwAt = now; const G = hello3(), tag = $(".tag", el), last = $(NK.tall ? ".mail" : ".links", el), core = last.offsetTop + last.offsetHeight - tag.offsetTop;
      /* on a phone the words shrink to what the ring leaves free between the bars. The ring keeps its size, so its room is counted in pixels of the screen: scaled with the words, it was short, and the letters stood on the buttons */
      if (NK.tall) {   /* (on a low phone it also stays over the two buttons at the bottom, in the middle of what is left) */
        const low = NK.VH < 720, top = low ? 90 : 66, bot = NK.VH - (($("#dock") || {}).offsetHeight || 44) - (low ? 66 : 14), rest = el.offsetHeight - parseFloat(getComputedStyle(el).paddingTop) - parseFloat(getComputedStyle(last).marginBottom) - core, y0 = it.y0 === undefined ? (it.y0 = it.pt[1]) : it.y0;
        it.pt[1] = low ? ((top + bot) / 2 - NK.VH / 2) / NK.VH : y0; it.k = clamp(((low ? bot - top : 2 * Math.min(NK.VH / 2 - top, bot - NK.VH / 2)) - G.up - G.dn) / Math.max(1, rest), 0.72, 1);
      } else it.k = 1;
      const u = Math.max(0, (G.up + G.off) / it.k - core / 2).toFixed(0) + "px", d = Math.max(0, (G.dn - G.off) / it.k - core / 2).toFixed(0) + "px";
      if (hwF !== u + d) { hwF = u + d; el.style.setProperty("--up", u); el.style.setProperty("--dn", d); }   /* the room for the ring, over and under */
      const ps = NK.tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, W = el.offsetWidth, H = el.offsetHeight, k = it.k || 1;
      hw = Object.assign(G, { x: NK.VW / 2 + ps[0] * NK.VW + (ps[2] + 0.5) * W * k, y: NK.VH / 2 + ps[1] * NK.VH + (tag.offsetTop + core / 2 - H / 2) * k - G.off });
    }
    const c = hw || Object.assign(hello3(), { x: NK.VW / 2, y: NK.VH * 0.42 }), r = c.R * HF;
    return { x: c.x, y: c.y + c.ro * c.R, r, h: r * 1.9, a: 1, t: c.rr / HF };
  };
  const WP = (k, now, aboutK) => {
    const vw = NK.VW, vh = NK.VH, t = NK.tall, sh = NK.short;
    if (k === "about") { const r = t ? vw * 0.19 : sh ? vh * 0.36 : Math.min(vh * 0.37, vw * 0.22), z = 1 + 0.1 * aboutK, A = PLANS.about, out = t || sh ? smooth(A.cum[3], A.cum[4], aboutK * A.sum) : 0; return { x: vw * (t ? 0.985 + 0.2 * out : sh ? 0.9 + 0.25 * out : 0.74), y: vh * 0.5, r: r * z, h: vh * 1.08, a: 1 }; }   /* (round 19: the DNA runs the whole height of the screen, off both edges; on a phone it leaves by the side before the drums and the chess board, which need the whole width) */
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
  const wv = (k) => { const f = B.fly; if (!f) return B.at === k ? 1 : 0; if (f.dust) return k === f.key ? smooth(0.62, 0.97, f.k) : k === f.from ? 1 - smooth(0.03, 0.38, f.k) : (f.old[k] || 0) * (1 - smooth(0, 0.3, f.k)); const e = f.e || 0; return k === f.key ? smooth(0.55, 0.95, e) : k === f.from ? 1 - smooth(0.03, 0.3, e) : 0; };
  B.wv = wv;

  /* ───────── the pictures of a trip ─────────
     photo(key): the screen "key" at rest, whole, drawn by the same frame as always onto a canvas of its own ("": the one you are in, as it is now). still: which one is
     being drawn (null: none, a live frame). The objects have their own clock (To, No), which stands still during a trip: so what the grains build is, to the cell,
     what goes on living when they are done
     middle(key): where the middle of that screen is, for its way (js/dust.js); keep: which of its cells may be grains (few of the planet: it would take them all) */
  let still = null, run = 1, To = 0, No = 0, tLag = 0, nLag = 0, heroT = 1e12, tNow = 0;
  const LY = document.createElement("canvas"), lyx = LY.getContext("2d");
  const layer = () => { if (LY.width !== sky.width || LY.height !== sky.height) { LY.width = sky.width; LY.height = sky.height; } lyx.setTransform(1, 0, 0, 1, 0, 0); lyx.globalAlpha = 1; lyx.clearRect(0, 0, LY.width, LY.height); return lyx; };
  const KEEP = ["fly", "at", "plan", "camOv", "cam", "restK", "labK", "cross", "ringVis", "constK", "contactK", "ringCur", "sysHov", "hubP", "hubK", "fov", "orbFoot", "constScale", "inWorld", "deep", "glows", "lights", "spinK", "nameBox", "orbPaths", "camL"];
  const photo = (key) => {
    const was = KEEP.map((k) => B[k]), fig = body(key), g0 = g, plan0 = plan, P0_ = P, cam0 = v3(B.cam3), obj0 = Object.keys(B.obj).map((k) => [B.obj[k], Object.assign({}, B.obj[k])]), form0 = [formOn, formT0, formDur, formN, formSrc, B.formA, B.portal], hero = key === "hero";
    layer(); g = lyx; still = key; B.fly = B.cross = null; B.fov = 0; if (key) { B.camOv = null; plan = PLANS[hero || fig ? "land" : key]; B.plan = plan.name; B.at = hero || fig ? null : key; B.restK = hero || fig ? 0 : 1; B.labK = 1; B.sysHov = null; }
    if (key === "hub") formed(); if (hero && No - NK.startAt < 6500) heroT = No - 6500; if (hero && NK.img.face) HS.f0 = Math.min(HS.f0 || 1e12, No - 4000);
    try { frame(tNow, 0); } finally { g = g0; still = null; plan = plan0; P = P0_; KEEP.forEach((k, i) => { B[k] = was[i]; }); Object.assign(B.cam3, cam0); for (const [o, was0] of obj0) Object.assign(o, was0); [formOn, formT0, formDur, formN, formSrc, B.formA, B.portal] = form0; }
    lyx.setTransform(dpr, 0, 0, dpr, 0, 0); lyx.globalAlpha = 1;
    if (fig) { const q = NK.stage.figure(key); lyx.drawImage(q.cv, q.x - q.w / 2, q.y - q.h / 2, q.w, q.h); }
    if (key === "work") B.ringPhoto(lyx); else if (!key && B.at === "work") lyx.drawImage($("#ring"), 0, 0, VW, VH);
    if (!key && !B.at && NK.scroll.p > 0.3) $$("#sel .sel__art canvas").forEach((c) => { const r = c.getBoundingClientRect(); lyx.globalAlpha = getComputedStyle(c.closest(".sel__card")).opacity * getComputedStyle(c.parentNode).opacity; lyx.drawImage(c, r.left, r.top, r.width, r.height); });
    return LY;
  };
  /* what a trip would draw for the first time is drawn once before, one screen at a time, while nothing happens: so the first trip is as light as the rest */
  const cold = ["ways", "hero", "hub", "about", "work", "skills", "hello"]; let calm = 0;
  addEventListener("pointerdown", () => { calm = tNow; }, { passive: true }); addEventListener("keydown", () => { calm = tNow; });
  const ahead = (t) => {
    if (!cold.length || reduced || FLAT) return; const n = NK.stage && NK.stage.name; if (B.fly || glide || (n !== "exp" && n !== "landing") || Math.abs(NK.scroll.vel || 0) > 0.05 || document.hidden) { calm = t; return; } if (t - calm < (cold[0] === "ways" ? 0.6 : 1.4)) return;
    if (cold[0] === "ways") { cold.shift(); calm = t; NK.dust.warm(); return; } if (n !== "exp" || !NK.dust.ok() || No - NK.startAt < 4000) return;
    calm = t - 0.9; const k = cold.shift(); if (k !== B.at) photo(k);
  };
  const middle = (key) => {
    if (key === "hub") { const q = portalGeo(); return { x: q.x, y: q.y, r: q.rx, keep: (x, y, h) => h < 0.25 || Math.hypot(x - q.x, (y - q.y) / 0.62) < q.rx * 1.9 }; }
    if (key === "hero") { if (!HY) heroLay(); return { x: HY.cx, y: HY.ny, r: HY.S * 0.4 }; }
    if (body(key)) return { x: VW / 2, y: VH / 2, r: Math.min(VW, VH) * 0.26 };
    if (PLANS[key]) { const w = WPn(key, performance.now()); return { x: w.x, y: w.y, r: w.r * (key === "about" ? 0.5 : 1) }; }
    return { x: VW / 2, y: VH / 2, r: VH * 0.3 };
  };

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

  /* a star never crosses a word: on a wide screen the near ones are as big as a letter, and read as stray characters among them. CLR.m: the cells of the screen with words on them, measured a few
     times a second; a star over one goes out softly, and comes back past it. On a trip they all shine. (On a phone they are small and dim enough.) */
  const CLR = { m: new Uint8Array(1), c: 16, w: 0, h: 0, at: 0, ke: 0, on: false, names: [] };
  const WORDS = ".it--contact>*,.who,.ctas,.hud-r,.hint,.nextw,.compass,.sech,.rlab,.rcore,.sysb,.sel__h,.sel__name,.sel__d,.sel__go,.chatx__box,.chatx__k", inSight = (e) => !e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const clearWords = (now, trip, dts) => {
    CLR.on = !trip && !NK.tall && !NK.short; CLR.ke = 1 - Math.exp(-dts * 7); if (!CLR.on || now - CLR.at < 300) return; CLR.at = now;
    const c = CLR.c, w = (CLR.w = Math.ceil(VW / c)), h = Math.ceil(CH / c); if (CLR.m.length !== w * h) CLR.m = new Uint8Array(w * h); else CLR.m.fill(0);
    const put = (l, t, r, b) => { const x0 = Math.max(0, Math.floor((l - 8) / c)), x1 = Math.min(w - 1, Math.floor((r + 8) / c)), y1 = Math.min(h - 1, Math.floor((b + 6) / c)); if (x1 >= x0) for (let y = Math.max(0, Math.floor((t - 6) / c)); y <= y1; y++) CLR.m.fill(1, y * w + x0, y * w + x1 + 1); };
    const box = (e) => { const r = e.getBoundingClientRect(); if (r.width && r.height) put(r.left, r.top, r.right, r.bottom); };
    for (const it of items) if (it.vis && it.el.matches(".tg,.pdl,.it--scap") && +it.el.style.opacity > 0.1) box(it.el);
    for (const e of $$(WORDS)) if (inSight(e)) box(e);
    if (B.constK > 0.3) for (const r of CLR.names) put(r[0], r[1], r[2], r[3]);
  };
  /* the stars: two passes (far ones, then near ones over them), each star one character from a pre-drawn atlas, with a short trail when the camera moves fast */
  const drawStars = (cam, drift, W2, H2, cmx, cmy, cx, cy, fv, MB) => {
    for (let pass = 0; pass < 2; pass++) {
      const SA = NK.charAtlas(pass ? "700" : "400", pass ? (NK.tall || NK.short ? 12 : 17) : 10, RAMP, FST);   /* (pre-drawn: ~740 fillText a frame held the selector at 55 fps) */
      for (let i = 0; i < N; i++) {
        const s = stars[i]; let tt = (s.z0 + cam + drift) % L_; if (tt < 0) tt += L_; const zc = tt - L_ + 450, sc = P / (P - zc), lx = s.u * W2 - cmx * 0.3, ly = s.v * H2 - cmy * 0.3, x = cx + lx * sc, y = cy + ly * sc;
        if (x < -20 || x > VW + 20 || y < -20 || y > CH + 20) continue;
        const near = clamp(1 + zc / 5200); if ((near > 0.62) !== !!pass) continue;
        const over = CLR.on && x >= 0 && y >= 0 && x < VW && y < CH && CLR.m[((y / CLR.c) | 0) * CLR.w + ((x / CLR.c) | 0)]; s.c += ((over ? 0 : 1) - s.c) * CLR.ke;
        const a = (0.1 + 0.62 * near) * (0.45 + 0.55 * s.b) * (pass && (NK.tall || NK.short) ? 0.5 : 1) * s.c; if (a < 0.04) continue;   /* (on a phone the near ones are smaller and dimmer than a letter: they pass behind the words, and read as stray characters among them) */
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
  const frame = (t, dt) => {
    const live = still === null, S = still ? Object.assign({}, NK.scroll, { y: 0, target: 0, p: body(still) ? 1 : 0, vel: 0 }) : NK.scroll; if (!NK.scroll) return; const m = NK.mouse, now = performance.now(), dtc = live ? Math.min(dt || 0.016, 0.05) : 0;
    tNow = t; VW = NK.VW; VH = NK.VH; P = 900 - 330 * B.fov;
    if (live) { const pv = P.toFixed(1) + "px"; if (pv !== perW) { perW = pv; view.style.perspective = pv; } }
    const tall = NK.tall; if (live && tall && ((B.fc = (B.fc || 0) + 1) % 90 === 0)) B.measureC();
    const L = B.sysL();
    { const v = cview(VW / 2, VH / 2); constR0(v); SHAPE.skills[1] = r0a * 1.02; }   /* the constellation is wider than tall on a wide screen, taller on a phone: its name goes under it either way */
    if (!B.fly) layout(now);   /* (held still during a trip: the place it flies to does not move) */
    /* the camera: a trip moves it; else the scroll moves it through the world it is in, and on the selector the pointer leans it a little (so the near and the far show) */
    if (B.fly && B.fly.dust) stepTrip(now); else if (B.fly) stepFly(t, dt); else if (glide && live) stepGlide(now);
    /* the clock of what is drawn: it stands still during a trip, whose two pictures are of one moment, and sets off again gently */
    const onTrip = live && !!B.fly && !!B.fly.dust; if (live) { if (onTrip) { run = 0; tLag = t - To; nLag = now - No; } else { if (run < 1) { run = Math.min(1, run + dtc * 1.6); const d = Math.max(0, t - tLag - To) * (1 - run); tLag += d; nLag += d * 1000; } To = t - tLag; No = now - nLag; } B.To = To; } const T = reduced ? 0 : To, dO = dtc * run;
    if (!B.fly) {
      const w = B.at && SPC[B.at] ? SPC[B.at] : SPC.hub, onHub = B.at === "hub" && B.camOv === null, ke = 1 - Math.exp(-dtc * 5);
      const px = onHub && !NK.touch && !m.touch && m.moved ? m.nx * 0.07 * VW : 0, py = onHub && !NK.touch && !m.touch && m.moved ? m.ny * 0.045 * VH : 0;
      B.par.x += (px - B.par.x) * ke; B.par.y += (py - B.par.y) * ke;
      if (B.camOv !== null) { B.cam3.z = B.camOv; B.cam3.x += (B.par.x - B.cam3.x) * ke; B.cam3.y += (B.par.y - B.cam3.y) * ke; }   /* a transition of the stage drives it (straight, in depth) */
      else { B.cam3.z = camAt(S) + (B.at ? w.wz : 0); B.cam3.x = w.vx + B.par.x; B.cam3.y = w.vy + B.par.y; }
    } else { B.par.x *= 0.9; B.par.y *= 0.9; }
    const cam = B.cam3.z; B.cam = cam;
    if (live) { const cv = B.cv || (B.cv = { x: 0, y: 0, z: 0, px: B.cam3.x, py: B.cam3.y, pz: cam }), k = 1 - Math.exp(-dtc * 18), id = 1 / Math.max(dtc, 0.008);
      cv.x += ((B.cam3.x - cv.px) * id - cv.x) * k; cv.y += ((B.cam3.y - cv.py) * id - cv.y) * k; cv.z += ((cam - cv.pz) * id - cv.z) * k; cv.px = B.cam3.x; cv.py = B.cam3.y; cv.pz = cam; }
    /* what is shown: in the landing the hero leaves early and the experience waits (the stage lets it in when it is confirmed); in the experience the hero is not part of it */
    const heroP = plan.name !== "land" ? 1 : B.camOv === null ? S.p : clamp(cam / ZSEL), heroG = onTrip ? wv("hero") : 1 - smooth(0.03, 0.15, heroP), restG = B.restK, ZRe = ZR + NP * PD, cW = camL("work"), cS = camL("skills");
    B.ringVis = smooth(ZR - 600, ZR - 50, cW) * (1 - smooth(ZRe + 60, ZRe + 520, cW)) * wv("work");
    B.contactK = smooth(-1000, -350, Z.contact + camL("hello")) * wv("hello");
    const ck = smooth(ZP - 1100, ZP - 250, cS) * (1 - smooth(ZP + 250, ZP + 900, cS)) * wv("skills"); B.constK = ck; if (onTrip) { B.ringVis = wv("work"); B.constK = wv("skills"); B.contactK = wv("hello"); }
    B.ringCur = B.ringVis > 0.5 ? clamp(Math.round((cW - ZR) / PD) - 1, -1, NP - 1) : -1;
    NK.decode.gain = reduced ? 1 : smooth(0, 1, (now - NK.startAt - 500) / 1800);
    if (live) { const inW = NK.stage && NK.stage.name === "exp" && !FLAT && (B.fly ? B.fly.key !== "hub" : !!B.at && B.at !== "hub"); if (inW !== B.inWorld) { B.inWorld = inW; html.classList.toggle("in-world", inW); } }   /* the way back to the worlds shows inside one */
    if (hint && live) { const lnd = NK.stage && NK.stage.name === "landing", hk = lnd ? (NK.touch ? "hint.modesSwipe" : "hint.modes") : NK.touch ? "hint.swipe" : "hint.scroll", ht = hint._t || (hint._t = $("[data-i18n]", hint));   /* round 25: on the landing the scroll leads to the modes, and says so */
      if (ht && ht.dataset.i18n !== hk) { ht.dataset.i18n = hk; ht.textContent = I.t(hk); } }
    if (hint && live) { const on = !(S.y > 40 || plan.sum < 1 || B.fly); if (hint._on !== on) { hint._on = on; hint.style.opacity = on ? 1 : 0; hint.style.pointerEvents = on ? "" : "none"; hint.tabIndex = on ? 0 : -1; } }
    const cx = VW * (0.5 + m.nx * (tall ? 0.015 : 0.03)), cy = VH * (0.5 + m.ny * (tall ? 0.012 : 0.03));
    /* the selector: how present it is (the camera at its place), its float (stilled while one is pointed at), its names (gone at once when a trip leaves it, back at the end of one to it) */
    B.spinK += ((B.sysHov ? 0 : 1) - B.spinK) * (1 - Math.exp(-dtc * 5)); if (!reduced) B.orb += dO * L.spin * B.spinK;
    if (live) carTick(dtc);   /* the worlds turn on the selector (on their own, or by hand: round 24); they hold still while one is pointed at, and during a trip */
    B.hubK = smooth(ZH - 650, ZH - 150, cam) * (1 - smooth(ZH + 150, ZH + 650, cam)) * (1 - smooth(260, 900, Math.hypot(B.cam3.x - B.par.x, B.cam3.y - B.par.y))) * restG;
    { const f = B.fly, lt = !f ? (B.at === "hub" || (B.cross && B.cross.ms > 2200) ? 1 : 0) : f.key === "hub" ? smooth(0.75, 0.98, f.k) : 0; B.labK += (lt - B.labK) * (1 - Math.exp(-dtc * (lt > B.labK ? 6 : 16))); }
    /* round 18: the selector shows the worlds as points round a portal; a world's own object shows only as you fly into it (and in it), alone */
    { const f = B.fly; B.hubP = B.cross ? 1 : f ? (f.key === "hub" ? smooth(0.45, 0.95, f.k) : f.from === "hub" ? 1 - smooth(0.04, 0.4, f.k) : 0) : B.at === "hub" ? 1 : 0; }
    const objShow = (k) => { const f = B.fly; if (!f) return B.at === k ? 1 : 0; if (f.dust) return 0; if (k === f.key) return f.from === "hub" ? smooth(0.06, 0.42, f.k) : smooth(0.25, 0.65, f.k); if (k === f.from) return f.key === "hub" ? 1 - smooth(0.35, 0.8, f.k) : 1 - smooth(0.05, 0.3, f.k); return 0; };
    /* each world's object: one body at its place in the space, seen from the camera; the near ones grow fast as you come, the far ones slowly */
    {
      const f = B.fly, aboutK = B.at === "about" && !f ? S.p : 0;
      if (!B._hy && B._hy !== 0) B._hy = S.y;
      const inA = B.at === "about" && !f; B.hph += (inA ? ((S.y - B._hy) / VH) * 2.6 : 0) + (reduced ? 0 : dO * (inA ? 0.06 : 0.9)); B._hy = S.y;   /* the helix turns with the scroll in its world, and back when you scroll back */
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
        for (const s of B.sys) { const z = clamp(((s.oz || 0) + 1) / 2); s.k = B.sysK0() + (1 - B.sysK0()) * Math.pow(z, 1.4); }   /* round 24: how near on the orbit, as a size: the one in front big, the one behind small */ }   /* round 20: on the selector a point flies exactly its orbit round the ring (clear of it) */
      const sk = SPC.skills; B.constScale = sk ? B.obj.skills.sc / sk.scw : 0;   /* how big the constellation is against itself in its world (1 there) */
    }
    if (live) {
      const near = B.hubK > 0.5 && !B.fly, ptr = near && !NK.touch && !m.touch && m.moved ? sysAt(m.x, m.y) : null, ae = document.activeElement, fk = near && ae && ae.dataset && ae.dataset.fly ? ae.dataset.fly : null, sh = ptr || fk;
      if (sh !== B.sysHov) { if (sh && NK.sfx && (fk || now - m.at < 300)) NK.sfx.play("hover"); B.sysHov = sh; sysBtns.forEach((b) => b.classList.toggle("on", b.dataset.fly === sh)); }
      if (!!ptr !== sysCur) { sysCur = !!ptr; html.style.cursor = ptr ? "pointer" : ""; }
    }
    if (live) { const po = (50 + m.nx * (tall ? 2 : 3)).toFixed(2) + "% " + (50 + m.ny * (tall ? 2 : 3)).toFixed(2) + "%"; if (po !== porW) { porW = po; view.style.perspectiveOrigin = po; } }
    /* the sky */
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, CH); g.textAlign = "center"; g.textBaseline = "middle";
    const drift = reduced ? 0 : t * 26, W2 = (VW / 2) * SP, H2 = (VH / 2) * SP, cmx = B.cam3.x, cmy = B.cam3.y;
    if (live) {   /* the far sky (made once per size, a moment after the page is up) */
      const key = VW + "x" + VH; if (key !== nebKey && now - nebT > 400) { nebKey = key; nebT = now; setTimeout(() => { neb = makeNeb(); }, neb ? 120 : 700); }
      const ga = smooth(0.8, 1, restG);   /* it is the experience's: it opens as you arrive in the space (the landing keeps only its stars) */
      if (neb) {
        const ox = Math.round(VW / 2 + m.nx * VW * 0.012 - cmx * 0.035), oy = Math.round(VH / 2 + m.ny * VH * 0.012 - cmy * 0.035), tr = "translate3d(" + (ox - (neb.width >> 1)) + "px," + (oy - (neb.height >> 1)) + "px,0)", op = ga.toFixed(2);
        if (tr !== deepW) { deepW = tr; deep.style.transform = tr; } if (op !== deepO) { deepO = op; deep.style.opacity = op; deep.style.visibility = ga > 0.005 ? "visible" : "hidden"; } B.deep = { x: ox, y: oy };
      }
    }
    const wrapS = (v, lo, hi) => { const w = hi - lo; return lo + ((((v - lo) % w) + w) % w); }, fv = Math.abs(B.cv.z) + Math.abs(B.cv.x) * 0.3 > 500 ? B.cv : null, MB = 0.02;
    { const on = live && NK.fastScreen && !reduced && Q.tier === 0 && B.at === "hub" && !B.fly && B.camOv === null && B.hubK > 0.98 && B.portal && B.portal.form >= 1, tn = NK.turn(2, 0);
      if (on && !SPL.on) { SPL.a = SPL.b = true; pcOk = false; } else { SPL.a = tn; SPL.b = !tn; } SPL.on = on; }   /* (the first frame draws it all) */
    const starsNow = () => drawStars(cam, drift, W2, H2, cmx, cmy, cx, cy, fv, MB);
    if (live) clearWords(now, onTrip, SPL.on ? dtc * 2 : dtc); else CLR.ke = 0;
    if (SPL.on) onLayer("stars", SPL.b, starsNow); else if (live) starsNow();   /* (round 27: its own small function, which the engine can optimize: inside the frame's long function every number of every star became garbage) */
    if (!reduced && Q.tier < 2 && live) {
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
    if (!onTrip) drawHub(T, No);
    {   /* each world's object (where it is, how present) */
      const LT = []; for (const k of B.WORLDS) { const o = B.obj[k]; if (OB3[k]) LT.push({ k, x: o.x, y: o.y, zc: o.zc, p: o.a }); }
      B.lights = LT; B.glows = LT.filter((l) => l.p > 0.02).length;
    }
    if (live) html.classList.toggle("sk-touch", NK.touch && B.at === "skills" && !B.fly);   /* (only while you are in it: the other worlds scroll) */
    if (still === null && B.constK < 0.03 && (selCat >= 0 || V.yaw || V.pit || V.hand)) { selCat = -1; selNode = null; V.yaw = V.pit = 0; V.hand = false; }   /* (not while a picture of another screen is made: that let go of the group you had just chosen) */
    {
      const O = B.obj, ab = B.at === "about" && !B.fly, os = O.skills, sk = SPC.skills;
      if (!onTrip) drawConst(To, ck, live ? dt : 0, { ax: os.x + (tall || NK.short || NK.touch ? 0 : (cx - VW / 2) * ck), ay: os.y + (cy - VH / 2) * ck, base: os.zc, cam: cS, al: os.a * os.lum, lit: lit("skills"), rs: B.constScale, r: os.r });
      if (O.about.a > 0.01) drawHelix(T, O.about, lit("about"), B.hph, ab ? S.p : -1);
      if (O.hello.a > 0.01) drawCall(O.hello, dtc, S.vel || 0, (A) => drawAudioRing(T, O.hello, lit("hello"), clamp(Math.abs(S.vel) / 2500), A));
    }
    for (const fn of late) fn(); late.length = 0;   /* the words of the sky, over the objects */
    drawSysFrame(T);
    if (!reduced && Q.tier < 2 && live) {
      drawTrail(t, now, m);   /* (round 27: its own small function; and nothing at all once the trail has faded) */
    }
    /* the worlds' words while they orbit: behind the portal a little dimmer; when two meet, the one further back steps aside (fades, can't be pressed) until they part */
    { const ov = (a, c) => a && c && a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1];
      for (const s of B.sys) s.ovT = 0;
      for (let i = 0; i < B.sys.length; i++) for (let j = i + 1; j < B.sys.length; j++) { const a = B.sys[i], c = B.sys[j]; if (ov(a.lb, c.lb)) ((a.oz || 0) < (c.oz || 0) ? a : c).ovT = 1; }
      for (const s of B.sys) { const c = B.hubP > 0.05 ? clearOf(s) : [true, true]; if (!c[0]) s.ovT = 2; s.wy = (s.wy || 0) + ((c[1] && s.over === s.overW ? 0 : 1) - (s.wy || 0)) * (still ? 1 : 1 - Math.exp(-dtc * 14)); if (s.wy > 0.9) s.overW = s.over; }   /* round 24: words that would touch the ring or leave the screen (passing the sides) fade away */
      for (const s of B.sys) { s.ov = (s.ov || 0) + (Math.min(1, s.ovT) - (s.ov || 0)) * (still ? 1 : 1 - Math.exp(-dtc * (s.ovT > 1 ? 18 : 9))); } }   /* (out of room: gone quicker) */
    /* the pieces: each at its depth; what is far from the plane in focus goes soft (depth of field); everything within reading distance of a stop stays sharp */
    const dof = !reduced && Q.tier < 2; WL.length = 0; TL.length = 0;
    for (const it of items) {
      if (it.sys >= 0) {   /* the names and ways in of the worlds ride on their structure */
        const b = B.sys[it.sys], fl = B.fly, out = !it.btn && fl && !fl.end && fl.from === "hub" && fl.key === b.key ? fl.k : 0, op = out ? restG * (1 - smooth(0.26, 0.6, out)) : b.a * b.a * B.labK * (1 - 0.92 * B.flyDim) * (1 - (b.ov || 0)) * (it.btn ? 1 - (b.wy || 0) : 1) * (0.62 + 0.38 * clamp(((b.oz || 0) + 1) / 2)), vis = op > 0.01;   /* (further, dimmer) */
        if (live && vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
        if (!vis && (it.btn || b.a < 0.01)) continue;
        /* the name rolls round its world (drawNames); the way in stands under it; on a phone held upright, over it when it stands above the ring's middle (it goes out and comes back as it changes side); on a phone on its side, beside it */
        /* (a name faded for want of room still keeps its boxes up to date, the way in's too, so it comes back once there is room) */
        const X = B.nameBox(), K = b.k || 1;
        if (!it.btn) {
          const w = items[it.pair]; if (!w.ww || now - w.hht > 500) { w.ww = w.el.offsetWidth; w.hht = now; }
          const c = b.sx - VW / 2; b.side = Math.abs(c) > 36 || !b.side ? (c < 0 ? -1 : 1) : b.side; { const y0 = B.orbFoot ? B.orbFoot.y : VH / 2; b.over = tall && b.sy < y0 + (b.over ? 6 : -6); if (b.overW === undefined || !tall) b.overW = b.over; }
          const wx = NK.short ? b.sx + b.side * (X.w * K + w.ww / 2 - 4) : clamp(b.sx, w.ww / 2 + 8, VW - w.ww / 2 - 8), wy = NK.short ? b.sy : b.overW ? b.sy - X.up * K - 13 : b.sy + X.dn * K + 15, q = (b.way = [wx - w.ww / 2, wy - 22, wx + w.ww / 2, wy + 22]);
          b.lb = [Math.min(b.sx - X.w * K, q[0]), Math.min(b.sy - X.up * K, q[1]), Math.max(b.sx + X.w * K, q[2]), Math.max(b.sy + X.dn * K, q[3])];
          if (live) it.el.style.zIndex = String(10 + Math.round((b.oz || 0) * 5)); }   /* (the nearer in front) */
        const x = it.btn ? (b.way[0] + b.way[2]) / 2 : b.sx, y = it.btn ? (b.way[1] + b.way[3]) / 2 : b.sy + nameR() * Math.sin(NPT) * K;
        if (!vis) continue;
        /* whole pixels and a stepped scale: a pointer can land on a way in while the orbit drifts; the way in itself keeps its size */
        if (live) it.el.style.transform = "translate(-50%,-50%) translate3d(" + Math.round(x - VW / 2) + "px," + Math.round(y - VH / 2) + "px,0)" + (it.btn ? "" : " scale(" + (Math.round(K * 20) / 20).toFixed(2) + ")");
        if (!it.btn) WL.push({ b, el: it.el, x: b.sx, y: b.sy, k: K * (1 + 7 * Math.pow(smooth(0, 0.62, out), 2)), a: op, q: out ? 1 : b.a * B.labK, out }); if (!live) continue;
        it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.45 && (b.ov || 0) < 0.5 && !B.fly ? "auto" : "none";
        if (it.at) it.at.tick(b.a * NK.decode.gain, T, now, null, 0, 0);
        continue;
      }
      if (!live && !it.title) continue;   /* (of the page, only its headings are drawn) */
      const wo = it.w && SPC[it.w] ? SPC[it.w] : SPC.hub, cm = onTrip ? B.fly.cams[it.hero ? "hero" : it.w] || (it.hero && B.fly.cams.sel) || B.cam3 : B.cam3, zc = (tall && it.zt !== null ? it.zt : NK.short && it.zs !== null ? it.zs : it.z) + cm.z - wo.wz, fi = it.fi, fo = it.fo;
      /* (round 29: on a phone a layer of work the camera passes is gone in a short way: it grew over the next one, half there, its words across the project; in about, across the DNA) */
      const short = tall && (it.pdl || it.w === "about"), fo0 = short ? fo * 0.4 : fo, foW = short ? 150 : 360;
      let op = (1 - smooth(fo0, fo0 + foW, zc)) * smooth(-fi, -fi / 3, zc) * (it.hero ? heroG : onTrip ? 1 : restG);
      if (it.pdl) op *= B.ringVis * (B.pdFade === undefined ? 1 : B.pdFade);   /* the ring's layers: only in the work (and fading in after a jump to a project) */
      if (it.w) op *= wv(it.w);   /* and every piece only in its own world */
      if (B.flyDim) op *= 1 - 0.92 * B.flyDim;
      const vis = op > 0.01 && zc > -5200 && zc < 700;
      if (live && vis !== it.vis) { it.vis = vis; it.el.style.visibility = vis ? "visible" : "hidden"; }
      if (!vis) continue; const shw = onTrip ? (it.hero ? heroG : it.w ? wv(it.w) : 1) : 1;
      const ps = tall ? it.pt : NK.short && it.ps ? it.ps : it.pw, firm = (tall || NK.short || NK.touch) && it.w === "skills" ? 0 : 1, w = (1 - Math.min(1, Math.abs(zc) / 900)) * firm, lean = it.lean || (it.hero ? 0.2 : tall ? 0.6 : 1), X = ps[0] * VW + wo.wx - cm.x, Y = ps[1] * VH + Math.sin(To * 0.6 + (it.bobI !== undefined ? it.bobI : it.i) * 1.7) * (it.bobA || 6 * (it.frame ? 1 : 0.7)) * firm + wo.wy - cm.y;
      if (live) it.el.style.transform = "translate(" + ps[2] * 100 + "%,-50%) translate3d(" + X.toFixed(1) + "px," + Y.toFixed(1) + "px," + zc.toFixed(1) + "px) rotateY(" + (ps[3] + m.nx * 7 * w * lean).toFixed(2) + "deg) rotateX(" + (-m.ny * 5 * w * lean).toFixed(2) + "deg)" + (it.k !== 1 ? " scale(" + it.k.toFixed(3) + ")" : "");
      if (live) { it.el.style.opacity = op.toFixed(3); it.el.style.pointerEvents = op > 0.6 && Math.abs(zc) < 520 && !onTrip ? "auto" : "none"; const far = op < 0.25; if (far !== it.far) { it.far = far; it.el.classList.toggle("is-far", far); } }   /* (what you can hardly see takes no click: Safari puts a blurred layer in front of the one at your feet, and the chess board, still unseen, took the taps meant for the drums) */
      if (live && (dof || it.blur)) { const bl = dof ? clamp((Math.abs(zc) - 300) / 260) * 4.5 : 0, f = bl > 0.25 ? "blur(" + bl.toFixed(1) + "px)" : ""; if (f !== it.blur) { it.blur = f; it.el.style.filter = f; } }
      if (it.dc) NK.decode.setGroup(it.el, smooth(-fi * 0.85, -fi * 0.22, zc) * (1 - smooth(60, 380, zc)) * NK.decode.gain * shw);
      if (it.art) it.art.draw(T);
      if (it.title) {
        const sz = VW + "x" + VH + it.at.W; if (it.hsz !== sz) { it.hsz = sz; it.hl = it.el.offsetLeft; it.ht = it.el.offsetTop; }
        it.sc = 900 / (900 - zc); it.hx = VW / 2 + (it.hl - VW / 2 + X) * it.sc; it.hy = VH / 2 + (it.ht - VH / 2 + Y) * it.sc; it.hop = op; it.tp = smooth(-fi * 1.11, -fi * 0.25, zc); TL.push(it); continue;
      }
      if (it.at) {
        const p = smooth(-fi * 1.11, -fi * 0.333, zc) * (1 - smooth(60, 400, zc)) * NK.decode.gain * shw; let mc = null, mr = 0;
        if (!reduced && m.moved && now - m.at < 450 && op > 0.3 && Math.abs(zc) < 700) { if (!m.touch || !it.rcT || now - it.rcT > 120) { it.rc = it.el.getBoundingClientRect(); it.rcT = now; } const rc = it.rc;   /* (round 25: under a finger the box is read a few times a second, not every frame: a read there forces the layout) */ if (m.sx >= rc.left && m.sx <= rc.right && m.sy >= rc.top && m.sy <= rc.bottom) { mc = Math.floor(((m.sx - rc.left) / rc.width) * it.at.cols); mr = Math.floor(((m.sy - rc.top) / rc.height) * it.at.rows); } }
        it.at.tick(p, T, now, mc, mr, 0);
      }
    }
    if (SPL.on) { SPL.wdt += dtc; onLayer("words", SPL.b, () => { drawNames(SPL.wdt); SPL.wdt = 0; }); } else { SPL.wdt = 0; if (!onTrip) drawNames(dtc); }   /* the worlds' names, over everything of the sky */
    if (heroP < 1 && !onTrip) drawHero(now, T, dtc, heroP, No);
    if (!onTrip) drawTitles(T, dtc);
  };
  NK.onFrame((t, dt) => { frame(t, dt); ahead(t); });
});
})();
