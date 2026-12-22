/* Stage: the way from the landing into a mode.
   landing  the hero, then (scrolling) the selector of three modes: the end of the page
   explain  a mode was chosen: the camera pushes in, the chosen card opens into its explainer, which presents the mode and asks "are you sure?"
   commit   "yes": the button lights up, then the explanation flies past the camera and the flight goes on into the mode
   exp      the experience: the selector of worlds and its four worlds (flight.js), chat: its place, simple: the page simple.html (opened with the scan line)
   home     the way back from the experience: the camera flies back to the hero (the same flight, backwards) and it is the landing again
   Every transition is a pure function of ONE progress, X (0 → 1 = explain, 1 → 2 = commit; in "home" 0 → 1 = the flight back), so "back" is the exact reverse: the same frames, played backwards.
   The camera is lent to this file while a transition runs (B.camOv); the scroll is locked then. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, B = NK.B, $ = NK.$, $$ = NK.$$, root = document.documentElement;
const { clamp, lerp, smooth: W, FLAT, reduced } = NK;

const S = (NK.stage = { name: NK.entry === "exp" ? "exp" : "landing", mode: null, T: 0, C: 0, A: 0 });
root.dataset.stage = S.name;

const SPEED = reduced ? 0 : FLAT ? 0.25 : 1;                           /* the flat page keeps it short, reduced motion has no animation at all */
const RATE = { pick: 2300, back: 1250, commit: 1700, enter: 2700, rewind: 900 };   /* ms per unit of X (enter: the long flight into the experience) */
const KEYS = {
  simple: { name: "simple.btn", desc: "stage.simple.desc", t: ["stage.simple.t1", "stage.simple.t2", "stage.simple.t3"], kind: "page" },
  experience: { name: "stage.exp.name", desc: "stage.exp.desc", t: ["stage.exp.t1", "stage.exp.t2", "stage.exp.t3"], kind: "tunnel" },
  chat: { name: "stage.chat.name", desc: "stage.chat.desc", t: ["stage.chat.t1", "stage.chat.t2", "stage.chat.t3"], kind: "chat" }
};

let sel, selH, xp, frame, inn, ask, chat, chatBox, veil, vCover, vLine, yes, tagEl, artEl, hEl, dEl;
let cards = [], plates = [], xpArt = {}, chipEls = [], texts = {};
let chosen = null, cam0 = 0, hCam0 = 0, R0 = [0, 0, 0, 0], R1 = [0, 0, 0, 0], RC = [0, 0, 0, 0], RV = [0, 0, 0, 0];
let X = 0, A = 0, tw = null, aw = null, morphOn = false, ready = false, pTurn = 0, pNow = 0;

/* ───────── small helpers: only what changed is written to the DOM ───────── */
const op = (v) => (v >= 0.999 ? "" : v <= 0.001 ? "0" : v.toFixed(3));        /* "" = what the stylesheet says (1) */
const opx = (v) => (v >= 0.999 ? "1" : v <= 0.001 ? "0" : v.toFixed(3));      /* for the parts whose stylesheet value is 0 */
const rise = (k, dy = 8) => (k >= 0.999 ? "" : "translateY(" + ((1 - k) * dy).toFixed(1) + "px)");
const put = (el, o, tr) => { if (el.__o !== o) { el.__o = o; el.style.opacity = o; } if (tr !== undefined && el.__t !== tr) { el.__t = tr; el.style.transform = tr; } };
const vis = (el, on) => { const v = on ? "visible" : "hidden"; if (el.__v !== v) { el.__v = v; el.style.visibility = v; if (el.hasAttribute("aria-hidden")) el.setAttribute("aria-hidden", on ? "false" : "true"); } };
const cls = (el, c, on) => { if (el.__c === undefined) el.__c = {}; if (el.__c[c] !== on) { el.__c[c] = on; el.classList.toggle(c, on); } };
const rectOf = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
const mixR = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/* text that decodes from noise (the same effect as the rest of the site), p 0..1; the noise has the width of the text, so nothing reflows */
const scrubInto = (el, text, p, now) => {
  const tick = Math.floor(now / 70), key = p >= 1 ? "f" : p.toFixed(3) + ":" + tick;
  if (el.__k === key) return; el.__k = key;
  el.textContent = p >= 1 ? text : NK.scrub(text, p, tick, 5, null);
};
const setName = (n) => { S.name = n; root.dataset.stage = n; root.classList.toggle("stage-lock", n !== "landing" && n !== "exp"); };

