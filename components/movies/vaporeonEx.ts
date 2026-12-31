// Vaporeon ex, Prismatic Evolutions 149. It hops up and dives into the pool, and is gone. Then the pool rises in front of the great window, in waves made of the same glass, something long swims by in it, and with one leap it is back.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 10.2, DIVE = 1.72, HIT = 2.38, GONE = 3.05, SWIM = 3.95, LEAP = 5.75, POOL = 797;
const STONES = [[58, 314, .61, .59, .52], [77, 292, .41, .62, .81], [126, 275, .66, .57, .48], [201, 266, .64, .64, .39], [387, 279, .36, .38, .49], [458, 302, .49, .64, .75], [505, 328, .6, .47, .69], [513, 365, .24, .56, .34], [490, 381, .8, .3, .35], [453, 383, .16, .5, .74], [400, 390, .24, .69, .76], [153, 368, .54, .52, .58], [109, 355, .87, .52, .37], [79, 349, .71, .38, .54]];
/** How high the water stands, in dots of the card. */
const level = path(soften([[1, POOL], [2.9, POOL], [3.5, 560], [4.05, 150], [5.5, 120], [5.95, 420], [6.5, 700], [7.2, POOL], [END, POOL]], .22));
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = ease(t, .4, 1.3) * (1 - ease(t, 8, 8.8)), wet = ease(level(t)[0], y + 60, y - 60), home = bump(t, LEAP, LEAP + .3, LEAP + .4, 7.4);
  // Under water they drift, each its own way.
  const far = bump(t, 3.4, 4.6, 5.6, 6.8), a = i * 2.4 + t * .5; return [x + env * 3 * Math.sin(t * 1.2 + i) + far * 34 * Math.sin(a) + 22 * home * Math.sin(i * 2.1), y + env * (4 + 5 * wet) * Math.sin(t * 1.6 + i * 1.3) + far * (26 * Math.cos(a * 1.2) + 14) - 18 * home, 1 - .05 * far, env * (.05 + .3 * wet) * Math.sin(t * 1.1 + i * 2.2), 1, 1 - .3 * wet, .5 * bump(t, LEAP, LEAP + .12, LEAP + .2, LEAP + .8), i > 10 && i < 13 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 292, 470, 215], [1.75, 305, 480, 275], [2.2, 320, 455, 300], [2.75, 332, 670, 300], [3, 334, 690, 300], [3.95, 360, 480, 300], [4.7, 367, 440, 296], [5.5, 350, 470, 290], [6, 340, 440, 302], [7.95, 350, 450, 302]]
  : [[1.15, 292, 462, 310], [1.75, 315, 450, 470], [2.2, 330, 430, 540], [2.75, 340, 640, 560], [3.1, 340, 690, 560], [3.7, 367, 470, 620], [4.6, 367, 420, 600], [5.5, 350, 440, 600], [6, 367, 398, 650], [7.95, 367, 378, 655]], .3);
const quake = (t: number) => .4 * (t > LEAP ? Math.exp(-(t - LEAP) * 3) * ease(t, LEAP, LEAP + .06) : 0);

