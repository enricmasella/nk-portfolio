/* The 404 page: ??? in its block of stone, turning to look at the pointer. It uses the site's texts (translations.js) and its solids (solids.js); no flight. */
(() => {
"use strict";
const NK = window.NK, I = NK.I, cv = document.getElementById("nf-art");
const links = () => { document.title = "404 · " + I.t("nf.h"); document.querySelectorAll("[data-to]").forEach((a) => { a.href = a.dataset.to + "lang=" + I.getLang(); }); };
I.applyDom(); links(); NK.secrets.find("lost");   /* (getting lost counts: js/secrets.js) */
const art = NK.art(cv, "chat");
addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = cv.getBoundingClientRect(); art.aim(NK.clamp((e.clientX - r.left - r.width / 2) / (innerWidth / 2), -1, 1), NK.clamp((e.clientY - r.top - r.height / 2) / (innerHeight / 2), -1, 1), true); });
document.documentElement.addEventListener("pointerleave", () => art.aim(0, 0, false));
if (NK.reduced) { NK.ready.then(() => art.draw(0)); return; }   /* reduced motion: one picture */
NK.ready.then(() => { const loop = (now) => { art.draw(now / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
})();
