// Alakazam ex, 151 201. A room in which nothing is in its place, and somebody with two spoons in the middle of it.
// The spoons begin to shine, and everything lifts: bottles, books, plates, the bowl with the sugar in it. It all goes round Alakazam while the clock goes on and on and the day outside turns to evening and to night. Then it opens its mind: time stands still for a moment - and runs backwards. The hands whirl the wrong way round, it is day again, and every single thing goes back the way it came, to where it lay. It is as untidy as before.
// All of it is cut out of the painting, and so are the flakes of light; the shine round the things is the one painted round the spoons.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6;
/* ---------- When ---------- */
const GLOW = 1.35, LIFT = 2.05, STOP = 6.45, BACK = 6.95, STILL = END - 1.95;

/* ---------- What lies about ---------- */
const SHEET: [number, number] = [2048, 1976];
const ROOM: Cell[] = [
  { part: [941, 1329, 435, 229], at: [30.0, 101.5], s: 2.08 }, // top
  { part: [34, 1612, 310, 194], at: [76.2, 222.7], s: 2.08 }, // mid
  { part: [946, 1612, 403, 163], at: [30.0, 358.5], s: 2.08 }, // low
  { part: [34, 1329, 369, 249], at: [526.5, 321.5], s: 2.08 }, // jars
  { part: [569, 1329, 338, 235], at: [440.0, 463.1], s: 2.08 }, // under
  { part: [1109, 34, 526, 438], at: [450.8, 550.8], s: 2.08 }, // pile
  { part: [673, 34, 402, 537], at: [510.8, 698.8], s: 2.08 }, // front
  { part: [1654, 1329, 121, 213], at: [30.0, 205.4], s: 2.08 }, // jug2
];
/** Everything that flies, and how far down it goes round. */
const THINGS: [Cell, number][] = [
  [{ part: [1410, 1329, 70, 229], at: [112.7, 79.2], s: 2.08 }, -1], // bottle
  [{ part: [378, 1612, 138, 177], at: [40.8, 341.5], s: 2.08 }, 0], // plate1
  [{ part: [1383, 1612, 84, 163], at: [155.0, 340.0], s: 2.08 }, -1], // dot
  [{ part: [1847, 1612, 95, 142], at: [110.0, 352.7], s: 2.08 }, -1], // plate2
  [{ part: [437, 1329, 98, 245], at: [561.2, 275.0], s: 2.08 }, -1], // lamp
  [{ part: [34, 1840, 165, 132], at: [133.1, 553.5], s: 2.08 }, 1], // vase
  [{ part: [1145, 996, 270, 267], at: [588.8, 471.9], s: 2.08 }, 9], // clock
  [{ part: [233, 1840, 326, 127], at: [456.9, 571.2], s: 2.08 }, 0], // book
  [{ part: [550, 1612, 362, 168], at: [311.9, 656.5], s: 2.08 }, 1], // jug
  [{ part: [1701, 1612, 112, 146], at: [218.5, 702.7], s: 2.08 }, 0], // cup
  [{ part: [1669, 34, 178, 338], at: [531.9, 676.9], s: 2.08 }, 0], // flask
  [{ part: [1514, 1329, 106, 214], at: [631.2, 716.2], s: 2.08 }, 1], // jar
  [{ part: [1449, 996, 297, 267], at: [125.8, 767.7], s: 2.08 }, 1], // stack
  [{ part: [697, 996, 414, 268], at: [335.0, 801.2], s: 2.08 }, 1], // bowl
  [{ part: [1501, 1612, 166, 152], at: [575.8, 812.3], s: 2.08 }, 0], // mortar
];
const CLOCK = THINGS.findIndex(([, level]) => level === 9), HANDS: Cell[] = [{ part: [679, 1840, 66, 75], at: [628.8, 503.4], s: 2.6 }, { part: [593, 1840, 52, 88], at: [645.7, 525.7], s: 2.6 }, { part: [779, 1840, 48, 44], at: [656.5, 514.6], s: 2.6 }];
const SPOON: Cell[] = [{ part: [34, 996, 282, 299], at: [343.1, 221.5], s: 3.12 }, { part: [350, 996, 313, 292], at: [366.1, 361.9], s: 3.12 }];
const AC: Cell = { part: [34, 34, 605, 928], at: [212.3, 270.8], s: 2.6 };
/** How far round it all has gone. The same way there and back. */
const ROUND = 3.7, AROUND = path(soften([[LIFT, 0], [LIFT + .7, .12], [STOP - .55, ROUND - .45], [STOP, ROUND], [BACK, ROUND], [BACK + .4, ROUND - .3], [BACK + 1.7, .35], [BACK + 2.45, 0], [STILL + .2, 0]], .3));
const turned = (t: number) => AROUND(t)[0];
/** How high it is lifted: 0 it lies, 1 it flies. */
const lifted = (i: number, t: number) => ease(t, LIFT + .9 * rnd(i + 5), LIFT + 1.5 + .9 * rnd(i + 5)) * (1 - ease(t, BACK + .55 + .8 * rnd(i + 9), BACK + 1.75 + .8 * rnd(i + 9)));
const MID = [338, 432];
const WAY = THINGS.map(([{ part, at, s }, level], i) => { const x = at[0] + part[2] / s / 2, y = at[1] + part[3] / s / 2; return { x, y, a: Math.atan2((y - MID[1]) * .8, x - MID[0]), r: 232 + 42 * rnd(i + 20), down: MID[1] + level * 122 - 6 + 30 * (rnd(i + 21) - .5) }; });
/** Where it is, how large, how it is tipped, and how near it is: over 0 it passes in front. */
function place(i: number, t: number, narrow: boolean) {
  const up = lifted(i, t), w = WAY[i], float = up * Math.sin(t * 1.5 + i * 2.1);
  if (i === CLOCK) return [mix(w.x, narrow ? 474 : 556, up), mix(w.y, narrow ? 196 : 318, up) + 7 * float, mix(1, narrow ? 1.22 : 1.5, up), .10 * float, 1, up];
  const a = w.a + turned(t), z = Math.sin(a); return [mix(w.x, MID[0] + w.r * Math.cos(a), up), mix(w.y, w.down + 52 * z, up) + 9 * float, mix(1, .92 + .26 * z, up), up * (.34 * Math.sin(a * 1.3 + i) + .10 * float), THINGS[i][1] < 0 ? -1 : up < .02 ? 1 : z, up];
}
/** What the clock says: on and on, and then back. */
const TIME = path(soften([[0, 0], [LIFT + .4, 0], [LIFT + 1.4, .10], [STOP - .4, 1.0], [STOP, 1.06], [BACK, 1.06], [BACK + .5, .9], [BACK + 1.75, .06], [BACK + 2.3, 0], [END, 0]], .22));
const time = (t: number) => TIME(t)[0];
const night = (t: number) => ease(t, LIFT + 1.3, STOP - 1) * (1 - ease(t, BACK + .25, BACK + 1.6)), evening = (t: number) => { const n = night(t); return 4 * n * (1 - n); };
const flash = (t: number) => (t < STOP ? 0 : Math.exp(-(t - STOP) * 2.6) * ease(t, STOP, STOP + .07));
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 330, 451, 386], [GLOW + .2, 372, 400, 330], [LIFT + 1.2, 366, 430, 386], [4.6, 372, 420, 386], [STOP - .1, 374, 385, 366], [STOP + .5, 372, 400, 386], [BACK + 1.6, 360, 440, 386], [STILL, 330, 451, 386]], .4)
  : soften([[.95, 367, 400, 640], [GLOW + .2, 395, 372, 500], [LIFT + 1.2, 367, 430, 640], [4.6, 367, 440, 656], [STOP - .1, 385, 392, 540], [STOP + .5, 390, 400, 652], [BACK + 1.6, 367, 470, 656], [STILL, 367, 400, 640]], .38));

