// Milotic ex, Surging Sparks 237. Under its lilies the painting goes on: down there, among the stems, is Feebas (198), "the shabbiest Pokémon of all", whose attack is called Leap Out. So it is one pond from top to bottom, and the colour in it belongs to Milotic.
// Milotic dives, and takes all the colour down with it; the pond is as brown as Feebas. Feebas looks up into the light, swims up through the lilies, leaps out, and falls back. Then the water glows, and out of it rises Milotic: and from where it is, the colour runs back over everything, like water over a painting.
// The pond, both of them and all their fins and ribbons are cut out of the two cards; the drops are white with a thin blue line, as they are painted there.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.7, DOWN = 1027, TALL = 1868.8;
/* ---------- When ---------- */
const DIVE = 1.05, DEEP = 2.75, LOOK = 2.95, SWIM = 3.3, OUT = 5.02, IN = 5.72, SURGE = 6.12, TAIL = 6.7, ROUND = 7.25, BACK = 9.75, GRACE = 10.1, STILL = END - 1.9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [DEEP, 330, 451, 384], [SWIM, 330, 451, 384], [3.95, 430, 451, 384], [4.5, 320, 451, 384], [OUT, 390, 451, 384], [IN, 460, 451, 384], [SURGE + .5, 430, 451, 384], [ROUND + .6, 372, 451, 386], [ROUND + 1.3, 400, 451, 384], [BACK - .5, 430, 451, 386], [GRACE, 400, 451, 386], [STILL, 367, 451, 386]], .35)
  : soften([[.95, 367, 330, 640], [DIVE + .8, 367, 420, 640], [DEEP, 340, 440, 600], [SWIM, 340, 430, 600], [4.5, 367, 440, 650], [OUT, 367, 380, 660], [5.4, 367, 330, 664], [IN, 367, 400, 650], [SURGE + .3, 367, 370, 650], [ROUND + .6, 362, 330, 656], [BACK - .5, 374, 316, 658], [GRACE, 367, 272, 660], [GRACE + .9, 367, 264, 660], [STILL, 367, 318, 660]], .32));
/** Feebas on its way, in the pond as a whole. */
const way = path(soften([[0, 300, 1452], [SWIM, 300, 1452], [3.55, 380, 1330], [3.85, 520, 1175], [4.05, 505, 1085], [4.35, 330, 960], [4.6, 236, 838], [4.78, 280, 720], [OUT, 372, 500], [5.2, 430, 292], [5.38, 480, 236], [5.56, 526, 296], [IN, 566, 470], [5.95, 600, 690], [END, 600, 690]], .07));
/** How far down one looks. */
const depth = path(soften([[.8, 0], [1.6, 0], [2.2, 540], [DEEP, DOWN], [SWIM + .05, DOWN], [3.9, 760], [4.35, 520], [4.75, 270], [5.12, 0], [END, 0]], .24)), low = (t: number) => (t < 1.3 || t > 5.4 ? 0 : depth(t)[0]);

/** Its round: how far along (0 to 1), how far to the side, how far off. */
const round = (t: number) => { const p = ease(t, ROUND, BACK), a = p * Math.PI * 2; return { p, x: -78 * Math.sin(a) + 26 * (1 - Math.cos(a)), far: (1 - Math.cos(a)) / 2, way: -Math.cos(a) * bump(t, ROUND, ROUND + .5, BACK - .5, BACK) }; };
/* ---------- Who, in places of their own cards ---------- */
const U: Cell = { part: [0, 0, 1285, 952], at: [121.9, 143.8], s: 2.6 }, T_: Cell = { part: [1830, 0, 255, 474], at: [439.6, 181.9], s: 2.6 }, L: Cell = { part: [1300, 0, 508, 607], at: [63.1, 229.2], s: 2.6 }, F: Cell = { part: [1300, 640, 840, 882], at: [85.4, 256.9], s: 2.6 }, R: Cell = { part: [0, 1000, 765, 696], at: [251.9, 166.2], s: 2.6 }, SHEET: [number, number] = [2160, 2250];
/** The water, and the lily leaves that lie on it, are in front of whoever comes out of it. */
const WATER = "uniform sampler2D M; uniform float scroll, wet; float water(vec2 w){ float Y=w.y+scroll; return Y>870.?1.:texture(M,(vec2(w.x,Y)-30.)/vec2(674.,842.)).g; }";
const RISE = "c.a*=1.-smoothstep(.3,.7,water(w));";
const MILO = posesOf([rigOf(U, [
  [[445, 500, 120], [445, 450, 130], [445, 400, 110]], // the back
  [[292, 470, 46], [306, 350, 52], [368, 252, 48], [430, 205, 44]], // neck
  [[450, 192, 40], [500, 180, 48], [545, 176, 44]], // head
  [[425, 203, 8], [350, 226, 15], [262, 225, 18], [185, 226, 24], [140, 232, 20]], // and those behind
  [[418, 173, 6], [345, 170, 9], [285, 174, 9], [258, 200, 10]]])], [[1, 1], [0, 1.1], [3, 1.15, 1], [0, 1.2, 2], [0, 1.25, 2]], SHEET, RISE, WATER);
