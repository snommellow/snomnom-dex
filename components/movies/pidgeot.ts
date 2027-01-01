// Pidgeot ex, Obsidian Flames 225. Pidgey (207), Pidgeotto (208) and this card are by one artist, and on each of them there is the same bus stop sign, a few stops further on: 01, 04, 18.
// So the sign is what stays, and the world turns under it like the top of a wheel: back to the yellow grass, where Pidgey sit; one of them flies onto the sign, and each time the sign spins round its pole, number, country and bird are the next ones.
// All of it is cut out of the three cards: flat colours, one black line, nothing in between.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, beyond, frame, HOME as REST, landOf, layHome, quicker, slow, soften, unbound } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece as laid, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 14.3;
/* ---------- When ---------- */
const AWAY = 1.55, BACK = [1.95, 3.2], POP = 3.2, UP = 4.35, ON = 5.15, GREEN = [5.5, 6.3], BLUE = [7.6, 8.4], PASS = 10.36, GUST = 11.35, HOME_AT = END - 2.12;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [BACK[0], 360, 451, 382], [POP, 300, 451, 380], [UP, 420, 451, 378], [ON, 500, 451, 378], [GREEN[1], 480, 451, 384], [BLUE[0], 455, 451, 384], [BLUE[1], 420, 451, 384], [8.95, 300, 451, 384], [9.35, 250, 451, 384], [9.85, 400, 451, 384], [PASS, 380, 451, 378], [10.95, 440, 451, 384], [GUST, 367, 451, 380], [HOME_AT, 367, 451, 386]], .36)
  : soften([[.95, 367, 330, 880], [BACK[0], 367, 335, 880], [POP, 367, 330, 680], [UP - .12, 400, 326, 660], [UP + .42, 420, 275, 680], [ON + .02, 430, 385, 690], [GREEN[0], 425, 410, 700], [GREEN[1] + .12, 396, 380, 760], [6.95, 385, 345, 740], [BLUE[0] - .2, 385, 340, 760], [BLUE[1], 367, 300, 880], [8.9, 352, 300, 890], [9.35, 352, 310, 890], [9.9, 367, 345, 900], [PASS, 367, 370, 900], [10.8, 375, 320, 900], [GUST - .1, 367, 350, 900], [GUST + .45, 367, 350, 900], [HOME_AT, 367, 345, 890]], .34));
/** The places go on beside the card: how much of that is seen. */
const opened = (t: number) => ease(t, .5, 1) * (1 - ease(t, HOME_AT - .05, HOME_AT + .5));

/* ---------- The wheel ---------- */
const PIVOT = [367, 3000], EACH = .402;
/** Which country is on top: 0 yellow, 1 green, 2 blue. */
const wheel = (t: number) => (t < GREEN[0] ? 2 - 2 * ease(t, BACK[0], BACK[1]) : 2 - (1 - ease(t, GREEN[0], GREEN[1])) - (1 - ease(t, BLUE[0], BLUE[1])));
/** Where a place of country `k` is now, and how far it is tilted. */
const at = (k: number, x: number, y: number, t: number) => { const r = (k - wheel(t)) * EACH, dx = x - PIVOT[0], dy = y - PIVOT[1]; return [PIVOT[0] + dx * Math.cos(r) - dy * Math.sin(r), PIVOT[1] + dx * Math.sin(r) + dy * Math.cos(r), r]; };
const LANDS = beyond(landOf(CARD, 30, `uniform sampler2D O; uniform float wheel, rush; uniform vec4 gust_;
vec3 country(float k, vec2 q){ q=vec2(q.x<34.?68.-q.x:q.x>699.?1398.-q.x:q.x,clamp(q.y,31.,871.)); vec2 u=vec2((q.x-30.)/674.,(q.y-30.)/842.); return k>1.5?texture(L,clamp(u,.0008,.9992)).rgb:texture(O,vec2((clamp(u.x,.0008,.9992)+k)*.5,u.y)).rgb; }
vec3 turned(vec2 p, float g){ vec2 d=p-vec2(367.,3000.); float a=atan(d.x,-d.y)/${EACH}, f=a+g+.5, k=floor(f), r=-(k-g)*${EACH}; vec2 q=vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r))+vec2(367.,3000.);
  /* The black line between two countries, drawn by hand like all the others. */
  float e=min(fract(f),1.-fract(f))*${EACH}*length(d)+1.1*(ns(vec2(p.y*.05,3.))-.5); return mix(vec3(.045,.04,.05),country(mod(k+3.,3.),q),smoothstep(1.4,2.4,e)); }`, `vec2 q=p;
  if(gust_.w>0.||gust_.z!=0.){
    /* The wind bends the pales of the fence, and drives the clouds. */
    float c=p.x<360.?448.+(p.x-240.)*.39:p.x<520.?495.+(p.x-360.)*.66:p.x<600.?600.+(p.x-520.)*1.:680.+(p.x-600.)*1.2, h=clamp(c-p.y,0.,96.)*step(236.,p.x)*step(p.y,c);
    q.x-=gust_.z*h*(.8+.14*sin(p.x*.022-T*15.))*smoothstep(96.,70.,c-p.y); q.x-=gust_.w*(44.*smoothstep(152.,118.,p.y)*smoothstep(420.,340.,p.x)+34.*smoothstep(330.,250.,p.y)*smoothstep(430.,520.,p.x)*smoothstep(704.,640.,p.x));
  }
  vec3 c; if(abs(rush)<.004) c=turned(q,wheel); else { c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=turned(q,wheel+rush*((float(i)+.5+j*.9)/9.-.5)); c/=9.; } return c;`, "vec3(.04,.10,.17)", true));

