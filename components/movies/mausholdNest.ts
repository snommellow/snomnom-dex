// Maushold, Paldea Evolved 226. A whole household in one tree, every one of them busy with something round.
// The berry jumps out of the paws that were showing it off, and the whole nest has to play along: off one head, off the red cap, off the one with its back to us, down into the great mushroom - which gives, and gives, and throws it up through the leaves. It rains blossoms, every head follows, and it comes down in the very paws it left.
// All of them, the berry, the blossoms and leaves are the card's own; only the nest behind them was filled in.
import { bump, clamp, ease, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4, STILL = END - 1.95, S = 2.6;
/** Where the berry touches something: when, and where its middle is. */
const TOSS = 1.5, HITS = [[TOSS, 274.6, 339.4], [2.35, 384, 262], [3.2, 604, 258], [4.12, 416, 458], [5.02, 190, 730]], UP = 5.72, CATCH = 7.8, LEAF = 6.72;
const SPIN = [1.2, 2.6, -2.2, -3, 7.683];
const throwOf = (t: number, a: number[], b: number[], g: number) => { const T = b[0] - a[0], s = t - a[0]; return [a[1] + (b[1] - a[1]) * (s / T), a[2] + ((b[2] - a[2]) / T - g * T / 2) * s + g * s * s / 2]; };
/** How far the great mushroom is pressed down: deep and slow, then it lets go. */
const press = (t: number) => (t < UP ? .30 * ease(t, HITS[4][0], UP - .18) : .30 * Math.exp(-(t - UP) * 4.2) * Math.cos((t - UP) * 15));
function berry(t: number): number[] {
  if (t <= TOSS) { const dip = bump(t, 1.05, 1.32, 1.36, TOSS); return [274.6, 339.4 + 7 * dip, 0]; }
  let turned = 0; for (let i = 0; i < 4; i++) { const a = HITS[i], b = HITS[i + 1]; if (t < b[0]) { const [x, y] = throwOf(t, a, b, 1500); return [x, y, turned + SPIN[i] * (t - a[0]) / (b[0] - a[0])]; } turned += SPIN[i]; }
  if (t < UP) return [190, 730 + 137 * press(t), turned];
  if (t < CATCH) { const [x, y] = throwOf(t, [UP, 190, 730 + 137 * press(UP)], [CATCH, 274.6, 339.4], 760); return [x, y, turned + SPIN[4] * (t - UP) / (CATCH - UP)]; }
  return [274.6, 339.4 + 9 * Math.exp(-(t - CATCH) * 7) * Math.sin((t - CATCH) * 17), 0];
}
/** What gives when something lands on it: down, up again, and still. */
const give = (t: number, at: number, how: number) => (t < at ? 0 : how * Math.exp(-(t - at) * 5) * Math.sin((t - at) * 17));

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [TOSS, 290, 380, 330], [3, 470, 370, 356], [4.1, 430, 480, 356], [5, 260, 545, 350], [UP, 235, 550, 345], [LEAF, 300, 390, 372], [CATCH, 300, 390, 350], [8.8, 367, 440, 384], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [TOSS - .1, 315, 275, 470], [2.35, 400, 245, 510], [3.15, 480, 270, 540], [4.1, 420, 430, 540], [4.95, 285, 670, 470], [UP, 255, 690, 445], [LEAF - .1, 320, 225, 610], [CATCH - .1, 325, 285, 470], [8.7, 367, 345, 650], [STILL, 367, 330, 645]], .32));

