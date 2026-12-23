/* Visits (Vercel Web Analytics, without cookies): the screens live in the #hash, which it does not tell apart, so each one is sent as a page with a name of its own.
   A project has the same name in the flight and in simple mode. Each name counts once per load, and a project or a world only after a moment in it, not when you fly past.
   ?nocontar leaves this browser out of the numbers for good (NK's own visits, tests); ?contar puts it back. */
(() => {
"use strict";
const NK = window.NK, D = window.NK_DATA, HOLD = 2000, EVERY = 500;
const PLACES = { system: "/modo-experiencia", about: "/sobre-mi", skills: "/habilidades", contact: "/contacto" };
let mine = false;
try { const q = new URLSearchParams(location.search); if (q.has("nocontar")) localStorage.setItem("nk:nocontar", "1"); if (q.has("contar")) localStorage.removeItem("nk:nocontar"); mine = !!localStorage.getItem("nk:nocontar"); } catch (e) {}
if (mine || !window.va) return;

const seen = new Set();
const send = (path) => { if (path && !seen.has(path)) { seen.add(path); window.va("pageview", { path }); } };
const project = (id) => { const p = D.projects.find((q) => q.id === id); return p ? "/proyecto/" + p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : null; };

let at;   /* what is on the screen now, as a name (or null) */
if (NK && NK.onFrame) {   /* (simple mode has an NK too, with only the tools in it) */
  if (NK.entry === "exp") send("/modo-experiencia");
  else if (/[?&]mode=chat\b/.test(location.search) || location.hash === "#chat") send("/modo-chat");
  else if (!NK.fromSimple) send("/");
  at = () => {
    const n = NK.stage && NK.started ? NK.stage.name : "";
    if (n === "landing") send("/"); else if (n === "chat") send("/modo-chat"); else if (n === "exp") send("/modo-experiencia");
    const p = n === "exp" && NK.nav.place(); if (!p) return null;
    return p.startsWith("work/") ? project(p.slice(5)) : PLACES[p];
  };
} else {
  send("/modo-simple");
  const here = [...document.querySelectorAll("#about, #skills, #contact")].map((e) => [e, () => PLACES[e.id]]);
  const cards = () => D.projects.map((p) => [document.querySelector('[aria-labelledby="pj-' + p.id + '"]'), () => project(p.id)]);   /* (drawn again with each change of language) */
  at = () => {
    if (!scrollY) return null;
    const mid = innerHeight / 2, hit = [...cards(), ...here].find(([e]) => { const r = e && e.getBoundingClientRect(); return r && r.top <= mid && r.bottom >= mid; });
    return hit ? hit[1]() : null;
  };
}
let last = null, since = 0;
setInterval(() => {
  if (document.hidden) { last = null; return; }
  const now = at(), t = performance.now();
  if (now !== last) { last = now; since = t; } else if (now && t - since >= HOLD) send(now);
}, EVERY);
})();
