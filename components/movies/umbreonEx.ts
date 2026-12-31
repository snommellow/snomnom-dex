// Umbreon ex, Prismatic Evolutions 161. The sixteen stones go round it, until a shadow slides over the moon and puts them out one after another. Only its eye and its rings are left. Then the stones dive into it, the glass fills with light from its feet up, and the whole picture opens like a kaleidoscope.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, END = 9.8, MOON = [367, 281], SHOUT = 5.62;
/** Where each stone was printed, and its colour. */
const STONES = [[212.8, 227, .43, .73, .8], [250.2, 208, .39, .39, .66], [305, 200.8, .48, .76, .4], [374, 204.2, .84, .33, .35], [440.2, 221.3, .31, .49, .73], [494.7, 249.3, .51, .81, .8], [526.2, 280.2, .79, .58, .75], [535.3, 312.7, .88, .8, .24], [519.2, 335.2, .26, .36, .66], [492.5, 352.2, .37, .42, .61], [452, 355.3, .92, .59, .27], [400, 360, .92, .35, .59], [272.5, 323.8, .65, .43, .37], [235.2, 304.7, .59, .68, .43], [210, 278.5, .37, .35, .65], [199.3, 255.3, .3, .29, .4]];
const RING = [170, 80], ROUND = STONES.map(([x, y]) => { const u = (x - MOON[0]) / RING[0], v = (y - MOON[1]) / RING[1]; return [Math.atan2(v, u), Math.hypot(u, v)]; });
/** How large and how wide it looks from here: the upper side of the ring is the near one. */
const near = (a: number) => 1 - .26 * (.5 + .5 * Math.sin(a)), broad = (a: number) => .72 + .28 * Math.abs(Math.sin(a)) ** .8;
const turned = path(soften([[1, 0], [2, .55], [3.3, 1.7], [4.4, 2.5], [5.6, 5.4], [6.6, 9.2], [7.5, 11.6], [8.3, 12.5], [8.7, Math.PI * 4], [END, Math.PI * 4]], .4));
const dark = (i: number) => 1.75 + ((i * 5) % 16) * .085, dive = (i: number) => 4.28 + i * .058, out = (i: number) => SHOUT + (i % 4) * .03;
/** One stone: x, y, how large, how far round, how wide, its light, how white, and whether it is in front. */
function stone(i: number, t: number): number[] {
  const [a0, far] = ROUND[i], a = a0 + turned(t)[0], wide = 1 + .5 * bump(t, SHOUT, 6.1, 6.7, 7.9), env = ease(t, .9, 1.6) * (1 - ease(t, 8, 8.7)); let x = MOON[0] + Math.cos(a) * RING[0] * far * wide, y = MOON[1] + Math.sin(a) * RING[1] * far * wide * (1 + .5 * (wide - 1)) + env * 4 * Math.sin(t * 2 + i * 1.9), s = near(a) / near(a0), front = Math.sin(a) < 0 ? 1 : 0;
  const down = ease(t, dive(i), dive(i) + .52), back = t < out(i) ? 0 : 1 - Math.exp(-(t - out(i)) * 5.5) * Math.cos((t - out(i)) * 5), k = t < SHOUT ? down * down : 1 - back;
  if (k !== 0) { const to = [372 + 26 * Math.sin(i * 2.4), t < SHOUT ? 575 - i * 13 : 420], w = k * (1 - k) * 90; x = mix(x, to[0], k) + Math.cos(a) * w; y = mix(y, to[1], k) - w; s *= mix(1, .3, clamp(k)); if (k > .04) front = 1; }
  const gone = t > dive(i) + .5 && t < out(i) ? 0 : 1, lit = 1 - ease(t, dark(i), dark(i) + .3) * (1 - ease(t, dive(i) - .3, dive(i) - .05)), hot = bump(t, dark(i) - .16, dark(i), dark(i) + .02, dark(i) + .2) * .8 + bump(t, dive(i) - .3, dive(i) - .05, dive(i) + .1, dive(i) + .5) * .5 + bump(t, SHOUT, SHOUT + .1, SHOUT + .2, SHOUT + .8) * .6;
  return [x, y, s * gone, env * .14 * Math.sin(t * 1.7 + i * 2.3) + k * 2.2, clamp(broad(a) / broad(a0), .7, 1.45), lit, hot, front];
}

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 352, 292, 225], [1.8, 358, 290, 262], [2.9, 364, 292, 285], [3.6, 352, 304, 215], [4.25, 350, 308, 205], [4.75, 366, 420, 250], [5.25, 368, 420, 262], [5.62, 366, 352, 285], [6.2, 367, 362, 302], [7.8, 367, 362, 302]]
  : [[1.15, 350, 284, 330], [1.8, 360, 282, 400], [2.9, 366, 284, 455], [3.6, 350, 300, 300], [4.25, 346, 302, 275], [4.75, 366, 430, 420], [5.25, 368, 420, 440], [5.62, 366, 350, 520], [6.3, 367, 326, 650], [7.8, 367, 318, 655]], .3);
