// Cinccino ex, Chaos Rising 119. A bed made for jumping: that is all there is to it.
// It comes down out of the leap of the card, and the bed throws it up again - and with it, every cushion that lies there. Each time it goes higher, the heart, the star, the flower and the ring hop along like a band. Then it presses itself down, as deep as the bed gives, and lets go: up it flies with all four tails whirling and everything on the bed after it; and there, at the top, for a breath nothing weighs anything, and this is the picture on the card.
// It, its tails, the cushions and the white puffs are the card's own; the bed under them was filled in.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2;
/* ---------- When it touches the bed, and how high it was before that ---------- */
const FALL = .95, HITS = [1.62, 2.86, 4.34], DEEP = 5.3, LEAP = 5.62, TOP = 7.0, STILL = END - 1.95;
/** How long it stays down each time. */
const DOWN = [.2, .22, LEAP - HITS[2]], LOW = 176, UP = [28, -62];
/** How far below its painted place it is. */
const deep = (t: number) => {
  if (t <= FALL) return 0;
  if (t < HITS[0]) return LOW * clamp((t - FALL) / (HITS[0] - FALL)) ** 2;
  for (let i = 0; i < 2; i++) { const off = HITS[i] + DOWN[i], to = HITS[i + 1]; if (t < off) return LOW + 26 * (1 + .3 * i) * Math.sin(Math.PI * (t - HITS[i]) / DOWN[i]); if (t < to) { const p = (t - off) / (to - off); return LOW + (UP[i] - LOW) * 4 * p * (1 - p); } }
  if (t < LEAP) { const s = t - HITS[2]; return LOW + 34 * Math.sin(Math.min(1, s / .26) * Math.PI) * (s < .26 ? 1 : 0) - 9 * bump(t, HITS[2] + .26, HITS[2] + .42, HITS[2] + .5, HITS[2] + .66) + 62 * ease(t, HITS[2] + .55, DEEP) * (1 - ease(t, DEEP + .1, LEAP)); }
  const s = t - LEAP; if (t < TOP) return mix(LOW, -58, 1 - (1 - s / (TOP - LEAP)) ** 2.6);
  return -58 * (1 - ease(t, TOP, STILL));
};
/** How far the bed gives under it. */
const dent = (t: number) => { let d = 0; HITS.forEach((h, i) => { const s = t - h; if (s > 0) d += (s < DOWN[i] && i < 2 ? [34, 48][i] * Math.sin(Math.PI * s / DOWN[i] * .8) : i < 2 ? 22 * Math.exp(-(s - DOWN[i]) * 5) * Math.cos((s - DOWN[i]) * 17) : s < .3 ? 44 * Math.sin(Math.PI * s / .3 * .8) : 20 * Math.exp(-(s - .3) * 6)); }); d += 86 * ease(t, HITS[2] + .5, DEEP) * (1 - ease(t, DEEP + .1, LEAP + .06)); const s = t - LEAP - .06; return s > 0 ? d - 52 * Math.exp(-s * 3) * Math.sin(s * 14) : d; };
/** The bed throws up what lies on it: when, and how strongly. */
const KICKS = [[HITS[0] + .06, .7], [HITS[1] + .06, 1.05], [HITS[2] + .06, 1.3]] as const;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [HITS[0], 362, 520, 386], [2.2, 365, 470, 386], [HITS[1], 360, 520, 386], [3.6, 365, 430, 386], [DEEP, 352, 560, 340], [LEAP + .1, 356, 540, 360], [TOP - .4, 367, 420, 386], [STILL, 367, 451, 386]], .22)
  : soften([[.95, 367, 370, 640], [HITS[0] + .1, 364, 475, 656], [2.2, 364, 415, 658], [HITS[1] + .1, 364, 480, 658], [3.6, 364, 372, 658], [HITS[2] + .1, 364, 480, 658], [DEEP, 360, 525, 610], [LEAP + .1, 362, 480, 640], [TOP - .55, 366, 318, 658], [TOP + .6, 367, 326, 658], [STILL, 367, 370, 645]], .2));

