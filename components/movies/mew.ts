// Mew ex, Paldean Fates 232. It sleeps in its bubble, and a falling star bursts it. Fast asleep it bounces down over the meadow, on its head and on Oddish, until Poliwag blows it a new one that carries it back up. It never wakes.
import { bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, END = 9.8, HOME = [370, 350], BALL = [357, 339, 266], POKE = [545, 151];
/** The star is there, it lands on its head, on Oddish, and in the new bubble. */
const POP = 1.98, HEAD = 2.98, LEAF = 3.78, CAUGHT = 4.5, STAYS = .13;
const HITS = [HEAD, LEAF];
const large = path([[0, 1], [2.1, 1], [2.5, .72], [2.95, .5], [LEAF, .46], [4.8, .45], [5.3, .5], [5.9, .7], [6.5, .97], [6.8, 1.012], [7.2, 1], [END, 1]]), turn = path(soften([[0, 0], [2.1, 0], [HEAD, -178], [HEAD + STAYS, -190], [LEAF, -358], [LEAF + STAYS, -368], [CAUGHT, -520], [5, -585], [6.5, -716], [6.9, -722], [7.3, -720], [END, -720]], .07));
const up = path([[CAUGHT, 500, 694], [4.74, 503, 712], [5.05, 494, 688], [5.5, 448, 606], [6, 398, 470], [6.5, 372, 364], [6.85, 369, 343], [7.3, ...HOME], [END, ...HOME]]);
/** Thrown from one place to another: as things fly. */
const throwOf = (t: number, a: number[], b: number[], high: number) => { const p = clamp((t - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], p), mix(a[2], b[2], p) - high * 4 * p * (1 - p)]; };
function where(t: number): number[] {
  if (t < 2.1) return HOME;
  if (t < HEAD) { const p = (t - 2.1) / (HEAD - 2.1); return [mix(HOME[0], 300, ease(p, 0, 1.4) * 1.28), mix(HOME[1], 590, p * p)]; }
  if (t < HEAD + STAYS) return [300, 590 + 9 * Math.sin(((t - HEAD) / STAYS) * Math.PI)];
  if (t < LEAF) return throwOf(t, [HEAD + STAYS, 300, 590], [LEAF, 628, 566], 118);
  if (t < LEAF + STAYS) return [628, 566 + 13 * Math.sin(((t - LEAF) / STAYS) * Math.PI)];
  if (t < CAUGHT) return throwOf(t, [LEAF + STAYS, 628, 566], [CAUGHT, 500, 694], 96);
  return up(t);
}
/** Flat where it comes down, and springs back. Positive is flat. */
const flat = (t: number) => HITS.reduce((n, at) => n + (t > at - .02 ? (t < at + STAYS ? .3 * Math.sin(clamp((t - at + .02) / (STAYS + .02)) * Math.PI) : -.14 * Math.sin((t - at - STAYS) * 15) * Math.exp(-(t - at - STAYS) * 6)) : 0), 0);
const ring = (t: number, at: number, how = 3.2, pace = 13) => (t > at ? Math.sin((t - at) * pace) * Math.exp(-(t - at) * how) : 0);

/** The bubble: where its middle is, and how large. The new one grows out of Poliwag's mouth. */
function ball(t: number): number[] {
  const [x, y] = where(t), s = large(t)[0];
  if (t < 3) return [...BALL];
  const along = [x - 13 * s, y - 11 * s, BALL[2] * s], grow = ease(t, 3.05, 4.3), R = 120 * grow, blown = [503 + 3 * Math.sin(t * 5) * grow, 816 - R * 1.04 - 8 * ease(t, 4.2, 4.5), R], p = ease(t, 4.36, 4.74);
  return blown.map((v, i) => mix(v, along[i], p));
}

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 370, 350, 345], [1.75, 372, 335, 345], [2.1, 366, 350, 345], [2.98, 310, 520, 345], [3.4, 430, 560, 345], [3.8, 540, 600, 345], [4.5, 515, 680, 345], [5, 495, 660, 340], [5.6, 440, 560, 345], [6.4, 376, 400, 345], [7.3, 368, 375, 345]]
  : [[1.15, 366, 322, 460], [1.75, 385, 298, 470], [2.1, 372, 325, 540], [2.98, 340, 555, 580], [3.35, 390, 590, 640], [3.85, 440, 650, 655], [4.5, 470, 672, 600], [5, 470, 660, 580], [5.6, 440, 560, 570], [6.4, 376, 390, 640], [7.3, 366, 350, 655]], .3);