/* ---------- Who, in places of their own cards ---------- */
const SHEET: [number, number] = [2048, 3952], MORE = `uniform sampler2D M; uniform vec4 seat_; uniform float wheel, each;
/* Who sits in the grass is behind the tufts in front; those turn with their country. */
float tuft(vec2 w){ float r=wheel; vec2 d=w-vec2(367.,3000.), q=vec2(d.x*cos(r)-d.y*sin(r),d.x*sin(r)+d.y*cos(r))+vec2(367.,3000.); if(q.y<seat_.x) return 0.; if(q.y>seat_.z) return 1.; return texture(M,clamp((q-30.)/vec2(674.,842.),.001,.999)).b; }`, LOOK = `if(seat_.y>0.) c.a*=1.-seat_.y*smoothstep(.35,.65,tuft(w)); if(w.y<30.) c.a=0.;`;
const rig = (cell: Cell, ways: [number, number, number][][], hang: [number, number, number?][]) => posesOf([rigOf(cell, ways)], hang, SHEET, LOOK, MORE);
const G: Cell = { part: [0, 0, 1686, 1146], at: [-117.7, -46.2], s: 1.872 }, W: Cell = { part: [0, 3122, 668, 517], at: [262.7, 212.7], s: 1.872 }, O: Cell = { part: [0, 2220, 1189, 894], at: [96.5, 114.2], s: 2.184 };
const PIDGEOT = rig(G, [
  [[362, 440, 80], [358, 385, 86], [358, 345, 72]], [[358, 330, 60], [355, 285, 62], [350, 240, 54]], [[372, 212, 28], [392, 168, 22], [394, 122, 14]],
  [[292, 395, 32], [210, 424, 46], [110, 470, 46], [10, 515, 46], [-100, 545, 40]], [[432, 302, 36], [492, 242, 50], [590, 190, 62], [690, 90, 70], [772, -12, 54]]], [[1, 1], [2, 1.1], [2, 1.15, 1], [1, 1.1], [1, 1.1]]);
const OTTO = rig(O, [
  [[520, 440, 74], [520, 360, 92], [515, 285, 66]], [[492, 240, 42], [488, 205, 48], [505, 168, 54]], [[458, 165, 18], [470, 138, 16], [478, 116, 10]],
  [[425, 310, 34], [340, 288, 60], [240, 270, 74], [120, 268, 74]], [[590, 398, 26], [612, 402, 22], [636, 402, 14]], [[468, 444, 30], [470, 474, 22], [470, 506, 26]], [[552, 444, 30], [552, 474, 22], [552, 506, 26]]], [[1, 1], [2, 1.15], [2, 1.15, 1], [2, 1.05], [0, 1.1], [0, 1.05], [0, 1.05]]);
