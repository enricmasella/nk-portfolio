/* Stage: the way from the landing into a mode.
   landing  the hero, then (scrolling) the selector of three modes: the end of the page
   pick     a mode was chosen: the other two step aside and its words go out. Experience's body falls to pieces where it stands; the others come to the middle (Escape turns back)
   commit   without a stop: into the mode. Experience's pieces build the ring of the selector of worlds, chat's ??? comes apart and its pieces fall in a line, the one you write on, the scan line takes simple's page
   exp      the experience: the selector of worlds and its four worlds (flight.js), chat: its place, simple: the page simple.html (opened with the scan line)
   home     between the landing and a screen of the experience, either way: what you leave comes apart and builds the other one (B.trip, js/flight.js; js/dust.js)
   Every transition is a pure function of ONE progress, X (0 → 1 = pick, 1 → 2 = commit; in "home" 0 → 1 = the flight back), so "back" is the exact reverse: the same frames, played backwards.
   The camera is lent to this file while a transition runs (B.camOv); the scroll is locked then. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, $ = NK.$, $$ = NK.$$, root = document.documentElement;
const { clamp, lerp, smooth: W, FLAT, reduced } = NK;

const FALL = 0.5;   /* how much of the way into the chat goes by until the last piece of ??? has come loose */
const hash0 = location.hash;   /* (as the page was asked for: js/nav.js writes its own) */
const S = (NK.stage = { name: NK.entry === "exp" ? "exp" : "landing", mode: null, T: 0, C: 0 });
root.dataset.stage = S.name;

const SPEED = reduced ? 0 : FLAT ? 0.25 : 1;                           /* the flat page keeps it short, reduced motion has no animation at all */
const RATE = { pick: 620, back: 420, commit: 1000, enter: 2000, fall: 1300, rewind: 700 };   /* ms per unit of X (enter: the long flight into the experience) */

let sel, selH, chat, chatBox, chatBar, veil, vCover, vLine;
let cards = [], plates = [];
let chosen = null, chosenKids = [], cells = null, warm = 0, cam0 = 0, hCam0 = 0, dx = 0, dy = 0, s1 = 1;   /* dx, dy, s1: the way of the chosen body to the middle of the screen, and its size there */
let X = 0, tw = null, ready = false, pTurn = 0, pNow = 0, tNow = 0;
let grains = null, figT = 0; const held = [0, 0, 0];   /* grains: the cells of chat's ???, that fall into its line (js/chat.js, fall); held: how long each body has been standing still in the picture of a trip */

/* ───────── small helpers: only what changed is written to the DOM ───────── */
const op = (v) => (v >= 0.999 ? "" : v <= 0.001 ? "0" : v.toFixed(3));        /* "" = what the stylesheet says (1) */
const opx = (v) => (v >= 0.999 ? "1" : v <= 0.001 ? "0" : v.toFixed(3));      /* for the parts whose stylesheet value is 0 */
const rise = (k, dy = 8) => (k >= 0.999 ? "" : "translateY(" + ((1 - k) * dy).toFixed(1) + "px)");
const put = (el, o, tr) => { if (el.__o !== o) { el.__o = o; el.style.opacity = o; } if (tr !== undefined && el.__t !== tr) { el.__t = tr; el.style.transform = tr; } };
const vis = (el, on) => { const v = on ? "visible" : "hidden"; if (el.__v !== v) { el.__v = v; el.style.visibility = v; if (el.hasAttribute("aria-hidden")) el.setAttribute("aria-hidden", on ? "false" : "true"); } };
const cls = (el, c, on) => { if (el.__c === undefined) el.__c = {}; if (el.__c[c] !== on) { el.__c[c] = on; el.classList.toggle(c, on); } };
const setName = (n) => { S.name = n; root.dataset.stage = n; root.classList.toggle("stage-lock", n !== "landing" && n !== "exp"); };

