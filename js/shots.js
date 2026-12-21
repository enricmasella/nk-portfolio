/* The screenshots of the projects, for the flight (index.html) and the simple page (simple.html). A picture or a button with data-shot="<project>:<n>" opens the
   viewer: a native <dialog> with the big picture, what it shows, and the way to the others of the same project (arrows, a swipe, the two buttons).
   Files: assets/shots/<project>-<n>.webp (1600x1000) and <project>-<n>-s.webp (720x450). How many a project has: `shots` in data.js. */
(() => {
"use strict";
const I = window.NK_I18N, D = window.NK_DATA;
const src = (id, n, small) => "assets/shots/" + id + "-" + n + (small ? "-s" : "") + ".webp";
const project = (id) => D.projects.find((p) => p.id === id);
const text = (key, v) => '<span data-i18n="' + key + '">' + (v || "") + "</span>";

/* the button that opens them, and one picture as a button (the caption is what a screen reader hears) */
const button = (p) => (p.shots ? '<button type="button" class="btn btn--ghost shotb" data-shot="' + p.id + ':1" aria-haspopup="dialog">' + text("shot.open") + "</button>" : "");
const picture = (p, n) => '<button type="button" class="shot" data-shot="' + p.id + ":" + n + '" aria-haspopup="dialog"><img src="' + src(p.id, n, true) + '" width="720" height="450" alt="" loading="lazy" decoding="async">' +
  '<span class="shot__c" data-i18n="shot.' + p.id + "." + n + '"></span></button>';

let box = null, cur = null;
const $ = (s) => box.querySelector(s);
const show = (id, n) => {
  const p = project(id), total = p.shots, img = $("img"), key = "shot." + id + "." + n; cur = { id, n };
  img.style.backgroundImage = 'url("' + src(id, n, true) + '")'; img.src = src(id, n); img.alt = I.t(key);   /* (the small one, already here, holds the place while the big one comes) */
  $("[data-name]").textContent = p.name; $("[data-cap]").textContent = I.t(key); $("[data-n]").textContent = n + " / " + total;
  box.setAttribute("aria-label", p.name + ": " + I.t("shot.title"));
  box.querySelectorAll("[data-step]").forEach((b) => { b.hidden = total < 2; });
};
const step = (d) => { const total = project(cur.id).shots; if (total > 1) show(cur.id, ((cur.n - 1 + d + total) % total) + 1); };
const build = () => {
  box = document.createElement("dialog"); box.className = "shots";
  box.innerHTML = '<figure><div class="shots__p"><img width="1600" height="1000" alt="" decoding="async"></div><figcaption><b data-name></b><span data-cap aria-live="polite"></span><i data-n></i></figcaption></figure>' +
    '<div class="shots__k"><button type="button" class="btn" data-step="-1">' + text("shot.prev") + '</button><button type="button" class="btn" data-step="1">' + text("shot.next") + '</button><button type="button" class="btn" data-close>' + text("shot.close") + "</button></div>";
  document.body.appendChild(box);
  box.addEventListener("click", (e) => {
    e.stopPropagation();                                                        /* (behind it the flight reads clicks, wheels and keys on the window) */
    const b = e.target.closest("[data-step]"); if (b) step(+b.dataset.step); else if (!e.target.closest("img,figcaption") || e.target.closest("[data-close]")) box.close();
  });
  box.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); box.close(); } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); }
  });
  box.addEventListener("wheel", (e) => { e.stopPropagation(); if (!e.ctrlKey) e.preventDefault(); }, { passive: false });
  /* a finger: one sideways stroke is the next picture; two fingers are the browser's (zoom) */
  let x0 = null; const quiet = (e) => e.stopPropagation();
  box.addEventListener("touchstart", (e) => { quiet(e); x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  box.addEventListener("touchmove", (e) => { quiet(e); if (e.touches.length > 1) x0 = null; }, { passive: true });
  box.addEventListener("touchend", (e) => { quiet(e); if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45 && !(window.visualViewport && visualViewport.scale > 1.05)) step(d < 0 ? 1 : -1); });
  ["pointerdown", "pointermove", "pointerup"].forEach((k) => box.addEventListener(k, quiet));
  box.addEventListener("close", () => { document.documentElement.classList.remove("shots-on"); });
};
const open = (id, n) => {
  const p = project(id); if (!p || !p.shots) return;
  if (!box) build(); I.applyDom(box); show(id, n || 1);
  if (!box.open) { document.documentElement.classList.add("shots-on"); box.showModal(); $("[data-close]").focus({ preventScroll: true }); }
};
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-shot]"); if (!b) return; const [id, n] = b.dataset.shot.split(":"); open(id, +n); });
window.NK_SHOTS = { open, button, picture, src };
})();
