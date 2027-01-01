// Sprigatito, Paldea Evolved 196. Its attack is called Gather Sunlight, and that is what it does, asleep. The garden lies in the shade, and one ray of the sun goes about in it: where it comes, the flowers open and let go of a few petals. Last of all it finds Sprigatito. An ear twitches; it drinks the light until it glows, and breathes it out over the whole garden.
// The petals are the card's own, and so are the rays: they fall as they are painted in the upper left corner.
import { bump, ease, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11, MID = [450, 380], FACE = [500, 420, 120], OUT = 6.75;
/* Where the ray goes, and when it is there; the last is Sprigatito. */
const STOPS = [[196, 690, 1.95], [205, 440, 2.85], [235, 290, 3.6], [560, 235, 4.35], [585, 480, 5.05], [470, 380, 5.75]], KINDS = [[2, 3], [1, 0], [0, 4], [0, 1], [4, 4], [2, 0]];
const ray = path([[0, 60, 760], [1.2, 70, 760], ...STOPS.map(([x, y, t]) => [t, x, y]), [OUT, 462, 380], [END, 462, 380]]);
const GLSL = `uniform vec4 beam, sky; /* beam: where, how wide, how strong; sky: how much shade, how far the light has come, how strong it is there, and how much is in Sprigatito */
float spot(vec2 p){ vec2 d=p-beam.xy; return exp(-pow(dot(d,d)/(beam.z*beam.z),1.5))*beam.w; }
/* The way it comes down: from the upper left. */
float shaft(vec2 p){ vec2 from=vec2(-90.,-330.), g=beam.xy-from; float n=length(g); g/=n; vec2 d=p-from; float s=dot(d,g), a=dot(d,vec2(-g.y,g.x)), wide=beam.z*(.55+.45*s/n); return smoothstep(wide,wide*.45,abs(a))*smoothstep(n+beam.z*.5,n-beam.z*.6,s)*beam.w*(.72+.5*ns(vec2(a*.05+3.,T*.4))); }
float wave(vec2 p){ float far=length((p-vec2(462.,390.))*vec2(1.,1.1))+(ns(p*.02)-.5)*70.; return far-sky.y; }
/* How much sun there is at p. */
float sunAt(vec2 p){ float w=wave(p); return max(1.-sky.x,max(min(1.,spot(p)*1.2),smoothstep(50.,-50.,w)*step(.5,sky.y))); }
vec3 lit(vec3 c, float s){ float l=dot(c,vec3(.3,.55,.15)); return mix(mix(vec3(l),c,.82)*vec3(.34,.44,.56),c,s); }
/* The flowers: as far as they have opened, each on its own. */
float openAt(vec2 p){ float o=0.; ${STOPS.slice(0, 5).map(([x, y, t], i) => `{ vec2 d=p-vec2(${x}.,${y}.); o+=exp(-dot(d,d)/${i === 1 || i === 0 ? "15000." : "12000."})*(smoothstep(${(t - .25).toFixed(2)},${(t + .15).toFixed(2)},T)*1.25-.45*smoothstep(${(t + .15).toFixed(2)},${(t + .9).toFixed(2)},T)); }`).join(" ")} float w=wave(p); o+=1.2*exp(-w*w/5200.)*sky.z; return o*env; }`;
const LAND = landOf(CARD, 30, `${GLSL}
float petal(vec3 c){ return smoothstep(.0,.10,max(c.r-c.g,c.b-c.g-.03)+.01)*smoothstep(.25,.45,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))+.12); }`, `
  vec2 q=p+env*(vec2(fb(p*.009+vec2(T*.45,0.)),fb(p*.009+vec2(5.,T*.45)))-.5)*vec2(13.,8.);
  float o=openAt(p); vec2 i=floor(q/19.), best=q; float near=1e3; for(int a=-1;a<2;a++) for(int b=-1;b<2;b++){ vec2 k=i+vec2(float(a),float(b)), m=(k+.5+(vec2(h1(k),h1(k+7.3))-.5)*.7)*19.; float d=length(q-m); if(d<near){ near=d; best=m; } }
  float f=petal(land(best))*petal(land(q)); q=mix(q,best+(q-best)*(1.-.42*min(o,1.5)*smoothstep(13.,2.,near)),f);
  vec3 c=land(q); float w=wave(p), s=sunAt(p), here=min(1.,spot(p)); c=lit(c,s); c+=c*here*.30*sky.x+vec3(1.,.96,.74)*shaft(p)*(.13+.06*here); c+=c*o*f*.18;
  c+=(c*.38+vec3(.13,.12,.05))*exp(-w*w/3600.)*sky.z; vec2 g=(p-vec2(470.,395.))/vec2(210.,170.); c+=(c*.26+vec3(.06,.06,.015))*sky.w*exp(-dot(g,g));
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.13,p.y*.006-T*.05)); return c*(1.+env*s*(smoothstep(.45,.85,sun)*.18-.04));`, "vec3(.08,.10,.06)");
const HIM: Shader = figureOf([254, 223, 390, 317], "uniform float air, ear, other, tail;", `
  p.y-=smoothstep(539.,470.,b.y)*(530.-b.y)*.05*air; float body=round_(b,vec2(470.,420.),vec2(170.,130.)); p.x+=(b.x-450.)*.035*air*body;
  float e1=round_(b,vec2(478.,262.),vec2(98.,90.)), e2=round_(b,vec2(604.,414.),vec2(78.,70.)); p=turn(p,vec2(470.,318.),e1*(.03*sin(T*2.2)*env+ear)); p=turn(p,vec2(552.,400.),e2*(.04*sin(T*2.+1.)*env+other));
  float t=smoothstep(380.,320.,b.x)*smoothstep(320.,360.,b.y)*smoothstep(480.,430.,b.y); p.y-=t*9.*tail; p.x+=t*sin(T*2.4)*3.*env;`, `
  float s=sunAt(w), g=sky.w, rim=smoothstep(.45,.8,c.g)*smoothstep(.0,.25,c.g-c.b); vec3 day=c.rgb; c.rgb=lit(day,s); c.rgb+=vec3(1.,.96,.74)*shaft(w)*.05+day*min(1.,spot(w))*.04*sky.x; c.rgb+=(vec3(1.,1.,.90)-min(c.rgb,vec3(1.,1.,.90)))*g*(.10+.34*rim)*vec3(.8,1.,.5);`, GLSL);

const air = (t: number) => .5 * Math.sin(t * 1.8) * (1 - ease(t, 5.4, 5.8)) + 1.5 * bump(t, 5.75, 6.55, OUT - .02, OUT + .4) - .5 * bump(t, OUT + .25, OUT + .6, OUT + .8, OUT + 1.6);
const sky = (t: number) => { const g = Math.max(0, t - OUT); return [ease(t, 1.1, 1.8) * (1 - ease(t, OUT + 1.15, OUT + 1.45)), g > 0 ? 40 + 860 * (1 - (1 - Math.min(1, g / 1.25)) ** 1.7) : 0, g > 0 ? ease(g, 0, .12) * (1 - ease(g, .6, 1.25)) : 0, bump(t, 5.7, 6.6, OUT + .05, OUT + 1.1)]; };
const beam = (t: number) => { const [x, y] = ray(t); return [x, y, 78 + 50 * ease(t, 5.4, 6.3), ease(t, 1.15, 1.75) * (1 - ease(t, OUT, OUT + .5))]; };
const shots = (wide: number) => (wide < 1
  ? [[.95, 440, 440, 360], [1.95, 350, 470, 380], [2.85, 350, 440, 380], [3.6, 370, 420, 376], [4.35, 440, 410, 366], [5.05, 456, 430, 356], [6.55, 452, 420, 344], [OUT + .1, 450, 420, 350], [OUT + 1, 390, 440, 384], [END - 2, 366, 446, 384]]
  : [[.95, 440, 380, 570], [1.95, 370, 520, 570], [2.85, 376, 440, 560], [3.6, 400, 350, 560], [4.35, 430, 336, 570], [5.05, 446, 372, 560], [6.55, 452, 374, 540], [OUT + .1, 450, 376, 550], [OUT + 1, 384, 392, 640], [END - 2, 366, 392, 654]]);
const quake = () => 0;

function petals(k: Kit, t: number, front: boolean, env: number) {
  k.clear(); const light = (x: number, y: number) => { const [d, far] = sky(t), [bx, by, w, s] = beam(t), h = Math.max(1 - d, far > 1 && Math.hypot(x - 462, y - 390) < far ? 1 : 0, s * Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / (w * w))); return [.4 + .6 * h, .5 + .5 * h, .62 + .38 * h]; };
  // A few are always in the air.
  for (let i = front ? 1 : 0; i < 34; i += 2) { const p = (t * (.07 + .05 * rnd(i)) + rnd(i + 1)) % 1, x = 40 + 660 * rnd(i + 2) + 40 * p + 15 * Math.sin(t * 1.2 + i), y = 60 + 800 * p; fly(k, i % 5, x, y, (5 + 5 * rnd(i + 3)) * (front ? 1.3 : 1), i + t * (rnd(i) - .5) * 1.6, Math.sin(p * Math.PI) ** .6 * env * clear(x, y, FACE), Math.cos(t * (1.2 + rnd(i + 4)) + i), light(x, y)); }
  // Where the ray comes, the flowers let go of some.
  STOPS.slice(0, 5).forEach(([sx, sy, at], s) => { for (let i = front ? 1 : 0; i < 40; i += 2) {
    const j = i + s * 60, g = t - at + .1 - .5 * rnd(j), life = 1.3 + 1.1 * rnd(j + 1); if (g < 0 || g > life) continue; const x = sx + (rnd(j + 2) - .5) * 190 + 60 * (rnd(j + 3) - .5) * slow(g, 1.5) + 12 * Math.sin(g * 3.6 + j), y = sy + (rnd(j + 4) - .5) * 150 - (70 + 120 * rnd(j + 5)) * slow(g, 1.8) + 46 * g * g;
    fly(k, KINDS[s][(i >> 1) % 2], x, y, (6 + 6.5 * rnd(j + 6)) * (front ? 1.2 : .9) * ease(g, 0, .2), j + g * 1.8 * (rnd(j + 7) - .5), (1 - ease(g / life, .7, 1)) * clear(x, y, FACE), Math.cos(g * (2.5 + 3 * rnd(j + 8)) + j), light(x, y)); } });
  // It breathes out: all of them.
  const g0 = t - OUT; if (g0 < 0) return;
  for (let i = front ? 1 : 0; i < 230; i += 2) {
    const x0 = 40 + 660 * rnd(i + 400), y0 = 120 + 720 * rnd(i + 401), at = Math.hypot(x0 - 462, y0 - 390) / 900 * 1.1, g = g0 - at, life = 1.2 + .9 * rnd(i + 402); if (g < 0 || g > life) continue; const a = Math.atan2(y0 - 390, x0 - 462), d = (60 + 120 * rnd(i + 403)) * slow(g, 2), x = x0 + Math.cos(a) * d + 12 * Math.sin(g * 4 + i), y = y0 + Math.sin(a) * d - 90 * rnd(i + 404) * slow(g, 2) + 52 * g * g;
    fly(k, y0 > 600 && x0 < 340 ? 2 + (i >> 1) % 2 : x0 > 540 && y0 > 400 ? 4 : (i >> 1) % 2, x, y, (6.5 + 8 * rnd(i + 405)) * (front ? 1.25 : .9) * ease(g, 0, .14), i + g * 2 * (rnd(i + 406) - .5), (1 - ease(g / life, .7, 1)) * clear(x, y, FACE), Math.cos(g * (3 + 3 * rnd(i + 407)) + i));
  }
}

