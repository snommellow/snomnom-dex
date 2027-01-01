// Sawsbuck, Temporal Forces 166. Deerling (165) and this card are one forest by the same artist, and the autumn at the right edge of this one goes on in the autumn at the left edge of the other: together they are one whole year that closes in a ring. So the camera only ever goes to the right, and comes home.
// The wind takes the leaves out of the crown, and carries them into the next autumn. Out of the bushes there leaps Deerling, and runs through the year; its coat is always that of the season it is in. Behind the great green tree it grows up. Then the crown blooms: spring, summer, autumn.
// The forest, both of them, the leaves and the flowers are cut out of the two cards.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, layHome, soften, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { BEHIND, rigOf, rowLand, FAR as WIDE, type Cell } from "./strip";
import { kick, piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 14, YEAR = 2 * WIDE;
/* ---------- When ---------- */
const WIND = 1.0, OUT = 2.3, TREE = 5.5, LAND = 6.55, BLOOM = 6.85, RUN = 7.5, GREEN = 7.72, RED1 = 8.12, SHED = 8.5, PINK = 9.08, GREEN2 = 9.74, STAND = 10.32, RED = 10.5, STILL = END - 1.9;

/* ---------- The camera: as if it stayed on this card; `along` is how far through the year it is ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [OUT, 360, 451, 380], [TREE, 352, 451, 376], [LAND, 395, 451, 380], [BLOOM + .5, 420, 440, 384], [RUN + .3, 440, 440, 386], [STAND, 440, 440, 386], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [WIND + .7, 367, 345, 646], [OUT + .3, 367, 440, 655], [3.1, 367, 520, 640], [4.6, 367, 525, 635], [TREE - .25, 367, 455, 655], [TREE + .3, 367, 352, 664], [LAND, 367, 372, 664], [BLOOM + .3, 367, 340, 664], [RUN + .3, 367, 308, 664], [STAND - .2, 367, 308, 664], [RED + .4, 367, 335, 664], [STILL, 367, 345, 658]], .4));
const ran = path(soften([[RUN - .1, 0], [RUN, 0], [7.72, 70], [8.38, 455], [8.58, 540], [9.2, 900], [9.4, 985], [10.05, 1300], [STAND, YEAR], [END, YEAR]], .2)), run = (t: number) => (t <= RUN ? 0 : ran(t)[0]);
const pushed = path(soften([[.8, 0], [WIND + .3, 0], [OUT, 500], [2.95, 590], [3.5, 735], [4.05, 880], [4.6, 1035], [5.15, 1200], [5.75, 1385], [6.35, YEAR], [END, YEAR]], .34)), along = (t: number) => pushed(t)[0];

/* ---------- Who, in places of their own cards ---------- */
const S: Cell = { part: [0, 0, 900, 1164], at: [228.5, 263.5], s: 2.6 }, C: Cell = { part: [940, 0, 933, 759], at: [326.9, 163.8], s: 2.6 }, D: Cell = { part: [1880, 0, 518, 560], at: [157.3, 359.2], s: 2.6 }, SHEET: [number, number] = [2432, 1240];
/** Plants in front always hide somebody; the bush and the green trunk only as long as `seat` says so. `edge_` is from where to where in the year it is there at all. */
const HIDE = `${BEHIND}
uniform vec2 edge_; float hid(vec2 w){ float k=before(w), f=smoothstep(.72,.92,k); return max(f,smoothstep(.2,.4,k)*seat); }
float there(float X){ return smoothstep(edge_.x-1.,edge_.x+1.,X)*smoothstep(edge_.y+1.,edge_.y-1.,X); }`;
const COAT = `float X=w.x+scroll+${YEAR.toFixed(1)}; vec3 q=c.rgb;
  float m=smoothstep(.72,.86,q.r)*smoothstep(.34,.44,q.g)*smoothstep(.84,.72,q.g)*smoothstep(.5,.36,q.b), d=smoothstep(.66,.84,q.r)*smoothstep(.38,.24,q.g)*smoothstep(.6,.42,q.b);
  float n=.0, i1=smoothstep(985.,989.,X), i2=smoothstep(1234.,1238.,X);
  vec3 a=mix(mix(q,vec3(.62,.44,.38),i1),vec3(.98,.63,.79),i2), b=mix(mix(q,vec3(.43,.25,.33),i1),vec3(.90,.27,.56),i2); q=mix(q,a,m); q=mix(q,b,d);
  c.rgb=q; c.a*=(1.-hid(w))*there(X)*(1.-seat*smoothstep(632.,636.,w.y)*step(X,1000.));`;
const FAWN = posesOf([rigOf(D, [
  [[215, 490, 44], [262, 488, 52], [306, 485, 44]], // body
  [[298, 458, 30], [302, 428, 54], [322, 425, 56]], // head
  [[284, 396, 26], [255, 391, 28], [230, 384, 20]], // ear
  [[214, 468, 20], [202, 450, 26], [195, 435, 16]], // tail
  [[308, 510, 24], [329, 519, 19], [350, 533, 17]], // front foot
  [[290, 520, 24], [306, 542, 19], [327, 566, 17]], // the other
  [[218, 510, 28], [195, 524, 21], [166, 539, 17]], // hind foot
  [[206, 506, 18], [186, 512, 17], [162, 512, 16]]])], [[1, 1], [2, 1.2], [1, 1.1, 1], [0, 1.1], [2, 1.2], [2, 1.1], [0, 1.2], [0, 1.1]], SHEET, COAT, HIDE);
const STAG = posesOf([rigOf(S, [
  [[300, 485, 64], [380, 490, 72], [470, 485, 72]], // body
  [[495, 430, 60], [508, 385, 52], [500, 340, 62], [495, 285, 60]], // neck, head and horns
  [[462, 328, 20], [444, 319, 18], [430, 310, 14]], [[532, 328, 20], [555, 321, 18], [572, 314, 14]], // ears
  [[290, 465, 26], [265, 477, 22], [243, 484, 14]], // tail
  [[318, 540, 48], [304, 602, 30], [332, 695, 28]], [[284, 555, 28], [264, 602, 24], [250, 685, 26]], // hind legs
  [[448, 545, 42], [438, 606, 28], [462, 698, 28]], [[504, 545, 30], [490, 604, 24], [506, 692, 26]]])], [[1, 1], [2, 1.2], [2, 1.2, 1], [2, 1.2, 1], [0, 1.2], [0, 1.1], [0, 1.05], [2, 1.1], [2, 1.05]], SHEET, `float X=w.x+scroll+${YEAR.toFixed(1)}; c.a*=(1.-hid(w))*there(X)*(1.-seat*smoothstep(${(YEAR + 206).toFixed(1)},${(YEAR + 208).toFixed(1)},X)*smoothstep(${(YEAR + 275).toFixed(1)},${(YEAR + 273).toFixed(1)},X));`, HIDE);
/** The crown: leaves of three seasons, in the colours the three trees beside it are painted in. `crown_`: how much the wind has taken, from which season to which, and how far that has come from the horns outwards. */
const CLUMPS = `uniform vec4 crown_;
/* Round clumps, as the crown is painted: each of them swells up when its time has come, from the horns outwards or from the left to the right. Over 0 is inside of one. */
float clump(vec2 p, float now, float side){ float far=-9.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 g=floor(p)+vec2(float(i),float(j)), c=g+.5+.5*(vec2(h1(g),h1(g+37.))-.5); vec2 v=c/15.; float due=mix(length((v-vec2(.46,.36))*vec2(1.,1.1))*1.5,v.x*.95,side)+.22*h1(g+11.); far=max(far,mix(-.3,1.5*(.8+.4*h1(g+5.)),smoothstep(0.,.2,now-due))-length(p-c)); } return far; }`;
const LEAVES = `vec2 p_=(u*vec2(${SHEET[0]}.,${SHEET[1]}.)-vec2(940.,0.))/933.; 
  vec3 q=c.rgb; float main_=smoothstep(.72,.9,q.r), hi=smoothstep(.26,.42,q.g)*main_, line=smoothstep(.36,.22,q.r)*smoothstep(.1,.0,q.g-q.b), leaf=smoothstep(.66,.6,q.r)*smoothstep(.40,.3,q.b);
  vec3 pink=mix(mix(vec3(.86,.30,.62),vec3(.98,.62,.80),main_),vec3(1.,.86,.93),hi), green=mix(mix(vec3(.02,.47,.44),vec3(.30,.75,.52),main_),vec3(.78,.90,.42),hi); pink=mix(pink,vec3(.80,.06,.44),leaf); green=mix(green,vec3(.03,.36,.40),leaf); pink=mix(pink,q,line); green=mix(green,q,line);
  vec3 a=crown_.y<.5?pink:crown_.y<1.5?green:q, b=crown_.z<.5?pink:crown_.z<1.5?green:q; float e=clump(p_*15.,crown_.w*1.75,0.); c.rgb=mix(a,b,step(0.,e)); if(crown_.w>0.&&crown_.w<1.) c.rgb=mix(crown_.z>1.5?vec3(.30,.05,.22):vec3(.02,.27,.33),c.rgb,smoothstep(.05,.11,abs(e)));
  if(crown_.x>0.){ float k=-clump(p_*15.,mix(-.2,1.5,crown_.x),1.); c.a*=smoothstep(0.,.05,k); c.rgb=mix(vec3(.17,.07,.24),c.rgb,smoothstep(.08,.15,k)); }
  c.a*=(1.-hid(w))*there(w.x+scroll+${YEAR.toFixed(1)});`;
const CROWN_L = posesOf([rigOf(C, [
  [[490, 292, 50], [457, 276, 66], [410, 240, 80]],
  [[385, 290, 60], [392, 350, 50], [392, 415, 44]],
  [[360, 235, 40], [352, 215, 30], [345, 208, 20]]])], [[1, 1], [2, 1.2], [2, 1.05]], SHEET, "if(u.x*2432.>940.+(497.-326.9)*2.6) discard; " + LEAVES, `${HIDE}
${CLUMPS}`);
const CROWN_R = posesOf([rigOf(C, [
  [[498, 292, 50], [531, 278, 66], [590, 240, 90]],
  [[630, 300, 60], [648, 370, 46], [650, 440, 40]],
  [[640, 215, 36], [650, 200, 28], [655, 185, 20]]])], [[1, 1], [2, 1.2], [2, 1.05]], SHEET, "if(u.x*2432.<=940.+(488.-326.9)*2.6) discard; " + LEAVES, `${HIDE}
${CLUMPS}`);

/* ---------- Deerling's way: six leaps ---------- */
const HOPS = [[OUT, 815, 640, 0], [2.95, 925, 603, 235], [3.5, 1070, 603, 80], [4.05, 1220, 603, 100], [4.6, 1370, 603, 78], [5.15, 1520, 603, 88], [5.8, 1705, 600, 160]];
const fawn = (t: number) => { const i = clamp(HOPS.findIndex((h) => t < h[0]), 1, HOPS.length - 1), [t0, x0, y0] = HOPS[i - 1], [t1, x1, y1, high] = HOPS[i], p = clamp((t - t0) / (t1 - t0)), q = 4 * p * (1 - p); return [mix(x0, x1, p), mix(y0, y1, p) - high * q, p, i]; };
/** Sawsbuck's one leap out from behind the tree, to where it stands on the card. `x` and `y` are how far it still is from there. */
const stag = (t: number) => { const p = clamp((t - TREE + .12) / (LAND - TREE + .12)), q = 4 * p * (1 - p); return [-335 * (1 - p) ** 1.25, 34 * (1 - p) - 74 * q, p]; };
/** Its three leaps through the year: on the picture it stays where it is, and the year goes by. */
const LEAPS = [[RUN + .05, 8.4, 56], [8.54, 9.24, 60], [9.38, 10.3, 56]];
const leapt = (t: number) => { for (const [a, b, high] of LEAPS) if (t > a && t < b) { const p = (t - a) / (b - a); return [0, -high * 4 * p * (1 - p), p]; } return [0, 0, 1]; };
/** What the crown looks like: how much the wind has taken, from which season to which, how far. */
const crownAt = (t: number) => (t < GREEN ? [0, 0, 0, 0] : t < RED1 ? [0, 0, 1, ease(t, GREEN, GREEN + .36)] : t < SHED ? [0, 1, 2, ease(t, RED1, RED1 + .34)] : t < PINK ? [ease(t, SHED, SHED + .5), 2, 2, 0] : t < GREEN2 ? [0, 0, 0, 0] : t < RED ? [0, 0, 1, ease(t, GREEN2, GREEN2 + .4)] : t < RED + .7 ? [0, 1, 2, ease(t, RED, RED + .62)] : [0, 2, 2, 0]);
const kindAt = (X: number, i: number) => { const x = ((X - 30) % YEAR + YEAR) % YEAR + 30; return x < 240 ? [5, 6, 4][i % 3] : x < 460 ? [7, 8, 7][i % 3] : x < 985 ? [0, 1, 2, 9][i % 4] : x < 1236 ? 3 : [5, 6, 4][i % 3]; };

const LANDS = rowLand(CARD, "uniform vec4 glow_, wave;", `/* The wind goes softly through the leaves at the top and the flowers at the bottom. */
  float low=smoothstep(735.,860.,p.y)+smoothstep(170.,40.,p.y); vec2 q=p+env*low*(vec2(fb(vec2(p.x+scroll,p.y)*.009+vec2(T*.5,0.)),fb(vec2(p.x+scroll,p.y)*.009+vec2(5.,T*.5)))-.5)*vec2(17.,8.);
  float r=length((p-wave.xy)*vec2(1.,1.15)), k=(r-wave.z)/52.; float push=exp(-k*k)*wave.w; q-=normalize(p-wave.xy+.01)*push*12.;
  vec3 c=row(q); c+=c*(1.-c)*push*.9; return c;`, "vec3(.12,.07,.12)");
const PIECES = piecesOf(150, 5, [750, 300], "if(k.x<50.5){ vec2 s=abs(q); a=clamp(1.15-(s.x*s.y*70.+max(s.x,s.y)*1.15),0.,1.); } else { a=smoothstep(1.,.2,r)*.5; }");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, whole_ = along(t) + run(t), running = t > RUN, c = running ? whole_ - YEAR : whole_, scroll = c - YEAR, rush = (along(t + .012) + run(t + .012) - along(t - .012) - run(t - .012)) * .5, since = (at: number) => run(t) - run(at);
  const waves = [BLOOM + .22, PINK + .1, RED + .1], last = waves.filter((w) => t > w).pop() ?? 99, age = t - last;
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, each: WIDE, glow_: [0, 0, 0, 0], wave: [495, 280, Math.max(0, age) * 640, age > 0 ? bump(age, 0, .08, .35, .95) * (last === waves[2] ? 1.15 : .8) : 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const more = { M: 1, O: 6, scroll, each: WIDE, T: t };
  /** Nothing flies over its face. */
  const face = (x: number, y: number) => (t < WIND + 1.6 || t > TREE ? ease(Math.hypot(x + (running ? 0 : c - (t < 4 ? 0 : YEAR)) - 490 - (t < 4 || running ? 0 : stag(t)[0]), (y - 350 - (t < 4 ? 0 : running ? leapt(t)[1] : stag(t)[1])) * .8), 52, 80) : 1);
  /** What is always in the air: leaves in autumn, crystals in winter, blossoms in spring. */
  const flying = (front: boolean) => { for (let i = front ? 1 : 0; i < 46; i += 2) { const life = 4.5 + 3 * rnd(i), p = ((t + 20 * rnd(i + 1)) % life) / life, X = (YEAR * rnd(i + 2) + 70 * p) % YEAR, y = 60 + 600 * p + 220 * rnd(i + 3) - 120, x = X - c < -40 ? X - c + YEAR : X - c, kind = kindAt(X, i); if (x < 10 || x > 724) continue; piece(k, x + 14 * Math.sin(t * 1.1 + i), y, (front ? 12 : 8) + 5 * rnd(i + 4), kind === 3 ? .2 * Math.sin(t + i) : Math.sin(t * .8 + i) + i, t * 1.2 + i, kind, env * bump(p, 0, .12, .8, 1) * (front ? face(x, y) : 1)); } };
  k.clear(); flying(false);
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
  k.bits(programs.bits); k.clear(); usual();

  /* Sawsbuck: on its card at the start, and out from behind the tree at the end */
  const before = t < WIND + 1.6, up = before ? 0 : running ? c : YEAR;
  if (before || t > TREE - .14) {
    const [dx, dy, p] = before ? [0, 0, 1] : running ? leapt(t) : stag(t), air = before ? 0 : running ? bump(p, 0, .1, .86, 1) : 1 - ease(t, LAND - .16, LAND), fold = before ? 0 : bump(p, 0, .12, .62, .97), hit = before ? 0 : bump(t, LAND - .02, LAND + .1, LAND + .13, LAND + .5) + LEAPS.reduce((n, [, b], i) => n + (i < 2 ? .7 * bump(t, b - .02, b + .05, b + .07, b + .16) : bump(t, b - .02, b + .1, b + .13, b + .5)), 0), proud = before ? .8 * bump(t, WIND, WIND + .4, WIND + .8, WIND + 1.6) : bump(t, BLOOM - .1, BLOOM + .2, RUN - .25, RUN) + 1.25 * bump(t, RED - .06, RED + .26, RED + .9, STILL - .1), crouch = before ? 0 : bump(t, LAND + .1, BLOOM - .1, BLOOM - .04, BLOOM + .18) + .8 * bump(t, RUN - .2, RUN - .02, RUN + .02, RUN + .14) + .7 * bump(t, STAND + .02, RED - .1, RED - .04, RED + .16);
    const nod = -.045 * proud + .10 * crouch + .05 * hit, tilt = before ? 0 : mix(-.2, .13, ease(p, .1, .92)) * air, away = before ? 0 : ease(t, LAND - .14, LAND + .06), breath = env * Math.sin(t * 1.5);
    const how: Sway = (l, j) => [
      .012 * breath, (nod - .06 * tilt) * (j === 1 ? 1 : .5), -.16 * fold + .05 * env * Math.sin(t * 3.1) - .22 * crouch, .14 * fold - .05 * env * Math.sin(t * 2.7) + .22 * crouch, .3 * fold + .07 * env * Math.sin(t * 2.2),
      j === 1 ? .42 * fold : .2 * fold, j === 1 ? .5 * fold : .3 * fold, j === 1 ? -.75 * fold : 1.25 * fold, j === 1 ? -.62 * fold : 1.15 * fold][l] * (l === 0 && j === 1 ? 0 : 1);
    const px = 380 + dx + up - c, py = 490 + dy + 9 * hit + 4 * crouch, place = { alpha: gone, face: 1, ...more, seat: before ? 0 : 1 - away, edge_: [before || running ? 0 : mix(YEAR + 240, YEAR + 120, away), 9999] };
    // The crown sits on the horns, wherever the head is.
    const on = (x: number, y: number) => { const h = nod * 1.75, a = x - 503, b = y - 408, q = [503 + a * Math.cos(h) - b * Math.sin(h) - 380, 408 + a * Math.sin(h) + b * Math.cos(h) - 490]; return [px + q[0] * Math.cos(tilt) - q[1] * Math.sin(tilt), py + q[0] * Math.sin(tilt) + q[1] * Math.cos(tilt)]; };
    const shed = before ? ease(t, WIND + .1, WIND + 1.35) : 0;
    const [lost, ...turned] = before ? [shed, 2, 2, 0] : crownAt(t), bud = t > PINK ? PINK : BLOOM;
    if ((before && shed < 1) || (t > BLOOM && (lost < 1 || t > PINK))) for (const side of [0, 1]) {
      const late = bud + .07 * side, q = clamp((t - late) / .62), size = before ? 1 : 1 - Math.exp(-6.2 * q) * Math.cos(q * 8.4) * (1 - q), open = before ? 1 : ease(t, late, late + .75), dir = side ? 1 : -1, [hx, hy] = side ? on(531, 278) : on(457, 276), puff = .035 * (bump(t, GREEN, GREEN + .12, GREEN + .16, GREEN + .36) + bump(t, RED1, RED1 + .12, RED1 + .16, RED1 + .36) + bump(t, GREEN2, GREEN2 + .12, GREEN2 + .16, GREEN2 + .5) + 1.2 * bump(t, RED, RED + .16, RED + .2, RED + .8));
      const wave: Sway = (l, j) => (l === 1 ? dir * (-1.1 * (1 - open) * (j === 1 ? 1 : .5)) + env * .045 * Math.sin(t * 1.9 - j * .7 + side) - .1 * dir * puff * 20 * (j === 1 ? .5 : .3) : l === 2 ? env * .05 * Math.sin(t * 2.3 + side) : 0) + (before ? -.10 * bump(t, WIND, WIND + .5, WIND + .8, WIND + 1.4) * (l === 1 ? 1 : .2) : 0);
      (side ? CROWN_R : CROWN_L).draw(k, side ? programs.right : programs.left, 0, 0, 0, { pose: [hx, hy, Math.max(.001, size + puff) / C.s, tilt + nod * 1.4], crown_: [lost, ...turned], ...place }, wave);
    }
    STAG.draw(k, programs.stag, 0, 0, 0, { pose: [px, py, 1 / S.s, tilt], ...place }, how);
  }

  // The wind takes the crown apart from left to right, and all of it goes on ahead.
  if (t > WIND && t < 4.2) for (let i = 0; i < 120; i++) {
    const a = rnd(i + 900), born = WIND + .1 + 1.1 * a + .16 * rnd(i + 901), age = t - born, life = 1.3 + 1.1 * rnd(i + 902); if (age < 0 || age > life) continue;
    const hang = rnd(i + 906) < .35, x0 = 340 + 330 * a, y0 = hang ? 300 + 120 * rnd(i + 903) : 180 + 120 * rnd(i + 903), v = 420 + 330 * rnd(i + 904), X = x0 + v * (age - .32 * (1 - Math.exp(-age * 3))), y = y0 + 60 * age * age + 34 * Math.sin(age * 3.2 + i) * age + 40 * (rnd(i + 905) - .3) * age;
    piece(k, X - c, y, (9 + 9 * rnd(i + 907)) * ease(age, 0, .1), age * (3 + 3 * rnd(i)) + i, age * (4 + 5 * rnd(i + 3)) + i, [0, 1, 2, 9][i % 4], (1 - ease(age, life * .7, life)) * gone * face(X - c, y));
  }
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
  k.bits(programs.bits); k.clear(); usual();
  /* Deerling */
  if (t > OUT - .45 && t < TREE + .35) {
    const [X, y, p, hop] = fawn(Math.max(t, OUT)), peep = 70 * bump(t, OUT - .45, OUT - .2, OUT - .16, OUT), first = hop === 1, far = p < .5 ? 1 - ease(p, 0, .3) : ease(p, .66, 1), v = Math.cos(p * Math.PI), sit = hop === 1 ? 1 - ease(p, .4, .5) : hop === 6 ? 1 : 0;
    // Stretched the way it is painted in the middle of each leap, gathered where it touches the ground.
    const how: Sway = (l, j) => [0, -.07 * v, .26 * v + .05 * Math.sin(t * 9), -.28 * v, .62 * far, .52 * far, -.62 * far, -.8 * far][l] * (j > 1 ? 1.25 : 1) + (l === 0 && j > 1 ? .07 * far : 0);
    FAWN.draw(k, programs.fawn, 0, 0, 0, { pose: [X - c, y - peep * (first ? 1 : 0) * (t < OUT ? 1 : 0) + 7 * far, 1 / D.s, mix(-.27, .25, ease(p, .05, .95))], face: 1, alpha: gone, edge_: [0, YEAR + 240], ...more, seat: sit }, how);
  }

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); flying(true);
  // Where it touches the ground, what lies there flies up; and a few of them follow it.
  HOPS.slice(0, -1).forEach(([at, X, , ], i) => { const x = X - c, y = i ? 682 : 505, kind = kindAt(X, 0), all = kind === 3 ? [3, 3, 4] : kind === 5 ? [5, 6, 4] : [0, 1, 2]; if (x > -100 && x < 830) kick(k, t, at - .02, x, y, i ? 62 : 90, 15, i ? 18 : 30, all, 40 * i + 5, true); });
  if (t > OUT && t < TREE + .5) for (let i = 0; i < 70; i++) { const born = mix(OUT + .1, TREE + .1, i / 70), age = t - born, life = .7 + .5 * rnd(i + 40); if (age < 0 || age > life) continue; const [X, y] = fawn(born); piece(k, X - c - 60 + 60 * rnd(i + 41) - 30 * age, y - 30 + 95 * rnd(i + 42) + 60 * age * age, (6 + 7 * rnd(i + 43)) * ease(age, 0, .1), i + age * 3, age * 5 + i, kindAt(X - 60, i), (1 - ease(age, life * .5, life)) * gone); }
  // Everything the tree has on it comes out with Sawsbuck.
  kick(k, t, TREE - .05, 235 - since(TREE), 655, 60, 14, 26, [7, 8, 5, 7], 300, true); kick(k, t, LAND - .03, 330 - since(LAND), 698, 90, 14, 26, [7, 0, 5], 340, true); kick(k, t, LAND, 480 - since(LAND), 700, 80, 14, 26, [0, 2, 7], 380, true);
  LEAPS.forEach(([a, b], i) => { kick(k, t, a, 330 - since(a), 700, 80, 14, 22, [[7, 0, 1], [0, 1, 3], [5, 6, 4]][i], 420 + 40 * i, true); kick(k, t, b - .02, 430 - since(b), 700, 90, 14, i < 2 ? 26 : 34, [[0, 1, 2], [3, 3, 4], [0, 7, 2]][i], 440 + 40 * i, true); });
  // Each season bursts out of the crown.
  const burst = (at: number, n: number, seed: number, kinds: number[], much: number) => { const age = t - at; if (age < 0 || age > 2.4) return; for (let i = 0; i < n; i++) { const life = 1 + 1.3 * rnd(i + seed); if (age > life) continue; const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (.15 + 1.9 * rnd(i + seed + 1)), v = (300 + 560 * rnd(i + seed + 2)) * much, d = (1 - Math.exp(-age * 2.7)) / 2.7, x_ = (side < 0 ? 440 : 560) - since(at) + (rnd(i + seed + 3) - .5) * 170; const x = x_ + Math.cos(a) * v * d + 22 * Math.sin(age * 2.6 + i) * age, y = 265 + (rnd(i + seed + 4) - .5) * 90 + Math.sin(a) * v * d + 88 * age * age; piece(k, x, y, (9 + 12 * rnd(i + seed + 5) ** 1.5) * ease(age, 0, .12), i + age * 3 * (rnd(i) - .5), age * (4 + 4 * rnd(i + 5)) + i, kinds[i % kinds.length], (1 - ease(age, life * .6, life)) * gone * face(x, y)); } };
  burst(BLOOM + .12, 74, 500, [5, 6, 6, 4], .95); burst(GREEN + .06, 34, 640, [5, 7, 8], .7); burst(RED1 + .06, 40, 700, [7, 0, 1], .7); burst(SHED + .04, 90, 880, [0, 1, 2, 9], .8); burst(PINK + .08, 70, 560, [5, 6, 4], .9); burst(GREEN2 + .06, 40, 610, [5, 7, 8], .75); burst(RED + .08, 120, 780, [0, 1, 2, 9], 1.2);
  k.bits(programs.bits);
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const rustle = (at: number, long: number, how: number, from = 0, to = 0) => { wind(at, long, { kind: "highpass", tone: [[0, 3400], [.3, 5200], [1, 3600]], loud: [[.1, .24 * how], [.45, .1 * how]], pan: [from, to] }); wind(at + .04, long * .8, { kind: "bandpass", tone: [[0, 1500], [1, 800]], loud: [[.14, .18 * how], [.5, .07 * how]], q: .8, pan: [from, to] }); };
  wind(WIND - .1, 2.1, { kind: "bandpass", tone: [[0, 360], [.45, 900], [1, 420]], loud: [[.4, .34], [.8, .14]], q: .7, pan: [-.4, .5] }); rustle(WIND + .05, 1.6, 1.1, -.2, .6);
  rustle(OUT - .05, .7, 1); say(585, OUT + .15, .6, 1.03);
  // Leaves, then snow, then grass under its feet.
  HOPS.slice(1, -1).forEach(([at, X], i) => { const snow = X > 985 && X < 1236; thud(at, snow ? 90 : 130, 62, .13, .2); wind(at - .02, .3, snow ? { kind: "highpass", tone: [[0, 2600], [1, 1900]], loud: [[.1, .2], [.4, .08]] } : { kind: "bandpass", tone: [[0, 2100], [1, 900]], loud: [[.1, .2], [.4, .07]], q: .8, pan: [-.1 + .1 * i, 0] }); });
  wind(TREE - .25, 1.1, { kind: "bandpass", tone: [[0, 420], [.5, 1000], [1, 380]], loud: [[.4, .34], [.8, .12]], q: .8 }); rustle(TREE - .05, .8, 1.1, -.4, 0); thud(LAND, 95, 44, .34, .5); thud(LAND + .05, 80, 42, .3, .3);
  say(586, BLOOM + .02, .85, 1); rustle(BLOOM + .05, 1, 1.2, -.3, .3); rustle(GREEN, .6, .7, .3, -.3); rustle(RED1, .6, .8, -.2, -.5); rustle(SHED, .8, 1.1, 0, -.6); rustle(PINK, .8, 1, .3, -.2); rustle(GREEN2, .7, .8, .3, -.3); say(586, RED + .02, .8, .94);
  LEAPS.forEach(([a, b], i) => { wind(a, b - a, { kind: "bandpass", tone: [[0, 420], [.5, 950], [1, 400]], loud: [[.4, .28], [.8, .1]], q: .8, pan: [.3, -.3] }); thud(b, 95, 44, i < 2 ? .22 : .34, i < 2 ? .36 : .5); thud(b + .05, 80, 42, .2, .24); }); rustle(RED, 1.8, 1.6, -.4, .5);
  wind(RED - .05, 2.2, { deep: true, kind: "lowpass", tone: [[0, 240], [.35, 850], [1, 220]], loud: [[.25, .5], [.7, .2]] });
}

/** Those who come first have cards of their own, so here they are quicker. */
export const sawsbuck: Movie = quicker({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [585, 586], net: [56, 64], programs: { home: REST, land: LANDS, stag: STAG.shader, fawn: FAWN.shader, left: CROWN_L.shader, right: CROWN_R.shader, bits: PIECES }, paint, score }, 2.35, 6.3, 1.2);
