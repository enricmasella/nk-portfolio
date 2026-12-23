/* The game of chess of "about": the visitor against NK (its place on the page: js/play.js). The rules come from chess.js (js/vendor/chess.js) and NK's moves from
   Stockfish (assets/engine, GPL-3.0, a program of its own in a worker: they only send each other UCI lines), held to NK's level. The rules come with this script;
   the engine, 1.8 MB, only when the visitor touches the board.
   The board is drawn on a canvas; over it, one button per square, for the mouse, the finger, the keyboard (arrows and Enter) and whoever listens to the page. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, { clamp, reduced } = NK, T = I.t;
const root = document.querySelector("[data-duel]"); if (!root) return;
const ELO = 1800, THINK = 500, ENGINE = "assets/engine/stockfish-19-lite-single.js";
const box = root.querySelector("[data-board]"), status = root.querySelector("[data-status]"), list = root.querySelector("[data-moves]");
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

/* ───────── the pieces: a flat outline each (100 × 100, looking left), shaded as if turned on a lathe, in fine lines ───────── */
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
const PIC = {};
const piece = (id, px) => {   /* id: "wN", "bP"...; px: device pixels of its side */
  const key = id + px; if (PIC[key]) return PIC[key];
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
  return (PIC[key] = o);
};

/* ───────── the board ───────── */
const cv = document.createElement("canvas"), g = cv.getContext("2d"), grid = document.createElement("div"); cv.className = "duel__cv"; cv.setAttribute("aria-hidden", "true"); grid.className = "duel__g"; box.append(cv, grid);
const M = 60, FILES = "abcdefgh"; let N = 0, dpr = 1, dirty = true, back = null;
let me = "w", game = null, over = null, sel = null, to = [], last = null, drag = null, thinking = false, cur = "e2", promo = null; const GR = [], MOVES = []; let fall = null, press = 0;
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
const ground = () => {   /* the squares: the light ones a weave of characters, the dark ones almost black */
  const c = document.createElement("canvas"), x = c.getContext("2d"), S = N / 8; c.width = c.height = Math.ceil(N * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = "#0a0a0c"; x.fillRect(0, 0, N, N);
  const A = NK.charAtlas(400, 7, "#%@8&", ["#5a5c64", "#17181b"]);
  for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const lt = (q + r) % 2 === 0; if (lt) { x.fillStyle = "#303238"; x.fillRect(q * S, r * S, S, S); } x.save(); x.beginPath(); x.rect(q * S, r * S, S, S); x.clip(); for (let v = 2; v < S + 3; v += 6) for (let u = 2; u < S + 3; u += 4) A.put(x, (NK.hash(u + q * 99, v + r * 77) * 5) | 0, lt ? 0 : 1, q * S + u, r * S + v); x.restore(); }
  x.font = '400 ' + (S > 44 ? 11 : 9) + 'px "Share Tech Mono", monospace'; x.fillStyle = "#d3d4d9";
  for (let i = 0; i < 8; i++) { x.textAlign = "left"; x.textBaseline = "top"; x.fillText(sq(0, i)[1], 3, i * S + 3); x.textAlign = "right"; x.textBaseline = "bottom"; x.fillText(sq(i, 7)[0], (i + 1) * S - 3, N - 2); }
  return c;
};
const size = () => { const w = box.clientWidth, d = NK.quality.dpr; if (!w || (w === N && d === dpr && back)) return; N = w; dpr = d; cv.width = cv.height = Math.ceil((N + 2 * M) * dpr); cv.style.width = cv.style.height = N + 2 * M + "px"; cv.style.left = cv.style.top = -M + "px"; back = ground(); for (const k in PIC) delete PIC[k]; dirty = true; };
const CH = "#%@&*+=:.", STY = ["#fff", "#ff1a1a", "#8f9199"];
const burst = (s, col, n, v) => { if (reduced) return; const [c, r] = at(s), S = N / 8; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = v * (0.2 + Math.random()); GR.push({ x: (c + 0.25 + Math.random() * 0.5) * S, y: (r + 0.15 + Math.random() * 0.7) * S, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.5, l: 0, d: 0.5 + Math.random() * 0.9, k: (Math.random() * CH.length) | 0, s: Math.random() < 0.18 ? 2 : col === "w" ? 0 : 1 }); } };
const draw = (dt) => {
  const S = N / 8, px = Math.round(S * dpr); let busy = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr); g.drawImage(back, 0, 0, N, N);
  g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1; g.strokeRect(-0.5, -0.5, N + 1, N + 1);
  const tint = (s, c) => { const [q, r] = at(s); g.fillStyle = c; g.fillRect(q * S, r * S, S, S); }, line = (s, c, w) => { const [q, r] = at(s); g.strokeStyle = c; g.lineWidth = w; g.strokeRect(q * S + w / 2, r * S + w / 2, S - w, S - w); };
  if (last) { tint(last.from, "rgba(255,255,255,.13)"); tint(last.to, "rgba(255,255,255,.2)"); }
  if (sel) line(sel, "#fff", 2);
  const M0 = men(), chk = game && game.inCheck() && !fall ? M0.find((m) => m.type === "k" && m.color === game.turn()) : null; if (chk) { tint(chk.square, "rgba(255,26,26,.38)"); line(chk.square, "#ff1a1a", 2); }
  const hid = new Set(), put = (m, x, y, k = 1) => g.drawImage(piece(m.color + m.type.toUpperCase(), px), x - (S * (k - 1)) / 2, y - (S * (k - 1)) / 2, S * k, S * k);
  for (const a of MOVES) hid.add(a.to); if (drag && drag.on) hid.add(drag.from);
  for (const m of M0) { if (hid.has(m.square) || (fall && fall.square === m.square)) continue; const [c, r] = at(m.square); put(m, c * S, r * S); }
  for (const s of to) { const [c, r] = at(s), full = M0.some((m) => m.square === s); if (full) line(s, "#fff", 2); else { g.fillStyle = "#fff"; const q = Math.max(5, S * 0.14); g.fillRect((c + 0.5) * S - q / 2, (r + 0.5) * S - q / 2, q, q); } }
  for (let i = MOVES.length - 1; i >= 0; i--) { const a = MOVES[i], m = M0.find((q) => q.square === a.to); a.l = reduced ? 1 : Math.min(1, a.l + dt / 0.26); const e = 1 - Math.pow(1 - a.l, 3), p = at(a.from), q = at(a.to); if (m) put(m, (p[0] + (q[0] - p[0]) * e) * S, (p[1] + (q[1] - p[1]) * e) * S, 1 + 0.12 * Math.sin(Math.PI * e)); busy = true; if (a.l >= 1) { MOVES.splice(i, 1); if (a.end) a.end(); } }
  if (drag && drag.on) { const m = M0.find((q) => q.square === drag.from); if (m) put(m, drag.x - S / 2, drag.y - S / 2, 1.15); }
  if (GR.length) { const A = NK.charAtlas(400, 11, CH, STY); for (let i = GR.length - 1; i >= 0; i--) { const p = GR[i]; p.l += dt / p.d; if (p.l >= 1) { GR[i] = GR[GR.length - 1]; GR.pop(); continue; } p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = 1 - p.l * p.l; A.put(g, p.k, p.s, p.x, p.y); } g.globalAlpha = 1; busy = true; }
  return busy;
};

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
  if (game.isCheckmate()) { const c = game.turn(), k = men().find((m) => m.type === "k" && m.color === c); over = c === me ? "lose" : "win"; setTimeout(() => { if (!over) return; fall = k; burst(k.square, c, 260, 260); dirty = true; if (!NK.FLAT && !reduced) spin += 1.6; }, reduced ? 0 : 420); say("duel." + over); return true; }
  if (game.isDraw()) { over = "draw"; say("duel.draw"); return true; }
  return false;
};
const make = (m, slide = true) => { const d = game.move(m); last = { from: d.from, to: d.to }; if (d.captured) burst(d.isEnPassant() ? d.to[0] + d.from[1] : d.to, d.color === "w" ? "b" : "w", 46, 150); if (slide) MOVES.push({ from: d.from, to: d.to, l: 0 }); if (d.isKingsideCastle() || d.isQueensideCastle()) { const r = d.to[1], k = d.isKingsideCastle(); MOVES.push({ from: (k ? "h" : "a") + r, to: (k ? "f" : "d") + r, l: 0 }); } sel = null; to = []; show(); };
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
  shut(); const [c] = at(dest), S = N / 8; promo = document.createElement("div"); promo.className = "duel__pr"; promo.setAttribute("role", "group"); promo.setAttribute("aria-label", T("duel.promo")); promo.style.left = clamp(c - 1.5, 0, 4) * S + "px"; promo.style.top = "0px";
  for (const k of "qrbn") { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", T("duel.n." + k)); const q = document.createElement("canvas"); q.width = q.height = Math.round(S * dpr); q.getContext("2d").drawImage(piece(me + k.toUpperCase(), q.width), 0, 0); b.appendChild(q); b.addEventListener("click", () => { shut(); make({ from, to: dest, promotion: k }); if (!finish()) reply(); }); promo.appendChild(b); }
  promo.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); sel = null; to = []; show(); } });
  box.appendChild(promo); promo.firstChild.focus({ preventScroll: true });
};
const take = (s) => { const m = men().find((q) => q.square === s); if (!m || m.color !== me || !mine()) return false; sel = s; to = game ? [...new Set(game.moves({ square: s, verbose: true }).map((q) => q.to))] : []; show(); return true; };
const touch = (s) => {   /* a square chosen: with a click, a finger or Enter */
  shut(); cur = s; if (!game) { bringRules().then(() => touch(s), () => say("duel.err")); return; } engine().catch(() => {});   /* (it comes while the visitor thinks of the first move) */
  if (sel && to.includes(s)) { play(sel, s, true); return; } if (sel === s || !take(s)) { sel = null; to = []; show(); }
};