export const sprigatito2 = young({
  end: END, top: 60, shots, quake, voice: 906, bits: 5, programs: { land: LAND, him: HIM }, land: (t, env) => { const [a, b, c, d] = sky(t), [x, y, w, s] = beam(t); return { beam: [x, y, w, s * env], sky: [a * env, b, c, d * env] }; },
  draw: (k, t, { env, over, put }) => {
    const [a, b, c, d] = sky(t), [x, y, w, s] = beam(t), twitch = bump(t, 5.62, 5.7, 5.74, 5.9) + .8 * bump(t, 5.92, 5.99, 6.02, 6.2); petals(k, t, false, env); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, beam: [x, y, w, s * env], sky: [a * env, b, c, d * env], air: air(t) * env, ear: (.15 * twitch - .10 * bump(t, 6.1, 6.6, OUT, OUT + .5)) * env, other: (.12 * bump(t, 5.72, 5.8, 5.84, 6.05) + .1 * bump(t, 6.1, 6.6, OUT, OUT + .5) + .06 * bump(t, 2.9, 3, 3.05, 3.3)) * env, tail: env * (bump(t, 6, 6.6, OUT, OUT + .6) + .5 * bump(t, 4.2, 4.5, 4.7, 5.1)) });
    petals(k, t, true, env); put();
  },
  score: ({ wind, say }) => {
    wind(.3, 2.2, { tone: [[0, 600], [.5, 1100], [1, 500]], loud: [[.4, .16]], q: .5 });
    const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 8; i++) wind(at + rnd(i + at) * long, .11 + .1 * rnd(i + 3), { tone: [[0, 2500 + 1700 * rnd(i + 1)], [1, 1500]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
    STOPS.slice(0, 5).forEach(([x, , at]) => { const s = (x - 366) / 400; wind(at - .3, 1, { kind: "bandpass", tone: [[0, 500], [.5, 1500], [1, 800]], loud: [[.45, .16]], q: 1, pan: [s, s] }); rustle(at, .6, .15); });
    rustle(5.62, .3, .12); say(906, 5.95, .5, .96); wind(5.8, 1, { kind: "bandpass", tone: [[0, 300], [1, 1000]], loud: [[.85, .26]], q: 1 });
    wind(OUT, 2.1, { tone: [[0, 700], [.2, 1900], [1, 600]], loud: [[.14, .42], [.5, .2], [.9, .05]], q: .4, pan: [.2, -.4] }); wind(OUT, 1.8, { deep: true, kind: "lowpass", tone: [[0, 200], [.2, 800], [1, 200]], loud: [[.15, .8], [.5, .35]] }); rustle(OUT + .05, 1.5, .28); say(906, OUT + .6, .6, 1.03);
  },
});
