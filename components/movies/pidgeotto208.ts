// Pidgeotto, Obsidian Flames 208. It sits on bus stop 04 and holds out its wing, as if it stopped the bus. One beat to try, and all trees bow. Then it is off, and the stop spins round its pole with the gust of it. Out to the left, down along the ground, back past the stop, which now whirls in a storm of feathers, and up; and then it drops right onto it, and the sign stands still.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, spread } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.6, FEET = [515, 497], SLAP = 1.85, OFF = 2.75, PASS = 5.3, DOWN = 7.55;
/** Where it flies: away from the top of the sign, how it leans, and which way it looks (1 is as on the card). */
const fly_ = path([[0, 0, 0, 0, 1], [OFF, 0, 0, 0, 1], [OFF + .35, -14, -72, .05, 1], [3.45, -80, -74, -.05, 1], [3.95, -176, -40, -.16, 1], [4.35, -214, 62, -.20, 1], [4.6, -220, 138, -.10, .55], [4.74, -214, 168, 0, -.1], [4.9, -196, 186, .10, -1], [PASS, -60, 206, .14, -1], [5.75, 34, 104, .20, -1], [6.1, 50, -16, .14, -1], [6.32, 48, -50, .06, -.5], [6.44, 44, -64, 0, .3], [6.6, 34, -72, -.04, 1], [7.05, 4, -72, 0, 1], [7.28, 0, -70, 0, 1], [DOWN, 0, 0, 0, 1], [END, 0, 0, 0, 1]]);
/** How far the sign has turned round its pole: whole turns, when the bird comes down on it. */
const round = path([[0, 0], [OFF + .02, 0], [3.2, 7], [4.2, 14.5], [5.1, 19], [5.6, 26], [6.4, 39], [7.1, 47], [DOWN, 50.2655], [END, 50.2655]]), turned = (t: number) => round(t)[0] + (t > DOWN ? .55 * Math.exp(-(t - DOWN) * 4) * Math.sin((t - DOWN) * 15) : 0);
const LAND = landOf(CARD, 30, `uniform float blow, bow, blow2;`, `
  vec2 q=p; float x=(q.x-30.)/674., free_=smoothstep(.17,.26,x), up_=smoothstep(840.,700.,q.y)*smoothstep(30.,70.,q.y)*smoothstep(704.,690.,q.x);
  q.x+=free_*up_*(3.*sin(T*1.5+q.y*.02)*env+blow*(26.+10.*sin(q.y*.05+T*17.))-blow2*(30.+11.*sin(q.y*.05-T*17.))); q.y+=free_*up_*((blow+blow2)*7.*sin(q.x*.03+T*15.)); q+=free_*up_*normalize(p-vec2(515.,860.))*bow*26.;
  return land(q);`, "vec3(.03,.60,.32)");
/** The bird, and its wing for itself. The other one, when it opens, is the same one the other way round. */
const BIRD: Shader = figureOf([95.5, 113.1, 544.23, 409.23], "uniform float flap, tip_, part, wind_, grip, crouch;", `
  if(part>.5){ p=turn(p,vec2(285.,235.),smoothstep(345.,225.,b.x)*tip_); p=turn(p,vec2(434.,312.),flap*smoothstep(446.,372.,b.x)); }
  else { float crest=smoothstep(205.,150.,b.y), tail=smoothstep(590.,612.,b.x)*smoothstep(360.,380.,b.y); p.x+=crest*wind_*(10.+5.*sin(T*23.+b.y*.06)); p.y+=crest*wind_*4.*sin(T*27.+b.x*.03)+tail*wind_*6.*sin(T*21.); float body=smoothstep(497.,440.,b.y); p.y+=crouch*body*(1.+.25*(440.-b.y)/300.); float toe=smoothstep(478.,500.,b.y); p.x+=toe*grip*(b.x<518.?sign(470.-b.x):sign(555.-b.x))*3.5; }`, `
  float edge=own.y<259.?412.:own.y<284.?438.:447.-(own.y-284.)*.36; bool wing=own.y>180.&&own.y<392.&&own.x<edge+(own.y<259.?0.:5.), core=own.y>180.&&own.y<392.&&own.x<edge; if(part>.5?!wing:core) c.a=0.;`);
