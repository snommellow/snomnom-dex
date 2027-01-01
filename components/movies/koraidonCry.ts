// Koraidon ex, Scarlet & Violet 247. A clearing full of light, and somebody small on a dark stone in front, whose cheeks crackle.
// A spark jumps out into the air; it has heard. It breathes in, all its feathers lie down and the long feelers roll up - and with its cry everything opens at once: a gust runs from it through every leaf, blossoms and leaves fly past, the berries swing, and the little one holds on tight.
// The spark runs up its feathers, and each of them stands up. The light goes out of the wood while it breathes in; its cry brings the sun back, all of it at once.
// The leaves and petals in the air are cut out of the same painting, and the wood is moved by one and the same wind, near and far.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { beforeOf } from "./before";
import { bolt, dabbing, DABS, layDabs } from "./dabs";
import { ART, DUSK, dusk, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const SPARK = 2.15, HEARS = 2.75, IN = 4.05, CRY = 6, STILL = END - 1.95;
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [SPARK - .3, 500, 470, 330], [SPARK + .35, 470, 440, 330], [HEARS + .7, 300, 350, 330], [CRY - .3, 262, 320, 300], [CRY + .35, 300, 390, 386], [CRY + 1.5, 390, 440, 386], [STILL, 367, 451, 386]], .42)
  : soften([[.95, 367, 455, 645], [SPARK - .25, 500, 512, 440], [SPARK + .35, 474, 490, 460], [HEARS + .8, 320, 300, 480], [CRY - .3, 275, 262, 440], [CRY + .4, 340, 280, 640], [CRY + 1.4, 370, 460, 654], [STILL, 367, 440, 645]], .4));

/** One wind for all of it: `x` how far the gust has run, `y` how hard it blows, `z` the breath drawn in. */
const WIND = `uniform vec4 gust_; const vec2 MOUTH=vec2(250.,325.);
vec2 wind(vec2 p){ vec2 e2=min(p-30.,vec2(704.,872.)-p); float edge=smoothstep(0.,42.,min(e2.x,e2.y)); vec2 r=p-MOUTH; float d=length(r)+1.; vec2 n=r/d; float a=ns(p*.013+vec2(T*.22,0.)), b=ns(p*.019+vec2(5.,T*.19)); vec2 w=env*vec2(3.4*(a-.5)+1.4*sin(T*1.05+p.y*.012+p.x*.005),2.6*(b-.5));
  float past=smoothstep(0.,90.,gust_.x-d), front=exp(-pow((gust_.x-d-30.)/64.,2.)); float flap=.62+.38*sin(T*8.5-d*.034+3.*a); w+=n*gust_.y*(27.*past*flap+25.*front)*(.65+.7*b); w-=n*gust_.z*11.*exp(-d/260.)*(.6+.4*a); return w*edge*mix(.45,1.,smoothstep(120.,420.,d)*.6+.4); }`;
