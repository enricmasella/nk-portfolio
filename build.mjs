/* What gets published (vercel.json runs it on every deploy): a copy of the repo in dist/, with the scripts and the styles minified, and the ones each page names joined
   in one file per page (dist/b/), so a phone on slow data asks for one thing and not for thirty.
   Everything goes out except the list below, so a new page, script or picture needs no change here. To work on the site there is no build: `npm run dev`. */
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";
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
const join1 = async (page, type, files) => {
  const code = (await Promise.all(files.map((f) => readFile(join(OUT, f), "utf8")))).join(type === "js" ? ";\n" : "\n");
  const all = type === "css" ? code.replace(/url\((["']?)(?!["']?(?:data:|https?:|\/|#))/g, "url($1../") : code;   /* (a style's paths count from where it is) */
  const name = `b/${page}-${createHash("sha256").update(all).digest("hex").slice(0, 10)}.${type}`; await writeFile(join(OUT, name), all); return name;
};
for (const page of (await readdir(OUT)).filter((f) => extname(f) === ".html")) {
  let html = await readFile(join(OUT, page), "utf8");
  for (const [type, tag, write] of [
    ["css", /<link rel="stylesheet" href="([\w./-]+)">\n?/g, (f) => `<link rel="stylesheet" href="${f}">\n`],
    ["js", /<script defer src="(\/?js\/[\w./-]+)"><\/script>\n?/g, (f) => `<script defer fetchpriority="high" src="${f}"></script>\n`]   /* (high: Chrome holds a deferred script back until the rest of the head is in) */
  ]) {
    const files = [...html.matchAll(tag)].map((m) => m[1]); if (files.length < 2) continue;   /* (404.html answers at any address: its paths start at the root) */
    const name = (files[0][0] === "/" ? "/" : "") + await join1(basename(page, ".html"), type, files); let first = true;
    html = html.replace(tag, () => { if (!first) return ""; first = false; return write(name); });
  }
  await writeFile(join(OUT, page), html);
}
console.log(`dist: js + css ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
