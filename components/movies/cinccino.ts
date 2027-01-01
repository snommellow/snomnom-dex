// Cinccino, Temporal Forces 183. Minccino (182) stands in the same room, on the same stool, in the middle of the greatest mess; here everything is in its place and shines. So one room, before and after.
// A cloud of dust, and it is Minccino's room again. It leaps to the books to tidy up, sneezes, and the sneeze carries it all the way back. Then it grows up, and whirls round the whole room once: where the long white tail has passed, the tidy room is drawn over the untidy one, as with a crayon. What lay about flies along behind it: the brushes into their beaker, and the red wool and the sweet to Marill, who has both of them in its basket on the card.
// Both rooms, everybody and everything is cut out of the two cards.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { change, kick, piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.9, N = 22;
/* ---------- When ---------- */
const DUST = 1.65, LEAP = 2.3, PILE = 2.85, SNEEZE = 3.24, BACK = 3.85, GROW = 4.75, WHIRL = 5.1, HOME_AT = 8.45, POLISH = 8.9, DONE = 11, STILL = END - 1.9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [DUST + .3, 330, 440, 380], [PILE, 300, 445, 376], [BACK, 340, 440, 378], [5.7, 300, 440, 386], [6.4, 300, 470, 386], [7.1, 410, 470, 386], [7.8, 430, 440, 386], [HOME_AT, 372, 445, 386], [9.5, 430, 440, 386], [10.05, 380, 470, 386], [10.5, 310, 445, 386], [DONE, 372, 445, 386], [STILL, 367, 451, 386]], .45)
  : soften([[.95, 367, 330, 640], [DUST + .3, 367, 350, 640], [PILE, 358, 385, 630], [BACK, 362, 350, 630], [GROW, 367, 318, 650], [WHIRL + .05, 367, 285, 664], [5.55, 367, 280, 664], [5.95, 367, 392, 664], [6.3, 367, 585, 664], [6.65, 367, 682, 664], [7.02, 367, 660, 664], [7.38, 367, 470, 664], [7.72, 367, 290, 664], [8.05, 367, 262, 664], [HOME_AT, 367, 320, 660], [POLISH + .2, 367, 270, 664], [9.45, 367, 330, 664], [9.72, 367, 530, 664], [9.98, 367, 672, 664], [10.22, 367, 610, 664], [10.48, 367, 400, 664], [10.74, 367, 262, 664], [DONE, 367, 322, 660], [STILL, 367, 345, 658]], .3));

/* ---------- The whirl: once round the room. Its tail draws over the mess wherever it has been ---------- */
const round = path(soften([[GROW - .4, 392, 385], [GROW + .06, 392, 378], [WHIRL + .05, 384, 296], [5.55, 236, 305], [5.95, 142, 420], [6.3, 180, 625], [6.65, 318, 728], [7.02, 492, 690], [7.38, 596, 500], [7.72, 560, 322], [8.05, 452, 288], [8.35, 396, 318], [HOME_AT, 390, 385], [END, 390, 385]], .13));

