// Durant ex, Surging Sparks 236: a line of ants that comes in on one side of the card and goes out on the other. Laid against itself the card goes on without an end, and so does the line.
// So they march, and the ground goes by under them for as long as they like; then the two ends of it meet, the desert is a small round world, and the line goes all the way round it. They come down again, stop at one blow, and every jaw shuts at once.
// Everything is drawn in flat colours with no light in them, so nothing here has any either. `bent` lays the strip round the world: near the feet all shapes stay what they are.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6, HOME_AT = END - 2.12;
/* ---------- When ---------- */
const GO = 1.12, BEND = [3.15, 4.35], AWAY = [3.55, 4.75], ROUND = [4.3, 7.3], BACK = [6.95, 8.1], FLAT = [7.35, 8.35], STOP = 8.62, SNAP = 9.06;
/** One card wide; how many of them go round the world; where their feet are. */
const WIDE = 674, ROUNDS = 4, ALL = WIDE * ROUNDS, K = 2 * Math.PI / ALL, FEET = [367, 430];
/** How far they have marched: whole cards, so the ground is back where it was. Getting going takes a moment, stopping takes none. */
const MARCH = WIDE * 7, LONG = STOP - GO, SPEED = MARCH / (LONG - .55), marched = (t: number) => { const a = clamp(t - GO, 0, LONG), up = .8, out = .3; return SPEED * (a < up ? a * a / (2 * up) : a < LONG - out ? a - up / 2 : a - up / 2 - (a - LONG + out) ** 2 / (2 * out)); };
const bending = (t: number) => K * ease(t, BEND[0], BEND[1]) * (1 - ease(t, FLAT[0], FLAT[1])), rolled = (t: number) => { const p = clamp((t - ROUND[0]) / (ROUND[1] - ROUND[0])); return ALL * p * p * (3 - 2 * p); };
/** How large it is, and where the feet of the one in the middle are on the card. */
const view = (t: number) => { const p = ease(t, AWAY[0], AWAY[1]) * (1 - ease(t, BACK[0], BACK[1])), s = Math.pow(.27, p) * (1 + .12 * bump(t, 5, 5.9, 6.1, 7)), near = (Math.pow(.27, p) - .27) / .73; return [s, mix(451 - s / K, FEET[1], near), p]; };
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [2.6, 345, 440, 376], [AWAY[1], 367, 451, 386], [7.0, 367, 451, 384], [8.4, 345, 445, 384], [SNAP, 320, 430, 370], [HOME_AT, 367, 451, 386]], .34)
  : soften([[.95, 367, 300, 650], [2.5, 367, 318, 630], [3.4, 367, 306, 640], [AWAY[1], 367, 451, 656], [6.9, 367, 451, 650], [8.1, 367, 322, 656], [8.5, 367, 326, 640], [SNAP, 350, 322, 610], [HOME_AT, 367, 300, 656]], .3));

/** The strip laid round the world: from a place on the strip to a place on the card, and back. */
const ROLL = `uniform vec4 roll_; /* how bent, how large, where the feet are */
vec2 bent(vec2 p){ vec2 z=vec2(p.x-367.,430.-p.y); if(roll_.x>1e-5){ float e=exp(z.y*roll_.x), a=z.x*roll_.x; z=vec2(e*sin(a),e*cos(a)-1.)/roll_.x; } return vec2(367.+z.x*roll_.y,roll_.z-z.y*roll_.y); }
vec2 unbent(vec2 p){ vec2 z=vec2(p.x-367.,roll_.z-p.y)/roll_.y; if(roll_.x>1e-5){ vec2 q=vec2(z.x*roll_.x,1.+z.y*roll_.x); z=vec2(atan(q.x,q.y),log(max(length(q),1e-4)))/roll_.x; } return vec2(367.+z.x,430.-z.y); }`;
const LANDS = landOf(CARD, 30, `uniform vec4 off_; ${ROLL}
vec3 desert(vec2 q, float wide, vec2 dx, vec2 dy){ vec2 u=vec2(fract((q.x-30.)/674.),(clamp(q.y,34.,870.)-30.)/842.); vec3 c=textureGrad(L,vec2(mix(.0016,.9984,u.x),u.y),dx/vec2(674.,842.),dy/vec2(674.,842.)).rgb;
  /* Below the last rocks it is all rock. */ return mix(c,vec3(.373,.259,.129),smoothstep(868.,868.+wide*1.5,q.y)); }`, `vec2 q=unbent(p), e=vec2(cam.z/res.x,0.); vec2 dx=unbent(p+e)-q, dy=unbent(p+e.yx)-q; if(abs(dx.x)>200.) dx=vec2(length(dx.y)); if(abs(dy.x)>200.) dy=dx.yx; float w=max(length(dx),length(dy)); q.x-=off_.x; if(abs(off_.y)<3.) return desert(q,w,dx,dy); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<7;i++) c+=desert(q+vec2(off_.y*((float(i)+.5+j*.9)/7.-.5),0.),w,dx,dy); return c/7.;`, "vec3(.24,.17,.08)");