const quake = (t: number) => .55 * (t > SHOUT ? Math.exp(-(t - SHOUT) * 3) * ease(t, SHOUT, SHOUT + .05) : 0);

const LAND = landOf(CARD, 30, `uniform vec4 shadow, bloom; uniform float dim, crownlight;
const vec2 O=vec2(367.,281.);`, `
  vec2 v=p-O; float r=length(v), a=atan(v.y,v.x); vec3 c=land(p);
  /* A kaleidoscope is one piece of the picture, over and over, turned round. It opens from the middle, and closes from there. */
  float in_=smoothstep(bloom.x+3.,bloom.x-3.,r)*smoothstep(bloom.z-3.,bloom.z+3.,r);
  if(in_>.001){ float n=6.2831853/10., g=abs(mod(a+bloom.y*.5,n)-n*.5)+.55+.3*sin(bloom.y*.7), rr=r<132.?r:132.+(r-132.)*(1.+.24*sin(bloom.y*1.1)); vec3 z=texture(L,inLand(O+rr*vec2(cos(g+1.05),sin(g+1.05)))).rgb; c=mix(c,z*1.06,in_); }
  /* The moon, and what slides over it. */
  float moon=smoothstep(.68,.78,c.g)*smoothstep(.74,.62,c.b)*step(r,165.), cover=smoothstep(shadow.z+1.2,shadow.z-1.2,length(p-shadow.xy));
  float edge=exp(-max(0.,r-128.)/52.); vec3 night=c*mix(vec3(.13,.14,.31),vec3(1.,.82,.86),edge*crownlight);
  c=mix(c,night,dim*(1.-moon*(1.-cover))); c=mix(c,vec3(.045,.04,.1)+.018*ns(p*.05),moon*cover);
  c+=moon*(1.-cover)*bloom.w*vec3(.1,.1,.2);
  /* Where it is opening just now there is one bright line, as of cut glass. */
  c+=(smoothstep(2.6,0.,abs(r-bloom.x))*step(1.,bloom.x)*smoothstep(900.,300.,bloom.x)+smoothstep(2.6,0.,abs(r-bloom.z))*step(136.,bloom.z)*.7)*vec3(.5,.55,.6);
  return c;`, "vec3(.1,.08,.2)");
