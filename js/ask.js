/* What a question is about, told by a model that runs here, in the visitor's browser: nothing typed leaves the page.
   It does not write. It gives each topic a chance, and js/chat.js answers with the site's own words. The model is in js/ask-model.js, a worker. */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;

let w = null, n = 0, coming = null, ready = false; const waiting = new Map(), watchers = new Set();
const tell = (q) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); w.postMessage({ n, q }); });
const drop = (why) => { if (w) w.terminate(); w = null; coming = null; ready = false; const L = [...waiting.values()]; waiting.clear(); L.forEach((p) => p.no(why)); };
const start = () => {
  w = new Worker("js/ask-model.js");
  w.onmessage = ({ data }) => { if (data.of) { watchers.forEach((f) => f(data.got, data.of)); return; } const p = waiting.get(data.n); if (!p) return; waiting.delete(data.n); if (data.bad) p.no(data.bad); else p.ok(data.L); };
  w.onerror = (e) => drop(e.message);
};
/* whether it is worth trying: not in an old browser, nor for a visitor saving data (it is 54 MB) */
const can = () => typeof Worker === "function" && typeof WebAssembly === "object" && !(navigator.connection && navigator.connection.saveData);
/* it comes once, when the chat opens, and the browser keeps it; false if it could not be. The next time the chat opens it tries again, from the parts it has */
const load = () => (coming ||= (async () => { if (!can()) return false; try { start(); await tell(); return (ready = true); } catch (e) { if (w) drop(e); coming = null; return false; } })());
/* the visitor leaves before it has come: no more data is spent */
const stop = () => { if (!ready && w) drop("left"); };
/* [[topic, chance]...], the likeliest first */
const about = async (q) => ((await load()) ? tell(String(q)) : null);

/* what to do with what `about` gives: { topic } if it is sure, or if nothing else comes near ("none": it is about something else), or, if it doubts, { offer }, up to three topics to choose from,
   with the likeliest one as { topic } too unless it is a guess: that one is answered, and the others are offered under it.
   If it doubts between things of one project (project:chess, stack:chess, chess.why...), the project itself goes first */
const SURE = 0.5, SOME = 0.3, CLEAR = 2.5, GUESS = 0.25, FAINT = 0.04, TALK = ["none", "hi", "thanks", "private"];   /* (TALK: nobody would pick these from a list) */
const of = (t) => t.replace(/^\w+:/, "").split(".")[0];
const choose = (L) => {
  if (L[0][1] >= SURE || (L[0][1] >= SOME && L[0][1] >= CLEAR * L[1][1])) return { topic: L[0][0] };
  const offer = L.filter(([t, p]) => p > FAINT && !TALK.includes(t)).map(([t]) => t); if (!offer.length) return { topic: "none" };
  const it = of(offer[0]), whole = "project:" + it, sum = L.reduce((s, [t, p]) => (of(t) === it ? s + p : s), 0);
  const all = [...new Set(L.some(([t]) => t === whole) && sum >= SURE ? [whole, ...offer] : offer)], top = L[0][0];
  if (L[0][1] < GUESS || offer[0] !== top) return { offer: all.slice(0, 3) };
  return all.length > 1 ? { topic: top, offer: all.filter((t) => t !== top).slice(0, 2) } : { topic: top };
};
NK.ask = { can, load, stop, about, choose, watch: (f) => watchers.add(f), get ready() { return ready; } };
})();
