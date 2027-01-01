// Pikachu ex, Surging Sparks 238, whose ability is called Resolute Heart. Lightning breaks it: it cracks, its colours go, the stones round it drop into the grass. Only in its cheek something still glows. Two heartbeats, and from there it heals; then it sends the lightning back up, and the meadow bursts into crystal.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften, stonesOf, roomier } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, END = 10, HIT = 1.95, BEATS = [3.45, 3.98], HEAL = 4.3, BOLT = 5.42, CROWN = [425, 245], CHEEK = [365, 443];
/** Where each stone was printed, its colour, and whether it is in front of the ear. */
const STONES = [[239, 214.5, .5, .82, .2, 1], [349.5, 188.5, .97, .45, .15, 1], [475, 176.5, .2, .5, .85, 0], [573.5, 175.5, .4, .8, .95, 0], [658, 176.5, .97, .5, .7, 0], [579.5, 302.5, .85, .88, .92, 0], [634.5, 265.5, .55, .6, .92, 0], [156, 356.5, .8, .88, .25, 0], [217.5, 370.5, .9, .6, .35, 0], [152.5, 277.5, .7, .5, .85, 0], [97, 339, .65, .45, .75, 0]];
const drops = (i: number) => HIT + .16 + ((i * 4) % 11) * .06, rises = (i: number) => HEAL + .5 + ((i * 7) % 11) * .045;
function stone(i: number, t: number): number[] {
  const [x, y, , , , front] = STONES[i], env = ease(t, .4, 1.2) * (1 - ease(t, 8, 9)), ground = 690 + 120 * rnd(i + 3), high = ground - y, age = t - drops(i), fall = Math.sqrt(high / 900), up = ease(t, rises(i), rises(i) + .75);
  let down = 0, turn = 0;
  if (age > 0 && up < 1) { const over = age - fall; down = over < 0 ? 900 * age * age : high - Math.max(0, 26 * Math.abs(Math.sin(over * 9)) * Math.exp(-over * 5)); turn = (rnd(i + 8) - .5) * 2.6 * clamp(age / (fall + .2)); }
  down *= 1 - up; turn *= 1 - up;
  const lit = 1 - ease(t, HIT, HIT + .3) * (1 - ease(t, rises(i) - .05, rises(i) + .3)) * .85, shock = bump(t, BOLT, BOLT + .1, BOLT + .2, BOLT + .9);
  return [x + env * 3 * Math.sin(t * 1.3 + i * 2), y + down + env * 6 * Math.sin(t * 1.8 + i * 1.7) * (1 - ease(down, 0, 40)) - 14 * shock, 1 + .05 * shock, turn + env * .06 * Math.sin(t * 1.5 + i), 1, lit, .7 * bump(t, HIT - .02, HIT + .04, HIT + .06, HIT + .3) + .7 * bump(t, rises(i) - .05, rises(i) + .1, rises(i) + .2, rises(i) + .7) + .4 * shock, down > 60 ? 0 : front];
}

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 415, 420, 235], [1.7, 410, 390, 270], [1.98, 412, 345, 300], [2.5, 405, 425, 250], [3.2, 385, 440, 196], [4.05, 376, 442, 176], [4.65, 395, 430, 230], [5.4, 400, 400, 320], [5.95, 380, 460, 335], [6.6, 367, 490, 338], [7.7, 367, 490, 338]]
  : [[1.15, 425, 392, 310], [1.62, 418, 300, 450], [1.98, 415, 268, 490], [2.55, 405, 395, 350], [3.2, 385, 432, 255], [4.05, 375, 440, 220], [4.65, 395, 420, 310], [5.36, 402, 300, 520], [5.75, 395, 320, 575], [6.15, 380, 420, 640], [6.6, 367, 452, 655], [7.7, 367, 452, 655]], .26);
const after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .6 * after(t, HIT, 4) + .5 * after(t, BOLT, 3);
const storm = (t: number) => ease(t, .75, 1.75) * (1 - ease(t, BOLT + 1.3, BOLT + 1.9));

