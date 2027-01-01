// Wartortle, 151 171. "Free Diving": down it goes with its big tail, out of the sun to the corals, where the water is dark. There it winds itself up, and like a top it screws itself back up through the sea; all the light on the water is wound round it on the way. Up under the waves it opens out, and the sun breaks through.
// What it winds round itself are the white strokes of the card.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.9, MID = [374, 462], WIND = 3.05, SPIN = 3.7, TOP = 5.25;
const GLSL = `uniform vec4 swim; uniform float sun, dark, burst; /* swim: where it is, how large, and how hard it goes */
float rays(vec2 p){ float a=(p.x-345.)/(p.y+190.); return smoothstep(.42,.8,ns(vec2(a*13.+T*.22,T*.16)))*smoothstep(.95,.1,abs(a)*1.5)*smoothstep(760.,220.,p.y); }`;
const LAND = landOf(CARD, 30, GLSL, `float up=smoothstep(340.,150.,p.y), low=smoothstep(480.,620.,p.y)*smoothstep(150.,260.,abs(p.x-400.));
  vec2 q=p+env*up*(vec2(ns(vec2(p.x*.012+T*.45,p.y*.03)),ns(vec2(p.x*.016+4.,p.y*.03+T*.6)))-.5)*vec2(34.,17.)+env*low*vec2(sin(T*1.3+p.y*.011+p.x*.008)*smoothstep(860.,560.,p.y)*9.,0.)+env*(1.-up)*(1.-low)*(vec2(ns(p*.011+vec2(T*.3,0.)),ns(p*.011+vec2(6.,T*.3)))-.5)*12.;
  vec2 d=(p-swim.xy)/max(swim.z,.2); float near=exp(-dot(d,d)/42000.)*swim.w; q+=vec2(ns(p*.03+vec2(T*2.,0.))-.5,ns(p*.03+vec2(3.,T*2.))-.5)*near*26.;
  float bl=length((p-vec2(350.,120.))*vec2(.8,1.)); q-=(p-vec2(350.,120.))/(bl+30.)*18.*exp(-pow((bl-burst)/46.,2.))*step(1.,burst);
  vec3 c=land(q); float r=rays(p), by=exp(-dot(d,d)/30000.); c=mix(c,c*vec3(.16,.30,.46)+vec3(.0,.01,.03),dark*(.72+.28*smoothstep(120.,760.,p.y))*(1.-.35*by)); float front=exp(-pow((bl-burst)/60.,2.))*step(1.,burst)*(1.-smoothstep(500.,900.,burst));
  return c*(1.+r*.22*env*(1.-dark))+vec3(.50,.66,.62)*r*(.10*env*(1.-.8*dark)+.42*sun)+c*vec3(.34,.38,.30)*sun*smoothstep(760.,120.,p.y)*.9+vec3(.42,.52,.46)*front*.30;`, "vec3(.0,.12,.22)");
const HIM: Shader = figureOf([194, 318, 360, 288], "uniform float deep, hard, sun, beat, dark, out_;", `
  float tail=smoothstep(440.,500.,b.x), head=smoothstep(470.,430.,b.y+(b.x-300.)*.1)*smoothstep(385.,360.,b.x), arm=smoothstep(262.,236.,b.x)*smoothstep(436.,456.,b.y)*smoothstep(540.,524.,b.y), foot=smoothstep(556.,584.,b.y)*smoothstep(445.,420.,b.x)*smoothstep(296.,330.,b.x), ear=smoothstep(262.,232.,b.x)*smoothstep(398.,380.,b.y);
  p=mix(p,turn(p,vec2(258.,452.),-out_*.55),arm); p=mix(p,turn(p,vec2(448.,520.),-out_*.22),tail); p.y-=foot*out_*9.; float sb=sin(beat), z=sin(beat-.9); p=mix(p,turn(p,vec2(448.,520.),z*(.05*env+.17*hard)),tail); p=mix(p,turn(p,vec2(258.,452.),sb*(.05*env+.24*hard)),arm); p.x+=foot*z*(2.*env+9.*hard); p.y+=foot*sb*(1.*env+5.*hard);
  p=mix(p,turn(p,vec2(330.,440.),-z*.03*hard+sin(T*1.5)*.012*env),head); p=mix(p,turn(p,vec2(266.,372.),hard*.22+sb*.05*env),ear); p.y+=sin(beat-b.x*.012)*(1.4*env+5.*hard); p.y-=(600.-b.y)*.01*sin(T*1.8)*env;`, `
  float r=rays(w); vec3 day=c.rgb; c.rgb=day*(1.+.3*r*env+.3*sun*smoothstep(560.,360.,w.y))+vec3(.5,.66,.62)*r*.14*(env+sun)*(1.-.7*dark); c.rgb=mix(c.rgb,c.rgb*vec3(.30,.44,.60)+vec3(.0,.015,.04),dark*.80); vec3 sea=vec3(.0,.52,.80)+vec3(.1,.16,.1)*smoothstep(460.,220.,w.y); c.rgb=mix(c.rgb,sea*(.62+.62*dot(day,vec3(.3,.55,.15))),deep);`, GLSL.replace("uniform vec4 swim; uniform float sun, dark, burst;", ""));

