// Espeon ex, Prismatic Evolutions 155. Petals blow through the garden. Espeon stops time with its mind, and every petal stands still in the air. The light goes, the flowers shut, it is dusk. Its stones stand round it like the hours of a clock and light up, tick, tick, tick, tick, and the gem on its brow shines brighter with each: a small sun of its own. Then the clock runs back, and when it lets go it is morning: the flowers open one after the other, each as the light reaches it.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, cutsOf, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11.4, STOP = 1.95, DAWN = 6.45, BROW = [312, 366];
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
const dusk = (t: number) => ease(t, 2.2, 3.9) * (1 - ease(t, DAWN + .1, DAWN + 1.1)), sun = (t: number) => (.18 * [3.25, 3.8, 4.35, 4.9].reduce((s, at) => s + ease(t, at, at + .18), 0) + .28 * ease(t, 5.1, 6.2)) * (1 - ease(t, 8.2, 9.3));
/** Where each stone was printed, and its colour. */
const STONES = [[583.4, 342.2, .93, .8, .37], [548.8, 356.9, .28, .43, .69], [232.4, 329.2, .76, .48, .26], [157.6, 280.9, .49, .4, .52], [187.9, 253.1, .61, .77, .85], [257.7, 248.9, .72, .57, .77], [336.9, 249.8, .59, .76, .44], [419.4, 264.2, .95, .61, .36], [491.7, 280.9, .38, .61, .81], [553.1, 303.8, .44, .74, .79], [582.7, 321.9, .9, .58, .7], [185.6, 311.7, .88, .76, .36]];
/** In which place of the clock each of them is: the way they lie on the card already. */
const HOUR = STONES.map(([x, y], i) => ({ i, a: Math.atan2(y - 300, (x - 365) * .4) })).sort((p, q) => p.a - q.a).reduce((all, { i }, n) => { all[i] = n; return all; }, [] as number[]);
/** Tick, tick, tick, tick: with each of them three stones light up. Then the clock runs back, quicker and quicker, until it lets go. */
const TICKS = [3.25, 3.8, 4.35, 4.9], BACK = 5.15, LIT = (i: number) => TICKS[HOUR[i] % 4], STEP = Math.PI / 6;
const beat = (t: number) => TICKS.reduce((s, at) => s + bump(t, at, at + .05, at + .1, at + .45), 0);
const hand = (t: number) => TICKS.reduce((sum, at) => { const p = t - at; return sum + (p < 0 ? 0 : 1 - Math.exp(-p * 15) * Math.cos(p * 24)); }, 0) * STEP - (Math.PI * 2 + 4 * STEP) * ease(t, BACK, DAWN + .06) ** 1.6 + Math.PI * 2 * (1 - (1 - Math.min(1, Math.max(0, (t - DAWN) / 2.1))) ** 2.6);
function stone(i: number, t: number, high: boolean): number[] {
  const [x, y] = STONES[i], env = lives(t), still = 1 - bump(t, STOP, STOP + .6, 7.6, 9), late = HOUR[i] * .03, cold = ease(t, 2.25 + late, 2.8 + late) * (1 - ease(t, LIT(i), LIT(i) + .12)), on = ease(t, 2.15 + late, 3 + late) * (1 - ease(t, 7.75 + late, 9 + late)), p = Math.max(0, t - LIT(i));
  const a = -Math.PI + (HOUR[i] + .5) * STEP + hand(t), sin = Math.sin(a), wide = 1 + .2 * bump(t, DAWN - .05, DAWN + .22, 7.1, 8.2) - .1 * bump(t, 5.5, 6.35, 6.4, DAWN + .1), tick = beat(t) * on;
  return [mix(x, (high ? 348 : 365) + Math.cos(a) * (high ? 142 : 262) * wide, on) + env * still * 2.5 * Math.sin(t * 1.2 + i), mix(y, (high ? 410 : 396) + sin * (high ? 206 : 164) * wide, on) + env * still * 4 * Math.sin(t * 1.5 + i * 1.4), 1 + on * ((high ? -.2 : .02) + .05 * tick), env * still * .06 * Math.sin(t * 1.1 + i * 2), 1, 1 - .84 * cold, .75 * ease(p, 0, .05) * Math.exp(-p * 2.4) * on + .22 * tick * (1 - cold) + .5 * bump(t, DAWN, DAWN + .1, DAWN + .2, DAWN + 1.1), on > .02 ? (sin < .25 ? 0 : 1) : i === 2 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 345, 400, 205], [1.9, 350, 410, 275], [2.9, 348, 410, 302], [4.9, 348, 410, 302], [5.8, 328, 385, 222], [6.35, 334, 385, 240], [6.95, 352, 430, 302], [9.3, 356, 440, 302]]
  : [[1.2, 350, 345, 360], [1.9, 365, 385, 560], [2.9, 366, 390, 630], [4.9, 366, 390, 630], [5.8, 345, 372, 470], [6.35, 350, 374, 510], [6.95, 365, 385, 655], [9.3, 367, 372, 655]], .36);
