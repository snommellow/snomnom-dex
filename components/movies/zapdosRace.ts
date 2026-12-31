// Zapdos ex, 151 202. Three birds over the clouds, and all three want to be first.
// Zapdos climbs away into the blue. The other two are off at once, round each other, and draw a ribbon of fire and a ribbon of ice across the sky. It grows dark up there. Then it comes down between them like the lightning it is, throws both aside, spreads its wings - and is in front.
// The birds, the lightning on Zapdos and the clouds that fly past are cut out of the painting, and the sky that rushes by is the painted one.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { bolt, dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const UP = 1.55, RACE = 2.35, DARK = 4.9, DIVE = 6, HIT = 6.75, STILL = END - 1.95;
/** How fast the sky goes by, and how far it has gone. */
const speed = (t: number) => ease(t, 1.3, RACE + .3) * (1 - .55 * bump(t, HIT, HIT + .5, HIT + .6, HIT + 1.4)) * (1 - ease(t, HIT + .5, STILL - .15)) * .8 + .5 * bump(t, DIVE, HIT - .1, HIT, HIT + .6);
const gone_ = (() => { const s = [0]; for (let i = 1; i <= END * 50 + 2; i++) s.push(s[i - 1] + speed(i / 50) / 50); return (t: number) => { const x = clamp(t, 0, END) * 50, i = Math.floor(x); return mix(s[i], s[i + 1], x - i); }; })();
const Z_ = [400, 335], M_ = [130, 290], A_ = [160, 480];
const ZAP_ = path(soften([[.9, ...Z_, 1, 0], [UP - .35, ...Z_, 1, 0], [UP, 396, 356, .99, -.03], [UP + .35, 440, 230, .86, .22], [UP + .85, 580, -60, .6, .42], [UP + 1.2, 660, -260, .45, .42], [DIVE - .25, 900, -240, .42, -.30], [DIVE + .15, 720, -40, .55, -.34], [HIT - .2, 470, 235, .98, -.26], [HIT + .02, 388, 338, 1.2, -.02], [HIT + .35, 384, 340, 1.18, .05], [HIT + 1.1, 396, 336, 1.05, .01], [HIT + 1.9, ...Z_, 1, 0], [STILL, ...Z_, 1, 0]], .13));
/** The two others go round each other: one is over the other, then under it, nearer and further off. */
const round = (t: number) => (t - RACE) * 1.72, on = (t: number) => ease(t, UP + .1, RACE + .55) * (1 - ease(t, HIT - .12, HIT + 1.75));
const MOL_ = (t: number) => { const a = round(t), p = on(t), s = ease(t, UP, UP + .8), hit = bump(t, HIT - .1, HIT + .22, HIT + .3, HIT + 1.7); return [mix(M_[0], 318 + 128 * Math.sin(a * .8 + .5) + 40 * s, p) - 95 * hit * .4, mix(M_[1], 330 - 104 * Math.cos(a), p) - 78 * hit, mix(1, 1.62 + .34 * Math.sin(a), p), .20 * Math.sin(a - .3) * p - .34 * hit]; };
const ART_ = (t: number) => { const a = round(t), p = on(t), hit = bump(t, HIT - .1, HIT + .25, HIT + .34, HIT + 1.8); return [mix(A_[0], 372 - 118 * Math.sin(a * .8 + .2), p) - 55 * hit * .5, mix(A_[1], 366 + 104 * Math.cos(a), p) + 74 * hit, mix(1, 1.42 - .32 * Math.sin(a), p), -.18 * Math.sin(a - .3) * p + .30 * hit]; };
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 330, 451, 386], [UP + .1, 390, 380, 386], [UP + .9, 420, 300, 386], [RACE + .8, 350, 370, 386], [DARK, 340, 360, 386], [DIVE, 390, 310, 386], [HIT, 370, 370, 386], [HIT + 1.3, 350, 400, 386], [STILL, 330, 451, 386]], .4)
  : soften([[.95, 367, 330, 645], [UP + .1, 380, 330, 630], [UP + .9, 390, 270, 640], [RACE + .8, 355, 345, 625], [DARK, 350, 345, 600], [DIVE, 390, 285, 620], [HIT, 370, 335, 650], [STILL, 367, 330, 645]], .35));