/* ───────── the progress: tweens on X ───────── */
const go = (to, rate, done, delay = 0) => { tw = { from: X, to, t0: performance.now() + delay * SPEED, dur: Math.abs(to - X) * rate * SPEED, done }; };
const step = (now) => {
  if (tw) {
    const k = tw.dur <= 0 ? (now >= tw.t0 ? 1 : 0) : clamp((now - tw.t0) / tw.dur);
    X = lerp(tw.from, tw.to, k);
    if (k >= 1) { const d = tw.done; tw = null; if (d) d(); }
  }
};

/* where the chosen body goes: measured on its box as it lies in the page, with the card at rest */
const measure = () => {
  const a = $(".sel__art", chosen), tr = [a.style.transform, chosen.style.transform]; a.style.transform = chosen.style.transform = "";
  const b = a.getBoundingClientRect(); a.style.transform = tr[0]; chosen.style.transform = tr[1];
  const vw = root.clientWidth, vh = innerHeight; dx = vw / 2 - b.left - b.width / 2; dy = vh / 2 - b.top - b.height / 2; s1 = clamp(Math.min((0.56 * vh) / b.height, (0.8 * vw) / b.width), 1, 2.4);
};
/* the chosen card's parts go back to what the stylesheet says */
const rest = () => { chosenKids.forEach((e) => { e.style.opacity = e.style.transform = ""; e.__o = e.__t = null; }); chosenKids = []; cls(sel, "is-going", false); };

/* ───────── the way into the experience ─────────
   Its picture is a small ring with its worlds, and it does not come to the camera: it falls to pieces where it stands, from the side it was pressed on, and those same
   pieces fly on and build the big ring, its beam and its worlds (flight.js, "the grains"). One gesture, from the click to the selector of worlds: B.cross.ms is its clock */
const PASS = RATE.pick + RATE.enter, LOOSE = [30, 700];   /* LOOSE: when the first piece goes, and how long until the last one does (ms) */
const crumble = (card) => {
  const i = cards.indexOf(card), cv = $(".sel__art canvas", card), tr = card.style.transform; card.style.transform = "";
  const b = cv.getBoundingClientRect(), m = NK.mouse, on = m.moved && m.x >= b.left - 40 && m.x <= b.right + 40 && m.y >= b.top - 40 && m.y <= b.bottom + 160; card.style.transform = tr;
  const C = plates[i].loosen(on ? Math.atan2((m.y - b.top - b.height / 2) / 0.6, m.x - b.left - b.width / 2) : 0.6);
  if (C && C.length) cells = { C, x: b.left, y: b.top, w: b.width, h: b.height };
};
const crossing = (T, C) => { const ms = T * RATE.pick + C * RATE.enter; B.cross = { ms, k: ms / PASS, from: LOOSE[0], span: LOOSE[1], cells }; return clamp((ms - LOOSE[0]) / LOOSE[1]); };

