// Jolteon ex, Prismatic Evolutions 153, and its Flashing Spear. Every quill stands up, and it is off: the picture cannot keep up and turns into nothing but speed. It runs, with its own colours behind it, gathers itself, and leaps right out at us, and where it lands the card is still there.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 9.7, OFF = 2.45, LEAP = 5.35, FROM = [185, 592], MID = [370, 440];
/** How far it has run, in strides. */
const strides = (t: number) => 2.15 * Math.max(0, t - OFF) * ease(t, OFF, OFF + .5), run = (t: number) => ease(t, OFF, OFF + .35) * (1 - ease(t, LEAP - .3, LEAP));
const shots = (wide: number) => soften(wide < 1
  ? [[1.1, 395, 315, 210], [1.7, 380, 330, 250], [2.3, 350, 380, 290], [2.9, 367, 420, 302], [5, 367, 430, 302], [5.5, 367, 430, 302], [6.3, 390, 430, 302], [7.6, 380, 430, 302]]
  : [[1.1, 395, 305, 320], [1.7, 380, 315, 420], [2.3, 345, 370, 560], [2.9, 367, 395, 650], [5, 367, 405, 655], [5.5, 367, 395, 655], [6.3, 367, 385, 645], [7.6, 367, 382, 655]], .28);
const quake = (t: number) => .5 * (t > LEAP + .28 ? Math.exp(-(t - LEAP - .28) * 3.4) * ease(t, LEAP + .28, LEAP + .34) : 0) + .1 * run(t) + .1 * bump(t, 1.5, 2.2, 2.3, OFF);

const LAND = landOf(CARD, 30, `uniform vec4 go, bolt; uniform float shade;
/* Wedges of flat colour out of one point, as this card has them; each stretch of a wedge flies outwards. */
vec3 paint_(float k){ return k<.2?vec3(.96,.5,.12):k<.36?vec3(.9,.29,.11):k<.52?vec3(.82,.86,.27):k<.66?vec3(.98,.75,.16):k<.86?vec3(.31,.2,.27):vec3(1.,.99,.93); }
vec4 wedges(float a, float r, float n, float off_, float fast){ float x=fract((a+.37)/6.2831853+.5)*n, i=floor(x), f=fract(x), b=.15+.7*h1(vec2(i,off_)); float id=f<b?i:i+.5; vec2 cell=vec2(id,off_+3.); float across=abs((f<b?f/b:(f-b)/(1.-b))-.5); float z=log2(max(r,2.))*1.15+across*min(1.,16./n)*1.5-go.y*fast*(.7+.6*h1(cell+1.))+9.*h1(cell); float k=floor(z); return vec4(paint_(h1(vec2(id*7.1+k*13.7,off_))),h1(vec2(id,9.))); }`, `
  vec2 v=p-vec2(185.,592.); float r=length(v), a=atan(v.y,v.x); vec3 c=land(p); float l=dot(c,vec3(.35,.5,.15));
  /* It holds its breath: only plum and ash are left, and the point it will start from. */
  c=mix(c,mix(vec3(.2,.13,.2),vec3(.62,.5,.5),l*l),shade*.8*smoothstep(20.,150.,r));
  if(go.x>0.){
    float tear=r-go.x*1100.+130.*(h1(vec2(floor((a/6.2831853+.5)*46.),2.))-.5), on=smoothstep(4.,-4.,tear);
    vec4 w1=wedges(a,r,22.,1.,1.), w2=wedges(a+.05,r,57.,5.,1.6); vec3 s=w1.rgb; s=mix(s,w2.rgb,step(.62,w2.a)); s=mix(s,vec3(1.,.99,.92),smoothstep(95.,30.,r+14.*sin(a*9.+T*20.)));
    c=mix(c,s,on*go.z);
  }
  c=mix(c,vec3(1.,.98,.88),bolt.x); return c;`, "vec3(.62,.36,.2)");
