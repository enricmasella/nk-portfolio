/* What the terminal knows and does not say (js/term.js runs it, js/secrets.js counts it). NK.term.add(word or RegExp, fn(args, word, line)): return false to let the terminal
   treat it as any other command. Its texts are in translations.js (egg.*). */
(() => {
"use strict";
const NK = window.NK, I = NK.I, T = NK.term, S = NK.secrets, D = NK.DATA, esc = NK.esc;
const t = (k, v) => I.t("egg." + k, v), row = (a, b) => T.line('<span class="term__c">' + esc(a) + '</span><span class="term__d">' + esc(b) + "</span>", "is-row");

/* whoami: what any page can read about who opens it */
T.add("whoami", () => {
  const m = Math.floor(performance.now() / 60000);
  T.say(t("who"));
  row(t("who.screen"), innerWidth + " x " + innerHeight); row(t("who.lang"), navigator.language || "?");
  row(t("who.time"), new Date().toLocaleTimeString(I.getLang(), { hour: "2-digit", minute: "2-digit" })); row(t("who.hand"), t(NK.touch ? "who.touch" : "who.mouse"));
  row(t("who.stay"), m < 1 ? t("who.now") : m + " min"); T.say(t("who.end"), "is-dim"); S.find("whoami");
});

/* ls -a shows a hidden file, and cat opens it: the mark, in characters */
T.add("ls", (a) => { if (!a.some((x) => /^-\w*a/.test(x))) return false; T.line(esc("about/  work/  skills/  contact/  cv.pdf  ") + '<b class="term__hot">.cornicello</b>'); });
T.add("cat", (a) => {
  const f = (a[0] || "").replace(/^\.\//, ""); if (f === "cv.pdf") { T.run("cv", true); return; }
  if (f !== ".cornicello") { T.say(t("cat.no", { name: f || "?" }), "is-err"); return; }
  const M = NK.logoMark, C = 32, R = 38, R0 = " .:-=+*#%@"; let s = "";
  for (let r = 0; r < R; r++) { for (let c = 0; c < C; c++) { let v = 0, n = 0; for (let y = Math.floor((r * M.GR) / R); y < ((r + 1) * M.GR) / R; y++) for (let x = c * 2; x < c * 2 + 2; x++) { v += M.SRC[y * M.GC + x] || 0; n++; } s += R0[Math.min(9, Math.round((v / n) * 9))]; } s += "\n"; }
  const p = T.line("", "is-art"); p.setAttribute("aria-hidden", "true"); p.textContent = s;
  T.say(t("cornicello")); S.find("cornicello");
});

/* git log: some of this site's real commits, as they were written */
T.add("git", (a) => {
  if (a[0] !== "log") { T.say(t("git.no"), "is-err"); return; }
  [["e5ffe40", "2026-12-22", "feat: implementar letras 3d que giran en portada, mundos y contacto"], ["90c28d4", "2026-12-12", "Atras vuelve por donde viniste, terminal con /, brujula en los mundos"],
    ["8ef0e5c", "2026-12-10", "feat: nuevo selector de mundos con portal ascii, circulo magico y planeta"], ["2490a04", "2026-12-09", "feat: selector de mundos y vuelos entre mundos"],
    ["5bfa322", "2026-12-05", "feat: añadir selector de modos con stage.js y stage.css"], ["d73b711", "2026-11-02", "feat: estructura base del portfolio y primeras secciones"]]
    .forEach(([h, d, m]) => T.line('<span class="term__hot">' + h + "</span> " + d + '  <span class="term__d">' + esc(m) + "</span>"));
  T.say(t("git"), "is-dim"); S.find("gitlog");
});

/* sudo hire enric: the only thing the visitor may do as root */
const HIRE = /^(hire|contratar?|contrata|contractar?|contracta)$/;
T.add("sudo", (a) => {
  if (a[0] === "rm") return rm(a.slice(1));
  if (!HIRE.test(a[0] || "")) { T.say(t("sudo.only"), "is-err"); return; }
  T.say(t("sudo.ok")); S.find("sudo"); try { navigator.clipboard.writeText(D.email).then(() => T.say(I.t("term.copied", { email: D.email })), () => {}); } catch (e) {}
  setTimeout(() => { if (T.isOpen()) T.run("contact", true); }, 1500);
});
T.add(HIRE, () => { T.say(t("hire.no"), "is-err"); });

/* rm -rf /: the page falls to pieces, and is put back */
const rm = (a) => {
  const f = a.filter((x) => x[0] === "-").join(""); if (!/r/.test(f) || !/f/.test(f)) { T.say(t("rm.no"), "is-err"); return; }
  if (NK.reduced) { T.say(t("rm.done")); S.find("wreck"); return; }
  T.close(); setTimeout(() => NK.wreck("fall", { text: t("rm.done"), done: () => S.find("wreck") }), 260);
};
T.add("rm", rm);

/* scholar's mate: the visitor plays white, the terminal answers. Moves in English (Qh5), Spanish and Catalan (Dh5, Ac4) */
let G = null;
const START = ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"];
const move = (b, m) => { const at = (s) => [8 - +s[1], s.charCodeAt(0) - 97], [r0, c0] = at(m.slice(0, 2)), [r1, c1] = at(m.slice(2)); b[r1][c1] = b[r0][c0]; b[r0][c0] = "."; };
const board = (b, last) => { const p = T.line(b.map((r, i) => '<span class="term__d">' + (8 - i) + "</span> " + r.map((c, j) => (last === i * 8 + j ? '<b class="term__hot">' + c + "</b>" : c === "." ? '<span class="term__d">.</span>' : c)).join(" ")).join("\n") + '\n  <span class="term__d">a b c d e f g h</span>', "is-board"); p.setAttribute("role", "img"); p.setAttribute("aria-label", t("board")); };
const norm = (w) => w.replace(/[+#!?x]/g, "").replace(/^d(?=[a-h]\d)/, "q").replace(/^a(?=[a-h]\d)/, "b");
T.add(/^([kqrbndtac]?[a-h]?x?[a-h][1-8][+#]?|o-o)$/, (_, w) => {
  const m = norm(w);
  if (m === "e4") { G = { b: START.map((r) => r.split("")), n: 1, done: "" }; move(G.b, "e2e4"); move(G.b, "e7e5"); board(G.b, 28); T.say("1. e4 e5  " + t("mate.go"), "is-dim"); return; }
  if (!G) { T.say(t("mate.start"), "is-err"); return; }
  if (G.n < 3 && (m === "qh5" || m === "bc4") && G.done !== m) {
    move(G.b, m === "qh5" ? "d1h5" : "f1c4"); const nc = G.n === 1; move(G.b, nc ? "b8c6" : "g8f6"); G.done = m; G.n++;
    board(G.b, nc ? 18 : 21); T.say(G.n + ". " + (m === "qh5" ? "Qh5" : "Bc4") + (nc ? " Nc6" : " Nf6  " + t("mate.near")), "is-dim"); return;
  }
  if (G.n === 3 && m === "qf7") { move(G.b, "h5f7"); board(G.b, 4); T.say("4. Qxf7#  " + t("mate.done")); G = null; S.find("mate"); return; }
  T.say(t("mate.no"), "is-err");
});

/* the prize: once they are all found, the page builds the crown (and may be asked again) */
["crown", "corona"].forEach((w) => T.add(w, () => {
  if (!S.all) { T.say(t("crown.no", { left: S.total - S.n }), "is-err"); return; }
  if (NK.reduced) { T.say(t("crown")); return; }
  T.close(); setTimeout(() => NK.wreck("mark", { text: t("crown") }), 260);
}));
})();