const PIDGEY = rig(W, [
  [[430, 440, 52], [430, 385, 64], [430, 335, 56]], [[430, 312, 46], [430, 288, 48], [430, 250, 42]],
  [[380, 335, 20], [335, 285, 38], [288, 232, 36]], [[482, 335, 20], [528, 285, 38], [588, 232, 36]], [[404, 444, 16], [398, 462, 13], [387, 478, 18]], [[454, 444, 16], [460, 462, 13], [470, 478, 18]], [[478, 452, 14], [492, 462, 14], [505, 468, 14]]], [[1, 1], [2, 1.15], [2, 1.1], [2, 1.1], [0, 1.05], [0, 1.05], [0, 1]]);
/** The signs: each has its pole in the middle. */
const SIGNS = [
  { rig: rig({ part: [1197, 2220, 389, 806], at: [489.2, 488.9], s: 2.08 }, [[[582, 470, 200], [580, 640, 200], [576, 860, 200]]], [[1, 1]]), mid: [580, 640] },
  { rig: rig({ part: [0, 1154, 497, 1058], at: [396.2, 485.4], s: 2.08 }, [[[516, 470, 220], [516, 640, 220], [516, 980, 220]]], [[1, 1]]), mid: [516, 640] },
  { rig: rig({ part: [505, 1154, 442, 989], at: [565, 330.4], s: 2.86 }, [[[648, 340, 140], [624, 520, 140], [596, 660, 140]]], [[1, 1]]), mid: [624, 520] }];
const small = (part: [number, number, number, number], place: [number, number], [x0, y0, y1]: number[], line: number, when: number) => ({ rig: rig({ part, at: place, s: 2.08 }, [[[x0, y1, 120], [x0, (y0 + y1) / 2, 120], [x0, y0, 120]]], [[1, 1]]), mid: [x0, (y0 + y1) / 2], high: y1 - y0, line, when });
const SMALL = [
  small([676, 3122, 361, 444], [46.9, 261.9], [132, 272, 440], 350, .14), small([1351, 3122, 600, 392], [76.9, 616.9], [200, 625, 770], 705, .34), small([369, 3647, 257, 205], [206.9, 76.9], [265, 85, 165], 112, .5),
  small([0, 3647, 361, 298], [521.9, 101.9], [585, 108, 232], 196, .66), small([1181, 3647, 267, 142], [136.9, 808.8], [202, 815, 868], 868, .24)];
const TAIL = small([1045, 3122, 298, 438], [241.9, 444.6], [315, 452, 625], 556, .1);

