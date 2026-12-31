// Chi-Yu ex, Paldea Evolved 259. A small fish in a wood that burns with evening light, right under the sun.
// To it the light is water. It swims off, and the light goes with it: the wood sinks into violet dusk, and only where it is just now do the leaves glow. It goes down among the roots, close by, behind the great leaves and up again on the other side, until it is in the sun itself - and the light breaks out of it down through all the trees.
// It, the leaves that drift in its wake and every ray are the card's own paint.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { beforeOf } from "./before";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6;
/* ---------- When ---------- */
const OFF = 1.35, DUSK = 2.9, NEAR = 4.5, SUN = 7, STILL = END - 1.95;
/** Its way: when, where, how large. It always swims to the left, so it goes out on one side and comes in again on the other. */
const HOME_ = [285, 287];
const FIRST = soften([[.9, ...HOME_, 1], [OFF, ...HOME_, 1], [OFF + .42, 262, 318, 1.03], [OFF + 1.0, 130, 420, 1.15], [OFF + 1.5, -70, 500, 1.3], [OFF + 1.55, -120, 512, 1.3]], .24);
const NEARBY = soften([[2.6, 880, 520, 1.5], [3.05, 760, 560, 1.5], [3.9, 540, 640, 1.62], [NEAR, 370, 622, 1.62], [5.0, 210, 548, 1.42], [5.45, 60, 470, 1.15], [5.7, -80, 430, 1]], .3);
const THIRD = soften([[5.45, 800, 380, .8], [5.85, 640, 320, .74], [6.3, 480, 262, .66], [6.7, 350, 192, .56], [SUN, 306, 160, .5], [SUN + .35, 296, 158, .52], [SUN + .9, 300, 196, .74], [SUN + 1.5, 292, 262, .95], [SUN + 2.1, ...HOME_, 1], [STILL, ...HOME_, 1]], .24);
const A = path(FIRST), B = path(NEARBY), C_ = path(THIRD);
const at = (t: number) => (t < 2.75 ? A(t) : t < 5.62 ? B(t) : C_(t));
/** How deep the wood is in the dusk, and how far the light has broken out again. */
const dusk = (t: number) => ease(t, OFF + .35, DUSK + .5), ring = (t: number) => (t < SUN ? -300 : 30 + 1050 * slow(t - SUN - .05, 1.25));
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 300, 451, 386], [OFF + .3, 262, 420, 350], [OFF + 1.1, 240, 440, 380], [3.1, 480, 560, 386], [NEAR, 360, 590, 386], [5.2, 260, 520, 386], [5.95, 460, 350, 386], [SUN - .1, 300, 250, 330], [SUN + .5, 300, 330, 386], [STILL, 320, 451, 386]], .42)
  : soften([[.95, 367, 320, 645], [OFF + .3, 320, 325, 560], [OFF + 1.1, 300, 420, 600], [3.1, 430, 580, 620], [NEAR, 370, 600, 600], [5.2, 330, 500, 620], [5.95, 430, 330, 620], [SUN - .1, 320, 215, 520], [SUN + .5, 350, 290, 650], [STILL, 367, 320, 645]], .4));

