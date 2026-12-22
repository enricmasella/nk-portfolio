// js/translations.js
// Sistema de idiomas e internacionalización (Català, Español, English). Script clásico (sin módulos, sin build):
// expone window.NK_I18N y funciona igual abriendo index.html desde disco o desde un servidor.
//
// ÚNICA FUENTE DE TEXTOS: todo el copy visible vive en este archivo. Para cambiar un texto, cámbialo aquí,
// en los tres idiomas. Los elementos del HTML llevan data-i18n="clave" (texto) o data-i18n-attr="atributo:clave".
// Idioma al abrir: inglés. Solo se cambia con ?lang=xx o con el selector (la elección se recuerda
// durante la sesión, no entre visitas).
(() => {

const LANGS = ["ca", "es", "en"];
const LANG_NAMES = { ca: "Català", es: "Español", en: "English" };
const DEFAULT_LANG = "en";

const dict = { en: {}, es: {}, ca: {} };
const listeners = new Set();
let lang = DEFAULT_LANG;

function registerStrings(data) {
  const strings = typeof data === "function" ? data() : data;
  if (!strings) return;
  for (const l of LANGS) {
    if (strings[l]) Object.assign(dict[l], strings[l]);
  }
}

function t(key, vars) {
  const s = dict[lang][key] ?? dict.en[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "") : s;
}

const getLang = () => lang;

// Números con separador de millares según el idioma (1,203 · 1.203).
function fmtNum(n) {
  const tag = lang === "es" ? "es-ES" : lang === "ca" ? "ca-ES" : "en-GB";
  try {
    return new Intl.NumberFormat(tag, { useGrouping: "always" }).format(n);
  } catch {
    return String(n);
  }
}

const SESSION_KEY = "em-lang-session";

function detect() {
  // 1) ?lang=xx  2) la elección hecha en esta sesión  3) inglés. El idioma del navegador NO se usa.
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
  } catch {}
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  return DEFAULT_LANG;
}

function applyDom(root = (typeof document !== "undefined" ? document : null)) {
  if (!root) return;
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    if (el.hasAttribute("data-tr")) return;
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((pair) => {
      const i = pair.indexOf(":");
      if (i < 0) return;
      el.setAttribute(pair.slice(0, i).trim(), t(pair.slice(i + 1).trim()));
    });
  });
}

function applyMeta() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  const set = (sel, val) => {
    const el = document.querySelector(sel);
    if (el && val) el.setAttribute("content", val);
  };
  if (dict[lang]["meta.title"]) document.title = t("meta.title");
  set('meta[name="description"]', t("meta.description"));
  set('meta[property="og:title"]', t("meta.title"));
  set('meta[property="og:description"]', t("meta.description"));
  set('meta[name="twitter:title"]', t("meta.title"));
  set('meta[name="twitter:description"]', t("meta.description"));
  set('meta[property="og:locale"]', { ca: "ca_ES", es: "es_ES", en: "en_GB" }[lang]);
}

function setLang(next, { persist = true } = {}) {
  if (!LANGS.includes(next)) return;
  lang = next;
  if (persist && typeof sessionStorage !== "undefined") {
    try {
      sessionStorage.setItem(SESSION_KEY, next);
    } catch {}
  }
  applyMeta();
  applyDom();
  listeners.forEach((cb) => cb(next));
}

