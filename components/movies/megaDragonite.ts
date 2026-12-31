// Mega Dragonite ex, Ascended Heroes 290. The clouds, the ribbons and the stars of the painting stand round it in a whirl, and its family is in there with it. The whirl begins to turn: Dratini, Dragonair and Dragonite dive into the clouds, it grows dark, and they ride round on it, faster and faster, while Mega Dragonite draws itself together over the shining pearl. Then it opens its great wings: the light runs out over the whirl, the stars fly, and slowly everybody comes to rest where they were painted.
// All of it is the card's own painting and stays inside of it: the clouds that stream are the painted ones, and so are everybody and every star.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, figureOf, frame, HOME as REST, landOf, layHome, lives, soften } from "./hand";
import { limbs, type Bend } from "./limbs";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 10.8, WAKE = 1.0, OPEN = 5.9, STILL = END - 1.9, PEARL = [328, 855];
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 372, 440, 382], [2.6, 367, 450, 376], [4.4, 367, 450, 366], [OPEN - .15, 356, 480, 330], [OPEN + .4, 367, 440, 389], [STILL, 367, 451, 389]], .35)
  : soften([[.95, 368, 390, 650], [2.2, 367, 425, 655], [3.6, 367, 447, 660], [4.8, 367, 450, 650], [OPEN - .12, 360, 440, 590], [OPEN + .4, 367, 286, 668], [6.55, 367, 306, 668], [7.2, 367, 420, 668], [7.8, 367, 430, 668], [STILL, 367, 400, 668]], .35));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .16) : 0);

/* ---------- The whirl ---------- */
/** How far it has turned, in radians; everybody who rides on it goes just as far. */
const turned = path(soften([[.8, 0], [1.3, 0], [2.2, .42], [3.4, 2.0], [4.6, 4.3], [OPEN, 7.4], [6.7, 9.6], [7.5, 11.0], [8.3, 11.65], [STILL, 11.8], [END, 11.8]], .3));
const storm = (t: number) => ease(t, WAKE + .1, 2.3) * (1 - ease(t, 7.3, STILL)), night = (t: number) => ease(t, 1.4, 3.0) * (t > OPEN + 1.6 ? 0 : 1);
/** The painting itself, turned round the middle: twice, each a little way, and always the one that is not just going back. So it streams on and on and stays what it is. */
const STREAM = `uniform vec4 whirl; /* how far it has turned, how much of it there is, how fast, how dark */
const vec2 EYE=vec2(367.,520.), WIDE=vec2(300.,215.);
float ring_(vec2 p){ float r=length((p-EYE)/WIDE); return smoothstep(1.42,.98,r)*smoothstep(790.,725.,p.y)*smoothstep(210.,340.,p.y); }
vec2 spun(vec2 p, float a){ vec2 e=(p-EYE)/WIDE; float r=length(e); a*=mix(1.25,.8,clamp(r,0.,1.)); return EYE+WIDE*vec2(e.x*cos(a)+e.y*sin(a),e.y*cos(a)-e.x*sin(a)); }
vec3 paint_(vec2 p){ return textureLod(L,(clamp(p,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.),0.).rgb; }
vec3 stream(vec2 p){ float on=ring_(p)*whirl.y; if(on<=.001) return paint_(p); float s=whirl.x/.62, f=fract(s), g=fract(s+.5), w=smoothstep(.12,.88,abs(2.*f-1.)); vec3 a=vec3(0.), b=vec3(0.); for(int i=0;i<3;i++){ float j=(float(i)-1.)*.014*whirl.z; if(w<.999) a+=paint_(spun(p,((f-.5)*.62+j)*on)); if(w>.001) b+=paint_(spun(p,((g-.5)*.62+j)*on)); } return mix(a,b,w)/3.; }`;
const DUSK = "vec3 dusk_(vec3 c){ return pow(c,vec3(2.3))*vec3(.25,.33,.56)+c*vec3(.03,.045,.12); }";
const LANDS = landOf(CARD, 30, `${STREAM} ${DUSK} uniform vec4 burst;`, `
  vec2 far=p-vec2(360.,470.); float d=length(far), rim=(d-burst.x*(1.+.12*(ns(p*.02)-.5)))/75., push=exp(-rim*rim)*burst.y;
  vec2 q=p-far/max(d,1.)*push*13.; float edge=smoothstep(150.,260.,abs(p.x-367.)); q+=env*edge*(1.-ring_(p))*2.4*vec2(sin(T*1.1+p.y*.016),cos(T*.9+p.x*.014));
  vec3 c=stream(q); float star=mask(p).b*(1.-ring_(p)*whirl.y); star=max(star,smoothstep(.16,.34,min(c.r,c.g)-c.b)*smoothstep(.8,.95,c.r));
  float pearl=exp(-dot(p-vec2(328.,855.),p-vec2(328.,855.))/mix(9000.,62000.,burst.z))*burst.z, dark=whirl.w*smoothstep(-.7,.5,rim);
  vec3 low=dusk_(c); low=mix(low,c,clamp(star*.95+pearl*.85,0.,1.)); c=mix(c,low,dark);
  c+=c*(1.-c)*push*1.0*vec3(1.,.82,.6)+c*pearl*.12*vec3(1.,.8,.5); return c;`, "vec3(.98,.9,.95)");