/** And once more, quicker and the other way round: now it polishes. */
const again = path(soften([[POLISH - .1, 390, 385], [POLISH + .02, 390, 388], [POLISH + .24, 430, 292], [9.4, 580, 320], [9.68, 606, 520], [9.95, 462, 700], [10.18, 292, 716], [10.42, 158, 560], [10.64, 172, 360], [10.8, 300, 282], [10.9, 372, 312], [DONE, 390, 385], [END, 390, 385]], .1)), spot = (t: number) => (t < POLISH - .05 ? round(t) : again(t));
/** When the tail comes by there. */
const passes = (x: number, y: number) => { let best = 1e9, at = DONE; for (let t = POLISH + .12; t < DONE; t += .02) { const [a, b] = again(t), d = Math.hypot(a - x, (b - y) * .9); if (d < best) { best = d; at = t; } } return at; };
/* ---------- Who, in places of their own cards ---------- */
const C: Cell = { part: [0, 0, 785, 780], at: [229.2, 168.1], s: 2.6 }, M: Cell = { part: [800, 0, 781, 606], at: [236.2, 229.2], s: 2.6 }, R: Cell = { part: [0, 800, 718, 579], at: [33.1, 769.2], s: 2.6 }, K: Cell = { part: [800, 640, 856, 424], at: [206.9, 709.6], s: 2.6 }, SHEET: [number, number] = [1720, 1400];
/** The tulips and the brushes stand in front of it, and the table before who is under it, as long as `seat` and `under` say so. */
const HIDE = "uniform sampler2D M; uniform float seat, under; uniform vec4 mess_;", LOOK = "vec2 m_=(w-30.)/vec2(674.,842.); float k_=texture(M,m_).g; c.a*=(1.-seat*smoothstep(.72,.9,k_))*(1.-under*smoothstep(.25,.4,k_)); if(mess_.w>.5) c.a*=smoothstep(-1.4,1.4,length((w-mess_.xy)*vec2(1.,.9))-mess_.z+(ns(w*1.15)-.5)*20.+(ns(w*.42+7.)-.5)*13.+(fb(w*.035)-.5)*42.);";
const CIN = posesOf([rigOf(C, [
  [[398, 352, 60], [390, 385, 62], [386, 418, 50]], // body
  [[385, 335, 60], [385, 292, 92], [385, 235, 80]], // head
  [[322, 270, 40], [298, 228, 48], [276, 192, 40]], [[442, 270, 40], [468, 222, 48], [482, 185, 40]], // ears
  [[318, 362, 26], [280, 366, 30], [240, 402, 26]], [[462, 345, 24], [502, 354, 24], [524, 388, 18]], // the long tail to both sides
  [[336, 418, 36], [326, 440, 30], [362, 460, 22]], // and its lower end
  [[410, 428, 20], [412, 440, 18], [410, 453, 14]]])], [[1, 1], [0, 1.2], [1, 1.1, 1], [1, 1.1, 1], [0, 1.1], [0, 1.1], [2, 1.05], [2, 1]], SHEET, LOOK, HIDE);
const MIN = posesOf([rigOf(M, [
  [[382, 392, 48], [376, 415, 50], [366, 442, 36]], // body
  [[368, 372, 46], [356, 336, 78], [354, 300, 60]], // head
  [[300, 330, 30], [275, 314, 34], [250, 285, 30]], [[408, 312, 40], [432, 284, 42], [444, 250, 36]], // ears
  [[332, 300, 20], [330, 276, 22], [356, 254, 18]], // tuft
  [[428, 412, 24], [492, 394, 30], [522, 338, 26]], // tail
  [[348, 400, 15], [330, 403, 14], [318, 403, 12]]])], [[1, 1], [0, 1.2], [1, 1.1, 1], [1, 1.1, 1], [2, 1, 1], [1, 1.1], [0, 1]], SHEET, LOOK, HIDE);
const MAR = posesOf([rigOf(R, [
  [[165, 960, 110], [165, 900, 110], [165, 850, 100]], // body and head
  [[125, 845, 30], [100, 818, 42], [82, 792, 36]], [[225, 845, 40], [255, 828, 46], [275, 805, 34]]])], [[1, 1], [2, 1.05], [2, 1.05]], SHEET, LOOK, HIDE);
const SKI = posesOf([rigOf(K, [
  [[400, 835, 50], [430, 810, 70], [445, 760, 80]], // body and head
  [[345, 822, 12], [300, 795, 34], [255, 765, 34], [232, 745, 24]], // tail
  [[375, 770, 34], [348, 742, 34], [328, 722, 24]]])], [[1, 1], [0, 1.2], [2, 1.05]], SHEET, LOOK, HIDE);

