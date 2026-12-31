// Flareon ex, Prismatic Evolutions 146, and its Burning Charge. The fire all round it burns down, until only its own warmth is left in the dark, coming and going with its breath. Then it draws in every spark there is, and the ring behind it goes up in flames.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 9.9, GO = 5.55, RING = [368, 430], CHEST = [430, 560];
const BREATHS = [2.75, 3.75];
const breath = (t: number) => BREATHS.reduce((sum, at) => sum + bump(t, at, at + .42, at + .5, at + 1), 0);
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 465, 490, 200], [1.8, 440, 470, 250], [2.7, 452, 500, 205], [4, 448, 505, 180], [4.7, 420, 470, 250], [5.4, 420, 470, 270], [6, 372, 440, 302], [7.75, 367, 440, 302]]
  : [[1.15, 470, 490, 310], [1.8, 440, 450, 440], [2.7, 455, 505, 330], [4, 450, 512, 290], [4.7, 415, 455, 470], [5.4, 420, 460, 500], [6.05, 375, 395, 650], [7.75, 367, 380, 655]], .3);
const quake = (t: number) => .5 * (t > GO ? Math.exp(-(t - GO) * 2.6) * ease(t, GO, GO + .06) : 0) + .12 * bump(t, 4.8, 5.4, 5.5, 5.6);
/** Where each stone was printed, and its colour. */
const STONES = [[246, 230.8, .42, .74, .35], [175, 275.8, .93, .49, .35], [126, 318.8, .31, .68, .84], [99, 334.8, .36, .78, .84], [91, 396.8, .91, .82, .87], [132, 412.8, .91, .84, .35], [192, 417.8, .35, .49, .74], [283, 403.8, .71, .7, .7], [510, 317.8, .91, .55, .66], [400, 368.8, .93, .68, .31], [585, 269.8, .81, .82, .65], [630, 225.8, .59, .83, .88]];
/** They go out with the fire and hang low; with the deep breath they come close round its chest, and then they are flung out, burning, and come home. */
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = ease(t, .4, 1.3) * (1 - ease(t, 8, 8.8)), out = 1.5 + ((i * 5) % 12) * .11, cold = ease(t, out, out + .5) * (1 - ease(t, 4.35 + i * .03, 4.9 + i * .03)), near = ease(t, 4.3 + i * .035, 5.35), home = ease(t, 6.5 + i * .04, 7.85 + i * .02), on = near * (1 - home), age = Math.max(0, t - GO), a = i * Math.PI / 6 + 5.2 * ease(t, 4.3, GO) ** 2 + 4.6 * slow(age, .9), r = mix(1, 2.05, 1 - Math.exp(-age * 5)) - .3 * ease(age, .5, 1.6), sin = Math.sin(a);
  return [mix(x, 420 + Math.cos(a) * 158 * r, on) + env * 3 * Math.sin(t * 1.3 + i), mix(y, 512 + sin * 70 * r - 26 * age * on, on) - (age > 0 ? 420 * on * (1 - on) : 0) + env * (1 - cold) * 5 * Math.sin(t * 1.7 + i * 1.4) + 13 * cold, mix(1, .62 + .12 * sin + .16 * ease(age, 0, .4), on), env * .08 * Math.sin(t * 1.4 + i * 2) + .16 * cold * Math.sin(i * 2.7) + on * Math.sin(a * 1.0) * .5, 1, 1 - cold * .85, .5 * bump(t, 4.6 + i * .04, 4.9 + i * .04, 5.1, 5.6) + .8 * bump(t, GO, GO + .08, GO + .14, GO + .8), on > .5 && sin < 0 ? 0 : 1];
}
const turned = path(soften([[1, 0], [4.4, .05], [5.4, .5], [6.1, 2.4], [7.2, 5.2], [8.2, 6.2], [8.7, Math.PI * 2], [END, Math.PI * 2]], .35));