/** The red one in front hangs from its head and lies on its back. */
const RED = posesOf([rigOf(R, [[[536, 180, 18], [522, 195, 18], [488, 226, 22], [458, 270, 24], [418, 328, 28], [345, 375, 30], [272, 405, 30]]])], [[1, 1]], SHEET, RISE, WATER);
/** The thin ribbon in front hangs free of all that. */
const CURL = posesOf([rigOf(T_, [[[528, 194, 12], [516, 210, 12], [508, 245, 14], [507, 290, 14], [512, 312, 14], [500, 338, 14], [474, 353, 16], [452, 342, 14], [455, 325, 14]]])], [[1, 1]], SHEET, RISE, WATER);
const FAN = posesOf([rigOf(L, [
  [[104, 456, 18], [128, 420, 20], [142, 385, 34]],
  [[126, 372, 18], [95, 325, 20], [74, 275, 14]], [[137, 355, 16], [126, 295, 18], [122, 240, 12]], [[150, 358, 16], [168, 295, 18], [187, 236, 12]], [[165, 370, 18], [206, 318, 22], [250, 262, 14]]])], [[1, 1], [2, 1.1], [2, 1.1], [2, 1.1], [2, 1.1]], SHEET, RISE, WATER);
const FEE = posesOf([rigOf(F, [
  [[250, 430, 90], [300, 425, 96], [350, 420, 80]],
  [[205, 478, 26], [165, 494, 44], [112, 470, 40]], [[206, 492, 22], [186, 545, 36], [195, 590, 22]], // tail
  [[256, 345, 22], [238, 312, 30], [215, 285, 24]], [[318, 490, 14], [316, 512, 18], [312, 535, 16]]])], [[1, 1], [0, 1.1], [0, 1.1], [0, 1.1], [1, 1.2]], SHEET, `
  /* Under water it has the green of the pond in it, less and less towards the light. */
  float in_=water(w); c.rgb=mix(c.rgb,c.rgb*vec3(.86,.98,.84),in_*smoothstep(1300.,900.,w.y+scroll)); c.a*=1.-wet*smoothstep(.3,.7,in_);`, WATER);

