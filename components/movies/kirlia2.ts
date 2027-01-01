// Kirlia, Scarlet & Violet 212. "It has a psychic power that enables it to distort the space around it." There is a baby in the house, and Kirlia dances for it. With each step the toys on the carpet hop in time. Then it turns on its toes, and they get up and go round over the family like a mobile over a cot; and when it turns with all its might, the room itself turns a little with it. Then, softly, each toy goes back to its place, the blocks one on top of the other, and the baby has slept through it all.
// The toys are those on this card's carpet.
import { bump, ease, mix, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.4, MID = [272, 400], FOOT = [277, 545], STEPS = [1.35, 1.85, 2.35], UP = 2.95, MIGHT = 5.35;
const LAND = landOf(CARD, 30, "uniform float bend_, leaves; uniform vec4 beat; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); } vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }", `
  /* The room is drawn along round Kirlia, most where it stands. */
  vec2 m=vec2(277.,350.), d=p-m; float far=length(d*vec2(1.,.9)), edge=smoothstep(30.,110.,p.x)*smoothstep(704.,620.,p.x)*smoothstep(30.,100.,p.y)*smoothstep(872.,770.,p.y); vec2 q=turn(p,m,bend_*exp(-far*far/(230.*230.))*edge); q+=d/(far+1.)*sin(far*.035-T*7.)*abs(bend_)*16.*exp(-far/300.)*edge;
  float l=smoothstep(560.,610.,p.x)*smoothstep(150.,200.,p.y)*smoothstep(330.,290.,p.y); q.x+=l*(2.5*sin(T*1.7+p.y*.03)*env+leaves*7.*sin(T*6.+p.y*.04)); float dad=round_(p,vec2(150.,110.),vec2(95.,110.)); q.y+=dad*env*3.*sin(T*3.1);
  vec3 c=land(q); /* A step runs out over the patches of the carpet. */
  float away=length((p-vec2(beat.z,548.))*vec2(1.,1.9)), w=exp(-pow((away-beat.x)/50.,2.))*beat.y*smoothstep(538.,548.,p.y); c+=c*.26*w;
  float sun=ns(vec2(p.x*.008-p.y*.006+T*.10,p.y*.004)); return c*(1.+env*(smoothstep(.45,.85,sun)*.10-.02));`, "vec3(.12,.15,.11)");
const HIM: Shader = figureOf([150, 224, 218, 322], "uniform float flare, nod, sway, stretch, spin;", `
  /* The strips of its dress fly out, each a little after the one before. */
  float sd=clamp((b.x-272.)/95.,-1.2,1.2), dress=smoothstep(385.,455.,b.y)*(1.-smoothstep(.0,.18,step(468.,b.y))); float arm=smoothstep(.45,.8,abs(sd))*smoothstep(380.,396.,b.y)*smoothstep(440.,415.,b.y); dress=max(dress*smoothstep(.10,.34,abs(sd)),arm); p.x+=dress*sd*flare*30.; p.y-=dress*(flare*46.+4.*sin(T*3.+sd*3.)*env);
  float hair=smoothstep(322.,384.,b.y)*smoothstep(394.,386.,b.y)*max(smoothstep(268.,250.,b.x),smoothstep(290.,304.,b.x)); p.x+=hair*(sd*flare*26.+sway*10.); p.y-=hair*abs(flare)*12.;
  float head=smoothstep(372.,352.,b.y); p=turn(p,vec2(274.,362.),head*(nod+.02*sin(T*2.)*env)); float up_=smoothstep(545.,300.,b.y); p.x+=up_*sway*22.; p.y-=(545.-b.y)*stretch; p.x-=(b.x-276.)*stretch*.4;`, "c.rgb*=1.-.14*spin;");
const MUM: Shader = figureOf([338, 125, 210, 290], "uniform float rock, nod;", `
  float k=smoothstep(404.,330.,b.y); p=turn(p,vec2(455.,410.),k*(rock+.012*sin(T*1.5)*env)); float head=smoothstep(256.,232.,b.y)*smoothstep(385.,398.,b.x+max(0.,b.y-240.)); p=turn(p,vec2(462.,250.),head*nod); float baby=round_(b,vec2(400.,290.),vec2(70.,70.)); p.y-=baby*(1.5*sin(T*1.9)*env+rock*40.);`, "");

/** The toys: where each lies, how large; its place in the ring; when it is back. The three blocks last, from the lowest up. */
const TOYS = [[87, 666.5, 29.5, 2.5, 8.1], [163, 593.3, 30.8, 3.3, 8.62], [160.8, 633.9, 30.7, 4.1, 8.42], [167.8, 669, 30.8, 4.9, 8.22], [303.5, 667.5, 27.5, 1.7, 7.95], [416, 718, 39, .95, 8.05], [456.5, 609.8, 57.2, .1, 8.3], [530.3, 678.8, 17.3, 5.7, 7.85]];
const round = (t: number) => .75 * Math.max(0, t - UP) + 3.6 * ease(t, MIGHT - .1, MIGHT + 1.9);
const step = (t: number) => STEPS.reduce((s, a) => { const p = (t - a - .05) / .36; return s + (p > 0 && p < 1 ? 4 * p * (1 - p) : 0); }, 0);
function toys(k: Kit, t: number, front: boolean) {
  k.clear(); const order = [0, 3, 2, 1, 4, 5, 6, 7];
  for (const i of order) {
    const [x0, y0, size, seat, back] = TOYS[i], at = UP + .15 + .13 * ((i * 3) % 8), u = ease(t, at, at + 1.35), d = ease(t, back - 1.25, back), on = u * (1 - d), a = seat + round(t), s = Math.sin(a), near = s > -.05 || on < .55; if (near !== front) continue;
    const wide = 1 + .07 * bump(t, MIGHT, MIGHT + .8, MIGHT + 1.4, 7.3), x1 = 340 + Math.cos(a) * 262 * wide, y1 = 286 + s * 156 * wide + 8 * Math.sin(t * 2.3 + i), lift = Math.sin(on * Math.PI) * 20, hop = 0 * i + step(t - .02 * (i % 4)) * (20 + 8 * ((i * 5) % 3)) * (i === 2 ? .8 : i === 1 ? 1.35 : 1), big = i === 6 ? 1.12 : i === 7 ? 1.9 : 1.5;
    const turn = i === 4 || i === 5 ? a * 1.3 - seat * 1.3 : .30 * Math.sin(t * 2 + i * 1.9), last = t - back, tick = last > 0 && last < .4 ? 3 * Math.exp(-last * 9) * Math.sin(last * 24) * (1 - ease(last, .3, .4)) : 0; fly(k, i, mix(x0, x1, on), mix(y0, y1, on) - lift - hop - Math.abs(tick), size * mix(1, big * (1 + .17 * s), on), turn * on, 1);
  }
}
/** Kirlia's dance: how far to the side, how high, and how far round. */
const aside = (t: number) => -46 * ease(t, STEPS[0] + .05, STEPS[0] + .42) + 88 * ease(t, STEPS[1] + .05, STEPS[1] + .42) - 42 * ease(t, STEPS[2] + .05, STEPS[2] + .42);
const high = (t: number) => 30 * step(t) + 34 * bump(t, UP, UP + .6, MIGHT - .5, MIGHT - .12) + 66 * bump(t, MIGHT, MIGHT + .55, 6.9, 8) + (4 * Math.sin(t * 2.4)) * bump(t, UP + .3, UP + .9, 7, 7.8);
const spin = (t: number) => 2 * Math.PI * (ease(t, UP + .05, UP + .85) + 3 * (() => { const p = Math.min(1, Math.max(0, (t - MIGHT) / 1.75)); return p * p * (3 - 2 * p); })());
const shots = (wide: number) => (wide < 1
  ? [[.95, 340, 430, 376], [2.4, 330, 430, 376], [3.6, 344, 380, 384], [MIGHT, 340, 350, 380], [6.4, 344, 340, 384], [7.6, 344, 400, 384], [8.5, 340, 440, 384], [END - 2, 366, 446, 384]]
  : [[.95, 342, 404, 654], [2.4, 342, 396, 654], [3.7, 350, 330, 650], [MIGHT, 346, 300, 640], [6.4, 352, 292, 654], [7.4, 352, 330, 654], [8.5, 350, 414, 654], [END - 2, 366, 400, 654]]);

export const kirlia2 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 281, bits: 8, more: { folk: 6 }, programs: { land: LAND, him: HIM, mum: MUM },
  land: (t, env) => { const i = t < STEPS[1] + .41 ? 0 : t < STEPS[2] + .41 ? 1 : 2, g = t - STEPS[i] - .41; return { bend_: env * (.26 * bump(t, MIGHT, MIGHT + .8, MIGHT + 1, MIGHT + 1.9) - .07 * bump(t, MIGHT + 1.5, MIGHT + 1.95, MIGHT + 2.05, MIGHT + 2.7)), leaves: env * bump(t, MIGHT + .2, MIGHT + .9, MIGHT + 1.4, MIGHT + 2.4), beat: [Math.max(0, g) * 620, env * ease(g, 0, .06) * (1 - ease(g, .3, .8)), FOOT[0] + aside(t), 0] }; },
  draw: (k, t, { env, over, put }) => {
    const who = { M: 1, res: k.res, cam: k.cam, face: 1, T: t, env, open: 0, alpha: 1 }, c = Math.cos(spin(t)), thin = Math.abs(c) < .14 ? .14 * (c < 0 ? -1 : 1) : c, fast = bump(t, UP, UP + .3, UP + .6, UP + 1.1) * .7 + bump(t, MIGHT, MIGHT + .4, MIGHT + 1.35, MIGHT + 2.1), s = step(t), rock = .022 * Math.sin((t - 1.35) * Math.PI * 2) * bump(t, 1.2, 1.5, 6.9, 7.8);
    toys(k, t, false); put(); over(); k.net(k.programs.mum, { ...who, H: 6, mid: [0, 0], pose: [0, 0, 1, 0], squash: [1, 1], rock: env * rock, nod: env * (-.05 * bump(t, 3.4, 4, 6.8, 7.6) + rock * .8) });
    over(); const low = STEPS.reduce((v, a) => v + bump(t, a - .12, a, a + .02, a + .1) + .8 * bump(t, a + .39, a + .46, a + .5, a + .66), 0);
    k.net(k.programs.him, { ...who, H: 3, mid: MID, pose: [MID[0] + aside(t) * env, MID[1] - high(t) * env, 1, env * (-.07 * bump(t, STEPS[0], STEPS[0] + .2, STEPS[0] + .3, STEPS[0] + .5) + .09 * bump(t, STEPS[1], STEPS[1] + .2, STEPS[1] + .3, STEPS[1] + .5) - .06 * bump(t, STEPS[2], STEPS[2] + .2, STEPS[2] + .3, STEPS[2] + .5))], squash: [thin, 1], spin: 1 - Math.abs(thin), flare: env * (.5 * s + fast - .18 * low), sway: env * (.25 * Math.sin(t * 1.6) * (1 - fast) + .5 * bump(t, 7.6, 8, 8.1, 8.6)), nod: env * (.07 * Math.sin((t - 1.35) * Math.PI * 2) * bump(t, 1.2, 1.5, 2.6, 2.9) + .16 * bump(t, 8.3, 8.65, 8.85, 9.25)), stretch: env * (-.05 * low + .03 * s - .05 * bump(t, UP - .25, UP - .08, UP - .04, UP + .1) - .07 * bump(t, MIGHT - .32, MIGHT - .1, MIGHT - .05, MIGHT + .1) - .03 * bump(t, 8.25, 8.6, 8.85, 9.25)) });
    toys(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    // A music box: what Kirlia dances to.
    const pling = (at: number, high: number, how: number) => { thud(at, high, high * .998, .55, how); thud(at, high * 3, high * 2.99, .16, how * .25); };
    const tune = [659, 784, 880, 784, 1047, 880, 784, 659, 587, 659, 784, 1047, 988, 880, 784, 880, 1047, 1175, 1047, 880, 784, 659, 587, 523]; tune.forEach((f, i) => pling(1.35 + i * .25, f, .085 + .03 * bump(1.35 + i * .25, 5, 5.6, 6.6, 7.2)));
    STEPS.forEach((a) => { wind(a, .35, { tone: [[0, 700], [1, 1500]], loud: [[.5, .1]], q: .8 }); thud(a + .41, 170, 80, .1, .2); }); say(281, UP - .1, .5, 1.03); wind(UP, 1, { tone: [[0, 500], [.5, 1400], [1, 600]], loud: [[.4, .16]], q: .7 }); say(281, MIGHT - .1, .6, 1.08); wind(MIGHT, 2.3, { kind: "lowpass", tone: [[0, 400], [.45, 2000], [1, 300]], loud: [[.4, .42]] });
    TOYS.forEach(([, , , , back], i) => thud(back, i === 4 || i === 6 || i === 7 ? 190 : 520, i === 4 || i === 6 || i === 7 ? 120 : 470, .07, .2)); [523, 659, 1047].forEach((f, i) => pling(8.72 + i * .2, f, .08));
  },
});