const LANDS = landOf(CARD, 30, WIND, `vec2 w=wind(p); vec3 c=land(p-w); float d=length(p-MOUTH); /* The sun in the clearing grows brighter with the cry */ float sun=smoothstep(.45,.85,dot(c,vec3(.3,.5,.2))); c+=gust_.w*sun*vec3(.30,.31,.17); { vec2 z=p-vec2(330.,70.); float a=atan(z.x,z.y), ray=smoothstep(.42,.85,ns(vec2(a*9.+T*.25,3.))*.65+ns(vec2(a*23.-T*.2,8.))*.35); c+=gust_.w*ray*smoothstep(760.,120.,p.y)*(1.-c)*vec3(.85,.86,.52)*.75; } c+=vec3(.95,1.,.80)*gust_.y*.30*exp(-pow((gust_.x-d)/36.,2.)); return c;`, "vec3(.10,.24,.18)");
const FRONT = beforeOf(WIND, "q-=wind(p);", "float d=length(p-MOUTH); c+=vec3(.95,1.,.80)*gust_.y*.22*exp(-pow((gust_.x-d)/36.,2.));");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2040, 1512], C: Cell = { part: [0, 0, 1269, 1508], at: [105.8, 126.2], s: 2.6 }, D: Cell = { part: [1275, 0, 616, 998], at: [466.9, 215.8], s: 2.6 };
const KOR = posesOf([rigOf(C, [
  [[320, 625, 64], [300, 555, 74], [245, 470, 76], [215, 395, 74]], // body
  [[232, 345, 44], [238, 312, 42], [250, 270, 48]], // neck, head
  [[190, 285, 30], [128, 268, 34]], [[180, 245, 28], [126, 216, 24]], // feathers, from the left over the top
  [[215, 225, 28], [206, 150, 20]], [[240, 215, 24], [236, 170, 18]], [[262, 215, 22], [266, 175, 18]], [[285, 212, 26], [280, 140, 22]],
  [[190, 212, 22], [150, 190, 20], [118, 165, 16], [150, 154, 16], [190, 172, 18]], // left feeler
  [[306, 215, 20], [312, 180, 16], [350, 154, 16], [392, 185, 16], [390, 250, 16], [404, 302, 16], [445, 318, 16], [482, 300, 16], [502, 270, 14]], // the long one
  [[322, 290, 14], [352, 306, 12], [384, 299, 12]], // the short one
  [[290, 390, 36], [355, 400, 36], [368, 445, 30], [350, 495, 30]], // arm at the hip
  [[155, 470, 26], [138, 500, 30], [130, 532, 28]], // the other
  [[375, 430, 26], [398, 400, 18]], [[390, 455, 22], [430, 425, 18]], [[400, 490, 22], [452, 482, 18]], [[400, 535, 28], [446, 535, 22]], [[385, 565, 20], [420, 572, 16]], // feathers of the hip
  [[380, 575, 44], [450, 570, 36], [495, 520, 28], [502, 440, 24], [520, 385, 20], [585, 365, 14]], // tail
  [[180, 570, 50], [130, 620, 50], [165, 680, 50]], [[340, 610, 50], [390, 640, 50], [385, 685, 60]], // legs
])], [[1, 1], [3, 1.05], [2, 1, 1], [2, 1, 1], [2, 1, 1], [2, .9, 1], [2, .9, 1], [2, 1, 1], [2, 1, 1], [2, 1, 1], [2, 1, 1], [3, 1.05], [3, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, .9], [1, 1], [0, 1.1], [0, 1.1]], SHEET, "c.rgb+=c.rgb*mood.x*vec3(.22,.22,.14);");
const DED = posesOf([rigOf(D, [
  [[585, 590, 60], [575, 545, 78], [560, 505, 64]],
  [[505, 485, 26], [525, 430, 26]], [[575, 490, 34], [588, 438, 36]], // ears
  [[662, 485, 20], [684, 445, 14], [682, 395, 14], [660, 340, 14], [652, 290, 14], [668, 240, 16], [698, 228, 20]], // tail
  [[500, 540, 30], [484, 505, 18]], [[490, 575, 20], [494, 586, 16]],
])], [[1, 1], [2, 1.1], [2, 1.1], [1, 1], [1, 1], [0, 1.1]], SHEET, "c.rgb+=mood.x*vec3(1.,.86,.30)*(.25+.75*smoothstep(.25,.5,c.r)); float ck=length((u*vec2(2040.,1512.)-vec2(1533.,900.))/vec2(34.,38.)); c.rgb+=mood.y*vec3(1.,.82,.25)*exp(-ck*ck);");
const BITS = piecesOf(256, 4, [1024, 768]);

