// Gholdengo ex, Paradox Rift 252, and Gimmighoul, 198 in the same set: one painter, one treasure, the same stacks of gold on both cards.
// Gholdengo is nothing but coins, so it falls to coins. We go down with them to the vault below, where Gimmighoul sits in its chest. One lands on its head; it ducks, it peeps, it likes it, and hops while it rains gold until it is up to its goggles in it. Then all of it goes up again, and what stands there is made of every one of them.
// The vault lies under the hall: `y` is counted down through both pictures, the vault begins at 872.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, beyond, FOLD, frame, HOME as REST, landOf, layHome, quicker, slow, soften, unbound } from "./hand";
import { posesOf } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece as laid, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 14.1, DEEP = 842;
/* ---------- When ---------- */
const FALL = 1.82, CLONK = 3.24, LIKE = 4.3, RISE = 6.3, BURST = 7.26, GATHER = 8.2, WAVE = 8.72, BREAK = 10.66, HOME_AT = END - 2.12;
/** Its hops, quicker and quicker, and how high. */
const HOPS = [[4.36, .36, 26], [4.76, .34, 34], [5.13, .32, 42], [5.48, .29, 48], [5.8, .25, 40]];
const down = path(soften([[0, 0], [FALL + .1, 0], [2.95, DEEP], [RISE + .04, DEEP], [7.12, 0], [END, 0]], .2));
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [FALL, 367, 451, 378], [3.0, 367, 500, 386], [5.6, 367, 500, 380], [RISE, 367, 510, 372], [7.1, 367, 430, 386], [GATHER, 367, 410, 380], [WAVE + .6, 367, 440, 386], [BREAK, 367, 440, 386], [11.3, 367, 420, 380], [HOME_AT, 367, 451, 386]], .34)
  : soften([[.95, 367, 385, 880], [FALL - .1, 367, 390, 890], [3.0, 367, 470, 660], [5.8, 367, 480, 660], [RISE, 367, 490, 660], [7.1, 367, 385, 860], [GATHER, 367, 388, 890], [WAVE + .7, 367, 396, 1120], [BREAK - .1, 367, 396, 1120], [11.3, 367, 388, 920], [HOME_AT, 367, 388, 900]], .32));
/** The hall goes on beside the card: how much of that is seen. */
const opened = (t: number) => ease(t, .5, 1) * (1 - ease(t, HOME_AT - .05, HOME_AT + .5));

const LANDS = beyond(landOf(CARD, 30, `uniform sampler2D O; uniform vec4 off_; ${FOLD}
vec3 down_(vec2 q){ q.x=fold(q.x); if(q.y<872.){ float y=q.y-off_.y; return y<31.?vec3(.016,.012,.016):texture(L,(clamp(vec2(q.x,y),vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; }
  vec3 c=texture(O,(clamp(vec2(q.x,q.y-842.),vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; /* A black line where one picture ends, like round everything else. */ return mix(vec3(.016,.012,.016),c,smoothstep(7.,9.,q.y-872.+2.*ns(vec2(q.x*.03,4.)))); }`, `vec2 q=p+vec2(0.,off_.x); if(abs(off_.z)<3.) return down_(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=down_(q+vec2(0.,off_.z*((float(i)+.5+j*.9)/9.-.5))); return c/9.;`, "vec3(.24,.14,.03)", true));

/* ---------- Who, cut out of the two cards ---------- */
const SHEET: [number, number] = [2040, 4456], MORE = "uniform float gleam;", LOOK = `float g_=w.x*.86+w.y*.5-gleam; c.rgb=mix(c.rgb,vec3(1.),.8*step(.45,max(c.r,c.g))*(step(abs(g_),17.)+step(abs(g_-34.),6.))); if(w.y<30.) c.a=0.;`;
const rig = (cell: Cell, ways: [number, number, number][][], hang: [number, number, number?][]) => posesOf([rigOf(cell, ways)], hang, SHEET, LOOK, MORE);
const GHOL = rig({ part: [0, 0, 1170, 2007], at: [73.08, -83.46], s: 2.08 }, [
  [[365, 880, 190], [365, 740, 170], [366, 565, 86]], [[366, 505, 84], [366, 400, 112], [364, 305, 108]],
  [[357, 270, 12], [338, 190, 34], [352, 100, 40], [400, 10, 42], [505, -26, 40]], [[377, 262, 12], [451, 177, 36], [530, 130, 40], [593, 130, 42]], [[398, 270, 14], [483, 235, 34], [556, 261, 40], [586, 330, 38]], [[325, 270, 14], [240, 230, 34], [146, 261, 40], [128, 325, 38]]],
  [[1, 1], [2, 1.2], [2, 1.1, 1], [2, 1.1, 1], [2, 1.1, 1], [2, 1.1, 1]]);
