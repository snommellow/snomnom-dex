// Eevee ex, Prismatic Evolutions 167, whose ability is called Rainbow DNA. It sits among its flowers and thinks of all it could become. One after another they are there, each out of its own card and each in its own colour, which runs over the picture like paint in water. For a moment the whole family is together; then all of it goes into Eevee.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 10.8, FIRST = 1.95, GO = 6.35, MID = [335, 560];
const comes = (i: number) => FIRST + i * .43 - i * i * .009;
/** Vaporeon, Jolteon, Flareon, Espeon, Umbreon, Leafeon, Glaceon, Sylveon: their colour, what flies about them, and their voice. */
const KIN: [number[], number, number][] = [[[.42, .72, .95], 0, 134], [[1, .86, .3], 1, 135], [[1, .5, .24], 2, 136], [[.95, .6, .85], 3, 196], [[.36, .36, .66], 1, 197], [[.5, .82, .42], 4, 470], [[.62, .92, 1], 5, 471], [[1, .56, .72], 6, 700]];
/** Where each of them stands, on a wide screen and on a high one: x, y, how large. */
const WIDE = [[112, 296, .37], [612, 300, .37], [112, 484, .37], [632, 470, .39], [222, 250, .33], [500, 256, .34], [214, 516, .33], [522, 514, .35]], HIGH = [[272, 268, .27], [462, 272, .28], [262, 392, .27], [474, 388, .28], [367, 226, .25], [470, 640, .29], [264, 640, .28], [367, 690, .28]];
/** The stones on its card: pink, yellow, violet, pale and deep blue. The others, orange, green, rose, come out of its crown. */
const STONES = [[423.8, 224.8, .88, .75, .76], [511.8, 251.8, .88, .83, .6], [580.8, 281.8, .59, .58, .75], [342.8, 197.8, .68, .83, .93], [260.8, 180.8, .32, .54, .76], [0, 0, .98, .51, .27], [0, 0, .47, .8, .43], [0, 0, .96, .37, .63], [0, 0, .92, .96, .98], [0, 0, .26, .57, .89]].map(([x, y]) => [x, y]), OF = [4, 1, 5, 0, 2, 6, 3, 7];
/** How large Eevee is just now, and where: it makes room for the others. */
function stand(t: number, high: boolean) {
  const small = ease(t, 1.8, 2.75) * (1 - ease(t, GO - .05, GO + 1)), hop = KIN.reduce((s, _, i) => s + bump(t, comes(i) + .06, comes(i) + .17, comes(i) + .18, comes(i) + .34), 0);
  return { x: mix(MID[0], high ? 352 : 345, small), y: mix(MID[1], high ? 535 : 520, small) - 7 * hop - 34 * bump(t, GO, GO + .24, GO + .3, GO + .95), size: mix(1, high ? .56 : .66, small) * (1 + .05 * bump(t, GO, GO + .16, 7, 8.2)), small, hop };
}
/** Its own stone leaves the ring, flies to its place and bursts: there it stands. */
function gem_(n: number, t: number, high: boolean): number[] {
  const i = OF.indexOf(n); if (i < 0) return [0, 0, 0, 0, 1, 1, 0, 1];
  const e = stand(t, high), real = STONES[n][0] > 0, [hx, hy] = real ? STONES[n] : [335, 215], env = ease(t, .4, 1.3) * (1 - ease(t, 8.9, 9.7)), x0 = e.x + (hx - MID[0]) * e.size + env * 3 * Math.sin(t * 1.2 + n), y0 = e.y + (hy - MID[1]) * e.size + env * 5 * Math.sin(t * 1.6 + n * 1.7);
  const [x, y, s] = (high ? HIGH : WIDE)[i], at = comes(i), u = ease(t, at - .4, at + .02), back = t - GO, turn = env * .08 * Math.sin(t * 1.4 + n);
  if (back > 0) { const p = ease(back, .02 + i * .03, 1.35 + i * .05), a = i * .785 + 2.6 * slow(back, 1.3), d = 250 * Math.sin(Math.min(1, p * 1.05) * Math.PI) ** .8 * (high ? .6 : 1); return [mix(e.x, x0, p) + Math.cos(a) * d, mix(e.y - 90, y0, p) + Math.sin(a) * d * .75, (real ? 1 : 1 - ease(back, .7, 1.5)) * mix(.4, e.size, p) * ease(back, 0, .15), turn + (1 - p) * 3, 1, 1, .8 * (1 - ease(back, .05, .6)), 1]; }
  if (t > at + .16) return [0, 0, 0, 0, 1, 1, 0, 1];
  const lift = Math.sin(u * Math.PI) * (high ? 60 : 90); return [mix(x0, x, u), mix(y0, y, u) - lift, (real ? 1 : ease(u, 0, .3)) * mix(e.size, s * 1.7, u) * (1 + .6 * ease(t, at, at + .14)) * (1 - ease(t, at + .08, at + .16)), turn + u * u * 5, 1, 1, .25 * bump(t, at - .55, at - .4, at - .3, at - .1) + ease(t, at - .08, at + .06), 1];
}
function kin(i: number, t: number, high: boolean): number[] {
  const [x, y, s] = (high ? HIGH : WIDE)[i], at = comes(i), age = t - at, side = x < 366 ? -1 : 1, up = age <= 0 ? 0 : 1 - Math.exp(-age * 9) * Math.cos(age * 13), go = ease(t, GO - .5 + i * .035, GO + .02), idle = ease(age, .6, 1.2) * (1 - go);
  const joy = idle * Math.max(0, Math.sin((t - at) * 5.2 + i * 1.7)) ** 3 * bump(t, 5, 5.3, GO - .5, GO - .3), px = x, py = y - joy * 16 + idle * 2 * Math.sin(t * 2 + i) - 18 * bump(age, 0, .14, .18, .5), a = go * 2.4 * side, dx = (px - 367) * (1 - go), dy = (py - 440) * (1 - go);
  return [367 + dx * Math.cos(a) - dy * Math.sin(a), 440 + dx * Math.sin(a) + dy * Math.cos(a), age < 0 || t > GO + .03 ? 0 : s * .86 * up * (1 - .72 * go), idle * .03 * Math.sin(t * 1.7 + i) + a * .5 - side * .25 * (1 - ease(age, 0, .4)), 1, 1, .95 * (1 - ease(age, .06, .4)) + .8 * ease(go, .3, 1), y > 440 ? 1 : 0];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 305, 410, 190], [1.75, 310, 412, 205], [2.7, 360, 430, 290], [5.6, 367, 440, 302], [6.3, 367, 450, 275], [6.95, 360, 440, 302], [8.6, 360, 440, 302]]
  : [[1.15, 305, 405, 310], [1.75, 312, 402, 350], [2.7, 360, 390, 600], [5.6, 367, 388, 655], [6.3, 367, 410, 560], [6.95, 367, 400, 650], [8.6, 367, 395, 655]], .3);