/** What the gust takes along: from where, how large, which leaf. */
const KINDS = [1, 2, 3, 4, 7, 9, 11, 2, 3];
const LEAVES = Array.from({ length: 210 }, (_, i) => { const low = i % 2 === 0; return { x: low ? 40 + 650 * rnd(i + 1) : 40 + 260 * rnd(i + 1), y: low ? 560 + 300 * rnd(i + 2) : 120 + 440 * rnd(i + 2), s: (i % 11 === 0 ? 24 : 9) + 14 * rnd(i + 3), kind: KINDS[i % KINDS.length], a: rnd(i + 4), b: rnd(i + 5), c: rnd(i + 6) }; });

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k), s = t - CRY;
  const blow = s > 0 ? ease(s, 0, .12) * (1 - ease(s, 1.15, 2.7)) : 0, R = s > 0 ? 40 + 620 * s : 0, breath = bump(t, IN, IN + 1.2, CRY - .18, CRY), gust_ = [R, blow, breath, blow];
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, gust_ });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };

  const flies = (front: boolean) => LEAVES.forEach((o, i) => { if ((i % 3 === 1) !== front) return;
    // First a few come down by themselves; when it breathes in they turn towards it; and then all of them go.
    const d0 = Math.hypot(o.x - 250, o.y - 325), hit = CRY + Math.max(0, d0 - 60) / 620, age = t - hit; let x = o.x, y = o.y, on = 0, turn = i + t * (o.b - .5) * 1.4, over = t * (1.2 + 2 * o.c) + i;
    if (i % 9 === 0 && t < hit) { const p = ((t / 6 + o.a) % 1), pull = breath * 46; x = 60 + 600 * o.b + 34 * Math.sin(p * 9 + i); y = 60 + 700 * p; const dx = 250 - x, dy = 325 - y, d = Math.hypot(dx, dy) + 1; x += (dx / d) * pull; y += (dy / d) * pull; on = env * ease(p, 0, .08) * (1 - ease(p, .9, 1)); }
    if (age > 0 && t < STILL + .2) { const life = 2 + 1.5 * o.a; if (age > life) return; const a = Math.atan2(o.y - 325, o.x - 250) * .55 - .20 + (o.b - .5) * .7, v = 330 + 560 * o.c, far = slow(age, 1.05) * v; x = o.x + Math.cos(a) * far + 16 * Math.sin(age * 5 + i); y = o.y + Math.sin(a) * far - 210 * slow(age, 1.6) * (.5 + o.a) + 62 * age * age + 14 * Math.sin(age * 4 + i * 2); turn = i + age * 5 * (o.b - .4); over = i + age * (5 + 4 * o.a) * Math.exp(-age * .3); on = ease(age, 0, .1) * (1 - ease(age, life - .8, life)) * (1 - ease(t, STILL - .6, STILL + .1)); }
    if (on > 0) piece(k, x, y, o.s * (front ? 1.45 : 1), turn, over, o.kind, on * gone); });
  flies(false); ready();

  /* Koraidon */
  const hear = bump(t, HEARS, HEARS + .35, IN - .2, IN + .5), air = env * Math.sin(t * 1.45), open = s > 0 ? ease(s, 0, .2) * (1 - ease(s, 1.25, 2.9)) : 0, ring = s > 0 && s < 2.6 ? Math.exp(-s * 2.2) * Math.sin(s * 12) : 0, hold = breath, flut = (n: number) => open * Math.sin(t * 13 + n * 1.3) * .045;
  const bristle = (n: number) => { const a = t - HEARS - .05 - .17 * n; return a < 0 || a > 1.2 ? 0 : Math.exp(-a * 3.2) * Math.sin(Math.min(a * 9, 9.42)) * 1.5; };
  const fan = (side: number, n: number) => .028 * env * Math.sin(t * 1.6 + n * .8) * side + side * (-.20 * hold + .17 * open + .08 * ring) + flut(n) + side * .24 * bristle(n);
  const alive: Sway = (l, j) => { switch (l) {
    case 0: return [0, -.008 * air + .012 * hold - .02 * open, -.010 * air - .06 * hold + .085 * open, -.010 * air - .075 * hold + .10 * open][j];
    case 1: return [0, .015 * air + .06 * hear - .07 * hold + .10 * open, .02 * air + .07 * hear - .09 * hold + .10 * open + .006 * open * Math.sin(t * 38)][j];
    case 2: return j ? fan(-1, 0) * .8 : 0; case 3: return j ? fan(-1, 1) * .8 : 0; case 4: return j ? fan(1, 2) * -.8 : 0; case 5: return j ? fan(1, 3) * -.5 : 0; case 6: return j ? fan(1, 4) * .5 : 0; case 7: return j ? fan(1, 5) * .9 : 0;
    case 8: return j ? .045 * env * Math.sin(t * 1.5 - j * .7) + .06 * hold - .06 * open - .05 * ring * Math.cos(j) : 0;
    case 9: return j ? .040 * env * Math.sin(t * 1.5 - j * .62) + (j > 2 ? .06 * hold - .10 * open : .02 * hold - .05 * open) + .07 * ring * Math.cos(j * .9) + .05 * open * Math.sin(t * 9 - j * .8) : 0;
    case 10: return j ? .06 * env * Math.sin(t * 1.7 - j) + .2 * hold - .28 * open : 0;
    case 11: return [0, .02 * air - .03 * hold + .05 * open, .03 * air - .04 * hold + .10 * open, .02 * air - .05 * hold + .12 * open][j];
    case 12: return [0, .02 * air + .05 * hold - .06 * open, .05 * hold + .16 * open + .02 * air][j];
    case 13: case 14: case 15: case 16: case 17: return j ? .035 * env * Math.sin(t * 1.5 + l) + (l < 16 ? 1 : -.7) * (.20 * hold - .15 * open) + flut(l) : 0;
    case 18: return j ? .030 * env * Math.sin(t * 1.3 - j * .7) + (j > 1 ? .05 * hold - .07 * open - .05 * ring : 0) : 0;
    default: return 0; } };
  KOR.draw(k, programs.kor, 0, 0, 0, { pose: [300, 555 + 10 * hold - 9 * open, 1 / C.s, 0], face: 1, alpha: gone, T: t, mood: [.95 * open, 0, 0, 0] }, alive); usual();
  k.quad(programs.front, { L: 0, M: 1, res, cam, T: t, env, gust_, on: gone }); usual();

  /* The little one */
  const jump = bump(t, SPARK - .06, SPARK + .04, SPARK + .1, SPARK + .42), fear = s > .1 ? ease(s, .1, .34) * (1 - ease(s, 1.3, 2.4)) : 0, load = bump(t, SPARK - .8, SPARK - .1, SPARK, SPARK + .5), twitch = Math.max(0, Math.sin(t * 2.1)) ** 14 * env;
  DED.draw(k, programs.ded, 0, 0, 0, { pose: [575 + 5 * fear, 545 + 1.5 * fear, 1 / D.s, .020 * fear], face: 1, alpha: gone, T: t, mood: [.55 * jump, load + .5 * jump, 0, 0] }, (l, j) => { switch (l) {
    case 0: return [0, .008 * env * Math.sin(t * 2.4) + .05 * fear, .010 * env * Math.sin(t * 2.4) + .05 * fear][j];
    case 1: return j ? .04 * env * Math.sin(t * 1.9) - .16 * jump + .62 * fear + .14 * twitch + .05 * fear * Math.sin(t * 16) : 0; case 2: return j ? .03 * env * Math.sin(t * 1.7 + 1) + .14 * jump + .46 * fear - .1 * twitch + .05 * fear * Math.sin(t * 17 + 1) : 0;
    case 3: return j && j < 6 ? [0, .02, .02, -.02, -.02, -.02][j] * (env * Math.sin(t * 1.4) + 2.2 * fear) : 0; case 4: return j ? .05 * env * Math.sin(t * 3) + .22 * fear : 0; default: return 0; } });
  usual();
  /* Its spark: little crooked strokes out of the cheek, and one that jumps over */
  const crack = (at: number, long: number, x0: number, y0: number, x1: number, y1: number, size: number, seed: number) => bolt(dab, t - at, long, x0, y0, x1, y1, size, seed, gone);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + 1, r = 22 + 20 * rnd(i); crack(SPARK - .75 + .11 * i, .13, 566, 562, 566 + Math.cos(a) * r, 562 + Math.sin(a) * r, 3, i * 13); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = 50 + 34 * rnd(i + 5); crack(SPARK, .24, 566 + Math.cos(a) * 14, 560 + Math.sin(a) * 14, 566 + Math.cos(a) * r, 560 + Math.sin(a) * r, 5, i * 17); }
  { const p = ease(t, SPARK + .06, HEARS + .08), on = bump(t, SPARK + .04, SPARK + .12, HEARS, HEARS + .2) * gone; if (on > 0) { const x = mix(566, 330, p), y = mix(552, 330, p) - 90 * Math.sin(p * Math.PI); dab(x, y, 26, 0, [1, .9, .4], .8 * on, 2); dab(x, y, 15 + 3 * Math.sin(t * 40), t * 5, [1, .95, .6], on, 3); for (let i = 1; i < 9; i++) { const u = Math.max(0, p - i * .028); dab(mix(566, 330, u), mix(552, 330, u) - 90 * Math.sin(u * Math.PI), 9 - i * .8, 0, [1, .9, .45], on * (1 - i / 9) * .8, 2); } } }
  /* It runs on: up the feathers, from one to the next, and out along the feelers */
  [[190, 285, 110, 262], [180, 245, 108, 206], [210, 225, 202, 132], [238, 212, 234, 152], [264, 212, 268, 156], [285, 210, 282, 122], [310, 214, 372, 156], [376, 160, 392, 250], [392, 250, 446, 320], [446, 320, 506, 268]].forEach(([x0, y0, x1, y1], i) => { crack(HEARS + .05 + .15 * i, .2, x0, y0, x1, y1, 5, 300 + i * 7); crack(HEARS + .13 + .15 * i, .16, x0, y0, x1 + 12, y1 - 8, 3, 400 + i * 11); });
  layDabs(k, "dabs"); flies(true); ready(); dusk(k, .80 * ease(t, IN - .1, CRY - .45) * (1 - ease(t, CRY, CRY + .2)) * gone, [.20, .34, .42], [270, 330, 120]); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the wood, a crackle, a long breath, and the cry with the wind in all the leaves. */