/** `day`: night, evening, how strong the spoons shine, the flash. */
const LANDS = landOf(CARD, 30, "uniform vec4 day;", `vec3 c=land(p); float l=dot(c,vec3(.3,.5,.2)); vec2 m=p-vec2(392.,360.); float d=length(m);
  /* The window: the light outside goes and comes back */
  float pane=smoothstep(4.,-4.,max(abs(p.x-559.)-68.,abs(p.y-172.)-160.))*smoothstep(.62,.9,l);
  vec3 dark=mix(vec3(l),c,.62)*vec3(.27,.31,.60)*mix(.8,1.12,l); dark=mix(dark,vec3(.13,.20,.47)*(.75+.45*l),pane); vec3 late=c*vec3(1.08,.72,.50); late=mix(late,vec3(1.,.56,.26)*l,pane*.8);
  c=mix(c,late,day.y*.62); c=mix(c,dark,day.x);
  /* The bulb comes on by itself, and the spoons light the room */
  float bulb=exp(-pow(length((p-vec2(380.,160.))/vec2(1.,1.2))/74.,2.)); c+=(c*.9+.10)*vec3(1.,.80,.42)*bulb*day.x*.9*(.9+.1*sin(T*9.));
  float e=exp(-d*d/52000.); c+=(c*1.1+.05)*vec3(.40,.80,1.)*day.z*e*(.30+.55*day.x); float R=(T-6.45)*900., w=exp(-pow((d-R)/70.,2.)); c+=(c*.8+.12)*vec3(.55,.88,1.)*day.w*(.9*e+.9*w); return c;`, "vec3(.42,.36,.22)");
