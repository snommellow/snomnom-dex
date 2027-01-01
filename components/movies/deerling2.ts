// Deerling, Temporal Forces 165. Three seasons stand side by side in this forest, and Deerling, in its autumn coat, is just jumping out of its own. So it takes autumn along: wherever its feet come down, winter and then spring turn yellow and red. At the far end it turns round, and when the whole forest is autumn it jumps as high as it can for joy. Where it lands the seasons flow back to where they belong.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.3, MID = [262, 480], BACK = 7.28, HITS = [[1.5, 262], [2.42, 372], [3.3, 484], [4.2, 590], [5.12, 440], [5.95, 300], [BACK, 262]];
const LAND = landOf(CARD, 30, "uniform vec4 front; uniform vec2 dip; float tri(float x){ return abs(fract(x)-.5)*2.; } float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  float in_=smoothstep(30.,90.,p.x)*smoothstep(704.,640.,p.x); vec2 q=p; float top_=smoothstep(200.,40.,p.y), low=smoothstep(600.,720.,p.y)*smoothstep(872.,830.,p.y); q.x+=in_*(top_*6.*sin(T*1.5+p.x*.02)+low*4.*sin(T*1.3+p.x*.015+p.y*.01))*env; q.y-=dip.y*14.*round_(p,vec2(dip.x,600.),vec2(95.,70.));
  vec3 c=land(q); /* The same paint in the colours of autumn: what was blue is yellow, dark blue a deep red, pink turns orange. */
  float hi=max(c.r,c.b), lo=min(c.r,c.b); vec3 a=vec3(min(1.,hi*1.03),c.g*.84,lo*.32); a.g*=mix(1.,.90,smoothstep(.15,.5,c.r-c.g)); float pink_=smoothstep(.10,.34,c.r-c.g)*smoothstep(.10,.30,c.b-c.g); a=mix(a,vec3(c.r,mix(c.g,.50,.40),c.b*.16),pink_); a=mix(a,c,smoothstep(.93,.99,min(c.r,min(c.g,c.b))));
  /* Its edge is jagged like the leaves in the painting. */
  float jag=20.*tri(p.y/43.)+11.*tri(p.y/19.+.3)+30.*(ns(vec2(p.y*.012,T*.4))-.5); float on=smoothstep(3.,-3.,p.x+jag-front.x)*smoothstep(214.,236.,p.x+.5*jag); vec2 d=p-vec2(262.,590.); float ang=atan(d.y,d.x), far=length(d)+(18.*tri(ang*9.)+9.*tri(ang*21.))*clamp(front.y/380.,0.,1.); on*=smoothstep(-3.,3.,far-front.y); float rim=smoothstep(9.,2.,abs(far-front.y))*smoothstep(70.,130.,front.y)*smoothstep(214.,236.,p.x);
  c=mix(c,a,on*front.z); return mix(c,vec3(1.,.98,.90),rim*.75*front.z);`, "vec3(.30,.34,.38)");
const HIM: Shader = figureOf([157.3, 359.2, 199.2, 215.4], "uniform float gather, nod, tail, ears, stretch;", `
  float hind=smoothstep(238.,198.,b.x)*smoothstep(486.,506.,b.y), fore=smoothstep(286.,312.,b.x)*smoothstep(500.,524.,b.y); p=turn(p,vec2(228.,503.),-hind*gather*1.05); p=turn(p,vec2(296.,508.),fore*gather*.95);
  float head=smoothstep(262.,282.,b.x+max(0.,b.y-440.)*.4)*smoothstep(478.,448.,b.y); float ear=smoothstep(292.,262.,b.x)*smoothstep(412.,400.,b.y); p=turn(p,vec2(290.,395.),ear*ears); p=turn(p,vec2(290.,470.),head*nod); float tl=smoothstep(222.,205.,b.x)*smoothstep(486.,472.,b.y); p=turn(p,vec2(218.,470.),tl*tail); p.x+=(b.x-262.)*stretch; p.y-=(b.y-490.)*stretch*.9;`, "");

const way = path([[0, 262, 480], [1.02, 262, 480], [1.5, 262, 508], [1.62, 264, 506], [1.98, 318, 424], [2.42, 372, 508], [2.5, 376, 506], [2.88, 430, 420], [3.3, 484, 508], [3.38, 488, 506], [3.78, 540, 424], [4.2, 590, 508], [4.34, 588, 508], [4.72, 520, 416], [5.12, 440, 508], [5.2, 434, 506], [5.55, 370, 420], [5.95, 300, 510], [6.12, 290, 512], [6.5, 270, 356], [6.78, 262, 336], [BACK, 262, 510], [BACK + .1, 262, 512], [7.72, 262, 464], [8.15, 262, 484], [8.6, 262, 480], [END, 262, 480]]);
/** 1 is right, as it is painted. It turns in the middle of a leap. */
const faces = (t: number) => 1 - 2 * ease(t, 4.24, 4.5) + 2 * ease(t, 6.25, 6.55);
const gather = (t: number) => HITS.reduce((s, [a]) => s + bump(t, a - .2, a - .02, a + .05, a + .26), 0);
const shots = (wide: number) => (wide < 1
  ? [[.95, 290, 440, 384], [1.6, 292, 440, 384], [3.3, 450, 440, 384], [4.3, 512, 440, 384], [5.9, 330, 430, 384], [6.7, 300, 400, 384], [BACK + .1, 300, 440, 384], [END - 2, 366, 446, 384]]
  : [[.95, 352, 462, 640], [1.6, 354, 460, 644], [4.2, 372, 452, 654], [5.9, 362, 448, 654], [6.65, 360, 400, 654], [BACK + .15, 360, 452, 654], [END - 2, 366, 446, 654]]);
function leaves(k: Kit, t: number, front: boolean) {
  k.clear(); const [hx, hy] = way(t), face = [hx + 62 * Math.sign(faces(t)), hy - 60, 48];
  HITS.forEach(([a, x0], j) => { const last = j === HITS.length - 1, n = last ? 60 : 26; for (let i = front ? 1 : 0; i < n; i += 2) { const s = i + j * 100, h = t - a, life = .9 + (last ? 1.1 : .7) * rnd(s); if (h < 0 || h > life) continue; const w = -Math.PI * (.08 + .84 * rnd(s + 1)), v = (190 + 330 * rnd(s + 2)) * (last ? 1.35 : 1), d = (1 - Math.exp(-h * 2)) / 2, x = x0 + (rnd(s + 5) - .5) * (last ? 250 : 80) + Math.cos(w) * v * d * 1.25 + 14 * Math.sin(h * 5 + i), y = 592 + 12 * rnd(s + 6) + Math.sin(w) * v * d + 150 * h * h, kind = !last ? (i % 5 === 0 ? 4 : 0) : x < 250 ? 0 : x < 530 ? (i % 4 < 2 || i % 3 ? 3 : 5) : (i % 4 < 2 ? 1 : 2); fly(k, kind, x, y, (kind === 3 ? 12 : kind === 5 ? 8 : 15) + 9 * rnd(s + 3), w + h * 3, ease(h, 0, last ? .22 : .1) * (1 - ease(h, life - .4, life)) * clear(x, y, face), kind === 3 || kind === 5 ? 1 : Math.cos(h * 4 + i)); } });
  const storm = bump(t, 3.6, 4.8, 6.9, 7.9), on = ease(t, 1.6, 2.6) * (1 - ease(t, 7.3, 8.1)); // leaves that come down wherever it is autumn now
  const edge = reach(t); for (let i = front ? 1 : 0; i < 96; i += 2) { if (rnd(i + 700) > .30 + .7 * storm) continue; const fall = 70 + 70 * rnd(i + 701), y = 20 + (((t * fall + 870 * rnd(i + 702)) % 870) + 870) % 870, x = 30 + ((674 * rnd(i + 703) + 60 * storm * t + 24 * Math.sin(t * 1.7 + i)) % 674 + 674) % 674, born = 1 - ease(x, edge - 60, edge - 10), ends = ease(y, 20, 70) * (1 - ease(y, 820, 880)) * ease(x, 32, 60) * (1 - ease(x, 670, 700)); fly(k, 0, x, y, (10 + 13 * rnd(i + 704)) * (front ? 1.2 : .85), 1.1 * Math.sin(t * 1.7 + i) + i, on * born * ends * clear(x, y, face), Math.cos(t * 2.1 + i), [1.15, i % 3 === 0 ? 3.6 : 1.4, .7]); }
}
const reach = (t: number) => path([[0, 236], [1.5, 236], [2.1, 300], [2.42, 352], [2.75, 430], [3.3, 490], [3.65, 560], [4.2, 610], [4.75, 760], [END, 760]])(t)[0];

export const deerling2 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - BACK; return g > 0 && g < .8 ? .28 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 585, bits: 6, programs: { land: LAND, him: HIM },
  land: (t, env) => { const hit = HITS.filter(([a]) => t > a - .05).pop() ?? HITS[0], g = t - hit[0]; return { front: [reach(t), t > BACK ? 20 + 860 * ease(t, BACK, BACK + 1.15) : -60, env * ease(t, 1.35, 1.6) * (1 - ease(t, 8.45, 8.6)), 0], dip: [hit[1], env * (g < 0 ? 0 : Math.exp(-g * 6) * Math.cos(g * 13) * ease(g, 0, .07) * (1 - ease(g, .5, .8)))] }; },
  draw: (k, t, { env, over, put }) => {
    leaves(k, t, false); put(); const [x, y] = way(t), [x1, y1] = way(t - .05), f = faces(t), c = gather(t), air = bump(t, 6.1, 6.4, 6.8, 7.2), lean = Math.max(-.3, Math.min(.3, (y - y1) * .018)) * Math.sign(f) * ease(t, 1.1, 1.5) * (1 - ease(t, 7.9, 8.4)), still = 3.5 * Math.sin(t * 2) * ease(t, 1, 1.3) * (1 - ease(t, 1.3, 1.5)) + 3 * Math.sin(t * 2) * ease(t, 8, 8.5);
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [mix(MID[0], x, env), mix(MID[1], y, env) + still * env, 1, lean * env], squash: [Math.max(.15, Math.abs(f)), 1], face: f < 0 ? -1 : 1, T: t, env, open: 0, alpha: 1, gather: env * (c - .14 * air), nod: env * (.10 * c - .12 * air + .03 * Math.sin(t * 2.2)), tail: env * (.25 * Math.sin(t * 9) * bump(t, 1.2, 1.6, 7.2, 8.6) + .35 * air), ears: env * (-.18 * c + .002 * (y - y1) * 9 + .05 * Math.sin(t * 2.6)), stretch: env * (-.05 * c + .03 * air) });
    leaves(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const rustle = (a: number, long: number, how: number, pan = 0) => wind(a, long, { kind: "highpass", tone: [[0, 3200], [.3, 4800], [1, 3200]], loud: [[.1, how], [.5, how * .4]], pan: [pan, pan] }), bell = (a: number, f: number, how: number) => { thud(a, f, f * .998, .7, how); thud(a, f * 2.01, f * 2, .35, how * .3); };
    say(585, 1.1, .5, 1); HITS.forEach(([a, x], i) => { const pan = (x - 366) / 420, last = i === 6; thud(a, 170, 75, .13, last ? .55 : .3); rustle(a, last ? 1.4 : .6, last ? .26 : .16, pan); if (!last) wind(a + .08, .55, { tone: [[0, 500], [.5, 1000], [1, 500]], loud: [[.45, .13]], q: .8, pan: [pan, pan] }); [0, 1].forEach((j) => bell(a + .04 + j * .1, [523, 587, 659, 784, 880, 988, 1047][i] * (j ? 1.5 : 1), .05)); });
    wind(3.6, 3.7, { kind: "bandpass", tone: [[0, 1800], [.6, 2600], [1, 1400]], loud: [[.4, .10], [.75, .14]], q: .5 }); say(585, 6.15, .6, 1.1); wind(6.1, 1.1, { tone: [[0, 500], [.45, 1700], [1, 500]], loud: [[.4, .28]], q: .7 }); wind(BACK, 1.6, { kind: "lowpass", tone: [[0, 1800], [1, 300]], loud: [[.1, .34]] }); [1319, 1175, 1047, 880, 784].forEach((f, i) => bell(BACK + .2 + i * .16, f, .05)); say(585, 8.35, .4, 1.03);
  },
});
