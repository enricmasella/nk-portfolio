/* How well the chat's model (js/ask.js) does with the questions in exam.txt, which it has never seen: `node chat-model/exam.mjs`, or with -v to read the ones that go wrong.
   exam.txt: "# topic" and then three lines, Spanish, Catalan and English, with questions split by " | ". */
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("..", import.meta.url), all = process.argv.includes("-v"), text = (f) => readFile(new URL(f, root), "utf8");
/* js/ask-model.js is a worker for js/ask.js: here each one runs apart, and they talk the same way */
const fetch = async (f) => new Response(await readFile(new URL(f, new URL("js/", root))));
const Worker = function (f) {
  const inside = vm.createContext({ DecompressionStream, Response, TextDecoder, fetch, postMessage: (data) => this.onmessage({ data }) });
  const ready = text(f).then((code) => vm.runInContext(code, inside)); this.postMessage = (data) => ready.then(() => inside.onmessage({ data }));
};
const window = { NK: {} }; vm.runInNewContext(await text("js/ask.js"), { window, navigator: {}, Worker, DecompressionStream });
const { load, about, choose } = window.NK.ask; if (!(await load())) throw new Error("the model did not load");

const LANGS = ["Spanish", "Catalan", "English"], site = { all: {} }, other = {}; let topic = "", line = 0, ms = 0, asked = 0;
const add = (o, what) => { o[what] = (o[what] || 0) + 1; o.n = (o.n || 0) + 1; };
for (const l of (await readFile(new URL("exam.txt", import.meta.url), "utf8")).split("\n").filter(Boolean)) {
  if (l.startsWith("# ")) { topic = l.slice(2); line = 0; continue; }
  const lang = LANGS[line++];
  for (const q of l.split(" | ")) {
    const t0 = performance.now(), L = await about(q), c = choose(L), ours = topic !== "none"; ms += performance.now() - t0; asked++;
    const what = c.offer ? (c.offer.includes(topic) ? "offered among others" : "others offered") : c.topic === topic ? "right" : c.topic === "none" ? "no answer" : "wrong";
    if (ours) { add(site.all, what); add((site[lang] ||= {}), what); } else add(other, what);
    if (all && what !== "right") console.log(`${what.padEnd(20)} ${topic} -> ${c.topic || c.offer.join(", ")} ${L[0][1].toFixed(2)} | ${q}`);
  }
}
const show = (name, { n, ...o }) => console.log(`${name}: ${n} questions. ${Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} (${Math.round((100 * v) / n)}%)`).join(", ")}`);
for (const k in site) show(k === "all" ? "About the site" : "  " + k, site[k]);
show("About anything else (right: it says it has no answer)", other);
console.log(`${Math.round(ms / asked)} ms a question`);
