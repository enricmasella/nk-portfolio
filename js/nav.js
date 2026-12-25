/* round 28 (NK: "para que sea más intuitivo"): the browser's back (and a phone's back gesture) walks back the way you came.
   Each place has its address: #system (the worlds), #about, #work, #work/<project>, #skills, #contact; the landing has none of its own. Chat has #chat.
   Going somewhere new adds a step to the history; going back to where you just came from (the × of a project, the way back to the worlds) is the
   browser's own back, so the history stays the path you walked. Scrolling from one project to the next follows in the address without adding steps. */
(() => {
  const NK = window.NK, B = NK.B, D = NK.DATA;
  const HASH = { hub: "system", about: "about", work: "work", skills: "skills", hello: "contact", chat: "chat" }, WORLD = { system: "hub", about: "about", work: "work", project: "work", skills: "skills", contact: "hello", chat: "chat" };
  const projIx = (id) => D.projects.findIndex((p) => p.id === id);
  /* where you are now ("" = the landing; null = between two places: a stage transition, nothing to write yet) */
  const place = () => {
    const S = NK.stage; if (!S) return null;
    if (S.name === "landing") return ""; if (S.name === "chat") return "chat";
    if (S.name !== "exp") return null;
    const w = B.fly ? B.fly.next || B.fly.key : B.at; if (!w || !HASH[w]) return null;
    if (w === "work" && !B.fly && B.ringCur >= 0 && D.projects[B.ringCur]) return "work/" + D.projects[B.ringCur].id;
    return HASH[w];
  };
  const parse = (h) => { h = decodeURIComponent((h || "").replace(/^#/, "")).toLowerCase(); const [a, b] = h.split("/"); const w = WORLD[a]; if (!w) return ""; if (w === "work" && b && projIx(b) >= 0) return "work/" + b; return HASH[w]; };
  const url = (p) => location.pathname + location.search + (p ? "#" + p : "");
  NK.nav = { place, parse };

  let cur = null, popTo = null, popT = 0, ignore = 0, wantProj = -1;
  const st = (p, prev) => ({ nk: 1, p, prev });
  const write = (p) => {
    const s = history.state, prev = s && s.nk ? s.prev : undefined, same = (a, b) => a === b || (a || "").split("/")[0] === "work" && (b || "").split("/")[0] === "work" && a.includes("/") && b.includes("/");
    try {
      if (prev !== undefined && prev !== null && p === prev) { ignore++; history.back(); return; }   /* back where you came from: the browser's own back */
      if (cur !== null && same(cur, p)) { history.replaceState(st(p, prev), "", url(p)); return; }   /* one project to the next: the address follows */
      history.pushState(st(p, cur), "", url(p));
    } catch (e) {}
  };
  const go = (to) => {   /* make the place named by the address the place you are in */
    const S = NK.stage; popTo = to; popT = performance.now();
    if (to === "chat") { if (S.name !== "chat" && !S.open("chat")) popTo = null; return; }
    if (S.name === "chat") { const [q, pr] = to.split("/"); wantProj = pr ? projIx(pr) : -1; S.chatBack(WORLD[q]); return; }
    if (to === "") { if ((S.name === "exp" || S.name === "home") && S.home) S.home(); else popTo = null; return; }
    if (S.name !== "exp") { const [q, pr] = to.split("/"); if (S.into && S.into(WORLD[q])) { wantProj = pr ? projIx(pr) : -1; return; }   /* (forward into the worlds from the landing: the way you came back, the other way round) */
      popTo = null; try { history.replaceState(st("", null), "", url("")); } catch (e) {} return; }
    const [w, id] = to.split("/"), key = WORLD[w];
    if (key === "work" && B.at === "work" && !B.fly) { B.glideTo(B.workY(id ? projIx(id) : -1)); return; }
    if (id) wantProj = projIx(id);
    B.travel(key);
  };
  NK.nav.at = () => cur;   /* (the step of the history you are on: the landing writes its own sections only on its own step) */
  NK.nav.want = (k) => { wantProj = k; };
  /* a project, from anywhere in the worlds (the terminal's open): flies to work first if you are elsewhere; each place is a step, as if you had gone there yourself */
  NK.nav.openProject = (k) => { if (k < 0 || NK.stage.name !== "exp") return; if (B.at === "work" && !B.fly) NK.goto(B.workY(k), true); else { wantProj = k; B.travel("work"); } };
  addEventListener("popstate", () => {
    if (ignore) { ignore--; cur = place(); return; }
    go(parse(location.hash));
  });
  NK.boot(() => {
    try { history.scrollRestoration = "manual"; } catch (e) {}   /* (the site places its own camera: a step back must not put back the scroll the browser saved for it, which undid the × of a project) */
    const first = parse(location.hash); if (first.includes("/")) wantProj = projIx(first.split("/")[1]);
    if (NK.FLAT && wantProj >= 0) B.ringCur = wantProj;   /* (the flat page has no ring to say which project is open: the address keeps the one it came with) */
    cur = place(); try { history.replaceState(st(cur === null ? first : cur, null), "", url(cur === null ? first : cur)); } catch (e) {}
    NK.onFrame(() => {
      /* a project asked for (by the address, or by back into one): opened once you are in work */
      if (wantProj >= 0 && (NK.FLAT || B.at === "work") && !B.fly && NK.stage.name === "exp") { const k = wantProj; wantProj = -1; NK.goto(B.workY(k), !popTo); }
      const p = place(); if (p === null || p === cur) return;
      if (popTo !== null) {   /* on the way to where back (or forward) asked: nothing new goes in the history */
        if (p === popTo || performance.now() - popT > 8000) { popTo = null; try { history.replaceState(st(p, history.state && history.state.prev), "", url(p)); } catch (e) {} }
        if (p === null || popTo === null || p.split("/")[0] === popTo.split("/")[0]) { cur = p; return; }
        cur = popTo; popTo = null; if (p === cur) return;   /* (another button on the way: you go there from where back had taken you) */
      }
      write(p); cur = p;
    });
  });
})();