const LAND = landOf(CARD, 30, `uniform vec4 sky, ring; uniform float flash;`, `
  /* The grass is bent by the wind. */
  float low=smoothstep(640.,700.,p.y); vec2 q=p; q.x+=env*low*(1.4+5.*sky.w)*sin(p.x*.022+p.y*.03+T*(1.7+2.*sky.w))*(1.-smoothstep(820.,872.,p.y)*.6);
  vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/26.,2.))*ring.w; q-=k/max(r,1.)*w*12.;
  vec3 c=land(q);
  /* A storm comes up, in broad strokes, and is torn open again from where the lightning goes up. */
  float s=sky.x*smoothstep(sky.y-9.,sky.y+9.,length(p-vec2(425.,200.))+110.*(ns(p*.022)-.5)+40.*(ns(p*.07)-.5));
  float cloud=fb(vec2(p.x*.008-T*.16,p.y*.019)+.5*fb(p*.02+T*.08)); cloud+=.07*(ns(vec2(p.x*.03-T*.3,p.y*.16))-.5);
  vec3 dark=mix(vec3(.13,.15,.27),vec3(.47,.51,.66),smoothstep(.22,.72,cloud)); dark=mix(dark,vec3(.6,.6,.66),.35*smoothstep(420.,660.,p.y));
  float up=1.-smoothstep(628.,676.,p.y+10.*(ns(p*.06)-.5)); c=mix(c,dark*(.86+.14*c),s*up*.96); c=mix(c,c*vec3(.4,.45,.6),s*(1.-up)*.92);
  c+=flash*vec3(.55,.55,.5)+w*vec3(.35,.3,.1);
  return c;`, "vec3(.42,.42,.4)");
const BODY = limbs([
  { way: [[245, 815, 120], [270, 690, 120], [330, 570, 95], [385, 505, 62]] },
  { way: [[392, 482, 50], [410, 400, 112], [432, 335, 112]], on: [0, 3], front: 2 }, { way: [[430, 320, 60], [425, 265, 80], [425, 232, 84]], on: [1, 2], front: 1.6 },
  { way: [[300, 318, 34], [255, 282, 42], [205, 262, 36]], on: [1, 1], front: 1.4 },
  { way: [[125, 548, 46], [98, 470, 62], [92, 360, 84], [92, 240, 100], [80, 140, 90]], on: [0, 2], front: 1.2 },
  { way: [[462, 600, 34], [492, 690, 30], [512, 764, 28]], on: [0, 2] },
]);
/** Its nose goes down with more than nothing: it looks to the right. */
const moves = (t: number): Bend => {
  const env = ease(t, .4, 1.2) * (1 - ease(t, 8.2, 9)), sway = (d: number, v = 1.6) => Math.sin(t * v - d), low = ease(t, HIT + .15, HIT + .95) * (1 - ease(t, HEAL + .25, HEAL + 1)), hit = t > HIT ? Math.sin((t - HIT) * 15) * Math.exp(-(t - HIT) * 4.5) : 0, cry = bump(t, BOLT - .1, BOLT + .14, 6.6, 7.7), back = t > BOLT ? Math.sin((t - BOLT) * 11) * Math.exp(-(t - BOLT) * 3) : 0, brace = bump(t, HEAL + .75, BOLT - .08, BOLT - .06, BOLT + .08), beat = BEATS.reduce((n, at) => n + after(t, at, 6), 0), wary = bump(t, 1.2, 1.7, 1.8, HIT + .05);
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s) + .035 * low - .03 * hit - .035 * cry + .02 * brace;
    if (l === 1) return j ? .05 * low : env * .028 * sway(1.2) + .2 * low - .12 * hit - .06 * beat * low + .1 * brace - .15 * cry - .05 * back - .1 * wary;
    if (l === 2) return .02 * hit;
    if (l === 3) return env * .05 * sway(2 + s, 2.1) - .22 * low * (1 - .4 * s) + .2 * hit + .16 * cry + .12 * back + .1 * wary + .1 * beat;
    if (l === 4) return env * (.012 + .02 * s) * sway(s * 2, 1.7) - .045 * low * (1 - s) + .05 * hit * (.4 + s) + .03 * cry + .035 * back * (.4 + s) + .02 * wary;
    return 0;
  };
};
const FIGURE = figureOf([30, 30, 560, 842], `uniform vec4 hurt; uniform float ember, charge; ${BODY.glsl}`, " p=limb(b);", `
  float d0=length(own-vec2(${CROWN})), d1=length(own-vec2(${CHEEK})), rough=(ns(own*.05)-.5)*46.;
  if(hurt.x>0.){
    /* It is broken in pieces: each lies a little askew, and between them one sees the edges. */
    vec2 g=own/46., n=floor(g), f=fract(g), at=vec2(0.), id=n; float m=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 e=vec2(float(x),float(y)), h=vec2(h1(n+e+3.),h1(n+e+17.))*.86+.07, v=e+h-f; float d=dot(v,v); if(d<m){ m=d; at=v; id=n+e; } }
    float edge=9.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 e=vec2(float(x),float(y)), h=vec2(h1(floor(g)+e+3.),h1(floor(g)+e+17.))*.86+.07, v=e+h-f; if(dot(at-v,at-v)>1e-4) edge=min(edge,dot(.5*(at+v),normalize(v-at))); }
    float broken=smoothstep(hurt.x+4.,hurt.x-4.,d0+rough), whole_=smoothstep(hurt.y+3.,hurt.y-3.,d1+rough*.7), on=broken*(1.-whole_);
    vec2 off=(vec2(h1(id+5.),h1(id+31.))-.5)*11.*on; vec4 z=texture(H,u+off/vec2(560.,842.)); if(z.a>.9) c.rgb=mix(c.rgb,z.rgb,on);
    float l=dot(c.rgb,vec3(.3,.52,.18)); vec3 grey=vec3(.2,.22,.3)+l*vec3(.56,.6,.66); grey*=.8+.34*h1(id+9.); float red=smoothstep(43.,37.,d1)*ember; vec3 warm=c.rgb*vec3(1.15,.9,.85); grey=mix(grey,warm,red);
    c.rgb=mix(c.rgb,grey,on*hurt.z);
    float wide=(.012+.02*ns(own*.045))*on; c.rgb=mix(c.rgb,mix(vec3(.1,.11,.19),vec3(1.,.55,.2),red*.8),smoothstep(wide,wide*.45,edge)*on); c.rgb+=on*smoothstep(wide*2.1,wide*1.2,edge)*smoothstep(wide*.8,wide*1.3,edge)*.35;
    c.rgb+=(1.-hurt.w)*exp(-pow((d1+rough*.7-hurt.y)/3.2,2.))*broken*vec3(1.,.8,.25);
  }
  float dusk=charge<0.?-charge:0.; c.rgb*=1.-dusk*vec3(.4,.34,.2); c.rgb+=max(charge,0.)*(.07+.2*dot(c.rgb,vec3(.33)))*vec3(1.,.95,.6);`);