const quake = (t: number) => .3 * (t > GO ? Math.exp(-(t - GO) * 3) * ease(t, GO, GO + .06) : 0);

const HUES = `vec3[8](${KIN.map(([c]) => `vec3(${c.map((v) => v.toFixed(3)).join(",")})`).join(",")})`;
const LAND = landOf(CARD, 30, `uniform vec4 D[8], pulse; uniform float whirl;
const vec3 HUE[8]=${HUES};`, `
  vec2 q=p+env*vec2(2.4,1.8)*sin(vec2(p.y*.018+T*1.4,p.x*.016+T*1.1)); vec2 v=p-vec2(350.,440.); float r=length(v); float w=exp(-pow((r-pulse.x)/36.,2.))*pulse.y; q-=v/max(r,1.)*w*18.;
  vec3 c=land(q); float l=dot(c,vec3(.32,.5,.18)); vec3 base=c;
  /* Paint in water: a torn edge that feels its way, and where it dries the colour is thicker. */
  float n=ns(p*.016)*.55+ns(p*.045+3.)*.3+ns(p*.13+8.)*.15;
  for(int i=0;i<8;i++){ if(D[i].z<=0.) continue; float d=length(p-D[i].xy)+190.*(n-.5)+40.*(ns(p*.05+float(i)*7.)-.5), in_=smoothstep(D[i].z,D[i].z-16.,d), rim=smoothstep(30.,2.,D[i].z-d)*in_; vec3 h=HUE[i]; vec3 wash=mix(h*h*.62,mix(h,vec3(1.),.45),smoothstep(.2,.95,l+.12*(n-.5))); c=mix(c,wash,in_*.8*D[i].w); c=mix(c,h*(.45+.4*l),rim*.5*D[i].w); }
  /* When it has all gone into Eevee the picture is itself again, from there outwards. */
  float back=smoothstep(pulse.x+6.,pulse.x-10.,r+90.*(n-.5))*step(1.,pulse.x); c=mix(c,base,back); float arc=(atan(v.y,v.x)/6.2831853+.5)*16.+1.6*(ns(p*.03)-.5)+T*.8; vec3 bow=HUE[int(mod(floor(arc),8.))]; c=mix(c,bow*(.7+.45*l),smoothstep(75.,10.,abs(r+90.*(n-.5)-pulse.x+30.))*pulse.z);
  return c;`, "vec3(.8,.76,.66)");
