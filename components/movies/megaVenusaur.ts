// Mega Venusaur ex, Mega Evolution 177. Bulbasaur (133), Ivysaur (134) and this card are one long painting by the same artist, and the whole family is in it. The camera slides back along it; Bulbasaur leaps out of the grass and down behind the peonies, out of them leaps Ivysaur, and lands behind the great blue and yellow Venusaur that is painted across two of the cards. That one lifts its head and roars, all the petals fly, and Mega Venusaur rises.
// The places, all of the family, the vine and the petals are cut out of the three cards. Nobody is ever swapped in the open: what is painted in front hides it.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, layHome, soften, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { BEHIND, layRope, rigOf, rope, rowLand, FAR as WIDE, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.4;
/* ---------- When ---------- */
const BACK = 1.05, THERE = 2.25, HOP = 2.4, DOWN = 3.55, LEAP = 3.62, LAND = 4.8, WAKE = 4.72, ROAR = 5.45, RISE = 5.85, UP = 7, REST_AT = 8.6, CRY = 9.05, STILL = END - 1.9;

/* ---------- The camera: as if it stayed on this card; `along` is how far the row is pushed ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 330, 451, 376], [BACK + .6, 352, 451, 384], [LAND - .2, 352, 451, 384], [ROAR, 425, 468, 372], [UP, 340, 451, 384], [CRY - .3, 300, 442, 376], [CRY + .5, 262, 451, 386], [CRY + 1.2, 290, 451, 386], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [HOP, 367, 412, 658], [LEAP + .5, 367, 404, 662], [ROAR - .15, 367, 608, 640], [ROAR + .4, 372, 592, 640], [UP - .1, 367, 345, 660], [UP + .8, 367, 330, 652], [CRY - .3, 372, 322, 620], [CRY + .5, 367, 334, 662], [STILL, 367, 345, 658]], .4));
const pushed = path(soften([[.8, 0], [BACK, 0], [THERE, -2 * WIDE], [HOP, -2 * WIDE], [HOP + .45, -1262], [HOP + .92, -985], [DOWN, -850], [LEAP + .1, -790], [LEAP + .62, -600], [LAND, -390], [ROAR + .3, -310], [RISE + .55, -40], [UP - .35, 0], [END, 0]], .34)), along = (t: number) => pushed(t)[0];

/* What is painted in front moves too: the painted Venusaur heaves itself up, lifts its head and roars, and the peonies swell when somebody goes in or comes out. Whoever stands behind is hidden by it where it is now. Places in the row. */
const STIR = `uniform vec4 front_; uniform float swell_; vec2 stir(vec2 p){ p.x+=scroll; vec2 d=vec2(0.);
  float top=mix(390.,537.,smoothstep(-80.,40.,p.x)), body=smoothstep(-370.,-270.,p.x)*smoothstep(300.,225.,p.x)*smoothstep(top-40.,top+40.,p.y)*smoothstep(872.,740.,p.y), n=body*smoothstep(-70.,70.,p.x); vec2 a=p-vec2(50.,770.); d+=n*front_.x*vec2(-a.y,a.x)+vec2(0.,-body*front_.y);
  vec2 b=p-vec2(-150.,640.); d+=body*smoothstep(0.,-90.,p.x)*smoothstep(640.,520.,p.y)*front_.x*.8*vec2(b.y,-b.x);
  vec2 j=p-vec2(222.,742.); d+=vec2(-.35,1.)*front_.z*exp(-dot(j,j)/2600.);
  vec2 f=p-vec2(535.,760.); d+=f*front_.w*exp(-dot(f,f)/26000.); f=p-vec2(-440.,700.); d+=f*swell_*exp(-dot(f,f)/20000.); p-=d; p.x-=scroll; return p; }`;