/* 0 the four-pointed stars of the picture; 1 a splinter; 2 one stretch of lightning; 3 a crystal out of the ground. */
const BITS = bitsOf(`
  if(k.x<.5){ vec2 z=abs(q)*vec2(1.6,1.); float r=pow(z.x,.7)+pow(z.y,.7); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); b=mix(b,vec3(1.),smoothstep(.5,.2,r)*.5); }
  else if(k.x<1.5){ float g=atan(q.y,q.x), n=3.+floor(k.y*2.), z=6.2832/n, r=length(q)*cos(floor(.5+g/z)*z-g)*1.3; e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); b*=.74+.42*step(0.,dot(q,vec2(-.4,-.8))); b=mix(b,vec3(1.),smoothstep(.78-e,.78,r)*.55); }
  else if(k.x<2.5){ float r=length(vec2(max(abs(q.x)-1.+k.y,0.),q.y))-k.y; e=fwidth(q.y); a=smoothstep(e*.6,-e*.6,r); }
  else { float w0=.23*clamp((q.y+1.)/.42,0.,1.)*(1.-.12*q.y), r=abs(q.x)-w0; e=fwidth(q.x)*1.2; a=smoothstep(e,-e,r)*smoothstep(1.,.72,q.y); float side=q.x/max(w0,.01); vec3 z=b; b=side<-.38?mix(z,vec3(1.),.62):side<.34?mix(z,vec3(1.),.16+.2*step(.1,fract(q.y*1.7+k.y*5.)-.6)):z*.74; b=mix(b,vec3(1.),smoothstep(e*1.6,e*.4,abs(q.x+.38*w0))*.8); b=mix(b,z*.72,smoothstep(-.028,-.01,r)); }`);
