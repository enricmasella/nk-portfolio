/* Chat mode (round 31): you talk to ???, the eye in the cornicello (boss.js, eye.js): a theatrical demon who guards Enric's portfolio. It mocks you and
   threatens you, and always answers. The answers come from the site's own tools (tools.js), picked by the words of the question (Spanish, Catalan,
   English); rudeness, laughter, thanks and asking its name have their own replies and moods. If no words fit and the browser has on-device AI (the
   Prompt API, Spanish or English), that model answers in its voice from the tools' data, as JSON: its mood moves the eye, and the cards it asks for
   are made here, from the data, so no link is ever made up. What is typed is only ever shown as text. */
(() => {
"use strict";
const I = window.NK_I18N, NK = window.NK, D = window.NK_DATA;
if (!I || !NK || !D || !NK.tool) return;
const t = (k, v) => I.t(k, v);
const $ = (s, r = document) => r.querySelector(s);

/* ───────── which tool a question asks for ───────── */
const fold = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_@.+\s]/g, " ").replace(/\s+/g, " ").trim();
const W = (s) => s.split(" ");
const PROJ = { pkc: W("pkc protecsol karting kart carreras curses races"), chess: W("chess ajedrez escacs nk_chess nkchess"), uni: W("uni pau selectividad selectivitat universidad universitat university"), snap: W("snap snaproulette roulette ruleta") };
const INTENTS = [
  ["cv", W("cv curriculum curriculo resume")],
  ["contact", W("contact contacto contacte contactar contactarte contactarlo email mail correo correu linkedin github instagram hire contratar contratarte contractar escribir escribirte escriure escriuret write reach telefono phone")],
  ["avail", W("practicas practiques internship internships intern disponible available availability disponibilidad disponibilitat becario")],
  ["skills", W("stack skill skills habilidad habilidades habilitats tecnologia tecnologias tecnologies technology technologies tech sabes saps know php react typescript javascript docker programming programacion programacio frameworks framework lenguajes llenguatges herramientas eines tools")],
  ["langs", W("idioma idiomas idiomes languages language ingles english angles catalan castellano espanol spanish hablas parles speak")],
  ["projects", W("proyecto proyectos projecte projectes project projects work trabajo trabajos feina treball treballs hecho fet built build portfolio portafolio hiciste")],
  ["about", W("quien qui who eres ets yourself presentate presentat enric nk about sobre background estudias estudies study")],
  ["hi", W("hola hi hello hey buenas bones ei")]
];
const intent = (q) => {
  const f = fold(q), tok = new Set(f.split(" "));
  for (const id in PROJ) if (PROJ[id].some((w) => tok.has(w)) || (id === "chess" && /nk chess/.test(f))) return { kind: "project", id };
  for (const [k, words] of INTENTS) if (words.some((w) => tok.has(w))) return { kind: k === "langs" && /programac|programming|llenguatges de|lenguajes de/.test(f) ? "skills" : k };
  return null;
};

/* ───────── what else a message can be: rude, a laugh, thanks, its name ───────── */
const RUDE = new Set(W("tonto tonta idiota inutil imbecil gilipollas mierda puta joder cabron estupido estupida basura subnormal capullo pringado payaso feo fea merda collons burro ruc estupid fava idiot stupid dumb useless shit fuck fucking trash moron sucks loser ugly clown"));
const special = (q) => {
  const f = fold(q), tok = f.split(" ");
  if (tok.some((w) => RUDE.has(w)) || /hijo de puta|fill de puta|que te jodan|shut up|callate|calla ja/.test(f)) return "rude";
  if (/(^|\s)(como|com) (te llamas|et dius)|tu nombre|el teu nom|your name|who are you|what are you|quien eres|qui ets|que eres|que ets/.test(f)) return "name";
  if (/(^|\s)(j[aeij]){2,}|(^|\s)(ha){2,}|(^|\s)(he){2,}|\blol\b|\bxd+\b|\blmao\b/.test(f)) return "laugh";
  if (/\b(gracias|gracies|thanks|thank you|thx|merci)\b/.test(f)) return "thanks";
  return null;
};

