/* The world: every panel is an item hung in the sky at its own depth, plus the ASCII type engine.
   Sentences come from translations.js (data-i18n); names, numbers and links come from NK.DATA. */
(() => {
"use strict";
const NK = window.NK, D = NK.DATA, I = NK.I, $ = NK.$, $$ = NK.$$, esc = NK.esc, T = I.t;
const { clamp, hash, FLAT, reduced, RAMP } = NK;
const B = (NK.B = { ATs: [], world: $("#world"), items: [] });
const has = (k) => k in I.dict.en;
const up = (k) => T(k).toUpperCase();

/* depth of every place in the experience (the camera travels along z; a camera stop c sees what sits at z = -c).
   The selector of worlds (the hub) comes first; each world lies further in, in its own stretch of depth, so a flight from one to another goes through space. */
{
  const hub = -3000, about = -4700, me = about - 1100, ring = 7800, scap = -12400;
  B.PD = 700;   /* the depth between two project layers in the work */
  /* about reads in four stops: the path (title + studies), the internship and the languages, "a bit more about me" (title + lead), the three facts */
  B.Z = { hub, about, about1: about - 550, me, me1: me - 550, ring, scap, const: scap - 250, contact: -14000 };
}
/* the selector of worlds: the four structures in a line-up, left to right in the order of the dock (about = a helix of characters, work = the ring itself, small,
   skills = the constellation, small, hello = the ring of the audio wave), each floating gently in its place; the names and ways in stand under them.
   at: where each one stands, [x, y] in fractions of the screen from its centre (not in a line: they stand at different heights); sz: how big it looks from the selector (× the radius).
   The flight places each world in one space from this: a world whose object looks small here, but is big in its world, stands far away (so the pointer shows the space between them); R: [w, h] the radius is min(w·VW, h·VH);
   zm: the depth of the line-up; fl: how far they float (fraction of the screen height). One layout for wide screens, one for tall ones (two rows of two), one for phones on their side */
const Q4 = (pa, pb) => [Math.PI, Math.PI / 2, 0, Math.PI * 1.5].map((ph) => ["r", pa, pb, 1, ph]);   /* work in front at first, about on the left, skills on the right, say hello behind */
B.SYS = {   /* the selector (round 18, after NK's reference): the worlds as points round a portal, about and work on the left, skills and say hello on the right; at = where each point
                stands (from the centre, in screen fractions), sz = how big its object would look here (so how far away it stands in the space), pr = the portal [centre y, half width, half height / half width, tilt] */
  /* orb (round 20, NK: "que vayan rodando entorno al anillo ... pero que no se crucen con el anillo, que no se sobrepongan"): each world flies its own orbit, never over
     the ring (its footprint, B.ringFoot, with its words' room). ["r", pa, pb, dir, phase]: round the ring itself, pa / pb px beyond its footprint (wide screens: the names
     stand beside the points); ["a", zone, dir, phase]: round a spot in the free room up / down (tall) or left / right (short) of the ring, the two worlds of a zone on
     opposite sides of it (the names stand under the points). The two orbits of a screen turn opposite ways */
  /* round 24 (NK: "haz a y b juntas"): Saturn and a carousel. The four share ONE orbit round the ring, a quarter apart (so they never meet), turning one way, in depth:
     the one in front (the low point of the orbit) big and bright, the one behind small and dim. The visitor turns it (B.car in the flight); it settles with one in front.
     ["r", pa, pb, dir, phase]: pa / pb px between the ring's footprint and the worlds; om: px left free
     [above, below, beside]; the room of a world with its name rolling round it is added to both (B.sysPad); wide: how much of the room left at the sides the orbit opens into */
  w: { orb: Q4(14, 10), om: [8, 4, 24], wide: 0.42,
    at: [[-0.38, -0.12], [-0.32, 0.22], [0.3, -0.04], [0.22, 0.26]], sz: [0.95, 1.22, 0.92, 0.74], R: [0.078, 0.135], zm: -150, fl: 0, spin: 0.55, pr: [0.47, 0.235, 0.42, 0.2] },
  t: { orb: Q4(6, 10), om: [8, 8, 4],
    at: [[-0.4, -0.27], [-0.4, 0.2], [0.08, -0.2], [0.06, 0.3]], sz: [0.94, 1.12, 0.9, 0.78], R: [0.165, 0.08], zm: -110, fl: 0, spin: 0, pr: [0.52, 0.38, 0.5, 0.22] },
  s: { orb: Q4(10, 6), om: [4, 6, 8], wide: 0.4,
    at: [[-0.38, -0.27], [-0.38, 0.1], [0.22, -0.27], [0.2, 0.1]], sz: [0.95, 1.18, 0.9, 0.76], R: [0.06, 0.13], zm: -120, fl: 0, spin: 0.55, pr: [0.44, 0.2, 0.22, 0.14] }
};
B.WORLDS = ["about", "work", "skills", "hello"];
/* the room a world takes with its name round it (the flight knows its size: B.nameBox): beside the ring it stands a little over its smallest size, in front at all of it, behind at 0.56.
   Its way in stands under it; on a phone held upright over it in the back half, away from the ring, and there the orbit opens into the free height; beside it on a phone on its side */
B.sysK0 = () => (NK.tall ? 0.68 : NK.short ? 0.66 : 0.56);   /* the size of a world at the back of its orbit, against the one in front (1): on a phone they are small already */
B.sysPad = () => { const X = B.nameBox ? B.nameBox() : { w: 90, up: 60, dn: 60, btn: 36 }, t = NK.tall, k0 = B.sysK0();
  return { side: X.w * (k0 + 0.38 * (1 - k0)), front: t ? X.up + clamp(NK.VH * 0.075, 20, 70) : Math.max(X.up, X.dn * k0 + X.btn), above: X.up * k0 + (t ? X.btn : 0), below: X.dn + X.btn, out: NK.short ? 84 : 0 }; };
B.sysL = () => (NK.tall ? B.SYS.t : NK.short ? B.SYS.s : B.SYS.w);
B.sysR = (o) => Math.min(o.R[0] * NK.VW, o.R[1] * NK.VH);
B.ORBW = (Math.PI * 2) / 90;   /* one orbit in a minute and a half */
/* the portal on screen (px): its centre, its half width (kept so the worlds have room above and below it on a wide screen), its lean */
let paK = "", paR = 0;
B.portalAt = (L = B.sysL()) => {
  const pr = L.pr, VW = NK.VW, VH = NK.VH, y = pr[0] * VH, inc = Math.acos(pr[2]), tilt = pr[3], pd = B.sysPad(), key = VW + "x" + VH + "x" + (pd.side | 0) + "x" + (pd.front | 0) + "x" + (B.chromeTop | 0) + "x" + (B.dockTop | 0) + (NK.tall ? "t" : NK.short ? "s" : "w");
  if (key !== paK) { paK = key; paR = pr[1] * VW;
    /* round 20: on a wide screen the worlds orbit the ring itself, so the ring is only as big as leaves them room above and below it (with the pointer leaning it) */
    const ro = L.orb && L.orb.filter((o) => o[0] === "r"); if (ro && ro.length) {
      const pa = Math.max(...ro.map((o) => o[1])) + pd.side, pb = Math.max(...ro.map((o) => o[2])) + pd.front, t = tilt + 0.05, om = L.om || [0, 0, 0], room = Math.min(y - (B.barTop || 56) - om[0] - pd.above, (B.dockTop || VH - 48) - om[1] - pd.below - y), side = VW / 2 - om[2] - pd.side - pd.out;   /* round 24: room above, below and beside the orbit for the words */
      for (let n = 0; n < 60; n++) { const f = B.ringFoot(paR, inc - 0.14), A = f.ax + 8 + pa, Bv = f.ay + 8 + pb; if ((Math.hypot(A * Math.sin(t), Bv * Math.cos(t)) <= room && Math.hypot(A * Math.cos(t), Bv * Math.sin(t)) <= side) || paR < VW * 0.08) break; paR *= 0.97; } } }
  return { x: VW / 2, y, rx: paR, inc, tilt };
};
/* the ring's footprint (round 20): the half extents, along its own leaning axes, of all its rock (and the loose rocks round it) seen at this tilt toward you, plus a hair */
B.RING = { out: 1.15, z: 0.15 };   /* the outer edge of the rock and of the loose rocks (× the radius), and how far they stand out of the ring's plane */
/* (round 27: asked several times a frame with the same ring: the last answers are kept, and the two faces are walked without a new array each step) */
const RF = [];
B.ringFoot = (rx, inc, k = 1) => {
  for (let j = 0; j < RF.length; j++) { const c = RF[j]; if (c.rx === rx && c.inc === inc && c.k === k) return c.o; }
  const R = rx * k, ro = R * B.RING.out, zt = R * B.RING.z, F = rx * 5, ci = Math.cos(inc), si = Math.sin(inc); let ax = 0, ay = 0;
  for (let q = 0; q < 64; q++) { const th = (q / 64) * Math.PI * 2, x1 = ro * Math.cos(th), y1 = ro * Math.sin(th);
    for (let s = -1; s <= 1; s += 2) { const z = s * zt, y2 = y1 * ci - z * si, z2 = y1 * si + z * ci, pz = F / (F - z2); ax = Math.max(ax, Math.abs(x1 * pz)); ay = Math.max(ay, Math.abs(y2 * pz)); } }
  const o = { ax: ax + 4, ay: ay + 4 }; RF.unshift({ rx, inc, k, o }); if (RF.length > 6) RF.pop();
  return o;
};
/* where world i flies on its orbit now: [x, y] from the screen's centre (fractions), z > 0 nearer (the lower half of an orbit), < 0 further */
B.orbAt = (L, i, t = B.orbT || 0, still = false) => {   /* still: the orbit of the ring at rest (not leaned by the pointer): where the world stands in the space */
  const o = L.orb && L.orb[i]; if (!o) return [L.at[i][0], L.at[i][1], 0];
  const VW = NK.VW, VH = NK.VH, P = B.portalAt(L), Fl = still ? null : B.orbFoot, F = Fl || (() => { const f = B.ringFoot(P.rx, P.inc - 0.05); return { x: P.x, y: P.y, tilt: P.tilt, ax: f.ax + 8, ay: f.ay + 8 }; })(), lab = B.labMax || { w: 150, h: 34 };
  const dir = o[0] === "r" ? o[3] : o[2], ph = o[0] === "r" ? o[4] : o[3], th = ph + dir * B.ORBW * t, u = Math.cos(th), v = Math.sin(th);
  let X, Y;
  if (o[0] === "r") { const pd = B.sysPad(), A0 = F.ax + o[1] + pd.side, A = A0 + (L.wide || 0) * Math.max(0, VW / 2 - L.om[2] - pd.side - pd.out - A0), Bv = F.ay + o[2] + pd.front, c = Math.cos(F.tilt), s = Math.sin(F.tilt), a = A * u, b = Bv * v; X = F.x + a * c - b * s; Y = F.y + a * s + b * c; }
  else {   /* the free room of its zone, kept clear of the ring's box and of the bars, with room for the words under the point */
    const c = Math.abs(Math.cos(F.tilt)), s = Math.abs(Math.sin(F.tilt)), hx = Math.hypot(F.ax * c, F.ay * s), hy = Math.hypot(F.ax * s, F.ay * c);
    const top = (B.chromeTop || 64) + 24, bot = (B.dockTop || VH - 48) - 10 - (16 + lab.h + 44), lw = lab.w / 2 + 6, gap = 22;
    const z = o[1] === "up" ? [lw, VW - lw, top, F.y - hy - (16 + lab.h + 44) - 8] : o[1] === "down" ? [lw, VW - lw, F.y + hy + gap, bot]
      : o[1] === "left" ? [Math.max(lw, 22), F.x - hx - lw - 8, top, bot] : [F.x + hx + lw + 8, VW - Math.max(lw, 22), top, bot];
    const cx = (z[0] + z[1]) / 2, cy = (z[2] + z[3]) / 2, ra = Math.max(0, (z[1] - z[0]) / 2), rb = Math.max(0, (z[3] - z[2]) / 2);
    X = cx + ra * u; Y = cy + rb * v;
  }
  return [(X - VW / 2) / VW, (Y - VH / 2) / VH, v];
};

/* ───────── project explanations (shared by the ring panel, and by the “how it is made” fold on the flat page) ───────── */
const num = (v) => (typeof v === "number" ? ' data-fmt="' + v + '"' : v && v.k ? ' data-i18n="' + v.k + '"' : "");
const stat = ([v, k]) => "<div><dt" + num(v) + ">" + esc(NK.val(v)) + '</dt><dd data-i18n="' + k + '"></dd></div>';
const strip = (p) => {
  let s = "";
  for (let n = 1; n <= p.strip; n++) { const b = "proj." + p.id + ".s" + n + "."; s += "<li>" + (has(b + "top") ? '<small data-i18n="' + b + 'top"></small>' : "") + '<b data-i18n="' + b + 'name"></b>' + (has(b + "bottom") ? '<small data-i18n="' + b + 'bottom"></small>' : "") + "</li>"; }
  return s;
};
/* the screenshots (js/shots.js): on a wide screen a button opens them; on a phone, and on the flat page, they are among the words */
const shots = (p) => window.NK_SHOTS.button(p);
const pics = (p) => (p.shots ? '<div class="pd__shots">' + Array.from({ length: p.shots }, (_, i) => window.NK_SHOTS.picture(p, i + 1)).join("") + "</div>" : "");
B.detailBody = (p, withSum) =>
  (withSum ? '<p class="rdet__p" data-sum data-i18n="proj.' + p.id + '.summary"></p>' : "") +
  '<dl class="rstats">' + p.stats.map(stat).join("") + "</dl>" +
  '<div><p class="tag rstrip__t" data-i18n="proj.' + p.id + '.strip"></p><ul class="rstrip">' + strip(p) + "</ul></div>" +
  '<ul class="rdet__chips">' + p.stack.map((s) => '<li class="chip">' + esc(s) + "</li>").join("") + "</ul>" +
  (p.link ? '<p class="rdet__link"><a class="btn" href="' + p.link[0] + '" target="_blank" rel="noopener"><i class="dot live"></i><span data-i18n="paddock.cta"></span></a>' + shots(p) + '<small>' + p.link[1] + ' &middot; <span data-i18n="paddock.credit"></span></small></p>'
    : p.repo ? '<p class="rdet__link"><a class="btn btn--ghost" data-repo href="' + p.repo + '" target="_blank" rel="noopener"><span data-i18n="proj.code"></span></a>' + shots(p) + '<small>' + p.repo.replace(/^https:\/\//, "") + '</small></p>'
    : '<p class="rdet__link">' + shots(p) + '<small data-i18n="access.private"></small></p>');
const live = (p) => (p.live ? '<i class="dot live"></i><span data-i18n="hero.p1.live"></span>' : '<i class="dot dim"></i><span data-i18n="hero.p1.dev"></span>');
B.live = live;

/* ───────── the items ───────── */
/* positions are “x,y,anchor,rotateY”: x and y in fractions of the screen width and height (the flight reads data-pw on wide screens, data-pt on tall ones) */
const parts = [];
const add = (cls, inner, z, pw, pt, extra = "") => parts.push('<div class="it ' + cls + '" data-z="' + z + '" data-pw="' + pw + '" data-pt="' + (pt || pw) + '" ' + extra + ">" + inner + "</div>");
const AT_LINES = { nameL: [["", 0, "ENRIC"]], nameR: [["", 1, "MASELLA"]], about: [["timeline.head1", 0], ["timeline.head2", 1]], me: [["about.me.head1", 0], ["about.me.head2", 1]] };
/* the ASCII type of an item; the real text sits underneath it (visible only on the flat page) */
const asc = (key, cls, z, pw, pt, extra = "") => add(cls + " asc", AT_LINES[key].map(([k, g, lit]) => '<span class="lt' + (g ? " g" : "") + '" aria-hidden="true"' + (k ? ' data-i18n="' + k + '"' : "") + ">" + (lit || "") + "</span>").join(""), z, pw, pt, 'data-at="' + key + '" aria-hidden="true" ' + extra);
const glass = (inner, z, pw, pt, cls = "", extra = "") => add("tg " + cls, inner, z, pw, pt, extra);   /* (the name stayed: these were glass panels; now the words float on their own) */

B.build = () => {
  parts.length = 0;
  parts.push('<h1 class="sr">' + esc(D.name) + "</h1>");
  /* hero */
  asc("nameL", "it--nameL", -260, "-0.205,0.15,-1,0", "0,0,0,0", 'data-zt="0" data-ps="-0.225,0.17,-1,0"');
  asc("nameR", "it--nameR", -260, "0.205,-0.18,0,0", "0,0,-1,0", 'data-zt="0" data-ps="0.22,-0.18,0,0"');
  add("it--frame", NK.frameHTML(), 0, "0,-0.085,-0.5,0", "0,0,-0.5,0", 'data-ps="0,0.01,-0.5,0"');
  add("it--rows", '<p class="tag"><i class="dot live"></i><span data-dc data-i18n="world.portfolio"></span><span data-dc data-i18n="common.location"></span></p><ul class="rows"><li><span class="gt">&gt;</span> <span data-dc data-i18n="hero.rowRole"></span></li></ul><p class="ctas"><a class="btn" href="mailto:' + D.email + '"><i class="dot live"></i><span data-i18n="hero.mail"></span></a><a class="btn btn--cv" href="' + D.cv + '" download data-cv data-i18n="common.cv"></a></p>', 60, "0,0.3,-0.5,0", "0,0,-0.5,0", 'data-zt="0" data-ps="0.3,0.19,-0.5,0"');
  /* the world "about": a column on the left that the scroll reads through, stop by stop; the helix of the world stands on the right and turns with it (drawn by the flight) */
  const AW = (z) => 'data-w="about" data-fi="580" data-fo="120" data-zt="' + z + '" data-zs="' + z + '"';
  parts.push('<h2 class="sr" data-head="about" tabindex="-1"><span data-i18n="timeline.head1"></span> <span data-i18n="timeline.head2"></span></h2>');
  asc("about", "it--about", B.Z.about, "-0.43,-0.13,0,0", "-0.44,-0.3,0,0", AW(B.Z.about) + ' data-ps="-0.44,-0.17,0,0"');
  glass('<p class="tag" data-i18n="timeline.r1.label"></p><p class="big2">daw <span class="mut" data-i18n="timeline.art.now"></span></p><p class="big2 mut">&rarr; dam</p><p class="small" data-i18n="timeline.art.planned"></p>', B.Z.about - 40, "-0.42,0.2,0,0", "-0.44,0,0,0", "it--tg1", AW(B.Z.about - 40) + ' data-ps="-0.43,0.13,0,0"');   /* (round 21: phones up a little, clear of the way back to the worlds) */
  glass('<p class="tag" data-i18n="timeline.r7.label"></p><p class="big2" data-i18n="about.internship"></p><p class="small"><i class="dot live"></i>&nbsp; <span data-i18n="hero.mail"></span></p>', B.Z.about1, "-0.42,-0.14,0,0", "-0.44,0,0,0", "it--tg2", AW(B.Z.about1) + ' data-ps="-0.43,-0.15,0,0"');
  glass('<p class="tag" data-i18n="timeline.r3.label"></p><p class="big2">es &middot; ca &middot; en</p><p class="small"><span data-i18n="hero.lv.native"></span> &middot; <span data-i18n="hero.lv.native"></span> &middot; <span data-i18n="hero.lv.c1"></span></p><p class="small" data-i18n="about.langs.more"></p>', B.Z.about1 - 40, "-0.42,0.17,0,0", "-0.44,0,0,0", "it--tg3", AW(B.Z.about1 - 40) + ' data-ps="-0.43,0.2,0,0"');
  parts.push('<h2 class="sr"><span data-i18n="about.me.head1"></span> <span data-i18n="about.me.head2"></span></h2>');
  asc("me", "it--me", B.Z.me, "-0.43,-0.15,0,0", "-0.44,-0.2,0,0", AW(B.Z.me) + ' data-ps="-0.44,-0.2,0,0"');
  glass('<p class="tag"><i class="dot live"></i><span data-i18n="about.me.label"></span></p><p class="small lead" data-dc data-i18n="about.me.lead"></p>', B.Z.me - 40, "-0.42,0.17,0,0", "-0.44,0,0,0", "it--me1", AW(B.Z.me - 40) + ' data-ps="-0.43,0.18,0,0"');
  glass([1, 2, 3].map((n) => '<div class="mf"><p class="tag" data-i18n="about.me.f' + n + '.label"></p><p class="small" data-i18n="about.me.f' + n + '"></p></div>').join(""), B.Z.me1, "-0.42,0,0,0", "-0.44,0,0,0", "it--me2", AW(B.Z.me1) + ' data-ps="-0.43,0,0,0"');
  /* the selector of worlds: the structures are drawn on the sky and the ring canvas; here are their names and their ways in (the flight hangs them on their structure) */
  parts.push('<h2 class="sr" data-head="hub" tabindex="-1" data-i18n="sys.head"></h2>');
  [["about", "nav.about"], ["work", "nav.work"], ["skills", "nav.skills"], ["hello", "nav.contact"]].forEach(([k, lbl]) => {
    add("it--sys", '<p class="sysn" aria-hidden="true" data-i18n="' + (k === "hello" ? "footer.cta" : lbl) + '"></p>', B.Z.hub, "0,0,-0.5,0", "0,0,-0.5,0", 'data-sys="' + k + '" data-fi="1300" data-fo="160"');
    add("it--sysb", '<button type="button" class="sysb" data-fly="' + k + '"><span aria-hidden="true">[</span><span data-i18n="sys.enter"></span><span aria-hidden="true">&gt;</span><span class="sr"> <span data-i18n="' + lbl + '"></span> &mdash; <span data-i18n="sys.go"></span></span></button>', B.Z.hub, "0,0,-0.5,0", "0,0,-0.5,0", 'data-sys="' + k + '" data-fi="1300" data-fo="160"');
  });
  /* the world "work": the ring's caption, then one layer per project, each a step deeper; the scroll moves the camera through them (ring.js turns the ring to follow) */
  parts.push('<h2 class="sr" data-head="work" tabindex="-1" data-i18n="nav.work"></h2>');
  const tabs = (cur) => '<div class="rtabs" role="group" data-i18n-attr="aria-label:paddock.tabs.label">' + D.projects.map((p, k) => '<button type="button" class="rtab" data-k="' + k + '" aria-pressed="' + (k === cur) + '">' + (p.live ? '<i class="dot live"></i>' : '<i class="dot dim"></i>') + esc(p.name.toLowerCase()) + "</button>").join("") + "</div>";
  const PI = 'data-w="work" data-fi="1350" data-fo="140" data-zt="' + -B.Z.ring + '" data-zs="' + -B.Z.ring + '"';
  add("it--pi pdl", '<p class="tag"><i class="dot live"></i><span data-i18n="nav.work"></span><span data-ncore></span></p><h2 class="rdet__h" data-i18n="' + (NK.touch ? "ring.titleTap" : "ring.title") + '"></h2><p class="rdet__p" data-i18n="ring.hint"></p>' + tabs(-1) + '<p class="tag rdet__hov" data-hov>&nbsp;</p>', -B.Z.ring, "-0.46,0,0,5", "0,0.25,-0.5,0", PI + ' data-ps="-0.46,0,0,5"');
  D.projects.forEach((p, k) => {
    const z = -B.Z.ring - (k + 1) * B.PD, PZ = 'data-w="work" data-fi="560" data-fo="150" data-zt="' + z + '" data-zs="' + z + '" data-k="' + k + '"';
    add("it--pd pdl", '<div class="rdet__top"><p class="tag"><span class="tag__s">' + (p.live ? '<i class="dot live"></i>' : '<i class="dot dim"></i>') + '<span data-st></span></span><span data-i18n="proj.' + p.id + '.type"></span><span data-i18n="proj.' + p.id + '.area"></span></p><button type="button" class="rdet__x" data-x><span aria-hidden="true">&times;</span> <span data-i18n="ring.close"></span></button></div>' +
      '<h3 class="rdet__h" data-name tabindex="-1">' + esc(p.name) + "</h3>" + tabs(k) +
      '<p class="rdet__p" data-sum data-i18n="proj.' + p.id + '.summary"></p><div class="pd__art" aria-hidden="true"><canvas data-art="' + p.art + '"></canvas></div>' + pics(p) + B.detailBody(p, false), z, "-0.43,0.03,0,5", "0,0.25,-0.5,0", PZ + ' data-ps="-0.43,0.03,0,5"');
  });
  /* the world "skills": the constellation (drawn on the sky); this caption carries its legend */
  parts.push('<h2 class="sr" data-head="skills" tabindex="-1" data-i18n="nav.skills"></h2>');
  add("it--scap", '<div class="scap__top"><p class="tag"><i class="dot"></i><span data-i18n="nav.skills"></span></p><h3 class="big2" data-dc="line" data-i18n="skills.title"></h3></div>' +
    '<div class="scap__bot"><div class="skills__lg" data-lg role="group" data-i18n-attr="aria-label:nav.skills">' + D.skills.worked.map(([k, l], i) => '<button type="button" data-k="' + i + '"><i></i><span data-i18n="' + k + '"></span><em>' + l.length + "</em></button>").join("") + '<button type="button" data-k="' + D.skills.worked.length + '"><i></i><span data-i18n="skills.exploring"></span><em>' + D.skills.exploring.length + '</em></button></div><div class="skills__pick" data-pick data-i18n-attr="aria-label:nav.skills;data-hint:' + (NK.touch ? "skills.tapHint" : "skills.hoverHint") + '"></div>' +
    '<p class="skills__note"><span data-i18n="skills.note.near"></span><br><span data-i18n="skills.note.far"></span><br><span data-i18n="skills.exploringNote"></span></p></div>' +
    '<div class="skills__list">' + D.skills.worked.map(([k, it]) => '<div><h4 data-i18n="' + k + '"></h4><div>' + it.map((s) => '<span class="chip">' + esc(s) + "</span>").join("") + "</div></div>").join("") + '<div><h4><span data-i18n="skills.exploring"></span> &mdash; <span data-i18n="skills.exploringNote"></span></h4><div>' + D.skills.exploring.map((s) => '<span class="chip">' + esc(s) + "</span>").join("") + "</div></div></div>",
    B.Z.scap, "-0.33,0,-0.5,0", "0,0,-0.5,0", 'data-w="skills" data-fi="1050" data-ps="-0.3,0,-0.5,0"');
  /* the world "hello": the contact */
  add("it--contact", '<p class="tag"><i class="dot live"></i><span data-i18n="footer.head1"></span> / <span data-i18n="footer.head2"></span></p><h2 class="sr" data-head="hello" tabindex="-1" data-i18n="footer.cta"></h2><div class="pxs" data-px aria-hidden="true"></div><p class="mail"><a class="mail__a" href="mailto:' + D.email + '">' + D.email + '</a><button type="button" class="btn" data-copy data-i18n="common.copy"></button></p><p class="links"><a class="btn" href="' + D.github + '" target="_blank" rel="noopener" data-i18n="footer.social.github"></a><a class="btn" href="' + D.instagram + '" target="_blank" rel="noopener" data-i18n="footer.social.inst"></a><a class="btn" href="' + D.linkedin + '" target="_blank" rel="noopener" data-li data-i18n="footer.social.li"></a><a class="btn btn--cv" href="' + D.cv + '" download data-cv data-i18n="common.cv"></a></p><p class="foot"><span data-i18n="footer.credit"></span><br><span data-i18n="footer.copy"></span></p>', B.Z.contact, "0,0,-0.5,0", "0,0,-0.5,0", 'data-w="hello" data-fi="950"');
  B.world.innerHTML = parts.join("");
  I.applyDom(B.world);
};
/* numbers carry their value: they are formatted again when the language changes */
B.fmtNums = (scope = document) => $$("[data-fmt]", scope).forEach((el) => { el.textContent = I.fmtNum(+el.dataset.fmt); });

/* ───────── the ASCII type: a word is rasterised once into cells; each frame decides, cell by cell, what it shows ───────── */
/* look of every word: base + one set for wide screens and one for tall ones */
const S = {
  nameL: { base: { capVW: 0.082, capVH: 0.2, maxW: 0.36, cwDiv: 275, track: 0.05, alpha: 0.92 }, sh: { maxW: 0.29 }, t: { capVW: 0.15, capVH: 0.07, capMin: 40, capMax: 64, maxW: 0.9, cwMin: 3.4, cwDiv: 110 } },
  nameR: { base: { capVW: 0.082, capVH: 0.2, maxW: 0.38, cwDiv: 275, track: 0.05, alpha: 0.92 }, sh: { maxW: 0.3 }, t: { capVW: 0.15, capVH: 0.07, capMin: 40, capMax: 64, maxW: 0.92, cwMin: 3.4, cwDiv: 110 } },
  about: { base: { capVW: 0.06, capVH: 0.12, maxW: 0.46, cwDiv: 295, track: 0.045, alpha: 0.92 }, sh: { capVH: 0.11, maxW: 0.44 }, t: { capVW: 0.1, capVH: 0.08, maxW: 0.7, cwMin: 3.6, cwDiv: 105 } },
  work: { base: { capVW: 0.17, capVH: 0.26, maxW: 0.5, cwDiv: 235, track: 0.03, alpha: 0.62, word: 1 }, t: { capVW: 0.32, capVH: 0.18, maxW: 0.6, cwMin: 4, cwDiv: 100, alpha: 0.66 } },
  skills: { base: { capVW: 0.16, capVH: 0.23, maxW: 0.5, cwDiv: 235, track: 0.03, alpha: 0.62, word: 1 }, t: { capVW: 0.3, capVH: 0.18, maxW: 0.6, cwMin: 4, cwDiv: 100, alpha: 0.66 } },
  me: { base: { capVW: 0.052, capVH: 0.11, maxW: 0.4, cwDiv: 295, track: 0.045, alpha: 0.92 }, sh: { capVH: 0.1, maxW: 0.35 }, t: { capVW: 0.098, capVH: 0.08, maxW: 0.63, cwMin: 3.6, cwDiv: 105 } }
};
B.spec = (key) => {
  const s = S[key], o = Object.assign({}, s.base, NK.tall ? s.t : NK.short ? s.sh : null);
  o.lines = AT_LINES[key].map(([k, g, lit]) => [(k ? up(k) : lit), g]);
  return o;
};
B.heroGap = () => Math.max(22, NK.VW * 0.024);   /* round 25: between the frame and each name */
const FONT = (s) => "700 " + s + 'px Tektur, "Arial Narrow", Impact, sans-serif';
B.AT_ = class {
  constructor(el, key) { this.el = el; this.key = key; this.cv = document.createElement("canvas"); this.cv.setAttribute("aria-hidden", "true"); el.appendChild(this.cv); this.x = this.cv.getContext("2d"); this.last = 0; this.pl = -1; this.dirty = true; this.hotUntil = 0; this.flow = 0; this.fx = 0; this.lastNow = 0; this.ph = hash(+el.dataset.z | 0, 7); this.layout(); }
  layout() {
    const s = (this.s = B.spec(this.key)), VW = NK.VW, VH = NK.VH, off = document.createElement("canvas"), ox = off.getContext("2d", { willReadFrequently: true });
    /* round 25 (NK: "alinea el Enric Masella en la hero para que quede simétrico y estructurado"): the two names are one size (the longer one sets it) and each fits its
       side of the frame: beside it on a wide screen (they stand 260 deep, so they are drawn at 900/1160 of their size), above and under it on a phone held upright */
    const hn = this.key === "nameL" || this.key === "nameR";
    if (hn) { const fr = document.querySelector(".it--frame"), fw = (fr && fr.offsetWidth) || VW * (NK.tall ? 0.68 : 0.23), sN = NK.tall ? 1 : 900 / 1160, gap = B.heroGap();
      s.maxW = (NK.tall ? VW * 0.8 : (VW / 2 - fw / 2 - gap - Math.max(30, VW * 0.03)) / sN - 24) / VW; }    const tr = s.track || 0.04, wid = (t, z) => { let w = 0; for (const c of t) w += ox.measureText(c).width; return w + (t.length - 1) * tr * z; };
    ox.font = FONT(100); const cap100 = ox.measureText("H").actualBoundingBoxAscent || 78; let w100 = 0, own = 0; for (const [t] of hn ? [...B.spec("nameL").lines, ...B.spec("nameR").lines] : s.lines) w100 = Math.max(w100, wid(t, 100)); for (const [t] of s.lines) own = Math.max(own, wid(t, 100));   /* (w100 sets the size; own, the canvas: it hugs its own word) */
    const gap = 0.16, n = s.lines.length;
    let capTarget = Math.min(s.capVW * VW, s.capVH * VH); if (s.capMin) capTarget = clamp(capTarget, s.capMin, s.capMax);
    const fs = Math.min((capTarget / cap100) * 100, ((s.maxW * VW) / w100) * 100);
    const cap = (cap100 * fs) / 100, cw0 = clamp(VW / (s.cwDiv * (NK.quality.tier >= 1 ? 1.3 : 1.75)), (s.cwMin || 4.6) * (NK.quality.tier >= 1 ? 0.75 : 0.58), 8), cw = Math.max(1.5, Math.min(cw0, cap / 16)),   /* (round 20: at least ~8 rows of cells to a capital, so a small title stays legible on a phone) */ ch = cw * 1.9, padX = cw * 2.5, padY = ch * 1.6;   /* dense cells (round 18): each character nearly a pixel */
    const bw = (own * fs) / 100 + 2 * padX, bh = n * cap + (n - 1) * gap * cap + 2 * padY, cols = Math.ceil(bw / cw), rows = Math.ceil(bh / ch), SX = 4, SY = 7, N = cols * rows;
    Object.assign(this, { cols, rows, cw, ch, cap, fs, W: cols * cw, H: rows * ch });
    const d = (this.dpr = NK.quality.dpr);
    this.cv.width = Math.round(this.W * d); this.cv.height = Math.round(this.H * d); this.cv.style.width = this.W + "px"; this.cv.style.height = this.H + "px";
    this.x.setTransform(d, 0, 0, d, 0, 0); this.A = NK.glyphs(ch * 0.95);
    off.width = cols * SX; off.height = rows * SY; const k = SX / cw, cov = (this.cov = new Float32Array(N)), sty = (this.sty = new Uint8Array(N));
    s.lines.forEach(([t, ghost], li) => {
      ox.clearRect(0, 0, off.width, off.height); ox.fillStyle = "#fff"; ox.textBaseline = "alphabetic"; ox.font = FONT(fs * k);
      { let xx = padX * k; const yy = (padY + cap + li * cap * (1 + gap)) * k; for (const c of t) { ox.fillText(c, xx, yy); xx += ox.measureText(c).width + tr * fs * k; } }
      const px = ox.getImageData(0, 0, off.width, off.height).data;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        let sum = 0; for (let yy = 0; yy < SY; yy++) { let o = ((r * SY + yy) * off.width + c * SX) * 4 + 3; for (let xx = 0; xx < SX; xx++, o += 4) sum += px[o]; }
        const q = clamp((sum / (255 * SX * SY) - 0.1) / 0.75); if (q > 0.02) { cov[r * cols + c] = 0.2 + 0.8 * q; sty[r * cols + c] = ghost ? 1 : 0; }
      }
    });
    /* the box round the cells that carry the word (the pointer is tested against it) */
    { let c0 = cols, c1 = -1, r0 = rows, r1 = -1; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (cov[r * cols + c] > 0) { if (c < c0) c0 = c; if (c > c1) c1 = c; if (r < r0) r0 = r; if (r > r1) r1 = r; } this.box = c1 < 0 ? { x0: 0, y0: 0, x1: this.W, y1: this.H } : { x0: c0 * cw, y0: r0 * ch, x1: (c1 + 1) * cw, y1: (r1 + 1) * ch }; }
    const edge = (this.edge = new Uint8Array(N)), halo = (this.halo = new Uint8Array(N)), list = [], at = (c, r) => (c < 0 || c >= cols || r < 0 || r >= rows ? 0 : cov[r * cols + c]);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; if (cov[i] > 0 && (!at(c - 1, r) || !at(c + 1, r) || !at(c, r - 1) || !at(c, r + 1))) edge[i] = 1;
      let h = cov[i] > 0; for (let dy = -1; dy <= 1 && !h; dy++) for (let dx = -1; dx <= 1; dx++) if (at(c + dx, r + dy) > 0) { h = true; break; }
      if (h) { halo[i] = 1; list.push(i); }
    }
    this.list = Int32Array.from(list); this.heat = new Float32Array(N); this.dirty = true;
  }
  /* p 0..1: how formed the word is (0 = nothing, 1 = fully drawn); mc, mr: the pointer in cells, or null; fl 0..1: how much the pointer is on the word (it flows) */
  tick(p, Tm, now, mc, mr, fl = 0) {
    this.flow = fl;
    const liveNow = mc !== null || this.hotUntil > now, gap = fl > 0.01 ? (NK.quality.tier < 2 ? 16 : 40) : liveNow ? 45 : p > 0.004 && p < 0.996 ? 50 : 125;
    const floor = NK.quality.tier >= 1 && this.flow < 0.01 ? (p > 0.004 && p < 0.996 ? 80 : 50) : 0;   /* a slower device: at most 12–20 redraws a second, even while scrolling */
    if (!this.dirty && (now - this.last < floor || (now - this.last < gap && Math.abs(p - this.pl) < 0.012))) return;
    this.last = now; this.pl = p; this.dirty = false; this.draw(p, Tm, mc, mr, now);
  }
  draw(p, Tm, mc, mr, now) {
    const { cols, rows, cov, sty, edge, list, heat, x, cw, ch, W, H } = this, ma = this.s.alpha, tk = reduced ? 0 : Math.floor(Tm * 6), fl = this.flow;
    /* the red sweep runs faster while the word flows (its phase is summed, so it never jumps when the pointer arrives or leaves) */
    { const dtp = this.lastNow ? Math.min(0.1, (now - this.lastNow) / 1000) : 0; this.lastNow = now; this.fx += dtp * 0.55 * fl; }
    const sw0 = this.ph - Tm * 0.14 - this.fx, band = 0.016 + 0.07 * fl;
    for (let j = 0; j < list.length; j++) heat[list[j]] *= 0.87;
    if (mc !== null) { this.hotUntil = now + 500; for (let dr = -7; dr <= 7; dr++) for (let dc = -14; dc <= 14; dc++) { const c = mc + dc, r = mr + dr; if (c < 0 || c >= cols || r < 0 || r >= rows || !this.halo[r * cols + c]) continue; const dd = Math.hypot(dc / 1.9, dr) * 0.57; if (dd < 4) { const v = (1 - dd / 4) * (0.6 + 0.4 * hash(c, r, tk)), i = r * cols + c; if (v > heat[i]) heat[i] = v; } } }
    x.clearRect(0, 0, W, H); const A = this.A, n = A.n, gw = A.gw, gh = A.gh, dw = gw / A.d * (cw / A.cw), dh = gh / A.d * (ch / A.ch), ow = (dw - cw) / 2, oh = (dh - ch) / 2;
    const Q4 = NK.glyphBuf(list.length * 4); let m = 0;   /* (round 19: the cells are gathered and drawn in one go on the GPU) */
    for (let j = 0; j < list.length; j++) {
      const i = list[j], c = i % cols, r = (i / cols) | 0, k = p >= 1 ? 1 : p <= 0 ? 0 : NK.morph(p, c, r, cols, rows, 2); let d = 0, hot = 0;
      if (k === 2) { const hh = hash(c, r, tk + 13); d = hh > 0.3 ? 0.3 + 0.62 * hash(c, r, tk + 17) : 0; hot = hh > 0.86 ? 1 : 0; }
      else if (k === 1 && cov[i] > 0) {
        d = sty[i] ? (edge[i] ? 0.55 + 0.45 * cov[i] : hash(c, r, tk >> 1) > 0.45 ? 0.17 + 0.1 * hash(c, r, 5) : 0) : cov[i];
        if (d > 0.3) { d *= 0.9 + 0.1 * hash(c, r, tk); if (fl > 0.01) d *= 1 + 0.3 * fl * Math.sin(Tm * 5 + c * 0.35 + r * 0.6); let sw = (c / cols) * 0.8 + (r / rows) * 0.45 + sw0; sw -= Math.floor(sw); if (sw < band || hash(c, r, 41) > 0.993) hot = 1; }
      }
      const hv = heat[i]; if (hv > 0.05) { if (hv * 0.9 > d) d = hv * 0.9; if (hv > 0.35) hot = 1; }
      if (d <= 0.06) continue;
      const a = Math.min(ma, 0.05 + d * ma), gk = Math.min(n - 1, (d * n) | 0), row = (hot ? 4 : 0) + (a < 0.35 ? 0 : a < 0.6 ? 1 : a < 0.82 ? 2 : 3);
      let px = c * cw, py = r * ch;
      if (fl > 0.01) { px += Math.sin(Tm * 3.4 + r * 0.5 + c * 0.07) * cw * 0.6 * fl; py += Math.sin(Tm * 2.6 + c * 0.38 - r * 0.2) * ch * 0.3 * fl; }   /* the type flows like a liquid */
      Q4[m++] = px; Q4[m++] = py; Q4[m++] = gk; Q4[m++] = row;
    }
    if (!NK.glyphQuads(x, A, Q4, m, cw, ch, W, H)) for (let i = 0; i < m; i += 4) x.drawImage(A.c, Q4[i + 2] * gw, Q4[i + 3] * gh, gw, gh, Q4[i] - ow, Q4[i + 1] - oh, dw, dh);
  }
};
/* every word is measured again when the size, the mode, the quality or the language changes */
let tR = 0;
B.relayout = (delay = 140) => { clearTimeout(tR); tR = setTimeout(() => B.ATs.forEach((a) => a.layout()), delay); };
})();