const BODY = limbs([
  { way: [[250, 470, 70], [330, 455, 80], [400, 440, 60]] },
  { way: [[370, 400, 46], [385, 340, 80], [370, 270, 110], [340, 190, 130], [320, 90, 120]], on: [0, 1], front: 1.9 },
  { way: [[430, 445, 44], [540, 415, 52], [650, 372, 60]], on: [0, 2], front: 1.5 }, { way: [[430, 478, 34], [520, 515, 36], [610, 540, 36]], on: [0, 2], front: 1.1 },
  { way: [[262, 470, 60], [205, 465, 50], [160, 455, 40]], on: [0, 0] }, { way: [[245, 490, 34], [205, 530, 26], [195, 565, 22]], on: [0, 0], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .4, 1.1) * (1 - ease(t, 7.7, 8.5)), sway = (d: number, v = 1.6) => Math.sin(t * v - d), on = run(t), g = strides(t) * 6.283, low = bump(t, 1.4, 2.2, 2.32, OFF + .06) + .9 * bump(t, LEAP - .4, LEAP - .04, LEAP, LEAP + .16), out = bump(t, LEAP, LEAP + .24, LEAP + .5, 6.9), ring = t > LEAP + .3 ? Math.sin((t - LEAP - .3) * 9) * Math.exp(-(t - LEAP - .3) * 2) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .01 * sway(s) + on * .16 * Math.sin(g + .4) * (j ? -1 : 1) + .06 * low - .05 * out;
    if (l === 1) return j ? env * .01 * sway(1 + s, 2) : env * .035 * sway(1.2) - on * .13 * Math.sin(g - .5) + .14 * low - .09 * out + .04 * ring;
    if (l === 2) return env * .012 * sway(1) + (j ? on * (.25 - .55 * Math.cos(g + .5)) : on * (.45 + .62 * Math.sin(g))) + (j ? -.3 : .42) * low - .06 * out + .04 * ring;
    if (l === 3) return env * .012 * sway(2) + (j ? on * (.2 - .5 * Math.cos(g - .4)) : on * (.05 + .62 * Math.sin(g - .8))) + (j ? .2 : -.18) * low + .08 * out - .04 * ring;
    if (l === 4) return env * .07 * sway(s * 2, 2.6) + on * .14 * Math.sin(g - 1.4 - s) - .14 * low + .1 * ring;
    return env * .012 * sway(l) + (j ? on * (-.2 + .5 * Math.sin(g + 2)) : on * (.1 - .72 * Math.sin(g + .7))) + .2 * low - .2 * out;
  };
};
/** `ghost`: a flat colour in its shape, and how much of that. `spike`: how far its quills stand off. */
const FIGURE = figureOf([136, 44, 551, 530], `uniform vec4 ghost; uniform float spike; uniform float ink; ${BODY.glsl}`, ` p=limb(b);
  vec2 o=b-vec2(372.,330.); float far=smoothstep(70.,190.,length(o))*smoothstep(430.,330.,b.y+.15*(b.x-300.))*smoothstep(470.,400.,b.x); p+=normalize(o)*far*spike*(9.+9.*sin(b.x*.13+b.y*.09))+far*spike*3.*vec2(sin(T*70.+b.y*.1),sin(T*83.+b.x*.1));`, `
  c.rgb=mix(c.rgb,ghost.rgb,ghost.a); c.rgb+=c.rgb*spike*.12;${WRITTEN}`);