/** Flames as this card draws them: flat, one colour in the other, each with a pale line round it. */
const FLAMES = `vec4 flames(float h, vec2 at){ float n=fb(at)*.62+.38*ns(at*vec2(2.3,1.1)+7.), v=h+(n-.5)*1.05; vec3 c=vec3(.62,.13,.1); c=mix(c,vec3(.93,.33,.13),step(.16,v)); c=mix(c,vec3(.98,.55,.2),step(.34,v)); c=mix(c,vec3(.96,.55,.42),step(.52,v)); c=mix(c,vec3(1.,.85,.5),step(.74,v)); float f=fwidth(v)*1.1, line=0.; line=max(line,smoothstep(f*2.2,f,abs(v-.02))); line=max(line,smoothstep(f*1.9,f*.8,abs(v-.34))); line=max(line,smoothstep(f*1.9,f*.8,abs(v-.52))*.8); return vec4(mix(c,vec3(1.,.84,.45),line),smoothstep(-f,f,v)); }`;
const LAND = landOf(CARD, 30, `uniform vec4 fire, wheel; uniform float warm;
${FLAMES}`, `
  /* What burns there flows upwards, slower and slower. */
  vec3 at=land(p); float hot=smoothstep(.28,.55,at.r-at.b)*smoothstep(.55,.8,at.r); vec2 q=p+env*vec2((ns(vec2(p.x*.02,p.y*.018+fire.y))-.5)*15.,(ns(vec2(p.x*.017+5.,p.y*.015+fire.y*1.2))-.5)*22.)*mix(.25,1.,hot);
  vec3 c=land(q); float l=dot(c,vec3(.4,.45,.15)), flame=smoothstep(.2,.42,c.r-c.b)*smoothstep(.62,.8,c.r);
  /* Dark: embers where there were flames, and what light there is comes from it. */
  float near=exp(-dot(p-vec2(430.,560.),p-vec2(430.,560.))/38000.); float glow=.5+.5*sin(T*1.6+ns(p*.03)*14.); vec3 night=c*vec3(.2,.12,.2)+flame*vec3(.3,.05,.02)*(.35+.65*glow)*smoothstep(.35,.7,ns(p*.05+vec2(0.,-T*.12))); night+=c*vec3(1.,.5,.26)*near*warm;
  c=mix(c,night,fire.x);
  /* The ring behind it goes up in flames, and they turn round. */
  vec2 v=p-vec2(368.,430.); float r=length(v*vec2(1.,.92)); vec2 u=v/max(length(v),1.); float ca=cos(wheel.x), sa=sin(wheel.x); u=vec2(u.x*ca-u.y*sa,u.x*sa+u.y*ca);
  if(wheel.w>0.){ float tw=r*.0042; u=vec2(u.x*cos(tw)-u.y*sin(tw),u.x*sin(tw)+u.y*cos(tw)); float band=(r-wheel.y)/wheel.z; vec4 f=flames(band*.8+.12-1.3*(1.-wheel.w),u*6.4+vec2(r*.0045-T*1.1,r*.002+T*.35)); c=mix(c,f.rgb,f.a*step(.001,wheel.w)); }
  return c;`, "vec3(.4,.13,.1)");