const LAND = landOf(CARD, 30, `uniform vec4 water; uniform float drip, dye, hit;
uniform sampler2D O;
/* A row of glass waves; y is where the water stands. */
vec4 row(vec2 p, float y, float at){ vec2 u=(p-vec2(at,y-72.))/vec2(1040.,259.); vec4 c=texture(O,u); return vec4(c.rgb,c.a*step(0.,u.y)*smoothstep(.98,.5,u.y)); }
/* Its edge, and how one sees through it. */
float edge(vec2 p){ return water.x+water.y*(9.*sin(p.x*.017+T*2.1)+6.*sin(p.x*.034-T*2.9)+3.*sin(p.x*.08+T*4.)); }`, `
  float y=edge(p), under=step(y,p.y)*step(water.x,790.), deep=clamp((p.y-y)/500.,0.,1.); vec2 q=p;
  /* The pool itself is never still. */
  float pool=smoothstep(799.,806.,p.y); q.x+=env*pool*(5.*sin(p.y*.16-T*2.6)+3.*sin(p.y*.09+T*1.7))*(1.+2.*drip);
  if(under>.5) q+=vec2(7.*sin(p.y*.024+T*1.9)+4.*sin(p.y*.05-T*1.3),4.*sin(p.x*.03+T*1.6));
  vec3 c=land(q);
  { float d=length(vec2(p.x-335.,(p.y-832.)*3.1)); for(int i=0;i<4;i++){ float z=hit*250.-float(i)*52., on=smoothstep(5.,3.,abs(d-z))*step(1.,z)*smoothstep(1.7,.3,hit-float(i)*.12)*step(803.,p.y); c=mix(c,i%2==0?vec3(.86,.97,1.):vec3(.4,.75,.85),on*.85); } }
  if(under>.5){
    float l=dot(c,vec3(.3,.5,.2)); c=mix(c*vec3(.36,.62,.86),vec3(.05,.13,.3),deep*.45)+vec3(.0,.035,.07);
    /* The colours rise with the water in long flat veils. */
    float veil_=fb(vec2(p.x*.006+.6*sin(p.y*.008+T*.5),p.y*.012+T*.42)); vec3 tint=mix(vec3(.55,.3,.62),vec3(.2,.75,.78),step(.5,fract(veil_*3.+T*.05))); c=mix(c,c*.55+tint*.42,smoothstep(.56,.575,veil_)*.55*dye);
    /* Light through the panes, in the net that water makes of it: flat, with a thin line. */
    vec2 g=p*.021+vec2(.6*sin(p.y*.015+T*.8),.5*sin(p.x*.013-T*.7)); float m1=9., m2=9.; vec2 id=floor(g); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 o=id+vec2(i,j); vec2 z=o+.5+.42*sin(T*.9+6.283*vec2(h1(o),h1(o+7.3)))-g; float d=dot(z,z); if(d<m1){ m2=m1; m1=d; } else m2=min(m2,d); }
    float net=smoothstep(.13,.05,sqrt(m2)-sqrt(m1)); c+=net*mix(vec3(.13,.29,.33),vec3(.02,.05,.08),deep)*(.5+.8*l);
  }
  float stands=smoothstep(796.,770.,water.x); if(stands>0.){ vec4 far=row(vec2(734.-p.x,p.y),y-26.,-150.-60.*sin(T*.7)), near=row(p,y,-170.+75.*sin(T*.8+1.)+4.*sin(p.y*.05+T*2.)); c=mix(c,mix(far.rgb*vec3(.5,.66,.84),vec3(.1,.24,.45),.2),far.a*stands); c=mix(c,near.rgb,near.a*stands); }
  return c;`, "vec3(.12,.2,.36)");
