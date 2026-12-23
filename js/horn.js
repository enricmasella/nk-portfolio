/* ??? in the chat mode: the cornicello of the logo as a solid thing. It hangs from a cord in the middle of the screen, with its eye set in the horn, and its skin
   is written: every letter on it is text of this site, wound round the body in one long line. Nothing here is a picture or a video:
   - the body (body): the horn, the crown and the ball of the eye are meshes made once, from curves. The lids are the skin of the horn itself, pushed out by the ball
     behind it, and the opening is cut in the shader (LID), so the eye is in the body and not on top of it;
   - the skin (Skin): a stream of characters read row after row round the horn. What you ask goes in through the eye (swallow), runs down inside it (the swelling, S.gulp)
     and stays written, red, in the skin;
   - the cord (rope): a chain of points with a heavy one at the end (Verlet). The body can be grabbed and thrown; it swings, turns and comes back to face you;
   - the letters that fly (fly): your question into the pupil, its words out of the pupil to their place on the page.
   One WebGL2 canvas over the page, drawn only while the chat is on. Without WebGL2 the dialogue works the same, with nobody in the middle.
   NK.horn: play(ready), leave(gone), skip(), onWake(f), mood(name), lookAt(x, y), typing(on), swallow(text, box), speak(text, places, cps), show(img), state(). */
