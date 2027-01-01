// Gimmighoul, Paradox Rift 198. Its attack is "Continuous Coin Toss": a coin is tossed until it comes down the wrong way. Arms folded, it lets them fly with a nod: one, two, four, eight, and then all there are. It does not stop when they reach its chin. The light goes out; only its two gold glasses still shine. And then it rains gold.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, quicker } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.8, MID = [367, 560], LAST = 6.35, OUT = 6.62, BURST = 7.85;
/** The chest hops a little whenever something falls into it, and its coins with it. */
const GIVE = "vec2 give(vec2 p){ float k=smoothstep(60.,72.,p.x)*smoothstep(682.,668.,p.x)*smoothstep(225.,300.,p.y); float h=(868.-p.y)/600.; p.y-=k*hop*h*16.; p.x+=k*hop*h*5.*sin(T*33.); return p; }";
const LAND = landOf(CARD, 30, `uniform float hop, dark_, shine; ${GIVE}`, `
  vec3 c=land(give(p)); vec2 a=p-vec2(332.,395.), b=p-vec2(404.,395.); float near=exp(-min(length(a),length(b))/85.)+.5*exp(-min(length(a),length(b))/30.); vec3 deep=c*vec3(.13,.11,.23)+vec3(.012,.006,.03); deep+=c*vec3(1.15,.85,.30)*near*shine; c=mix(c,deep,dark_); return c*(1.+.04*shine*(1.-dark_));`, "vec3(.95,.76,.16)");
const HIM: Shader = figureOf([274.23, 317.69, 187.31, 320.77], "uniform float hop, dark_, shine, nod;", `
  float head=smoothstep(492.,455.,b.y), arms=smoothstep(560.,520.,b.y)*smoothstep(470.,490.,b.y); p=turn(p,vec2(367.,478.),head*nod); p.y+=arms*1.6*sin(T*2.4)*env;`, `
  vec2 g1=own-vec2(332.,395.), g2=own-vec2(404.,395.); float r=min(length(g1),length(g2)), glass=smoothstep(24.,21.,r)*smoothstep(.30,.50,c.r); vec3 deep=c.rgb*vec3(.13,.11,.23)+vec3(.012,.006,.03)+c.rgb*vec3(1.0,.80,.42)*exp(-max(0.,r-18.)/34.)*shine*.8; vec3 lit=min(vec3(1.),c.rgb*1.12+vec3(.10,.08,.0)); c.rgb=mix(c.rgb,mix(deep,mix(c.rgb*.4,lit,shine),glass),dark_);
  c.a*=1.-texture(M,(give(w)-30.)/vec2(674.,842.)).g;`, GIVE);