function score({ wind, thud, say }: Sounds) {
  wind(.8, 4, { kind: "bandpass", tone: [[0, 900], [.5, 1500], [1, 1000]], loud: [[.4, .05], [.7, .04]], pan: [-.4, .3] });
  for (let i = 0; i < 7; i++) wind(SPARK - .75 + .11 * i, .07, { kind: "highpass", tone: [[0, 2600], [1, 3600]], loud: [[.2, .12], [.6, .06]], pan: [.4, .4] });
  wind(SPARK, .3, { kind: "highpass", tone: [[0, 2000], [1, 4200]], loud: [[.1, .3], [.5, .12]], pan: [.4, .1] }); thud(SPARK, 240, 130, .1, .2);
  for (let i = 0; i < 10; i++) wind(HEARS + .05 + .15 * i, .09, { kind: "highpass", tone: [[0, 2400], [1, 3600]], loud: [[.2, .13], [.6, .05]], pan: [-.2 + .05 * i, -.2 + .05 * i] });
  wind(IN, CRY - IN, { kind: "bandpass", tone: [[0, 260], [.8, 640], [1, 540]], loud: [[.5, .16], [.92, .32]], pan: [.2, -.1] });
  say(1007, CRY - .04, 1, .88); thud(CRY, 90, 36, .7, .65); wind(CRY, 3, { kind: "lowpass", tone: [[0, 700], [.1, 2400], [.5, 1300], [1, 380]], loud: [[.05, .52], [.35, .36], [.75, .12]], pan: [-.4, .5] }); wind(CRY + .2, 3, { kind: "highpass", tone: [[0, 2200], [.4, 3000], [1, 1900]], loud: [[.12, .10], [.5, .08], [.85, .02]], pan: [-.2, .6] });
}

export const koraidonCry: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .85 * bump(t, CRY, CRY + .06, CRY + .3, CRY + 1.1), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [1007], net: [52, 58], programs: { home: REST, land: LANDS, kor: KOR.shader, ded: DED.shader, front: FRONT, bits: BITS, dabs: DABS, dusk: DUSK }, paint, score };