/* ---------- Mega Dragonite: back, head, the arm it throws up, the tail, the feet ---------- */
const BODY = limbs([
  { way: [[384, 590, 92], [335, 480, 84], [348, 392, 60]] },
  { way: [[346, 366, 32], [350, 312, 58], [372, 262, 40]], on: [0, 2], front: 2 },
  { way: [[392, 384, 32], [440, 346, 40], [508, 310, 34]], on: [0, 2], front: 1.8 },
  { way: [[440, 560, 60], [512, 640, 62], [545, 735, 62], [500, 822, 52], [436, 872, 40]], on: [0, 0] },
  { way: [[350, 612, 40], [336, 660, 30], [326, 708, 28]], on: [0, 0] }, { way: [[290, 520, 34], [250, 520, 36], [204, 516, 34]], on: [0, 1] },
]);
/** lit: how white, how much brighter, how dark it is, and how much the pearl shines on it. */
const LIT = "uniform vec4 lit;", GLOW = "float under=exp(-dot(w-vec2(328.,855.),w-vec2(328.,855.))/70000.)*lit.w; c.rgb=mix(c.rgb,c.rgb*vec3(.5,.44,.66),lit.z*(1.-.9*under)); c.rgb+=c.rgb*(1.-c.rgb)*under*vec3(.9,.6,.25); c.rgb=mix(c.rgb,vec3(1.,.965,.82),lit.x); c.rgb+=c.rgb*lit.y*vec3(.32,.26,.12);";
const MEGA = figureOf([175, 250, 410, 622], `${BODY.glsl} ${LIT}`, "u=a*vec2(820.,1244.)/vec2(1950.,1244.); p=limb(b);", GLOW);
const wing = (x: number, w: number, part: number[], joint: number[]) => figureOf(part, `uniform vec4 beat; ${LIT}`, `u=a*vec2(${w}.,1003.)/vec2(1200.,1010.)+vec2(${x}./1200.,0.); vec2 j=vec2(${joint}), d=b-j; float far=length(d)/330.; d.x*=beat.x*(1.-.12*far*beat.w); d.y*=beat.z; d=turn(d,vec2(0.),beat.y*(.3+.7*far)); p=j+d;`, GLOW);
const LEFT = wing(0, 579, [74.5, -161, 289.5, 501.5], [356, 276]), RIGHT = wing(620, 564, [361.5, -161, 282, 501.5], [382, 272]);
const moves = (t: number): Bend => {
  const env = lives(t, END), duck = bump(t, 1.5, 3.2, OPEN - .5, OPEN + .06) * .75 + .55 * bump(t, OPEN - 1.1, OPEN - .2, OPEN - .08, OPEN + .1), joy = bump(t, OPEN - .02, OPEN + .3, 7.4, 8.6);
  return (l, j, s) => {
    if (l === 0) return env * .02 * Math.sin(t * 1.6 - s) + .05 * duck - .04 * joy;
    if (l === 1) return j ? 0 : env * .04 * Math.sin(t * 1.4 + 1) + .17 * duck - .03 * joy;
    if (l === 2) return env * .04 * Math.sin(t * 2.1 - s) + .3 * duck - .05 * joy + .035 * joy * Math.sin(t * 6);
    if (l === 3) return (env * (.03 + .06 * s) * Math.sin(t * 2.2 - s * 2.6) - .06 * duck + .05 * joy) * (1 - .6 * s);
    return env * .06 * Math.sin(t * 2 + l) - .16 * duck + (l === 4 ? .12 : .16) * joy;
  };
};