const LANDS = landOf(CARD, 30, `uniform sampler2D O; uniform vec4 V[${N}], mess_, sway_;
vec3 other(vec2 q){ return texture(O,inLand(q)).rgb; }
/* How far it is to the edge of what has been drawn over: less than nothing is inside. A crayon leaves the grain of the paper white. */
float drawn(vec2 p){ float d=999.; for(int i=0;i<${N - 1};i++){ vec2 a=V[i].xy, b=V[i+1].xy-a; float f=clamp(dot(p-a,b)/max(dot(b,b),1e-3),0.,1.); d=min(d,length(p-a-b*f)-mix(V[i].z,V[i+1].z,f)); } return d; }`, `
  vec2 q=p, v=p-vec2(628.,650.); q-=smoothstep(545.,575.,p.x)*smoothstep(455.,480.,p.y)*smoothstep(690.,610.,p.y)*sway_.x*vec2(-v.y,v.x);
  /* The curtains and the little flags move in the air. */
  float cloth=smoothstep(40.,120.,p.y)*smoothstep(480.,300.,p.y)*(smoothstep(40.,70.,p.x)*smoothstep(150.,130.,p.x)+smoothstep(300.,320.,p.x)*smoothstep(430.,400.,p.x)); q.x+=cloth*env*2.6*sin(p.y*.022-T*1.7+p.x*.01);
  float grain=(ns(p*1.15)-.5)*20.+(ns(p*.42+7.)-.5)*13.+(fb(p*.035)-.5)*42., m=length((p-mess_.xy)*vec2(1.,.9))-mess_.z+grain, d=drawn(p)+grain; vec3 c;
  if(mess_.w<.5) c=land(q); else { float untidy=smoothstep(1.4,-1.4,m)*smoothstep(-1.4,1.4,d); c=mix(textureLod(L,inLand(q),0.).rgb,textureLod(O,inLand(q),0.).rgb,untidy);
    /* The rim of the stroke: the pale and the yellow line that everything on these two cards has round it. */
    float rim=smoothstep(-26.,-3.,d)*smoothstep(1.4,-1.4,d)*step(d+m,900.)*step(m,0.); c=mix(c,mix(vec3(1.,.98,.93),vec3(1.,.90,.28),step(-9.,d)),rim*step(.38,ns(p*1.3+3.))*.92*sway_.w); }
  return c;`, "vec3(.16,.09,.13)");
/** Paper and wood turn over in the air; dust and sparkles never do. */
const FLAT = piecesOf(256, 4, [1024, 1024], "a=smoothstep(1.,.2,r)*.5;"), PIECES: typeof FLAT = [FLAT[0], FLAT[1].replace("max(abs(k.y),.14)", "(i>6.5&&i<8.5)||i>10.5?1.:max(abs(k.y),.14)").replace("(k.y<0.?-1.:1.)", "(k.y<0.&&i<6.5?-1.:1.)").replace("(k.y<0.?.88:1.)", "(k.y<0.&&i<6.5?.88:1.)")];

/** The sparkles that are painted on the card: where, how large, and which of the four. */
const SHINE: number[][] = [[170, 266, 50, 11], [376, 163, 34, 13], [447, 122, 40, 12], [647, 204, 50, 12], [535, 300, 46, 12], [123, 405, 41, 13], [166, 508, 40, 13], [324, 510, 36, 11], [395, 562, 40, 11], [592, 443, 46, 12], [90, 650, 46, 12], [326, 640, 48, 11], [537, 690, 28, 13], [57, 177, 21, 14], [133, 72, 20, 14], [336, 70, 24, 14], [655, 45, 24, 14], [685, 250, 22, 14], [649, 395, 25, 14], [64, 405, 20, 14], [58, 720, 20, 14], [178, 672, 19, 14], [490, 682, 19, 14], [203, 793, 21, 14], [580, 815, 22, 14]];