const LAND = landOf(CARD, 30, `uniform vec4 drop; uniform float calm;`, `
  float pond=mask(p).b, high=smoothstep(478.,440.,p.y); vec2 q=p;
  /* The clouds go to and fro, and the water is never quite still. */
  q.x+=env*high*9.*sin(T*.55+p.y*.012); q+=env*pond*vec2(sin(p.y*.09+T*2.1)*2.2,sin(p.x*.045+T*1.7)*1.6);
  vec3 c=land(q);
  /* Rings on the water, drawn as everything here is drawn. */
  vec2 k=(p-drop.xy)*vec2(1.,2.6); float r=length(k); for(int i=0;i<3;i++){ float R=drop.z-float(i)*38.; if(R<4.) continue; float l=smoothstep(3.6,2.4,abs(r-R)/max(.6,1.))*drop.w*exp(-R/230.); c=mix(c,vec3(1.),l*pond*(r>50.?1.:0.)); }
  return c;`, "vec3(.16,.52,.66)");
/* One of the friends, cut out of the sheet they are all on. It stands on `foot`. */
const FRIEND: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot, move, large; uniform vec3 cam; uniform vec4 lies, cut; uniform float lean, turn_; out vec2 u, w;
void main(){ u=(cut.xy+a*lies.zw)/vec2(344.,372.); vec2 p=lies.xy+a*lies.zw-foot; p*=large; float h=max(-p.y,0.); p.x+=lean*h*h*.012; p=vec2(p.x*cos(turn_)-p.y*sin(turn_),p.x*sin(turn_)+p.y*cos(turn_)); p+=foot+move; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float alpha; void main(){ o=texture(F,u); if(o.a<.004||w.x<30.||w.x>704.||w.y>872.||w.y<30.) discard; o.a*=alpha; }`];
/* A bubble. `hole`: it has been opened there, and draws back from it. */
const BUBBLE: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform vec2 res; uniform vec3 cam, ball, wob, hole; uniform float T, alpha;
${NOISE}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y>872.||p.y<30.||ball.z<1.) discard; float px=cam.z/res.x;
  vec2 q=(p-ball.xy)/vec2(1.+wob.x,1.-wob.x); float a=atan(q.y,q.x), r=length(q), R=ball.z*(1.+wob.y*sin(2.*a+T*2.6)+wob.z*sin(3.*a-T*3.7)), w=clamp(R*.0115,1.7,3.);
  float gone=smoothstep(hole.z-px,hole.z+px,length(p-hole.xy)+(ns(p*.05)-.5)*26.*step(1.,hole.z)); float in_=smoothstep(R+px,R-px,r), line=smoothstep(w+px,w-px,abs(r-R));
  float k=max(in_*.36,line)*gone; o=vec4(mix(vec3(.12,.36,.65),vec3(1.),line),k*alpha); }`];
