// Espeon ex, Prismatic Evolutions 155. It knows what is coming, and today it stops it: the snow hangs in the air, the colours go, the stones move round it like the hours of a clock, tick, tick, tick. Then time runs backwards, and with what it was and what it will be all in one place, it lets go.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 10.1, STOP = 1.95, TICKS = [3.05, 3.6, 4.15], BACK = 4.45, GO = 5.65, HEART = [365, 388], GEM = [310, 367];
const STONES = [[156, 284, .69, .58, .69], [192, 254, .71, .85, .91], [262, 247, .85, .69, .83], [339, 248, .83, .91, .71], [420, 266, .98, .76, .63], [492, 281, .55, .83, .94], [553, 302, .73, .89, .91], [582, 330, .95, .81, .81], [547, 359, .57, .66, .84], [236, 325, .91, .78, .61], [186, 310, .89, .87, .6]];
/** In which place of the clock each of them is: the way they lie on the card already. */
const HOUR = STONES.map(([x, y], i) => ({ i, a: Math.atan2(y - 300, (x - 365) * .4) })).sort((p, q) => p.a - q.a).reduce((all, { i }, n) => { all[i] = n; return all; }, [] as number[]);
/** The time in there: it stops, and runs back, and catches up. */
const clock = path([[0, 0], [1.6, 1.6], [STOP + .35, 2.12], [STOP + .6, 2.15], [BACK, 2.15], [4.9, 1.6], [5.5, -1.6], [GO, -1.75], [6.2, 1.2], [7.4, 5.6], [8.4, 7.6], [END, 9.6]]);
const hand = (t: number) => TICKS.reduce((sum, at) => { const p = t - at; return sum + (p < 0 ? 0 : 1 - Math.exp(-p * 16) * Math.cos(p * 26)); }, 0) * (Math.PI * 2 / 11) - 5.6 * ease(t, BACK, GO + .05) ** 1.5 + 9.4 * ease(t, GO, 7.4);
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = lives(t, END), late = HOUR[i] * .035, on = ease(t, STOP + .25 + late, STOP + 1 + late) * (1 - ease(t, 6.75 + late, 7.9 + late)), a = -Math.PI + (HOUR[i] + .5) * Math.PI * 2 / 11 + hand(t), still = ease(t, STOP, STOP + .4) * (1 - ease(t, BACK, BACK + .4));
  const burst = 1 + .16 * bump(t, GO, GO + .25, 6.2, 7), cx = HEART[0] + Math.cos(a) * 262 * burst, cy = HEART[1] + 12 + Math.sin(a) * 168 * burst, tick = TICKS.reduce((s, at) => s + bump(t, at, at + .04, at + .08, at + .4), 0);
  return [mix(x, cx, on) + env * (1 - still) * 3 * Math.sin(t * 1.2 + i), mix(y, cy, on) + env * (1 - still) * 6 * Math.sin(t * 1.6 + i * 1.5), 1 + on * .04 + .05 * tick * on, env * (1 - still) * .09 * Math.sin(t * 1.4 + i * 2), 1, 1, .35 * tick * on + .55 * bump(t, GO, GO + .1, GO + .2, GO + .9), on > .02 && Math.sin(a) < .25 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 330, 395, 190], [1.9, 330, 380, 215], [3, 362, 392, 296], [4.4, 362, 392, 288], [5.2, 362, 400, 270], [5.62, 362, 400, 266], [6.2, 367, 420, 302], [7.95, 367, 440, 302]]
  : [[1.15, 330, 385, 310], [1.9, 325, 372, 330], [3, 367, 388, 610], [4.4, 367, 390, 590], [5.2, 360, 392, 520], [5.62, 358, 392, 500], [6.2, 367, 390, 650], [7.95, 367, 385, 655]], .3);
const quake = (t: number) => .4 * (t > GO ? Math.exp(-(t - GO) * 3) * ease(t, GO, GO + .06) : 0);

