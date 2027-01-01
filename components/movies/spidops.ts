// Spidops ex, Scarlet & Violet 243, and Tarountula, 199: one tall picture on two cards. Spidops hangs in the crown of a tree; from its branch one white thread goes down out of the card, and on the next card Tarountula hangs on it, in a sweat, because Scyther comes at it from above. The feet at the foot of this card are Scyther's.
// So everything hangs on a thread: it twitches, and Spidops feels it. We run down along it to Tarountula, that swings out of the way of the scythes, once, twice. Then, without a sound, somebody comes down behind Scyther. Five turns of the wire, one pull, and up it goes: and that is why its feet stick up into the painting.
// The tree, all three and the leaves are the paint of the two cards; the thread is drawn as it is painted there, white with a grey side.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.7, TALL = 1980;
/* ---------- When ---------- */
const TWITCH = 1.0, DOWN = 1.5, CUT1 = 2.92, CUT2 = 3.92, COME = 4.75, THERE = 5.75, WIND = 6.2, TAUT = 7.0, HAUL = 7.18, HOME_ = 8.3, SLIP = 8.62, CLIMB = 9.05, TOP = 9.95, DROP = 10.12, LOW = 10.42, STILL = END - 1.9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 357, 451, 386], [2.4, 330, 451, 386], [2.8, 270, 451, 386], [3.3, 400, 451, 386], [3.7, 400, 451, 386], [4.2, 290, 451, 386], [COME, 330, 451, 386], [THERE, 340, 451, 386], [HOME_, 357, 451, 386], [TOP, 357, 440, 386], [STILL, 357, 451, 386]], .32)
  : soften([[.95, 367, 398, 640], [2.4, 340, 395, 628], [CUT1, 340, 400, 640], [CUT2, 380, 400, 640], [COME, 367, 398, 640], [THERE, 357, 398, 640], [WIND, 357, 398, 636], [TAUT, 357, 400, 610], [HOME_, 367, 398, 640], [CLIMB + .1, 367, 392, 640], [TOP, 364, 284, 626], [DROP - .14, 364, 290, 628], [LOW - .1, 367, 440, 650], [LOW + .2, 367, 410, 648], [LOW + .5, 367, 394, 642], [STILL, 367, 398, 640]], .3));
const depth = path(soften([[.9, 0], [1.42, 0], [2.3, 862], [4.6, 862], [5.4, 722], [HAUL, 722], [8.06, 60], [HOME_, 0], [END, 0]], .22)), low = (t: number) => (t < 1.15 || t > 8.6 ? 0 : depth(t)[0]);
/** How far Spidops has let itself down. */
const line = path(soften([[COME - .1, 0], [THERE - .18, 498], [THERE + .1, 510], [TAUT + .02, 510], [TAUT + .12, 522], [HAUL, 520], [8.08, 26], [HOME_, -9], [HOME_ + .24, 3], [HOME_ + .5, 0], [CLIMB, 0], [CLIMB + .28, -34], [CLIMB + .36, -36], [CLIMB + .6, -88], [CLIMB + .68, -90], [TOP, -138], [DROP, -142], [LOW, 74], [LOW + .26, -26], [LOW + .52, 16], [LOW + .8, -5], [LOW + 1.05, 0], [END, 0]], .13));
/** Scyther: aside, down, and how it leans. What it dives at is where Tarountula was. */
const hunt = path(soften([[DOWN, 0, 0, 0], [2.3, 0, 0, 0], [2.62, 34, -34, -.12], [CUT1, -112, 176, .30], [3.12, -118, 200, .22], [3.5, 20, 30, .02], [3.66, -20, 24, .1], [CUT2, 118, 168, -.34], [4.12, 124, 190, -.24], [4.62, 4, 150, 0], [5.4, 0, 232, .03], [WIND, 0, 238, 0], [TAUT, 0, 238, 0], [TAUT + .1, 0, 250, 0], [HAUL + .04, 0, 248, 0], [8.14, 0, 30, 0], [HOME_ + .05, 0, -7, 0], [HOME_ + .32, 0, 3, 0], [HOME_ + .6, 0, 0, 0], [LOW - .02, 0, 0, 0], [LOW + .14, 0, 24, .04], [LOW + .36, 0, -9, -.03], [LOW + .62, 0, 5, .01], [LOW + .95, 0, 0, 0], [END, 0, 0, 0]], .1));
/** Tarountula on its thread: how far it has swung to the right of its painted place. */
const swing = path(soften([[1, 0], [1.4, .1], [1.9, -.06], [2.4, .03], [2.62, -.03], [CUT1 + .1, .76], [3.4, .82], [3.66, .7], [CUT2 + .1, -.04], [4.36, -.09], [4.9, .14], [5.5, -.02], [6.1, .08], [6.8, 0], [7.3, .06], [END, 0]], .13));

