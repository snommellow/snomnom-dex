// Bulbasaur, 151 166. It sleeps, and the whole jungle breathes with it: when it draws in the air all leaves lean towards it, and when it lets go they lean away.
// With its breath the light goes too. The third time it breathes in so deep that the garden gets dark, and only the bulb on its back is full of sun; then it breathes out, and the day runs over the jungle again, leaf by leaf.
// The leaves that fly are three of those on the card.
import { bump, ease, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.2, FACE = [292, 290, 62], MID = [238, 300], OUT = 6.5;
/** In, full, and out again, and how deep. */
const BREATHS = [[1.1, 2, 2.2, 2.9, .95], [3.0, 3.95, 4.15, 4.9, 1.25], [4.95, 6.2, OUT, OUT + .55, 1.75]];
const breath = (t: number) => BREATHS.reduce((s, [a, b, c, d, how]) => s + how * bump(t, a, b, c, d), 0);
const GLSL = `uniform vec2 wave; uniform float dusk, lit;
float breathe(float t){ return ${BREATHS.map(([a, b, c, d, h]) => `${h.toFixed(2)}*smoothstep(${a.toFixed(2)},${b.toFixed(2)},t)*(1.-smoothstep(${c.toFixed(2)},${d.toFixed(2)},t))`).join("+")}; }
float farOf(vec2 p){ vec2 g=p-vec2(${MID[0]}.,${MID[1]}.); return length(g*vec2(1.,1.1)); }
/* Where the paint at p comes from: leaves lean to the one who breathes, each in its own time, and the wave of its breath goes through them. */
vec2 shift(vec2 p){ vec2 g=p-vec2(${MID[0]}.,${MID[1]}.); float far=farOf(p), own=ns(p*.013+3.), near=smoothstep(46.,170.,far)*smoothstep(30.,125.,p.x)*smoothstep(704.,610.,p.x)*smoothstep(30.,110.,p.y)*smoothstep(872.,790.,p.y); vec2 d=g/max(far,1.);
  vec2 q=p+d*breathe(T-far*.0009-own*.12)*near*env*(7.+14.*own); float w=exp(-pow((far-wave.x)/58.,2.))*wave.y; q-=d*w*(16.+22.*own);
  float t=T*.5; return q+env*near*(vec2(fb(p*.0085+vec2(t,0.)),fb(p*.0085+vec2(5.,t)))-.5)*vec2(11.,7.); }
/* How much of the day is there. */
float dayOf(vec2 p){ float far=farOf(p)+(ns(p*.02)-.5)*80.; return 1.-dusk*(1.-max(smoothstep(wave.x+50.,wave.x-40.,far)*step(${(OUT + .05).toFixed(2)},T),lit*.8*exp(-far*far/26000.))); }
vec3 night(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); return mix(vec3(l),c,.55)*vec3(.07,.18,.22)+vec3(.0,.01,.018); }`;
const LAND = landOf(CARD, 30, GLSL, `vec2 q=shift(p); vec3 c=land(q); float far=farOf(p), w=exp(-pow((far-wave.x)/58.,2.))*wave.y, d=dayOf(p);
  c=mix(night(c),c,d); c+=c*w*.42+vec3(.10,.11,.02)*w; c+=c*vec3(.75,.85,.2)*lit*dusk*.5*exp(-far*far/15000.);
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.16,p.y*.006-T*.05)); return c*(1.+env*d*(smoothstep(.45,.85,sun)*.22-.05));`, "vec3(.05,.10,.08)");
const HIM: Shader = figureOf([130, 129, 249, 231], "uniform float swell, air;", `
  float top=smoothstep(262.,224.,b.y+22.*smoothstep(228.,250.,b.x)); p.y-=(348.-b.y)*.052*air; p.x+=(b.x-245.)*.022*air;
  p=mix(p,vec2(238.,258.)+(p-vec2(238.,258.))*(1.+vec2(.15,.2)*swell+vec2(-.01,.03)*air),top); p.y+=2.6*air*round_(b,vec2(318.,292.),vec2(80.,70.));`, `
  vec3 m=texture(M,(clamp(shift(w),vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; c.a*=1.-m.g;
  float d=dayOf(w), bulb=smoothstep(.02,.14,c.g-c.b)*smoothstep(286.,276.,own.y)*(1.-smoothstep(268.,280.,own.x)*smoothstep(232.,240.,own.y)), spot=smoothstep(.45,.75,c.r)*smoothstep(.6,.8,c.g); vec3 day=c.rgb;
  c.rgb=mix(night(day),day,max(d*(1.-dusk*.0),bulb*lit*dusk)); c.rgb+=(day*vec3(.55,.5,.1)+vec3(.05,.07,.0))*bulb*lit*(.35+.9*spot); c.rgb+=day*.22*(1.-bulb)*lit*dusk;`, GLSL);

const shots = (wide: number) => (wide < 1
  ? [[.95, 262, 420, 300], [2.2, 258, 400, 268], [4.1, 254, 396, 262], [6.2, 250, 380, 272], [OUT + .1, 252, 384, 276], [7.5, 300, 440, 338], [END - 2, 306, 446, 342]]
  : [[.95, 300, 300, 560], [2.2, 285, 285, 490], [4.1, 276, 268, 470], [6.2, 268, 248, 458], [OUT + .1, 270, 250, 466], [7.5, 360, 330, 652], [END - 2, 364, 336, 654]]);
const quake = (t: number) => (t > OUT ? .35 * Math.exp(-(t - OUT) * 4) * ease(t, OUT, OUT + .1) : 0);

/** So many leaves that hang in the air round it, and come nearer and go with its breath. */
function leaves(k: Kit, t: number, front: boolean, env: number, day: number) {
  k.clear();
  const c = breath(t - .1), light = [1 - .78 * day, 1 - .5 * day, 1 - .3 * day];
  for (let i = front ? 1 : 0; i < 46; i += 2) {
    const a = rnd(i) * Math.PI * 2 + t * .1 * (rnd(i + 9) - .5), r = (150 + 330 * rnd(i + 1)) * (1 - .3 * c * (.5 + .5 * rnd(i + 4))), x = MID[0] + Math.cos(a) * r + 9 * Math.sin(t * .9 + i), y = MID[1] + Math.sin(a) * r * .85 + 8 * Math.sin(t * 1.2 + i * 2);
    fly(k, i % 3, x, y, (6 + 7 * rnd(i + 2)) * (front ? 1.25 : .9), i + t * .5 * (rnd(i + 3) - .5), .96 * env * (1 - ease(t, OUT, OUT + .3)) * clear(x, y, FACE), Math.cos(t * (.8 + rnd(i + 5)) + i), light);
  }
  // It breathes out, and off they all go.
  for (const [at, many, how, seed] of [[2.2, 44, .5, 300], [4.15, 90, .72, 600], [OUT, 220, 1, 0]]) for (let n = front ? 1 : 0; n < many; n += 2) {
    const i = n + seed, g = t - at - .28 * rnd(i + 20) ** 1.5, life = (1.1 + 1.1 * rnd(i + 21)) * (.5 + .5 * how); if (g < 0 || g > life) continue;
    const a = rnd(i + 22) * Math.PI * 2, r = 74 + (380 + 620 * rnd(i + 23)) * how * slow(g, 2.1), x = MID[0] + 10 + Math.cos(a + .3 * g) * r, y = MID[1] - 20 + Math.sin(a + .3 * g) * r * .82 + 26 * g * g, p = g / life, l = at === OUT ? [1, 1, 1] : light;
    fly(k, i % 3, x, y, (8 + 11 * rnd(i + 24)) * (front ? 1.3 : .9) * ease(g, 0, .14), a + g * 2.4 * (rnd(i + 25) - .5), (1 - ease(p, .68, 1)) * clear(x, y, FACE), Math.cos(g * (4 + 4 * rnd(i + 26)) + i), l);
  }
}

export const bulbasaur151 = young({
  end: END, shots, quake, voice: 1, top: 100, bits: 3, programs: { land: LAND, him: HIM },
  land: (t, env) => ({ ...sky(t), env }),
  draw: (k, t, { env, over, put }) => {
    const { dusk, lit, wave } = sky(t), a = breath(t); leaves(k, t, false, env, dusk); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, dusk, lit, wave, air: a * env, swell: env * (.28 * bump(t, 1.1, 2, 2.2, 2.7) + .55 * bump(t, 3, 3.95, 4.15, 4.6) + 1.05 * bump(t, 5, 6.3, OUT, OUT + .32) - .2 * bump(t, OUT + .2, OUT + .42, OUT + .5, OUT + 1)) });
    leaves(k, t, true, env, dusk); put();
  },
  score: ({ wind, thud, say }) => {
    for (const [a, b, c, d, how] of BREATHS) { wind(a, b - a, { kind: "bandpass", tone: [[0, 260], [1, 720]], loud: [[.5, .1 * how], [.9, .14 * how]], q: .9 }); wind(c, (d - c) * 1.5, { kind: "lowpass", tone: [[0, 900], [1, 260]], loud: [[.15, .26 * how], [.6, .1 * how]] }); }
    const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 9; i++) wind(at + rnd(i + at) * long, .12 + .12 * rnd(i + 3), { tone: [[0, 2400 + 1700 * rnd(i + 1)], [1, 1400]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
    rustle(1.3, 1.2, .12); rustle(2.2, .8, .16); rustle(3.2, 1.1, .14); rustle(4.15, .8, .22); rustle(5.1, 1.1, .14);
    wind(5, 1.5, { deep: true, kind: "lowpass", tone: [[0, 110], [1, 420]], loud: [[.9, .8]] }); thud(OUT, 92, 34, 1.3, .6);
    wind(OUT, 2.1, { tone: [[0, 600], [.2, 1700], [1, 600]], loud: [[.14, .42], [.5, .2], [.9, .05]], q: .4, pan: [-.3, .5] }); rustle(OUT + .05, 1.5, .3); say(1, 7.6, .5, .92);
  },
});

/** The day goes, the bulb keeps some of it, and it comes back from there. */
function sky(t: number) {
  const g = Math.max(0, t - OUT - .04);
  return { dusk: .22 * bump(t, 1.2, 2, 2.2, 2.7) + .5 * bump(t, 3.1, 3.95, 4.15, 4.7) + ease(t, 4.75, 5.95) * (1 - ease(t, OUT + 1.35, OUT + 1.65)), lit: .3 * bump(t, 1.2, 2, 2.2, 2.7) + .55 * bump(t, 3.1, 3.95, 4.15, 4.7) + bump(t, 4.9, 6.2, OUT + .1, OUT + .75), wave: [g > 0 ? 30 + 900 * (1 - (1 - Math.min(1, g / 1.35)) ** 1.8) : 0, g > 0 ? ease(g, 0, .1) * (1 - ease(g, .75, 1.35)) : 0] };
}
