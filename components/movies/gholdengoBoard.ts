// Gholdengo ex, Prismatic Evolutions 164: Coin Bonus, Make It Rain. High over a town, on a board of gold, with coins all round. It pushes off and is away: down among the towers, behind one, behind the next, a small gold thing with a white tail, and up again and back to us. Then the coins line up as a rail through the sky, and it grinds along on them, up the ramp at the end, and off; the board turns over twice under its feet, high up; and when it comes down on it, it rains money.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { bitsOf, figureOf, landOf } from "./hand";
import { jointed, reach, skeleton, type Bone, type Hold } from "./joints";
import { actor } from "./troupe";
import { CARD, clear, fly, young } from "./young";

const END = 10.8, GO = 1.5, RAIL = 4.05, RAMP = 5.45, HIGH = 5.95, LANDS = 6.7;
const BONES: Record<string, Bone> = {
  board: { cut: [358.08,248.46,277.31,270.77,0.00444,0.00709,0.40056,0.62356], at: [495,390], to: [454,347] },
  armR: { cut: [415.77,299.62,117.69,51.15,0.00444,0.87511,0.17,0.1178], at: [425,338], to: [530,312], of: "body" },
  legB: { cut: [413.08,396.15,79.62,81.54,0.47333,0.63773,0.115,0.18778], at: [452,415], to: [433,452], of: "board" },
  pouch: { cut: [341.54,390.77,63.46,65.38,0.59278,0.63773,0.09167,0.15058], at: [396,425], to: [350,425], of: "body" },
  legF: { cut: [422.69,323.08,150.38,102.31,0.59333,0.00709,0.21722,0.23561], at: [438,396], to: [535,350], of: "body" },
  hair1: { cut: [359.23,174.23,82.69,55.0,0.82444,0.63773,0.11944,0.12666], at: [438,216], to: [365,200], of: "body" },
  hair4: { cut: [458.85,201.15,90.77,57.69,0.68889,0.63773,0.13111,0.13286], at: [464,229], to: [545,235], of: "body" },
  hair2: { cut: [401.92,132.69,61.15,95.0,0.38056,0.63773,0.08833,0.21878], at: [450,222], to: [428,135], of: "body" },
  hair3: { cut: [450.0,131.92,61.54,98.08,0.28722,0.63773,0.08889,0.22586], at: [460,222], to: [490,135], of: "body" },
  body: { cut: [362.31,212.31,124.23,215.77,0.40944,0.00709,0.17944,0.4969], at: [425,402], to: [440,215], of: "board" },
  armL: { cut: [202.69,309.62,192.69,100.0,0.00444,0.63773,0.27833,0.23029], at: [374,333], to: [215,360], of: "body" },
}, ORDER = Object.keys(BONES);
/** The rail: how high it is at a place, just now. In the end it goes up as a ramp. */
const railAt = (x: number, t: number) => 590 + 44 * Math.sin(x * .0105 + t * 3.1) + 18 * Math.sin(x * .021 - t * 2.2) - 260 * Math.pow(ease(t, RAMP - .5, RAMP), 2) * ease(x, 250, 640);
/** When, where the middle of the board is, how large it all is from there, and how far round. */
const free = path([[1.1, 495, 390, 1, 0], [GO - .1, 520, 410, 1, .12], [1.75, 470, 300, .92, -.18], [2.1, 560, 260, .56, .10], [2.45, 620, 430, .36, .95], [2.75, 500, 600, .30, 1.25], [3.05, 300, 590, .33, .35], [3.32, 196, 430, .40, -.50], [3.6, 330, 236, .50, -.40], [3.82, 346, 300, .68, .10], [RAIL, 330, 420, .84, .55], [RAMP, 520, 330, .92, -.10], [5.7, 506, 372, .84, .26], [HIGH, 480, 384, .84, .50], [6.3, 486, 410, .92, .42], [LANDS, 495, 470, 1.04, .30], [6.95, 498, 420, 1, .02], [7.3, 494, 376, 1, -.05], [7.8, 495, 390, 1, 0]]);
const rider = (t: number) => { const f = free(t), on = bump(t, RAIL - .08, RAIL + .12, RAMP - .05, RAMP + .12), x = 330 + 190 * ease(t, RAIL, RAMP) + 26 * Math.sin((t - RAIL) * 3), slope = Math.atan2(railAt(x + 50, t) - railAt(x - 50, t), 100), s = .88; return [mix(f[0], x, on), mix(f[1], railAt(x, t) - 62 * s, on), mix(f[2], s, on), mix(f[3], .70 + slope * .85, on)]; };
/** How high it is over its board. */
const air = (t: number) => bump(t, RAMP + .02, RAMP + .28, 6.08, 6.42), spin = (t: number) => 4 * Math.PI * ease(t, RAMP + .06, 6.28), crouch = (t: number) => bump(t, 1.2, GO - .08, GO, 1.72) + .8 * bump(t, RAIL - .1, RAIL + .06, RAIL + .12, RAIL + .5) + .8 * bump(t, RAMP - .4, RAMP - .1, RAMP - .05, RAMP + .1) + 1.25 * bump(t, LANDS - .04, LANDS + .07, LANDS + .14, 7.05);
const away = (t: number) => (t > 2.2 && t < 3.6 ? 1 : 0);
const shots = (w: number) => { const along: number[][] = []; for (let t = 1.45; t < 8; t += .15) { let x = 0, y = 0; for (let d = -4; d <= 4; d++) { const a = rider(t + d * .09); x += (a[0] - 75 * a[2]) / 9; y += (a[1] - (75 + 70 * air(t + d * .09)) * a[2]) / 9; } along.push(w < 1 ? [t, 366 + (x - 366) * .8, 430, 384] : [t, 367, y + 20 * bump(t, 2, 2.6, 3, 3.6), 654]); } return w < 1 ? [[.95, 400, 430, 384], ...along, [END - 2, 400, 430, 384]] : [[.95, 367, 330, 654], ...along, [END - 2, 367, 330, 654]]; };
const CITY = `vec2 city(vec2 p){ vec2 c0=vec2(366.,430.), v=(p-c0)/look_.z; float s_=sin(look_.w), c_=cos(look_.w); vec2 q=c0+vec2(v.x*c_+v.y*s_,-v.x*s_+v.y*c_)+look_.xy; return vec2(30.)+vec2(674.,842.)-abs(mod(q-vec2(30.),2.*vec2(674.,842.))-vec2(674.,842.)); }`;
const LAND = landOf(CARD, 30, `uniform vec4 look_; uniform float glow_, dots; ${CITY}`, `
  vec2 q=city(p); vec3 c=land(q);
  /* The stars that are painted there twinkle. */
  float white=smoothstep(.86,.97,min(c.r,min(c.g,c.b))); c=mix(c,mix(c,vec3(.30,.78,.97),.5),white*env*.8*(.5+.5*sin(T*9.+floor(q.x/60.)*2.1+floor(q.y/60.)*3.7)));
  /* Comic light from behind it: dots that grow. */
  vec2 g=fract(mat2(.707,.707,-.707,.707)*p/15.)-.5; float r=length(p-vec2(366.,360.)), on=glow_*(1.-smoothstep(60.,520.,r)); c=mix(c,vec3(1.,.90,.35),step(length(g),.72*on)*step(.01,on)); return c;`, "vec3(.10,.42,.60)");
