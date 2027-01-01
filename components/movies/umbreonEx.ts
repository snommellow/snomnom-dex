// Umbreon ex, Prismatic Evolutions 161. The card is a window of patterns with the moon in the middle. A shadow goes over the moon, and the stones go out as it passes them, until there is nothing but night. Then golden eyes open in the pattern, two and two. Umbreon is not afraid of them: its rings light, one after the other, and the whole window opens like a kaleidoscope round the moon.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, cutsOf, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11.4, OPEN = 6.75, MOON = [366.3, 279];
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
const night = (t: number) => ease(t, 1.7, 3.5) * (1 - ease(t, OPEN, OPEN + .8)), rings = (t: number) => ease(t, 5.05, 6.35) * (1 - ease(t, 8.3, 9.3));
/** Where the shadow is: from the right over the moon. */
const shadow = (t: number) => MOON[0] + 360 * (1 - ease(t, 1.45, 3.5));
/** Where each stone was printed, and its colour. */
const STONES = [[203.3, 255.5, .18, .21, .27], [210.8, 278, .36, .22, .55], [533.8, 309.9, .73, .68, .25], [519.5, 334.3, .21, .3, .63], [450.8, 356.3, .88, .56, .28], [397.5, 359.1, .88, .35, .61], [212.7, 227.4, .34, .65, .73], [249.6, 207.8, .43, .39, .75], [303.9, 199.8, .43, .72, .29], [373.2, 204.2, .85, .31, .23], [439.7, 221.7, .24, .5, .75], [493.6, 249.3, .48, .77, .76], [525.1, 279.9, .78, .52, .74], [492.2, 352.5, .34, .42, .54], [271.9, 323.5, .63, .37, .23], [233.9, 304.8, .64, .59, .21]];
/** Their order round the moon, from the left over the top. */
const ANGLE = STONES.map(([x, y]) => (Math.atan2(y - MOON[1], x - MOON[0]) + Math.PI + .25 + 6.2832) % 6.2832), SEAT = ANGLE.map((a) => ANGLE.filter((b) => b < a).length);
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], n = SEAT[i], env = lives(t), out = 1.7 + (580 - x) / 400 * 1.5, back = OPEN + .02 * n, cold = ease(t, out, out + .3) * (1 - ease(t, back, back + .2)), on = ease(t, OPEN - .05, OPEN + .6) * (1 - ease(t, 8.05 + n * .02, 9.15 + n * .02)), p = Math.max(0, t - back);
  const a = Math.PI - .25 + n * .3927 + 6.2832 * ease(t, OPEN + .05, 8.75), R = 214 + 34 * bump(t, OPEN, OPEN + .4, 7.3, 8.3), still = 1 - .8 * bump(t, 3, 3.6, 5.6, OPEN);
  return [mix(x, MOON[0] + Math.cos(a) * R, on) + env * still * 2 * Math.sin(t * 1.2 + i * 1.7), mix(y, MOON[1] + Math.sin(a) * R, on) + env * still * 3.4 * Math.sin(t * 1.5 + i * 1.3), 1 + .12 * on, env * still * .05 * Math.sin(t * 1.1 + i) + .25 * on * Math.sin(a * 2), 1, 1 - .9 * cold, .8 * ease(p, 0, .1) * Math.exp(-p * 2) * env, on > .6 || i === 4 || i === 5 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 355, 330, 205], [2, 365, 345, 290], [3.5, 362, 345, 285], [4.2, 367, 430, 302], [5.2, 367, 430, 302], [6, 350, 330, 205], [6.55, 352, 340, 225], [7.15, 367, 385, 302], [9.4, 367, 410, 302]]
  : [[1.2, 358, 310, 340], [2, 366, 300, 560], [3.5, 364, 310, 560], [4.2, 367, 440, 655], [5.25, 367, 440, 655], [6, 350, 345, 350], [6.55, 352, 340, 390], [7.15, 367, 320, 655], [9.4, 367, 372, 655]], .34);
const quake = () => 0;
/** What looks like an eye in the pattern: where, how wide and high. They open two and two, from the far ones to the near. */
const EYES = [[52, 322, 25, 25], [681, 322, 25, 25], [64, 575, 27, 27], [670, 575, 27, 27], [106, 452, 29, 29], [627, 452, 29, 29], [158, 548, 23, 23], [570, 556, 23, 23], [228, 500, 19, 19], [507, 582, 19, 19]];
const wakes = (i: number) => 3.85 + Math.floor(i / 2) * .24 + (i % 2) * .05;
const opened = (i: number, t: number) => { const p = t - wakes(i), blink = bump(t, 5.15 + .11 * (i >> 1), 5.25 + .11 * (i >> 1), 5.27 + .11 * (i >> 1), 5.4 + .11 * (i >> 1)); return p < 0 ? 0 : ease(p, 0, .28) * (1 - .92 * blink); };