/* ---------- Who, in places of their own cards ---------- */
const V: Cell = { part: [0, 0, 1402, 1400], at: [83.8, 54.2], s: 2 }, I: Cell = { part: [1412, 0, 789, 869], at: [148.8, 138.8], s: 2.1 }, B: Cell = { part: [1412, 950, 631, 552], at: [271.2, 283.1], s: 2.4 }, SHEET: [number, number] = [2300, 1600];
const LOOK = "float x_=before(stir(w)); c.a*=1.-seat*x_; c.rgb+=(c.rgb*.5+.06)*mood.x;", HIDE = `${BEHIND}
${STIR}`;
const VENU = posesOf([rigOf(V, [
  [[430, 600, 190], [470, 470, 190], [450, 400, 120]], // body
  [[400, 340, 90], [300, 290, 100], [150, 290, 90]], // head
  [[330, 392, 34], [220, 408, 40], [130, 425, 34]], // lower jaw
  [[440, 500, 80], [340, 520, 80], [265, 500, 60]], // raised foot
  [[490, 300, 70], [500, 190, 150], [520, 90, 170]], // flower
  [[560, 250, 60], [660, 330, 70], [705, 440, 60]], // palm at the right
  [[430, 235, 44], [280, 180, 48], [115, 180, 44]], // leaf over the head
  [[270, 500, 44], [200, 530, 50], [140, 555, 40]], // far foot
  [[560, 610, 80], [600, 665, 70], [610, 725, 60]]])], [[1, 1], [2, 1.3], [2, 1.2, 0], [1, 1.5], [1, 1], [1, 1.1, 4], [2, 1.2], [1, 1], [0, 1.3]], SHEET, LOOK, HIDE);
const IVY = posesOf([rigOf(I, [
  [[250, 330, 90], [330, 370, 110], [400, 400, 90]], // body
  [[400, 360, 70], [440, 400, 100], [470, 430, 80]], // head
  [[350, 260, 60], [380, 200, 80], [385, 140, 70]], // bud
  [[300, 290, 40], [230, 260, 50], [160, 240, 44]], // leaves at the left
  [[430, 260, 34], [480, 255, 36], [515, 225, 30]], // leaves at the right
  [[330, 440, 44], [325, 490, 44], [322, 540, 40]], // front foot
  [[450, 470, 36], [490, 490, 36], [520, 500, 34]], // the other front foot
  [[240, 330, 34], [205, 345, 34], [185, 375, 34]]])], [[1, 1], [2, 1.2], [1, 1.2], [0, 1.2], [2, 1.2], [1, 1.4], [2, 1.4], [0, 1.2]], SHEET, LOOK, HIDE);
const BULB = posesOf([rigOf(B, [
  [[340, 440, 70], [400, 420, 80], [440, 380, 60]], // body
  [[445, 370, 50], [475, 340, 66], [510, 335, 50]], // head
  [[380, 370, 44], [340, 335, 60], [300, 300, 60]], // bulb
  [[455, 430, 26], [490, 415, 26], [515, 400, 24]], // front foot
  [[410, 440, 30], [415, 430, 34], [415, 410, 30]], // the near front foot
  [[330, 470, 40], [310, 480, 34], [295, 505, 30]], // hind foot
  [[370, 490, 34], [375, 505, 30], [378, 520, 28]]])], [[1, 1], [2, 1.2], [1, 1.1], [1, 1.4], [1, 1.3], [0, 1.3], [0, 1.2]], SHEET, LOOK, HIDE);

/* ---------- Two hops. Places in the row: this card's own from 30 on ---------- */
const hop = (t: number, a: number, b: number, x0: number, x1: number, low: number, high: number) => { const p = clamp((t - a) / (b - a)), q = 4 * p * (1 - p); return [mix(x0, x1, p), low - (low - high) * q, p]; };
const small = (t: number) => hop(t, HOP, DOWN, 260 - 2 * WIDE, 235 - WIDE, 730, 428), middle = (t: number) => hop(t, LEAP, LAND, 215 - WIDE, -85, 780, 392);
/** It looks out of the grass a little, and ducks before it leaps. */
const bulb = (t: number) => { const [x, y, p] = small(t), peep = 22 * Math.sin(Math.max(0, t - 1.6) * 1.7) * (1 - ease(t, HOP - .4, HOP)); return [x, y - 46 * (1 - ease(t, HOP, HOP + .2)) + 30 * bump(t, HOP - .4, HOP - .12, HOP - .1, HOP + .06) - peep * .5, p]; };
/** Limbs stretch out on the way up and gather on the way down. */
const reach = (p: number) => Math.cos(clamp(p) * Math.PI);