/* ───────── the answers: what ??? says, what it shows (cards made of data), its mood ───────── */
const a = (label, href, dl, meta) => ({ label, href, dl: !!dl, meta: meta || "" });
const projCard = (p) => (p.site || p.repo ? a(p.name, p.site || p.repo, false, p.status) : { label: p.name, meta: p.status });
const answer = (it) => {
  switch (it.kind) {
    case "projects": { const L = NK.tool("list_projects");
      return { p: [t("chat.r.projects", { n: L.length, live: D.projects.filter((q) => q.live).length })], list: L.map((p) => p.name + " (" + p.status + "): " + p.summary), cards: L.map(projCard), mood: "amused" }; }
    case "project": { const p = NK.tool("get_project", { id: it.id });
      return { p: [t("boss.project", { name: p.name }), p.summary], list: p.stats.map((s) => s.value + " " + s.label).concat([p.stack.join(", ")]), cards: [projCard(p)], mood: "calm" }; }
    case "skills": { const s = NK.tool("get_skills");
      return { p: [t("chat.r.skills")], list: s.worked.map((c) => c.category + ": " + c.items.join(", ")).concat([t("chat.r.exploring") + ": " + s.exploring.join(", ")]), cards: s.worked.map((c) => ({ label: c.category, meta: c.items.slice(0, 4).join(", ") })), mood: "amused" }; }
    case "contact": { const c = NK.tool("get_contact");
      return { p: [t("chat.r.contact")], cards: [a(c.email, "mailto:" + c.email), a("linkedin", c.linkedin), a("github", c.github), a("instagram", c.instagram), a(t("common.cv"), c.cv, true)], mood: "calm" }; }
    case "cv": { const c = NK.tool("get_contact"); return { p: [t("chat.r.cv")], cards: [a(t("common.cv"), c.cv, true)], mood: "amused" }; }
    case "avail": { const p = NK.tool("get_profile"), c = NK.tool("get_contact");
      return { p: [t("chat.r.avail", { what: p.availability })], cards: [a(c.email, "mailto:" + c.email), a(t("common.cv"), c.cv, true)], mood: "calm" }; }
    case "langs": { const p = NK.tool("get_profile"); return { p: [t("chat.r.langs")], list: p.languages, cards: p.languages.map((l) => ({ label: l })), mood: "calm" }; }
    case "about": { const p = NK.tool("get_profile"); return { p: [t("boss.about"), p.about], mood: "amused" }; }
    case "hi": return { p: [t("boss.hello")], sug: true, mood: "amused" };
    default: return { p: [t("chat.r.none")], sug: true, mood: "angry" };
  }
};
const MOOD_MS = { calm: 0, amused: 2600, laugh: 2000, angry: 2600, rage: 4200, summon: 4200 };
let rude = 0;
const reply = (q) => {
  const sp = special(q), it = intent(q);
  if (sp === "rude") { rude++; const r = it ? answer(it) : { sug: true }; r.p = [t(rude > 1 ? "boss.rude2" : "boss.rude1")].concat(it ? r.p : []); r.mood = rude > 1 ? "summon" : "rage"; return r; }
  if (sp === "name") return { p: [t("boss.name")], mood: "angry" };
  if (sp === "laugh") return { p: [t("boss.laugh")], mood: "laugh" };
  if (sp === "thanks") return { p: [t("boss.thanks")], mood: "laugh" };
  return it ? answer(it) : null;
};

