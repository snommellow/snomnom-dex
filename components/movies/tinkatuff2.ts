// Tinkatuff, Paldea Evolved 217. The hammer is much too big for it, so it does not swing it: it jumps with it. A small jump, the stones hop. A larger one, they hop higher. Then it goes up right out of the picture, hammer and all. Only the shadow is left, and grows. When it comes down, the whole cave goes up: stones, mushrooms, snow. For a moment everything hangs there and glitters, and Tinkatuff stands in the middle; then it rains down round it.
// All of it is cut from the ground it stands on.
import { bump, ease, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.2, MID = [400, 560], FACE = [395, 420, 84], FOOT = [392, 578];
/** The jumps: off the ground, back on it, how high. */
const JUMPS = [[1.35, 1.85, 46], [2.35, 3, 96], [3.75, 5.15, 560]], SLAM = 5.15, HANG = [5.75, 6.75];
const high = (t: number) => JUMPS.reduce((s, [a, b, h]) => { const p = (t - a) / (b - a); if (p <= 0 || p >= 1) return s; const q = h > 300 ? (p < .5 ? 1 - (1 - 2 * p) ** 2.2 : 1 - (2 * p - 1) ** 3) : 4 * p * (1 - p); return s + h * q; }, 0);
const LAND = landOf(CARD, 30, `uniform vec4 blow[3]; uniform vec3 dark; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }
/* How far the ground at p has been thrown up: a wave runs out from where it lands. */
float wave(vec2 p){ float s=0., far=length((p-vec2(${FOOT[0]}.,${FOOT[1]}.))*vec2(1.,1.35)); for(int i=0;i<3;i++){ vec4 b=blow[i]; float d=(far-b.x)/b.y; s+=b.z*exp(-d*d)*smoothstep(330.,430.,p.y+.25*abs(p.x-392.)); } return s; }`, `
  vec2 q=p; float w=wave(p); q.y+=w*17.; /* The sheet of metal has a bounce of its own. */
  float plate=round_(p,vec2(305.,598.),vec2(190.,135.)); for(int i=0;i<3;i++){ q.y+=plate*blow[i].w*sin(T*24.-p.x*.02)*9.; }
  vec3 c=land(q); c+=c*max(w,0.)*.17+vec3(.10,.12,.16)*max(w,0.)*.22;
  /* Its shadow on the ground. */
  vec2 d=(p-vec2(392.,572.))/vec2(dark.x,dark.x*.34); c*=1.-dark.y*smoothstep(1.,.62,length(d)); return c;`, "vec3(.07,.08,.16)", false);
const HIM: Shader = figureOf([213, -120, 600, 740], "uniform float up, squat, swing, hair, lean;", `
  float mass=smoothstep(330.,250.,b.y+max(0.,420.-b.x)*.35); p=turn(p,vec2(345.,350.),mass*(swing+.012*sin(T*1.6)*env)); float tail=smoothstep(500.,550.,b.x)*smoothstep(330.,430.,b.y)*smoothstep(505.,480.,b.y); p.x+=tail*(sin(T*3.)*3.*env+hair*9.); p.y-=tail*hair*24.;
  float skirt=round_(b,vec2(478.,545.),vec2(50.,34.)); p.y-=skirt*hair*13.; p.y+=(590.-b.y)*(squat-.009*sin(T*2.)*env); p.x+=(b.x-395.)*squat*.45; p=turn(p,vec2(392.,585.),lean); p.y-=up;`, "");

const squat = (t: number) => JUMPS.reduce((s, [a, b], i) => s + (.06 + .045 * i) * bump(t, a - .28 - .1 * i, a - .08, a - .05, a + .05) - (.05 + .035 * i) * bump(t, a, a + .08, a + .14, a + .35) + (.09 + .05 * i) * bump(t, b - .02, b + .07, b + .11, b + .36 + .08 * i) - (.03 + .012 * i) * bump(t, b + .3, b + .46, b + .52, b + .8), 0);
const shots = (wide: number) => (wide < 1
  ? [[.95, 400, 420, 372], [2.2, 400, 420, 372], [3.5, 400, 430, 366], [4.3, 396, 400, 384], [SLAM - .1, 394, 450, 376], [SLAM + .5, 380, 440, 384], [HANG[1], 384, 430, 378], [8.4, 376, 440, 384], [END - 2, 366, 446, 384]]
  : [[.95, 400, 400, 620], [2.25, 394, 380, 630], [2.7, 392, 350, 640], [3.5, 396, 396, 610], [4.3, 376, 330, 650], [SLAM - .1, 380, 452, 620], [SLAM + .5, 368, 390, 654], [HANG[1], 367, 350, 654], [8.4, 367, 376, 654], [END - 2, 366, 400, 654]]);
const quake = (t: number) => JUMPS.reduce((s, [, b], i) => { const g = t - b; return s + (g > 0 && g < 1.1 ? [.2, .4, 1][i] * Math.exp(-g * (i === 2 ? 3.6 : 6)) * ease(g, 0, .06) * (1 - ease(g, .7, 1.1)) : 0); }, 0);

/** Time for what was thrown up by the last jump: it slows down at the top, and then goes on. */
const drift = (t: number) => { const g = t - SLAM, a = HANG[0] - SLAM, b = HANG[1] - SLAM; return g < a ? g : g < b ? a + .12 * (g - a) : a + .12 * (b - a) + (g - b) * (.12 + .88 * ease(g, b, b + .25)); };
const KINDS = [0, 3, 1, 9, 2, 6, 4, 8, 5, 7, 3, 9];
function up(k: Kit, t: number, front: boolean) {
  k.clear();
  JUMPS.forEach(([, b, h], j) => {
    const last = j === 2, g = last && t > SLAM ? drift(t) : t - b, n = last ? 124 : 14 + 12 * j; if (g < 0) return;
    for (let i = front ? 1 : 0; i < n; i += 2) {
      const s = j * 211 + i * 5, x0 = 45 + 650 * rnd(s), y0 = front ? 600 + 250 * rnd(s + 1) : 440 + 140 * rnd(s + 1), away = Math.hypot(x0 - FOOT[0], (y0 - FOOT[1]) * 1.3), v = last ? 520 + 420 * rnd(s + 2) : (150 + h * 1.5) * (.6 + .6 * rnd(s + 2)), G = last ? 1000 : 800, u = g - away / (last ? 2600 : 900), life = 2 * v / G; if (u < 0 || u > life) continue;
      const kind = KINDS[i % KINDS.length], x = x0 + (x0 - FOOT[0]) * (last ? .30 : .05) * slow(u, 1.2), y = y0 - v * u + G / 2 * u * u, size = (kind < 7 ? 13 + 15 * rnd(s + 3) ** 1.5 : 7 + 7 * rnd(s + 3)) * (last ? 1.15 : .8) * (front ? 1.25 : .85); fly(k, kind, x, y, size * (.5 + .5 * ease(u, 0, .07)), s + u * 5 * (rnd(s + 4) - .5), ease(u, 0, .04) * (1 - ease(u, life - .07, life)) * clear(x, y, FACE), .74 + .26 * Math.cos(u * 5 + s));
    }
  });
  // The yellow glints of the card, while everything hangs, and on the crystals after.
  if (front) for (let i = 0; i < 44; i++) { const at = HANG[0] - .35 + 1.9 * rnd(i + 600), g = (t - at) / .5, x = 60 + 620 * rnd(i + 601), y = 70 + 560 * rnd(i + 602); if (g > 0 && g < 1) fly(k, 10, x, y, (11 + 17 * rnd(i + 603)) * Math.sin(g * Math.PI), .25 * g, clear(x, y, FACE)); }
}

export const tinkatuff2 = young({
  end: END, top: 30, shots, quake, voice: 958, bits: 11, programs: { land: LAND, him: HIM }, land: (t, env) => { const h = high(t), far = Math.min(1, h / 400); return { "blow[0]": JUMPS.flatMap(([, b], i) => { const g = t - b; return g < 0 ? [0, 50, 0, 0] : [20 + [420, 520, 760][i] * slow(g, .9), 46 + 22 * i, env * [.4, .7, 1.5][i] * ease(g, 0, .07) * (1 - ease(g, .35, .9 + .15 * i)), env * [.3, .55, 1][i] * Math.exp(-g * 4.5) * ease(g, 0, .05) * (1 - ease(g, .8, 1.1))]; }), dark: [mix2(96, 44, far), env * .34 * ease(h, 2, 40) * (1 - .45 * far), 0] }; },
  draw: (k, t, { env, over, put }) => {
    up(k, t, false); put(); over(); const air = ease(t, 3.75, 3.95) * (1 - ease(t, 4.3, 4.6)), fall = ease(t, 4.5, 4.75) * (1 - ease(t, SLAM, SLAM + .12)), hop = JUMPS.reduce((s, [a, b], i) => (i < 2 ? s + (i + 1) * (-.5 * bump(t, a, a + .1, a + .16, (a + b) / 2) + .6 * bump(t, (a + b) / 2, b - .1, b, b + .2)) : s), 0);
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, up: high(t) * env, squat: squat(t) * env, swing: env * (.025 * hop - .05 * air + .04 * fall - .10 * bump(t, SLAM - .02, SLAM + .07, SLAM + .12, SLAM + .5) + .035 * bump(t, SLAM + .4, SLAM + .6, SLAM + .7, SLAM + 1)), hair: env * (.5 * hop - .8 * air + 1.5 * fall - .5 * bump(t, SLAM, SLAM + .12, SLAM + .2, SLAM + .5)), lean: env * (.02 * hop - .03 * bump(t, 3.2, 3.55, 3.68, 3.85)) });
    up(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const clink = (at: number, high: number, how: number) => { thud(at, high, high * .99, .22, how); thud(at, high * 2.7, high * 2.7, .12, how * .3); };
    JUMPS.forEach(([a, b], i) => { wind(a, .3 + .1 * i, { tone: [[0, 500], [1, 1400]], loud: [[.4, .14 + .05 * i]], q: .9 }); thud(b, 150 - 30 * i, 50, .25 + .2 * i, .5 + .2 * i); thud(b + .01, 420, 390, .2 + .1 * i, .16 + .08 * i); for (let j = 0; j < 4 + 4 * i; j++) clink(b + .25 + .5 * rnd(j + i * 9), 700 + 900 * rnd(j + 3), .07); }); say(958, 1.3, .3, 1.04); say(958, 2.3, .35, 1); say(958, 3.72, .6, 1.02);
    wind(4.45, .72, { tone: [[0, 1700], [1, 400]], loud: [[.85, .36]], q: .7 }); wind(SLAM, 1.9, { deep: true, kind: "lowpass", tone: [[0, 260], [.15, 1200], [1, 160]], loud: [[.06, 1], [.4, .5]] }); wind(HANG[0], 1.1, { kind: "lowpass", tone: [[0, 500], [.5, 900], [1, 500]], loud: [[.5, .14]] }); for (let i = 0; i < 10; i++) clink(HANG[0] + 1 * rnd(i + 40), 1100 + 800 * rnd(i + 41), .05); for (let i = 0; i < 30; i++) clink(HANG[1] + .25 + 1 * rnd(i + 50), 500 + 900 * rnd(i + 51), .08); say(958, 7.9, .6, 1);
  },
});
function mix2(a: number, b: number, p: number) { return a + (b - a) * p; }