/** From where they come, when it wants all of them: off the piles on the floor and along the walls. */
const PILES = [[168, 745], [150, 798], [180, 835], [610, 735], [650, 790], [560, 862], [640, 850], [60, 300], [90, 480], [660, 260], [680, 470], [80, 640]];
const LEFT = [0, 1, 2, 7, 8, 11], RIGHT = [3, 4, 5, 6, 9, 10];
/** Every toss: [when, how high, from, to, how long]. */
const TOSSES: number[][] = [[1.3, 300, 360, 360, .95], ...[0, 1].map((i) => [2.35 + .05 * i, 285, 330 + 80 * i, 410 - 80 * i, .85]), ...[0, 1, 2, 3].map((i) => [3.45 + .05 * i, 270 + 30 * (i % 2), 265 + 68 * i, 250 + 76 * i, .8]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [4.25 + .035 * i, 250 + 60 * rnd(i), 220 + 42 * i, 215 + 44 * i, .75])];
const N = 84, HEAP = Array.from({ length: N }, (_, i) => { const u = (i + .5) / N, y = 560 - 136 * u ** .9, half = 192 * (1 - u) ** .62 + 62, side = i % 2 ? 1 : -1, x = 367 + side * half * (i % 5 === 0 ? .12 : .05 + .95 * rnd(i + 20)) * (u > .86 ? .8 : 1); return { x, y: y + 10 * (rnd(i + 40) - .5), at: mix(4.95, LAST - .1, u ** .8), kind: [1, 2, 1, 2, 1, 2, 1][i % 7], turn: (rnd(i + 60) - .5) * (i % 2 ? .9 : .5), from: PILES[(side < 0 ? LEFT : RIGHT)[i % 6]], long: .5 + .12 * rnd(i + 80) }; }), R = 29;
const dark = (t: number) => ease(t, OUT, OUT + .12) * (1 - ease(t, BURST - .02, BURST + .12)), shine = (t: number) => { const on = ease(t, OUT + .3, OUT + .5), wink = bump(t, 7.24, 7.33, 7.36, 7.45); return on * (1 - wink) * (.85 + .15 * Math.sin(t * 9) + .5 * ease(t, 7.5, BURST)) * (1 - ease(t, BURST + .3, 9)); };
const lit = (t: number, x: number, y: number) => { const d = dark(t), r = Math.min(Math.hypot(x - 332, y - 395), Math.hypot(x - 404, y - 395)), g = Math.exp(-r / 85) * shine(t); return [mix(1, .13 + 1.05 * g, d), mix(1, .11 + .8 * g, d), mix(1, .23 + .3 * g, d)]; };
const LANDS = [...TOSSES.map(([a, , , , d]) => a + d), LAST, ...[5.4, 5.7, 6]], hops = (t: number) => Math.min(1.3, LANDS.reduce((s, a) => s + .55 * bump(t, a - .02, a + .1, a + .12, a + .38), 0)) * (t > 4.9 && t < LAST - .05 ? .5 : 1) + .35 * ease(t, 7.4, BURST) * (1 - ease(t, BURST, BURST + .1)) * (.5 + .5 * Math.sin(t * 50)) + 1.3 * bump(t, BURST, BURST + .07, BURST + .12, BURST + .5);
/** What would fall past its face falls behind it. */
const near = ([, , x0, x1]: number[]) => Math.min(Math.abs(x0 - 367), Math.abs(x1 - 367)) < 95;
/** Up and down again, turning over on the way. */
function toss(k: Kit, t: number, [a, up, x0, x1, long]: number[], i: number) { const h = (t - a) / long; if (h <= 0 || h >= 1) return; const x = mix(x0, x1, h), y = 556 - up * 4 * h * (1 - h); fly(k, 1, x, y, R + 1, .15 * Math.sin(i), ease(h, 0, .05) * (1 - ease(h, .95, 1)), Math.cos(h * Math.PI * 2 * (i ? 4 : 5))); }
function coins(k: Kit, t: number, behind: boolean) {
  k.clear(); if (behind) { TOSSES.forEach((q, i) => { if (near(q)) toss(k, t, q, i); }); put2(k, t, true); rain(k, t, true); return; }
  put2(k, t, false); TOSSES.forEach((q, i) => { if (!near(q)) toss(k, t, q, i); });
  { const h = (t - LAST + .62) / .62; if (h > 0 && t < BURST) { const y = h < 1 ? -10 + 340 * h * h : 330 - 46 * 4 * Math.max(0, Math.min(1, (h - 1) * 2.2)) * (1 - Math.min(1, (h - 1) * 2.2)), on = Math.min(1, Math.max(0, (h - 1) * 2.2)); fly(k, on >= 1 ? 0 : 1, 372, y, R + 1, on >= 1 ? 0 : 0, 1, on >= 1 ? 1 : Math.cos(h * 12), lit(t, 372, y)); } } // the last one comes down on its head
  rain(k, t, false);
}
/** And then it rains gold, past its face behind it. */
function rain(k: Kit, t: number, behind: boolean) {
  for (let i = 0; i < 120; i++) {
    const h = t - BURST - .05 - 1.0 * rnd(i + 300) ** 1.3, v = 250 + 160 * rnd(i + 301); if (h < 0) continue; const x = 50 + 634 * rnd(i + 302) + 14 * Math.sin(h * 4 + i), y = -20 + v * h + 420 * h * h; if (y > 910 || (Math.abs(x - 367) < 118 && y < 600) !== behind) continue; fly(k, 1 + i % 2, x, y, 19 + 13 * rnd(i + 303), i + h * 2, 1, Math.cos(h * 11 + i), [1.06, 1.05, 1]); }
}
function put2(k: Kit, t: number, behind: boolean) {
  const g = t - BURST; HEAP.forEach((c, i) => { const back = i % 7 === 0 && i < N * .6; if (back !== behind) return; const h = (t - c.at + c.long) / c.long; if (h <= 0) return; let x = c.x, y = c.y, flip = 1, turn = c.turn, alpha = 1;
    if (h < 1) { const q = h; x = mix(c.from[0], c.x, q); y = mix(c.from[1], c.y, q) - (190 + 90 * rnd(i + 90)) * 4 * q * (1 - q) * .8; flip = Math.cos((1 - q) * Math.PI * 4); alpha = ease(q, 0, .08); turn *= q; if (c.from[1] > 600) alpha *= 1; }
    else { const s = t - c.at; y += 4 * Math.exp(-s * 9) * Math.sin(s * 40) - 3 * ease(t, 7.4, BURST) * Math.abs(Math.sin(t * 45 + i)) * (g < 0 ? 1 : 0); }
    if (g > 0) { const a = Math.atan2(c.y - 640, c.x - 367) + .5 * (rnd(i + 110) - .5), v = 620 + 620 * rnd(i + 111), s = (1 - Math.exp(-g * 1.3)) / 1.3; x += Math.cos(a) * v * s; y += Math.sin(a) * v * s + 760 * g * g; flip = Math.cos(g * (9 + 6 * rnd(i + 112))); turn += g * 3 * (i % 2 ? 1 : -1); if (y > 920) return; }
    if (g > 0 || h < 1) { const dx = x - 368 || .1, dy = y - 388 - leap(t), d = Math.hypot(dx, dy) || 1, n = d < 190 ? (d ** 4 + 84 ** 4) ** .25 / d : 1, w = 1 - ease(h, .8, 1) * (g > 0 ? 0 : 1); x += dx * (n - 1) * w; y += dy * (n - 1) * w; } fly(k, c.kind, x, y, R * Math.sqrt(alpha), turn, 1, flip, lit(t, x, y)); });
}
const jump = path([[0, 0], [BURST - .25, 0], [BURST - .04, 14], [BURST + .14, -50], [BURST + .34, -28], [BURST + .5, 8], [BURST + .66, -16], [BURST + .82, 0], [END, 0]]), leap = (t: number) => jump(t)[0];
const shots = (w: number) => (w < 1 ? [[.95, 366, 420, 384], [3, 366, 410, 384], [5, 366, 420, 384], [6.6, 367, 410, 384], [7.7, 367, 405, 384], [8.3, 366, 420, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 400, 648], [2, 366, 390, 654], [4.6, 366, 394, 654], [5.6, 366, 420, 654], [6.6, 366, 408, 654], [7.7, 366, 400, 654], [8.3, 366, 390, 654], [END - 2, 366, 410, 654]]);

