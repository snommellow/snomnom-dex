// Mew, Pocket A1 283. Hide-and-seek in the painted hills: it dives behind the green hill, looks over it, looks round the stone, and hangs upside down out of a cloud. Then it is nowhere, until it pops up right in front of us, and flies a round past the sun, home.
// The hills, the stone, the cloud and Mew are the painting; what flies about are the little triangles, dabs and puffs of cloud it is painted with.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, laidOver, WHOLE, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4, MID = [435, 345];
/* ---------- When ---------- */
const DIVE = 1.95, HID = 2.3, OVER = 2.65, ROUND = 3.75, HANGS = 4.75, BOO = 6.25, OFF = 7.35, HOME = 9.4;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 395, 380, 340], [1.6, 385, 370, 370], [2.4, 340, 400, 330], [3.2, 320, 400, 320], [3.9, 270, 610, 320], [4.9, 250, 260, 320], [5.75, 367, 440, 389], [7.2, 367, 440, 389], [7.7, 270, 420, 389], [8.1, 260, 410, 389], [8.7, 480, 410, 389], [9.2, 420, 420, 389], [9.7, 400, 440, 389]], .28)
  : soften([[.95, 410, 340, 520], [1.6, 390, 320, 620], [2.4, 345, 390, 480], [3.2, 320, 395, 450], [3.9, 275, 610, 450], [4.9, 262, 185, 460], [5.75, 367, 410, 673], [7.3, 367, 420, 673], [8.3, 367, 260, 673], [9.2, 367, 325, 673], [9.7, 367, 335, 673]], .28));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .06) : 0);
const quake = (t: number) => .22 * hit(t, BOO + .12, 5);

/* ---------- Its ways: where, how large, how far round, which way it looks (1 is as painted, to the left) ---------- */
const WAYS: [from: number, to: number, way: (t: number) => number[]][] = [
  [0, 3.45, path(soften([[.3, 435, 345, 1, 0, 1], [1.05, 435, 345, 1, 0, 1], [1.4, 446, 368, 1, -.05, 1], [1.7, 420, 262, .84, .25, 1], [DIVE, 368, 268, .56, -.35, 1], [HID, 340, 440, .42, -.7, 1], [2.45, 345, 446, .42, 0, 1], [OVER + .15, 345, 372, .42, .06, 1], [2.92, 345, 372, .42, .04, 1], [3.04, 335, 374, .42, 0, -1], [3.2, 335, 372, .42, -.05, -1], [3.42, 345, 450, .42, 0, -1]], .05))],
  [3.45, 4.4, path(soften([[3.45, 224, 652, .3, 0, -1], [3.6, 224, 652, .3, 0, -1], [ROUND + .1, 281, 648, .33, .05, -1], [4.12, 283, 646, .33, -.08, -1], [4.32, 222, 652, .3, 0, -1], [4.4, 222, 652, .3, 0, -1]], .05))],
  [4.4, 5.7, path(soften([[4.4, 192, 90, .42, 3.14, 1], [4.6, 192, 90, .42, 3.14, 1], [HANGS + .1, 200, 156, .46, 3.2, 1], [5.05, 202, 160, .46, 3.02, 1], [5.3, 202, 158, .46, 3.24, 1], [5.55, 192, 88, .42, 3.14, 1], [5.7, 192, 88, .42, 3.14, 1]], .06))],
  [BOO - .2, 99, path(soften([[BOO - .2, 640, 1190, 1.7, .4, 1], [BOO, 630, 1130, 1.75, .35, 1], [BOO + .27, 596, 480, 1.95, -.06, 1], [BOO + .42, 600, 520, 1.95, 0, 1], [6.95, 598, 512, 1.95, .05, 1], [OFF - .12, 622, 530, 1.95, -.06, 1], [7.7, 345, 330, 1.2, .30, 1], [7.98, 232, 200, .7, .5, .9], [8.2, 232, 124, .52, .2, -1], [8.5, 420, 132, .48, 0, -1], [8.78, 540, 205, .6, .35, -.9], [8.98, 545, 300, .78, .1, 1], [HOME, 440, 343, 1, 0, 1], [9.6, 435, 345, 1, 0, 1], [END, 435, 345, 1, 0, 1]], .06))],
];
const at = (t: number) => { const w = WAYS.find(([a, b]) => t >= a && t < b); return w ? w[2](t) : null; };

