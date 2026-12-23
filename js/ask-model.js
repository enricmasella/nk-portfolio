/* The chat's model (js/ask.js starts it as a worker, so that nothing on the page stops while it thinks). It tells what a question is about; it does not write.
   It is a small transformer: the question is cut into pieces of words, four layers let each piece look at the others, and the average of
   them all gives the topics. Its weights are 4-bit numbers, in groups of 32 that share a size (chat-model/train.py makes them). */
"use strict";
const FILE = "../assets/chat/model-1.bin.gz", D = 384, HEADS = 12, UP = 4 * D, GROUP = 32;   /* (a new model, a new name: the browser keeps this one for a year) */
let M = null;
const read = (buf) => {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), V = h.pieces.length, T = h.topics.length;
  let at = 4 + n; const whole = (k) => { const a = new Float32Array(buf, at, k); at += k * 4; return a; };
  const m = { topics: h.topics, long: h.long, scores: h.scores, at: new Map(h.pieces.map((p, i) => [p, i])), most: Math.max(...h.pieces.map((p) => p.length)), place: whole(h.long * D), n0: [whole(D), whole(D)] };
  m.unknown = Math.min(...h.scores) - 10;
  const L = Array.from({ length: h.layers }, () => ({ qb: whole(D), kb: whole(D), vb: whole(D), ob: whole(D), n1: [whole(D), whole(D)], ub: whole(UP), db: whole(D), n2: [whole(D), whole(D)] }));
  m.head = whole(T * D); m.hb = whole(T);
  const grids = [V * D].concat(...L.map(() => [D * D, D * D, D * D, D * D, UP * D, UP * D])), all = grids.reduce((s, x) => s + x, 0);
  const sizes = new Uint8Array(buf, at, all / GROUP), cells = new Uint8Array(buf, at + all / GROUP), pow = Float32Array.from({ length: 256 }, (_, i) => 2 ** (-i / 16));
  const open = (from, k, step) => { const o = new Float32Array(k); for (let i = 0; i < k; i++) { const c = from + i, b = cells[c >> 1]; o[i] = ((c & 1 ? b >> 4 : b & 15) - 8) * step * pow[sizes[(c / GROUP) | 0]]; } return o; };
  m.word = (i) => open(i * D, D, h.steps[0]);   /* (the words stay packed: only the ones in the question are opened) */
  let from = grids[0], g = 1;
  for (const l of L) { for (const k of ["q", "k", "v", "o", "u", "d"]) { l[k] = open(from, grids[g], h.steps[g]); from += grids[g++]; } }
  m.layers = L; return m;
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

/* x: t rows of `a` numbers; W: b rows of `a`; gives t rows of `b` */
const times = (x, t, W, bias, a, b) => {
  const y = new Float32Array(t * b);
  for (let i = 0; i < t; i++) for (let j = 0; j < b; j++) {
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0; const p = i * a, w = j * a;
    for (let k = 0; k < a; k += 4) { s0 += x[p + k] * W[w + k]; s1 += x[p + k + 1] * W[w + k + 1]; s2 += x[p + k + 2] * W[w + k + 2]; s3 += x[p + k + 3] * W[w + k + 3]; }
    y[i * b + j] = s0 + s1 + s2 + s3 + bias[j];
  }
  return y;
};
const even = (x, t, [w, b]) => {   /* (layer norm) */
  for (let i = 0; i < t; i++) {
    const r = x.subarray(i * D, (i + 1) * D); let m = 0, v = 0; for (let k = 0; k < D; k++) m += r[k]; m /= D; for (let k = 0; k < D; k++) v += (r[k] - m) ** 2;
    v = 1 / Math.sqrt(v / D + 1e-12); for (let k = 0; k < D; k++) r[k] = (r[k] - m) * v * w[k] + b[k];
  }
  return x;
};
const softmax = (L) => { const top = Math.max(...L), e = Array.from(L, (x) => Math.exp(x - top)), all = e.reduce((s, x) => s + x, 0); return e.map((x) => x / all); };
const erf = (x) => { const z = Math.abs(x), t = 1 / (1 + 0.3275911 * z), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z); return x < 0 ? -y : y; };
const look = (l, x, t) => {   /* (attention: each piece takes from the others what it needs) */
  const q = times(x, t, l.q, l.qb, D, D), k = times(x, t, l.k, l.kb, D, D), v = times(x, t, l.v, l.vb, D, D), y = new Float32Array(t * D), S = D / HEADS;
  for (let h = 0; h < HEADS; h++) for (let i = 0; i < t; i++) {
    const a = new Float32Array(t); for (let j = 0; j < t; j++) { let s = 0; for (let e = h * S; e < (h + 1) * S; e++) s += q[i * D + e] * k[j * D + e]; a[j] = s / Math.sqrt(S); }
    softmax(a).forEach((p, j) => { for (let e = h * S; e < (h + 1) * S; e++) y[i * D + e] += p * v[j * D + e]; });
  }
  return times(y, t, l.o, l.ob, D, D);
};
/* [[topic, chance]...], the likeliest first */
const about = (q) => {
  const ids = cut(String(q)), t = ids.length; let x = new Float32Array(t * D);
  ids.forEach((p, i) => M.word(p).forEach((v, k) => { x[i * D + k] = v + M.place[i * D + k]; })); even(x, t, M.n0);
  for (const l of M.layers) {
    const a = look(l, x, t); for (let i = 0; i < a.length; i++) a[i] += x[i]; even(a, t, l.n1);
    const u = times(a, t, l.u, l.ub, D, UP); for (let i = 0; i < u.length; i++) u[i] *= 0.5 * (1 + erf(u[i] * Math.SQRT1_2));
    x = times(u, t, l.d, l.db, UP, D); for (let i = 0; i < x.length; i++) x[i] += a[i]; even(x, t, l.n2);
  }
  const m = new Float32Array(D); for (let i = 0; i < t; i++) for (let k = 0; k < D; k++) m[k] += x[i * D + k] / t;
  return softmax(times(m, 1, M.head, M.hb, D, M.topics.length)).map((p, i) => [M.topics[i], p]).sort((a, b) => b[1] - a[1]);
};

const load = async () => { const r = await fetch(FILE); if (!r.ok) throw new Error(r.status); M = read(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); };
onmessage = async ({ data: { n, q } }) => { try { if (!M) await load(); postMessage({ n, L: q === undefined ? [] : about(q) }); } catch (e) { postMessage({ n, bad: String(e) }); } };   /* (n: which message it answers; without a question, it only loads) */