/* ───────── the progress: tweens on X (the transitions) and on A (the question) ───────── */
const go = (to, rate, done, delay = 0) => { tw = { from: X, to, t0: performance.now() + delay * SPEED, dur: Math.abs(to - X) * rate * SPEED, done }; };
const askTo = (to, ms, delay = 0) => { aw = { from: A, to, t0: performance.now() + delay * SPEED, dur: ms * SPEED }; };
const step = (now) => {
  if (tw) {
    const k = tw.dur <= 0 ? (now >= tw.t0 ? 1 : 0) : clamp((now - tw.t0) / tw.dur);
    X = lerp(tw.from, tw.to, k);
    if (k >= 1) { const d = tw.done; tw = null; if (d) d(); }
  }
  if (aw) {
    const k = aw.dur <= 0 ? (now >= aw.t0 ? 1 : 0) : clamp((now - aw.t0) / aw.dur);
    A = lerp(aw.from, aw.to, k);
    if (k >= 1) { const to = aw.to; aw = null; if (to === 1 && S.name === "explain" && yes) yes.focus({ preventScroll: true }); }
  }
};

/* ───────── the explainer's text, in the language of the page ───────── */
const fill = (mode) => {
  const k = KEYS[mode]; texts = { name: I.t(k.name), desc: I.t(k.desc) };
  chipEls.forEach((c, i) => { c.textContent = I.t(k.t[i]); });
  hEl.textContent = texts.name; dEl.textContent = texts.desc; hEl.__k = dEl.__k = null; hEl.setAttribute("aria-label", texts.name);
};
/* the frame at its final place and size (its natural layout); the content is then kept at that size while the frame grows, so nothing reflows */
const measure = () => {
  setMorph(false);
  R1 = rectOf(frame); RC = rectOf(chatBox); RV = [0, 0, root.clientWidth, innerHeight];
  inn.style.setProperty("--w", Math.max(0, R1[2] - 2) + "px"); inn.style.setProperty("--h", Math.max(0, R1[3] - 2) + "px");
};
const setMorph = (on) => { if (morphOn === on) return; morphOn = on; frame.classList.toggle("is-morph", on); if (!on) frame.style.cssText = ""; };