const LIT = SHINE.map(([x, y]) => passes(x, y));
/** Minccino: `x`, `y` from where it stands on its own card, and how far the leap is. */
const small = (t: number) => { const hop = (a: number, b: number, x0: number, x1: number, y0: number, y1: number, high: number) => { const p = clamp((t - a) / (b - a)), q = 4 * p * (1 - p); return [mix(x0, x1, p), mix(y0, y1, p) - high * q, p]; }; return t < SNEEZE ? hop(LEAP, PILE, 0, -178, 0, 34, 92) : hop(SNEEZE, BACK, -178, 0, 34, 0, 120); };

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, busy = t > DUST - .12 && t < HOME_AT + .9;
  // Where the tail has been so far, and how wide it is by now.
  const V: number[] = []; for (let i = 0; i < N; i++) { const s = mix(GROW + .02, Math.max(GROW + .03, Math.min(t - .03, HOME_AT)), i / (N - 1)), [x, y] = round(s), old = t - s; V.push(x, y, t < GROW ? -200 : 118 * ease(old, 0, .16) + 215 * ease(old, .25, 1.35) - 30, 0); }
  const mess_ = [385, 370, Math.max(0, t - DUST + .1) * 900 + 40, busy ? 1 : 0]; gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "V[0]": V, mess_, sway_: [.06 * bump(t, 7.3, 7.5, 7.52, 8.4) * Math.cos((t - 7.5) * 9) + .05 * bump(t, HOME_AT, HOME_AT + .1, HOME_AT + .12, HOME_AT + .8) * Math.cos((t - HOME_AT) * 10) + .012 * env * Math.sin(t * 1.6), 0, 0, 1 - ease(t, HOME_AT - .2, HOME_AT + .4)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  const more = { M: 1, T: t, face: 1, alpha: gone, under: 0, seat: 0, mess_: [0, 0, 0, 0] };
  k.clear();

  /* Skitty and Marill: painted there at the start; and called by the wool and the ball at the end */
  const before = t < DUST + .8, cheer = bump(t, HOME_AT - .05, HOME_AT + .1, HOME_AT + .14, HOME_AT + .5) + bump(t, DONE - .02, DONE + .12, DONE + .16, DONE + .5) + .7 * bump(t, DONE + .48, DONE + .6, DONE + .64, DONE + .95) + .8 * bump(t, 9.8, 9.95, 10, 10.35);
  const comes = (a: number, b: number, far: number, high: number) => { if (before) return 0; const p = clamp((t - a) / (b - a)); return far * (1 - ease(p, 0, .62)) - high * Math.sin(clamp((p - .3) / .7) * Math.PI) * (p > .3 ? 1 : 0); };
  if (before || t > 6.5) { const y = comes(6.5, 7.15, 210, 26) - 11 * cheer; SKI.draw(k, programs.ski, 0, 0, 0, { pose: [430, 810 + y, 1 / K.s, .05 * bump(t, 6.8, 7, 7.05, 7.4)], ...more, seat: 1, under: 1, mess_: before ? mess_ : more.mess_ }, (l, j) => env * [.012, .07, .05][l] * Math.sin(t * [1.6, 3, 2][l] - j * .8) + (l === 1 ? -.2 * bump(t, 6.6, 6.95, 7, 7.6) : 0)); }
  if (before || t > 6.2) { const y = comes(6.2, 6.85, 290, 40) - 14 * cheer - 12 * bump(t, 7.12, 7.22, 7.24, 7.5); MAR.draw(k, programs.mar, 0, 0, 0, { pose: [165, 900 + y, 1 / R.s, .03 * env * Math.sin(t * 1.3) - .05 * bump(t, 6.5, 6.8, 6.9, 7.3)], ...more, mess_: before ? mess_ : more.mess_ }, (l, j) => env * [.01, -.05, .05][l] * Math.sin(t * 2.2 - j) + [0, -.16, .16][l] * (bump(t, 6.35, 6.6, 6.65, 7) + .6 * cheer)); }

  /* Minccino */
  if (t > DUST - .02 && t < GROW + .02) {
    const [x, y, p] = small(t), air = t < LEAP ? 0 : 4 * p * (1 - p), v = (t < SNEEZE ? 1 : -1) * Math.cos(p * Math.PI) * (t > LEAP && t < BACK && !(t > PILE && t < SNEEZE) ? 1 : 0), up = bump(t, PILE + .06, SNEEZE - .08, SNEEZE - .06, SNEEZE + .01), out = bump(t, SNEEZE - .04, SNEEZE + .03, SNEEZE + .1, SNEEZE + .5), low = bump(t, LEAP - .26, LEAP - .06, LEAP - .04, LEAP + .08) + bump(t, PILE - .01, PILE + .07, PILE + .08, PILE + .24) + bump(t, BACK - .01, BACK + .08, BACK + .1, BACK + .34), brave = bump(t, BACK + .2, GROW - .3, GROW, GROW + .1);
    const how: Sway = (l, j) => [0, -.13 * v - .26 * up + .34 * out + .10 * low - .07 * brave, .2 * v + .28 * up - .3 * out + .10 * low + .05 * Math.sin(t * 3), -.2 * v - .2 * up + .3 * out - .1 * low + .05 * Math.sin(t * 2.6), .2 * v - .3 * out, (-.42 * v - .3 * brave + .3 * low + .13 * Math.sin(t * 5.2 - j)) * (j > 1 ? 1.2 : 1), -.5 * air - .5 * brave][l] * (l === 1 && j > 1 ? .4 : 1);
    MIN.draw(k, programs.min, 0, 0, 0, { pose: [376 + x, 415 + y + 7 * low - 8 * up, 1 / M.s, (t < SNEEZE ? -.16 : .13) * v], ...more }, how);
  }
  /* What lies about flies along behind the tail, into its place */
  const things = (list: number[][]) => list.forEach(([kind, x0, y0, r0, x1, y1, size, a, b, lag, shrink], i) => {
    if (t < a || t > b + .12) return; const go = ease(t, a, a + .4), in_ = ease(t, b - .42, b), [px, py] = lag ? round(t - lag) : [mix(x0, x1, ease(t, a, b)), mix(y0, y1, ease(t, a, b)) - 190 * Math.sin(ease(t, a, b) * Math.PI)], spin = t * 3 + i * 2.1, x = mix(mix(x0, px + (lag ? 46 * Math.cos(spin) : 0), go), x1, in_), y = mix(mix(y0, py + (lag ? 46 * Math.sin(spin) : 0), go), y1, in_);
    piece(k, x, y, size * mix(1, shrink, in_) * (1 + .12 * bump(t, a, a + .3, b - .4, b)), r0 * (1 - in_) + (1 - in_) * go * (lag ? 5 : 7) * (t - a) * (i % 2 ? -1 : 1) * .6, 0, kind, (t < b ? 1 : 1 - (t - b) / .12) * gone);
  });
  if (t > 5 && t < 9) { things([[9, 268, 640, -2.2, 500.8, 462.3, 99, 6.22, 7.5, .3, 1], [2, 241, 923, 0, 497, 440, 67, 6.4, 7.46, .42, .6], [0, 331, 852, 0, 60, 452, 97, 6.55, 8.1, .52, .5], [4, 449, 745, 0, 170, 266, 76, 6.78, 8.45, .5, .1], [5, 107, 918, 0, 647, 204, 81, 6.3, 8.15, .66, .1], [3, 513, 600, 0, 447, 122, 47, 7.02, 8.25, .36, .1]]); }
  if (t > 6 && t < 8) things([[1, 417, 871, 0, 150, 905, 35, 6.72, 7.2, 0, .9], [6, 436, 929, 0, 105, 912, 40, 6.86, 7.34, 0, .6]]);
  // Behind the tail there is a trail of light, and that is made of the card's own sparkles.
  for (const [from, to, n] of [[GROW + .05, HOME_AT, 90], [POLISH + .05, DONE, 110]]) if (t > from && t < to + 1.6) for (let i = 0; i < n; i++) { const born = mix(from, to, i / n), age = t - born, life = .7 + .7 * rnd(i); if (age < 0 || age > life) continue; const [x, y] = spot(born), o = 105 * Math.sqrt(rnd(i + 2)), a = rnd(i + 3) * 6.28; piece(k, x + Math.cos(a) * o, y + 20 + Math.sin(a) * o + 26 * age, (rnd(i + 4) < .3 ? 24 : 12 + 8 * rnd(i + 5)) * bump(age, 0, .16, .3, life), 0, 0, rnd(i + 4) < .3 ? 11 + (i % 3) : 14, gone); }
  // The frame on the wall hangs straight again, after a swing or two.
  if (t > 7.42 && t < HOME_AT + 1.2) { const s = Math.max(0, t - 7.5); piece(k, 579.8, 108.4, 67.2, .42 * Math.exp(-s * 2.6) * Math.cos(s * 8), 0, 10, ease(t, 7.42, 7.55) * (1 - ease(t, HOME_AT + .9, HOME_AT + 1.2)) * gone); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ready();

  /* Cinccino: there at the start, and from the moment it has grown up */
  if (t < DUST + .02 || t > GROW - .02) {
    const first = t < DUST + .02, [x, y] = first ? [390, 385] : spot(t), [ax, ay] = first ? [390, 385] : spot(t - .07), [bx, by] = first ? [390, 385] : spot(t + .05), vx = (bx - ax) / .12, vy = (by - ay) / .12, down = first ? 0 : bump(t, HOME_AT - .02, HOME_AT + .09, HOME_AT + .11, HOME_AT + .5) + .8 * bump(t, POLISH - .22, POLISH - .05, POLISH - .03, POLISH + .1) + bump(t, DONE - .02, DONE + .09, DONE + .11, DONE + .5), near = first ? 0 : ease(y, 430, 700) * .16 * (t > POLISH ? 1 : 1 - ease(t, 7.6, 8)), wink = first ? .7 * bump(t, .98, 1.25, 1.3, DUST) : 0, seat = first ? 1 : ease(t, HOME_AT - .02, HOME_AT + .06) * (1 - ease(t, POLISH, POLISH + .08)) + ease(t, DONE - .02, DONE + .06);
    const back = clamp(vx / 700, -1, 1), rise = clamp(vy / 700, -1, 1), flap = env * Math.sin(t * 2.1);
    const how: Sway = (l, j) => [0, .09 * back + .1 * down - .06 * wink, .24 * rise + .10 * back + .16 * down + .04 * flap, -.24 * rise + .10 * back - .16 * down - .04 * flap, (.75 * rise + .30 * back + .10 * flap + .22 * down) * (j > 1 ? 1.1 : .8), (-.75 * rise + .30 * back - .11 * flap - .22 * down) * (j > 1 ? 1.1 : .8), .4 * back + .3 * rise + .05 * flap, .25 * back][l] * (l === 1 && j > 1 ? .4 : 1);
    CIN.draw(k, programs.cin, 0, 0, 0, { pose: [x, y + 6 * down - 9 * wink, (1 + near) * (first ? 1 : 1 - .34 * Math.exp(-(t - GROW) * 9) * Math.cos((t - GROW) * 13)) / C.s, clamp(vx / 2100, -.34, .34)], ...more, seat }, how);
  }
  // Dust: the cloud that takes it all back, what flies up from the books, and the sneeze.
  change(k, t, DUST, () => [385, 345], 165, 62, 54, [7, 8, 7], 31, false, gone); change(k, t, DUST, () => [385, 345], 165, 62, 54, [7, 8, 7], 31, true, gone);
  for (let i = 0; i < 26; i++) { const life = 1.2 + .9 * rnd(i + 60), age = t - DUST + .05 - .2 * rnd(i + 61); if (age < 0 || age > life || t > GROW) continue; piece(k, 40 + 660 * rnd(i + 62) + 30 * age, 120 + 640 * rnd(i + 63) - 34 * age, (22 + 32 * rnd(i + 64)) * ease(age, 0, .25), age * (rnd(i) - .5) + i, 0, 7 + (i % 2), .85 * (1 - ease(age, life * .45, life))); }
  kick(k, t, PILE - .02, 188, 500, 90, 40, 34, [7, 8], 210, true); kick(k, t, PILE - .02, 188, 500, 90, 40, 34, [7, 8], 210, false);
  { const age = t - SNEEZE; if (age > 0 && age < 1.5) for (let i = 0; i < 40; i++) { const life = .6 + .8 * rnd(i + 90), a = Math.PI + (rnd(i + 91) - .5) * 1.15, v = 260 + 700 * rnd(i + 92), d = (1 - Math.exp(-age * 3.6)) / 3.6; if (age > life) continue; piece(k, 172 + Math.cos(a) * v * d, 396 + Math.sin(a) * v * d + 40 * age * age, (14 + 26 * rnd(i + 93)) * ease(age, 0, .1), i + age, 0, 7 + (i % 2), 1 - ease(age, life * .5, life)); } }
  kick(k, t, BACK - .02, 365, 455, 60, 26, 14, [7, 8], 260, true);
  // It grows up in the light of the card's own sparkles.
  change(k, t, GROW, () => [385, 372], 150, 36, 84, [11, 14, 12, 14, 13], 71, false, gone); change(k, t, GROW, () => [385, 372], 150, 36, 84, [11, 14, 12, 14, 13], 71, true, gone);
  // And when it stands, every sparkle that is painted there comes out, one after the other.
  SHINE.forEach(([x, y, s, kind], i) => { const at = LIT[i], first = t < 4, q = first ? 1 - ease(t, 1.1 + .015 * i, 1.4 + .015 * i) : clamp((t - at) / .5), pop = first ? q : 1 - Math.exp(-5.5 * q) * Math.cos(q * 8) * (1 - q); if (q > 0 && (first ? t < 2 : t > at)) piece(k, x, y, s * pop * (1 + .13 * env * Math.sin(t * 3.1 + i * 1.9) + .55 * bump(t, DONE + .04 + .012 * i, DONE + .2 + .012 * i, DONE + .26 + .012 * i, DONE + .8 + .012 * i)), 0, 0, kind, gone); });
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ready();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const soft_ = (at: number, long: number, how: number, from = 0, to = 0) => wind(at, long, { kind: "bandpass", tone: [[0, 700], [.35, 1500], [1, 600]], loud: [[.25, .3 * how], [.6, .13 * how]], q: .6, pan: [from, to] });
  const brush = (at: number, long: number, how: number, from: number, to: number) => { wind(at, long, { kind: "highpass", tone: [[0, 3000], [.4, 4600], [1, 3300]], loud: [[.2, .16 * how], [.6, .08 * how]], pan: [from, to] }); soft_(at, long, how, from, to); };
  soft_(DUST - .35, 1.4, 1.2); thud(DUST, 120, 60, .22, .25); say(572, DUST + .4, .6, 1.02);
  soft_(LEAP, .5, .7, .1, -.4); thud(PILE, 120, 66, .2, .3); soft_(PILE, .9, 1, -.4, -.3);
  wind(SNEEZE - .4, .42, { kind: "bandpass", tone: [[0, 900], [1, 1700]], loud: [[.8, .12]], q: .8, pan: [-.3, -.3] }); wind(SNEEZE - .02, .4, { kind: "highpass", tone: [[0, 1700], [1, 1200]], loud: [[.06, .5], [.3, .16]], pan: [-.4, -.5] }); thud(BACK, 140, 74, .16, .24);
  say(573, GROW + .02, .8, 1); soft_(GROW - .3, 1, .9);
  brush(WHIRL, 1.1, 1.1, .1, -.6); brush(5.95, 1.2, 1.25, -.6, .2); brush(6.9, 1.2, 1.2, .3, .6); brush(7.7, .95, 1, .5, 0);
  say(183, 6.6, .4, 1.04); thud(7.2, 170, 110, .1, .14); thud(7.48, 190, 120, .1, .2); thud(7.56, 150, 100, .08, .12);
  thud(HOME_AT, 130, 66, .2, .32); say(300, HOME_AT + .1, .3, 1.05);
  brush(POLISH, .9, 1.2, 0, .6); brush(9.5, .9, 1.3, .6, -.1); brush(10.05, .9, 1.3, -.2, -.6); thud(DONE, 130, 66, .22, .36); say(573, DONE + .12, .6, 1.12); say(183, DONE + .5, .3, 1.06); wind(DONE, 1.3, { kind: "highpass", tone: [[0, 4200], [.4, 6000], [1, 4600]], loud: [[.15, .1], [.6, .05]], pan: [-.3, .3] });
}

/** Those who come first have cards of their own, so here they are quicker. */
export const cinccino: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [572, 573, 183, 300], net: [56, 64], programs: { home: REST, land: LANDS, cin: CIN.shader, min: MIN.shader, mar: MAR.shader, ski: SKI.shader, bits: PIECES }, paint, score }, 1.9, 6.1, 1.25);