/* ───────── the stages ───────── */
const take = (mode, card, cam) => {
  chosen = card; chosenKids = [...card.children]; S.mode = mode; cam0 = cam;
  cls(sel, "is-going", true); measure();
  cells = grains = null; if (!FLAT && mode === "experience") crumble(card);
  setName("pick");
};
const pick = (mode, card) => {
  if (S.name !== "landing" || X > 0 || tw) return;
  S.world = null; S.href = "";
  take(mode, card, B.cam || 0);
  go(1, RATE.pick, commit); if (NK.sfx) NK.sfx.trip(1, (RATE.pick + (mode === "experience" ? RATE.enter : mode === "chat" ? RATE.fall : RATE.commit)) * SPEED);   /* (its sound lands with it) */
};
const back = () => {
  if (S.name !== "pick" || !(X > 0)) return;
  go(0, RATE.back, leave); if (NK.sfx) NK.sfx.cut();
};
const commit = () => {
  if (S.name !== "pick" || X < 1 || tw) return;
  if (S.mode === "chat" && !NK.chat) { NK.later().then(() => (NK.chat ? commit() : back())); return; }   /* (its code is still on its way: ??? waits in the middle; Escape turns back as always) */
  setName("commit");
  if (S.mode === "chat") { NK.chat.enter(); if (!FLAT) { const i = cards.indexOf(chosen); grains = plates[i].loosen(0.6); } }
  go(2, S.mode === "experience" ? RATE.enter : S.mode === "chat" ? RATE.fall : RATE.commit, arrive);
};
/* to: a world, if it is the browser's back that asks (the button goes to the modes, as it says) */
const chatBack = (to) => {
  if (S.name !== "chat") return; NK.chat.exit(); setName("commit"); const w = to && NK.dust.ok() ? to : null;
  if (w) go(1, 1100, () => toWorld(w, "chat")); else { go(0, 900, leave); if (NK.sfx) NK.sfx.trip(-1, 900 * SPEED); }
};
/* ───────── a mode, from inside the experience ─────────
   From a world to chat or simple: the world comes apart and builds the body of that mode, big, in the middle of the screen (figure), and from there the way in is the
   usual one (commit). And back: that same body comes apart and builds the world. S.world: the one you came from; S.href: where simple opens */
const figure = (mode) => {   /* its body as its transition finds it: { cv, x, y (its middle), w, h } */
  const c = cards.find((q) => q.dataset.mode === mode), i = cards.indexOf(c), a = $(".sel__art", c), cv = $("canvas", a), was = chosen, tr = [a.style.transform, c.style.transform];
  plates[i].fit(); chosen = c; measure(); chosen = was; a.style.transform = c.style.transform = ""; const b = a.getBoundingClientRect(), r = cv.getBoundingClientRect(); a.style.transform = tr[0]; c.style.transform = tr[1];
  figT = tNow; plates[i].draw(tNow - held[i], 1, 0);
  return { cv, x: root.clientWidth / 2 + (r.left + r.width / 2 - b.left - b.width / 2) * s1, y: innerHeight / 2 + (r.top + r.height / 2 - b.top - b.height / 2) * s1, w: r.width * s1, h: r.height * s1 };
};
const open = (mode, href) => {
  const card = cards.find((c) => c.dataset.mode === mode); if (!card || X > 0 || tw || !NK.dust.ok() || !B.trip) return false; const n = S.name;
  if (n === "landing" && NK.scroll.p > 0.36) { pick(mode, card); return true; } if (n !== "landing" && n !== "exp" && n !== "home") return false;
  if (n !== "home") { S.world = n === "exp" ? (B.fly ? B.fly.key : B.at) : null; dropMode(); setName("home"); } S.href = href || "";
  B.trip(mode); arts("0"); return true;
};
const toWorld = (key, mode) => {
  X = 1; tw = null; render(tNow, performance.now()); setName("home"); B.trip(key, mode);
  X = 0; S.T = S.C = 0; S.mode = null; chosen = null; B.warp = 0; rest(); arts("0"); [chat, veil].forEach((e) => vis(e, false));
};
/* back at the selector: everything as it was */
const leave = () => {
  X = 0; tw = null; S.T = S.C = 0; S.mode = null;
  B.camOv = null; B.warp = 0; B.restK = 0; B.fov = 0; B.flyDim = 0; B.cross = cells = null;
  rest();
  setName("landing");
  const c = chosen; if (c) setTimeout(() => { if (S.name === "landing") try { c.focus({ preventScroll: true }); } catch (e) {} }, 120);   /* (once the cards are visible again: a hidden one takes no focus) */
  chosen = null;
};
/* the commit is over: where it leads */
const arrive = () => {
  const m = S.mode;
  if (m === "experience") {
    /* the flight has reached the selector of worlds: the plan changes, the scroll starts over, and the camera is exactly where the entry left it */
    setName("exp"); root.classList.remove("stage-lock");
    B.setPlan("hub"); if (FLAT) scrollTo({ top: 0, left: 0, behavior: "auto" }); else NK.goto(0, true);
    X = 0; tw = null; S.T = S.C = 0; S.mode = null; chosen = null;
    B.camOv = null; B.warp = 0; B.restK = 1; B.fov = 0; B.cross = cells = null;
    rest();
    hideLanding(); B.arrived("hub");
  } else if (m === "simple") {
    try { sessionStorage.setItem("nk:arrive", "1"); } catch (e) {}
    location.href = S.href || "simple.html?lang=" + I.getLang();
  } else { setName("chat"); X = 2; const q = (NK.touch || NK.chat.state().gate === "wait" ? null : $("#chat-q", chat)) || chatBox; if (q) q.focus({ preventScroll: true }); }   /* (round 31: on a touch screen the keyboard would come up by itself: the dialogue takes the focus, the question box waits for a tap; and while the model is coming there is no question box) */   /* into the question box */
};

