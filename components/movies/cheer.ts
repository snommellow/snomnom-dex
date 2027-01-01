// Plusle (193) and Minun (194), Paradox Rift: two cards, one living room. Put side by side, sofa, table and pizza box run on from one into the other, and both of them cheer with sparks in their paws.
// So here it is one room. One throws its spark across the table, the other throws it back, quicker every time, and everything on the table jumps along. Then the light goes, both hop to the middle, and where plus meets minus it goes off.
// Both cards have the same movie, each from its own end of the table. `q` in the room is a place on both cards together: Minun's card begins 674 further on.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece as laid, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.7, WIDE = 674;
/* ---------- When ---------- */
/** From, to: who it belongs to throws first, then the other one, and so on. */
const THROWS = [[1.64, 2.42], [2.92, 3.62], [3.98, 4.56], [4.84, 5.36]], HOPS = [[5.56, 5.98], [6.0, 6.42]], LEAP = 6.92, BANG = 7.3, DOWN = 8.62, HOME_AT = END - 2.12;
/** When the table jumps, and how hard. */
const HITS = [[2.42, .55], [3.62, .75], [4.56, .9], [5.36, 1], [5.98, .35], [6.42, .4], [BANG, 1.75], [DOWN, .8]];
/** How far along the table the camera is: 0 at our end, 1 at the other. */
const along = path(soften([[0, 0], [1.66, 0], [2.36, 1], [2.98, 1], [3.58, 0], [4.0, 0], [4.52, .94], [4.86, .92], [5.34, .14], [5.95, .5], [8.1, .5], [9.25, 0], [END, 0]], .17));

const SHEET: [number, number] = [2040, 2752];
/* Dark: only the sparks still glow, and what stands near them. */
const LIGHT = `uniform float dark; uniform vec4 glow_[4];
vec3 lit(vec3 c, vec2 w){ if(dark<.002) return c; vec3 l=vec3(.24,.20,.36); for(int i=0;i<4;i++){ vec2 d=(w-glow_[i].xy)/glow_[i].z; l+=(i<2?vec3(1.,.66,.58):vec3(.66,.82,1.))*exp(-dot(d,d))*.6; } return c*mix(vec3(1.),min(l,vec3(1.04)),dark); }`;
const LANDS = landOf(CARD, 30, `uniform sampler2D O; uniform vec4 off_, boys_; ${LIGHT}
float near_(vec2 q, vec2 c, vec2 r){ return smoothstep(1.,.25,length((q-c)/r)); }
vec3 room(vec2 q){ return texture(O,(clamp(q,vec2(31.),vec2(1377.,871.))-30.)/vec2(1348.,842.)).rgb; }
vec3 moved(vec2 q){
  /* The boys bounce on the sofa, the balloons after them, and the flags swing. */
  q.y+=boys_.x*near_(q,vec2(566.,150.),vec2(150.,200.))+boys_.y*near_(q,vec2(842.,170.),vec2(150.,200.))-boys_.x*.5*near_(q,vec2(340.,290.),vec2(95.,85.))-boys_.y*.6*near_(q,vec2(1040.,260.),vec2(120.,120.));
  q.x+=boys_.x*.5*near_(q,vec2(620.,80.),vec2(80.,90.));
  float f=smoothstep(36.,120.,q.y)*smoothstep(215.,150.,q.y); q.x+=f*(boys_.z*smoothstep(330.,250.,q.x)+boys_.w*smoothstep(1180.,1250.,q.x))*(1.+.35*sin(q.x*.06));
  return room(q); }`, `vec2 q=p+off_.xy; vec3 c; if(abs(off_.z)<3.) c=moved(q); else { c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=moved(q+vec2(off_.z*((float(i)+.5+j*.9)/9.-.5),0.)); c/=9.; } return lit(c,p);`, "vec3(.30,.20,.10)");