const SIGN: Shader = figureOf([395.1, 484.4, 238.85, 445], "uniform float bend_, round2;", "float own_=smoothstep(842.,832.,b.y), co=cos(round2); p.x=mix(p.x,515.+(p.x-515.)*max(abs(co),.07),own_); p.x+=bend_*pow(max(0.,(930.-b.y)/430.),1.5);", "c.rgb*=1.-.16*step(cos(round2),0.)*step(own.y,842.);");

/** It beats with both, always a little slower going up; quicker when it climbs, hardly at all when it sweeps past. */
const wings = path([[0, 0], [OFF, 0], [3.6, 2.5], [4.3, 3.6], [5.5, 4.35], [6.2, 6.0], [7.2, 9], [DOWN, 10], [END, 10]]), glide = (t: number) => bump(t, 4.2, 4.55, 5.3, 5.7);
const beat = (t: number) => { const a = wings(t)[0] * 6.2832; return Math.sin(a + .45 * Math.sin(a)); }, flies = (t: number) => ease(t, OFF - .02, OFF + .10) * (1 - ease(t, DOWN - .06, DOWN + .2));
const wing = (t: number) => .55 * bump(t, 1.1, 1.58, 1.68, SLAP) - .85 * bump(t, 1.74, SLAP + .03, SLAP + .1, 2.4) + .5 * bump(t, 2.3, 2.56, 2.62, OFF + .06) + flies(t) * (-.12 - .66 * beat(t) * (1 - .8 * glide(t)) + .20 * glide(t)) + .3 * bump(t, 8.35, 8.55, 8.62, 8.76) + .3 * bump(t, 8.62, 8.8, 8.86, 9.1);
/** Ink has no half tones: it grows and shrinks, and never fades. */
const ink = (k: Kit, kind: number, x: number, y: number, size: number, turn: number, a: number, over: number) => { if (a > .03) fly(k, kind, x, y, size * Math.sqrt(a), turn, 1, over); };
function loose(k: Kit, t: number, front: boolean) {
  k.clear(); const [dx, dy, , f] = fly_(t), face = [515 + dx - 15 * f, 200 + dy, 92];
  if (front) for (let i = 0; i < 30; i++) { // off the trees, when it beats its wing
    const t0 = (i < 16 ? SLAP + .05 : OFF + .02) + .25 * rnd(i), h = t - t0, life = 1.5 + .6 * rnd(i + 1); if (h < 0 || h > life) continue; const x = 60 + 360 * rnd(i + 2) - 360 * (1 - Math.exp(-h * 2)) * (.4 + .6 * rnd(i + 3)), y = 220 + 300 * rnd(i + 4) + 110 * h * h + 20 * Math.sin(h * 5 + i); ink(k, 3 + i % 2, x, y, 13 + 11 * rnd(i + 5), i + h * 6, ease(h, 0, .08) * (1 - ease(h, life - .3, life)) * clear(x, y, face), .55 + .5 * Math.cos(h * 5 + i)); }
  for (let i = 0; i < 74; i++) { // the storm round the stop: its feathers and the leaves
    const from = (i < 22 ? OFF + .3 + 1.5 * rnd(i + 40) : 4.5 + 1.3 * rnd(i + 40)), on = ease(t, from, from + .5); if (on <= 0) continue; const a = rnd(i + 41) * 6.283 - turned(Math.min(t, DOWN)) * (.20 + .05 * rnd(i + 42)), sn = Math.sin(a); const off = Math.max(0, t - DOWN), gone = 1 - ease(off, .5 + .8 * rnd(i + 43), 1.1 + .9 * rnd(i + 43)); if (front !== sn > 0 || gone <= 0) continue;
    const r = (120 + 170 * rnd(i + 44)) * (1 + 1.9 * (1 - Math.exp(-off * 2.6))), x = 515 + Math.cos(a) * r, y = 800 - 560 * ((rnd(i + 45) + .10 * (t - 3)) % 1) + sn * r * .22 + 90 * off * off; ink(k, i % 5 < 3 ? i % 3 : 3 + i % 2, x, y, (i % 5 < 3 ? 19 + 11 * rnd(i + 46) : 11 + 8 * rnd(i + 46)) * (front ? 1.1 : .85) * on, a * 1.3 + i, on * gone * clear(x, y, face), Math.cos(a * 2 + i) * .5 + .6); }
  if (!front) return;
  const drop = (t0: number, n: number, seed: number, v0: number) => { const [X, Y] = fly_(t0); for (let i = 0; i < n; i++) { const s = seed + i, h = t - t0 - .22 * rnd(s), life = 1.1 + .6 * rnd(s + 1); if (h < 0 || h > life) continue; const a = Math.PI * 2 * rnd(s + 2), d = (1 - Math.exp(-h * 2.6)) / 2.6, x = 400 + X + 380 * (rnd(s + 3) - .5) + Math.cos(a) * v0 * d + 26 * Math.sin(h * 3.6 + i), y = (t0 > 7 ? 470 : 330) + Y + Math.sin(a) * v0 * d * .7 + 75 * h * h + 30 * h; ink(k, i % 3, x, y, 23 + 9 * rnd(s + 4), i * 2 + Math.sin(h * 3.6 + i) * .9, ease(h, 0, .08) * (1 - ease(h, life - .35, life)) * clear(x, y, face), 1); } };
  drop(SLAP, 6, 100, 300); drop(OFF, 10, 130, 420); drop(4.3, 7, 150, 260); drop(DOWN - .02, 26, 170, 620);
}
const shots = (w: number) => { const keys: number[][] = []; for (let t = 2.55; t < 7.5; t += .3) { const [x, y, , f] = fly_(t - .03); keys.push([t, x, y, f]); }
  return w < 1 ? [[.95, 430, 420, 384], [1.8, 400, 410, 384], [2.3, 430, 420, 384], ...keys.map(([t, x, y, f]) => [t, Math.max(222, Math.min(512, 440 + x * .9 + 52 * (1 - f))), 420 + y * .35, 384]), [7.9, 440, 430, 384], [8.5, 430, 420, 384], [END - 2, 366, 446, 384]]
    : [[.95, 372, 290, 648], [2.1, 366, 296, 654], ...keys.map(([t, x, y]) => [t, 367 + x * .02, Math.max(262, Math.min(610, 336 + y * .8 + 50 * bump(t, 4.6, 5.2, 5.5, 6))), 654]), [7.5, 367, 380, 654], [7.72, 367, 420, 654], [8.3, 367, 400, 654], [END - 2, 366, 384, 654]]; };