/** The flowers with a stone in them. */
const FLOWERS = [[67, 369], [632, 494], [500, 647], [140, 662], [685, 374], [62, 250], [650, 270]];
const LAND = landOf(CARD, 30, `uniform vec4 still, pulse; uniform float now; uniform vec2 B[7];`, `
  vec2 q=p+vec2(2.6,1.8)*env*sin(vec2(p.y*.021+now*1.5,p.x*.017+now*1.2)); vec2 v=p-vec2(310.,367.); float r=length(v), w=exp(-pow((r-pulse.x)/30.,2.))*pulse.y; q-=v/max(r,1.)*w*16.;
  vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2));
  /* Without time there is no colour either: it goes out from the stone on its brow, and comes back the same way. */
  float gone=smoothstep(still.x+4.,still.x-4.,r+26.*(ns(p*.02)-.5))*still.y; vec3 grey=mix(vec3(.13,.12,.24),vec3(.8,.8,.93),smoothstep(.05,1.,l)); c=mix(c,grey,gone*.88); c+=(smoothstep(4.,1.,abs(r+26.*(ns(p*.02)-.5)-still.x))*step(1.,still.x)*still.z)*vec3(.7,.6,.8);
  c+=w*vec3(.5,.35,.55);
  /* The stones in the flowers take the light, the near ones first. */
  for(int i=0;i<7;i++){ float d=length(p-B[i]), on=pulse.z*smoothstep(0.,.35,pulse.w-length(B[i]-vec2(310.,367.))/620.); c+=on*exp(-d*d/2600.)*(.25+.9*l*l)*vec3(.85,.7,1.)*(.75+.25*sin(now*5.+float(i))); }
  return c;`, "vec3(.42,.36,.6)");
const STONE = stonesOf(11, [4, 3], [76, 94]);
const BODY = limbs([
  { way: [[360, 690, 40], [380, 620, 44], [385, 530, 70], [360, 460, 72], [340, 425, 60]] },
  { way: [[350, 425, 36], [325, 395, 56], [335, 350, 66], [345, 305, 90]], on: [0, 4], front: 2 },
  { way: [[395, 385, 26], [450, 365, 48], [510, 345, 44], [540, 335, 30]], on: [1, 1], front: 1.7 }, { way: [[385, 410, 18], [430, 425, 22], [474, 438, 16]], on: [1, 1], front: 1.7 },
  { way: [[490, 415, 26], [530, 412, 20], [580, 388, 20], [620, 385, 20], [636, 420, 18]], on: [0, 2], front: 1.3 },
  { way: [[470, 440, 34], [480, 480, 30], [497, 495, 18]], on: [0, 2], front: 1.2 }, { way: [[322, 545, 30], [300, 575, 24], [292, 602, 20]], on: [0, 2], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = lives(t, END), sway = (d: number, v = 1.5) => Math.sin(t * v - d), up = bump(t, STOP - .1, STOP + .5, BACK, 5), bow_ = bump(t, 4.6, 5.5, GO - .05, GO + .06), out = bump(t, GO - .04, GO + .2, 6.5, 7.9), ring = t > GO ? Math.sin((t - GO) * 8) * Math.exp(-(t - GO) * 2) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s) - .02 * out + .016 * bow_;
    if (l === 1) return j ? 0 : env * .04 * sway(1.2, 1.1) + .09 * up - .14 * bow_ + .13 * out + .03 * ring;
    if (l === 2) return env * .05 * sway(1.8 + s, 1.9) - .1 * up + .13 * bow_ - .16 * out * (1 - s * .5) + .1 * ring;
    if (l === 3) return env * .06 * sway(2.1 + s, 2) + .1 * bow_ - .12 * out + .1 * ring;
    if (l === 4) return env * (.05 + .07 * s) * sway(s * 2.6, 1.8) - .1 * up * s + .16 * bow_ - .15 * out + .12 * ring * s;
    return env * .03 * sway(l + s) + (l === 6 ? .16 * out - .06 * bow_ : 0);
  };
};
const FIGURE = figureOf([221, 154, 440, 565], `uniform vec4 ghost, feel; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.3,.5,.2)); float brow=smoothstep(17.,9.,length((own-vec2(310.,367.))*vec2(1.,1.7)))*smoothstep(.12,.3,c.r-c.g); c.rgb+=brow*feel.x*vec3(.9,.45,.4); c.rgb*=1.+.2*feel.y;
  { float g=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b), z=smoothstep(.4,.95,l+.25-g*.3); vec3 glass=mix(ghost.rgb*ghost.rgb*vec3(.42,.38,.62),mix(ghost.rgb,vec3(1.),.8),z); glass+=(c.rgb-l)*.3; glass+=.3*smoothstep(.95,.6,c.a); c.rgb=mix(c.rgb,glass,step(.01,ghost.a)); } c.a*=ghost.a>0.?ghost.a*smoothstep(.35,.8,c.a):1.;${WRITTEN}`);
