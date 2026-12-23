/* The content that is not text: names, links, numbers (every sentence lives in translations.js).
   Shared by the flight (index.html) and the simple page (simple.html). Plain script: it only sets window.NK_DATA. */
window.NK_DATA = {
  /* portrait: path of the photo for the hero frame, e.g. "assets/portrait.webp" (empty: the frame shows the NK monogram) */
  portrait: "",
  /* face: the portrait behind NK in the hero, already turned into light and shape (384 px, grey, no background); the flight draws it in characters */
  face: "assets/face.webp",
  name: "Enric Masella", email: "nkdevelopmentss@gmail.com", github: "https://github.com/enricmasella", instagram: "https://www.instagram.com/enric.masella/", linkedin: "https://www.linkedin.com/in/enric-masella",
  cv: "assets/Enric-Masella-CV.pdf",
  /* jobs: where Enric works or has worked, as in the CV; the sentence of each is about.job.<id> in translations.js */
  jobs: [{ id: "moral", name: "Congelats Del Moral" }, { id: "karting", name: "Karting Empuriabrava" }],
  /* shots: how many screenshots the project has (assets/shots, js/shots.js) */
  projects: [
    { id: "pkc", name: "Protecsol Karting Cup", live: true, shots: 2, art: "track", stack: ["PHP", "React", "TypeScript", "SEO"], strip: 5,
      fig: [[8, "stat.gp"], [50, "stat.drivers"]], stats: [[8, "stat.gp"], [50, "stat.drivers"], [270, "stat.cc"], ["sprint", "stat.format"]], link: ["https://protecsolkartingcup.com", "protecsolkartingcup.com"], credit: "paddock.credit",
      /* case: the project told as a case (js/case.js); did: how many points "what I did" has; hard: it has a "the hardest part" */
      case: { did: 4, hard: true, video: { src: "assets/case/pkc.mp4", poster: "assets/case/pkc.webp", w: 1280, h: 800, time: "0:23" } } },
    { id: "chess", name: "NK_Chess", live: true, shots: 2, art: "board", stack: ["React", "TypeScript", "Vite", "chess.js", "Stockfish 19"], strip: 5, repo: "https://github.com/enricmasella/NK_Chess",
      fig: [[73, "stat.courses"], [{ k: "num.chess.exercises" }, "stat.exercises"]], stats: [[73, "stat.courses"], [{ k: "num.chess.chapters" }, "stat.chapters"], [{ k: "num.chess.lines" }, "stat.lines"], [{ k: "num.chess.exercises" }, "stat.exercises"]], link: ["https://nkchess-tool.vercel.app", "nkchess-tool.vercel.app"],
      case: { did: 4, video: { src: "assets/case/chess.mp4", poster: "assets/case/chess.webp", w: 1280, h: 800, time: "0:26" } } },
    { id: "uni", name: "uni", live: false, shots: 2, art: "bars", stack: ["Next.js", "PostgreSQL"], strip: 5,
      fig: [["PAU", "stat.audience"], [{ k: "proj.uni.fig.price" }, "stat.price"]], stats: [["PAU", "stat.audience"], [{ k: "proj.uni.fig.price" }, "stat.price"], ["Next.js", "stat.framework"], ["PostgreSQL", "stat.database"]] },
    { id: "snap", name: "SnapRoulette", live: true, shots: 2, art: "wheel", stack: ["React", "TypeScript", "Node.js", "Socket.IO", "Zod", "Docker"], strip: 4, repo: "https://github.com/enricmasella/SnapRoulette",
      fig: [["2-10", "stat.players"], ["Socket.IO", "stat.realtime"]], stats: [["2-10", "stat.players"], [{ k: "proj.snap.fig.rooms" }, "stat.rooms"], ["Socket.IO", "stat.realtime"], ["MIT", "stat.license"]], link: ["https://snaproulette-production.up.railway.app", "snaproulette-production.up.railway.app"],
      case: { did: 4, video: { src: "assets/case/snap.mp4", poster: "assets/case/snap.webp", w: 1280, h: 800, time: "0:25" } } },
    { id: "nko", name: "NKo", live: false, shots: 2, art: "pet", stack: ["React", "TypeScript", "Vite", "three.js", "Electron", "Capacitor"], strip: 5, repo: "https://github.com/enricmasella/NKo",
      fig: [[5, "stat.species"], [40, "stat.implants"]], stats: [[5, "stat.species"], [40, "stat.implants"], [18, "stat.hacks"], [3, "stat.chapters"]] }
  ],
  skills: {
    worked: [
      ["skills.cat.frontend", ["HTML5", "CSS3", "XML", "JavaScript", "TypeScript", "React"]], ["skills.cat.backend", ["PHP", "Symfony", "Node.js", "C#", "Unit testing"]],
      ["skills.cat.data", ["SQL", "MySQL", "PostgreSQL", "SQLite"]], ["skills.cat.ops", ["Linux", "Bash", "Apache", "Docker", "DNS", "Active Directory"]],
      ["skills.cat.vcs", ["Git", "GitHub", "GitHub Actions"]], ["skills.cat.ai", ["Claude Code", "GPT", "Gemini", "OpenCode", "Hermes", "OmniRoute"]]
    ],
    exploring: ["Vue.js", "Next.js", "Socket.IO"]
  }
};