/* ---------- Who and what, cut out of the two cards ---------- */
const LOOK = `vec2 n=u*vec2(${SHEET[0]}.,${SHEET[1]}.); float own_=max(smoothstep(165.,140.,length(n-orbs_.xy)),smoothstep(165.,140.,length(n-orbs_.zw))); c.rgb=mix(lit(c.rgb,w),c.rgb*(1.+.05*dark*own_),own_); if(w.y<30.) c.a=0.;`, MORE = `uniform vec4 orbs_; ${LIGHT}`;
const rig = (cell: Cell, ways: [number, number, number][][], hang: [number, number, number?][]) => posesOf([rigOf(cell, ways)], hang, SHEET, LOOK, MORE);
const P: Cell = { part: [0, 0, 954, 1107], at: [45, 49.23], s: 2.08 }, M: Cell = { part: [0, 1115, 1190, 1011], at: [904.23, 146.15], s: 2.08 };
const PLUSLE = rig(P, [
  [[295, 572, 56], [275, 485, 84], [272, 425, 74]], [[276, 405, 84], [286, 345, 104], [292, 285, 84]], [[205, 250, 26], [185, 165, 46], [142, 66, 36]], [[352, 272, 24], [402, 217, 36], [466, 165, 30]],
  [[212, 410, 22], [175, 388, 38], [134.5, 356, 84]], [[345, 425, 20], [378, 408, 36], [416, 398.5, 84]], [[345, 490, 34], [370, 465, 28], [386, 455, 20]], [[220, 508, 20], [198, 520, 36], [180, 526, 46]]],
  [[1, 1], [2, 1.2], [2, 1.15, 1], [2, 1.15, 1], [2, 1.1], [2, 1.1], [1, 1.05], [1, 1.05]]);
const MINUN = rig(M, [
  [[1104, 612, 54], [1090, 547, 86], [1104, 492, 76]], [[1110, 478, 84], [1120, 420, 104], [1125, 362, 84]], [[1109, 330, 24], [1164, 250, 46], [1246, 162, 34]], [[1251, 388, 26], [1322, 394, 42], [1380, 450, 44], [1440, 492, 36]],
  [[1052, 508, 20], [1026, 494, 36], [1002, 471, 92]], [[1160, 530, 20], [1182, 536, 36], [1199.5, 540.5, 88]], [[1172, 592, 18], [1176, 606, 24], [1177, 622, 22]]],
  [[1, 1], [2, 1.2], [2, 1.15, 1], [2, 1.15, 1], [2, 1.1], [2, 1.1], [1, 1.02]]);
const ORBS = [[186, 638, 772, 726], [203, 1791, 614, 1935]], BACKS = [[275, 485], [1090, 547]];
/** What stands on the table, and the popcorn: where it stands, how light it is, and whether it is nearer than they are. */
const thing = (part: [number, number, number, number], at: [number, number], light: number, front = false, sofa = false) => { const x = at[0] + part[2] / 4.16, y = at[1] + part[3] / 2.08, h = part[3] / 2.08; return { rig: rig({ part, at, s: 2.08 }, [[[x, y, 200], [x, y - h * .12, 200], [x, y - h, 200]]], [[1, 1]]), foot: [x, y - h * .12], light, front, sofa }; };
const THINGS = [thing([1628, 2134, 130, 210], [635, 285.38], .8, false, true), thing([862, 2134, 225, 314], [548.46, 375], .9), thing([0, 2576, 230, 174], [57.69, 466.92], .8), thing([1436, 2134, 184, 211], [834.23, 394.23], 1), thing([1766, 2134, 198, 188], [676.54, 445.77], .8), thing([1095, 2134, 333, 270], [443.08, 510.77], .7, true), thing([1198, 1115, 786, 534], [702.31, 501.54], .55, true)];
const ORB = [{ rig: rig({ part: [442, 2134, 412, 412], at: [0, 0], s: 2.34 }, [[[88, 150, 200], [88, 88, 200], [88, 20, 200]]], [[1, 1]]) }, { rig: rig({ part: [0, 2134, 434, 434], at: [0, 0], s: 2.34 }, [[[92.7, 150, 200], [92.7, 92.7, 200], [92.7, 20, 200]]], [[1, 1]]) }];
/** The papers in the air, where they were painted: x, y, size. */
const PAPERS = [[295.2, 117.3, 19.3], [513.7, 730.8, 81], [942.1, 839.4, 88.1], [1301.7, 279.4, 28.4], [1308.6, 209.5, 23], [1000.9, 142.3, 28.8]];
const PIECES = piecesOf(200, 3, [600, 400], "", false, LIGHT);
let FACES: number[][] = [];
const piece = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a: number) => laid(k, x, y, size * Math.sqrt(a) * FACES.reduce((m, [fx, fy, fr]) => m * ease(Math.hypot(x - fx, y - fy), fr, fr * 1.3), 1), turn, over, kind, a > .01 ? 1 : 0);