/* ---------- The family, as they are painted in the clouds of the card ---------- */
interface Rider { sheet: number[]; part: number[]; /** Which way it looks. */ looks: number; /** Where it is on the whirl when that has not turned yet. */ from: number; dives: number; back: number; tall: number; /** How much of it is under the clouds. */ deep: number }
const FAMILY: Rider[] = [
  { sheet: [830, 650, 260, 380], part: [105, 325, 130, 190], looks: -1, from: 2.75, dives: 1.35, back: 7.75, tall: 150, deep: .34 },
  { sheet: [1100, 650, 320, 550], part: [485, 430, 160, 275], looks: 1, from: 6.6, dives: 1.6, back: 7.95, tall: 205, deep: .4 },
  { sheet: [1430, 650, 520, 450], part: [160, 625, 260, 225], looks: 1, from: 4.75, dives: 1.85, back: 7.6, tall: 150, deep: .5 }];
/** `sink` is how high the clouds stand on it: beyond that line it is in them. */
const KIN = figureOf([0, 0, 1, 1], `uniform vec4 sheet, part; uniform float sink; ${LIT} `, "u=(sheet.xy+a*sheet.zw)/vec2(1950.,1244.); b=part.xy+a*part.zw; own=b; p=b; p.x+=env*(1.-a.y)*(1.-a.y)*7.*sin(T*2.6-a.y*2.4+part.x);",
  `${GLOW} c.a*=smoothstep(4.,-30.,w.y-sink);`);
