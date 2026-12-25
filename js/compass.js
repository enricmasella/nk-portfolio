/* round 28 (NK: "para que sea más intuitivo"): orientation inside the worlds.
   The compass: on the right edge of the worlds you walk through (about, work), one mark per stop of the camera, the one you are at lit, a thin line of how far you
   have come; a mark takes you to its stop (in work, a stop is a project). The way on: at the end of every world a button to the next one
   (about → work → skills → contact → back to the worlds), on the right, opposite the way back to the worlds. */
(() => {
  const NK = window.NK, I = NK.I, B = NK.B, D = NK.DATA, $ = NK.$, esc = NK.esc, root = document.documentElement;
  if (NK.FLAT) return;
  const NEXT = { about: "work", work: "skills", skills: "hello", hello: "hub" }, NAME = { about: "nav.about", work: "nav.work", skills: "nav.skills", hello: "nav.contact", hub: "sys.head" };
  const nav = document.createElement("nav"); nav.className = "compass"; nav.setAttribute("data-i18n-attr", "aria-label:compass.label");
  nav.innerHTML = '<span class="compass__rail" aria-hidden="true"><i class="compass__run"></i></span><ol class="compass__stops"></ol><span class="compass__n" aria-hidden="true"></span>';
  const next = document.createElement("button"); next.type = "button"; next.className = "nextw";
  next.innerHTML = '<span data-nx></span><span aria-hidden="true">&gt;</span>';
  document.body.append(nav, next);
  const list = $(".compass__stops", nav), run = $(".compass__run", nav), num = $(".compass__n", nav), nxt = $("[data-nx]", next);
  I.applyDom(nav);

  /* the stops of a world's plan: the stretches where the camera holds still, the middle of each (the first one: its start) */
  const stopsOf = B.stops = (w) => {
    const P = B.PLANS && B.PLANS[w], S = NK.scroll; if (!P || !S) return [];
    const out = []; P.legs.forEach((l, i) => { if (l[0] === l[1]) out.push(Math.min(S.max, out.length ? S.vh * (P.cum[i] + Math.min(l[2] / 2, 0.225)) : 0)); });
    return out;
  };
  const ABOUT = ["about.me.label", "about.job.label", "about.go.band", "about.go.duel"];
  const labelOf = (w, k) => (w === "work" ? (k === 0 ? I.t("nav.work") : D.projects[k - 1] ? D.projects[k - 1].name : "") : I.t(ABOUT[k]));
  let said = "", built = "", ys = [], cur = -1, on = false, non = false;
  const build = (w) => {
    ys = stopsOf(w); const n = ys.length;
    list.innerHTML = ys.map((_, k) => '<li><button type="button" data-stop="' + k + '" aria-label="' + esc(labelOf(w, k)) + '"><i aria-hidden="true"></i></button></li>').join("");
    built = w + "|" + I.getLang() + "|" + n + "|" + Math.round(NK.scroll.vh); cur = -1;
  };
  list.addEventListener("click", (e) => {
    const b = e.target.closest("[data-stop]"); if (!b) return; const k = +b.dataset.stop;
    if (B.at === "work" && B.workY) { if (k === 0 && B.workGo) B.workGo(-1); else if (B.workGo && B.ringCur !== k - 1) B.workGo(k - 1); return; }
    B.glideTo(ys[k]);
  });
  next.addEventListener("click", () => { const w = NEXT[B.at]; if (w) B.travel(w); });
  const vis = (e, v) => { e.classList.toggle("is-on", v); e.toggleAttribute("inert", !v); };
  vis(nav, false); vis(next, false);
  I.onLang(() => { built = ""; });

  /* round 29 (NK: "en work los textos y el anillo ... hacen cosas raras en móvil"): on a touch screen a swipe that comes to rest between two stops carries on to the stop it was
     heading for (the next one in the swipe's direction), so you are never left between two layers, both half there */
  /* (it watches the scroll itself, not the touch events: a scroll that moved and has come to rest, with no finger on the glass, is a swipe that ended) */
  let lastY = scrollY, still = 0, from = null, finger = false;
  addEventListener("touchstart", () => { finger = true; }, { passive: true });
  for (const ev of ["touchend", "touchcancel"]) addEventListener(ev, () => { finger = false; still = 0; }, { passive: true });
  NK.onFrame((t, dt) => {
    if (!NK.touch) return;
    const y = scrollY; if (Math.abs(y - lastY) > 0.5) { if (from === null) from = lastY; lastY = y; still = 0; return; }
    if (from === null || finger || (still += dt || 0.016) < 0.14) return;
    const y0 = from; from = null;
    const w = NK.stage && NK.stage.name === "exp" && !B.fly ? B.at : null; if (w !== "about" && w !== "work") return;
    const st = stopsOf(w), P = B.PLANS[w], vh = NK.scroll.vh; if (st.length < 2 || st.some((q) => Math.abs(q - y) <= 6)) return;
    if (P.legs.some((l, i) => l[0] === l[1] && y >= P.cum[i] * vh - 2 && y <= (P.cum[i] + l[2]) * vh + 2)) return;   /* (anywhere the camera holds still is a place to rest: only a swipe left in a stretch where it moves carries on) */
    const to = y > y0 ? st.find((q) => q > y) : [...st].reverse().find((q) => q < y);
    if (to !== undefined) B.glideTo(to);
  });
  NK.onFrame(() => {
    const S = NK.scroll; if (!S) return;
    const exp = NK.stage && NK.stage.name === "exp", w = exp && !B.fly ? B.at : null;
    /* the compass: in a world with more than one stop */
    const want = !!w && (w === "about" || (w === "work" && !NK.tall));   /* (on a phone, work has its own row of projects under the ring, and its layers reach the edge) */
    if (want) { const key = w + "|" + I.getLang() + "|" + stopsOf(w).length + "|" + Math.round(S.vh); if (key !== built) build(w); }
    const show = want && ys.length > 1; if (show !== on) { on = show; vis(nav, show); }
    if (show) {
      let k = 0; for (let i = 0; i < ys.length; i++) if (S.y >= ys[i] - S.vh * 0.3) k = i;
      if (w === "work") k = B.ringCur + 1;
      if (k !== cur) { cur = k; [...list.children].forEach((li, i) => { const b = li.firstChild; if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
        num.textContent = String(k + 1).padStart(2, "0") + " / " + String(ys.length).padStart(2, "0"); }
      run.style.transform = "scaleY(" + (S.max ? Math.min(1, S.y / S.max) : 0).toFixed(3) + ")";
    }
    /* the way on: at the end of the world (a world of one stop: from the start) */
    const P = w && B.PLANS[w], end = !!P && NEXT[w] && (P.sum < 1 || S.max < 2 || S.y >= S.max - Math.max(8, S.vh * 0.06));
    if (end) { const t = I.t("compass.next", { world: I.t(NAME[NEXT[w]]).toLowerCase() }); if (said !== t) { said = t; const c = t.indexOf(":"); nxt.innerHTML = c < 0 ? esc(t) : esc(t.slice(0, c)) + '<span class="nextw__w">' + esc(t.slice(c)) + "</span>"; next.setAttribute("aria-label", t); } }   /* (on a small phone on its side only its first word is seen) */
    if (!!end !== non) { non = !!end; vis(next, non); }
  });
})();