/* ---------- Who; in the places of the tall picture ---------- */
const D = 1018, U: Cell = { part: [0, 0, 1317, 1373], at: [59.2, 55.8], s: 2.2 }, Y: Cell = { part: [0, 1383, 1449, 1198], at: [42.3, 749.6], s: 2.2 }, B: Cell = { part: [1461, 0, 416, 383], at: [131.5, 230.4 + D], s: 2.6 }, SHEET: [number, number] = [1879, 2591];
type P = [number, number, number];
const LEGS: P[][] = [
  [[288, 316, 20], [244, 200, 18], [345, 66, 16]], [[438, 316, 20], [490, 206, 18], [374, 66, 16]],
  [[284, 390, 18], [104, 351, 12], [250, 291, 18]], [[446, 398, 18], [600, 366, 12], [438, 313, 18]],
  [[286, 426, 18], [64, 460, 15], [126, 628, 22]], [[440, 428, 18], [654, 520, 15], [480, 655, 22]]];
const SPI = posesOf([rigOf(U, [[[357, 205, 50], [357, 330, 74], [357, 430, 74]], ...LEGS, [[357, 456, 34], [357, 488, 56], [357, 516, 44]]])], [[1, 1], [1, 1.1], [1, 1.1], [1, 1.1], [1, 1.1], [1, 1.1], [1, 1.1], [2, 1.3]], SHEET, "");
const SCY = posesOf([rigOf(Y, [
  [[362, 880, 56], [362, 985, 44], [362, 1040, 50]], [[342, 1056, 44], [334, 1104, 54], [326, 1140, 30]],
  [[266, 1046, 28], [206, 1050, 20], [112, 1072, 34], [69, 1184, 20]], [[440, 1046, 34], [494, 1088, 14], [588, 1168, 36], [482, 1288, 16]],
  [[290, 930, 32], [300, 884, 16], [311, 790, 36]], [[442, 926, 32], [446, 888, 16], [488, 815, 36]],
  [[326, 962, 26], [200, 958, 40], [70, 938, 24]], [[398, 962, 26], [540, 962, 40], [690, 952, 24]]])], [[1, 1], [2, 1.3], [2, 1.1], [2, 1.1], [0, 1.2], [0, 1.2], [1, .9], [1, .9]], SHEET, "");
const BALL = posesOf([rigOf(B, [[[207, 268 + D, 80], [207, 304 + D, 90], [207, 350 + D, 80]]])], [[1, 1]], SHEET, "");

/** Where a point of a limb is just now. */
const at = (limb: P[], turn: (j: number) => number, pose: number[], pivot: [number, number]): [number, number] => {
  let x = limb[0][0], y = limb[0][1], off = 0; for (let i = 1; i < limb.length; i++) { off += turn(i); const ax = limb[i][0] - limb[i - 1][0], ay = limb[i][1] - limb[i - 1][1]; x += ax * Math.cos(off) - ay * Math.sin(off); y += ax * Math.sin(off) + ay * Math.cos(off); }
  const c = Math.cos(pose[2]), s = Math.sin(pose[2]); return [pose[0] + (x - pivot[0]) * c - (y - pivot[1]) * s, pose[1] + (x - pivot[0]) * s + (y - pivot[1]) * c];
};

