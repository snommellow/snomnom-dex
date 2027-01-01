// Flareon ex, Prismatic Evolutions 146. The ring is a forge. Its fire burns down, one stone after the other goes cold and grey, and in the dark there is only Flareon's own warm breath. Then it breathes in, and out: its fire runs once round the ring, melts every stone back into its colour, and the ring turns, a wheel of fire.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, cutsOf, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf, roomier } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11.2, GO = 5.35, SHUT = 6.85, MOUTH = [531, 505], RING = [368, 436], CHEST = [430, 560];
const BREATHS = [2.75, 3.75];
const breath = (t: number) => BREATHS.reduce((sum, at) => sum + bump(t, at, at + .42, at + .5, at + 1), 0);
const lives = (t: number) => ease(t, .8, 1.6) * (1 - ease(t, END - 2.9, END - 2));
/** The ring is a circle seen from the side: from the circle (1 is its inner edge) to the card. */
const onRing = (a: number, r: number) => [RING[0] + 247 * r * Math.cos(a), RING[1] + r * (-75.4 * Math.cos(a) + 267.6 * Math.sin(a))];
const angle = (x: number, y: number) => { const c = (x - RING[0]) / 247; return Math.atan2((y - RING[1] + 75.4 * c) / 267.6, c); };
/** Where the fire meets the ring; from there it runs round, over the top. */
const START = angle(640, 455), front = (t: number) => t < GO + .2 ? 0 : 6.5 * ease(t, GO + .2, SHUT);
/** How far the ring has turned. */
const wheel = path(soften([[1, 0], [SHUT - .5, 0], [SHUT + .2, .7], [7.8, 4.5], [8.45, 5.95], [8.85, 6.2832], [END, 6.2832]], .4));
/** Where each stone was printed, and its colour. */
const STONES = [[510.2, 162.3, .39, .4, .42], [576, 162.1, .63, .36, .89], [654.1, 193.1, .69, .46, .26], [331.9, 190.8, .45, .27, .58], [175.5, 268.5, .91, .4, .26], [244.8, 227.7, .32, .67, .28], [125.8, 314.6, .22, .5, .78], [100.7, 338.9, .45, .74, .86], [94.4, 396.6, .83, .67, .83], [127.3, 411.4, .87, .76, .32], [191.2, 418.3, .34, .44, .73], [279.1, 403.9, .61, .61, .6], [400, 369.3, .9, .59, .24], [507, 318.2, .88, .45, .57], [584.5, 268.3, .67, .67, .54], [628.5, 224.6, .52, .75, .84]];
/** The way they hang round its head, one after the other. */
const ROUND = [0, 15, 14, 1, 7, 6, 8, 9, 10, 11, 12, 13, 2, 3, 5, 4];
const LIT = ROUND.map((n) => GO + .45 + (SHUT - GO - .5) * (n / 15));
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = lives(t), out = 1.7 + ((i * 7) % 16) * .085, lit = LIT[i], cold = ease(t, out, out + .5) * (1 - ease(t, lit, lit + .22)), hot = t > lit ? Math.exp(-(t - lit) * 1.5) * ease(t, lit, lit + .12) : 0;
  // They ride on the ring as soon as it turns, and come home with it.
  const on = bump(t, SHUT - .55 + ROUND[i] * .012, SHUT + .35 + ROUND[i] * .012, 8.3 + ROUND[i] * .012, 9.25), a = START - .55 - (ROUND[i] / 15) * 4.3 - wheel(t)[0], [rx, ry] = onRing(a, 1.1), hop = t > lit ? Math.sin((t - lit) * 6) * Math.exp(-(t - lit) * 2.4) : 0;
  return [mix(x, rx, on) + env * 2.5 * Math.sin(t * 1.1 + i), mix(y, ry, on) + env * (1 - cold) * 4 * Math.sin(t * 1.5 + i * 1.4) + 12 * cold - 13 * hop * (1 - on), mix(1, .8, on) * (1 + .1 * hot), env * .07 * Math.sin(t * 1.2 + i * 2) + .13 * cold * Math.sin(i * 2.7) + .1 * hop, 1, 1 - .9 * cold, .95 * hot + .22 * on, i === 3 || i === 4 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 455, 480, 200], [1.9, 435, 462, 262], [2.8, 452, 500, 205], [4.1, 448, 505, 180], [4.8, 445, 485, 235], [5.35, 490, 475, 262], [6.1, 400, 440, 300], [6.9, 367, 440, 302], [9, 367, 440, 302]]
  : [[1.2, 455, 470, 320], [1.9, 430, 420, 470], [2.8, 455, 490, 330], [4.1, 450, 500, 285], [4.8, 450, 470, 400], [5.35, 500, 440, 470], [6.1, 400, 385, 620], [6.9, 367, 366, 655], [9, 367, 362, 655]], .34);