type Rgb = readonly [number, number, number];
const TONES: Rgb[] = STONES.map((s) => [s[2], s[3], s[4]]), GOLD: Rgb = [1, .84, .16], GREY: Rgb = [.66, .7, .78];
/** Lightning: from there to there, with every corner somewhere else each time `seed` is another. */
function lightning(k: Kit, [ax, ay]: number[], [bx, by]: number[], seed: number, wide: number, grown = 1, forks = 3) {
  const n = 11, long = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / long, ny = (bx - ax) / long, at = (i: number) => { const f = i / n, o = i === 0 || i === n ? 0 : (rnd(seed * 31 + i * 7) - .5) * long * .17; return [mix(ax, bx, f) + nx * o, mix(ay, by, f) + ny * o]; }, lines: number[][] = [];
  for (let i = 0; i < n * grown; i++) { const a = at(i), b = at(i + 1), f = Math.min(1, n * grown - i); lines.push([a[0], a[1], mix(a[0], b[0], f), mix(a[1], b[1], f), wide]); }
  for (let j = 0; j < forks; j++) { const i = 2 + Math.floor(rnd(seed * 17 + j) * (n - 4)); if (i > n * grown) continue; let [x, y] = at(i), a = Math.atan2(by - ay, bx - ax) + (j % 2 ? 1 : -1) * (.5 + .5 * rnd(seed + j * 3)); for (let s = 0; s < 4; s++) { const d = long * (.05 + .05 * rnd(seed * 5 + j * 9 + s)), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; lines.push([x, y, u, v, wide * (.6 - .13 * s)]); x = u; y = v; a += (rnd(seed * 3 + j * 5 + s) - .5) * 1.5; } }
  for (const [more, c] of [[2.5, [.98, .56, .08]], [1.75, [1, .88, .2]], [.8, [1, 1, .95]]] as const) for (const [x, y, u, v, w] of lines) { const half = Math.hypot(u - x, v - y) / 2 + w * more / 2; k.bit((x + u) / 2, (y + v) / 2, half, Math.atan2(v - y, u - x), c[0], c[1], c[2], 1, 2, clamp((w * more) / 2 / half, 0, .5)); }
}
/** The crystals: where each comes out of the ground, how high, and how it leans. */
const GROWN = Array.from({ length: 24 }, (_, i) => { const x = 46 + (i * 641 / 23) + (rnd(i + 70) - .5) * 22, front = i % 3 === 2 && (x < 120 || x > 545), y = front ? 850 : 700 + 60 * rnd(i + 71); return { x, y, front, high: (front ? 74 : 86) + 92 * rnd(i + 72) * (.7 + .5 * Math.abs(x - 367) / 337), lean: (x - 367) / 337 * .42 + (rnd(i + 73) - .5) * .3, at: BOLT + .1 + Math.abs(x - 400) / 337 * .42, tone: TONES[(i * 5) % 11] }; });
const gone = (g: typeof GROWN[number]) => 6.95 + Math.abs(g.x - 367) / 337 * .5;

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = ease(t, .4, 1.2) * (1 - ease(t, 8.2, 9.2));
  if (!front) {
    // The stars of the picture.
    [[590, 237, 9, 9], [610, 356, 15, 3], [690, 528, 13, 7], [531, 572, 12, 1], [622, 612, 21, 1], [664, 622, 12, 3], [568, 686, 14, 4], [157, 468, 14, 3], [203, 447, 10, 4], [189, 322, 8, 4]].forEach(([x, y, r, c], i) => k.bit(x, y + env * 3 * Math.sin(t * 1.7 + i), r * (1 + env * .16 * Math.sin(t * 2.6 + i * 2)) * (1 - .8 * bump(t, 1.2, 1.9, HEAL + .6, BOLT)), 0, ...(c === 1 ? GOLD : TONES[c]), 1, 0, 0));
  }
  for (const g of GROWN) { if (g.front !== front || t < g.at || t > gone(g) + .2) continue; const age = t - g.at, s = (1 - Math.exp(-age * 9) * Math.cos(age * 13)) * (1 - ease(t, gone(g), gone(g) + .18)), h = g.high * s; if (h > 2) k.bit(g.x + Math.sin(g.lean) * h * .8, g.y - Math.cos(g.lean) * h * .8, h, g.lean, ...g.tone, 1, 3, rnd(g.x)); }
  if (!front) return;
  if (t > HIT - .07 && t < HIT + .4) { const f = Math.floor((t - HIT) * 18); lightning(k, [520, 20], CROWN, 5 + f, 7 * (1 - ease(t, HIT + .18, HIT + .4)), ease(t, HIT - .07, HIT), 4); }
  // What breaks off it.
  const age = t - HIT;
  if (age > 0 && age < 1.7) for (let i = 0; i < 64; i++) { const late = i < 34 ? 0 : .15 + .7 * rnd(i + 40), old = age - late, life = .7 + .5 * rnd(i + 41), p = old / life; if (old < 0 || p > 1) continue; const burst = i < 34, x = burst ? CROWN[0] : 240 + 270 * rnd(i + 42), y = burst ? CROWN[1] + 10 : 270 + 330 * rnd(i + 43), a = -Math.PI * rnd(i + 44), v = burst ? 190 + 430 * rnd(i + 45) : 40; k.bit(x + Math.cos(a) * v * slow(old, 1.4), y + Math.sin(a) * v * slow(old, 1.4) + 560 * old * old, (4 + 9 * rnd(i + 46)) * (1 - ease(p, .6, 1)), old * (3 + 5 * rnd(i + 47)) + i, ...(burst ? TONES[i % 11] : GREY), 1, 1, rnd(i + 48)); }
  // The heart, and then the light of what heals.
  BEATS.forEach((at, h) => { const old = t - at; if (old > 0 && old < .8) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + h * .4, d = 44 + 170 * slow(old, 4); k.bit(CHEEK[0] + Math.cos(a) * d, CHEEK[1] + 14 + Math.sin(a) * d, (5 + 3 * h) * (1 - old / .8) * ease(old, 0, .2), 0, 1, .5, .2, 1, 0, 0); } });
  if (t > HEAL && t < 5.9) for (let i = 0; i < 46; i++) { const born = HEAL + .1 + rnd(i + 50) * .9, old = t - born, p = old / .8; if (old < 0 || p > 1) continue; const a = rnd(i + 51) * 6.283, d = 60 + 330 * ease(born, HEAL, HEAL + 1) * (.6 + .4 * rnd(i + 52)); k.bit(CHEEK[0] + 20 + Math.cos(a) * d * .8, CHEEK[1] + Math.sin(a) * d * .8 - 46 * old, (4 + 8 * rnd(i + 53)) * Math.sin(p * Math.PI), 0, ...GOLD, 1, 0, 0); }
  // Topaz Bolt.
  if (t > BOLT - .05 && t < BOLT + .62) { const f = Math.floor((t - BOLT) * 20), thin = 1 - ease(t, BOLT + .3, BOLT + .62), grown = ease(t, BOLT - .05, BOLT + .05); lightning(k, [425, 238], [455, 18], 40 + f, 9 * thin, grown, 5); lightning(k, [72, 128], [150, 18], 80 + f, 5 * thin, grown, 2); if (f % 2 === 0) lightning(k, [425, 238], [650, 120], 60 + f, 4 * thin, grown, 2); }
  // And when the crystals go: glitter.
  for (const [n, g] of GROWN.entries()) for (let i = 0; i < 9; i++) { const old = t - gone(g) - .05, life = .7 + .8 * rnd(n * 9 + i), p = old / life; if (old < 0 || p > 1) continue; const f = .3 + 1.5 * rnd(n * 5 + i), x = g.x + Math.sin(g.lean) * g.high * f, y = g.y - Math.cos(g.lean) * g.high * f; k.bit(x + (rnd(n + i * 3) - .5) * 90 * slow(old, 2), y - 60 * slow(old, 2) + 40 * old * old, (3 + 6 * rnd(n * 2 + i)) * (1 - ease(p, .3, 1)), i % 3 ? 0 : old * 4 + i, ...g.tone, 1, i % 3 ? 0 : 1, .2); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), all = STONES.map((_, i) => stone(i, t)), G = all.flatMap((s) => s.slice(0, 4)), K = all.flatMap((s) => s.slice(4)), s = storm(t), up = t - BOLT;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sky: [s, up > 0 ? 760 * (1 - Math.exp(-up * 2.3)) : -90, 0, s * (1 - ease(t, BOLT, BOLT + 1))], ring: up > 0 ? [400, 740, 30 + 760 * (1 - Math.exp(-up * 2)), .9 * Math.exp(-up * 2.2)] : [0, 0, 0, 0], flash: .5 * after(t, HIT - .03, 9) + .3 * after(t, BOLT - .02, 7) });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": G, "K[0]": K }, 11);
  scatter(k, t, false); if (whole <= 0) k.bits(bits); gem(0);
  const heal = BEATS.reduce((r, at, i) => r + ease(t, at, at + .3) * (i ? 26 : 34), 0) + 820 * ease(t, HEAL - .1, HEAL + 1.05) ** 1.7, beat = BEATS.reduce((n, at) => n + Math.exp(-Math.max(0, t - at) * 5) * ease(t, at, at + .14), 0), charged = bump(t, HEAL + .8, BOLT, BOLT + .15, BOLT + 1.1);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [300, 800], face: 1, pose: [300, 800, 1, 0], squash: [1 + .006 * beat - .01 * charged, 1 + .008 * beat + .012 * charged], T: t, env, open: 0, alpha, hurt: [t > HIT && t < HEAL + 1.2 ? 30 + 900 * (1 - Math.exp(-(t - HIT) * 4.6)) : 0, heal, ease(t, HIT + .1, HIT + 1), 1 - Math.max(beat * .6, ease(t, HEAL - .2, HEAL + .1))], ember: ease(t, 2.6, 3.3) * (.6 + .4 * clamp(beat)) + .3 * ease(t, HEAL - .1, HEAL + .1), charge: charged * .8 + .5 * after(t, HIT - .02, 9) - s * (1 - ease(t, HEAL + .3, HEAL + 1)) * .75, ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t, true); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.7, 5, { deep: true, kind: "lowpass", tone: [[0, 180], [.25, 420], [.4, 130], [.8, 110], [1, 260]], loud: [[.22, .5], [.4, .22], [.75, .12]] });
  for (const [at, how] of [[HIT, 1], [BOLT, 1.15]] as const) { wind(at - .02, .22, { kind: "highpass", tone: [[0, 5200], [1, 1500]], loud: [[.05, .7 * how], [.4, .24]] }); thud(at, 170, 34, .9, how); wind(at + .05, 1.5, { deep: true, kind: "lowpass", tone: [[0, 700], [1, 90]], loud: [[.06, .8 * how], [.4, .3]] }); }
  for (let i = 0; i < 12; i++) wind(HIT + .06 + rnd(i) * .9, .16, { tone: [[0, 2400 + 2600 * rnd(i + 1)], [1, 1900]], loud: [[.05, .13]], q: 18, pan: [rnd(i + 2) - .5, rnd(i + 3) - .5] });
  for (const at of BEATS) { thud(at, 78, 46, .2, .8); thud(at + .17, 66, 40, .2, .5); }
  STONES.forEach((_, i) => wind(rises(i), .5, { tone: [[0, 900 + 130 * i], [1, 1200 + 150 * i]], loud: [[.1, .09]], q: 26, pan: [rnd(i) - .5, rnd(i) - .5] }));
  wind(HEAL, 1.12, { kind: "lowpass", tone: [[0, 260], [1, 2600]], loud: [[.92, .4]] });
  for (let i = 0; i < 10; i++) wind(6.95 + rnd(i + 5) * .7, .3, { tone: [[0, 3000 + 2400 * rnd(i)], [1, 2600]], loud: [[.05, .07]], q: 24, pan: [rnd(i + 6) - .5, rnd(i + 7) - .5] });
  say(25, HIT + .1, .4, .8); say(25, BOLT - .06, 1, 1);
}
export const pikachuEx: Movie = roomier({ end: END, card: CARD, art: ART, top: 32, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5 }, voices: [25], net: [64, 84], programs: { land: LAND, stones: stonesOf(11, [4, 3], [112, 136]), figure: FIGURE, bits: BITS }, paint, score }, 0.5);