const BITS = fly(".3,.25,.5", "snow", "star", "glass");
/** What it was, and what it will be: where, how much later or earlier, and in which light. */
const SELVES: [number, number, number, number[]][] = [[-1, -.55, .9, [.55, .8, 1]], [1, .55, .9, [1, .72, .86]], [-2, -1.1, .8, [.6, .62, 1]], [2, 1.1, .8, [.85, .65, 1]]];

function scatter(k: Kit, t: number) {
  k.clear(); const T = clock(t)[0], env = lives(t, END), hang = ease(t, STOP + .1, STOP + .7) * (1 - ease(t, BACK, BACK + .5));
  // The snow goes by the clock: it hangs, it rises, it falls again.
  for (let i = 0; i < 210; i++) { const v = 34 + 60 * rnd(i), x = 20 + ((((700 * rnd(i + 1) + 16 * T + 14 * Math.sin(T * 1.3 + i)) % 700) + 700) % 700), y = 140 + ((((740 * rnd(i + 2) + v * T) % 740) + 740) % 740), s = 1.8 + 4.4 * rnd(i + 3) ** 2; k.bit(x, y, s * (1 + .25 * hang), 0, 1, .97, 1, env * .95, 0, .3 + .7 * hang * rnd(i + 4)); }
  // Where it hangs it glitters.
  for (let i = 0; i < 40; i++) { const at = STOP + .5 + 2.2 * rnd(i + 10), age = t - at; if (age < 0 || age > .55) continue; k.bit(40 + 650 * rnd(i + 11), 185 + 400 * rnd(i + 12), (5 + 9 * rnd(i + 13)) * Math.sin(age / .55 * Math.PI), 0, .95, .9, 1, 1, 1, .8); }
  const age = t - GO;
  if (age > 0) {
    for (let i = 0; i < 170; i++) { const life = 1 + 1.4 * rnd(i + 20), p = age / life; if (p > 1) continue; const a = rnd(i + 21) * 6.283, d = 50 + (260 + 900 * rnd(i + 22)) * slow(age, 2.2), c = STONES[i % 11], star = i % 3 === 0; k.bit(GEM[0] + 40 + Math.cos(a) * d, GEM[1] + Math.sin(a) * d * .8 + 30 * age * age, (star ? 7 + 9 * rnd(i + 23) : 4 + 9 * rnd(i + 24)) * ease(age, 0, .08) * (1 - ease(p, .5, 1)), star ? 0 : age * 4 + i, c[2], c[3], c[4], 1, star ? 1 : 2, rnd(i + 25)); }
    FLOWERS.forEach(([x, y], f) => { const on = age - Math.hypot(x - GEM[0], y - GEM[1]) / 620; for (let i = 0; i < 9; i++) { const s = on - rnd(i + f * 9) * .9; if (s < 0 || s > 1.3) continue; const a = -1.571 + 2.4 * (rnd(i + f * 9 + 1) - .5); k.bit(x + Math.cos(a) * 46 * s, y + Math.sin(a) * 74 * s, (5 + 8 * rnd(i + f * 9 + 2)) * Math.sin(s / 1.3 * Math.PI), 0, 1, .9, 1, 1, 1, .8); } });
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), all = STONES.map((_, i) => stone(i, t)), T = clock(t)[0], age = Math.max(0, t - GO), stopped = Math.max(0, t - STOP);
  const float_ = env * 3 * Math.sin(T * 1.4) - 16 * bump(t, STOP, 3, 5.2, 5.6) - 10 * bump(t, GO, GO + .3, 6.4, 7.9);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, now: T, "B[0]": FLOWERS.flat(), still: [age > 0 ? 9999 : stopped > 0 ? 800 * (1 - Math.exp(-stopped * 2.4)) : 0, age > 0 ? 1 - ease(age, .05, .5) : 1, stopped > 0 && age <= 0 ? Math.exp(-stopped * 1.6) : 0, 0], pulse: [30 + 900 * slow(age, 1.4), age > 0 ? Math.exp(-age * 1.7) : 0, ease(t, GO, GO + .2) * (1 - ease(t, 7.6, 8.8)), age] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 11);
  const brow = bump(t, STOP - .45, STOP, STOP + .3, 3) + TICKS.reduce((s, at) => s + .6 * bump(t, at, at + .05, at + .1, at + .45), 0) + bump(t, 4.6, 5.5, GO, 6.4);
  const him = (at: number, x: number, z: number, ghost: number[]) => k.net(figure, { H: 3, M: 1, cam, res, mid: [380, 560], face: 1, squash: [1, 1], pose: [380 + x, 560 + float_, z, 0], T: t, env, open: 0, ink, alpha, ghost, feel: [brow, bump(t, GO, GO + .15, 6.2, 7.6), 0, 0], ...BODY.pose(moves(at)) });
  gem(0);
  const wide = ease(t, 4.55, 5.25) * (1 - ease(t, GO - .16, GO + .1) * .999); if (wide > .001 && t < GO + .1) for (let i = SELVES.length - 1; i >= 0; i--) { const [side, late, z, c] = SELVES[i]; him(t + late * .8, side * 104 * wide, mix(1, z, wide), [c[0], c[1], c[2], .8 * ease(wide, 0, .3)]); }
  him(t, 0, 1, [0, 0, 0, 0]); gem(1); scatter(k, t); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 2, { kind: "lowpass", tone: [[0, 600], [.8, 420], [1, 120]], loud: [[.2, .12], [.85, .12]] });
  wind(STOP - .35, .8, { deep: true, kind: "lowpass", tone: [[0, 900], [1, 60]], loud: [[.4, .9]] });
  for (const at of TICKS) { wind(at, .07, { tone: [[0, 2600], [1, 1900]], loud: [[.06, .6]], q: 9 }); thud(at, 900, 520, .05, .22); }
  wind(BACK, 1.2, { tone: [[0, 260], [1, 2600]], loud: [[.95, .5]], q: 2.4, pan: [.7, -.7] });
  thud(GO, 150, 40, 1.2, .9); wind(GO, 2.8, { kind: "lowpass", tone: [[0, 5200], [.3, 1500], [1, 400]], loud: [[.04, .5], [.5, .16], [.95, .02]] });
  FLOWERS.forEach(([x, y], i) => wind(GO + Math.hypot(x - GEM[0], y - GEM[1]) / 620 + .1, .7, { tone: [[0, 1500 + i * 260], [1, 1450 + i * 260]], loud: [[.05, .22], [.4, .06]], q: 34, pan: [x / 367 - 1, x / 367 - 1] })); say(196, GO - .02, .9, 1);
}
export const espeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, fore: 5 }, voices: [196], net: [92, 118], programs: { home: REST, land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