/* ───────── the stages ───────── */
const pick = (mode, card) => {
  if (S.name !== "landing" || X > 0 || tw) return;
  chosen = card; S.mode = mode; cam0 = B.cam || 0;
  xp.dataset.mode = mode; fill(mode);
  R0 = rectOf(card); measure();
  setName("explain"); A = 0; aw = null;
  go(1, RATE.pick, settle);
};
let autoYes = false, bossWait = false;   /* round 19: ?mode=chat (from the mode menu) goes through the chat's own explainer and confirms it */
const settle = () => { measure(); setMorph(false); askTo(1, 450, 350); if (autoYes) { autoYes = false; setTimeout(yesPressed, 700); } };       /* the presentation is over: a beat, and then the question */
const back = () => {
  if (S.name !== "explain" || !(X > 0)) return;
  askTo(0, 200); go(0, RATE.back, leave);
};
const yesPressed = () => {
  if (S.name !== "explain" || X < 1 || tw) return;
  yes.classList.add("is-go"); const w = $("span[data-i18n]", yes); if (w) NK.scramble(w, { duration: 460 });
  askTo(0, 240); setName("commit");
  /* round 31: chat mode is a boss: its entrance (boss.js) plays over the commit, and the chat begins when it is over */
  const boss = S.mode === "chat" && NK.boss; if (boss) { bossWait = true; NK.boss.play(() => { bossWait = false; if (S.name === "commit" && S.mode === "chat" && !tw) arrive(); }); }
  go(2, S.mode === "experience" ? RATE.enter : boss ? 700 : RATE.commit, arrive, boss ? 0 : 300);
};
const chatBack = () => { if (S.name !== "chat") return; if (NK.boss) NK.boss.leave(); setName("commit"); go(0, RATE.rewind, leave); };
/* back at the selector: everything as it was */
const leave = () => {
  X = 0; A = 0; tw = aw = null; S.T = S.C = S.A = 0; S.mode = null; S.talk = false; bossWait = false;
  B.camOv = null; B.warp = 0; B.restK = 0; B.fov = 0; B.flyDim = 0;
  setMorph(false); inn.style.opacity = ""; inn.style.transform = ""; inn.style.filter = ""; inn.__t = inn.__o = null; yes.classList.remove("is-go");
  setName("landing");
  if (chosen) { try { chosen.focus({ preventScroll: true }); } catch (e) {} }
  chosen = null;
};
/* the commit is over: where it leads */
const arrive = () => {
  const m = S.mode;
  if (m === "experience") {
    /* the flight has reached the selector of worlds: the plan changes, the scroll starts over, and the camera is exactly where the entry left it */
    setName("exp"); root.classList.remove("stage-lock");
    B.setPlan("hub"); if (FLAT) scrollTo({ top: 0, left: 0, behavior: "auto" }); else NK.goto(0, true);
    X = 0; A = 0; tw = aw = null; S.T = S.C = S.A = 0; S.mode = null; chosen = null;
    B.camOv = null; B.warp = 0; B.restK = 1; B.fov = 0;
    setMorph(false); inn.style.opacity = ""; inn.style.transform = ""; inn.style.filter = ""; inn.__t = inn.__o = null; yes.classList.remove("is-go");
    hideLanding();
  } else if (m === "simple") {
    try { sessionStorage.setItem("nk:arrive", "1"); } catch (e) {}
    location.href = "simple.html?lang=" + I.getLang();
  } else { if (bossWait) return; setName("chat"); X = 2; const q = (NK.touch ? null : $("#chat-q", chat)) || chatBox; if (q) q.focus({ preventScroll: true }); }   /* (round 31: on a touch screen the keyboard would cover the words: the dialogue itself takes the focus, the question box waits for a tap) */   /* into the question box */
};

/* ───────── the way back: the experience → the hero ─────────
   The same flight, backwards: the camera we were lent flies from where it was to the hero, the stars streak, what lies on the way fades out as the hero comes back.
   The landing's own plan is switched on first (the camera is ours, so nothing moves on screen), so at the end the scroll takes the camera over from exactly where we leave it. */