const BODY = limbs([
  { way: [[370, 345, 55], [400, 385, 60], [430, 425, 48]] },
  { way: [[368, 335, 45], [345, 280, 95], [345, 220, 92]], on: [0, 0], front: 2 },
  { way: [[410, 446, 12], [400, 478, 15], [365, 496, 15], [325, 490, 15], [292, 462, 16], [265, 425, 18], [230, 394, 22], [185, 374, 26], [130, 368, 20]], on: [0, 2] },
  { way: [[425, 375, 26], [448, 400, 34], [462, 445, 26]], on: [0, 1] }, { way: [[475, 350, 26], [505, 372, 34], [522, 405, 26]], on: [0, 1] },
]);
/** Quite limp: all that hangs on it comes after. */
const moves = (t: number): Bend => {
  const env = ease(t, .4, 1.2) * (1 - ease(t, 8, 8.9)), spin = (d: number) => clamp((turn(t - d + .02)[0] - turn(t - d - .02)[0]) / .04, -420, 420), hit = (d: number) => HITS.reduce((n, at) => n + ring(t, at + d, 4, 12), 0) + .7 * ring(t, CAUGHT + d, 2.6, 9);
  return (l, j, s) => {
    if (l === 0) return env * .02 * Math.sin(t * 1.6) + (j ? .07 * hit(.02) : 0);
    if (l === 1) return j ? 0 : env * .05 * Math.sin(t * 1.6 - .6) + .16 * hit(.03) - spin(.06) * .0004;
    if (l === 2) return env * (.03 + .06 * s) * Math.sin(t * 1.9 - s * 3) - spin(.05 + s * .14) * .0007 + .13 * hit(s * .16);
    return env * .07 * Math.sin(t * 2.1 + l * 1.8 - s) - .2 * hit(.05 + s * .05) - spin(.05) * .0005;
  };
};
const FIGURE = figureOf([120, 160, 440, 352], `${BODY.glsl}`, " p=limb(b); p+=(b-vec2(400.,390.))*.018*sin(T*1.9)*env*round_(b,vec2(400.,390.),vec2(90.,90.));", "");
/* 0 a star of four soft points, 1 a stroke with round ends, 2 a dot, 3 a drop and 4 a puff, both with the ink line of the picture. */
const BITS = bitsOf(`
  if(k.x<.5){ vec2 z=abs(q); float r=pow(z.x,.62)+pow(z.y,.62); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); }
  else if(k.x<1.5){ float r=length(vec2(max(abs(q.x)-1.+k.y,0.),q.y))-k.y; e=fwidth(q.y); a=smoothstep(e*.6,-e*.6,r); }
  else if(k.x<2.5){ float r=length(q); e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r); }
  else { float r=k.x<3.5?length(vec2(q.x*(1.15-.55*min(q.y,0.)),q.y)):length(q); e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); b=mix(b,vec3(.024,.02,.03),smoothstep(.98-k.y-e,.98-k.y,r)); }`);