const quake = () => 0;
/** The flowers of the garden: where, how large; they shut at dusk, and open as the morning comes by. */
const FLOWERS = [[573, 108, 78], [108, 102, 80], [69, 386, 72], [631, 492, 84], [680, 375, 62], [334, 578, 72], [119, 631, 74], [113, 726, 74], [568, 659, 74], [610, 262, 60]];
const shut = (i: number, t: number) => { const at = DAWN + Math.hypot(FLOWERS[i][0] - BROW[0], FLOWERS[i][1] - BROW[1]) / 520, p = t - at; return .95 * ease(t, 2.1 + .1 * i, 3.5 + .1 * i) * (p < 0 ? 1 : Math.exp(-p * 3.2) * Math.cos(p * 5.2)); };

const LAND = landOf(CARD, 30, `uniform sampler2D H; uniform vec4 S[10], day; uniform float wave, halo_;`, `
  vec2 q=p; float gem=0., open_=0.;
  for(int i=0;i<10;i++){ vec2 v=q-S[i].xy; float d=length(v)/S[i].z; if(d<1.){ float f=(1.-d*d); f*=f; float k=S[i].w*f, r=k*.55; v*=1.+k*.85; q=S[i].xy+vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r)); gem=max(gem,smoothstep(.30,.05,d)); open_=max(open_,f*max(0.,-S[i].w)); } }
  /* Leaves and stems move a little, until it stops them. */
  q+=env*day.w*vec2(3.2*sin(T*1.1+p.y*.013+ns(p*.012)*5.),2.*sin(T*.9+p.x*.014))*smoothstep(200.,420.,p.y);
  vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2)); vec2 v=p-vec2(312.,366.); float r=length(v), a=atan(v.y,v.x);
  vec3 night=mix(c,vec3(l),.3)*vec3(.145,.12,.30)+vec3(.0,.0,.014); night+=c*gem*vec3(.34,.38,.6)*(.6+.4*sin(T*1.7+p.x*.05));
  /* What its own light reaches: lilac turns to rose and gold, the nearer the warmer. */
  float reach=mix(50.,mix(215.,420.,day.z),day.y), lit=exp(-r*r/(reach*reach))*day.y; night+=c*mix(vec3(.72,.42,.62),vec3(1.05,.82,.62),exp(-r/120.))*lit*1.05;
  vec3 dawn=c*mix(vec3(1.),vec3(1.13,1.03,.95),day.z); float front=wave-r-26.*(ns(vec2(a*3.,T*.6))-.5), came=wave>0.?smoothstep(-36.,60.,front):0.; c=mix(c,mix(night,dawn,came),max(day.x,step(.001,wave)*day.x));
  c+=vec3(1.,.78,.62)*exp(-pow((front-10.)/34.,2.))*.5*step(1.,wave)*smoothstep(900.,500.,wave);
  /* Soft rays, as at the top of the card, all from its brow. */
  float ray=.5+.5*sin(a*9.+T*.35+2.*sin(a*4.-T*.22)); ray=ray*ray*.7+.3*(.5+.5*sin(a*17.-T*.5)); c+=mix(vec3(1.,.86,.72),vec3(.95,.72,.98),smoothstep(80.,360.,r))*ray*day.y*(exp(-r/mix(70.,210.,day.z+day.y*.4)))*(.42+.30*day.z);
  /* The pale edge the card has round it. */
  vec2 u=(p-vec2(234.,159.))/vec2(412.,546.); float near=textureLod(H,clamp(u,0.,1.),4.6).a*smoothstep(.0,.03,min(min(u.x,1.-u.x),min(u.y,1.-u.y))+.03); c=mix(c,vec3(1.,.97,1.),near*halo_);
  return c;`, "vec3(.36,.28,.5)");