/* ---------- The room ---------- */
const LANDS = landOf(CARD, 30, `uniform vec4 now_; uniform vec4 far_;
float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.2,length((p-c)/r)); }`, `
  vec2 q=p;
  /* The bed gives under it, and what it was given runs out as a wave. */
  float bed=smoothstep(545.,640.,p.y)*smoothstep(1000.,760.,p.y), x=p.x-350.; q.y-=bed*now_.x*exp(-x*x/26000.);
  q.y-=smoothstep(520.,650.,p.y)*(far_.y*sin(abs(x)*.022-far_.x*9.)*exp(-pow((abs(x)-far_.x*430.)/130.,2.)));
  /* The cushions behind hop where they lie. */
  q.y+=now_.y*24.*round_(p,vec2(150.,500.),vec2(120.,90.)); q.y+=now_.z*20.*round_(p,vec2(470.,470.),vec2(130.,70.)); q.y+=now_.y*17.*round_(p,vec2(640.,520.),vec2(110.,110.)); q.y+=now_.z*20.*round_(p,vec2(640.,745.),vec2(120.,130.)); q.y+=now_.y*14.*round_(p,vec2(90.,840.),vec2(150.,70.));
  /* Curtains and bows swing. */
  float hang=smoothstep(150.,400.,p.y)*smoothstep(520.,420.,p.y), side=smoothstep(60.,180.,abs(p.x-367.)); q.x+=hang*side*now_.w*sign(p.x-367.)*9.*(1.+.4*sin(p.y*.02)); q.x+=env*hang*side*2.4*sin(T*1.1+p.y*.012);
  q.y+=now_.w*7.*(round_(p,vec2(208.,110.),vec2(60.,75.))+round_(p,vec2(364.,110.),vec2(70.,70.))+round_(p,vec2(528.,110.),vec2(60.,75.)));
  vec3 c=land(q); float under=bed*max(now_.x,0.)*exp(-x*x/15000.)*.0042; c*=1.-under*vec3(.62,.50,.34);
  return c;`, "vec3(.55,.36,.30)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2220, 1300], C: Cell = { part: [0, 0, 1251, 1289], at: [151.2, 140], s: 2.6 };
const CIN = posesOf([rigOf(C, [
  [[336, 425, 62], [345, 365, 62], [362, 310, 60]], // body
  [[372, 308, 66], [395, 255, 84]], // head
  [[338, 236, 34], [330, 196, 36], [340, 156, 28]], // ears
  [[440, 272, 40], [485, 262, 42], [535, 245, 30]],
  [[445, 385, 60], [540, 390, 70], [560, 290, 70], [480, 225, 50], [400, 190, 40]], // the great tail over its shoulder
  [[420, 430, 48], [480, 480, 44], [560, 520, 30], [612, 495, 22], [626, 440, 16]], // the one to the right
  [[372, 432, 44], [390, 505, 48], [330, 550, 40], [262, 572, 36], [262, 612, 24], [318, 628, 14]], // the one below
  [[262, 350, 34], [195, 352, 34], [162, 400, 26], [190, 465, 18], [250, 476, 12]], // the one behind the heart
  [[290, 372, 22], [258, 368, 24]], [[330, 405, 26], [336, 432, 28]], // feet
  [[300, 325, 20], [276, 288, 20]], [[385, 358, 26], [420, 342, 22]]])], // paws
  [[1, 1], [2, 1.2], [1, 1.25, 1], [1, 1.25, 1], [1, .8], [1, .9], [1, .95], [1, .9], [1, 1.2], [1, 1.2], [2, 1.25], [2, 1.2]], SHEET);
CIN.shader[0] = CIN.shader[0].replace("uniform float face;", "uniform float face; uniform vec2 squash;").replace("vec2 p=limb(b)*pose.z;", "vec2 p=limb(b)*pose.z*squash;");
const CUSHIONS: Figure[] = [
  { sheet: [1270, 0, 479, 491], part: [131.3, 330.9, 184.2, 188.8], foot: [223, 425] },
  { sheet: [1270, 500, 428, 405], part: [96.9, 225.4, 164.6, 155.8], foot: [180, 303] },
  { sheet: [1760, 0, 443, 437], part: [330.1, 571.7, 170.4, 168.1], foot: [415, 656] },
  { sheet: [1760, 500, 443, 425], part: [453.1, 551.6, 170.4, 163.5], foot: [536, 632] }];
const CUSHION = figuresOf(SHEET, "");
/** Where each lies on the bed (from its painted place), how it lies there, how high it hops, when after the others. */
const LIE = [[-38, 178, -.35, 120, .05], [-62, 352, -.5, 170, .11], [14, 96, .22, 130, 0], [44, 92, .3, 150, .08]];
const cushion = (i: number, t: number) => {
  const [dx, dy, r, high, late] = LIE[i]; if (t < FALL) return [0, 0, 0, 0];
  let x = dx, y = dy, turn = r, flat = 0;
  const down = FALL + .02 + late * .5, land = down + .3 + dy / 720;
  if (t < land) { const p = clamp((t - down) / (land - down)); x = dx * p; y = dy * p * p; turn = r * p; }
  else {
    let since = land;
    for (const [at, how] of KICKS) { const off = Math.max(at + late * .6, 0), h = high * how, long = 2 * Math.sqrt(2 * h / 1500); if (off < land - .02) continue; if (t >= off) { const p = (t - off) / long; since = off + long; if (p < 1) { y = dy - 4 * h * p * (1 - p); x = dx + (i % 2 ? 1 : -1) * 16 * Math.sin(Math.PI * p); turn = r + (i % 2 ? .5 : -.5) * Math.sin(Math.PI * p) * how; since = 99; } } }
    if (t > since) { const s = t - since; flat = .16 * Math.exp(-s * 9) * Math.sin(s * 24); }
  }
  const s = t - LEAP - .05 - late; if (s > 0) { // and up with it
    const rise = 1 - (1 - clamp(s / (1.5 + late))) ** 2.8, over = [-46, -72, -60, -84][i] * Math.sin(Math.PI * clamp(s / (STILL - LEAP - .05 - late)) ** .72); x = mix(dx, 0, rise); y = mix(dy, 0, rise) + over; turn = mix(r, 0, rise) + [.42, -.5, .6, -.45][i] * Math.sin(Math.PI * clamp(s / (STILL - LEAP - .1 - late)) ** .6); flat = 0; }
  return [x, y, turn, flat];
};
const PIECES = piecesOf(160, 4, [640, 480]);
/** The puffs and dashes where they are painted, and which cell they are. */
const MARKS = [[236.7, 205, 25.4], [562, 177.3, 25.6], [520, 623.3, 29.4], [513.9, 193.3, 33.7], [267.9, 243.5, 24.7], [172.4, 700.8, 45.6], [230.9, 689.2, 37.9], [447, 503.5, 12.4], [199.6, 591, 11.1]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const wave = [...KICKS.map(([a, h]) => [a, h]), [LEAP, 1.7]].filter(([a]) => t > a).pop(), age = wave ? t - wave[0] : 9, hop = (late: number) => { let h = 0; for (const [a, how] of [...KICKS, [LEAP + .02, 1.9] as const]) { const s = (t - a - late) / (.42 + .12 * how); if (s > 0 && s < 1) h = Math.max(h, how * 4 * s * (1 - s)); } return h; };
  const swing = wave ? wave[1] * Math.exp(-age * 1.6) * Math.sin(age * 7) * (1 - ease(t, 8.6, STILL)) : 0;
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, now_: [dent(t), hop(.04), hop(.1), swing], far_: [age, wave ? 15 * wave[1] * Math.exp(-age * 2.4) : 0, 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const one = (i: number) => { const [x, y, r, f] = cushion(i, t); k.net(programs.cushion, { H: 5, M: 1, ink: 0, res, cam, T: t, who: i, ...CUSHIONS[i], pose: [x, y + f * 60, 1, r], stretch: [1 + f, 1 - f], move: [0, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0 }); };
  one(0);

  /* Cinccino. The tails come after everything it does. */
  const y = deep(t), v = (deep(t + .02) - deep(t - .02)) / .04 / 700, lag = (s: number) => (deep(t - s + .02) - deep(t - s - .02)) / .04 / 700;
  const slowly = (s: number) => { let a = 0; for (let i = 0; i < 6; i++) a += lag(s + i * .045); return a / 6; };
  let press = 0; HITS.forEach((h, i) => { const s = t - h; if (s > 0) press += (i < 2 ? .8 + .2 * i : 1.1) * (s < .24 ? Math.sin(Math.PI * s / .24) : 0); }); press += 1.35 * ease(t, HITS[2] + .5, DEEP) * (1 - ease(t, DEEP + .12, LEAP)); const long = clamp(-v * .9, 0, 1) * .5;
  const fly = bump(t, LEAP + .05, LEAP + .5, TOP + .4, STILL), air = env * Math.sin(t * 2.1), joy = fly * Math.sin((t - LEAP) * 5.2);
  const tail = (l: number, j: number) => { const w = slowly(.05 + .05 * j), big = l === 4 ? .22 : 1, way = [1, 1, -1, 1][l - 4]; return big * (way * (-.17 * clamp(w, -1.6, 1.6)) * (1 - ease(t, 8.7, STILL)) + env * .035 * Math.sin(t * 1.9 - j * .7 + l) + fly * [.13, .17, .20, .19][l - 4] * Math.sin((t - LEAP) * 4.3 - j * .75 + l * 1.3) - .05 * press * way); };
  const how: Sway = (l, j) => {
    if (l === 0) return j === 1 ? .012 * air : .014 * joy;
    if (l === 1) return .022 * air + .03 * joy;
    if (l === 2 || l === 3) return (l === 2 ? -1 : 1) * [0, .35, 1][j] * .13 * clamp(slowly(.05), -1, 1) * (1 - ease(t, 8.7, STILL)) + .025 * env * Math.sin(t * 2.6 - j);
    if (l < 8) return tail(l, j);
    if (l < 10) return (l === 8 ? 1 : -1) * (.22 * press - .3 * long) + .16 * fly * Math.sin((t - LEAP) * 6 + l * 2);
    return (l === 10 ? -1 : 1) * (.4 * clamp(-slowly(.02), -.8, 1) * (1 - ease(t, 8.7, STILL))) + .22 * fly * Math.sin((t - LEAP) * 5 + l);
  };
  const flat = clamp(.17 * press - .11 * long * 2, -.13, .26);
  CIN.draw(k, programs.cin, 0, 0, 0, { pose: [345 + 8 * Math.sin(t * 2.4) * env * ease(t, FALL, 2) * (1 - ease(t, 8, STILL)), 365 + y + 34 * flat, 1 / C.s, .16 * joy * .5 + (t > FALL && t < LEAP ? .07 * Math.sin((t - FALL) * 3.1) * ease(t, FALL, FALL + .5) : 0) * (1 - ease(t, HITS[2], DEEP))], face: 1, alpha: gone, T: t, squash: [1 + .75 * flat, 1 - flat] }, how);
  usual(); one(1); one(2); one(3);

  /* The white puffs and dashes: with every landing they burst out, and at last they are where they were painted */
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.clear();
  MARKS.forEach(([x, yy, s], i) => { const from = 7.1 + .13 * i, near = t < 2 ? 1 - ease(t, FALL, FALL + .25) : ease(t, from, from + .3) * (1 + .5 * bump(t, from, from + .14, from + .16, from + .4)); if (near > 0) piece(k, x, yy + (t < 2 ? -30 * ease(t, FALL, FALL + .3) : 0), s * near, 0, 0, i, gone * Math.min(1, near * 2)); });
  const burst = (at: number, n: number, how: number, seed: number) => { const a = t - at; if (a < 0 || a > 1.5) return; for (let i = 0; i < n; i++) { const life = .5 + .7 * rnd(i + seed); if (a > life) continue; const side = i % 2 ? 1 : -1, ang = (.12 + .95 * rnd(i + seed + 1)), d = (60 + 250 * how * (.4 + .6 * rnd(i + seed + 2))) * slow(a, 4), kind = i % 3 === 0 ? [3, 6][i % 2] : [0, 1, 2, 7, 8][i % 5], dash = kind === 3 || kind === 6, dir = side > 0 ? -ang : Math.PI + ang; piece(k, 345 + side * 70 + Math.cos(dir) * d, 618 + Math.sin(dir) * d * .9 + 60 * a * a, (kind > 6 ? 8 : dash ? 26 : 15) * (.7 + .6 * rnd(i + seed + 3)) * ease(a, 0, .08) * (1 - ease(a, life * .6, life)), dash ? dir + (kind === 6 ? 1.5 : .6) : rnd(i) * 6, 0, kind, gone); } };
  burst(HITS[0], 14, .7, 10); burst(HITS[1], 20, 1, 40); burst(HITS[2], 22, 1.15, 70); burst(LEAP + .04, 40, 1.8, 100);
  k.bits(programs.bits); k.clear(); usual(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: springs, cloth, and it. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  const boing = (at: number, how: number) => { thud(at, 120, 62, .22, .55 * how); wind(at, .35, { kind: "bandpass", tone: [[0, 900], [.4, 420], [1, 700]], loud: [[.1, .22 * how], [.5, .1 * how]], q: .8 }); for (let i = 0; i < 4; i++) thud(at + .10 + .085 * i, 190 + 22 * i, 205 + 26 * i, .09, .12 * how * (1 - i * .2)); };
  wind(FALL, .6, { kind: "bandpass", tone: [[0, 700], [1, 1100]], loud: [[.6, .1]], q: .7 }); boing(HITS[0], .7); boing(HITS[1], .95); boing(HITS[2], 1.1);
  [HITS[0], HITS[1]].forEach((h, i) => wind(h + DOWN[i], .8, { kind: "bandpass", tone: [[0, 500], [.6, 1300], [1, 1000]], loud: [[.3, .13], [.7, .07]], q: .7 }));
  LIE.forEach(([, , , high, late]) => KICKS.forEach(([a, how]) => thud(a + late * .6 + 2 * Math.sqrt(2 * high * how / 1500), 150, 90, .12, .16)));
  wind(HITS[2] + .5, .75, { deep: true, tone: [[0, 180], [1, 420]], loud: [[.7, .2]] }); thud(LEAP, 95, 170, .4, .8); wind(LEAP, 2, { kind: "bandpass", tone: [[0, 500], [.35, 1900], [1, 1200]], loud: [[.12, .34], [.5, .14]], q: .6 }); say(573, LEAP + .28, .9, 1.05);
  MARKS.forEach((_, i) => ring(7.1 + .13 * i, [880, 988, 1175, 1319, 1480, 1760][i % 6], .03, .7, (i % 3 - 1) * .4));
}

export const cinccinoEx: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .14 * bump(t, HITS[1], HITS[1] + .03, HITS[1] + .06, HITS[1] + .3) + .25 * bump(t, LEAP, LEAP + .04, LEAP + .1, LEAP + .45), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [573], net: [48, 48], programs: { home: REST, land: LANDS, cin: CIN.shader, cushion: CUSHION, bits: PIECES }, paint, score };
