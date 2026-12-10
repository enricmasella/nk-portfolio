/* The site's data as tools: the chat mode asks them its questions, and browsers with WebMCP offer them to AI agents.
   Read-only, no network: every answer comes from data.js and translations.js. Loaded by index.html (after core.js) and simple.html.
   WebMCP: document.modelContext.registerTool(tool, { signal }) (Chrome ≥ 150; navigator.modelContext before 152, kept as a fallback). */
(() => {
"use strict";
const I = window.NK_I18N, D = window.NK_DATA;
if (!I || !D) return;
const NK = (window.NK = window.NK || {});
const LANGS = ["en", "es", "ca"];
const pickLang = (l) => (LANGS.includes(l) ? l : I.getLang());
const tr = (l, k) => (I.dict[l] && I.dict[l][k]) ?? I.dict.en[k] ?? k;
const num = (l, n) => new Intl.NumberFormat(l === "es" ? "es-ES" : l === "ca" ? "ca-ES" : "en-GB").format(n);
const val = (l, v) => (typeof v === "number" ? num(l, v) : v && v.k ? tr(l, v.k) : v);
const abs = (u) => { try { return new URL(u, location.href).href; } catch (e) { return u; } };
const out = (o) => JSON.stringify(o);

const project = (l, p, full) => {
  const k = "proj." + p.id + ".";
  const o = { id: p.id, name: p.name, status: tr(l, p.live ? "hero.p1.live" : "hero.p1.dev"), type: tr(l, k + "type"), summary: tr(l, full ? k + "summary" : k + "blurb"), stack: p.stack.slice() };
  if (p.link) o.site = p.link[0];
  if (p.repo) o.repo = p.repo;
  if (!p.link && !p.repo) o.access = tr(l, "access.private");
  if (full) {
    o.stats = p.stats.map(([v, key]) => ({ label: tr(l, key), value: val(l, v) }));
    o.how = { title: tr(l, k + "strip"), steps: Array.from({ length: p.strip }, (_, i) => tr(l, k + "s" + (i + 1) + ".name")) };
  }
  return o;
};
const LANG_IN = { type: "string", enum: LANGS, description: "Language of the answer: en, es or ca. Defaults to the page's language." };
const RO = { readOnlyHint: true, untrustedContentHint: false };

const tools = [
  { name: "get_profile",
    description: "Who Enric Masella (NK) is: role, place, a short introduction, the languages he speaks and whether he is looking for an internship.",
    inputSchema: { type: "object", properties: { lang: LANG_IN } },
    execute: ({ lang } = {}) => { const l = pickLang(lang);
      return out({ name: D.name, alias: "NK", role: tr(l, "hero.rowRole"), place: "Girona, Catalonia", about: tr(l, "about.me.lead"), availability: tr(l, "hero.mail"),
        languages: [tr(l, "hero.lv.es"), tr(l, "hero.lv.ca"), tr(l, "hero.lv.en")], approach: [tr(l, "hero.rowAi"), tr(l, "hero.rowSlop")] }); } },
  { name: "list_projects",
    description: "Enric's projects, in the order he shows them: name, status (live or in development), type, a one-line summary, stack and links (site or code).",
    inputSchema: { type: "object", properties: { lang: LANG_IN } },
    execute: ({ lang } = {}) => { const l = pickLang(lang); return out(D.projects.map((p) => project(l, p, false))); } },
  { name: "get_project",
    description: "One project in full: what it is, its numbers, how it is built, its stack and its links. Ids: " + D.projects.map((p) => p.id).join(", ") + ".",
    inputSchema: { type: "object", properties: { id: { type: "string", enum: D.projects.map((p) => p.id), description: "The project's id." }, lang: LANG_IN }, required: ["id"] },
    execute: ({ id, lang } = {}) => { const l = pickLang(lang), p = D.projects.find((q) => q.id === id);
      return out(p ? project(l, p, true) : { error: "No project with id '" + id + "'. Ids: " + D.projects.map((q) => q.id).join(", ") + "." }); } },
  { name: "get_skills",
    description: "The technologies Enric has worked with, by category, and the ones he is exploring now.",
    inputSchema: { type: "object", properties: { lang: LANG_IN } },
    execute: ({ lang } = {}) => { const l = pickLang(lang);
      return out({ worked: D.skills.worked.map(([k, items]) => ({ category: tr(l, k), items: items.slice() })), exploring: D.skills.exploring.slice() }); } },
  { name: "get_contact",
    description: "How to reach Enric: email, GitHub, LinkedIn, Instagram, and a link to his CV (PDF).",
    inputSchema: { type: "object", properties: {} },
    execute: () => out({ email: D.email, github: D.github, linkedin: D.linkedin, instagram: D.instagram, cv: abs(D.cv) }) }
];
tools.forEach((t) => { t.annotations = RO; });
NK.tools = tools;
NK.tool = (name, input) => { const t = tools.find((x) => x.name === name); return t ? JSON.parse(t.execute(input || {})) : null; };

/* WebMCP: offer them to the browser's agent, when there is one (feature-detected; nothing happens elsewhere) */
let mc = null;
try { mc = document.modelContext || navigator.modelContext || null; } catch (e) { mc = null; }
if (mc && typeof mc.registerTool === "function") {
  const ctl = new AbortController(); NK.toolsAbort = ctl;
  for (const t of tools) {
    try {
      const r = mc.registerTool({ name: t.name, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations, execute: async (input) => t.execute(input || {}) }, { signal: ctl.signal });
      if (r && typeof r.catch === "function") r.catch(() => {});
    } catch (e) { /* a browser with an older shape of the API: the page works the same without it */ }
  }
}
})();