const WHITE = [1, 1, 1] as const, WATER = [.655, .875, .976] as const;
/** The light on the bubble as it was drawn: where, how long, how it lies. */
const LIGHT = [[226, 160, 12, 48, .36], [215, 182, 4, 0, 1], [427, 134, 13, -74, .36], [416, 160, 4, 0, 1], [450, 153, 9, -56, .42], [558, 263, 11, -18, .36], [557, 289, 11, 0, .36], [580, 286, 4.5, 0, 1], [566, 310, 7.5, 0, .5], [542, 455, 7, 30, .5], [530, 492, 13, 43, .32], [495, 492, 12, 50, .34], [508, 507, 3.5, 0, 1], [503, 522, 6, 55, .6], [209, 490, 11, -45, .36], [225, 476, 4, 0, 1], [206, 519, 14, -50, .32], [241, 530, 7, -55, .5], [268, 522, 11, -62, .36], [142, 310, 14, 0, .36], [154, 295, 5, 0, .7], [126, 339, 7, 8, .55]];
const STARS = [[145, 136, 18], [535, 113, 17], [64, 297, 17], [65, 408, 19], [655, 319, 19]], DOTS = [[113, 131, 3], [118, 126, 3.5], [121, 155, 4], [558, 104, 3.5], [553, 128, 3.5], [567, 131, 3.5], [580, 142, 3.5], [70, 278, 3], [53, 325, 4], [71, 335, 3.5], [70, 377, 3], [76, 385, 3], [58, 452, 3.5], [78, 446, 3], [79, 466, 3.5], [640, 285, 4], [641, 356, 3.5], [661, 356, 4]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = ease(t, .4, 1.2) * (1 - ease(t, 8.2, 9.2)), [bx, by, br] = ball(t), f = br / BALL[2];
  if (!front) {
    STARS.forEach(([x, y, r], i) => k.bit(x, y, r * (1 + env * .22 * Math.sin(t * 2.6 + i * 1.7)), env * .16 * Math.sin(t * 1.5 + i * 2), ...WHITE, 1, 0, 0)); DOTS.forEach(([x, y, r], i) => k.bit(x + env * 2 * Math.sin(t * 1.4 + i), y + env * 2 * Math.cos(t * 1.2 + i * 2), r, 0, ...WHITE, 1, 2, 0));
    return;
  }
  // The star that comes down on it.
  if (t > 1.2 && t < 2.6) { const p = ease(t, 1.2, POP) ** 1.4, hop = clamp((t - POP) / .55), x = t < POP ? mix(668, POKE[0], p) : POKE[0] + 90 * hop, y = t < POP ? mix(58, POKE[1], p) : POKE[1] - 70 * hop + 90 * hop * hop; k.bit(x, y, 17 * ease(t, 1.2, 1.4) * (1 - ease(hop, .4, 1)), t * 4, ...WHITE, 1, 0, 0); }
  // The film draws back, and is gone in drops.
  const age = t - POP;
  if (age > 0 && age < 1.1) for (let i = 0; i < 46; i++) { const a = -.79 + ((i % 2 ? 1 : -1) * (i + rnd(i))) / 46 * 3.1, old = age - Math.abs(a + .79) * .06, life = .45 + .4 * rnd(i + 5), p = old / life; if (old < 0 || p > 1) continue; const d = BALL[2] + (60 + 190 * rnd(i + 9)) * slow(old, 3); k.bit(BALL[0] + Math.cos(a) * d, BALL[1] + Math.sin(a) * d + 150 * old * old, (i % 3 ? 5 + 6 * rnd(i + 3) : 11) * (1 - ease(p, .45, 1)), i % 3 ? 0 : a, ...WHITE, 1, i % 3 ? 2 : 1, .36); }
  // The light goes with the bubble.
  const lit = t < POP ? 1 : ease(t, 4.3, 4.8);
  if (lit > 0) LIGHT.forEach(([x, y, r, a, w], i) => { const gone = t > POP && t < 3 ? 1 : 0, wob = 1 + .012 * env * Math.sin(t * 2.6 + i); if (!gone) k.bit(bx + (x - BALL[0]) * f * wob, by + (y - BALL[1]) * f * wob, r * f * lit, a * Math.PI / 180, ...WHITE, 1, w > .99 ? 2 : 1, w); });
  // Puffs where it lands, leaves off Oddish.
  HITS.forEach((at, h) => { const old = t - at - .03; if (old < 0 || old > .8) return; const x = h ? 640 : 300, y = h ? 618 : 664; for (let i = 0; i < 9; i++) { const side = i % 2 ? 1 : -1, d = (110 + 190 * rnd(i + h * 20)) * slow(old, 4), p = old / (.45 + .3 * rnd(i + 3)); if (p < 1) k.bit(x + side * (18 + d), y - (12 + 40 * rnd(i + 7)) * p, (9 + 11 * rnd(i + 4)) * ease(p, 0, .15) * (1 - ease(p, .5, 1)), i, h ? .35 : 1, h ? .72 : 1, h ? .36 : 1, 1, 4, .26); } });
  // Drops, where the water is touched.
  const wet = t - 4.62; if (wet > 0 && wet < 1) for (let i = 0; i < 14; i++) { const v = (i / 13 - .5) * 2, p = wet / (.55 + .35 * rnd(i)); if (p < 1) k.bit(503 + v * 80 + v * 150 * wet, 816 - (190 + 150 * rnd(i + 2)) * wet + 520 * wet * wet, (4.5 + 5 * rnd(i + 6)) * ease(p, 0, .12) * (1 - ease(p, .75, 1)), v * .5, ...WATER, 1, 3, .34); }
  // Small ones follow it up.
  if (t > 4.7 && t < 8.2) for (let i = 0; i < 12; i++) { const born = 4.7 + i * .12, old = t - born, p = old / (1.6 + rnd(i)); if (old < 0 || p > 1) continue; k.bit(503 + (rnd(i + 11) - .5) * 60 + Math.sin(old * 3 + i) * 12 - 40 * p, 806 - 330 * p, (3 + 7 * rnd(i + 12)) * ease(p, 0, .1) * (1 - ease(p, .9, 1)), 0, ...WHITE, .85, 2, 0); }
}