/** Where, and how it leans: down to the corals, up like a screw, and softly back to its place. */
const way = path([[1.2, 374, 462, 0], [1.75, 380, 448, .05], [2.15, 372, 470, -.06], [2.7, 344, 620, -.20], [WIND, 336, 674, -.10], [3.45, 342, 690, .05], [SPIN, 344, 694, .16], [4.1, 350, 600, .1], [4.7, 364, 410, 0], [TOP, 372, 296, 0], [5.75, 374, 284, .05], [6.5, 396, 342, .10], [7.3, 372, 430, -.06], [7.9, 368, 456, -.02], [8.6, 374, 462, 0]]);
/** Four times round, so quick that one only sees it whirl. */
const spun = (t: number) => { const u = Math.min(1, Math.max(0, (t - SPIN + .05) / (TOP - SPIN + .1))); return -Math.PI * 2 * 4 * (u * u * (3 - 2 * u) * .75 + u * u * .25); };
const whirls = (t: number) => bump(t, SPIN - .1, SPIN + .35, TOP - .3, TOP + .1);
const where = (t: number) => { const [x, y, a] = way(t); return [x + 46 * whirls(t) * Math.sin(t * 7.2), y, 1, a + (t > SPIN - .05 && t < TOP + .05 ? spun(t) : 0), 0]; };
const hard = (t: number) => Math.max(bump(t, 1.9, 2.3, 3, 3.3), .9 * bump(t, 3.3, 3.6, 4.9, 5.4), .5 * bump(t, 6, 6.5, 7.2, 8));
const beat = path([[0, 0], [1.9, 3.4], [2.4, 9], [3, 17], [3.4, 20], [SPIN, 27], [TOP, 42], [5.9, 45], [7.3, 53], [8.4, 58], [END, 64]]);
const dark = (t: number) => ease(t, 2.1, 3.1) * (1 - .45 * ease(t, 4.2, TOP - .1)) * (1 - ease(t, TOP - .1, TOP + .25));
const burst = (t: number) => t < TOP - .05 || t > TOP + 1.9 ? 0 : 2 + 1050 * (1 - Math.exp(-(t - TOP + .05) * 1.3));
const sun = (t: number) => 0.56 * bump(t, TOP - .1, TOP + .18, 6.1, 8.2);
const shots = (wide: number) => { const keys = [[.95, 374, 440, 1]]; for (let t = 1.7; t < 8.7; t += .35) { const [x, y] = way(t - .04); keys.push([t, x, y, 1]); } return [...keys.map(([t, x, y]) => wide < 1 ? [t, mix(366, x, .5), mix(430, y, .42), mix(326, 372, ease(t, 1.7, 3))] : [t, mix(374, x, .15) - 6, Math.max(214, Math.min(688, y - 22)), mix(600, 654, ease(t, 1.5, 2.6))]), wide < 1 ? [END - 2, 366, 446, 342] : [END - 2, 366, 416, 654]]; };
const quake = (t: number) => { const g = t - TOP; return g > 0 && g < .8 ? .35 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; };

function bits(k: Kit, t: number, front: boolean) {
  k.clear();
  const here = where(t), a0 = here[3], face = [here[0] - Math.cos(a0) * 84 + Math.sin(a0) * 72, here[1] - Math.sin(a0) * 84 - Math.cos(a0) * 72, 84], n = dark(t), c = [mix(1, .62, n), mix(1, .80, n), mix(1, .95, n)];
  // Its wake, going down and coming home.
  for (let i = front ? 1 : 0; i < 220; i += 2) {
    const down = i < 130, born = down ? 1.95 + 1.3 * (i / 130) : 6 + 1.9 * ((i - 130) / 90), g = t - born, life = .7 + .8 * rnd(i + 1); if (g < 0 || g > life) continue;
    const [x0, y0] = way(born), [x1, y1] = way(born + .05), a = Math.atan2(y1 - y0, x1 - x0), v = Math.hypot(x1 - x0, y1 - y0) * 20; if (v < 30) continue;
    const off = (rnd(i + 2) - .5) * 250, back = 60 + 120 * rnd(i + 3), x = x0 - Math.cos(a) * (back - v * .16 * g) - Math.sin(a) * off, y = y0 + 10 - Math.sin(a) * back + Math.cos(a) * off - 14 * g;
    fly(k, (i >> 1) % 6, x, y, (18 + 34 * rnd(i + 4)) * (.7 + .5 * g / life) * ease(g, 0, .1), (down ? .25 * Math.sin(g * 3 + i) : a + (Math.cos(a) < 0 ? Math.PI : 0)) + (rnd(i + 5) - .5) * .5, Math.min(1, v / 200) * (1 - ease(g / life, .4, 1)) * clear(x, y, face), 1, c);
  }
  // The screw: all the light on the water wound round it, from the corals up to the waves.
  for (let i = 0; i < 300; i++) {
    const s = i / 300, born = SPIN - .25 + 1.75 * s, g = t - born, life = 1.0 + .7 * rnd(i + 601); if (g < 0 || g > life || t > TOP + 1.2) continue;
    const [x0, y0] = way(born), a = spun(born) * 1.0 + i * .9 - g * (5.2 - 1.6 * g), r = (105 + 120 * rnd(i + 602)) * (1 + .35 * g), sn = Math.sin(a); if (front !== sn > 0) continue;
    const out = Math.max(0, t - TOP), x = mix(x0, here[0], .6) + Math.cos(a) * r * (1 + 1.5 * out), y = mix(y0, here[1], .72) + 250 * (rnd(i + 603) - .46) + sn * r * .26 - 60 * g, tilt = Math.cos(a + 1.5708) * .0 + sn * -.16;
    fly(k, (i >> 1) % 6, x, y, (26 + 44 * rnd(i + 604)) * (front ? 1.15 : .8) * (.45 + .55 * Math.abs(sn)), tilt, ease(g, 0, .12) * (1 - ease(g / life, .55, 1)) * (front ? clear(x, y, [here[0], here[1] - 30, 120]) : 1), 1, [1, 1, 1]);
  }
  // And where it opens out, they fly off on all sides and sink as glitter.
  for (let i = front ? 1 : 0; i < 190; i += 2) {
    const g = t - TOP + .02 - .12 * rnd(i + 700), life = 1.5 + 1.5 * rnd(i + 701); if (g < 0 || g > life) continue; const a = rnd(i + 702) * 6.283, v = 300 + 760 * rnd(i + 703), d = (1 - Math.exp(-g * 2.3)) / 2.3, x = 366 + Math.cos(a) * v * d, y = 280 + Math.sin(a) * v * d * .8 + 46 * g * g;
    fly(k, (i >> 1) % 6, x, y, (16 + 34 * rnd(i + 704)) * (1 - .3 * g / life), Math.sin(a) * Math.cos(a) * .9 * Math.exp(-g) + .25 * Math.sin(g * 4 + i), ease(g, 0, .06) * (1 - ease(g / life, .55, 1)) * clear(x, y, face), Math.abs(Math.cos(g * (2 + 2 * rnd(i)) + i)), [1.12, 1.12, 1.12]);
  }
  // Light on the water, over it and up in the rays.
  for (let i = front ? 1 : 0; i < 44; i += 2) { const life = 2.4 + 2 * rnd(i + 50), g = (t + life * rnd(i + 51)) % life, x = 60 + 620 * rnd(i + 52) + 16 * g, y = mix(150, 560, rnd(i + 53) ** 1.4) + 8 * Math.sin(t + i); fly(k, i % 6, x, y, 10 + 20 * rnd(i + 54), (rnd(i + 55) - .5) * .4, .8 * ease(t, 1, 1.8) * (1 - ease(t, 7.8, 8.5)) * Math.sin(g / life * Math.PI) ** 2 * clear(x, y, face), 1, c); }
}