export const pidgeotto208 = spread(young({
  end: END, top: 30, shots, quake: (t) => { const g = t - DOWN; return g > 0 && g < .8 ? .6 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 17, bits: 5, more: { sign: 6 }, programs: { land: LAND, him: BIRD, sign: SIGN },
  land: (t, env) => ({ blow: env * (bump(t, SLAP - .02, SLAP + .14, SLAP + .3, SLAP + 1) + .9 * bump(t, OFF, OFF + .15, OFF + .35, OFF + 1)), blow2: env * bump(t, 4.9, 5.35, 5.7, 6.5), bow: env * bump(t, DOWN - .02, DOWN + .12, DOWN + .2, DOWN + .9) }),
  draw: (k, t, { env, over, put }) => {
    const [X0, Y0, L0, F0] = fly_(t), f = flies(t), dx = env * X0, dy = env * (Y0 + f * 12 * beat(t - .05) * (1 - glide(t))), lean = env * (L0 + .02 * Math.sin(t * 1.4) * (1 - f)), side = mix(1, F0, env), face = side < 0 ? -1 : 1, thin = Math.max(.05, Math.abs(side)), hit = bump(t, DOWN - .02, DOWN + .05, DOWN + .1, DOWN + .4), P = k.programs, base = { M: 1, res: k.res, cam: k.cam, T: t, env, open: 0, alpha: 1 };
    loose(k, t, false); put(); over(); k.net(P.sign, { ...base, H: 6, mid: [515, 930], pose: [515, 930, 1, 0], squash: [1 + .05 * hit * env, 1 - .06 * hit * env], face: 1, round2: env * turned(t), bend_: env * (9 * bump(t, OFF, OFF + .1, OFF + .2, OFF + .7) * Math.sin(t * 34) + 16 * bump(t, DOWN, DOWN + .08, DOWN + .15, DOWN + .8) * Math.sin((t - DOWN) * 26)) });
    const w = env * wing(t), tip = env * (f * .46 * Math.cos(wings(t)[0] * 6.2832) * (1 - glide(t)) - .35 * bump(t, 1.72, 1.83, SLAP + .02, SLAP + .3) + .05 * Math.sin(t * 2)), crouch = env * (18 * bump(t, 2.28, 2.56, 2.64, OFF + .06) + 20 * bump(t, DOWN - .04, DOWN + .06, DOWN + .12, DOWN + .5)), down = 18 * hit * env, stuff = { ...base, H: 3, tip_: tip, wind_: env * (f * 1.1 + .7 * bump(t, SLAP, SLAP + .1, SLAP + .2, SLAP + .7)), grip: env * (1 - f) * ease(t, 2.3, 2.5) * (1 - ease(t, DOWN + .2, DOWN + .5)), crouch };
    const shoulder = (sx: number, sy: number) => { const X = (sx - FEET[0]) * side, Y = sy - FEET[1] + crouch * 1.1; return [FEET[0] + dx + X * Math.cos(lean) - Y * Math.sin(lean), FEET[1] + dy + down + X * Math.sin(lean) + Y * Math.cos(lean)]; }, other = ease(t, OFF - .2, OFF + .02) * (1 - ease(t, DOWN + .02, DOWN + .24)) * env;
    if (other > .02) { const [x, y] = shoulder(588, 296); over(); k.net(P.him, { ...stuff, mid: [436, 300], pose: [x, y, 1, lean], squash: [other * thin, 1], face: -face, flap: w, part: 1 }); }
    { const [x, y] = shoulder(436, 300); over(); k.net(P.him, { ...stuff, mid: [436, 300], pose: [x, y, 1, lean], squash: [thin, 1], face, flap: w, part: 1 }); }
    over(); k.net(P.him, { ...stuff, mid: FEET, pose: [FEET[0] + dx, FEET[1] + dy + down, 1, lean], squash: [thin, 1], face, flap: 0, part: 0 }); loose(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const flapAt = (a: number, how: number) => { wind(a, .34, { kind: "lowpass", tone: [[0, 420], [.4, 1250], [1, 300]], loud: [[.35, how]] }); thud(a + .1, 84, 52, .12, how * .5); };
    const clack = (a: number, how: number) => thud(a, 330, 250, .05, how);
    say(17, 1.0, .45, 1); flapAt(SLAP - .1, .55); wind(SLAP, 1.1, { kind: "highpass", tone: [[0, 2200], [1, 3000]], loud: [[.2, .11]] }); thud(OFF, 190, 60, .2, .6); wind(OFF, .5, { kind: "bandpass", tone: [[0, 300], [1, 1500]], loud: [[.3, .3]], q: 1 }); say(17, OFF + .1, .7, 1.04);
    for (const a of [2.95, 3.3, 3.7, 4.05, 5.85, 6.15, 6.5, 6.8, 7.1]) flapAt(a, .36); for (let i = 0, a = OFF + .1; a < DOWN - .1; i++) { clack(a, .05 + .05 * bump(a, 4.8, 5.6, 6.6, 7.4)); a += .30 - .15 * bump(a, 4.8, 5.8, 6.6, 7.5); }
    wind(4.1, 1.9, { kind: "bandpass", tone: [[0, 400], [.6, 1400], [1, 500]], loud: [[.6, .42]], q: .7, pan: [-.7, .7] }); say(17, 6.35, .5, 1.1); wind(7.2, .4, { kind: "lowpass", tone: [[0, 400], [1, 1500]], loud: [[.8, .3]] });
    thud(DOWN, 130, 42, .4, .8); clack(DOWN + .02, .4); clack(DOWN + .14, .2); wind(DOWN, 1, { kind: "highpass", tone: [[0, 2000], [1, 3000]], loud: [[.12, .15]] }); flapAt(8.4, .16); flapAt(8.66, .16); say(17, 8.5, .4, 1);
  },
}), 1.34, 2.2);