/** Where each lies on its sheet, on the card, and what it stands on. */
const FRIENDS: Record<string, { cut: number[]; lies: number[]; foot: number[] }> = {
  dig1: { cut: [0, 0], lies: [410, 480, 96, 96], foot: [458, 549] }, dig2: { cut: [100, 0], lies: [530, 500, 100, 100], foot: [584, 567] }, odd: { cut: [204, 0], lies: [590, 590, 116, 122], foot: [648, 696] },
  bel: { cut: [0, 124], lies: [36, 586, 176, 170], foot: [92, 744] }, rat: { cut: [180, 124], lies: [94, 762, 152, 114], foot: [184, 862] }, pol: { cut: [180, 240], lies: [420, 784, 156, 88], foot: [503, 854] },
};
/** A hop: up, and a little flat before and after. */
const hop = (t: number, at: number, high: number, long = .42) => { const p = (t - at) / long; return p > -.3 && p < 1.5 ? [p > 0 && p < 1 ? high * 4 * p * (1 - p) : 0, .14 * (bump(p, -.3, -.12, -.1, .08) + bump(p, .92, 1.08, 1.12, 1.5)) - .08 * bump(p, .05, .3, .6, .95)] : [0, 0]; };
function friends(t: number): Record<string, number[]> {
  const env = ease(t, .4, 1.2) * (1 - ease(t, 8.2, 9.1)), [x] = where(t), look = (fx: number) => env * .11 * clamp((x - fx) / 260, -1, 1) * bump(t, 2, 2.4, 6, 7);
  const out = (fx: number, hops: [number, number][], n: number, flat_ = 0) => { let y = 0, s = flat_ + env * .022 * Math.sin(t * 2.4 + n * 1.3); for (const [at, high] of hops) { const [a, b] = hop(t, at, high); y += a; s += b; } return [-y, 1 + s * .8, 1 - s, look(fx) + env * .03 * Math.sin(t * 1.7 + n)]; };
  const duck = bump(t, 2.3, 2.5, 2.75, 3.02);
  return {
    dig1: out(458, [[5.55, 0]], 0, .55 * duck - .12 * ring(t, 3, 3, 12)), dig2: out(584, [], 1, .5 * bump(t, 3.2, 3.36, 3.5, 3.75) - .12 * ring(t, 3.74, 3, 12)),
    odd: out(648, [[5.5, 20], [6, 14]], 2, .46 * bump(t, LEAF - .04, LEAF + .07, LEAF + .08, LEAF + .24) - .26 * ring(t, LEAF + .16, 3.4, 14)), bel: out(92, [[HEAD + .04, 24], [5.7, 16]], 3), rat: out(184, [[HEAD + .1, 34], [5.35, 22], [5.85, 26]], 4),
    pol: out(503, [[6.1, 12]], 5, -.12 * bump(t, 2.7, 3, 3.05, 3.3) + .12 * bump(t, 3.1, 3.5, 4.1, 4.4) + .03 * Math.sin(t * 13) * bump(t, 3.1, 3.4, 4.1, 4.3) + .2 * bump(t, CAUGHT, 4.66, 4.7, 5)),
  };
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, friend, bubble, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), [x, y] = where(t), s = large(t)[0], [bx, by, br] = ball(t), wet = t - 4.6;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, drop: wet > 0 ? [503, 846, 60 + 170 * wet, 1 - ease(wet, 1, 1.9)] : [503, 846, 52 + 22 * Math.sin(t * 2) ** 2, .5 * env * bump(t, 3, 3.3, 4.2, 4.5)] });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const alpha = 1 - whole, all = friends(t), plain = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  scatter(k, t, false); if (whole <= 0) k.bits(bits);
  for (const [n, [up_, wide, high, lean]] of Object.entries(all)) { const f = FRIENDS[n]; k.net(friend, { F: 5, res, cam, cut: [...f.cut, 0, 0], lies: f.lies, foot: f.foot, move: [0, up_], large: [wide, high], lean, turn_: 0, alpha }); }
  const hit = t > CAUGHT ? .17 * Math.sin((t - CAUGHT) * 10) * Math.exp(-(t - CAUGHT) * 2.6) : 0;
  if (t < POP + .5 || t > 3.05) { plain(); k.quad(bubble, { res, cam, T: t, alpha, ball: [bx, by, br], wob: [hit + .012 * env * Math.sin(t * 1.8) + .05 * bump(t, 3.1, 3.4, 4.1, 4.5) * Math.sin(t * 9), env * (.006 + .022 * bump(t, 3.2, 3.6, 5.4, 6.6)), env * (.004 + .012 * bump(t, 3.2, 3.6, 5.4, 6.6))], hole: t < 3 && t > POP ? [...POKE, 560 * ease(t, POP - .01, POP + .34) + 1] : [...POKE, 0] }); }
  const f = flat(t), still = t < 2.1 || t > 7 ? 1 : 0;
  k.net(figure, { H: 3, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y + env * still * 5 * Math.sin(t * 1.6) * bump(t, .4, 1.2, 1.8, 2.1) + env * 5 * Math.sin((t - 7) * 1.6) * ease(t, 7, 7.8), s, turn(t)[0] * Math.PI / 180], squash: [1 + f * .8, 1 - f], T: t, env, open: 0, alpha, ...BODY.pose(moves(t)) });
  scatter(k, t, true); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9, { kind: "lowpass", tone: [[0, 300], [.5, 420], [1, 280]], loud: [[.1, .04], [.5, .06], [.95, .02]], q: .4 });
  for (const [i, f] of [1320, 1568, 1980].entries()) wind(1.3 + i * .2, .4, { tone: [[0, f], [1, f]], loud: [[.1, .08], [.5, .03]], q: 40, pan: [.5, .3] });
  wind(POP - .01, .16, { tone: [[0, 2600], [1, 700]], loud: [[.08, .7], [.5, .2]], q: 1.2 }); thud(POP, 420, 180, .09, .35);
  wind(2.2, .78, { tone: [[0, 900], [1, 340]], loud: [[.6, .22]], q: 2.5 });
  thud(HEAD, 150, 78, .22, .7); wind(HEAD + .1, .5, { tone: [[0, 340], [.5, 760], [1, 420]], loud: [[.4, .14]], q: 3 });
  thud(LEAF, 230, 120, .2, .6); wind(LEAF + .1, .5, { tone: [[0, 460], [.5, 980], [1, 420]], loud: [[.4, .14]], q: 3 });
  for (let i = 0; i < 6; i++) wind(3.12 + i * .19, .17, { tone: [[0, 260 + i * 60], [1, 340 + i * 80]], loud: [[.4, .16]], q: 9 });
  thud(CAUGHT + .05, 120, 62, .4, .5); wind(4.62, .8, { kind: "lowpass", tone: [[0, 2600], [1, 500]], loud: [[.05, .34], [.4, .1]] });
  wind(5, 1.9, { tone: [[0, 300], [1, 820]], loud: [[.4, .12], [.9, .03]], q: 2 });
  say(60, 3, .22, 1.2); say(43, 3.84, .28, 1.15); say(151, 6.95, .6, 1);
}
export const mew: Movie = { end: END, card: CARD, art: ART, top: 32, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5 }, voices: [151, 60, 43], net: [64, 60], programs: { land: LAND, friend: FRIEND, bubble: BUBBLE, figure: FIGURE, bits: BITS }, paint, score };
