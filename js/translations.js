// js/translations.js
// Sistema de idiomas e internacionalización (Català, Español, English). Script clásico (sin módulos, sin build):
// expone window.NK_I18N y funciona igual abriendo index.html desde disco o desde un servidor.
//
// ÚNICA FUENTE DE TEXTOS: todo el copy visible vive en este archivo. Para cambiar un texto, cámbialo aquí,
// en los tres idiomas. Los elementos del HTML llevan data-i18n="clave" (texto) o data-i18n-attr="atributo:clave".
// Idioma al abrir: inglés. Solo se cambia con la dirección (/es, /ca), con ?lang=xx o con el selector (la elección se recuerda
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
  // 1) ?lang=xx  2) el idioma de la dirección (/es, /ca: páginas que escribe build.mjs)  3) la elección hecha en esta sesión  4) inglés.
  // El idioma del navegador NO se usa.
  try {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    const own = document.documentElement.lang;
    if (own !== DEFAULT_LANG && LANGS.includes(own)) return own;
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

// La dirección sigue al idioma (/, /es, /ca), así que lo que se copia y se comparte sale en el que se está leyendo.
// Las direcciones salen de los hreflang que pone build.mjs; sin ellos (npm run dev) no cambia nada.
function applyAddress() {
  if (typeof document === "undefined") return;
  const other = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`);
  if (!other) return;
  try {
    const u = new URL(location.href);
    u.pathname = new URL(other.href).pathname;
    u.searchParams.delete("lang");
    history.replaceState(history.state, "", u);
  } catch {}
}

function setLang(next, { persist = true } = {}) {
  if (!LANGS.includes(next)) return;
  lang = next;
  if (persist && typeof sessionStorage !== "undefined") {
    try {
      sessionStorage.setItem(SESSION_KEY, next);
    } catch {}
  }
  applyAddress();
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
    "meta.title": "Enric Masella, junior full-stack developer",   // BORRADOR (revisión de textos)
    "meta.description": "I'm Enric, a web development student in Girona, looking for work and projects. I built the Protecsol Karting Cup site, NK_Chess and SnapRoulette, and I'm now on uni and NKo.",   // BORRADOR (revisión de textos)
    "meta.imageAlt": "Enric Masella, junior full-stack developer in Girona, open to work and projects",   // BORRADOR (Google y accesibilidad)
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
    "meta.title": "Enric Masella, desarrollador full-stack junior",   // BORRADOR (revisión de textos)
    "meta.description": "Soy Enric, estudio DAW en Girona y busco trabajo y proyectos. He hecho la web de la Protecsol Karting Cup, NK_Chess y SnapRoulette, y ahora estoy con uni y NKo.",   // BORRADOR (revisión de textos)
    "meta.imageAlt": "Enric Masella, desarrollador full-stack junior en Girona, abierto a trabajo y proyectos",   // BORRADOR (Google y accesibilidad)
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
    "meta.title": "Enric Masella, desenvolupador full-stack júnior",   // BORRADOR (revisión de textos)
    "meta.description": "Soc l'Enric, estudio DAW a Girona i busco feina i projectes. He fet el web de la Protecsol Karting Cup, NK_Chess i SnapRoulette, i ara estic amb uni i NKo.",   // BORRADOR (revisión de textos)
    "meta.imageAlt": "Enric Masella, desenvolupador full-stack júnior a Girona, obert a feina i projectes",   // BORRADOR (Google y accesibilidad)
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
    "hero.rowRole": "Junior Full-\u2060Stack Developer",   // BORRADOR (revisión de textos)
    "hero.p1.eyebrow": "projects",
    "hero.p1.live": "live",
    "hero.p1.dev": "in development",
    "hero.p2.eyebrow": "languages",
    "hero.lv.native": "native",
    "hero.lv.c1": "C1",
    "hero.lv.upper": "upper-intermediate",
    "hero.lv.mid": "intermediate",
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
    "hero.rowRole": "Desarrollador Full-\u2060Stack junior",   // BORRADOR (revisión de textos)
    "hero.p1.eyebrow": "proyectos",
    "hero.p1.live": "publicado",
    "hero.p1.dev": "en desarrollo",
    "hero.p2.eyebrow": "idiomas",
    "hero.lv.native": "nativo",
    "hero.lv.c1": "C1",
    "hero.lv.upper": "intermedio alto",
    "hero.lv.mid": "intermedio",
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
    "hero.rowRole": "Desenvolupador Full-\u2060Stack júnior",   // BORRADOR (revisión de textos)
    "hero.p1.eyebrow": "projectes",
    "hero.p1.live": "publicat",
    "hero.p1.dev": "en desenvolupament",
    "hero.p2.eyebrow": "idiomes",
    "hero.lv.native": "natiu",
    "hero.lv.c1": "C1",
    "hero.lv.upper": "intermedi alt",
    "hero.lv.mid": "intermedi",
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
    "season.intro": "Five projects. The karting site, NK_Chess and SnapRoulette are live, and I'm still working on the other two.",   // BORRADOR (revisión de textos)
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
    "season.intro": "Cinco proyectos. La web del karting, NK_Chess y SnapRoulette ya están publicados, y en los otros dos sigo trabajando.",   // BORRADOR (revisión de textos)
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
    "season.intro": "Cinc projectes. El web del karting, NK_Chess i SnapRoulette ja estan publicats, i en els altres dos hi continuo treballant.",   // BORRADOR (revisión de textos)
    "season.index.label": "Projectes",
    "season.scroll": "llisca",
    "season.k.type": "tipus",
    "season.k.stack": "stack",
    "season.k.access": "accés",
    "season.go": "veure el projecte"
  }
};


// Los cinco proyectos. Misma estructura para todos: área, tipo, resumen, datos y franja.
// Solo se escribe lo que está confirmado; lo que está en desarrollo lo dice su estado.
const stringsProjects = {
  en: {
    "stat.gp": "grands prix",
    "stat.drivers": "drivers",
    "stat.cc": "engine cc",
    "stat.format": "format",
    "stat.courses": "published courses",
    "stat.prep": "more in preparation",
    "stat.chapters": "chapters",
    "stat.lines": "lines",
    "stat.exercises": "exercises",
    "num.chess.chapters": "390+", "num.chess.lines": "750+", "num.chess.exercises": "3,900+",   // rounded down: the course list keeps growing
    "stat.framework": "framework",
    "stat.database": "database",
    "stat.audience": "audience",
    "stat.price": "price",
    "stat.runtime": "runtime",
    "stat.realtime": "real time",
    "stat.rooms": "rooms",
    "stat.players": "players",   // BORRADOR (caso)
    "stat.license": "license",
    "stat.species": "species",   // BORRADOR (NKo)
    "stat.implants": "implants",   // BORRADOR (NKo)
    "stat.hacks": "hacks",   // BORRADOR (NKo)

    "proj.pkc.area": "karting",   // BORRADOR (revisión de textos)
    "proj.pkc.type": "championship website",   // BORRADOR (revisión de textos)
    "proj.pkc.summary": "The amateur karting championship of Empuriabrava. I built the whole site myself: calendar, registration and standings. PHP and a database at the back, React at the front.",   // BORRADOR (revisión de textos)
    "proj.pkc.meet3": "2026 season",
    "proj.pkc.alt": "Illustration of the Protecsol Karting Cup website layout",
    "proj.pkc.strip": "How the live site is made",
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Database", "proj.pkc.s1.bottom": "entries and results",   // BORRADOR (revisión de textos)
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "online", "proj.pkc.s3.name": "Live site", "proj.pkc.s3.bottom": "2026 season",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interface", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibility", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "search & sharing",

    "proj.chess.area": "education",   // BORRADOR (revisión de textos)
    "proj.chess.type": "chess courses",   // BORRADOR (revisión de textos)
    "proj.chess.summary": "Chess you learn by moving pieces, with no videos. Each course teaches a few lines, and the exercises come from them and their traps. The moves are checked with Stockfish 19. You don't need an account: your progress and XP stay in your browser.",   // BORRADOR (revisión de textos)
    "proj.chess.meet2": "chess platform",
    "proj.chess.alt": "Line drawing of a chess course: a board with a highlighted line and a list of exercises",
    "proj.chess.strip": "Content",   // BORRADOR (revisión de títulos)
    "proj.chess.s1.top": "content", "proj.chess.s1.name": "Courses", "proj.chess.s1.bottom": "studies and lines",
    "proj.chess.s2.top": "structure", "proj.chess.s2.name": "Chapters", "proj.chess.s2.bottom": "inside each course",
    "proj.chess.s3.top": "content", "proj.chess.s3.name": "Lines", "proj.chess.s3.bottom": "variations and traps",
    "proj.chess.s4.top": "practice", "proj.chess.s4.name": "Exercises", "proj.chess.s4.bottom": "from lines and traps",
    "proj.chess.s5.top": "quality", "proj.chess.s5.name": "Review", "proj.chess.s5.bottom": "Stockfish 19",   // BORRADOR (revisión de títulos)

    "proj.uni.area": "university admissions",   // BORRADOR (revisión de títulos)
    "proj.uni.type": "grade calculator",   // BORRADOR (revisión de textos)
    "proj.uni.summary": "You're sitting the PAU, Spain's university entrance exams, and you want to know if you'll get in. Here you work out your mark with its weightings and compare it with the official cut-off marks. It's free.",   // BORRADOR (revisión de textos)
    "proj.uni.meet2": "tools for PAU students",
    "proj.uni.alt": "Line drawing of study tools: a grade calculator with input fields and a result",
    "proj.uni.strip": "Features",   // BORRADOR (revisión de títulos)
    "proj.uni.fig.price": "free",
    "proj.uni.s1.name": "Grade calculation",
    "proj.uni.s2.name": "Weightings",
    "proj.uni.s3.name": "Cut-off marks",
    "proj.uni.s4.name": "Access simulator",
    "proj.uni.s5.name": "Dates and grants",   // BORRADOR (revisión de textos)

    "proj.snap.area": "real-time multiplayer",
    "proj.snap.type": "guessing game",
    "proj.snap.summary": "You open a private room, share the code and the others join. The game picks some of everyone's photos or videos at random, and you all have to guess whose each one is before time runs out. For 2 to 10 people, in real time.",   // BORRADOR (revisión de textos)
    "proj.snap.meet2": "multiplayer game",
    "proj.snap.alt": "Line drawing of a game room: player avatars around a photo that is fading away",
    "proj.snap.strip": "How to play",   // BORRADOR (revisión de títulos)
    "proj.snap.fig.rooms": "private",
    "proj.snap.s1.name": "Private room",
    "proj.snap.s2.name": "Random photos",
    "proj.snap.s3.name": "Guess whose it is",
    "proj.snap.s4.name": "Points for speed",

    "proj.nko.area": "virtual pet",   // BORRADOR (NKo)
    "proj.nko.type": "desktop game",   // BORRADOR (NKo)
    "proj.nko.summary": "A virtual pet that lives on your desktop. You look after it, it keeps you company while you study, and you fit it with implants to fight in turn-based battles. It also has a story in three chapters. It's free and open source, and I'm working on the mobile version.",   // BORRADOR (NKo)
    "proj.nko.strip": "Features",   // BORRADOR (NKo)
    "proj.nko.s1.name": "Care",   // BORRADOR (NKo)
    "proj.nko.s2.name": "Study",   // BORRADOR (NKo)
    "proj.nko.s3.name": "Implants",   // BORRADOR (NKo)
    "proj.nko.s4.name": "Battles",   // BORRADOR (NKo)
    "proj.nko.s5.name": "Story"   // BORRADOR (NKo)
  },
  es: {
    "stat.gp": "grandes premios",
    "stat.drivers": "pilotos",
    "stat.cc": "cc de motor",
    "stat.format": "formato",
    "stat.courses": "cursos publicados",
    "stat.prep": "más en preparación",
    "stat.chapters": "capítulos",
    "stat.lines": "líneas",
    "stat.exercises": "ejercicios",
    "num.chess.chapters": "+390", "num.chess.lines": "+750", "num.chess.exercises": "+3.900",   // rounded down: the course list keeps growing
    "stat.framework": "framework",
    "stat.database": "base de datos",
    "stat.audience": "público",
    "stat.price": "precio",
    "stat.runtime": "runtime",
    "stat.realtime": "tiempo real",
    "stat.rooms": "salas",
    "stat.players": "jugadores",   // BORRADOR (caso)
    "stat.license": "licencia",
    "stat.species": "especies",   // BORRADOR (NKo)
    "stat.implants": "implantes",   // BORRADOR (NKo)
    "stat.hacks": "hacks",   // BORRADOR (NKo)

    "proj.pkc.area": "karting",   // BORRADOR (revisión de textos)
    "proj.pkc.type": "web de un campeonato",   // BORRADOR (revisión de textos)
    "proj.pkc.summary": "El campeonato amateur de karting de Empuriabrava. Su web la he hecho entera yo: calendario, inscripciones y clasificación. Detrás hay PHP y una base de datos. Delante, React.",   // BORRADOR (revisión de textos)
    "proj.pkc.meet3": "temporada 2026",
    "proj.pkc.alt": "Ilustración del diseño de la web de Protecsol Karting Cup",
    "proj.pkc.strip": "Cómo está hecha la web",
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Base de datos", "proj.pkc.s1.bottom": "inscripciones y resultados",   // BORRADOR (revisión de textos)
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "online", "proj.pkc.s3.name": "Web publicada", "proj.pkc.s3.bottom": "temporada 2026",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interfaz", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibilidad", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "buscadores y redes",

    "proj.chess.area": "educación",   // BORRADOR (revisión de textos)
    "proj.chess.type": "cursos de ajedrez",   // BORRADOR (revisión de textos)
    "proj.chess.summary": "Ajedrez que se aprende moviendo piezas, sin vídeos. Cada curso enseña unas líneas, y los ejercicios salen de ellas y de sus trampas. Las jugadas están revisadas con Stockfish 19. No hace falta cuenta: el progreso y la XP se guardan en tu navegador.",   // BORRADOR (revisión de textos)
    "proj.chess.meet2": "plataforma de ajedrez",
    "proj.chess.alt": "Dibujo de un curso de ajedrez: un tablero con una línea resaltada y una lista de ejercicios",
    "proj.chess.strip": "Contenido",   // BORRADOR (revisión de títulos)
    "proj.chess.s1.top": "contenido", "proj.chess.s1.name": "Cursos", "proj.chess.s1.bottom": "estudios y líneas",
    "proj.chess.s2.top": "estructura", "proj.chess.s2.name": "Capítulos", "proj.chess.s2.bottom": "dentro de cada curso",
    "proj.chess.s3.top": "contenido", "proj.chess.s3.name": "Líneas", "proj.chess.s3.bottom": "variantes y trampas",
    "proj.chess.s4.top": "práctica", "proj.chess.s4.name": "Ejercicios", "proj.chess.s4.bottom": "de líneas y trampas",
    "proj.chess.s5.top": "calidad", "proj.chess.s5.name": "Revisión", "proj.chess.s5.bottom": "Stockfish 19",   // BORRADOR (revisión de textos)

    "proj.uni.area": "acceso a la universidad",   // BORRADOR (revisión de textos)
    "proj.uni.type": "calculadora de notas",   // BORRADOR (revisión de textos)
    "proj.uni.summary": "Te presentas a la PAU (selectividad) y quieres saber si entras en tu carrera. Aquí calculas tu nota con las ponderaciones y la comparas con las notas de corte oficiales. Es gratis.",   // BORRADOR (revisión de textos)
    "proj.uni.meet2": "herramientas para la PAU",
    "proj.uni.alt": "Dibujo de herramientas de estudio: una calculadora de notas con campos y un resultado",
    "proj.uni.strip": "Funciones",   // BORRADOR (revisión de títulos)
    "proj.uni.fig.price": "gratis",
    "proj.uni.s1.name": "Cálculo de notas",
    "proj.uni.s2.name": "Ponderaciones",
    "proj.uni.s3.name": "Notas de corte",
    "proj.uni.s4.name": "Simulador de acceso",
    "proj.uni.s5.name": "Calendario y becas",   // BORRADOR (revisión de textos)

    "proj.snap.area": "multijugador en tiempo real",
    "proj.snap.type": "juego de adivinar",
    "proj.snap.summary": "Creas una sala privada, pasas el código y entran los demás. El juego saca al azar fotos o vídeos de cada uno, y tenéis que adivinar de quién es cada cosa antes de que se acabe el tiempo. De 2 a 10 personas y en tiempo real.",   // BORRADOR (revisión de textos)
    "proj.snap.meet2": "juego multijugador",
    "proj.snap.alt": "Dibujo de una sala de juego: avatares de jugadores alrededor de una foto que se desvanece",
    "proj.snap.strip": "Cómo se juega",   // BORRADOR (revisión de títulos)
    "proj.snap.fig.rooms": "privadas",
    "proj.snap.s1.name": "Sala privada",
    "proj.snap.s2.name": "Fotos al azar",
    "proj.snap.s3.name": "Adivina de quién es",
    "proj.snap.s4.name": "Puntos por rapidez",

    "proj.nko.area": "mascota virtual",   // BORRADOR (NKo)
    "proj.nko.type": "juego de escritorio",   // BORRADOR (NKo)
    "proj.nko.summary": "Una mascota virtual que vive en tu escritorio. La cuidas, te acompaña mientras estudias y le pones implantes para pelear en combates por turnos. También tiene una historia de tres capítulos. Es gratis y de código abierto, y estoy trabajando en la versión para móvil.",   // BORRADOR (NKo)
    "proj.nko.strip": "Funciones",   // BORRADOR (NKo)
    "proj.nko.s1.name": "Cuidado",   // BORRADOR (NKo)
    "proj.nko.s2.name": "Estudio",   // BORRADOR (NKo)
    "proj.nko.s3.name": "Implantes",   // BORRADOR (NKo)
    "proj.nko.s4.name": "Combate",   // BORRADOR (NKo)
    "proj.nko.s5.name": "Historia"   // BORRADOR (NKo)
  },
  ca: {
    "stat.gp": "grans premis",
    "stat.drivers": "pilots",
    "stat.cc": "cc de motor",
    "stat.format": "format",
    "stat.courses": "cursos publicats",
    "stat.prep": "més en preparació",
    "stat.chapters": "capítols",
    "stat.lines": "línies",
    "stat.exercises": "exercicis",
    "num.chess.chapters": "+390", "num.chess.lines": "+750", "num.chess.exercises": "+3.900",   // rounded down: the course list keeps growing
    "stat.framework": "framework",
    "stat.database": "base de dades",
    "stat.audience": "públic",
    "stat.price": "preu",
    "stat.runtime": "runtime",
    "stat.realtime": "temps real",
    "stat.rooms": "sales",
    "stat.players": "jugadors",   // BORRADOR (caso)
    "stat.license": "llicència",
    "stat.species": "espècies",   // BORRADOR (NKo)
    "stat.implants": "implants",   // BORRADOR (NKo)
    "stat.hacks": "hacks",   // BORRADOR (NKo)

    "proj.pkc.area": "karting",   // BORRADOR (revisión de textos)
    "proj.pkc.type": "web d'un campionat",   // BORRADOR (revisión de textos)
    "proj.pkc.summary": "El campionat amateur de karting d'Empuriabrava. El seu web l'he fet tot jo: calendari, inscripcions i classificació. Al darrere hi ha PHP i una base de dades. Al davant, React.",   // BORRADOR (revisión de textos)
    "proj.pkc.meet3": "temporada 2026",
    "proj.pkc.alt": "Il·lustració del disseny del lloc web de Protecsol Karting Cup",
    "proj.pkc.strip": "Com està fet el web",   // BORRADOR (revisión de textos)
    "proj.pkc.s1.top": "back end", "proj.pkc.s1.name": "Base de dades", "proj.pkc.s1.bottom": "inscripcions i resultats",   // BORRADOR (revisión de textos)
    "proj.pkc.s2.top": "back end", "proj.pkc.s2.name": "PHP", "proj.pkc.s2.bottom": "MVC",
    "proj.pkc.s3.top": "en línia", "proj.pkc.s3.name": "Web publicat", "proj.pkc.s3.bottom": "temporada 2026",
    "proj.pkc.s4.top": "front end", "proj.pkc.s4.name": "Interfície", "proj.pkc.s4.bottom": "React, TypeScript",
    "proj.pkc.s5.top": "visibilitat", "proj.pkc.s5.name": "SEO", "proj.pkc.s5.bottom": "cercadors i xarxes",

    "proj.chess.area": "educació",   // BORRADOR (revisión de textos)
    "proj.chess.type": "cursos d'escacs",   // BORRADOR (revisión de textos)
    "proj.chess.summary": "Escacs que s'aprenen movent peces, sense vídeos. Cada curs ensenya unes línies, i els exercicis surten d'elles i de les seves trampes. Les jugades estan revisades amb Stockfish 19. No cal cap compte: el progrés i l'XP es guarden al teu navegador.",   // BORRADOR (revisión de textos)
    "proj.chess.meet2": "plataforma d'escacs",
    "proj.chess.alt": "Dibuix d'un curs d'escacs: un tauler amb una línia ressaltada i una llista d'exercicis",
    "proj.chess.strip": "Contingut",   // BORRADOR (revisión de títulos)
    "proj.chess.s1.top": "contingut", "proj.chess.s1.name": "Cursos", "proj.chess.s1.bottom": "estudis i línies",
    "proj.chess.s2.top": "estructura", "proj.chess.s2.name": "Capítols", "proj.chess.s2.bottom": "dins de cada curs",
    "proj.chess.s3.top": "contingut", "proj.chess.s3.name": "Línies", "proj.chess.s3.bottom": "variants i trampes",
    "proj.chess.s4.top": "pràctica", "proj.chess.s4.name": "Exercicis", "proj.chess.s4.bottom": "de línies i trampes",
    "proj.chess.s5.top": "qualitat", "proj.chess.s5.name": "Revisió", "proj.chess.s5.bottom": "Stockfish 19",   // BORRADOR (revisión de textos)

    "proj.uni.area": "accés a la universitat",   // BORRADOR (revisión de textos)
    "proj.uni.type": "calculadora de notes",   // BORRADOR (revisión de textos)
    "proj.uni.summary": "Et presentes a la PAU (selectivitat) i vols saber si entres a la teva carrera. Aquí calcules la teva nota amb les ponderacions i la compares amb les notes de tall oficials. És gratis.",   // BORRADOR (revisión de textos)
    "proj.uni.meet2": "eines per a la PAU",
    "proj.uni.alt": "Dibuix d'eines d'estudi: una calculadora de notes amb camps i un resultat",
    "proj.uni.strip": "Funcions",   // BORRADOR (revisión de títulos)
    "proj.uni.fig.price": "gratuït",
    "proj.uni.s1.name": "Càlcul de notes",
    "proj.uni.s2.name": "Ponderacions",
    "proj.uni.s3.name": "Notes de tall",
    "proj.uni.s4.name": "Simulador d'accés",
    "proj.uni.s5.name": "Calendari i beques",   // BORRADOR (revisión de textos)

    "proj.snap.area": "multijugador en temps real",
    "proj.snap.type": "joc d'endevinar",
    "proj.snap.summary": "Crees una sala privada, passes el codi i entren els altres. El joc treu a l'atzar fotos o vídeos de cadascú, i heu d'endevinar de qui és cada cosa abans que s'acabi el temps. De 2 a 10 persones i en temps real.",   // BORRADOR (revisión de textos)
    "proj.snap.meet2": "joc multijugador",
    "proj.snap.alt": "Dibuix d'una sala de joc: avatars de jugadors al voltant d'una foto que s'esvaeix",
    "proj.snap.strip": "Com s'hi juga",   // BORRADOR (revisión de títulos)
    "proj.snap.fig.rooms": "privades",
    "proj.snap.s1.name": "Sala privada",
    "proj.snap.s2.name": "Fotos a l'atzar",
    "proj.snap.s3.name": "Endevina de qui és",
    "proj.snap.s4.name": "Punts per rapidesa",

    "proj.nko.area": "mascota virtual",   // BORRADOR (NKo)
    "proj.nko.type": "joc d'escriptori",   // BORRADOR (NKo)
    "proj.nko.summary": "Una mascota virtual que viu al teu escriptori. La cuides, t'acompanya mentre estudies i li poses implants per lluitar en combats per torns. També té una història de tres capítols. És gratis i de codi obert, i estic treballant en la versió per a mòbil.",   // BORRADOR (NKo)
    "proj.nko.strip": "Funcions",   // BORRADOR (NKo)
    "proj.nko.s1.name": "Cura",   // BORRADOR (NKo)
    "proj.nko.s2.name": "Estudi",   // BORRADOR (NKo)
    "proj.nko.s3.name": "Implants",   // BORRADOR (NKo)
    "proj.nko.s4.name": "Combat",   // BORRADOR (NKo)
    "proj.nko.s5.name": "Història"   // BORRADOR (NKo)
  }
};


const stringsTimeline = {
  en: {
    "timeline.head1": "about me",
    "timeline.listLabel": "The path so far",
    "timeline.r1.label": "studies",
    "timeline.r1.lead": "Studying DAW.",
    "timeline.r1.body": "I'm studying DAW (web application development). I come from science, so I like to take a problem apart before I write any code. Martial arts and music gave me discipline.",
    "timeline.r1.alt": "Roadmap drawn as a diagram: DAW now, ??? next, on a grid",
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
    "timeline.r5.lead": "Five projects.",
    "timeline.r5.body": "A live championship site, a chess learning platform, study tools for students, a real-time multiplayer game and a virtual pet. Three are live; two are in development.",
    "timeline.r5.alt": "Five small line drawings, one per project: a website, a chessboard, a calculator, a game room and a virtual pet",
    "timeline.r6.label": "exploring",
    "timeline.r7.label": "looking for",   // BORRADOR (revisión de textos)
    "timeline.r7.lead": "What's next.",
    "timeline.r7.body": "I'm looking for work and projects. If you have something in mind, write to me. And after DAW, ???.",   // BORRADOR (revisión de textos)
    "timeline.r7.alt": "A stylised circuit map seen from above, with one lap lit in red",
    "timeline.art.now": "now",
    "timeline.art.planned": "next",

    "skills.worked": "worked with",
    "skills.exploring": "learning",   // BORRADOR (revisión de textos)
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Databases",
    "skills.cat.ops": "DevOps & Systems",
    "skills.cat.vcs": "Version control",
    "skills.cat.ai": "AI tools",   // BORRADOR (revisión de textos)
    "skills.exploringNote": "I'm on it right now"   // BORRADOR (revisión de textos)
  },
  es: {
    "timeline.head1": "sobre mí",
    "timeline.listLabel": "Trayectoria hasta ahora",
    "timeline.r1.label": "estudios",
    "timeline.r1.lead": "Estudio DAW.",
    "timeline.r1.body": "Estudio DAW (Desarrollo de Aplicaciones Web). Vengo de ciencias, así que antes de escribir código me gusta desmontar el problema. Las artes marciales y la música me han dado disciplina.",
    "timeline.r1.alt": "Hoja de ruta dibujada como diagrama: DAW ahora y ??? después, sobre una cuadrícula",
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
    "timeline.r5.lead": "Cinco proyectos.",
    "timeline.r5.body": "Una web de campeonato publicada, una plataforma para aprender ajedrez, herramientas de estudio para estudiantes, un juego multijugador en tiempo real y una mascota virtual. Tres están publicados; dos están en desarrollo.",
    "timeline.r5.alt": "Cinco pequeños dibujos de líneas, uno por proyecto: una web, un tablero de ajedrez, una calculadora, una sala de juego y una mascota virtual",
    "timeline.r6.label": "explorando",
    "timeline.r7.label": "lo que busco",   // BORRADOR (revisión de textos)
    "timeline.r7.lead": "Lo que viene.",
    "timeline.r7.body": "Busco trabajo y proyectos. Si tienes algo entre manos, escríbeme. Y después de DAW, ???.",   // BORRADOR (revisión de textos)
    "timeline.r7.alt": "Un mapa estilizado de un circuito visto desde arriba, con una vuelta iluminada en rojo",
    "timeline.art.now": "ahora",
    "timeline.art.planned": "después",

    "skills.worked": "trabajado con",
    "skills.exploring": "aprendiendo",   // BORRADOR (revisión de textos)
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Bases de datos",
    "skills.cat.ops": "DevOps y sistemas",
    "skills.cat.vcs": "Control de versiones",
    "skills.cat.ai": "Herramientas de IA",   // BORRADOR (revisión de textos)
    "skills.exploringNote": "estoy con ello ahora"   // BORRADOR (revisión de textos)
  },
  ca: {
    "timeline.head1": "sobre mi",
    "timeline.listLabel": "Trajectòria fins ara",
    "timeline.r1.label": "estudis",
    "timeline.r1.lead": "Estudio DAW.",
    "timeline.r1.body": "Estudio DAW (Desenvolupament d'Aplicacions Web). Vinc de ciències, així que abans d'escriure codi m'agrada desmuntar el problema. Les arts marcials i la música m'han donat disciplina.",
    "timeline.r1.alt": "Full de ruta dibuixat com a diagrama: DAW ara i ??? després, sobre una quadrícula",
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
    "timeline.r5.lead": "Cinc projectes.",
    "timeline.r5.body": "Un lloc web de campionat publicat, una plataforma per aprendre escacs, eines d'estudi per a estudiants, un joc multijugador en temps real i una mascota virtual. Tres estan publicats; dos estan en desenvolupament.",
    "timeline.r5.alt": "Cinc petits dibuixos de línies, un per projecte: un lloc web, un tauler d'escacs, una calculadora, una sala de joc i una mascota virtual",
    "timeline.r6.label": "explorant",
    "timeline.r7.label": "el que busco",   // BORRADOR (revisión de textos)
    "timeline.r7.lead": "El que ve.",
    "timeline.r7.body": "Busco feina i projectes. Si tens alguna cosa entre mans, escriu-me. I després de DAW, ???.",   // BORRADOR (revisión de textos)
    "timeline.r7.alt": "Un mapa estilitzat d'un circuit vist des de dalt, amb una volta il·luminada en vermell",
    "timeline.art.now": "ara",
    "timeline.art.planned": "després",

    "skills.worked": "treballat amb",
    "skills.exploring": "aprenent",   // BORRADOR (revisión de textos)
    "skills.cat.frontend": "Frontend",
    "skills.cat.backend": "Backend",
    "skills.cat.data": "Bases de dades",
    "skills.cat.ops": "DevOps i sistemes",
    "skills.cat.vcs": "Control de versions",
    "skills.cat.ai": "Eines d'IA",   // BORRADOR (revisión de textos)
    "skills.exploringNote": "ara mateix hi estic"   // BORRADOR (revisión de textos)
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
    "paddock.cta": "visitar el web",   // BORRADOR (revisión de textos)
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
    "hint.scroll": "scroll to keep going",   // BORRADOR (revisión de textos)
    "hint.swipe": "swipe to keep going",   // BORRADOR (ordenar sobre mí)
    "hint.modes": "scroll to see the modes",   // BORRADOR (ronda 25): revisar copy
    "hint.modesSwipe": "swipe up to see the modes",   // BORRADOR
    "hint.aria": "scroll down, or press here to keep going",   // BORRADOR (revisión de textos)
    "back.worlds.aria": "back to the selector of worlds",
    "mode.btn": "mode",
    "mode.aria": "change the mode: experience, simple or chat",
    "mode.head": "pick a mode",
    "mode.exp": "experience",
    "mode.here": "you are here",
    "mode.simple": "simple",
    "mode.simple.s": "all on one page",   // BORRADOR (revisión de textos)
    "mode.chat": "chat",
    "mode.chat.s": "ask ???",   // BORRADOR (chat en tercera persona)
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "work and projects",   // BORRADOR (revisión de diseño)
    "about.job.label": "experience",   // BORRADOR (panel de experiencia)
    "about.job.moral": "Junior full-stack developer, as an intern. Starting soon, for more than 900 hours.",   // BORRADOR (panel de experiencia)
    "about.job.karting": "Track supervisor for three summers. I served customers and coordinated tasks with the team.",   // BORRADOR (panel de experiencia)
    "about.me.label": "who I am",   // BORRADOR (revisión de textos)
    "about.me.lead": "I'm Enric, from Girona, and online I go by NK. I'm studying web development (DAW). I built the site of a karting championship, a chess platform (NK_Chess) and a multiplayer game (SnapRoulette). All three are live, and I have two more projects on the go.",   // BORRADOR (revisión de textos)
    "about.me.f1.label": "background",
    "about.me.f1": "I did science at school. Before I write any code, I take the problem apart.",   // BORRADOR (revisión de textos)
    "about.me.f2.label": "discipline",
    "about.me.f2": "Mixed martial arts, piano and drums. That's where I learned to stick at things.",   // BORRADOR (revisión de textos)
    "about.me.f3.label": "hobbies",   // BORRADOR (revisión de títulos)
    "about.me.f3": "F1, karting, video games and retro terminals. That's why this site looks like one.",   // BORRADOR (revisión de textos)
    "about.me.hobbies": "Mixed martial arts, piano, drums, F1, karting, video games and retro terminals. That's why this site looks like one.",   // BORRADOR (ordenar sobre mí)
    "about.go.band": "play the drums",   // BORRADOR (ordenar sobre mí)
    "about.go.duel": "play chess",   // BORRADOR (ordenar sobre mí)
    "play.tag": "hobbies",   // BORRADOR (instrumentos y ajedrez)
    "play.pick": "instrument",   // BORRADOR (instrumentos y ajedrez)
    "play.drums": "drums",   // BORRADOR (instrumentos y ajedrez)
    "play.keys": "piano",   // BORRADOR (instrumentos y ajedrez)
    "play.hint": "Play with the keyboard or the mouse.",   // BORRADOR (instrumentos y ajedrez)
    "play.hint.touch": "Play with your fingers.",   // BORRADOR (instrumentos y ajedrez)
    "play.space": "space",   // BORRADOR (instrumentos y ajedrez)
    "play.kick": "kick drum",   // BORRADOR (instrumentos y ajedrez)
    "play.snare": "snare",   // BORRADOR (instrumentos y ajedrez)
    "play.hat": "hi-hat",   // BORRADOR (instrumentos y ajedrez)
    "play.open": "open hi-hat",   // BORRADOR (instrumentos y ajedrez)
    "play.tom1": "high tom",   // BORRADOR (instrumentos y ajedrez)
    "play.tom2": "mid tom",   // BORRADOR (instrumentos y ajedrez)
    "play.floor": "floor tom",   // BORRADOR (instrumentos y ajedrez)
    "play.crash": "crash",   // BORRADOR (instrumentos y ajedrez)
    "play.ride": "ride",   // BORRADOR (instrumentos y ajedrez)
    "sec.n.band": "One-man band",   // BORRADOR (instrumentos y ajedrez)
    "sec.h.band": "Play the drums and the piano.",   // BORRADOR (instrumentos y ajedrez)
    "duel.h": "Chess",   // BORRADOR (instrumentos y ajedrez)
    "duel.p": "Play a game against me. Stockfish plays at my level.",   // BORRADOR (instrumentos y ajedrez)
    "duel.dim": "2D or 3D board",   // BORRADOR (instrumentos y ajedrez)
    "duel.view": "view",   // BORRADOR (instrumentos y ajedrez)
    "duel.view.l": "change the view of the board",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn": "Drag the board to turn it.",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn.touch": "Swipe sideways to turn the board.",   // BORRADOR (instrumentos y ajedrez)
    "duel.board": "chess board",   // BORRADOR (instrumentos y ajedrez)
    "duel.new": "new game",   // BORRADOR (instrumentos y ajedrez)
    "duel.side": "switch colour",   // BORRADOR (instrumentos y ajedrez)
    "duel.engine": "engine:",   // BORRADOR (instrumentos y ajedrez)
    "duel.you": "Your move.",   // BORRADOR (instrumentos y ajedrez)
    "duel.check": "Check. Your move.",   // BORRADOR (instrumentos y ajedrez)
    "duel.load": "Getting ready to play...",   // BORRADOR (instrumentos y ajedrez)
    "duel.think": "I'm thinking...",   // BORRADOR (instrumentos y ajedrez)
    "duel.win": "Checkmate. You beat me.",   // BORRADOR (instrumentos y ajedrez)
    "duel.lose": "Checkmate. I win.",   // BORRADOR (instrumentos y ajedrez)
    "duel.draw": "Draw.",   // BORRADOR (instrumentos y ajedrez)
    "duel.err": "The engine didn't load. Try a new game.",   // BORRADOR (instrumentos y ajedrez)
    "duel.promo": "Choose a piece",   // BORRADOR (instrumentos y ajedrez)
    "duel.w": "white",   // BORRADOR (instrumentos y ajedrez)
    "duel.b": "black",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.p": "pawn",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.n": "knight",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.b": "bishop",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.r": "rook",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.q": "queen",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.k": "king",   // BORRADOR (instrumentos y ajedrez)
    "ring.title": "five projects, three already live",   // BORRADOR (titular de trabajo)
    "ring.hint": "each piece of the ring is a project. pick one and I'll show you.",   // BORRADOR (revisión de textos)
    "ring.core": "{n} projects",
    "sys.head": "worlds",
    "sys.enter": "enter",
    "sys.go": "go there",
    "ring.close": "close",
    "ring.aria": "Project details",
    "ring.open": "open {name}",
    "art.pkc": "standings",
    "art.chess": "lines & exercises",
    "art.uni": "access marks",
    "art.snap": "private room",
    "proj.pkc.blurb": "The amateur karting championship of Empuriabrava, with calendar, registration and standings. I built the whole site myself.",   // BORRADOR (revisión de textos)
    "proj.chess.blurb": "Chess you learn by moving pieces. The exercises come from each course's lines and traps, and the moves are checked with Stockfish 19.",   // BORRADOR (revisión de textos)
    "proj.uni.blurb": "For anyone sitting the PAU, Spain's university entrance exams: it works out your mark with its weightings and compares it with the official cut-off marks. Free.",   // BORRADOR (revisión de textos)
    "proj.snap.blurb": "A private room, a photo or video, and a few seconds to guess whose it is. Multiplayer, in real time.",   // BORRADOR (revisión de textos)
    "proj.nko.blurb": "A virtual pet that lives on your desktop: you look after it, study with it and fit it with implants to fight. Free and open source.",   // BORRADOR (NKo)
    "common.copy": "copy",
    "common.cv": "download CV (PDF)",
    "common.copied": "copied",
    "common.copyFail": "select + ctrl c",
    "skills.note.near": "the bright ones I've already used.",   // BORRADOR (revisión de textos)
    "skills.note.far": "the dim ones I'm still learning.",   // BORRADOR (revisión de textos)
    "skills.hoverHint": "hover to light them up, click to get closer, drag to turn",   // BORRADOR (revisión de textos)
    "skills.title": "my stack",   // BORRADOR (revisión de diseño)
    "proj.how": "how it is made",
    "skills.tapHint": "swipe to turn it, tap a sphere to get closer",   // BORRADOR (revisión de textos)
    "skills.usedIn": "used in"
  },
  es: {
    "hint.scroll": "baja para seguir",   // BORRADOR (revisión de textos)
    "hint.swipe": "desliza para seguir",   // BORRADOR (ordenar sobre mí)
    "hint.modes": "baja para ver los modos",   // BORRADOR (revisión de textos)
    "hint.modesSwipe": "desliza hacia arriba para ver los modos",   // BORRADOR
    "hint.aria": "baja, o pulsa aquí para seguir",   // BORRADOR (revisión de textos)
    "back.worlds.aria": "volver al selector de mundos",
    "mode.btn": "modo",
    "mode.aria": "cambiar de modo: experiencia, simple o chat",
    "mode.head": "elige un modo",
    "mode.exp": "experiencia",
    "mode.here": "estás aquí",
    "mode.simple": "simple",
    "mode.simple.s": "todo en una página",   // BORRADOR (revisión de textos)
    "mode.chat": "chat",
    "mode.chat.s": "pregunta a ???",   // BORRADOR (chat en tercera persona)
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "trabajo y proyectos",   // BORRADOR (revisión de diseño)
    "about.job.label": "experiencia",   // BORRADOR (panel de experiencia)
    "about.job.moral": "Desarrollador full-stack junior en prácticas. Empiezo pronto, y son más de 900 horas.",   // BORRADOR (panel de experiencia)
    "about.job.karting": "Supervisor de pista durante tres veranos. Atendía a los clientes y coordinaba tareas con el equipo.",   // BORRADOR (panel de experiencia)
    "about.me.label": "quién soy",   // BORRADOR (revisión de textos)
    "about.me.lead": "Soy Enric, de Girona, y en internet me llamo NK. Estudio DAW. He hecho la web de un campeonato de karting, una plataforma de ajedrez (NK_Chess) y un juego multijugador (SnapRoulette). Los tres están publicados, y tengo dos proyectos más en marcha.",   // BORRADOR (revisión de textos)
    "about.me.f1.label": "background",
    "about.me.f1": "Hice el bachillerato de ciencias. Antes de escribir código, desmonto el problema.",   // BORRADOR (revisión de textos)
    "about.me.f2.label": "disciplina",
    "about.me.f2": "Artes marciales mixtas, piano y batería. De ahí me viene la constancia.",   // BORRADOR (revisión de textos)
    "about.me.f3.label": "aficiones",   // BORRADOR (revisión de títulos)
    "about.me.f3": "F1, karting, videojuegos y terminales retro. Por eso esta web parece una.",   // BORRADOR (revisión de textos)
    "about.me.hobbies": "Artes marciales mixtas, piano, batería, F1, karting, videojuegos y terminales retro. Por eso esta web parece una.",   // BORRADOR (ordenar sobre mí)
    "about.go.band": "tocar la batería",   // BORRADOR (ordenar sobre mí)
    "about.go.duel": "jugar al ajedrez",   // BORRADOR (ordenar sobre mí)
    "play.tag": "aficiones",   // BORRADOR (instrumentos y ajedrez)
    "play.pick": "instrumento",   // BORRADOR (instrumentos y ajedrez)
    "play.drums": "batería",   // BORRADOR (instrumentos y ajedrez)
    "play.keys": "piano",   // BORRADOR (instrumentos y ajedrez)
    "play.hint": "Toca con el teclado o con el ratón.",   // BORRADOR (instrumentos y ajedrez)
    "play.hint.touch": "Toca con los dedos.",   // BORRADOR (instrumentos y ajedrez)
    "play.space": "espacio",   // BORRADOR (instrumentos y ajedrez)
    "play.kick": "bombo",   // BORRADOR (instrumentos y ajedrez)
    "play.snare": "caja",   // BORRADOR (instrumentos y ajedrez)
    "play.hat": "charles",   // BORRADOR (instrumentos y ajedrez)
    "play.open": "charles abierto",   // BORRADOR (instrumentos y ajedrez)
    "play.tom1": "tom agudo",   // BORRADOR (instrumentos y ajedrez)
    "play.tom2": "tom medio",   // BORRADOR (instrumentos y ajedrez)
    "play.floor": "tom de suelo",   // BORRADOR (instrumentos y ajedrez)
    "play.crash": "crash",   // BORRADOR (instrumentos y ajedrez)
    "play.ride": "ride",   // BORRADOR (instrumentos y ajedrez)
    "sec.n.band": "Hombre orquesta",   // BORRADOR (instrumentos y ajedrez)
    "sec.h.band": "Toca la batería y el piano.",   // BORRADOR (instrumentos y ajedrez)
    "duel.h": "Ajedrez",   // BORRADOR (instrumentos y ajedrez)
    "duel.p": "Juega una partida contra mí. Stockfish juega a mi nivel.",   // BORRADOR (instrumentos y ajedrez)
    "duel.dim": "tablero en 2D o 3D",   // BORRADOR (instrumentos y ajedrez)
    "duel.view": "vista",   // BORRADOR (instrumentos y ajedrez)
    "duel.view.l": "cambiar la vista del tablero",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn": "Arrastra el tablero para girarlo.",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn.touch": "Desliza de lado para girar el tablero.",   // BORRADOR (instrumentos y ajedrez)
    "duel.board": "tablero de ajedrez",   // BORRADOR (instrumentos y ajedrez)
    "duel.new": "nueva partida",   // BORRADOR (instrumentos y ajedrez)
    "duel.side": "cambiar de color",   // BORRADOR (instrumentos y ajedrez)
    "duel.engine": "motor:",   // BORRADOR (instrumentos y ajedrez)
    "duel.you": "Te toca.",   // BORRADOR (instrumentos y ajedrez)
    "duel.check": "Jaque. Te toca.",   // BORRADOR (instrumentos y ajedrez)
    "duel.load": "Preparando la partida...",   // BORRADOR (instrumentos y ajedrez)
    "duel.think": "Estoy pensando...",   // BORRADOR (instrumentos y ajedrez)
    "duel.win": "Jaque mate. Me has ganado.",   // BORRADOR (instrumentos y ajedrez)
    "duel.lose": "Jaque mate. Gano yo.",   // BORRADOR (instrumentos y ajedrez)
    "duel.draw": "Tablas.",   // BORRADOR (instrumentos y ajedrez)
    "duel.err": "El motor no ha cargado. Prueba con una partida nueva.",   // BORRADOR (instrumentos y ajedrez)
    "duel.promo": "Elige una pieza",   // BORRADOR (instrumentos y ajedrez)
    "duel.w": "blanco",   // BORRADOR (instrumentos y ajedrez)
    "duel.b": "negro",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.p": "peón",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.n": "caballo",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.b": "alfil",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.r": "torre",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.q": "dama",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.k": "rey",   // BORRADOR (instrumentos y ajedrez)
    "ring.title": "cinco proyectos, tres ya publicados",   // BORRADOR (titular de trabajo)
    "ring.hint": "cada trozo del anillo es un proyecto. elige uno y te lo enseño.",   // BORRADOR (revisión de textos)
    "ring.core": "{n} proyectos",
    "sys.head": "mundos",
    "sys.enter": "entrar",
    "sys.go": "ir allí",
    "ring.close": "cerrar",
    "ring.aria": "Detalles del proyecto",
    "ring.open": "abrir {name}",
    "art.pkc": "clasificación",
    "art.chess": "líneas y ejercicios",
    "art.uni": "notas de acceso",
    "art.snap": "sala privada",
    "proj.pkc.blurb": "El campeonato amateur de karting de Empuriabrava, con calendario, inscripciones y clasificación. La web la he hecho entera yo.",   // BORRADOR (revisión de textos)
    "proj.chess.blurb": "Ajedrez que se aprende moviendo piezas. Los ejercicios salen de las líneas de cada curso y de sus trampas, y las jugadas están revisadas con Stockfish 19.",   // BORRADOR (revisión de textos)
    "proj.uni.blurb": "Para quien se presenta a la PAU: calcula tu nota con las ponderaciones y la compara con las notas de corte oficiales. Gratis.",   // BORRADOR (revisión de textos)
    "proj.snap.blurb": "Una sala privada, una foto o un vídeo y pocos segundos para adivinar de quién es. Multijugador y en tiempo real.",   // BORRADOR (revisión de textos)
    "proj.nko.blurb": "Una mascota virtual que vive en tu escritorio: la cuidas, estudias con ella y le pones implantes para pelear. Gratis y de código abierto.",   // BORRADOR (NKo)
    "common.copy": "copiar",
    "common.cv": "descargar CV (PDF)",
    "common.copied": "copiado",
    "common.copyFail": "selecciona + ctrl c",
    "skills.note.near": "las que brillan ya las he usado.",   // BORRADOR (revisión de textos)
    "skills.note.far": "las apagadas las estoy aprendiendo.",   // BORRADOR (revisión de textos)
    "skills.hoverHint": "pasa el ratón para encenderlas, haz clic para acercarte, arrastra para girar",   // BORRADOR (revisión de textos)
    "skills.title": "mi stack",   // BORRADOR (revisión de diseño)
    "proj.how": "cómo está hecho",
    "skills.tapHint": "desliza para girarla, toca una esfera para acercarte",   // BORRADOR (revisión de textos)
    "skills.usedIn": "usado en"
  },
  ca: {
    "hint.scroll": "baixa per seguir",   // BORRADOR (revisión de textos)
    "hint.swipe": "llisca per seguir",   // BORRADOR (ordenar sobre mí)
    "hint.modes": "baixa per veure els modes",   // BORRADOR (revisión de textos)
    "hint.modesSwipe": "llisca cap amunt per veure els modes",   // BORRADOR
    "hint.aria": "baixa, o prem aquí per seguir",   // BORRADOR (revisión de textos)
    "back.worlds.aria": "tornar al selector de móns",
    "mode.btn": "mode",
    "mode.aria": "canviar de mode: experiència, simple o xat",
    "mode.head": "tria un mode",
    "mode.exp": "experiència",
    "mode.here": "ets aquí",
    "mode.simple": "simple",
    "mode.simple.s": "tot en una pàgina",   // BORRADOR (revisión de textos)
    "mode.chat": "xat",
    "mode.chat.s": "pregunta a ???",   // BORRADOR (chat en tercera persona)
    "world.portfolio": "portfolio / 2026",
    "frame.place": "girona, cat",
    "about.seek": "feina i projectes",   // BORRADOR (revisión de diseño)
    "about.job.label": "experiència",   // BORRADOR (panel de experiencia)
    "about.job.moral": "Desenvolupador full-stack júnior en pràctiques. Començo aviat, i són més de 900 hores.",   // BORRADOR (panel de experiencia)
    "about.job.karting": "Supervisor de pista durant tres estius. Atenia els clients i coordinava tasques amb l'equip.",   // BORRADOR (panel de experiencia)
    "about.me.label": "qui soc",   // BORRADOR (revisión de textos)
    "about.me.lead": "Soc l'Enric, de Girona, i a internet em dic NK. Estudio DAW. He fet el web d'un campionat de karting, una plataforma d'escacs (NK_Chess) i un joc multijugador (SnapRoulette). Tots tres estan publicats, i tinc dos projectes més en marxa.",   // BORRADOR (revisión de textos)
    "about.me.f1.label": "background",
    "about.me.f1": "Vaig fer el batxillerat de ciències. Abans d'escriure codi, desmunto el problema.",   // BORRADOR (revisión de textos)
    "about.me.f2.label": "disciplina",
    "about.me.f2": "Arts marcials mixtes, piano i bateria. D'aquí em ve la constància.",   // BORRADOR (revisión de textos)
    "about.me.f3.label": "aficions",   // BORRADOR (revisión de títulos)
    "about.me.f3": "F1, karting, videojocs i terminals retro. Per això aquest web en sembla una.",   // BORRADOR (revisión de textos)
    "about.me.hobbies": "Arts marcials mixtes, piano, bateria, F1, karting, videojocs i terminals retro. Per això aquest web en sembla una.",   // BORRADOR (ordenar sobre mí)
    "about.go.band": "tocar la bateria",   // BORRADOR (ordenar sobre mí)
    "about.go.duel": "jugar a escacs",   // BORRADOR (ordenar sobre mí)
    "play.tag": "aficions",   // BORRADOR (instrumentos y ajedrez)
    "play.pick": "instrument",   // BORRADOR (instrumentos y ajedrez)
    "play.drums": "bateria",   // BORRADOR (instrumentos y ajedrez)
    "play.keys": "piano",   // BORRADOR (instrumentos y ajedrez)
    "play.hint": "Toca amb el teclat o amb el ratolí.",   // BORRADOR (instrumentos y ajedrez)
    "play.hint.touch": "Toca amb els dits.",   // BORRADOR (instrumentos y ajedrez)
    "play.space": "espai",   // BORRADOR (instrumentos y ajedrez)
    "play.kick": "bombo",   // BORRADOR (instrumentos y ajedrez)
    "play.snare": "caixa",   // BORRADOR (instrumentos y ajedrez)
    "play.hat": "xarles",   // BORRADOR (instrumentos y ajedrez)
    "play.open": "xarles obert",   // BORRADOR (instrumentos y ajedrez)
    "play.tom1": "tom agut",   // BORRADOR (instrumentos y ajedrez)
    "play.tom2": "tom mitjà",   // BORRADOR (instrumentos y ajedrez)
    "play.floor": "tom de terra",   // BORRADOR (instrumentos y ajedrez)
    "play.crash": "crash",   // BORRADOR (instrumentos y ajedrez)
    "play.ride": "ride",   // BORRADOR (instrumentos y ajedrez)
    "sec.n.band": "Home orquestra",   // BORRADOR (instrumentos y ajedrez)
    "sec.h.band": "Toca la bateria i el piano.",   // BORRADOR (instrumentos y ajedrez)
    "duel.h": "Escacs",   // BORRADOR (instrumentos y ajedrez)
    "duel.p": "Juga una partida contra mi. Stockfish juga al meu nivell.",   // BORRADOR (instrumentos y ajedrez)
    "duel.dim": "tauler en 2D o 3D",   // BORRADOR (instrumentos y ajedrez)
    "duel.view": "vista",   // BORRADOR (instrumentos y ajedrez)
    "duel.view.l": "canviar la vista del tauler",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn": "Arrossega el tauler per girar-lo.",   // BORRADOR (instrumentos y ajedrez)
    "duel.turn.touch": "Llisca de costat per girar el tauler.",   // BORRADOR (instrumentos y ajedrez)
    "duel.board": "tauler d'escacs",   // BORRADOR (instrumentos y ajedrez)
    "duel.new": "partida nova",   // BORRADOR (instrumentos y ajedrez)
    "duel.side": "canviar de color",   // BORRADOR (instrumentos y ajedrez)
    "duel.engine": "motor:",   // BORRADOR (instrumentos y ajedrez)
    "duel.you": "Et toca.",   // BORRADOR (instrumentos y ajedrez)
    "duel.check": "Escac. Et toca.",   // BORRADOR (instrumentos y ajedrez)
    "duel.load": "Preparant la partida...",   // BORRADOR (instrumentos y ajedrez)
    "duel.think": "Estic pensant...",   // BORRADOR (instrumentos y ajedrez)
    "duel.win": "Escac i mat. M'has guanyat.",   // BORRADOR (instrumentos y ajedrez)
    "duel.lose": "Escac i mat. Guanyo jo.",   // BORRADOR (instrumentos y ajedrez)
    "duel.draw": "Taules.",   // BORRADOR (instrumentos y ajedrez)
    "duel.err": "El motor no s'ha carregat. Prova amb una partida nova.",   // BORRADOR (instrumentos y ajedrez)
    "duel.promo": "Tria una peça",   // BORRADOR (instrumentos y ajedrez)
    "duel.w": "blanc",   // BORRADOR (instrumentos y ajedrez)
    "duel.b": "negre",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.p": "peó",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.n": "cavall",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.b": "alfil",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.r": "torre",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.q": "dama",   // BORRADOR (instrumentos y ajedrez)
    "duel.n.k": "rei",   // BORRADOR (instrumentos y ajedrez)
    "ring.title": "cinc projectes, tres ja publicats",   // BORRADOR (titular de trabajo)
    "ring.hint": "cada tros de l'anell és un projecte. tria'n un i te l'ensenyo.",   // BORRADOR (revisión de textos)
    "ring.core": "{n} projectes",
    "sys.head": "mons",
    "sys.enter": "entrar",
    "sys.go": "anar-hi",
    "ring.close": "tancar",
    "ring.aria": "Detalls del projecte",
    "ring.open": "obrir {name}",
    "art.pkc": "classificació",
    "art.chess": "línies i exercicis",
    "art.uni": "notes d'accés",
    "art.snap": "sala privada",
    "proj.pkc.blurb": "El campionat amateur de karting d'Empuriabrava, amb calendari, inscripcions i classificació. El web l'he fet tot jo.",   // BORRADOR (revisión de textos)
    "proj.chess.blurb": "Escacs que s'aprenen movent peces. Els exercicis surten de les línies de cada curs i de les seves trampes, i les jugades estan revisades amb Stockfish 19.",   // BORRADOR (revisión de textos)
    "proj.uni.blurb": "Per a qui es presenta a la PAU: calcula la teva nota amb les ponderacions i la compara amb les notes de tall oficials. Gratis.",   // BORRADOR (revisión de textos)
    "proj.snap.blurb": "Una sala privada, una foto o un vídeo i pocs segons per endevinar de qui és. Multijugador i en temps real.",   // BORRADOR (revisión de textos)
    "proj.nko.blurb": "Una mascota virtual que viu al teu escriptori: la cuides, estudies amb ella i li poses implants per lluitar. Gratis i de codi obert.",   // BORRADOR (NKo)
    "common.copy": "copia",
    "common.cv": "descarrega el CV (PDF)",
    "common.copied": "copiat",
    "common.copyFail": "selecciona + ctrl c",
    "skills.note.near": "les que brillen ja les he fet servir.",   // BORRADOR (revisión de textos)
    "skills.note.far": "les apagades les estic aprenent.",   // BORRADOR (revisión de textos)
    "skills.hoverHint": "passa el ratolí per encendre-les, fes clic per acostar-t'hi, arrossega per girar",   // BORRADOR (revisión de textos)
    "skills.title": "el meu stack",   // BORRADOR (revisión de diseño)
    "proj.how": "com està fet",
    "skills.tapHint": "llisca per girar-la, toca una esfera per acostar-t'hi",   // BORRADOR (revisión de textos)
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
    "simple.desc": "Enric Masella's portfolio on a single page: who I am, what I've built and how to write to me.",   // BORRADOR (revisión de textos)
    "simple.full": "full experience",
    "simple.glance": "at a glance",
    "simple.k.base": "based in",
    "simple.k.study": "studying",
    "simple.k.seek": "looking for",
    "simple.k.langs": "languages",
    "simple.v.study": "DAW (Web Application Development) now, ??? next",
    "simple.v.job": "full-stack internship at Congelats Del Moral, starting soon",   // BORRADOR (modo simple)
    "simple.write": "I'm looking for work and projects. If you have something in mind, write to me.",   // BORRADOR (modo simple)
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
    "simple.desc": "Portfolio de Enric Masella en una sola página: quién soy, qué he hecho y cómo escribirme.",   // BORRADOR (revisión de textos)
    "simple.full": "experiencia completa",
    "simple.glance": "de un vistazo",
    "simple.k.base": "ubicación",
    "simple.k.study": "estudia",
    "simple.k.seek": "busca",
    "simple.k.langs": "idiomas",
    "simple.v.study": "DAW (Desarrollo de Aplicaciones Web) ahora, ??? después",
    "simple.v.job": "prácticas full-stack en Congelats Del Moral, empiezo pronto",   // BORRADOR (modo simple)
    "simple.write": "Busco trabajo y proyectos. Si tienes algo entre manos, escríbeme.",   // BORRADOR (modo simple)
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
    "simple.desc": "Portfolio de l'Enric Masella en una sola pàgina: qui soc, què he fet i com escriure'm.",   // BORRADOR (revisión de textos)
    "simple.full": "experiència completa",
    "simple.glance": "d'un cop d'ull",
    "simple.k.base": "ubicació",
    "simple.k.study": "estudia",
    "simple.k.seek": "busca",
    "simple.k.langs": "idiomes",
    "simple.v.study": "DAW (Desenvolupament d'Aplicacions Web) ara, ??? després",
    "simple.v.job": "pràctiques full-stack a Congelats Del Moral, començo aviat",   // BORRADOR (modo simple)
    "simple.write": "Busco feina i projectes. Si tens alguna cosa entre mans, escriu-me.",   // BORRADOR (modo simple)
    "simple.v.langs": "Castellà i català natius, anglès C1, italià intermedi-alt, francès intermedi",
    "simple.top": "tornar a dalt",
    "simple.nav": "Seccions"
  }
};

// Landing (ronda 11): selector de modos, explicación de cada modo y confirmación.
// Los nombres «modo simple» y su frase salen de simple.btn / simple.hint (arriba). Borrador de copy: revisar.
const stringsStage = {
  en: {
    "stage.pick": "choose a mode",   // BORRADOR (revisión de títulos)
    "stage.enter": "enter",
    "stage.exp.name": "experience mode",
    "stage.exp.hint": "You fly through my projects in 3D.",   // BORRADOR (revisión de textos)
    "stage.chat.name": "chat mode",
    "stage.chat.hint": "Type a question and ??? answers.",   // BORRADOR (chat en tercera persona)
    "stage.soon": "soon",
    "stage.chat.soon": "This mode is not ready yet. For now, pick another one.",
    "stage.chat.back": "back to the modes",
    "stage.home": "start",
    "stage.home.aria": "Back to the start, to pick another mode",   // BORRADOR (revisión de textos)
    "chat.logLabel": "conversation",
    "chat.sugLabel": "questions to try",
    "chat.label": "your question",
    "chat.ph": "type your question",   // BORRADOR (chat minimalista)
    "chat.send": "ask",
    "chat.privacy": "Answers come from this site's data. What you type stays in your browser.",
    "chat.you": "you",
    "chat.hi": "What do you want to know?",   // BORRADOR (chat minimalista)
    "chat.load.label": "loading the chat",   // BORRADOR (loader del chat)
    "chat.load.of": "{got} of {of} MB.",   // BORRADOR (loader del chat)
    "chat.load.once": "The chat downloads its model only the first time.",   // BORRADOR (loader del chat)
    "chat.load.skip": "go in now",   // BORRADOR (loader del chat)
    "chat.load.late": "Still loading, {pc} %. Until then I understand questions less well.",   // BORRADOR (loader del chat)
    "chat.load.off": "The model did not load. I still answer, but I understand questions less well.",   // BORRADOR (loader del chat)
    "chat.s1": "what has Enric built?",   // BORRADOR (chat en tercera persona)
    "chat.s2": "what's Enric's stack?",   // BORRADOR (chat en tercera persona)
    "chat.s3": "how do I contact Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s4": "can I see Enric's CV?",   // BORRADOR (chat en tercera persona)
    "chat.r.projects": "Enric has made {n} projects. {live} are already online:",   // BORRADOR (chat en tercera persona)
    "chat.r.skills": "Enric has worked with this:",   // BORRADOR (chat en tercera persona)
    "chat.r.contact": "The quickest way is an email:",   // BORRADOR (chat minimalista)
    "chat.r.cv": "Here it is:",   // BORRADOR (chat minimalista)
    "chat.r.avail": "Yes. Enric is {what}.",   // BORRADOR (chat en tercera persona)
    "chat.r.langs": "Enric speaks these languages:",   // BORRADOR (chat en tercera persona)
    "chat.r.none": "I don't have an answer for that. Ask me about Enric's projects, stack or CV, or how to get in touch.",   // BORRADOR (chat en tercera persona)
    "chat.r.hi": "Hi. What do you want to know about Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.thanks": "You're welcome.",   // BORRADOR (chat minimalista)
    "chat.r.me": "I'm ???, nice to meet you.",   // BORRADOR (chat en tercera persona)
    "chat.r.bot.how": "I'm not Enric, or a person. I'm a small model that runs in your browser: I work out what you're asking and pick the answer from what is written on this site.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.lead": "Enric is from Girona and goes by NK online. Enric is studying web development (DAW) and has built the site of a karting championship, a chess platform (NK_Chess) and a multiplayer game (SnapRoulette). All three are live, and two more projects are on the go.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f1": "Enric did science at school, and takes a problem apart before writing any code.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f2": "Mixed martial arts, piano and drums. That's where Enric learned to stick at things.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.moral": "Junior full-stack developer, as an intern. Starting soon, for more than 900 hours.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.karting": "Track supervisor for three summers, serving customers and coordinating tasks with the team.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r1.body": "Enric is studying DAW (web application development). Enric comes from science, and likes to take a problem apart before writing any code. The discipline comes from martial arts and music.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r7.body": "Enric is looking for work and projects. If you have something in mind, send Enric an email. And after DAW, ???.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.pkc.summary": "The amateur karting championship of Empuriabrava. Enric built the whole site: calendar, registration and standings. PHP and a database at the back, React at the front.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.nko.summary": "A virtual pet that lives on your desktop. You look after it, it keeps you company while you study, and you fit it with implants to fight in turn-based battles. It also has a story in three chapters. It's free and open source, and Enric is working on the mobile version.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.pkc.hard": "The database and the backend: Enric was still quite a beginner at the time. For example, the standings came from a stored table that went out of date. Now they are always worked out from the results. The projects after this one have been simpler for Enric.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did1": "Enric writes a course's line and the site makes the exercises from it: one for each position where it's your turn to move. That gives over 3,900 exercises without writing them one by one.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did2": "A script plays through every line and fails if a move is illegal. Stockfish 19 also analyses every position in the courses. That report helped Enric find and fix weak answers.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.problem": "Enric's own project: a group photo game for phones. Everyone's photos are on their own phone, and the game has to bring them together and show everyone the same thing at once, without accounts and without the photos being stored anywhere. And phones lock or lose the connection halfway through.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.did4": "A website can't ask for permission to the whole gallery. Enric made an app that opens the same site and can, so the game picks the photos at random without you choosing them.",   // BORRADOR (chat en tercera persona)
    "chat.r.maybe": "Are you asking about one of these?",   // BORRADOR (chat con modelo)
    "chat.r.or": "Or were you asking about this?",   // BORRADOR (chat con modelo)
    "chat.r.bot": "I'm ???. I just am.",   // BORRADOR (chat en tercera persona)
    "chat.me.yes": "Yes, I'm ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.no": "No. I'm ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.why": "It doesn't mean anything. I'm ???, that's all.",   // BORRADOR (chat en tercera persona)
    "chat.me.name": "I have no other name. I'm ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.how": "Fine, thanks. What do you want to know about Enric?",   // BORRADOR (chat en tercera persona)
    "chat.me.can": "I answer questions about Enric. These, for example:",   // BORRADOR (chat en tercera persona)
    "chat.me.made": "I'm part of Enric's site.",   // BORRADOR (chat en tercera persona)
    "chat.me.know": "What I know about Enric is what this site tells.",   // BORRADOR (chat en tercera persona)
    "chat.me.none": "I have none of that. I just am.",   // BORRADOR (chat en tercera persona)
    "chat.me.from": "I never leave this site. Enric is from {place}.",   // BORRADOR (chat en tercera persona)
    "chat.me.likes": "I have no hobbies. Enric does:",   // BORRADOR (chat en tercera persona)
    "chat.me.met": "Likewise. What do you want to know about Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.private": "That isn't on the site. Ask Enric by email:",   // BORRADOR (chat en tercera persona)
    "chat.r.job": "This is Enric's experience:",   // BORRADOR (chat en tercera persona)
    "chat.r.stack": "{name} is made with this:",   // BORRADOR (chat con modelo)
    "chat.r.ai": "Enric works with these AI tools:",   // BORRADOR (chat en tercera persona)
    "chat.r.code": "You can see the code of these projects:",   // BORRADOR (chat con modelo)
    "chat.r.site": "This site is made with HTML, CSS and JavaScript, with no frameworks. Almost everything that moves is characters drawn by code.",   // BORRADOR (chat con modelo)
    "chat.r.tech": "Enric has worked with {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.new": "Enric is learning {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.no": "{x} isn't on this site.",   // BORRADOR (chat con modelo)
    "chat.q.ai": "does Enric use AI to code?",   // BORRADOR (chat en tercera persona)
    "chat.q.code": "can I see Enric's code?",   // BORRADOR (chat en tercera persona)
    "chat.q.site": "how is this site made?",   // BORRADOR (chat con modelo)
    "chat.q.strong": "what are Enric's strengths?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.size": "who uses the karting site?",   // BORRADOR (chat con modelo)
    "chat.q.stack": "what is {name} made with?",   // BORRADOR (chat con modelo)
    "chat.q.langs": "what languages does Enric speak?",   // BORRADOR (chat en tercera persona)
    "chat.q.bot": "am I talking to an AI?",   // BORRADOR (chat con modelo)
    "chat.q.study": "what is Enric studying?",   // BORRADOR (chat en tercera persona)
    "chat.q.next": "what's next for Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.hobbies": "what are Enric's hobbies?",   // BORRADOR (chat en tercera persona)
    "chat.q.place": "where is Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.job": "where has Enric worked?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.why": "why does the karting site exist?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.points": "how are the karting points worked out?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.minors": "can under-18s sign up for karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.hard": "what was the hardest part of the karting site?",   // BORRADOR (chat con modelo)
    "chat.q.chess.why": "why a chess site?",   // BORRADOR (chat con modelo)
    "chat.q.chess.how": "how are the chess exercises made?",   // BORRADOR (chat con modelo)
    "chat.q.chess.check": "how are the chess moves checked?",   // BORRADOR (chat con modelo)
    "chat.q.chess.fail": "what if I get an exercise wrong?",   // BORRADOR (chat con modelo)
    "chat.q.chess.games": "can I look at my own chess games?",   // BORRADOR (chat con modelo)
    "chat.q.chess.size": "how many chess courses are there?",   // BORRADOR (chat con modelo)
    "chat.q.snap.why": "why did Enric make SnapRoulette?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.cheat": "how does SnapRoulette stop cheating?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.photos": "what happens to the photos in SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.drop": "what if the connection drops in SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.app": "does SnapRoulette have an app?",   // BORRADOR (chat con modelo)
    "chat.q.snap.size": "how many can play SnapRoulette?",   // BORRADOR (chat con modelo)
    "snd.btn": "sound",   // BORRADOR (ronda 34)
    "chat.about": "tell me about {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "is Enric looking for work?",   // BORRADOR (chat en tercera persona)
    "chat.s6": "who is Enric?",   // BORRADOR (chat en tercera persona)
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
    "shot.snap.2": "The room, your photos and the vote (test game)",   // BORRADOR (capturas)
    "shot.nko.1": "The room: each object opens a part of the game",   // BORRADOR (NKo)
    "shot.nko.2": "A battle at the market"   // BORRADOR (NKo)
  },
  es: {
    "stage.pick": "elige un modo",   // BORRADOR (revisión de títulos)
    "stage.enter": "entrar",
    "stage.exp.name": "modo experiencia",   // BORRADOR (revisión de textos)
    "stage.exp.hint": "Vuelas por mis proyectos en 3D.",   // BORRADOR (revisión de textos)
    "stage.chat.name": "modo chat",
    "stage.chat.hint": "Escribe una pregunta y ??? te responde.",   // BORRADOR (chat en tercera persona)
    "stage.soon": "pronto",
    "stage.chat.soon": "Este modo todavía no está listo. Por ahora, elige otro.",
    "stage.chat.back": "volver a los modos",
    "stage.home": "inicio",
    "stage.home.aria": "Volver al inicio y elegir otro modo",   // BORRADOR (revisión de textos)
    "chat.logLabel": "conversación",
    "chat.sugLabel": "preguntas para probar",
    "chat.label": "tu pregunta",
    "chat.ph": "escribe tu pregunta",   // BORRADOR (chat minimalista)
    "chat.send": "preguntar",
    "chat.privacy": "Las respuestas salen de los datos de esta web. Lo que escribes se queda en tu navegador.",
    "chat.you": "tú",
    "chat.hi": "¿Qué quieres saber?",   // BORRADOR (chat minimalista)
    "chat.load.label": "cargando el chat",   // BORRADOR (loader del chat)
    "chat.load.of": "{got} de {of} MB.",   // BORRADOR (loader del chat)
    "chat.load.once": "El chat descarga su modelo solo la primera vez.",   // BORRADOR (loader del chat)
    "chat.load.skip": "entrar ya",   // BORRADOR (loader del chat)
    "chat.load.late": "Sigue cargando, {pc} %. Hasta entonces entiendo peor las preguntas.",   // BORRADOR (loader del chat)
    "chat.load.off": "El modelo no se ha cargado. Te respondo igual, pero entiendo peor las preguntas.",   // BORRADOR (loader del chat)
    "chat.s1": "¿qué ha hecho Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s2": "¿qué stack usa Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s3": "¿cómo contacto con Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s4": "¿puedo ver el CV de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.projects": "Enric ha hecho {n} proyectos. {live} ya están publicados:",   // BORRADOR (chat en tercera persona)
    "chat.r.skills": "Enric ha trabajado con esto:",   // BORRADOR (chat en tercera persona)
    "chat.r.contact": "Lo más rápido es un correo:",   // BORRADOR (chat minimalista)
    "chat.r.cv": "Aquí lo tienes:",   // BORRADOR (chat minimalista)
    "chat.r.avail": "Sí. Enric está {what}.",   // BORRADOR (chat en tercera persona)
    "chat.r.langs": "Enric habla estos idiomas:",   // BORRADOR (chat en tercera persona)
    "chat.r.none": "Para eso no tengo respuesta. Pregúntame por los proyectos de Enric, su stack, su CV o cómo contactar.",   // BORRADOR (chat en tercera persona)
    "chat.r.hi": "Hola. ¿Qué quieres saber de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.thanks": "A ti.",   // BORRADOR (chat minimalista)
    "chat.r.me": "Soy ???, encantado.",   // BORRADOR (chat en tercera persona)
    "chat.r.bot.how": "No soy Enric, ni una persona. Soy un modelo pequeño que funciona en tu navegador: entiendo la pregunta y elijo la respuesta entre lo que hay escrito en esta web.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.lead": "Enric es de Girona, y en internet se llama NK. Estudia DAW. Ha hecho la web de un campeonato de karting, una plataforma de ajedrez (NK_Chess) y un juego multijugador (SnapRoulette). Los tres están publicados, y tiene dos proyectos más en marcha.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f1": "Enric hizo el bachillerato de ciencias. Antes de escribir código, desmonta el problema.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f2": "Artes marciales mixtas, piano y batería. De ahí le viene la constancia.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.moral": "Desarrollador full-stack junior en prácticas. Empieza pronto, y son más de 900 horas.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.karting": "Supervisor de pista durante tres veranos. Atendía a los clientes y coordinaba tareas con el equipo.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r1.body": "Enric estudia DAW (Desarrollo de Aplicaciones Web). Viene de ciencias, así que antes de escribir código le gusta desmontar el problema. Las artes marciales y la música le han dado disciplina.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r7.body": "Enric busca trabajo y proyectos. Si tienes algo entre manos, escríbele. Y después de DAW, ???.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.pkc.summary": "El campeonato amateur de karting de Empuriabrava. Su web la ha hecho entera Enric: calendario, inscripciones y clasificación. Detrás hay PHP y una base de datos. Delante, React.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.nko.summary": "Una mascota virtual que vive en tu escritorio. La cuidas, te acompaña mientras estudias y le pones implantes para pelear en combates por turnos. También tiene una historia de tres capítulos. Es gratis y de código abierto, y Enric está trabajando en la versión para móvil.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.pkc.hard": "La base de datos y el backend: cuando la hizo, Enric aún era bastante novato. Por ejemplo, la clasificación salía de una tabla guardada que se quedaba desfasada. Ahora se calcula siempre a partir de los resultados. Los proyectos que ha hecho después le han resultado más simples.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did1": "Enric escribe la línea de un curso y la web saca de ella los ejercicios: uno por cada posición en la que te toca mover. Así salen más de 3.900 sin escribirlos uno a uno.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did2": "Un script reproduce todas las líneas y falla si hay una jugada ilegal. Además, Stockfish 19 analiza todas las posiciones de los cursos. Con ese informe, Enric encontró y corrigió respuestas flojas.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.problem": "Es un proyecto propio de Enric: un juego de fotos en grupo para el móvil. Cada uno tiene las suyas en su teléfono, y hay que juntarlas en una misma partida y que todos vean lo mismo a la vez, sin cuentas y sin que las fotos se queden guardadas en ningún sitio. Y los móviles se bloquean o pierden la conexión a media partida.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.did4": "Una web no puede pedir permiso para toda la galería. Enric hizo una app que abre la misma web y sí puede, así que el juego saca las fotos al azar sin que las elijas tú.",   // BORRADOR (chat en tercera persona)
    "chat.r.maybe": "¿Preguntas por algo de esto?",   // BORRADOR (chat con modelo)
    "chat.r.or": "¿O preguntabas por esto?",   // BORRADOR (chat con modelo)
    "chat.r.bot": "Soy ???. Simplemente soy.",   // BORRADOR (chat en tercera persona)
    "chat.me.yes": "Sí, soy ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.no": "No. Yo soy ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.why": "No significa nada. Soy ???, y ya está.",   // BORRADOR (chat en tercera persona)
    "chat.me.name": "No tengo otro nombre. Soy ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.how": "Bien, gracias. ¿Qué quieres saber de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.me.can": "Contesto preguntas sobre Enric. Estas, por ejemplo:",   // BORRADOR (chat en tercera persona)
    "chat.me.made": "Soy parte de la web de Enric.",   // BORRADOR (chat en tercera persona)
    "chat.me.know": "De Enric sé lo que cuenta esta web.",   // BORRADOR (chat en tercera persona)
    "chat.me.none": "Yo de eso no tengo. Simplemente soy.",   // BORRADOR (chat en tercera persona)
    "chat.me.from": "Yo no salgo de esta web. Enric es de {place}.",   // BORRADOR (chat en tercera persona)
    "chat.me.likes": "Yo no tengo aficiones. Enric sí:",   // BORRADOR (chat en tercera persona)
    "chat.me.met": "Igualmente. ¿Qué quieres saber de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.private": "Eso no está en la web. Pregúntaselo a Enric por correo:",   // BORRADOR (chat en tercera persona)
    "chat.r.job": "Esta es la experiencia de Enric:",   // BORRADOR (chat en tercera persona)
    "chat.r.stack": "{name} está hecho con esto:",   // BORRADOR (chat con modelo)
    "chat.r.ai": "Enric trabaja con estas herramientas de IA:",   // BORRADOR (chat en tercera persona)
    "chat.r.code": "Puedes ver el código de estos proyectos:",   // BORRADOR (chat con modelo)
    "chat.r.site": "Esta web está hecha con HTML, CSS y JavaScript, sin frameworks. Casi todo lo que se mueve son caracteres dibujados con código.",   // BORRADOR (chat con modelo)
    "chat.r.tech": "Enric ha trabajado con {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.new": "Enric está aprendiendo {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.no": "{x} no sale en esta web.",   // BORRADOR (chat con modelo)
    "chat.q.ai": "¿Enric usa IA para programar?",   // BORRADOR (chat en tercera persona)
    "chat.q.code": "¿puedo ver el código de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.site": "¿cómo está hecha esta web?",   // BORRADOR (chat con modelo)
    "chat.q.strong": "¿cuáles son los puntos fuertes de Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.size": "¿quién usa la web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.stack": "¿con qué está hecho {name}?",   // BORRADOR (chat con modelo)
    "chat.q.langs": "¿qué idiomas habla Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.bot": "¿hablo con una IA?",   // BORRADOR (chat con modelo)
    "chat.q.study": "¿qué estudia Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.next": "¿qué quiere hacer Enric ahora?",   // BORRADOR (chat en tercera persona)
    "chat.q.hobbies": "¿qué aficiones tiene Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.place": "¿dónde está Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.job": "¿dónde ha trabajado Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.why": "¿por qué existe la web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.points": "¿cómo se calculan los puntos de karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.minors": "¿pueden apuntarse menores al karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.hard": "¿qué fue lo más difícil de la web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.chess.why": "¿por qué una web de ajedrez?",   // BORRADOR (chat con modelo)
    "chat.q.chess.how": "¿cómo se hacen los ejercicios de ajedrez?",   // BORRADOR (chat con modelo)
    "chat.q.chess.check": "¿cómo se revisan las jugadas de ajedrez?",   // BORRADOR (chat con modelo)
    "chat.q.chess.fail": "¿y si fallo un ejercicio?",   // BORRADOR (chat con modelo)
    "chat.q.chess.games": "¿puedo mirar mis partidas de ajedrez?",   // BORRADOR (chat con modelo)
    "chat.q.chess.size": "¿cuántos cursos de ajedrez hay?",   // BORRADOR (chat con modelo)
    "chat.q.snap.why": "¿por qué hizo Enric SnapRoulette?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.cheat": "¿cómo se evitan las trampas en SnapRoulette?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.photos": "¿qué pasa con las fotos en SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.drop": "¿y si se va la conexión en SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.app": "¿SnapRoulette tiene app?",   // BORRADOR (chat con modelo)
    "chat.q.snap.size": "¿cuántos pueden jugar a SnapRoulette?",   // BORRADOR (chat con modelo)
    "snd.btn": "sonido",   // BORRADOR (ronda 34)
    "chat.about": "háblame de {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "¿Enric busca trabajo?",   // BORRADOR (chat en tercera persona)
    "chat.s6": "¿quién es Enric?",   // BORRADOR (chat en tercera persona)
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
    "shot.snap.2": "La sala, tus fotos y el voto (partida de prueba)",   // BORRADOR (capturas)
    "shot.nko.1": "La habitación: cada objeto abre una parte del juego",   // BORRADOR (NKo)
    "shot.nko.2": "Un combate en el mercado"   // BORRADOR (NKo)
  },
  ca: {
    "stage.pick": "tria un mode",   // BORRADOR (revisión de títulos)
    "stage.enter": "entrar",
    "stage.exp.name": "mode experiència",   // BORRADOR (revisión de textos)
    "stage.exp.hint": "Voles pels meus projectes en 3D.",   // BORRADOR (revisión de textos)
    "stage.chat.name": "mode xat",
    "stage.chat.hint": "Escriu una pregunta i ??? et respon.",   // BORRADOR (chat en tercera persona)
    "stage.soon": "aviat",
    "stage.chat.soon": "Aquest mode encara no està llest. De moment, tria'n un altre.",
    "stage.chat.back": "tornar als modes",
    "stage.home": "inici",
    "stage.home.aria": "Tornar a l'inici i triar un altre mode",   // BORRADOR (revisión de textos)
    "chat.logLabel": "conversa",
    "chat.sugLabel": "preguntes per provar",
    "chat.label": "la teva pregunta",
    "chat.ph": "escriu la teva pregunta",   // BORRADOR (chat minimalista)
    "chat.send": "preguntar",
    "chat.privacy": "Les respostes surten de les dades d'aquesta web. El que escrius es queda al teu navegador.",
    "chat.you": "tu",
    "chat.hi": "Què vols saber?",   // BORRADOR (chat minimalista)
    "chat.load.label": "carregant el xat",   // BORRADOR (loader del chat)
    "chat.load.of": "{got} de {of} MB.",   // BORRADOR (loader del chat)
    "chat.load.once": "El xat descarrega el seu model només el primer cop.",   // BORRADOR (loader del chat)
    "chat.load.skip": "entra ja",   // BORRADOR (loader del chat)
    "chat.load.late": "Encara es carrega, {pc} %. Fins llavors entenc pitjor les preguntes.",   // BORRADOR (loader del chat)
    "chat.load.off": "El model no s'ha carregat. Et responc igualment, però entenc pitjor les preguntes.",   // BORRADOR (loader del chat)
    "chat.s1": "què ha fet l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s2": "quin stack fa servir l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s3": "com contacto amb l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.s4": "puc veure el CV de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.projects": "L'Enric ha fet {n} projectes. {live} ja estan publicats:",   // BORRADOR (chat en tercera persona)
    "chat.r.skills": "L'Enric ha treballat amb això:",   // BORRADOR (chat en tercera persona)
    "chat.r.contact": "El més ràpid és un correu:",   // BORRADOR (chat minimalista)
    "chat.r.cv": "Aquí el tens:",   // BORRADOR (chat minimalista)
    "chat.r.avail": "Sí. L'Enric està {what}.",   // BORRADOR (chat en tercera persona)
    "chat.r.langs": "L'Enric parla aquests idiomes:",   // BORRADOR (chat en tercera persona)
    "chat.r.none": "Per a això no tinc resposta. Pregunta'm pels projectes de l'Enric, el seu stack, el seu CV o com contactar-hi.",   // BORRADOR (chat en tercera persona)
    "chat.r.hi": "Hola. Què vols saber de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.thanks": "A tu.",   // BORRADOR (chat minimalista)
    "chat.r.me": "Soc ???, encantat.",   // BORRADOR (chat en tercera persona)
    "chat.r.bot.how": "No soc l'Enric, ni una persona. Soc un model petit que funciona al teu navegador: entenc la pregunta i trio la resposta entre el que hi ha escrit en aquest web.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.lead": "L'Enric és de Girona, i a internet es diu NK. Estudia DAW. Ha fet el web d'un campionat de karting, una plataforma d'escacs (NK_Chess) i un joc multijugador (SnapRoulette). Tots tres estan publicats, i té dos projectes més en marxa.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f1": "L'Enric va fer el batxillerat de ciències. Abans d'escriure codi, desmunta el problema.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.me.f2": "Arts marcials mixtes, piano i bateria. D'aquí li ve la constància.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.moral": "Desenvolupador full-stack júnior en pràctiques. Comença aviat, i són més de 900 hores.",   // BORRADOR (chat en tercera persona)
    "chat.him.about.job.karting": "Supervisor de pista durant tres estius. Atenia els clients i coordinava tasques amb l'equip.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r1.body": "L'Enric estudia DAW (Desenvolupament d'Aplicacions Web). Ve de ciències, així que abans d'escriure codi li agrada desmuntar el problema. Les arts marcials i la música li han donat disciplina.",   // BORRADOR (chat en tercera persona)
    "chat.him.timeline.r7.body": "L'Enric busca feina i projectes. Si tens alguna cosa entre mans, escriu-li. I després de DAW, ???.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.pkc.summary": "El campionat amateur de karting d'Empuriabrava. El seu web l'ha fet tot l'Enric: calendari, inscripcions i classificació. Al darrere hi ha PHP i una base de dades. Al davant, React.",   // BORRADOR (chat en tercera persona)
    "chat.him.proj.nko.summary": "Una mascota virtual que viu al teu escriptori. La cuides, t'acompanya mentre estudies i li poses implants per lluitar en combats per torns. També té una història de tres capítols. És gratis i de codi obert, i l'Enric està treballant en la versió per a mòbil.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.pkc.hard": "La base de dades i el backend: quan el va fer, l'Enric encara era força novell. Per exemple, la classificació sortia d'una taula desada que quedava desfasada. Ara es calcula sempre a partir dels resultats. Els projectes que ha fet després li han resultat més simples.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did1": "L'Enric escriu la línia d'un curs i el web en treu els exercicis: un per cada posició en què et toca moure. Així en surten més de 3.900 sense escriure'ls un per un.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.chess.did2": "Un script reprodueix totes les línies i falla si hi ha una jugada il·legal. A més, Stockfish 19 analitza totes les posicions dels cursos. Amb aquest informe, l'Enric va trobar i corregir respostes fluixes.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.problem": "És un projecte propi de l'Enric: un joc de fotos en grup per al mòbil. Cadascú té les seves al seu telèfon, i cal ajuntar-les en una mateixa partida i que tothom vegi el mateix alhora, sense comptes i sense que les fotos quedin desades enlloc. I els mòbils es bloquegen o perden la connexió a mitja partida.",   // BORRADOR (chat en tercera persona)
    "chat.him.case.snap.did4": "Un web no pot demanar permís per a tota la galeria. L'Enric va fer una app que obre el mateix web i sí que pot, així que el joc treu les fotos a l'atzar sense que les triïs tu.",   // BORRADOR (chat en tercera persona)
    "chat.r.maybe": "Preguntes per alguna d'aquestes coses?",   // BORRADOR (chat con modelo)
    "chat.r.or": "O preguntaves per això?",   // BORRADOR (chat con modelo)
    "chat.r.bot": "Soc ???. Simplement soc.",   // BORRADOR (chat en tercera persona)
    "chat.me.yes": "Sí, soc ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.no": "No. Jo soc ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.why": "No significa res. Soc ???, i ja està.",   // BORRADOR (chat en tercera persona)
    "chat.me.name": "No tinc cap altre nom. Soc ???.",   // BORRADOR (chat en tercera persona)
    "chat.me.how": "Bé, gràcies. Què vols saber de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.me.can": "Contesto preguntes sobre l'Enric. Aquestes, per exemple:",   // BORRADOR (chat en tercera persona)
    "chat.me.made": "Soc part del web de l'Enric.",   // BORRADOR (chat en tercera persona)
    "chat.me.know": "De l'Enric sé el que explica aquest web.",   // BORRADOR (chat en tercera persona)
    "chat.me.none": "Jo d'això no en tinc. Simplement soc.",   // BORRADOR (chat en tercera persona)
    "chat.me.from": "Jo no surto d'aquest web. L'Enric és de {place}.",   // BORRADOR (chat en tercera persona)
    "chat.me.likes": "Jo no tinc aficions. L'Enric sí:",   // BORRADOR (chat en tercera persona)
    "chat.me.met": "Igualment. Què vols saber de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.r.private": "Això no és al web. Pregunta-ho a l'Enric per correu:",   // BORRADOR (chat en tercera persona)
    "chat.r.job": "Aquesta és l'experiència de l'Enric:",   // BORRADOR (chat en tercera persona)
    "chat.r.stack": "{name} està fet amb això:",   // BORRADOR (chat con modelo)
    "chat.r.ai": "L'Enric treballa amb aquestes eines d'IA:",   // BORRADOR (chat en tercera persona)
    "chat.r.code": "Pots veure el codi d'aquests projectes:",   // BORRADOR (chat con modelo)
    "chat.r.site": "Aquest web està fet amb HTML, CSS i JavaScript, sense frameworks. Gairebé tot el que es mou són caràcters dibuixats amb codi.",   // BORRADOR (chat con modelo)
    "chat.r.tech": "L'Enric ha treballat amb {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.new": "L'Enric està aprenent {x}.",   // BORRADOR (chat en tercera persona)
    "chat.r.tech.no": "{x} no surt en aquest web.",   // BORRADOR (chat con modelo)
    "chat.q.ai": "l'Enric fa servir IA per programar?",   // BORRADOR (chat en tercera persona)
    "chat.q.code": "puc veure el codi de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.site": "com està fet aquest web?",   // BORRADOR (chat con modelo)
    "chat.q.strong": "quins són els punts forts de l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.size": "qui fa servir el web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.stack": "amb què està fet {name}?",   // BORRADOR (chat con modelo)
    "chat.q.langs": "quins idiomes parla l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.bot": "parlo amb una IA?",   // BORRADOR (chat con modelo)
    "chat.q.study": "què estudia l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.next": "què vol fer ara l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.hobbies": "quines aficions té l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.place": "on és l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.job": "on ha treballat l'Enric?",   // BORRADOR (chat en tercera persona)
    "chat.q.pkc.why": "per què existeix el web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.points": "com es calculen els punts de karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.minors": "es poden apuntar menors al karting?",   // BORRADOR (chat con modelo)
    "chat.q.pkc.hard": "què va ser el més difícil del web de karting?",   // BORRADOR (chat con modelo)
    "chat.q.chess.why": "per què un web d'escacs?",   // BORRADOR (chat con modelo)
    "chat.q.chess.how": "com es fan els exercicis d'escacs?",   // BORRADOR (chat con modelo)
    "chat.q.chess.check": "com es revisen les jugades d'escacs?",   // BORRADOR (chat con modelo)
    "chat.q.chess.fail": "i si fallo un exercici?",   // BORRADOR (chat con modelo)
    "chat.q.chess.games": "puc mirar les meves partides d'escacs?",   // BORRADOR (chat con modelo)
    "chat.q.chess.size": "quants cursos d'escacs hi ha?",   // BORRADOR (chat con modelo)
    "chat.q.snap.why": "per què va fer l'Enric SnapRoulette?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.cheat": "com s'eviten les trampes a SnapRoulette?",   // BORRADOR (chat en tercera persona)
    "chat.q.snap.photos": "què passa amb les fotos a SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.drop": "i si es perd la connexió a SnapRoulette?",   // BORRADOR (chat con modelo)
    "chat.q.snap.app": "SnapRoulette té app?",   // BORRADOR (chat con modelo)
    "chat.q.snap.size": "quants poden jugar a SnapRoulette?",   // BORRADOR (chat con modelo)
    "snd.btn": "so",   // BORRADOR (ronda 34)
    "chat.about": "parla'm de {name}",   // BORRADOR (chat nuevo)
    "chat.s5": "l'Enric busca feina?",   // BORRADOR (chat en tercera persona)
    "chat.s6": "qui és l'Enric?",   // BORRADOR (chat en tercera persona)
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
    "shot.snap.2": "La sala, les teves fotos i el vot (partida de prova)",   // BORRADOR (capturas)
    "shot.nko.1": "L'habitació: cada objecte obre una part del joc",   // BORRADOR (NKo)
    "shot.nko.2": "Un combat al mercat"   // BORRADOR (NKo)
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
    "term.h.sound": "turn the sound on or off",   // BORRADOR (sonido)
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
    "term.h.sound": "encender o apagar el sonido",   // BORRADOR (sonido)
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
    "term.h.sound": "engegar o apagar el so",   // BORRADOR (sonido)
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
    "compass.next": "següent: {world}"   // BORRADOR (ronda 28: brújula)
  }
};


/* a project told as a case (js/case.js) */
const stringsCase = {
  en: {
    "case.problem": "The problem",   // BORRADOR (caso)
    "case.did": "What I did",   // BORRADOR (caso)
    "case.hard": "The hardest part",   // BORRADOR (caso)
    "case.result": "How it turned out",   // BORRADOR (caso)
    "case.video": "On video",   // BORRADOR (caso)
    "case.open": "see the case",   // BORRADOR (caso)
    "case.play": "watch the video",   // BORRADOR (caso)
    "case.pkc.problem": "This was a commission. The championship's points were kept in a spreadsheet. Each grand prix has three races, and the prefinal scores on a different scale from the two finals.",   // BORRADOR (caso)
    "case.pkc.did1.h": "The site works out the points",   // BORRADOR (caso)
    "case.pkc.did1": "The organisers upload the grand prix CSV and the site only reads the name and the position. It works out the points itself with the official scales, so an adding-up mistake in the sheet never reaches the standings.",   // BORRADOR (caso)
    "case.pkc.did2.h": "If it doesn't know a name, it asks",   // BORRADOR (caso)
    "case.pkc.did2": "A driver's name in the sheet may be written differently from the one on their account. The organisers say who it is once, and the site remembers it for the next grands prix.",   // BORRADOR (caso)
    "case.pkc.did3.h": "Nobody loses their points",   // BORRADOR (caso)
    "case.pkc.did3": "If someone races without an account, their results are kept. When they sign up, the site gives them their results.",   // BORRADOR (caso)
    "case.pkc.did4.h": "Under-18s",   // BORRADOR (caso)
    "case.pkc.did4": "You can't create an account if you are under 14. From 14 to 17 you need permission from a parent or guardian.",   // BORRADOR (caso)
    "case.pkc.hard": "The database and the backend: I was still quite a beginner when I made it. For example, the standings came from a stored table that went out of date. Now they are always worked out from the results. The projects I made after this one have been simpler for me.",   // BORRADOR (caso)
    "case.pkc.result": "It's live at protecsolkartingcup.com, with the calendar, registration, the standings and the driver and team profiles. The whole 2026 season is there: 8 grands prix and results for 50 drivers.",   // BORRADOR (caso)
    "case.pkc.video": "Uploading the results of a grand prix and seeing the standings change. The drivers are made up.",   // BORRADOR (caso)
    "case.chess.problem": "An opening is a lot of moves to remember, and one wrong move in a course teaches something false. The idea was to learn by moving pieces, without videos, and to be able to check 73 courses without going through them by hand.",   // BORRADOR (caso)
    "case.chess.did1.h": "The exercises come from the lines",   // BORRADOR (caso)
    "case.chess.did1": "I write a course's line and the site makes the exercises from it: one for each position where it's your turn to move. That gives over 3,900 exercises without writing them one by one.",   // BORRADOR (caso)
    "case.chess.did2.h": "The moves are checked",   // BORRADOR (caso)
    "case.chess.did2": "A script plays through every line and fails if a move is illegal. Stockfish 19 also analyses every position in the courses. That report helped me find and fix weak answers.",   // BORRADOR (caso)
    "case.chess.did3.h": "What you get wrong comes back",   // BORRADOR (caso)
    "case.chess.did3": "If you miss an exercise, you get it again that same day. As you get it right it takes longer to come back, up to 90 days.",   // BORRADOR (caso)
    "case.chess.did4.h": "It looks at your games",   // BORRADOR (caso)
    "case.chess.did4": "You bring them from Lichess, Chess.com or a PGN file. The site tells you which move leaves the course and what the course teaches there.",   // BORRADOR (caso)
    "case.chess.result": "It's live at nkchess-tool.vercel.app and works without an account. It has 73 courses and over 3,900 exercises. There's no server: Stockfish runs in your browser, and your progress is saved there too.",   // BORRADOR (caso)
    "case.chess.video": "Studying a line, getting an exercise wrong and then right, and seeing where a game leaves the course. The game is made up. Pieces: Anarcandy, by caderek (CC BY-NC-SA 4.0).",   // BORRADOR (caso)
    "case.snap.problem": "My own project: a group photo game for phones. Everyone's photos are on their own phone, and the game has to bring them together and show everyone the same thing at once, without accounts and without the photos being stored anywhere. And phones lock or lose the connection halfway through.",   // BORRADOR (caso)
    "case.snap.did1.h": "The server runs the game",   // BORRADOR (caso)
    "case.snap.did1": "It keeps the rounds, the time and the points. The phone only shows the photo and sends your vote. The server doesn't say whose photo it is until the round ends, so you can't cheat by looking at what reaches the phone.",   // BORRADOR (caso)
    "case.snap.did2.h": "Photos aren't stored",   // BORRADOR (caso)
    "case.snap.did2": "Before a photo is uploaded, the browser shrinks it and strips its data, location included. On the server it is only held in memory, and it is deleted when the room closes.",   // BORRADOR (caso)
    "case.snap.did3.h": "If you drop out, you get your place back",   // BORRADOR (caso)
    "case.snap.did3": "If your phone locks or the network goes, you come back to the game on your own, with your points. Nobody can hold it up either: the host can start without whoever is missing and, if it's the host who isn't there, after 90 seconds anyone who is ready can start.",   // BORRADOR (caso)
    "case.snap.did4.h": "An Android app",   // BORRADOR (caso)
    "case.snap.did4": "A website can't ask for permission to the whole gallery. I made an app that opens the same site and can, so the game picks the photos at random without you choosing them.",   // BORRADOR (caso)
    "case.snap.result": "It's live at snaproulette-production.up.railway.app and you play in the browser, without an account. You need at least one more person, and up to 10 can play. The server goes to sleep when nobody is playing, so the first visit can take a few seconds. Its automated tests run on every change.",   // BORRADOR (caso)
    "case.snap.video": "A game seen from three phones at once: joining the room, drawing photos at random and guessing whose each one is. It's a test game, with public domain photos."   // BORRADOR (caso)
  },
  es: {
    "case.problem": "El problema",   // BORRADOR (caso)
    "case.did": "Qué hice",   // BORRADOR (caso)
    "case.hard": "Lo más difícil",   // BORRADOR (caso)
    "case.result": "Cómo ha quedado",   // BORRADOR (caso)
    "case.video": "En vídeo",   // BORRADOR (caso)
    "case.open": "ver el caso",   // BORRADOR (caso)
    "case.play": "ver el vídeo",   // BORRADOR (caso)
    "case.pkc.problem": "Fue un encargo. Los puntos del campeonato se llevaban en una hoja de cálculo. Cada gran premio tiene tres carreras, y la prefinal puntúa con una escala distinta a la de las dos finales.",   // BORRADOR (caso)
    "case.pkc.did1.h": "La web calcula los puntos",   // BORRADOR (caso)
    "case.pkc.did1": "La organización sube el CSV del gran premio y la web solo lee el nombre y la posición. Los puntos los calcula ella con las escalas oficiales, así que un error de suma en la hoja no llega a la clasificación.",   // BORRADOR (caso)
    "case.pkc.did2.h": "Si no reconoce un nombre, pregunta",   // BORRADOR (caso)
    "case.pkc.did2": "En la hoja un piloto puede salir escrito de otra manera que en su cuenta. La organización dice quién es una vez y la web lo recuerda para los siguientes grandes premios.",   // BORRADOR (caso)
    "case.pkc.did3.h": "Nadie pierde sus puntos",   // BORRADOR (caso)
    "case.pkc.did3": "Si alguien corre sin tener cuenta, sus resultados se guardan. Cuando se registra, la web se los asigna.",   // BORRADOR (caso)
    "case.pkc.did4.h": "Menores de edad",   // BORRADOR (caso)
    "case.pkc.did4": "Con menos de 14 años no se puede crear una cuenta. De 14 a 17 hace falta la autorización de un padre, una madre o un tutor.",   // BORRADOR (caso)
    "case.pkc.hard": "La base de datos y el backend: cuando la hice aún era bastante novato. Por ejemplo, la clasificación salía de una tabla guardada que se quedaba desfasada. Ahora se calcula siempre a partir de los resultados. Los proyectos que he hecho después me han resultado más simples.",   // BORRADOR (caso)
    "case.pkc.result": "Está publicada en protecsolkartingcup.com, con el calendario, las inscripciones, la clasificación y los perfiles de pilotos y equipos. La temporada 2026 está completa: 8 grandes premios y resultados de 50 pilotos.",   // BORRADOR (caso)
    "case.pkc.video": "Subir los resultados de un gran premio y ver cómo cambia la clasificación. Los pilotos son inventados.",   // BORRADOR (caso)
    "case.chess.problem": "Una apertura son muchas jugadas que recordar, y una sola mal puesta en un curso enseña algo falso. La idea era aprender moviendo piezas, sin vídeos, y poder revisar 73 cursos sin repasarlos a mano.",   // BORRADOR (caso)
    "case.chess.did1.h": "Los ejercicios salen de las líneas",   // BORRADOR (caso)
    "case.chess.did1": "Escribo la línea de un curso y la web saca de ella los ejercicios: uno por cada posición en la que te toca mover. Así salen más de 3.900 sin escribirlos uno a uno.",   // BORRADOR (caso)
    "case.chess.did2.h": "Las jugadas están revisadas",   // BORRADOR (caso)
    "case.chess.did2": "Un script reproduce todas las líneas y falla si hay una jugada ilegal. Además, Stockfish 19 analiza todas las posiciones de los cursos. Con ese informe encontré y corregí respuestas flojas.",   // BORRADOR (caso)
    "case.chess.did3.h": "Lo que fallas vuelve",   // BORRADOR (caso)
    "case.chess.did3": "Si fallas un ejercicio, te vuelve a salir ese mismo día. Cuando lo aciertas tarda cada vez más en volver, hasta 90 días.",   // BORRADOR (caso)
    "case.chess.did4.h": "Mira tus partidas",   // BORRADOR (caso)
    "case.chess.did4": "Las traes de Lichess, de Chess.com o en un archivo PGN. La web te dice en qué jugada te sales del curso y qué enseña el curso ahí.",   // BORRADOR (caso)
    "case.chess.result": "Está publicada en nkchess-tool.vercel.app y funciona sin cuenta. Tiene 73 cursos y más de 3.900 ejercicios. No hay servidor: Stockfish corre en tu navegador, y el progreso también se guarda ahí.",   // BORRADOR (caso)
    "case.chess.video": "Estudiar una línea, fallar un ejercicio y acertarlo, y ver en qué jugada se sale del curso una partida. La partida es inventada. Piezas: Anarcandy, de caderek (CC BY-NC-SA 4.0).",   // BORRADOR (caso)
    "case.snap.problem": "Es un proyecto propio: un juego de fotos en grupo para el móvil. Cada uno tiene las suyas en su teléfono, y hay que juntarlas en una misma partida y que todos vean lo mismo a la vez, sin cuentas y sin que las fotos se queden guardadas en ningún sitio. Y los móviles se bloquean o pierden la conexión a media partida.",   // BORRADOR (caso)
    "case.snap.did1.h": "El servidor lleva la partida",   // BORRADOR (caso)
    "case.snap.did1": "Lleva las rondas, el tiempo y los puntos. El móvil solo enseña la foto y envía tu voto. El servidor no dice de quién es hasta que acaba la ronda, así que no se puede hacer trampa mirando lo que llega al móvil.",   // BORRADOR (caso)
    "case.snap.did2.h": "Las fotos no se guardan",   // BORRADOR (caso)
    "case.snap.did2": "Antes de subir una foto, el navegador la reduce y le quita los datos, también la ubicación. En el servidor solo está en memoria, y se borra cuando se cierra la sala.",   // BORRADOR (caso)
    "case.snap.did3.h": "Si te caes, recuperas tu sitio",   // BORRADOR (caso)
    "case.snap.did3": "Si se bloquea el móvil o se va la red, vuelves solo a la partida, con tus puntos. Tampoco puede pararla nadie: el anfitrión puede empezar sin quien falte y, si el que no está es él, a los 90 segundos puede empezar cualquiera que esté listo.",   // BORRADOR (caso)
    "case.snap.did4.h": "Una app para Android",   // BORRADOR (caso)
    "case.snap.did4": "Una web no puede pedir permiso para toda la galería. Hice una app que abre la misma web y sí puede, así que el juego saca las fotos al azar sin que las elijas tú.",   // BORRADOR (caso)
    "case.snap.result": "Está publicado en snaproulette-production.up.railway.app y se juega en el navegador, sin cuenta. Hace falta al menos otra persona, y caben hasta 10. El servidor se duerme cuando nadie juega, así que la primera visita puede tardar unos segundos. Los tests automáticos se pasan con cada cambio.",   // BORRADOR (caso)
    "case.snap.video": "Una partida vista desde tres móviles a la vez: entrar en la sala, sacar fotos al azar y acertar de quién es cada una. Es una partida de prueba, con fotos de dominio público."   // BORRADOR (caso)
  },
  ca: {
    "case.problem": "El problema",   // BORRADOR (caso)
    "case.did": "Què vaig fer",   // BORRADOR (caso)
    "case.hard": "El més difícil",   // BORRADOR (caso)
    "case.result": "Com ha quedat",   // BORRADOR (caso)
    "case.video": "En vídeo",   // BORRADOR (caso)
    "case.open": "veure el cas",   // BORRADOR (caso)
    "case.play": "veure el vídeo",   // BORRADOR (caso)
    "case.pkc.problem": "Va ser un encàrrec. Els punts del campionat es portaven en un full de càlcul. Cada gran premi té tres curses, i la prefinal puntua amb una escala diferent de la de les dues finals.",   // BORRADOR (caso)
    "case.pkc.did1.h": "El web calcula els punts",   // BORRADOR (caso)
    "case.pkc.did1": "L'organització puja el CSV del gran premi i el web només en llegeix el nom i la posició. Els punts els calcula ell amb les escales oficials, així que un error de suma al full no arriba a la classificació.",   // BORRADOR (caso)
    "case.pkc.did2.h": "Si no reconeix un nom, pregunta",   // BORRADOR (caso)
    "case.pkc.did2": "Al full un pilot pot sortir escrit d'una altra manera que al seu compte. L'organització diu qui és una vegada i el web ho recorda per als grans premis següents.",   // BORRADOR (caso)
    "case.pkc.did3.h": "Ningú perd els seus punts",   // BORRADOR (caso)
    "case.pkc.did3": "Si algú corre sense tenir compte, els seus resultats es guarden. Quan es registra, el web els hi assigna.",   // BORRADOR (caso)
    "case.pkc.did4.h": "Menors d'edat",   // BORRADOR (caso)
    "case.pkc.did4": "Amb menys de 14 anys no es pot crear un compte. De 14 a 17 cal l'autorització d'un pare, una mare o un tutor.",   // BORRADOR (caso)
    "case.pkc.hard": "La base de dades i el backend: quan el vaig fer encara era força novell. Per exemple, la classificació sortia d'una taula desada que quedava desfasada. Ara es calcula sempre a partir dels resultats. Els projectes que he fet després m'han resultat més simples.",   // BORRADOR (caso)
    "case.pkc.result": "Està publicat a protecsolkartingcup.com, amb el calendari, les inscripcions, la classificació i els perfils de pilots i equips. La temporada 2026 hi és completa: 8 grans premis i resultats de 50 pilots.",   // BORRADOR (caso)
    "case.pkc.video": "Pujar els resultats d'un gran premi i veure com canvia la classificació. Els pilots són inventats.",   // BORRADOR (caso)
    "case.chess.problem": "Una obertura són moltes jugades per recordar, i una de sola mal posada en un curs ensenya una cosa falsa. La idea era aprendre movent peces, sense vídeos, i poder revisar 73 cursos sense repassar-los a mà.",   // BORRADOR (caso)
    "case.chess.did1.h": "Els exercicis surten de les línies",   // BORRADOR (caso)
    "case.chess.did1": "Escric la línia d'un curs i el web en treu els exercicis: un per cada posició en què et toca moure. Així en surten més de 3.900 sense escriure'ls un per un.",   // BORRADOR (caso)
    "case.chess.did2.h": "Les jugades estan revisades",   // BORRADOR (caso)
    "case.chess.did2": "Un script reprodueix totes les línies i falla si hi ha una jugada il·legal. A més, Stockfish 19 analitza totes les posicions dels cursos. Amb aquest informe vaig trobar i corregir respostes fluixes.",   // BORRADOR (caso)
    "case.chess.did3.h": "El que falles torna",   // BORRADOR (caso)
    "case.chess.did3": "Si falles un exercici, et torna a sortir el mateix dia. Quan l'encertes triga cada vegada més a tornar, fins a 90 dies.",   // BORRADOR (caso)
    "case.chess.did4.h": "Mira les teves partides",   // BORRADOR (caso)
    "case.chess.did4": "Les portes de Lichess, de Chess.com o en un arxiu PGN. El web et diu en quina jugada surts del curs i què hi ensenya el curs.",   // BORRADOR (caso)
    "case.chess.result": "Està publicat a nkchess-tool.vercel.app i funciona sense compte. Té 73 cursos i més de 3.900 exercicis. No hi ha servidor: Stockfish corre al teu navegador, i el progrés també s'hi guarda.",   // BORRADOR (caso)
    "case.chess.video": "Estudiar una línia, fallar un exercici i encertar-lo, i veure en quina jugada surt del curs una partida. La partida és inventada. Peces: Anarcandy, de caderek (CC BY-NC-SA 4.0).",   // BORRADOR (caso)
    "case.snap.problem": "És un projecte propi: un joc de fotos en grup per al mòbil. Cadascú té les seves al seu telèfon, i cal ajuntar-les en una mateixa partida i que tothom vegi el mateix alhora, sense comptes i sense que les fotos quedin desades enlloc. I els mòbils es bloquegen o perden la connexió a mitja partida.",   // BORRADOR (caso)
    "case.snap.did1.h": "El servidor porta la partida",   // BORRADOR (caso)
    "case.snap.did1": "Porta les rondes, el temps i els punts. El mòbil només ensenya la foto i envia el teu vot. El servidor no diu de qui és fins que s'acaba la ronda, així que no es pot fer trampa mirant el que arriba al mòbil.",   // BORRADOR (caso)
    "case.snap.did2.h": "Les fotos no es desen",   // BORRADOR (caso)
    "case.snap.did2": "Abans de pujar una foto, el navegador la redueix i en treu les dades, també la ubicació. Al servidor només és a la memòria, i s'esborra quan es tanca la sala.",   // BORRADOR (caso)
    "case.snap.did3.h": "Si caus, recuperes el teu lloc",   // BORRADOR (caso)
    "case.snap.did3": "Si es bloqueja el mòbil o se'n va la xarxa, tornes sol a la partida, amb els teus punts. Tampoc la pot aturar ningú: l'amfitrió pot començar sense qui falti i, si qui no hi és és ell, al cap de 90 segons pot començar qualsevol que estigui a punt.",   // BORRADOR (caso)
    "case.snap.did4.h": "Una app per a Android",   // BORRADOR (caso)
    "case.snap.did4": "Un web no pot demanar permís per a tota la galeria. Vaig fer una app que obre el mateix web i sí que pot, així que el joc treu les fotos a l'atzar sense que les triïs tu.",   // BORRADOR (caso)
    "case.snap.result": "Està publicat a snaproulette-production.up.railway.app i s'hi juga al navegador, sense compte. Cal almenys una altra persona, i n'hi caben fins a 10. El servidor s'adorm quan ningú juga, així que la primera visita pot trigar uns segons. Els tests automàtics es passen amb cada canvi.",   // BORRADOR (caso)
    "case.snap.video": "Una partida vista des de tres mòbils alhora: entrar a la sala, treure fotos a l'atzar i encertar de qui és cadascuna. És una partida de prova, amb fotos de domini públic."   // BORRADOR (caso)
  }
};

/* The secrets (js/secrets.js: sec.n = name, sec.h = clue) and the hidden commands of the terminal (js/eggs.js) */
const stringsSecrets = {
  en: {
    "sec.count": "secrets {n}/{total}",   // BORRADOR (secretos)
    "sec.sign": "{total} secrets hidden here",   // BORRADOR (secretos)
    "sec.found": "secret found, {n}/{total}: {name}",   // BORRADOR (secretos)
    "sec.head": "{n} of {total} secrets found:",   // BORRADOR (secretos)
    "sec.help": "what is hidden in this site: {n}/{total}",   // BORRADOR (secretos)
    "sec.all": "You found them all. Type crown.",   // BORRADOR (secretos)
    "sec.n.whoami": "Who you are",   // BORRADOR (secretos)
    "sec.h.whoami": "Ask the terminal who you are, in one word.",   // BORRADOR (secretos)
    "sec.n.cornicello": "The charm",   // BORRADOR (secretos)
    "sec.h.cornicello": "ls does not show hidden files unless you ask it to.",   // BORRADOR (secretos)
    "sec.n.gitlog": "The history",   // BORRADOR (secretos)
    "sec.h.gitlog": "This site is built with git. Ask for the log.",   // BORRADOR (secretos)
    "sec.n.sudo": "Hired",   // BORRADOR (secretos)
    "sec.h.sudo": "Try to hire me, with administrator rights.",   // BORRADOR (secretos)
    "sec.n.wreck": "All over the floor",   // BORRADOR (secretos)
    "sec.h.wreck": "The command you should never type. Here you can.",   // BORRADOR (secretos)
    "sec.n.mate": "Scholar's mate",   // BORRADOR (secretos)
    "sec.h.mate": "Type e4 and checkmate me in four moves.",   // BORRADOR (secretos)
    "sec.n.worlds": "The four worlds",   // BORRADOR (secretos)
    "sec.h.worlds": "Go into all four worlds of the experience.",   // BORRADOR (secretos)
    "sec.n.lap": "The full lap",   // BORRADOR (secretos)
    "sec.h.lap": "Turn the worlds until they go once round the ring.",   // BORRADOR (secretos)
    "sec.n.eyes": "In the eye",   // BORRADOR (secretos)
    "sec.h.eyes": "The portrait on the first screen is looking at you. Touch its eyes.",   // BORRADOR (secretos)
    "sec.n.lost": "Lost page",   // BORRADOR (secretos)
    "sec.h.lost": "Go to an address of this site that does not exist.",   // BORRADOR (secretos)
    "egg.who": "a visitor. This is what your browser tells any site:",   // BORRADOR (secretos)
    "egg.who.screen": "window",   // BORRADOR (secretos)
    "egg.who.lang": "language",   // BORRADOR (secretos)
    "egg.who.time": "time",   // BORRADOR (secretos)
    "egg.who.hand": "you use",   // BORRADOR (secretos)
    "egg.who.touch": "a finger",   // BORRADOR (secretos)
    "egg.who.mouse": "a mouse",   // BORRADOR (secretos)
    "egg.who.stay": "here for",   // BORRADOR (secretos)
    "egg.who.now": "less than a minute",   // BORRADOR (secretos)
    "egg.who.end": "The terminal only shows it: it does not save it or send it.",   // BORRADOR (secretos)
    "egg.cat.no": "cat: {name}: no such file",   // BORRADOR (secretos)
    "egg.cornicello": "A cornicello: the Italian charm against the evil eye. I gave it the crown of a chess king, and it is the symbol of this site.",   // BORRADOR (secretos)
    "egg.git.no": "git: only git log works here",   // BORRADOR (secretos)
    "egg.git": "These are real commits of this site. The first one is from 2 November 2026.",   // BORRADOR (secretos)
    "egg.sudo.only": "You are allowed to do one thing only: sudo hire enric",   // BORRADOR (secretos)
    "egg.sudo.ok": "Permission granted. Taking you to the contact page.",   // BORRADOR (secretos)
    "egg.hire.no": "Permission denied. Try it with sudo.",   // BORRADOR (secretos)
    "egg.rm.no": "rm: that breaks nothing. It needs -rf /",   // BORRADOR (secretos)
    "egg.rm.done": "You deleted the site. Good thing there is a backup.",   // BORRADOR (secretos)
    "egg.board": "chess board",   // BORRADOR (secretos)
    "egg.mate.start": "Start the game with e4.",   // BORRADOR (secretos)
    "egg.mate.go": "Your move. You want mate on move four: queen and bishop against f7.",   // BORRADOR (secretos)
    "egg.mate.near": "Almost there.",   // BORRADOR (secretos)
    "egg.mate.no": "That one does not mate in four. Queen to h5, bishop to c4, and then f7.",   // BORRADOR (secretos)
    "egg.mate.done": "Checkmate. It won't be that easy against me.",   // BORRADOR (secretos)
    "egg.crown.no": "The crown is for whoever finds every secret. Still to find: {left}.",   // BORRADOR (secretos)
    "egg.crown": "The crown is yours."   // BORRADOR (secretos)
  },
  es: {
    "sec.count": "secretos {n}/{total}",   // BORRADOR (secretos)
    "sec.sign": "hay {total} secretos escondidos",   // BORRADOR (secretos)
    "sec.found": "secreto encontrado, {n}/{total}: {name}",   // BORRADOR (secretos)
    "sec.head": "{n} de {total} secretos encontrados:",   // BORRADOR (secretos)
    "sec.help": "lo que hay escondido en esta web: {n}/{total}",   // BORRADOR (secretos)
    "sec.all": "Los has encontrado todos. Escribe corona.",   // BORRADOR (secretos)
    "sec.n.whoami": "Quién eres",   // BORRADOR (secretos)
    "sec.h.whoami": "Pregúntale al terminal quién eres, en inglés y en una palabra.",   // BORRADOR (secretos)
    "sec.n.cornicello": "El amuleto",   // BORRADOR (secretos)
    "sec.h.cornicello": "ls no enseña los archivos ocultos si no se lo pides.",   // BORRADOR (secretos)
    "sec.n.gitlog": "El historial",   // BORRADOR (secretos)
    "sec.h.gitlog": "Esta web está hecha con git. Pídele el registro.",   // BORRADOR (secretos)
    "sec.n.sudo": "Contratado",   // BORRADOR (secretos)
    "sec.h.sudo": "Prueba a contratarme, con permisos de administrador.",   // BORRADOR (secretos)
    "sec.n.wreck": "Todo por el suelo",   // BORRADOR (secretos)
    "sec.h.wreck": "El comando que nunca debes escribir. Aquí sí.",   // BORRADOR (secretos)
    "sec.n.mate": "Mate del pastor",   // BORRADOR (secretos)
    "sec.h.mate": "Escribe e4 y dame mate en cuatro jugadas.",   // BORRADOR (secretos)
    "sec.n.worlds": "Los cuatro mundos",   // BORRADOR (secretos)
    "sec.h.worlds": "Entra en los cuatro mundos de la experiencia.",   // BORRADOR (secretos)
    "sec.n.lap": "La vuelta entera",   // BORRADOR (secretos)
    "sec.h.lap": "Haz girar los mundos hasta dar una vuelta al anillo.",   // BORRADOR (secretos)
    "sec.n.eyes": "En el ojo",   // BORRADOR (secretos)
    "sec.h.eyes": "El retrato de la portada te mira. Tócale los ojos.",   // BORRADOR (secretos)
    "sec.n.lost": "Página perdida",   // BORRADOR (secretos)
    "sec.h.lost": "Entra en una dirección de esta web que no exista.",   // BORRADOR (secretos)
    "egg.who": "visitante. Esto es lo que tu navegador le cuenta a cualquier web:",   // BORRADOR (secretos)
    "egg.who.screen": "ventana",   // BORRADOR (secretos)
    "egg.who.lang": "idioma",   // BORRADOR (secretos)
    "egg.who.time": "hora",   // BORRADOR (secretos)
    "egg.who.hand": "usas",   // BORRADOR (secretos)
    "egg.who.touch": "el dedo",   // BORRADOR (secretos)
    "egg.who.mouse": "el ratón",   // BORRADOR (secretos)
    "egg.who.stay": "llevas aquí",   // BORRADOR (secretos)
    "egg.who.now": "menos de un minuto",   // BORRADOR (secretos)
    "egg.who.end": "El terminal solo lo enseña: no lo guarda ni lo envía.",   // BORRADOR (secretos)
    "egg.cat.no": "cat: {name}: no existe ese archivo",   // BORRADOR (secretos)
    "egg.cornicello": "Un cornicello: el amuleto italiano contra el mal de ojo. Le puse la corona del rey de ajedrez y es el símbolo de esta web.",   // BORRADOR (secretos)
    "egg.git.no": "git: aquí solo funciona git log",   // BORRADOR (secretos)
    "egg.git": "Son commits reales de esta web. El primero es del 2 de noviembre de 2026.",   // BORRADOR (secretos)
    "egg.sudo.only": "Solo tienes permiso para una cosa: sudo contratar enric",   // BORRADOR (secretos)
    "egg.sudo.ok": "Permiso concedido. Te llevo al contacto.",   // BORRADOR (secretos)
    "egg.hire.no": "Permiso denegado. Prueba con sudo.",   // BORRADOR (secretos)
    "egg.rm.no": "rm: así no se rompe nada. Le falta -rf /",   // BORRADOR (secretos)
    "egg.rm.done": "Has borrado la web. Menos mal que hay copia.",   // BORRADOR (secretos)
    "egg.board": "tablero de ajedrez",   // BORRADOR (secretos)
    "egg.mate.start": "Empieza la partida con e4.",   // BORRADOR (secretos)
    "egg.mate.go": "Te toca. Buscas mate en la cuarta jugada: dama y alfil contra f7.",   // BORRADOR (secretos)
    "egg.mate.near": "Ya casi está.",   // BORRADOR (secretos)
    "egg.mate.no": "Con esa no hay mate en cuatro. Dama a h5, alfil a c4 y al final f7.",   // BORRADOR (secretos)
    "egg.mate.done": "Mate. Conmigo no te saldrá tan fácil.",   // BORRADOR (secretos)
    "egg.crown.no": "La corona es para quien encuentra todos los secretos. Por encontrar: {left}.",   // BORRADOR (secretos)
    "egg.crown": "La corona es tuya."   // BORRADOR (secretos)
  },
  ca: {
    "sec.count": "secrets {n}/{total}",   // BORRADOR (secretos)
    "sec.sign": "hi ha {total} secrets amagats",   // BORRADOR (secretos)
    "sec.found": "secret trobat, {n}/{total}: {name}",   // BORRADOR (secretos)
    "sec.head": "{n} de {total} secrets trobats:",   // BORRADOR (secretos)
    "sec.help": "el que hi ha amagat en aquest web: {n}/{total}",   // BORRADOR (secretos)
    "sec.all": "Els has trobat tots. Escriu corona.",   // BORRADOR (secretos)
    "sec.n.whoami": "Qui ets",   // BORRADOR (secretos)
    "sec.h.whoami": "Pregunta al terminal qui ets, en anglès i en una paraula.",   // BORRADOR (secretos)
    "sec.n.cornicello": "L'amulet",   // BORRADOR (secretos)
    "sec.h.cornicello": "ls no ensenya els arxius ocults si no l'hi demanes.",   // BORRADOR (secretos)
    "sec.n.gitlog": "L'historial",   // BORRADOR (secretos)
    "sec.h.gitlog": "Aquest web està fet amb git. Demana-li el registre.",   // BORRADOR (secretos)
    "sec.n.sudo": "Contractat",   // BORRADOR (secretos)
    "sec.h.sudo": "Prova de contractar-me, amb permisos d'administrador.",   // BORRADOR (secretos)
    "sec.n.wreck": "Tot per terra",   // BORRADOR (secretos)
    "sec.h.wreck": "L'ordre que no has d'escriure mai. Aquí sí.",   // BORRADOR (secretos)
    "sec.n.mate": "Mat del pastor",   // BORRADOR (secretos)
    "sec.h.mate": "Escriu e4 i fes-me mat en quatre jugades.",   // BORRADOR (secretos)
    "sec.n.worlds": "Els quatre mons",   // BORRADOR (secretos)
    "sec.h.worlds": "Entra als quatre mons de l'experiència.",   // BORRADOR (secretos)
    "sec.n.lap": "La volta sencera",   // BORRADOR (secretos)
    "sec.h.lap": "Fes girar els mons fins a fer una volta a l'anell.",   // BORRADOR (secretos)
    "sec.n.eyes": "A l'ull",   // BORRADOR (secretos)
    "sec.h.eyes": "El retrat de la portada et mira. Toca-li els ulls.",   // BORRADOR (secretos)
    "sec.n.lost": "Pàgina perduda",   // BORRADOR (secretos)
    "sec.h.lost": "Entra en una adreça d'aquest web que no existeixi.",   // BORRADOR (secretos)
    "egg.who": "visitant. Això és el que el teu navegador explica a qualsevol web:",   // BORRADOR (secretos)
    "egg.who.screen": "finestra",   // BORRADOR (secretos)
    "egg.who.lang": "idioma",   // BORRADOR (secretos)
    "egg.who.time": "hora",   // BORRADOR (secretos)
    "egg.who.hand": "fas servir",   // BORRADOR (secretos)
    "egg.who.touch": "el dit",   // BORRADOR (secretos)
    "egg.who.mouse": "el ratolí",   // BORRADOR (secretos)
    "egg.who.stay": "fa que ets aquí",   // BORRADOR (secretos)
    "egg.who.now": "menys d'un minut",   // BORRADOR (secretos)
    "egg.who.end": "El terminal només ho ensenya: no ho desa ni ho envia.",   // BORRADOR (secretos)
    "egg.cat.no": "cat: {name}: no existeix aquest arxiu",   // BORRADOR (secretos)
    "egg.cornicello": "Un cornicello: l'amulet italià contra el mal d'ull. Li vaig posar la corona del rei d'escacs i és el símbol d'aquest web.",   // BORRADOR (secretos)
    "egg.git.no": "git: aquí només funciona git log",   // BORRADOR (secretos)
    "egg.git": "Són commits reals d'aquest web. El primer és del 2 de novembre de 2026.",   // BORRADOR (secretos)
    "egg.sudo.only": "Només tens permís per a una cosa: sudo contractar enric",   // BORRADOR (secretos)
    "egg.sudo.ok": "Permís concedit. Et porto al contacte.",   // BORRADOR (secretos)
    "egg.hire.no": "Permís denegat. Prova-ho amb sudo.",   // BORRADOR (secretos)
    "egg.rm.no": "rm: així no es trenca res. Hi falta -rf /",   // BORRADOR (secretos)
    "egg.rm.done": "Has esborrat el web. Sort que n'hi ha còpia.",   // BORRADOR (secretos)
    "egg.board": "tauler d'escacs",   // BORRADOR (secretos)
    "egg.mate.start": "Comença la partida amb e4.",   // BORRADOR (secretos)
    "egg.mate.go": "Et toca. Busques mat a la quarta jugada: dama i alfil contra f7.",   // BORRADOR (secretos)
    "egg.mate.near": "Ja gairebé ho tens.",   // BORRADOR (secretos)
    "egg.mate.no": "Amb aquesta no hi ha mat en quatre. Dama a h5, alfil a c4 i al final f7.",   // BORRADOR (secretos)
    "egg.mate.done": "Mat. Amb mi no et sortirà tan fàcil.",   // BORRADOR (secretos)
    "egg.crown.no": "La corona és per a qui troba tots els secrets. Per trobar: {left}.",   // BORRADOR (secretos)
    "egg.crown": "La corona és teva."   // BORRADOR (secretos)
  }
};

registerStrings(strings);
registerStrings(stringsHero);
registerStrings(stringsDock);
registerStrings(stringsSeason);
registerStrings(stringsTerm);
registerStrings(stringsSecrets);
registerStrings(stringsProjects);
registerStrings(stringsTimeline);
registerStrings(stringsPaddock);
registerStrings(stringsFooter);
registerStrings(stringsWorld);
registerStrings(stringsSimple);
registerStrings(stringsStage);
registerStrings(stringsCase);
registerStrings(window.NK_TEXTS);   // solo en la web publicada: el idioma de la visita, si no es inglés, llega en su propio archivo (build.mjs)

initI18n();

window.NK_I18N = { LANGS, LANG_NAMES, DEFAULT_LANG, dict, t, getLang, fmtNum, detect, applyDom, applyMeta, setLang, onLang, initI18n, registerStrings, NAV };
})();
