// Pidgeotto, Obsidian Flames 208. "It renders its prey immobile using its well-developed claws, then carries the prey more than 60 miles to its nest." Here its claws hold bus stop 04. One beat of the wing to try, and all trees bow. Then it takes hold, and off it goes, bus stop and all, a long round over its land; and puts it back exactly where it was.
import { bump, ease, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.6, FEET = [515, 497], SLAP = 1.95, OFF = 3.1, DOWN = 7.7, ROUND = 2696;
const roll = path([[0, 0], [OFF + .1, 0], [3.9, 240], [4.9, 1010], [6, 1920], [7, 2560], [DOWN, ROUND], [END, ROUND]]), high = path([[0, 0], [OFF, 0], [3.5, 80], [4.3, 250], [5.1, 150], [6, 300], [6.9, 190], [7.4, 60], [DOWN, 0], [END, 0]]);
const LAND = landOf(CARD, 30, `uniform vec2 went, rush; uniform float blow, bow;
  vec3 far_(vec2 q){ vec2 u=(q-30.)/vec2(674.,842.); u.x=mod(u.x,2.); u.x=u.x>1.?2.-u.x:u.x; u.y=min(abs(u.y),.9985); u.x=clamp(u.x,.0015,.9985); return texture(L,u).rgb; }`, `
  vec2 q=p-went; float m=mod((q.x-30.)/674.,2.), x=m>1.?2.-m:m, free_=smoothstep(.17,.26,x), up_=smoothstep(840.,700.,q.y); vec2 d=p-vec2(300.,300.);
  q.x+=free_*up_*(3.*sin(T*1.5+q.y*.02)*env+blow*(26.+10.*sin(q.y*.05+T*17.))+5.*length(rush)*.02*sin(T*19.+q.y*.05)); q.y+=free_*up_*(blow*7.*sin(q.x*.03+T*15.)); q+=free_*up_*normalize(p-vec2(515.,860.))*bow*22.;
  if(length(rush)<1.) return far_(q); vec3 c=vec3(0.); for(int i=0;i<9;i++) c+=far_(q+rush*(float(i)/8.-.5)); return c/9.;`, "vec3(.03,.60,.32)");
/** The bird, and its wing for itself. The other one, when it opens, is the same one the other way round. */
const BIRD: Shader = figureOf([96.5, 114.2, 544.23, 409.23], "uniform float flap, tip_, part, wind_, grip, crouch;", `
  if(part>.5){ p=turn(p,vec2(285.,235.),smoothstep(345.,225.,b.x)*tip_); p=turn(p,vec2(434.,312.),flap*smoothstep(446.,372.,b.x)); }
  else { float crest=smoothstep(205.,150.,b.y), tail=smoothstep(590.,612.,b.x)*smoothstep(360.,380.,b.y); p.x+=crest*wind_*(10.+5.*sin(T*23.+b.y*.06)); p.y+=crest*wind_*4.*sin(T*27.+b.x*.03)+tail*wind_*6.*sin(T*21.); float body=smoothstep(497.,440.,b.y); p.y+=crouch*body*(1.+.25*(440.-b.y)/300.); float toe=smoothstep(478.,500.,b.y); p.x+=toe*grip*(b.x<518.?sign(470.-b.x):sign(555.-b.x))*3.5; }`, `
  float edge=own.y<259.?412.:own.y<284.?438.:447.-(own.y-284.)*.36; bool wing=own.y>180.&&own.y<392.&&own.x<edge+(own.y<259.?0.:5.), core=own.y>180.&&own.y<392.&&own.x<edge; if(part>.5?!wing:core) c.a=0.;`);
const SIGN: Shader = figureOf([396.2, 485.4, 238.85, 445], "uniform float bend_;", "p.x+=bend_*pow(max(0.,(b.y-500.)/430.),1.6);", "");

/** It beats with both, always a little slower going up. */
const beat = (t: number) => { const a = (t - OFF) * 2.35 * 6.2832; return Math.sin(a + .45 * Math.sin(a)); }, flies = (t: number) => ease(t, OFF - .02, OFF + .12) * (1 - ease(t, DOWN - .1, DOWN + .22));
const wing = (t: number) => .55 * bump(t, 1.2, 1.7, 1.78, SLAP) - .85 * bump(t, 1.84, SLAP + .03, SLAP + .1, 2.55) + .35 * bump(t, 2.65, 2.9, 2.98, OFF + .1) + flies(t) * (-.12 - .62 * beat(t)) + .28 * bump(t, 8.45, 8.65, 8.72, 8.86) + .28 * bump(t, 8.72, 8.9, 8.96, 9.2);
const lift = (t: number) => -46 * ease(t, OFF, OFF + .3) * (1 - ease(t, DOWN - .28, DOWN)) + flies(t) * 11 * beat(t - .05), aside = (t: number) => flies(t) * (26 * Math.sin((t - OFF) * 1.5) - 14), hang = (t: number) => flies(t) * (.10 * Math.sin((t - OFF) * 3.4 - .6) - .07 * bump(t, 3.4, 4.4, 5.6, 7));
function loose(k: Kit, t: number) {
  k.clear(); const face = [500 + aside(t), 200 + lift(t), 88];
  for (let i = 0; i < 34; i++) { // off the trees, when it beats its wing; and what flies past on the way
    const first = i < 15, t0 = first ? SLAP + .05 + .25 * rnd(i) : 3.3 + 3.7 * rnd(i), h = t - t0, life = first ? 1.5 + .6 * rnd(i + 1) : 1.3; if (h < 0 || h > life) continue; const went = roll(t)[0] - roll(t0)[0], px = first ? 60 + 330 * rnd(i + 2) - 330 * (1 - Math.exp(-h * 2)) * (.4 + .6 * rnd(i + 3)) + went : -20 + went * 1.05 + 60 * h, py = first ? 220 + 300 * rnd(i + 4) + 110 * h * h + 20 * Math.sin(h * 5 + i) : 60 + 760 * rnd(i + 4) + 40 * Math.sin(h * 4 + i) + 60 * h;
    fly(k, 3 + i % 2, px, py, 13 + 11 * rnd(i + 5), i + h * 6, ease(h, 0, .08) * (1 - ease(h, life - .3, life)) * clear(px, py, face), .55 + .5 * Math.cos(h * 5 + i)); }
  const drop = (t0: number, n: number, seed: number, v0: number) => { for (let i = 0; i < n; i++) { const s = seed + i, h = t - t0 - .22 * rnd(s), life = 1.1 + .6 * rnd(s + 1); if (h < 0 || h > life) continue; const a = Math.PI * 2 * rnd(s + 2), d = (1 - Math.exp(-h * 2.6)) / 2.6, px = 300 + 380 * (rnd(s + 3) - .5) + Math.cos(a) * v0 * d + (roll(t)[0] - roll(t0)[0]) * .8 + 26 * Math.sin(h * 3.6 + i), py = 330 + Math.sin(a) * v0 * d * .7 + 75 * h * h + 30 * h; fly(k, i % 3, px, py, 23 + 9 * rnd(s + 4), i * 2 + Math.sin(h * 3.6 + i) * .9, ease(h, 0, .08) * (1 - ease(h, life - .35, life)) * clear(px, py, face), 1); } };
  drop(SLAP, 6, 100, 300); drop(OFF, 9, 130, 420); drop(DOWN - .02, 9, 170, 380);
}
const shots = (w: number) => (w < 1 ? [[.95, 430, 420, 384], [1.8, 400, 410, 384], [2.8, 440, 430, 384], [3.5, 450, 440, 384], [5, 440, 440, 384], [7.2, 450, 440, 384], [8.3, 430, 420, 384], [END - 2, 366, 446, 384]] : [[.95, 372, 290, 648], [2.15, 366, 290, 654], [2.72, 376, 470, 654], [3.22, 376, 480, 654], [3.95, 366, 268, 654], [5, 366, 300, 654], [6.6, 366, 296, 654], [7.3, 370, 372, 654], [7.85, 370, 372, 654], [8.45, 366, 300, 654], [END - 2, 366, 384, 654]]);

export const pidgeotto208 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - DOWN; return g > 0 && g < .8 ? .6 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 17, bits: 5, more: { sign: 6 }, programs: { land: LAND, him: BIRD, sign: SIGN },
  land: (t, env) => { const [x] = roll(t), [y] = high(t), vx = (roll(t + .012)[0] - roll(t - .012)[0]) * 1.1, vy = (high(t + .012)[0] - high(t - .012)[0]) * 1.1; return { went: [t > DOWN ? 0 : x, y], rush: [vx, vy], blow: env * (bump(t, SLAP - .02, SLAP + .14, SLAP + .3, SLAP + 1) + .8 * bump(t, OFF, OFF + .15, OFF + .3, OFF + .9)), bow: env * bump(t, DOWN - .02, DOWN + .12, DOWN + .2, DOWN + .8) }; },
  draw: (k, t, { env, over, put }) => {
    const dy = env * lift(t), dx = env * aside(t), f = flies(t), sway = env * hang(t), hit = bump(t, DOWN - .02, DOWN + .05, DOWN + .1, DOWN + .4), pull = bump(t, 2.78, 2.95, 3.02, OFF + .08), jig = env * bump(t, 2.72, 2.8, 2.98, 3.06) * .012 * Math.sin(t * 60), P = k.programs, base = { M: 1, res: k.res, cam: k.cam, T: t, env, open: 0, alpha: 1 };
    over(); k.net(P.sign, { ...base, H: 6, mid: FEET, pose: [FEET[0] + dx, FEET[1] + dy, 1, sway + jig], squash: [1 + .03 * hit * env, 1 - .03 * hit * env + .012 * pull * env], face: 1, bend_: env * (-34 * f * Math.cos((t - OFF) * 3.4 - .6) * .5 + 12 * bump(t, DOWN, DOWN + .08, DOWN + .12, DOWN + .5) * Math.sin(t * 40)) });
    const w = env * wing(t), tip = env * (flies(t) * .42 * Math.cos((t - OFF) * 2.35 * 6.2832) - .35 * bump(t, 1.82, 1.93, SLAP + .02, SLAP + .3) + .05 * Math.sin(t * 2)), lean = env * (.5 * hang(t) + .02 * Math.sin(t * 1.4) * (1 - f)), crouch = env * (16 * bump(t, 2.66, 2.92, 3.0, OFF + .1) + 15 * bump(t, DOWN - .04, DOWN + .06, DOWN + .12, DOWN + .5)), stuff = { ...base, H: 3, squash: [1, 1], tip_: tip, wind_: env * (f * 1.1 + .7 * bump(t, SLAP, SLAP + .1, SLAP + .2, SLAP + .7)), grip: env * (ease(t, 2.74, 2.82) * (1 - ease(t, DOWN + .2, DOWN + .5))), crouch };
    const shoulder = (sx: number, sy: number) => { const X = sx - FEET[0], Y = sy - FEET[1] + crouch * 1.1; return [FEET[0] + dx + X * Math.cos(lean) - Y * Math.sin(lean), FEET[1] + dy + X * Math.sin(lean) + Y * Math.cos(lean)]; }, other = ease(t, OFF - .12, OFF + .1) * (1 - ease(t, DOWN + .02, DOWN + .24)) * env;
    if (other > .02) { const [x, y] = shoulder(588, 296); over(); k.net(P.him, { ...stuff, mid: [436, 300], pose: [x, y, 1, lean], squash: [other, 1], face: -1, flap: w, part: 1 }); }
    { const [x, y] = shoulder(436, 300); over(); k.net(P.him, { ...stuff, mid: [436, 300], pose: [x, y, 1, lean], face: 1, flap: w, part: 1 }); }
    over(); k.net(P.him, { ...stuff, mid: FEET, pose: [FEET[0] + dx, FEET[1] + dy, 1, lean], face: 1, flap: 0, part: 0 }); loose(k, t); put();
  },
  score: ({ wind, thud, say }) => {
    const flapAt = (a: number, how: number) => { wind(a, .34, { kind: "lowpass", tone: [[0, 420], [.4, 1250], [1, 300]], loud: [[.35, how]] }); thud(a + .1, 84, 52, .12, how * .5); };
    say(17, 1.1, .45, 1); flapAt(SLAP - .1, .55); wind(SLAP, 1.1, { kind: "highpass", tone: [[0, 2200], [1, 3000]], loud: [[.2, .11]] }); [2.76, 2.84, 2.93].forEach((a, i) => thud(a, 300 + 40 * i, 210, .05, .2)); thud(OFF, 190, 60, .2, .6); wind(OFF, .5, { kind: "bandpass", tone: [[0, 300], [1, 1500]], loud: [[.3, .3]], q: 1 }); say(17, OFF + .1, .7, 1.04);
    for (let i = 0; i < 10; i++) flapAt(OFF + .15 + i / 2.35, .34); wind(OFF + .2, DOWN - OFF - .1, { kind: "bandpass", tone: [[0, 400], [.3, 1100], [.7, 1250], [1, 420]], loud: [[.2, .22], [.8, .25]], q: .6, pan: [-.4, .4] }); say(17, 5.5, .4, 1.1);
    thud(DOWN, 130, 42, .4, .75); thud(DOWN + .09, 320, 240, .06, .25); wind(DOWN, 1, { kind: "highpass", tone: [[0, 2000], [1, 3000]], loud: [[.12, .15]] }); flapAt(8.5, .16); flapAt(8.76, .16); say(17, 8.6, .4, 1);
  },
});