/** Where one of them is on the whirl: x, y, size, which way it looks, how far in front (1) or behind (-1), the line of the clouds, how it leans. */
function rides(r: Rider, t: number, tall: boolean) {
  const a = r.from + turned(t)[0], z = Math.sin(a), size = mix(.62, 1.02, (z + 1) / 2) * (tall ? .8 : 1), up = clamp(Math.abs(z) * 1.7 - .2) ** .7, high = bump(t, OPEN - .1, OPEN + .35, 6.9, 7.5), sea = (tall ? 565 : 512) - 78 * high * (tall ? 1 : .5) + z * (tall ? 150 : 84) * (1 - .1 * high);
  return { x: 367 + Math.cos(a) * (tall ? 132 : 235), y: sea + r.tall * size * ((1 - up) * 1.1 + r.deep) + (1 - up) * 20 - up * 40 * high, size, face: (z > 0 ? 1 : -1) * r.looks, z, sea, lean: -Math.cos(a) * (z > 0 ? 1 : -1) * .2 };
}
const PIECES = piecesOf(150, 9, [1350, 150], "a=max(smoothstep(.5,.34,r),.4*smoothstep(1.,.25,r));");
/** Two long wisps of the painted clouds. */
const WISPS = piecesOf(384, 2, [768, 384]);
const GOLDS = [0, 1, 0, 2, 6], PINKS = [3, 4, 8, 5, 7];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, tall = res[0] < res[1], { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), alpha = 1 - whole, dark = night(t), after = Math.max(0, t - OPEN), fast = (turned(t + .04)[0] - turned(t - .04)[0]) / .08, whirl = [turned(t)[0], storm(t), fast, dark];
  const pearl = ease(t, 1.7, 3.2) * .55 + .45 * ease(t, 4, OPEN - .1), shine = pearl * (1 - ease(t, OPEN + .1, OPEN + 1.3)), run = after * 720, light = t < OPEN ? 1 : 1 - ease(run, 120, 420);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, whirl, burst: [t < OPEN ? -400 : run, bump(t, OPEN, OPEN + .08, OPEN + .5, OPEN + 1.3), shine, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), common = { M: 1, res, cam, T: t, env, open: 0, face: 1, squash: [1, 1] }; over();
  const start = () => { k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 8); }, done = () => { k.bits(programs.bits); k.clear(); over(); };

  /* ---------- The family: at home, or on the whirl ---------- */
  const family = (front: boolean) => FAMILY.forEach((r) => {
    const { sheet, part } = r, [px, py, pw, ph] = part, mid = [px + pw / 2, py + ph], gone = ease(t, r.dives, r.dives + .5) * (1 - ease(t, r.back, r.back + .75)), how = { ...common, H: 3, sheet, part, mid, alpha };
    if (gone < 1) { if (!front) k.net(programs.kin, { ...how, pose: [mid[0], mid[1] + ph * 1.02 * gone, 1, 0], sink: gone > 0 ? mid[1] - 22 * ease(gone, 0, .15) : 2000, lit: [0, 0, dark, 0] }); return; }
    const at = rides(r, t, tall), here = ease(t, r.dives + .5, r.dives + .9) * (1 - ease(t, r.back - .4, r.back)); if (at.z > 0 !== front || here <= 0) return;
    k.net(programs.kin, { ...how, face: at.face, pose: [at.x, at.y + 60 * (1 - here), at.size, at.lean * at.face * r.looks], sink: at.sea + 16, lit: [0, .3 * hit(t, OPEN, 1.4), dark * light * (front ? .45 : .75), shine * .7], alpha: alpha * ease(here, 0, .3) }); });
  /** Stars that go round with the clouds, and what the family leaves behind it. */
  const wake = (front: boolean) => {
    const on = storm(t); for (let i = 0; i < 74; i++) { const a = rnd(i) * 6.2832 + turned(t)[0] * (1 + .12 * (rnd(i + 1) - .5)), z = Math.sin(a); if (z > 0 !== front) continue; const out = .62 + .6 * rnd(i + 2), s = mix(.6, 1.1, (z + 1) / 2), big = i % 4 === 0; piece(k, 367 + Math.cos(a) * 285 * out * (tall ? .7 : 1), 520 + z * 175 * out + 16 * Math.sin(t * 1.2 + i), (big ? 12 + 9 * rnd(i + 3) : 3 + 3 * rnd(i + 3)) * s, .3 * Math.sin(t + i), 0, big ? (i % 8 ? PINKS[(i >> 2) % 5] : GOLDS[(i >> 3) % 5]) : 50, on * (front ? 1 : .8) * ease(Math.abs(z), 0, .2) * alpha); }
    FAMILY.forEach((r, n) => { for (let i = 0; i < 26; i++) { const age = .05 + .62 * (i / 26), born = t - age; if (born < r.dives + .8 || t > r.back) continue; const at = rides(r, born, tall); if (at.z > 0 !== front) continue; const own = rnd(i + n * 40 + Math.floor(t * 0)); piece(k, at.x + (own - .5) * 60 * at.size, at.sea - 26 * at.size - 60 * rnd(i + n * 40 + 3) * at.size + 30 * age, (i % 5 === 0 ? 11 : 3.4) * at.size * (1 - age), own * 6, 0, i % 5 === 0 ? (n === 2 ? 4 : 0) : 50, (1 - age / .68) * clamp(Math.abs(at.z) * 2.5) * alpha); } }); };

  /** The wisps that stream with the whirl, and one over the end of everybody who swims in it. */
  const wisps = (front: boolean) => {
    const on = storm(t); if (on <= 0) return; k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.wisps.p); if (programs.wisps.at.F) gl.uniform1i(programs.wisps.at.F, 5);
    const one = (x: number, y: number, size: number, turn: number, kind: number, a: number) => { const near = shine * Math.exp(-((x - PEARL[0]) ** 2 + (y - PEARL[1]) ** 2) / 70000), d = dark * light * (1 - .7 * near); const way = (kind ? -1 : 1) * (front ? 1 : -1), w = way < 0 ? 1 / .88 : 1; k.bit(x, y, size, turn, w * mix(1, .47, d), w * mix(1, .5, d), w * mix(1, .8, d), a * alpha, kind, way); };
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + .3 * rnd(i + 60) + turned(t)[0] * (.93 + .14 * rnd(i + 61)), z = Math.sin(a); if (z > 0 !== front) continue; const s = mix(.7, 1.25, (z + 1) / 2) * (.8 + .4 * rnd(i + 62)); one(367 + Math.cos(a) * 310, (tall ? 600 : 545) + z * (tall ? 165 : 100) + 40 * (rnd(i + 63) - .5), 100 * s * ease(on, 0, .7), (front ? 1 : -1) * (-.22 - Math.cos(a) * .25), i % 3 === 0 ? 1 : 0, ease(on, 0, .4) * ease(Math.abs(z), 0, .25)); }
    FAMILY.forEach((r) => { const here = ease(t, r.dives + .5, r.dives + .9) * (1 - ease(t, r.back - .4, r.back)), at = rides(r, t, tall); if (at.z > 0 !== front || here <= 0) return; const side = front ? 1 : -1, a = ease(Math.abs(at.z), .05, .3) * here; one(at.x + side * 30 * at.size, at.sea + 16, 98 * at.size, -.34 * side, 0, a); });
    k.bits(programs.wisps); k.clear(); over();
  };
  start(); wake(false); done(); family(false); wisps(false);

  /* ---------- Mega Dragonite ---------- */
  const fold = .62 * bump(t, 1.5, 3.4, OPEN - .5, OPEN + .02) + .3 * bump(t, OPEN - 1, OPEN - .16, OPEN - .06, OPEN + .16), beats = ease(t, OPEN + .3, OPEN + .8) * (1 - ease(t, 7.7, STILL)) * Math.sin(after * 4.6), snap = hit(t, OPEN, 2.2);
  const wing_ = (side: number) => [1 - .46 * fold + .1 * Math.max(0, -beats) - .12 * Math.max(0, beats) + .07 * snap, side * (.03 * env * Math.sin(t * 2.1) - .36 * fold - .15 * beats + .12 * snap), 1 - .14 * fold, beats];
  const rise = bump(t, OPEN - .02, OPEN + .3, 7.1, 8.5), sat = bump(t, 1.5, 3.2, OPEN - .4, OPEN + .05), how = { ...common, mid: PEARL, pose: [PEARL[0], PEARL[1], 1 - .035 * sat + .075 * rise + .008 * env * Math.sin(t * 1.7), .02 * sat - .03 * rise], squash: [1 + .02 * sat, 1 - .02 * sat], lit: [0, .4 * hit(t, OPEN, 1.5), dark * light * .8, shine], alpha };
  k.net(programs.left, { ...how, H: 7, beat: wing_(-1) }); k.net(programs.right, { ...how, H: 7, beat: wing_(1) }); k.net(programs.mega, { ...how, H: 3, ...BODY.pose(moves(t)) });

  family(true);
  wisps(true);
  start(); wake(true);
  // Stars run down to the pearl, and it shines more and more.
  if (t > 2.2 && t < OPEN) for (let i = 0; i < 90; i++) { const life = .9 + .5 * rnd(i + 5), born = 2.2 + (OPEN - 2.9) * Math.sqrt(i / 90), p = (t - born) / life; if (p <= 0 || p >= 1) continue; const a = rnd(i + 1) * 6.2832 + 1.6 * p, d = (1 - p) ** 1.5 * (170 + 230 * rnd(i + 2)); piece(k, PEARL[0] + Math.cos(a) * d, PEARL[1] - Math.abs(Math.sin(a)) * d * .95 - 8, (i % 3 ? 4 : 14) * mix(1, .5, p), a, 0, i % 3 ? 50 : GOLDS[i % 5], Math.min(1, p * 5) * ease(1 - p, 0, .12) * alpha); }
  // And they fly.
  if (t > OPEN - .02) for (let i = 0; i < 170; i++) { const age = t - OPEN - .16 * rnd(i + 7), life = 1.3 + 1.4 * rnd(i + 8); if (age < 0 || age > life) continue; const a = i * 2.39996 + .9 * (1 - Math.exp(-age * 2)), near = .55 + rnd(i + 9) ** 2, go = (60 + 420 * Math.sqrt(rnd(i + 10))) * near * (1 - Math.exp(-age * 2.7)), big = i % 3 !== 0, p = age / life; piece(k, 360 + Math.cos(a) * (70 + go), 470 + Math.sin(a) * (70 + go) * .9 + 34 * age * age, big ? (11 + 10 * rnd(i + 11)) * near : 3 + 3 * rnd(i + 11), .5 * Math.sin(t + i), .7 * Math.sin(age * 2 + i), big ? (i % 2 ? GOLDS[i % 5] : PINKS[i % 5]) : 50, bump(p, 0, .09, .6, 1) * alpha * env); }
  done(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  // The whirl: a soft wind that goes round us, and comes round faster.
  let side = 1; [1.3, 2.3, 3.2, 3.95, 4.55, 5.05, 5.5].forEach((at, i) => { side = -side; wind(at, 1.25, { kind: "bandpass", tone: [[0, 340 + 40 * i], [.5, 620 + 90 * i], [1, 360 + 45 * i]], loud: [[.5, .2 + .035 * i], [.85, .08]], q: .6, pan: [side * .7, -side * .7] }); });
  say(147, 2.75, .5, 1.05); say(148, 3.7, .5, 1);
  wind(OPEN - .06, 1.5, { deep: true, kind: "lowpass", tone: [[0, 300], [.25, 1500], [1, 260]], loud: [[.16, .8], [.6, .28]] }); thud(OPEN, 105, 45, .5, .55); say(149, OPEN + .1, .95, .88);
  [6.55, 7.25].forEach((at) => wind(at, .8, { kind: "lowpass", tone: [[0, 260], [.4, 820], [1, 240]], loud: [[.35, .34]] }));
  wind(7.5, 1.4, { kind: "bandpass", tone: [[0, 620], [1, 340]], loud: [[.3, .2], [.8, .06]], q: .6, pan: [.4, -.2] });
}

export const megaDragonite: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .22 * hit(t, OPEN, 3.6), files: { land: 0, home: 9, mask: 1, card: 2, him: 3, fly: 7, bits: 8, cloud: 5 }, voices: [147, 148, 149], net: [60, 60], programs: { home: REST, land: LANDS, mega: MEGA, left: LEFT, right: RIGHT, kin: KIN, bits: PIECES, wisps: WISPS }, paint, score };