const quake = (t: number) => .3 * (t > SHUT ? Math.exp(-(t - SHUT) * 2.6) * ease(t, SHUT, SHUT + .08) : 0) + .1 * bump(t, GO, GO + .2, GO + .5, GO + 1.1);

/** Flames as this card draws them: flat, one colour in the other, each with a pale line round it. */
const FLAMES = `vec4 flames(float h, vec2 at){ float n=fb(at)*.62+.38*ns(at*vec2(2.3,1.1)+7.), v=h+(n-.5)*1.05; vec3 c=vec3(.62,.13,.1); c=mix(c,vec3(.93,.33,.13),step(.16,v)); c=mix(c,vec3(.98,.55,.2),step(.34,v)); c=mix(c,vec3(.96,.55,.42),step(.52,v)); c=mix(c,vec3(1.,.85,.5),step(.74,v)); float f=fwidth(v)*1.1, line=0.; line=max(line,smoothstep(f*2.2,f,abs(v-.02))); line=max(line,smoothstep(f*1.9,f*.8,abs(v-.34))); line=max(line,smoothstep(f*1.9,f*.8,abs(v-.52))*.8); return vec4(mix(c,vec3(1.,.84,.45),line),smoothstep(-f,f,v)); }`;
const LAND = landOf(CARD, 30, `uniform vec4 fire, run; uniform float warm;
${FLAMES}
/* The ring as a circle: length 1 is its inner edge. */
vec2 flat_(vec2 p){ vec2 v=p-vec2(368.,436.); float x=v.x/247.; return vec2(x,(v.y+75.4*x)/267.6); }
float flamy(vec3 c){ return smoothstep(.34,.56,c.r-c.b)*smoothstep(.72,.9,c.r); }`, `
  vec3 at=land(p); vec2 u=flat_(p); float rho=length(u), a=atan(u.y,u.x);
  /* What burns there flows upwards, slower and slower. */
  float hot=flamy(at); vec2 q=p+env*vec2((ns(vec2(p.x*.02,p.y*.018+fire.y))-.5)*15.,(ns(vec2(p.x*.017+5.,p.y*.015+fire.y*1.2))-.5)*22.)*hot;
  vec3 c=land(q);
  float l=dot(c,vec3(.4,.45,.15)), burns=flamy(c);
  /* Dark: the fire goes out from the edges inwards. Embers where there were flames; the lines of the wall still glow where its breath is. */
  float out_=smoothstep(-60.,60.,fire.x*900.-560.+length(p-vec2(430.,520.))+150.*(ns(p*.014)-.5));
  float near=exp(-dot(p-vec2(440.,555.),p-vec2(440.,555.))/mix(21000.,52000.,clamp(warm-.3,0.,1.))), glow=.5+.5*sin(T*1.6+ns(p*.03)*14.), seam=smoothstep(.10,.3,l-dot(textureLod(L,inLand(p),4.).rgb,vec3(.4,.45,.15)))*smoothstep(1.,.97,rho);
  vec3 night=c*vec3(.15,.085,.17)+burns*vec3(.34,.055,.02)*(.3+.7*glow)*smoothstep(.38,.7,ns(p*.05+vec2(0.,-T*.12))); night+=c*vec3(1.1,.52,.27)*near*warm+seam*vec3(.9,.28,.12)*near*warm*.8;
  /* The fire on the ring: it runs round, and behind it there is light again. */
  float came=mod(run.x-a,6.2831853), lit=max(smoothstep(0.,.5,run.y-came-.10*(ns(u*9.)-.5)),smoothstep(.75,0.,6.2831853-came)*min(1.,run.y*2.)), heat=run.z*max(lit,smoothstep(6.2,6.5,run.y));
  float ringglow=exp(-pow((rho-1.1)/.34,2.)); night=mix(night,c*vec3(1.02,.86,.8),clamp(heat*ringglow*1.25,0.,1.)*step(.01,run.y));
  c=mix(c,night,out_*step(.001,fire.x));
  if(run.z>0.&&run.y>0.){ float d=(rho-1.1)*258., tip=exp(-pow((came-run.y)*3.2,2.))*step(run.y,6.3), tall=run.w*(1.+.5*tip), h=(d>0.?1.-d/(104.*tall):1.+d/(40.*tall)); vec2 w=u/max(rho,.01); float cr=cos(-T*1.5), sr=sin(-T*1.5); w=vec2(w.x*cr-w.y*sr,w.x*sr+w.y*cr);
    float there=max(smoothstep(-.02,.16,run.y-came+.16*(ns(vec2(d*.05,T*5.))-.5)),smoothstep(.34,.0,6.2831853-came)*min(1.,run.y*2.)); there=max(there,smoothstep(6.15,6.4,run.y)); vec4 f=flames(h*.95-.28-1.5*(1.-there*run.z),w*(8.5+d*.006)+vec2(0.,T*.9)-w*(T*.0)+.75*vec2(ns(w*7.+vec2(0.,d*.018-T*2.2)),ns(w*7.+vec2(d*.018-T*2.2,5.)))); c=mix(c,f.rgb,f.a*step(.02,run.z)); }
  /* Its breath: from the mouth to the ring. */
  if(fire.z>0.){ vec2 A=vec2(531.,505.), B=vec2(655.,452.), D=B-A; float k=dot(p-A,D)/dot(D,D), off=dot(p-A-vec2(0.,26.)*sin(3.14*clamp(k,0.,1.)),normalize(vec2(-D.y,D.x))); float wide=mix(7.,44.,smoothstep(0.,1.,k)); float h=1.05-abs(off)/wide-smoothstep(.95,1.3,k)*.9-smoothstep(.0,-.06,k)*2.; vec4 f=flames(h-.15-1.6*(1.-fire.z),vec2(k*3.-T*5.5,off*.045)); c=mix(c,f.rgb,f.a); c+=vec3(.5,.2,.05)*exp(-dot(p-mix(A,B,.6),p-mix(A,B,.6))/16000.)*fire.z; }
  return c;`, "vec3(.4,.13,.1)");