/* ---------- The tree ---------- */
const LANDS = landOf(CARD, 30, `uniform vec3 hit_[6]; uniform float sleep_; float near(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.35,length((p-c)/r)); }`, `
  vec2 q=p;
  /* What it lands on gives, leaves and all; the leaves above stir */
  for(int i=0;i<6;i++){ vec2 d=p-hit_[i].xy; q.y-=hit_[i].z*exp(-dot(d,d)/7200.); }
  float top=smoothstep(150.,60.,p.y); q.x+=env*top*2.4*sin(T*1.3+p.x*.021); q.y+=env*top*1.3*sin(T*1.7+p.x*.034);
  /* Those asleep under the root breathe */
  float a=near(p,vec2(425.,800.),vec2(130.,100.)), b=near(p,vec2(600.,720.),vec2(120.,130.)); q.y+=a*sleep_*(860.-p.y)*.030+b*sin(T*1.5+1.)*env*(800.-p.y)*.016;
  return land(q);`, "vec3(.10,.24,.20)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2560, 2160];
const cell = (part: Cell["part"], at: Cell["at"]): Cell => ({ part, at, s: S });
/** Each: back (foot, belly, head), two ears, a paw, a tail. */
const MICE = posesOf([
  rigOf(cell([0, 0, 509, 556], [99.2, 177.7]), [[[210, 384, 34], [210, 344, 38], [221, 277, 50]], [[190, 246, 26], [148, 212, 36]], [[238, 240, 24], [257, 212, 34]], [[213, 352, 20], [230, 343, 22]], [[205, 366, 16], [205, 378, 16]]]),
  rigOf(cell([900, 0, 603, 605], [260, 104.3]), [[[336, 316, 30], [342, 292, 34], [372, 226, 48]], [[340, 186, 26], [310, 150, 40]], [[420, 226, 26], [454, 234, 38]], [[326, 274, 18], [312, 260, 20]], [[336, 302, 16], [336, 312, 16]]]),
  rigOf(cell([1800, 0, 320, 364], [316.9, 273.1]), [[[367, 403, 30], [367, 378, 32], [361, 332, 36]], [[388, 326, 20], [412, 304, 30]], [[372, 304, 14], [381, 288, 18]], [[346, 379, 14], [332, 371, 14]], [[390, 396, 10], [410, 380, 12]]]),
  rigOf(cell([0, 980, 595, 610], [466.9, 281.5]), [[[569, 506, 34], [566, 474, 38], [563, 410, 46]], [[534, 366, 26], [502, 338, 38]], [[596, 378, 44], [640, 366, 66]], [[526, 450, 14], [508, 444, 16]], [[528, 482, 9], [492, 472, 14]]]),
  rigOf(cell([1050, 980, 413, 366], [332.7, 463.1]), [[[415, 594, 34], [415, 558, 38], [417, 515, 38]], [[386, 505, 20], [362, 494, 30]], [[448, 505, 20], [466, 494, 30]], [[448, 566, 16], [464, 558, 20]], [[404, 578, 12], [402, 588, 12]]]),
  rigOf(cell([1560, 980, 610, 983], [90.8, 500.4]), [[[193, 867, 90], [198, 706, 50], [210, 610, 50]], [[176, 578, 28], [140, 556, 46]], [[246, 574, 28], [274, 554, 46]], [[232, 672, 20], [220, 676, 22]], [[270, 686, 10], [306, 640, 18]]]),
], [[1, 1], [2, 1], [2, 1], [1, 1], [1, 1]], SHEET, "c.rgb*=1.+.10*mood.x;");
MICE.shader[0] = MICE.shader[0].replace("uniform float face;", "uniform float face; uniform vec2 squash;").replace("p.x*=face;", "p.x*=face*(1.+(1.-squash.x)*.62*smoothstep(-260.,0.,p.y-squash.y)); p.y=squash.y+(p.y-squash.y)*squash.x;");
const BELLY = [[210, 344, 384], [342, 292, 316], [367, 378, 403], [566, 474, 506], [415, 558, 594], [198, 706, 867]];
/** When each is hit, or catches; when it jumps for joy. */
const HIT = [CATCH, 0, HITS[1][0], HITS[2][0], HITS[3][0], 0], JOY = [8.12, 8.3, 8.2, 8.4, 8.5, 0];
const THINGS: Figure[] = [{ sheet: [2300, 0, 187, 196], part: [238.8, 301.9, 71.9, 75.4], foot: [274.6, 339.4] }, { sheet: [1800, 640, 334, 171], part: [48.5, 812.7, 128.5, 65.8], foot: [110, 875] }];
const THING = figuresOf(SHEET, "");
const PIECES = piecesOf(128, 4, [512, 256]);

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, [bx, by, br] = berry(t);
  const hits = [...HITS.slice(1, 4).map(([at, x, y]) => [x, y + 60, give(t, at, 7)]), [190, 800, 16 * press(t)], [250, 95, give(t, LEAF - .12, -16)], [230, 385, give(t, CATCH, 8)]].flat();
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sleep_: env * Math.sin(t * 1.35), "hit_[0]": hits });
  gl.enable(gl.BLEND); if (whole >= 1) return; gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const on = ease(t, 1.2, 1.7) * (1 - ease(t, CATCH + .5, STILL - .2)), thing = (who: number, more: object) => k.net(programs.thing, { H: 5, M: 1, ink: 0, res, cam, T: t, who, ...THINGS[who], pose: [0, 0, 1, 0], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0, ...more });
  const mouse = (i: number) => {
    const [x, y, foot] = BELLY[i], air = env * Math.sin(t * 1.9 + i * 1.3), late = (d: number) => berry(t - d), [lx, ly] = late(.07 + .02 * i), side = clamp((lx - x) / 260, -1, 1) * on, high = clamp((y - 70 - ly) / 300, -1, 1) * on;
    const hop = (at: number) => { const s = (t - at) / .34; return at && s > 0 && s < 1 ? 4 * s * (1 - s) : 0; }, jump = 30 * hop(JOY[i]) + 17 * hop(JOY[i] + .42), land = JOY[i] ? give(t, JOY[i] + .34, .06) + give(t, JOY[i] + .76, .05) : 0, ready = JOY[i] ? .10 * bump(t, JOY[i] - .16, JOY[i] - .03, JOY[i], JOY[i] + .1) : 0;
    const hit = HIT[i] ? give(t, HIT[i], i === 0 ? .13 : .24) : 0, toss = i === 0 ? .12 * bump(t, 1.05, 1.32, 1.36, TOSS + .02) - .09 * bump(t, TOSS, TOSS + .1, TOSS + .15, TOSS + .5) : 0, down = i === 5 ? press(t) : 0, squash = 1 - hit - toss - ready - land - down + .012 * air;
    // Ears follow: they fly up when it goes down
    const fling = (HIT[i] ? give(t - .06, HIT[i], .8) : 0) + (i === 5 ? 1.3 * (press(t) - press(t - .09)) * 3 : 0) + .012 * (jump - (30 * (((s) => (s > 0 && s < 1 ? 4 * s * (1 - s) : 0))((t - .08 - JOY[i]) / .34)))) * (JOY[i] ? 1 : 0), chew = i === 1 ? env * .035 * Math.sin(t * 9) * (1 - ease(t, 6, 6.3) * (1 - ease(t, 8, 8.6))) : 0, flick = env * .10 * Math.max(0, Math.sin(t * 2.3 + i * 2.1)) ** 9 * Math.sin(t * 24);
    const tilt = i === 2 ? .16 * high : .12 * side * (1 - .3 * high);
    const how: Sway = (l, j) => {
      if (j === 0) return 0;
      if (l === 0) return j === 2 ? tilt + chew + .02 * air + (HIT[i] ? give(t, HIT[i], .10) * (i % 2 ? 1 : -1) : 0) : i === 5 ? 0 : .3 * tilt + .012 * air;
      if (l === 1) return (i === 2 ? .5 : 1) * (fling * .5 + flick) - .03 * air; if (l === 2) return i === 3 ? -.10 * fling + .5 * give(t, HIT[3], .3) + .012 * air : (i === 2 ? .5 : -1) * (fling * .5) + .03 * air;
      if (l === 3) return i === 0 ? .35 * toss * 4 - .22 * high * on * bump(t, UP, UP + .5, CATCH - .1, CATCH + .3) : .10 * air * (i === 1 ? .3 : 1) - .3 * fling;
      return .12 * env * Math.sin(t * 2.6 + i) + fling * .6;
    };
    MICE.draw(k, programs.mice, i, i, 0, { pose: [x, foot + (y - foot) * 1 - jump, 1 / S, 0], squash: [squash, foot - y], face: 1, alpha: gone, T: t, mood: [0, 0, 0, 0] }, how);
  };
  /* The berry lies behind the paws that hold it; on its way it is before all of them */
  const flying = t > TOSS + .16 && t < CATCH - .10, quick = t < TOSS || t > CATCH ? 0 : 1; const bite = clamp(HITS.slice(1, 4).reduce((s, [at]) => s + .22 * Math.exp(-(((t - at) / .06) ** 2)), 0) + (t > HITS[4][0] && t < UP ? .10 + .12 * bump(t, HITS[4][0], HITS[4][0] + .06, HITS[4][0] + .1, HITS[4][0] + .4) : 0) + .15 * Math.exp(-(((t - CATCH - .05) / .07) ** 2)));
  const lift = ((s: number) => (s > 0 && s < 1 ? 4 * s * (1 - s) : 0)), carried = 30 * lift((t - JOY[0]) / .34) + 17 * lift((t - JOY[0] - .42) / .34);
  const ball = () => thing(0, { pose: [bx - 274.6, by - 339.4 - carried * (1 - quick), 1, br], stretch: [1 + bite * .6, 1 - bite] });
  mouse(1); if (!flying) ball(); mouse(0); mouse(2); mouse(4); mouse(3); mouse(5); thing(1, { pose: [0, 0, 1, 0], stretch: [1, 1 + .025 * env * Math.sin(t * 2.2) - .10 * press(t)] }); if (flying) ball();

  /* Blossoms and leaves: a few wherever it lands, and a rain of them from the leaves above */
  k.clear();
  HITS.slice(1).forEach(([at, x, y], h) => { const from = h === 3 ? UP : at; for (let i = 0; i < 7; i++) { const s = t - from - .01 * i, n = h * 20 + i; if (s < 0 || s > 1.3) continue; const a = -Math.PI * (.12 + .76 * rnd(n)), v = 120 + 150 * rnd(n + 3), sl = (1 - Math.exp(-2.2 * s)) / 2.2; piece(k, x + Math.cos(a) * v * sl * 1.3, y + 38 + Math.sin(a) * v * sl * 1.5 + 95 * s * s, 8 + 6 * rnd(n + 5), rnd(n) * 6 + s * (rnd(n + 1) - .5) * 5, s * 3 * rnd(n + 2), [4, 0, 3, 4, 1, 4, 3][i], gone * ease(s, 0, .08) * (1 - ease(s, .85, 1.3))); } });
  for (let i = 0; i < 64; i++) { const s = t - LEAF + .14 - .55 * rnd(i + 7) * rnd(i + 70), life = 1.9 + .8 * rnd(i + 11); if (s < 0 || s > life) continue; const x0 = 60 + 600 * rnd(i * 3 + 1), near = .7 + .6 * rnd(i + 5), y0 = 40 + 70 * rnd(i + 2); piece(k, x0 + (x0 - 250) * .12 * s + 24 * near * Math.sin(s * 2.4 + i), y0 + near * (70 * s + 105 * s * s / (1 + .45 * s)), (8 + 8 * rnd(i + 9)) * near, i + s * 1.6 * (rnd(i + 4) - .5) + .5 * Math.sin(s * 2.4 + i + 1), 1.1 * Math.sin(s * 3 + i), [0, 4, 3, 1, 4, 2, 4][i % 7], gone * ease(s, 0, .12) * (1 - ease(s, life - .5, life)) * (1 - ease(t, STILL - .5, STILL))); }
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: a bounce, each a little higher; the great mushroom; leaves; little jumps. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  wind(.6, 3, { kind: "lowpass", tone: [[0, 500], [1, 640]], loud: [[.4, .07], [.8, .05]] }); say(925, 1.0, .35, .7);
  thud(TOSS, 230, 170, .08, .25); HITS.slice(1, 4).forEach(([at, x], i) => { thud(at, 170 + 34 * i, 104 + 20 * i, .16, .55); ring(at + .01, [523, 659, 784][i], .05, .35, (x - 367) / 500); wind(at, .35, { kind: "bandpass", tone: [[0, 1500], [1, 2300]], loud: [[.1, .10], [.5, .03]], pan: [(x - 367) / 500, (x - 367) / 500] }); });
  thud(HITS[4][0], 130, 62, .5, .8); wind(HITS[4][0] + .05, .62, { deep: true, tone: [[0, 120], [1, 210]], loud: [[.3, .3], [.9, .45]], pan: [-.4, -.4] });
  thud(UP, 110, 165, .3, .8); wind(UP, 1.3, { kind: "bandpass", tone: [[0, 380], [.5, 900], [1, 700]], loud: [[.12, .42], [.6, .16]], pan: [-.4, 0] });
  wind(LEAF - .1, 1.1, { kind: "highpass", tone: [[0, 1700], [1, 2500]], loud: [[.08, .34], [.4, .13]] }); wind(LEAF + .5, 2.4, { kind: "highpass", tone: [[0, 2600], [1, 3200]], loud: [[.3, .07], [.7, .04]] });
  thud(CATCH, 190, 120, .15, .6); ring(CATCH + .01, 1047, .05, .5, -.2); JOY.forEach((at, i) => { if (at) { thud(at + .34, 210 + 14 * i, 150, .07, .22); thud(at + .76, 200 + 14 * i, 150, .06, .16); } }); say(925, 8.15, .5, 1);
}

export const mausholdNest: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .35 * bump(t, HITS[4][0], HITS[4][0] + .03, HITS[4][0] + .1, HITS[4][0] + .4), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [925], net: [50, 50], programs: { home: REST, land: LANDS, mice: MICE.shader, thing: THING, bits: PIECES }, paint, score };
