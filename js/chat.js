/* Chat mode: a line to write on and the answers over it, nothing else. Every answer is the site's own words and data (tools.js, translations.js): nothing is made up.
   The one who answers is ???, not Enric: it has no other name, and speaks of Enric in the third person (`him`).
   What you type is understood by a small model that runs in your browser (js/ask.js): it says which answer fits, and when it is not sure, it answers the likeliest and offers the others.
   Until it has loaded, or where it cannot, the words of the question decide (Spanish, Catalan, English). What is typed never leaves the page and is only ever shown as text.
   The line is a string made of characters (`Line`): it moves where you type, a red pulse runs along it while the answer comes, and it is what ??? falls into on the way in (`fall`, js/stage.js). */
(() => {
"use strict";
const I = window.NK_I18N, NK = window.NK, D = window.NK_DATA;
if (!I || !NK || !D || !NK.tool) return;
const t = (k, v) => I.t(k, v);
/* a text of the site as ??? would say it: the site's are Enric's words ("I built..."), and those that need it have a second version (chat.him.*, translations.js) */
const him = (k) => t(Object.hasOwn(I.dict.en, "chat.him." + k) ? "chat.him." + k : k);
const $ = (s, r = document) => r.querySelector(s), { clamp, lerp, smooth, reduced } = NK;

/* ───────── which tool a question asks for ───────── */
const fold = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_@.+\s]/g, " ").replace(/\s+/g, " ").trim();
const W = (s) => s.split(" ");
const PROJ = { pkc: W("pkc protecsol karting kart carreras curses races"), chess: W("chess ajedrez escacs nk_chess nkchess"), uni: W("uni pau selectividad selectivitat universidad universitat university"), snap: W("snap snaproulette roulette ruleta"), nko: W("nko mascota mascotas mascotes pet pets tamagotchi") };
const INTENTS = [
  ["cv", W("cv curriculum curriculo resume")],
  ["contact", W("contact contacto contacte contactar contactarte contactarlo contactarle email mail correo correu linkedin github instagram hire contratar contratarte contratarlo contratarle contractar escribir escribirte escribirle escriure escriuret write reach telefono phone")],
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

/* ───────── what else a message can be: a laugh, thanks, its name ───────── */
/* who ??? is: asked of whoever answers, not of Enric (naming Enric, or asking for a CV's sort of profile, is asking about Enric) */
const isMe = (q) => {
  const f = fold(q); if (/\b(enric|masella|nk|perfil|profile|entrevista|interview)\b/.test(f)) return false;
  return /\b(como te llamas|com et dius|tu nombre|el teu nom|your name|who (are|r) (you|u)|quien eres|qui ets|con quien (hablo|estoy hablando|chateo|tengo el gusto)|amb qui (parlo|estic parlant)|who am i (talking|speaking|chatting) (to|with)|(sobre|de) (ti|tu)$|about (you|yourself)$|presentate|presenta t|introduce yourself|describete|descriu te|describe yourself)\b|^(y |i |and )?(tu |pero |but )*(que eres|que ets|what are you|te llamas|et dius)( tu)?$|^(quien es|qui es|who is|who s)$/.test(f);
};
/* asked of ??? itself ("do you have a name?", "where are you from?"): what it says of its own (chat.me.*). The first that fits; the name comes as "xxx", which `fold` would drop.
   Only what is plainly about whoever answers: "what do you study?" is still about Enric. Naming Enric, it is about him, except for the two that name him on purpose (no, know) */
const SELF = [
  ["no", /^(y |i |and |so )?(tu |pero |entonces )?(eres|ets|are you|te llamas|et dius|is your name)( l)? (enric|masella|nk)\b( masella)?$/, 1],
  ["know", /\b(conoces a|coneixes( a)?( l)?|do you know) (enric|nk|masella)\b/, 1],
  ["made", /\b(amigo|amiga|amic|friends?|asistente|ayudante|assistent|ajudant|assistant|secretari[oa]?|secretary|hermano|germa|brother|trabajas|treballes|you work)\b.*\b(enric|nk|masella)\b|^are you (enric|nk) s\b/, 1],
  ["why", /\b(por que|per que|why)\b.*\b(te llamas|te llaman|et dius|et diuen|you called|your name|tu nombre|el teu nom)\b|\b(que (es|significa|quiere decir|vol dir)|what (is|does)|what s)( el| tu| your)?( nombre)? xxx|\b(significa|vol dir|quiere decir) (tu nombre|el teu nom|xxx)|\bdoes your name mean\b|\b(por que|quien te (ha )?(puso|puesto|dio)|per que|qui t ha posat|why|who gave you)\b.*\b(nombre|nom|name)\b|\bnombre (mas |tan )?(raro|extrano|curioso)|\bnom (mes |tan )?(estrany|raro|curios)|\b(weird|strange|odd|funny) name\b/],
  ["name", /\b(tienes|tens|do you have|have you got|no tienes|no tens) (un |a |algun |algu?n |any )?(otro |altre |real |another )?(nombre|nom|name)\b|\b(nombre|nom) (real|verdadero|autentico|de verdad|veritable|autentic)\b|\b(real|actual|true) name\b|\b(tienes|tens|do you have|tu|el teu|your) (a |un )?(apellidos?|cognoms?|surname|last name)\b|\b(quieres que te (llame|diga)|te (puedo llamar|llamo)|vols que et digui|et puc dir|(should|can|do) i call you)\b/],
  ["yes", /^xxx$|\b(te llamas|et dius|eres|ets|are you( really)?( called)?|is your name( really)?|you re|tu nombre es|el teu nom es|your name is) (de verdad |realmente |really )?(xxx|asi|aixi|that)\b/],
  ["how", /^(hola |ei |hey |hi |hello |buenas |bones |y |i |and )*(tu )?(que tal( estas| va| vas| te va| todo| el dia)?|como (estas|te va|va todo|va|vas|te encuentras)|com (estas|va|et va|va tot|vas|et trobes)|how are (you|u)( doing)?|how s it going|(va )?todo bien|tot be|que tal estamos|how do you do|what s up)( tu| hoy| avui| today| xxx)*$/],
  ["can", /\b(que (puedes|sabes) hacer( tu| por mi)?$|que (pots|saps) fer( tu| per mi)?$|para que sirves|per a? ?que serveixes|en que (me |em )?(puedes|pots) (ayudar|ajudar)|como (me )?(puedes ayudar|ayudas)|com (em )?(pots ajudar|ajudes)|que (te |et )?(puedo|puc) (preguntar|demanar)(te|t)?|what can (you do|i ask)( you)?( for me)?$|how can you help|(puedes|podrias|me puedes) ayudar(me)?$|(em )?(pots|podries) ajudar( me)?$|(can|could) you help( me)?$|^que (sabes|saps)$|^what do you know$|a que has venido|que has vingut a fer|why are you here|what are you for|que haces( tu)?( aqui)?$|que fas( tu)?( aqui)?$)|^(y |i |and |tu )*(a que te dedicas|a que et dediques|what do you do)( tu| here)?$/],
  ["made", /\b(quien te (ha )?(creado|hecho|programado|hizo|creo|programo|diseno|disenado)|qui t ha (creat|fet|programat|dissenyat)|qui et va (crear|fer|programar)|who (made|created|built|programmed|designed|coded) (you|u))\b/],
  ["bot", /^(y |i |and |pero |but )*(tu )?(existes|existeixes|do you exist|como funcionas|com funciones|how do you work|duermes|dorms|do you sleep|piensas|penses|(can|do) you think|sientes|sents|do you feel|estas viv[oa]|ets viu|are you alive)( tu| algo| res)?$/],
  ["met", /^(y |tambien |hola |hi |ok |vale )*(encantado|encantada|encantat|igualmente|igualment|mucho gusto|molt de gust|un placer|un plaer|nice to meet (you|u)|pleased to meet you|likewise)( de conocerte| de coneixer te| too| tambien| tambe| xxx)*$/],
  ["none", /\b(cuantos anos tienes|que edad tienes|quants anys tens|quina edat tens|how old are (you|u)|(tienes|tens|do you have|have you got) (a |un |una |any )?(novia|novio|pareja|familia|amigos|hijos|hermanos|padres|cuerpo|cara|sentimientos|nuvia|nuvi|amics|friends|parella|fills|germans|pares|cos|sentiments|girlfriend|boyfriend|partner|family|kids|children|parents|siblings|body|face|feelings)|(eres|ets|are you) (un |una |a |an )?(hombre|mujer|chico|chica|nino|nina|home|dona|noi|noia|nen|nena|man|woman|boy|girl|male|female)|(estas|are you) (casado|casada|soltero|soltera|solter|married|single)|cuando naciste|quan vas neixer|when were you born|(tu|el teu|your) (cumpleanos|aniversari|birthday))\b/],
  ["from", /\b(de donde (eres|sales|vienes)|d on (ets|surts|vens)|donde (vives|estas)( tu)?$|on (vius|ets)( tu)?$|where (are you from|do you (live|come from))|where are you$)/],
];
const self = (q) => { const f = fold(String(q).replace(/(^|[\s"'(\u00ab\u201c\u00bf])\?{3,}/g, "$1 xxx ")), of = /\b(enric|masella|nk)\b/.test(f); const m = SELF.find(([, r, on]) => !of === !on && r.test(f)); return m ? m[0] : null; };
/* said to "you", without naming Enric: with the model's topic, it tells what is asked of ??? too, in whatever words */
const isYou = (q) => { const f = fold(q); return !/\b(enric|masella|nk)\b/.test(f) && /\b(tu|te|ti|tus|tuyo|contigo|eres|tienes|estas|vives|naciste|juegas|tocas|haces|sabes|has|teu|teva|teus|teves|et|ets|tens|vius|fas|saps|toques|jugues|you|your|yours|yourself|u)\b/.test(f); };
/* what each topic is, asked of ???: hobbies and a place it has none, and says Enric's; who it is, unless what is wanted is a profile (that is Enric's) */
const YOURS = { hobbies: "likes", place: "from", about: "me" }, PROFILE = /\b(perfil|profile|entrevista|interview|trayectoria|trajectoria|experiencia|experience|background|carrera|career|estudi\w*|studi\w*|desarroll\w*|desenvolup\w*|develop\w*|program\w*|coder|equipo|equip|team)\b/;
const yours = (topic, q) => { const id = Object.hasOwn(YOURS, topic) && isYou(q) && !(topic === "about" && PROFILE.test(fold(q))) ? YOURS[topic] : null; return !id ? null : id === "me" ? { kind: "me" } : { kind: "self", id }; };
const special = (q) => {
  const f = fold(q);
  if (/\b(eres|ets|are you|hablo con|parlo amb|talking to)\b.*\b(ia|ai|bot|robot|maquina|machine|persona|person|humano|huma|human|chatgpt|gpt)\b/.test(f)) return "bot";
  if (isMe(q)) return "me";
  if (/(^|\s)(j[aeij]){2,}|(^|\s)(ha){2,}|(^|\s)(he){2,}|\blol\b|\bxd+\b|\blmao\b/.test(f)) return "hi";
  if (/\b(gracias|gracies|thanks|thank you|thx|merci)\b/.test(f)) return "thanks";
  return null;
};

/* ───────── the answers: what it says (p) and what it shows (view: made of data; cards: its links) ───────── */
const a = (label, href, dl, meta) => ({ label, href, dl: !!dl, meta: meta || "" });
const projCard = (p) => (p.site || p.repo ? a(p.name, p.site || p.repo, false, p.status) : { label: p.name, meta: p.status });
/* what is already written on the site, for the questions that only the model tells apart */
const TELL = {
  study: ["timeline.r1.body"], next: ["timeline.r7.body"], hobbies: ["about.me.f2", "about.me.f3"], place: ["common.location"],
  strong: ["about.me.f1", "about.me.f2"], "pkc.why": ["case.pkc.problem"], "pkc.size": ["case.pkc.result"], "pkc.points": ["case.pkc.did1", "case.pkc.did2"], "pkc.minors": ["case.pkc.did4"], "pkc.hard": ["case.pkc.hard"],
  "chess.why": ["case.chess.problem"], "chess.how": ["case.chess.did1"], "chess.check": ["case.chess.did2"], "chess.fail": ["case.chess.did3"], "chess.games": ["case.chess.did4"], "chess.size": ["case.chess.result"],
  "snap.why": ["case.snap.problem"], "snap.cheat": ["case.snap.did1"], "snap.photos": ["case.snap.did2"], "snap.drop": ["case.snap.did3"], "snap.app": ["case.snap.did4"], "snap.size": ["case.snap.result"]
};
const answer = (it) => {
  switch (it.kind) {
    case "projects": return { p: [t("chat.r.projects", { n: D.projects.length, live: D.projects.filter((q) => q.live).length })], cards: NK.tool("list_projects").map(projCard), view: "projects" };
    case "project": { const p = NK.tool("get_project", { id: it.id }); return { p: [p.name, him("proj." + p.id + ".summary")], cards: [projCard(p)], view: "project", id: it.id }; }
    case "skills": return { p: [t("chat.r.skills")], view: "skills" };
    case "contact": { const c = NK.tool("get_contact"); return { p: [t("chat.r.contact")], cards: [a(c.email, "mailto:" + c.email), a("linkedin", c.linkedin), a("github", c.github)], view: "contact" }; }
    case "cv": return { p: [t("chat.r.cv")], cards: [a(t("common.cv"), NK.tool("get_contact").cv, true)], view: "cv" };
    case "avail": return { p: [t("chat.r.avail", { what: NK.tool("get_profile").availability })], view: "avail" };
    case "langs": return { p: [t("chat.r.langs")], view: "langs" };
    case "about": return { p: [him("about.me.lead")], view: "about" };
    case "hi": return { p: [t("chat.r.hi")] };
    case "thanks": return { p: [t("chat.r.thanks")] };
    case "me": return { p: [t("chat.r.me")] };
    case "bot": return { p: [t("chat.r.bot"), t("chat.r.bot.how")] };
    case "self": { const say = t("chat.me." + it.id, { place: t("common.location") });
      if (it.id === "likes") return { p: [say, ...TELL.hobbies.map(him)] }; if (it.id === "can") return { p: [say], view: "maybe", of: ["projects", "skills", "avail"] };
      return { p: it.id === "made" || it.id === "no" ? [say, t("chat.r.bot.how")] : [say] }; }
    case "private": return { p: [t("chat.r.private")], view: "mail" };
    case "job": return { p: [t("chat.r.job")], view: "job" };
    case "ai": return { p: [t("chat.r.ai"), D.skills.worked.find(([k]) => k === "skills.cat.ai")[1].join(", ")] };
    case "code": return { p: [t("chat.r.code")], cards: D.projects.filter((p) => p.repo).map((p) => a(p.name, p.repo)) };
    case "site": return { p: [t("chat.r.site")], cards: [a(t("proj.code"), D.github + "/nk-portfolio")] };
    case "tech": { const say = ["", ".new", ".no"].map((k, i) => (it.has[i].length ? t("chat.r.tech" + k, { x: new Intl.ListFormat(I.getLang()).format(it.has[i]) }) : "")).filter(Boolean); return { p: say, view: it.has[0].length ? "tech" : "skills", has: it.has[0] }; }
    case "stack": { const p = NK.tool("get_project", { id: it.id }); return { p: [t("chat.r.stack", { name: p.name }), p.stack.join(", ")], cards: [projCard(p)] }; }
    case "tell": { const id = it.id.split(".")[0]; return { p: TELL[it.id].map(him), cards: isProj(id) ? [projCard(NK.tool("get_project", { id }))] : [] }; }
    case "maybe": return { p: [t("chat.r.maybe")], view: "maybe", of: it.of };
    default: return { p: [t("chat.r.none")] };
  }
};
/* the technologies named in a question about what Enric knows: [worked with, learning, not on the site] */
const OTHER = "Python Java Angular AngularJS Laravel WordPress AWS Azure Kubernetes Terraform Jenkins Figma Photoshop Ruby Rails Kotlin Swift Flutter Django Flask Golang Rust C++ MongoDB Redis Firebase Supabase GraphQL Tailwind Bootstrap Sass jQuery Svelte Nuxt Astro Spring .NET Unity Shopify PrestaShop Drupal Express NestJS Oracle".split(" ").concat("React Native", "Power BI");
const techs = (q) => {
  const news = D.skills.exploring, used = D.skills.worked.flatMap(([, L]) => L).concat(D.projects.flatMap((p) => p.stack)).filter((x) => !news.includes(x)), has = [new Set(), new Set(), new Set()];
  const alias = { "Unit testing": ["testing", "tests", "test"], PostgreSQL: ["postgres"], JavaScript: ["js"], GPT: ["chatgpt"], "Socket.IO": ["websockets", "sockets"] };
  const names = [used, news, OTHER].flatMap((L, i) => [...new Set(L)].flatMap((x) => [x.toLowerCase(), x.toLowerCase().replace(/(\.js| ?\d+)$/, ""), ...(alias[x] || [])].map((w) => [w, x, i]))).sort((m, n) => n[0].length - m[0].length);
  let f = " " + String(q).toLowerCase().replace(/[^\p{L}\d.+#]+/gu, " ").replace(/\.(?= )/g, "").replace(/\.$/, "") + " ";
  for (const [w, x, i] of names) if (f.includes(" " + w + " ")) { has[i].add(x); f = f.replaceAll(" " + w + " ", "  "); }
  return has.some((s) => s.size) ? has.map((s) => [...s]) : null;
};
const reply = (q) => { const it = intent(q), k = special(q); return it && !((k === "me" || k === "bot") && it.kind === "about") ? it : k ? { kind: k } : null; };

/* ───────── the topics: which ones you have asked about, and the questions offered next ───────── */
const TOPICS = ["projects"].concat(D.projects.map((p) => p.id), ["skills", "avail", "about", "contact", "cv"]);
const asked = new Set(); let lastTopic = "";
const topicOf = (it) => (!it ? null : it.kind === "project" ? it.id : it.kind === "langs" ? "about" : it.kind === "tech" ? "skills" : TOPICS.includes(it.kind) ? it.kind : null);
const isProj = (s) => D.projects.some((p) => p.id === s);
const LABEL = { projects: "chat.s1", skills: "chat.s2", contact: "chat.s3", cv: "chat.s4", avail: "chat.s5", about: "chat.s6" };
const nameOf = (id) => D.projects.find((p) => p.id === id).name, stackOf = (s) => (/^stack:/.test(s) ? s.slice(6) : null);
const labelOf = (s) => (isProj(s) ? t("chat.about", { name: nameOf(s) }) : stackOf(s) ? t("chat.q.stack", { name: nameOf(stackOf(s)) }) : t(LABEL[s] || "chat.q." + s));
/* what is said, and, if there was some doubt, what else it could be about (or) */
const full = (it) => (it.or ? { ...answer(it), or: it.or } : answer(it));
const itOf = (s) => (isProj(s) ? { kind: "project", id: s } : stackOf(s) ? { kind: "stack", id: stackOf(s) } : Object.hasOwn(TELL, s) ? { kind: "tell", id: s } : { kind: s });
/* up to three: after the projects, the projects themselves; then what is left; and when all is asked, the ones worth reading again */
const choices = () => {
  const left = TOPICS.filter((s) => !asked.has(s)), projs = left.filter(isProj), rest = left.filter((s) => !isProj(s));
  const first = lastTopic === "me" ? left.filter((s) => s === "about") : [];   /* (it has said who it is: now, who Enric is) */
  const order = lastTopic === "projects" || isProj(lastTopic) ? projs.concat(rest) : asked.has("projects") || !rest.length ? rest.concat(projs) : rest;
  return [...new Set(first.concat(order, ["contact", "cv", "projects", "skills"].filter((s) => asked.has(s) && s !== lastTopic)))].slice(0, 3);
};

/* ───────── what you typed: the model, if it is there; if not, the words ───────── */
const understand = async (q) => {
  const id = (s) => s.replace(/^project:/, ""), named = (it, is) => { const has = is && techs(q); return has ? { kind: "tech", has } : it; };
  const own = self(q); if (own) return own === "bot" ? { kind: own } : { kind: "self", id: own };
  try {
    if (NK.ask && NK.ask.ready) { const { topic, offer } = NK.ask.choose(await NK.ask.about(q)); if (["about", "hi", "none"].includes(topic || offer[0]) && isMe(q)) return { kind: "me" }; const mine = yours(topic || offer[0], q); if (mine) return mine; const of = offer && offer.map(id); return named(!offer ? itOf(id(topic)) : topic ? { ...itOf(id(topic)), or: of } : { kind: "maybe", of }, offer || topic === "skills"); }   /* (in doubt, but it names a technology: that is what it asks about) */
  } catch (e) { /* (the words, then) */ }
  const it = reply(q) || { kind: "none" }; return named(it, it.kind === "skills");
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
    const foot = el("div", "chatx__end"); foot.appendChild(el("p", "chatx__stack", p.stack.join(" / ")));
    if (p.site) foot.appendChild(links([a(p.site.replace(/^https:\/\//, ""), p.site)].concat(p.repo ? [a(t("proj.code"), p.repo)] : []))); else if (p.repo) foot.appendChild(links([a(t("proj.code"), p.repo)])); else foot.appendChild(el("p", "chatx__stack", p.access));
    if (d.case) { const c = foot.querySelector(".chatx__links") || foot; c.insertAdjacentHTML("afterbegin", window.NK_CASE.button(d)); I.applyDom(c); }
    out.push(foot); return out; },
  skills: () => { const s = NK.tool("get_skills"); return [rows("", s.worked.map((c) => [c.category, c.items.join(", ")]).concat([[t("skills.exploring"), s.exploring.join(", "), "is-x"]]))]; },
  tech: (r) => { const L = D.projects.filter((p) => p.stack.some((x) => r.has.includes(x))); return L.length ? [rows("", [[t("skills.usedIn"), L.map((p) => p.name).join(", ")]])] : []; },
  contact: () => { const c = NK.tool("get_contact"); return [mail(), links([a("linkedin", c.linkedin), a("github", c.github), a("instagram", c.instagram), a(t("common.cv"), c.cv, true)])]; },
  cv: () => { const c = NK.tool("get_contact"); return [rows("", [[t("simple.k.study"), t("simple.v.study")], [t("simple.k.seek"), t("about.seek")], [t("simple.k.langs"), t("simple.v.langs")]]), links([a(t("common.cv"), c.cv, true)])]; },
  avail: () => { const c = NK.tool("get_contact"); return [rows("", [[t("simple.k.base"), t("common.location")], [t("simple.k.study"), t("simple.v.study")], [t("simple.k.seek"), t("about.seek")]]), mail(), links([a(t("common.cv"), c.cv, true)])]; },
  about: () => [rows("", ["f1", "f2", "f3"].map((k) => [t("about.me." + k + ".label"), him("about.me." + k)]).concat([[t("simple.k.study"), t("simple.v.study")]]))],
  langs: () => [rows("", [[t("simple.k.langs"), t("simple.v.langs")]])],
  mail: () => [mail()],
  job: () => [rows("", D.jobs.map((j) => [j.name, him("about.job." + j.id)]))],
  maybe: (r) => { const d = el("div", "chatx__maybe"); r.of.forEach((s) => { const b = el("button", "", labelOf(s)); b.type = "button"; b.dataset.s = s; d.appendChild(b); }); return [d]; }
};

/* ───────── the line you write on: a string of characters, held at its ends ─────────
   hit(x, v): a push at x (px from its left end); fill: the loader; pulse: the red that runs along it while it thinks. It only draws while something moves */
const Line = (() => {
  const CW = 7.5, H = 44, FS = 13, CH = "-/\\|~", ST = ["rgba(255,255,255,.42)", "rgba(255,255,255,.95)", "rgba(255,26,26,1)"];
  let cv = null, g = null, n = 0, W = 0, y, v, hot, raf = 0, last = 0, at = -1, pulse = false, lit = 0, full = -1;
  const draw = () => {
    if (!g || !n) return; const d = NK.quality.dpr, A = NK.charAtlas("400", FS, CH, ST); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const b = pulse || at >= 0 ? Math.exp(-(((i - at) / 3.2) ** 2)) : 0, s = (y[Math.min(n - 1, i + 1)] - y[Math.max(0, i - 1)]) / 2, k = s > 5 ? 3 : s < -5 ? 3 : s > 1.1 ? 2 : s < -1.1 ? 1 : Math.abs(v[i]) > 0.5 ? 4 : 0;
      if (full >= 0) { const e = full * n - i; A.put(g, k, e > 0 && e <= 1.5 ? 2 : e > 0 ? 1 : 0, (i + 0.5) * (W / n), H / 2 + clamp(y[i], -H / 2 + 6, H / 2 - 6)); continue; }
      A.put(g, k, Math.max(b, hot[i]) > 0.3 ? 2 : lit > 0.5 || Math.abs(y[i]) > 1.5 ? 1 : 0, (i + 0.5) * (W / n), H / 2 + clamp(y[i] - b * 5, -H / 2 + 6, H / 2 - 6));
    }
  };
  const step = (now) => {
    const dt = Math.min(0.034, (now - last) / 1000) || 0.016; last = now; let e = 0;
    for (let q = Math.max(1, Math.round(dt / 0.004)); q > 0; q--) { for (let i = 1; i < n - 1; i++) v[i] = (v[i] + (y[i - 1] + y[i + 1] - 2 * y[i]) * 0.24 - y[i] * 0.0012) * 0.988; for (let i = 1; i < n - 1; i++) y[i] += v[i]; }
    for (let i = 0; i < n; i++) { hot[i] *= Math.exp(-dt * 3.2); e = Math.max(e, Math.abs(y[i]), Math.abs(v[i]) * 4, hot[i]); }
    if (pulse || at >= 0) { at += dt * n * 1.5; if (at > n + 8) at = pulse ? -8 : -1; }
    draw(); if (e > 0.12 || pulse || at >= 0) raf = requestAnimationFrame(step); else { y.fill(0); v.fill(0); hot.fill(0); raf = 0; draw(); }
  };
  const wake = () => { if (!raf && n && !reduced) { last = performance.now(); raf = requestAnimationFrame(step); } };
  const fit = () => { const w = cv.clientWidth; if (!w) return; const d = NK.quality.dpr; W = w; n = Math.max(8, Math.floor(w / CW)); y = new Float32Array(n); v = new Float32Array(n); hot = new Float32Array(n); cv.width = Math.round(w * d); cv.height = Math.round(H * d); draw(); };
  return {
    init(c) { cv = c; g = cv.getContext("2d"); fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(cv); NK.onQuality(fit); if (document.fonts) document.fonts.ready.then(draw); },
    hit(x, a, red) { if (reduced || !n) return; const c = clamp((x / W) * n, 2, n - 3); for (let i = Math.max(1, (c - 5) | 0); i < Math.min(n - 1, c + 6); i++) { const k = Math.exp(-(((i - c) / 1.9) ** 2)); v[i] += a * k; if (red) hot[i] = Math.max(hot[i], k); } wake(); },
    think(on) { pulse = on && !reduced; if (pulse && at < 0) at = -4; wake(); },
    fill(x) { const was = full; full = x; if (x > 0 && Math.floor(x * n) !== Math.floor(was * n)) this.hit(x * W, 1.1); if (!raf) draw(); },   /* (how much has come, 0..1: that much of the string is lit; -1: it is not counting) */
    light(on) { lit = on ? 1 : 0; if (!raf) draw(); },
    get box() { return cv.getBoundingClientRect(); }, get w() { return W; }
  };
})();

/* ───────── the way in: the cells of ??? fall and are the line (js/stage.js draws what is left of the figure) ─────────
   A pure function of k (0..1), so the way out is the same, upwards. cells: 6 numbers each (js/solids.js, loosen); span: when the last one comes loose; from: the figure's canvas */
let fallCv = null, fallG = null, sorted = null, wasK = 0, clean = true;
const FLY = 0.36, MAX = 1500;
const fall = (cells, k, span, from) => {
  if (!fallG) return; const d = NK.quality.dpr, w = innerWidth, h = innerHeight;
  if (!cells || !cells.length) { if (!clean) { fallG.setTransform(1, 0, 0, 1, 0, 0); fallG.clearRect(0, 0, fallCv.width, fallCv.height); clean = true; } wasK = k; return; }
  if (fallCv.width !== Math.round(w * d) || fallCv.height !== Math.round(h * d)) { fallCv.width = Math.round(w * d); fallCv.height = Math.round(h * d); }
  if (!sorted || sorted.of !== cells) {   /* which ones fly (a sample, if they are many) and the place of each one in the line: the same order, from left to right */
    const m = cells.length / 6, st = Math.max(1, m / MAX), L = []; for (let i = 0; i < m; i += st) L.push(Math.floor(i) * 6); L.sort((p, q) => cells[p] - cells[q]); sorted = { of: cells, L };
  }
  const L = sorted.L, r = from.getBoundingClientRect(), z = r.width / (from.clientWidth || 1), b = Line.box, yl = b.top + b.height / 2;
  const A = NK.charAtlas("400", 11, "-=+*#%@", ["rgba(255,255,255,.5)", "rgba(255,255,255,.9)", "rgba(255,26,26,1)"]);
  fallG.setTransform(d, 0, 0, d, 0, 0); fallG.clearRect(0, 0, w, h); clean = false;
  for (let i = 0; i < L.length; i++) {
    const c = L[i], t0 = cells[c + 4] * span, u = (k - t0) / FLY; if (u <= 0) continue; const e = clamp(u), x1 = b.left + ((i + 0.5) / L.length) * b.width, D = cells[c + 2];
    const x = lerp(r.left + cells[c] * z, x1, smooth(0, 1, e)), y = lerp(r.top + cells[c + 1] * z, yl, e * e);
    const al = u < 1 ? 1 : i % 12 ? 1 - clamp((u - 1) * 5) : 1 - smooth(0.86, 1, k); if (al <= 0.01) continue;
    fallG.globalAlpha = al; A.put(fallG, u >= 1 ? 0 : Math.min(6, (D * 7) | 0), cells[c + 3] ? 2 : D > 0.45 ? 1 : 0, x, y);
    if (u >= 1 && (wasK - t0) / FLY < 1 && k > wasK && i % 9 === 0) Line.hit(x1 - b.left, 0.5);   /* (it feels each one land) */
  }
  fallG.globalAlpha = 1; wasK = k;
};

/* ───────── the conversation ───────── */
let root, box, log, ctl, form, input, sug, load, note, skip, busy = false, typing = 0, turns = [], visit = 0;
const make = (r) => {   /* an answer: its first words big, the rest and what it shows under them. The words are typed in; a screen reader gets them whole */
  const e = el("div", "chatx__a"), say = el("p", "chatx__say"), on = el("span"), off = el("span", "chatx__rest"), more = el("div", "chatx__more"), text = r.p[0] || ""; on.textContent = text; say.setAttribute("aria-hidden", "true"); say.append(on, off);
  if (text.length > 90) e.classList.add("is-long"); r.p.slice(1).forEach((x) => more.appendChild(el("p", "chatx__b", x)));
  if (r.view) VIEW[r.view](r).forEach((x) => more.appendChild(x)); else { const L = (r.cards || []).filter((c) => c.href); if (L.length) more.appendChild(links(L)); }
  if (r.or) more.append(el("p", "chatx__b chatx__or", t("chat.r.or")), ...VIEW.maybe({ of: r.or }));
  e.append(el("p", "sr", text), say); if (more.firstChild) e.appendChild(more); e.type = { on, off, text }; return e;
};
const typeOut = (e) => new Promise((done) => {
  const { on, off, text } = e.type; if (reduced) return done(); const cps = Math.max(48, text.length / 2), t0 = performance.now(), my = visit; let was = 0; on.textContent = ""; off.textContent = text; e.classList.add("is-typing");
  const f = () => { const n = Math.min(text.length, Math.floor(((performance.now() - t0) / 1000) * cps) + 1);
    if (n !== was) { on.textContent = text.slice(0, n); off.textContent = text.slice(n); if (n - was && /\s/.test(text[n - 1])) Line.hit((n / text.length) * Line.w, 0.7); if (NK.sfx && n - was >= 2) NK.sfx.play("blip"); was = n; }
    if (n < text.length && my === visit) typing = requestAnimationFrame(f); else { e.classList.remove("is-typing"); done(); } };
  typing = requestAnimationFrame(f);
});
const over = () => { log.classList.toggle("is-over", log.scrollTop > 4); log.classList.toggle("is-under", log.scrollHeight - log.scrollTop - log.clientHeight > 8); };
const drawSug = () => {
  const had = sug.contains(document.activeElement); sug.textContent = "";
  choices().forEach((s) => { const b = el("button", "", labelOf(s)); b.type = "button"; b.dataset.s = s; sug.appendChild(b); });
  if (had && sug.firstChild) sug.firstChild.focus({ preventScroll: true });   /* (the question you took is gone: the keyboard stays with them) */
};
/* the first question: the line leaves the middle and goes down to the foot, and stays there */
const dock = () => {
  if (!box.classList.contains("is-empty")) return; const y = form.getBoundingClientRect().top; box.classList.remove("is-empty"); const d = y - form.getBoundingClientRect().top;
  if (!reduced && ctl.animate) ctl.animate([{ transform: "translateY(" + d + "px)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.16,1,.3,1)" });
};
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
/* topic: what it is about, when it is known (a question picked from a list); q: the question as text */
const ask = async (q, topic) => {
  q = String(q || "").trim().slice(0, 300); if (!q || busy) return; const my = visit; busy = true; form.classList.add("is-busy"); dock();
  const turn = { q, s: topic || null, el: el("div", "chatx__turn") }, head = el("p", "chatx__you"); head.append(el("span", "sr", t("chat.you") + ": "), turn.q$ = el("span", "", q)); turn.el.appendChild(head); log.appendChild(turn.el); turns.push(turn);
  turn.el.style.minHeight = log.clientHeight + "px"; if (turns.length > 1) turns[turns.length - 2].el.style.minHeight = "";   /* (the last question always gets to the top, with its answer under it) */
  log.scrollTo({ top: turn.el.offsetTop, behavior: reduced ? "auto" : "smooth" }); if (NK.sfx) NK.sfx.play("pluck"); for (let i = 1; i < 6; i++) Line.hit((Line.w * i) / 6, i % 2 ? -2.2 : 2.2, true); Line.think(true);
  const [it] = await Promise.all([topic ? itOf(topic) : understand(q), wait(520)]); if (my !== visit) return;
  turn.it = it; const s = topicOf(it); if (s) { asked.add(s); lastTopic = s; } else if (["me", "bot", "self"].includes(it.kind)) lastTopic = "me";
  const e = (turn.a = make(full(it))); turn.el.appendChild(e); Line.think(false); drawSug(); over(); await typeOut(e); if (my !== visit) return;
  busy = false; form.classList.remove("is-busy"); over();
};
const pick = (s) => ask(labelOf(s), s);
/* ───────── the loader: the model comes before the chat opens (54 MB, once). The string fills as it comes ─────────
   Nobody is kept here: after a moment there is a way in without it, and if it does not come the chat opens anyway. Then the words answer (reply), until it is there */
const SKIP = 2500; let gate = "", came = [0, 0], skipAt = 0;   /* gate: "" open, "wait" closed, "late" in without it and it is still coming, "off" it did not come */
const mb = (x) => Math.round(x / 1e6);
const drawGate = () => {
  const [got, of] = came, k = of ? got / of : 0, pc = Math.floor(k * 100); box.classList.toggle("is-loading", gate === "wait"); Line.fill(gate === "wait" ? k : -1);
  load.firstElementChild.textContent = pc + " %"; load.setAttribute("aria-valuenow", pc);
  note.firstElementChild.textContent = gate === "wait" ? (of ? t("chat.load.of", { got: mb(got), of: mb(of) }) + " " : "") + t("chat.load.once") : gate === "late" ? t("chat.load.late", { pc }) : gate === "off" ? t("chat.load.off") : ""; note.hidden = !gate;
};
const unlock = (to) => {
  if (gate !== "wait") return; const mine = root.contains(document.activeElement) || document.activeElement === document.body; gate = to; clearTimeout(skipAt); skip.hidden = true; drawGate();
  if (mine && !NK.touch && root.classList.contains("is-live")) input.focus({ preventScroll: true });
};
const close = () => {
  clearTimeout(skipAt); skip.hidden = true; came = [0, 0]; gate = NK.ask && NK.ask.can() && !NK.ask.ready ? "wait" : ""; drawGate(); if (!gate) return; const my = visit;
  skipAt = setTimeout(() => { skip.hidden = false; }, SKIP);
  NK.ask.load().then((ok) => { if (my !== visit) return; if (gate === "wait") unlock(ok ? "" : "off"); else { gate = ok ? "" : "off"; drawGate(); } });
};
/* a new visit: nothing on the page but the line */
const enter = () => { visit++; cancelAnimationFrame(typing); turns = []; log.textContent = ""; input.value = ""; busy = false; lastTopic = ""; asked.clear(); form.classList.remove("is-busy"); box.classList.add("is-empty"); Line.think(false); drawSug(); close(); };
const exit = () => { if (gate === "wait" || gate === "late") { visit++; clearTimeout(skipAt); NK.ask.stop(); } };
/* a phone's keyboard covers the page without making it smaller: while you type, the chat takes the part that is left in sight (chat.css, .is-kbd) */
const keyboard = () => {
  const V = window.visualViewport; if (!V || !NK.touch) return;
  const fit = () => {
    const on = document.activeElement === input && V.scale < 1.05 && V.height < NK.VH - 120;
    root.classList.toggle("is-kbd", on); document.documentElement.classList.toggle("kbd", on);
    root.style.top = on ? V.offsetTop + "px" : ""; root.style.height = on ? V.height + "px" : ""; over();
  };
  V.addEventListener("resize", fit); V.addEventListener("scroll", fit); input.addEventListener("focus", fit); input.addEventListener("blur", fit);
};
const init = () => {
  root = $("#chat"); box = root && $(".chatx__box", root); if (!box) return; const at = (k) => $("[data-chat-" + k + "]", root);
  log = at("log"); ctl = at("ctl"); form = at("form"); sug = at("sug"); fallCv = at("fall"); load = at("load"); note = at("note"); skip = at("skip"); if (![log, ctl, form, sug, fallCv, load, note, skip, at("str")].every(Boolean)) return;
  input = form.elements.q; fallG = fallCv.getContext("2d"); Line.init(at("str")); drawSug(); keyboard();
  if (NK.ask) NK.ask.watch((got, of) => { came = [got, of]; if (gate) drawGate(); }); skip.addEventListener("click", () => unlock("late"));
  form.addEventListener("submit", (e) => { e.preventDefault(); const q = input.value; if (busy || !q.trim()) return; input.value = ""; if (root.classList.contains("is-kbd")) input.blur(); ask(q); });
  root.addEventListener("click", (e) => { const b = e.target.closest("button[data-s]"); if (b) pick(b.dataset.s); });
  log.addEventListener("scroll", over, { passive: true }); log.addEventListener("load", over, true); if (window.ResizeObserver) new ResizeObserver(() => { const l = turns[turns.length - 1]; if (l) l.el.style.minHeight = log.clientHeight + "px"; over(); }).observe(log);
  /* the line moves under the letter you type, and when the pointer goes across it */
  const ink = document.createElement("canvas").getContext("2d"), put = $("input", form);
  input.addEventListener("input", () => { ink.font = getComputedStyle(put).font; Line.hit(ink.measureText(input.value.slice(0, input.selectionStart || 0)).width, 2.4); });
  input.addEventListener("focus", () => Line.light(true)); input.addEventListener("blur", () => Line.light(false));
  let py = null; form.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const b = Line.box, m = b.top + b.height / 2; if (py !== null && (py - m) * (e.clientY - m) < 0) Line.hit(e.clientX - b.left, clamp((e.clientY - py) * 0.4, -5, 5)); py = e.clientY; }); form.addEventListener("pointerleave", () => { py = null; });
  /* the arrows move between the questions (round and round), and down from the empty line goes to them */
  const chips = () => [...sug.querySelectorAll("button")];
  sug.addEventListener("keydown", (e) => { const L = chips(), i = L.indexOf(document.activeElement); if (i < 0) return;
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); L[(i + d + L.length) % L.length].focus(); });
  input.addEventListener("keydown", (e) => { if (input.value || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.key !== "ArrowDown") return; const L = chips(); if (L.length) { e.preventDefault(); L[0].focus(); } });
  /* another language: the same conversation, said again (what you typed stays as you typed it) */
  I.onLang(() => { drawSug(); drawGate(); turns.forEach((n) => { if (n.s) n.q$.textContent = labelOf(n.s); if (!n.a) return; const e = make(full(n.it)); n.a.replaceWith(e); n.a = e; }); });
};
NK.chat = { ask, pick, intent, special, enter, exit, fall, state: () => ({ asked: [...asked], choices: choices(), busy, gate }), focus: () => input && input.focus({ preventScroll: true }) };
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