const BODY = limbs([
  { way: [[455, 690, 60], [445, 610, 95], [430, 540, 110]] },
  { way: [[452, 528, 60], [470, 470, 95], [450, 395, 110], [420, 300, 120], [410, 200, 120], [412, 120, 90]], on: [0, 2], front: 2 },
  { way: [[330, 545, 70], [255, 450, 105], [230, 340, 95], [250, 270, 80]], on: [0, 2], front: 1.2 },
  { way: [[320, 500, 50], [270, 545, 50], [222, 612, 30]], on: [0, 2], front: 1.5 },
]);
const moves = (t: number): Bend => {
  const env = lives(t), sway = (d: number, v = 1.5) => Math.sin(t * v - d), low = bump(t, 1.9, 2.9, 4.2, 4.9), air = breath(t), deep = bump(t, 4.45, 5.2, 5.24, GO + .06), blow = bump(t, GO - .06, GO + .12, GO + .95, GO + 1.7), proud = bump(t, SHUT - .1, SHUT + .25, 8, 9.2), ring = t > SHUT ? Math.sin((t - SHUT) * 7) * Math.exp(-(t - SHUT) * 2) * ease(t, SHUT, SHUT + .15) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s) - .012 * low + .02 * air * (1 - s) - .05 * deep + .05 * blow - .015 * proud;
    if (l === 1) return j ? (j < 3 ? env * .006 * sway(1.8 + s) + .01 * ring : 0) : env * .02 * sway(1.2) + .1 * low - .03 * air - .13 * deep + .09 * blow - .05 * proud + .03 * ring;
    if (l === 2) return env * (.02 + .03 * s) * sway(1 + s * 1.8, 1.3) - .06 * low * s + .11 * deep * s - .1 * blow * s + .06 * proud * s + .05 * ring;
    return env * .015 * sway(2) + .05 * deep - .06 * blow;
  };
};
const FIGURE = figureOf([142, 112, 431, 597], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b); p+=(b-vec2(430.,560.))*feel.w*.035*smoothstep(260.,60.,length(b-vec2(430.,560.)));", `
  float l=dot(c.rgb,vec3(.4,.45,.15)); float on=max(smoothstep(1.3,.75,length((own-vec2(458.,505.))/vec2(28.,18.))),smoothstep(1.,.7,length((own-vec2(517.,469.))/vec2(8.,19.)))); float d=length(own-vec2(435.,555.));
  vec3 was=c.rgb, night=was*vec3(.17,.105,.21)+was*vec3(1.02,.66,.42)*exp(-d*d/mix(15000.,34000.,clamp(feel.y,0.,1.)))*(.24+feel.y); night+=was*on*(.55+.5*feel.y);
  /* Each facet of its chest lights up for itself. */
  night+=was*vec3(1.,.55,.2)*(.5+.5*sin(T*2.6+l*26.))*smoothstep(.45,.75,l)*exp(-d*d/15000.)*feel.y*.3;
  float side=smoothstep(330.,560.,own.x)*ink_; night=mix(night,was*vec3(1.05,.84,.68),side);
  c.rgb=mix(was,night,feel.x); c.rgb+=(was*.35+vec3(.1,.05,.0))*feel.z*smoothstep(520.,60.,d)*(.7+.3*sin(l*30.+T*6.));${WRITTEN}`).map((s) => s.replace("uniform float ink;", "uniform float ink, ink_;")) as [string, string];
const STONE = stonesOf(16, [4, 4], [122, 136]);
/** Loose licks of the flames of the card (0 to 5), and two of its sparkles (6 gold, 7 blue). */
const BITS = cutsOf(4, 2);

function scatter(k: Kit, t: number) {
  k.clear(); const calm = 1 - ease(t, END - 3, END - 2.2);
  // Sparks go up while there is fire.
  for (let i = 0; i < 90; i++) { const life = 1.2 + 1.3 * rnd(i), n = Math.floor((t + rnd(i + 1) * 5) / life), age = (t + rnd(i + 1) * 5) - n * life, born = t - age, id = i + n * 97, on = (1 - ease(born, 1.4, 2.4)) + ease(born, SHUT - .3, SHUT + .1) * calm; if (on <= 0 || born < .5) continue; k.bit(30 + 674 * rnd(id + 2) + 22 * Math.sin(age * 3 + id), 860 - 560 * rnd(id + 3) - 190 * age, (5 + 9 * rnd(id + 4)) * Math.sin(age / life * Math.PI), .5 * Math.sin(age * 3 + id) + id, 1, 1, 1, Math.min(1, on), id % 6, 0); }
  // With each breath a few come out of its mouth, and hang there.
  BREATHS.forEach((at) => { for (let i = 0; i < 11; i++) { const age = t - at - .45 - i * .045, life = .9 + .7 * rnd(i + 5); if (age < 0 || age > life) continue; const d = 110 * slow(age, 1.5) * (.5 + rnd(i + 7)); k.bit(MOUTH[0] + 4 + d, MOUTH[1] + 6 + (rnd(i + 8) - .5) * (10 + d * 1.5) - 34 * age, (5 + 8 * rnd(i + 9)) * Math.sin(Math.min(1, age / life) ** .7 * Math.PI), age * 3 + i, 1, 1, 1, 1, i % 6, 0); } });
  // What still glows anywhere goes into it.
  if (t > 4.3 && t < GO + .05) for (let i = 0; i < 90; i++) { const to = 4.75 + .55 * rnd(i + 40), life = .75 + .5 * rnd(i + 41), p = clamp((t - to + life) / life); if (p <= 0 || p >= 1) continue; const a = rnd(i + 42) * 6.283 + 1.8 * p * p, d = (200 + 220 * rnd(i + 43)) * (1 - p ** 1.8), x = CHEST[0] + 60 + Math.cos(a) * d, y = CHEST[1] - 40 + Math.sin(a) * d * .8; k.bit(x, y, ease(Math.hypot(x - 500, y - 478), 62, 100) * (6 + 9 * rnd(i + 44)) * ease(p, 0, .2) * (1 - .6 * p), a + 1.57, 1, 1, 1, 1, i % 6, 0); }
  // The breath carries sparks; the head of the fire throws them off as it runs.
  for (let i = 0; i < 130; i++) { const born = GO + .22 + (SHUT - GO - .25) * (i / 130), age = t - born, life = .6 + .7 * rnd(i + 60); if (age < 0 || age > life) continue; const a = START - front(born), [x, y] = onRing(a, 1.1 + .1 * (rnd(i + 61) - .5)), dx = Math.sin(a) * 200 + 150 * (rnd(i + 62) - .5), dy = -Math.cos(a) * 200 + 150 * (rnd(i + 63) - .5), d = slow(age, 1.8); k.bit(x + dx * d, y + dy * d - 50 * age * age, (7 + 11 * rnd(i + 64)) * (1 - age / life), Math.atan2(dy, dx) + age * 2, 1, 1, 1, 1, i % 6, 0); }
  const age = t - SHUT;
  if (age > 0) for (let i = 0; i < 200; i++) { const life = .9 + 1.5 * rnd(i + 50), p = age / life; if (p > 1) continue; const a = rnd(i + 51) * 6.283 - age * .9, r = 1.1 + (.2 + 1.5 * rnd(i + 52)) * slow(age, 2) * (i % 3 ? 1 : -.5), [x, y] = onRing(a, r), star = i % 7 === 0; k.bit(x, y - 50 * age * age, (star ? 15 : 7 + 12 * rnd(i + 53)) * ease(age, 0, .08) * (1 - ease(p, .5, 1)) * calm, star ? 0 : a + age * 2, 1, 1, 1, 1, star ? 6 + (i / 7 | 0) % 2 : i % 6, 0); }
  STONES.forEach((_, i) => { const at = t - LIT[i]; if (at < 0 || at > .7) return; const [x, y] = stone(i, t); for (let j = 0; j < 6; j++) { const a = j * 1.047 + i, d = 34 + 70 * slow(at, 3); k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d, (8 + 8 * rnd(i + j * 3)) * (1 - at / .7), 0, 1, 1, 1, 1, 6 + j % 2, 0); } });
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), dark = ease(t, 1.55, 3) * (1 - ease(t, SHUT - .35, SHUT + .35)), air = breath(t), draw = bump(t, 4.5, 5.2, 5.25, GO + .12), blow = bump(t, GO - .03, GO + .14, GO + .85, GO + 1.3), age = Math.max(0, t - SHUT + .3);
  gl.disable(gl.BLEND);
  const slowed = t < 2.8 ? t * 1.1 - .55 * Math.max(0, t - 1.4) ** 2 * .7 : 1.1 * 2.8 - .55 * 1.96 * .7 + .12 * (t - 2.8) + (age > 0 ? 1.7 * (age - .6 * slow(age, 1.6)) : 0);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, fire: [dark, slowed * .9, blow, 0], warm: .3 + .75 * air + 1 * draw, run: [START, front(t), ease(t, GO + .15, GO + .4) * (1 - ease(t, 7.7, 8.75)), .62 + .1 * Math.sin(t * 3) + .75 * bump(t, SHUT - .15, SHUT + .25, 7.2, 8.4)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const gem = (front_: number) => k.many(stones, { F: 5, res, cam, front: front_, alpha: 1 - whole, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 16);
  gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [455, 690], face: 1, pose: [455 - 10 * blow, 690 - 4 * env * Math.sin(t * 1.4) - 16 * bump(t, SHUT - .1, SHUT + .3, 7.9, 9), 1 - .03 * draw + .03 * bump(t, GO - .05, GO + .15, GO + .8, GO + 1.8), 0], squash: [1, 1], T: t, env, open: 0, ink, ink_: ease(t, GO + .05, GO + .3) * .55 + .35 * ease(t, GO + .5, SHUT), alpha: 1 - whole, feel: [dark, .75 * air + .95 * draw + .35 * blow, draw * .5 + .4 * bump(t, SHUT - .05, SHUT + .15, 7.2, 8.5), air + 1.4 * draw - .7 * blow], ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t); if (whole <= 0) k.bits(bits, { B: 7 });
}
function score({ wind, thud, say }: Sounds) {
  const crackle = (from: number, to: number, n: number, how: number) => { for (let i = 0; i < n; i++) wind(from + (to - from) * rnd(i + n), .05, { kind: "highpass", tone: [[0, 1600 + 2600 * rnd(i + 1)], [1, 900]], loud: [[.1, how * (.4 + rnd(i + 2))]], pan: [rnd(i) - .5, rnd(i) - .5] }); };
  wind(.2, 3, { deep: true, kind: "lowpass", tone: [[0, 620], [.4, 420], [1, 90]], loud: [[.1, .8], [.5, .45], [.95, .06]] }); crackle(.5, 2.5, 14, .14); crackle(2.6, 4.4, 4, .05);
  for (const at of BREATHS) { wind(at, .5, { kind: "lowpass", tone: [[0, 300], [1, 700]], loud: [[.8, .16]] }); wind(at + .5, .6, { kind: "lowpass", tone: [[0, 600], [1, 200]], loud: [[.15, .18]] }); }
  wind(4.45, .85, { tone: [[0, 400], [1, 1900]], loud: [[.93, .28]] });
  // The fire goes out of it and round us.
  wind(GO - .02, 1.9, { deep: true, kind: "lowpass", tone: [[0, 900], [.3, 1500], [1, 700]], loud: [[.08, 1], [.6, .8], [.95, .2]], pan: [.5, .5] }); wind(GO + .2, SHUT - GO, { kind: "bandpass", tone: [[0, 700], [.9, 1900]], loud: [[.3, .25], [.9, .4]], pan: [.8, -.8] });
  thud(SHUT, 110, 32, 1.3, .9); wind(SHUT - .05, 3, { deep: true, kind: "lowpass", tone: [[0, 2300], [.2, 1200], [1, 240]], loud: [[.05, 1.4], [.4, .75], [.8, .15]], pan: [-.4, .4] }); crackle(GO + .3, 8.6, 26, .17); say(136, SHUT + .02, .95, .96);
}
export const flareonEx: Movie = roomier({ end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, bits: 7 }, voices: [136], net: [120, 120], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score }, 0.5);
