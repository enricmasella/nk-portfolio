/* The chat's model (js/ask.js starts it as a worker, so that nothing on the page stops while it thinks). It tells what a question is about; it does not write.
   It is a transformer: the question is cut into pieces of words, twelve layers let each piece look at the others, and the average of them all
   gives the topics. Its weights are 8-bit numbers, and each row of them has its size (chat-model/train.py makes them). */
"use strict";
const PARTS = 5, SIZE = 101603516, NAME = "model-2", DIR = "../assets/chat/", KEEP = "nk-chat";   /* (a new model, a new name: the browser keeps this one) */
const STALL = 25000, TRIES = 3, START = 131072;   /* (ms without a single byte: the network is gone; times each file is asked for; START: where the file goes in the memory) */
const KERNEL = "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";   /* (chat-model/times.c) */
let M = null, mem, times;

/* ───────── the way here: five files at once, straight to their place in the memory. The browser keeps each one as it is complete, so what has come once does not come again ───────── */
const get = async (i, put, came, left = TRIES) => {
  const url = new URL(DIR + NAME + "." + (i + 1) + ".bin", location.href).href, cache = self.caches && (await caches.open(KEEP).catch(() => null)), had = cache && (await cache.match(url).catch(() => null));
  const cut = new AbortController(); let late = 0, n = 0; const alive = () => { clearTimeout(late); late = setTimeout(() => cut.abort(), STALL); }; alive();
  try {
    const r = had || (await fetch(url, { signal: cut.signal })); if (!r.ok) throw new Error(r.status); const from = r.body.getReader();
    for (;;) { const { done, value } = await from.read(); if (done) break; alive(); put(value, n); n += value.length; came(value.length); }
    return { n, keep: had || !cache ? null : (bytes) => cache.put(url, new Response(bytes, { headers: { "content-type": "application/octet-stream" } })).catch(() => {}) };   /* (no room for it: it will come again the next time) */
  } catch (e) { if (left <= 1) throw e; came(-n); await new Promise((r) => setTimeout(r, 1000)); return get(i, put, came, left - 1); } finally { clearTimeout(late); }
};
const load = async (tell) => {
  const room = 4e6, pages = Math.ceil((START + SIZE + room) / 65536); mem = new WebAssembly.Memory({ initial: pages });   /* (room: for the question, while it thinks) */
  const code = Uint8Array.from(atob(KERNEL), (c) => c.charCodeAt(0)); times = (await WebAssembly.instantiate(code, { env: { memory: mem } })).instance.exports.times;
  const all = new Uint8Array(mem.buffer, START, SIZE), part = Math.ceil(SIZE / PARTS / 1e6) * 1e6; let got = 0, said = 0;
  const came = (n) => { got += n; if (Math.abs(got - said) > 2e5 || got === SIZE) { said = got; tell(got, SIZE); } };
  await Promise.all(Array.from({ length: PARTS }, async (_, i) => {
    const mine = all.subarray(i * part, Math.min(SIZE, (i + 1) * part)), r = await get(i, (v, at) => mine.set(v, at), came);
    if (r.n !== mine.length) throw new Error("cut short"); if (r.keep) await r.keep(mine.slice());
  }));
  M = read(mem.buffer); if (self.caches) caches.open(KEEP).then(async (c) => { for (const q of await c.keys()) if (!q.url.includes("/" + NAME + ".")) c.delete(q); }).catch(() => {});   /* (the model before this one) */
};
const read = (buf) => {
  const n = new DataView(buf).getUint32(START, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, START + 4, n))), V = h.pieces.length, T = h.topics.length, D = h.wide, UP = 4 * D;
  let at = START + 4 + n; const whole = (k) => { const a = new Float32Array(buf, at, k); at += k * 4; return a; };
  const m = { ...h, D, UP, at: new Map(h.pieces.map((p, i) => [p, i])), most: Math.max(...h.pieces.map((p) => p.length)), unknown: Math.min(...h.scores) - 10, sizes: whole(V) };
  const grid = (a, b) => ({ a, b, size: whole(b), bias: whole(b) });
  m.layers = Array.from({ length: h.layers }, () => ({ q: grid(D, D), k: grid(D, D), v: grid(D, D), o: grid(D, D), u: grid(D, UP), d: grid(UP, D), n1: [whole(D), whole(D)], n2: [whole(D), whole(D)] }));
  m.place = whole(h.long * D); m.n0 = [whole(D), whole(D)]; m.head = whole(T * D); m.hb = whole(T);
  m.words = new Int8Array(buf, at, V * D); at += V * D;
  for (const l of m.layers) for (const k of ["q", "k", "v", "o", "u", "d"]) { l[k].W = at; at += l[k].a * l[k].b; }
  if (at !== START + SIZE) throw new Error("not the file it should be");
  /* the room: x, y (the widest there is), x in 16 bits and the size of each of its rows */
  let r = Math.ceil(at / 16) * 16; const L = h.long; m.x = r; r += L * UP * 4; m.y = r; r += L * UP * 4; m.q = r; r += L * UP * 2; m.back = r; r += L * 4; if (r > buf.byteLength) throw new Error("no room"); return m;
};
/* the question in pieces: of all the ways to cut each word, the likeliest one */
const cut = (q) => {
  const out = [];
  for (const w of q.toLowerCase().normalize("NFKC").split(/\s+/).filter(Boolean)) {
    const c = ["\u2581", ...w.slice(0, 60)], n = c.length, best = new Array(n + 1).fill(-Infinity), from = [], id = []; best[0] = 0;
    for (let i = 0; i < n; i++) {
      let s = "", one = false;
      for (let j = i; j < n && s.length < M.most; j++) { s += c[j]; const p = M.at.get(s); if (p === undefined || p < 4) continue; if (j === i) one = true; const x = best[i] + M.scores[p]; if (x > best[j + 1]) { best[j + 1] = x; from[j + 1] = i; id[j + 1] = p; } }
      if (!one && best[i] + M.unknown > best[i + 1]) { best[i + 1] = best[i] + M.unknown; from[i + 1] = i; id[i + 1] = 3; }
    }
    const back = []; for (let e = n; e > 0; e = from[e]) if (id[e] !== 3 || back[back.length - 1] !== 3) back.push(id[e]);   /* (letters it does not know, one after another, are one piece) */
    out.push(...back.reverse());
  }
  return [0, ...out.slice(0, M.long - 2), 2];
};


