/* Chat mode: a question box in the landing's chat place. The answers come from the site's own tools (tools.js), picked by the words of the
   question (Spanish, Catalan, English). If none fits and the browser has on-device AI (the Prompt API), that model may answer, given only
   the tools' data; otherwise the chat says what it can answer and offers questions to try. What is typed is only ever shown as text. */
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

/* ───────── the answers: paragraphs, a list and links, all made of data ───────── */
const a = (label, href, dl) => ({ label, href, dl: !!dl });
const answer = (it) => {
  switch (it.kind) {
    case "projects": { const L = NK.tool("list_projects");
      return { p: [t("chat.r.projects", { n: L.length, live: D.projects.filter((q) => q.live).length })], list: L.map((p) => p.name + " (" + p.status + "): " + p.summary), links: L.filter((p) => p.site || p.repo).map((p) => a(p.name + (p.site ? "" : " · " + t("proj.code")), p.site || p.repo)) }; }
    case "project": { const p = NK.tool("get_project", { id: it.id });
      return { p: [p.name + " (" + p.status + ", " + p.type + "). " + p.summary], list: p.stats.map((s) => s.value + " " + s.label).concat([p.stack.join(", ")]), links: [p.site && a(t("paddock.cta"), p.site), p.repo && a(t("proj.code"), p.repo)].filter(Boolean), note: p.access }; }
    case "skills": { const s = NK.tool("get_skills");
      return { p: [t("chat.r.skills")], list: s.worked.map((c) => c.category + ": " + c.items.join(", ")).concat([t("chat.r.exploring") + ": " + s.exploring.join(", ")]) }; }
    case "contact": { const c = NK.tool("get_contact");
      return { p: [t("chat.r.contact")], links: [a(c.email, "mailto:" + c.email), a("linkedin", c.linkedin), a("github", c.github), a("instagram", c.instagram), a(t("common.cv"), c.cv, true)] }; }
    case "cv": { const c = NK.tool("get_contact"); return { p: [t("chat.r.cv")], links: [a(t("common.cv"), c.cv, true)] }; }
    case "avail": { const p = NK.tool("get_profile"), c = NK.tool("get_contact");
      return { p: [t("chat.r.avail", { what: p.availability })], links: [a(c.email, "mailto:" + c.email), a(t("common.cv"), c.cv, true)] }; }
    case "langs": { const p = NK.tool("get_profile"); return { p: [t("chat.r.langs")], list: p.languages }; }
    case "about": { const p = NK.tool("get_profile"); return { p: [p.about, p.role + " · " + p.place + " · " + p.availability] }; }
    case "hi": return { p: [t("chat.hi")], sug: true };
    default: return { p: [t("chat.r.none")], sug: true };
  }
};

/* ───────── on-device AI (Prompt API), only for what the words did not match; given nothing but the tools' data ───────── */
let lm = null;
const aiAnswer = async (q) => {
  const LM = window.LanguageModel; if (!LM || typeof LM.create !== "function") return null;
  try {
    const l = I.getLang();
    if (!lm) {
      if (typeof LM.availability === "function" && (await LM.availability()) !== "available") return null;
      const facts = JSON.stringify({ profile: NK.tool("get_profile", { lang: "en" }), projects: NK.tool("list_projects", { lang: "en" }), skills: NK.tool("get_skills"), contact: NK.tool("get_contact") });
      lm = await LM.create({ initialPrompts: [{ role: "system", content: "You answer visitors' questions about Enric Masella (NK), a developer, on his portfolio. Answer in " + ({ es: "Spanish", ca: "Catalan", en: "English" }[l]) + ", in at most three short sentences, in the first person as Enric, using ONLY these facts: " + facts + ". If the facts do not answer the question, say you can only talk about the projects, the stack, the CV and how to get in touch. Never invent experience, dates or numbers." }] });
    }
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
    const txt = await lm.prompt(String(q).slice(0, 300), { signal: ctl.signal }); clearTimeout(to);
    return txt && txt.trim() ? { p: [txt.trim()], note: t("chat.ai") } : null;
  } catch (e) { lm = null; return null; }
};

/* ───────── the box ───────── */
let log, form, input, sug, busy = false;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const scrollDown = () => { log.scrollTop = log.scrollHeight; };
const say = (who, r) => {
  const li = el("li", "chatx__m chatx__m--" + who); li.appendChild(el("span", "chatx__who", t(who === "me" ? "chat.me" : "chat.you")));
  const body = el("div", "chatx__t");
  if (typeof r === "string") body.appendChild(el("p", "", r));
  else {
    (r.p || []).forEach((s) => body.appendChild(el("p", "", s)));
    if (r.list && r.list.length) { const ul = el("ul"); r.list.forEach((s) => ul.appendChild(el("li", "", s))); body.appendChild(ul); }
    if (r.links && r.links.length) { const p = el("p", "chatx__links"); r.links.forEach((x) => { const k = el("a", "", x.label); k.href = x.href; if (x.dl) k.setAttribute("download", ""); else if (!/^mailto:/.test(x.href)) { k.target = "_blank"; k.rel = "noopener"; } p.appendChild(k); }); body.appendChild(p); }
    if (r.note) body.appendChild(el("p", "chatx__note", r.note));
  }
  li.appendChild(body); log.appendChild(li); scrollDown();
};
const SUG = ["chat.s1", "chat.s2", "chat.s3", "chat.s4"];
const drawSug = () => { sug.textContent = ""; SUG.forEach((k) => { const b = el("button", "chip", t(k)); b.type = "button"; b.dataset.q = k; sug.appendChild(b); }); };
const askQ = async (q) => {
  q = String(q || "").trim().slice(0, 300); if (!q || busy) return;
  busy = true; say("you", q);
  const it = intent(q); let r = it ? answer(it) : null;
  if (!r) { form.classList.add("is-busy"); r = (await aiAnswer(q)) || answer({ kind: "none" }); form.classList.remove("is-busy"); }
  say("me", r); busy = false;
};
const init = () => {
  const box = $("#chat"); if (!box) return;
  log = $("[data-chat-log]", box); form = $("[data-chat-form]", box); sug = $("[data-chat-sug]", box); if (!log || !form || !sug) return;
  input = form.elements.q;
  say("me", { p: [t("chat.hi")] }); drawSug();
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value; input.value = ""; askQ(q); });
  sug.addEventListener("click", (e) => { const b = e.target.closest("button[data-q]"); if (b) askQ(t(b.dataset.q)); });
  I.onLang(() => drawSug());
  NK.chat = { ask: askQ, intent, focus: () => input && input.focus({ preventScroll: true }) };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