/** `move`: how much it shines, how dark it is, what the night does not touch, and how many dots of the sheet one of the card is. The shine is painted as it is round the spoons: pale, with a line of blue round it. */
const [THING, PAINT] = figuresOf(SHEET, "", "", `float round_(vec2 u, float r){ float m=0.; vec2 z=vec2(textureSize(H,0)); for(int i=0;i<10;i++){ float g=float(i)*.6283; m=max(m,texture(H,u+vec2(cos(g),sin(g))*r/z).a); } return m; }`);
const THINGSHADER: [string, string] = [THING, PAINT.replace("float a=c.a*alpha; if(a<.004) discard; vec3 b=c.rgb;", `float r=move.w*(4.6+2.6*ns(own*.07+vec2(0.,T*1.3)))*move.x, outer=round_(u,r), inner=round_(u,r*.62), line=max(round_(u,r*.80)-inner,0.); vec3 b=mix(c.rgb,mix(vec3(l_(c.rgb)),c.rgb,.62)*vec3(.34,.40,.72),move.y); b+=c.rgb*vec3(.30,.62,.85)*move.x*.34*(.4+move.y); vec3 shine_=mix(vec3(.66,.90,1.),vec3(.30,.76,.97),line); shine_=mix(shine_,vec3(.86,.96,1.),inner*(1.-line)); float halo=max(outer,inner)*smoothstep(0.,.25,move.x)*.92; b=mix(shine_,b,c.a); float a=max(c.a,halo)*alpha; if(a<.004) discard;`).replace("void main()", "float l_(vec3 c){ return dot(c,vec3(.3,.5,.2)); }\nvoid main()")];

/* ---------- Who ---------- */
const ALAK = posesOf([rigOf(AC, [
  [[305, 585, 40], [325, 520, 44], [330, 450, 50]], // body
  [[318, 408, 40], [268, 365, 28], [224, 322, 16]], [[322, 392, 34], [314, 345, 24], [303, 304, 14]], // ears
  [[338, 445, 30], [350, 482, 24], [354, 510, 14]], // nose
  [[362, 420, 22], [395, 402, 24], [424, 388, 22]], [[300, 560, 20], [352, 560, 24], [398, 560, 28]], // arms
  [[338, 492, 10], [290, 530, 18], [226, 545, 22]], [[300, 470, 30], [236, 480, 26]], // moustache, shoulder
  [[298, 590, 24], [246, 622, 28], [252, 698, 30]], [[322, 590, 20], [350, 622, 24], [368, 662, 24]], // legs
])], [[1, 1], [2, 1.1], [2, 1.1], [2, 1.1], [2, 1], [1, 1.05], [2, 1.1], [2, 1], [0, 1.05], [0, 1]], SHEET,
  "float l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,mix(vec3(l),c.rgb,.70)*vec3(.44,.50,.78),mood.x); float near=exp(-pow(length(w-vec2(404.,440.+mood.z))/120.,2.)); c.rgb+=(c.rgb*.8+.05)*vec3(.35,.80,1.)*mood.y*near; c.rgb+=c.rgb*vec3(.5,.85,1.)*mood.w*.7;");