/** A bolt as the card draws them: thin at both ends, with corners, pale with a yellow edge. */
const BOLT: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, from, to; uniform vec3 cam; uniform float thick, seed; out vec2 q; void main(){ q=a; vec2 d=to-from; vec2 n=normalize(vec2(-d.y,d.x)); vec2 p=mix(from,to,a.y*.5+.5)+n*a.x*(thick*3.+length(d)*.16); q.x*=(thick*3.+length(d)*.16); vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float seed, thick, how, grown; uniform vec2 from, to; float h1(float x){ return fract(sin(x*91.7+seed*37.1)*4375.5); }
void main(){ float y=q.y*.5+.5, L=length(to-from), n=5., i=floor(y*n), f=fract(y*n); float a=i<1.?0.:h1(i)-.5, b=i>n-2.?0.:h1(i+1.)-.5; float x=mix(a,b,f)*L*.26, w=thick*(.25+1.2*sin(3.1416*pow(y,.8))); float slope=(b-a)*L*.26*n/L; float d=abs(q.x-x)/sqrt(1.+slope*slope); if(y>grown) discard; float e=1.2; float core=smoothstep(w*.55+e,w*.55,d), out_=smoothstep(w+e,w,d); o=vec4(mix(vec3(.98,.78,.12),vec3(1.,.99,.88),core),1.)*out_*how; }`];
const STONE = stonesOf(10, [4, 3], [66, 67]);
const BITS = fly(".28,.14,.2", "star", "streak", "glass", "ember");
const HUES = [[.35, .78, .95], [.95, .3, .55], [.98, .85, .25], [.62, .42, .85], [.55, .85, .4]];

/** Where it is: x, y, how large, how far round. */
function pose(t: number): number[] {
  const env = ease(t, .4, 1.1) * (1 - ease(t, 7.7, 8.6)), on = run(t), g = strides(t) * 6.283, low = bump(t, 1.4, 2.2, 2.32, OFF + .05), dash = bump(t, OFF - .02, OFF + .35, OFF + .5, 3.6);
  const u = t - LEAP, gather = bump(t, LEAP - .5, LEAP - .05, LEAP, LEAP + .14), fly_ = u > 0 ? 1 - Math.exp(-u * 7) : 0, home = ease(t, LEAP + .42, 6.95);
  const size = mix(1, .8, ease(t, OFF, OFF + .4) * (1 - ease(t, LEAP - .02, LEAP + .1))) * (1 - .05 * gather) + .62 * fly_ * (1 - home);
  return [MID[0] - 24 * low + on * (26 * Math.sin(t * 1.9) - 10) + 70 * dash - 46 * gather + 34 * fly_ * (1 - home) + env * 2 * Math.sin(t), MID[1] + 16 * low - on * 30 * Math.max(-.35, Math.sin(g + .2)) + 24 * gather + (-22 * Math.sin(clamp(u / .9) * 3.1416)) * (1 - home) + env * 3 * Math.sin(t * 1.5), size, .03 * low - on * .07 * Math.cos(g) + .05 * gather - .1 * fly_ * (1 - home)];
}
/** The stones: the four that are printed, and six more that are only there while it runs. */
const STONES = [[123, 360.8, .55, .78, .27], [174, 361.8, .52, .42, .68], [224, 354.8, .4, .78, .87], [80, 346.8, .97, .62, .45], [0, 0, .92, .27, .24], [0, 0, .98, .8, .24], [0, 0, .24, .75, .78], [0, 0, .94, .47, .75], [0, 0, .86, .84, .84], [0, 0, .35, .24, .59]];
/** They cannot keep up, are dragged along, and race round it as fast as it runs; when it leaps they fly past us. */
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = ease(t, .4, 1.1) * (1 - ease(t, 7.7, 8.6)), late = i * .035, real = i < 4, on = ease(t, OFF + .02 + late, OFF + .55 + late) * (1 - ease(t, LEAP + .75 + late, 7.1 + late * .6)), [px, py, pz] = pose(t - .06), u = Math.max(0, t - LEAP), a = i * Math.PI / 5 - 5.6 * Math.max(0, t - OFF) - 1.5 * slow(u, 1.2), wide = 1 + 1.5 * (1 - Math.exp(-u * 4.5)) * (1 - ease(u, .5, 1.6)), sin = Math.sin(a);
  const shiver = bump(t, 1.35, 2.2, 2.35, OFF + .1), rx = px - 25 + Math.cos(a) * 262 * pz * wide, ry = py - 10 + sin * 96 * pz * wide + 26 * Math.cos(a);
  return [mix(real ? x : px, rx, on) + env * 2.5 * Math.sin(t * 1.3 + i) + shiver * 2.2 * Math.sin(t * 60 + i * 9), mix(real ? y : py - 40, ry, on) + env * (1 - on) * 4 * Math.sin(t * 1.8 + i), (real ? 1 : on) * mix(1, .92 + .34 * sin, on) * (1 + .5 * (wide - 1)), env * .07 * Math.sin(t * 1.5 + i) - on * a * .5, 1 + .12 * run(t), 1 - .5 * bump(t, 1.4, 2.1, OFF, OFF + .2), .55 * bump(t, OFF, OFF + .1, OFF + .2, OFF + .6) + .6 * bump(t, LEAP, LEAP + .1, LEAP + .3, LEAP + .8), on > .4 && sin < 0 ? 0 : 1];
}
const STRIKES: [number, number, number, number, number][] = [[1.55, 250, 230, 120, 90], [1.8, 200, 330, 60, 420], [2.02, 330, 200, 430, 60], [2.2, 240, 280, 40, 220], [LEAP + .3, 300, 420, 40, 190], [LEAP + .34, 460, 330, 700, 200], [LEAP + .4, 520, 480, 690, 660], [LEAP + .46, 260, 500, 60, 640], [6.2, 330, 230, 220, 60], [6.45, 600, 370, 700, 240]];

function scatter(k: Kit, t: number) {
  k.clear(); const on = run(t), low = bump(t, 1.4, 2.2, 2.35, 2.7);
  if (low > 0) for (let i = 0; i < 70; i++) { const life = .45, n = Math.floor((t + rnd(i) * life) / life), age = t + rnd(i) * life - n * life, id = i + n * 71, a = rnd(id) * 6.283, d = 120 + 90 * rnd(id + 1) - 130 * age; k.bit(300 + Math.cos(a) * d, 350 + Math.sin(a) * d * .8, 9 + 14 * rnd(id + 2), a + 1.571, 1, .95, .5, low * Math.sin(age / life * Math.PI), 1, rnd(id + 3)); }
  if (on > 0) for (let i = 0; i < 90; i++) { const life = .42 + .3 * rnd(i + 10), n = Math.floor((t + rnd(i + 11)) / life), p = (t + rnd(i + 11)) / life - n, id = i + n * 97, a = rnd(id + 12) * 6.283, d = 40 + 900 * p * p, c = HUES[id % 5]; k.bit(FROM[0] + Math.cos(a) * d, FROM[1] + Math.sin(a) * d, i % 4 ? 22 + 60 * p : 4 + 14 * p, i % 4 ? a + 1.571 : 0, i % 4 ? 1 : c[0], i % 4 ? .99 : c[1], i % 4 ? .85 : c[2], on * ease(p, 0, .15), i % 4 ? 1 : 0, rnd(id + 13)); }
  const age = t - LEAP - .28;
  if (age > 0) for (let i = 0; i < 190; i++) { const life = .9 + 1.3 * rnd(i + 20), p = age / life; if (p > 1) continue; const a = rnd(i + 21) * 6.283, d = 60 + (300 + 1050 * rnd(i + 22)) * slow(age, 2.3), c = HUES[i % 5], s = i % 3; k.bit(390 + Math.cos(a) * d, 400 + Math.sin(a) * d * .8 + 60 * age * age, (s ? 6 + 9 * rnd(i + 23) : 5 + 8 * rnd(i + 24)) * ease(age, 0, .06) * (1 - ease(p, .5, 1)), s ? .3 * Math.sin(i) : age * 6 + i, c[0], c[1], c[2], 1, s ? 0 : 2, s ? .2 : rnd(i)); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bolt, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { env, vel, whole, ink, sheen } = frame(t, END, k.shot), on = run(t), open_ = Math.max(0, t - OFF), over = ease(t, LEAP + .5, 7);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, go: [t > OFF ? (t < LEAP + .5 ? 1 - Math.exp(-open_ * 3.4) + .1 * open_ : (1 - over) * 1.2) : 0, 4.4 * open_ + 1.4 * slow(Math.max(0, t - LEAP), 1.5), 1, 0], shade: bump(t, 1.35, 2.15, OFF, OFF + .3), bolt: [.55 * bump(t, LEAP + .26, LEAP + .32, LEAP + .33, LEAP + .75) + .12 * bump(t, OFF, OFF + .06, OFF + .08, OFF + .35), 0, 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, him = (at: number, ghost: number[], a: number) => { const [x, y, z, r] = pose(at); k.net(figure, { H: 3, M: 1, cam, res, mid: MID, face: 1, squash: [1, 1], pose: [x, y, z, r], T: t, env, open: 0, ink, alpha: a, ghost, spike: bump(t, 1.35, 2.2, 2.5, 3) + .7 * bump(t, LEAP + .1, LEAP + .34, LEAP + .6, 6.9), ...BODY.pose(moves(at)) }); };
  const strike = (front: boolean) => STRIKES.forEach(([at, x0, y0, x1, y1], i) => { const age = t - at; if (age < 0 || age > .42 || (i % 2 === 0) !== front) return; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.quad(bolt, { cam, res, from: [x0, y0], to: [x1, y1], thick: 7 * (1 - age / .5), seed: i + 1, how: 1 - ease(age, .24, .42), grown: ease(age, 0, .09) * 1.01 }); });
  const gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 10);
  strike(false); gem(0);
  // Its own shape stays behind for a moment, in the colours of the card.
  const trail = Math.max(on, bump(t, LEAP, LEAP + .08, LEAP + .3, LEAP + .6)); if (trail > 0) [[.17, .31, .2, .27], [.115, .9, .3, .12], [.06, .85, .87, .3]].forEach(([late, r, g, b], i) => { const back = t - late; k.net(figure, { H: 3, M: 1, cam, res, mid: MID, face: 1, squash: [1, 1], pose: (([px, py, pz, pr]) => [px - on * (46 - i * 13) * (3 - i) * .55, py + on * (3 - i) * 7, pz, pr])(pose(back)), T: t, env, open: 0, ink, alpha: alpha * trail * .85, ghost: [r, g, b, 1], spike: 0, ...BODY.pose(moves(back)) }); });
  him(t, [0, 0, 0, 0], alpha); gem(1); strike(true); scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 2.2, { kind: "lowpass", tone: [[0, 300], [1, 700]], loud: [[.2, .08], [.95, .2]] });
  for (let i = 0; i < 24; i++) wind(1.45 + 1 * rnd(i + 50), .06, { kind: "highpass", tone: [[0, 3200 + 3000 * rnd(i)], [1, 2000]], loud: [[.1, .2 + .2 * rnd(i + 1)]], pan: [rnd(i + 2) - .5, rnd(i + 3) - .5] });
  STRIKES.forEach(([at], i) => { wind(at, .3, { kind: "highpass", tone: [[0, 5200], [1, 1300]], loud: [[.03, i < 4 ? .3 : .42], [.3, .08]], pan: [(i % 3 - 1) * .5, 0] }); });
  thud(OFF, 170, 45, .5, .7); wind(OFF, 2.9, { tone: [[0, 500], [.15, 1700], [.9, 1300], [1, 600]], loud: [[.08, .5], [.9, .42]], q: .7, pan: [-.5, .3] });
  for (let i = 0; i < 6; i++) { const at = OFF + .5 + i / 2.15; if (at < LEAP - .2) { thud(at, 120, 60, .12, .4); thud(at + .09, 105, 55, .12, .32); } }
  thud(LEAP + .28, 110, 30, 1.3, 1.1); wind(LEAP + .26, 1.7, { kind: "lowpass", tone: [[0, 7000], [.25, 1800], [1, 260]], loud: [[.03, .8], [.35, .3], [.9, .04]] }); say(135, LEAP - .02, .95, 1.04);
}
export const jolteonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5 }, voices: [135], net: [116, 112], programs: { land: LAND, stones: STONE, figure: FIGURE, bolt: BOLT, bits: BITS }, paint, score };