const FAMILY = stonesOf(8, [4, 2], [448, 448]), STONE = stonesOf(10, [4, 3], [91, 105]);
const BODY = limbs([
  { way: [[340, 628, 70], [340, 560, 80], [315, 500, 72]] },
  { way: [[308, 478, 50], [305, 410, 78], [312, 320, 90], [325, 215, 130]], on: [0, 2], front: 2 },
  { way: [[262, 325, 14], [232, 270, 24], [204, 196, 22]], on: [1, 2], front: 1.7 }, { way: [[388, 356, 16], [450, 342, 24], [545, 325, 22]], on: [1, 2], front: 1.7 },
  { way: [[420, 512, 26], [470, 500, 46], [530, 450, 66], [585, 365, 34]], on: [0, 1], front: 1.3 },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .4, 1.2) * (1 - ease(t, 8.7, 9.5)), sway = (d: number, v = 1.5) => Math.sin(t * v - d), out = bump(t, GO, GO + .22, 7.2, 8.6), ring = t > GO ? Math.sin((t - GO) * 8) * Math.exp(-(t - GO) * 1.9) : 0;
  // It looks to each that comes.
  const look = KIN.reduce((sum, _, i) => sum + (WIDE[i][0] < 366 ? -1 : 1) * bump(t, comes(i), comes(i) + .2, comes(i) + .3, comes(i) + .55), 0), start = KIN.reduce((sum, _, i) => sum + bump(t, comes(i) + .05, comes(i) + .16, comes(i) + .2, comes(i) + .42), 0), wag = bump(t, 1.9, 2.6, 6, 6.4);
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s);
    if (l === 1) return j ? 0 : env * .04 * sway(1.2, 1.2) + .1 * look - .05 * out + .05 * ring;
    if (l === 2) return env * .05 * sway(1.8 + s, 2.1) - .12 * start + .1 * out - .12 * ring;
    if (l === 3) return env * .05 * sway(2.3 + s, 2) - .13 * start - .1 * out + .12 * ring;
    return env * (.03 + .05 * s) * sway(s * 2, 1.8) + wag * .1 * Math.sin(t * 9 - s * 1.6) - .14 * out * (1 - s) + .1 * ring;
  };
};
const FIGURE = figureOf([189, 90, 407, 552], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.32,.5,.18)); vec2 g=vec2(own.x+own.y*.58,own.x-own.y*.58)/34., i=floor(g), f=fract(g); float id=h1(i+step(f.y,f.x)*.37+1.), when=fract(id*7.3+T*.55), pick=floor(mod(id*61.+floor(id*7.3+T*.55)*3.,8.)); vec3 hue=KIN_[int(pick)]; float on=smoothstep(0.,.15,when)*smoothstep(1.,.85,when); c.rgb=mix(c.rgb,hue*(.42+.75*l),feel.x*on*.5); c.rgb+=feel.y*vec3(.32);${WRITTEN}`, `const vec3 KIN_[8]=${HUES};`);
const BITS = fly(".34,.24,.2", "drop", "star", "ember", "petal", "leaf", "glass", "heart");
const PALE = [[1, .9, .84], [1, .97, .9], [.98, .84, .76]];

function scatter(k: Kit, t: number) {
  k.clear(); const env = ease(t, .4, 1) * (1 - ease(t, 9, 9.8)), high = k.res[0] < k.res[1];
  // Petals of its own flowers.
  // Never over its face.
  const [fx, fy] = [mix(305, 330, ease(t, 1.8, 2.75)), 420];
  for (let i = 0; i < 26; i++) { const c = PALE[i % 3], x = 20 + ((700 * rnd(i) + (26 + 20 * rnd(i + 1)) * t) % 700), y = 170 + ((640 * rnd(i + 2) + (24 + 20 * rnd(i + 3)) * t) % 640); k.bit(x + 14 * Math.sin(t * 1.5 + i), y, 6 + 7 * rnd(i + 4), t * (.7 + rnd(i)) + i, c[0], c[1], c[2], env * .95 * ease(Math.hypot((x + 14 * Math.sin(t * 1.5 + i) - fx) / 105, (y - fy) / 95), .95, 1.35), 3, rnd(i + 5)); }
  KIN.forEach(([c, kind], i) => {
    const [x, y, s] = (high ? HIGH : WIDE)[i], at = comes(i) + .34, age = t - at; if (age < 0) return;
    for (let j = 0; j < 20; j++) { const id = i * 40 + j, life = .6 + .5 * rnd(id), p = age / life; if (p > 1) continue; const a = rnd(id + 1) * 6.283, d = s * 210 + 210 * slow(age, 3.2) * rnd(id + 2) * s * 2; k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d * .85 + (kind === 2 ? -60 : 90) * age * age, (5 + 7 * rnd(id + 3)) * (high ? .75 : 1) * ease(age, 0, .06) * (1 - ease(p, .55, 1)), kind === 0 || kind === 6 || kind === 1 ? .3 * Math.sin(j) : a + age * 3, c[0], c[1], c[2], 1, kind, kind === 1 ? .8 : rnd(id + 4)); }
    if (t < GO) for (let j = 0; j < 4; j++) { const id = i * 9 + j, life = 1.3, n = Math.floor((t + rnd(id + 5) * 3) / life), p = (t + rnd(id + 5) * 3) / life - n, z = id + n * 53; k.bit(x + (rnd(z) - .5) * 330 * s, y + (rnd(z + 1) - .5) * 300 * s + (kind === 0 || kind === 4 ? 34 : -34) * p, (3.5 + 4 * rnd(z + 2)) * Math.sin(p * Math.PI) * ease(age, .3, .9), rnd(z) * 6 * (kind > 2 && kind < 6 ? 1 : 0), c[0], c[1], c[2], 1, kind, .8); }
  });
  // At its feet, where the big flowers of the picture were.
  const small = ease(t, 1.9, 2.8) * (1 - ease(t, GO, GO + .8)), cx = high ? 354 : 347, cy = high ? 566 : 562, z = high ? .84 : 1;
  if (small > 0) for (const [n, fx, fy, r, tone] of [[0, -74, 6, 25, 1], [1, 66, 4, 27, 0], [2, 128, 18, 20, 1], [3, -8, 16, 31, 2], [4, -132, 20, 19, 0]]) {
    const up = ease(small, .1 + n * .06, .65 + n * .06), x = cx + fx * z, y = cy + fy * z + 1.5 * Math.sin(t * 1.6 + n), R = r * z * up, c = PALE[tone];
    for (let j = 0; j < 7; j++) { const a = j * .8976 + n * .5 + .06 * Math.sin(t * 1.3 + n); k.bit(x + Math.cos(a) * R * .85, y + Math.sin(a) * R * .55, R * .86, a, c[0] * (1 - .05 * (j % 3)), c[1] * (1 - .06 * (j % 3)), c[2] * (1 - .08 * (j % 3)), 1, 3, .5); }
    for (let j = 0; j < 9; j++) { const a = j * 2.4, d = R * .1 * Math.sqrt(j); k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, R * .12, a, .93, .72 + .1 * (j % 2), .32, 1, 2, .5); }
  }
  const age = t - GO;
  if (age > 0) for (let i = 0; i < 300; i++) { const life = 1.2 + 1.8 * rnd(i + 20), p = age / life; if (p > 1) continue; const [c, kind] = KIN[i % 8], a = rnd(i + 21) * 6.283 + age * .5, d = 40 + (260 + 950 * rnd(i + 22)) * slow(age, 1.9), it = i % 3 ? 3 : kind; k.bit(355 + Math.cos(a) * d, 430 + Math.sin(a) * d * .8 + 46 * age * age, (6 + 10 * rnd(i + 23)) * ease(age, 0, .1) * (1 - ease(p, .6, 1)), it === 0 || it === 1 || it === 6 ? .4 * Math.sin(i) : a + age * 2.6 + i, c[0], c[1], c[2], 1, it, rnd(i + 24)); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, family, stones, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), high = res[0] < res[1], age = Math.max(0, t - GO), all = KIN.map((_, i) => kin(i, t, high)), loose = STONES.map((_, n) => gem_(n, t, high)), e = stand(t, high);
  const blots = KIN.flatMap((_, i) => { const [x, y] = (high ? HIGH : WIDE)[i], a = t - comes(i) - .2; return [x, y, a > 0 && age < 1.6 ? 70 + (i < 2 ? 470 : 175) * (1 - Math.exp(-a * (i < 2 ? 1.15 : 1.9))) : 0, .95]; });
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "D[0]": blots, whirl: 0, pulse: [age > 0 ? 20 + 1250 * slow(age, 1.25) : 0, age > 0 ? Math.exp(-age * 1.8) : 0, age > 0 ? .85 * (1 - ease(age, .5, 1.3)) : 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(family, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 8);
  const rock = () => k.many(stones, { F: 6, res, cam, front: 1, alpha, "G[0]": loose.flatMap((s) => s.slice(0, 4)), "K[0]": loose.flatMap((s) => s.slice(4)) }, 10);
  gem(0);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [...MID], face: 1, squash: [1 - .02 * e.hop, 1 + .03 * e.hop], pose: [e.x, e.y, e.size, 0], T: t, env, open: 0, ink, alpha, feel: [bump(t, GO - .25, GO + .05, 7.1, 8.4), .7 * bump(t, GO - .2, GO + .02, GO + .08, GO + .5), 0, 0], ...BODY.pose(moves(t)) });
  gem(1); rock(); scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 10, { kind: "lowpass", tone: [[0, 520], [.5, 700], [.6, 1200], [1, 420]], loud: [[.1, .07], [.5, .08], [.62, .2], [.95, .03]] });
  KIN.forEach(([, , who], i) => { const at = comes(i), side = WIDE[i][0] < 366 ? -.6 : .6; wind(at, .5, { tone: [[0, 600], [.6, 1500], [1, 700]], loud: [[.6, .22]], pan: [side, side * .6] }); thud(at + .48, 210 + i * 24, 110, .12, .3); say(who, at + .34, .26, 1.06); });
  KIN.forEach((_, i) => { const f = 620 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][i] / 12); wind(comes(i) + .3, .8, { tone: [[0, f], [1, f * .995]], loud: [[.04, .3], [.4, .08]], q: 40 }); });
  wind(GO - .55, .6, { tone: [[0, 400], [1, 2800]], loud: [[.92, .4]], q: 1.6 }); thud(GO, 150, 44, 1.1, .8); wind(GO, 2.6, { kind: "lowpass", tone: [[0, 5200], [.3, 1900], [1, 420]], loud: [[.04, .5], [.5, .16], [.95, .02]] }); say(133, GO + .04, .95, 1);
}
export const eeveeEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, gems: 6 }, voices: [133, 134, 135, 136, 196, 197, 470, 471, 700], net: [94, 110], programs: { land: LAND, family: FAMILY, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
