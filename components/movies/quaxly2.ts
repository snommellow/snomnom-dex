// Quaxly, Paldea Evolved 206. It washes at the mirror and plays with a drop of water. It throws it up and catches it, higher each time; then with all its might. Up by the lamp the drop hangs still, as large as the picture, and the whole kitchen is in it, upside down, with Quaxly waving. Then it comes down: on its head. Nothing sticks to a Quaxly; the mirror gets it all.
// The small drops are the two painted on the card, and they end where they are painted.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { burst, DROPS, drop, onGlass } from "./drops";
import { CARD, fly, young } from "./young";

const END = 11, MID = [420, 560], FACE = [400, 545, 100], A = [300, 402], B = [313, 443], HAND = [262, 500], T1 = 1.55, C1 = 2.25, C2 = 3.15, BIG = 3.35, SPLASH = 6.3;
const LAND = landOf(CARD, 30, "uniform float hit, lamp; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  vec2 q=p; float l=round_(p,vec2(407.,228.),vec2(98.,92.)); vec2 d=p-vec2(404.,140.); q+=vec2(d.y,-d.x)*l*lamp; float cloth=smoothstep(372.,470.,p.y)*smoothstep(545.,500.,p.y)*smoothstep(520.,535.,p.x)*smoothstep(640.,600.,p.x); q.x+=cloth*(3.*sin(T*2.)*env+6.*hit*sin(T*13.));
  vec3 c=land(q); vec2 g=(p-vec2(407.,240.))/vec2(210.,170.); c+=c*.10*env*exp(-dot(g,g))*(1.+.6*sin(T*1.7)); float sun=ns(vec2(p.x*.009-p.y*.006+T*.12,p.y*.004)); return c*(1.+env*(smoothstep(.45,.85,sun)*.13-.03));`, "vec3(.14,.13,.10)");
const HIM: Shader = figureOf([225, 406, 358, 266], "uniform float arm, hop, lean, tuft;", `
  float aw=smoothstep(12.,-16.,b.x-mix(328.,372.,(b.y-500.)/110.)); p=turn(p,vec2(338.,632.),aw*(arm+.03*sin(T*2.)*env)); p.y-=aw*26.*max(-arm,0.); float u=round_(b,vec2(368.,425.),vec2(56.,60.)); p=turn(p,vec2(388.,462.),u*(.08*sin(T*3.2)*env+tuft));
  float up=smoothstep(655.,540.,b.y); p=turn(p,vec2(430.,650.),up*(.022*sin(T*2.4)*env+lean)); p.y-=up*(650.-b.y)*(.012*sin(T*2.2)*env+hop); p.x+=up*(b.x-425.)*-.45*hop;`, `
  float fore=texture(M,(w-30.)/vec2(674.,842.)).g; c.a*=1.-fore; float sun=ns(vec2(w.x*.009-w.y*.006+T*.12,w.y*.004)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.12-.03);`);

/** The drop: where, how large. It falls into its hand twice, and then it is thrown for good. */
const way = (t: number) => {
  const toss = (a: number, b: number, from: number[], high: number) => { const p = (t - a) / (b - a); return [mix(from[0], HAND[0], p), mix(from[1], HAND[1], p) - 4 * p * (1 - p) * high]; };
  if (t < 1.1) return [...A, 20]; if (t < T1) { const p = (t - 1.1) / (T1 - 1.1); return [mix(A[0], HAND[0], p), A[1] + (HAND[1] - A[1]) * p * p, 20]; }
  if (t < C1) return [...toss(T1 + .06, C1, HAND, t < T1 + .06 ? 0 : 130), 22]; if (t < C2) return [...toss(C1 + .06, C2, HAND, t < C1 + .06 ? 0 : 245), 25]; if (t < BIG) return [HAND[0] + 2, HAND[1] + 16 * bump(t, C2, BIG - .08, BIG - .06, BIG), 27];
  const u = ease(t, BIG, 4.7), fall = Math.max(0, t - 5.72) / (SPLASH - 5.72); return [mix(HAND[0], 392, u) + 5 * Math.sin(t * 1.9) * u, mix(HAND[1], 262, 1 - (1 - Math.min(1, (t - BIG) / .95)) ** 2.6) + 4 * Math.sin(t * 2.3) * u + 176 * fall ** 2.2, mix(27, 132, ease(t, BIG + .1, 4.6)) * (1 - .12 * ease(fall, 0, 1))];
};
const arm = path([[0, 0], [1, 0], [1.3, .10], [T1, -.06], [T1 + .1, .12], [T1 + .4, .02], [C1, -.08], [C1 + .1, .14], [C1 + .45, .02], [C2, -.08], [BIG - .08, -.13], [BIG + .08, .18], [BIG + .5, .12], [5, .05], [5.7, .10], [SPLASH, -.05], [SPLASH + .3, .1], [SPLASH + .9, .16], [SPLASH + 1.15, -.04], [SPLASH + 1.4, .14], [SPLASH + 1.7, 0], [END, 0]]);
const hop = (t: number) => -.05 * bump(t, T1 - .05, T1, T1 + .02, T1 + .1) + .05 * bump(t, T1 + .04, T1 + .14, T1 + .2, T1 + .5) - .07 * bump(t, C1 - .05, C1, C1 + .02, C1 + .12) + .07 * bump(t, C1 + .06, C1 + .16, C1 + .22, C1 + .6) - .12 * bump(t, C2 - .04, BIG - .1, BIG - .06, BIG + .04) + .13 * bump(t, BIG, BIG + .12, BIG + .3, BIG + .9) + .05 * bump(t, 5.2, 5.6, 5.9, SPLASH) - .26 * bump(t, SPLASH - .02, SPLASH + .1, SPLASH + .18, SPLASH + .42) + .13 * bump(t, SPLASH + .38, SPLASH + .54, SPLASH + .6, SPLASH + .85) - .03 * bump(t, SPLASH + .8, SPLASH + .95, SPLASH + 1, SPLASH + 1.3);
const shots = (wide: number) => (wide < 1
  ? [[.95, 366, 470, 372], [C1, 340, 440, 372], [C2, 340, 430, 376], [4.5, 384, 410, 376], [5.6, 388, 410, 380], [SPLASH, 388, 450, 384], [SPLASH + 1, 380, 450, 384], [END - 2, 366, 446, 384]]
  : [[.95, 380, 450, 600], [C1, 370, 420, 610], [C2, 370, 392, 620], [4.5, 380, 316, 644], [5.6, 382, 318, 640], [SPLASH, 380, 440, 648], [SPLASH + 1, 368, 452, 654], [END - 2, 366, 440, 654]]);
const quake = (t: number) => (t > SPLASH && t < SPLASH + 1 ? .7 * Math.exp(-(t - SPLASH) * 5) * ease(t, SPLASH, SPLASH + .07) * (1 - ease(t, SPLASH + .6, SPLASH + 1)) : 0);

function water(k: Kit, t: number) {
  k.clear();
  if (t < SPLASH) { const [x, y, s] = way(t), fall = ease(t, 5.72, SPLASH); if (s > 30) { const wob = .035 * Math.sin(t * 5) * (1 - ease(t, 4.4, 5.4)); drop(k, x, y, s, ease(s, 30, 40), (1 + wob) * (1 - .12 * fall), 0, 1); } for (let i = 0; i < 9; i++) { const u = ease(t, BIG + .25 + .07 * i, 4.9), a = i * .7 + t * .35, r = (s + 22 + 26 * rnd(i)) * u; if (t > BIG + .2) drop(k, x + Math.cos(a) * r, y + Math.sin(a) * r * .8 + 60 * (1 - u), (4 + 6 * rnd(i + 9)) * u, 1, 1, 0, i); } return; }
  // It bursts over its head: a crown of water, and what flies past us.
  burst(k, t, SPLASH, 120, 1, [418, 530, 110, 98], FACE);
  onGlass(k, t, SPLASH + .08, 30, FACE, 8.1);
}

export const quaxly2 = young({
  end: END, top: 30, shots, quake, voice: 912, bits: 2, programs: { land: LAND, him: HIM, drops: DROPS }, land: (t, env) => ({ hit: env * bump(t, SPLASH, SPLASH + .05, SPLASH + .2, SPLASH + 1), lamp: env * (.02 * Math.sin(t * 1.5) + .11 * (t > SPLASH ? Math.exp(-(t - SPLASH) * 1.7) * Math.sin((t - SPLASH) * 7) : 0)) }),
  draw: (k, t, { env, over, put }) => {
    over(); const g = t - SPLASH; k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, arm: arm(t)[0] * env, hop: hop(t) * env, lean: env * (.03 * bump(t, BIG, BIG + .4, 5.6, SPLASH) + .06 * bump(t, SPLASH + .5, SPLASH + .62, SPLASH + .7, SPLASH + .85) - .06 * bump(t, SPLASH + .78, SPLASH + .92, SPLASH + 1, SPLASH + 1.2)), tuft: env * (.25 * bump(t, BIG, BIG + .12, BIG + .2, BIG + .7) + (g > 0 ? .4 * Math.exp(-g * 3) * Math.sin(g * 16) : 0)) });
    // The painted two: one goes along, the other waits; both come back up off its head to their places.
    k.clear(); const back = ease(t, SPLASH + .55, SPLASH + 1.35), [x, y, s] = t < SPLASH ? way(t) : [mix(392, A[0], back), mix(446, A[1], back) - 90 * Math.sin(back * Math.PI), 20 * ease(t, SPLASH + .5, SPLASH + .75)], calm = Math.sin(t * 2) * 2 * env;
    fly(k, 0, x, y + (t < 1.1 || back === 1 ? calm : 0), Math.min(s, 40), t < SPLASH ? .5 * Math.sin((t - 1.1) * 3) * ease(t, 1.1, 1.6) : 1.2 * (1 - back), t < SPLASH ? 1 - ease(s, 34, 40) : 1); const b2 = ease(t, SPLASH + .65, SPLASH + 1.45), up2 = t < SPLASH ? 1 - ease(t, BIG - .1, BIG + .2) : b2; fly(k, 1, t < SPLASH ? B[0] : mix(400, B[0], b2), (t < SPLASH ? B[1] : mix(450, B[1], b2) - 60 * Math.sin(b2 * Math.PI)) + calm, 10.5 * up2 + .01, 0, up2 > .02 ? 1 : 0); put();
    water(k, t); k.bits(k.programs.drops, { O: 9 });
  },
  score: ({ wind, thud, say }) => {
    const blip = (at: number, high: number, how: number) => { thud(at, high, high * 1.7, .09, how); wind(at, .08, { tone: [[0, high * 3], [1, high * 4]], loud: [[.3, how * .3]], q: 3 }); };
    say(912, 1, .4, 1); blip(T1, 420, .2); blip(C1, 460, .24); blip(C2, 400, .28); wind(T1 + .04, .4, { tone: [[0, 700], [1, 1400]], loud: [[.4, .1]], q: 1 }); wind(C1 + .04, .55, { tone: [[0, 700], [1, 1700]], loud: [[.4, .13]], q: 1 }); say(912, BIG, .5, 1.06); wind(BIG, .9, { tone: [[0, 600], [.6, 2000], [1, 1400]], loud: [[.3, .22]], q: .9 });
    wind(4.1, 1.7, { kind: "lowpass", tone: [[0, 300], [.5, 600], [1, 300]], loud: [[.5, .22]] }); say(912, 5.15, .3, 1.12); wind(5.72, .6, { tone: [[0, 1500], [1, 500]], loud: [[.8, .24]], q: .8 });
    thud(SPLASH, 130, 50, .35, .8); wind(SPLASH, 1.1, { kind: "lowpass", tone: [[0, 4200], [.3, 1900], [1, 500]], loud: [[.05, .75], [.35, .35]] }); for (let i = 0; i < 16; i++) blip(SPLASH + .25 + 1.5 * rnd(i) ** 1.4, 380 + 500 * rnd(i + 3), .1); say(912, SPLASH + .62, .7, 1.05);
  },
});