const BITS = piecesOf(256, 4, [1024, 256]), KINDS = [0, 1, 3];
const orb = (t: number, i: number) => { const a = i * 2.4 + t * (1.5 + .5 * rnd(i)), r = 60 + 46 * rnd(i + 3); return [Math.cos(a) * r, Math.sin(a) * r * .8]; };

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k);
  const dark = night(t) * env, late = evening(t) * env, f = flash(t) * env, power = env * ease(t, GLOW, GLOW + .5) * (1 - ease(t, BACK + 1.9, STILL - .1)) * (.86 + .14 * Math.sin(t * 5.2)), fly = ease(t, LIFT + .1, LIFT + 1.5) * (1 - ease(t, BACK + .7, BACK + 2.3)), rise = -30 * fly + 5 * fly * Math.sin(t * 1.4);
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, day: [dark, late, power, f] });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const draw = ({ part, at, s }: Cell, pose: number[], glow: number, dim: number, foot?: number[], alpha = 1) => { const e = 8 * (s / 2.08), [x, y, w, h] = part; k.net(programs.things, { H: 5, M: 1, ink: 0, res, cam, sheet: [x - e, y - e, w + 2 * e, h + 2 * e], part: [at[0] - e / s, at[1] - e / s, (w + 2 * e) / s, (h + 2 * e) / s], foot: foot ?? [at[0] + w / s / 2, at[1] + h / s / 2], pose, stretch: [1, 1], move: [glow, dim, 0, s], shine: [1, 1, 1, 0], live: 1, alpha: alpha * gone, open: 0, T: t, who: 0 }); usual(); };

  /* What stands close together only leaves the ground a little */
  ROOM.forEach((c, i) => { const up = env * ease(t, LIFT + .1 * i, LIFT + 1.3 + .1 * i) * (1 - ease(t, BACK + .8 + .1 * i, BACK + 2 + .08 * i)); draw(c, [0, up * (-7 + 2.2 * Math.sin(t * 1.9 + i * 1.7)), 1, 0], 0, dark); });
  const thing = (i: number, front: boolean) => {
    const [x, y, size, tip, z, up] = place(i, t, res[0] < res[1]); if ((z > 0) !== front) return; const c = THINGS[i][0], w = WAY[i], glow = env * clamp(up * 3) * (.80 + .20 * Math.sin(t * 4 + i)) + .5 * f * up;
    draw(c, [x - w.x, y - w.y, size, tip], glow, dark * (.55 - .15 * z));
    if (i === CLOCK) HANDS.forEach((hand, n) => { const pin = [655.8, 530], v = -1.5708 * 0 + 6.2832 * time(t) * [1, 5, 9][n], dx = (pin[0] - w.x) * size, dy = (pin[1] - w.y) * size; draw(hand, [x + dx * Math.cos(tip) - dy * Math.sin(tip) - pin[0], y + dx * Math.sin(tip) + dy * Math.cos(tip) - pin[1], size, tip + v], 0, dark * .25, pin); });
  };
  const flakes = (n0: number, n1: number, near: boolean) => { for (let i = n0; i < n1; i++) { const [ox, oy] = orb(t, i), front = Math.sin(i * 2.4 + t * (1.5 + .5 * rnd(i))) > 0; if (front !== near) continue; const p = power * ease(t, GLOW + .06 * (i % 9), GLOW + .7 + .06 * (i % 9)); piece(k, 398 + ox * (1 + .5 * fly), 360 + rise + oy * 1.5, 13 + 6 * rnd(i + 7), i + t * .7, t * 1.1 + i, KINDS[i % 3], p * gone); } };
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };

  // Its shadow stays on the floor
  if (fly > 0) { const floor = [.24 * (1 - dark), .13 * (1 - dark), .26 - .22 * dark]; dab(255, 706, 74, 0, floor, .42 * fly * gone, 5); dab(368, 664, 70, 0, floor, .34 * fly * gone, 5); layDabs(k, "dabs"); }
  THINGS.forEach((_, i) => thing(i, false)); flakes(0, 16, false); ready();
  const pulse = 1 + .035 * power * Math.sin(t * 5.2) + .22 * f, sp = (i: number) => (i ? 1 : 1 + .16 * fly);
  const spoon = (i: number) => draw(SPOON[i], [i ? 0 : 6 * fly, rise * (i ? 1 : 1.25) + 4 * power * Math.sin(t * 1.9 + i * 2), pulse * sp(i), (i ? .035 : .10) * env * Math.sin(t * (i ? 1.7 : 1.3) + i) + (i ? 0 : .34 * fly * Math.sin(turned(t)))], .32 * power + .5 * f, dark * .08);
  spoon(1);
  const s = (a: number, b: number, c = 0) => env * a * Math.sin(t * b + c), force = ease(t, STOP - .5, STOP - .06) * (1 - ease(t, STOP + .1, BACK + .7)), wide = bump(t, STOP - .04, STOP + .14, BACK, BACK + .9);
  ALAK.draw(k, programs.alak, 0, 0, 0, { pose: [325, 520 + rise + 3 * force, 1 / AC.s, s(.012, 1.3) * fly], face: 1, alpha: gone, T: t, mood: [dark * .72, power + .8 * f, rise, f] }, (l, j) => j === 0 ? 0 : [
    s(.012, 1.6) + .035 * force - .05 * wide, s(.025, 1.7, j) - .05 * wide + .04 * force, s(.022, 1.7, j + 1) + .04 * wide - .03 * force, s(.012, 1.6, 1),
    s(.03, 2.1, j) - .07 * fly + .10 * force - .20 * wide, s(.03, 2.1, j + 2) + .05 * fly - .08 * force + .15 * wide, s(.06, 1.9, -j) + .16 * wide * (j - .4) - .05 * fly, s(.015, 1.6), fly * (.10 * j + .05 * Math.sin(t * 1.4)) - .06 * (j - 1) * fly, -fly * (.14 * j + .05 * Math.sin(t * 1.4 + 1))][l]);
  usual(); spoon(0); flakes(0, 16, true); ready();
  THINGS.forEach((_, i) => { if (i !== CLOCK) thing(i, true); }); thing(CLOCK, true);

  /* Its mind opens: the eye, and flakes of light that fly out, and are drawn in again */
  const age = t - STOP; if (age > 0 && age < 2.4) { for (let i = 0; i < 64; i++) { const a = 6.283 * rnd(i + 70), v = rnd(i + 71), out = age < BACK - STOP ? slow(age, 5) * 5 : slow(BACK - STOP, 5) * 5 * (1 - ease(age, BACK - STOP, BACK - STOP + .9 + .5 * v)), d = 46 + out * (110 + 250 * v), swirl = .9 * out; piece(k, 392 + Math.cos(a + swirl) * d, 395 + rise + Math.sin(a + swirl) * d * .86, 11 + 13 * rnd(i + 72), a + age, a * 2 + age * 2, KINDS[i % 3], ease(age, 0, .06) * (1 - ease(age, BACK - STOP + .7 + .5 * v, BACK - STOP + .9 + .5 * v)) * gone); } ready(); }
  if (f > .01) { const [ex, ey] = [331, 446 + rise]; dab(ex, ey, 54 + 40 * f, .2 + age * .5, [.70, .95, 1], clamp(f * 1.3) * gone, 3); dab(392, 390 + rise, 270, 0, [.62, .90, 1], .55 * f * gone, 2); }
  layDabs(k, "dabs"); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: glass that sings, a clock, and the same clock backwards. */