const where = (e) => { const r = grid.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * N, ((e.clientY - r.top) / r.height) * N]; };
const sqAt = ([x, y]) => { const S = N / 8, c = Math.floor(x / S), r = Math.floor(y / S); return c < 0 || r < 0 || c > 7 || r > 7 ? null : sq(c, r); };
grid.addEventListener("pointerdown", (e) => { if (e.button || e.pointerType === "touch" || !game) return; const p = where(e), s = sqAt(p); if (!s) return; const was = sel; if (!(sel && to.includes(s)) && take(s)) { drag = { from: s, x: p[0], y: p[1], x0: p[0], y0: p[1], on: false, was }; engine().catch(() => {}); } });
addEventListener("pointermove", (e) => { if (!drag || e.pointerType === "touch") return; [drag.x, drag.y] = where(e); if (!drag.on && Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 5) drag.on = true; if (drag.on) dirty = true; }, { passive: true });
addEventListener("pointerup", (e) => { if (!drag) return; const d = drag; drag = null; dirty = true; press = performance.now(); if (!d.on) { if (d.was === d.from) { sel = null; to = []; show(); } return; } const s = sqAt(where(e)); if (s && to.includes(s)) play(d.from, s, false); }, { passive: true });
addEventListener("pointercancel", () => { drag = null; dirty = true; });
grid.addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (!b) return; if (e.detail && performance.now() - press < 60) return; touch(b.dataset.s); });   /* (the mouse has already chosen on the way down) */
grid.addEventListener("keydown", (e) => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) { e.preventDefault(); e.stopPropagation(); const [c, r] = at(cur); cur = sq(clamp(c + d[0], 0, 7), clamp(r + d[1], 0, 7)); words(); const b = cells.find((q) => q.dataset.s === cur); if (b) b.focus({ preventScroll: true }); }
  else if (e.key === "Escape" && sel) { e.preventDefault(); e.stopPropagation(); sel = null; to = []; show(); }
});
root.querySelector("[data-new]").addEventListener("click", fresh);
root.querySelector("[data-side]").addEventListener("click", () => { me = me === "w" ? "b" : "w"; back = null; size(); fresh(); });

let was = false, chk = 0, spin = 0;
NK.onFrame((t, dt) => {
  if (spin > 0.001) { const d = spin * (1 - Math.exp(-dt * 2.4)); spin -= d; B.hph += d; }
  const it = root.closest(".it"); if (!NK.play.at(root) && !(B.at === "about" && it.style.visibility !== "hidden")) { was = false; return; }
  if (!was || t - chk > 0.6) { chk = t; size(); if (!was) bringRules().catch(() => {}); was = true; } if (back && dirty) dirty = draw(dt) || (drag && drag.on);
});
I.onLang(() => { words(); say(said); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { back = null; dirty = true; });
words(); say("duel.you");
NK.duel = { get game() { return game; }, get over() { return over; }, get thinking() { return thinking; }, load: async (fen) => { await fresh(); game.load(fen); fen0 = fen; show(); }, touch };
})();