const BODY = limbs([
  { way: [[360, 690, 40], [380, 620, 44], [385, 530, 70], [360, 460, 72], [340, 425, 60]] },
  { way: [[350, 425, 36], [325, 395, 56], [335, 350, 76], [352, 300, 110], [385, 235, 80], [405, 185, 50]], on: [0, 4], front: 2 },
  { way: [[395, 385, 26], [450, 365, 48], [510, 345, 44], [546, 318, 30]], on: [1, 1], front: 1.7 }, { way: [[385, 410, 18], [430, 425, 22], [474, 438, 16]], on: [1, 1], front: 1.7 },
  { way: [[490, 415, 26], [530, 412, 20], [580, 388, 20], [620, 380, 24], [638, 420, 18]], on: [0, 2], front: 1.3 },
  { way: [[470, 440, 34], [480, 480, 30], [500, 498, 18]], on: [0, 2], front: 1.2 }, { way: [[322, 545, 30], [300, 575, 24], [292, 602, 20]], on: [0, 2], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = lives(t), still = 1 - .75 * bump(t, STOP, STOP + .5, 5.4, 6.2), sway = (d: number, v = 1.5) => Math.sin(t * v - d), listen = bump(t, 1.5, 2, 2.5, 3.3), bow = bump(t, 3.1, 4.2, 5.2, 6.2), deep = bump(t, 5.6, 6.35, 6.38, DAWN + .12), up = bump(t, DAWN - .04, DAWN + .3, 7.9, 9.1), ring = t > DAWN ? Math.sin((t - DAWN) * 6.4) * Math.exp(-(t - DAWN) * 1.9) * ease(t, DAWN, DAWN + .15) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .007 * still * sway(s) - .012 * bow - .022 * deep + .026 * up;
    if (l === 1) return j ? (j < 3 ? .012 * ring : 0) : env * .018 * still * sway(1.2) + .05 * listen - .09 * bow - .07 * deep + .09 * up + .03 * ring;
    if (l === 2) return env * .03 * still * sway(1.5 + s) - .1 * listen * (1 - s) + .07 * bow + .09 * deep - .15 * up * (1 - s * .4) + .05 * ring;
    if (l === 3) return env * .05 * still * sway(1 + s) + .08 * deep - .12 * up;
    if (l === 4) return env * (.03 + .06 * s) * still * sway(s * 2.6, 1.7) + .05 * bow * s + .1 * deep * (1 - s) - .1 * up * (1 - s * .3) + .07 * ring;
    return env * .02 * still * sway(l) + .05 * deep - .09 * up;
  };
};
/** `feel`: how dark it is, how much its own light shines, how full of morning it is. */
const FIGURE = figureOf([234, 159, 412, 546], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.3,.5,.2)), d=length(own-vec2(312.,366.)); vec3 was=c.rgb, night=mix(was,vec3(l),.15)*vec3(.25,.19,.42); night+=was*vec3(1.,.72,.62)*feel.y*(exp(-d*d/16000.)*.95+.28*exp(-d/210.));
  /* Its facets take the light one by one, downwards from the brow. */
  float facet=ns(own*.045), run=smoothstep(.0,.3,feel.y*1.5-d/420.-facet*.35); night+=was*run*(.24+.10*sin(T*2.2+own.x*.03+own.y*.02))*feel.y;
  c.rgb=mix(was,night,feel.x); c.rgb+=was*feel.z*.12*(.6+.4*sin(own.x*.04-own.y*.03+T*4.));
  float g=length((own-vec2(313.,365.))/vec2(11.,8.)); c.rgb=mix(c.rgb,mix(vec3(1.,.42,.36),vec3(1.,.97,.86),smoothstep(1.,.25,g)),smoothstep(1.15,.85,g)*min(1.,feel.y*1.3)); { vec2 z=abs(own-vec2(313.,365.))/mix(vec2(16.,20.),vec2(25.,42.),feel.w); float st=pow(z.x,.6)+pow(z.y,.6); c.rgb=mix(c.rgb,vec3(1.,.98,.9),smoothstep(1.,.86,st)*smoothstep(.35,.8,feel.y)); }${WRITTEN}`);
const STONE = stonesOf(12, [4, 3], [84, 100]), BITS = fly(".38,.26,.5", "star"), /** Petals of its flowers (0 to 3, 5), a bud (4) and a blossom (6). */ PETALS = cutsOf(4, 2), LEAF = [0, 2, 1, 3, 5, 0, 2, 4, 3, 1, 6];

const MANY = 150;
/** The time of the petals: it runs out. */
const wind = (t: number) => t < STOP - .25 ? t : STOP - .25 + .42 * (1 - Math.exp(-(t - STOP + .25) * 2.4));
function petal(i: number, t: number): number[] {
  const w = wind(t), v = 62 + 70 * rnd(i), x0 = ((rnd(i + 1) * 820 + v * w) % 820) - 30, y0 = 60 + ((rnd(i + 2) * 800 + 34 * w * (1 + rnd(i + 3))) % 800) + 16 * Math.sin(w * 1.7 + i), turn0 = rnd(i + 4) * 6.28 + w * (1.4 + rnd(i + 5)), big = 6 + 8 * rnd(i + 6) ** 1.5;
  const on = ease(t, 4 + .8 * rnd(i + 7), 5.3 + .8 * rnd(i + 7)), a = Math.atan2(y0 - 350, x0 - 335) - .6 * Math.max(0, Math.min(t, DAWN) - 4.4) ** 1.9, r = 130 + 240 * rnd(i + 8), squeeze = 1 - .3 * bump(t, 5.6, 6.38, 6.39, 9), out = t > DAWN ? 760 * slow(t - DAWN, 1.7) * (.35 + rnd(i + 9)) : 0, b = a + .5 * slow(Math.max(0, t - DAWN), 1.5) * 2.4, R = r * squeeze + out;
  return [mix(x0, 335 + Math.cos(b) * R, on), mix(y0, 345 + Math.sin(b) * R * .62 + 60 * Math.max(0, t - DAWN) ** 2 * .5, on), big, mix(turn0, turn0 + .8 * (b - a) + 1.1 * Math.max(0, t - 4.2) * rnd(i + 10), on), Math.sin(b)];
}
function scatter(k: Kit, t: number, front: boolean) {
  const dark = dusk(t), there = ease(t, .6, 1.2) * (1 - ease(t, DAWN + 1.3, DAWN + 2.3)), s = sun(t);
  if (there > 0) for (let i = 0; i < MANY; i++) { const [x, y, big, turn, side] = petal(i, t); if ((side > 0 || i % 3 === 0) !== front) continue; if (front && Math.hypot(x - 300, y - 385) < 62) continue; const near = s * Math.exp(-Math.hypot(x - BROW[0], y - BROW[1]) / 260), l = (n: number) => mix(1, [.40, .33, .62][n] + near * [.75, .6, .4][n], dark); k.bit(x, y, big * 1.35 * there, turn, l(0), l(1), l(2), 1, LEAF[i % 11], 0); }
}
function sparkles(k: Kit, t: number) {
  // The stars of the card twinkle where it is looking, and in the morning everywhere.
  for (let i = 0; i < 60; i++) { const morning = i >= 22, born = morning ? DAWN + .25 + 2 * rnd(i + 20) : 2.9 + 3.2 * rnd(i + 20), age = t - born, life = .7 + .5 * rnd(i + 21); if (age < 0 || age > life) continue; const x = 45 + 640 * rnd(i + 22), y = (morning ? 190 : 170) + (morning ? 560 : 260) * rnd(i + 23); if (Math.hypot(x - 300, y - 385) < 60) continue; const c = [[.75, .95, .55], [1, .92, .5], [1, .72, .6], [.7, .88, 1], [.95, .75, 1]][i % 5]; k.bit(x, y, (6 + 9 * rnd(i + 24)) * Math.sin(age / life * Math.PI), 0, c[0], c[1], c[2], 1 - ease(t, END - 2.9, END - 2.1), 0, .8); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits, leaves } = k.programs, all = STONES.map((_, i) => stone(i, t, res[0] < res[1])), { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), dark = dusk(t), s = sun(t) * (1 + .14 * beat(t)), up = bump(t, DAWN - .05, DAWN + .35, 7.8, 9.1), wave = t > DAWN ? 980 * (1 - Math.exp(-(t - DAWN) * 1.25)) : 0;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, H: 3, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "S[0]": FLOWERS.flatMap(([x, y, r], i) => [x, y, r, shut(i, t)]), day: [dark, s, bump(t, DAWN, DAWN + .6, 7.8, 9.3), 1 - .85 * bump(t, STOP, STOP + .5, DAWN, DAWN + .6)], wave, halo_: .72 * (1 - .7 * dark) * (1 - .5 * env * bump(t, 1, 1.6, 8.4, 9.4)) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha: 1 - whole, "G[0]": all.flatMap((g) => g.slice(0, 4)), "K[0]": all.flatMap((g) => g.slice(4)) }, 12);
  k.clear(); scatter(k, t, false); if (whole <= 0) k.bits(leaves, { B: 7 });
  gem(0); const rise = bump(t, 4.6, 6.2, 7.4, 9.1);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [360, 690], face: 1, pose: [360, 690 - 5 * rise - 6 * up + env * 3 * Math.sin(t * 1.3) * (1 - dark), 1 + .012 * up, 0], squash: [1, 1], T: t, env, open: 0, ink, alpha: 1 - whole, feel: [dark, s, up, bump(t, 5.7, DAWN, DAWN + .15, 7.6)], ...BODY.pose(moves(t)) });
  gem(1); k.clear(); scatter(k, t, true); if (whole <= 0) k.bits(leaves, { B: 7 }); k.clear(); sparkles(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind: air, thud, say }: Sounds) {
  // Wind, which it stops.
  air(.2, 2, { kind: "lowpass", tone: [[0, 420], [.5, 760], [.85, 500], [1, 160]], loud: [[.2, .2], [.7, .26], [.95, .02]], pan: [-.4, .5] });
  air(2.3, 4.2, { deep: true, kind: "lowpass", tone: [[0, 90], [.5, 130], [1, 520]], loud: [[.4, .35], [.95, .9]] });
  for (const at of TICKS) { air(at, .07, { kind: "bandpass", tone: [[0, 2100], [1, 1500]], loud: [[.06, .4]], q: 7 }); thud(at, 620, 380, .06, .2); thud(at + .01, 120, 70, .3, .25); }
  air(BACK, 1.3, { kind: "lowpass", tone: [[0, 240], [1, 1900]], loud: [[.94, .3]], pan: [.6, -.6] });
  air(5.5, .95, { tone: [[0, 300], [1, 1500]], loud: [[.92, .26]] });
  thud(DAWN, 92, 34, 1.6, .7); air(DAWN - .04, 3, { deep: true, kind: "lowpass", tone: [[0, 1800], [.3, 1100], [1, 220]], loud: [[.06, 1], [.4, .6], [.85, .1]] }); air(DAWN + .05, 2.4, { kind: "highpass", tone: [[0, 2600], [1, 1200]], loud: [[.2, .1], [.8, .02]], pan: [-.5, .5] }); say(196, DAWN + .12, .9, 1);
}
export const espeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, bits: 7 }, voices: [196], net: [104, 138], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS, leaves: PETALS }, paint, score };