/** `dusk_`: how dark, the ring of light, how strong it is, how much it still shines after; `it_`: where it is and how large; the wake is what it stirs up. */
const WOOD = `uniform vec4 dusk_, it_; uniform vec4 wake_[8]; const vec2 SUN_=vec2(296.,155.);
vec2 stir(vec2 p){ vec2 w=vec2(0.); for(int i=0;i<8;i++){ vec4 k=wake_[i]; vec2 r=p-k.xy; float d=length(r)+.01, R=k.z; w+=(r/d)*k.w*sin((d-R)*.16)*exp(-pow((d-R)/34.,2.)); } vec2 e2=min(p-30.,vec2(704.,872.)-p); return w*smoothstep(0.,36.,min(e2.x,e2.y)); }
vec3 light(vec3 c, vec2 p, float beam, float near){ float d=length(p-SUN_), g=length((p-it_.xy)*vec2(.92,1.))/it_.z; float back=1.-smoothstep(-120.,40.,dusk_.y-d-70.*ns(p*.02)); float dark=dusk_.x*back;
  float l=dot(c,vec3(.35,.5,.15)); vec3 night=mix(vec3(l),c,.42)*vec3(.26,.17,.44)+vec3(.022,.010,.055); night*=mix(1.,.62,near); vec3 v=mix(c,night,dark*(1.-.30*exp(-d*d/5200.)));
  /* What it lights up as it goes by: the colours of the painting come back, the edges of the leaves catch it */
  float glow=exp(-g*g/19000.)*dark*it_.w, far=exp(-g/170.)*dark*it_.w; v=mix(v,c*vec3(1.18,1.02,.86),clamp(glow*1.12,0.,1.)); v+=c*vec3(1.,.50,.16)*far*(.42+.5*beam); v+=vec3(1.,.62,.16)*glow*smoothstep(.35,.8,l)*.22;
  float R=exp(-pow((dusk_.y-d)/64.,2.)); v+=(c*1.1+.08)*vec3(1.,.74,.30)*dusk_.z*R*.8; v+=c*vec3(1.,.82,.42)*dusk_.w*(.16+.62*beam)*(1.-.6*near); return v; }`;
const LANDS = landOf(CARD, 30, WOOD, `vec2 w=stir(p); vec2 r=p-SUN_; float a=atan(r.x,r.y), d=length(r); vec3 m=mask(p); vec3 c=land(p-w);
  /* The rays wander a little, as light does under water */
  float ray=ns(vec2(a*9.+T*.22,3.+T*.1)), caust=ns(vec2(a*15.+T*.35,d*.012-T*.30)); c*=1.+env*m.g*(.18*(ray-.5)+.24*(caust-.5))*smoothstep(30.,190.,d); return light(c,p,m.g,0.);`, "vec3(.24,.09,.07)");
const FRONT = beforeOf(WOOD, "q-=stir(p)*1.7+env*vec2(1.8*sin(T*.9+p.y*.012),1.3*sin(T*.75+p.x*.014))*smoothstep(0.,50.,min(min(p.x-30.,704.-p.x),min(p.y-30.,872.-p.y)));", "c=light(c,p,0.,1.);");

/* ---------- Who ---------- */
const SHEET: [number, number] = [1024, 632], C: Cell = { part: [0, 0, 906, 630], at: [205.8, 227.7], s: 3.9 };
const CHI = posesOf([rigOf(C, [
  [[245, 268, 42], [285, 287, 48], [322, 312, 26]], // eye to the root of the tail
  [[335, 312, 18], [365, 300, 26], [400, 308, 20], [430, 335, 16]], [[336, 322, 16], [362, 340, 22], [386, 362, 18]], [[332, 328, 16], [334, 356, 22], [350, 378, 18]], // the tail's three veils
  [[292, 250, 20], [325, 243, 16], [360, 252, 14]], // the fin on its back
  [[246, 312, 16], [246, 332, 14]]])], [[1, 1], [2, 1.05], [2, 1], [2, 1], [1, 1], [1, 1]], SHEET,
  "float l=dot(c.rgb,vec3(.35,.5,.15)); c.rgb*=1.+.16*mood.x; c.rgb+=c.rgb*vec3(1.,.62,.24)*mood.x*.24*(.7+.3*sin(T*7.)); c.rgb+=vec3(1.,.86,.5)*mood.y*(.35+.4*l);");