const hideLanding = () => { [sel, xp, chat].forEach((e) => vis(e, false)); put(sel, "0"); };
const forget = (...els) => els.forEach((e) => { e.__v = e.__o = e.__t = null; e.style.visibility = ""; e.style.opacity = ""; });   /* the stylesheet (or the next frame) decides again */
const cleanUrl = () => { try { const u = new URL(location.href); u.searchParams.delete("mode"); u.hash = ""; history.replaceState(null, "", u.pathname + u.search); } catch (e) {} };
const landed = () => {
  X = 0; A = 0; tw = aw = null; S.T = S.C = S.A = 0; S.mode = null; chosen = null;
  B.camOv = null; B.warp = 0; B.restK = 0; B.fov = 0; B.flyDim = 0;
  setMorph(false); inn.style.opacity = ""; inn.style.transform = ""; inn.style.filter = ""; inn.__t = inn.__o = null; yes.classList.remove("is-go");
  forget(sel, xp, chat);
  setName("landing");
  const m = $("#main"); if (m) { try { m.focus({ preventScroll: true }); } catch (e) {} }
};
const home = () => {
  if (S.name !== "exp" || tw) return;
  cleanUrl();
  hCam0 = FLAT ? 0 : B.cam || 0;
  if (!FLAT) B.camOv = hCam0;
  B.setPlan("land");
  if (FLAT) { scrollTo({ top: 0, left: 0, behavior: "auto" }); landed(); return; }   /* the flat page has no flight: it is the hero again */
  NK.goto(0, true);
  S.mode = null; chosen = null; X = 0;
  setName("home");
  go(1, Math.min(2700, Math.max(1300, 900 + hCam0 * 0.14)), landed);                  /* a longer way takes a little longer */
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
  if (S.name === "home") { renderHome(); return; }
  if (S.name === "exp") return;
  const T = clamp(X, 0, 1), C = clamp(X - 1, 0, 1), mode = S.mode, tt = reduced ? 0 : t, p = FLAT ? 1 : Sc.p;
  S.T = T; S.C = C; S.A = A;

  /* the selector: it comes in with the end of the scroll, and goes out as the chosen card opens */
  const landK = FLAT ? 1 : W(0.36, 0.5, p), idle = S.name === "landing" && X === 0 && !tw;   /* the box: it only wakes up; the cards do the showing */
  if (!FLAT) { vis(sel, landK > 0.01); put(sel, opx(landK)); }
  cls(sel, "is-live", idle && (FLAT || landK > 0.5)); if (sel.inert !== !idle) sel.inert = !idle;   /* (round 19: a card can be picked as soon as it shows, not only at the very end of the scroll) */
  const ci = cards.indexOf(chosen);
  cards.forEach((c, i) => {
    const k = FLAT ? 1 : W(0.4 + 0.05 * i, 0.8 + 0.05 * i, p); let o = k, x = 0, s = 0.97 + 0.03 * k;
    if (X > 0) { if (c === chosen) o = 1 - W(0, 0.1, T); else { const ex = W(0, 0.42, T); o = k * (1 - ex); x = (i < ci ? -1 : 1) * ex * 70; s *= 1 - 0.04 * ex; } }
    put(c, op(o), k >= 0.999 && X === 0 ? "" : "translate3d(" + x.toFixed(1) + "px," + ((1 - k) * 34).toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")");
    const pe = k > 0.4 ? "" : "none"; if (c.style.pointerEvents !== pe) c.style.pointerEvents = pe;
  });
  put(selH, op((FLAT ? 1 : W(0.42, 0.72, p)) * (1 - W(0, 0.3, T))));
  let shown = landK > 0.02; if (FLAT) { const r = sel.getBoundingClientRect(); shown = r.bottom > 0 && r.top < innerHeight; }
  if (shown && T < 0.5) {   /* the bodies take turns, so no frame pays for all three: one a frame on a fast screen or a slow phone, two at 60 Hz (each has its own limit, solids.js) */
    const n = tt === 0 ? plates.length : now - pNow < 12 || (NK.touch && Q1()) ? 1 : 2; for (let i = 0; i < n; i++) plates[pTurn = (pTurn + 1) % plates.length].draw(tt, form(pTurn, p)); }
  pNow = now;

  /* the camera and the stars: lent to the transition, given back at the selector */
  if (!FLAT) {
    if (X > 0) {
      const b1 = cam0 + B.PUSH; let cam = cam0 + B.PUSH * W(0, 0.85, T), warp = 0.6 * Math.sin(Math.PI * W(0, 0.9, T));
      if (C > 0) {
        if (mode === "experience") { const e = W(0.03, 1, C); cam = lerp(b1, B.HUB, e * e * e * (e * (e * 6 - 15) + 10)); warp = 0.9 * Math.sin(Math.PI * W(0, 1, C)); }
        else if (mode === "simple") { cam = b1 + 900 * W(0, 1, C); warp = W(0, 0.75, C); }
        else { cam = b1 + 160 * W(0, 1, C); warp = 0.35 * Math.sin(Math.PI * W(0, 1, C)); }
      }
      B.camOv = cam; B.warp = warp; B.fov = mode === "experience" && C > 0 ? 0.3 * Math.pow(Math.sin(Math.PI * W(0.02, 1, C)), 2) : 0;
    } else { B.camOv = null; B.warp = 0; B.fov = 0; }
    B.restK = mode === "experience" ? W(0.45, 0.95, C) : 0;   /* the worlds come in while the camera flies on, through space, to their selector */
  }

  /* the explainer */
  const open = X > 0 && !!mode; vis(xp, open);
  if (FLAT) xp.style.setProperty("--scrim", (0.88 * W(0, 0.4, T) * (1 - W(0.5, 0.9, C))).toFixed(3));
  if (open) {
    if (X !== 1) {
      setMorph(true);
      let r, fo = 1, ba = 0.88;
      if (C <= 0) { r = mixR(R0, R1, W(0.03, 0.6, T)); fo = W(0, 0.05, T); }
      else if (mode === "chat") { r = NK.boss ? R1 : mixR(R1, RC, W(0.08, 0.7, C)); fo = NK.boss ? 1 - W(0, 0.35, C) : 1 - W(0.62, 0.9, C); }   /* (round 31: under the boss the card just goes out) */
      else { r = mixR(R1, RV, W(0.06, 0.62, C)); fo = mode === "experience" ? 1 - W(0.55, 0.88, C) : 1; ba = mode === "experience" ? 0.88 * (1 - W(0.2, 0.7, C)) : 0.88; }
      frame.style.cssText = "left:" + r[0].toFixed(1) + "px;top:" + r[1].toFixed(1) + "px;width:" + r[2].toFixed(1) + "px;height:" + r[3].toFixed(1) + "px;opacity:" + fo.toFixed(3) + ";--ba:" + ba.toFixed(3);
    } else setMorph(false);
    /* no panel: the words come from depth (sharp as they arrive) and, once confirmed, fly past the camera */
    { const kin = W(0.04, 0.62, T), kout = W(0, 0.5, C), z = C > 0 ? 520 * kout * kout : -300 * (1 - kin), bl = C > 0 ? 6 * kout : 5 * (1 - kin);
      put(inn, op(1 - W(0.1, 0.42, C)), reduced || FLAT ? "" : Math.abs(z) < 0.5 ? "" : (morphOn ? "translate(-50%,-50%) " : "") + "perspective(900px) translate3d(0,0," + z.toFixed(1) + "px)");
      const f = reduced || FLAT || bl < 0.15 ? "" : "blur(" + bl.toFixed(2) + "px)"; if (inn.__f !== f) { inn.__f = f; inn.style.filter = f; } cls(inn, "is-moving", C > 0 && f !== ""); }
    const kt = W(0.5, 0.66, T); put(tagEl, op(kt), rise(kt));
    const ka = W(0.4, 0.55, T); put(artEl, op(ka));
    if (ka > 0) xpArt[KEYS[mode].kind].draw(tt, W(0.42, 0.8, T));
    put(hEl, op(W(0.55, 0.6, T))); scrubInto(hEl, texts.name, W(0.56, 0.82, T), now);
    put(dEl, op(W(0.6, 0.66, T))); scrubInto(dEl, texts.desc, W(0.62, 0.92, T), now);
    chipEls.forEach((c, i) => { const k = W(0.76 + 0.045 * i, 0.9 + 0.04 * i, T); put(c, op(k), rise(k, 6)); });
    vis(ask, A > 0.01); put(ask, op(A), rise(A, 10));
  }
  cls(xp, "is-live", X === 1 && !tw && A > 0.01 && S.name === "explain");

  /* the place of chat */
  vis(chat, mode === "chat" && C > 0.55); cls(chat, "is-live", S.name === "chat");
  { const k = mode === "chat" ? (NK.boss ? (S.name === "chat" || NK.stage.talk ? 1 : 0) : W(0.6, 0.9, C)) : 0; put(chatBox, opx(k), rise(k, 12)); }   /* (round 31: the dialogue comes in when the eye wakes) */

  /* the scan line that closes the landing on its way to simple mode */
  const v = mode === "simple" ? W(0.42, 0.96, C) : 0; vis(veil, v > 0.001);
  if (v > 0.001) { vCover.style.clipPath = "inset(0 0 " + ((1 - v) * 100).toFixed(2) + "% 0)"; vLine.style.top = (v * 100).toFixed(2) + "%"; }
};

