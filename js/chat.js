/* Chat mode: you talk to ???, the cornicello with an eye that hangs in the middle (horn.js): a theatrical demon who guards Enric's portfolio. It mocks you and
   threatens you, and always answers. The answers come from the site's own tools (tools.js), picked by the words of the question (Spanish, Catalan,
   English); rudeness, laughter, thanks and asking its name have their own replies and moods. If no words fit and the browser has on-device AI (the
   Prompt API, Spanish or English), that model answers in its voice from the tools' data, as JSON: its mood moves the eye, and the cards it asks for
   are made here, from the data, so no link is ever made up. What is typed is only ever shown as text.
   A question is swallowed (its letters fly into the pupil and stay written in the skin) and the answer comes out of the same pupil, letter by letter, to its place on
   the left. On the right, what it shows you (`view`): the screenshots, the numbers, the address. The questions offered are the ones you have not asked yet. */
(() => {
"use strict";
const I = window.NK_I18N, NK = window.NK, D = window.NK_DATA;
if (!I || !NK || !D || !NK.tool) return;
const t = (k, v) => I.t(k, v);
const $ = (s, r = document) => r.querySelector(s), clamp = NK.clamp;

/* ───────── which tool a question asks for ───────── */
const fold = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_@.+\s]/g, " ").replace(/\s+/g, " ").trim();
const W = (s) => s.split(" ");
const PROJ = { pkc: W("pkc protecsol karting kart carreras curses races"), chess: W("chess ajedrez escacs nk_chess nkchess"), uni: W("uni pau selectividad selectivitat universidad universitat university"), snap: W("snap snaproulette roulette ruleta"), nko: W("nko mascota mascotas mascotes pet pets tamagotchi") };
const INTENTS = [
  ["cv", W("cv curriculum curriculo resume")],
  ["contact", W("contact contacto contacte contactar contactarte contactarlo email mail correo correu linkedin github instagram hire contratar contratarte contractar escribir escribirte escriure escriuret write reach telefono phone")],
  ["avail", W("practicas practiques internship internships intern disponible available availability disponibilidad disponibilitat becario busca buscas buscando busques looking job jobs empleo freelance")],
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
      return { p: [t("chat.r.projects", { n: L.length, live: D.projects.filter((q) => q.live).length })], list: L.map((p) => p.name + " (" + p.status + "): " + p.summary), cards: L.map(projCard), view: "projects", mood: "amused" }; }
    case "project": { const p = NK.tool("get_project", { id: it.id });
      return { p: [t("boss.project", { name: p.name }), p.summary], list: p.stats.map((s) => s.value + " " + s.label).concat([p.stack.join(", ")]), cards: [projCard(p)], view: "project", id: it.id, mood: "calm" }; }
    case "skills": { const s = NK.tool("get_skills");
      return { p: [t("chat.r.skills")], list: s.worked.map((c) => c.category + ": " + c.items.join(", ")).concat([t("chat.r.exploring") + ": " + s.exploring.join(", ")]), cards: s.worked.map((c) => ({ label: c.category, meta: c.items.slice(0, 4).join(", ") })), view: "skills", mood: "amused" }; }
    case "contact": { const c = NK.tool("get_contact");
      return { p: [t("chat.r.contact")], cards: [a(c.email, "mailto:" + c.email), a("linkedin", c.linkedin), a("github", c.github), a("instagram", c.instagram), a(t("common.cv"), c.cv, true)], view: "contact", mood: "calm" }; }
    case "cv": { const c = NK.tool("get_contact"); return { p: [t("chat.r.cv")], cards: [a(t("common.cv"), c.cv, true)], view: "cv", mood: "amused" }; }
    case "avail": { const p = NK.tool("get_profile"), c = NK.tool("get_contact");
      return { p: [t("chat.r.avail", { what: p.availability })], cards: [a(c.email, "mailto:" + c.email), a(t("common.cv"), c.cv, true)], view: "avail", mood: "calm" }; }
    case "langs": { const p = NK.tool("get_profile"); return { p: [t("chat.r.langs")], list: p.languages, cards: p.languages.map((l) => ({ label: l })), view: "langs", mood: "calm" }; }
    case "about": { const p = NK.tool("get_profile"); return { p: [t("boss.about"), p.about], view: "about", mood: "amused" }; }
    case "hi": return { p: [t("boss.hello")], sug: true, mood: "amused" };
    default: return { p: [t("chat.r.none")], sug: true, mood: "angry" };
  }
};
const MOOD_MS = { calm: 0, amused: 2600, laugh: 2000, angry: 2600, rage: 4200, summon: 4200 };
let rude = 0;
const reply = (q) => {
  const sp = special(q), it = intent(q);
  if (sp === "rude") { rude++; const r = it ? Object.assign(answer(it), { it }) : { sug: true }; r.p = [t(rude > 1 ? "boss.rude2" : "boss.rude1")].concat(it ? r.p : []); r.mood = rude > 1 ? "summon" : "rage"; return r; }
  if (sp === "name") return { p: [t("boss.name")], mood: "angry" };
  if (sp === "laugh") return { p: [t("boss.laugh")], mood: "laugh" };
  if (sp === "thanks") return { p: [t("boss.thanks")], mood: "laugh" };
  return it ? Object.assign(answer(it), { it }) : null;
};