/** Behind the houses it is behind them: they are in the mask, and turn as the town turns. */
const GUY = jointed("uniform float behind, under; uniform vec4 look_;", "c.a*=1.-behind*smoothstep(.4,.6,texture(M,(city(w)-30.)/vec2(674.,842.)).g); if(piece<.5) c.rgb*=mix(vec3(1.),vec3(.80,.70,.66),under);", CITY, 7);
const COINS = figureOf([30, 30, 673.85, 961.92], "uniform float wob;", "vec2 m_=floor((b-vec2(30.))/110.)*110.+85.; p+=env*wob*4.*vec2(sin(T*2.+b.y*.011),cos(T*2.3+b.x*.012));", "");
const TRAIL = figureOf([30, 481.15, 378.08, 391.92], "uniform float gone;", "p+=env*3.*vec2(sin(b.y*.06+T*6.),cos(b.x*.05+T*5.));", "float way=(own.x-30.)*.62+(872.-own.y)*.78; c.a*=smoothstep(-8.,8.,way-gone*580.+22.*ns(own*.05));");
const SMOKE = bitsOf("float an=atan(q.y,q.x), r_=length(q)*(1.10+.12*sin(an*5.+k.y*9.)+.07*sin(an*3.-k.y*17.)); a=smoothstep(1.,.95,r_); b=mix(vec3(.97,.99,1.),vec3(.62,.84,.97),smoothstep(.80,.84,r_)+step(abs(length(q-vec2(.18,.14))-.42),.055)*step(0.,q.x+q.y));");
const SHINE = bitsOf("float an=atan(q.y,q.x), r_=length(q), d_=r_*(1.+ (abs(fract(an/.7854+.5)-.5)*2.>.0?pow(1.-abs(fract(an/.7854)-.5)*2.,.5)*0.:0.)); float e_=pow(abs(q.x),.45)+pow(abs(q.y),.45); vec2 z_=mat2(.707,.707,-.707,.707)*q*1.7; float f_=pow(abs(z_.x),.45)+pow(abs(z_.y),.45); a=max(smoothstep(1.02,.96,e_),smoothstep(1.02,.96,f_)); b=c.rgb;");
function pose(t: number, env: number) {
  const a = rider(t), up = env * air(t), c = env * crouch(t), push = env * bump(t, GO - .12, GO + .1, GO + .2, GO + .6), turn = env * Math.max(-1, Math.min(1, (rider(t + .06)[3] - rider(t - .06)[3]) / .12 * .28)), carve = env * bump(t, GO + .2, 1.9, 3.7, RAIL), grind = env * bump(t, RAIL, RAIL + .2, RAMP - .2, RAMP), idle = env * Math.sin(t * 3.1), joy = env * bump(t, LANDS + .1, LANDS + .35, 7.5, 8.1);
  const st = { x: mix(495, a[0], env), y: mix(390, a[1], env), s: mix(1, a[2], env), r: env * a[3] }, off = [-.69 * 78 * up + .69 * 15 * c, -.72 * 78 * up + .72 * 15 * c], flick = (d: number) => { const s = t - d, v = crouch(s); return env * (v - crouch(s - .08)) * 1.1; };
  const holds: Record<string, Hold> = {
    board: { long: env > 0 && up > .001 || (t > RAMP && t < 6.3) ? mix(1, Math.cos(spin(t)), env) : 1 },
    body: { dx: off[0], dy: off[1], r: -env * a[3] * .55 * (1 - .5 * up) + .20 * c - .16 * push + .05 * idle + .10 * grind * Math.sin(t * 9), bend: -.16 * c + .20 * turn + .12 * up + .03 * idle },
    armL: { r: -.34 * push + .55 * up - .5 * c + .10 * idle + .34 * grind * Math.sin(t * 9 + 1) + .45 * carve * Math.sin(t * 5) + .6 * joy * Math.abs(Math.sin(t * 6)), bend: .22 * up - .12 * idle + .15 * env * Math.sin(t * 5.1) },
    armR: { r: -.15 * up + .30 * c + .10 * env * Math.sin(t * 2.7 + 1) - .30 * grind * Math.sin(t * 9 + 1.6) - .35 * carve * Math.sin(t * 5 + .7) - .5 * joy * Math.abs(Math.sin(t * 6 + .6)), bend: -.2 * up },
    pouch: { r: -.45 * up + .34 * c - .25 * turn + .07 * env * Math.sin(t * 4.3) + .14 * grind * Math.sin(t * 15) }, legB: { dx: off[0] * (up > 0 ? .92 : .4), dy: off[1] * (up > 0 ? .92 : .4), r: .45 * up },
  };
  [["hair1", .0], ["hair2", .05], ["hair3", .08], ["hair4", .12]].forEach(([n, d], i) => { const v = flick(d as number); holds[n as string] = { dx: [6, 1, -3, -8][i] * env, dy: [5, 9, 9, 4][i] * env, r: .9 * v * (i < 2 ? -1 : 1) * .5 - .35 * turn + (i - 1.5) * .20 * up + .07 * env * Math.sin(t * 5.3 + i * 1.1) + .12 * joy * Math.sin(t * 11 + i), bend: .30 * v - .55 * turn + (i - 1.5) * .16 * up + .09 * env * Math.sin(t * 5.3 + i * 1.1 - .9), wave: .08 * (carve + grind) }; });
  const before = skeleton(BONES, "board", st, holds), hip = before.inside("body", BONES.legF.at), foot = before.inside("board", BONES.legF.to), lift = 64 * up * st.s, bodyR = before.frame("body").r, nx = -.69 * Math.cos(st.r) + .72 * Math.sin(st.r), ny = -.69 * Math.sin(st.r) - .72 * Math.cos(st.r);
  holds.legF = env > 0 ? reach(BONES.legF, hip, [foot[0] + nx * lift, foot[1] + ny * lift], bodyR, st.s) : {};
  return skeleton(BONES, "board", st, holds);
}
function rail(k: Kit, t: number, env: number) {
  const on = ease(t, RAIL - .8, RAIL - .05), off = t - RAMP - .1, run_ = 640 * (t - 2); if (on <= 0 || off > .9) return;
  for (let i = -2; i < 24; i++) { const step = 34, n = Math.floor(run_ / step) + i, x = 30 + n * step - run_, q = rnd(n * 3.1), come = ease(on, .5 * (x - 30) / 700, .5 + .5 * (x - 30) / 700), fall = Math.max(0, off - .0006 * (x - 30)); if (x < -10 || x > 744) continue; fly(k, [1, 4, 6, 7][((n % 4) + 4) % 4], x, railAt(x, t) + (1 - come) * 420 * (q < .5 ? -1 : 1) + 900 * fall * fall - 160 * fall, 25 * ease(come, 0, .3), (q - .5) * .5 + 5 * (1 - come) + fall * 7 * (q - .5), env, come < 1 || fall > 0 ? Math.cos((1 - come + fall) * 8) : 1); }
}
/** The coins that come past: out of the town towards us, and in the end as rain. */
function rain(k: Kit, t: number, env: number, near: boolean, face: number[]) {
  for (let i = 0; i < 104; i++) { const q = rnd(i * 2.7), r = rnd(i * 9.3 + 2), a = i < 26 ? GO + .05 + i * .08 : LANDS - .45 + .98 * ((i - 26) / 78), life = i < 26 ? .95 : .9, s = (t - a) / life; if (s <= 0 || s >= 1 || (r > .58) !== near) continue; let x: number, y: number, size: number; if (i < 26) { const g = i * 2.4, z = 1 / (1.06 - s); x = 366 + Math.cos(g) * (22 + 22 * q) * z; y = 470 + Math.sin(g) * (22 + 22 * q) * z; size = 5.2 * z; } else { x = 40 + 655 * ((i * .618) % 1); y = -60 + 1000 * (s * .55 + s * s * .55); size = near ? 44 + 26 * q : 20 + 16 * q; } fly(k, i % 8, x, y, size * clear(x, y, face), q * 6.3 + (q - .5) * 7 * s, env, i % 3 ? Math.cos(s * (7 + 6 * q) + q * 6) : 1); }
}
/** Its white tail: puff behind puff from the end of the board, each as large as it was near. */
function wake(k: Kit, t: number) { for (let i = 0; i < 60; i++) { const a = Math.floor(t / .022) * .022 - i * .022, s = t - a; if (a < GO || a > 7.2 || s > .9 || (a > RAIL && a < LANDS) || (a > 3.12 && a < 3.5)) continue; const [x0, y0, z, r] = rider(a), q = rnd(Math.round(a / .022) * 1.7), lx = -112 * z, ly = 104 * z, x = x0 + lx * Math.cos(r) - ly * Math.sin(r), y = y0 + lx * Math.sin(r) + ly * Math.cos(r), far = away(a) ; k.bit(x + (-120 * s * (1 - far) + 16 * (q - .5)) * z, y + (70 * s * (1 - far) + 20 * (q - .5)) * z, z * (10 + 24 * Math.sin(Math.min(1, s / .9) * Math.PI) * (.6 + .5 * q)) * (1 - ease(s, .55, .9)), q * 6, 1, 1, 1, 1, 0, q); } }
function shine(k: Kit, t: number) {
  const grind = bump(t, RAIL, RAIL + .1, RAMP - .1, RAMP); if (grind > 0) for (let i = 0; i < 18; i++) { const a = Math.floor(t / .04) * .04 - i * .04, s = t - a, q = rnd(Math.round(a / .04) * 2.3); if (a < RAIL || s > .5) continue; const p = rider(a), x = p[0] - 40 - 330 * s - 30 * q, y = p[1] + 56 - 190 * q * s + 260 * s * s; k.bit(x, y, (9 + 17 * q) * (1 - s / .5) * grind, q * 2, 1, 1, .96, 1, 0, q); }
  const at = rider(t); for (let i = 0; i < 30; i++) { const q = rnd(i * 5.3), r = rnd(i * 3.1), s = t - LANDS - .12 * r, life = .55 + .35 * q; if (s <= 0 || s >= life) continue; const g = i * 2.4, d = 140 + 306 * (1 - Math.exp(-4 * s)), x = at[0] - 40 + Math.cos(g) * d, y = at[1] - 10 + Math.sin(g) * d; k.bit(x, y, (14 + 24 * r) * Math.sin((s / life) * Math.PI), q + s, 1, 1, 1, 1, 0, q); }
}
const town = (t: number, env: number) => { const a = rider(t); return [env * ((a[0] - 495) * .16 + 18 * Math.sin(t * 2)) * bump(t, GO, 2, 6.8, 7.8), env * (-60 * bump(t, RAMP, HIGH, HIGH + .1, LANDS) + 20 * bump(t, GO, 2, RAMP, HIGH)), 1 + env * (.20 * bump(t, GO, 2, 3.5, 4.1) + .34 * bump(t, 3.6, 4.2, 6.5, 7.7)), env * (-.16 * bump(t, GO, 2.1, 2.3, 2.9) + .14 * bump(t, 2.6, 3.2, 3.4, 4) + .09 * Math.sin(t * 2.6) * bump(t, 4, 4.4, 5, RAMP) + .2 * bump(t, RAMP, HIGH, 6.1, LANDS))]; };