const STONE = stonesOf(16, [4, 4], [66, 76]);
const BODY = limbs([
  { way: [[372, 592, 85], [374, 530, 80], [362, 460, 58], [352, 395, 42], [350, 345, 40]] },
  { way: [[352, 338, 40], [340, 303, 52], [345, 285, 50]], on: [0, 4], front: 1.6 }, { way: [[368, 290, 36], [380, 262, 44], [388, 234, 40]], on: [1, 1], front: 1.4 },
  { way: [[388, 316, 20], [412, 340, 22], [438, 366, 20], [464, 390, 16]], on: [1, 0], front: 1.2 },
  { way: [[428, 556, 26], [444, 512, 24], [466, 462, 24], [490, 418, 20]], on: [0, 0] },
]);
/** Nose down is less than nothing. */
const moves = (t: number): Bend => {
  const env = ease(t, .5, 1.3) * (1 - ease(t, 8.1, 8.9)), sway = (d: number, v = 1.5) => Math.sin(t * v - d), low = bump(t, 3, 3.7, 4.9, 5.5), crouch = bump(t, 4.4, 5.3, 5.36, SHOUT + .02), cry = bump(t, SHOUT - .1, SHOUT + .16, 6.7, 7.9), ring = t > SHOUT ? Math.sin((t - SHOUT) * 11) * Math.exp(-(t - SHOUT) * 3) : 0, watch = bump(t, 1.4, 2.1, 2.7, 3.3);
  return (l, j, s) => {
    if (l === 0) return env * (.012 + .012 * s) * sway(s * 1.4) - .035 * low - .05 * crouch * (1 - s) + .05 * cry - .02 * ring + .02 * watch;
    if (l === 1) return j ? 0 : env * .04 * sway(1.8) - .16 * low - .13 * crouch + .3 * cry + .05 * ring + .13 * watch;
    if (l === 2) return env * .035 * sway(2.2 + s, 2.3) + .05 * ring;
    if (l === 3) return env * .06 * sway(2 + s * 2.2, 1.9) + .07 * low + .1 * crouch - .16 * cry * (1 - .5 * s) + .16 * (t > SHOUT ? Math.sin((t - SHOUT - s * .1) * 9) * Math.exp(-(t - SHOUT) * 2.4) * ease(t, SHOUT, SHOUT + .15) : 0) - .05 * watch;
    return env * (.035 + .06 * s) * sway(s * 2.4, 1.7) + .1 * low * s + .09 * crouch - .13 * cry * s;
  };
};
const FIGURE = figureOf([268, 225, 248, 396], `uniform vec4 glow; ${BODY.glsl}`, " p=limb(b); p.y-=glow.w*(592.-b.y)*.05;", `
  float l=dot(c.rgb,vec3(.3,.5,.2)), red=smoothstep(.25,.45,c.r-c.b)*smoothstep(26.,17.,length((own-vec2(346.,301.))*vec2(1.,1.6))), gold=smoothstep(.12,.32,min(c.r,c.g)-c.b)*smoothstep(.45,.62,c.r)*step(340.,own.y), on=max(red,gold*.9);
  float up=smoothstep(-14.,14.,own.y-glow.x+9.*sin(own.x*.09+l*9.)), line=exp(-pow((own.y-glow.x)/11.,2.));
  vec3 full=c.rgb*(1.28+.22*sin(T*4.+l*26.+own.x*.05))+pow(l,1.6)*.3, dark_=c.rgb*vec3(.2,.21,.4); vec3 z=mix(c.rgb,dark_,glow.y*(1.-on)); z=mix(z,c.rgb*(1.+.42*glow.z)+.06*glow.z,on*glow.y);
  up*=smoothstep(598.,580.,own.y); c.rgb=mix(z,full,up*step(glow.x,900.)); c.rgb+=line*step(glow.x,900.)*vec3(.4,.45,.5)*(.3+l);`);
/* 0 the four-pointed stars of the picture, with their ink line; 1 a splinter of cut glass. */
const BITS = bitsOf(`float ink=0.;
  if(k.x<.5){ vec2 z=abs(q)*vec2(1.5,1.); float r=pow(z.x,.7)+pow(z.y,.7); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); ink=smoothstep(.72,.72+e,r)*step(.5,k.y); }
  else { float g=atan(q.y,q.x), n=3.+floor(k.y*3.), z=6.2832/n, r=length(q)*cos(floor(.5+g/z)*z-g)*1.3; e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); b*=.72+.5*step(0.,dot(q,vec2(-.4,-.8))); ink=smoothstep(.8-e,.8,r); }
  b=mix(b,vec3(.05,.03,.09),ink*.9);`);