const BODY = limbs([
  { way: [[455, 690, 60], [445, 610, 95], [430, 540, 110]] },
  { way: [[452, 528, 60], [470, 470, 95], [450, 395, 110], [420, 300, 120], [400, 200, 120]], on: [0, 2], front: 2 },
  { way: [[330, 545, 70], [255, 450, 105], [230, 340, 95], [250, 270, 80]], on: [0, 2], front: 1.2 },
  { way: [[320, 500, 50], [270, 545, 50], [222, 612, 30]], on: [0, 2], front: 1.5 },
  { way: [[125, 330, 60], [110, 390, 60]], on: [2, 2], front: 1.3 }, { way: [[600, 270, 60], [640, 220, 60]], on: [1, 3], front: 1.3 },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .5, 1.3) * (1 - ease(t, 7.9, 8.7)), sway = (d: number, v = 1.5) => Math.sin(t * v - d), low = bump(t, 1.9, 2.9, 4.2, 4.9), air = breath(t), deep = bump(t, 4.35, 5.3, 5.4, GO + .02), roar = bump(t, GO - .08, GO + .14, 6.4, 7.7), ring = t > GO ? Math.sin((t - GO) * 9) * Math.exp(-(t - GO) * 2.2) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s) - .012 * low + .02 * air * (1 - s) - .05 * deep + .05 * roar;
    if (l === 1) return j ? env * .008 * sway(1.8 + s) + .015 * ring : env * .025 * sway(1.2) + .1 * low - .03 * air - .1 * deep + .13 * roar * .6;
    if (l === 2) return env * (.02 + .03 * s) * sway(1 + s * 1.8, 1.3) - .06 * low * s + .1 * deep * s - .1 * roar * s + .05 * ring;
    if (l === 3) return env * .015 * sway(2) + .05 * deep - .05 * roar;
    return env * .08 * sway(l + s, 1.7) + .12 * ring;
  };
};
const FIGURE = figureOf([149, 166, 426, 545], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b); p+=(b-vec2(430.,560.))*feel.w*.035*smoothstep(260.,60.,length(b-vec2(430.,560.)));", `
  float l=dot(c.rgb,vec3(.4,.45,.15)); float on=max(smoothstep(1.06,.94,length((own-vec2(458.,505.))/vec2(28.,18.))),smoothstep(1.1,.9,length((own-vec2(517.,469.))/vec2(8.,19.)))); float d=length(own-vec2(430.,560.));
  vec3 night=c.rgb*vec3(.2,.13,.24)+c.rgb*vec3(1.25,.72,.42)*exp(-d*d/26000.)*(.22+feel.y); night+=c.rgb*on*(.55+.5*feel.y);
  c.rgb=mix(c.rgb,night,feel.x); c.rgb+=(c.rgb*.35+vec3(.1,.05,.0))*feel.z*smoothstep(520.,60.,d)*(.7+.3*sin(l*30.+T*6.));${WRITTEN}`);
const STONE = stonesOf(12, [4, 3], [124, 133]);
const BITS = fly(".35,.07,.04", "ember", "star", "streak");
const HOT = [[1, .62, .2], [1, .42, .14], [1, .84, .45], [.98, .55, .42]];

function scatter(k: Kit, t: number) {
  k.clear();
  // Sparks go up while there is fire.
  for (let i = 0; i < 90; i++) { const life = 1.2 + 1.3 * rnd(i), n = Math.floor((t + rnd(i + 1) * 5) / life), age = (t + rnd(i + 1) * 5) - n * life, born = t - age, id = i + n * 97, on = (1 - ease(born, 1.4, 2.4)) + ease(born, GO, GO + .3) * (1 - ease(t, 7.6, 8.6)); if (on <= 0 || born < .3) continue; const c = HOT[id % 4]; k.bit(30 + 674 * rnd(id + 2) + 22 * Math.sin(age * 3 + id), 860 - 560 * rnd(id + 3) - 190 * age, (2 + 4.5 * rnd(id + 4)) * Math.sin(age / life * Math.PI), .4 * Math.sin(age * 5 + id), c[0], c[1], c[2], Math.min(1, on), 0, rnd(id)); }
  // With each breath a few come out of its chest.
  BREATHS.forEach((at, b) => { for (let i = 0; i < 22; i++) { const age = t - at - .4 - rnd(i + b * 30) * .3, life = .8 + .6 * rnd(i + 5); if (age < 0 || age > life) continue; const a = -1.57 + 2.2 * (rnd(i + b * 9 + 6) - .5), d = 90 * slow(age, 1.4) * (.6 + rnd(i + 7)); k.bit(CHEST[0] + 60 * (rnd(i + 8) - .5) + Math.cos(a) * d, CHEST[1] - 20 + Math.sin(a) * d, (2 + 3.5 * rnd(i + 9)) * (1 - age / life), 0, 1, .66, .28, 1, 0, rnd(i)); } });
  // Everything that still glows goes round and into it.
  if (t > 4.3 && t < GO + .1) for (let i = 0; i < 170; i++) { const to = 4.75 + .8 * rnd(i + 40), life = .75 + .5 * rnd(i + 41), p = clamp((t - to + life) / life); if (p <= 0 || p >= 1) continue; const a = rnd(i + 42) * 6.283 + 2.6 * p * p, d = (240 + 260 * rnd(i + 43)) * (1 - p ** 1.8), c = HOT[i % 4]; k.bit(CHEST[0] + Math.cos(a) * d, CHEST[1] - 30 + Math.sin(a) * d * .8, (3 + 6 * rnd(i + 44)) * ease(p, 0, .2) * (1 - .6 * p), a + 1.57, c[0], c[1], c[2], 1, 0, rnd(i)); }
  const age = t - GO;
  if (age > 0) for (let i = 0; i < 240; i++) { const life = .9 + 1.5 * rnd(i + 50), p = age / life; if (p > 1) continue; const a = rnd(i + 51) * 6.283 + age * .9, d = 90 + (300 + 950 * rnd(i + 52)) * slow(age, 2.2), c = HOT[i % 4], star = i % 7 === 0; k.bit(RING[0] + Math.cos(a) * d, RING[1] + 40 + Math.sin(a) * d * .85 - 60 * age * age, (star ? 9 : 3.5 + 6.5 * rnd(i + 53)) * ease(age, 0, .08) * (1 - ease(p, .5, 1)), star ? 0 : a + 1.57, star ? 1 : c[0], star ? .95 : c[1], star ? .7 : c[2], 1, star ? 1 : 0, star ? 0 : rnd(i)); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { env, vel, whole, ink, sheen } = frame(t, END, k.shot), dark = ease(t, 1.5, 2.8) * (1 - ease(t, GO - .02, GO + .3)), air = breath(t), draw = bump(t, 4.4, 5.35, 5.45, GO + .1), age = Math.max(0, t - GO);
  gl.disable(gl.BLEND);
  const slowed = t < 2.8 ? t * 1.1 - .55 * Math.max(0, t - 1.4) ** 2 * .7 : 1.1 * 2.8 - .55 * 1.96 * .7 + .12 * (t - 2.8) + (age > 0 ? 1.7 * (age - .6 * slow(age, 1.6)) : 0);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, fire: [dark, slowed * .9, 0, 0], warm: .3 + .75 * air + 1.1 * draw, wheel: [turned(t)[0], 60 + 120 * (1 - Math.exp(-age * 2.2)) + 22 * age, 190, age > 0 ? ease(age, 0, .22) * (1 - ease(t, 6.7, 8)) : 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha: 1 - whole, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 12);
  gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [455, 690], face: 1, pose: [455, 690 - 5 * env * Math.sin(t * 1.4) - 14 * bump(t, GO - .05, GO + .2, 6.3, 7.6), 1 - .03 * draw + .035 * bump(t, GO - .05, GO + .15, 6.4, 7.6), 0], squash: [1, 1], T: t, env, open: 0, ink, alpha: 1 - whole, feel: [dark, .75 * air + .95 * draw, draw * .5 + .62 * bump(t, GO - .04, GO + .1, 6, 7.4), air + 1.3 * draw], ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  const crackle = (from: number, to: number, n: number, how: number) => { for (let i = 0; i < n; i++) wind(from + (to - from) * rnd(i + n), .05, { kind: "highpass", tone: [[0, 1600 + 2600 * rnd(i + 1)], [1, 900]], loud: [[.1, how * (.4 + rnd(i + 2))]], pan: [rnd(i) - .5, rnd(i) - .5] }); };
  wind(.2, 3, { deep: true, kind: "lowpass", tone: [[0, 620], [.4, 420], [1, 90]], loud: [[.1, .9], [.5, .5], [.95, .08]] }); crackle(.4, 2.4, 14, .16); crackle(2.6, 4.4, 4, .06);
  for (const at of BREATHS) { wind(at, .5, { kind: "lowpass", tone: [[0, 300], [1, 700]], loud: [[.8, .16]] }); wind(at + .5, .6, { kind: "lowpass", tone: [[0, 600], [1, 200]], loud: [[.15, .18]] }); }
  wind(4.4, 1.15, { deep: true, kind: "lowpass", tone: [[0, 100], [1, 1600]], loud: [[.93, 1.2]] }); wind(4.4, 1.15, { tone: [[0, 400], [1, 2200]], loud: [[.95, .28]] });
  thud(GO, 120, 30, 1.4, 1.1); wind(GO, 3, { deep: true, kind: "lowpass", tone: [[0, 2600], [.2, 1200], [1, 260]], loud: [[.03, 1.7], [.4, .8], [.8, .2]] }); wind(GO, 1.2, { kind: "highpass", tone: [[0, 1200], [1, 3000]], loud: [[.05, .3], [.4, .1]] }); crackle(GO + .2, 8, 22, .2); say(136, GO - .04, .95, .96);
}
export const flareonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5 }, voices: [136], net: [120, 110], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };

