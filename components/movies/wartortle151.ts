// Wartortle, 151 171. It swims a wide round about us: out of the picture on the left, far away through the rays of the sun, small and blue, and then from the right, close by and big, up into the light and back to its place.
// What it leaves behind in the water are the white strokes of the card.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.9, MID = [374, 462], AWAY = 3.55, PAST = 5.65, BACK = 6.9;
const GLSL = `uniform vec4 swim; uniform float sun; /* swim: where it is, how large, and how hard it goes */
float rays(vec2 p){ float a=(p.x-345.)/(p.y+190.); return smoothstep(.42,.8,ns(vec2(a*13.+T*.22,T*.16)))*smoothstep(.95,.1,abs(a)*1.5)*smoothstep(760.,220.,p.y); }`;
const LAND = landOf(CARD, 30, GLSL, `float up=smoothstep(340.,150.,p.y), low=smoothstep(480.,620.,p.y)*smoothstep(150.,260.,abs(p.x-400.));
  vec2 q=p+env*up*(vec2(ns(vec2(p.x*.012+T*.45,p.y*.03)),ns(vec2(p.x*.016+4.,p.y*.03+T*.6)))-.5)*vec2(34.,17.)+env*low*vec2(sin(T*1.3+p.y*.011+p.x*.008)*smoothstep(860.,560.,p.y)*9.,0.)+env*(1.-up)*(1.-low)*(vec2(ns(p*.011+vec2(T*.3,0.)),ns(p*.011+vec2(6.,T*.3)))-.5)*12.;
  vec2 d=(p-swim.xy)/max(swim.z,.2); float near=exp(-dot(d,d)/42000.)*swim.w; q+=vec2(ns(p*.03+vec2(T*2.,0.))-.5,ns(p*.03+vec2(3.,T*2.))-.5)*near*26.;
  vec3 c=land(q); float r=rays(p); return c*(1.+r*.22*env)+vec3(.50,.66,.62)*r*(.10*env+.34*sun)+c*vec3(.3,.34,.28)*sun*smoothstep(560.,160.,p.y)*.6;`, "vec3(.0,.12,.22)");
const HIM: Shader = figureOf([194, 318, 360, 288], "uniform float deep, hard, sun, beat;", `
  float tail=smoothstep(440.,500.,b.x), head=smoothstep(470.,430.,b.y+(b.x-300.)*.1)*smoothstep(385.,360.,b.x), arm=smoothstep(262.,236.,b.x)*smoothstep(436.,456.,b.y)*smoothstep(540.,524.,b.y), foot=smoothstep(556.,584.,b.y)*smoothstep(445.,420.,b.x)*smoothstep(296.,330.,b.x), ear=smoothstep(262.,232.,b.x)*smoothstep(398.,380.,b.y);
  float sb=sin(beat), z=sin(beat-.9); p=mix(p,turn(p,vec2(448.,520.),z*(.05*env+.17*hard)),tail); p=mix(p,turn(p,vec2(258.,452.),sb*(.05*env+.24*hard)),arm); p.x+=foot*z*(2.*env+9.*hard); p.y+=foot*sb*(1.*env+5.*hard);
  p=mix(p,turn(p,vec2(330.,440.),-z*.03*hard+sin(T*1.5)*.012*env),head); p=mix(p,turn(p,vec2(266.,372.),hard*.22+sb*.05*env),ear); p.y+=sin(beat-b.x*.012)*(1.4*env+5.*hard); p.y-=(600.-b.y)*.01*sin(T*1.8)*env;`, `
  float r=rays(w); vec3 day=c.rgb; c.rgb=day*(1.+.3*r*env+.3*sun*smoothstep(560.,360.,w.y))+vec3(.5,.66,.62)*r*.14*(env+sun); vec3 sea=vec3(.0,.52,.80)+vec3(.1,.16,.1)*smoothstep(460.,220.,w.y); c.rgb=mix(c.rgb,sea*(.62+.62*dot(day,vec3(.3,.55,.15))),deep);`, GLSL.replace("uniform vec4 swim; uniform float sun;", ""));

/** When, where, how large, how it leans, and how far off in the blue. */
const OUT = path([[1.2, 374, 462, 1, 0, 0], [2.1, 398, 472, .99, .05, 0], [2.9, 250, 440, 1.1, -.05, 0], [3.3, 60, 410, 1.2, -.07, 0], [AWAY, -140, 396, 1.28, -.06, 0]]);
const FAR = path([[AWAY, 730, 372, .36, .1, .5], [4.1, 560, 322, .34, .05, .56], [4.75, 350, 290, .34, -.02, .6], [5.25, 170, 318, .37, -.12, .56], [PAST, -25, 380, .42, -.14, .5]]);
const HOME = path([[PAST, 975, 640, 1.5, .16, .22], [6.3, 715, 566, 1.42, .13, .04], [BACK, 490, 478, 1.28, .07, 0], [7.35, 374, 434, 1.1, -.03, 0], [7.9, 366, 452, 1.01, -.015, 0], [8.5, 374, 462, 1, 0, 0]]);
const where = (t: number) => (t < AWAY ? OUT(t) : t < PAST ? FAR(t) : HOME(t));
const hard = (t: number) => bump(t, 2, 2.7, 6.8, 7.9);
const beat = path([[0, 0], [2, 3.4], [2.8, 8], [AWAY, 14], [PAST, 31], [7.2, 40], [8.2, 43.4], [END, 48]]);
const sun = (t: number) => .45 * bump(t, 4, 4.8, 5, 5.7) + bump(t, 6.5, 7.3, 7.6, 8.5);
const shots = (wide: number) => (wide < 1
  ? [[.95, 364, 436, 326], [2.2, 362, 440, 306], [3.1, 300, 424, 312], [4.1, 430, 400, 320], [5.2, 290, 400, 320], [5.9, 420, 430, 326], [7.3, 366, 424, 322], [END - 2, 366, 446, 342]]
  : [[.95, 374, 420, 590], [2.2, 372, 430, 530], [3.4, 340, 404, 590], [4.75, 366, 356, 600], [5.9, 396, 414, 608], [7.3, 366, 404, 626], [END - 2, 366, 416, 654]]);
const quake = () => 0;

function bits(k: Kit, t: number, front: boolean) {
  k.clear();
  // Its wake.
  for (let i = front ? 1 : 0; i < 330; i += 2) {
    const born = 2.05 + 5.6 * ((i + rnd(i)) / 330), g = t - born, life = .7 + .9 * rnd(i + 1); if (g < 0 || g > life || (born < AWAY) !== (t < AWAY) || (born < PAST) !== (t < PAST)) continue;
    const [x0, y0, size, , deep] = where(born), [x1, y1] = where(born + .05), a = Math.atan2(y1 - y0, x1 - x0), v = Math.hypot(x1 - x0, y1 - y0) * 20; if (v < 40 || (front && deep > .2)) continue;
    const off = (rnd(i + 2) - .5) * 210 * size, back = (60 + 110 * rnd(i + 3)) * size, x = x0 - Math.cos(a) * (back - v * .16 * g) - Math.sin(a) * off, y = y0 + 20 * size - Math.sin(a) * back + Math.cos(a) * off - 14 * g, here = where(t);
    fly(k, (i >> 1) % 6, x, y, (18 + 34 * rnd(i + 4)) * size * (.7 + .5 * g / life) * ease(g, 0, .1), a + (Math.cos(a) < 0 ? Math.PI : 0) + (rnd(i + 5) - .5) * .5, Math.min(1, v / 260) * (1 - .45 * deep) * (1 - ease(g / life, .4, 1)) * clear(x, y, [here[0] - 90 * here[2], here[1] - 85 * here[2], 80 * here[2]]), 1);
  }
  // Light on the water, over it and up in the rays.
  for (let i = front ? 1 : 0; i < 44; i += 2) { const life = 2.4 + 2 * rnd(i + 50), g = (t + life * rnd(i + 51)) % life, x = 60 + 620 * rnd(i + 52) + 16 * g, y = mix(150, 560, rnd(i + 53) ** 1.4) + 8 * Math.sin(t + i), h = where(t); fly(k, i % 6, x, y, 10 + 20 * rnd(i + 54), (rnd(i + 55) - .5) * .4, .8 * ease(t, 1, 1.8) * (1 - ease(t, 7.8, 8.5)) * Math.sin(g / life * Math.PI) ** 2 * clear(x, y, [h[0] - 90 * h[2], h[1] - 85 * h[2], 84 * h[2]]), 1); }
}

export const wartortle151 = young({
  end: END, shots, quake, voice: 8, bits: 6, programs: { land: LAND, him: HIM }, land: (t, env) => { const [x, y, s] = where(t); return { swim: [x, y, s, hard(t) * env], sun: sun(t) }; },
  draw: (k, t, { env, over, put }) => {
    const [x, y, s, turn, deep] = where(t); bits(k, t, false); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [x, y + 3 * Math.sin(t * 1.6) * env, s, turn], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, deep, hard: hard(t), sun: sun(t), beat: beat(t)[0] });
    bits(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    wind(.1, 10, { deep: true, kind: "lowpass", tone: [[0, 150], [.5, 230], [1, 150]], loud: [[.1, .5], [.8, .45]] });
    const by = (at: number, long: number, how: number, from: number, to: number) => { wind(at, long, { kind: "lowpass", tone: [[0, 260], [.5, 900], [1, 220]], loud: [[.5, .6 * how], [.75, .25 * how]], pan: [from, to] }); wind(at, long, { tone: [[0, 400], [.5, 1100], [1, 380]], loud: [[.5, .16 * how]], q: .9, pan: [from, to] }); };
    const bubbles = (at: number, n: number, long: number, how: number) => { for (let i = 0; i < n; i++) { const f = 380 + 620 * rnd(i + at); wind(at + long * rnd(i + at + 1), .09 + .05 * rnd(i), { tone: [[0, f], [1, f * 1.9]], loud: [[.3, how * (.5 + .5 * rnd(i + 2))]], q: 9, pan: [1.2 * rnd(i + 3) - .6, 0] }); } };
    bubbles(.5, 7, 1.4, .18); say(8, 1.5, .5, .96); by(2.1, 1.6, 1.1, 0, -.9); bubbles(2.4, 12, 1.2, .24); by(3.7, 2.1, .45, .7, -.7); bubbles(4, 9, 1.8, .1); by(5.9, 1.9, 1.7, .9, 0); thud(6.75, 80, 34, 1.2, .4); bubbles(6.2, 22, 1.7, .28); wind(6.7, 1.9, { tone: [[0, 700], [.4, 2200], [1, 900]], loud: [[.4, .16], [.8, .06]], q: .4 }); say(8, 7.3, .6, 1);
  },
});
