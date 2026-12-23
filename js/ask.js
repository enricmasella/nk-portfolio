/* What a question is about, told by a small model that runs here, in the visitor's browser: nothing typed leaves the page.
   It does not write. It gives each topic a chance, and js/chat.js answers with the site's own words. The model is in js/ask-model.js, a worker. */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;

let w = null, n = 0, coming = null; const waiting = new Map();
const tell = (q) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); w.postMessage({ n, q }); });
const start = () => {
  w = new Worker("js/ask-model.js");
  w.onmessage = ({ data }) => { const p = waiting.get(data.n); waiting.delete(data.n); if (data.bad) p.no(data.bad); else p.ok(data.L); };
  w.onerror = (e) => { waiting.forEach((p) => p.no(e.message)); waiting.clear(); };
};
/* it is fetched once, when the chat opens; false if it cannot be (no network, an old browser, or a visitor saving data) */
const load = () => (coming ||= (async () => {
  if (typeof Worker !== "function" || typeof DecompressionStream !== "function" || (navigator.connection && navigator.connection.saveData)) return false;
  try { start(); await tell(); return true; } catch (e) { if (w) w.terminate(); coming = null; return false; }   /* (the next time the chat opens it tries again) */
})());
/* [[topic, chance]...], the likeliest first */
const about = async (q) => ((await load()) ? tell(String(q)) : null);

/* what to do with what `about` gives: { topic } if it is sure ("none": it is about something else), or { offer }, up to three topics to choose from.
   If it doubts between things of one project (project:chess, stack:chess, chess.why...), the project itself goes first */
const SURE = 0.5, FAINT = 0.04, TALK = ["none", "hi", "thanks", "private"];   /* (TALK: nobody would pick these from a list) */
const of = (t) => t.replace(/^\w+:/, "").split(".")[0];
const choose = (L) => {
  if (L[0][1] >= SURE) return { topic: L[0][0] };
  const offer = L.filter(([t, p]) => p > FAINT && !TALK.includes(t)).map(([t]) => t); if (!offer.length) return { topic: "none" };
  const it = of(offer[0]), whole = "project:" + it, sum = L.reduce((s, [t, p]) => (of(t) === it ? s + p : s), 0);
  return { offer: [...new Set(L.some(([t]) => t === whole) && sum >= SURE ? [whole, ...offer] : offer)].slice(0, 3) };
};
NK.ask = { load, about, choose };
})();