/* ---------- The world: two cards under each other ---------- */
const LANDS = landOf(CARD, 30, `uniform sampler2D O; uniform float scroll, rush, rustle;
vec3 tree(vec2 q){ return texture(O,vec2(clamp((q.x-30.)/674.,.0015,.9985),clamp((q.y-30.)/${TALL.toFixed(1)},.0004,.9996))).rgb; }`, `
  vec2 w=vec2(p.x,p.y+scroll), q=w; float crown=smoothstep(800.,560.,w.y+w.x*.0)*smoothstep(650.,560.,w.x);
  /* The leaves stir: each patch of the crown for itself, a little. */
  vec3 c0=tree(q); float leaf=smoothstep(.02,.10,c0.g-c0.r)*smoothstep(-.02,.06,c0.g-c0.b);
  vec2 cell=floor(w/46.); float h=h1(cell+3.); q+=leaf*crown*vec2(sin(w.y*.045+T*2.1+h*2.),cos(w.x*.05-T*1.7+h*2.))*(1.1*env+rustle*5.);
  if(abs(rush)<2.) return tree(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=tree(q+vec2(0.,rush)*((float(i)+.5+j*.8)/9.-.5)); return c/9.;`, "vec3(.10,.30,.36)");
/** 50 is a bit of the thread; 51 the stroke of a scythe, a white brush stroke like those of the sky; 52 a short white dash. */
const PIECES = piecesOf(256, 4, [1024, 768], `if(k.x<50.5){ float y=q.y/.60; a=smoothstep(1.,.86,abs(y))*smoothstep(1.,.9,abs(q.x)); b=mix(vec3(.985,.985,.995),vec3(.70,.74,.83),smoothstep(.02,.62,y)); b=mix(b,vec3(.58,.60,.68),smoothstep(.84,1.,abs(y))*.6); b*=.965+.07*ns(vec2(q.x*2.,y*5.)); }
  else if(k.x<51.5){ float an=atan(q.y,q.x), rr=length(q), u=(an+1.25)/2.5, th=.17*sin(clamp(u,0.,1.)*3.1416); float d=abs(rr-.80+.05*sin(u*4.)); float hair=ns(vec2(rr*46.,u*3.)); a=step(0.,u)*step(u,1.)*smoothstep(th,th*.55,d)*smoothstep(.18,.5,hair+.35*(1.-d/max(th,.01))); b=mix(vec3(.80,.94,1.),vec3(1.),smoothstep(.3,.7,hair)); }
  else if(k.x<52.5){ float y=abs(q.y)/(.10*(1.-q.x*q.x)+.001); a=smoothstep(1.,.6,y)*step(abs(q.x),1.); b=vec3(1.); }
  else { a=smoothstep(1.,.86,r); b=mix(vec3(.985,.985,.995),vec3(.70,.74,.83),smoothstep(.1,.8,q.y)); }`);

