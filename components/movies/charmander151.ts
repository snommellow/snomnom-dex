// Charmander, 151 168. They say its life is in the flame on its tail. The wind comes down the canyon, and blows the flame smaller, and smaller, until there is only an ember, and the whole canyon is dark.
// It holds on. Then the flame is back, higher than ever, and the light goes up the canyon from one flat rock to the next, as they are painted.
// The squares of dust and the torn flames are the card's own.
import { bump, ease, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, quicker, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.3, MID = [240, 475], FACE = [262, 444, 36], TIP = [206, 484], OUT = 4.15, BACK = 6.1;
const GLSL = `uniform vec4 fire; uniform float gust; /* fire: how dark, how far the light has come, how strong, and how high */
vec3 night(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); return mix(vec3(l),c,.7)*vec3(.17,.105,.135); }
float near(vec2 p, float wide){ vec2 d=p-vec2(205.,470.-fire.w*26.); return exp(-dot(d,d)/(wide*wide)); }
/* A rock is lit, or not yet; where the light is just arriving it is brightest. */
vec2 lit(float order){ float d=fire.y-order; return vec2(smoothstep(-.01,.05,d),exp(-pow(max(d,0.)/.16,2.))*step(0.,d)*step(.001,fire.y)); }`;
const LAND = landOf(CARD, 30, GLSL, `float sky=smoothstep(.56,.72,land(p).g); vec2 q=p+sky*env*(vec2(ns(p*.014+vec2(T*.35,0.)),ns(p*.014+vec2(3.,T*.3)))-.5)*10.; q=mix(p,q,smoothstep(.5,.66,land(q).g));
  vec3 c=land(q); vec2 l=lit(mask(p).b); float e=fire.z*near(p,95.+75.*fire.w);
  float day=1.-fire.x*(1.-max(l.x,0.)); vec3 o=mix(night(c),c,day); o+=c*vec3(1.02,.68,.46)*e*fire.x*(1.-l.x*.8)*1.05+vec3(.14,.035,.01)*e*fire.x; o+=(c*vec3(.3,.18,.08)+vec3(.04,.014,.0))*l.y*fire.x;
  float s=ns(vec2(p.x*.005+T*1.5,p.y*.05+p.x*.006))*ns(vec2(p.x*.011+T*2.3,p.y*.02)); return mix(o,vec3(.87,.72,.63)*(1.-.8*fire.x*(1.-l.x)),gust*smoothstep(.22,.6,s)*.42);`, "vec3(.10,.05,.05)");
const HIM: Shader = figureOf([150, 400, 180, 150], "uniform float size, wind, air, look;", `
  float f=smoothstep(218.,212.,b.x)*smoothstep(491.,481.,b.y), up=max(0.,${TIP[1]}.-b.y)/52., tail=smoothstep(246.,206.,b.x)*(1.-f*0.);
  vec2 g=b-vec2(${TIP[0]}.,${TIP[1]}.); vec2 zs=vec2(mix(min(size,1.),pow(max(size,1.),.62),step(1.,size)),size); vec2 h=g*zs; h.x+=sin(T*11.-up*3.2)*up*up*3.4*env*min(size,1.6)+sin(T*17.3-up*5.)*up*1.1*env; h.x-=wind*up*up*(16.+6.*sin(T*23.))*min(1.,size*1.4);
  p+=f*(h-g); p+=tail*vec2(-wind*8.+sin(T*2.1)*2.2*env,sin(T*1.7+1.)*2.*env-air*3.);
  float head=smoothstep(480.,452.,b.y)*(1.-tail); p.y-=(534.-b.y)*.035*air*(1.-tail); p=mix(p,turn(p,vec2(266.,474.),-look*.15-wind*.075),head*(1.-tail)); p.x-=wind*(534.-b.y)*.075*(1.-tail); p.x+=(b.x-262.)*.03*air*round_(b,vec2(262.,505.),vec2(50.,34.));`, `
  vec3 day=c.rgb; float flame=smoothstep(218.,213.,own.x)*smoothstep(489.,483.,own.y), l=step(.02,fire.y)*smoothstep(.0,.06,fire.y), e=fire.z*near(w,70.+60.*fire.w);
  vec3 dark=night(day)+day*vec3(1.05,.62,.34)*e*.95; vec3 lo=mix(day,mix(dark,day*1.12,l),fire.x); lo+=day*vec3(.3,.16,.05)*fire.w*near(w,110.); c.rgb=mix(lo,day*(1.+.25*fire.w)+vec3(.06,.02,0.)*fire.w,flame);`, GLSL);

/** How big its flame is: 1 as on the card. */
const flame = (t: number) => { const small = 1 - .5 * bump(t, 1.5, 1.85, 2.2, 2.65) - .55 * bump(t, 2.75, 3.15, 3.4, 3.8) - .84 * bump(t, 3.72, OUT + .1, BACK - .5, BACK); return Math.max(.14, small + .1 * bump(t, 4.9, 5.1, 5.15, 5.35) + .16 * bump(t, 5.45, 5.7, 5.8, 6) + 2.3 * bump(t, BACK - .02, BACK + .2, BACK + .75, BACK + 2)); };
const wind = (t: number) => .95 * bump(t, 1.25, 1.65, 2.05, 2.6) + 1.1 * bump(t, 2.65, 3.05, 3.35, 3.7) + 1.4 * bump(t, 3.6, 3.95, 4.2, 4.9);
const dark = (t: number) => .34 * bump(t, 1.5, 1.85, 2.2, 2.65) + .42 * bump(t, 2.8, 3.15, 3.35, 3.8) + ease(t, 3.75, OUT + .25) * (1 - ease(t, BACK + 1.65, BACK + 2));
const fire = (t: number) => { const s = flame(t), up = Math.max(0, s - 1) / 2.5; return [Math.min(1, dark(t)), t < BACK ? 0 : 1.15 * Math.min(1, (t - BACK) / 1.85) ** 1.15, Math.min(1, .2 + s * .8) * (.94 + .06 * Math.sin(t * 19)), up]; };
const shots = (wide: number) => (wide < 1
  ? [[.95, 262, 470, 292], [2.2, 256, 468, 262], [4.2, 250, 468, 244], [BACK, 248, 466, 236], [BACK + .5, 262, 452, 290], [BACK + 1.5, 300, 440, 338], [END - 2, 306, 446, 342]]
  : [[.95, 312, 450, 560], [2.2, 300, 454, 480], [4.2, 288, 458, 430], [BACK, 282, 458, 408], [BACK + .5, 306, 440, 500], [BACK + 1.5, 360, 420, 648], [END - 2, 364, 424, 654]]);
const quake = (t: number) => (t > BACK ? .5 * Math.exp(-(t - BACK) * 4) * ease(t, BACK, BACK + .08) : 0);

function bits(k: Kit, t: number, front: boolean) {
  k.clear(); const d = fire(t), sky = 1 - .8 * d[0] * (1 - ease(d[1], .3, 1)), w = wind(t);
  // Dust on the wind.
  for (let i = front ? 1 : 0; i < 150; i += 2) {
    const from = 1.05 + 3.1 * rnd(i + 2), g = t - from, life = 1.1 + .7 * rnd(i + 3); if (g < 0 || g > life) continue; const x = 740 - 720 * (g / life) ** 1.15, y = 300 + 340 * rnd(i) + 26 * Math.sin(g * 4 + i) + 20 * g;
    fly(k, i % 2, x, y, (1.4 + 2.6 * rnd(i + 4) ** 2) * (front ? 1.25 : .8), i + g * 5, .9 * Math.min(1, w * 2.2 + .15) * ease(g, 0, .2) * (1 - ease(g, life - .25, life)) * clear(x, y, FACE), Math.cos(g * 6 + i), [sky, sky, sky]);
  }
  // Sparks out of the flame, and pieces of it.
  const g0 = t - BACK; if (g0 < 0) return;
  for (let i = front ? 1 : 0; i < 190; i += 2) {
    const g = g0 - .55 * rnd(i + 60) ** 1.4, life = .9 + 1.3 * rnd(i + 61); if (g < 0 || g > life) continue; const a = -Math.PI / 2 + (rnd(i + 62) - .5) * 1.9, r = (150 + 360 * rnd(i + 63)) * slow(g, 2), x = TIP[0] + Math.cos(a) * r + 16 * Math.sin(g * 5 + i), y = TIP[1] - 46 + Math.sin(a) * r - 24 * g;
    const hot = 1 - ease(g / life, .25, .9); fly(k, i % 2, x, y, (1.7 + 3 * rnd(i + 64)) * ease(g, 0, .07), i + g * 6, (1 - ease(g / life, .6, 1)) * clear(x, y, FACE), Math.cos(g * 7 + i), [1.08, .55 + .32 * hot, .2 + .2 * hot]);
  }
  if (!front) for (let i = 0; i < 16; i++) { const g = g0 - .1 - .05 * i, life = .55 + .3 * rnd(i + 90); if (g < 0 || g > life) continue; const p = g / life; fly(k, 2, TIP[0] - 1 + (rnd(i + 91) - .5) * 44 * slow(g, 3), TIP[1] - 60 - (120 + 110 * rnd(i + 92)) * slow(g, 2.6), (30 - 22 * p) * (.6 + .5 * rnd(i + 93)) * ease(g, 0, .08), (rnd(i + 94) - .5) * .7, 1 - ease(p, .55, 1)); }
}

export const charmander151 = quicker(young({
  end: END, shots, quake, voice: 4, bits: 3, programs: { land: LAND, him: HIM }, land: (t, env) => ({ fire: fire(t), gust: wind(t) * env }),
  draw: (k, t, { env, over, put }) => {
    bits(k, t, false); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, fire: fire(t), size: flame(t), wind: wind(t) * env, air: env * (.35 * Math.sin(t * 2.4) * (1 - ease(t, 5, 5.3)) - .6 * bump(t, 4.3, 4.8, 5.2, 5.5) + 1.3 * bump(t, 5.4, 5.95, BACK + .3, BACK + 1.1)), look: env * (-.5 * bump(t, 4.2, 4.8, 5.3, 5.6) + .8 * bump(t, 5.6, BACK, BACK + .9, BACK + 1.7)) });
    bits(k, t, true); put();
  },
  score: ({ wind: blow, thud, say }) => {
    for (const [at, long, how] of [[1.2, 1.3, .75], [2.6, 1.1, .9], [3.55, 1.5, 1.2]]) { blow(at, long, { tone: [[0, 380], [.4, 1200], [1, 420]], loud: [[.4, .36 * how], [.7, .2 * how]], q: 1.1, pan: [.6, -.5] }); blow(at, long, { deep: true, kind: "lowpass", tone: [[0, 120], [.5, 360], [1, 140]], loud: [[.45, .7 * how]] }); }
    const fizz = (at: number, n: number, how: number) => { for (let i = 0; i < n; i++) blow(at + i * .11 + .07 * rnd(i + at), .05 + .05 * rnd(i), { tone: [[0, 1500 + 1500 * rnd(i + 2)], [1, 700]], loud: [[.1, how * (.4 + .6 * rnd(i + 3))]], q: 1.2 }); };
    fizz(.4, 22, .1); fizz(4.3, 15, .07); blow(OUT - .1, .5, { kind: "highpass", tone: [[0, 3800], [1, 2000]], loud: [[.1, .12]] }); blow(5.3, .75, { kind: "bandpass", tone: [[0, 260], [1, 900]], loud: [[.85, .22]], q: 1 });
    thud(BACK, 120, 36, 1.1, 1); blow(BACK, 1.9, { deep: true, kind: "lowpass", tone: [[0, 260], [.1, 1500], [1, 170]], loud: [[.05, 1.3], [.4, .6]] }); blow(BACK, 1.6, { tone: [[0, 700], [.2, 1900], [1, 500]], loud: [[.08, .4], [.5, .16]], q: .5 }); fizz(BACK + .1, 26, .16); say(4, BACK + .35, .62, 1);
    for (let i = 0; i < 5; i++) blow(BACK + .15 + i * .2, .06, { tone: [[0, 1900], [1, 500]], loud: [[.1, .3 - .04 * i]], q: 1, pan: [.6 - i * .25, .6 - i * .25] });
  },
}), 4.3, 5.5, 0.45);