function score(sounds: Sounds) {
  const { wind, thud, say, make } = sounds, ring = ringing(sounds);
  const hum = (at: number, long: number, f: number, how: number, pan: number) => make(at, (rate) => Float32Array.from({ length: Math.floor(rate * long) }, (_, n) => { const s = n / rate, p = s / long; return Math.sin(Math.PI * Math.min(1, p)) ** .8 * (Math.sin(6.283 * f * s + .5 * Math.sin(s * 5)) + .35 * Math.sin(6.283 * f * 2.005 * s) + .12 * Math.sin(6.283 * f * 3.01 * s)); }), how, pan);
  hum(GLOW, 3.2, 294, .05, -.3); hum(LIFT, 4.6, 220, .06, .3); hum(LIFT + 1.2, 3.4, 440, .032, 0); hum(BACK - .1, 2.8, 330, .045, -.2);
  wind(LIFT, 4.4, { deep: true, tone: [[0, 90], [.6, 150], [1, 110]], loud: [[.3, .16], [.8, .24]] });
  // Glass and china touch each other
  for (let i = 0; i < 9; i++) ring(LIFT + .15 + .42 * i + .2 * rnd(i), [1480, 1980, 1760, 2350, 1320][i % 5], .035, .5, rnd(i + 3) * 1.4 - .7);
  const tick = (at: number, n: number, how: number) => { ring(at, n % 2 ? 2600 : 2100, how, .07, .4); thud(at, n % 2 ? 420 : 340, 200, .05, how * 1.6); };
  let was = Math.floor(time(0) * 26); for (let n = 0; n < END * 100; n++) { const now = Math.floor(time(n / 100) * 26 + .5); if (now !== was) { tick(n / 100, now, .075); was = now; } }
  say(65, STOP - .06, .85, .95); thud(STOP, 130, 48, .8, .6); ring(STOP, 880, .10, 1.8); ring(STOP + .02, 1320, .06, 1.5, .3);
  wind(BACK, 2.1, { kind: "bandpass", tone: [[0, 1500], [.5, 800], [1, 300]], loud: [[.15, .22], [.6, .16]], pan: [.5, -.5] });
  // Everything is put down
  THINGS.forEach((_, i) => { const at = BACK + 1.68 + .8 * rnd(i + 9); thud(at, 150 + 90 * rnd(i), 70, .12, .16); if (i % 2 === 0) ring(at, 1500 + 900 * rnd(i + 1), .03, .3, rnd(i + 2) * 1.4 - .7); });
}

export const alakazamTime: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .35 * bump(t, STOP, STOP + .06, STOP + .2, STOP + .8), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [65], net: [44, 56], programs: { home: REST, land: LANDS, things: THINGSHADER, alak: ALAK.shader, bits: BITS, dabs: DABS }, paint, score };