const LAND = landOf(CARD, 30, "uniform vec4 S[10], E[10], dark; uniform vec3 kal; uniform float spin, wave, lines;", `
  vec2 mo=vec2(366.3,279.), v=p-mo; float r=length(v), a=atan(v.x,v.y);
  vec3 c=land(p); float l=dot(c,vec3(.3,.5,.2));
  float gold=smoothstep(.10,.30,min(c.r,c.g*1.35)-c.b)*smoothstep(.25,.5,c.r);
  vec3 n=mix(c,vec3(l),.2)*vec3(.13,.11,.27)+vec3(.0,.0,.012);
  /* The shadow over the moon, round as the moon; its edge still glows a little. */
  float moon=smoothstep(162.,156.,r), sh=length(p-vec2(dark.y,279.)), over=smoothstep(168.,160.,sh); vec3 lit=mix(c,n,dark.x); float rim=exp(-abs(r-163.)/9.)*dark.x*(.25+.75*smoothstep(150.,230.,sh)+.35*dark.w);
  lit=mix(lit,mix(c*mix(vec3(1.),vec3(.92,.74,.72),dark.x),vec3(.055,.045,.13)+.04*ns(p*.03),over),moon*step(.001,dark.x)); lit+=vec3(1.,.50,.28)*rim*.55;
  /* Eyes. Lids of night, and behind them the gold of the card. */
  for(int i=0;i<10;i++){ vec2 e=(p-S[i].xy)/S[i].zw; float d=dot(e,e); if(d<5.&&E[i].x>0.){ float h=max(.001,E[i].x), lid=abs(e.y)-h*(1.-e.x*e.x)*1.05; float m=smoothstep(.07,-.03,lid)*step(abs(e.x),1.); vec3 w=texture(L,inLand(vec2(106.,452.)+(p-S[i].xy)*27./S[i].z)).rgb*vec3(1.18,1.05,.85)+vec3(.10,.06,.0); float pu=smoothstep(.02,-.03,abs(e.x)-.20*(1.-e.y*e.y*1.3)); w=mix(w,vec3(.05,.02,.06),pu*.92*dark.x); lit=mix(lit,w,m*dark.x); lit+=vec3(1.,.62,.16)*exp(-max(0.,lid)*5.-abs(e.x)*.9)*.24*h*dark.x*(1.-m); } }
  /* The golden lines of the pattern take the light of its rings, further and further. */
  float d=length(p-vec2(360.,470.)), run=smoothstep(0.,90.,lines*640.-d); lit+=c*gold*vec3(1.1,.85,.55)*run*dark.x*(.75+.3*sin(T*3.-d*.03))*(1.-moon);
  /* A kaleidoscope: the window folded eight times round the moon, which opens in it like a flower. */
  vec3 day=c; if(kal.x>0.){ float z=.3927, b=a+spin, f=abs(mod(b,2.*z)-z), lobe=cos(b*8.); float R=r*(1.+.30*kal.y)*(1.+.13*kal.y*lobe)+26.*kal.y*sin(spin*2.2-r*.012)*smoothstep(150.,260.,r);
    float g=f+.05+.20*(.5-.5*cos(spin*2.1)); vec2 q=mo+R*vec2(sin(g),cos(g)); q.y=871.-abs(871.-q.y); q.x=q.x>703.?1406.-q.x:q.x;
    vec3 k_=textureLod(L,inLand(q),log2(max(1.,cam.z/res.x*1.9*(1.+.3*kal.y)))).rgb; float facet=.5+.5*sin(floor(b/(2.*z))*2.4+T*2.); k_*=1.+.10*kal.y*(facet-.3);
    float iris=kal.z>0.?smoothstep(-7.,7.,r-kal.z):1.; day=mix(c,k_,iris); day+=vec3(1.,.78,.36)*exp(-pow((r-kal.z)/9.,2.))*.5*step(1.,kal.z)*smoothstep(620.,420.,kal.z); }
  float fr=wave-d-18.*(ns(vec2(a*3.,2.))-.5), came=wave>0.?smoothstep(-16.,24.,fr):0.; c=mix(lit,day,came); c+=vec3(1.,.74,.30)*exp(-pow((fr-6.)/16.,2.))*.42*step(1.,wave)*smoothstep(760.,360.,wave);
  return c;`, "vec3(.16,.12,.34)");