/* x: t rows of numbers; g: a grid of weights; gives t rows, x times g */
const by = (x, t, g) => {
  new Float32Array(mem.buffer, M.x, x.length).set(x); times(M.x, t, g.W, g.size.byteOffset, g.bias.byteOffset, g.a, g.b, M.y, M.q, M.back); return new Float32Array(mem.buffer, M.y, t * g.b).slice();
};
const even = (x, t, [w, b]) => {   /* (layer norm) */
  const D = M.D;
  for (let i = 0; i < t; i++) {
    const r = x.subarray(i * D, (i + 1) * D); let m = 0, v = 0; for (let k = 0; k < D; k++) m += r[k]; m /= D; for (let k = 0; k < D; k++) v += (r[k] - m) ** 2;
    v = 1 / Math.sqrt(v / D + M.tiny); for (let k = 0; k < D; k++) r[k] = (r[k] - m) * v * w[k] + b[k];
  }
  return x;
};
const softmax = (L) => { const top = Math.max(...L), e = Array.from(L, (x) => Math.exp(x - top)), all = e.reduce((s, x) => s + x, 0); return e.map((x) => x / all); };
const erf = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z); return x < 0 ? -y : y; };
const look = (l, x, t) => {   /* (attention: each piece takes from the others what it needs) */
  const D = M.D, q = by(x, t, l.q), k = by(x, t, l.k), v = by(x, t, l.v), y = new Float32Array(t * D), S = D / M.heads;
  for (let h = 0; h < M.heads; h++) for (let i = 0; i < t; i++) {
    const a = new Float32Array(t); for (let j = 0; j < t; j++) { let s = 0; for (let e = h * S; e < (h + 1) * S; e++) s += q[i * D + e] * k[j * D + e]; a[j] = s / Math.sqrt(S); }
    softmax(a).forEach((p, j) => { for (let e = h * S; e < (h + 1) * S; e++) y[i * D + e] += p * v[j * D + e]; });
  }
  return by(y, t, l.o);
};
/* [[topic, chance]...], the likeliest first */
const about = (q) => {
  const D = M.D, ids = cut(String(q)), t = ids.length; let x = new Float32Array(t * D);
  ids.forEach((p, i) => { for (let k = 0; k < D; k++) x[i * D + k] = M.words[p * D + k] * M.sizes[p] + M.place[i * D + k]; }); even(x, t, M.n0);
  for (const l of M.layers) {
    const a = look(l, x, t); for (let i = 0; i < a.length; i++) a[i] += x[i]; even(a, t, l.n1);
    const u = by(a, t, l.u); for (let i = 0; i < u.length; i++) u[i] *= 0.5 * (1 + erf(u[i] * Math.SQRT1_2));
    x = by(u, t, l.d); for (let i = 0; i < x.length; i++) x[i] += a[i]; even(x, t, l.n2);
  }
  const m = new Float32Array(D); for (let i = 0; i < t; i++) for (let k = 0; k < D; k++) m[k] += x[i * D + k] / t;
  return softmax(M.topics.map((_, j) => { let s = M.hb[j]; for (let k = 0; k < D; k++) s += m[k] * M.head[j * D + k]; return s; })).map((p, i) => [M.topics[i], p]).sort((a, b) => b[1] - a[1]);
};

/* n: which message it answers; without a question, it only loads, and says how much has come */
onmessage = async ({ data: { n, q } }) => { try { if (!M) await load((got, of) => postMessage({ got, of })); postMessage({ n, L: q === undefined ? [] : about(q) }); } catch (e) { postMessage({ n, bad: String(e) }); } };