/* ---------- The vines: painted the way they lie behind it, and lagging where it goes ---------- */
const LINES = { bulb: [[[-70, 5], [-125, 22], [-180, 62], [-235, 62], [-275, 25], [-284, -28], [-262, -92], [-222, -152], [-165, -200], [-100, -232]], [[24, 6], [78, 40], [122, 44], [142, 8], [150, -70], [168, -140], [205, -200], [245, -225]]], ivy: [[[-60, -45], [-140, -66], [-235, -62], [-330, -40], [-385, 20], [-375, 90], [-330, 150]], [[70, -80], [140, -140], [128, -215], [190, -228], [218, -150], [235, -20], [275, 88], [325, 60], [335, -50], [318, -140]]], mega: [[[-40, 0], [-190, -40], [-325, -100], [-395, -190], [-360, -275], [-262, -300], [-196, -256]], [[60, -20], [165, -80], [212, -180], [182, -280], [96, -318], [20, -296]], [[-60, 60], [-220, 84], [-365, 62], [-432, -10], [-404, -84], [-340, -96]]] };
/** `at` is where its owner is and was; the farther out on the vine, the later it follows. */
const lash = (line: number[][], at: (t: number) => number[], t: number, turn: (t: number) => number, size: number, open: number) => {
  const n = 26, out: number[][] = [], f = path(line.map((p, i) => [i / (line.length - 1), ...p])), now = at(t);
  for (let i = 0; i <= n; i++) { const s = i / n, late = t - .2 * s * s, r = turn(late), was = at(late), [x, y] = f(s).map((v) => v * size * mix(1, mix(.45, 1, open), s)), pull = .55 * s; out.push([mix(now[0], was[0], pull) + x * Math.cos(r) - y * Math.sin(r), mix(now[1], was[1], pull) + x * Math.sin(r) + y * Math.cos(r) + 5 * s * Math.sin(t * 2.4 - s * 4)]); }
  return out;
};

const LANDS = rowLand(CARD, `uniform vec4 glow_, wave; ${STIR}
vec2 round_(vec2 q, vec2 at, float a){ vec2 v=q+vec2(scroll,0.)-at; a*=exp(-dot(v,v)/52000.); return vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a))-v; }`, `/* The wind goes softly through what grows there. */
  float low=smoothstep(520.,840.,p.y); vec2 q=stir(p)+env*low*(vec2(fb(vec2(p.x+scroll,p.y)*.009+vec2(T*.45,0.)),fb(vec2(p.x+scroll,p.y)*.009+vec2(5.,T*.45)))-.5)*vec2(13.,6.);
  /* The painted swirls in the dark go round a little. */
  float sky=smoothstep(560.,430.,p.y); q+=sky*(round_(q,vec2(400.,330.),glow_.w)+round_(q,vec2(-560.,340.),glow_.w*1.4));
  float r=length((p-wave.xy)*vec2(1.,1.15)), k=(r-wave.z)/58.; float push=exp(-k*k)*wave.w; q-=normalize(p-wave.xy+.01)*push*13.;
  vec3 c=row(q); float d=length((p-glow_.xy)*vec2(1.,1.2)); c+=(c*.9+vec3(.09,.05,.02))*glow_.z*exp(-d*d/62000.); c+=c*(1.-c)*push*.8; return c;`, "vec3(.09,.05,.12)");