/* ---------- The thread ---------- */
const THREAD = path(([[222.3, 48.4], [211.5, 58.1], [200.1, 71], [186.7, 87.5], [175.1, 106.4], [161.8, 124.9], [149.2, 145.3], [140.6, 162.6], [133.5, 177.3], [125.6, 201.3], [119.7, 226.4], [116.4, 254.4], [117.2, 285], [119.9, 314.2], [123.4, 336.1], [130.2, 359.9], [143.7, 383.1], [157.2, 409], [171.2, 433.3], [185.7, 454.8], [207, 475.5], [231.5, 495.7], [262.8, 516.3], [293, 534.5], [322.2, 551.5], [344.6, 562.8], [367.7, 580.4], [394.3, 601.3], [419.7, 627.8], [444.9, 655.9], [467.5, 686.6], [487.8, 717.8], [505.2, 749.9], [519.2, 782], [531, 813], [539, 844.1], [543.1, 875.1], [545.4, 906], [546, 940], [543, 980], [533, 1015], [511, 1048], [486, 1088], [452, 1129], [415, 1168], [377, 1207], [338, 1245], [302, 1270], [266, 1291]] as number[][]).map(([x, y], i) => [i, x, y])), LAST = 48, HUB: [number, number] = [545, 906];
type Pt = [number, number];
/** A thread through these points, in bits of one brush stroke each. */
const thread = (k: Kit, way: Pt[], half: number, scroll: number, a = 1) => {
  const size = half / .6, gap = size * .8, pts: Pt[] = []; let rest = 0;
  for (let i = 0; i < way.length - 1; i++) { const p = way[Math.max(0, i - 1)], b = way[i], c = way[i + 1], d = way[Math.min(way.length - 1, i + 2)], n = way.length > 3 ? 3 : 1; for (let j = 0; j < n; j++) { const u = j / n, f = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - p[q]) * u + (2 * p[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - p[q] - 3 * c[q] + d[q]) * u ** 3); pts.push(n > 1 ? [f(0), f(1)] : b); } }
  pts.push(way[way.length - 1]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy); if (l < 1e-3) continue; const turn = Math.atan2(dy, dx) + ((Math.abs(dx) > Math.abs(dy) * .25 ? dx : dy) < 0 ? Math.PI : 0);
    for (; rest < l; rest += gap) { const x = x0 + dx * rest / l, y = y0 + dy * rest / l - scroll; if (y > -20 && y < 900 && x > -20 && x < 760) piece(k, x, y, size, turn, 0, 50, a); }
    rest -= l;
  }
  for (const [x, y] of [pts[0], pts[pts.length - 1]]) if (y - scroll > -20 && y - scroll < 900) piece(k, x, y - scroll, half * 1.12, 0, 0, 53, a);
};
/** How wide Scyther is there, at half. */
const girth = (y: number) => path([[940, 45], [954, 42], [971, 35], [985, 32], [1003, 38], [1024, 52], [1046, 60]])(y)[0];
/** Between two hands: straight when it is pulled, or hanging down to `to`. */
const wire = (a: Pt, b: Pt, to?: Pt, how = 0): Pt[] => { const m: Pt = to ? [mix((a[0] + b[0]) / 2, to[0], how), mix((a[1] + b[1]) / 2, to[1], how)] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [a, m, b]; };

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, scroll = low(t), rush = (low(t + .012) - low(t - .012)) * .5;
  const burst = bump(t, 8.0, 8.16, 8.24, 9.1) + 1.3 * bump(t, LOW - .06, LOW + .06, LOW + .16, LOW + 1.1) + .35 * bump(t, CLIMB, CLIMB + .2, TOP - .1, TOP + .1);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, rustle: burst + .5 * bump(t, TWITCH + .4, TWITCH + .6, TWITCH + .7, 1.9) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const flush = () => { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  k.clear();

  /* Tarountula and its thread */
  const [phi] = swing(t), turn = (x: number, y: number, a: number): Pt => { const f = 1 - .17 * Math.abs(a); return [HUB[0] + ((x - HUB[0]) * Math.cos(a) - (y - HUB[1]) * Math.sin(a)) * f, HUB[1] + ((x - HUB[0]) * Math.sin(a) + (y - HUB[1]) * Math.cos(a)) * f]; };
  const a_ = -phi, ball = turn(207, 304 + D, a_), spin = a_ * .8 + .10 * env * Math.sin(t * 3.1) * ease(t, 1.2, 2) * (1 - ease(t, 8.4, 9)), knot: Pt = [ball[0] + 59 * Math.cos(spin) + 31 * Math.sin(spin), ball[1] + 59 * Math.sin(spin) - 31 * Math.cos(spin)];
  const pulse = mix(LAST, -6, ease(t, TWITCH, TWITCH + .62)), pts: Pt[] = [];
  for (let i = 0; i <= LAST; i++) { let [x, y] = THREAD(i); const s = ease(i, 37, 43); if (i > 37) [x, y] = turn(x, y, a_ * s); const wave = 11 * Math.exp(-(((i - pulse) / 3.2) ** 2)) * Math.sin((i - pulse) * 1.1 + 1.2) * bump(t, TWITCH - .02, TWITCH + .06, TWITCH + .5, TWITCH + .66); const bow = i > 38 ? Math.sin((i - 38) / 10 * Math.PI) * 9 * Math.sin(t * 6) * bump(t, 2.6, 2.9, 4.2, 4.8) : 0; pts.push([x + wave, y + wave * .3 + bow]); }
  // The bounce runs down the whole thread.
  { const at = mix(-6, LAST + 4, ease(t, LOW, LOW + .7)), how = bump(t, LOW - .02, LOW + .06, LOW + .5, LOW + .8); if (how > 0) pts.forEach((p, i) => { const e = Math.exp(-(((i - at) / 4) ** 2)) * how, w = Math.sin((i - at) * .95 + 1); p[0] += 15 * e * w; p[1] += 6 * e * w; }); }
  pts[LAST] = knot;
  thread(k, pts, 4.4, scroll, gone);

  /* Spidops, as far as it hangs behind Scyther */
  const [fall] = line(t), [hx, hy, lean] = hunt(t), alive = env * (1 - ease(t, STILL - .8, STILL - .1)), feel = bump(t, TWITCH + .42, TWITCH + .56, TWITCH + .8, 1.9), whirl = bump(t, WIND, WIND + .12, TAUT - .12, TAUT + .04), tied = ease(t, TAUT - .06, TAUT + .06), pull = bump(t, HAUL, HAUL + .12, 7.8, HOME_) + 1.5 * bump(t, CLIMB, CLIMB + .12, TOP - .1, TOP), slip = ease(t, SLIP, SLIP + .24), settle = t > HOME_ - .1 ? Math.exp(-(t - HOME_ + .1) * 4.2) * Math.sin((t - HOME_ + .1) * 12) + (t > LOW ? 1.5 * Math.exp(-(t - LOW) * 3.6) * Math.sin((t - LOW) * 11) : 0) : 0, falls = bump(t, DROP, DROP + .14, LOW - .08, LOW + .06), ang = (t - WIND) * 38;
  const creep = bump(t, COME, COME + .3, THERE - .3, THERE + .05), legs: Sway = (l, j) => {
    if (l === 0) return 0; if (l === 7) return (.05 * alive * Math.sin(t * 1.3) + .13 * feel + .09 * settle - .2 * falls + .10 * bump(t, THERE, THERE + .2, WIND - .1, WIND + .1)) * (j > 1 ? .6 : 1);
    const side = l % 2 ? 1 : -1; // l 1, 3, 5 are on the left
    if (l < 3) return side * (.05 * creep * Math.sin(t * 15 + (l > 1 ? 3.1 : 0)) + .06 * pull * Math.sin(t * 17 + (l > 1 ? 3.1 : 0)) + .05 * settle) * (j > 1 ? -1.5 : 1);
    if (l < 5) return side * (.03 * alive * Math.sin(t * 1.6 + l) - .10 * feel - .12 * creep + .3 * falls + .10 * whirl * Math.sin(ang + l) + .10 * settle) * (j > 1 ? -.7 : 1);
    return side * (-.09 * feel + .28 * falls - .14 * creep + .06 * settle + .03 * alive * Math.sin(t * 1.4 + l)) * (j > 1 ? -.8 : 1) + whirl * .24 * Math.sin(ang + (l > 5 ? 2.2 : 0)) * (j > 1 ? 1.1 : .5) + side * .16 * tied * (1 - slip) * (j > 1 ? 1 : -.6);
  };
  const sway = .028 * alive * Math.sin(t * 1.15) + .05 * settle, sp = [357 + 7 * alive * Math.sin(t * 1.15 + .4) * (fall > 5 ? 1 : .3), 330 + fall, sway];
  const tail = (() => { const c = Math.cos(sway), s = Math.sin(sway); return [sp[0] + 6 * c + 141 * s, sp[1] + 6 * s - 141 * c] as Pt; })();
  thread(k, [[361, -30], [361.3 + 2 * settle, Math.max(30, tail[1] - 160)], tail], 2.5, scroll, gone); flush();
  const spider = () => { SPI.draw(k, programs.spi, 0, 0, 0, { pose: [sp[0], sp[1] - scroll, 1 / U.s, sway], face: 1, alpha: gone, T: t }, legs); };
  const foot = (l: number) => at(LEGS[l - 1], (j) => legs(l, j), sp, [357, 330]);
  spider();
  const h1: Pt = foot(3), h2: Pt = foot(4), f1: Pt = foot(5), f2: Pt = foot(6);
  thread(k, [[h1[0] + 2, h1[1] + 2], h2], 3.6, scroll, gone);

  /* Scyther. The turns of the wire go behind it and in front of it. */
  const Q = [362 + hx, 985 + hy + 3.5 * alive * Math.sin(t * 5.2) * (1 - tied), lean + (tied ? .05 * alive * Math.sin(t * 7) * (1 - ease(t, 8.2, 9)) : 0)], put = (x: number, y: number): Pt => { const c = Math.cos(Q[2]), s = Math.sin(Q[2]); return [Q[0] + (x - 362) * c - (y - 985) * s, Q[1] + (x - 362) * s + (y - 985) * c]; };
  const TURNS = 5, laid = TURNS * clamp((t - WIND) / (TAUT - .1 - WIND)), strands: { pts: Pt[]; front: boolean }[] = [];
  if (laid > 0 && t < STILL) {
    let cur: Pt[] = [], was = true; const N = Math.ceil(laid * 22);
    for (let i = 0; i <= N; i++) { const u = Math.min(i / 22, laid), age = t - (WIND + u / TURNS * (TAUT - .1 - WIND)), wide = girth(954 + u * 17.5) + 130 * Math.exp(-Math.max(0, age) * 11) * (1 - tied), a = Math.PI - u * 2 * Math.PI, front = Math.sin(a) > 0, q = put(362 + Math.cos(a) * wide, 954 + u * 17.5 + Math.sin(a) * (6 + wide * .10)); if (front !== was && cur.length) { strands.push({ pts: [...cur, q], front: was }); cur = []; } cur.push(q); was = front; }
    if (cur.length > 1) strands.push({ pts: cur, front: was });
  }
  // Two strokes through the air where Tarountula was, under Scyther
  for (const [a, sx, sy, r, side] of [[CUT1, 214, 1246, 176, 1], [CUT2, 500, 1236, 176, -1]]) { const age = t - a + .07; if (age > 0 && age < .46) for (let i = 0; i < 3; i++) piece(k, sx, sy + i * 9 + 60 * age - scroll, r * (1 - i * .13) * (.9 + .3 * age), Math.PI / 2 + side * (1.5 - 1.9 * ease(age, 0, .16)), 0, 51, bump(age, 0, .05, .14, .46) * (1 - i * .22) * gone); }
  for (const s of strands) if (!s.front) thread(k, s.pts, 3.4, scroll, gone); flush();
  const strike = (a: number) => bump(t, a - .34, a - .16, a - .12, a), slash = (a: number) => bump(t, a - .10, a + .04, a + .12, a + .45), raise = bump(t, 4.35, 4.75, WIND - .25, WIND + .05), buzz = (1 - .75 * tied) * ease(t, 1.1, 1.6) * (1 - ease(t, 8.7, STILL - .1)), limbs: Sway = (l, j) => {
    switch (l) {
      case 1: return (.05 * env * Math.sin(t * 2.3) * (1 - ease(t, 9, STILL)) + .20 * slash(CUT1) - .20 * slash(CUT2) + .17 * tied * Math.sin(t * 13) * (1 - ease(t, 7.9, 9)) - .22 * bump(t, THERE, THERE + .22, WIND - .1, WIND + .1)) * (j > 1 ? .6 : 1);
      case 2: return (.42 * strike(CUT1) - .62 * slash(CUT1) + .2 * strike(CUT2) - .25 * slash(CUT2) + .30 * raise + .03 * alive * Math.sin(t * 2.1)) * (j === 1 ? .7 : 1) * (j > 2 ? .7 : 1) - .42 * tied * (1 - ease(t, 8.3, 9)) * (j === 2 ? 1 : .5);
      case 3: return -(.2 * strike(CUT1) - .25 * slash(CUT1) + .42 * strike(CUT2) - .62 * slash(CUT2) + .30 * raise + .03 * alive * Math.sin(t * 2.1 + 1)) * (j === 1 ? .7 : 1) * (j > 2 ? .7 : 1) + .42 * tied * (1 - ease(t, 8.3, 9)) * (j === 2 ? 1 : .5);
      case 4: case 5: { const s = l === 4 ? 1 : -1; return (s * .14 * (strike(CUT1) + strike(CUT2)) + .24 * tied * Math.sin(t * 15 + l * 2.6) * (1 - ease(t, 8.2, 9.2)) + .035 * alive * Math.sin(t * 2.6 + l)) * (j > 1 ? 1 : .7); }
      case 6: case 7: return (l === 6 ? 1 : -1) * .16 * buzz * Math.sin(t * 46) * (j > 1 ? 1 : .8);
      default: return 0;
    }
  };
  SCY.draw(k, programs.scy, 0, 0, 0, { pose: [Q[0], Q[1] - scroll, 1 / Y.s, Q[2]], face: 1, alpha: gone, T: t }, limbs);
  for (const s of strands) if (s.front) thread(k, s.pts, 3.4, scroll, gone);
  // The wire between its lower feet: it goes to the end of the winding, and slips off when the work is done.
  { const end = strands.length ? strands[strands.length - 1].pts.slice(-1)[0] : f1, held = laid > 0 ? 1 - slip : 0, to = t < TAUT ? end : put(362, 957), b: Pt = [f2[0] + 1, f2[1]], a: Pt = [f1[0] + 1, f1[1]]; thread(k, held ? wire(a, b, to, held) : [a, b], 3.1, scroll, gone); }

  /* Tarountula in front */
  flush(); BALL.draw(k, programs.ball, 0, 0, 0, { pose: [ball[0], ball[1] - scroll, 1 / B.s, spin], face: 1, alpha: gone, T: t }, () => 0);
  // It sweats
  for (let i = 0; i < 40; i++) { const born = 1.7 + 4 * (i + rnd(i) * .8) / 40, age = t - born, life = .75; if (age < 0 || age > life) continue; const b0 = turn(207, 304 + D, -swing(born)[0]), v = (swing(born + .03)[0] - swing(born - .03)[0]) / .06, up_ = -.35 + 1.5 * ((i * .618) % 1), side = v > .3 ? -1 : v < -.3 ? 1 : i % 2 ? 1 : -1, vx = side * Math.cos(up_) * (110 + 120 * rnd(i + 1)), vy = -Math.sin(up_) * (120 + 90 * rnd(i + 2)); piece(k, b0[0] + side * 76 * Math.cos(up_) + vx * age, b0[1] - 76 * Math.sin(up_) + vy * age + 330 * age * age - scroll, (9 + 6 * rnd(i + 4)) * ease(age, 0, .1), Math.atan2(vy + 660 * age, vx) + Math.PI - .5 * (i % 3 === 0 ? 1 : 0), 0, 7 + i % 3, (1 - ease(age, life * .7, life)) * gone); }
  // One pull, and it is tight
  { const age = t - TAUT + .02; if (age > 0 && age < .34) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .4 * rnd(i), [x, y] = put(362, 965), d = 96 + 210 * (1 - Math.exp(-age * 9)) + 26 * rnd(i + 2); piece(k, x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * .8 - scroll, 24 * (1 - age * 1.6), Math.atan2(Math.sin(a) * .8, Math.cos(a) * 1.15), 0, 52, (1 - ease(age, .16, .34)) * gone); } }
  // Leaves: always one or two, some after every stroke, and a whole crown of them when it is back
  const leaf = (x: number, y: number, s: number, i: number, a: number, how: number) => { if (y > -30 && y < 905) piece(k, x, y, s, Math.sin(how * 2.2 + i) * .8 + i * 1.7, .55 * Math.sin(how * 2.7 + i * 2), i % 7, a * gone); };
  for (let i = 0; i < 10; i++) { const life = 5 + 3 * rnd(i + 40), p = ((t + 20 * rnd(i + 41)) % life) / life, y = 380 + 1250 * rnd(i + 42) + 330 * p; leaf(40 + 580 * rnd(i + 43) - 60 * p + 22 * Math.sin(t * 1.5 + i), y - scroll, 13 + 5 * rnd(i + 44), i, env * bump(p, 0, .1, .88, 1), t); }
  for (const a0 of [CUT1, CUT2]) for (let i = 0; i < 9; i++) { const age = t - a0 - .1 * rnd(i), life = 1.2; if (age < 0 || age > life) continue; const s = a0 === CUT1 ? -1 : 1; leaf(330 + s * 110 + (rnd(i + 60) * 2 - 1) * (60 + 260 * (1 - Math.exp(-age * 3))), 1230 + 130 * (rnd(i + 61) - .7) - 90 * (1 - Math.exp(-age * 4)) + 110 * age * age - scroll, 13 + 6 * rnd(i + 62), i, bump(age / life, 0, .08, .7, 1), t); }
  for (const from of [8.04, LOW]) for (let i = 0; i < (from > 9 ? 110 : 74); i++) { const late = .22 * rnd(i + 80), age = t - from - late, life = 1.1 + .9 * rnd(i + 81); if (age < 0 || age > life || t > STILL + .2) continue; const a = rnd(i + 82) * 6.283, v = 1 - Math.exp(-age * 3.2), d = (70 + 300 * rnd(i + 83)) * v; const x = 357 + Math.cos(a) * (50 + d) + 24 * Math.sin(age * 4 + i), y = 300 + Math.sin(a) * (60 + d * .8) + 130 * age * age + 30 * age; leaf(x, y - scroll, 13 + 9 * rnd(i + 84), i, bump(age / life, 0, .06, .72, 1) * ease(Math.hypot(x - sp[0], y - 505 - fall), 40, 66) * (1 - ease(t, STILL - .25, STILL + .05)), t); }
  flush();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const swish = (a: number, how: number, pan: number, hi = 1) => wind(a, .34, { kind: "bandpass", tone: [[0, 900 * hi], [.4, 2600 * hi], [1, 1500 * hi]], loud: [[.3, .42 * how], [.6, .16 * how]], q: .8, pan: [pan, -pan] });
  const leaves = (a: number, long: number, how: number) => { wind(a, long, { kind: "highpass", tone: [[0, 3000], [.3, 4600], [1, 3600]], loud: [[.1, .2 * how], [.5, .09 * how]], pan: [-.3, .3] }); wind(a + .05, long * .8, { kind: "bandpass", tone: [[0, 1400], [1, 900]], loud: [[.12, .16 * how], [.5, .06 * how]], q: .6 }); };
  thud(TWITCH, 190, 150, .16, .22); thud(TWITCH + .42, 240, 190, .12, .16); say(918, TWITCH + .5, .55, 1); leaves(TWITCH + .4, .8, .4);
  wind(DOWN - .1, 1, { kind: "bandpass", tone: [[0, 420], [.5, 900], [1, 380]], loud: [[.45, .3], [.8, .1]], q: .7 });
  say(917, 2.2, .7, 1.04); swish(CUT1 - .16, 1, -.4); say(123, CUT1 - .3, .5, 1); leaves(CUT1, .7, .35); say(917, 3.2, .5, 1.12); swish(CUT2 - .16, 1, .4); leaves(CUT2, .7, .35);
  wind(COME, 1, { kind: "lowpass", tone: [[0, 300], [.6, 460], [1, 260]], loud: [[.5, .16], [.9, .04]] });
  for (let i = 0; i < 5; i++) swish(WIND + .02 + i * .145, .5 + i * .06, i % 2 ? .45 : -.45, 1.1 + i * .05);
  thud(TAUT - .03, 150, 62, .24, .8); thud(TAUT + .01, 330, 210, .16, .3); say(123, TAUT + .1, .55, 1.06);
  wind(HAUL, 1.1, { kind: "bandpass", tone: [[0, 380], [.7, 1000], [1, 620]], loud: [[.6, .34], [.9, .1]], q: .8 });
  leaves(8.02, 1.5, 1.25); thud(8.08, 110, 60, .3, .45); say(918, HOME_ + .1, .9, 1); swish(SLIP, .4, .2, 1.2); leaves(CLIMB, .9, .3);
  for (let i = 0; i < 3; i++) swish(CLIMB + .04 + i * .32, .3, i % 2 ? .25 : -.25, .9); wind(DROP, .4, { kind: "bandpass", tone: [[0, 1100], [1, 420]], loud: [[.6, .34], [.9, .1]], q: .8 }); thud(LOW, 96, 48, .4, .7); thud(LOW + .02, 250, 170, .2, .24); leaves(LOW - .02, 1.9, 1.6); say(918, LOW + .1, 1, .92); say(123, LOW + .3, .3, 1.1); leaves(11.6, .8, .25);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const spidops: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => 3 * bump(t, TAUT - .02, TAUT + .01, TAUT + .03, TAUT + .22), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [917, 918, 123], net: [64, 56], programs: { home: REST, land: LANDS, spi: SPI.shader, scy: SCY.shader, ball: BALL.shader, bits: PIECES }, paint, score }, 2.35, 6.15, 1.2);
