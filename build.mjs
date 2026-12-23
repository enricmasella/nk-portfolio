/* What gets published (vercel.json runs it on every deploy): a copy of the repo in dist/, with the scripts and the styles minified.
   Everything goes out except the list below, so a new page or picture needs no change here. To work on the site there is no build: `npm run dev`. */
import { cp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, extname, join, relative } from "node:path";
import { build, transform } from "esbuild";

const OUT = "dist";
const PRIVATE = new Set(["docs", "tests", "api", "node_modules", OUT, "package.json", "package-lock.json", "vercel.json", "build.mjs"]);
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

/* Vercel's BotID, for the chat's questions (js/chat.js loads it only when the AI is on, api/chat.js checks them): it comes from npm, so it is the one script that has to be bundled */
await build({
  stdin: { contents: 'import { initBotId } from "botid/client/core"; initBotId({ protect: [{ path: "/api/chat", method: "POST" }] });', resolveDir: "." },
  bundle: true, minify: true, format: "iife", outfile: join(OUT, "js/botid.js"),
});
console.log(`dist: js + css ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