const BITS = piecesOf(256, 4, [1024, 512]), KINDS = [0, 1, 2, 3, 5, 6, 7], EMBER = [[.98, .42, .12], [1, .62, .16], [1, .80, .28], [1, .93, .60]];
const DRIFT = Array.from({ length: 30 }, (_, i) => ({ x: 40 + 650 * rnd(i + 2), y: rnd(i + 3), s: 13 + 17 * rnd(i + 4), kind: KINDS[i % KINDS.length], long: 9 + 5 * rnd(i + 5) }));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k);
  const [x, y, size] = at(t), [x0, y0] = at(t - .03), [x1, y1] = at(t + .03), vx = (x1 - x0) / .06, vy = (y1 - y0) / .06, fast = Math.abs(vx) > 4000 ? 0 : Math.hypot(vx, vy), swims = clamp(fast / 260) * env;
  const R = ring(t), flash = bump(t, SUN, SUN + .12, SUN + .5, SUN + 1.9), after = bump(t, SUN + .1, SUN + .6, SUN + 1.2, STILL - .1), dusk_ = [t < SUN ? dusk(t) : 1 - ease(t, SUN + 1.4, SUN + 1.9), R, flash, after], it_ = [x, y, size, ease(Math.abs(t - 5.62), .02, .26) * ease(Math.abs(t - 2.75), .02, .26)];
  // Rings on the light, as on water, one after the other where it was
  const wake: number[] = []; for (let i = 0; i < 8; i++) { const step = .36, n = Math.floor(t / step) - i, born = n * step, age = t - born, [wx, wy] = at(born), there = wx > 40 && wx < 694 ? 1 : 0, go = at(born + .05), was = Math.hypot(go[0] - wx, go[1] - wy) / .05; wake.push(wx, wy, 18 + 86 * age, there * env * 3 * clamp(was / 220) * ease(age, 0, .2) * (1 - ease(age, .9, 2.5))); }
  const all = { res, cam, T: t, env, dusk_, it_, "wake_[0]": wake };
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, vel, open: 0, ink, whole, sheen, ...all });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  /* Leaves, which hang in the light as in water: they move aside for it, and glow while it is near */
  const drift = (front: boolean) => DRIFT.forEach((o, i) => { if ((i % 3 === 0) !== front) return; const p = (t / o.long + o.y) % 1, bx = o.x + 26 * Math.sin(p * 11 + i), by = 60 + 780 * p, dx = bx - x, dy = by - y, d = Math.hypot(dx, dy) + 1, near = Math.exp(-((d / 125) ** 2)), px = bx + (dx / d) * 46 * near, py = by + (dy / d) * 46 * near, sun = 1 - dusk_[0], l = clamp(.34 + 1.0 * near + 1.15 * sun + .8 * after, .25, 1.7); piece(k, px, py, o.s * (front ? 1.35 : 1), i + t * .4 + 1.4 * near, t * (.8 + .5 * rnd(i)) + i, o.kind, env * ease(p, 0, .07) * (1 - ease(p, .93, 1)) * gone, l); });
  drift(false); ready();

  /* What it leaves in the light: strokes of warm paint and small sparks, in its own colours */
  for (let i = 0; i < 60; i++) { const step = .045, born = (Math.floor(t / step) - i) * step, age = t - born, [bx, by, bs] = at(born), [cx, cy] = at(born + .04), v = Math.hypot(cx - bx, cy - by) / .04; if (v < 60 || v > 4000 || born < OFF) continue; const n = Math.round(born / step), life = .8 + 1.5 * rnd(n), a = Math.atan2(cy - by, cx - bx); if (age > life) continue; const p = age / life, off = (rnd(n + 3) - .5) * 58 * bs, back = 62 * bs + 26 * rnd(n + 5); dab(bx - Math.cos(a) * back - Math.sin(a) * off * (1 + p), by - Math.sin(a) * back + Math.cos(a) * off * (1 + p) - 16 * age, (n % 3 === 0 ? 9 : 5) * bs * (1 - .4 * p) * (1 + rnd(n + 7)), n % 3 === 0 ? a + Math.PI : 0, EMBER[n % 4], ease(age, 0, .1) * (1 - p) * .85 * gone, n % 3 === 0 ? 0 : 2, rnd(n)); }
  const warm = dusk_[0] * (R > 0 ? 0 : 1); if (warm > 0) dab(x + 14 * size, y + 6 * size, 150 * size, 0, [1, .50, .14], .34 * warm * gone, 2);
  if (flash > 0) { dab(296, 155, 300, 0, [1, .88, .50], .62 * flash * gone, 2); }
  layDabs(k, "dabs");

  /* It swims: a wave runs from its head to the ends of its tail, faster when it is faster */
  const beat = t * (3.4 + 0) + 1, w = (n: number, how: number) => (.34 + .66 * swims) * how * Math.sin(beat * 2.1 - n), lean = clamp(Math.atan2(vy, Math.max(60, Math.abs(vx))) * -.62, -.5, .62) * clamp(fast / 140) * env;
  const kick = bump(t, OFF - .32, OFF - .02, OFF + .04, OFF + .3), scale = size * (1 - .05 * kick);
  const swim = (alpha = 1) => CHI.draw(k, programs.chi, 0, 0, 0, { pose: [x + 7 * kick, y + 3 * env * Math.sin(t * 1.7), scale / C.s, lean + .03 * env * Math.sin(t * 1.7 + 1)], face: 1, alpha: gone * alpha, T: t, mood: [clamp(dusk_[0] * (R > 0 ? 0 : 1) + .5 * after), .8 * bump(t, SUN - .15, SUN + .1, SUN + .35, SUN + 1), 0, 0] },
    (l, j) => [[0, w(0, .05) * env, w(.6, .10) * env][j], j ? env * w(1.1 + j * .75, .20) + .10 * kick : env * w(1, .08), j ? env * w(1.5 + j * .8, .22) - .08 * kick : env * w(1.2, .08), j ? env * w(1.9 + j * .8, .20) - .14 * kick : env * w(1.4, .08), j ? env * w(.7 + j * .8, .10) : 0, j ? env * (.24 * Math.sin(t * 4.2) + .2 * swims) : 0][l]);
  const close = t < 2.75 ? 0 : 1 - ease(t, 4.05, 4.85); if (close < 1) swim(); usual();
  k.quad(programs.front, { L: 0, M: 1, on: gone, ...all }); usual(); if (close > 0) swim(close); usual();
  drift(true); ready(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: water that is no water, and the sun. */
function score({ wind, thud, say, make }: Sounds) {
  const swish = (at: number, long: number, how: number, a: number, b: number) => wind(at, long, { kind: "bandpass", tone: [[0, 320], [.45, 760], [1, 300]], loud: [[.4, how], [.7, how * .5]], pan: [a, b], q: .8 });
  wind(.9, 9, { deep: true, tone: [[0, 110], [.5, 80], [1, 120]], loud: [[.2, .12], [.6, .16], [.9, .06]] });
  swish(OFF, 1.4, .26, 0, -.8); swish(2.85, 1.5, .30, .8, .1); swish(4.2, 1.4, .24, .1, -.8); swish(5.6, 1.4, .2, .7, -.1);
  // Low, round notes, as if from under water
  [[OFF + .3, 147], [3.2, 131], [4.4, 165], [5.9, 196], [SUN, 220]].forEach(([t0, f], i) => make(t0, (rate) => Float32Array.from({ length: Math.floor(rate * 2.4) }, (_, n) => { const s = n / rate; return Math.min(1, s / .25) * Math.exp(-s * 1.5) * (Math.sin(6.283 * f * s + .6 * Math.sin(s * 9)) + .3 * Math.sin(6.283 * f * 1.5 * s)); }), .07 + .012 * i, i % 2 ? .3 : -.3));
  say(1004, SUN - .1, .8, .95); thud(SUN, 110, 46, .7, .45); wind(SUN, 2.8, { kind: "lowpass", tone: [[0, 500], [.15, 1900], [.6, 900], [1, 260]], loud: [[.1, .42], [.4, .24], [.8, .06]] });
}

export const chiyuLight: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .25 * bump(t, SUN, SUN + .1, SUN + .3, SUN + 1), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [1004], net: [46, 40], programs: { home: REST, land: LANDS, chi: CHI.shader, front: FRONT, bits: BITS, dabs: DABS }, paint, score };