(() => {
"use strict";
const NK = window.NK; if (!NK) return;
const { clamp, lerp, smooth: W, reduced } = NK, Q = NK.quality, root = document.documentElement, $ = NK.$, TAU = Math.PI * 2;

/* ───────── the shape, in its own units: the horn starts at y = 0, under the crown, and ends at y = -LEN; the eye looks along +z ───────── */
const LEN = 2.95, RING = 1.86, EYE = { y: -0.74, z: 0.25, R: 0.53 }, CAM = 11;
const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const spine = (v) => { const k = W(0.3, 0.62, v); return [k * 0.3 * Math.sin((v - 0.36) * 9.2) * (1 - 0.25 * v), -LEN * v, 0.16 * k * Math.sin(v * 7)]; };
const girth = (v) => 0.72 * Math.pow(Math.max(0, 1 - v), 0.82) * (0.8 + 0.2 * W(0, 0.2, v)) * (1 + 0.16 * W(0.12, 0.3, v) * (1 - W(0.3, 0.55, v)));
const horn = (u, v) => {
  const e = 1e-3, c = spine(v), T = V.n(V.add(spine(v + e), spine(v - e), -1)), B = V.n(V.add([0, 0, 1], T, -T[2])), N = V.x(B, T), f = (u - 0.5) * TAU, r = girth(v);
  let p = V.add(V.add(c, N, r * Math.sin(f)), B, r * Math.cos(f));
  const d = [p[0], p[1] - EYE.y, p[2] - EYE.z], l = Math.hypot(...d), to = EYE.R + 0.055, h = clamp(0.5 + (to - l) / 0.24), front = W(-0.55, 0.35, d[2] / l);   /* (the skin over the ball: a soft maximum of the two) */
  const m = lerp(l, l + ((to - l) * h + 0.12 * h * (1 - h)), front) / l; return [d[0] * m, EYE.y + d[1] * m, EYE.z + d[2] * m];
};
/* the crown, as in the logo: a band with mouldings, six points that open outwards, and the king's dome and cross in the middle */
const turn = (R, yOf) => (u, v) => { const f = (u - 0.5) * TAU, r = R(v); return [r * Math.sin(f), yOf(v), r * Math.cos(f)]; };
const beads = (v, L) => { let r = 0; for (const [at, w, h] of L) r = Math.max(r, h * Math.sqrt(Math.max(0, 1 - ((v - at) / w) ** 2))); return r; };
const band = turn((v) => 0.71 + 0.05 * v + beads(v, [[0.08, 0.1, 0.075], [0.9, 0.12, 0.07]]), (v) => -0.06 + 0.4 * v);
const TIP = 0.7, flare = (h) => 0.75 + 0.4 * Math.pow(h / TIP, 1.8);
const points = (u, v) => { const f = (u - 0.5) * TAU, k = Math.abs((((f / TAU) * 6 + 0.5) % 1 + 1) % 1 - 0.5) * 2, h = v * (0.1 + (TIP - 0.1) * Math.pow(1 - k, 1.45)), r = flare(h); return [r * Math.sin(f), 0.33 + h, r * Math.cos(f)]; };   /* (six, one on each side: arcs between sharp points) */
const pearl = (i) => { const f = (i / 6) * TAU, r = flare(TIP) + 0.02; return (u, v) => { const a = u * TAU, b = v * Math.PI; return [r * Math.sin(f) + 0.062 * Math.sin(b) * Math.cos(a), 0.35 + TIP + 0.062 * Math.cos(b), r * Math.cos(f) + 0.062 * Math.sin(b) * Math.sin(a)]; }; };
const dome = turn((v) => (v < 0.45 ? 0.36 - 0.1 * W(0, 0.4, v) : 0) + beads(v, [[0.5, 0.075, 0.37], [0.6, 0.24, 0.3]]) * (v < 0.45 ? 0.2 : 1) + 0.001, (v) => 0.3 + 0.92 * v);
const armY = turn((v) => 0.022 + beads(v, [[0.86, 0.12, 0.085], [0.5, 0.09, 0.07], [0.02, 0.08, 0.07]]) * (1 - W(0.96, 1, v)), (v) => 1.08 + 0.62 * v);
const armX = (u, v) => { const p = turn((w) => 0.022 + beads(w, [[0.12, 0.11, 0.085], [0.88, 0.11, 0.085]]) * W(0, 0.03, w) * (1 - W(0.97, 1, w)), (w) => (w - 0.5) * 0.62)(u, v); return [p[1], 1.4 - p[0], p[2]]; };
const loop = (u, v) => { const f = u * TAU, g = v * TAU, r = 0.1 + 0.026 * Math.cos(g); return [r * Math.sin(f), RING - 0.08 + r * Math.cos(f), 0.026 * Math.sin(g)]; };
const ball = (u, v) => { const f = (u - 0.5) * 3.3, b = (v - 0.5) * 2.9; return [EYE.R * Math.sin(f) * Math.cos(b), EYE.y - EYE.R * Math.sin(b), EYE.z + EYE.R * Math.cos(f) * Math.cos(b)]; };
/* part: 0 the horn, 1 the crown, 2 the crown's band, 3 the ball. nu, nv: how many characters fit round it and along it */
const PARTS = () => { const k = Q.tier >= 2 ? 0.6 : 1; return [[ball, 48, 40, 3, 1, 1], [horn, 120 * k, 170 * k, 0, 1, 1], [band, 96 * k, 22, 2, 74, 5], [points, 180 * k, 14, 1, 80, 9], [dome, 48, 44, 1, 30, 12], [armY, 14, 40, 1, 6, 8], [armX, 14, 40, 1, 6, 8], [loop, 28, 10, 1, 14, 2], ...[0, 1, 2, 3, 4, 5].map((i) => [pearl(i), 12, 8, 1, 3, 2])]; };
const body = () => {
  const P = [], I = []; let n0 = 0;
  for (const [f, a, b, part, cu, cv] of PARTS()) { const nu = Math.round(a), nv = Math.round(b);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, e = 2e-3, v0 = Math.max(0, v - e), v1 = Math.min(1, v + e), p = f(u, v), n = V.n(V.x(V.add(f(u, v1), f(u, v0), -1), V.add(f(u + e, v), f(u - e, v), -1))),
        o = part === 0 ? [p[0] - spine(v)[0], 0, p[2] - spine(v)[2]] : part === 3 ? [p[0], p[1] - EYE.y, p[2] - EYE.z] : null, sg = o && V.dot(n, o) < 0 ? -1 : 1;
      P.push(p[0], p[1], p[2], n[0] * sg, n[1] * sg, n[2] * sg, u * cu, (part === 1 || part === 2 ? 1 - v : v) * cv, part); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = n0 + j * (nu + 1) + i, r = q + nu + 1; I.push(q, r, q + 1, q + 1, r, r + 1); }
    n0 += (nu + 1) * (nv + 1); }
  return { P: new Float32Array(P), I: new Uint32Array(I) };
};

/* ───────── the skin: one line of text wound round the horn, a row under the other. ROWS[r] = [characters that fit in the row, characters before it] ───────── */
const NR = 44, SW = 64, SN = SW * SW, CHARS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~·¿¡áàäâéèëêíìïóòöôúùüñçÁÀÉÈÍÏÓÒÚÜÑÇ";
const code = (c) => { const i = CHARS.indexOf(c); return i < 0 ? 0 : i; };
const ROWS = new Float32Array(NR * 2); { let at = 0; const h = LEN / NR; for (let r = 0; r < NR; r++) { const n = Math.max(3, Math.round((TAU * girth((r + 0.5) / NR)) / (h * 0.62))); ROWS[r * 2] = n; ROWS[r * 2 + 1] = at; at += n; } }
const Skin = { d: new Uint8Array(SN * 2), dirty: true, shift: 0, hot: [] };
const write = () => {   /* what the site says, in the language you read it in: the projects, the stack, the man */
  const T = NK.tool, L = []; if (!T) return;
  try { const p = T("get_profile"); L.push(p.about); T("list_projects").forEach((q) => L.push(q.name, q.summary)); T("get_skills").worked.forEach((c) => L.push(c.items.join(" "))); L.push(p.availability); } catch (e) {}
  const s = L.join(" / ").replace(/\s+/g, " ") + " / "; if (s.length < 8) return;
  for (let i = 0; i < SN; i++) if (Skin.d[i * 2 + 1] < 20) Skin.d[i * 2] = code(s[i % s.length]);   /* (what you asked stays) */
  Skin.dirty = true;
};
/* your words, in the row under the eye, burning; they cool down to a red that never goes */
const scar = (text) => {
  const s = " " + text.trim().toUpperCase().slice(0, 90) + " ", r = Math.round(NR * (0.47 + 0.05 * (S.scars++ % 6))), n = ROWS[r * 2], at = Math.round(ROWS[r * 2 + 1] + n / 2 - Math.min(n * 0.4, s.length / 2) + Skin.shift);
  for (let i = 0; i < s.length; i++) { const k = (((at + i) % SN) + SN) % SN; Skin.d[k * 2] = code(s[i]); Skin.d[k * 2 + 1] = 255; Skin.hot.push(k); } Skin.dirty = true;
};
let coolT = 0;
const cool = (now) => { if (!Skin.hot.length || now - coolT < 0.1) return; coolT = now; Skin.hot = Skin.hot.filter((k) => { const v = Skin.d[k * 2 + 1]; if (v <= 120) return false; Skin.d[k * 2 + 1] = Math.max(120, v - 3); return true; }); Skin.dirty = true; };

/* ───────── the shaders ───────── */
/* LID: how far a direction from the middle of the ball is inside the opening (> 0: you see the ball). lid = open, anger, smile */
const LID = `
uniform vec4 lid;
float opening(vec3 d,out float up){float a=atan(d.x,d.z),b=asin(clamp(d.y,-1.,1.)),X=a/1.02,s=pow(max(0.,1.-X*X),.72);
up=-.05+(.66*lid.x)*s-lid.y*lid.x*(.24+.16*X)*s;float lo=-.05-.5*lid.x*s+lid.z*lid.x*.42*s;return d.z<.05||abs(X)>1.?-1.:min(up-b,b-lo);}`;
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 t;
uniform mat3 rot;uniform vec3 at;uniform vec4 scr;uniform vec2 res,bend;uniform vec3 gulp;
out vec3 vN,vP,vO;out vec2 vT;flat out int part;
void main(){part=int(t.z+.5);vec3 q=p;float v=clamp(-p.y/${LEN.toFixed(2)},0.,1.);
if(part==0){float g=(v-gulp.x)/.055;q+=n*gulp.y*exp(-g*g);float k=smoothstep(.3,1.,v);q.xz+=bend*k*k;q.x+=gulp.z*k*k*sin(v*9.+gulp.x*7.);}
vO=p;q.y-=${RING.toFixed(2)};q=rot*q+at;vP=q;vN=rot*n;vT=t.xy;float z=${CAM.toFixed(1)}/(${CAM.toFixed(1)}-q.z);vec2 s=scr.xy+vec2(q.x,-q.y)*scr.z*z;gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,-q.z*.12,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp int;in vec3 vN,vP,vO;in vec2 vT;flat in int part;out vec4 o;
uniform sampler2D atlas,pic;uniform highp usampler2D skin;uniform vec2 rows[${NR}];uniform vec3 lamp,gaze;uniform vec4 eye;uniform vec2 fade;uniform float shift,time,seam,talk,light;${LID}
float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float glyph(float c,vec2 f,vec2 gx,vec2 gy){vec2 s=vec2(16.,8.);vec2 b=vec2(mod(c,16.),floor(c/16.));return textureGrad(atlas,(b+f)/s,gx/s,gy/s).r;}
uvec2 at(float i){int k=int(mod(i,${SN}.));return texelFetch(skin,ivec2(k%${SW},k/${SW}),0).xy;}
void main(){
vec3 N=normalize(vN);vec3 E=normalize(vec3(0,0,${CAM.toFixed(1)})-vP);if(dot(N,E)<0.)N=-N;
vec3 L=lamp-vP;float far=length(L);L/=far;float df=max(0.,dot(N,L)),fall=1./(1.+far*far*.045),key=(.2*max(0.,N.y*.5+.5)*.6+df*1.25*fall)*light;
vec3 H=normalize(L+E);float nh=max(0.,dot(N,H)),fr=pow(1.-max(0.,dot(N,E)),3.);
float back=fr*(.35+.65*smoothstep(-.2,.9,dot(N,normalize(vec3(-.8,-.25,-.35)))))*light;   /* the red light behind it, on its left */
vec3 col;float a=1.,up;vec3 d=normalize(vO-vec3(0.,(${EYE.y}),${EYE.z}));
if(part==3){
 float in0=opening(d,up);
 float ca=dot(d,gaze),an=acos(clamp(ca,-1.,1.));vec3 gr=normalize(cross(vec3(0,1,0),gaze)),gu=cross(gaze,gr);vec2 q=vec2(dot(d,gr),dot(d,gu));float ph=atan(q.y,q.x);
 float ir=eye.x,pu=eye.y;float aw=fwidth(an);
 /* the white: a wet ball with letters under it and veins that come in from the corners */
 float vn=abs(noise(d.xy*vec2(7.,11.)+3.*noise(d.xy*9.))-.5)*2.;float vein=(1.-smoothstep(.0,.13,vn))*smoothstep(ir*1.1,ir*2.1,an)*(.55+eye.w*.6);
 vec2 st=vec2(d.x*26.,d.y*17.);float sg=glyph(float(at(floor(st.y)*41.+floor(st.x)+900.).x),vec2(fract(st.x),1.-fract(st.y)),dFdx(st)*vec2(1,-1),dFdy(st)*vec2(1,-1));
 vec3 w=vec3(.93,.91,.9)*(1.-.32*sg);w=mix(w,vec3(.75,.02,.02),vein*.8);w*=.16+.95*key;
 /* the iris: rings of letters, red, that turn slowly one against the other */
 float rk=(an-pu)/max(.02,ir-pu),ring=floor(rk*4.),nn=floor(18.+ring*7.);vec2 it=vec2((ph/6.28318+.5+time*.012*(mod(ring,2.)*2.-1.))*nn,rk*4.);
 vec2 gx=vec2(dFdx(q.x),dFdx(q.y)),gy=vec2(dFdy(q.x),dFdy(q.y));float ig=glyph(float(at(floor(it.x)+ring*61.).x),vec2(fract(it.x),1.-fract(it.y)),vec2(length(gx)*nn/6.283/max(.08,an),0.),vec2(0.,length(gy)*4./max(.02,ir-pu)));
 float fib=noise(vec2(ph*14.,an*8.));vec3 iris=vec3(1.,.1,.1)*(.1+.24*fib+ig*(.85+.5*eye.z))*(.45+.8*key)*(1.-.55*smoothstep(.72,1.,rk));iris+=vec3(1.,.25,.2)*(1.-smoothstep(0.,.12,rk))*.35;
 /* the pupil: a hole, and in it what it is thinking of */
 vec2 pq=q/sin(max(.05,pu));vec3 pup=vec3(.004);if(eye.z>.01){vec2 uv=vec2(.5,.4)+pq*vec2(.5,-.5)*vec2(.8,1.2)*(1.+.2*dot(pq,pq));float g=dot(texture(pic,uv).rgb,vec3(.3,.6,.1));pup+=vec3(1.,.82,.8)*(g*1.15+.03)*eye.z*(1.-.7*smoothstep(.5,1.,length(pq)));}
 col=mix(pup,iris,smoothstep(pu-aw,pu+aw,an));col=mix(col,w,smoothstep(ir-aw,ir+aw,an));col*=1.-.35*(1.-smoothstep(ir,ir*1.16,an))*step(ir,an);
 float b=asin(clamp(d.y,-1.,1.));col*=.25+.75*smoothstep(0.,.3,up-b);col*=.4+.6*smoothstep(-.02,.1,in0);
 col+=vec3(1.)*(pow(nh,240.)*1.6+pow(nh,30.)*.1)*light;
}else{
 vec2 c,gx,gy;float ch,hot=0.;
 if(part==0){float r=clamp(floor(vT.y*${NR}.),0.,${NR - 1}.),n=rows[int(r)].x,x=vT.x*n+shift;c=vec2(x,vT.y*${NR}.);gx=vec2(dFdx(vT.x)*n,dFdx(vT.y)*${NR}.);gy=vec2(dFdy(vT.x)*n,dFdy(vT.y)*${NR}.);uvec2 k=at(rows[int(r)].y+floor(x));ch=float(k.x);hot=float(k.y)/255.;}
 else{c=vT;gx=dFdx(c);gy=dFdy(c);ch=float(at(floor(c.y)*97.+floor(c.x)+1700.).x);}
 float g=glyph(ch,fract(c),gx,gy);
 float far2=smoothstep(.55,1.1,max(length(gx),length(gy)));g=mix(g,.3,far2);   /* (too small to be read: a grey) */
 float spark=step(.985,hash(floor(c)+floor(time*8.)*7.))*.5;
 float lit=.05+1.15*key;vec3 ink=vec3(1.,.985,.975)*(lit*(1.+spark)+talk*.5*exp(-abs(vO.y-(${EYE.y}))*1.1));ink=mix(ink,vec3(1.,.1,.1)*(.35+.9*hot+.5*lit),smoothstep(.05,.35,hot));
 vec3 stone=vec3(.055,.053,.056)*(.3+2.6*key);
 col=stone+ink*g*(part==0?.95:.8);
 if(part==1){col+=vec3(.2)*key;}
 if(part==2){float m=abs(fract(vT.x/74.*12.)-.5)*2.,y=abs(vT.y/5.-.5)*2.,dm=(1.-m)*1.5+y*1.6;float in1=1.-smoothstep(.62,.7,dm),ed=smoothstep(.62,.7,dm)*(1.-smoothstep(.92,1.,dm));col=mix(col,vec3(.75,.03,.03)*(.25+1.6*key+.25*eye.z),in1);col=mix(col,vec3(1.)*(.15+key),ed*.9);if(y>.66)col=vec3(.9)*(.06+key*.9);}
 col+=vec3(1.)*(pow(nh,46.)*.55+pow(nh,9.)*.07)*fall*light+vec3(1.,.07,.07)*back*(.55+.8*g);
 if(part==0){float i0=opening(d,up),w=clamp(fwidth(i0),.002,.04);if(d.z>.05){a=1.-smoothstep(-w,w*.5,i0);if(a<.01)discard;
  float rim=1.-smoothstep(.034,.06,-i0);if(i0>-.5){float cq=(i0+.16)/.03,cr=exp(-cq*cq)*step(up,asin(clamp(d.y,-1.,1.)));col*=1.-.6*cr;col=mix(col,vec3(.85,.7,.68)*(.1+key*1.1)+vec3(1.)*pow(nh,20.)*.5,rim*.85*step(.02,1.-seam));col=mix(col,vec3(1.,.12,.08)*1.3,rim*seam);}}}
}
float f=fade.y>0.?smoothstep(fade.x,fade.y,gl_FragCoord.y):1.;   /* (a phone: the tail goes into the dark, under the words) */
o=vec4(min(col,vec3(1.))*a,a);o*=f;}`;
/* flat things: the letters that fly and drift, and the cord. a: x, y (px), size, turn; b: character (-1: cord), red, alpha, across */
const VL = `#version 300 es
precision highp float;layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec3 b;uniform vec2 res;out vec2 uv;flat out vec3 k;
void main(){k=b;uv=q;vec2 e=(q-.5)*a.z*vec2(.62,1.);float c=cos(a.w),s=sin(a.w);vec2 p=a.xy+vec2(e.x*c-e.y*s,e.x*s+e.y*c);gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`;
const FL = `#version 300 es
precision highp float;in vec2 uv;flat in vec3 k;uniform sampler2D atlas;out vec4 o;void main(){vec2 b=vec2(mod(k.x,16.),floor(k.x/16.));float g=texture(atlas,(b+uv)/vec2(16.,8.)).r*k.z;o=vec4(mix(vec3(1.),vec3(1.,.12,.12),k.y)*g,g);}`;
const VC = `#version 300 es
precision highp float;layout(location=0) in vec4 a;uniform vec2 res;out vec2 uv;void main(){uv=a.zw;gl_Position=vec4(a.x/res.x*2.-1.,1.-a.y/res.y*2.,0.,1.);}`;
const FC = `#version 300 es
precision highp float;in vec2 uv;uniform float light;out vec4 o;void main(){float s=fract(uv.y+uv.x*.42),t=abs(s-.5)*2.,r=sqrt(max(0.,1.-uv.x*uv.x));vec3 c=mix(vec3(.9,.08,.08),vec3(.16,.01,.01),t*t)*(.25+.85*r);float w=fwidth(uv.x);float a=1.-smoothstep(1.-w*1.5,1.,abs(uv.x));o=vec4(c*light,1.)*a;}`;

/* ───────── the card ───────── */
let el, dim, cv, gl = null, G = null, dead = false;
const make = () => {
  if (G || dead) return !!G;
  gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: "high-performance" }); if (!gl) { dead = true; return false; }
  try {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const prog = (v, f) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p));
      const U = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); U[n] = gl.getUniformLocation(p, n); } return { p, U }; };
    const M = body(), buf = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u || gl.STATIC_DRAW); return b; }, att = (i, n, st, of, dv) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, of); if (dv) gl.vertexAttribDivisor(i, 1); };
    const g = { solid: prog(VS, FS), let: prog(VL, FL), cord: prog(VC, FC), n: M.I.length };
    g.va = gl.createVertexArray(); gl.bindVertexArray(g.va); buf(gl.ARRAY_BUFFER, M.P); buf(gl.ELEMENT_ARRAY_BUFFER, M.I); att(0, 3, 36, 0); att(1, 3, 36, 12); att(2, 3, 36, 24);
    g.vl = gl.createVertexArray(); gl.bindVertexArray(g.vl); buf(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); att(0, 2, 0, 0); g.bl = buf(gl.ARRAY_BUFFER, 16, gl.STREAM_DRAW); att(1, 4, 28, 0, 1); att(2, 3, 28, 16, 1);
    g.vc = gl.createVertexArray(); gl.bindVertexArray(g.vc); g.bc = buf(gl.ARRAY_BUFFER, 16, gl.STREAM_DRAW); att(0, 4, 0, 0);
    const tex = (min, mag) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    /* the alphabet: 16 x 8 characters, each in the middle of its cell */
    const c = document.createElement("canvas"), x = c.getContext("2d"), cw = 40, ch = 64; c.width = cw * 16; c.height = ch * 8; x.fillStyle = "#fff"; x.strokeStyle = "#fff"; x.lineWidth = 2; x.font = '400 58px "Share Tech Mono", ui-monospace, monospace'; x.textAlign = "center"; x.textBaseline = "alphabetic";
    [...CHARS].slice(0, 128).forEach((k, i) => { const px = (i % 16) * cw + cw / 2, py = (i >> 4) * ch + 49; x.fillText(k, px, py); x.strokeText(k, px, py); });
    g.atlas = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    g.skin = tex(gl.NEAREST, gl.NEAREST); g.pic = tex(gl.LINEAR, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.BLEND); gl.depthFunc(gl.LEQUAL); G = g; Skin.dirty = true;
  } catch (e) { console.warn("NK: the cornicello could not be drawn", e); dead = true; gl = null; return false; }
  return true;
};

/* ───────── where it hangs: S.cx, S.ey is the eye on the screen, S.u how many px one of its units is ───────── */
const S = { on: false, phase: "off", t0: 0, last: 0, woke: false, wakeFns: [], scars: 0, cx: 0, ey: 0, u: 100, dpr: 1, dim: 0, light: 0, leaving: 0, ready: null, gone: null, fade: [0, 0], u1: 100, k: 1, kTo: 1 };
/* on a phone it hangs over the words: it draws up, smaller, when there is something to show (small) */
const TOP = () => Math.max(26, NK.VH * 0.035), low = (u) => TOP() + (RING - EYE.y + 1.12) * u;
const size = () => { S.u = S.u1 * S.k; S.ey = TOP() + (RING - EYE.y) * S.u; const y = low(S.u); S.fade = [y, y - S.u * 0.6]; };
const small = (on) => { S.kTo = on ? 0.62 : 1; if (NK.tall && S.on) root.style.setProperty("--horn-low", Math.round(low(S.u1 * S.kTo)) + "px"); };
const layout = () => {
  const w = NK.VW, h = NK.VH; S.dpr = Math.min(devicePixelRatio || 1, [2, 1.75, 1][Q.tier]); cv.width = Math.round(w * S.dpr); cv.height = Math.round(h * S.dpr); cv.style.width = w + "px"; cv.style.height = h + "px"; S.cx = w / 2; S.fade = [0, 0];
  if (NK.tall) { S.u1 = Math.min(w * 0.3, h * 0.125); S.k = S.kTo; size(); root.style.setProperty("--horn-low", Math.round(low(S.u1 * S.kTo)) + "px"); }
  else { const top = NK.short ? 14 : Math.max(34, h * 0.06), bot = NK.short ? 8 : Math.max(20, h * 0.035); S.u = Math.min((h - top - bot) / (RING + LEN), w * 0.135); S.ey = top + (h - top - bot - (RING + LEN) * S.u) / 2 + (RING - EYE.y) * S.u; root.style.setProperty("--horn-w", Math.round(S.u * 2.5) + "px"); }
  hang();
};

/* ───────── the cord and the weight ───────── */
const NC = 15, C = { p: [], len: 1, top: 0, st: 0, sv: 0 };
const hang = () => { C.st = C.sv = 0; C.top = (S.ey - (RING - EYE.y) * S.u) / S.u + 1.2; C.len = C.top; if (C.p.length !== NC || !S.moving) { C.p = Array.from({ length: NC }, (_, i) => { const y = C.top * (1 - i / (NC - 1)); return { x: 0, y, z: 0, ox: 0, oy: y, oz: 0 }; }); } };   /* world: (0, 0) is where its ring rests, y up, in units */
const B0 = { yaw: 0, yv: 0, roll: 0, rv: 0, pit: 0, pv: 0, bx: 0, bxv: 0, bz: 0, bzv: 0, vx: 0, vz: 0, ax: 0, az: 0, back: 0 };
let grab = null, acc = 0;
const spring = (o, k, v, to, w, z, dt) => { o[v] += ((to - o[k]) * w * w - 2 * z * w * o[v]) * dt; o[k] += o[v] * dt; };
const sub = (dt) => {
  spring(C, "st", "sv", 0, 13, 0.2, dt); const P = C.p, n = NC - 1, len = C.len + C.st, seg = len / n, G0 = 34;   /* (st: the cord gives a little) */
  for (let i = 1; i <= n; i++) { const p = P[i], dr = i === n ? 0.99 : 0.98, vx = (p.x - p.ox) * dr, vy = (p.y - p.oy) * dr, vz = (p.z - p.oz) * dr; p.ox = p.x; p.oy = p.y; p.oz = p.z; p.x += vx; p.y += vy - G0 * dt * dt; p.z += vz; }
  const e = P[n];
  if (grab) { let tx = grab.x, ty = grab.y - C.top; const l = Math.hypot(tx, ty), mx = C.len * 1.06; if (l > mx) { tx *= mx / l; ty *= mx / l; } e.x += (tx - e.x) * 0.22; e.y += (ty + C.top - e.y) * 0.22; e.z *= 0.98; }
  P[0].x = P[0].z = 0; P[0].y = C.top + S.pull;
  for (let q = 0; q < 24; q++) for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6; if (d <= seg) continue;   /* (a cord pulls, it does not push) */
    const wa = i === 0 ? 0 : 1, wb = i + 1 === n ? (grab ? 0 : 0.06) : 1, k = (d - seg) / d / (wa + wb || 1); a.x += dx * k * wa; a.y += dy * k * wa; a.z += dz * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; b.z -= dz * k * wb; P[0].x = P[0].z = 0; P[0].y = C.top + S.pull; }
  const vx = (e.x - e.ox) / dt, vz = (e.z - e.oz) / dt, f = 1 - Math.exp(-dt * 14); B0.ax += (clamp((vx - B0.vx) / dt, -60, 60) - B0.ax) * f; B0.az += (clamp((vz - B0.vz) / dt, -60, 60) - B0.az) * f; B0.vx = vx; B0.vz = vz;   /* (smoothed: the chain trembles) */
  const a = P[n - 3], lean = Math.atan2(e.x - a.x, Math.max(0.05, a.y - e.y)), leanZ = Math.atan2(e.z - a.z, Math.max(0.05, a.y - e.y)), taut = W(0.9, 1, Math.hypot(e.x, C.top - e.y, e.z) / C.len);
  B0.rv += -B0.ax * 0.09 * dt; B0.pv += B0.az * 0.09 * dt;
  spring(B0, "roll", "rv", clamp(lean, -1.2, 1.2) * 0.6 * taut, 4.4, 0.2, dt); spring(B0, "pit", "pv", -clamp(leanZ, -1, 1) * 0.6 * taut, 4.4, 0.24, dt);
  spring(B0, "bx", "bxv", clamp(-B0.rv * 0.16 - vx * 0.05, -0.6, 0.6), 11, 0.16, dt); spring(B0, "bz", "bzv", clamp(-vz * 0.06, -0.5, 0.5), 10, 0.2, dt);
};
const nudge = (x, z = 0, spin = 0) => { if (reduced || !C.p.length) return; const e = C.p[NC - 1]; e.ox -= x / 300; e.oz -= z / 300; B0.yv += spin; };

/* ───────── what it feels: every number eased towards its target ───────── */
const MOOD = { calm: [0, 0], amused: [0, 0.45], laugh: [0, 1], angry: [0.8, 0], rage: [1, 0], summon: [1, 0] };
const F = { open: 0, openTo: 0, anger: 0, smile: 0, mood: "calm", until: 0, gx: 0, gy: 0, look: null, lookT: 0, type: false, blinkAt: -9, next: 3, dil: 0, pic: 0, picTo: 0, talk: 0, gulp: 2, gulpA: 0, wob: 0, seam: 0, sac: [0, 0], sacT: 0, act: 0 };
let now = 0, picWant = null;
const mood = (name, ms = 2600) => {
  F.mood = MOOD[name] ? name : "calm"; F.until = name === "calm" ? 0 : now + ms / 1000; if (reduced) return;
  if (name === "laugh") { F.wob = 1; nudge(0, 1.4); } else if (name === "angry") nudge(1.6, 0, 2.5); else if (name === "rage") { B0.back = now + 2.1; nudge(-2, 0, 0); } else if (name === "summon") { nudge(0, 5, 0); F.wob = 0.6; } else if (name === "amused") nudge(0.7);
};
const feel = (dt) => {
  if (F.until && now > F.until) { F.mood = "calm"; F.until = 0; }
  const m = MOOD[F.mood], k = 1 - Math.exp(-dt * 7), slow = 1 - Math.exp(-dt * 3); F.anger += (m[0] - F.anger) * k; F.smile += (m[1] - F.smile) * k;
  const idle = !reduced && S.phase === "live" && now - S.busyAt > 45; F.open += ((idle ? 0.3 : F.openTo) - F.open) * (1 - Math.exp(-dt * (F.openTo > F.open ? 11 : 9)));
  if (!reduced && now > F.next && F.open > 0.5) { F.blinkAt = now; F.next = now + (Math.random() < 0.2 ? 0.28 : 2.4 + Math.random() * 4); }
  F.talk *= Math.exp(-dt * 6); F.dil *= Math.exp(-dt * 3.2); F.pic += (F.picTo - F.pic) * slow; F.wob *= Math.exp(-dt * 1.6);
  if (F.gulp < 1.2) { F.gulp += dt * 0.95; F.gulpA = 0.13 * W(0.28, 0.4, F.gulp) * (1 - W(0.85, 1.1, F.gulp)); } else F.gulpA = 0;
  if (!reduced && S.phase === "live" && now > F.act) { F.act = now + 6 + Math.random() * 7; const r = Math.random(); if (r < 0.45) nudge((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.2); else if (r < 0.75) { F.sac = [(Math.random() - 0.5) * 1.1, (Math.random() - 0.3) * 0.4]; F.sacT = now + 0.7 + Math.random() * 0.8; } else F.wob = 0.5; }
};
/* the point it looks at, on the page (px); null: at you */
const target = () => {
  if (F.look && (!F.lookT || now < F.lookT)) return F.look; if (F.lookT && now >= F.lookT) { F.look = null; F.lookT = 0; }
  if (F.type) { const q = $("#chat-q"); if (q) { const r = q.getBoundingClientRect(); return [r.left + Math.min(r.width, 20 + q.value.length * 8), r.top + r.height / 2]; } }
  if (now < F.sacT) return [S.cx + F.sac[0] * S.u * 3, S.ey + F.sac[1] * S.u * 3];
  const m = NK.mouse; return !m || (!NK.touch && !m.moved) ? [S.cx, S.ey + S.u * 0.3] : NK.touch ? [m.sx, m.sy] : [m.x, m.y];
};

/* ───────── the letters in the air ───────── */
let fly = [], dust = [];
const eyeAt = () => S.eye || [S.cx, S.ey];
const letter = (c, x, y, size, o) => fly.push(Object.assign({ c: code(c), x, y, s: size, r: 0, t: now, red: 0 }, o));
/* your question: its letters leave their line, are pulled in and turn round the pupil until it takes them. Resolves when the last one is in */
const swallow = (text, box) => {
  S.busyAt = now; if (!G || reduced || !S.on || !box) { if (S.on) scar(text); return Promise.resolve(); }
  const s = text.slice(0, 90), w = Math.min(9, box.width / Math.max(1, s.length)); F.openTo = 1.12;
  [...s].forEach((c, i) => { if (c !== " ") letter(c, box.left + (i + 0.5) * w, box.top + box.height / 2, 17, { t: now + i * Math.min(0.012, 0.4 / s.length), dur: 0.5 + Math.random() * 0.14, in: true, sw: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), x0: box.left + (i + 0.5) * w, y0: box.top + box.height / 2 }); });
  if (NK.sfx) NK.sfx.play("whoosh");
  return new Promise((ok) => setTimeout(() => { scar(text); F.gulp = 0.26; F.dil = 0.2; F.openTo = 1; F.blinkAt = now; nudge(0, -1.6); if (NK.sfx) NK.sfx.play("gulp"); ok(); }, 640 + Math.min(400, s.length * 12)));
};
/* its words: each letter leaves the pupil and lands where the page has it. places: [x, y, size] of each one; FLY: how long one is in the air (chat.js uncovers it then) */
const FLY = 0.42;
const speak = (text, places, cps) => { S.busyAt = now; if (!G || reduced || !S.on) return false; places.forEach((p, i) => { if (p && text[i] !== " ") letter(text[i], 0, 0, p[2], { t: now + i / cps, dur: FLY, x1: p[0], y1: p[1], sw: (i % 2 ? 1 : -1) * (0.15 + 0.2 * Math.random()), out: true }); }); return true; };
const airborne = () => {
  const E = eyeAt(), L = []; fly = fly.filter((p) => now < p.t + p.dur);
  for (const p of fly) { const k = (now - p.t) / p.dur; if (p.out && k < 0) continue; let x, y, s = p.s, a = 1, r = 0, red;
    if (p.in) { const e = clamp(k), q = e * e * e, dx = p.x0 - E[0], dy = p.y0 - E[1], R = Math.hypot(dx, dy) * (1 - q), an = Math.atan2(dy, dx) + p.sw * 5 * q; x = E[0] + Math.cos(an) * R; y = E[1] + Math.sin(an) * R * (1 - 0.25 * q); s = p.s * (1 + 0.5 * W(0, 0.3, e)) * (1 - 0.7 * W(0.8, 1, e)); r = p.sw * 5 * q; red = W(0.1, 0.7, e); a = 1 - W(0.94, 1, e); }
    else { const e = 1 - Math.pow(1 - k, 3), dx = p.x1 - E[0], dy = p.y1 - E[1]; x = E[0] + dx * e - dy * p.sw * Math.sin(Math.PI * e) * 0.5; y = E[1] + dy * e + dx * p.sw * Math.sin(Math.PI * e) * 0.5; s = lerp(p.s * 0.5, p.s, e); red = 1 - W(0.5, 1, k); r = p.sw * 3 * (1 - e); a = W(0, 0.12, k); if (!p.said) { p.said = 1; F.talk = Math.min(1, F.talk + 0.3); } }
    L.push(x, y, s * 1.1, r, p.c, red, a); }
  /* the air of the place: a few letters that hang in the dark, and lean towards the eye when it breathes in */
  const n = reduced ? 0 : Q.tier ? 26 : 60, pull = fly.some((p) => p.in) ? 1 : 0; while (dust.length < n) dust.push({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, c: 1 + ((Math.random() * 90) | 0), r: Math.random() * TAU, dx: 0, dy: 0 });
  for (const d of dust.slice(0, n)) { d.y -= 0.00022 * d.z; if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); } const px = (d.x + (NK.mouse ? -NK.mouse.nx * 0.012 * d.z : 0)) * NK.VW, py = d.y * NK.VH, vx = E[0] - px, vy = E[1] - py; d.dx += ((pull ? vx * 0.16 : 0) - d.dx) * 0.05; d.dy += ((pull ? vy * 0.16 : 0) - d.dy) * 0.05; d.r += 0.003 * d.z;
    L.push(px + d.dx, py + d.dy, 6 + 8 * d.z, d.r, d.c, d.c % 7 === 0 ? 1 : 0, 0.26 * d.z * S.light * (NK.tall ? 1 - W(S.ey + S.u * 0.4, S.ey + S.u, py) : 1 - W(S.u * 1.1, S.u * 1.6, Math.abs(px - S.cx)) * (pull ? 0.3 : 0.92))); }   /* (hardly any where there are words) */
  return L;
};

/* ───────── one frame ───────── */
const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };   /* (columns first, as the card reads them) */
const rotOf = () => { const y = B0.yaw, z = B0.roll, x = B0.pit, cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), cx = Math.cos(x), sx = Math.sin(x); return mul(mul([cz, sz, 0, -sz, cz, 0, 0, 0, 1], [1, 0, 0, 0, cx, sx, 0, -sx, cx]), [cy, 0, -sy, 0, 1, 0, sy, 0, cy]); };
const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]], tapp = (m, v) => [V.dot(m, v), m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
/* the way in, in seconds: the mark leaves its corner, the cornicello drops on its cord, the lids part. Again in the same visit: sooner */
const UP = 6, T = { drop: 0.45, fall: 0.4, wake: 1.85, talk: 2.25, live: 2.4 };
const draw = () => {
  if (!G) return; const g = G, e = C.p[NC - 1], rot = rotOf(), y0 = S.ey - (RING - EYE.y) * S.u, res = [NK.VW, NK.VH], at = [e.x, e.y, e.z];
  const px = (p) => { const z = CAM / (CAM - p[2]); return [S.cx + p[0] * S.u * z, y0 - p[1] * S.u * z]; };
  const mid = V.add(app(rot, [0, EYE.y - RING, EYE.z]), at); S.front = app(rot, [0, 0, 1])[2]; S.eye = px(V.add(app(rot, [0, EYE.y - RING, EYE.z + EYE.R]), at));
  /* where it looks, in the eye's own space */
  const q = target(), w = [(q[0] - S.cx) / S.u, (y0 - q[1]) / S.u, 3.2], dir = V.n(tapp(rot, V.n(V.add(w, mid, -1)))), lx = clamp(Math.atan2(dir[0], Math.max(0.2, dir[2])), -0.6, 0.6), ly = clamp(Math.asin(clamp(dir[1], -1, 1)), -0.3, 0.26), kk = reduced ? 1 : 0.3; F.gx += (lx - F.gx) * kk; F.gy += (ly - F.gy) * kk;
  const m = NK.mouse, lp = m && m.moved && !NK.touch ? [(m.x - S.cx) / S.u, (y0 - m.y) / S.u] : [1.5 + 0.6 * Math.sin(now * 0.4), 0.6]; S.lx = lerp(S.lx == null ? 1.5 : S.lx, clamp(lp[0], -4, 4), 0.08); S.ly = lerp(S.ly == null ? 0.6 : S.ly, clamp(lp[1], -4, 2.5) + 0.8, 0.08);
  const bl = clamp((now - F.blinkAt) / 0.2), open = F.open * (1 - Math.sin(Math.PI * bl) * (bl < 1 ? 1 : 0)), shake = F.wob * Math.sin(now * 24);
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.skin); if (Skin.dirty) { Skin.dirty = false; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, SW, SW, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, Skin.d); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, g.pic); if (picWant) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picWant); picWant = null; } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.atlas);
  /* the cord: a strip along its points, thickened to the side, with its twist */
  const R = [], hw = Math.max(1.6, S.u * 0.034), P = C.p.map((p) => px([p.x, p.y, p.z])); let along = 0;
  for (let i = 0; i < NC; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(NC - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; if (i) along += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / (hw * 3.4); for (const s of [-1, 1]) R.push(P[i][0] - (dy / l) * hw * s, P[i][1] + (dx / l) * hw * s, s, along - B0.yaw * 0.6); }
  gl.disable(gl.DEPTH_TEST); gl.useProgram(g.cord.p); gl.uniform2fv(g.cord.U.res, res); gl.uniform1f(g.cord.U.light, S.light); gl.bindVertexArray(g.vc); gl.bindBuffer(gl.ARRAY_BUFFER, g.bc); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(R), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, NC * 2);
  /* the body */
  gl.enable(gl.DEPTH_TEST); const { p, U } = g.solid; gl.useProgram(p); gl.uniform1i(U.atlas, 0); gl.uniform1i(U.skin, 1); gl.uniform1i(U.pic, 2);
  gl.uniformMatrix3fv(U.rot, false, rot); gl.uniform3fv(U.at, at); gl.uniform4f(U.scr, S.cx, y0, S.u, 0); gl.uniform2fv(U.res, res); gl.uniform2f(U.bend, B0.bx + 0.05 * Math.sin(now * 0.9) * (reduced ? 0 : 1), B0.bz); gl.uniform3f(U.gulp, F.gulp, F.gulpA, shake * 0.12);
  gl.uniform2fv(U.rows, ROWS); gl.uniform3f(U.lamp, S.lx, S.ly, 3.4); gl.uniform1f(U.shift, Skin.shift); gl.uniform1f(U.time, now % 1000); gl.uniform1f(U.talk, F.talk); gl.uniform1f(U.light, S.light); gl.uniform1f(U.seam, F.seam);
  const cg = Math.cos(F.gy); gl.uniform3f(U.gaze, Math.sin(F.gx) * cg, Math.sin(F.gy), Math.cos(F.gx) * cg); gl.uniform4f(U.lid, clamp(open, 0, 1.25), F.anger, F.smile * (0.85 + 0.15 * shake), 0);
  const pu = clamp(0.2 - 0.07 * F.anger + F.dil + 0.012 * Math.sin(now * 1.7) + 0.16 * F.pic, 0.08, 0.44); gl.uniform4f(U.eye, 0.5 + 0.03 * F.pic, pu, F.pic, F.anger); gl.uniform2f(U.fade, S.fade[0] ? cv.height - S.fade[0] * S.dpr : 0, S.fade[1] ? cv.height - S.fade[1] * S.dpr : 0);
  gl.bindVertexArray(g.va); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0);
  /* the letters */
  const L = airborne(); gl.disable(gl.DEPTH_TEST); if (L.length) { gl.useProgram(g.let.p); gl.uniform1i(g.let.U.atlas, 0); gl.uniform2fv(g.let.U.res, res); gl.bindVertexArray(g.vl); gl.bindBuffer(gl.ARRAY_BUFFER, g.bl); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.length / 7); }
  gl.bindVertexArray(null);
};
const setPhase = (ph) => { if (S.phase !== ph) { S.phase = ph; el.dataset.phase = ph; } };
const wake = () => { if (S.woke) return; S.woke = true; S.busyAt = now; S.wakeFns.forEach((f) => { try { f(); } catch (e) { console.warn(e); } }); };
const live = () => { setPhase("live"); wake(); root.classList.remove("horn-intro"); F.act = now + 4; try { sessionStorage.setItem("nk:horn", "1"); } catch (e) {} const f = S.ready; S.ready = null; if (f) setTimeout(f, 0); };   /* (next turn: the key that skipped must not also leave) */
const frame = () => {
  if (!S.on) return; const c0 = performance.now(); now = c0 / 1000; const dt = S.last ? clamp(now - S.last, 0.001, 0.05) : 0.016; S.last = now; const t = (now - S.t0) * S.rate;
  if (S.leaving) {   /* the lids shut, the cord takes it up, the mark drops back into its corner */
    const k = (now - S.leaving) / 1.05; F.openTo = 0; S.pull = reduced ? 0 : 9 * Math.pow(W(0.1, 1, k), 2.2); S.light = reduced ? 1 - W(0, 0.4, k) : 1; S.dim = 1 - W(0.45, 1, k); if (k > 0.55 && !S.dropped) { S.dropped = 1; dropLogo(); } if (k >= 1) { stop(); return; }
  } else {
    S.dim = W(0, 0.4, t); S.light = reduced ? W(0, 0.4, t) : 1;
    if (S.phase !== "live") {
      if (reduced) S.moving = true; else if (t < T.drop) setPhase("up"); else if (!S.moving) { setPhase("drop"); S.moving = true; S.pull = UP; C.p.forEach((p, i) => { const k = i / (NC - 1); p.x = p.ox = 0.12 * Math.sin(k * 9); p.y = p.oy = C.top * (1 - k) + UP; p.z = p.oz = 0; }); B0.yaw = -7.5; B0.yv = 5; if (NK.sfx) NK.sfx.play("whoosh"); }
      if (S.moving && !S.hit && !reduced) { S.pull = UP * (1 - Math.min(1, ((t - T.drop) / T.fall) ** 2)); if (t > T.drop + 0.2 && C.p[NC - 1].y < 0.12) { S.hit = 1; S.pull = 0; C.sv = 7; C.p.forEach((p) => { p.oy = p.y; }); nudge(1.2); if (NK.sfx) NK.sfx.play("thud"); } }   /* (it falls faster than its weight: slack, and then the pull of the cord) */
      if (t > T.wake) { setPhase("wake"); F.seam = W(T.wake, T.wake + 0.12, t) * (1 - W(T.wake + 0.3, T.wake + 0.7, t)); F.openTo = t < T.wake + 0.25 ? 0.1 : 1; if (!S.opened && t > T.wake + 0.25) { S.opened = 1; F.dil = 0.2; if (NK.sfx) NK.sfx.play("open"); } }
      if (t > T.talk) wake(); if (t > T.live) live();
    } else F.seam = 0;
  }
  NK.covered = S.dim >= 1 && !S.leaving;   /* (the page behind is hidden: flight.js and logo.js skip drawing it) */
  if (S.dimWas !== S.dim) { S.dimWas = S.dim; dim.style.opacity = S.dim.toFixed(3); }
  const shown = S.moving || reduced; if (shown || S.leaving) {
    if (!reduced) { acc = Math.min(acc + dt, 0.05); while (acc > 1 / 120) { sub(1 / 120); acc -= 1 / 120; }
      /* it turns: towards what it looks at, its back to you if you were rude, and always the short way round */
      const q = target(), want = (now < B0.back ? Math.PI : 0) + clamp((q[0] - S.cx) / NK.VW, -0.5, 0.5) * 0.5; if (!grab && S.phase !== "drop") { if (B0.yaw - want > Math.PI * 1.02) B0.yaw -= TAU; else if (B0.yaw - want < -Math.PI * 1.02) B0.yaw += TAU; } if (!grab || Math.abs(B0.yv) < 6) spring(B0, "yaw", "yv", want, S.phase === "drop" ? 3.4 : 4.6, S.phase === "drop" ? 0.8 : 0.5, dt); else { B0.yaw += B0.yv * dt; B0.yv *= Math.exp(-dt); }
      Skin.shift += dt * (0.35 + 9 * F.talk); }
    if (NK.tall && S.k !== S.kTo) { S.k += (S.kTo - S.k) * (1 - Math.exp(-dt * 6)); if (Math.abs(S.k - S.kTo) < 0.002) S.k = S.kTo; size(); }
    feel(dt); cool(now); draw(); }
  S.ms = (S.ms || 0) * 0.9 + (performance.now() - c0) * 0.1;
};
const dropLogo = () => { root.classList.remove("horn-up"); const a = $(".logo"); if (!a || reduced) return; a.classList.remove("logo--drop"); void a.offsetWidth; a.classList.add("logo--drop"); setTimeout(() => a.classList.remove("logo--drop"), 900); };
const stop = () => {
  S.on = S.moving = false; S.leaving = 0; setPhase("off"); NK.covered = false; root.classList.remove("horn-on", "horn-intro", "horn-up"); dim.style.opacity = "0"; fly = []; grab = null;
  if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } const f = S.gone; S.gone = null; if (f) f();
};

/* ───────── the controls ───────── */
const play = (ready) => {
  if (!el) return ready && ready(); make(); let seen = false; try { seen = sessionStorage.getItem("nk:horn") === "1"; } catch (e) {}
  Object.assign(S, { on: true, moving: false, leaving: 0, last: 0, t0: performance.now() / 1000, rate: reduced ? 6 : seen ? 1.35 : 1, pull: 0, hit: 0, opened: 0, dropped: 0, woke: false, ready: ready || null, light: 1, busyAt: performance.now() / 1000 });
  Object.assign(F, { open: 0, openTo: 0, anger: 0, smile: 0, mood: "calm", until: 0, look: null, lookT: 0, type: false, dil: 0, pic: 0, picTo: 0, talk: 0, gulp: 2, wob: 0, seam: 0 }); Object.assign(B0, { yaw: 0, yv: 0, roll: 0, rv: 0, pit: 0, pv: 0, bx: 0, bxv: 0, bz: 0, bzv: 0, vx: 0, vz: 0, ax: 0, az: 0, back: 0 });
  fly = []; S.kTo = 1; write(); layout(); root.classList.add("horn-on", "horn-intro", "horn-up"); S.phase = ""; frame();
};
const skip = () => { if (!S.on || S.leaving || S.phase === "live") return; if (!S.moving) hang(); S.moving = true; if (S.phase !== "wake") { C.p.forEach((p, i) => { p.x = p.ox = p.z = p.oz = 0; p.y = p.oy = C.top * (1 - i / (NC - 1)); }); B0.yaw = B0.yv = 0; } S.pull = 0; S.hit = S.opened = 1; F.openTo = 1; F.open = Math.max(F.open, 0.8); F.seam = 0; S.t0 = now - T.live / S.rate; live(); };
const leave = (gone) => { if (!S.on) return gone && gone(); S.gone = gone || S.gone; if (S.leaving) return; S.leaving = performance.now() / 1000; S.ready = null; grab = null; root.classList.remove("horn-intro"); fly = []; };

/* taking it with the pointer: where it is, and what a throw gives it */
const over = (x, y) => { if (!S.on || S.leaving || S.phase !== "live" || !C.p.length) return false; const e = C.p[NC - 1], y0 = S.ey - (RING - EYE.y) * S.u - e.y * S.u, dy = y - y0, dx = x - S.cx - e.x * S.u - Math.sin(B0.roll) * dy; return dy > -0.1 * S.u && dy < (RING + LEN) * S.u && Math.abs(dx) < S.u * (dy < RING * S.u ? 1.1 : 0.85); };
const wire = () => {
  const chat = $("#chat"); if (!chat) return; let px = 0, py = 0, vx = 0;
  const pt = (e) => ({ x: (e.clientX - S.cx) / S.u, y: (S.ey - (RING - EYE.y) * S.u - e.clientY) / S.u });
  const free = (e) => !e.target.closest("button,a,input,form,img,p,h2,li,dl,[role=log]");
  chat.addEventListener("pointerdown", (e) => { if (reduced || !G || e.button || !free(e) || !over(e.clientX, e.clientY)) return; const p = pt(e), q = C.p[NC - 1]; grab = { x: q.x, y: q.y, dx: q.x - p.x, dy: q.y - p.y, id: e.pointerId }; px = e.clientX; py = e.clientY; vx = 0; S.busyAt = now; F.dil = 0.12; try { chat.setPointerCapture(e.pointerId); } catch (x) {} chat.classList.add("is-held"); e.preventDefault(); });
  chat.addEventListener("pointermove", (e) => { if (grab && e.pointerId === grab.id) { const p = pt(e); grab.x = p.x + grab.dx; grab.y = p.y + grab.dy; vx = 0.7 * vx + 0.3 * (e.clientX - px); B0.yv += (e.clientX - px) / S.u * 1.6; px = e.clientX; py = e.clientY; } else if (e.pointerType === "mouse") { const o = !reduced && !!G && free(e) && over(e.clientX, e.clientY); if (o !== S.can) { S.can = o; chat.classList.toggle("can-grab", o); } } });
  const end = (e) => { if (!grab || e.pointerId !== grab.id) return; grab = null; B0.yv += clamp(vx * 0.35, -9, 9); chat.classList.remove("is-held"); S.busyAt = now; };
  chat.addEventListener("pointerup", end); chat.addEventListener("pointercancel", end);
};
const init = () => {
  el = $("#horn"); if (!el) return; dim = $(".horn__dim", el); cv = $(".horn__cv", el); if (!dim || !cv) { el = null; return; }
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); G = gl = null; dead = true; });
  NK.onFrame(frame); const again = () => { if (S.on) layout(); }; NK.onResize(again); NK.onQuality(again); NK.I.onLang(() => { if (S.on) write(); });
  el.addEventListener("click", skip); wire();
  document.addEventListener("keydown", (e) => { if (!S.on || S.leaving || S.phase === "live") return; if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);
  NK.horn = {
    play, skip, leave, mood, small, swallow, speak, FLY, onWake: (f) => S.wakeFns.push(f), warm: () => { if (!reduced) make(); },
    lookAt: (x, y, s) => { F.look = x == null ? null : [x, y]; F.lookT = x == null || !s ? 0 : now + s; S.busyAt = now; }, typing: (on) => { F.type = !!on; S.busyAt = now; if (on) F.look = null; },
    show: (img) => { if (img) picWant = img; F.picTo = img ? 1 : 0; },
    state: () => ({ at: target().map(Math.round), look: F.look, type: F.type, sac: now < F.sacT,  on: S.on, phase: S.phase, gl: !!G, ms: +(S.ms || 0).toFixed(2), u: S.u, eye: eyeAt().map(Math.round), rest: [Math.round(S.cx), Math.round(S.ey)], ring: C.p.length ? [+C.p[NC - 1].x.toFixed(3), +C.p[NC - 1].y.toFixed(3)] : null, yaw: +B0.yaw.toFixed(3), roll: +B0.roll.toFixed(3), open: +F.open.toFixed(3), mood: F.mood, pic: +F.pic.toFixed(2), flying: fly.length, held: !!grab, scars: Skin.hot.length })
  };
};
document.readyState === "loading" ? addEventListener("DOMContentLoaded", init) : init();
})();