const BOX: [number, number, number][][] = [[[367, 860, 300], [367, 720, 300], [367, 300, 300]]];
const CHEST = rig({ part: [0, 2015, 1426, 1518], at: [61.54, 219.62], s: 2.34 }, BOX, [[1, 1]]), FRONT = rig({ part: [0, 3541, 1066, 913], at: [137.31, 478.46], s: 2.34 }, BOX, [[1, 1]]);
const GIMMI = rig({ part: [1074, 3541, 487, 652], at: [274.23, 317.69], s: 2.6 }, [[[367, 575, 70], [367, 520, 70], [367, 480, 50]], [[367, 462, 50], [367, 400, 84], [367, 345, 80]]], [[1, 1], [2, 1.1]]);
/** Three coins: lying, from the front, tilted; so large they were painted. */
const COINS = [73.4, 32.1, 36.8], PIECES = piecesOf(260, 3, [780, 260]);
let FACES: number[][] = [], SIDES = 0;
/** From here on the hall is as wide as it is seen. */
const LEFT = -210, WIDTH = 1154;
const coin = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a = 1) => laid(k, x, y, size * (x < 30 || x > 704 ? SIDES : 1) * Math.sqrt(a) * FACES.reduce((m, [fx, fy, fr]) => m * ease(Math.hypot(x - fx, y - fy), fr, fr * 1.25), 1), turn, over, kind, a > .01 ? 1 : 0);
/** Coins in the air over the whole picture: `speed` is how fast they pass us, down or up. */
function rain(k: Kit, t: number, from: number, to: number, n: number, speed: number, size: number, seed: number) {
  const on = Math.min(ease(t, from, from + .3), 1 - ease(t, to - .3, to)); if (on <= 0) return;
  for (let i = 0; i < n * 1.7; i++) { if (rnd(i + seed + 7) > on) continue; const v = speed * (.75 + .5 * rnd(i + seed + 1)), y = (((rnd(i + seed + 2) * 1000 + v * (t - from)) % 1000) + 1000) % 1000 - 60; coin(k, LEFT + WIDTH * rnd(i + seed), y, size * (.65 + .7 * rnd(i + seed + 3)), t * 2.4 * (rnd(i + seed + 4) - .5) + i, t * (4 + 5 * rnd(i + seed + 5)) + i, i % 3 ? 1 : 2, 1); }
}
/* ---------- The wave it rides on: behind it a wall of coins that runs along, in front of it a second one over its feet ---------- */
const swell = (t: number) => { const a = clamp((t - WAVE) / .78), b = clamp((t - BREAK) / .5); return a * a * (3 - 2 * a) * (1 + .1 * Math.sin(Math.min(1, a) * Math.PI)) * (1 - b * b); };
const ride = path(soften([[WAVE - .1, 0, 0], [WAVE + .2, -14, 6], [WAVE + .62, 62, -74], [WAVE + 1.1, -66, -96], [WAVE + 1.6, 52, -86], [BREAK, 20, -92], [BREAK + .36, 0, 0], [END, 0, 0]], .1));
function wave(k: Kit, t: number, front: boolean) {
  const H = swell(t); if (H <= 0) return;
  const across = front ? 15 : 18, gap = WIDTH / (across - 1.4), step = front ? 33 : 40, run = t * (front ? 2.5 : 2.1), on = Math.floor(run), part = run - on, rows = front ? 7 : 21;
  for (let r = rows; r >= 0; r--) for (let c = 0; c < across; c++) {
    const id = ((r - on) % 997 + 997) % 997, x = LEFT + (c - .2 + (id % 2) * .5) * gap + 16 * (rnd(id * 13 + c) - .5), u = (x - LEFT) / WIDTH;
    const top = front ? 742 + 26 * Math.sin(x * .011 - t * 4.2) + 16 * Math.sin(x * .023 + t * 3) : 96 + 470 * ease(u, .14, .95) - 46 * Math.sin(x * .011 + t * 2.6) + 110 * (1 - ease(u, 0, .16)), y = mix(930, top, H) + (r + part) * step + 7 * (rnd(id * 7 + c + 3) - .5);
    if (y > 930) continue; const young = ease(r + part, 0, 1);
    laid(k, x, y, (front ? 62 : 58) * (.86 + .2 * rnd(id * 3 + c)) * young, .3 * (rnd(id + c * 5) - .5) - (front ? 0 : .22 * (1 - u)), (1 - young) * 2, 0, young > .05 ? 1 : 0);
  }
}
/* ---------- The heap ---------- */
const ROWS = 9, ACROSS = 8, HEAP = Array.from({ length: ROWS * ACROSS }, (_, i) => { const r = Math.floor(i / ACROSS), c = i % ACROSS, n = r * ACROSS + ((c * 5 + r * 3) % ACROSS); return { x: 24 + (c + (r % 2) * .5) * 92 + 22 * (rnd(i) - .5), y: 852 - r * 31 + 9 * (rnd(i + 3) - .5), turn: .2 * (rnd(i + 9) - .5), size: COINS[0] * (.84 + .14 * rnd(i + 4)), at: CLONK + .5 + 2.55 * Math.pow((n + 1) / (ROWS * ACROSS), .72) }; });

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), off = down(t)[0], rush = (down(t + .012)[0] - down(t - .012)[0]) * .6;
  // The stacks of the hall come up row by row, each row with a stop.
  const rise = ease(t, 6.95, 8.05), rows = (1 - rise) * 19, step = Math.floor(rows) + ease(rows % 1, .25, .95), sink = t > 4 ? step * 33 : 0, open = k.res[0] > k.res[1] ? opened(t) : 0;
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env: 0, vel, open, ink, whole, sheen, off_: [off, sink, rush, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const plain = { face: 1, alpha: 1 - whole, T: t, gleam: -9999, open }; FACES = []; SIDES = open;
  const flush = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); gl.uniform1f(programs.bits.at.open, open > .01 ? 1 : 0); k.bits(programs.bits); k.clear(); };
  k.clear();

  if (swell(t) > 0) { wave(k, t, false); flush(); }
  /* ---------- Gholdengo ---------- */
  if (t < FALL + .42 || t > BURST - .04) {
    const age = t - BURST, back = age > -.1, grow = back ? 1 - Math.exp(-7 * Math.max(0, age)) * Math.cos(Math.max(0, age) * 11) : 1, dip = bump(t, FALL - .42, FALL - .08, FALL - .05, FALL + .05), drop = back ? 0 : 900 * ease(t, FALL - .02, FALL + .42) ** 1.5;
    const [rx, ry] = back ? ride(t) : [0, 0], lean = back ? clamp((ride(t + .04)[0] - ride(t - .04)[0]) / .08 / 1900, -.13, .13) : 0;
    // Every strand by itself: rolled in first, then it springs open.
    const spring = (i: number) => { if (!back) return 0; const a = age - .16 - .12 * i; return a < 0 ? 1 : Math.exp(-5.5 * a) * Math.cos(a * 13); };
    const flick = (at: number, i: number) => { const a = t - at - .07 * i; return a < 0 ? 0 : Math.exp(-3.4 * a) * Math.sin(a * 10) * ease(a, 0, .08); }, fades = 1 - ease(t, HOME_AT - .45, HOME_AT - .05);
    const gather = bump(t, GATHER, GATHER + .4, WAVE - .02, WAVE + .22), blown = bump(t, WAVE + .1, WAVE + .5, BREAK, BREAK + .5), land = bump(t, BREAK + .3, BREAK + .4, BREAK + .43, BREAK + .7);
    const strand = (i: number) => (i < 2 ? .15 : .06) * blown * Math.sin(t * 7.4 - i * 1.3) + lean * (i < 2 ? 1 : .2) + (.42 * flick(1.02, i) * (1 - ease(t, FALL - .1, FALL + .1)) + (back ? (.34 * flick(11.02, i) + .2 * flick(11.4, 3 - i)) * fades : 0)) + .035 * env * Math.sin(t * 2.3 + i);
    const nod = .09 * gather - .03 * blown + .05 * land + .035 * bump(t, 1.0, 1.25, 1.3, 1.6) - .045 * bump(t, 10.96, 11.14, 11.24, 11.6) + .012 * env * Math.sin(t * 2.1), up = back ? -16 * bump(t, BURST + .08, BURST + .24, BURST + .28, BURST + .6) : 0;
    FACES.push([365 + rx, 405 + drop + ry, 108], [365 + rx + 60 * lean, 318 + drop + ry, 96]);
    GHOL.draw(k, programs.ghol, 0, 0, 0, { ...plain, gleam: back ? mix(-260, 980, ease(t, 11.1, 11.8)) : -9999, pose: [365 + rx, 740 + 22 * dip + drop + up + ry + 20 * gather + 15 * land - off * (t < 4 ? 1 : 0), (back ? .8 + .2 * grow : 1) / 2.08, lean] },
      (l, j) => (l === 0 ? (j === 2 ? nod * .6 : 0) : l === 1 ? nod * (j === 1 ? .8 : .5) : l === 2 ? [0, .5, .4, .45, .5][j] * (-strand(0) * 1.1 + 1.25 * spring(0) + .3 * dip + .48 * gather - .1 * blown) : l === 3 ? [0, .55, .5, .5][j] * (-strand(1) + 1.1 * spring(1) + .35 * dip + .4 * gather - .16 * blown) : l === 4 ? [0, .5, .55, .6][j] * (-strand(2) + .5 * spring(2) + .3 * dip + .2 * gather + .12 * land) : [0, .5, .55, .6][j] * (strand(3) - .5 * spring(3) - .3 * dip - .2 * gather - .12 * land)));
  }
  if (swell(t) > 0) { wave(k, t, true); flush(); }
  /* ---------- Gimmighoul in its chest ---------- */
  if (t > 2 && t < BURST) {
    let y = DEEP, lean = 0, squat = 0;
    for (const [i, [at, long, high]] of HOPS.entries()) { const p = (t - at) / long; if (p > 0 && p < 1) { y -= high * 4 * p * (1 - p); lean += (i % 2 ? -.05 : .05) * Math.sin(p * Math.PI); } squat += 9 * bump(t, at - .08, at - .01, at, at + .05) + 11 * bump(t, at + long - .01, at + long + .05, at + long + .06, at + long + .13); }
    const clonk = bump(t, CLONK, CLONK + .05, CLONK + .07, CLONK + .22), low = bump(t, RISE - .32, RISE - .06, RISE - .04, RISE + .05), go = clamp((t - RISE) / (7.12 - RISE)); squat += 7 * clonk + 26 * low;
    if (t > RISE) { y = mix(DEEP, -195, ease(go, 0, 1) * .55 + .45 * go); lean = .07 * Math.sin(go * Math.PI * 2); }
    const duck = 222 * bump(t, CLONK + .04, CLONK + .2, CLONK + .56, CLONK + .78) * .5 + 222 * .5 * bump(t, CLONK + .04, CLONK + .2, LIKE - .2, LIKE + .02), peep = ease(t, CLONK + .6, CLONK + .78) * (1 - ease(t, LIKE - .16, LIKE)), jolly = ease(t, LIKE, LIKE + .1) * (1 - ease(t, RISE, RISE + .2)), less = 1 - .42 * ease(t, BURST - .34, BURST - .05);
    const pose = (x0: number, y0: number, s: number, dy: number, more = 0) => { const dx = (x0 - 367) * less, d = (y0 - 720) * less - 150 * (1 - less); return [367 + dx * Math.cos(lean) - d * Math.sin(lean), 720 + y - off + squat + dx * Math.sin(lean) + d * Math.cos(lean) + dy, less / s, lean + more]; };
    CHEST.draw(k, programs.box, 0, 0, 0, { ...plain, pose: pose(367, 720, 2.34, 0) });
    GIMMI.draw(k, programs.gimmi, 0, 0, 0, { ...plain, pose: pose(367, 520, 2.6, duck + 9 * jolly * Math.abs(Math.sin(t * 8.6))) }, (l, j) => (l === 1 ? (j === 1 ? .12 : .05) * peep * Math.sin((t - CLONK - .6) * 9) + .07 * jolly * Math.sin(t * 8.6) * (j === 1 ? 1 : .4) + .1 * clonk : 0));
    FRONT.draw(k, programs.box, 0, 0, 0, { ...plain, pose: pose(367, 720, 2.34, 0) });
    FACES.push([367, 400 + y - off + duck, 92]);
    // The one on its head, and off to the side.
    const a = t - CLONK, hx = a < 0 ? 372 : 372 + 250 * a, hy = a < 0 ? 300 + 900 * a : 300 - 300 * a + 900 * a * a; if (a > -.6 && a < 1) laid(k, hx, hy + DEEP - off, 40, a * 4, a * 9, 1, 1);
  }
  /* ---------- The heap grows, and goes up ---------- */
  if (t > CLONK && t < BURST + .5) for (const [i, c] of HEAP.entries()) {
    const a = t - c.at, lag = .05 + .3 * rnd(i + 31), b = t - RISE - lag * .5; if (a < -.34) continue;
    const fall = a < 0 ? 1250 * a * a + 560 * -a * .4 : 0, hop = a > 0 && a < .2 ? 9 * Math.sin(a / .2 * Math.PI) : 0, jolt = HOPS.reduce((s, [at, long, high]) => s + (c.at < at + long ? high * .3 * bump(t, at + long, at + long + .07, at + long + .08, at + long + .2) * rnd(i + Math.round(at * 9)) : 0), 0);
    if (b < 0) { (a < 0 ? coin : laid)(k, c.x, c.y - fall - hop - jolt + DEEP - off, c.size * (a < 0 ? .8 : 1), c.turn + (a < 0 ? a * 4 : 0), a < 0 ? a * 9 : 0, 0, 1); continue; }
    const up = 1500 * b - 250 * b * b, x = mix(c.x, 367 + (c.x - 367) * (.9 + .5 * rnd(i + 8)), ease(b, 0, .5)); coin(k, x, c.y - up + DEEP - off, c.size * mix(1, .62, ease(b, 0, .3)), c.turn + b * 5 * (rnd(i) - .5), b * (6 + 5 * rnd(i + 2)), i % 3 ? 0 : 1, 1 - ease(t, BURST + .1, BURST + .45));
  }
  flush();
  /* ---------- Into coins, and out of coins ---------- */
  const gone = t - FALL; if (t > BURST - .6 && t < BURST + .22) FACES = [];
  if (gone > 0 && gone < 1.5) for (let i = 0; i < 84; i++) { const a = rnd(i + 200) * Math.PI * 2, y0 = mix(180, 800, rnd(i + 201)), x0 = 367 + (y0 > 620 ? 210 : 110) * (rnd(i + 202) * 2 - 1), v = 160 + 420 * rnd(i + 203); coin(k, x0 + Math.cos(a) * v * slow(gone, 1.8), y0 - (260 + 380 * rnd(i + 204)) * gone + 1180 * gone * gone - off, 20 + 20 * rnd(i + 205), a + gone * 4, gone * (6 + 6 * rnd(i + 5)) + i, i % 3, ease(gone, 0, .07)); }
  if (t > BURST - .55 && t < BURST + 1.5) { const age = t - BURST, near = ease(age, -.55, -.09); for (let i = 0; i < 76; i++) { const own = Math.sqrt((i + .5) / 76), a0 = i * 2.399, big = 66 - 20 * own; if (age < 0) { const a = a0 + age * 5, d = mix(560, 262 * own, near); coin(k, 367 + Math.cos(a) * d, 350 + Math.sin(a) * d * 1.05, big * near, a * .3, mix(6, 0, near) + .5 * Math.sin(i), 1); } else { const v = 420 + 900 * rnd(i + 401), life = .7 + .75 * rnd(i + 402); if (age < life) coin(k, 367 + Math.cos(a0) * (262 * own + v * slow(age, 2.2)), 350 + Math.sin(a0) * (275 * own + v * slow(age, 2.2)) + 520 * age * age - 120 * age, big * mix(1, .6, ease(age, 0, .3)), a0 * .3 + age * 4, age * (7 + 5 * rnd(i + 5)) + .5 * Math.sin(i), 1, 1 - ease(age, life * .8, life)); } } }
  // What the wave throws up, and what is left of it when it breaks.
  if (t > WAVE + .1 && t < BREAK + .2) for (let i = 0; i < 70; i++) { const long = .55 + .4 * rnd(i + 903), p0 = (t - WAVE) / long + rnd(i + 904), n = Math.floor(p0), p = p0 - n, x0 = LEFT + 900 * rnd(i + n * 17 + 905) ** 1.3, y0 = mix(930, 96 + 470 * ease((x0 - LEFT) / WIDTH, .14, .95), swell(t)); coin(k, x0 + 190 * p, y0 + 20 - 330 * p + 430 * p * p, (15 + 14 * rnd(i + 906)) * Math.sin(Math.PI * p) ** .5 * clamp(swell(t) * 1.4), i + p * 5, p * 9 + i, i % 3, 1); }
  { const age = t - BREAK - .12; if (age > 0 && age < 1.5) for (let i = 0; i < 140; i++) { const life = .8 + .6 * rnd(i + 950); if (age > life) continue; const x0 = LEFT + WIDTH * rnd(i + 951), y0 = mix(420, 700, rnd(i + 952)); coin(k, x0 + (x0 - 300) * .8 * slow(age, 1.6), y0 - (330 + 460 * rnd(i + 953)) * age + 1050 * age * age, 24 + 26 * rnd(i + 954), i + age * 4, age * (6 + 5 * rnd(i + 5)) + i, i % 3, ease(age, 0, .08)); } }
  rain(k, t, FALL + .15, 3.15, 30, 330, 26, 500); rain(k, t, RISE + .1, BURST, 26, -360, 26, 600); rain(k, t, CLONK + .3, RISE, 16, 760, 25, 700); rain(k, t, 7.75, WAVE, 20, 430, 27, 800); rain(k, t, BREAK + .3, HOME_AT + .05, 44, 560, 28, 860);
  flush();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say, make }: Sounds) {
  /** Coins against coins: bright, very short, each a little different; `n` of them over `long`. */
  const gold = (when: number, long: number, n: number, how: number, seed: number) => make(when, (rate) => { const d = new Float32Array(Math.round(rate * (long + .25))); for (let i = 0; i < n; i++) { const at = Math.round(rate * long * ((i + rnd(i + seed)) / n)), f = 2300 + 2400 * rnd(i + seed + 1), v = .25 + .5 * rnd(i + seed + 2), len = Math.round(rate * .16); for (let j = 0; j < len && at + j < d.length; j++) { const s = j / rate; d[at + j] += v * (Math.sin(s * 6.283 * f) + .6 * Math.sin(s * 6.283 * f * 1.51) + .35 * Math.sin(s * 6.283 * f * 2.34)) * Math.exp(-s * (44 + 20 * rnd(i))) * Math.min(1, s * 1500) * .5; } } return d; }, how);
  say(1000, 1.02, .8, 1); gold(1.05, .5, 5, .1, 1); gold(FALL, 1.3, 60, .26, 20); thud(FALL, 120, 60, .2, .3);
  wind(FALL + .1, 1.2, { kind: "bandpass", tone: [[0, 900], [1, 280]], loud: [[.3, .3], [.8, .15]], q: .7, pan: [0, 0] });
  gold(CLONK, .05, 2, .5, 90); thud(CLONK, 260, 180, .06, .16); gold(CLONK + .4, 2.9, 90, .2, 100); say(999, LIKE - .02, .8, 1);
  HOPS.forEach(([at, long], i) => { thud(at + long, 110, 62, .13, .24 + .03 * i); gold(at + long, .2, 8, .2, 200 + 20 * i); });
  wind(RISE - .05, 1.3, { deep: true, kind: "lowpass", tone: [[0, 220], [.7, 1500], [1, 500]], loud: [[.2, .4], [.7, .6]] }); gold(RISE, 1, 60, .28, 300); thud(RISE, 90, 50, .25, .45);
  for (let i = 0; i < 9; i++) thud(7 + i * .11, 150 + 9 * i, 110, .06, .1);
  thud(BURST, 85, 38, .45, .65); gold(BURST, 1.1, 80, .34, 400); [0, 1, 2, 3].forEach((i) => wind(BURST + .16 + .12 * i, .2, { kind: "bandpass", tone: [[0, 500], [1, 1300]], loud: [[.3, .22]], q: .9, pan: [i % 2 ? .4 : -.4, 0] }));
  say(1000, BURST + .62, 1, 1); gold(7.9, .8, 22, .15, 500);
  wind(GATHER + .1, 1.3, { deep: true, kind: "lowpass", tone: [[0, 110], [.7, 620], [1, 420]], loud: [[.5, .6], [.9, .4]] }); gold(WAVE - .1, BREAK - WAVE + .3, 190, .3, 600); wind(WAVE, BREAK - WAVE + .4, { kind: "bandpass", tone: [[0, 380], [.35, 1150], [.8, 900], [1, 420]], loud: [[.3, .32], [.8, .3]], q: .6, pan: [-.6, .5] });
  thud(BREAK + .36, 88, 40, .45, .6); gold(BREAK + .3, 1.3, 90, .34, 900); say(1000, 11.05, .6, 1.05);
}

/** Gimmighoul has a card of its own, so here it is quicker. */
export const gholdengo: Movie = quicker({ end: END, card: CARD, art: { ...ART, x0: -230, x1: 964 }, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [1000, 999], net: [48, 60], programs: { home: REST, land: LANDS, ghol: unbound(GHOL.shader), box: unbound(CHEST.shader), gimmi: unbound(GIMMI.shader), bits: PIECES }, paint, score }, 3.0, 7.1, .95);