export const gholdengoBoard = young({
  end: END, top: 30, shots, quake: (t) => .07 * bump(t, RAIL, RAIL + .2, RAMP - .1, RAMP) + .34 * bump(t, LANDS, LANDS + .04, LANDS + .1, 7.2), voice: 1000, bits: 8, more: { coins: 6, trail: 7 }, programs: { land: LAND, him: GUY, coins: COINS, trail: TRAIL, smoke: SMOKE, shine: SHINE },
  land: (t, env) => ({ look_: town(t, env), glow_: env * bump(t, LANDS - .3, LANDS + .1, 6.95, 7.7), dots: 0 }),
  draw: (k, t, { env, over, put }) => {
    const act = actor(k, t, env), guy = pose(t, env), [fx, fy] = guy.where("body", [445, 245]), face = [fx, fy, 88 * mix(1, rider(t)[2], env)], pass = 1 + 3.4 * Math.pow(ease(t, GO, 2.2), 1.6) * (1 - ease(t, 6.9, 8)), smoke = env * (ease(t, GO - .1, 1.95) * (1 - ease(t, 7.3, 8.1)));
    over(); act("trail", 7, [60, 980], [0, 0, 1, 0], { gone: smoke }); if (env > 0) { k.clear(); wake(k, t); k.bits(k.programs.smoke); over(); k.clear(); rain(k, t, env, false, face); rail(k, t, env); put(); over(); }
    guy.draw(k, "him", ORDER, { T: t, env, behind: env * away(t), under: env * (t > RAMP && t < 6.3 && Math.cos(spin(t)) < 0 ? 1 : 0), look_: town(t, env) });
    if (pass < 4.2) act("coins", 6, [390, 430], [0, 0, pass, .16 * (pass - 1) * (t < 4 ? 1 : -1)], { wob: 1 });
    if (env > 0) { k.clear(); rain(k, t, env, true, face); put(); over(); k.clear(); shine(k, t); k.bits(k.programs.shine); over(); }
  },
  score: ({ wind, thud, say }) => {
    const coin = (a: number, n = 0, how = .2) => { thud(a, 2100 + 130 * n, 2080 + 130 * n, .12, how); thud(a + .05, 2800 + 130 * n, 2780 + 130 * n, .3, how * .8); };
    thud(GO, 200, 90, .18, .5); wind(GO, 1, { kind: "bandpass", q: .5, tone: [[0, 500], [.4, 1300], [1, 500]], loud: [[.3, .55], [.9, .12]], pan: [0, .6] }); wind(2.4, 1, { kind: "bandpass", q: .5, tone: [[0, 400], [.5, 700], [1, 500]], loud: [[.5, .2]], pan: [.5, -.5] }); wind(3.3, .8, { kind: "bandpass", q: .5, tone: [[0, 500], [.7, 1400], [1, 700]], loud: [[.7, .55]], pan: [-.6, 0] }); say(1000, 1.75, .5, 1.1);
    for (let i = 0; i < 13; i++) coin(RAIL + i * .107, i % 5, .13); wind(RAIL, 1.4, { kind: "bandpass", q: .8, tone: [[0, 900], [1, 1700]], loud: [[.1, .35], [.95, .5]] }); wind(RAMP, .8, { kind: "bandpass", q: .5, tone: [[0, 1700], [1, 500]], loud: [[.1, .6]] }); [.2, .5, .75].forEach((d) => wind(RAMP + d, .2, { kind: "lowpass", tone: [[0, 300], [.5, 900], [1, 300]], loud: [[.5, .35]] })); say(1000, RAMP + .15, .6, 1.25);
    thud(6.34, 240, 140, .08, .35); thud(LANDS, 110, 44, .5, .9); wind(LANDS, 1, { kind: "lowpass", tone: [[0, 1600], [1, 200]], loud: [[.05, .7]] }); for (let i = 0; i < 24; i++) coin(6.35 + i * .078, (i * 3) % 8, .12);
  },
});