/* ---------- The ants ---------- */
const SHEET: [number, number] = [1040, 716], HANG: [number, number, number?][] = [[1, 1], [2, 1.2], [1, 1.1, 1], [1, 1.1, 1], [2, 1.05], [2, 1.02], [2, 1.05], [1, 1.02]];
const rig = (cell: Cell, ways: [number, number, number][][]) => { const r = posesOf([rigOf(cell, ways)], HANG, SHEET, "if(w.y<30.) c.a=0.;"); return { ...r, shader: [r.shader[0].replace("out vec2 u, w;", `out vec2 u, w; ${ROLL}`).replace("w=p; vec2 s=", "p=bent(p); w=p; vec2 s="), r.shader[1]] as [string, string] }; };
const ONE = rig({ part: [0, 0, 780, 350], at: [166, 278], s: 2.08 }, [
  [[514, 377, 44], [441, 367, 62], [367, 314, 40]], [[317, 341, 22], [277, 341, 44], [260, 341, 40]], [[250, 325, 12], [230, 300, 20], [183, 328, 24]], [[252, 366, 12], [225, 374, 18], [200, 383, 18]],
  [[304, 367, 14], [277, 398, 17], [236, 407, 18]], [[336, 360, 12], [325, 398, 16], [292, 426, 17]], [[364, 352, 16], [368, 419, 20], [402, 432, 20]], [[398, 352, 14], [446, 394, 18], [502, 434, 19]]]);
const TWO = rig({ part: [0, 358, 893, 350], at: [538, 278], s: 2.08 }, [
  [[905, 367, 44], [842, 356, 62], [760, 320, 40]], [[683, 343, 22], [638, 343, 44], [621, 343, 40]], [[614, 325, 12], [602, 294, 20], [553, 314, 24]], [[614, 369, 12], [588, 375, 18], [560, 378, 18]],
  [[651, 367, 14], [619, 388, 16], [594, 399, 17]], [[678, 377, 14], [662, 419, 17], [636, 432, 18]], [[731, 351, 16], [735, 419, 20], [769, 432, 20]], [[821, 362, 14], [853, 409, 18], [888, 426, 19]]]);
