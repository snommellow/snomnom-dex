// Jolteon ex, Prismatic Evolutions 153, and its Flashing Spear. Every quill stands up and it grows dark: only its white quills crackle. Then it is off, and the rays that are painted round it race past. It runs, its stones cannot keep up, gathers itself, and leaps right out at us; and where it lands the card is still there.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, cutsOf, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 10.5, OFF = 3, LEAP = 5.9, FROM = [185, 592], MID = [370, 440];
/** How far it has run, in strides. */
const strides = (t: number) => 2.15 * Math.max(0, t - OFF) * ease(t, OFF, OFF + .5), run = (t: number) => ease(t, OFF, OFF + .35) * (1 - ease(t, LEAP - .3, LEAP));
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
/** How full of lightning its quills are, and how dark it is round it. */
const full = (t: number) => bump(t, 1.35, 2.5, OFF + .1, OFF + .8), dark = (t: number) => bump(t, 1.5, 2.45, OFF - .05, OFF + .22);
const shots = (wide: number) => soften(wide < 1
  ? [[1.1, 395, 315, 210], [1.8, 375, 325, 250], [2.6, 350, 340, 285], [3.45, 367, 420, 302], [5.5, 367, 430, 302], [6.05, 367, 430, 302], [6.9, 390, 430, 302], [8.2, 380, 430, 302]]
  : [[1.1, 395, 305, 320], [1.8, 375, 312, 440], [2.6, 350, 325, 560], [3.45, 367, 385, 655], [5.5, 367, 395, 655], [6.05, 367, 390, 655], [6.9, 367, 385, 650], [8.2, 367, 372, 655]], .28);
const quake = (t: number) => .5 * (t > LEAP + .28 ? Math.exp(-(t - LEAP - .28) * 3.4) * ease(t, LEAP + .28, LEAP + .34) : 0);

const LAND = landOf(CARD, 30, `uniform vec4 go; uniform float shade, flash;
/* The painting itself, drawn out of the point its rays come from: what is painted there flies towards us. */
vec3 rush(vec2 v, float s, float long_){ vec3 c=vec3(0.); float j=h1(v*.731); for(int i=0;i<8;i++) c+=textureLod(L,(vec2(185.,592.)+v*s*(1.-long_*(float(i)+j)*.125)-30.)/vec2(674.,842.),1.5).rgb; return c*.125; }`, `
  vec2 v=p-vec2(185.,592.); float r=length(v), a=atan(v.y,v.x); vec3 c=land(p); float l=dot(c,vec3(.35,.5,.15));
  /* It holds its breath: it grows dark, in the plum of the card, and its quills light what is near. */
  { float d=length(p-vec2(335.,235.)); vec3 deep=mix(vec3(.055,.03,.085),vec3(.27,.19,.31),l*l); deep+=c*vec3(1.,.80,.34)*exp(-d*d/30000.)*go.w*.85; c=mix(c,deep,shade); }
  if(go.x>0.){
    float z1=fract(go.y), z2=fract(go.y+.5), w=abs(z1-.5)*2.; vec3 s=mix(rush(v,exp(-z1*.85+.1),.34),rush(v,exp(-z2*.85+.1),.34),smoothstep(.12,.88,w));
    s=mix(s,vec3(1.,.985,.90),.75*smoothstep(75.,15.,r+10.*sin(a*9.)));
    c=mix(c,s,go.x);
  }
  c=mix(c,vec3(1.,.97,.84),flash); return c;`, "vec3(.62,.36,.2)");
