/* The whole page as loose characters (terminal: rm -rf / and crown). What is on the screen, its drawings and the letters of its texts, is read once as grains;
   the page hides and the grains take its place. NK.wreck(how, { text, done }): "fall" (they drop, pile up on the floor and go back to their place) or
   "mark" (they gather as the crown and the cornicello, and go back). Every grain is a function of the time since the start. Escape or a click goes straight to the way back. */
(() => {
"use strict";
const NK = window.NK, { clamp, lerp, smooth, hash } = NK, root = document.documentElement;
let busy = false;

const shown = (el) => !el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true });
/* [x, y, character, brightness 0..1, red] of everything lit on the screen: at most max grains */
const read = (A, W, H, max) => {
  const out = [], cols = Math.ceil(W / A.cw), rows = Math.ceil(H / A.ch), c = document.createElement("canvas"), n = A.n;
  c.width = cols; c.height = rows; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high";
  document.querySelectorAll("canvas").forEach((cv) => { const r = cv.getBoundingClientRect(); if (!cv.width || !cv.height || r.width < 2 || r.bottom < 0 || r.top > H || cv.closest(".term") || !shown(cv)) return;
    try { x.drawImage(cv, r.left / A.cw, r.top / A.ch, r.width / A.cw, r.height / A.ch); } catch (e) {} });
  /* the texts: each letter, from where it is written */
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), R = document.createRange(), room = max * 0.45;
  for (let nd; (nd = walk.nextNode()) && out.length < room;) {
    const p = nd.parentElement; if (!nd.data.trim() || !p || p.closest("script,style,noscript,.sr,.term,.boot,.secn") || !shown(p)) continue;
    const b = p.getBoundingClientRect(); if (b.bottom < 0 || b.top > H || b.right < 0 || b.left > W) continue;
    const m = getComputedStyle(p).color.match(/\d+/g) || [255, 255, 255], hot = m[0] > 180 && m[1] < 90 ? 1 : 0;
    for (let i = 0; i < nd.length && out.length < room; i++) { const ch = nd.data[i]; if (ch <= " ") continue; R.setStart(nd, i); R.setEnd(nd, i + 1); const r = R.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > H || r.left < 0 || r.right > W) continue;
      const k = NK.HRAMP.indexOf(ch); out.push([r.left + r.width / 2, r.top + r.height / 2, k < 0 ? 30 + ((hash(i, 3, 71) * 30) | 0) : k, 0.95, hot]); }
  }
  let D = null; try { D = x.getImageData(0, 0, cols, rows).data; } catch (e) {}
  if (D) { const lit = []; for (let i = 0; i < cols * rows; i++) { const v = Math.max(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]); if (v > 14) lit.push(i); }
    const keep = (max - out.length) / Math.max(1, lit.length);
    for (const i of lit) { if (hash(i, 1, 72) > keep) continue; const r = D[i * 4], v = clamp(0.2 + Math.max(r, D[i * 4 + 1], D[i * 4 + 2]) / 150);
      out.push([((i % cols) + 0.5) * A.cw, (((i / cols) | 0) + 0.5) * A.ch, Math.min(n - 1, (v * n) | 0), v, r > 40 && D[i * 4 + 1] < r * 0.55 ? 1 : 0]); } }
  return out;
};

const HOW = {
  /* they drop, the lowest first, bounce once and pile up */
  fall: { hold: 3500, back: 1500, plan(G, W, H, A) {
    const cols = Math.max(8, Math.ceil(W / (A.cw * 2))), pile = new Float32Array(cols);
    G.sort((a, b) => b[1] - a[1]);
    return G.map(([x, y], i) => { let c = clamp(Math.floor((x / W + (hash(i, 1, 73) - 0.5) * 0.12) * cols), 0, cols - 1); for (const q of [c - 1, c + 1]) if (q >= 0 && q < cols && pile[q] < pile[c]) c = q;   /* (it rolls to the lower side) */
      const ty = Math.max(y, H - 5 - pile[c]); pile[c] += A.ch * 0.42;
      return { x: (c + 0.2 + 0.6 * hash(i, 2, 73)) / cols * W, y: ty, t0: (1 - y / H) * 520 + hash(i, 3, 73) * 260, ms: 260 + 760 * Math.sqrt(Math.max(0, ty - y) / H) }; });
  }, at(p, g, t, o) { const q = clamp((t - p.t0) / p.ms), e = q < 0.8 ? (q / 0.8) * (q / 0.8) : 1 - 0.07 * Math.sin(((q - 0.8) / 0.2) * Math.PI); o[0] = lerp(g[0], p.x, q); o[1] = lerp(g[1], p.y, e); o[2] = 0; } },
  /* they turn once round the middle and are the mark: the crown red, the cornicello white, a light passing down it */
  mark: { hold: 4600, back: 1500, plan(G, W, H) {
    const M = NK.logoMark, h = Math.min(H * 0.66, (W * 0.8) / 0.3975), w = h * 0.3975, C = [];
    for (let i = 0; i < M.SRC.length; i++) if (M.SRC[i] > 0.2) C.push(i);
    return G.map(([x, y], i) => { const j = C[Math.floor(hash(i, 1, 74) * C.length)], q = j % M.GC, r = (j / M.GC) | 0;
      return { x: W / 2 + ((q + 0.5) / M.GC - 0.5) * w, y: H * 0.45 + ((r + 0.5) / M.GR - 0.5) * h, v: M.SRC[j], hot: r < 34 ? 1 : 0, r: r / M.GR, t0: hash(i, 2, 74) * 600, ms: 1100, a: Math.atan2(y - H / 2, x - W / 2), d: Math.hypot(x - W / 2, y - H / 2) }; });
  }, at(p, g, t, o, W, H) { const q = clamp((t - p.t0) / p.ms), e = q * q * (3 - 2 * q), a = p.a + 2.4 * e, d = p.d * (1 - 0.7 * e), x = W / 2 + Math.cos(a) * d, y = H / 2 + Math.sin(a) * d, k = smooth(0.45, 1, q);
    o[0] = lerp(x, p.x, k); o[1] = lerp(y, p.y, k); const l = 1 - Math.min(1, Math.abs(((t - 1900) / 1500) - p.r) * 7); o[2] = k; o[3] = 0.35 + 0.6 * p.v + 0.4 * Math.max(0, l); } }
};