/** `sky_`: how far it has gone, how fast, how dark, how bright the lightning; `at_`: where that is. */
const LANDS = landOf(CARD, 30, `uniform vec4 sky_; uniform vec3 at_;
  vec3 far(vec2 q){ return texture(L,inLand(q),-.3).rgb; }`, `vec2 r=p-vec2(-60.,345.); r.y*=.9; float k=.20*sky_.y, h=fract(sky_.x*1.15), i=fract(h+.5); float room=smoothstep(0.,60.,min(min(p.x-30.,704.-p.x),min(p.y-30.,872.-p.y)));
  /* Two of the same sky, each running past while the other begins again */
  vec2 w=vec2(ns(p*.012+4.),ns(p*.012+9.))-.5; vec3 x=far(p-(r+w*90.)*k*(h-.5)*mix(.6,1.,room)), y=far(p-(r+w*90.)*k*(i-.5)*mix(.6,1.,room)); vec3 c=sky_.y>.001?mix(x,y,smoothstep(.12,.88,abs(h*2.-1.))):land(p);
  /* It grows dark from above; the lightning lights the clouds from within */
  float l=dot(c,vec3(.3,.5,.2)), d=length(p-at_.xy); vec3 storm=c*vec3(.30,.36,.62)*mix(.75,1.1,l); float top=smoothstep(760.,120.,p.y+120.*(ns(p*.01+T*.2)-.5)); c=mix(c,storm,clamp(sky_.z*(.55+.6*top),0.,.96));
  float far_=exp(-d/230.)+.18; c+=(c*1.6+l*l*.55)*vec3(1.,.95,.72)*sky_.w*far_; c+=(c*1.2+l*.3)*vec3(.7,.75,1.)*at_.z*smoothstep(.25,.8,l)*exp(-pow(length((p-vec2(480.,130.))/vec2(330.,170.)),2.)); return c;`, "vec3(.12,.32,.62)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2000, 1992], ZC: Cell = { part: [0, 0, 1388, 1370], at: [190, 48.1], s: 2.6 }, MC: Cell = { part: [967, 1376, 570, 418], at: [30, 152.3], s: 2.6 }, AC: Cell = { part: [0, 1376, 961, 613], at: [38.8, 404.2], s: 2.6 };
const LOOK = "c.rgb=mix(c.rgb,c.rgb*vec3(.40,.44,.66),mood.x); c.rgb+=c.rgb*vec3(1.,.95,.7)*mood.y; if(w.y<30.) c.a=0.;";
const ZAP = posesOf([rigOf(ZC, [
  [[475, 325, 56], [400, 335, 60], [350, 330, 52]], // body
  [[322, 340, 36], [265, 368, 24], [205, 397, 18]], [[345, 268, 30], [376, 212, 22]], // beak, crest
  [[505, 295, 46], [562, 280, 40]], // tail
  [[362, 250, 60], [322, 170, 62], [298, 80, 46]], [[340, 225, 44], [262, 165, 46], [205, 108, 36]], [[315, 245, 30], [255, 208, 26], [212, 184, 20]], // the wing at the top
  [[455, 375, 60], [540, 410, 66], [640, 425, 60], [715, 440, 56]], [[495, 430, 48], [520, 490, 44], [532, 560, 34]], [[555, 455, 46], [600, 510, 44], [660, 560, 34]], // the wing at the bottom
])], [[1, 1], [2, 1.1], [2, 1], [0, 1], [1, 1.05], [1, 1], [1, 1], [0, 1.05], [1, 1, 7], [1, 1, 7]], SHEET, LOOK);
const MOL = posesOf([rigOf(MC, [[[165, 292, 16], [130, 290, 18], [92, 292, 14]], [[86, 293, 12], [72, 304, 9]], [[92, 276, 14], [60, 276, 12], [36, 270, 10]], [[150, 268, 20], [178, 228, 26], [202, 192, 24], [222, 164, 20]], [[185, 290, 14], [212, 282, 20], [240, 270, 18]]])], [[1, 1], [2, 1.1], [2, 1], [1, 1.05], [0, 1]], SHEET, LOOK);
const ARTI = posesOf([rigOf(AC, [[[195, 470, 20], [160, 480, 26], [125, 505, 20]], [[212, 455, 20], [238, 422, 20], [270, 430, 18], [298, 452, 16], [325, 414, 16], [358, 428, 12], [405, 428, 12]], [[196, 500, 24], [220, 545, 30], [224, 605, 28]], [[105, 502, 16], [72, 522, 14], [44, 540, 12]]])], [[1, 1], [0, 1], [1, 1.05], [2, 1]], SHEET, LOOK);
const BITS = piecesOf(256, 4, [1024, 512]);
const FIRE = [[.90, .24, .10], [.96, .40, .13], [.99, .60, .20], [1, .80, .40], [.99, .90, .62]], ICE = [[.16, .46, .84], [.28, .68, .94], [.52, .86, .98], [.80, .96, 1], [.95, 1, 1]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k), v = speed(t) * env, s = t - HIT;
  const dark = .95 * bump(t, RACE + 1.1, DARK + .5, HIT - .08, HIT + .14), flash = (s > -.05 ? ease(s, -.05, .07) * Math.exp(-Math.max(0, s) * 3.4) * (1 + .3 * Math.sin(s * 26) * Math.exp(-Math.max(0, s) * 4)) : 0) * env, far = [4.45, 5.15, 5.65, DIVE - .08].reduce((sum, a, i) => sum + (t > a ? (.7 + .25 * i) * Math.exp(-(t - a) * 7) * (1 - Math.exp(-(t - a) * 26)) : 0), 0);
  const Z = ZAP_(t), M = MOL_(t), A = ART_(t);
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sky_: [gone_(t), v, dark, 1.05 * flash], at_: [Z[0], Z[1], far] });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  /* Clouds they fly through: out of the depth, larger and larger, past us */
  const clouds = (front: boolean) => { for (let i = 0; i < 16; i++) { if ((i % 4 === 0) !== front) continue; const run = gone_(t) * (front ? 1.1 : .62) + rnd(i + 2), n = Math.floor(run), p = run - n, seed = i * 17 + n * 5, y0 = (rnd(seed) - .5) * 760, x0 = 120 + 380 * rnd(seed + 1), g = .25 + 2.3 * p * p, l = .4 * flash; k.bit(-60 + x0 * g * 1.25, 345 + y0 * g * .62, (front ? 150 : 92) * (.35 + p * 1.5), 0, mix(1, .30, dark) + l, mix(1, .38, dark) + l, mix(1, .70, dark) + l, clamp(v * 1.6) * ease(p, 0, .25) * (1 - ease(p, .82, 1)) * (front ? .42 * (1 - ease(t, HIT - .3, HIT)) : .8) * gone, seed % 8, 1); } };
  clouds(false); ready();

  /* Their ribbons: what burns and what freezes stays behind them, and the wind takes it */
  const ribbon = (who: typeof MOL_, colours: number[][], ice: boolean, n: number) => { const step = .0115; for (let i = 0; i < n; i++) { const b = (Math.floor(t / step) - i) * step, age = t - b, id = Math.round(b / step), life = .5 + .75 * rnd(id), there = on(b) * env; if (age > life || there < .05) continue; const [x, y, z, r] = who(b), p = age / life, back = ice ? 58 : 66, lift = ice ? -14 : -6, off = (rnd(id + 3) - .5) * (ice ? 34 : 46) * z, X = x + Math.cos(r) * back * z + (270 + 170 * rnd(id + 4)) * age * (.5 + v), Y = y + Math.sin(r) * back * z + lift * z + off * (1 + p) + (ice ? 34 : -46) * age * age, kind = ice ? (id % 5 === 0 ? 3 : 0) : id % 6 === 0 ? 2 : 0;
    dab(X, Y, (kind === 3 ? 10 : kind === 2 ? 30 : 25) * (.55 + .9 * rnd(id + 5)) * z * (1 - .55 * p), (kind ? 0 : Math.PI + (ice ? .12 : -.2) + (rnd(id + 6) - .5) * .7), colours[(id + (p > .5 ? 0 : 2)) % 5], ease(age, 0, .06) * (1 - p * p) * there * gone * (kind === 2 ? .5 : .95), kind, rnd(id + 7)); } };
  ribbon(ART_, ICE, true, 120); ribbon(MOL_, FIRE, false, 120); layDabs(k, "dabs"); k.clear();

  /* The birds. Wings beat harder while they race */
  const beat = (hz: number, shift: number, hard: number) => env * (.10 + .20 * hard) * Math.sin(t * hz + shift), quick = on(t), hurt = bump(t, HIT - .06, HIT + .16, HIT + .3, HIT + 1.3);
  const small = (first: boolean) => {
    if (first) { const b = beat(7.2, 0, quick), c = beat(7.2, -.7, quick); ARTI.draw(k, programs.art, 0, 0, 0, { pose: [A[0], A[1] + 3 * env * Math.sin(t * 1.6) - 30 * b, A[2] / AC.s, A[3]], face: 1, alpha: gone, T: t, mood: [dark, .6 * flash, 0, 0] }, (l, j) => [0, j ? env * .11 * Math.sin(t * (2.2 + 3 * quick) - j * .8) - .05 * hurt : 0, j ? (j === 1 ? b : c) * 1.25 + .12 * hurt : b * .5, j ? -(j === 1 ? b : c) * .9 : 0][l]); }
    else { const b = beat(8, 1, quick), c = beat(8, .3, quick); MOL.draw(k, programs.mol, 0, 0, 0, { pose: [M[0], M[1] + 3 * env * Math.sin(t * 1.8 + 1) + 26 * b, M[2] / MC.s, M[3]], face: 1, alpha: gone, T: t, mood: [dark * .75, .6 * flash, 0, 0] }, (l, j) => [0, j ? -.3 * b : 0, j ? -.9 * b : 0, j ? (j === 1 ? b : c) * 1.1 - .10 * hurt : b * .5, j ? env * .13 * Math.sin(t * 6 - j) : 0][l]); }
    usual(); };
  const nearer = A[2] > M[2]; small(!nearer); small(nearer);

  /* Zapdos */
  const fold = bump(t, DIVE - .2, DIVE + .15, HIT - .26, HIT - .02), spread = s > -.05 ? ease(s, -.05, .16) * (1 - ease(s, .5, 1.9)) : 0, climb = bump(t, UP - .05, UP + .1, UP + 1.1, UP + 1.3), crouch = bump(t, UP - .4, UP - .06, UP, UP + .12), shiver = spread * Math.sin(t * 44) * .008, w = beat(2.4, 0, .05) + climb * .30 * Math.sin((t - UP) * 14), w2 = beat(2.4, -.6, .05) + climb * .26 * Math.sin((t - UP) * 14 - .7);
  if (Z[1] > -230) ZAP.draw(k, programs.zap, 0, 0, 0, { pose: [Z[0], Z[1] + 4 * env * Math.sin(t * 1.5), Z[2] / ZC.s, Z[3]], face: 1, alpha: gone, T: t, mood: [dark * .55 * (1 - fold * .6), .55 * flash, 0, 0] }, (l, j) => { switch (l) {
    case 0: return [0, 0, .03 * env * Math.sin(t * 1.5) - .05 * spread][j]; case 1: return j ? -.02 * env * Math.sin(t * 1.5) + .05 * spread + shiver : 0; case 2: return j ? .05 * env * Math.sin(t * 2.1) + .16 * fold - .14 * spread : 0; case 3: return j ? .05 * env * Math.sin(t * 1.9) + .10 * fold - .10 * spread : 0;
    case 4: case 5: case 6: return j ? (j === 1 ? w : w2) * .8 + .34 * fold + .22 * crouch - .13 * spread * (l === 4 ? .5 : 1.1) + shiver : .3 * w; case 7: return j ? -(j === 1 ? w : w2) * .7 - .16 * fold - .10 * crouch + .07 * spread - shiver : 0; default: return j ? -.5 * w2 - .20 * fold + .12 * spread : 0; } });
  usual();

  /* Lightning: far off in the clouds, round it as it falls, and where it arrives */
  [4.45, 5.15, 5.65].forEach((a, i) => { const x = [300, 560, 430][i], y = [36, 40, 34][i]; bolt(dab, t - a, .22, x, y, x - 60 + 40 * i, y + 170, 7, i * 31, .85 * gone); bolt(dab, t - a - .02, .16, x - 25 + 14 * i, y + 90, x + 60, y + 190, 5, i * 37, .8 * gone, undefined, 4); });
  if (t > DIVE - .1 && t < HIT + .1) { const [zx, zy] = ZAP_(t - .30); bolt(dab, .02 + ((t * 20) % 1) * .01, 1, zx + 40, zy - 30, Z[0] + 60 * Z[2], Z[1] - 20 * Z[2], 9, Math.floor(t * 20) * 3, gone, [[1, .88, .40], [1, .96, .66]], 11); bolt(dab, .02, 1, zx + 90, zy + 20, Z[0] + 110 * Z[2], Z[1] + 30 * Z[2], 7, Math.floor(t * 20) * 5 + 2, .9 * gone, [[1, .88, .40], [1, .96, .66]], 10); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + .3 * rnd(i), r = 170 + 230 * rnd(i + 3); bolt(dab, s - .05 * rnd(i + 1), .20 + .28 * rnd(i + 2), 395 + Math.cos(a) * 70, 330 + Math.sin(a) * 60, 395 + Math.cos(a) * r, 330 + Math.sin(a) * r * .85, 7.5, i * 29, gone, [[1, .86, .36], [1, .95, .62]], 12); }
  for (let i = 0; i < 5; i++) { const a0 = HIT + .55 + .28 * i + .1 * rnd(i), a = 6.28 * rnd(i + 8), x = 400 + 190 * Math.cos(a), y = 330 + 130 * Math.sin(a); bolt(dab, t - a0, .15, x, y, x + 70 * (rnd(i + 9) - .5) * 2, y + 60, 4, i * 41, .9 * gone, undefined, 5); }
  if (flash > .01) dab(388, 335, 330, 0, [1, .96, .72], clamp(.55 * flash) * gone, 2);
  for (let i = 0; i < 46; i++) { const life = .5 + .7 * rnd(i + 60); if (s < 0 || s > life) continue; const a = 6.283 * rnd(i + 61), d = 60 + slow(s, 2.6) * (380 + 700 * rnd(i + 62)), p = s / life; dab(392 + Math.cos(a) * d, 334 + Math.sin(a) * d, (8 + 13 * rnd(i + 63)) * (1 - p * .6), a, [[1, .92, .42], [1, .99, .85], [.98, .72, .28]][i % 3], (1 - p * p) * gone, i % 4 ? 0 : 3, rnd(i)); }
  layDabs(k, "dabs"); clouds(true); ready(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: wind at great height, wings, thunder far off, and near. */
function score({ wind, thud, say }: Sounds) {
  wind(.9, 9, { kind: "lowpass", tone: [[0, 420], [.2, 900], [.55, 1100], [.7, 1500], [1, 380]], loud: [[.12, .10], [.3, .24], [.62, .34], [.8, .14]], pan: [-.3, .3] });
  const flap = (at: number, how: number) => wind(at, .34, { deep: true, tone: [[0, 300], [.4, 190], [1, 110]], loud: [[.25, how], [.6, how * .4]] });
  [0, .22, .45, .67].forEach((a, i) => flap(UP + a, .55 - .1 * i)); for (let i = 0; i < 8; i++) flap(RACE + .3 + .43 * i, .2);
  wind(RACE, 3.4, { kind: "bandpass", tone: [[0, 480], [.5, 900], [1, 700]], loud: [[.3, .15], [.8, .16]], pan: [.5, -.5] }); wind(RACE + .3, 3.2, { kind: "highpass", tone: [[0, 3000], [.5, 4200], [1, 3200]], loud: [[.3, .035], [.8, .04]], pan: [-.5, .5] });
  [4.45, 5.15, 5.65].forEach((a, i) => { wind(a + .1, 1.4, { deep: true, tone: [[0, 170], [.3, 110], [1, 60]], loud: [[.12, .22 + .08 * i], [.5, .14]] }); thud(a + .1, 80, 40, .5, .16 + .05 * i); });
  wind(DIVE - .1, HIT - DIVE + .15, { kind: "bandpass", tone: [[0, 500], [.9, 1700], [1, 1300]], loud: [[.6, .28], [.95, .5]], pan: [.6, 0] });
  say(145, HIT - .05, 1, .92); thud(HIT, 105, 30, .95, .85); wind(HIT, .5, { kind: "highpass", tone: [[0, 1500], [1, 700]], loud: [[.04, .42], [.4, .14]] }); wind(HIT, 3, { deep: true, tone: [[0, 330], [.2, 170], [1, 60]], loud: [[.05, .7], [.3, .42], [.75, .12]] });
}

export const zapdosRace: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .95 * bump(t, HIT, HIT + .04, HIT + .16, HIT + .9), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [145], net: [52, 50], programs: { home: REST, land: LANDS, zap: ZAP.shader, mol: MOL.shader, art: ARTI.shader, bits: BITS, dabs: DABS }, paint, score };
