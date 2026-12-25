/* What gets published (vercel.json runs it on every deploy): a copy of the repo in dist/, with the scripts and the styles minified, and the ones each page names joined
   in one file per page (dist/b/), so a phone on slow data asks for one thing and not for thirty.
   Everything goes out except the list below, so a new page, script or picture needs no change here. To work on the site there is no build: `npm run dev`. */
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";
import { runInNewContext } from "node:vm";
import { transform } from "esbuild";

const OUT = "dist";
const PRIVATE = new Set(["docs", "tests", "chat-model", "node_modules", OUT, "package.json", "package-lock.json", "vercel.json", "build.mjs"]);
const goesOut = (path) => {
  const rel = relative(".", path), name = basename(path);
  return !rel || !(PRIVATE.has(rel) || name.startsWith(".") || extname(name) === ".md");
};

await rm(OUT, { recursive: true, force: true });
for (const name of await readdir(".")) if (goesOut(name)) await cp(name, join(OUT, name), { recursive: true, filter: goesOut });

let before = 0, after = 0;
for (const file of await readdir(OUT, { recursive: true })) {
  const loader = extname(file).slice(1); if ((loader !== "js" && loader !== "css") || file.replaceAll("\\", "/").startsWith("assets/engine/")) continue;   /* (the chess engine goes out exactly as it was published) */
  const path = join(OUT, file), source = await readFile(path, "utf8");
  const { code } = await transform(source, { loader, minify: true, sourcefile: file });   /* (no format: each file is a plain script and its globals keep their names) */
  await writeFile(path, code); before += source.length; after += code.length;
}

/* the files a page names, in its order, joined; the name carries what is inside, so the browser keeps it for good (vercel.json) and a change is a new file */
await mkdir(join(OUT, "b"));
const put = async (name, type, code) => { const path = `b/${name}-${createHash("sha256").update(code).digest("hex").slice(0, 10)}.${type}`; await writeFile(join(OUT, path), code); return path; };
const join1 = async (page, type, files, swap = {}, end = "") => {
  const code = (await Promise.all(files.map((f) => swap[f] ?? readFile(join(OUT, f), "utf8")))).join(type === "js" ? ";\n" : "\n") + end;
  return put(page, type, type === "css" ? code.replace(/url\((["']?)(?!["']?(?:data:|https?:|\/|#))/g, "url($1../") : code);   /* (a style's paths count from where it is) */
};

/* the texts, a file per language: the page starts with English (what it opens in, and what it falls back on) and the others come when they are needed.
   js/translations.js stays whole, with everything in one place: here it is run, and its tables are written again with one language each */
const TEXTS = "js/translations.js", LANG_KEY = "em-lang-session";
const splitTexts = async () => {
  const src = await readFile(TEXTS, "utf8"), a = src.indexOf("const strings = {"), b = src.indexOf("registerStrings(window.NK_TEXTS)");
  if (a < 0 || b < a || !src.includes(`"${LANG_KEY}"`)) throw new Error(`${TEXTS}: build.mjs no longer finds where the texts start and end`);
  const dictOf = (...codes) => { const w = {}; w.window = w; for (const code of codes) runInNewContext(code, w); return JSON.parse(JSON.stringify(w.NK_I18N.dict)); };
  const min = async (code) => (await transform(code, { loader: "js", minify: true, charset: "utf8" })).code, dict = dictOf(src), langs = Object.keys(dict).filter((l) => l !== "en");
  const engine = await min(`${src.slice(0, a)}registerStrings(${JSON.stringify({ en: dict.en })});\n${src.slice(b)}`);
  const of = Object.fromEntries(await Promise.all(langs.map(async (l) => [l, await min(`(window.NK_TEXTS = window.NK_TEXTS || {}).${l} = ${JSON.stringify(dict[l])}; if (window.NK_I18N) NK_I18N.registerStrings({ ${l}: NK_TEXTS.${l} });`)])));
  for (const order of [[engine, ...Object.values(of)], [...Object.values(of), engine]]) if (JSON.stringify(dictOf(...order)) !== JSON.stringify(dict)) throw new Error("the texts split by language are not the same as the whole");
  return { engine, of };
};

for (const page of (await readdir(OUT)).filter((f) => extname(f) === ".html")) {
  let html = await readFile(join(OUT, page), "utf8"); const id = basename(page, ".html");
  /* the scripts marked data-later: a file of their own that the page asks for once it is there (js/main.js), and with them the texts in other languages. A visit in one
     of those languages, or straight to the chat, asks for its file from the start */
  const LATER = /<script defer data-later src="(js\/[\w./-]+)"><\/script>\n?/g, later = [...html.matchAll(LATER)].map((m) => m[1]); let swap = {}, ahead = "";
  if (later.length) {
    const { engine, of } = await splitTexts(), texts = {}; swap = { [TEXTS]: engine }; for (const l in of) texts[l] = await put(l, "js", of[l]);
    const parts = { texts, code: await join1(`${id}-later`, "js", later, {}, ";NK.laterIn&&NK.laterIn();") };
    ahead = `<script>(function(){var P=window.NK_LATER=${JSON.stringify(parts)},l,q=/[?&]lang=(ca|es|en)\\b/.exec(location.search);try{l=q?q[1]:/^(es|ca)$/.test(document.documentElement.lang)?document.documentElement.lang:sessionStorage.getItem("${LANG_KEY}")}catch(e){}`
      + `if(/^(ca|es)$/.test(l))document.write('<script defer fetchpriority="high" src="'+P.texts[l]+'"><\\/script>');`
      + `if(/[?&]mode=chat\\b/.test(location.search)||location.hash==="#chat")document.write('<link rel="preload" as="script" href="'+P.code+'">')})()</script>\n`;
    html = html.replace(LATER, "");
  }
  for (const [type, tag, write] of [
    ["css", /<link rel="stylesheet" href="([\w./-]+)">\n?/g, (f) => `<link rel="stylesheet" href="${f}">\n`],
    ["js", /<script defer src="(\/?js\/[\w./-]+)"><\/script>\n?/g, (f) => `${ahead}<script defer fetchpriority="high" src="${f}"></script>\n`]   /* (high: Chrome holds a deferred script back until the rest of the head is in) */
  ]) {
    const files = [...html.matchAll(tag)].map((m) => m[1]); if (files.length < 2) continue;   /* (404.html answers at any address: its paths start at the root) */
    const name = (files[0][0] === "/" ? "/" : "") + await join1(id, type, files, swap); let first = true;
    html = html.replace(tag, () => { if (!first) return ""; first = false; return write(name); });
  }
  await writeFile(join(OUT, page), html);
}
console.log(`dist: js + css ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