export const wartortle151 = young({
  end: END, shots, quake, voice: 8, bits: 6, programs: { land: LAND, him: HIM }, land: (t, env) => { const [x, y, s] = where(t); return { swim: [x, y, s, hard(t) * env], sun: sun(t), dark: dark(t) * env, burst: burst(t) }; },
  draw: (k, t, { env, over, put }) => {
    const [x, y, s, turn, deep] = where(t); bits(k, t, false); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [x, y + 3 * Math.sin(t * 1.6) * env, s, turn], squash: [1 - .05 * whirls(t), 1 + .05 * whirls(t)], face: 1, T: t, env, open: 0, alpha: 1, deep, hard: hard(t), sun: sun(t), beat: beat(t)[0], dark: dark(t) * env, out_: env * (bump(t, TOP - .1, TOP + .12, 5.9, 6.8) - .6 * bump(t, 3.2, 3.6, SPIN, SPIN + .2)) });
    bits(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    wind(.1, 10, { deep: true, kind: "lowpass", tone: [[0, 150], [.5, 230], [1, 150]], loud: [[.1, .5], [.8, .45]] });
    const by = (at: number, long: number, how: number, from: number, to: number) => { wind(at, long, { kind: "lowpass", tone: [[0, 260], [.5, 900], [1, 220]], loud: [[.5, .6 * how], [.75, .25 * how]], pan: [from, to] }); wind(at, long, { tone: [[0, 400], [.5, 1100], [1, 380]], loud: [[.5, .16 * how]], q: .9, pan: [from, to] }); };
    const bubbles = (at: number, n: number, long: number, how: number) => { for (let i = 0; i < n; i++) { const f = 380 + 620 * rnd(i + at); wind(at + long * rnd(i + at + 1), .09 + .05 * rnd(i), { tone: [[0, f], [1, f * 1.9]], loud: [[.3, how * (.5 + .5 * rnd(i + 2))]], q: 9, pan: [1.2 * rnd(i + 3) - .6, 0] }); } };
    bubbles(.5, 7, 1.4, .18); say(8, 1.3, .5, .96); by(1.95, 1.3, 1.1, .2, -.3); bubbles(2.2, 14, 1.2, .22); thud(3.1, 62, 40, 1.1, .35); wind(SPIN - .15, TOP - SPIN + .4, { kind: "lowpass", tone: [[0, 180], [.85, 1500], [1, 700]], loud: [[.15, .25], [.85, .85]] }); [0, 1, 2, 3].forEach((i) => by(SPIN + .1 + i * .36, .5, .5, i % 2 ? .6 : -.6, i % 2 ? -.6 : .6)); bubbles(SPIN, 22, 1.5, .2);
    thud(TOP, 96, 36, .9, .6); wind(TOP, 2.2, { tone: [[0, 900], [.25, 2600], [1, 900]], loud: [[.1, .26], [.6, .08]], q: .4 }); [523, 659, 784, 1047, 1319].forEach((f, i) => thud(TOP + .1 + i * .12, f, f * .998, .9, .06)); bubbles(TOP, 20, 1.8, .2); by(6.2, 1.8, .5, .3, 0); say(8, 7.7, .6, 1);
  },
});