const LANDS = landOf(CARD, 30, `uniform sampler2D O, W; uniform float scroll, rush; uniform vec4 wash_, under_, ring_[4], light_;
vec3 pond(vec2 q){ return texture(O,vec2(clamp((q.x-30.)/674.,.0015,.9985),clamp((q.y-30.)/${TALL.toFixed(1)},.0004,.9996))).rgb; }
vec3 row(vec2 q){ if(abs(rush)<2.) return pond(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=pond(q+vec2(0.,rush)*((float(i)+.5+j*.8)/9.-.5)); return c/9.; }`, `
  vec2 w=vec2(p.x,p.y+scroll), q=w; float wet=smoothstep(505.,560.,w.y);
  /* Everything that grows under water goes to and fro with it; and a wave pushes it aside. */
  q.x+=env*wet*(3.4*sin(w.y*.012-T*1.25+w.x*.006)+1.6*sin(w.y*.031+T*1.7)); q.y+=env*wet*1.5*sin(w.x*.02+T*1.1);
  float r=length((w-wash_.xy)*vec2(1.,1.12)), grain=(ns(w*.9)-.5)*16.+(ns(w*.21+3.)-.5)*34.+(fb(w*.012)-.5)*150., e=r-wash_.z+grain*wash_.w;
  float push=under_.w*exp(-pow((r-under_.z)/60.,2.)); q-=normalize(w-wash_.xy+.01)*push*13.;
  vec3 c=row(q);
  /* The part of Milotic one sees through the water. */
  if(w.y<870.&&under_.x>0.){ vec2 v=(q-vec2(0.,(1.-under_.x)*46.)-30.)/vec2(674.,842.); float m=texture(M,v).b*under_.x*smoothstep(-20.,60.,under_.y-abs(w.x-330.)); c=mix(c,texture(W,v).rgb,m); }
  /* Without its beauty the pond has the colours of Feebas's card: brown, olive, and little light. */
  float far=smoothstep(1130.,820.,w.y), l=dot(c,vec3(.3,.56,.14)); vec3 dull=mix(vec3(.10,.10,.055),vec3(.80,.74,.52),smoothstep(.02,.98,l))*mix(.62,1.,l); dull=mix(dull,c*vec3(.72,.70,.56),.28);
  float gone_=smoothstep(-3.,3.,e)*far*light_.w; c=mix(c,dull,gone_);
  /* The rim of the colour is wet: a thin white line, broken off, as round all water here. */
  float rim=smoothstep(3.4,1.6,abs(e))*step(.42,ns(w*.055+7.))*far*light_.w; c=mix(c,vec3(.98,.99,.95),rim*.9); c+=c*(1.-c)*.5*smoothstep(-110.,0.,e)*step(e,0.)*far*light_.w;
  /* Rings on the water. */
  for(int i=0;i<4;i++){ vec4 g=ring_[i]; if(g.z<=0.) continue; float line_=508.+3.*sin(w.x*.02), d=length(vec2(w.x-g.x,(w.y-line_)*(w.y<line_?14.:7.)))-g.y+(ns(w*.06)-.5)*12.; c=mix(c,vec3(1.),smoothstep(3.6,1.6,abs(d))*g.z*step(.34,ns(vec2(w.x*.035,float(i)*5.+w.y*.3)))*smoothstep(478.,496.,w.y)); }
  /* The light: rays from the upper right, as they are painted, that come and go; and a glow in the water before it rises. */
  float a=w.x*.62+w.y*.78, ray=smoothstep(.55,.8,ns(vec2(a*.012-T*.10,3.)))*.6+smoothstep(.5,.75,ns(vec2(a*.034+T*.13,9.)))*.4; c+=c*(1.05-c)*ray*light_.x*env;
  float g=exp(-dot((w-vec2(430.,600.))*vec2(1.,1.5),(w-vec2(430.,600.))*vec2(1.,1.5))/(light_.z*light_.z+1.)); c=mix(c,min(vec3(1.),c*vec3(1.3,1.45,1.15)+vec3(.30,.36,.18)),g*light_.y*wet);
  return c;`, "vec3(.16,.17,.10)");
/** 50 is a drop, white with a thin blue line; 51 one of the stars; 52 a petal of the tree; 53 a bubble. */
const PIECES = piecesOf(256, 4, [1024, 1024], `if(k.x<50.5){ float g=r+.022*sin(atan(q.y,q.x)*3.+w.x); a=smoothstep(.96,.86,g); b=mix(vec3(1.),vec3(.52,.78,.80),smoothstep(.66,.74,g)); a*=mix(1.,.75,step(.74,g)); }
  else if(k.x<51.5){ vec2 s=abs(q), z=abs(vec2(q.x+q.y,q.x-q.y))*.707; float n=min(s.x,s.y), m=min(z.x,z.y); a=max(smoothstep(.05,.0,n-.035*(1.-max(s.x,s.y)))*smoothstep(1.,.5,max(s.x,s.y)),smoothstep(.04,.0,m-.02)*smoothstep(.62,.3,max(z.x,z.y))); a=max(a,smoothstep(.3,.05,r)); b=vec3(1.,1.,.90); }
  else if(k.x<52.5){ vec2 s=vec2(q.x,q.y*(1.55+.5*q.x)); a=smoothstep(.94,.86,length(s)); b=mix(vec3(.95,.82,.90),vec3(.84,.62,.76),smoothstep(.62,.86,length(s))+.35*(ns(q*22.)-.5)); }
  else { a=smoothstep(.98,.88,r)*mix(.34,.95,smoothstep(.68,.82,r)); a=max(a,smoothstep(.26,.16,length(q-vec2(-.3,-.32)))); b=vec3(.95,.99,.95); }`);