/** Number, which of the two it is, and its place: as on the card, and when they have spread all round the world. */
const LINE = [-3, -2, -1, 0, 1, 2, 3].map((i) => { const odd = Math.abs(i % 2), flat = 765 * Math.floor(i / 2); return { i, it: odd ? TWO : ONE, program: odd ? "two" : "one", mid: odd ? [842, 356] : [441, 367], flat, wide: 353 + i * ALL / 7 - (odd ? 752 : 353) }; });
const PIECES = piecesOf(200, 3, [600, 200]), SPOTS = [24.5, 21.1, 70.9];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), s = marched(t), kb = bending(t), round = kb / K, [size, foot] = view(t), roll = rolled(t), closed = t > ROUND[0] && t < ROUND[1], turn = closed ? roll : 0, rush = (marched(t + .012) - marched(t - .012)) * .55 * (1 - .6 * round);
  const roll_ = [kb, size, foot, 0], at = (x: number, y: number) => { let zx = x - 367, zy = 430 - y; if (kb > 1e-5) { const e = Math.exp(zy * kb), a = zx * kb; zx = e * Math.sin(a) / kb; zy = (e * Math.cos(a) - 1) / kb; } return [367 + zx * size, foot - zy * size]; };
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env: 0, vel: [0, 0], open: 0, ink, whole, sheen, roll_, off_: [s - turn, rush, 0, 0] }); void vel;
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const step = s * .052, pace = clamp((marched(t + .03) - marched(t - .03)) / .06 / SPEED), since = t - STOP;
  /** They all lean back when they stop, rise, and come down with the bite. */
  const brake = bump(t, STOP - .12, STOP + .06, STOP + .1, STOP + .34), rear = bump(t, SNAP - .36, SNAP - .1, SNAP - .07, SNAP + .02), bite = bump(t, SNAP - .03, SNAP + .03, SNAP + .08, SNAP + .4), gape = bump(t, SNAP - .34, SNAP - .12, SNAP - .05, SNAP + .01);
  k.clear();
  for (const a of [...LINE].sort((p, q) => q.i - p.i)) {
    const x = mix(a.flat, a.wide, round) - turn, ph = step + a.i * 1.9, wave = 46 * [4.75, 5.55, 6.3].reduce((v, w, n) => v + bump(t, w + (a.i + 3) * .1, w + (a.i + 3) * .1 + .14, w + (a.i + 3) * .1 + .16, w + (a.i + 3) * .1 + .3) * (.8 + .25 * n), 0) * round, hop = pace * 3.2 * Math.abs(Math.sin(ph)) + wave, nod = .03 * pace * Math.sin(ph * 2 + 1);
    // The jaws: one after the other down the line while they march.
    const beat = ((t * 1.15 + a.i * .143) % 1 + 1) % 1, chew = pace * (bump(beat, 0, .09, .12, .17) - .5 * bump(beat, .16, .2, .22, .32)), open = .3 * chew + .36 * gape - .16 * bite, still = .02 * env * Math.sin(t * 2.6 + a.i) * (1 - pace);
    const swing = (o: number, far: number) => pace * far * Math.sin(ph + o), lift = (o: number, far: number) => pace * far * Math.max(0, Math.cos(ph + o));
    const sway: Sway = (l, j) => (l === 0 ? (j === 1 ? -.02 * pace * Math.sin(ph * 2) : 0) + (j === 2 ? .05 * brake + .16 * rear - .07 * bite : 0) : l === 1 ? (j === 1 ? nod + still + .1 * rear - .1 * bite - .08 * brake : 0) : l === 2 ? open * (j === 1 ? 1 : .35) : l === 3 ? -open * .8 * (j === 1 ? 1 : .35)
      : l === 4 ? (j === 1 ? swing(0, .34) + .35 * rear : lift(0, .4) + .3 * rear) : l === 5 ? (j === 1 ? swing(2.1, .3) + .12 * rear : lift(2.1, .35)) : l === 6 ? (j === 1 ? swing(3.3, .3) : -lift(3.3, .35)) : (j === 1 ? swing(5, .22) : -lift(5, .28)));
    a.it.draw(k, programs[a.program], 0, 0, 0, { face: 1, alpha: 1 - whole, T: t, roll_, pose: [a.mid[0] + x + 15 * brake * -1, a.mid[1] - hop - 5 * rear + 4 * bite + 3 * brake, 1 / 2.08, .035 * rear] }, sway);
  }
  /* ---------- Dust: spots of the ground, thrown up ---------- */
  const spot = (x: number, y: number, r: number, kind: number, tilt: number) => { if (r < .4) return; const [X, Y] = at(x, y), a = (x - 367) * kb; k.bit(X, Y, r * size * (SPOTS[kind] / 24) ** .35, tilt + a, 1, 1, 1, 1, kind, 1); };
  if (pace > .05 || since < .9) for (const a of LINE) for (let i = 0; i < 9; i++) { const born = Math.floor(s / 64 + i / 9), age = (s / 64 + i / 9) - born, seed = born * 9 + i + a.i * 77; if (pace < .05) break; const x0 = (a.it === ONE ? [240, 295, 400, 500] : [597, 638, 768, 886])[Math.floor(rnd(seed) * 4)] + mix(a.flat, a.wide, round) - turn; spot(x0 + 64 * age * 1.3, 434 - (16 + 24 * rnd(seed + 1)) * 4 * age * (1 - age) * .9, (4 + 5 * rnd(seed + 2)) * pace * Math.sin(Math.PI * age) ** .6, i % 2, .4 * (rnd(seed + 3) - .5)); }
  for (const [when, much, n] of [[STOP - .05, 1, 12], [SNAP + .01, 1.25, 14]] as const) { const age = t - when; if (age < 0 || age > 1.1) continue; for (const a of LINE) if (Math.abs(a.i) < 3) for (let i = 0; i < n; i++) { const seed = i + a.i * 31 + when * 100, life = .45 + .6 * rnd(seed), p = age / life; if (p > 1) continue; const x0 = (a.it === ONE ? 200 + 310 * rnd(seed + 1) : 565 + 330 * rnd(seed + 1)) + a.flat, side = rnd(seed + 2) * 2 - 1, v = 190 + 260 * rnd(seed + 3); spot(x0 + (when < SNAP ? -130 : 150 * side) * much * slow(age, 3), 436 - v * much * slow(age, 2) + 430 * age * age, (7 + 9 * rnd(seed + 4)) * much * ease(age, 0, .06) * (1 - ease(p, .6, 1)), i % 3, .5 * side); } }
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits);
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say, make }: Sounds) {
  /** Steel jaws: two short dry knocks with iron in them. */
  const clack = (when: number, how: number, pitch = 1) => make(when, (rate) => { const n = Math.round(rate * .14), d = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i / rate; d[i] = ((rnd(i * 1.7) - .5) * 1.1 * Math.exp(-s * 260) + .42 * Math.sin(s * 6.283 * 940 * pitch) * Math.exp(-s * 60) + .25 * Math.sin(s * 6.283 * 2230 * pitch) * Math.exp(-s * 85)) * Math.min(1, s * 2500); } return d; }, how);
  /** Small hard feet, as many as there are steps. */
  make(GO, (rate) => { const d = new Float32Array(Math.round(rate * (LONG + .2))); let last = -1; for (let i = 0; i < d.length; i += 24) { const at = i / rate, n = Math.floor(marched(GO + at) * .052 / Math.PI * 3); if (n === last) continue; last = n; const loud = .5 + .5 * rnd(n), f = 210 + 120 * rnd(n + 3), far = 1 - .55 * ease(at + GO, AWAY[0], AWAY[1]) * (1 - ease(at + GO, BACK[0], BACK[1])); for (let j = 0; j < rate * .05 && i + j < d.length; j++) { const s = j / rate; d[i + j] += loud * far * ((rnd(j * 1.3 + n) - .5) * .5 * Math.exp(-s * 220) + .5 * Math.sin(s * 6.283 * f) * Math.exp(-s * 110)) * Math.min(1, s * 2000); } } return d; }, .34);
  for (let i = 0; i < 8; i++) { const when = 1.5 + i * .87; if (when < STOP - .2) clack(when, when > AWAY[1] - .4 && when < BACK[0] + .5 ? .08 : .18, .9 + .2 * rnd(i)); }
  say(632, 1.0, .7, 1);
  wind(BEND[0], 1.9, { kind: "bandpass", tone: [[0, 260], [.6, 900], [1, 520]], loud: [[.4, .4], [.85, .14]], q: .6, pan: [-.4, .4] }); wind(ROUND[0] + .4, 2.6, { kind: "lowpass", tone: [[0, 300], [.5, 620], [1, 320]], loud: [[.3, .22], [.7, .22]], pan: [.6, -.6] }); wind(BACK[0], 1.4, { kind: "bandpass", tone: [[0, 800], [1, 260]], loud: [[.4, .42], [.85, .12]], q: .6, pan: [.3, 0] });
  thud(STOP, 120, 52, .22, .5); wind(STOP - .05, .6, { kind: "highpass", tone: [[0, 1500], [1, 2300]], loud: [[.15, .26], [.5, .08]] });
  clack(SNAP, .9); clack(SNAP + .012, .5, .84); thud(SNAP, 95, 46, .3, .55); say(632, SNAP + .1, 1, 1);
}

export const durant: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [632], net: [60, 30], programs: { home: REST, land: LANDS, one: ONE.shader, two: TWO.shader, bits: PIECES }, paint, score };
