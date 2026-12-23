/* What the chat's AI knows: the site's own data and sentences, read from the same files the page loads, so there is no second copy to keep up to date.
   They are plain scripts that hang from `window`: here they run in a small one of their own. (The underscore keeps Vercel from making this file a page.) */
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const code = [readFileSync(new URL("../js/translations.js", import.meta.url), "utf8"), readFileSync(new URL("../js/data.js", import.meta.url), "utf8"), readFileSync(new URL("../js/tools.js", import.meta.url), "utf8")];
const nothing = () => {}, page = { querySelectorAll: () => [], querySelector: () => null, addEventListener: nothing, documentElement: {} };
const box = { document: page, navigator: {}, sessionStorage: { getItem: () => null, setItem: nothing }, location: { href: "https://nk-dev.site/", search: "" }, URL, URLSearchParams, Intl, console };
box.window = box; createContext(box); for (const c of code) runInContext(c, box);
const { NK, NK_I18N: I, NK_DATA: D } = box;

/* what an answer can show (js/chat.js, VIEW) */
export const SHOW = D.projects.map((p) => "project:" + p.id).concat(["projects", "skills", "contact", "cv", "about", "avail", "langs"]);

/* the sentences the tools leave out: who he is, his path, his jobs and how each project was made. Not the labels, nor the secrets of the site */
const SAID = /^(about\.(me\.(lead|f\d|q.*)|job\..*|seek)|simple\.v\..*|timeline\.r\d\.(lead|body)|case\.(pkc|chess|uni|snap|nko)\..*|common\.location)$/;
const made = {};
export const facts = (lang) => (made[lang] ||= JSON.stringify({
  profile: NK.tool("get_profile", { lang }), projects: D.projects.map((p) => NK.tool("get_project", { id: p.id, lang })), skills: NK.tool("get_skills", { lang }), contact: NK.tool("get_contact"),
  jobs: D.jobs, site_says: Object.fromEntries(Object.entries(I.dict[lang]).filter(([k]) => SAID.test(k) && !k.endsWith(".video")))
}));