const VINE = rope(SHEET, [0, 1420, 900, 60], 526.9, 52, 28);
const PIECES = piecesOf(150, 6, [900, 150], "if(k.x<50.5){ vec2 s=abs(q); a=clamp(1.15-(s.x*s.y*70.+max(s.x,s.y)*1.15),0.,1.); } else { a=smoothstep(1.,.2,r)*.5; }");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, scroll = along(t), rush = (along(t + .012) - along(t - .012)) * .5;
  const bloom = bump(t, UP - .6, UP - .1, UP + .35, UP + 1.6), wake = bump(t, WAKE, ROAR - .05, UP - .2, UP + .9), roar = bump(t, ROAR - .12, ROAR + .1, ROAR + .75, ROAR + 1.3), last = bump(t, CRY - .06, CRY + .16, CRY + .95, CRY + 1.8), age = t - (t > CRY ? CRY : ROAR);
  const front_ = [.125 * wake + .07 * last + .012 * roar * Math.sin(t * 23) + .012 * env * Math.sin(t * 1.4), 10 * wake + 7 * bump(t, LAND - .1, LAND + .06, LAND + .1, LAND + .4), 27 * roar, .13 * bump(t, RISE, RISE + .4, RISE + .6, UP + .3) + .1 * last];
  const swell_ = -.09 * bump(t, DOWN - .22, DOWN, DOWN + .02, LEAP + .02) + .18 * bump(t, LEAP - .02, LEAP + .2, LEAP + .28, LEAP + .9);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, each: WIDE, front_, swell_, glow_: [430, 430, .55 * bloom + .42 * last, .22 * env * Math.sin((t - 1) * .7) + .5 * bump(t, RISE - .2, UP - .2, UP, REST_AT) + .8 * bump(t, CRY - .2, CRY + .5, CRY + .8, CRY + 2)], wave: t > CRY ? [300, 430, age * 720, 1.7 * bump(age, 0, .08, .5, 1.3)] : [230 - scroll, 700, Math.max(0, age) * 620, age > 0 ? bump(age, 0, .08, .4, 1.1) : 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const more = { M: 1, O: 6, scroll, each: WIDE, seat: 1, T: t, front_, swell_ }, flying = (seed: number, front: boolean) => {
    // Petals in the air everywhere, the same ones all the time; they are pushed along with the row.
    for (let i = front ? 1 : 0; i < 26; i += 2) { const j = i + seed, life = 5 + 4 * rnd(j), p = ((t + 20 * rnd(j + 1)) % life) / life, wx = -1300 + 2010 * rnd(j + 2) + 90 * p + 22 * Math.sin(t * .8 + j), y = 40 + 560 * p + 180 * rnd(j + 3) - 90; piece(k, wx - scroll, y, (front ? 13 : 8) + 7 * rnd(j + 4), .5 * Math.sin(t * .9 + j) + j, t * 1.3 + j, i % 5, env * bump(p, 0, .12, .8, 1)); } };
  k.clear(); flying(0, false);
  // The arc each of them has come stays in the air for a while: petals, that is all the light there is.
  const arc = (at: (t: number) => number[], from: number, to: number, seed: number) => { for (let i = 0; i < 46; i++) { const born = mix(from, to, i / 46), age = t - born, life = .8 + .7 * rnd(i + seed); if (age < 0 || age > life) continue; const [x, y] = at(born), loose = 20 + 60 * age; piece(k, x - scroll + (rnd(i + seed + 1) - .5) * loose * 2, y + 30 + (rnd(i + seed + 2) - .5) * loose * 2 + 60 * age * age, (7 + 9 * rnd(i + seed + 3)) * ease(age, 0, .12), i + age * 2 * (rnd(i) - .5), age * 5 + i, i % 5, 1 - ease(age, life * .5, life)); } };
  arc(small, HOP + .12, DOWN - .1, 100); arc(middle, LEAP + .12, LAND - .1, 200);
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
  k.bits(programs.bits); k.clear(); usual();

  /* Bulbasaur */
  if (t > BACK && t < DOWN + .12) {
    const [x, y, p] = bulb(t), turn = (s: number) => { const q = bulb(s)[2]; return s < HOP ? 0 : mix(-.3, .42, ease(q, 0, 1)); }, r = turn(t), far = reach(p), go = ease(t, HOP, HOP + .15), size = 1.02;
    if (t > HOP - .02) for (const line of LINES.bulb) layRope(k, programs.vine, lash(line, (s) => { const [a, b] = bulb(s); return [a - scroll, b]; }, t, turn, size, ease(t, HOP, HOP + .5)), { scroll, each: WIDE });
    const how: Sway = (l, j) => go * [.0, -.1 * far, .06 * far, -.35 * far, .3 * far, .4 * far, .35 * far][l] * (j > 1 ? .7 : 1) + env * [0, .02, .03, 0, 0, 0, 0][l] * Math.sin(t * 2.6 + l);
    BULB.draw(k, programs.bulb, 0, 0, 0, { pose: [x - scroll, y, size / B.s, r], face: 1, alpha: gone, mood: [0, 0, 0, 0], ...more }, how);
  }
  /* Ivysaur: the same leap, larger and heavier */
  if (t > LEAP - .05 && t < LAND + .15) {
    const [x, y, p] = middle(t), turn = (s: number) => mix(-.3, .34, ease(middle(s)[2], 0, 1)), r = turn(t), far = reach(p), size = .82;
    for (const line of LINES.ivy) layRope(k, programs.vine, lash(line, (s) => { const [a, b] = middle(s); return [a - scroll, b]; }, t, turn, size, ease(t, LEAP, LEAP + .5)), { scroll, each: WIDE, thick: 1.15 });
    const how: Sway = (l, j) => [0, -.08 * far, -.1 * far, .3 * far, -.3 * far, -.3 * far, -.25 * far, .35 * far][l] * (j > 1 ? .7 : 1);
    IVY.draw(k, programs.ivy, 0, 0, 0, { pose: [x - scroll, y, size / I.s, r], face: 1, alpha: gone, mood: [0, 0, 0, 0], ...more }, how);
  }
  /* Mega Venusaur: there at the start; and rises out of the flowers at the end, all of it in one go: the head comes up last, and then the great leaves open. */
  if (t < THERE || t > RISE) {
    const first = t < THERE, p = first ? 1 : 1 - (1 - clamp((t - RISE) / (UP - RISE))) ** 2.4, late = first ? 1 : ease(t, RISE + .5, REST_AT), up = first ? .55 * bump(t, .98, 1.25, 1.35, 1.9) : bump(t, UP - .6, UP - .05, UP + .55, REST_AT) - .8 * bump(t, CRY - .8, CRY - .25, CRY - .1, CRY + .04) + 1.15 * last, low = 1 - p, cry = first ? 0 : bump(t, UP - .3, UP + .05, UP + .9, REST_AT - .2) + 1.35 * last;
    // Its vines come out from behind it, swing across the whole picture and go back.
    const out = bump(t, CRY - .05, CRY + .5, CRY + 1.15, CRY + 2.1); if (!first && out > .01) for (const [i, line] of LINES.mega.entries()) layRope(k, programs.vine, lash(line, () => [470, 470], t, (s) => (i % 2 ? -1 : 1) * (.55 * (1 - ease(s, CRY - .05, CRY + .75)) - .16 * bump(s, CRY + .45, CRY + .75, CRY + .85, CRY + 1.3)) + .05 * Math.sin(s * 2.6 + i), mix(.1, 1, out), out), { scroll: 0, each: WIDE, thick: 1.5 });
    const how: Sway = (l, j) => (1 - late) * [.05, .08, -.05, .16, -.1, -.5, .34, -.2, .1][l] * (j > 1 ? .6 : 1) + up * [-.015, .06, -.03, .05, .04, -.13, -.11, .03, 0][l] * (j > 1 ? .6 : 1) + cry * [0, .05, -.1 - .015 * Math.sin(t * 24), .03, .03, 0, 0, 0, 0][l] + env * [0, .012, .006, .016, .016, .045, .035, .012, 0][l] * Math.sin(t * 1.5 - j * .8 + l);
    VENU.draw(k, programs.venu, 0, 0, 0, { pose: [470 + 26 * low - scroll, 470 + 640 * low - 12 * up - 5 * cry, mix(.9, 1 + .045 * up, p) / V.s, .1 * low - .02 * cry], face: 1, alpha: gone, mood: [.1 * bloom * (1 - ease(t, UP, UP + 1.2)), 0, 0, 0], ...more }, how);
  }

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); flying(500, true);
  // Where one goes down and the next comes up, the flowers fly.
  const burst = (at: number, X: number, Y: number, n: number, seed: number, much: number, aim = -1.57, wide = 2.5) => { const age = t - at; if (age < 0 || age > 2.2) return; for (let i = 0; i < n; i++) { const life = .9 + 1.2 * rnd(i + seed), a = aim + (rnd(i + seed + 1) - .5) * wide, v = (260 + 520 * rnd(i + seed + 2)) * much, d = (1 - Math.exp(-age * 2.4)) / 2.4; if (age > life) continue; piece(k, X - scroll + Math.cos(a) * v * d + (rnd(i + seed + 3) - .5) * 120, Y + Math.sin(a) * v * d + 105 * age * age, (9 + 15 * rnd(i + seed + 4) ** 2) * ease(age, 0, .1), i + age * 3 * (rnd(i) - .5), age * (4 + 4 * rnd(i + 5)) + i, i % 5, (1 - ease(age, life * .6, life)) * gone); } };
  burst(HOP + .02, 280 - 2 * WIDE, 700, 26, 11, .7); burst(DOWN - .1, 225 - WIDE, 690, 34, 23, .85); burst(LEAP + .06, 225 - WIDE, 690, 24, 37, .9); burst(LAND - .08, -110, 640, 30, 41, .9); burst(ROAR, 270, 690, 54, 47, 1.3, -.55, 1.3); burst(RISE + .3, 430, 640, 80, 59, 1.25); burst(CRY, 235, 430, 110, 901, 1.7, Math.PI, 1.5); burst(CRY + .04, 620, 560, 70, 1201, 1.5, -.75, 1.5); burst(CRY + .08, 150, 760, 60, 1401, 1.25);
  // The roar carries petals across the whole picture, over and under its head, never over its face.
  if (t > CRY && t < CRY + 3.2) for (let i = 0; i < 120; i++) { const age = t - CRY - 1.3 * rnd(i + 1600), life = 1.3 + .6 * rnd(i + 1601); if (age < 0 || age > life) continue; const p = age / life, over = i % 2 ? -1 : 1, x = 740 - 780 * p ** .9, y = 330 + over * (118 + 95 * rnd(i + 1602)) + 26 * Math.sin(p * 7 + i), near = Math.hypot((x - 200) / 190, (y - 335) / 105); piece(k, x, y, 9 + 15 * rnd(i + 1603) ** 2, i + age * 3 * (rnd(i) - .5), age * (4 + 4 * rnd(i + 1604)) + i, i % 5, bump(p, 0, .1, .85, 1) * ease(near, 1, 1.25) * gone); }
  // The three yellow stars that are painted there twinkle, and more of them come with her.
  [[83, 283, 32], [593, 395, 27], [205, 74, 16]].forEach(([x, y, s], i) => { const on = env * Math.max(0, Math.sin(t * 2 + i * 2)) ** 6 * .7; if (on > .03) k.bit(x - scroll, y, s * (1 + .5 * on), 0, 1, .96, .6, on, 50, 0); });
  if (t > UP - .5) for (let i = 0; i < 12; i++) { const age = t - (UP - .4 + .07 * i), life = 1.3; if (age < 0 || age > life) continue; piece(k, 100 + 560 * rnd(i + 70), 120 + 380 * rnd(i + 71), (14 + 16 * rnd(i + 72)) * bump(age, 0, .3, .7, life), 0, 0, 5, bump(age, 0, .2, .7, life) * gone); }
  k.bits(programs.bits);
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(BACK - .1, 1.5, { kind: "bandpass", tone: [[0, 380], [.5, 900], [1, 420]], loud: [[.4, .3], [.8, .14]], q: .7, pan: [.4, -.5] });
  const rustle = (at: number, long: number, how: number, side: number) => { wind(at, long, { kind: "highpass", tone: [[0, 3400], [.3, 5200], [1, 3600]], loud: [[.08, .24 * how], [.4, .1 * how]], pan: [side, side * .4] }); wind(at + .05, long * .8, { kind: "bandpass", tone: [[0, 1500], [1, 700]], loud: [[.12, .2 * how], [.5, .07 * how]], q: .8 }); };
  const leap = (at: number, to: number, how: number) => wind(at, to - at, { kind: "bandpass", tone: [[0, 520], [.4, 1250], [1, 480]], loud: [[.3, .24 * how], [.75, .12 * how]], q: .8, pan: [-.4, .4] });
  rustle(HOP - .05, .8, .9, -.3); leap(HOP, DOWN, .9); say(1, HOP + .18, .6, 1.04); rustle(DOWN - .1, .7, 1, .3); thud(DOWN, 110, 60, .22, .22);
  rustle(LEAP, .8, 1, -.2); leap(LEAP, LAND, 1.1); say(2, LEAP + .2, .7, 1); rustle(LAND - .1, .8, 1.1, .2); thud(LAND, 95, 48, .28, .34);
  say(3, ROAR - .08, .8, 1.02); wind(ROAR - .05, 1.1, { deep: true, kind: "lowpass", tone: [[0, 300], [.3, 900], [1, 260]], loud: [[.2, .5], [.7, .18]], pan: [-.6, .2] });
  wind(RISE - .05, 2.2, { deep: true, kind: "lowpass", tone: [[0, 240], [.5, 900], [1, 220]], loud: [[.35, .6], [.7, .25]] }); rustle(RISE + .25, 1.6, 1.5, 0); thud(UP - .1, 90, 34, .6, .6); say(3, UP - .3, .8, .84);
  wind(CRY - .8, .8, { deep: true, kind: "lowpass", tone: [[0, 120], [1, 460]], loud: [[.85, .6]] }); say(3, CRY - .05, 1, .74); thud(CRY, 84, 30, .9, .8); wind(CRY, 2.2, { deep: true, kind: "lowpass", tone: [[0, 300], [.25, 1100], [1, 220]], loud: [[.1, .8], [.5, .35]], pan: [.3, -.5] }); rustle(CRY, 1.9, 1.7, -.2); leap(CRY, CRY + 1, 1);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const megaVenusaur: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [1, 2, 3], net: [56, 64], programs: { home: REST, land: LANDS, venu: VENU.shader, ivy: IVY.shader, bulb: BULB.shader, vine: VINE, bits: PIECES }, paint, score }, 2.3, 6.6, 1.1);