/** A crown of glass water, that stands on `G.y`. */
const CROWN: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 G; out vec2 u, w; void main(){ u=a*.5+.5; w=vec2(G.x+a.x*.5*G.z,G.y+(a.y*.5-.5)*G.w); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float alpha; void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y>872.) discard; o=vec4(c.rgb,c.a*alpha*smoothstep(1.,.86,u.y)); }`];
/** How it goes in: how far down, and how far round. */
const dive = path(soften([[0, 0, 0], [DIVE, 0, 0], [1.9, 16, .01], [2.16, -92, -.05], [2.34, -40, -.02], [2.62, 260, .05], [2.95, 760, .07], [END, 760, .07]], .07));
const STONE = stonesOf(14, [4, 4], [84, 110]);
const BODY = limbs([
  { way: [[330, 800, 70], [350, 690, 85], [385, 600, 95], [330, 545, 80]] },
  { way: [[292, 520, 46], [292, 470, 78], [290, 390, 82], [292, 280, 70], [292, 180, 60]], on: [0, 3], front: 2 },
  { way: [[225, 500, 40], [150, 470, 56], [90, 425, 44], [34, 408, 34]], on: [1, 1], front: 2.6 }, { way: [[362, 495, 40], [420, 480, 50], [470, 445, 34], [530, 429, 34]], on: [1, 1], front: 2.6 },
  { way: [[470, 560, 60], [540, 555, 56], [575, 480, 44], [560, 390, 42], [560, 320, 36], [570, 295, 30]], on: [0, 2], front: 1.2 },
  { way: [[572, 290, 24], [560, 250, 44], [545, 212, 40]], on: [4, 5], front: 1.4 }, { way: [[580, 298, 22], [625, 325, 40], [668, 365, 28]], on: [4, 5], front: 1.4 },
  { way: [[495, 620, 50], [515, 690, 46], [545, 720, 40]], on: [0, 2] }, { way: [[490, 690, 26], [492, 750, 26], [500, 765, 26]], on: [7, 1] },
]);
const swims = (t: number) => bump(t, SWIM - .3, SWIM - .1, 5.5, 5.64);
const moves = (t: number): Bend => {
  const env = ease(t, .5, 1.3) * (1 - ease(t, 8, 8.8)), sway = (d: number, v = 1.5) => Math.sin(t * v - d), swim = swims(t), up = bump(t, LEAP - .1, LEAP + .16, 6.6, 7.8), ring = t > LEAP ? Math.sin((t - LEAP) * 8) * Math.exp(-(t - LEAP) * 1.9) : 0, look = bump(t, .7, 1.15, 1.5, 2), low = bump(t, DIVE, 1.9, 1.95, 2.15), fall = bump(t, 2, 2.3, 2.7, 3.05);
  return (l, j, s) => {
    if (l === 0) return env * .01 * sway(s) + swim * .1 * Math.sin(t * 5 - s * 2);
    if (l === 1) return j ? 0 : env * .05 * sway(1.2) - .12 * look + .08 * ring - .08 * up + .1 * low - .1 * fall;
    if (l === 2) return env * (.05 + .07 * s) * sway(1.6 + s * 2, 2.1) + .2 * swim * Math.sin(t * 6 - s * 2) + .22 * up * (1 - s * .5) + .1 * ring - .14 * low + .3 * fall * (1 - s * .4);
    if (l === 3) return -(env * (.05 + .07 * s) * sway(1.6 + s * 2, 2.1) + .2 * swim * Math.sin(t * 6 - s * 2) + .22 * up * (1 - s * .5) + .1 * ring - .14 * low + .3 * fall * (1 - s * .4));
    if (l === 4) return env * (.02 + .045 * s) * sway(s * 2.6, 1.7) + .17 * swim * Math.sin(t * 5 - 1.5 - s * 3) - .07 * up * s + .07 * ring + .08 * low - .15 * fall * (1 - s * .5);
    if (l === 5 || l === 6) return env * .1 * sway(3 + s, 1.7) + .16 * ring;
    return env * .012 * sway(l) + swim * .16 * Math.sin(t * 5 + l);
  };
};
/** `melt`: whether it ends at the pool, how much of it is a shadow in the water, where the water stands. */
const FIGURE = figureOf([30, 166, 646, 677], `uniform vec4 melt; uniform vec4 water; uniform float ink; ${BODY.glsl}`, ` p=limb(b);
`, `
  float y=water.x+water.y*(9.*sin(w.x*.017+T*2.1)+6.*sin(w.x*.034-T*2.9)+3.*sin(w.x*.08+T*4.)), under=step(y,w.y)*step(water.x,790.);
  if(melt.x>0.&&w.y>790.) c.a*=smoothstep(mix(960.,808.,melt.x),mix(950.,797.,melt.x),w.y);
  vec3 wet=c.rgb*vec3(.5,.78,1.)+vec3(.0,.04,.08); c.rgb=mix(c.rgb,wet,under); c.rgb=mix(c.rgb,vec3(.06,.12,.3)+c.rgb*.34,melt.y);
  c.rgb+=c.rgb*melt.w*(.3+.3*sin(own.x*.07+own.y*.05+T*5.));${WRITTEN}`);
const BITS = fly(".04,.05,.12", "drop", "bubble", "star");
const BLUE = [[.45, .78, .9], [.2, .55, .85], [.8, .95, .98], [.35, .85, .8]];
/** Where it is while it is in the water: x, y, how large, how far round, which way it looks. */
const under = path([[SWIM - .25, 790, 400, .36, .08], [4.15, 500, 375, .38, 0], [4.55, 190, 390, .4, -.06], [4.72, 40, 410, .41, 0]]);
/** And then right in front of us, the other way. */
const close = path([[4.7, -420, 560, 1.32, -.16], [5.02, 60, 470, 1.4, -.08], [5.3, 480, 450, 1.42, .02], [5.62, 1240, 520, 1.36, .14]]);

function scatter(k: Kit, t: number) {
  k.clear(); const lv = level(t)[0];
  // The splash where it goes in.
  for (let i = 0; i < 110; i++) { const age = t - HIT - .3 * rnd(i); if (age < 0) continue; const y = POOL - (330 + 520 * rnd(i + 2)) * age + 700 * age * age; if (y < POOL) k.bit(335 + 230 * (rnd(i + 1) - .5) + 620 * (rnd(i + 1) - .5) * age, y, 4 + 9 * rnd(i + 3) ** 2, 0, ...(BLUE[i % 4] as [number, number, number]), 1, 0, rnd(i)); }
  // Bubbles, as long as there is water.
  if (lv < 700) for (let i = 0; i < 80; i++) { const life = 1.5 + 1.4 * rnd(i + 10), n = Math.floor((t + rnd(i + 11) * 4) / life), age = t + rnd(i + 11) * 4 - n * life, id = i + n * 91, x = 40 + 650 * rnd(id + 12) + 12 * Math.sin(age * 4 + id), y = 860 - 420 * rnd(id + 13) - 210 * age; if (y < lv + 14) continue; k.bit(x, y, (3 + 11 * rnd(id + 14) ** 3) * ease(age, 0, .2), 0, .75, .93, 1, ease(y, lv + 10, lv + 40), 1, 0); }
  if (t > SWIM - .1 && t < 5.9) for (let i = 0; i < 110; i++) { const age = (t * 1.3 + rnd(i + 20)) % 1, born = t - age / 1.3, big = born > 4.72; if (born < SWIM - .1 || born > 5.6) continue; const [x, y, s] = (big ? close : under)(born); k.bit(x + (big ? -190 : 40) + 330 * s * (rnd(i + 21) - .5), y + 420 * s * (rnd(i + 22) - .5) - 90 * age, (3 + 8 * rnd(i + 23)) * (big ? 1.9 : .8) * (1 - age * .6), 0, .8, .95, 1, 1 - age, 1, 0); }
  const age = t - LEAP;
  if (age > 0) {
    // Jets of water, each a string of drops along one bow.
    for (let j = 0; j < 17; j++) { const a = -1.571 + (j - 8) * .155 + .05 * (rnd(j + 90) - .5), v = 760 + 330 * rnd(j + 91), x0 = 330 + (j - 8) * 26; for (let n = 0; n < 8; n++) { const s = age - n * .042 - .05 * rnd(j + 92); if (s < 0 || s > 1.05) continue; const y = 700 + Math.sin(a) * v * s + 640 * s * s; if (y > 860) continue; k.bit(x0 + Math.cos(a) * v * s, y, (16 - n * 1.5) * (.6 + .6 * rnd(j + n * 7)) * ease(s, 0, .08) * (1 - ease(s, .55, 1.05)), Math.atan2(Math.cos(a) * v, -(Math.sin(a) * v + 1280 * s)) + (Math.sin(a) * v + 1280 * s > 0 ? 3.1416 : 0), ...(BLUE[(j + (n >> 2)) % 4] as [number, number, number]), 1, 0, .2); } }
    for (let i = 0; i < 260; i++) { const life = 1 + .9 * rnd(i + 30), p = age / life; if (p > 1) continue; const a = -1.571 + 2.7 * (rnd(i + 31) - .5), v = 380 + 900 * rnd(i + 32), d = slow(age, 1.6) * v, x = 330 + 330 * (rnd(i + 33) - .5) + Math.cos(a) * d, y = 660 + Math.sin(a) * d + 640 * age * age; k.bit(x, y, (4 + 11 * rnd(i + 34) ** 2) * ease(age, 0, .06) * (1 - ease(p, .7, 1)), Math.cos(a) * .8, ...(BLUE[i % 4] as [number, number, number]), 1, 0, rnd(i + 35)); }
    for (let i = 0; i < 34; i++) { const born = .3 + 1.5 * rnd(i + 60), s = age - born; if (s < 0 || s > .8) continue; k.bit(60 + 620 * rnd(i + 61), 190 + 420 * rnd(i + 62), (7 + 10 * rnd(i + 63)) * Math.sin(s / .8 * Math.PI), 0, 1, 1, .92, 1, 2, .8); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, crown, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), lv = level(t)[0], water = [lv, ease(POOL - lv, 6, 90) * (1 + 1.6 * bump(t, LEAP, LEAP + .15, 6.2, 7)), 0, 0], swim = swims(t), all = STONES.map((_, i) => stone(i, t));
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, O: 6, hit: Math.max(0, t - HIT), res, cam, T: t, env, vel, open: 0, ink, whole, sheen, water, dye: ease(t, 2.15, 3.15) * (1 - ease(t, LEAP + .3, 7.4)), drip: bump(t, 2.1, 2.6, 3.1, 3.6) + bump(t, LEAP, 6, 7, 8) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 15);
  const him = (more: Record<string, number | number[]>) => k.net(figure, { H: 3, M: 1, cam, res, T: t, env, open: 0, ink, squash: [1, 1], face: 1, alpha, water, ...BODY.pose(moves(t)), ...more });
  if (swim > 0 && t < 4.73) { const [x, y, s, turn] = under(t); him({ mid: [340, 520], face: 1, pose: [x, y + 9 * Math.sin(t * 5), s, turn], melt: [0, .12, 0, .5], alpha: alpha * swim }); }
  gem(0);
  if (t < GONE + .1) { const [down, turn] = dive(t); him({ mid: [330, POOL], pose: [330, POOL + down, 1, turn], melt: [ease(t, 2, 2.3), 0, 0, 0] }); }
  else if (t > LEAP - .25) { const up = t - LEAP + .25, rise = 1 - Math.exp(-up * 5.2) * Math.cos(up * 4.6), hop = 120 * Math.sin(clamp(up / 1.15) * Math.PI) * (1 - clamp(up / 1.15) * .3); him({ mid: [330, POOL], pose: [mix(300, 330, ease(up, 0, .8)), POOL + 620 * (1 - rise) - hop * .55, 1, mix(-.26, 0, ease(up, .1, 1.1)) + .03 * Math.sin(up * 5) * Math.exp(-up * 2)], melt: [0, .4 * (1 - ease(up, .1, .4)), 0, bump(t, LEAP, LEAP + .2, 6.6, 7.6)] }); }
  gem(1); if (t > 4.7 && t < 5.62) { const [x, y, s, turn] = close(t); him({ mid: [340, 520], face: -1, pose: [x, y + 16 * Math.sin(t * 5.5), s, turn], melt: [0, .06, 0, .7] }); }
  for (const [at, x, w, h] of [[HIT - .04, 335, 430, 300], [LEAP - .08, 335, 700, 470]]) { const on = t - at; if (on > 0 && on < 1.1) k.many(crown, { F: 7, res, cam, alpha: alpha * (1 - ease(on, .8, 1.1)), G: [x, POOL + 26, w * (.72 + .4 * slow(on, 5)), h * ease(on, 0, .2) * (1 - ease(on, .32, 1.1))] }, 1); }
  scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.6, { kind: "lowpass", tone: [[0, 500], [.35, 300], [.45, 170], [.56, 900], [1, 380]], loud: [[.1, .07], [.4, .16], [.52, .1], [.58, .3], [.95, .03]] });
  for (let i = 0; i < 22; i++) { const at = HIT + .1 + .8 * rnd(i + 80), f = 500 + 900 * rnd(i + 81); thud(at, f, f * 1.9, .09, .1 + .1 * rnd(i)); }
  thud(HIT, 170, 60, .5, .6); wind(HIT - .03, .9, { kind: "lowpass", tone: [[0, 4200], [.4, 1800], [1, 500]], loud: [[.05, .5], [.4, .2]] });
  wind(3, 1.15, { deep: true, kind: "lowpass", tone: [[0, 260], [.6, 900], [1, 200]], loud: [[.6, 1.1], [.95, .3]] });
  for (let i = 0; i < 16; i++) { const at = 3.9 + 1.6 * rnd(i + 90), f = 260 + 380 * rnd(i + 91); thud(at, f, f * 2.1, .12, .12); }
  wind(SWIM, 1.4, { tone: [[0, 240], [.5, 620], [1, 260]], loud: [[.5, .3]], pan: [.8, -.8] });
  thud(LEAP, 140, 40, 1, .8); wind(LEAP - .05, 1.9, { kind: "lowpass", tone: [[0, 6000], [.3, 3200], [1, 500]], loud: [[.04, .75], [.35, .35], [.8, .06]] }); say(134, LEAP + .02, .9, 1);
}
export const vaporeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, waves: 6, crown: 7 }, voices: [134], net: [130, 130], programs: { land: LAND, stones: STONE, crown: CROWN, figure: FIGURE, bits: BITS }, paint, score };