/* ───────── the topics: which ones you have asked about, and the questions offered next ───────── */
const TOPICS = ["projects"].concat(D.projects.map((p) => p.id), ["skills", "avail", "about", "contact", "cv"]);
const asked = new Set(); let lastTopic = "";
const topicOf = (it) => (!it ? null : it.kind === "project" ? it.id : it.kind === "langs" ? "about" : TOPICS.includes(it.kind) ? it.kind : null);
const isProj = (s) => D.projects.some((p) => p.id === s);
const LABEL = { projects: "chat.s1", skills: "chat.s2", contact: "chat.s3", cv: "chat.s4", avail: "chat.s5", about: "chat.s6" };
const labelOf = (s) => (isProj(s) ? t("chat.about", { name: D.projects.find((p) => p.id === s).name }) : t(LABEL[s]));
const itOf = (s) => (isProj(s) ? { kind: "project", id: s } : { kind: s });
/* up to four: after the projects, the projects themselves; then what is left; and when all is asked, the ones worth reading again */
const choices = () => {
  const left = TOPICS.filter((s) => !asked.has(s)), projs = left.filter(isProj), rest = left.filter((s) => !isProj(s));
  const order = lastTopic === "projects" || isProj(lastTopic) ? projs.concat(rest) : asked.has("projects") || !rest.length ? rest.concat(projs) : rest;
  return order.concat(["contact", "cv", "projects", "skills"].filter((s) => asked.has(s) && s !== lastTopic)).slice(0, 4);
};

/* ───────── on-device AI (Prompt API), only for what the words did not match: ??? in its voice, from nothing but the tools' data ───────── */
const SHOW = ["project:pkc", "project:chess", "project:uni", "project:snap", "project:nko", "projects", "skills", "contact", "cv"];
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

