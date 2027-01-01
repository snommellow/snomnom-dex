// Tinkatink, Paldea Evolved 216. Its hammer is as small as it is, and it is tired; but it has found out something. When the cave is dark and it knocks on the ground, the stones answer. One knock: those beside it. Another: the big crystal at its back. And then it takes all its strength, and the whole cave answers, every stone in its own colour, and the loose ones jump.
// Which stones shine is read from the painting; those that jump are cut out of it.
import { bump, ease, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.1, MID = [335, 420], FACE = [350, 400, 72], AT = [262, 482];
/** The knocks: when, and how far the light gets. The last one reaches everything. */
const KNOCKS = [[2, 110], [2.85, 180], [3.7, 270], [4.5, 400]], LAST = 5.95;
const GLSL = `uniform vec4 reach[5]; uniform vec2 night; /* each knock: how far its light has come, how far it goes, how bright it still is, how new */
float h_(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
/* How much a stone at that distance shines. */
float shine(float far){ float s=0.; for(int i=0;i<5;i++){ vec4 v=reach[i]; s=max(s,v.z*smoothstep(-4.,48.,v.x-far)*smoothstep(v.y+2.,v.y-2.,far)*(1.+.9*exp(-max(0.,v.x-far)/90.))); } return s; }`;
const LAND = landOf(CARD, 30, GLSL, `
  vec4 m=texture(M,(p-30.)/vec2(674.,842.)); float far=m.b*900., s=shine(far)*m.g, day=1.-night.x; vec3 c=land(p); float l=dot(c,vec3(.3,.55,.15));
  /* Dark as the far end of the painted cave is dark: violet, not black. */
  vec3 dark=mix(vec3(l),c,.75)*vec3(.20,.15,.36)+vec3(.015,.0,.04); vec3 o=mix(dark,c,day);
  /* Stones shine in their own colour; round about they light the ground a little, in grains, as the card is painted. */
  o=mix(o,c*1.03,min(1.,s*night.x*1.15)); o+=c*c*(.20*s*(1.-night.x)+.34*max(0.,s-1.));
  float d=length(p-vec2(${AT[0]}.,${AT[1]}.)), grain=.55+.9*h_(floor(p*1.1)); for(int i=0;i<5;i++){ vec4 v=reach[i]; float w=exp(-pow((d-v.x)/30.,2.))*v.w*smoothstep(v.y+60.,v.y-20.,d); o+=c*(.42*w*grain)*mix(1.,night.x,.4); float warm=exp(-d*d/(v.y*v.y*.5+1.))*v.z; o+=c*vec3(.24,.17,.22)*warm*night.x*grain; }
  return o;`, "vec3(.13,.05,.12)", false);
const HIM: Shader = figureOf([205, 280, 250, 285], `uniform float hammer, hop, nod, bun; ${GLSL}`, `
  float head=smoothstep(462.,415.,b.y), hm=smoothstep(338.,312.,b.x+max(0.,420.-b.y)*.55)*smoothstep(362.,384.,b.y)*smoothstep(486.,470.,b.y); p=turn(p,vec2(342.,466.),hm*hammer); p.y-=hm*max(hammer,0.)*70.; p.x-=hm*max(hammer,0.)*95.;
  float bu=round_(b,vec2(302.,322.),vec2(40.,40.)); p=turn(p,vec2(312.,352.),bu*(.10*sin(T*3.1)*env+bun)); p=turn(p,vec2(350.,470.),head*(1.-hm)*(nod+.015*sin(T*1.7)*env)); p.y-=(532.-b.y)*(.012*sin(T*2.1)*env+hop);`, `
  float lit=0.; for(int i=0;i<5;i++) lit=max(lit,reach[i].z*(.25+.75*smoothstep(80.,420.,reach[i].y))); vec3 day=c.rgb; float l=dot(day,vec3(.3,.55,.15)); vec3 dark=mix(vec3(l),day,.8)*vec3(.40,.32,.56); c.rgb=mix(day,mix(dark,day*1.02,min(1.,lit*.85)),night.x);`);

const all = () => [...KNOCKS, [LAST, 900]];
/** What the shader wants to know of each knock. */
const reach = (t: number, env: number) => all().flatMap(([at, far], i) => { const g = t - at, big = i === 4; return g < 0 ? [0, 1, 0, 0] : [(big ? 620 : 420) * slow(g, big ? .55 : 1.1) + 10, far, env * ease(g, 0, .05) * (big ? 1 - ease(g, 1.2, 2.2) : 1 - .55 * ease(g, .3, 1.1)) * (big ? 1 : 1 - ease(t, LAST + .2, LAST + .7)), env * ease(g, 0, .04) * (1 - ease(g, big ? .9 : .4, big ? 1.5 : .8))]; });
const night = (t: number) => ease(t, .95, 1.65) * (1 - ease(t, LAST + .55, LAST + 1.75));
const hammer = (t: number) => all().reduce((s, [at], i) => { const h = .15 + .015 * i; return s + h * bump(t, at - .34 - .05 * i, at - .13, at - .09, at) - (.17 + .02 * i) * bump(t, at - .03, at + .01, at + .07, at + .28); }, 0);
const hop = (t: number) => all().reduce((s, [at], i) => s + (.03 + .012 * i) * bump(t, at - .36, at - .14, at - .1, at) - (.045 + .018 * i) * bump(t, at - .02, at + .04, at + .08, at + .3), 0) - .05 * bump(t, 7.4, 7.9, 8.1, 8.6) + .05 * bump(t, 6.9, 7.2, 7.3, 7.6);
const shots = (wide: number) => (wide < 1
  ? [[.95, 340, 430, 360], [2, 330, 440, 350], [3.7, 350, 440, 366], [5.5, 340, 440, 350], [LAST + .5, 366, 450, 384], [8, 360, 446, 380], [END - 2, 366, 446, 384]]
  : [[.95, 350, 420, 600], [2, 330, 430, 550], [3.7, 360, 430, 610], [5.5, 344, 426, 560], [LAST + .5, 367, 440, 654], [8, 366, 430, 640], [END - 2, 366, 430, 654]]);
const quake = (t: number) => all().reduce((s, [at], i) => { const g = t - at, how = i === 4 ? .8 : .12 + .04 * i; return s + (g > 0 && g < 1 ? how * Math.exp(-g * 5) * ease(g, 0, .06) * (1 - ease(g, .6, 1)) : 0); }, 0);

/** The loose stones jump; the further the light has to go, the later. */
function stones(k: Kit, t: number, front: boolean) {
  k.clear(); const n = night(t), put = (at: number, i: number, x0: number, y0: number, v: number, size: number) => { const g = t - at, life = 2 * v / 900; if (g < 0 || g > life) return; const x = x0 + (rnd(i + 5) - .5) * 90 * g, y = y0 - v * g + 450 * g * g, glow = 1.05 + .25 * (1 - g / life) * n; fly(k, i % 8, x, y, size * (.5 + .5 * ease(g, 0, .07)), i + g * 4 * (rnd(i + 6) - .5), ease(g, 0, .04) * (1 - ease(g, life - .06, life)) * clear(x, y, FACE), .72 + .28 * Math.cos(g * 5 + i), [glow, glow, glow]); };
  all().forEach(([at, far], j) => { const count = j === 4 ? 92 : 5 + 4 * j; for (let i = front ? 1 : 0; i < count; i += 2) { const s = j * 131 + i * 7, big = j === 4, a = rnd(s) * 6.283, d = big ? 0 : 30 + far * .75 * Math.sqrt(rnd(s + 1)), x = big ? 50 + 640 * rnd(s + 2) : AT[0] + Math.cos(a) * d, y = big ? (front ? 560 + 300 * rnd(s + 3) : 420 + 130 * rnd(s + 3)) : AT[1] + 30 + Math.abs(Math.sin(a)) * d * .6, away = Math.hypot(x - AT[0], y - AT[1]); put(at + away / (big ? 950 : 700), s, x, y, (big ? 300 + 330 * rnd(s + 4) : 110 + 40 * j + 80 * rnd(s + 4)), (big ? 9 + 13 * rnd(s + 8) : 6 + 5 * rnd(s + 8)) * (front ? 1.2 : .85)); } });
  // And here and there a glint, the one painted on the crystal.
  if (front) for (let i = 0; i < 26; i++) { const at = LAST + .35 + 2 * rnd(i + 900), g = (t - at) / .55; if (g > 0 && g < 1) fly(k, 8, ...[[433, 409], [461, 446], [395, 290], [640, 420], [600, 490], [176, 515], [120, 476], [60, 740], [170, 745], [440, 610], [560, 590], [665, 620]][i % 12] as [number, number], (16 + 14 * rnd(i + 902)) * Math.sin(g * Math.PI), .3 * g, 1); }
}

export const tinkatink2 = young({
  end: END, top: 30, shots, quake, voice: 957, bits: 9, programs: { land: LAND, him: HIM }, land: (t, env) => ({ "reach[0]": reach(t, env), night: [night(t) * env, 0] }),
  draw: (k, t, { env, over, put }) => {
    stones(k, t, false); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, "reach[0]": reach(t, env), night: [night(t) * env, 0], hammer: hammer(t) * env, hop: hop(t) * env, nod: env * (all().reduce((s, [at], i) => s + (.04 + .01 * i) * bump(t, at - .34, at - .12, at - .08, at) - (.05 + .012 * i) * bump(t, at - .02, at + .04, at + .1, at + .35), 0) + .07 * bump(t, LAST + .5, LAST + .9, LAST + 1.3, 7.8) - .05 * bump(t, 7.6, 8, 8.2, 8.7)), bun: env * all().reduce((s, [at], i) => { const g = t - at; return s + (g > 0 ? (.25 + .06 * i) * Math.exp(-g * 4) * Math.sin(g * 17) : 0); }, 0) });
    stones(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const bell = (at: number, high: number, how: number) => { thud(at, high, high * .995, .5, how); thud(at, high * 2.76, high * 2.75, .25, how * .35); };
    wind(.9, 1.1, { kind: "lowpass", tone: [[0, 700], [1, 220]], loud: [[.5, .3]] }); const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319];
    all().forEach(([at], i) => { thud(at, 190, 80, .14, .45 + .1 * i); thud(at, 900, 860, .08, .1); if (i < 4) for (let j = 0; j < 2 + i; j++) bell(at + .1 + .09 * j, scale[(i + j * 2) % 8], .11); }); say(957, 5.35, .4, .96); say(957, LAST, .5, 1.05);
    thud(LAST, 110, 42, .6, .8); wind(LAST, 1.6, { deep: true, kind: "lowpass", tone: [[0, 300], [.2, 900], [1, 200]], loud: [[.1, .7], [.5, .35]] }); for (let i = 0; i < 26; i++) bell(LAST + .1 + 1.7 * rnd(i) ** 1.3, scale[Math.floor(8 * rnd(i + 7))], .075); say(957, 7.5, .6, .88);
  },
});