/** Thrown up by the table: up, down, and once more a little. */
const toss = (t: number, light: number, i: number) => {
  let y = 0, turn = 0;
  for (const [at, how] of HITS) { const a = t - at - .018 * i; if (a < 0 || a > 1.6) continue; const v = 330 * how * light, g = 1500, one = 2 * v / g, b = a - one, w = v * .34, two = 2 * w / g; if (a < one) { y -= v * a - g * a * a / 2; turn += .2 * how * light * Math.sin(a / one * Math.PI) * (i % 2 ? 1 : -1); } else if (b < two) { y -= w * b - g * b * b / 2; turn -= .05 * how * Math.sin(b / two * Math.PI) * (i % 2 ? 1 : -1); } }
  return [y, turn];
};

function movieOf(side: 0 | 1): Movie {
  /** Which way the other one is. */
  const dir = side ? -1 : 1, rigs = [PLUSLE, MINUN], offAt = (t: number) => (side ? WIDE : 0) + dir * WIDE * along(t)[0];
  const shots = (wide: number) => (wide < 1
    ? soften([[.95, 367, 451, 386], [1.6, side ? 372 : 380, 436, 380], [2.9, 367, 430, 380], [5.4, 367, 430, 386], [LEAP, 367, 450, 378], [BANG, 367, 370, 386], [8.2, 367, 380, 386], [HOME_AT, 367, 451, 386]], .34)
    : soften([[.95, 367, side ? 400 : 300, 650], [1.6, 367, side ? 400 : 316, 656], [2.4, 367, side ? 330 : 390, 650], [3.0, 367, side ? 330 : 390, 650], [3.6, 367, side ? 395 : 330, 640], [4.5, 367, side ? 340 : 390, 634], [5.36, 367, 400, 656], [LEAP - .1, 367, 410, 620], [BANG, 367, 300, 650], [BANG + .6, 367, 300, 656], [DOWN, 367, side ? 400 : 330, 656], [HOME_AT, 367, side ? 400 : 300, 656]], .3));
  /** Where each of the two is (away from where it was painted), how it leans, and what its arms and ears do. */
  const body = (who: 0 | 1, t: number) => {
    const ours = who === side, way = who ? -1 : 1, late = ours ? 0 : .05;
    let x = 0, y = 0, lean = 0, arm = 0, ear = 0, duck = 0;
    // A small cheer before the first throw; the other one is at it already when we come.
    const beat = ours ? bump(t, 1.02, 1.16, 1.2, 1.4) : 0; y -= 20 * beat; arm += .22 * beat;
    for (const [i, [a, b]] of THROWS.entries()) {
      const throws = (i % 2 === 0) === ours, big = .8 + .16 * i;
      if (throws) { const wind = bump(t, a - .36, a - .1, a - .06, a + .06), go = bump(t, a - .05, a + .08, a + .16, a + .46); duck += 15 * wind * big; y -= 46 * big * bump(t, a - .04, a + .14, a + .16, a + .36); lean += way * (-.09 * wind + .12 * go); arm += -.35 * wind + .6 * go; ear += -.16 * go + .14 * bump(t, a + .32, a + .42, a + .46, a + .72); }
      else { const hit = bump(t, b - .03, b + .06, b + .1, b + .46), ready = bump(t, b - .36, b - .12, b - .06, b + .02); x -= way * 24 * big * hit; duck += 14 * hit * big; lean -= way * .12 * big * hit; arm += .4 * ready - .28 * hit; ear += .3 * big * hit - .12 * bump(t, b + .34, b + .5, b + .54, b + .8); }
    }
    for (const [i, [a_, b_]] of HOPS.entries()) { const a = a_ + late, b = b_ + late, p = clamp((t - a) / (b - a)); x += way * 100 * ease(t, a, b); y -= 52 * 4 * p * (1 - p) * (t > a && t < b ? 1 : 0); duck += 13 * bump(t, a - .1, a - .01, a, a + .08) + 13 * bump(t, b - .03, b + .05, b + .07, b + .2); ear += .22 * (bump(t, a, a + .14, a + .18, b) - bump(t, b - .02, b + .08, b + .1, b + .26)); }
    const low = bump(t, 6.5, LEAP - .08, LEAP - .04, LEAP + .1); duck += 26 * low; lean -= way * .1 * low; arm -= .4 * low; ear += .25 * low;
    // Up, against each other, and thrown back all the way home.
    if (t > LEAP) { const up = ease(t, LEAP, BANG), p = clamp((t - BANG) / (DOWN - BANG)), top = who ? 150 : 88; x += way * 48 * up; if (t < BANG) y -= top * Math.sin(up * Math.PI / 2); else { const g = 1 - p; x *= 1 - ease(p, 0, .92) * .999; if (p >= 1) x = 0; y -= (top * (1 - p * p) + (who ? 40 : 46) * 4 * p * (1 - p)) * (g > 0 ? 1 : 0); lean -= way * .26 * bump(p, 0, .22, .4, .95); arm += .75 * bump(p, -.05, .12, .55, 1); ear += -.3 * bump(p, .3, .6, .7, 1); } lean += way * .1 * bump(t, LEAP, LEAP + .15, BANG - .06, BANG + .02); arm += .55 * bump(t, LEAP, BANG - .1, BANG, BANG + .1); ear += .4 * bump(t, LEAP, LEAP + .16, BANG - .04, BANG + .12); duck += 20 * bump(t, DOWN - .03, DOWN + .07, DOWN + .1, DOWN + .36); ear += .24 * bump(t, DOWN, DOWN + .1, DOWN + .14, DOWN + .4); }
    const live = frame(t, END, k0, true).env * (ours ? 1 : 1), still = t > LEAP ? ease(t, DOWN, DOWN + .5) : 1; lean += .018 * live * Math.sin(t * 5.2 + who) * still; arm += .1 * live * Math.sin(t * 7.4 + who * 2) * still; ear += .05 * live * Math.sin(t * 5.2 - 1 + who);
    arm = .2 * Math.tanh(arm * 2.2);
    return { x, y: y + duck, lean, arm, ear, duck };
  };
  const k0 = (_: number): number[] => [367, 451, 656, 0];
  /** Where its two sparks are then, and its head. */
  const placeOf = (who: 0 | 1, t: number, x: number, y: number) => { const b = body(who, t), dx = x - BACKS[who][0], dy = y - BACKS[who][1]; return [BACKS[who][0] + b.x + dx * Math.cos(b.lean) - dy * Math.sin(b.lean), BACKS[who][1] + b.y + dx * Math.sin(b.lean) + dy * Math.cos(b.lean)]; };
  const PAWS = [[[134.5, 356], [416, 398.5]], [[1002, 471], [1199.5, 540.5]]];

  function paint(k: Kit, t: number) {
    const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), off = offAt(t), rush = (offAt(t + .012) - offAt(t - .012)) * .6;
    const dark = .9 * ease(t, 5.5, 6.7) * (1 - ease(t, BANG - .01, BANG + .07)), charge = ease(t, 5.6, LEAP), jump = (light: number, i: number) => toss(t, light, i);
    const glow = [0, 1].flatMap((who) => PAWS[who].flatMap(([x, y]) => { const [a, b] = placeOf(who as 0 | 1, t, x, y); return [a - off, b, (120 + 90 * charge) * (1 + .07 * Math.sin(t * 23 + x)), 0]; }));
    const [b1] = jump(.62, 1), [b2] = jump(.7, 3), swing = HITS.reduce((s, [at, how]) => { const a = t - at; return a < 0 ? s : s + how * 9 * Math.exp(-a * 1.7) * Math.sin(a * 9) * ease(a, 0, .1); }, 0) * (1 - ease(t, HOME_AT - .5, HOME_AT - .05)) + 2.4 * env * Math.sin(t * 1.9);
    gl.disable(gl.BLEND);
    k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, dark, "glow_[0]": glow, off_: [off, 0, rush, 0], boys_: [-b1 * .8 + 2.2 * env * Math.max(0, Math.sin(t * 7)), -b2 * .8 + 2.2 * env * Math.max(0, Math.sin(t * 7 + 1)), swing, -swing] });
    gl.enable(gl.BLEND); if (whole >= 1) return;
    const plain = { face: 1, alpha: 1 - whole, T: t, dark, "glow_[0]": glow, orbs_: [-999, -999, -999, -999] };
    FACES = [[...placeOf(0, t, 300, 335), 100], [...placeOf(1, t, 1125, 420), 108]].map(([x, y, r]) => [x - off, y, r]);
    const table = (front: boolean) => THINGS.forEach((it, i) => { if (it.front !== front) return; const [y, turn] = it.sofa ? [jump(.62, 1)[0] * .7, jump(.62, 1)[1] * .5] : jump(it.light, i); it.rig.draw(k, programs.thing, 0, 0, 0, { ...plain, pose: [it.foot[0] - off, it.foot[1] + y, 1 / 2.08, turn] }); });
    table(false);
    for (const who of (side ? [0, 1] : [1, 0]) as (0 | 1)[]) {
      const b = body(who, t), sway: Sway = who === 0
        ? (l, j) => (l === 0 ? (j === 2 ? .05 : 0) * Math.sin(t * 5) * env + (j === 2 ? .004 * b.duck : 0) : l === 1 ? -b.lean * .5 * (j === 1 ? 1 : .3) : l === 2 ? -b.ear * (j === 1 ? .7 : 1.1) : l === 3 ? b.ear * (j === 1 ? .7 : 1.1) : l === 4 ? b.arm * .8 * (j === 1 ? 1 : .5) : l === 5 ? -b.arm * (j === 1 ? 1 : .5) : l === 6 ? -.5 * clamp(b.arm) - .01 * b.duck : .22 * Math.sin(t * 9) * env + .3 * b.ear)
        : (l, j) => (l === 0 ? (j === 2 ? -.004 * b.duck : 0) : l === 1 ? -b.lean * .5 * (j === 1 ? 1 : .3) : l === 2 ? -b.ear * (j === 1 ? .7 : 1.1) : l === 3 ? b.ear * [0, .6, .8, .8][j] : l === 4 ? b.arm * .9 * (j === 1 ? 1 : .5) : l === 5 ? -b.arm * .7 * (j === 1 ? 1 : .5) : .25 * Math.sin(t * 9) * env + .3 * b.ear);
      rigs[who].draw(k, who ? programs.minun : programs.plusle, 0, 0, 0, { ...plain, orbs_: ORBS[who], pose: [BACKS[who][0] + b.x - off, BACKS[who][1] + b.y, 1 / 2.08, b.lean] }, sway);
    }
    table(true);
    /* ---------- The spark that goes over and back ---------- */
    const orb = (who: number, x: number, y: number, r: number, turn: number, a: number) => { if (a > .01) ORB[who].rig.draw(k, programs.orb, 0, 0, 0, { ...plain, dark: 0, alpha: (1 - whole) * a, pose: [x - off, y, r / (who ? 70.5 : 67) / 2.34, turn] }); };
    THROWS.forEach(([a, b], i) => {
      const from = ((i % 2 === 0) === (side === 0) ? 0 : 1) as 0 | 1, to = (1 - from) as 0 | 1, [x0, y0] = placeOf(from, Math.min(t, a), ...(PAWS[from][from ? 0 : 1] as [number, number])), [x1, y1] = placeOf(to, t, ...(PAWS[to][to ? 0 : 1] as [number, number]));
      const fly = (q: number) => { const p = clamp((q - a) / (b - a)); return [mix(x0, x1, p), mix(y0, y1, p) - (190 - 22 * i) * 4 * p * (1 - p)]; };
      if (t < a || t > b + .3) return;
      const size = (36 + 7 * i) * ease(t, a, a + .12), end = ease(t, b, b + .2);
      for (let n = 6; n >= 0; n--) { const q = t - n * .034; if (q < a || (t > b && n)) continue; const [x, y] = fly(q); orb(from, x, y, n ? size * (.82 - .11 * n) : size * (1 + 1.1 * end), q * 9 * (from ? -1 : 1), (n ? .5 - .06 * n : 1) * (1 - end)); }
    });
    /* ---------- Plus meets minus ---------- */
    const age = t - BANG, mid = [704, 318];
    if (age > -.12 && age < .9) { const g = clamp(age / .62), r = mix(50, 420, 1 - (1 - g) ** 3) * ease(age, -.12, .02), a = 1 - ease(age, .16, .62); orb(0, mid[0] - 34 * (1 - g), mid[1], r, -.5 + age, a * .95); orb(1, mid[0] + 34 * (1 - g), mid[1], r * .72, 1 - age, a); }
    k.clear();
    /* ---------- The papers, and the many that come after them ---------- */
    PAPERS.forEach(([x, y, size], i) => { const [up, turn] = jump(.5, i), f = env * (1 - ease(t, HOME_AT - .6, HOME_AT - .1)); laid(k, x - off + 9 * f * Math.sin(t * 1.3 + i * 2), y + up * 1.2 + 10 * f * Math.sin(t * 1.7 + i), size, turn + .16 * f * Math.sin(t * 1.5 + i), .9 * f * (.5 + .5 * Math.sin(t * 2.1 + i * 1.7)), i, 1); });
    const pop = (at: number, x: number, y: number, n: number, much: number, seed: number) => { const a = t - at; if (a < 0 || a > 3) return; for (let i = 0; i < n; i++) { const life = 1 + 1.5 * rnd(i + seed); if (a > life) continue; const r = rnd(i + seed + 1) * Math.PI * 2, v = (220 + 900 * rnd(i + seed + 2)) * much; piece(k, x - off + Math.cos(r) * v * slow(a, 3) * 1.2 + 22 * Math.sin(a * 4 + i), y + Math.sin(r) * v * slow(a, 3) * .9 - 60 * slow(a, 2) + 85 * a * a + 10 * Math.sin(a * 5 + i * 2), (11 + 15 * rnd(i + seed + 3)) * ease(a, 0, .09), r + a * 2 * (rnd(i) - .5), a * (4 + 5 * rnd(i + 5)) + i, i % 6, 1 - ease(a, life * .76, life)); } };
    THROWS.forEach(([, b], i) => { const to = ((i % 2 === 0) === (side === 0) ? 1 : 0) as 0 | 1, [x, y] = placeOf(to, b, ...(PAWS[to][to ? 0 : 1] as [number, number])); pop(b, x, y, 12 + 4 * i, .42, 50 + 40 * i); });
    pop(BANG, mid[0], mid[1], 130, 1, 300);
    gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
    k.bits(programs.bits);
    layHome(k, t, END, ink, CARD.w);
  }

  /** What is heard, and when. */
  function score({ wind, thud, say, make }: Sounds) {
    /** Sparks: many tiny dry cracks, none of them a tone. */
    const crackle = (when: number, long: number, how: number) => make(when, (rate) => { const n = Math.round(rate * long), d = new Float32Array(n); let v = 0, last = 0; for (let i = 0; i < n; i++) { const p = i / n; if (rnd(i * 1.37) < .0042 * (1 - p * .6)) v = .4 + .6 * rnd(i); v *= .982; const s = (rnd(i) - .5) * v; d[i] = (s - last * .6) * Math.sin(Math.PI * Math.min(1, p * 6) / 2) * (1 - p); last = s; } return d; }, how);
    /** Cups and plates. */
    const clink = (when: number, how: number, high: number) => make(when, (rate) => { const n = Math.round(rate * .16), d = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i / rate; d[i] = (Math.sin(s * 2 * Math.PI * high) * .5 + Math.sin(s * 2 * Math.PI * high * 2.71) * .25) * Math.exp(-s * 42) * Math.min(1, s * 900); } return d; }, how);
    const me = side ? 312 : 311, you = side ? 311 : 312;
    say(me, 1.08, .8, 1); crackle(1.2, .5, .5);
    THROWS.forEach(([a, b], i) => { const go = ((i % 2 === 0) === (side === 0)) ? 1 : -1; wind(a, b - a + .1, { kind: "bandpass", tone: [[0, 380], [.5, 900], [1, 420]], loud: [[.3, .32], [.8, .18]], q: .8, pan: [-.5 * go, .5 * go] }); crackle(a, b - a, .45); crackle(b, .4, .8); thud(b, 130, 70, .14, .2 + .05 * i); });
    HITS.forEach(([at, how], i) => [.18, .25, .33].forEach((d, n) => clink(at + d * (.5 + .5 * how) + .02 * n, .05 + .05 * how, 1500 + 260 * ((i + n) % 4)))); say(you, 2.5, .7, 1);
    HOPS.forEach(([, b]) => thud(b, 110, 70, .1, .2)); crackle(5.6, 1.4, .7); wind(5.6, 1.7, { kind: "lowpass", tone: [[0, 160], [1, 700]], loud: [[.3, .12], [.95, .5]] });
    say(me, LEAP - .02, .8, 1); say(you, LEAP + .1, .6, 1); thud(BANG, 95, 40, .5, .7); crackle(BANG, 1.3, 1.1); wind(BANG, 1.9, { deep: true, kind: "lowpass", tone: [[0, 1800], [.3, 700], [1, 180]], loud: [[.03, .8], [.4, .25], [.8, .07]] }); thud(DOWN, 120, 65, .14, .26);
  }
  return { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [311, 312], net: [52, 52], programs: { home: REST, land: LANDS, plusle: PLUSLE.shader, minun: MINUN.shader, thing: THINGS[0].rig.shader, orb: ORB[0].rig.shader, bits: PIECES }, paint, score };
}
export const plusle = movieOf(0), minun = movieOf(1);
