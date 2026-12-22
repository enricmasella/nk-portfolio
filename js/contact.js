/* Contact: the copy button, and the pixel-block "say hello" of the flat page (in the flight the call rolls round the address, in letters: js/flight.js, drawCall). */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$;
const { FLAT } = NK;

NK.boot(() => {
  const box = $(".it--contact"), el = $("[data-px]", box), cvs = $("#wave"), cp = $("[data-copy]", box);
  /* the pixel type has no room for a long line on a phone: words go one under the other, all at the same pixel size */
  const build = () => {
    const text = I.t("footer.cta"), words = NK.tall && /\s/.test(text.trim()) ? text.trim().split(/\s+/) : [text];
    const made = words.map((w) => NK.pixelText(w, { track: 2.6 })), wmax = Math.max(...made.map((m) => m.W));
    el.innerHTML = "";
    made.forEach((m) => { const row = document.createElement("div"); row.className = "pxl"; row.style.width = ((m.W / wmax) * 100).toFixed(2) + "%"; row.style.setProperty("--ar", m.W / m.H); row.innerHTML = m.html; el.appendChild(row); NK.pixelReveal(row.firstChild, 1); });
  };
  if (FLAT) { build(); I.onLang(build); NK.onMode(build); }

  if (cp) cp.addEventListener("click", () => {
    const done = (ok) => { cp.removeAttribute("data-i18n"); cp.textContent = I.t(ok ? "common.copied" : "common.copyFail"); setTimeout(() => { cp.setAttribute("data-i18n", "common.copy"); cp.textContent = I.t("common.copy"); }, 1700); };
    try { navigator.clipboard.writeText(D.email).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  });

  if (!FLAT && cvs) cvs.style.opacity = "0";
});
})();