const BODY_ = limbs([
  { way: [[392, 388, 46], [335, 388, 46]] }, { way: [[322, 366, 24], [300, 305, 70]], on: [0, 1], front: 3 }, { way: [[302, 372, 16], [304, 412, 20]], on: [0, 1], front: 2 },
  { way: [[408, 394, 22], [446, 414, 28], [472, 432, 22]], on: [0, 0] }, { way: [[396, 364, 14], [420, 346, 14], [460, 341, 16], [500, 357, 16], [545, 370, 16], [586, 345, 18], [622, 315, 30]], on: [0, 0] },
]);
const WHO = figuresOf([1144, 572], "p=limb(p);", "b*=mix(vec3(1.),vec3(.86,.88,1.02),move.x);", "", BODY_.glsl), HOMES = laidOver(figuresOf([1348, 1684], "")), BEFORE = laidOver(figuresOf([1348, 1684], ""), "O");
/* Only the river moves, and the light on it: the hills stand as they do before Mew when it hides. */
const LAND = landOf(CARD, 30, "", `
  vec3 c=land(p); vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,40.,min(e.x,e.y))*env, river=smoothstep(.62,.78,c.b)*smoothstep(.45,.30,c.r)*smoothstep(.60,.72,c.g)*smoothstep(610.,660.,p.y);
  vec2 w=vec2(p.x*.030-T*.5,p.y*.20+sin(p.x*.03+T)*.5); float n=ns(w)*.65+ns(w*vec2(2.1,1.)+7.)*.35; c=mix(c,vec3(.55,.92,.98),river*in_*smoothstep(.60,.72,n)*.75); return c;`, "vec3(.30,.62,.80)");
/* 0 a triangle, 1 a dab, 2 a puff of cloud. */
const BITS = bitsOf(`float n=ns(q*4.+k.y*37.), m=ns(q*11.+k.y*19.), rough=(n-.5)*.16+(m-.5)*.10;
  if(k.x<.5){ float d=max(abs(q.x)*.95+q.y*-.5-.36,q.y-.55)+rough; a=smoothstep(.04,-.04,d); b*=.94+.12*n; }
  else if(k.x<1.5){ a=smoothstep(.05,-.05,length(q)-.72+rough); b*=.95+.1*n; }
  else { float d=min(min(length(q-vec2(-.35,.12))-.42,length(q-vec2(.32,.15))-.40),length(q-vec2(.02,-.14))-.48); d=max(d,q.y-.42)+rough*.8; a=smoothstep(.04,-.04,d); b=mix(b,b*vec3(.80,.92,.99),smoothstep(.05,.38,q.y+rough*2.)); }`);