function onLang(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function initI18n() {
  lang = detect();
  applyMeta();
  applyDom();
}

// Orden del dock y del pie.
const NAV = [
  { key: "nav.work", id: "work" },
  { key: "nav.about", id: "path" },
  { key: "nav.skills", id: "skills" },
  { key: "nav.project", id: "project" },
  { key: "nav.contact", id: "contact" }
];

// ─────────────────────────────────────────────────────────────────────────────
// Diccionarios de textos por sección
// ─────────────────────────────────────────────────────────────────────────────

const strings = {
  en: {
    "meta.title": "Enric Masella, full-stack developer in training",
    "meta.description": "I'm Enric, a DAW student in Girona learning full-stack development. Projects: Protecsol Karting Cup (live), NK_Chess, uni and SnapRoulette.",
    "a11y.skip": "Skip to content",
    "a11y.primaryNav": "Primary",
    "a11y.language": "Language",
    "nav.work": "Work",
    "nav.about": "About",
    "nav.skills": "Skills",
    "nav.project": "Project",
    "nav.contact": "Contact",
    "nav.github": "GitHub",
    "common.comingSoon": "Coming soon",
    "common.location": "Girona, Catalonia",
    "status.live": "live, {year}",
    "status.dev": "in development",
    "access.private": "private repo, no demo yet",
    "proj.code": "see the code"
  },
  es: {
    "meta.title": "Enric Masella, desarrollador full-stack en formación",
    "meta.description": "Soy Enric, estudio DAW en Girona y aprendo desarrollo full-stack. Proyectos: Protecsol Karting Cup (publicado), NK_Chess, uni y SnapRoulette.",
    "a11y.skip": "Saltar al contenido",
    "a11y.primaryNav": "Principal",
    "a11y.language": "Idioma",
    "nav.work": "Trabajo",
    "nav.about": "Sobre mí",
    "nav.skills": "Habilidades",
    "nav.project": "Proyecto",
    "nav.contact": "Contacto",
    "nav.github": "GitHub",
    "common.comingSoon": "Próximamente",
    "common.location": "Girona, Cataluña",
    "status.live": "publicado, {year}",
    "status.dev": "en desarrollo",
    "access.private": "repo privado, sin demo por ahora",
    "proj.code": "ver el código"
  },
  ca: {
    "meta.title": "Enric Masella, desenvolupador full-stack en formació",
    "meta.description": "Sóc l'Enric, estudio DAW a Girona i aprenc desenvolupament full-stack. Projectes: Protecsol Karting Cup (publicat), NK_Chess, uni i SnapRoulette.",
    "a11y.skip": "Salta al contingut",
    "a11y.primaryNav": "Principal",
    "a11y.language": "Idioma",
    "nav.work": "Treball",
    "nav.about": "Sobre mi",
    "nav.skills": "Habilitats",
    "nav.project": "Projecte",
    "nav.contact": "Contacte",
    "nav.github": "GitHub",
    "common.comingSoon": "Properament",
    "common.location": "Girona, Catalunya",
    "status.live": "publicat, {year}",
    "status.dev": "en desenvolupament",
    "access.private": "repo privat, sense demo de moment",
    "proj.code": "veure el codi"
  }
};


const stringsHero = {
  en: {
    "hero.logoLabel": "Enric Masella, back to top",
    "hero.rowRole": "Aspiring Full-\u2060Stack Developer",
    "hero.p1.eyebrow": "projects",
    "hero.p1.live": "live",
    "hero.p1.dev": "in development",
    "hero.p2.eyebrow": "languages",
    "hero.lv.native": "native",
    "hero.lv.c1": "C1",
    "hero.lv.es": "Spanish: native",
    "hero.lv.ca": "Catalan: native",
    "hero.lv.en": "English: C1",
    "hero.mail": "open to work and projects",   // BORRADOR (revisión de diseño)
    "hero.cta": "view projects",
    "hero.photoAlt": "Portrait of Enric Masella.",
    "hero.monoAlt": "Portrait frame with the initials NK drawn in characters."
  },
  es: {
    "hero.logoLabel": "Enric Masella, volver arriba",
    "hero.rowRole": "Desarrollador Full-\u2060Stack en formación",
    "hero.p1.eyebrow": "proyectos",
    "hero.p1.live": "publicado",
    "hero.p1.dev": "en desarrollo",
    "hero.p2.eyebrow": "idiomas",
    "hero.lv.native": "nativo",
    "hero.lv.c1": "C1",
    "hero.lv.es": "Español: nativo",
    "hero.lv.ca": "Catalán: nativo",
    "hero.lv.en": "Inglés: C1",
    "hero.mail": "abierto a trabajo y proyectos",   // BORRADOR (revisión de diseño)
    "hero.cta": "ver proyectos",
    "hero.photoAlt": "Retrato de Enric Masella.",
    "hero.monoAlt": "Marco de retrato con las iniciales NK dibujadas con caracteres."
  },
  ca: {
    "hero.logoLabel": "Enric Masella, torna a dalt",
    "hero.rowRole": "Desenvolupador Full-\u2060Stack en formació",
    "hero.p1.eyebrow": "projectes",
    "hero.p1.live": "publicat",
    "hero.p1.dev": "en desenvolupament",
    "hero.p2.eyebrow": "idiomes",
    "hero.lv.native": "natiu",
    "hero.lv.c1": "C1",
    "hero.lv.es": "Castellà: natiu",
    "hero.lv.ca": "Català: natiu",
    "hero.lv.en": "Anglès: C1",
    "hero.mail": "obert a feina i projectes",   // BORRADOR (revisión de diseño)
    "hero.cta": "veure projectes",
    "hero.photoAlt": "Retrat d'Enric Masella.",
    "hero.monoAlt": "Marc de retrat amb les inicials NK dibuixades amb caràcters."
  }
};


const stringsDock = {
  en: { "nav.index": "index" },
  es: { "nav.index": "inicio" },
  ca: { "nav.index": "inici" }
};


const stringsSeason = {
  en: {
    "season.head1": "selected work",
    "season.head2": "so far",
    "season.intro": "Four projects: one live, three in development.",
    "season.index.label": "Projects",
    "season.scroll": "scroll",
    "season.k.type": "type",
    "season.k.stack": "stack",
    "season.k.access": "access",
    "season.go": "project details"
  },
  es: {
    "season.head1": "trabajo destacado",
    "season.head2": "hasta ahora",
    "season.intro": "Cuatro proyectos: uno publicado y tres en desarrollo.",
    "season.index.label": "Proyectos",
    "season.scroll": "desliza",
    "season.k.type": "tipo",
    "season.k.stack": "stack",
    "season.k.access": "acceso",
    "season.go": "ver el proyecto"
  },
  ca: {
    "season.head1": "treball destacat",
    "season.head2": "fins ara",
    "season.intro": "Quatre projectes: un de publicat i tres en desenvolupament.",
    "season.index.label": "Projectes",
    "season.scroll": "llisca",
    "season.k.type": "tipus",
    "season.k.stack": "stack",
    "season.k.access": "accés",
    "season.go": "veure el projecte"
  }
};


// Los cuatro proyectos. Misma estructura para todos: área, tipo, resumen, datos y franja.
// Solo se escribe lo que está confirmado; lo que está en desarrollo lo dice su estado.
const stringsProjects = {
  en: {
    "stat.gp": "grands prix",
    "stat.class": "classifications",
    "stat.cc": "engine cc",
    "stat.format": "format",
    "stat.courses": "published courses",
    "stat.prep": "more in preparation",
    "stat.chapters": "chapters",
    "stat.lines": "lines",
    "stat.exercises": "exercises",
    "stat.framework": "framework",
    "stat.database": "database",
    "stat.audience": "audience",
    "stat.price": "price",
    "stat.runtime": "runtime",
    "stat.realtime": "real time",
    "stat.rooms": "rooms",
    "stat.license": "license",

    "proj.pkc.area": "web development",
    "proj.pkc.type": "championship platform",
    "proj.pkc.summary": "Protecsol Karting Cup is the amateur karting championship of Empuriabrava. Calendar, registration and live rankings live in one site I built end to end: database, PHP backend, React frontend and SEO.",
    "proj.pkc.meet3": "2026 season",
    "proj.pkc.alt": "Illustration of the Protecsol Karting Cup website layout",
    "proj.pkc.strip": "How the live site is made",
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Database", "proj.pkc.s1.bottom": "data layer",
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "online", "proj.pkc.s3.name": "Live site", "proj.pkc.s3.bottom": "2026 season",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interface", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibility", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "search & sharing",

    "proj.chess.area": "chess education",
    "proj.chess.type": "learning platform",
    "proj.chess.summary": "A chess learning platform. Courses are built from studies and lines, and the exercises are derived from those lines and their traps. Moves are audited with Stockfish 19. Progress and XP are saved in the browser: no accounts, no backend, no videos.",
    "proj.chess.meet2": "chess platform",
    "proj.chess.alt": "Line drawing of a chess course: a board with a highlighted line and a list of exercises",
    "proj.chess.strip": "How the content is built",
    "proj.chess.s1.top": "content", "proj.chess.s1.name": "Courses", "proj.chess.s1.bottom": "studies and lines",
    "proj.chess.s2.top": "structure", "proj.chess.s2.name": "Chapters", "proj.chess.s2.bottom": "inside each course",
    "proj.chess.s3.top": "content", "proj.chess.s3.name": "Lines", "proj.chess.s3.bottom": "variations and traps",
    "proj.chess.s4.top": "practice", "proj.chess.s4.name": "Exercises", "proj.chess.s4.bottom": "from lines and traps",
    "proj.chess.s5.top": "quality", "proj.chess.s5.name": "Audit", "proj.chess.s5.bottom": "Stockfish 19",

    "proj.uni.area": "student tools",
    "proj.uni.type": "study tools",
    "proj.uni.summary": "Free tools for students taking the PAU, the Spanish university entrance exams. Made to work out grades, weightings and access marks without the spreadsheet.",
    "proj.uni.meet2": "tools for PAU students",
    "proj.uni.alt": "Line drawing of study tools: a grade calculator with input fields and a result",
    "proj.uni.strip": "Scope, in development",
    "proj.uni.fig.price": "free",
    "proj.uni.s1.name": "Grade calculation",
    "proj.uni.s2.name": "Weightings",
    "proj.uni.s3.name": "Cut-off marks",
    "proj.uni.s4.name": "Access simulator",
    "proj.uni.s5.name": "Study utilities",

    "proj.snap.area": "real-time multiplayer",
    "proj.snap.type": "guessing game",
    "proj.snap.summary": "A real-time multiplayer game: players join private rooms and try to guess who sent a photo or video before it disappears.",
    "proj.snap.meet2": "multiplayer game",
    "proj.snap.alt": "Line drawing of a game room: player avatars around a photo that is fading away",
    "proj.snap.strip": "The game loop, in development",
    "proj.snap.fig.rooms": "private",
    "proj.snap.s1.name": "Private room",
    "proj.snap.s2.name": "Photo or video",
    "proj.snap.s3.name": "It disappears",
    "proj.snap.s4.name": "Guess the sender"
  },
  es: {
    "stat.gp": "grandes premios",
    "stat.class": "clasificaciones",
    "stat.cc": "cc de motor",
    "stat.format": "formato",
    "stat.courses": "cursos publicados",
    "stat.prep": "más en preparación",
    "stat.chapters": "capítulos",
    "stat.lines": "líneas",
    "stat.exercises": "ejercicios",
    "stat.framework": "framework",
    "stat.database": "base de datos",
    "stat.audience": "público",
    "stat.price": "precio",
    "stat.runtime": "runtime",
    "stat.realtime": "tiempo real",
    "stat.rooms": "salas",
    "stat.license": "licencia",

    "proj.pkc.area": "desarrollo web",
    "proj.pkc.type": "plataforma de campeonato",
    "proj.pkc.summary": "Protecsol Karting Cup es el campeonato amateur de karting de Empuriabrava. El calendario, las inscripciones y las clasificaciones en directo están en una sola web que he hecho yo de principio a fin: base de datos, backend en PHP, frontend en React y SEO.",
    "proj.pkc.meet3": "temporada 2026",
    "proj.pkc.alt": "Ilustración del diseño de la web de Protecsol Karting Cup",
    "proj.pkc.strip": "Cómo está hecha la web",
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Base de datos", "proj.pkc.s1.bottom": "capa de datos",
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "online", "proj.pkc.s3.name": "Web publicada", "proj.pkc.s3.bottom": "temporada 2026",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interfaz", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibilidad", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "buscadores y redes",

    "proj.chess.area": "ajedrez educativo",
    "proj.chess.type": "plataforma de aprendizaje",
    "proj.chess.summary": "Una plataforma para aprender ajedrez. Los cursos se construyen con estudios y líneas, y los ejercicios salen de esas líneas y de sus trampas. Las jugadas se auditan con Stockfish 19. El progreso y la XP se guardan en el navegador: sin cuentas, sin backend y sin vídeos.",
    "proj.chess.meet2": "plataforma de ajedrez",
    "proj.chess.alt": "Dibujo de un curso de ajedrez: un tablero con una línea resaltada y una lista de ejercicios",
    "proj.chess.strip": "Cómo se construye el contenido",
    "proj.chess.s1.top": "contenido", "proj.chess.s1.name": "Cursos", "proj.chess.s1.bottom": "estudios y líneas",
    "proj.chess.s2.top": "estructura", "proj.chess.s2.name": "Capítulos", "proj.chess.s2.bottom": "dentro de cada curso",
    "proj.chess.s3.top": "contenido", "proj.chess.s3.name": "Líneas", "proj.chess.s3.bottom": "variantes y trampas",
    "proj.chess.s4.top": "práctica", "proj.chess.s4.name": "Ejercicios", "proj.chess.s4.bottom": "de líneas y trampas",
    "proj.chess.s5.top": "calidad", "proj.chess.s5.name": "Auditoría", "proj.chess.s5.bottom": "Stockfish 19",

    "proj.uni.area": "herramientas para estudiantes",
    "proj.uni.type": "herramientas de estudio",
    "proj.uni.summary": "Herramientas gratuitas para estudiantes que se presentan a la PAU (selectividad). Hechas para calcular notas, ponderaciones y notas de acceso sin hojas de cálculo.",
    "proj.uni.meet2": "herramientas para la PAU",
    "proj.uni.alt": "Dibujo de herramientas de estudio: una calculadora de notas con campos y un resultado",
    "proj.uni.strip": "Alcance, en desarrollo",
    "proj.uni.fig.price": "gratis",
    "proj.uni.s1.name": "Cálculo de notas",
    "proj.uni.s2.name": "Ponderaciones",
    "proj.uni.s3.name": "Notas de corte",
    "proj.uni.s4.name": "Simulador de acceso",
    "proj.uni.s5.name": "Utilidades de estudio",

    "proj.snap.area": "multijugador en tiempo real",
    "proj.snap.type": "juego de adivinar",
    "proj.snap.summary": "Un juego multijugador en tiempo real: los jugadores entran en salas privadas e intentan adivinar quién ha enviado una foto o un vídeo antes de que desaparezca.",
    "proj.snap.meet2": "juego multijugador",
    "proj.snap.alt": "Dibujo de una sala de juego: avatares de jugadores alrededor de una foto que se desvanece",
    "proj.snap.strip": "El bucle de juego, en desarrollo",
    "proj.snap.fig.rooms": "privadas",
    "proj.snap.s1.name": "Sala privada",
    "proj.snap.s2.name": "Foto o vídeo",
    "proj.snap.s3.name": "Desaparece",
    "proj.snap.s4.name": "Adivina quién fue"
  },
  ca: {
    "stat.gp": "grans premis",
    "stat.class": "classificacions",
    "stat.cc": "cc de motor",
    "stat.format": "format",
    "stat.courses": "cursos publicats",
    "stat.prep": "més en preparació",
    "stat.chapters": "capítols",
    "stat.lines": "línies",
    "stat.exercises": "exercicis",
    "stat.framework": "framework",
    "stat.database": "base de dades",
    "stat.audience": "públic",
    "stat.price": "preu",
    "stat.runtime": "runtime",
    "stat.realtime": "temps real",
    "stat.rooms": "sales",
    "stat.license": "llicència",

    "proj.pkc.area": "programació web",
    "proj.pkc.type": "plataforma de campionat",
    "proj.pkc.summary": "Protecsol Karting Cup és el campionat amateur de karting d'Empuriabrava. El calendari, les inscripcions i les classificacions en directe són en un sol lloc web que he fet jo de dalt a baix: base de dades, backend en PHP, frontend en React i SEO.",
    "proj.pkc.meet3": "temporada 2026",
    "proj.pkc.alt": "Il·lustració del disseny del lloc web de Protecsol Karting Cup",
    "proj.pkc.strip": "Com està fet el lloc web",
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Base de dades", "proj.pkc.s1.bottom": "capa de dades",
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "en línia", "proj.pkc.s3.name": "Lloc web publicat", "proj.pkc.s3.bottom": "temporada 2026",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interfície", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibilitat", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "cercadors i xarxes",

    "proj.chess.area": "escacs educatius",
    "proj.chess.type": "plataforma d'aprenentatge",
    "proj.chess.summary": "Una plataforma per aprendre escacs. Els cursos es construeixen amb estudis i línies, i els exercicis surten d'aquestes línies i de les seves trampes. Les jugades s'auditen amb Stockfish 19. El progrés i l'XP es desen al navegador: sense comptes, sense backend i sense vídeos.",
    "proj.chess.meet2": "plataforma d'escacs",
    "proj.chess.alt": "Dibuix d'un curs d'escacs: un tauler amb una línia ressaltada i una llista d'exercicis",
    "proj.chess.strip": "Com es construeix el contingut",
    "proj.chess.s1.top": "contingut", "proj.chess.s1.name": "Cursos", "proj.chess.s1.bottom": "estudis i línies",
    "proj.chess.s2.top": "estructura", "proj.chess.s2.name": "Capítols", "proj.chess.s2.bottom": "dins de cada curs",
    "proj.chess.s3.top": "contingut", "proj.chess.s3.name": "Línies", "proj.chess.s3.bottom": "variants i trampes",
    "proj.chess.s4.top": "pràctica", "proj.chess.s4.name": "Exercicis", "proj.chess.s4.bottom": "de línies i trampes",
    "proj.chess.s5.top": "qualitat", "proj.chess.s5.name": "Auditoria", "proj.chess.s5.bottom": "Stockfish 19",

    "proj.uni.area": "eines per a estudiants",
    "proj.uni.type": "eines d'estudi",
    "proj.uni.summary": "Eines gratuïtes per a estudiants que es presenten a la PAU (selectivitat). Fetes per calcular notes, ponderacions i notes d'accés sense fulls de càlcul.",
    "proj.uni.meet2": "eines per a la PAU",
    "proj.uni.alt": "Dibuix d'eines d'estudi: una calculadora de notes amb camps i un resultat",
    "proj.uni.strip": "Abast, en desenvolupament",
    "proj.uni.fig.price": "gratuït",
    "proj.uni.s1.name": "Càlcul de notes",
    "proj.uni.s2.name": "Ponderacions",
    "proj.uni.s3.name": "Notes de tall",
    "proj.uni.s4.name": "Simulador d'accés",
    "proj.uni.s5.name": "Utilitats d'estudi",

    "proj.snap.area": "multijugador en temps real",
    "proj.snap.type": "joc d'endevinar",
    "proj.snap.summary": "Un joc multijugador en temps real: els jugadors entren a sales privades i intenten endevinar qui ha enviat una foto o un vídeo abans que desaparegui.",
    "proj.snap.meet2": "joc multijugador",
    "proj.snap.alt": "Dibuix d'una sala de joc: avatars de jugadors al voltant d'una foto que s'esvaeix",
    "proj.snap.strip": "El bucle de joc, en desenvolupament",
    "proj.snap.fig.rooms": "privades",
    "proj.snap.s1.name": "Sala privada",
    "proj.snap.s2.name": "Foto o vídeo",
    "proj.snap.s3.name": "Desapareix",
    "proj.snap.s4.name": "Endevina qui ha estat"
  }
};


const stringsTimeline = {
  en: {
    "timeline.head1": "from learning",
    "timeline.head2": "to building",
    "timeline.listLabel": "The path so far",
    "timeline.r1.label": "studies",
    "timeline.r1.lead": "Studying DAW.",
    "timeline.r1.body": "I'm studying DAW (web application development) and want to go on to DAM. I come from science, so I like to take a problem apart before I write any code. Martial arts and music gave me discipline.",
    "timeline.r1.alt": "Roadmap drawn as a diagram: DAW now, DAM planned next, on a grid",
    "timeline.r2.label": "skills",
    "timeline.r2.lead": "Grouped by area.",
    "timeline.r2.body": "What I've worked with, and what I'm still trying out.",
    "timeline.r3.label": "languages",
    "timeline.r3.lead": "Five languages.",
    "timeline.r3.body": "Spanish and Catalan are native, English is C1, Italian is upper-intermediate and French intermediate.",
    "timeline.r3.alt": "Five language codes (ES, CA, EN, IT and FR), each above a row of level markers, the fullest for Spanish and Catalan",
    "timeline.r4.label": "frontend",
    "timeline.r4.alt": "Sketch of interface components: a button, a toggle, a slider and a row of cards",
    "timeline.r5.label": "projects",
    "timeline.r5.lead": "Four projects.",
    "timeline.r5.body": "A live championship site, a chess learning platform, study tools for students and a real-time multiplayer game. One is live; three are in development.",
    "timeline.r5.alt": "Four small line drawings, one per project: a website, a chessboard, a calculator and a game room",
    "timeline.r6.label": "exploring",
    "timeline.r7.label": "next",
    "timeline.r7.lead": "What's next.",
    "timeline.r7.body": "I'm looking for work and projects, and after that I'll do DAM. New projects go here once they're official.",   // BORRADOR (revisión de diseño)
    "timeline.r7.alt": "A stylised circuit map seen from above, with one lap lit in red",
    "timeline.art.now": "now",
    "timeline.art.planned": "planned",

    "skills.worked": "worked with",
    "skills.exploring": "exploring",
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Databases",
    "skills.cat.ops": "DevOps & Systems",
    "skills.cat.vcs": "Version control",
    "skills.cat.ai": "AI & workflow",
    "skills.exploringNote": "still learning"
  },
  es: {
    "timeline.head1": "de aprender",
    "timeline.head2": "a construir",
    "timeline.listLabel": "Trayectoria hasta ahora",
    "timeline.r1.label": "estudios",
    "timeline.r1.lead": "Estudio DAW.",
    "timeline.r1.body": "Estudio DAW (Desarrollo de Aplicaciones Web) y quiero seguir con DAM. Vengo de ciencias, así que antes de escribir código me gusta desmontar el problema. Las artes marciales y la música me han dado disciplina.",
    "timeline.r1.alt": "Hoja de ruta dibujada como diagrama: DAW ahora y DAM previsto después, sobre una cuadrícula",
    "timeline.r2.label": "habilidades",
    "timeline.r2.lead": "Agrupadas por áreas.",
    "timeline.r2.body": "Con lo que he trabajado y lo que aún estoy probando.",
    "timeline.r3.label": "idiomas",
    "timeline.r3.lead": "Cinco idiomas.",
    "timeline.r3.body": "Español y catalán son nativos, el inglés es C1, el italiano es de nivel intermedio-alto y el francés, intermedio.",
    "timeline.r3.alt": "Cinco códigos de idioma —ES, CA, EN, IT y FR—, cada uno sobre una fila de marcadores de nivel, la más llena la del español y el catalán",
    "timeline.r4.label": "frontend",
    "timeline.r4.alt": "Boceto de componentes de interfaz: un botón, un interruptor, un deslizador y una fila de tarjetas",
    "timeline.r5.label": "proyectos",
    "timeline.r5.lead": "Cuatro proyectos.",
    "timeline.r5.body": "Una web de campeonato publicada, una plataforma para aprender ajedrez, herramientas de estudio para estudiantes y un juego multijugador en tiempo real. Uno está publicado; tres están en desarrollo.",
    "timeline.r5.alt": "Cuatro pequeños dibujos de líneas, uno por proyecto: una web, un tablero de ajedrez, una calculadora y una sala de juego",
    "timeline.r6.label": "explorando",
    "timeline.r7.label": "siguiente",
    "timeline.r7.lead": "Lo que viene.",
    "timeline.r7.body": "Busco trabajo y proyectos, y después haré DAM. Los proyectos nuevos irán aquí cuando sean oficiales.",   // BORRADOR (revisión de diseño)
    "timeline.r7.alt": "Un mapa estilizado de un circuito visto desde arriba, con una vuelta iluminada en rojo",
    "timeline.art.now": "ahora",
    "timeline.art.planned": "previsto",

    "skills.worked": "trabajado con",
    "skills.exploring": "explorando",
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Bases de datos",
    "skills.cat.ops": "DevOps y sistemas",
    "skills.cat.vcs": "Control de versiones",
    "skills.cat.ai": "IA y flujo de trabajo",
    "skills.exploringNote": "aún aprendiendo"
  },
  ca: {
    "timeline.head1": "d'aprendre",
    "timeline.head2": "a construir",
    "timeline.listLabel": "Trajectòria fins ara",
    "timeline.r1.label": "estudis",
    "timeline.r1.lead": "Estudio DAW.",
    "timeline.r1.body": "Estudio DAW (Desenvolupament d'Aplicacions Web) i vull continuar amb DAM. Vinc de ciències, així que abans d'escriure codi m'agrada desmuntar el problema. Les arts marcials i la música m'han donat disciplina.",
    "timeline.r1.alt": "Full de ruta dibuixat com a diagrama: DAW ara i DAM previst després, sobre una quadrícula",
    "timeline.r2.label": "habilitats",
    "timeline.r2.lead": "Agrupades per àrees.",
    "timeline.r2.body": "Amb el que he treballat i el que encara estic provant.",
    "timeline.r3.label": "idiomes",
    "timeline.r3.lead": "Cinc idiomes.",
    "timeline.r3.body": "Castellà i català són natius, l'anglès és C1, l'italià és de nivell intermedi-alt i el francès, intermedi.",
    "timeline.r3.alt": "Cinc codis d'idioma —ES, CA, EN, IT i FR—, cadascun sobre una fila de marcadors de nivell, la més plena la del castellà i el català",
    "timeline.r4.label": "frontend",
    "timeline.r4.alt": "Esbós de components d'interfície: un botó, un interruptor, un lliscador i una fila de targetes",
    "timeline.r5.label": "projectes",
    "timeline.r5.lead": "Quatre projectes.",
    "timeline.r5.body": "Un lloc web de campionat publicat, una plataforma per aprendre escacs, eines d'estudi per a estudiants i un joc multijugador en temps real. Un està publicat; tres estan en desenvolupament.",
    "timeline.r5.alt": "Quatre petits dibuixos de línies, un per projecte: un lloc web, un tauler d'escacs, una calculadora i una sala de joc",
    "timeline.r6.label": "explorant",
    "timeline.r7.label": "següent",
    "timeline.r7.lead": "El que ve.",
    "timeline.r7.body": "Busco feina i projectes, i després faré DAM. Els projectes nous aniran aquí quan siguin oficials.",   // BORRADOR (revisión de diseño)
    "timeline.r7.alt": "Un mapa estilitzat d'un circuit vist des de dalt, amb una volta il·luminada en vermell",
    "timeline.art.now": "ara",
    "timeline.art.planned": "previst",

    "skills.worked": "treballat amb",
    "skills.exploring": "explorant",
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Bases de dades",
    "skills.cat.ops": "DevOps i sistemes",
    "skills.cat.vcs": "Control de versions",
    "skills.cat.ai": "IA i flux de treball",
    "skills.exploringNote": "encara aprenent"
  }
};


const stringsPaddock = {
  en: {
    "paddock.head1": "inside the",
    "paddock.head2": "projects",
    "paddock.tabs.label": "Choose a project",
    "paddock.cta": "visit live site",
    "paddock.credit": "Shown with the permission of Protecsol."
  },
  es: {
    "paddock.head1": "dentro de los",
    "paddock.head2": "proyectos",
    "paddock.tabs.label": "Elige un proyecto",
    "paddock.cta": "visitar la web",
    "paddock.credit": "Se muestra con permiso de Protecsol."
  },
  ca: {
    "paddock.head1": "dins dels",
    "paddock.head2": "projectes",
    "paddock.tabs.label": "Tria un projecte",
    "paddock.cta": "visita el lloc web",
    "paddock.credit": "Es mostra amb permís de Protecsol."
  }
};


const stringsFooter = {
  en: {
    "footer.logo.alt": "Enric Masella",
    "footer.head1": "enric",
    "footer.head2": "masella",
    "footer.nav.label": "Page sections",
    "footer.fig.alt": "Stylised 3D portrait of Enric Masella",
    "footer.copy": "© 2026 Enric Masella. All rights reserved.",
    "footer.credit": "Made in Girona.",
    "footer.cta": "say hello",
    "footer.social.github": "github",
    "footer.social.inst": "instagram",
    "footer.social.li": "linkedin"
  },
  es: {
    "footer.logo.alt": "Enric Masella",
    "footer.head1": "enric",
    "footer.head2": "masella",
    "footer.nav.label": "Secciones de la página",
    "footer.fig.alt": "Retrato 3D estilizado de Enric Masella",
    "footer.copy": "© 2026 Enric Masella. Todos los derechos reservados.",
    "footer.credit": "Hecho en Girona.",
    "footer.cta": "escríbeme",
    "footer.social.github": "github",
    "footer.social.inst": "instagram",
    "footer.social.li": "linkedin"
  },
  ca: {
    "footer.logo.alt": "Enric Masella",
    "footer.head1": "enric",
    "footer.head2": "masella",
    "footer.nav.label": "Seccions de la pàgina",
    "footer.fig.alt": "Retrat 3D estilitzat d'Enric Masella",
    "footer.copy": "© 2026 Enric Masella. Tots els drets reservats.",
    "footer.credit": "Fet a Girona.",
    "footer.cta": "escriu-me",
    "footer.social.github": "github",
    "footer.social.inst": "instagram",
    "footer.social.li": "linkedin"
  }
};


// ─────────────────────────────────────────────────────────────────
// Vuelo (ronda 5): rótulos del retrato, anillo de proyectos, constelación, avisos
// ─────────────────────────────────────────────────────────────────
const stringsWorld = {
  en: {
    "hint.scroll": "scroll to go on",
    "hint.swipe": "swipe up to go on",
    "hint.modes": "scroll to see the modes",   // BORRADOR (ronda 25): revisar copy
    "hint.modesSwipe": "swipe up to see the modes",   // BORRADOR
    "hint.aria": "scroll down, or press here to go on",
    "back.worlds.aria": "back to the selector of worlds",
    "mode.btn": "mode",
    "mode.aria": "change the mode: experience, simple or chat",
    "mode.head": "pick a mode",
    "mode.exp": "experience",
    "mode.here": "you are here",
    "mode.simple": "simple",
    "mode.simple.s": "one plain page",
    "mode.chat": "chat",
    "mode.chat.s": "ask me anything",
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "work and projects",   // BORRADOR (revisión de diseño)
    "about.langs.more": "IT upper-intermediate, FR intermediate",
    "about.me.head1": "a bit more",
    "about.me.head2": "about me",
    "about.me.label": "who",
    "about.me.lead": "I'm Enric, NK online. I'm from Girona and I'm learning to be a full-stack developer. One project is live and three are in development.",
    "about.me.f1.label": "background",
    "about.me.f1": "I come from science: I take a problem apart before I solve it.",
    "about.me.f2.label": "discipline",
    "about.me.f2": "Martial arts and music gave me focus and routine.",
    "about.me.f3.label": "off the keyboard",
    "about.me.f3": "F1, karting, games and retro terminals, which is why this site looks like one.",
    "ring.title": "four projects, one already live",   // BORRADOR (titular de trabajo)
    "ring.hint": "each segment of the ring is one project. pick one to see what it is and how it is made.",
    "ring.core": "{n} projects",
    "sys.head": "worlds",
    "sys.enter": "enter",
    "sys.go": "go there",
    "ring.close": "close",
    "ring.aria": "Project details",
    "ring.open": "open {name}",
    "art.pkc": "live standings",
    "art.chess": "lines & exercises",
    "art.uni": "access marks",
    "art.snap": "private room",
    "proj.pkc.blurb": "The amateur karting championship of Empuriabrava. Calendar, registration and live rankings in one site I built end to end.",
    "proj.chess.blurb": "A chess learning platform. Courses are built from studies and lines; exercises come from those lines and their traps, audited with Stockfish 19.",
    "proj.uni.blurb": "Free tools for students taking the PAU, the Spanish university entrance exams: grades, weightings and access marks without the spreadsheet.",
    "proj.snap.blurb": "Players join private rooms and try to guess who sent a photo or video before it disappears. Real time.",
    "common.copy": "copy",
    "common.cv": "download CV (PDF)",
    "common.copied": "copied",
    "common.copyFail": "select + ctrl c",
    "skills.note.near": "bright, near: worked with.",
    "skills.note.far": "dim, far: exploring.",
    "skills.hoverHint": "hover a skill to light it, click to focus it, drag to turn",
    "skills.title": "my stack",   // BORRADOR (revisión de diseño)
    "proj.how": "how it is made",
    "skills.tapHint": "tap a point or a group to focus it",
    "skills.usedIn": "used in"
  },
  es: {
    "hint.scroll": "desplázate para seguir",
    "hint.swipe": "desliza hacia arriba para seguir",
    "hint.modes": "desplázate para ver los modos",   // BORRADOR (ronda 25)
    "hint.modesSwipe": "desliza hacia arriba para ver los modos",   // BORRADOR
    "hint.aria": "desplázate hacia abajo, o pulsa aquí para avanzar",
    "back.worlds.aria": "volver al selector de mundos",
    "mode.btn": "modo",
    "mode.aria": "cambiar de modo: experiencia, simple o chat",
    "mode.head": "elige un modo",
    "mode.exp": "experiencia",
    "mode.here": "estás aquí",
    "mode.simple": "simple",
    "mode.simple.s": "una página sencilla",
    "mode.chat": "chat",
    "mode.chat.s": "pregúntame",
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "trabajo y proyectos",   // BORRADOR (revisión de diseño)
    "about.langs.more": "IT intermedio alto, FR intermedio",
    "about.me.head1": "un poco más",
    "about.me.head2": "sobre mí",
    "about.me.label": "quién",
    "about.me.lead": "Soy Enric, NK en internet. Soy de Girona y estoy aprendiendo a ser desarrollador full-stack. Tengo un proyecto publicado y tres en desarrollo.",
    "about.me.f1.label": "base",
    "about.me.f1": "Vengo de ciencias: desmonto el problema antes de resolverlo.",
    "about.me.f2.label": "disciplina",
    "about.me.f2": "Las artes marciales y la música me han dado foco y constancia.",
    "about.me.f3.label": "fuera del teclado",
    "about.me.f3": "F1, karting, videojuegos y terminales retro; por eso esta web parece una.",
    "ring.title": "cuatro proyectos, uno ya publicado",   // BORRADOR (titular de trabajo)
    "ring.hint": "cada segmento del anillo es un proyecto. elige uno para ver qué es y cómo está hecho.",
    "ring.core": "{n} proyectos",
    "sys.head": "mundos",
    "sys.enter": "entrar",
    "sys.go": "ir allí",
    "ring.close": "cerrar",
    "ring.aria": "Detalles del proyecto",
    "ring.open": "abrir {name}",
    "art.pkc": "clasificación en directo",
    "art.chess": "líneas y ejercicios",
    "art.uni": "notas de acceso",
    "art.snap": "sala privada",
    "proj.pkc.blurb": "El campeonato amateur de karting de Empuriabrava. Calendario, inscripciones y clasificaciones en directo en una sola web que he hecho yo de principio a fin.",
    "proj.chess.blurb": "Una plataforma para aprender ajedrez. Los cursos se construyen con estudios y líneas; los ejercicios salen de esas líneas y sus trampas, auditados con Stockfish 19.",
    "proj.uni.blurb": "Herramientas gratuitas para estudiantes de la PAU: notas, ponderaciones y notas de acceso sin hojas de cálculo.",
    "proj.snap.blurb": "Los jugadores entran en salas privadas e intentan adivinar quién ha enviado una foto o un vídeo antes de que desaparezca. En tiempo real.",
    "common.copy": "copiar",
    "common.cv": "descargar CV (PDF)",
    "common.copied": "copiado",
    "common.copyFail": "selecciona + ctrl c",
    "skills.note.near": "brillante y cerca: trabajado con.",
    "skills.note.far": "tenue y lejos: explorando.",
    "skills.hoverHint": "pasa el cursor por una habilidad para iluminarla, haz clic para enfocarla, arrastra para girar",
    "skills.title": "mi stack",   // BORRADOR (revisión de diseño)
    "proj.how": "cómo está hecho",
    "skills.tapHint": "toca un punto o un grupo para enfocarlo",
    "skills.usedIn": "usado en"
  },
  ca: {
    "hint.scroll": "desplaça't per seguir",
    "hint.swipe": "llisca cap amunt per seguir",
    "hint.modes": "desplaça't per veure els modes",   // BORRADOR (ronda 25)
    "hint.modesSwipe": "llisca cap amunt per veure els modes",   // BORRADOR
    "hint.aria": "desplaça't cap avall, o prem aquí per avançar",
    "back.worlds.aria": "tornar al selector de móns",
    "mode.btn": "mode",
    "mode.aria": "canviar de mode: experiència, simple o xat",
    "mode.head": "tria un mode",
    "mode.exp": "experiència",
    "mode.here": "ets aquí",
    "mode.simple": "simple",
    "mode.simple.s": "una pàgina senzilla",
    "mode.chat": "xat",
    "mode.chat.s": "pregunta'm",
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "feina i projectes",   // BORRADOR (revisión de diseño)
    "about.langs.more": "IT intermedi alt, FR intermedi",
    "about.me.head1": "una mica més",
    "about.me.head2": "sobre mi",
    "about.me.label": "qui",
    "about.me.lead": "Sóc l'Enric, NK a internet. Sóc de Girona i estic aprenent a ser desenvolupador full-stack. Tinc un projecte publicat i tres en desenvolupament.",
    "about.me.f1.label": "base",
    "about.me.f1": "Vinc de ciències: desmunto el problema abans de resoldre'l.",
    "about.me.f2.label": "disciplina",
    "about.me.f2": "Les arts marcials i la música m'han donat focus i constància.",
    "about.me.f3.label": "fora del teclat",
    "about.me.f3": "F1, karting, videojocs i terminals retro; per això aquesta web sembla una.",
    "ring.title": "quatre projectes, un ja publicat",   // BORRADOR (titular de trabajo)
    "ring.hint": "cada segment de l'anell és un projecte. tria'n un per veure què és i com està fet.",
    "ring.core": "{n} projectes",
    "sys.head": "mons",
    "sys.enter": "entrar",
    "sys.go": "anar-hi",
    "ring.close": "tancar",
    "ring.aria": "Detalls del projecte",
    "ring.open": "obrir {name}",
    "art.pkc": "classificació en directe",
    "art.chess": "línies i exercicis",
    "art.uni": "notes d'accés",
    "art.snap": "sala privada",
    "proj.pkc.blurb": "El campionat amateur de karting d'Empuriabrava. Calendari, inscripcions i classificacions en directe en un sol lloc web que he fet jo de dalt a baix.",
    "proj.chess.blurb": "Una plataforma per aprendre escacs. Els cursos es construeixen amb estudis i línies; els exercicis surten d'aquestes línies i les seves trampes, auditats amb Stockfish 19.",
    "proj.uni.blurb": "Eines gratuïtes per a estudiants de la PAU: notes, ponderacions i notes d'accés sense fulls de càlcul.",
    "proj.snap.blurb": "Els jugadors entren a sales privades i intenten endevinar qui ha enviat una foto o un vídeo abans que desaparegui. En temps real.",
    "common.copy": "copia",
    "common.cv": "descarrega el CV (PDF)",
    "common.copied": "copiat",
    "common.copyFail": "selecciona + ctrl c",
    "skills.note.near": "brillant i a prop: treballat amb.",
    "skills.note.far": "tènue i lluny: explorant.",
    "skills.hoverHint": "passa el cursor per una habilitat per il·luminar-la, fes clic per enfocar-la, arrossega per girar",
    "skills.title": "el meu stack",   // BORRADOR (revisión de diseño)
    "proj.how": "com està fet",
    "skills.tapHint": "toca un punt o un grup per enfocar-lo",
    "skills.usedIn": "usat a"
  }
};

// Registro automático de todos los textos (main.js no registra nada más).
// ─────────────────────────────────────────────────────────────────
// Modo simple (ronda 9): botón de la hero y página simple.html
// ─────────────────────────────────────────────────────────────────
const stringsSimple = {
  en: {
    "simple.btn": "simple mode",
    "simple.hint": "Everything on one page, without effects.",
    "simple.hud": "simple",
    "simple.aria": "Open the simple version of this portfolio",
    "simple.title": "Enric Masella, simple mode",
    "simple.desc": "Enric Masella's portfolio in a plain, quick-to-read version: about, projects, skills and contact on one page.",
    "simple.full": "full experience",
    "simple.full.aria": "Go to the full interactive experience",
    "simple.glance": "at a glance",
    "simple.k.base": "based in",
    "simple.k.study": "studying",
    "simple.k.seek": "looking for",
    "simple.k.projects": "projects",
    "simple.k.langs": "languages",
    "simple.k.mail": "email",
    "simple.v.study": "DAW (Web Application Development) now, DAM planned",
    "simple.v.projects": "4: 1 live, 3 in development",
    "simple.v.langs": "Spanish and Catalan native, English C1, Italian upper-intermediate, French intermediate",
    "simple.top": "back to top",
    "simple.nav": "Sections"
  },
  es: {
    "simple.btn": "modo simple",
    "simple.hint": "Todo en una página, sin efectos.",
    "simple.hud": "simple",
    "simple.aria": "Abrir la versión simple de este portfolio",
    "simple.title": "Enric Masella, modo simple",
    "simple.desc": "El portfolio de Enric Masella en una versión sencilla y rápida de leer: sobre mí, proyectos, habilidades y contacto en una sola página.",
    "simple.full": "experiencia completa",
    "simple.full.aria": "Ir a la experiencia interactiva completa",
    "simple.glance": "de un vistazo",
    "simple.k.base": "ubicación",
    "simple.k.study": "estudia",
    "simple.k.seek": "busca",
    "simple.k.projects": "proyectos",
    "simple.k.langs": "idiomas",
    "simple.k.mail": "email",
    "simple.v.study": "DAW (Desarrollo de Aplicaciones Web) ahora, DAM previsto",
    "simple.v.projects": "4: 1 publicado, 3 en desarrollo",
    "simple.v.langs": "Español y catalán nativos, inglés C1, italiano intermedio-alto, francés intermedio",
    "simple.top": "volver arriba",
    "simple.nav": "Secciones"
  },
  ca: {
    "simple.btn": "mode simple",
    "simple.hint": "Tot en una pàgina, sense efectes.",
    "simple.hud": "simple",
    "simple.aria": "Obrir la versió simple d'aquest portfolio",
    "simple.title": "Enric Masella, mode simple",
    "simple.desc": "El portfolio d'Enric Masella en una versió senzilla i ràpida de llegir: sobre mi, projectes, habilitats i contacte en una sola pàgina.",
    "simple.full": "experiència completa",
    "simple.full.aria": "Anar a l'experiència interactiva completa",
    "simple.glance": "d'un cop d'ull",
    "simple.k.base": "ubicació",
    "simple.k.study": "estudia",
    "simple.k.seek": "busca",
    "simple.k.projects": "projectes",
    "simple.k.langs": "idiomes",
    "simple.k.mail": "email",
    "simple.v.study": "DAW (Desenvolupament d'Aplicacions Web) ara, DAM previst",
    "simple.v.projects": "4: 1 publicat, 3 en desenvolupament",
    "simple.v.langs": "Castellà i català natius, anglès C1, italià intermedi-alt, francès intermedi",
    "simple.top": "tornar a dalt",
    "simple.nav": "Seccions"
  }
};

// Landing (ronda 11): selector de modos, explicación de cada modo y confirmación.
// Los nombres «modo simple» y su frase salen de simple.btn / simple.hint (arriba). Borrador de copy: revisar.
const stringsStage = {
  en: {
    "stage.pick": "choose how to explore",
    "stage.enter": "enter",
    "stage.chosen": "you chose",
    "stage.exp.name": "experience mode",
    "stage.exp.hint": "The portfolio as a 3D flight.",
    "stage.exp.desc": "You scroll and the camera moves from one section to the next.",
    "stage.exp.t1": "3d flight",
    "stage.exp.t2": "scroll to move",
    "stage.exp.t3": "interactive skills",
    "stage.simple.desc": "One page with everything: who I am, what I've built and how to reach me. No animations, so it loads fast on any device.",
    "stage.simple.t1": "no effects",
    "stage.simple.t2": "one page",
    "stage.simple.t3": "quick to read",
    "stage.chat.name": "chat mode",
    "stage.chat.hint": "Ask what you want to know.",
    "stage.chat.desc": "Something guards this site. Ask it about my projects, my stack or when I'm available. It answers, but it bites.",   // BORRADOR (ronda 31: ???)
    "stage.chat.t1": "ask anything",
    "stage.chat.t2": "short answers",
    "stage.chat.t3": "real data only",
    "stage.soon": "soon",
    "stage.chat.soon": "This mode is not ready yet. For now, pick another one.",
    "stage.chat.back": "back to the modes",
    "stage.home": "start",
    "stage.home.aria": "Back to the start, to choose how to explore again",
    "chat.h": "???",   // BORRADOR (ronda 31: ???)
    "chat.logLabel": "conversation",
    "chat.sugLabel": "questions to try",
    "chat.label": "your question",
    "chat.ph": "ask it something, if you dare",   // BORRADOR (ronda 31: ???)
    "chat.send": "ask",
    "chat.privacy": "Answers come from this site's data. What you type stays in your browser.",
    "chat.me": "???",   // BORRADOR (ronda 31: ???)
    "chat.you": "you",
    "chat.hi": "So you woke ???. Ask about the human: his projects, his stack, his CV or how to find him. Be quick, mortal.",   // BORRADOR (ronda 31: ???)
    "chat.s1": "what have you built?",
    "chat.s2": "what's your stack?",
    "chat.s3": "how can I reach you?",
    "chat.s4": "can I see your CV?",
    "chat.r.projects": "{n} creations of the human, {live} already loose in the world. Look, and tremble:",   // BORRADOR (ronda 31: ???)
    "chat.r.skills": "His arsenal. What he already wields:",   // BORRADOR (ronda 31: ???)
    "chat.r.exploring": "What he is still learning to tame",   // BORRADOR (ronda 31: ???)
    "chat.r.contact": "You want to summon him? These are his seals. Email is the fastest:",   // BORRADOR (ronda 31: ???)
    "chat.r.cv": "His scroll. Read all of it, or do not come back:",   // BORRADOR (ronda 31: ???)
    "chat.r.avail": "The human is looking for work and projects. If you want him, come for him before the others do.",   // BORRADOR (revisión de diseño)
    "chat.r.langs": "The tongues the human speaks:",   // BORRADOR (ronda 31: ???)
    "chat.r.none": "That does not matter to ???. Ask about the human: his projects, his stack, his CV or how to reach him.",   // BORRADOR (ronda 31: ???)
    "chat.ai": "Answered by your browser's on-device AI from this site's data. It can be wrong.",
    "chat.history": "history",   // BORRADOR (ronda 31: ???)
    "boss.hi2": "You again. Ask, and do not waste my eternity.",   // BORRADOR (ronda 31: ???)
    "boss.project": "{name}. A work of the human. Look, do not touch.",   // BORRADOR (ronda 31: ???)
    "boss.about": "The human is called Enric. I guard his work; you are only visiting.",   // BORRADOR (ronda 31: ???)
    "boss.rude1": "You dare? Watch your tongue, mortal, or it burns. Now ask something worth my time.",   // BORRADOR (ronda 31: ???)
    "boss.rude2": "ENOUGH. Ask properly or burn with the rest.",   // BORRADOR (ronda 31: ???)
    "boss.laugh": "HA. HA. HA. Having fun? So am I, watching you stuck in here.",   // BORRADOR (ronda 31: ???)
    "boss.name": "My name? You will never know it. To you I am ???.",   // BORRADOR (ronda 31: ???)
    "boss.thanks": "Do not thank me. Thank the human.",   // BORRADOR (ronda 31: ???)
    "boss.hello": "Spare me the greetings. Ask.",   // BORRADOR (ronda 31: ???)
    "boss.ai": "the browser's AI spoke through ???",   // BORRADOR (ronda 31: ???)
    "boss.skip": "[esc] skip",   // BORRADOR (ronda 34)
    "boss.skipT": "tap to skip",   // BORRADOR (ronda 34)
    "chat.sound": "sound",   // BORRADOR (ronda 34)
    "boss.warn": "something approaches",   // BORRADOR (ronda 37)
    "boss.title": "guardian of the portfolio",   // BORRADOR (ronda 37)
    "chat.about": "tell me about {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "is he looking for work?",   // BORRADOR (revisión de diseño)
    "chat.s6": "who is Enric?",   // BORRADOR (chat nuevo)
    "chat.how": "Every answer costs it life. Tear out its {n} secrets and the human is yours.",   // BORRADOR (chat nuevo)
    "chat.left": "{n} secrets left",   // BORRADOR (chat nuevo)
    "chat.left1": "1 secret left",   // BORRADOR (chat nuevo)
    "chat.left0": "defenceless",   // BORRADOR (chat nuevo)
    "chat.final": "land the final blow",   // BORRADOR (chat nuevo)
    "boss.fall": "Enough. You know everything. The human is yours: write to him.",   // BORRADOR (chat nuevo)
    "boss.beaten": "defeated",   // BORRADOR (chat nuevo)
    "nf.h": "page not found",   // BORRADOR (404)
    "nf.say": "There is nothing here, mortal. ??? has already eaten this page.",   // BORRADOR (404)
    "nf.pick": "go back while you can",   // BORRADOR (404)
    "shot.title": "screenshots",   // BORRADOR (capturas)
    "shot.open": "see screenshots",   // BORRADOR (capturas)
    "shot.prev": "previous",   // BORRADOR (capturas)
    "shot.next": "next",   // BORRADOR (capturas)
    "shot.close": "close",   // BORRADOR (capturas)
    "shot.pkc.1": "The home page",   // BORRADOR (capturas)
    "shot.pkc.2": "The season's calendar, one poster for each grand prix",   // BORRADOR (capturas)
    "shot.chess.1": "Studying an opening, move by move",   // BORRADOR (capturas)
    "shot.chess.2": "The home page",   // BORRADOR (capturas)
    "shot.uni.1": "The home page, with the official cut-off marks",   // BORRADOR (capturas)
    "shot.uni.2": "The simulator: which degrees a mark gets you into",   // BORRADOR (capturas)
    "shot.snap.1": "A round, whose photo it was and the final ranking (test game)",   // BORRADOR (capturas)
    "shot.snap.2": "The room, your photos and the vote (test game)"   // BORRADOR (capturas)
  },
  es: {
    "stage.pick": "elige cómo explorar",
    "stage.enter": "entrar",
    "stage.chosen": "has elegido",
    "stage.exp.name": "modo experience",
    "stage.exp.hint": "El portfolio como un vuelo en 3D.",
    "stage.exp.desc": "Haces scroll y la cámara pasa de una sección a la siguiente.",
    "stage.exp.t1": "vuelo 3d",
    "stage.exp.t2": "scroll para moverte",
    "stage.exp.t3": "habilidades interactivas",
    "stage.simple.desc": "Una página con todo: quién soy, qué he hecho y cómo contactarme. Sin animaciones, así que carga rápido en cualquier dispositivo.",
    "stage.simple.t1": "sin efectos",
    "stage.simple.t2": "una página",
    "stage.simple.t3": "rápido de leer",
    "stage.chat.name": "modo chat",
    "stage.chat.hint": "Pregunta lo que quieras saber.",
    "stage.chat.desc": "Algo guarda esta web. Pregúntale por mis proyectos, mi stack o mi disponibilidad. Contesta, pero muerde.",   // BORRADOR (ronda 31: ???)
    "stage.chat.t1": "pregunta lo que quieras",
    "stage.chat.t2": "respuestas cortas",
    "stage.chat.t3": "solo datos reales",
    "stage.soon": "pronto",
    "stage.chat.soon": "Este modo todavía no está listo. Por ahora, elige otro.",
    "stage.chat.back": "volver a los modos",
    "stage.home": "inicio",
    "stage.home.aria": "Volver al inicio, para elegir cómo explorar otra vez",
    "chat.h": "???",   // BORRADOR (ronda 31: ???)
    "chat.logLabel": "conversación",
    "chat.sugLabel": "preguntas para probar",
    "chat.label": "tu pregunta",
    "chat.ph": "pregúntale algo, si te atreves",   // BORRADOR (ronda 31: ???)
    "chat.send": "preguntar",
    "chat.privacy": "Las respuestas salen de los datos de esta web. Lo que escribes se queda en tu navegador.",
    "chat.me": "???",   // BORRADOR (ronda 31: ???)
    "chat.you": "tú",
    "chat.hi": "Así que has despertado a ???. Pregunta por el humano: sus proyectos, su stack, su CV o cómo encontrarlo. Rápido, mortal.",   // BORRADOR (ronda 31: ???)
    "chat.s1": "¿qué has hecho?",
    "chat.s2": "¿qué stack usas?",
    "chat.s3": "¿cómo te contacto?",
    "chat.s4": "¿puedo ver tu CV?",
    "chat.r.projects": "{n} creaciones del humano, {live} ya suelta por el mundo. Mira y tiembla:",   // BORRADOR (ronda 31: ???)
    "chat.r.skills": "Su arsenal. Lo que ya domina:",   // BORRADOR (ronda 31: ???)
    "chat.r.exploring": "Lo que aún aprende a domar",   // BORRADOR (ronda 31: ???)
    "chat.r.contact": "¿Quieres invocarlo? Estos son sus sellos. El correo es lo más rápido:",   // BORRADOR (ronda 31: ???)
    "chat.r.cv": "Su pergamino. Léelo entero o no vuelvas:",   // BORRADOR (ronda 31: ???)
    "chat.r.avail": "El humano busca trabajo y proyectos. Si lo quieres, ven a por él antes que los demás.",   // BORRADOR (revisión de diseño)
    "chat.r.langs": "Las lenguas que habla el humano:",   // BORRADOR (ronda 31: ???)
    "chat.r.none": "Eso a ??? no le importa. Pregunta por el humano: sus proyectos, su stack, su CV o cómo contactarlo.",   // BORRADOR (ronda 31: ???)
    "chat.ai": "Respondido por la IA local de tu navegador con los datos de esta web. Puede equivocarse.",
    "chat.history": "historial",   // BORRADOR (ronda 31: ???)
    "boss.hi2": "Otra vez tú. Pregunta, y no me hagas perder la eternidad.",   // BORRADOR (ronda 31: ???)
    "boss.project": "{name}. Obra del humano. Mira, pero no toques.",   // BORRADOR (ronda 31: ???)
    "boss.about": "El humano se llama Enric. Yo guardo su obra; tú solo estás de visita.",   // BORRADOR (ronda 31: ???)
    "boss.rude1": "¿Te atreves? Cuida esa lengua, mortal, o arderá. Ahora pregunta algo que valga la pena.",   // BORRADOR (ronda 31: ???)
    "boss.rude2": "BASTA. Pregunta como es debido o arde con los demás.",   // BORRADOR (ronda 31: ???)
    "boss.laugh": "JA. JA. JA. ¿Te diviertes? Yo también, viéndote aquí atrapado.",   // BORRADOR (ronda 31: ???)
    "boss.name": "¿Mi nombre? Nunca lo sabrás. Para ti soy ???.",   // BORRADOR (ronda 31: ???)
    "boss.thanks": "No me des las gracias. Dáselas al humano.",   // BORRADOR (ronda 31: ???)
    "boss.hello": "Ahórrate los saludos. Pregunta.",   // BORRADOR (ronda 31: ???)
    "boss.ai": "la IA de tu navegador habló a través de ???",   // BORRADOR (ronda 31: ???)
    "boss.skip": "[esc] saltar",   // BORRADOR (ronda 34)
    "boss.skipT": "toca para saltar",   // BORRADOR (ronda 34)
    "chat.sound": "sonido",   // BORRADOR (ronda 34)
    "boss.warn": "algo se acerca",   // BORRADOR (ronda 37)
    "boss.title": "guardián del portafolio",   // BORRADOR (ronda 37)
    "chat.about": "háblame de {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "¿busca trabajo?",   // BORRADOR (revisión de diseño)
    "chat.s6": "¿quién es Enric?",   // BORRADOR (chat nuevo)
    "chat.how": "Cada respuesta le quita vida. Arráncale sus {n} secretos y el humano es tuyo.",   // BORRADOR (chat nuevo)
    "chat.left": "le quedan {n} secretos",   // BORRADOR (chat nuevo)
    "chat.left1": "le queda 1 secreto",   // BORRADOR (chat nuevo)
    "chat.left0": "indefenso",   // BORRADOR (chat nuevo)
    "chat.final": "dar el golpe final",   // BORRADOR (chat nuevo)
    "boss.fall": "Basta. Ya lo sabes todo. El humano es tuyo: escríbele.",   // BORRADOR (chat nuevo)
    "boss.beaten": "vencido",   // BORRADOR (chat nuevo)
    "nf.h": "página no encontrada",   // BORRADOR (404)
    "nf.say": "Aquí no hay nada, mortal. ??? ya se ha comido esta página.",   // BORRADOR (404)
    "nf.pick": "vuelve mientras puedas",   // BORRADOR (404)
    "shot.title": "capturas",   // BORRADOR (capturas)
    "shot.open": "ver capturas",   // BORRADOR (capturas)
    "shot.prev": "anterior",   // BORRADOR (capturas)
    "shot.next": "siguiente",   // BORRADOR (capturas)
    "shot.close": "cerrar",   // BORRADOR (capturas)
    "shot.pkc.1": "La portada",   // BORRADOR (capturas)
    "shot.pkc.2": "El calendario de la temporada, con un cartel para cada gran premio",   // BORRADOR (capturas)
    "shot.chess.1": "El estudio de una apertura, jugada a jugada",   // BORRADOR (capturas)
    "shot.chess.2": "La portada",   // BORRADOR (capturas)
    "shot.uni.1": "La portada, con las notas de corte oficiales",   // BORRADOR (capturas)
    "shot.uni.2": "El simulador: en qué carreras entras con tu nota",   // BORRADOR (capturas)
    "shot.snap.1": "Una ronda, de quién era la foto y la clasificación final (partida de prueba)",   // BORRADOR (capturas)
    "shot.snap.2": "La sala, tus fotos y el voto (partida de prueba)"   // BORRADOR (capturas)
  },
  ca: {
    "stage.pick": "tria com explorar",
    "stage.enter": "entrar",
    "stage.chosen": "has triat",
    "stage.exp.name": "mode experience",
    "stage.exp.hint": "El portfolio com un vol en 3D.",
    "stage.exp.desc": "Fas scroll i la càmera passa d'una secció a la següent.",
    "stage.exp.t1": "vol 3d",
    "stage.exp.t2": "scroll per moure't",
    "stage.exp.t3": "habilitats interactives",
    "stage.simple.desc": "Una pàgina amb tot: qui sóc, què he fet i com contactar-me. Sense animacions, així que carrega ràpid a qualsevol dispositiu.",
    "stage.simple.t1": "sense efectes",
    "stage.simple.t2": "una pàgina",
    "stage.simple.t3": "ràpid de llegir",
    "stage.chat.name": "mode chat",
    "stage.chat.hint": "Pregunta el que vulguis saber.",
    "stage.chat.desc": "Alguna cosa guarda aquesta web. Pregunta-li pels meus projectes, el meu stack o la meva disponibilitat. Contesta, però mossega.",   // BORRADOR (ronda 31: ???)
    "stage.chat.t1": "pregunta el que vulguis",
    "stage.chat.t2": "respostes curtes",
    "stage.chat.t3": "només dades reals",
    "stage.soon": "aviat",
    "stage.chat.soon": "Aquest mode encara no està llest. De moment, tria'n un altre.",
    "stage.chat.back": "tornar als modes",
    "stage.home": "inici",
    "stage.home.aria": "Tornar a l'inici, per triar com explorar un altre cop",
    "chat.h": "???",   // BORRADOR (ronda 31: ???)
    "chat.logLabel": "conversa",
    "chat.sugLabel": "preguntes per provar",
    "chat.label": "la teva pregunta",
    "chat.ph": "pregunta-li alguna cosa, si t'atreveixes",   // BORRADOR (ronda 31: ???)
    "chat.send": "preguntar",
    "chat.privacy": "Les respostes surten de les dades d'aquesta web. El que escrius es queda al teu navegador.",
    "chat.me": "???",   // BORRADOR (ronda 31: ???)
    "chat.you": "tu",
    "chat.hi": "Així que has despertat ???. Pregunta per l'humà: els seus projectes, el seu stack, el seu CV o com trobar-lo. Ràpid, mortal.",   // BORRADOR (ronda 31: ???)
    "chat.s1": "què has fet?",
    "chat.s2": "quin stack fas servir?",
    "chat.s3": "com et contacto?",
    "chat.s4": "puc veure el teu CV?",
    "chat.r.projects": "{n} creacions de l'humà, {live} ja deslliurada pel món. Mira i tremola:",   // BORRADOR (ronda 31: ???)
    "chat.r.skills": "El seu arsenal. El que ja domina:",   // BORRADOR (ronda 31: ???)
    "chat.r.exploring": "El que encara aprèn a domar",   // BORRADOR (ronda 31: ???)
    "chat.r.contact": "Vols invocar-lo? Aquests són els seus segells. El correu és el més ràpid:",   // BORRADOR (ronda 31: ???)
    "chat.r.cv": "El seu pergamí. Llegeix-lo sencer o no tornis:",   // BORRADOR (ronda 31: ???)
    "chat.r.avail": "L'humà busca feina i projectes. Si el vols, vine a buscar-lo abans que els altres.",   // BORRADOR (revisión de diseño)
    "chat.r.langs": "Les llengües que parla l'humà:",   // BORRADOR (ronda 31: ???)
    "chat.r.none": "Això a ??? no li importa. Pregunta per l'humà: els seus projectes, el seu stack, el seu CV o com contactar-lo.",   // BORRADOR (ronda 31: ???)
    "chat.ai": "Respost per la IA local del teu navegador amb les dades d'aquesta web. Es pot equivocar.",
    "chat.history": "historial",   // BORRADOR (ronda 31: ???)
    "boss.hi2": "Tu, una altra vegada. Pregunta, i no em facis perdre l'eternitat.",   // BORRADOR (ronda 31: ???)
    "boss.project": "{name}. Obra de l'humà. Mira, però no toquis.",   // BORRADOR (ronda 31: ???)
    "boss.about": "L'humà es diu Enric. Jo guardo la seva obra; tu només estàs de visita.",   // BORRADOR (ronda 31: ???)
    "boss.rude1": "T'atreveixes? Vigila aquesta llengua, mortal, o cremarà. Ara pregunta alguna cosa que valgui la pena.",   // BORRADOR (ronda 31: ???)
    "boss.rude2": "PROU. Pregunta com cal o crema amb els altres.",   // BORRADOR (ronda 31: ???)
    "boss.laugh": "JA. JA. JA. T'ho passes bé? Jo també, veient-te aquí atrapat.",   // BORRADOR (ronda 31: ???)
    "boss.name": "El meu nom? No el sabràs mai. Per a tu sóc ???.",   // BORRADOR (ronda 31: ???)
    "boss.thanks": "No em donis les gràcies. Dona-les a l'humà.",   // BORRADOR (ronda 31: ???)
    "boss.hello": "Estalvia't les salutacions. Pregunta.",   // BORRADOR (ronda 31: ???)
    "boss.ai": "la IA del teu navegador ha parlat a través de ???",   // BORRADOR (ronda 31: ???)
    "boss.skip": "[esc] saltar",   // BORRADOR (ronda 34)
    "boss.skipT": "toca per saltar",   // BORRADOR (ronda 34)
    "chat.sound": "so",   // BORRADOR (ronda 34)
    "boss.warn": "alguna cosa s'acosta",   // BORRADOR (ronda 37)
    "boss.title": "guardià del portafoli",   // BORRADOR (ronda 37)
    "chat.about": "parla'm de {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "busca feina?",   // BORRADOR (revisión de diseño)
    "chat.s6": "qui és l'Enric?",   // BORRADOR (chat nuevo)
    "chat.how": "Cada resposta li treu vida. Arrenca-li els seus {n} secrets i l'humà és teu.",   // BORRADOR (chat nuevo)
    "chat.left": "li queden {n} secrets",   // BORRADOR (chat nuevo)
    "chat.left1": "li queda 1 secret",   // BORRADOR (chat nuevo)
    "chat.left0": "indefens",   // BORRADOR (chat nuevo)
    "chat.final": "donar el cop final",   // BORRADOR (chat nuevo)
    "boss.fall": "Prou. Ja ho saps tot. L'humà és teu: escriu-li.",   // BORRADOR (chat nuevo)
    "boss.beaten": "vençut",   // BORRADOR (chat nuevo)
    "nf.h": "pàgina no trobada",   // BORRADOR (404)
    "nf.say": "Aquí no hi ha res, mortal. ??? ja s'ha menjat aquesta pàgina.",   // BORRADOR (404)
    "nf.pick": "torna mentre puguis",   // BORRADOR (404)
    "shot.title": "captures",   // BORRADOR (capturas)
    "shot.open": "veure captures",   // BORRADOR (capturas)
    "shot.prev": "anterior",   // BORRADOR (capturas)
    "shot.next": "següent",   // BORRADOR (capturas)
    "shot.close": "tancar",   // BORRADOR (capturas)
    "shot.pkc.1": "La portada",   // BORRADOR (capturas)
    "shot.pkc.2": "El calendari de la temporada, amb un cartell per a cada gran premi",   // BORRADOR (capturas)
    "shot.chess.1": "L'estudi d'una obertura, jugada a jugada",   // BORRADOR (capturas)
    "shot.chess.2": "La portada",   // BORRADOR (capturas)
    "shot.uni.1": "La portada, amb les notes de tall oficials",   // BORRADOR (capturas)
    "shot.uni.2": "El simulador: a quines carreres entres amb la teva nota",   // BORRADOR (capturas)
    "shot.snap.1": "Una ronda, de qui era la foto i la classificació final (partida de prova)",   // BORRADOR (capturas)
    "shot.snap.2": "La sala, les teves fotos i el vot (partida de prova)"   // BORRADOR (capturas)
  }
};


/* round 28: the terminal ("/" or >_). Every line here is a BORRADOR (new copy, not NK's): revisar */
const stringsTerm = {
  en: {
    "term.open": "open the terminal",   // BORRADOR
    "term.title": "terminal",   // BORRADOR
    "term.hello": "type help to see what you can do here. Esc closes.",   // BORRADOR
    "term.help": "commands:",   // BORRADOR
    "term.h.worlds": "go to a world",   // BORRADOR
    "term.h.open": "open a project: {list}",   // BORRADOR
    "term.h.cv": "download my CV",   // BORRADOR
    "term.h.email": "copy my email",   // BORRADOR
    "term.h.links": "github, linkedin, instagram",   // BORRADOR
    "term.h.lang": "change the language: ca, es, en",   // BORRADOR
    "term.h.home": "back to the start",   // BORRADOR
    "term.h.simple": "the simple version of this site",   // BORRADOR
    "term.h.clear": "clear the screen",   // BORRADOR
    "term.h.exit": "close (or Esc)",   // BORRADOR
    "term.flying": "going to {where}…",   // BORRADOR
    "term.opening": "opening {what}…",   // BORRADOR
    "term.copied": "copied: {email}",   // BORRADOR
    "term.nocopy": "my email: {email}",   // BORRADOR
    "term.lang": "language: {lang}",   // BORRADOR
    "term.unknown": "command not found: {cmd}. Type help.",   // BORRADOR
    "term.noproj": "no project called {name}. Try: {list}",   // BORRADOR
    "term.prompt": "command",   // BORRADOR
    "compass.label": "where you are in this world",   // BORRADOR (ronda 28: brújula)
    "compass.part": "part {n} of {total}",   // BORRADOR (ronda 28: brújula)
    "compass.next": "next: {world}"   // BORRADOR (ronda 28: brújula)
  },
  es: {
    "term.open": "abrir la terminal",   // BORRADOR
    "term.title": "terminal",   // BORRADOR
    "term.hello": "escribe help para ver qué puedes hacer aquí. Esc cierra.",   // BORRADOR
    "term.help": "comandos:",   // BORRADOR
    "term.h.worlds": "ir a un mundo",   // BORRADOR
    "term.h.open": "abrir un proyecto: {list}",   // BORRADOR
    "term.h.cv": "descargar mi CV",   // BORRADOR
    "term.h.email": "copiar mi correo",   // BORRADOR
    "term.h.links": "github, linkedin, instagram",   // BORRADOR
    "term.h.lang": "cambiar el idioma: ca, es, en",   // BORRADOR
    "term.h.home": "volver al inicio",   // BORRADOR
    "term.h.simple": "la versión simple de esta web",   // BORRADOR
    "term.h.clear": "limpiar la pantalla",   // BORRADOR
    "term.h.exit": "cerrar (o Esc)",   // BORRADOR
    "term.flying": "yendo a {where}…",   // BORRADOR
    "term.opening": "abriendo {what}…",   // BORRADOR
    "term.copied": "copiado: {email}",   // BORRADOR
    "term.nocopy": "mi correo: {email}",   // BORRADOR
    "term.lang": "idioma: {lang}",   // BORRADOR
    "term.unknown": "comando no encontrado: {cmd}. Escribe help.",   // BORRADOR
    "term.noproj": "no hay ningún proyecto llamado {name}. Prueba: {list}",   // BORRADOR
    "term.prompt": "comando",   // BORRADOR
    "compass.label": "dónde estás en este mundo",   // BORRADOR (ronda 28: brújula)
    "compass.part": "parte {n} de {total}",   // BORRADOR (ronda 28: brújula)
    "compass.next": "siguiente: {world}"   // BORRADOR (ronda 28: brújula)
  },
  ca: {
    "term.open": "obrir el terminal",   // BORRADOR
    "term.title": "terminal",   // BORRADOR
    "term.hello": "escriu help per veure què pots fer aquí. Esc tanca.",   // BORRADOR
    "term.help": "ordres:",   // BORRADOR
    "term.h.worlds": "anar a un món",   // BORRADOR
    "term.h.open": "obrir un projecte: {list}",   // BORRADOR
    "term.h.cv": "descarregar el meu CV",   // BORRADOR
    "term.h.email": "copiar el meu correu",   // BORRADOR
    "term.h.links": "github, linkedin, instagram",   // BORRADOR
    "term.h.lang": "canviar l'idioma: ca, es, en",   // BORRADOR
    "term.h.home": "tornar a l'inici",   // BORRADOR
    "term.h.simple": "la versió simple d'aquesta web",   // BORRADOR
    "term.h.clear": "netejar la pantalla",   // BORRADOR
    "term.h.exit": "tancar (o Esc)",   // BORRADOR
    "term.flying": "anant a {where}…",   // BORRADOR
    "term.opening": "obrint {what}…",   // BORRADOR
    "term.copied": "copiat: {email}",   // BORRADOR
    "term.nocopy": "el meu correu: {email}",   // BORRADOR
    "term.lang": "idioma: {lang}",   // BORRADOR
    "term.unknown": "ordre no trobada: {cmd}. Escriu help.",   // BORRADOR
    "term.noproj": "no hi ha cap projecte anomenat {name}. Prova: {list}",   // BORRADOR
    "term.prompt": "ordre",   // BORRADOR
    "compass.label": "on ets en aquest món",   // BORRADOR (ronda 28: brújula)
    "compass.part": "part {n} de {total}",   // BORRADOR (ronda 28: brújula)
    "compass.next": "següent: {world}"   // BORRADOR (ronda 28: brújula)
  }
};


registerStrings(strings);
registerStrings(stringsHero);
registerStrings(stringsDock);
registerStrings(stringsSeason);
registerStrings(stringsTerm);
registerStrings(stringsProjects);
registerStrings(stringsTimeline);
registerStrings(stringsPaddock);
registerStrings(stringsFooter);
registerStrings(stringsWorld);
registerStrings(stringsSimple);
registerStrings(stringsStage);

initI18n();

window.NK_I18N = { LANGS, LANG_NAMES, DEFAULT_LANG, dict, t, getLang, fmtNum, detect, applyDom, applyMeta, setLang, onLang, initI18n, registerStrings, NAV };
})();