function scatter(k: Kit, t: number) {
  k.clear();
  // Each one that goes out leaves its last light.
  STONES.forEach(([, , r, g, b], i) => { const age = t - dark(i); if (age > 0 && age < .9) { const [x, y] = stone(i, dark(i)); for (let j = 0; j < 5; j++) { const a = rnd(i * 7 + j) * 6.28, d = 60 * (.4 + rnd(i + j * 3)) * slow(age, 4); k.bit(x + Math.cos(a) * d * 4, y + Math.sin(a) * d * 4 + 40 * age * age, (3 + 5 * rnd(i + j)) * (1 - ease(age, .3, .9)), 0, r, g, b, 1, 0, 0); } } });
  // And each that dives draws its colour behind it, and splashes.
  STONES.forEach(([, , r, g, b], i) => {
    for (let j = 0; j < 9; j++) { const born = dive(i) + .12 + j * .04, age = t - born; if (age < 0 || age > .45) continue; const [x, y, s] = stone(i, Math.min(born, dive(i) + .49)); if (s > 0) k.bit(x + (rnd(i + j * 5) - .5) * 16, y + (rnd(i + j * 9) - .5) * 16 + 16 * age, (3.5 + 6 * rnd(i * 3 + j)) * (1 - age / .45), 0, r, g, b, 1, 0, 0); }
    const age = t - dive(i) - .5; if (age > 0 && age < .6) for (let j = 0; j < 6; j++) { const [x, y] = [372 + 26 * Math.sin(i * 2.4), 575 - i * 13], a = rnd(i * 11 + j) * 6.28, d = (120 + 260 * rnd(i + j * 2)) * slow(age, 5); k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d + 160 * age * age, (4 + 7 * rnd(i * 2 + j)) * (1 - age / .6), age * 7 + j, r, g, b, 1, 1, rnd(i + j)); }
  });
  // The cry: glass and stars, all the way to the edge.
  const age = t - SHOUT;
  if (age > 0 && age < 2.6) for (let i = 0; i < 110; i++) { const a = rnd(i + 30) * 6.283, v = 260 + 1050 * rnd(i + 31), life = 1.1 + 1.4 * rnd(i + 32), p = age / life; if (p > 1) continue; const d = 40 + v * slow(age, 2.3), c = STONES[i % 16], star = i % 3 === 0; k.bit(366 + Math.cos(a) * d, 330 + Math.sin(a) * d + 26 * age * age, (star ? 6 + 9 * rnd(i + 33) : 4 + 9 * rnd(i + 34)) * ease(age, 0, .1) * (1 - ease(p, .5, 1)), star ? 0 : age * (2 + 5 * rnd(i + 35)) + i, Math.min(1, c[2] * 1.15), Math.min(1, c[3] * 1.15), Math.min(1, c[4] * 1.15), 1, star ? 0 : 1, star ? 1 : rnd(i + 36)); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), all = STONES.map((_, i) => stone(i, t)), G = all.flatMap((s) => s.slice(0, 4)), K = all.flatMap((s) => s.slice(4));
  const over = ease(t, 1.5, 3.25), off = ease(t, SHOUT, SHOUT + .55), x = mix(700, 367, over) - 420 * off, y = mix(120, 281, over) + 190 * off, dim = ease(t, 1.9, 3.3) * (1 - ease(t, SHOUT - .02, SHOUT + .4)), open_ = t - SHOUT;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, shadow: [x, y, t > 1.4 && t < 6.4 ? 176 : 0, 0], dim, crownlight: ease(t, 2.8, 3.5) * (.85 + .15 * Math.sin(t * 3)), bloom: [open_ > 0 ? 980 * (1 - Math.exp(-open_ * 1.5)) : 0, 1.5 * slow(Math.max(0, open_), .5) * 2.2, open_ > 0 ? 132 + 560 * ease(t, 6.95, 8.1) : 0, bump(t, SHOUT, 5.9, 6.4, 7.6)] });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": G, "K[0]": K }, 16);
  gem(0);
  const pulse = Math.max(...[3.35, 3.62, 4.05, 4.32].map((at) => (t > at ? ease(t, at, at + .06) * Math.exp(-(t - at) * 5) : 0)));
  const level = t < dive(0) + .5 ? 640 : t < SHOUT ? mix(620, 215, ease(t, dive(0) + .5, SHOUT)) : 200;
  k.net(figure, { H: 3, M: 1, cam, res, mid: [372, 592], face: 1, pose: [372, 592, 1, 0], squash: [1, 1], T: t, env, open: 0, alpha, glow: [t < dive(0) + .4 || t > 7.7 ? 1000 : level + 900 * ease(t, 6.6, 7.6) ** 3 * .5, dim, .35 + pulse, bump(t, SHOUT - .05, SHOUT + .16, 6.4, 7.4) - .5 * bump(t, 4.6, 5.3, 5.4, SHOUT)], ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.2, { deep: true, kind: "lowpass", tone: [[0, 320], [.3, 160], [.55, 150], [.62, 620], [1, 240]], loud: [[.1, .22], [.4, .2], [.62, .5], [.95, .05]] });
  STONES.forEach((_, i) => { const f = 900 + 90 * ((i * 7) % 12); wind(dark(i), .5, { tone: [[0, f], [1, f * .8]], loud: [[.05, .1], [.4, .03]], q: 30, pan: [rnd(i) - .5, rnd(i) - .5] }); wind(dive(i), .55, { tone: [[0, 420 + i * 30], [1, 1300 + i * 90]], loud: [[.85, .12]], q: 5 }); thud(dive(i) + .5, 260 + i * 34, 180, .12, .2); });
  for (const at of [3.35, 3.62, 4.05, 4.32]) thud(at, 74, 44, .24, .6);
  wind(4.4, 1.25, { deep: true, kind: "lowpass", tone: [[0, 110], [1, 1200]], loud: [[.94, .9]] });
  thud(SHOUT, 110, 32, 1.2, 1); wind(SHOUT, 2, { kind: "lowpass", tone: [[0, 4200], [.3, 1800], [1, 260]], loud: [[.04, .5], [.5, .16]] });
  say(197, SHOUT - .04, .95, .92);
}
export const umbreonEx: Movie = { end: END, card: CARD, art: ART, top: 32, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5 }, voices: [197], net: [56, 84], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