export const gimmighoul198 = quicker(young({
  end: END, top: 30, shots, quake: (t) => { const g = t - BURST; return g > 0 && g < .8 ? .5 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 999, bits: 3, programs: { land: LAND, him: HIM },
  land: (t, env) => ({ hop: env * hops(t), dark_: env * dark(t), shine: env * shine(t) }),
  draw: (k, t, { env, over, put }) => {
    coins(k, t, true); put(); const nods = [1.22, 2.27, 3.37, 4.17, 4.85].reduce((s, a) => s + bump(t, a - .2, a, a + .08, a + .42), 0), y = env * leap(t), duck = env * (8 * nods + 7 * bump(t, LAST - .02, LAST + .1, LAST + .14, LAST + .42)), breath = env * .009 * Math.sin(t * 2.4);
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [MID[0] + env * 2.5 * Math.sin(t * 46) * ease(t, 7.45, BURST) * (t < BURST ? 1 : 0), MID[1] + y + duck, 1, env * (.018 * Math.sin(t * 1.5) * (1 - dark(t)))], squash: [1 - breath + .0008 * y, 1 + breath - .0012 * y - .022 * nods * env], face: 1, T: t, env, open: 0, alpha: 1, hop: env * hops(t), dark_: env * dark(t), shine: env * shine(t), nod: env * (.11 * nods * (t > 2 && t < 3 || t > 4 && t < 4.5 ? -1 : 1) + .05 * bump(t, LAST, LAST + .12, LAST + .18, LAST + .4)) }); coins(k, t, false); put();
  },
  score: ({ wind, thud, say }) => {
    const ting = (a: number, f: number, how: number) => { thud(a, f, f * 1.002, .55, how); thud(a, f * 2.76, f * 2.75, .28, how * .45); }, clink = (a: number, i: number, how: number) => { ting(a, 1180 + 170 * (i % 5), how); thud(a, 240, 160, .04, how * .8); };
    say(999, .95, .4, 1); TOSSES.forEach(([a, , , , d], i) => { ting(a, 1560 + 90 * (i % 4), i < 3 ? .10 : .05); clink(a + d, i, i < 3 ? .14 : .07); }); HEAP.forEach((c, i) => { if (i % 3 === 0) clink(c.at, i, .055); }); wind(4.5, 1.9, { kind: "highpass", tone: [[0, 3800], [1, 4600]], loud: [[.5, .08], [.9, .11]] });
    ting(LAST, 2090, .16); thud(OUT, 420, 150, .09, .35); wind(OUT, 1.25, { kind: "lowpass", tone: [[0, 260], [1, 420]], loud: [[.3, .12], [.95, .26]] }); [OUT + .36, 7.44].forEach((a, i) => { ting(a, [784, 988][i], .09); }); for (let i = 0; i < 9; i++) thud(7.42 + i * .05, 95 + 6 * i, 70, .05, .14 + .03 * i);
    thud(BURST, 130, 44, .4, .75); say(999, BURST + .02, .8, 1.08); wind(BURST, 1.9, { kind: "highpass", tone: [[0, 3600], [1, 4800]], loud: [[.1, .22], [.6, .13]] }); for (let i = 0; i < 26; i++) clink(BURST + .12 + i * .062 + .03 * rnd(i), i + 2, .07 * (1 - i / 40)); say(999, 9.15, .4, 1);
  },
}), 1.9, 4.7, 0.75);
