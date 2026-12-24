/* How well the chat's model (js/ask.js) does with the questions in exam.txt, which it has never seen: `node chat-model/exam.mjs`, or with -v to read what it says to each.
   exam.txt, one question a line: language, topic (or topics, split by "|", if more than one answer is good) and the question, with tabs between them. */
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const root = new URL("..", import.meta.url), all = process.argv.includes("-v"), text = (f) => readFile(new URL(f, root), "utf8");
/* js/ask-model.js is a worker for js/ask.js: here each one runs apart, and they talk the same way */
const fetch = async (f) => new Response(await readFile(new URL(f)));
const Worker = function (f) {
  const inside = vm.createContext({ AbortController, Response, TextDecoder, URL, atob, clearTimeout, setTimeout, fetch, location: { href: new URL("js/", root).href }, postMessage: (data) => this.onmessage({ data }) }); inside.self = inside;
  const ready = text(f).then((code) => vm.runInContext(code, inside)); this.postMessage = (data) => ready.then(() => inside.onmessage({ data })); this.terminate = () => {};
};
const window = { NK: {} }; vm.runInNewContext(await text("js/ask.js"), { window, navigator: {}, Worker });
const { load, about, choose } = window.NK.ask; if (!(await load())) throw new Error("the model did not load");

const count = {}; let ms = 0, asked = 0, right = 0;
for (const l of (await readFile(new URL("exam.txt", import.meta.url), "utf8")).split("\n").filter(Boolean)) {
  const [lang, topics, q] = l.split("\t"), t0 = performance.now(), L = await about(q), c = choose(L), good = topics.split("|").includes(c.topic); ms += performance.now() - t0; asked++; right += good;
  (count[lang] ||= [0, 0])[0] += good; count[lang][1]++;
  if (all || !good || c.offer) console.log(`${good ? "right" : c.offer && !c.topic ? "in doubt" : "WRONG"}`.padEnd(10) + `${q}\n          ${[c.topic, ...(c.offer || [])].filter(Boolean).join(", or ")} (${L[0][1].toFixed(2)})${good ? "" : ", and it was " + topics}`);
}
console.log(`${right} of ${asked} right. ${Object.entries(count).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(", ")}. ${Math.round(ms / asked)} ms a question`);