const spray = (k: Kit, t: number, at: number, x: number, y: number, wide: number, high: number, n: number, seed: number, gone: number, size = 1) => {
  const age = t - at; if (age < 0 || age > 2.2) return;
  for (let i = 0; i < n; i++) {
    const life = .8 + 1.3 * rnd(i + seed), late = .12 * rnd(i + seed + 6), a = age - late; if (a < 0 || a > life) continue;
    const side = rnd(i + seed + 1) * 2 - 1, v = high * (.35 + .65 * rnd(i + seed + 2)) * (1 - .45 * side * side), X = x + side * wide * (.5 + 1.5 * (1 - Math.exp(-a * 2.2))), Y = y - v * a + 430 * a * a; if (Y > y + 12) continue;
    const s = size * (2 + 12 * rnd(i + seed + 3) ** 4.2) * ease(a, 0, .07) * (1 - .5 * ease(a, life * .6, life)); piece(k, X, Y, s, 0, 0, 50, gone * (1 - ease(a, life * .8, life)));
  }
};

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, scroll = low(t), rush = (low(t + .012) - low(t - .012)) * .5;
  const first = t < 4, sink = first ? ease(t, DIVE, DIVE + 1) : 0, up = first ? 1 - sink : 1 - Math.exp(-4.6 * Math.max(0, t - SURGE)) * (1 + 4.6 * Math.max(0, t - SURGE)), tail = first ? 1 - ease(t, DIVE + .25, DIVE + 1.05) : 1 - Math.exp(-6 * Math.max(0, t - TAIL)) * (1 + 6 * Math.max(0, t - TAIL));
  const radius = first ? mix(1150, -160, ease(t, DIVE + .05, 2.35) ** .8) : mix(-160, 250, ease(t, SURGE + .12, ROUND + .3)) + 950 * ease(t, ROUND + .2, BACK + .5) ** 1.35, go = round(first ? 0 : t), size = 1 - .15 * go.far, put = (x: number, y: number) => [367 + (x - 367) * size + go.x, 500 + (y - 500) * size - 9 * go.far], washed = t > .95 && t < STILL - .1 ? 1 : 0, wave = first ? 0 : ease(t, SURGE, SURGE + .1) * (1 - ease(t, SURGE + 1, SURGE + 1.6));
  const G = [[380, DIVE + .15], [372, OUT], [566, IN], [430, SURGE], [118, GRACE + .22], [430, SURGE + .35], [130, TAIL + .1], [300, ROUND + .35], [250, ROUND + .9], [400, ROUND + 1.4], [520, ROUND + 1.9]].sort((p, q) => p[1] - q[1]).filter(([, at]) => t > at && t < at + 1.7).slice(-4), rings = [0, 1, 2, 3].flatMap((i) => (G[i] ? [G[i][0], 30 + 330 * (1 - Math.exp(-(t - G[i][1]) * 1.6)), .95 * (1 - ease(t - G[i][1], .5, 1.6)), 0] : [0, 0, 0, 0]));
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, W: 9, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, wash_: [400 + go.x, first ? 470 : 480 - 30 * go.far, radius, washed], under_: [first ? 1 - ease(t, DIVE + .2, DIVE + .95) : ease(t, SURGE + .35, SURGE + 1.15) * (1 - bump(t, ROUND, ROUND + .35, BACK - .4, BACK + .1)), first ? 900 : mix(0, 700, ease(t, SURGE + .3, SURGE + 1.3)), t > GRACE ? (t - GRACE) * 520 : t > ROUND + .2 ? ((t - ROUND - .2) % .8) * 560 : (t - SURGE) * 760, wave + (first || t > GRACE ? 0 : .5 * bump(t, ROUND + .2, ROUND + .5, BACK - .5, BACK) * Math.sin((((t - ROUND - .2) % .8) / .8) * Math.PI)) + (first ? 0 : .8 * bump(t, GRACE, GRACE + .15, GRACE + .7, GRACE + 1.3))], "ring_[0]": rings, light_: [first ? .35 : .35 + .8 * bump(t, GRACE - .2, GRACE + .5, GRACE + .9, STILL), first ? 0 : bump(t, IN + .02, SURGE - .02, SURGE + .15, SURGE + .7), 90 + 130 * ease(t, IN, SURGE + .2), washed] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const flush = () => { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  const more = { M: 1, scroll, wet: 0, T: t, face: 1, alpha: gone };
  k.clear();
  /* What always floats: specks in the water, petals over it */
  const float_ = (front: boolean) => { for (let i = front ? 1 : 0; i < 60; i += 2) { const life = 6 + 5 * rnd(i), p = ((t + 30 * rnd(i + 1)) % life) / life, Y = 560 + 1280 * rnd(i + 2) - 130 * p, y = Y - scroll; if (y < 10 || y > 880) continue; piece(k, 30 + 674 * rnd(i + 3) + 10 * Math.sin(t + i), y, (front ? 3.4 : 2.2) + 2.5 * rnd(i + 4), 0, 0, 53, env * .85 * bump(p, 0, .15, .8, 1)); }
    const fall = first ? 0 : ease(t, SURGE + .8, SURGE + 1.5); for (let i = front ? 1 : 0; i < 44; i += 2) { const life = 3.6 + 2 * rnd(i + 100), p = ((t + 9 * rnd(i + 101)) % life) / life, x = 20 + 640 * rnd(i + 102) + 90 * p + 16 * Math.sin(t * 1.6 + i), y = 20 + 470 * p + 60 * rnd(i + 103) - scroll; if (y > 482 || !fall) continue; piece(k, x, y, 5 + 3.4 * rnd(i + 104), t * 1.3 * (i % 3 - 1) + i, .7 * Math.sin(t * 1.7 + i), 52, fall * env * bump(p, 0, .1, .9, 1)); } };
  float_(false); flush();

  /* Milotic */
  if ((first && sink < 1) || t > SURGE) {
    const dy = 400 * (1 - up), proud = first ? .5 * bump(t, .98, 1.2, 1.3, 1.7) : bump(t, SURGE + .1, SURGE + .5, SURGE + .75, SURGE + 1.6), grace = first ? 0 : bump(t, GRACE - .1, GRACE + .5, GRACE + .75, STILL - .05), flow = env * (1 + .5 * proud), v = first ? -1.1 * bump(t, DIVE, DIVE + .3, DIVE + .7, DIVE + 1) : bump(t, SURGE, SURGE + .1, SURGE + .25, SURGE + .8) + .95 * go.way;
    // What is soft comes after: ribbons hang behind when it goes up, and swing on.
    const how: Sway = (l, j) => [0, (-.045 * proud - .085 * grace + .016 * env * Math.sin(t * 1.5)) * (j > 1 ? 1 : .7), (-.10 * proud - .19 * grace + .03 * env * Math.sin(t * 1.5 - .7)) * (j > 1 ? .6 : 1), (-.17 * v + .085 * flow * Math.sin(t * 2.3 - j * .95) + .07 * grace) * (j > 1 ? 1.1 : .6), (-.15 * v + .08 * flow * Math.sin(t * 2.6 - j * 1.05 + 1) + .06 * grace) * (j > 1 ? 1.1 : .5)][l];
    const lean = (first ? .10 : -.05) * (1 - up) - .045 * go.way, [X0, Y0] = put(445, 450), X = X0 + 14 * (1 - up) * (first ? 1 : -1), Y = Y0 + dy - scroll;
    MILO.draw(k, programs.milo, 0, 0, 0, { pose: [X, Y, size / U.s, lean], ...more }, how);
    // Where on its head the thin ribbon hangs just now.
    const bones = [[292, 470], [306, 350], [368, 252], [430, 205], [450, 192], [500, 180], [528, 194]], turns = [0, how(1, 1), how(1, 2), how(1, 3), 0, how(2, 1), how(2, 2)]; let [x, y] = bones[0], off = 0;
    for (let i = 1; i < bones.length; i++) { off += turns[i]; const ax = bones[i][0] - bones[i - 1][0], ay = bones[i][1] - bones[i - 1][1]; x += ax * Math.cos(off) - ay * Math.sin(off); y += ax * Math.sin(off) + ay * Math.cos(off); }
    const hx = X + ((x - 445) * Math.cos(lean) - (y - 450) * Math.sin(lean)) * size, hy = Y + ((x - 445) * Math.sin(lean) + (y - 450) * Math.cos(lean)) * size, h = off + lean, q = [-12 * size, 16 * size];
    const rx = hx - (6 * Math.cos(h) + Math.sin(h)) * size, ry = hy - (6 * Math.sin(h) - Math.cos(h)) * size, aim = Math.atan2(Y - 45 * size - ry, X - 173 * size - rx) - Math.atan2(405 - 195, 272 - 522);
    RED.draw(k, programs.red, 0, 0, 0, { pose: [rx, ry, size / R.s, Math.atan2(Math.sin(aim), Math.cos(aim)) + .02 * v], ...more }, (_, j) => (j < 2 ? 0 : (.05 * v + .035 * flow * Math.sin(t * 2.4 - j * .8)) * (j < 5 ? 1 : 1.4)));
    CURL.draw(k, programs.curl, 0, 0, 0, { pose: [hx + q[0] * Math.cos(h) - q[1] * Math.sin(h), hy + q[0] * Math.sin(h) + q[1] * Math.cos(h), size / T_.s, h * .45], ...more }, (_, j) => (j < 2 ? 0 : (.055 * v + .035 * flow * Math.sin(t * 2.5 - j * .55) - .05 * grace) * (j < 4 ? 1 : .8)));
    if (first ? tail > 0 : t > TAIL) {
      const slap = first ? 0 : bump(t, GRACE - .12, GRACE + .12, GRACE + .14, GRACE + .3) , back = first ? 0 : bump(t, GRACE + .22, GRACE + .42, GRACE + .5, GRACE + 1.1), open = first ? -.5 * (1 - tail) : -.9 * Math.exp(-(t - TAIL) * 3.4) * Math.cos((t - TAIL) * 6.5), turn = first ? .3 * (1 - tail) : .5 * Math.exp(-(t - TAIL) * 3) * Math.cos((t - TAIL) * 6) + .30 * slap - .12 * back + .03 * env * Math.sin(t * 1.9);
      FAN.draw(k, programs.fan, 0, 0, 0, { pose: [put(128, 420)[0], put(128, 420)[1] + 260 * (1 - tail) - scroll, size / L.s, turn - .16 * go.way], ...more }, (l, j) => [0, -.55, -.2, .15, .5][l] * (open * .6 - .16 * back + .12 * slap) * (j > 1 ? .7 : 1) + .035 * env * Math.sin(t * 2.4 - j - l * .5));
    }
  }
  /* Feebas */
  if (t > 2 && t < IN + .16) {
    const [x, y] = way(t), [xa, ya] = way(t - .03), [xb, yb] = way(t + .03), vx = (xb - xa) / .06, vy = (yb - ya) / .06, fast = clamp(Math.hypot(vx, vy) / 500), air = t > OUT ? 1 : 0;
    // It turns round twice, and never swims on its back.
    const face = 1 - 2 * ease(t, 3.9, 4.06) + 2 * ease(t, 4.6, 4.74), ahead = Math.atan2(vy, vx * Math.sign(face) + 1e-3), tilt = clamp(ahead, -1.25, 1.2) * Math.sign(face) * fast * Math.min(1, Math.abs(face) * 1.6), peer = bump(t, LOOK, LOOK + .22, SWIM - .1, SWIM + .1), size = mix(1, .62, ease(y, 1350, 640));
    const beat = (4 + 17 * fast) * t, how: Sway = (l, j) => [0, (.12 + .26 * fast) * Math.sin(beat - j) * (j > 1 ? 1.2 : 1), (.12 + .26 * fast) * Math.sin(beat - j + .4) * (j > 1 ? 1.2 : 1), .06 * Math.sin(t * 2.2 - j) - .16 * fast + .1 * air, .22 * Math.sin(t * 5 + 1) + .3 * fast][l];
    FEE.draw(k, programs.fee, 0, 0, 0, { pose: [x, y - scroll + 5 * Math.sin(t * 2.3) * (1 - fast), size / F.s, tilt - .24 * peer], ...more, face: Math.abs(face) < .3 ? .3 * (face < 0 ? -1 : 1) : face, wet: t > 5.38 ? 1 : 0 }, how);
    // Bubbles behind it
    if (t > SWIM) for (let i = 0; i < 60; i++) { const born = mix(SWIM, OUT, i / 60), age = t - born, life = .7 + .7 * rnd(i); if (age < 0 || age > life) continue; const [bx, by] = way(born); if (by < 560) continue; piece(k, bx - 60 * face * .6 + 70 * (rnd(i + 1) - .5) + 6 * Math.sin(age * 9 + i), by + 40 * (rnd(i + 2) - .3) - 60 * age - scroll, (3 + 7 * rnd(i + 3) ** 2) * ease(age, 0, .1), 0, 0, 53, (1 - ease(age, life * .6, life)) * gone); }
  }
  // Every time somebody goes through the water it flies up, in drops.
  const y0 = 500 - scroll;
  spray(k, t, DIVE + .12, 440, y0, 170, 420, 60, 20, gone); spray(k, t, DIVE + .5, 330, y0, 120, 330, 40, 120, gone); spray(k, t, DIVE + .75, 115, y0 - 38, 50, 300, 26, 180, gone);
  spray(k, t, OUT - .02, 374, y0, 70, 560, 70, 300, gone, 1.1); spray(k, t, IN - .04, 566, y0, 84, 520, 70, 400, gone, 1.1);
  if (t > OUT && t < IN + .7) for (let i = 0; i < 40; i++) { const born = mix(OUT, 5.6, i / 40), age = t - born, life = .5 + .5 * rnd(i + 50); if (age < 0 || age > life) continue; const [bx, by] = way(born); piece(k, bx + 70 * (rnd(i + 51) - .5) - 30 * age, by + 60 * (rnd(i + 52) - .5) + 430 * age * age, (2.6 + 5.5 * rnd(i + 53) ** 2) * (1 - .5 * age), 0, 0, 50, gone); }
  spray(k, t, SURGE, 400, y0, 210, 860, 190, 500, gone, 1.25); spray(k, t, SURGE + .16, 330, y0, 130, 980, 110, 760, gone, 1.15); spray(k, t, SURGE + .34, 520, y0, 130, 640, 90, 900, gone); spray(k, t, TAIL + .04, 112, y0 - 40, 60, 620, 60, 1040, gone);
  { const age = t - SURGE; if (age > 0 && age < .9) for (let i = 0; i < 16; i++) { const side = 2 * rnd(i + 1500) - 1, late = .16 * rnd(i + 1501), a = (age - late) / (.55 + .3 * rnd(i + 1502)); if (a < 0 || a > 1) continue; const high = (120 + 260 * rnd(i + 1503)) * (1 - .5 * side * side); piece(k, 420 + side * (90 + 190 * a), 480 - high * Math.sin(Math.min(1, a * 1.2) * Math.PI * .62), 24 + 44 * rnd(i + 1504) + 34 * a, i * 1.7, 0, i % 2 ? 8 : 2, bump(a, 0, .14, .35, 1) * gone); } }
  // On its round it draws a wake of drops, and stars come up where the colour has been.
  if (!first && t > ROUND && t < BACK + 1) for (let i = 0; i < 150; i++) { const born = mix(ROUND + .1, BACK - .1, i / 150), age = t - born, life = .5 + .6 * rnd(i + 1700); if (age < 0 || age > life) continue; const was = round(born), s = 1 - .15 * was.far, X = 367 + (i % 3 ? 78 : -225) * s + was.x + (rnd(i + 1701) - .5) * (i % 3 ? 250 : 110) * s, v = 60 + 210 * rnd(i + 1702); piece(k, X - 120 * Math.sign(was.way || 1) * age * -1, 498 - 9 * was.far - v * age + 380 * age * age, (1.8 + 8 * rnd(i + 1703) ** 3) * s * ease(age, 0, .06), 0, 0, 50, (1 - ease(age, life * .6, life)) * gone); }
  // The tail throws one long bow of drops over the pond; where they hang highest, they shine.
  { const age = t - GRACE - .1; if (age > 0 && age < 2) for (let i = 0; i < 170; i++) { const s = rnd(i + 1200), late = .34 * s, a = age - late, life = 1.25 + .3 * rnd(i + 1201); if (a < 0 || a > life) continue; const p = 1 - Math.exp(-a * 2.6), X = 150 + (90 + 560 * s) * p + 80 * (rnd(i + 1202) - .5), top = 60 + 215 * Math.sin(Math.min(1, .16 + s * .84) * Math.PI * .62), Y = 400 - top * Math.sin(Math.min(1, a / life * 1.35) * Math.PI * .62) + 74 * (rnd(i + 1203) - .5) + 210 * Math.max(0, a - .7) ** 2, star = i % 6 === 0; piece(k, X, Y, star ? 20 + 12 * rnd(i) : 2.4 + 11 * rnd(i + 1204) ** 4, 0, 0, star ? 51 : 50, bump(a / life, 0, star ? .35 : .05, star ? .5 : .75, 1) * ease(Math.hypot(X - 515, (Y - 150) * .8), 45, 75) * gone); } }
  // Stars where the colour runs, and where it is all back
  if (!first && t > SURGE + .2) for (let i = 0; i < 74; i++) { const at = SURGE + .25 + 4 * rnd(i + 1400), age = t - at, life = .7 + .5 * rnd(i + 1401); if (age < 0 || age > life) continue; const a = rnd(i + 1402) * 6.283, d = 90 + clamp(radius, 0, 520) * (.4 + .6 * rnd(i + 1403)); piece(k, 400 + Math.cos(a) * d, 470 + Math.sin(a) * d * .8, 12 + 17 * rnd(i + 1404), .1, 0, 51, bump(age / life, 0, .35, .45, 1) * gone); }
  float_(true); flush();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const splash = (at: number, long: number, how: number, pan = 0) => { wind(at, long, { kind: "highpass", tone: [[0, 1500], [.2, 3200], [1, 2100]], loud: [[.05, .34 * how], [.35, .15 * how]], pan: [pan, pan] }); wind(at, long * .7, { kind: "bandpass", tone: [[0, 500], [.3, 900], [1, 420]], loud: [[.06, .4 * how], [.4, .14 * how]], q: .7, pan: [pan, pan] }); thud(at, 120, 55, .2, .3 * how); };
  const under = (at: number, long: number, how: number) => wind(at, long, { deep: true, kind: "lowpass", tone: [[0, 260], [.5, 520], [1, 240]], loud: [[.3, .5 * how], [.75, .3 * how]] });
  say(350, 1, .5, .98); splash(DIVE + .12, 1.2, .8, .1); splash(DIVE + .7, .8, .45, -.5); under(1.7, 3.3, .8);
  say(349, LOOK, .75, 1); [3.4, 3.72, 4.12, 4.42, 4.76].forEach((at, i) => { wind(at, .36, { kind: "bandpass", tone: [[0, 420], [.5, 820], [1, 500]], loud: [[.35, .2], [.7, .08]], q: 1, pan: [i % 2 ? -.2 : .2, 0] }); });
  splash(OUT - .02, .9, .9, 0); say(349, OUT + .16, .6, 1.08); splash(IN - .02, .9, .9, .35);
  under(IN + .05, 1.1, 1.1); wind(SURGE - .3, .5, { kind: "bandpass", tone: [[0, 260], [1, 900]], loud: [[.8, .3]], q: .9 });
  splash(SURGE, 2, 1.7, 0); splash(SURGE + .16, 1.5, 1.1, -.2); thud(SURGE, 84, 40, .5, .75); say(350, SURGE + .32, .9, 1); splash(TAIL, .9, .7, -.6);
  wind(SURGE + .5, 2.4, { kind: "highpass", tone: [[0, 3600], [.4, 5200], [1, 3800]], loud: [[.3, .09], [.7, .05]], pan: [-.3, .5] });
  wind(ROUND, BACK - ROUND, { kind: "bandpass", tone: [[0, 480], [.5, 900], [1, 560]], loud: [[.3, .26], [.75, .2]], q: .7, pan: [-.6, .6] }); for (const [i, at] of [ROUND + .35, ROUND + .9, ROUND + 1.4, ROUND + 1.9].entries()) splash(at, .8, .4, [-.5, -.2, .3, .5][i]); wind(ROUND + .2, 2.8, { kind: "highpass", tone: [[0, 3600], [.5, 5400], [1, 3900]], loud: [[.3, .07], [.7, .06]], pan: [-.4, .5] });
  splash(GRACE + .06, 1.3, .9, -.4); say(350, GRACE + .25, .5, 1.06);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const milotic: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [349, 350], net: [64, 56], programs: { home: REST, land: LANDS, milo: MILO.shader, red: RED.shader, curl: CURL.shader, fan: FAN.shader, fee: FEE.shader, bits: PIECES }, paint, score }, 1.9, 6, 1.15);