/* ───────── on-device AI (Prompt API), only for what the words did not match: ??? in its voice, from nothing but the tools' data ───────── */
const SHOW = ["project:pkc", "project:chess", "project:uni", "project:snap", "projects", "skills", "contact", "cv"];
const SCHEMA = { type: "object", properties: { mood: { type: "string", enum: ["calm", "amused", "laugh", "angry", "rage", "summon"] }, say: { type: "string", maxLength: 320 }, show: { type: "array", maxItems: 3, items: { type: "string", enum: SHOW } } }, required: ["mood", "say", "show"] };
const cardsFor = (ids) => {
  const out = [];
  (Array.isArray(ids) ? ids : []).forEach((id) => {
    if (typeof id !== "string") return; const m = id.match(/^project:(\w+)$/);
    if (m) { if (D.projects.some((p) => p.id === m[1])) out.push(projCard(NK.tool("get_project", { id: m[1] }))); return; }
    if (id === "projects") NK.tool("list_projects").forEach((p) => out.push(projCard(p)));
    else if (id === "cv" || id === "contact" || id === "skills") (answer({ kind: id }).cards || []).forEach((c) => out.push(c));
  });
  const seen = new Set(); return out.filter((c) => { const k = c.label + "|" + (c.href || ""); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);
};
let lm = null, lmLang = null;
const aiAnswer = async (q) => {
  const LM = window.LanguageModel, l = I.getLang(); if (!LM || typeof LM.create !== "function" || (l !== "es" && l !== "en")) return null;   /* (the model does not speak Catalan) */
  try {
    if (!lm || lmLang !== l) {
      const io = { expectedInputs: [{ type: "text", languages: ["en", l] }], expectedOutputs: [{ type: "text", languages: [l] }] };
      if (typeof LM.availability === "function" && (await LM.availability(io)) !== "available") return null;   /* (never starts a model download from here) */
      const facts = JSON.stringify({ profile: NK.tool("get_profile", { lang: l }), projects: NK.tool("list_projects", { lang: l }), skills: NK.tool("get_skills", { lang: l }), contact: NK.tool("get_contact") });
      const sys = "You are ???, a theatrical demon who guards the portfolio of Enric Masella (NK), a developer from Girona. You never tell your name: you are ???. " +
        "You speak of Enric in the third person, as 'the human' or as Enric, and you defend him. You mock the visitor, call them mortal, and threaten them in a dark, theatrical way, " +
        "but you never use slurs or swear words, and you always answer the question truthfully from the facts below and nothing else. If the facts do not answer it, say so in character and " +
        "tell them to ask about his projects, his stack, his CV or how to reach him. Answer in " + ({ es: "Spanish", en: "English" }[l]) + ", in at most two short sentences, as JSON: " +
        "mood (calm, amused, laugh, angry, rage or summon; rage or summon only when the visitor is rude), say (your words), show (up to three of: " + SHOW.join(", ") + ", the cards that back your words; none if none fit). Facts: " + facts;
      lm = await LM.create(Object.assign({ initialPrompts: [{ role: "system", content: sys }] }, io)); lmLang = l;
    }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
    const txt = await lm.prompt(String(q).slice(0, 300), { signal: ctl.signal, responseConstraint: SCHEMA }); clearTimeout(to);
    const o = JSON.parse(txt); if (!o || typeof o.say !== "string" || !o.say.trim()) return null;
    return { p: [o.say.trim().slice(0, 400)], mood: SCHEMA.properties.mood.enum.includes(o.mood) ? o.mood : "calm", cards: cardsFor(o.show), note: t("boss.ai") };
  } catch (e) { lm = null; return null; }
};

/* ───────── the dialogue: the log (history), the subtitles (typed in, the whole line read out at once), the cards ───────── */
let box, log, form, input, sug, typeEl, sayEl, cardsEl, busy = false, typing = 0, greeted = false;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const linkOf = (x, cls) => { const k = el("a", cls, x.label); k.href = x.href; if (x.dl) k.setAttribute("download", ""); else if (!/^mailto:/.test(x.href)) { k.target = "_blank"; k.rel = "noopener"; } return k; };
const say = (who, r) => {
  const li = el("li", "chatx__m chatx__m--" + who); li.appendChild(el("span", "chatx__who", t(who === "me" ? "chat.me" : "chat.you")));
  const body = el("div", "chatx__t");
  if (typeof r === "string") body.appendChild(el("p", "", r));
  else {
    (r.p || []).forEach((s) => body.appendChild(el("p", "", s)));
    if (r.list && r.list.length) { const ul = el("ul"); r.list.forEach((s) => ul.appendChild(el("li", "", s))); body.appendChild(ul); }
    const links = (r.cards || []).filter((c) => c.href);
    if (links.length) { const p = el("p", "chatx__links"); links.forEach((x) => p.appendChild(linkOf(x))); body.appendChild(p); }
    if (r.note) body.appendChild(el("p", "chatx__note", r.note));
  }
  li.appendChild(body); log.appendChild(li); log.scrollTop = log.scrollHeight;
};
const typeOut = (text) => {
  cancelAnimationFrame(typing); sayEl.textContent = text; typeEl.textContent = ""; const bub = typeEl.closest(".chatx__bubble"); if (bub) bub.classList.remove("is-done");
  const done = () => { if (bub && text !== "...") bub.classList.add("is-done"); };   /* (the ▼ of a finished line) */
  if (NK.reduced) { typeEl.textContent = text; done(); return; }
  const t0 = performance.now(), cps = 44;
  let last = 0;
  const f = () => { const n = Math.min(text.length, Math.floor(((performance.now() - t0) / 1000) * cps) + 1); typeEl.textContent = text.slice(0, n);
    if (NK.sfx && n - last >= 2 && text !== "...") { last = n; if (/\S/.test(text[n - 1])) NK.sfx.play("blip"); }   /* (round 34: its words blip, when the sound is on) */
    if (n < text.length) typing = requestAnimationFrame(f); else done(); };
  typing = requestAnimationFrame(f);
};
const show = (r) => {
  say("me", r);
  typeOut((r.p || []).join(" "));
  cardsEl.textContent = "";
  (r.cards || []).forEach((c) => { const e = c.href ? linkOf(c, "chatx__card") : el("span", "chatx__card", c.label); if (c.meta) { e.appendChild(document.createTextNode(" ")); e.appendChild(el("small", "", c.meta)); } cardsEl.appendChild(e); });
  const B = NK.boss; if (B && r.mood) { B.eye.mood(r.mood, MOOD_MS[r.mood] || 0); if (r.mood === "summon") B.flare(); }
};
const SUG = ["chat.s1", "chat.s2", "chat.s3", "chat.s4"];
const drawSug = () => { sug.textContent = ""; SUG.forEach((k) => { const b = el("button", "chip", t(k)); b.type = "button"; b.dataset.q = k; sug.appendChild(b); }); };
const askQ = async (q) => {
  q = String(q || "").trim().slice(0, 300); if (!q || busy) return;
  busy = true; say("you", q);
  let r = reply(q);
  if (!r) { form.classList.add("is-busy"); typeOut("..."); r = (await aiAnswer(q)) || answer({ kind: "none" }); form.classList.remove("is-busy"); }
  show(r); busy = false;
};
const greet = () => {
  if (NK.stage) NK.stage.talk = true;
  let seen = greeted; try { seen = seen || sessionStorage.getItem("nk:boss") === "1"; } catch (e) {}
  show({ p: [t(seen ? "boss.hi2" : "chat.hi")], mood: "amused" }); greeted = true; rude = 0;
};
const init = () => {
  box = $("#chat"); if (!box) return;
  log = $("[data-chat-log]", box); form = $("[data-chat-form]", box); sug = $("[data-chat-sug]", box); typeEl = $("[data-chat-type]", box); sayEl = $("[data-chat-say]", box); cardsEl = $("[data-chat-cards]", box);
  if (!log || !form || !sug || !typeEl || !sayEl || !cardsEl) return;
  input = form.elements.q; drawSug();
  if (NK.boss) NK.boss.onWake(greet); else greet();
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value; input.value = ""; askQ(q); });
  sug.addEventListener("click", (e) => { const b = e.target.closest("button[data-q]"); if (b) askQ(t(b.dataset.q)); });
  /* round 34: the choices are an RPG menu: arrows move between them (round and round), up from an empty question line goes to the last;
     the eye looks at the one you point at or are on */
  const chips = () => [...sug.querySelectorAll("button[data-q]")];
  sug.addEventListener("keydown", (e) => { const L = chips(), i = L.indexOf(document.activeElement); if (i < 0) return;
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!step) return;
    e.preventDefault(); L[(i + step + L.length) % L.length].focus(); });
  input.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" && !input.value) { const L = chips(); if (L.length && L[0].offsetParent) { e.preventDefault(); L[L.length - 1].focus(); } } });
  const lookAt = (b) => { const B = NK.boss; if (!B || !B.lookAt) return; if (!b) return B.lookAt(null); const r = b.getBoundingClientRect(); B.lookAt(r.left + r.width / 2, r.top + r.height / 2); B.eye.twitch(); };
  sug.addEventListener("pointerover", (e) => { const b = e.target.closest("button[data-q]"); if (b) lookAt(b); });
  sug.addEventListener("pointerleave", () => lookAt(null));
  sug.addEventListener("focusin", (e) => { const b = e.target.closest("button[data-q]"); if (b) lookAt(b); });
  sug.addEventListener("focusout", (e) => { if (!sug.contains(e.relatedTarget)) lookAt(null); });
  /* the eye reads what you type while you type it (not just because the box has the focus), and looks up again a moment after */
  let idle = 0; const stopT = () => { clearTimeout(idle); if (NK.boss) NK.boss.typing(false); };
  input.addEventListener("input", () => { if (!NK.boss) return; NK.boss.typing(true); NK.boss.eye.twitch(); clearTimeout(idle); idle = setTimeout(stopT, 1400); });
  input.addEventListener("blur", stopT); form.addEventListener("submit", stopT);
  box.addEventListener("click", (e) => { const b = e.target.closest('[data-act="chat-history"]'); if (!b) return; const on = !$(".chatx__box", box).classList.contains("is-hist"); $(".chatx__box", box).classList.toggle("is-hist", on); b.setAttribute("aria-expanded", on ? "true" : "false"); if (on) log.scrollTop = log.scrollHeight; });
  I.onLang(() => drawSug());
  NK.chat = { ask: askQ, intent, special, focus: () => input && input.focus({ preventScroll: true }) };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
