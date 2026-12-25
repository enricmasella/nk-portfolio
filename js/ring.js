/* The ring of the world "work": the five projects as a spinning ring of characters. Each project is a layer of words further in;
   the scroll (or a click on a zone, a label or a tab) moves the camera through them, and the ring turns the zone you are at toward its words.
   The ring is always drawn at its own size, where it lives in the work, on a canvas of its own; what is on screen is that picture placed where the world's object is
   (B.obj.work): small on the selector, growing as you fly into the work, the real thing (scale 1) in it. So the small one is the same ring, not a copy. */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, $$ = NK.$$, B = NK.B, esc = NK.esc;
const { clamp, lerp, smooth, hash, FLAT, reduced } = NK;

NK.boot(() => {
  if (FLAT) return;
  const cv = $("#ring"), cx2 = cv.getContext("2d"), off = document.createElement("canvas"), labs = $("#rlabs"), root = document.documentElement, Q = NK.quality;
  const field = new NK.Field(off, { fs: 6 });   /* dense characters (round 18) */
  const fit = () => { if (cv.width !== off.width || cv.height !== off.height) { cv.width = off.width; cv.height = off.height; cv.style.width = NK.VW + "px"; cv.style.height = NK.VH + "px"; } };
  const setCells = () => field.set(NK.tall ? { cw: 7, ch: 12, size: 11 } : { cw: 8, ch: 14, size: 12 });
  setCells(); NK.onMode(setCells);
  const NS = D.projects.length, TAU = 6.2832, SEG = TAU / NS, GAP = 0.07, A0 = 1.12, B0 = -0.38, HEAT = new Float32Array(NS);   /* HEAT: how red each segment is (0..1) */
  /* the torus is sampled finely enough that no cell is skipped at the size it is drawn: about one cell between two samples, measured: the same cells lit, ±2% (round 27: a fixed fine step oversampled a small ring, on a phone, more than twice; the cells lit stay the same) */
  const SMP = new Map(), FINE = [0.0135, 0.04];
  const samples = (Rpx, cw) => { let sp = B.ringFine ? FINE[0] : Math.min(0.03, Math.max(FINE[0], (1.1 * cw) / Rpx)); let st = B.ringFine ? FINE[1] : Math.min(0.09, Math.max(FINE[1], (1.1 * cw) / (0.283 * Rpx)));
    const q = B.ringFine ? -1 : Math.round(sp / 0.0025) * 100 + Math.round(st / 0.005); let o = SMP.get(q);   /* (steps in a few fixed sizes: a ring that grows or shrinks reuses them instead of building new ones every drawing) */
    if (!o) { const TH = [], PH = []; if (q >= 0) { sp = Math.max(FINE[0], Math.round(sp / 0.0025) * 0.0025); st = Math.max(FINE[1], Math.round(st / 0.005) * 0.005); } for (let a = 0; a < TAU; a += st) TH.push([Math.sin(a), Math.cos(a)]); for (let a = 0; a < TAU; a += sp) PH.push(a); o = { TH, PH }; SMP.set(q, o); }
    return o; };
  const D0 = Math.atan2(Math.sin(A0) * Math.sin(B0), Math.cos(B0));            // the phase that faces left, for the tilt the ring has
  const E0 = Math.atan2(Math.sin(A0) * Math.cos(B0), -Math.sin(B0));           // the phase that faces down
  let ZB = new Float32Array(1), SB = new Int8Array(1), spin = 0.6, sel = -1, hovSeg = -1, hovUi = -1, shown = false, cursorOn = false, lastHv = -9, open = 0, pdGo = null, dimK = 0, labK = 0, labW = [], focusTo = -1;

  /* ───────── the labels around the ring and its core; the explanation of each project is a layer in the world, one step deeper each (world.js) ───────── */
  const dot = (p) => (p.live ? '<i class="dot live"></i>' : '<i class="dot dim"></i>');
  const status = (p) => (p.live ? I.t("status.live", { year: 2026 }) : I.t("status.dev"));
  labs.innerHTML = '<div class="rcore" data-core><b data-i18n="nav.work"></b><span data-ncore></span></div>' + D.projects.map((p, k) => '<button type="button" class="rlab" data-k="' + k + '">' + dot(p) + esc(p.name.toLowerCase()) + "</button>").join("") + '<p class="sr" aria-live="polite" data-pdlive></p>';
  I.applyDom(labs);
  const lab = $$(".rlab", labs), core = $("[data-core]", labs), live = $("[data-pdlive]", labs);
  const its = B.items.filter((it) => it.pdl), pi = its.find((it) => it.el.classList.contains("it--pi")), pd = D.projects.map((p, k) => its.find((it) => it.el.matches('.it--pd[data-k="' + k + '"]')));
  const labels = () => {
    $$("[data-ncore]").forEach((e) => { e.textContent = I.t("ring.core", { n: NS }); });
    pd.forEach((it, k) => { const e = it && $("[data-st]", it.el); if (e) e.textContent = status(D.projects[k]); });
    labs.classList.toggle("is-pick", sel >= 0); lab.forEach((b, k) => { b.setAttribute("aria-label", I.t("ring.open", { name: D.projects[k].name })); b.classList.toggle("on", k === sel); b.setAttribute("aria-pressed", String(k === sel)); }); labW = lab.map((b) => b.offsetWidth || 120);
  };
  /* on a phone the layers sit under the ring: the caption at the bottom, a project between the (smaller) ring and the dock */
  /* the ring keeps to the room between the top bar and those words, whatever the phone and the language, so nothing is written over it: BAND is that room, with the caption
     and with a project open (js: [y, r]) */
  const BAND = { rest: null, open: null };
  const placeTall = () => {
    if (!NK.tall) return; const W = NK.VW, H = NK.VH, dock = ($("#dock") || {}).offsetHeight || 44, bar = $(".hud-r"), top = Math.max(50, bar ? bar.getBoundingClientRect().bottom : 0) + 8;
    const low = H - dock - 66;   /* (round 21: above the way back to the worlds, bottom left) */
    if (pi) {
      const h = pi.el.offsetHeight || 220, end = low - h; pi.pt[1] = (low - h / 2 - H / 2) / H;
      const r = clamp((end - top) / 2.16, 60, Math.min(W * 0.42, H * 0.27)); BAND.rest = [(top + end) / 2, r];
      labs.style.setProperty("--core", Math.round(clamp(r * 0.17, 15, 24)) + "px");
    }
    const ro = Math.min(W * 0.3, H * (H < 720 ? 0.1 : 0.125)), from = top + ro * 2.06 + 4; BAND.open = [top + ro * 1.03, ro];
    pd.forEach((it) => { if (it) { it.el.style.setProperty("--pdh", Math.round(low - from) + "px"); it.pt[1] = (from + low) / 2 / H - 0.5; } });
  };
  /* round 28: on a phone the row of projects (one line, it scrolls sideways) brings the one you are in into view, and fades out on the side where there are more */
  const rowEdge = (row) => { const max = row.scrollWidth - row.clientWidth; row.style.setProperty("--fl", row.scrollLeft > 2 ? "28px" : "0px"); row.style.setProperty("--fr", row.scrollLeft < max - 2 ? "28px" : "0px"); };
  const rowTo = (k) => { const row = pd[k] && $(".rtabs", pd[k].el), tab = row && $('.rtab[data-k="' + k + '"]', row); if (!row || !tab) return; row.scrollLeft = Math.max(0, tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2); rowEdge(row); };
  pd.forEach((it) => { const row = it && $(".rtabs", it.el); if (row) { row.addEventListener("scroll", () => rowEdge(row), { passive: true }); rowEdge(row); } });
  NK.onResize(() => { if (sel >= 0) rowTo(sel); });
  /* choosing a project: the camera glides through depth to its layer (choosing the one you are at, or Escape, × close: back to the caption) */
  const select = (k) => {
    if (B.at !== "work" || B.fly) return;
    const to = k === B.ringCur ? -1 : k, ae = document.activeElement;
    focusTo = ae && ae.closest && ae.closest(".pdl,.rlab") ? (to >= 0 ? to : 9) : -1;
    /* round 19 (NK: "al ir cambiando de work que no aparezcan los otros"): the camera jumps straight to the chosen layer, which fades in while the ring turns it toward you */
    if (reduced) { B.pdFade = 0; NK.goto(B.workY(to), true); } else pdGo = to;   /* (first the one you are reading goes out, a tenth of a second: see the frame) */
  };
  B.workGo = select;
  /* the project you are at changed (by the scroll or a glide): the labels, the announcement, its name decodes */
  const became = (k) => {
    sel = k; labels();
    if (live) live.textContent = k >= 0 ? D.projects[k].name + " \u00b7 " + I.t("proj." + D.projects[k].id + ".type") : I.t("ring.core", { n: NS });
    if (k >= 0) rowTo(k);
    if (k >= 0) { const e = pd[k].el, h = $("[data-name]", e), sm = $("[data-sum]", e); if (h) NK.decode.play(h, h.textContent, { duration: 650, delay: 120 }); if (sm) NK.decode.play(sm, sm.textContent, { duration: 950, delay: 220 }); e.scrollTop = 0; }
  };
  labels(); placeTall();
  B.world.addEventListener("click", (e) => { const t = e.target.closest(".pdl .rtab"), x = e.target.closest(".pdl [data-x]"); if (t) select(+t.dataset.k); else if (x) select(-1); });
  B.world.addEventListener("pointerover", (e) => { const t = e.target.closest(".pdl .rtab"); hovUi = t && e.pointerType !== "touch" ? +t.dataset.k : -1; });
  labs.addEventListener("click", (e) => { const b = e.target.closest(".rlab"); if (b) select(+b.dataset.k); });
  lab.forEach((b) => { b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") hovUi = +b.dataset.k; }); b.addEventListener("pointerleave", () => { hovUi = -1; }); });
  addEventListener("click", (e) => {
    if (B.ringVis < 0.6 || !(e.target instanceof Element) || e.target.closest("a,button,.pdl,.dock,.hud-top")) return;
    const k = segAt(e.clientX, e.clientY); if (k >= 0) select(k);
  });
  I.onLang(() => { labels(); setTimeout(placeTall, 80); });
  NK.onResize(() => { labels(); placeTall(); }); NK.onMode(() => { labels(); setTimeout(placeTall, 80); });

  /* the point of the ring under a position: the segment recorded in the cells that were drawn */
  const segAt = (px, py) => {
    const cols = field.cols, rows = field.rows, cw = field.cw, ch = field.ch, c0 = (px / cw) | 0, r0 = (py / ch) | 0, rad = NK.touch ? 7 : 3, lim = NK.touch ? 22 : 9;   /* (in px: the cells are small now) */ let best = -1, bd = 1e9;
    for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) { const c = c0 + dc, r = r0 + dr; if (c < 0 || c >= cols || r < 0 || r >= rows) continue; const i = r * cols + c; if (SB[i] < 0) continue; const d = Math.hypot((c + 0.5) * cw - px, (r + 0.5) * ch - py); if (d < bd) { bd = d; best = SB[i]; } }
    return bd < lim ? best : -1;
  };

  /* ───────── the torus of characters (lit by a light, z-buffered), one segment per project ───────── */
  /* where the ring lives in the work (wide: on the right; tall: in the middle, shrinking upward when a project is open) */
  const home = () => { const W = NK.VW, H = NK.VH, tall = NK.tall; if (tall && BAND.rest) { const a = BAND.rest, b = BAND.open; return { x: W * 0.5, y: lerp(a[0], b[0], open), r: lerp(a[1], b[1], open) }; } return { x: tall ? W * 0.5 : W * 0.7, y: tall ? lerp(H * 0.4, H * 0.215, open) : H * 0.52, r: tall ? lerp(Math.min(W * 0.42, H * 0.27), Math.min(W * 0.3, H * 0.15), open) : Math.min(W * 0.25, H * 0.36) }; };
  /* the top of the open layer, read about ten times a second, not on every drawing (each read forced a layout in the middle of the frame; round 27) */
  const layTop = (l) => { const now = performance.now(); if (!l.tT || now - l.tT > 100 || l.tS !== sel) { l.tTop = l.el.getBoundingClientRect().top; l.tT = now; l.tS = sel; } return l.tTop; };
  const drawRing = (T, hv, withLabels) => {
    const cols = field.cols, rows = field.rows; if (ZB.length !== cols * rows) { ZB = new Float32Array(cols * rows); SB = new Int8Array(cols * rows); }
    ZB.fill(0); SB.fill(-1); field.D.fill(0); field.Hot.fill(0);
    const W = NK.VW, H = NK.VH, cw = field.cw, ch = field.ch, tall = NK.tall, m = NK.mouse, hm = home();
    const Rpx = hm.r, K2 = 9, K1 = (Rpx * K2) / 3, cx = hm.x, cy = hm.y;
    const { TH, PH } = samples(Rpx, cw); let cells = 0, rT = 1e9, rB = -1;
    const A = A0 + 0.1 * Math.sin(T * 0.4) + (tall ? 0 : m.ny * 0.14), Bb = B0 + 0.1 * Math.sin(T * 0.31) + (tall ? 0 : m.nx * 0.2), sA = Math.sin(A), cA = Math.cos(A), sB = Math.sin(Bb), cB = Math.cos(Bb), Ls = cB * cA - sA;
    for (let pi = 0; pi < PH.length; pi++) {
      const base = PH[pi], k = Math.floor(base / SEG), fr = base / SEG - k; if (fr < GAP || fr > 1 - GAP) continue;
      const on = hv === -2 || k === sel || k === hv, ph = base + spin, sp = Math.sin(ph), cp = Math.cos(ph);
      const cpB = cB * cp + sA * sB * sp, spB = sB * cp - sA * cB * sp, zq = cA * sp, Lc = cp * sB - cA * sp - cB * sA * sp;
      for (let ti = 0; ti < TH.length; ti++) {
        const st = TH[ti][0], ct = TH[ti][1], rx = 2.15 + 0.85 * ct, ry = 0.85 * st;
        const x = rx * cpB - ry * cA * sB, y = rx * spB + ry * cA * cB, z = K2 + rx * zq + ry * sA, ooz = 1 / z;
        const c = ((cx + K1 * ooz * x) / cw) | 0, r = ((cy - K1 * ooz * y) / ch) | 0; if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const i = r * cols + c; if (ooz <= ZB[i]) continue; if (!ZB[i]) { cells++; if (r < rT) rT = r; if (r > rB) rB = r; } ZB[i] = ooz; SB[i] = k;
        let d = 0.06 + 0.94 * Math.pow(clamp((ct * Lc + st * Ls + 0.3) / 1.7), 1.25); if (!on) d *= 1 - 0.28 * dimK; if (on) d = k === sel ? Math.max(d, 0.5 * HEAT[k]) : Math.min(1, d * 1.1 + 0.07); field.Hot[i] = HEAT[k] >= 1 || (HEAT[k] > 0 && hash(c, r, 5) < HEAT[k]) ? 1 : 0;   /* the pointer only lifts it a little (round 19: subtler); red is for the open project */ field.D[i] = d;
      }
    }
    /* round 39: each segment is a solid piece: its two ends are closed with a cut face (they were open, and the ring looked like an empty shell). A bright edge, a turned
       groove and a dark core say how thick it is */
    for (let e = 0; e < NS * 2; e++) {
      const k = e >> 1, end = e & 1, ph = (k + (end ? 1 - GAP : GAP)) * SEG + spin, sp = Math.sin(ph), cp = Math.cos(ph), dir = end ? 1 : -1;
      const cpB = cB * cp + sA * sB * sp, spB = sB * cp - sA * cB * sp, zq = cA * sp, facing = dir * cA * cp; if (facing > 0.25) continue;   /* (turned away) */
      const Lt = dir * (-sp * sB - cA * cp - cB * sA * cp), on = hv === -2 || k === sel || k === hv, nr = Math.ceil(TH.length / 6.3);
      for (let q = 1; q <= nr; q++) { const u = q / nr, stp = u > 0.5 ? 1 : u > 0.25 ? 2 : 4, face = u > 0.9 ? 1 : u > 0.62 ? 0.62 : u > 0.54 ? 0.16 : u > 0.2 ? 0.46 : 0.1;
        for (let ti = 0; ti < TH.length; ti += stp) {
          const rx = 2.15 + 0.85 * u * TH[ti][1], ry = 0.85 * u * TH[ti][0], x = rx * cpB - ry * cA * sB, y = rx * spB + ry * cA * cB, z = K2 + rx * zq + ry * sA, ooz = 1 / z;
          const c = ((cx + K1 * ooz * x) / cw) | 0, r = ((cy - K1 * ooz * y) / ch) | 0; if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
          const i = r * cols + c; if (ooz < ZB[i]) continue; if (!ZB[i]) { cells++; if (r < rT) rT = r; if (r > rB) rB = r; } ZB[i] = ooz; SB[i] = k;
          let d = face * (0.42 + 0.58 * clamp((Lt + 0.3) / 1.3)); if (!on) d *= 1 - 0.28 * dimK; field.Hot[i] = HEAT[k] >= 1 || (HEAT[k] > 0 && hash(c, r, 5) < HEAT[k]) ? 1 : 0; if (k === sel) d = Math.max(d, 0.3); else if (on) d = Math.min(1, d * 1.1 + 0.07); field.D[i] = d;
        } }
    }
    B.ringCells = cells; B.ringPts = PH.length * TH.length; if (rB >= 0) B.ringBox = [0, rT * ch, W, (rB + 1) * ch];   /* (the rows the ring covers on screen: on a phone its names keep out of them) */
    field.draw(0.92);
    if (!withLabels) return;
    // the labels ride on the ring, just outside it; they never leave the screen
    const lay = tall ? (sel >= 0 ? pd[sel] : pi) : null, yMax = lay && lay.el.style.visibility === "visible" ? layTop(lay) - 14 : tall ? H - 190 : H - 64;
    const place = (el, k, ph, R) => { const sp = Math.sin(ph), cp = Math.cos(ph), x = R * (cB * cp + sA * sB * sp), y = R * (sB * cp - sA * cB * sp), z = K2 + cA * R * sp, hw = (labW[k] || 120) / 2 + 8;
      let px = clamp(cx + (K1 * x) / z, hw, W - hw - (tall ? 0 : 62))   /* (round 40: clear of the rail of stops on the right) */, py = clamp(cy - (K1 * y) / z, 70, Math.max(80, yMax));
      const op = (0.74 + 0.26 * smooth(K2 + 2.2, K2 - 1.6, z)).toFixed(2);   /* (the far ones dim, but stay readable) */
      el.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) translate(-50%,-50%)"; el.style.opacity = !tall && k === sel ? "0" : op; el.style.visibility = !tall && k === sel ? "hidden" : "";   /* (the open project is named in its own words, and its label lay over them) */ };
    lab.forEach((b, k) => place(b, k, (k + 0.5) * SEG + spin, 3.62));
    core.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0) translate(-50%,-50%)";
  };

  /* the picture of the ring as you find it when you come (js/flight.js, photo) */
  B.ringPhoto = (x) => { open = dimK = 0; HEAT.fill(0); sel = -1; labels(); pdGo = null; drawRing(reduced ? 0 : B.To || 0, -1, false); x.drawImage(off, 0, 0, NK.VW, NK.VH); };

  /* round 19 (NK: "el anillo de work también lagueado"): a fast machine draws it every frame; one where a drawing costs more goes back to every other frame */
  let rCost = 0, rN = 0;
  const skipN = () => (Q.tier === 0 && rCost < 6 ? 1 : Q.skip);
  const timed = (f) => { const t0 = performance.now(); B.ringAt = NK.fno; f(); const d = performance.now() - t0; rCost = rN++ ? rCost * 0.85 + d * 0.15 : d; B.ringCost = rCost; };
  NK.onFrame((t, dt) => {
    const vis = B.ringVis, o = B.obj && B.obj.work, oa = o ? o.a : 0, inWork = vis > 0.01 && !B.fly && B.at === "work", on = inWork || oa > 0.01;
    B.ringWP = home(); const ft = Math.min(dt, 0.05), ek = reduced ? 1 : 1 - Math.exp(-ft * 7);
    if (pdGo !== null) { if (B.at !== "work" || B.fly) pdGo = null; else { B.pdFade = Math.max(0, (B.pdFade === undefined ? 1 : B.pdFade) - ft * 9); if (!B.pdFade) { NK.goto(B.workY(pdGo), true); pdGo = null; } } }
    else if (B.pdFade !== undefined && B.pdFade < 1) B.pdFade = Math.min(1, B.pdFade + ft * 4.5);
    /* the red takes the segment you open cell by cell, and leaves it the same way; the others step back with it */
    for (let k = 0; k < NS; k++) { const w = k === sel ? 1 : 0; HEAT[k] = Math.abs(w - HEAT[k]) < 0.02 ? w : HEAT[k] + (w - HEAT[k]) * ek; }
    dimK += ((sel >= 0 || hovSeg >= 0 || hovUi >= 0 ? 1 : 0) - dimK) * ek;
    if (B.ringCur !== sel) became(B.ringCur);
    if (focusTo >= 0) { const it = focusTo === 9 ? pi : pd[focusTo], f = it && (focusTo === 9 ? $(".rtab", it.el) : $("[data-name]", it.el)); if (!it || !f) focusTo = -1; else if (it.el.style.visibility === "visible") { f.focus({ preventScroll: true }); focusTo = -1; } }
    /* the names are placed on the ring once you are in the work: they come in then, and go as you leave (they showed during the flight in, still in the corner of the screen) */
    labK += ((inWork ? 1 : 0) - labK) * (1 - Math.exp(-Math.min(dt, 0.05) * (inWork ? 7 : 14))); const lo = vis * labK;
    labs.style.visibility = lo > 0.01 ? "visible" : "hidden"; labs.style.opacity = lo.toFixed(2);
    if (!on) { B.ringScale = 0; if (shown) { shown = false; cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, cv.width, cv.height); if (cursorOn) { cursorOn = false; root.style.cursor = ""; } } return; }
    shown = true;
    const T = reduced ? 0 : B.To || 0, m = NK.mouse;
    if (!inWork) {
      /* the selector (or a flight): the ring turns by itself; lit as a whole when it is pointed at */
      if (cursorOn) { cursorOn = false; root.style.cursor = ""; }
      if (!reduced) spin += dt * (B.fly ? 0.45 : 0.3);
      if (NK.turn(skipN(), 0)) timed(() => drawRing(T, B.sysHov === "work" && !B.fly ? -2 : -1, false));
    } else {
      open += ((sel >= 0 ? 1 : 0) - open) * (1 - Math.exp(-dt * 5));
      // pointer over the ring (not over a layer or a label): which zone is it? (a phone has no pointer: a tap decides)
      const overUi = !NK.touch && !!document.querySelector(".pdl:hover"); hovSeg = vis > 0.6 && !overUi && m.moved && !m.touch ? segAt(m.x, m.y) : -1;
      const hv = hovUi >= 0 ? hovUi : hovSeg, cur = hovSeg >= 0 && vis > 0.6;
      if (cur !== cursorOn) { cursorOn = cur; root.style.cursor = cur ? "pointer" : ""; }
      // the ring turns by itself, slower when a zone is under the pointer; with a project open it turns that zone toward its layer (wide) or toward the bottom (tall)
      if (sel >= 0) { const tg = (NK.tall ? E0 : Math.PI + D0) - (sel + 0.5) * SEG, d = ((((tg - spin) % TAU) + TAU * 1.5) % TAU) - Math.PI; spin += d * (1 - Math.exp(-dt * 4.5)); }
      else if (!reduced) spin += dt * 0.45 * (hovUi >= 0 ? 0 : hovSeg >= 0 ? 0.25 : 1);   /* (a name you point at stays still: it moved on with the ring, out from under the pointer, and the click missed it) */
      if (hv !== lastHv) { lastHv = hv; const h = pi && $("[data-hov]", pi.el); if (h) { const p = D.projects[hv]; h.innerHTML = hv >= 0 ? "&gt; " + esc(p.name.toLowerCase()) + " &middot; " + esc(I.t("proj." + p.id + ".type")) + " &middot; " + esc(p.live ? I.t("hero.p1.live") : I.t("hero.p1.dev")) : "&nbsp;"; } $$(".pdl .rtab").forEach((b) => b.classList.toggle("hov", +b.dataset.k === hv)); }
      if (NK.turn(skipN(), 0)) timed(() => drawRing(T, hv, true));   /* (round 27: the ring takes turn 0; the logo, turn 1) */
    }
    /* the picture of the ring, placed where the object of the work is: scale 1 at its place in the work */
    fit(); const hm = B.ringWP, d = field.dpr || 1, sc = inWork ? 1 : o.r / Math.max(hm.r, 1), px = inWork ? hm.x : o.x, py = inWork ? hm.y : o.y;
    cx2.setTransform(1, 0, 0, 1, 0, 0); cx2.clearRect(0, 0, cv.width, cv.height);
    cx2.globalAlpha = inWork ? 1 : clamp(oa * (o.lum || 1)); cx2.setTransform(sc, 0, 0, sc, (px - sc * hm.x) * d, (py - sc * hm.y) * d); cx2.drawImage(off, 0, 0); cx2.globalAlpha = 1;
    B.ringScale = sc;
  });
});
})();