/* ---------- The one Pidgey that goes ---------- */
const TOP = [581, 407];
const flight = path(soften([[UP, 430, 385], [UP + .22, 444, 282], [UP + .45, 502, 222], [ON - .13, 577, 352], [ON, TOP[0], TOP[1]]], .08));
/* ---------- Pidgeot: x, y and how near ---------- */
const leave = path([[AWAY, 358, 385, 1], [AWAY + .22, 372, 366, .96], [AWAY + .5, 300, 430, 1.18], [BACK[0] + .55, -60, 660, 1.75], [BACK[0] + .8, -420, 900, 2.1]]);
const AGAIN = 10.78, round = path(soften([[BLUE[0], 505, 250, .34], [8.0, 500, 232, .36], [BLUE[1], 430, 196, .42], [8.8, 276, 204, .4], [9.12, 184, 238, .44], [9.45, 232, 300, .56], [9.78, 400, 318, .76], [10.05, 500, 352, 1.08], [PASS - .06, 372, 480, 1.72], [PASS + .12, -180, 820, 2.3], [PASS + .32, -1400, 1480, 2.6], [AGAIN, -1400, 1480, 2.6]], .1)), again = path(soften([[AGAIN - .1, 1340, 120, .74], [AGAIN, 1340, 120, .74], [10.98, 800, 250, .84], [11.14, 520, 340, .96], [GUST - .06, 362, 376, 1.08], [GUST + .35, 360, 384, 1.1], [HOME_AT - .35, 358, 388, 1.02], [HOME_AT - .08, 358, 385, 1], [END, 358, 385, 1]], .08));
/** Once round over the bay, past us so near that one hears the wings, and back again from the other side. */
const arrive = (t: number) => (t < AGAIN ? round(t) : again(t));
const beat = (t: number, from: number, each: number, n: number) => { const p = (t - from) / each; return p < 0 || p > n ? 0 : -Math.sin(p * Math.PI * 2) * (p > n - 1 ? 1 : 1); };
/** The faces nothing flies over: as the movie goes on, wherever they are. */
let FACES: number[][] = [], SIDES = 0;
/** Flat pieces never fade: they come and go by their size. */
const piece = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a: number) => laid(k, x, y, size * (x < 30 || x > 704 ? SIDES : 1) * Math.sqrt(a) * FACES.reduce((m, [fx, fy, fr]) => m * ease(Math.hypot(x - fx, y - fy), fr, fr * 1.35), 1), turn, over, kind, a > .01 ? 1 : 0);
/** Out to the sides and up, where somebody comes out of the grass or comes down on it. */
function kick(k: Kit, t: number, at: number, x: number, y: number, wide: number, size: number, n: number, kinds: number[], seed: number) {
  const age = t - at; if (age < 0 || age > 1.7) return;
  for (let i = 0; i < n; i++) { const life = .6 + rnd(i + seed); if (age > life) continue; const p = age / life, side = rnd(i + seed + 1) * 2 - 1, v = 200 + 420 * rnd(i + seed + 2); piece(k, x + side * wide * .55 + side * wide * 3.2 * slow(age, 3), y - v * slow(age, 2.6) + 190 * age * age, size * (.6 + .7 * rnd(i + seed + 3)) * ease(age, 0, .08), i + age * 3 * side, age * 8 + i, kinds[i % kinds.length], 1 - ease(p, .7, 1)); }
}
const PIECES = piecesOf(200, 5, [1000, 200]);

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), g = wheel(t), rush = (wheel(t + .012) - wheel(t - .012)) * .55;
  const open = k.res[0] > k.res[1] ? opened(t) : 0, age = t - GUST, blow = age < 0 ? 0 : Math.exp(-age * 2.3) * ease(age, 0, .07) * (1 - ease(t, HOME_AT - .35, HOME_AT - .05)), first = bump(t, AWAY + .2, AWAY + .34, AWAY + .4, BACK[0] + .3) * .5, pass = t < PASS ? 0 : Math.exp(-(t - PASS) * 2.8) * ease(t, PASS, PASS + .1) * .7 * (1 - ease(t, GUST - .2, GUST));
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env: 0, vel, open, ink, whole, sheen, wheel: g, rush, gust_: [358, 385, blow * .5 + first * .6 - pass * .5 + .025 * env * Math.sin(t * 2.1) * (g > 1.99 ? 1 : 0), blow + first - .7 * pass + .05 * env * Math.sin(t * .9) * (g > 1.99 ? 1 : 0)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  FACES = [];
  SIDES = open;
  const alpha = 1 - whole, plain = { face: 1, alpha, open, M: 1, T: t, seat_: [0, 0, 999, 0], wheel: 0 };

  /* ---------- In the grass ---------- */
  if (g < .62) {
    const r = -(0 - g) * EACH;
    /** Down behind the tuft, and up again a little too far. */
    for (const [i, s] of [...SMALL, TAIL].entries()) {
      const due = POP + s.when * .9, p = clamp((t - due) / .42), up = t < due ? 0 : 1 - Math.exp(-7 * p) * Math.cos(p * 9) * (1 - p), duck = bump(t, UP + .02, UP + .1, UP + .2 + .05 * i, UP + .44 + .05 * i) * .42, look = .05 * Math.sin(t * 5 + i * 2) * up, [x, y, a] = at(0, s.mid[0], s.mid[1] + s.high * (1 - Math.min(1, up) + duck), t);
      if (up <= 0) continue; if (s !== TAIL) FACES.push([x, y - s.high * .24, 50]);
      s.rig.draw(k, programs.small, 0, 0, 0, { ...plain, pose: [x, y, 1 / 2.08, a], seat_: [s.line, 1, [513, 847, 283, 311, 999, 671][i], 0], wheel: r }, (_, j) => (s === TAIL ? .22 * Math.sin(t * 13) * up : j === 2 ? look + .06 * duck : 0));
    }
  }
  /* ---------- The sign ---------- */
  const turnA = ease(t, GREEN[0], GREEN[1]), turnB = ease(t, BLUE[0], BLUE[1]), back = ease(t, BACK[0], BACK[1]);
  // How far round its pole it is, which number that shows, and where it stands.
  const [who, next, round, go] = t < GREEN[0] - .05 ? [2, 0, back * 7 * Math.PI, back] : t < BLUE[0] - .05 ? [0, 1, turnA * 3 * Math.PI, turnA] : [1, 2, turnB * 3 * Math.PI, turnB];
  const half = t < GREEN[0] - .05 ? 7 : 3, done = round > (half * Math.PI) / 2, face = Math.cos(done ? round - half * Math.PI : round), now = done ? next : who;
  const from = SIGNS[who].mid, to = SIGNS[next].mid, hit = bump(t, ON - .01, ON + .06, ON + .1, ON + .34) - .5 * bump(t, ON + .12, ON + .24, ON + .28, ON + .5), sit = now === 0 && g < .5 ? 1 : 0;
  const size = now === 2 ? mix(1.55, 1, done ? ease(go, .5, 1) : 1 - ease(go, 0, .5)) : 1, tip = now === 2 ? mix(-.42, 0, done ? ease(go, .55, 1) : 1 - ease(go, 0, .45)) : 0, rattle = age < 0 ? pass * (Math.sin((t - PASS) * 15) * .13 - .2) : blow * Math.sin(age * 21) * .2 + .22 * blow;
  const sx = mix(from[0], to[0], go), sy = mix(from[1], to[1], go) + 9 * hit + 10 * Math.sin(Math.min(1, go) * Math.PI) * 0;
  const sign = () => SIGNS[now].rig.draw(k, programs.sign, 0, 0, 0, { ...plain, pose: [sx, sy, size / [2.08, 2.08, 2.86][now], tip + rattle + .018 * hit], face: Math.abs(face) < .03 ? .03 : face, seat_: [800, sit, 999, 0], wheel: g * EACH }, (_, j) => (j === 2 ? -rattle * .9 : 0));
  sign();

  /* ---------- Pidgey ---------- */
  const spinning = t >= GREEN[0] - .05 && t < BLUE[0] - .05;
  if (t > POP - .1 && t < GREEN[1] && !(spinning && done)) {
    const p = clamp((t - POP - .5) / .5), up = t < POP + .5 ? 0 : 1 - Math.exp(-6.5 * p) * Math.cos(p * 9) * (1 - p), crouch = bump(t, UP - .26, UP - .05, UP - .03, UP + .1), fly = t > UP, land = bump(t, ON - .03, ON + .07, ON + .1, ON + .36), flap = fly ? (t < ON ? Math.sin((t - UP) * 23) * (1 - ease(t, ON - .12, ON)) : .5 * Math.sin((t - ON) * 20) * (1 - ease(t, ON, ON + .35))) : .16 * Math.sin(t * 11) * up * ease(t, POP + .9, POP + 1.1) * (1 - crouch);
    const [fx, fy] = fly ? flight(t) : [430, 385 + 150 * (1 - Math.min(up, 1)) + 26 * crouch], [x, y, a] = fly ? [fx + (spinning ? sx - from[0] : 0), fy + 9 * hit, 0] : at(0, fx, fy, t), fold = spinning ? ease(t, GREEN[0], GREEN[0] + .22) : 0;
    if (up > 0) FACES.push([x, y - 95, 58]); if (up > 0) PIDGEY.draw(k, programs.pidgey, 0, 0, 0, { ...plain, pose: [x, y + 5 * land, (1 + .03 * (Math.max(up, 1) - 1)) / W.s, a + (fly ? .22 * bump(t, UP + .1, UP + .4, UP + .45, ON - .05) : 0)], face: spinning ? (Math.abs(face) < .03 ? .03 : face) : 1, seat_: [330, fly && t > UP + .4 ? 0 : 1, fly ? 490 : 474, 0], wheel: g * EACH },
      (l, j) => (l === 1 ? (j === 1 ? 1 : .4) * (.05 * Math.sin(t * 3.4) * (1 - land) + .05 * land) : l === 2 ? (j === 1 ? 1 : .55) * (.5 * flap - .75 * fold - .3 * crouch) : l === 3 ? (j === 1 ? 1 : .55) * (-.5 * flap + .75 * fold + .3 * crouch) : l > 3 && l < 6 ? (fly && t < ON - .08 ? (l === 4 ? .5 : -.35) * bump(t, UP + .05, UP + .2, ON - .2, ON - .05) : 0) : 0));
  }
  /* ---------- Pidgeotto ---------- */
  const launch = t >= BLUE[0] - .05;
  if ((spinning && done) || (launch && !done)) {
    const land = bump(t, GREEN[1] - .06, GREEN[1] + .08, GREEN[1] + .12, GREEN[1] + .4), crouch = bump(t, BLUE[0] - .34, BLUE[0] - .08, BLUE[0] - .05, BLUE[0] + .1), wave = Math.sin((t - 6.5) * 10.5) * bump(t, 6.5, 6.75, 7.1, 7.3), rise = launch ? ease(t, BLUE[0], BLUE[0] + .42) : 0, fold = spinning ? 1 - ease(t, GREEN[1] - .3, GREEN[1] + .1) : ease(t, BLUE[0] + .05, BLUE[0] + .25);
    const x = 520 + sx - 516, y = 360 + (sy - 640) * (launch ? 1 - rise : 1) + 9 * land + 15 * crouch - 120 * rise, spun = Math.abs(face) < .03 ? .03 : face;
    FACES.push([x - 25 * spun, y - 160, 78]); OTTO.draw(k, programs.otto, 0, 0, 0, { ...plain, pose: [x, y, 1 / O.s, 0], face: spun }, (l, j) => (l === 0 ? (j === 2 ? .05 * crouch - .04 * bump(t, 6.4, 6.7, 7.1, 7.3) : 0) : l === 1 ? (j === 1 ? -.12 : -.03) * bump(t, 6.4, 6.7, 7.1, 7.3) + .1 * crouch + .03 * env * Math.sin(t * 2.6) : l === 2 ? .2 * Math.sin(t * 9) * (land + .35 * env) : l === 3 ? [0, .62, .34, .26][j] * wave - (j === 1 ? 1 : .35) * (.72 * fold + .25 * crouch) + .03 * env * Math.sin(t * 2.2) : l === 4 ? .18 * Math.sin(t * 8) * (Math.abs(wave) + land) : (launch && j > 0 ? (l === 5 ? .3 : .3) * rise * (j === 1 ? 1 : .6) : 0)));
  }
  /* ---------- Pidgeot ---------- */
  const going = t < BACK[0] + .8, coming = launch && done;
  const wind = (x: number, y: number, n: number, seed: number, from_: number, much: number, kinds: number[], dir?: number) => { const a_ = t - from_; if (a_ < 0 || a_ > 2) return; for (let i = 0; i < n; i++) { const life = .7 + 1.1 * rnd(i + seed); if (a_ > life) continue; const a = dir === undefined ? rnd(i + seed + 1) * Math.PI * 2 : dir + (rnd(i + seed + 1) - .5) * 1.2, v = (240 + 620 * rnd(i + seed + 2)) * much, d = 90 * rnd(i + seed + 6) + v * (1 - Math.exp(-a_ * 2.6)) / 2.6; piece(k, x + Math.cos(a) * d * 1.25 + 24 * Math.sin(a_ * 4 + i), y + Math.sin(a) * d * .8 + 70 * a_ * a_ + 16 * Math.sin(a_ * 6 + i), (11 + 12 * rnd(i + seed + 3)) * ease(a_, 0, .08), a + a_ * 3.4 * (rnd(i) - .5) * 2, a_ * (3 + 5 * rnd(i + 5)) + i, kinds[i % kinds.length], 1 - ease(a_, life * .78, life)); } };
  if (going || coming) {
    const [x, y, s] = going ? (t < AWAY ? [358, 385, 1] : leave(t)) : arrive(t), ready = going ? bump(t, 1.02, 1.3, 1.34, AWAY + .1) : 0, flap = going ? .9 * ready - 1.25 * bump(t, AWAY + .02, AWAY + .24, AWAY + .3, AWAY + .6) + .5 * bump(t, AWAY + .35, AWAY + .7, AWAY + .8, AWAY + 1.1)
      : Math.sin((t - BLUE[1]) * 13) * .8 * (1 - ease(t, 8.7, 8.95)) + .34 * bump(t, 8.8, 9.05, 9.2, 9.42) + Math.sin((t - 9.4) * 11.4) * .7 * bump(t, 9.36, 9.5, 9.8, 10) + .62 * bump(t, 9.9, 10.14, PASS - .1, PASS + .06) - .9 * bump(t, PASS - .06, PASS + .1, PASS + .2, PASS + .34) + Math.sin((t - AGAIN) * 15) * .5 * bump(t, AGAIN, AGAIN + .06, 10.98, 11.08) + 1.05 * bump(t, 11.0, GUST - .16, GUST - .12, GUST + .04) - 1.15 * bump(t, GUST - .08, GUST + .07, GUST + .16, GUST + .6) + .3 * bump(t, GUST + .35, GUST + .62, GUST + .66, HOME_AT - .1);
    const idle = env * Math.sin(t * 2.4) * .035 * (going ? 1 - ready : 1 - ease(t, HOME_AT - .5, HOME_AT - .1)), lean = going ? -.16 * ease(t, AWAY + .25, AWAY + .8) : clamp((arrive(t + .03)[0] - arrive(t - .03)[0]) / .06 / (900 + 900 * arrive(t)[2]), -.34, .34) * ease(t, BLUE[1], BLUE[1] + .3) * (1 - ease(t, GUST - .22, GUST + .02)) - .05 * bump(t, GUST - .05, GUST + .1, GUST + .2, HOME_AT - .15), fast = going ? ease(t, AWAY, AWAY + .4) : 1 - ease(t, GUST + .2, HOME_AT - .1);
    FACES.push([x, y - 70 * s, 92 * s]); PIDGEOT.draw(k, programs.geot, 0, 0, 0, { ...plain, pose: [x, y, s / G.s, lean], face: coming && go < 1 ? (Math.abs(face) < .03 ? .03 : face) : 1 },
      (l, j) => (l === 1 ? (j === 1 ? .6 : .3) * (.04 * env * Math.sin(t * 1.7) * (1 - fast) - .1 * Math.max(0, flap) * .6) : l === 2 ? (.2 * Math.sin(t * 15 - j * .9) * fast + .09 * env * Math.sin(t * 4 - j) * (1 - fast) + .3 * blow) * (going || t < HOME_AT - .1 ? 1 : 0) : l === 3 ? [0, .34, .24, .2, .17][j] * (flap + idle * 4) : l === 4 ? -[0, .34, .24, .2, .17][j] * (flap + idle * 4) : 0));
  }
  /* ---------- What flies ---------- */
  k.clear();
  if (t < 4) wind(300, 470, 26, 20, AWAY + .24, .8, [0, 1, 2, 0], -.5);
  kick(k, t, POP + .48, 430, 372, 90, 14, 16, [3, 4], 60); SMALL.forEach((s, i) => kick(k, t, POP + s.when * .9, s.mid[0], s.line + 8, 44, 11, 7, [3, 4, 3], 90 + 9 * i)); kick(k, t, UP, 430, 365, 110, 15, 26, [3, 4, 1, 3], 200); kick(k, t, ON, 581, 496, 50, 12, 10, [0, 1, 2], 240);
  if (t > GREEN[0] + .2 && t < BLUE[0]) wind(540, 330, 30, 300, GREEN[0] + .4, .7, [0, 1, 2, 3]);
  if (t > 6.5 && t < 9) wind(260, 330, 18, 400, 6.72, .42, [0, 1, 2], Math.PI * .8);
  if (t > BLUE[0]) wind(505, 300, 34, 500, BLUE[0] + .38, .75, [0, 1, 2, 0]);
  wind(540, 400, 54, 900, PASS + .02, .62, [0, 1, 2, 0, 3], Math.PI * .88); wind(560, 210, 16, 960, AGAIN + .12, .6, [0, 1, 2], Math.PI * .8);
  // The one great beat of its wings: everything that lies about comes at us.
  if (age > 0 && age < 2) for (let i = 0; i < 74; i++) { const life = .8 + .7 * rnd(i + 700); if (age > life) continue; const a = rnd(i + 701) * Math.PI * 2, d = 120 + (380 + 760 * rnd(i + 702)) * (1 - Math.exp(-age * 2.4)) / 2.4, x = 358 + Math.cos(a) * d * 1.3, y = 372 + Math.sin(a) * d * .85 + 40 * age * age; piece(k, x, y, (9 + 14 * rnd(i + 703)) * (1 + 1.3 * age) * ease(age, 0, .08), a + age * 3 * (rnd(i) - .5), age * (3 + 6 * rnd(i + 5)) + i, [0, 1, 2, 0, 1, 2, 3, 4][i % 8], (1 - ease(age, life * .74, life))); }
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); gl.uniform1f(programs.bits.at.open, open > .01 ? 1 : 0);
  k.bits(programs.bits);
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say, make }: Sounds) {
  const flap = (when: number, how: number, pan = 0) => wind(when, .26, { kind: "bandpass", tone: [[0, 420], [.35, 900], [1, 300]], loud: [[.25, .5 * how], [.6, .16 * how]], q: .7, pan: [pan, pan] });
  const whirl = (when: number, long: number, how: number) => wind(when, long, { kind: "bandpass", tone: [[0, 260], [.5, 1100], [1, 320]], loud: [[.3, .3 * how], [.5, .4 * how], [.85, .12 * how]], q: .9, pan: [-.5, .5] });
  /** The board of the sign, each time it comes round. */
  const clack = (when: number, how: number) => make(when, (rate) => { const n = Math.round(rate * .09), d = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i / rate; d[i] = (Math.sin(s * 2 * Math.PI * 610) * .5 + Math.sin(s * 2 * Math.PI * 1470) * .3 + (rnd(i) - .5) * .5 * Math.exp(-s * 300)) * Math.exp(-s * 62); } return d; }, how);
  const spin = (a: number, b: number, half: number, how: number) => { for (let i = 0; i < half; i++) { const want = (i + .5) / half; let p = .5; for (let n = 0; n < 12; n++) p -= (p * p * (3 - 2 * p) - want) / Math.max(.15, 6 * p * (1 - p)); clack(a + clamp(p) * (b - a), how); } };
  flap(1.05, .5); flap(AWAY + .04, 1.1); whirl(AWAY + .3, 1.5, 1.1); spin(BACK[0], BACK[1], 7, .2);
  SMALL.forEach((s, i) => wind(POP + s.when * .9, .16, { kind: "highpass", tone: [[0, 2600], [1, 3800]], loud: [[.2, .13]], pan: [i % 2 ? .4 : -.4, 0] })); wind(POP + .48, .3, { kind: "highpass", tone: [[0, 2300], [1, 3600]], loud: [[.2, .2], [.5, .07]] }); say(16, POP + .62, .6, 1);
  flap(UP, .7); flap(UP + .27, .6); flap(UP + .54, .6, .2); thud(ON, 150, 85, .12, .25); clack(ON, .16);
  whirl(GREEN[0], .9, .8); spin(GREEN[0], GREEN[1], 3, .24); say(17, GREEN[1] + .12, .7, 1); flap(6.55, .6, -.2); flap(6.86, .7, -.2); flap(7.16, .6, -.2);
  whirl(BLUE[0], .9, .9); spin(BLUE[0], BLUE[1], 3, .24); flap(BLUE[1] + .02, .6); say(18, BLUE[1] + .18, .9, 1);
  [8.75, 9.42, 9.7].forEach((a) => flap(a, .45, a < 9 ? -.3 : .1)); wind(PASS - .5, 1.3, { kind: "bandpass", tone: [[0, 340], [.42, 1250], [1, 260]], loud: [[.4, .62], [.7, .16]], q: .7, pan: [.4, -.7] }); wind(PASS - .2, 1, { deep: true, kind: "lowpass", tone: [[0, 260], [.3, 900], [1, 160]], loud: [[.25, .6], [.6, .2]] }); [.12, .34, .58].forEach((d, i) => clack(PASS + d, .13 - .03 * i)); flap(AGAIN + .1, .8, .4);
  wind(GUST - .5, 2.4, { deep: true, kind: "lowpass", tone: [[0, 200], [.25, 1100], [1, 180]], loud: [[.22, .85], [.5, .3], [.8, .1]] }); flap(GUST - .05, 1.5); thud(GUST, 90, 42, .4, .55); [.1, .25, .42, .62].forEach((d, i) => clack(GUST + d, .2 - .04 * i));
}

/** Pidgey and Pidgeotto have cards of their own, so here they are quicker. */
export const pidgeot: Movie = quicker({ end: END, card: CARD, art: { ...ART, x0: -130, x1: 864 }, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [16, 17, 18], net: [52, 52], programs: { home: REST, land: LANDS, geot: unbound(PIDGEOT.shader), otto: unbound(OTTO.shader), pidgey: unbound(PIDGEY.shader), sign: unbound(SIGNS[0].rig.shader), small: unbound(SMALL[0].rig.shader), bits: PIECES }, paint, score }, 3.25, 7.9, 1);