const ALL: Figure[] = [{ sheet: [0, 0, 1144, 572], part: [215, 235, 440, 220], foot: MID }];
const HUES = [[1, .77, .86], [1, .98, .92], [.99, .95, .58], [.66, .88, .62], [.72, .90, .99], [.95, .62, .76]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const home = 1 - bump(t, .45, .95, 9.75, 10.35), still = env * bump(t, .85, 1.4, 9, 9.75), hides = t > DIVE && t < 5.7;
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }; k.clear();
  /** Triangles and dabs that jump out where it went or came from; the first are puffs, if it is a cloud. */
  const pop = (when: number, x: number, y: number, n: number, far: number, big: number, puffs = 0, down = 1) => {
    const u = t - when; if (u < 0 || u > 1.5) return;
    for (let i = 0; i < n; i++) { const s = i + when * 100, life = .7 + .7 * rnd(s), a = rnd(s + 1) * 6.283, d = far * 3.2 * slow(u, 3.2) * (.35 + .75 * rnd(s + 2)), [r, g, b] = i < puffs ? [1, 1, 1] : HUES[i % 6], p = u / life; if (p >= 1) continue;
      k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d * .75 + down * 60 * u * u, (i < puffs ? 1.9 : 1) * big * (.6 + .7 * rnd(s + 3)) * ease(p, 0, .15) * (1 - ease(p, .55, 1)), i < puffs ? 0 : a + (rnd(s + 4) - .5) * 4 * u, r, g, b, gone, i < puffs ? 2 : i % 3 === 0 ? 1 : 0, rnd(s + 5)); }
  };

  /* ---------- How it holds itself ---------- */
  const boo = bump(t, BOO + .1, BOO + .4, OFF - .2, OFF), fast = bump(t, OFF - .1, OFF + .15, 8.8, 9.35) + bump(t, 1.5, 1.7, HID, HID + .2), glad = bump(t, 1, 1.2, 1.4, 1.55) + bump(t, OVER, 2.75, 3.15, 3.3) + bump(t, 4.8, 4.95, 5.2, 5.4) + boo;
  const body = BODY_.pose((l, j, s) => {
    switch (l) {
      case 0: return .025 * Math.sin(t * 2.1) * still;
      case 1: return j ? .035 * Math.sin(t * 2.1 - .8) * still + .055 * glad * Math.sin(t * 7) + .05 * fast : 0;
      case 2: return (.12 * Math.sin(t * 2.4) * still + .30 * boo * Math.sin(t * 11) + .35 * fast) * (j ? 1 : .5);
      case 3: return (j ? .10 : .06) * Math.sin(t * 2.6 - s * 2) * still + (j ? .16 : .10) * Math.sin(t * 9 - s * 2) * (boo + .5 * fast);
      default: return (.045 + .06 * s) * Math.sin(t * 2.3 - s * 3.6) * still + (.08 + .16 * s) * Math.sin(t * 7.2 - s * 4) * Math.min(1, glad + .5 * fast);
    }
  });
  const draw = drawer(k, "who", ALL, { T: t, ink, live: env, alpha: gone });
  const mew = () => { const p = at(t); if (!p) return; const [x, y, size, lean, side] = p, thin = Math.sign(side || 1) * Math.max(.18, Math.abs(side)), long = 1 + .10 * bump(t, BOO + .02, BOO + .14, BOO + .2, BOO + .3) - .06 * bump(t, BOO + .28, BOO + .36, BOO + .42, BOO + .6);
    draw(0, { ...body, pose: [x - MID[0], y - MID[1] + 7 * size * Math.sin(t * 2.1) * still * (hides ? .3 : 1), size, lean], stretch: [thin / Math.sqrt(long), long], move: [hides ? .5 : 0, 0, 0, 0] }); };

  if (hides) {
    pop(HID - .12, 330, 372, 16, 95, 7, 0); pop(OVER, 300, 372, 9, 60, 5.5); pop(ROUND - .05, 300, 640, 12, 70, 5.5); pop(4.24, 285, 640, 7, 45, 5); pop(HANGS - .05, 240, 140, 16, 105, 8, 9, .4); pop(5.45, 225, 138, 13, 90, 8, 8, .4); flush();
    mew();
    drawer(k, "before", [WHOLE], { T: t, ink, live: 0, alpha: gone, O: 6 })(0);
  } else {
    pop(4.24, 285, 640, 7, 45, 5); pop(5.45, 225, 138, 13, 90, 8, 8, .4);
    // Where it flew: the triangles and dabs stay behind it a while.
    if (t > 1.4) for (let i = 0; i < 150; i++) { const born = i < 25 ? 1.45 + .5 * i / 25 : OFF - .05 + (HOME - OFF) * (i - 25) / 125, u = t - born, life = .6 + .75 * rnd(i + 11); if (u < 0 || u > life) continue; const w = at(born); if (!w) continue; const [x, y, s, , f] = w, a = rnd(i + 12) * 6.283, d = 62 * s * Math.sqrt(rnd(i + 13)), [r, g, b] = HUES[i % 6];
      k.bit(x + 70 * s * clamp(f, -1, 1) + Math.cos(a) * d, y + 15 * s + Math.sin(a) * d + 34 * u * u, (6 + 9 * rnd(i + 14)) * mix(.5, 1.05, clamp(s, 0, 1)) * ease(u, 0, .1) * (1 - ease(u / life, .5, 1)), a + 2 * u, r, g, b, gone, i % 3 === 0 ? 1 : 0, rnd(i + 15)); }
    pop(BOO + .19, 367, 480, 90, 430, 15, 12, 1.6); flush();
    // It breaks through this cloud on its way.
    mew(); pop(7.98, 210, 120, 18, 110, 9, 12, .3); flush();
  }
  if (home > .003) drawer(k, "home", [WHOLE], { T: t, ink, live: 0, alpha: home * gone, F: 5 })(0);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.3, 10.7, { kind: "bandpass", tone: [[0, 420], [.4, 620], [1, 420]], loud: [[.1, .16], [.9, .14]], q: .7 });
  const swish = (when: number, long: number, how: number, from: number, to: number) => wind(when, long, { kind: "bandpass", tone: [[0, 500], [.45, 1500], [1, 520]], loud: [[.4, how]], q: 1.2, pan: [from, to] });
  const plop = (when: number, how: number, pan: number) => { wind(when, .09, { deep: true, kind: "bandpass", tone: [[0, 380], [1, 860]], loud: [[.3, how]], q: 7, pan: [pan, pan] }); for (let i = 0; i < 4; i++) wind(when + .05 + i * .05, .05, { kind: "bandpass", tone: [[0, 1700 + 500 * rnd(i)], [1, 1300]], loud: [[.2, .10 * how]], q: 4, pan: [rnd(i) * 2 - 1, pan] }); };
  say(151, .98, .4, 1.06); swish(1.5, .75, .55, .3, -.1); plop(HID - .1, .6, 0); plop(OVER, .6, -.2); swish(3.25, .25, .3, 0, -.2); plop(ROUND - .05, .6, -.3); swish(4.15, .25, .3, -.2, -.4);
  wind(HANGS - .1, .5, { deep: true, kind: "lowpass", tone: [[0, 300], [.3, 900], [1, 250]], loud: [[.2, .5]], pan: [-.4, -.4] }); say(151, 4.95, .3, 1.16); wind(5.38, .45, { deep: true, kind: "lowpass", tone: [[0, 700], [1, 250]], loud: [[.2, .4]], pan: [-.4, -.4] });
  swish(BOO - .05, .4, .8, 0, 0); plop(BOO + .12, 1.1, 0); thud(BOO + .14, 130, 60, .3, .4); say(151, BOO + .16, 1, 1);
  swish(OFF - .05, .7, .9, .4, -.7); wind(7.96, .5, { deep: true, kind: "lowpass", tone: [[0, 350], [.3, 1000], [1, 250]], loud: [[.2, .5]], pan: [-.6, -.4] }); swish(8.15, .8, .55, -.6, .7); swish(8.85, .6, .45, .7, .1); say(151, 9.5, .22, 1.1);
}

export const mewHills: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 5, front: 6 }, voices: [151], net: [56, 40], programs: { land: LAND, who: WHO, home: HOMES, before: BEFORE, bits: BITS }, paint, score };