/* ───────── the proof of an answer: made of the site's data, never of what was typed ───────── */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const linkOf = (x, cls) => { const k = el("a", cls, x.label); k.href = x.href; if (x.dl) k.setAttribute("download", ""); else if (!/^mailto:/.test(x.href)) { k.target = "_blank"; k.rel = "noopener"; } return k; };
const rows = (cls, L) => { const d = el("dl", "chatx__rows " + cls); L.forEach(([k, v, c]) => { const r = el("div", c); r.appendChild(el("dt", "", k)); const dd = el("dd"); if (v instanceof Node) dd.appendChild(v); else dd.textContent = v; r.appendChild(dd); d.appendChild(r); }); return d; };
const links = (L) => { const p = el("p", "chatx__links"); L.forEach((x) => p.appendChild(linkOf(x, "btn"))); return p; };
const mail = () => {
  const p = el("p", "chatx__mail"), c = NK.tool("get_contact"), b = el("button", "btn", t("common.copy")); b.type = "button"; p.appendChild(linkOf(a(c.email, "mailto:" + c.email))); p.appendChild(b);
  b.addEventListener("click", async () => { let ok = true; try { await navigator.clipboard.writeText(c.email); } catch (e) { ok = false; } b.textContent = t(ok ? "common.copied" : "common.copyFail"); setTimeout(() => { b.textContent = t("common.copy"); }, 1600); });
  return p;
};
const VIEW = {
  projects: () => { const ul = el("ul", "chatx__pj"); NK.tool("list_projects").forEach((p) => {
    const li = el("li"), b = el("button"), im = el("img"), tx = el("span"), st = el("small", "", p.type); b.type = "button"; b.dataset.s = p.id;
    if (D.projects.find((q) => q.id === p.id).shots) { im.src = window.NK_SHOTS.src(p.id, 1, true); im.alt = ""; im.width = 720; im.height = 450; b.appendChild(im); }
    tx.appendChild(el("b", "", p.name)); tx.appendChild(st); b.appendChild(tx); b.appendChild(el("i", D.projects.find((q) => q.id === p.id).live ? "is-live" : "", p.status)); li.appendChild(b); ul.appendChild(li); }); return [ul]; },
  project: (r) => { const p = NK.tool("get_project", { id: r.id }), d = D.projects.find((q) => q.id === r.id), out = [];
    if (d.shots) { const f = el("div", "chatx__shots"); for (let n = 1; n <= d.shots; n++) f.insertAdjacentHTML("beforeend", window.NK_SHOTS.picture(d, n)); I.applyDom(f); out.push(f); }
    out.push(rows("chatx__rows--n", p.stats.map((s) => [s.label, s.value])));
    const foot = el("div", "chatx__foot"); foot.appendChild(el("p", "chatx__stack", p.stack.join(" / ")));
    if (p.site) foot.appendChild(links([a(p.site.replace(/^https:\/\//, ""), p.site)].concat(p.repo ? [a(t("proj.code"), p.repo)] : []))); else if (p.repo) foot.appendChild(links([a(t("proj.code"), p.repo)])); else foot.appendChild(el("p", "chatx__stack", p.access));
    if (d.case) { const c = foot.querySelector(".chatx__links") || foot; c.insertAdjacentHTML("afterbegin", window.NK_CASE.button(d)); I.applyDom(c); }
    out.push(foot); return out; },
  skills: () => { const s = NK.tool("get_skills"); return [rows("", s.worked.map((c) => [c.category, c.items.join(", ")]).concat([[t("skills.exploring"), s.exploring.join(", "), "is-x"]]))]; },
  contact: () => { const c = NK.tool("get_contact"); return [mail(), links([a("linkedin", c.linkedin), a("github", c.github), a("instagram", c.instagram), a(t("common.cv"), c.cv, true)])]; },
  cv: () => { const c = NK.tool("get_contact"); return [rows("", [[t("simple.k.study"), t("simple.v.study")], [t("simple.k.seek"), t("about.seek")], [t("simple.k.langs"), t("simple.v.langs")]]), links([a(t("common.cv"), c.cv, true)])]; },
  avail: () => { const c = NK.tool("get_contact"); return [rows("", [[t("simple.k.base"), t("common.location")], [t("simple.k.study"), t("simple.v.study")], [t("simple.k.seek"), t("about.seek")]]), mail(), links([a(t("common.cv"), c.cv, true)])]; },
  about: () => [rows("", ["f1", "f2", "f3"].map((k) => [t("about.me." + k + ".label"), t("about.me." + k)]).concat([[t("simple.k.study"), t("simple.v.study")]]))],
  langs: () => [rows("", [[t("simple.k.langs"), t("simple.v.langs")]])]
};

/* ───────── the dialogue: the log (history), the subtitles (typed in, the whole line read out at once), the proof ───────── */
let box, log, form, input, sug, typeEl, restEl, sayEl, youEl, evEl, moreEl, scrolls = [], busy = false, typing = 0, greeted = false, last = null;
const say = (who, r) => {
  const li = el("li", "chatx__m chatx__m--" + who); li.appendChild(el("span", "chatx__who", t(who === "me" ? "chat.me" : "chat.you")));
  const body = el("div", "chatx__t");
  if (typeof r === "string") body.appendChild(el("p", "", r));
  else {
    (r.p || []).forEach((s) => body.appendChild(el("p", "", s)));
    if (r.list && r.list.length) { const ul = el("ul"); r.list.forEach((s) => ul.appendChild(el("li", "", s))); body.appendChild(ul); }
    const L = (r.cards || []).filter((c) => c.href);
    if (L.length) { const p = el("p", "chatx__ln"); L.forEach((x) => p.appendChild(linkOf(x))); body.appendChild(p); }
    if (r.note) body.appendChild(el("p", "chatx__note", r.note));
  }
  li.appendChild(body); log.appendChild(li); log.scrollTop = log.scrollHeight;
};
/* where each letter of the line goes on the page (px, its middle) and its size: the whole line is laid out from the start, still invisible */
const places = (text) => {
  const node = restEl.firstChild, size = parseFloat(getComputedStyle(restEl).fontSize) || 24, r = document.createRange(), out = []; if (!node) return out;
  for (let i = 0; i < text.length; i++) { if (text[i] === " ") { out.push(null); continue; } r.setStart(node, i); r.setEnd(node, i + 1); const b = r.getBoundingClientRect(); out.push([b.left + b.width / 2, b.top + b.height / 2, size]); }
  return out;
};
const typeOut = (text, still) => {
  cancelAnimationFrame(typing); const put = (n) => { typeEl.textContent = text.slice(0, n); restEl.textContent = text.slice(n); }, H = NK.horn;
  box.classList.toggle("is-long", text.length > 110); put(0);
  if (NK.reduced || still) return put(text.length);
  const cps = Math.max(52, text.length / 2.4), wait = H && H.speak(text, places(text), cps) ? H.FLY : 0, t0 = performance.now(); let was = 0;   /* (each letter is uncovered when the one that flies gets there) */
  const f = () => { const n = clamp(Math.floor(((performance.now() - t0) / 1000 - wait) * cps) + 1, 0, text.length); if (n !== was) put(n);
    if (NK.sfx && n - was >= 2 && /\S/.test(text[n - 1])) NK.sfx.play("blip");   /* (its words blip, when the sound is on) */
    was = n; if (n < text.length) typing = requestAnimationFrame(f); };
  typing = requestAnimationFrame(f);
};
const over = () => scrolls.forEach((e) => e.classList.toggle("is-over", e.scrollHeight - e.scrollTop - e.clientHeight > 8));   /* (more below: its edge fades) */
const history = (on) => { box.classList.toggle("is-hist", on); $('[data-act="chat-history"]', box).setAttribute("aria-expanded", on ? "true" : "false"); if (on) log.scrollTop = log.scrollHeight; };
/* what it is thinking of, seen in its pupil: the first screenshot of the project */
let showing = 0;
const think = (r) => {
  const H = NK.horn, id = r.view === "project" ? r.id : null, my = ++showing; if (!H) return; const d = id && D.projects.find((q) => q.id === id); if (!d || !d.shots) return H.show(null);
  const im = new Image(); im.onload = () => { if (my === showing) H.show(im); }; im.src = window.NK_SHOTS.src(id, 1, true);
};
/* `again`: the same answer in another language: nothing flies, and nothing is asked or logged twice */
const show = (r, again) => {
  last = r; const s = topicOf(r.it), H = NK.horn;
  if (s && !again) { asked.add(s); lastTopic = s; }
  if (!again) { say("me", r); history(false); }
  drawSug(); moreEl.textContent = evEl.textContent = ""; r.p.slice(1).forEach((x) => moreEl.appendChild(el("p", "chatx__b", x)));
  if (r.view) VIEW[r.view](r).forEach((e) => evEl.appendChild(e));
  else { const L = (r.cards || []).filter((c) => c.href); if (L.length) evEl.appendChild(links(L)); }
  if (r.note) moreEl.appendChild(el("p", "chatx__note", r.note));
  box.classList.remove("is-eaten"); box.classList.toggle("has-ev", !!evEl.firstChild); if (!again) { box.classList.remove("is-in"); void box.offsetWidth; box.classList.add("is-in"); }
  if (H) H.small(!!evEl.firstChild); scrolls.forEach((e) => { e.scrollTop = 0; }); typeOut(r.p[0] || "", again); sayEl.textContent = r.p.join(" "); over();
  if (H && !again) { H.mood(r.mood || "calm", MOOD_MS[r.mood] || 0); think(r); if (evEl.firstChild && !NK.tall) { const b = evEl.getBoundingClientRect(); setTimeout(() => { if (last === r) H.lookAt(b.left + b.width * 0.4, b.top + b.height * 0.4, 1.3); }, 900); } }   /* (a glance at what it shows you) */
};
const drawSug = () => {
  const had = sug.contains(document.activeElement); sug.textContent = "";
  choices().forEach((s) => { const b = el("button", "", labelOf(s)); b.type = "button"; b.dataset.s = s; sug.appendChild(b); });
  if (had && sug.firstChild) sug.firstChild.focus({ preventScroll: true });   /* (the question you took is gone: the keyboard stays with them) */
};
/* the question goes in through the eye: what was on the page goes out meanwhile. from: the box its letters leave */
const ask = async (q, from) => {
  busy = true; say("you", q); cancelAnimationFrame(typing); box.classList.add("is-eaten"); form.classList.add("is-busy"); showing++;
  if (NK.horn) await NK.horn.swallow(q, from);
  youEl.textContent = q;
};
const done = () => { busy = false; form.classList.remove("is-busy"); };
const askQ = async (q, from) => {
  q = String(q || "").trim().slice(0, 300); if (!q || busy) return;
  await ask(q, from || input.getBoundingClientRect());
  show(reply(q) || (await aiAnswer(q)) || answer({ kind: "none" })); done();
};
const pick = async (s, from) => { if (busy) return; const it = itOf(s); await ask(labelOf(s), from); show(Object.assign(answer(it), { it })); done(); };
const hello = (key) => ({ p: [t(key), t("chat.how")], mood: "amused", hello: key });
const greet = () => {
  if (NK.stage) NK.stage.talk = true;
  let seen = greeted; try { seen = seen || sessionStorage.getItem("nk:horn") === "1"; } catch (e) {}
  lastTopic = ""; youEl.textContent = ""; done(); show(hello(seen ? "boss.hi2" : "chat.hi")); greeted = true; rude = 0;
};
/* a phone's keyboard covers the page without making it smaller: while you type, the dialogue takes the part that is left in sight (chat.css, .is-kbd) */
const keyboard = (root) => {
  const V = window.visualViewport; if (!V || !NK.touch) return;
  const fit = () => {
    const on = document.activeElement === input && V.scale < 1.05 && V.height < NK.VH - 120;
    root.classList.toggle("is-kbd", on); document.documentElement.classList.toggle("kbd", on);
    root.style.top = on ? V.offsetTop + "px" : ""; root.style.height = on ? V.height + "px" : ""; over();
  };
  V.addEventListener("resize", fit); V.addEventListener("scroll", fit); input.addEventListener("focus", fit); input.addEventListener("blur", fit);
};
const init = () => {
  box = $("#chat .chatx__box"); if (!box) return; const root = $("#chat");
  const at = (k) => $("[data-chat-" + k + "]", root);
  log = at("log"); form = at("form"); sug = at("sug"); typeEl = at("type"); restEl = at("rest"); sayEl = at("say"); youEl = at("you"); evEl = at("ev"); moreEl = at("more"); scrolls = [at("talk"), at("now"), evEl];
  if (![log, form, sug, typeEl, restEl, sayEl, youEl, evEl, moreEl, ...scrolls].every(Boolean)) return;
  input = form.elements.q; drawSug();
  if (NK.horn) NK.horn.onWake(greet); else greet();
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value; if (busy || !q.trim()) return; const from = input.getBoundingClientRect(); input.value = ""; if (root.classList.contains("is-kbd")) input.blur(); askQ(q, from); });
  keyboard(root);
  root.addEventListener("click", (e) => { const b = e.target.closest("button[data-s]"); if (b) pick(b.dataset.s, b.getBoundingClientRect()); });
  scrolls.forEach((e) => { e.addEventListener("scroll", over, { passive: true }); if (window.ResizeObserver) new ResizeObserver(over).observe(e); });
  evEl.addEventListener("load", over, true);
  /* the arrows move between the questions (round and round), and up or down from the empty box goes to them; it looks at the one you are on */
  const chips = () => [...sug.querySelectorAll("button")];
  sug.addEventListener("keydown", (e) => { const L = chips(), i = L.indexOf(document.activeElement); if (i < 0) return;
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!step) return;
    e.preventDefault(); L[(i + step + L.length) % L.length].focus(); });
  input.addEventListener("keydown", (e) => { if (input.value || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; const L = chips();
    if (L.length && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); L[e.key === "ArrowUp" ? L.length - 1 : 0].focus(); } });
  const lookAt = (b) => { const H = NK.horn; if (!H) return; if (!b) return H.lookAt(null); const r = b.getBoundingClientRect(); H.lookAt(r.left + r.width / 2, r.top + r.height / 2); };
  sug.addEventListener("pointerover", (e) => { const b = e.target.closest("button"); if (b) lookAt(b); });
  sug.addEventListener("pointerleave", () => lookAt(null));
  sug.addEventListener("focusin", (e) => { const b = e.target.closest("button"); if (b) lookAt(b); });
  sug.addEventListener("focusout", (e) => { if (!sug.contains(e.relatedTarget)) lookAt(null); });
  /* the eye reads what you type while you type it (not just because the box has the focus), and looks up again a moment after */
  let idle = 0; const stopT = () => { clearTimeout(idle); if (NK.horn) NK.horn.typing(false); };
  input.addEventListener("input", () => { if (!NK.horn) return; NK.horn.typing(true); clearTimeout(idle); idle = setTimeout(stopT, 1400); });
  input.addEventListener("blur", stopT); form.addEventListener("submit", stopT);
  $('[data-act="chat-history"]', box).addEventListener("click", () => history(!box.classList.contains("is-hist")));
  I.onLang(() => { drawSug(); if (last && (last.it || last.hello)) show(last.it ? Object.assign(answer(last.it), { it: last.it }) : hello(last.hello), true); });
  NK.chat = { ask: askQ, pick, intent, special, state: () => ({ asked: [...asked], choices: choices(), busy }), focus: () => input && input.focus({ preventScroll: true }) };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