/* ───────── start ───────── */
const init = () => {
  if (init.done) return; init.done = true;
  sel = $("#sel"); xp = $("#xp"); chat = $("#chat"); veil = $("#veil");
  if (!sel || !xp || !chat || !veil) return;
  selH = $(".sel__h", sel); cards = $$(".sel__card", sel); frame = $(".xp__frame", xp); inn = $(".xp__in", xp); ask = $(".xp__ask", xp); yes = $('[data-act="yes"]', xp);
  tagEl = $(".xp__tag", xp); artEl = $(".xp__art", xp); hEl = $(".xp__h", xp); dEl = $(".xp__d", xp); chipEls = $$("[data-xp]", xp); chatBox = $(".chatx__box", chat); vCover = $(".veil__cover", veil); vLine = $(".veil__line", veil);

  plates = $$(".sel__art canvas", sel).map((cv) => NK.art(cv, cv.dataset.kind));
  $$(".xp__art canvas", xp).forEach((cv) => { xpArt[cv.dataset.kind] = NK.art(cv, cv.dataset.kind); });
  cards.forEach((c, i) => {
    c.addEventListener("click", () => pick(c.dataset.mode, c));
    /* the body in the card leans towards the pointer and the red light comes up; from the keyboard, only the light */
    c.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = c.getBoundingClientRect(); plates[i].aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1, true); });
    c.addEventListener("pointerleave", () => plates[i].aim(0, 0, false));
    c.addEventListener("focus", () => { if (c.matches(":focus-visible")) plates[i].aim(0, 0, true); });
    c.addEventListener("blur", () => plates[i].aim(0, 0, false));
    c.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; const w = $(".sel__name", c); if (w) NK.scramble(w, { duration: 360 }); });
  });
  xp.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b) return; if (b.dataset.act === "yes") yesPressed(); else if (b.dataset.act === "back") back(); });
  chat.addEventListener("click", (e) => { if (e.target.closest('[data-act="chat-back"]')) chatBack(); });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (S.name === "explain") back(); else if (S.name === "chat") chatBack(); });
  I.onLang(() => { if (!S.mode) return; fill(S.mode); if (X === 1 && !tw) measure(); });
  NK.onResize(() => { if (S.mode && X === 1 && !tw) measure(); });
  /* coming back to the page from the browser's cache (the back button after simple mode): it is the landing again */
  addEventListener("pageshow", (e) => { if (e.persisted && S.name !== "exp" && S.name !== "landing") leave(); });
  if (S.name === "exp") hideLanding();   /* a deep link into the experience: no landing under it (the way back brings it in) */
  NK.onFrame((t) => { if (!NK.started) return; step(performance.now()); render(t, performance.now()); }, true);   /* before the flight: the camera it asks for is drawn in the same frame */
  ready = true;
  if ((location.search.match(/[?&]mode=(\w+)/) || [])[1] === "chat" && S.name === "landing") {
    autoYes = true; cleanUrl(); NK.goto(NK.scroll.max, true);
    setTimeout(() => { const c = cards.find((q) => q.dataset.mode === "chat"); if (c) pick("chat", c); }, 500);
  }
};

Object.assign(NK.stage, { plates: () => plates, init, pick, back, confirm: yesPressed, chatBack, home });
})();