const BODY = limbs([
  { way: [[250, 470, 70], [330, 455, 80], [400, 440, 60]] },
  { way: [[370, 400, 46], [385, 340, 80], [370, 270, 110], [340, 190, 130], [320, 90, 120]], on: [0, 1], front: 1.9 },
  { way: [[430, 445, 44], [540, 415, 52], [650, 372, 60]], on: [0, 2], front: 1.5 }, { way: [[430, 478, 34], [520, 515, 36], [610, 540, 36]], on: [0, 2], front: 1.1 },
  { way: [[262, 470, 60], [205, 465, 50], [160, 455, 40]], on: [0, 0] }, { way: [[245, 490, 34], [205, 530, 26], [195, 565, 22]], on: [0, 0], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = lives(t), sway = (d: number, v = 1.6) => Math.sin(t * v - d), on = run(t), g = strides(t) * 6.283, low = bump(t, 1.4, 2.6, 2.85, OFF + .06) + .9 * bump(t, LEAP - .4, LEAP - .04, LEAP, LEAP + .16), out = bump(t, LEAP, LEAP + .24, LEAP + .5, LEAP + 1.55), ring = t > LEAP + .3 ? Math.sin((t - LEAP - .3) * 9) * Math.exp(-(t - LEAP - .3) * 2) * (1 - ease(t, 7.6, 8.3)) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .01 * sway(s) + on * .16 * Math.sin(g + .4) * (j ? -1 : 1) + .06 * low - .05 * out;
    if (l === 1) return j ? env * .01 * sway(1 + s, 2) : env * .035 * sway(1.2) - on * .13 * Math.sin(g - .5) + .14 * low - .09 * out + .04 * ring;
    if (l === 2) return env * .012 * sway(1) + (j ? on * (.25 - .55 * Math.cos(g + .5)) : on * (.45 + .62 * Math.sin(g))) + (j ? -.3 : .42) * low - .06 * out + .04 * ring;
    if (l === 3) return env * .012 * sway(2) + (j ? on * (.2 - .5 * Math.cos(g - .4)) : on * (.05 + .62 * Math.sin(g - .8))) + (j ? .2 : -.18) * low + .08 * out - .04 * ring;
    if (l === 4) return env * .07 * sway(s * 2, 2.6) + on * .14 * Math.sin(g - 1.4 - s) - .14 * low + .1 * ring;
    return env * .012 * sway(l) + (j ? on * (-.2 + .5 * Math.sin(g + 2)) : on * (.1 - .72 * Math.sin(g + .7))) + .2 * low - .2 * out;
  };
};
/** `ghost`: a flat colour in its shape, and how much of that. `charge`: how full of lightning its quills are, how dark it is. `row`: which gems of its brow are lit. `spike`: how far its quills stand off. */
const FIGURE = figureOf([140, 68, 546, 505], `uniform vec4 ghost; uniform vec2 charge, row; uniform float spike; uniform float ink; uniform sampler2D O; ${BODY.glsl}
vec3 stone_(float n){ return n<.5?vec3(.26,.36,.86):n<1.5?vec3(.86,.84,.2):n<2.5?vec3(.62,.36,.82):n<3.5?vec3(.74,.40,.24):n<4.5?vec3(.24,.66,.94):n<5.5?vec3(.50,.38,.84):n<6.5?vec3(.46,.82,.25):n<7.5?vec3(.96,.25,.17):vec3(.88,.86,.22); }`, ` p=limb(b);
  vec2 o=b-vec2(372.,330.); float far=smoothstep(70.,190.,length(o))*smoothstep(430.,330.,b.y+.15*(b.x-300.))*smoothstep(470.,400.,b.x); p+=normalize(o)*far*spike*(9.+9.*sin(b.x*.13+b.y*.09));`, `
  float l=dot(c.rgb,vec3(.32,.5,.18)); vec3 was=c.rgb;
  /* Its crown, and each gem on its brow for itself, drawn round on the card. */
  vec3 part=texture(O,(own-vec2(140.,68.))/vec2(546.,505.)).rgb; float pale=part.r, gem=part.g, nr=part.b*9.107; vec2 h=own-vec2(318.,520.);
  float d=length(own-vec2(330.,215.)); vec3 dim=mix(was*vec3(.20,.15,.26),was*vec3(.95,.72,.34),.8*charge.x*exp(-max(0.,d-85.)/75.)); c.rgb=mix(was,dim,charge.y*(1.-pale));
  /* Lightning in the quills: thin, with corners, running up to their tips; white, with a yellow edge, as it is painted. */
  float way=atan(h.x,-h.y)*7.5, n_=floor(way), f=fract(way)-.5, up=length(h)*.030-T*2.6, k0=floor(up), k1=fract(up), x0=h1(vec2(n_,k0))-.5, x1=h1(vec2(n_,k0+1.))-.5, off_=abs(f-mix(x0,x1,k1)*.7), there=step(.42,h1(vec2(n_+3.,floor(T*3.2+h1(vec2(n_,1.))))));
  vec3 lit=mix(was*mix(vec3(1.),vec3(.80,.78,.98),charge.y),vec3(1.,.97,.80),.42*smoothstep(.5,.95,l)); lit=mix(lit,vec3(.99,.80,.16),smoothstep(.17,.09,off_)*there*.9); lit=mix(lit,vec3(1.,1.,.93),smoothstep(.085,.045,off_)*there); c.rgb=mix(c.rgb,lit,pale*max(charge.x,charge.y));
  float glow=charge.x*min(1.,.55*smoothstep(-.2,.6,row.x-nr)+.75*exp(-(row.y-nr)*(row.y-nr)*1.3)); vec3 own_=stone_(nr); vec3 bright=mix(was*1.12+own_*.12,own_*(.5+.75*l)+.16*smoothstep(.5,.95,l),.55); c.rgb=mix(c.rgb,mix(mix(was,was*.45,charge.y),bright,glow),gem);
  c.rgb=mix(c.rgb,ghost.rgb,ghost.a);${WRITTEN}`);
/** A bolt as the card draws them: thin at both ends, with corners, pale with a yellow edge. */
const BOLT: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, from, to; uniform vec3 cam; uniform float thick, seed; out vec2 q; void main(){ q=a; vec2 d=to-from; vec2 n=normalize(vec2(-d.y,d.x)); vec2 p=mix(from,to,a.y*.5+.5)+n*a.x*(thick*3.+length(d)*.16); q.x*=(thick*3.+length(d)*.16); vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float seed, thick, how, grown; uniform vec2 from, to; float h1(float x){ return fract(sin(x*91.7+seed*37.1)*4375.5); }
void main(){ float y=q.y*.5+.5, L=length(to-from), n=5., i=floor(y*n), f=fract(y*n); float a=i<1.?0.:h1(i)-.5, b=i>n-2.?0.:h1(i+1.)-.5; float x=mix(a,b,f)*L*.26, w=thick*(.25+1.2*sin(3.1416*pow(y,.8))); float slope=(b-a)*L*.26*n/L; float d=abs(q.x-x)/sqrt(1.+slope*slope); if(y>grown) discard; float e=1.2; float core=smoothstep(w*.55+e,w*.55,d), out_=smoothstep(w+e,w,d); o=vec4(mix(vec3(.98,.78,.12),vec3(1.,.99,.88),core),1.)*out_*how; }`];
const STONE = stonesOf(6, [3, 2], [80, 102]);
/** Splinters of its own yellow crystal (0 to 4 and 7) and of its white quills (5, 6), and two of the sparkles of the card (8, 9). */
const BITS = cutsOf(4, 3);
/** Where it is: x, y, how large, how far round. */
function pose(t: number): number[] {
  const env = lives(t), on = run(t), g = strides(t) * 6.283, low = bump(t, 1.4, 2.6, 2.85, OFF + .05), dash = bump(t, OFF - .02, OFF + .35, OFF + .5, OFF + 1.15);
  const u = t - LEAP, gather = bump(t, LEAP - .5, LEAP - .05, LEAP, LEAP + .14), fly_ = u > 0 ? 1 - Math.exp(-u * 7) : 0, home = ease(t, LEAP + .42, LEAP + 1.6);
  const size = mix(1, .8, ease(t, OFF, OFF + .4) * (1 - ease(t, LEAP - .02, LEAP + .1))) * (1 - .05 * gather) + .36 * fly_ * (1 - home);
  return [MID[0] - 24 * low + on * (26 * Math.sin(t * 1.9) - 10) + 70 * dash - 46 * gather + 34 * fly_ * (1 - home) + env * 2 * Math.sin(t), MID[1] + 16 * low - on * 30 * Math.max(-.35, Math.sin(g + .2)) + 24 * gather + (-22 * Math.sin(clamp(u / .9) * 3.1416)) * (1 - home) + 58 * fly_ * (1 - home) + env * 3 * Math.sin(t * 1.5), size, .03 * low - on * .07 * Math.cos(g) + .05 * gather - .1 * fly_ * (1 - home)];
}
/** Where each stone was printed, and its colour. */
const STONES = [[40.8, 219.5, .49, .8, .91], [41.7, 291.8, .41, .66, .83], [84.7, 346.9, .92, .37, .39], [127.1, 363.4, .47, .72, .2], [173.9, 362.9, .7, .35, .84], [225, 352.3, .51, .72, .89]];
/** They cannot keep up, are dragged along, and race round it as fast as it runs; when it leaps they fly past us. */
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = lives(t), late = i * .05, on = ease(t, OFF + .02 + late, OFF + .55 + late) * (1 - ease(t, LEAP + .75 + late, LEAP + 1.9 + late)), [px, py, pz] = pose(t - .06), u = Math.max(0, t - LEAP), a = i * Math.PI / 3 - 5.6 * Math.max(0, t - OFF) - 1.5 * slow(u, 1.2), wide = 1 + 1.5 * (1 - Math.exp(-u * 4.5)) * (1 - ease(u, .5, 1.6)), sin = Math.sin(a);
  const rx = px - 25 + Math.cos(a) * 262 * pz * wide, ry = py - 10 + sin * 96 * pz * wide + 26 * Math.cos(a);
  return [mix(x, rx, on) + env * 2.5 * Math.sin(t * 1.3 + i), mix(y, ry, on) + env * (1 - on) * 4 * Math.sin(t * 1.8 + i), mix(1, .92 + .34 * sin, on) * (1 + .5 * (wide - 1)), env * .07 * Math.sin(t * 1.5 + i) - on * a * .5, 1, 1 - .8 * dark(t), .4 * bump(t, LEAP, LEAP + .1, LEAP + .3, LEAP + .8), i === 5 || (on > .4 && sin < 0) ? 0 : 1];
}
const STRIKES: [number, number, number, number, number][] = [[1.7, 250, 230, 120, 90], [1.98, 200, 330, 60, 420], [2.22, 330, 180, 470, 50], [2.44, 240, 280, 40, 220], [2.66, 380, 170, 560, 120], [LEAP + .3, 300, 420, 40, 190], [LEAP + .34, 585, 300, 705, 150], [LEAP + .4, 520, 480, 690, 660], [LEAP + .46, 260, 500, 60, 640]];

function scatter(k: Kit, t: number) {
  k.clear(); const on = run(t), low = bump(t, 1.5, 2.3, 2.7, OFF + .05), [fx, fy, fz] = pose(t), clear = (x: number, y: number) => ease(Math.hypot(x - fx - 45 * fz, y - fy + 135 * fz), 95 * fz, 140 * fz), calm = 1 - ease(t, END - 3, END - 2.2);
  // Splinters of its crystal are drawn to the quills.
  if (low > 0) for (let i = 0; i < 46; i++) { const life = .8, n = Math.floor((t + rnd(i) * life) / life), p = (t + rnd(i) * life) / life - n, id = i + n * 71, a = rnd(id) * 6.283, d = 130 + 250 * (1 - p * p), x = 325 + Math.cos(a) * d, y = 240 + Math.sin(a) * d * .85; k.bit(x, y, clear(x, y) * (7 + 8 * rnd(id + 2)) * Math.sin(p * Math.PI), p * 3 + id, 1, .96, .8, low, id % 8, 0); }
  // While it runs they fly out of the point where the rays begin.
  if (on > 0) for (let i = 0; i < 44; i++) { const life = .5 + .3 * rnd(i + 10), n = Math.floor((t + rnd(i + 11)) / life), p = (t + rnd(i + 11)) / life - n, id = i + n * 97, a = rnd(id + 12) * 6.283, d = 40 + 880 * p * p, x = FROM[0] + Math.cos(a) * d, y = FROM[1] + Math.sin(a) * d; k.bit(x, y, clear(x, y) * (6 + 15 * p), a + p * 2, 1, 1, 1, on * ease(p, 0, .15), id % 8, 0); }
  const age = t - LEAP - .28;
  if (age > 0) for (let i = 0; i < 130; i++) { const life = .9 + 1.3 * rnd(i + 20), p = age / life; if (p > 1) continue; const a = rnd(i + 21) * 6.283, d = 60 + (300 + 1050 * rnd(i + 22)) * slow(age, 2.3), x = 390 + Math.cos(a) * d, y = 400 + Math.sin(a) * d * .8 + 60 * age * age, s = i % 4 === 0; k.bit(x, y, clear(x, y) * (s ? 11 + 9 * rnd(i + 23) : 8 + 11 * rnd(i + 24)) * ease(age, 0, .06) * (1 - ease(p, .5, 1)), s ? 0 : age * 4 + i, 1, 1, 1, calm, s ? 8 + (i >> 2) % 2 : i % 8, 0); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bolt, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { env, vel, whole, ink, sheen } = frame(t, END, k.shot), on = run(t), open_ = Math.max(0, t - OFF), over = ease(t, LEAP + .55, LEAP + 1.75);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, go: [ease(t, OFF, OFF + .22) * (1 - over), 1.9 * open_ - 1.1 * Math.max(0, t - LEAP) + 1.1 * slow(Math.max(0, t - LEAP), 1.5) * .6, 0, full(t)], shade: dark(t), flash: .42 * bump(t, LEAP + .24, LEAP + .34, LEAP + .36, LEAP + .85) + .22 * bump(t, OFF - .04, OFF + .08, OFF + .1, OFF + .5) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, him = (at: number, ghost: number[], a: number) => { const [x, y, z, r] = pose(at); k.net(figure, { H: 3, M: 1, cam, res, mid: MID, face: 1, squash: [1, 1], pose: [x, y, z, r], T: t, env, open: 0, ink, alpha: a, ghost, O: 6, charge: [full(t), dark(t)], row: [mix(-1, 9, ease(t, 1.6, 2.5)), mix(-2, 11, ease(t, 2.3, 3.1))], spike: bump(t, 1.35, 2.5, OFF, OFF + .6) + .7 * bump(t, LEAP + .1, LEAP + .34, LEAP + .6, LEAP + 1.6), ...BODY.pose(moves(at)) }); };
  const strike = (front: boolean) => STRIKES.forEach(([at, x0, y0, x1, y1], i) => { const age = t - at; if (age < 0 || age > .42 || (i % 2 === 0) !== front) return; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.quad(bolt, { cam, res, from: [x0, y0], to: [x1, y1], thick: 7 * (1 - age / .5), seed: i + 1, how: 1 - ease(age, .24, .42), grown: ease(age, 0, .09) * 1.01 }); });
  const gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 6);
  strike(false); gem(0);
  // Its own shape stays behind for a moment, in the colours of the card.
  const trail = Math.max(on, bump(t, LEAP, LEAP + .08, LEAP + .3, LEAP + .6)); if (trail > 0) [[.10, .93, .40, .12], [.05, .99, .80, .20]].forEach(([late, r, g, b], i) => { const back = t - late, near = t - late * .3; k.net(figure, { H: 3, M: 1, cam, res, mid: MID, face: 1, squash: [1, 1], pose: (([px, py, pz, pr]) => [px - on * (26 - i * 12), py + on * (6 - i * 3), pz, pr])(pose(back)), T: t, env, open: 0, ink, alpha: alpha * trail * .85, ghost: [r, g, b, 1], O: 6, charge: [0, 0], row: [-1, -2], spike: 0, ...BODY.pose(moves(near)) }); });
  him(t, [0, 0, 0, 0], alpha); gem(1); strike(true); scatter(k, t); if (whole <= 0) k.bits(bits, { B: 7 });
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 2.2, { kind: "lowpass", tone: [[0, 300], [1, 700]], loud: [[.2, .08], [.95, .2]] });
  for (let i = 0; i < 24; i++) wind(1.5 + 1.45 * rnd(i + 50), .06, { kind: "highpass", tone: [[0, 3200 + 3000 * rnd(i)], [1, 2000]], loud: [[.1, .2 + .2 * rnd(i + 1)]], pan: [rnd(i + 2) - .5, rnd(i + 3) - .5] });
  STRIKES.forEach(([at], i) => { wind(at, .3, { kind: "highpass", tone: [[0, 5200], [1, 1300]], loud: [[.03, i < 5 ? .26 : .42], [.3, .08]], pan: [(i % 3 - 1) * .5, 0] }); });
  thud(OFF, 170, 45, .5, .7); wind(OFF, 2.9, { tone: [[0, 500], [.15, 1700], [.9, 1300], [1, 600]], loud: [[.08, .5], [.9, .42]], q: .7, pan: [-.5, .3] });
  for (let i = 0; i < 7; i++) { const at = OFF + .5 + i / 2.15; if (at < LEAP - .2) { thud(at, 120, 60, .12, .4); thud(at + .09, 105, 55, .12, .32); } }
  thud(LEAP + .28, 110, 30, 1.3, 1.1); wind(LEAP + .26, 1.7, { kind: "lowpass", tone: [[0, 7000], [.25, 1800], [1, 260]], loud: [[.03, .8], [.35, .3], [.9, .04]] }); say(135, LEAP - .02, .95, 1.04);
}
export const jolteonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, parts: 6, bits: 7 }, voices: [135], net: [116, 112], programs: { land: LAND, stones: STONE, figure: FIGURE, bolt: BOLT, bits: BITS }, paint, score };
