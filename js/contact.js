/* Contact: the pixel-block "say hello"; the audio wave of characters is now a ring round it (js/flight.js). */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, B = NK.B;
const { clamp, smooth, hash, FLAT, reduced } = NK;

NK.boot(() => {
  const box = $(".it--contact"), el = $("[data-px]", box), cvs = $("#wave"), cp = $("[data-copy]", box);
  let svgs = [], pl = -1, clean = false;
  /* the pixel type has no room for a long line on a phone: words go one under the other, all at the same pixel size */
  const build = () => {
    const text = I.t("footer.cta"), words = NK.tall && /\s/.test(text.trim()) ? text.trim().split(/\s+/) : [text];
    const made = words.map((w) => NK.pixelText(w, { track: 2.6 })), wmax = Math.max(...made.map((m) => m.W));
    el.innerHTML = ""; svgs = [];
    made.forEach((m) => { const row = document.createElement("div"); row.className = "pxl"; row.style.width = ((m.W / wmax) * 100).toFixed(2) + "%"; row.style.setProperty("--ar", m.W / m.H); row.innerHTML = m.html; el.appendChild(row); svgs.push(row.firstChild); });
    pl = -1; clean = false;
    const p = FLAT ? 1 : 0; svgs.forEach((s) => NK.pixelReveal(s, p)); if (FLAT) clean = true;
  };
  build(); I.onLang(build); NK.onMode(build);

  if (cp) cp.addEventListener("click", () => {
    const done = (ok) => { cp.removeAttribute("data-i18n"); cp.textContent = I.t(ok ? "common.copied" : "common.copyFail"); setTimeout(() => { cp.setAttribute("data-i18n", "common.copy"); cp.textContent = I.t("common.copy"); }, 1700); };
    try { navigator.clipboard.writeText(D.email).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  });
  if (FLAT) return;

  /* the wave of characters is now the audio ring round the words (drawn by the flight, js/flight.js: drawAudioRing); here only the pixels arrive */
  if (cvs) cvs.style.opacity = "0";
  NK.onFrame(() => {
    const S = NK.scroll; if (!S) return;
    const zc = B.Z.contact + (B.camL ? B.camL("hello") : B.cam), pr = reduced ? 1 : smooth(-950, -300, zc) * (1 - smooth(60, 380, zc)) * (B.wv ? B.wv("hello") : 1);
    if (pr >= 1 && clean) { /* settled */ } else if (Math.abs(pr - pl) > 0.003 || pr < 1) { if (pr > 0 || pl !== 0) svgs.forEach((s) => NK.pixelReveal(s, pr)); pl = pr; clean = pr >= 1; }
  });
});
})();