NK.wreck = (how, { text = "", done } = {}) => {
  if (busy || NK.reduced || !HOW[how]) { if (done) done(); return false; } busy = true;
  const W = innerWidth, H = innerHeight, M = HOW[how], A = NK.glyphs(NK.tall || how === "mark" ? 8 : 10, false, true), G = read(A, W, H, [4200, 2400, 1300][NK.quality.tier]), P = M.plan(G, W, H, A);
  const box = document.createElement("div"), cv = document.createElement("canvas"), g = cv.getContext("2d"), d = NK.quality.dpr, say = document.createElement("p"), t0 = performance.now(), o = [0, 0, 0, 0];
  box.className = "wreck wreck--" + how; cv.setAttribute("aria-hidden", "true"); cv.width = Math.round(W * d); cv.height = Math.round(H * d); say.className = "wreck__t"; say.setAttribute("role", "status"); box.append(cv, say); document.body.appendChild(box);
  root.classList.add("wrecked"); if (NK.sfx) NK.sfx.play("door", { vol: 0.74 }); let hold = M.hold, spoke = false, lit = false;
  const skip = () => { hold = Math.min(hold, Math.max(0, performance.now() - t0)); };
  const key = (e) => { e.stopPropagation(); if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); skip(); } }, eat = (e) => { e.preventDefault(); e.stopPropagation(); };
  addEventListener("keydown", key, true); box.addEventListener("wheel", eat, { passive: false }); box.addEventListener("touchmove", eat, { passive: false }); box.addEventListener("click", skip);
  const end = () => { removeEventListener("keydown", key, true); root.classList.remove("wrecked"); box.remove(); busy = false; if (done) done(); };
  const step = () => {
    const t = performance.now() - t0, b = clamp((t - hold) / M.back); if (b >= 1) { end(); return; }
    if (!spoke && t > hold * 0.45 && t < hold) { spoke = true; say.textContent = text; if (text) NK.decode.play(say, text, { duration: 420 }); say.classList.add("is-on"); }
    if (t > hold) say.classList.remove("is-on");
    if (!lit && b > 0.72) { lit = true; root.classList.remove("wrecked"); }   /* (the page comes up under the last grains) */
    const buf = NK.glyphBuf(G.length * 4), n = A.n; let m = 0;
    for (let i = 0; i < G.length; i++) {
      const q = G[i], p = P[i]; M.at(p, q, Math.min(t, hold), o, W, H); let x = o[0], y = o[1], v = q[3], hot = q[4], k = q[2];
      if (how === "mark") { v = lerp(v, o[3], o[2]); if (o[2] > 0.5) { hot = p.hot; k = Math.min(n - 1, (clamp(v) * n) | 0); } }
      if (b > 0) { const h = hash(i, 4, 73), f = clamp((b - 0.3 * h) / 0.6), e = f * f * (3 - 2 * f), s = Math.sin(Math.PI * f) * (h - 0.5) * W * 0.12; x = lerp(x, q[0], e) + s; y = lerp(y, q[1], e); if (how === "mark" && f > 0.5) { v = q[3]; hot = q[4]; k = q[2]; } v *= 1 - smooth(0.85, 1, b); }
      if (v < 0.04) continue;
      buf[m++] = x - A.cw / 2; buf[m++] = y - A.ch / 2; buf[m++] = k; buf[m++] = (hot ? 4 : 0) + (v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3);
    }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    if (m && !NK.glyphQuads(g, A, buf, m, A.cw, A.ch, W, H)) for (let j = 0; j < m; j += 4) g.drawImage(A.c, buf[j + 2] * A.gw, buf[j + 3] * A.gh, A.gw, A.gh, buf[j], buf[j + 1], A.gw / A.d, A.gh / A.d);
    requestAnimationFrame(step);
  };
  step(); return true;
};
})();