/* ───────── the experience ↔ the hero ─────────
   One trip, the same as between two worlds: the screen you leave comes apart into grains, and they draw the portrait, NK and the name (home); or the other way round,
   the hero comes apart and builds a world (into: the browser's forward, a world asked for in the terminal). settle: the trip is over, wherever it ended.
   Without WebGL2 the camera flies back and what lies on the way fades out as the hero comes in (renderHome) */
const hideLanding = () => { [sel, chat].forEach((e) => vis(e, false)); put(sel, "0"); };
const forget = (...els) => els.forEach((e) => { e.__v = e.__o = e.__t = null; e.style.visibility = ""; e.style.opacity = ""; });   /* the stylesheet (or the next frame) decides again */
const dropMode = () => { try { const u = new URL(location.href); if (u.searchParams.has("mode")) { u.searchParams.delete("mode"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } } catch (e) {} };   /* (the step you leave keeps its own address: the browser's back returns to it) */
const cleanUrl = () => { try { const u = new URL(location.href); u.searchParams.delete("mode"); u.hash = ""; history.replaceState(null, "", u.pathname + u.search); } catch (e) {} };
const landed = () => {
  X = 0; tw = null; S.T = S.C = 0; S.mode = null; chosen = null;
  B.camOv = null; B.warp = 0; B.restK = 0; B.fov = 0; B.flyDim = 0; B.cross = null;
  rest();
  forget(sel, chat);
  setName("landing");
  const m = $("#main"); if (m) { try { m.focus({ preventScroll: true }); } catch (e) {} }
};
const arts = (o) => cards.forEach((c) => { const a = $(".sel__art", c); a.style.opacity = o; a.__o = null; });
const settle = (key) => {
  arts("");
  if (key === "hero" || key === "sel") { landed(); return; }
  if (key === "chat" || key === "simple") {   /* its body is whole, in the middle: from here on, the usual way in */
    const c = cards.find((q) => q.dataset.mode === key); held[cards.indexOf(c)] += tNow - figT; vis(sel, true); put(sel, "1"); take(key, c, B.ZSEL); X = 1; commit(); render(tNow, performance.now()); return;
  }
  X = 0; tw = null; S.T = S.C = 0; S.mode = null; chosen = null; B.restK = 1; B.warp = 0; B.fov = 0; setName("exp"); hideLanding();
};
const into = (key) => {
  if ((S.name !== "landing" && S.name !== "home") || X > 0 || tw || !NK.dust.ok() || !B.trip) return false;
  if (S.name === "landing") { dropMode(); setName("home"); B.trip(key); arts("0"); } else B.trip(key);
  return true;
};
const home = () => {
  if ((S.name !== "exp" && S.name !== "home") || tw) return;
  if (NK.dust.ok() && B.trip) { if (S.name === "exp") { dropMode(); setName("home"); } B.trip(B.fly && B.fly.from === "sel" ? "sel" : "hero"); return; }
  if (S.name !== "exp") return;
  cleanUrl();
  hCam0 = FLAT ? 0 : B.cam || 0;
  if (!FLAT) B.camOv = hCam0;
  B.setPlan("land");
  if (FLAT) { scrollTo({ top: 0, left: 0, behavior: "auto" }); landed(); return; }   /* the flat page has no flight: it is the hero again */
  NK.goto(0, true);
  S.mode = null; chosen = null; X = 0;
  setName("home");
  const ms = Math.min(2700, Math.max(1300, 900 + hCam0 * 0.14)); go(1, ms, landed); if (NK.sfx) NK.sfx.trip(-1, ms);                  /* a longer way takes a little longer */
};
const renderHome = () => {
  const k = clamp(X), e = W(0, 1, k);
  B.camOv = lerp(hCam0, 0, e);
  B.warp = 0.9 * Math.sin(Math.PI * W(0.04, 0.96, k)); B.fov = 0.25 * Math.pow(Math.sin(Math.PI * k), 2);
  B.flyDim = W(0.04, 0.16, k) * (1 - W(0.84, 0.98, k));   /* the worlds it flies back through pass as space, not as text to read */
  B.restK = 1 - W(0.5, 0.9, k);
};

/* ───────── every frame: what X says, drawn ───────── */
const form = (i, p) => (FLAT ? 1 : W(0.6 + 0.04 * i, 0.9 + 0.04 * i, p));   /* on the way down each picture forms cell by cell, as the characters of the hero reach it (drawHero) */
const Q1 = () => NK.quality.tier > 0;
const render = (t, now) => {
  const Sc = NK.scroll; if (!Sc) return;
  if (S.name === "home") { if (B.fly && B.fly.dust) put(sel, opx(B.wv("sel"))); else renderHome(); return; }
  if (S.name === "exp") return;
  const T = clamp(X, 0, 1), C = clamp(X - 1, 0, 1), mode = S.mode, falls = mode === "chat" && !FLAT, tt = reduced ? 0 : t, p = FLAT ? 1 : Sc.p;
  S.T = T; S.C = C;

  /* the selector: it comes in with the end of the scroll, and goes out around the chosen body */
  const landK = FLAT ? 1 : W(0.36, 0.5, p), idle = S.name === "landing" && X === 0 && !tw;   /* the box: it only wakes up; the cards do the showing */
  if (!FLAT) { vis(sel, landK > 0.01); put(sel, opx(landK)); }
  cls(sel, "is-live", idle && (FLAT || landK > 0.5)); if (sel.inert !== !idle) sel.inert = !idle;   /* (round 19: a card can be picked as soon as it shows, not only at the very end of the scroll) */
  const ci = cards.indexOf(chosen);
  cards.forEach((c, i) => {
    const k = FLAT ? 1 : W(0.4 + 0.05 * i, 0.8 + 0.05 * i, p); let o = k, x = 0, s = 0.97 + 0.03 * k;
    if (X > 0) { if (c !== chosen) { const ex = W(0, 0.42, T); o = k * (1 - ex); x = (i < ci ? -1 : 1) * ex * 70; s *= 1 - 0.04 * ex; } }
    put(c, op(o), k >= 0.999 && X === 0 ? "" : "translate3d(" + x.toFixed(1) + "px," + ((1 - k) * 34).toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")");
    const pe = k > 0.4 ? "" : "none"; if (c.style.pointerEvents !== pe) c.style.pointerEvents = pe;
  });
  put(selH, op((FLAT ? 1 : W(0.42, 0.72, p)) * (1 - W(0, 0.3, T))));
  let shown = landK > 0.02; if (FLAT) { const r = sel.getBoundingClientRect(); shown = r.bottom > 0 && r.top < innerHeight; }
  if (!warm && !FLAT && idle && landK > 0.9) { warm = 1; setTimeout(B.warm, 300); }
  if (shown && X === 0) {   /* the bodies take turns, so no frame pays for all three: one a frame on a fast screen or a slow phone, two at 60 Hz (each has its own limit, solids.js) */
    const n = tt === 0 ? plates.length : now - pNow < 12 || (NK.touch && Q1()) ? 1 : 2; for (let i = 0; i < n; i++) plates[pTurn = (pTurn + 1) % plates.length].draw(tt && tt - held[pTurn], form(pTurn, p)); }
  pNow = now;
  /* the chosen body: its words go out; experience's falls to pieces where it stands, the others come to the middle */
  if (X > 0 && chosen && cells) {
    const gone = crossing(T, C); chosenKids.forEach((e) => put(e, e.classList.contains("sel__art") ? "1" : opx(1 - W(0, 0.45, T))));
    if (gone < 1 || !cells.off) { cells.off = gone >= 1; plates[ci].draw(tt && tt - held[ci], 1, gone); }
  } else if (X > 0 && chosen) {
    /* chat's ??? comes loose cell by cell once it is in the middle, and each cell falls to its place in the line (and goes back up the same way); simple's page only comes a little nearer: the scan line takes it */
    const gone = falls ? clamp(C / FALL) : 0, out = falls ? (gone < 1 ? 1 : 0) : mode === "simple" ? 1 : 1 - W(0.3, 0.72, C), m = W(0, 1, T), z = lerp(1, s1, m) * (1 + (mode === "simple" ? 0.35 * C * C : 0));
    chosenKids.forEach((e) => { if (e.classList.contains("sel__art")) put(e, opx(out), FLAT ? "" : "translate3d(" + (dx * m).toFixed(1) + "px," + (dy * m).toFixed(1) + "px,0) scale(" + z.toFixed(3) + ")"); else put(e, opx(1 - W(0, 0.45, T))); });
    if (out > 0.01) { plates[ci].draw(tt && tt - held[ci], 1, gone); }
    if (falls && NK.chat) { const cv = $(".sel__art canvas", chosen); NK.chat.fall(C > 0 && C < 1 ? grains : null, C, FALL, cv); }
  }

  /* the camera and the stars: lent to the transition, given back at the selector */
  if (!FLAT) {
    if (X > 0) {
      const b1 = cam0 + B.PUSH; let cam = cam0 + B.PUSH * T * T, warp = 0;
      if (C > 0) {
        if (mode === "experience") { const e = W(0.03, 1, C); cam = lerp(b1, B.HUB, e * e * e * (e * (e * 6 - 15) + 10)); warp = 0.9 * Math.sin(Math.PI * W(0, 1, C)); }
        else if (mode === "simple") { cam = b1 + 900 * W(0, 1, C); warp = W(0, 0.75, C); }
        else { cam = b1 + 160 * W(0, 1, C); warp = 0.35 * Math.sin(Math.PI * W(0, 1, C)); }
      }
      B.camOv = cam; B.warp = warp; B.fov = mode === "experience" && C > 0 ? 0.3 * Math.pow(Math.sin(Math.PI * W(0.02, 1, C)), 2) : 0;
    } else { B.camOv = null; B.warp = 0; B.fov = 0; }
    B.restK = mode === "experience" ? W(0.45, 0.95, C) : 0;   /* the worlds come in while the camera flies on, through space, to their selector */
  }

  /* the place of chat */
  vis(chat, mode === "chat" && C > 0); cls(chat, "is-live", S.name === "chat");
  { const k = mode === "chat" ? W(0.72, 1, C) : 0; put(chatBox, opx(k)); put(chatBar, opx(k)); }

  /* the scan line that closes the landing on its way to simple mode */
  const v = mode === "simple" ? W(0.02, 0.96, C) : 0; vis(veil, v > 0.001);
  if (v > 0.001) { vCover.style.clipPath = "inset(0 0 " + ((1 - v) * 100).toFixed(2) + "% 0)"; vLine.style.top = (v * 100).toFixed(2) + "%"; }
};

/* ───────── start ───────── */
const init = () => {
  if (init.done) return; init.done = true;
  sel = $("#sel"); chat = $("#chat"); veil = $("#veil");
  if (!sel || !chat || !veil) return;
  selH = $(".sel__h", sel); cards = $$(".sel__card", sel);
  chatBox = $(".chatx__box", chat); chatBar = $(".chatx__bar", chat); vCover = $(".veil__cover", veil); vLine = $(".veil__line", veil);

  plates = $$(".sel__art canvas", sel).map((cv) => NK.art(cv, cv.dataset.kind));
  cards.forEach((c, i) => {
    c.addEventListener("click", () => pick(c.dataset.mode, c));
    /* the body in the card leans towards the pointer and the red light comes up; from the keyboard, only the light */
    c.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = c.getBoundingClientRect(); plates[i].aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1, true); });
    c.addEventListener("pointerleave", () => plates[i].aim(0, 0, false));
    c.addEventListener("focus", () => { if (c.matches(":focus-visible")) plates[i].aim(0, 0, true); });
    c.addEventListener("blur", () => plates[i].aim(0, 0, false));
    c.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; const w = $(".sel__name", c); if (w) NK.scramble(w, { duration: 360 }); });
  });
  chat.addEventListener("click", (e) => { if (e.target.closest('[data-act="chat-back"]')) chatBack(); });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (S.name === "pick") back(); else if (S.name === "chat") chatBack(); else if (S.name === "home" && B.fly && B.fly.dust && !B.fly.end && B.PLANS[B.fly.from] && !e.defaultPrevented) into(B.fly.from); });   /* (on the way out of the experience: back to the world) */
  NK.onResize(() => { if (chosen) measure(); });
  /* coming back to the page from the browser's cache (the back button after simple mode): the same way backwards, to the landing or to the world you came from */
  addEventListener("pageshow", (e) => {
    if (!e.persisted || S.name === "exp" || S.name === "landing") return; if (S.name !== "commit" || S.mode !== "simple") { leave(); return; }
    X = 2; if (S.world && NK.dust.ok()) go(1, 1000, () => toWorld(S.world, "simple"), 150); else go(0, RATE.rewind, leave, 150);
  });
  if (S.name === "exp") hideLanding();   /* a deep link into the experience: no landing under it (the way back brings it in) */
  NK.onFrame((t) => { if (!NK.started) return; tNow = t; step(performance.now()); render(t, performance.now()); }, true);   /* before the flight: the camera it asks for is drawn in the same frame */
  ready = true;
  const asked = (location.search.match(/[?&]mode=(\w+)/) || [])[1];
  if (NK.fromSimple) {   /* simple's page has just closed on its body (js/simple.js): it comes apart and builds the ring */
    const c = cards.find((q) => q.dataset.mode === "simple"); cleanUrl(); NK.goto(NK.scroll.max, true); take("simple", c, B.ZSEL); X = 1;
    const off = () => { if (!root.hasAttribute("data-ready")) setTimeout(off, 100); else setTimeout(() => { if (S.name === "pick") toWorld("hub", "simple"); }, 1350); };   /* (once the line is down) */
    if (NK.dust.ok()) off(); else { X = 0; rest(); B.setPlan("hub"); NK.goto(0, true); settle("hub"); }
  } else if ((asked === "chat" || hash0 === "#chat") && S.name === "landing") {
    /* asked for by its address (the menu of modes, the 404 page): it was already chosen, so the selector is not shown; it starts at its own body, in the middle */
    const c = cards.find((q) => q.dataset.mode === "chat");
    cleanUrl(); NK.goto(NK.scroll.max, true);
    if (c) { take("chat", c, B.ZSEL); X = 1; setTimeout(commit, 350); }
  }
};

Object.assign(NK.stage, { plates: () => plates, init, pick, back, chatBack, home, into, settle, open, figure });
})();
