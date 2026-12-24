/* round 28 (NK: "más intuitivo y asombroso"): a terminal. "/" (or the >_ button in the top bar) drops a command line from the top that knows the site:
   help, the worlds, the projects, cv, email, links, lang, home, simple, clear, exit. Tab completes, ↑ ↓ walk the commands you typed, Escape closes.
   Its copy is in translations.js (term.*, BORRADOR). Command words are English, with the Spanish and Catalan ones understood too. */
(() => {
  const NK = window.NK, I = NK.I, B = NK.B, D = NK.DATA, $ = NK.$, esc = NK.esc, root = document.documentElement;
  const WORLDS = { about: "about", work: "work", skills: "skills", contact: "hello", worlds: "hub",
    sobre: "about", "sobre-mi": "about", "quisoc": "about", "qui-soc": "about", trabajo: "work", treball: "work", proyectos: "work", projectes: "work", projects: "work",
    habilidades: "skills", habilitats: "skills", contacto: "hello", contacte: "hello", hello: "hello", mundos: "hub", mons: "hub", ls: "hub" };
  const NAME = { about: "nav.about", work: "nav.work", skills: "nav.skills", hello: "nav.contact", hub: "sys.head" };
  const CMDS = ["help", "about", "work", "skills", "contact", "worlds", "secrets", "open", "cv", "email", "github", "linkedin", "instagram", "lang", "sound", "home", "simple", "clear", "exit"];
  const ALIAS = { secretos: "secrets", secrets: "secrets", ayuda: "help", ajuda: "help", "?": "help", abrir: "open", obrir: "open", mail: "email", correo: "email", correu: "email", idioma: "lang", sonido: "sound", so: "sound", inicio: "home", inici: "home", cls: "clear", quit: "exit", salir: "exit", sortir: "exit", close: "exit" };

  const host = document.createElement("div");
  host.innerHTML = '<div class="term" id="term" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="term-t">' +
    '<div class="term__bar"><span class="term__t" id="term-t"><b aria-hidden="true">&gt;_</b> <span data-i18n="term.title">terminal</span></span><button type="button" class="term__n" data-term-n></button><button type="button" class="term__x" data-term-x data-i18n-attr="aria-label:term.h.exit" aria-label="close"><span aria-hidden="true">esc ×</span></button></div>' +
    '<div class="term__out" id="term-out" aria-live="polite"></div>' +
    '<form class="term__line" autocomplete="off"><label class="term__ps" for="term-in"><span>nk@portfolio</span>:~$</label><input id="term-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" data-i18n-attr="aria-label:term.prompt" aria-label="command"></form></div>';
  const el = host.firstChild; document.body.appendChild(el);
  const out = $("#term-out", el), inp = $("#term-in", el), form = $("form", el);
  /* the >_ button, first in the top bar's right side: on every screen, the landing included */
  const hr = $(".hud-r");
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "hud-term"; btn.setAttribute("data-i18n-attr", "aria-label:term.open;title:term.open"); btn.innerHTML = '<span aria-hidden="true">&gt;_</span>';
  if (hr) hr.insertBefore(btn, hr.firstChild);
  I.applyDom(el); I.applyDom(btn.parentNode || btn);

  let opener = null, hist = [], hi = -1;
  const isOpen = () => root.classList.contains("term-on");
  const line = (html, cls) => { const p = document.createElement("p"); p.className = "term__l" + (cls ? " " + cls : ""); p.innerHTML = html; out.appendChild(p); out.scrollTop = out.scrollHeight; return p; };
  const say = (text, cls) => { const p = line(esc(text), cls); if (!NK.reduced && NK.decode && NK.decode.play) { NK.decode.play(p, text, { duration: 300 }); setTimeout(() => { if (p.parentNode && !p.nextElementSibling || p.nextElementSibling === out.lastElementChild) out.scrollTop = out.scrollHeight; }, 360); } return p; };   /* (each answer decodes in, like the site's titles) */
  const open = ({ read = false } = {}) => {   /* read: opened to read something (js/secrets.js), so on a touch screen the keyboard does not come up over it */
    if (isOpen()) return; opener = document.activeElement; root.classList.add("term-on"); NK.secrets.hush();
    if (!out.childElementCount) say(I.t("term.hello"), "is-dim");
    setTimeout(() => { try { (read && NK.touch ? el : inp).focus({ preventScroll: true }); } catch (e) {} }, 30);
  };
  const close = () => {
    if (!isOpen()) return; root.classList.remove("term-on"); inp.blur();
    const o = opener && opener.isConnected && opener !== document.body && !el.contains(opener) ? opener : null; opener = null;
    if (o) { try { o.focus({ preventScroll: true }); } catch (e) {} } else if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  };
  /* the hidden commands (js/eggs.js) come in through add: a word, or a RegExp, and what it does; false lets the command go on as any other */
  const EXTRA = [];
  NK.term = { open, close, isOpen, say, line, add: (w, fn) => EXTRA.push([w, fn]), run: (cmd, quiet) => run(cmd, quiet) };

  const projOf = (q) => { q = (q || "").toLowerCase(); return D.projects.findIndex((p) => p.id === q || p.name.toLowerCase() === q || p.name.toLowerCase().replace(/[^a-z0-9]/g, "").startsWith(q.replace(/[^a-z0-9]/g, "")) && q.length > 1); };
  const plist = () => D.projects.map((p) => p.id).join(", ");
  const toWorld = (key, proj) => {
    const S = NK.stage;
    if (S.name !== "exp") {   /* from the landing: the experience opens straight in that world */
      if (S.into && S.into(key)) { close(); if (proj >= 0) NK.nav.want(proj); return; }   /* (the landing comes apart and builds that world, js/stage.js) */
      const h = { hub: "system", about: "about", work: "work", skills: "skills", hello: "contact" }[key] + (proj >= 0 ? "/" + D.projects[proj].id : "");
      location.assign("index.html?lang=" + I.getLang() + "#" + h); return;
    }
    close();
    if (proj >= 0) { if (NK.nav && NK.nav.openProject) NK.nav.openProject(proj); return; }
    B.travel(key);
  };
  const run = (raw, quiet) => {
    const cmd = raw.trim(); if (!cmd) return;
    if (!quiet) { line('<span class="term__ps">&gt;</span> ' + esc(cmd), "is-cmd"); hist.push(cmd); if (hist.length > 30) hist.shift(); hi = -1; }
    const [w0, ...args] = cmd.toLowerCase().split(/\s+/), w = ALIAS[w0] || w0;
    for (const [k, fn] of EXTRA) if ((typeof k === "string" ? k === w0 : k.test(w0)) && fn(args, w0) !== false) return;
    if (WORLDS[w]) { say(I.t("term.flying", { where: I.t(NAME[WORLDS[w]]).toLowerCase() })); setTimeout(() => toWorld(WORLDS[w], -1), 280); return; }
    switch (w) {
      case "help": {
        say(I.t("term.help"), "is-dim");
        const rows = [["about · work · skills · contact · worlds", I.t("term.h.worlds")], ["open <" + (I.getLang() === "en" ? "project" : "id") + ">", I.t("term.h.open", { list: plist() })], ["secrets", I.t("sec.help", { n: NK.secrets.n, total: NK.secrets.total })], ["cv", I.t("term.h.cv")], ["email", I.t("term.h.email")], ["github · linkedin · instagram", I.t("term.h.links")], ["lang <ca|es|en>", I.t("term.h.lang")], ["sound", I.t("term.h.sound")], ["home", I.t("term.h.home")], ["simple", I.t("term.h.simple")], ["clear", I.t("term.h.clear")], ["exit", I.t("term.h.exit")]];
        rows.forEach(([c, d]) => line('<span class="term__c">' + esc(c) + '</span><span class="term__d">' + esc(d) + "</span>", "is-row"));
        return;
      }
      case "open": { const k = projOf(args.join(" ")); if (k < 0) { say(I.t("term.noproj", { name: args.join(" ") || "?", list: plist() }), "is-err"); return; } say(I.t("term.opening", { what: D.projects[k].name })); setTimeout(() => toWorld("work", k), 280); return; }
      case "secrets": {
        const S = NK.secrets, top = line(esc(I.t("sec.head", { n: S.n, total: S.total })), "is-dim");
        S.list().forEach((s) => line('<span class="term__c">' + (s.got ? '<b class="term__hot">[x]</b> ' + esc(I.t("sec.n." + s.id)) : "[ ] ???") + '</span><span class="term__d">' + esc(I.t("sec.h." + s.id)) + "</span>", "is-row"));
        if (S.all) line(esc(I.t("sec.all"))); out.scrollTop += top.getBoundingClientRect().top - out.getBoundingClientRect().top - 8; return;   /* (on a phone the list is longer than the window: it is read from its start) */
      }
      case "cv": say(I.t("term.opening", { what: "CV" })); window.open(D.cv, "_blank", "noopener"); return;
      case "email": {
        const e = D.email, done = () => say(I.t("term.copied", { email: e })), fail = () => say(I.t("term.nocopy", { email: e }));
        try { navigator.clipboard.writeText(e).then(done, fail); } catch (x) { fail(); } return;
      }
      case "github": case "linkedin": case "instagram": say(I.t("term.opening", { what: w })); window.open(D[w], "_blank", "noopener"); return;
      case "lang": { const l = (args[0] || "").slice(0, 2); if (I.LANGS.includes(l)) { I.setLang(l); say(I.t("term.lang", { lang: I.LANG_NAMES[l] })); } else say(I.t("term.h.lang"), "is-err"); return; }
      case "sound": NK.sfx.toggle(); say(I.t("snd.btn") + ": " + (NK.sfx.on ? "on" : "off")); return;
      case "home": close(); if (NK.stage.name === "exp" && NK.stage.home) NK.stage.home(); return;
      case "simple": close(); if (NK.stage.open("simple")) return; location.href = "simple.html?lang=" + I.getLang(); return;
      case "clear": out.textContent = ""; return;
      case "exit": close(); return;
      default: say(I.t("term.unknown", { cmd: w0 }), "is-err");
    }
  };
  const words = () => CMDS.concat(Object.keys(WORLDS).filter((k) => k.length > 2), D.projects.map((p) => "open " + p.id));
  form.addEventListener("submit", (e) => { e.preventDefault(); const v = inp.value; inp.value = ""; run(v); });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === "Tab") { e.preventDefault(); const v = inp.value.toLowerCase(); if (!v) return; const m = words().filter((x) => x.startsWith(v)); if (m.length === 1) inp.value = m[0]; else if (m.length > 1) { let p = m[0]; for (const x of m) while (!x.startsWith(p)) p = p.slice(0, -1); if (p.length > v.length) inp.value = p; else line(esc(m.slice(0, 12).join("   ")), "is-dim"); } return; }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); if (!hist.length) return; hi = e.key === "ArrowUp" ? (hi < 0 ? hist.length - 1 : Math.max(0, hi - 1)) : hi < 0 ? -1 : hi + 1; if (hi >= hist.length) hi = -1; inp.value = hi < 0 ? "" : hist[hi]; return; }
    e.stopPropagation();   /* (typing here never steers the page: arrows, space, keys of the carousel) */
  });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } if (e.key === "Tab" && e.target !== inp) { e.preventDefault(); inp.focus(); } });
  $("[data-term-x]", el).addEventListener("click", close);
  /* the count, in the bar: it opens the list */
  const cnt = $("[data-term-n]", el), count = () => { const S = NK.secrets; cnt.textContent = I.t("sec.count", { n: S.n, total: S.total }); el.classList.toggle("is-root", S.all); $(".term__ps span", form).textContent = (S.all ? "root" : "nk") + "@portfolio"; };
  cnt.addEventListener("click", () => { run("secrets"); if (!NK.touch) inp.focus({ preventScroll: true }); });
  NK.secrets.on((id) => { count(); if (!id || !isOpen()) return; line(esc(NK.secrets.line(id)), "is-found"); if (NK.secrets.all) say(I.t("sec.all")); const r = cnt.getBoundingClientRect(); NK.secrets.spark(r.left + r.width / 2, r.top + r.height / 2); });
  I.onLang(count);
  btn.addEventListener("click", () => (isOpen() ? close() : open()));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || isOpen()) return;
    const t = e.target; if (t && (t.closest && t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"))) return;
    e.preventDefault(); open();
  });
  document.addEventListener("pointerdown", (e) => { if (isOpen() && !el.contains(e.target) && !btn.contains(e.target)) close(); }, true);
})();