const BODY = limbs([
  { way: [[372, 592, 85], [374, 530, 80], [362, 460, 58], [352, 395, 46], [350, 345, 44]] },
  { way: [[352, 338, 44], [342, 303, 56], [350, 275, 60], [365, 235, 70]], on: [0, 4], front: 1.6 }, { way: [[388, 234, 2], [389, 233, 2]], on: [1, 3], front: 1 },
  { way: [[388, 316, 20], [412, 340, 22], [438, 366, 20], [464, 390, 16]], on: [1, 0], front: 1.2 },
  { way: [[428, 556, 26], [444, 512, 24], [466, 462, 24], [492, 412, 20]], on: [0, 0] },
]);
const moves = (t: number): Bend => {
  const env = lives(t), still = 1 - .8 * bump(t, 3, 3.7, 4.9, 5.6), sway = (d: number, v = 1.4) => Math.sin(t * v - d), watch = ease(t, 1.5, 2.1) * (1 - ease(t, 3.4, 4.1)), look = bump(t, 4, 4.35, 4.6, 4.95), other = bump(t, 4.6, 5, 5.2, 5.8), low = bump(t, 5.9, 6.55, OPEN - .03, OPEN + .15), up = bump(t, OPEN - .03, OPEN + .3, 8, 9.2), ring = t > OPEN ? Math.sin((t - OPEN) * 6.5) * Math.exp(-(t - OPEN) * 1.9) * ease(t, OPEN, OPEN + .14) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .006 * still * sway(s) + .012 * (look - other) - .014 * low + .014 * up;
    if (l === 1) return j ? 0 : env * .02 * still * sway(1.2) + .05 * watch - .07 * look + .06 * other - .11 * low + .1 * up + .03 * ring;
    if (l === 3) return env * (.02 + .03 * s) * still * sway(1 + s * 2) - .07 * watch * (1 - s) + .06 * look + .1 * low - .13 * up + .07 * ring;
    if (l === 4) return env * (.02 + .04 * s) * still * sway(s * 2, 1.6) + .03 * look - .05 * other * s + .06 * low - .07 * up + .06 * ring;
    return 0;
  };
};
/** `feel`: how dark it is, how many of its rings are lit, how full of light it is. */
const FIGURE = figureOf([262, 210, 239, 460], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  vec3 was=c.rgb; float l=dot(was,vec3(.3,.5,.2)); vec3 n=mix(was,vec3(l),.15)*vec3(.24,.22,.46)+was*.05; float glow=0., on=0.;
  for(int i=0;i<6;i++){ vec3 R=RING[i]; float d=length(own-R.xy), k=smoothstep(float(i)*.16,float(i)*.16+.16,feel.y); on=max(on,k*smoothstep(R.z*1.05,R.z*.9,d)); glow+=k*exp(-d*d/(R.z*R.z*3.2)); }
  float gold=smoothstep(.12,.28,min(was.r,was.g)-was.b)*on; n+=was*vec3(1.05,.80,.45)*glow*.8; n=mix(n,min(vec3(1.),was*vec3(1.15,1.1,.9)+vec3(.16,.10,.02)),gold);
  float eye=smoothstep(1.15,.85,length((own-vec2(345.,297.))/vec2(18.,9.))); n=mix(n,was*1.12,eye*ease_(feel.w)); c.rgb=mix(was,n,feel.x); c.rgb=mix(c.rgb,min(vec3(1.),was*1.1+vec3(.12,.09,.02)),gold*.6*(1.-feel.x)); c.rgb+=was*feel.z*.14;${WRITTEN}`,
  "const vec3 RING[6]=vec3[6](vec3(303.,527.,38.),vec3(384.,500.,32.),vec3(426.,527.,34.),vec3(470.,462.,36.),vec3(420.,346.,30.),vec3(331.,279.,18.)); float ease_(float x){ return clamp(x,0.,1.); }");
const STONE = stonesOf(16, [4, 4], [74, 80]), BITS = cutsOf(4, 2);
/** The colours of the window. */

function scatter(k: Kit, t: number) {
  k.clear(); const calm = 1 - ease(t, END - 3, END - 2.2);
  // Stars, in the night.
  for (let i = 0; i < 34; i++) { const born = 2.9 + 3.3 * rnd(i), age = t - born, life = .8 + .6 * rnd(i + 1); if (age < 0 || age > life) continue; const x = 50 + 630 * rnd(i + 2), y = 130 + 620 * rnd(i + 3); k.bit(x, y, (7 + 8 * rnd(i + 4)) * Math.sin(age / life * Math.PI), 0, 1, 1, 1, night(t), 5 + i % 2, 0); }
  // What falls out of the kaleidoscope: every piece sixteen times, as it must be.
  const age = t - OPEN; if (age < 0 || calm <= 0) return;
  for (let i = 0; i < 14; i++) {
    const life = 1.2 + 1.3 * rnd(i + 40), p = (age - .25 * rnd(i + 46)) / life; if (p < 0 || p > 1) continue;
    const r = 150 + (210 + 330 * rnd(i + 41)) * slow(p * life, 1.7) * 1.5, off = .3927 * (.1 + .8 * rnd(i + 42)) * (1 + .35 * Math.sin(age * 1.7 + i)), kind = [5, 3, 0, 2, 6, 1, 3, 4, 7][i % 9], big = (12 + 13 * rnd(i + 43)) * ease(p, 0, .1) * (1 - ease(p, .6, 1)), turn = .5 * age;
    for (let s = 0; s < 8; s++) for (const m of [-1, 1]) { const a = s * .7854 + turn + m * off; k.bit(MOON[0] + Math.sin(a) * r, MOON[1] + Math.cos(a) * r, big, kind > 4 && kind < 7 ? 0 : -a + (kind === 3 ? 0 : m * age * (1 + rnd(i))), 1, 1, 1, calm, kind, 0); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), dark = night(t), up = bump(t, OPEN - .04, OPEN + .3, 7.9, 9.1);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "S[0]": EYES.flat(), "E[0]": EYES.flatMap((_, i) => [opened(i, t), 0, 0, 0]), dark: [dark, shadow(t), 0, ease(t, 3.2, 3.6)], kal: [t > OPEN - .05 && t < 9.5 ? 1 : 0, ease(t, OPEN, OPEN + .55) * (1 - ease(t, 7.75, 8.5)), t > 8.2 ? 150 + 620 * ease(t, 8.2, 9.45) : 0], spin: 1.5 * slow(Math.max(0, t - OPEN), .7), wave: t > OPEN ? 1000 * (1 - Math.exp(-(t - OPEN) * 1.5)) : 0, lines: ease(t, 5.2, 6.75) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((g) => g.slice(0, 4)), "K[0]": all.flatMap((g) => g.slice(4)) }, 16);
  scatter(k, t); if (whole <= 0) k.bits(bits, { B: 7 }); gem(0);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [375, 665], face: 1, pose: [375, 665, 1 + .025 * up, 0], squash: [1, 1], T: t, env, open: 0, ink, alpha, feel: [dark, rings(t), up, ease(t, 3.6, 4.2)], ...BODY.pose(moves(t)) });
  gem(1);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 3.6, { deep: true, kind: "lowpass", tone: [[0, 260], [.6, 160], [1, 70]], loud: [[.3, .5], [.8, .3]], pan: [.6, -.3] });
  for (let i = 0; i < 5; i++) { thud(wakes(i * 2), 78 - i * 5, 44, .4, .32); wind(wakes(i * 2), .5, { kind: "bandpass", tone: [[0, 380], [1, 240]], loud: [[.2, .09]], q: 3, pan: [-.7 + .1 * i, .7 - .1 * i] }); }
  for (let i = 0; i < 6; i++) wind(5.1 + i * .2, .9, { kind: "bandpass", tone: [[0, 330 + 82 * i], [1, 330 + 82 * i]], loud: [[.3, .09], [.7, .03]], q: 18, pan: [-.3 + .1 * i, -.3 + .1 * i] });
  wind(5.3, 1.45, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 620]], loud: [[.93, .95]] });
  thud(OPEN, 84, 30, 1.7, .8); wind(OPEN - .03, 2.9, { deep: true, kind: "lowpass", tone: [[0, 1700], [.35, 900], [1, 180]], loud: [[.05, 1], [.45, .5], [.9, .08]], pan: [-.5, .5] }); wind(OPEN + .05, 2.3, { kind: "bandpass", tone: [[0, 1500], [.5, 2300], [1, 1000]], loud: [[.1, .22], [.7, .07]], pan: [.6, -.6] }); say(197, OPEN + .1, .9, 1);
}
export const umbreonEx: Movie = { end: END, card: CARD, art: ART, top: 32, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, bits: 7 }, voices: [197], net: [60, 116], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
