// Sylveon ex, Prismatic Evolutions 156, and its Magical Charm. The room it sits in comes alive: the butterflies leave the wall, the two ribbons of the card run round it, and with every hop light goes through its crystal and out over the diamonds of the wallpaper. The ribbons tie themselves into the great bow of the card behind it, and with its cry the bow flies open, ribbons to all sides. All that flies here is painted on the card itself.
import { bump, ease, mix, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 10.4, DANCE = 1.7, BEATS = [2.45, 3.1, 3.75, 4.4], BOW = 4.95, OPEN = 6.3;
/** How far it dances. */
const lift = (t: number) => bump(t, 1.7, 2.4, 6.8, 8.1);
/** One hop after the other, each higher; and how it draws itself together before and after. */
const hop = (t: number) => BEATS.reduce((h, at, i) => { const p = (t - at) / .46; return h + (p > 0 && p < 1 ? (30 + 9 * i) * 4 * p * (1 - p) : 0); }, 0), crouch = (t: number) => BEATS.reduce((h, at) => h + bump(t, at - .15, at - .03, at, at + .09) + .8 * bump(t, at + .42, at + .48, at + .5, at + .62), 0) + 1.5 * bump(t, OPEN - .55, OPEN - .12, OPEN - .05, OPEN + .06);
/** Which way it leans: another one with every hop. */
const lean = (t: number) => BEATS.reduce((l, at, i) => l + (i % 2 ? -1 : 1) * bump(t, at, at + .25, at + .5, at + .75), 0);
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 390, 390, 190], [1.75, 380, 425, 260], [2.5, 367, 440, 302], [4.9, 367, 440, 302], [6.2, 367, 440, 285], [6.9, 367, 445, 302], [8.2, 367, 450, 302]]
  : [[1.15, 390, 385, 310], [1.75, 380, 395, 450], [2.5, 367, 408, 652], [4.9, 367, 405, 655], [6.2, 367, 402, 600], [6.9, 367, 385, 655], [8.2, 367, 378, 655]], .3);
const quake = (t: number) => .35 * (t > OPEN ? Math.exp(-(t - OPEN) * 3) * ease(t, OPEN, OPEN + .06) : 0);
/** The waves of light: when each begins. */
const WAVES = [...BEATS, OPEN], after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);

const LAND = landOf(CARD, 30, `uniform vec4 wave1, wave2, soft_; uniform float glow_;
/* The diamonds of its wallpaper: where one is, and which. */
vec4 lozenge(vec2 p){ vec2 v=p-vec2(535.,451.), g=vec2(v.x*1.365+v.y,v.x*1.365-v.y)/116., i=floor(g), f=fract(g)-.5; vec2 c=i+.5; return vec4(535.+(c.x+c.y)*58./1.365,451.+(c.x-c.y)*58.,h1(i+3.),max(abs(f.x),abs(f.y))); }`, `
  float side=smoothstep(150.,60.,p.x)+smoothstep(540.,640.,p.x); vec2 q=p+env*vec2(5.*side*sin(p.y*.013-T*1.6),1.5*sin(p.x*.02+T*1.3))*(1.+soft_.x*1.8);
  vec3 c=land(q);
  /* Light runs over the wall from diamond to diamond; each takes it whole, in pink or in blue. */
  vec4 z=lozenge(p); float r=length((z.xy-vec2(395.,420.))*vec2(1.,1.1)), wall=smoothstep(.42,.24,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))), lit=0.;
  for(int i=0;i<4;i++){ float w=i==3?wave2.x:wave1[i]; lit+=step(1.,w)*exp(-pow((r-w)/(r<w?85.:38.),2.))*smoothstep(760.,420.,w); }
  vec3 hue=z.z<.34?vec3(1.,.62,.76):z.z<.67?vec3(.55,.86,.95):vec3(1.,.93,.86); float in_=smoothstep(.5,.47,z.w); c=mix(c,hue,min(1.,lit)*wall*in_*.8); c+=min(1.,lit)*wall*(vec3(.1)+.5*smoothstep(.455,.49,z.w)*vec3(1.));
  /* And everything else in the room brightens as it goes by. */
  c+=c*min(1.,lit)*(1.-wall)*.32;
  float far=length(p-vec2(385.,415.)); c+=soft_.y*vec3(1.,.86,.92)*smoothstep(420.,40.,far)*.5;
  return c;`, "vec3(.95,.72,.8)");
const BODY = limbs([
  { way: [[405, 735, 70], [405, 640, 80], [410, 540, 62], [410, 480, 44]] },
  { way: [[408, 468, 34], [392, 400, 72], [375, 330, 84], [385, 260, 80]], on: [0, 3], front: 2 },
  { way: [[438, 338, 14], [480, 332, 22], [540, 352, 24], [566, 390, 24], [560, 412, 20]], on: [1, 2], front: 1.7 },
  { way: [[320, 400, 24], [280, 455, 26], [225, 465, 26], [196, 410, 28], [210, 340, 34], [260, 310, 34]], on: [1, 1], front: 1.7 },
  { way: [[360, 472, 14], [300, 505, 20], [255, 560, 22], [262, 610, 22]], on: [0, 3], front: 1.5 }, { way: [[455, 465, 14], [494, 490, 18], [490, 540, 16], [472, 585, 11]], on: [0, 3], front: 1.2 },
  { way: [[290, 655, 30], [225, 615, 32], [205, 550, 26], [222, 515, 14]], on: [0, 1], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = lives(t, END), sway = (d: number, v = 1.5) => Math.sin(t * v - d), dance = lift(t), side = lean(t), low = crouch(t), up = hop(t) / 40, wait = bump(t, 1.15, 1.55, 1.8, 2.3), pull = bump(t, OPEN - .6, OPEN - .1, OPEN - .04, OPEN + .05), out = bump(t, OPEN - .04, OPEN + .18, 7, 8.3), ring = t > OPEN ? Math.sin((t - OPEN) * 7) * Math.exp(-(t - OPEN) * 1.5) : 0;
  return (l, j, s) => {
    const wave = env * (.05 + .1 * s) * sway(s * 3 + l, 1.9) + dance * (.08 + .16 * s) * Math.sin(t * 9.66 * .5 - s * 2.4 - l);
    if (l === 0) return env * .01 * sway(s) + .025 * side - .02 * low * (j ? -1 : 1);
    if (l === 1) return j ? 0 : env * .05 * sway(1.1, 1.3) + .15 * side + .09 * wait + .1 * low - .07 * up - .12 * out + .12 * pull + .05 * ring;
    if (l === 2) return wave - .1 * wait - (.2 * up + .3 * out) * (1 - s * .6) + .2 * (low * .5 + pull) * (1 - s) + .16 * ring;
    if (l === 3) return wave * .5 + .05 * up - .07 * low - .06 * ring + .05 * out;
    if (l === 4) return wave + (.2 * up + .28 * out) * (1 - s * .5) - .16 * (low * .5 + pull) - .14 * ring;
    if (l === 5) return -wave * .4 - .06 * up - .07 * out + .06 * ring;
    return wave + .14 * dance * Math.sin(t * 13 - s) - .1 * out + .1 * ring;
  };
};
/** `glow.x` is where the light in its crystal is just now, `glow.y` how strong, `glow.z` how much all of it shines. */
const FIGURE = figureOf([157, 220, 423, 532], `uniform vec4 glow; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.3,.5,.2)), at=own.y+.45*own.x-glow.x, on=exp(-pow(at/(at>0.?26.:60.),2.))*glow.y, bit=fract(sin(dot(floor(own/17.+vec2(own.y,own.x)/46.),vec2(12.9,78.2)))*4375.5);
  vec3 tint=bit<.33?vec3(1.,.55,.75):bit<.66?vec3(.45,.85,1.):vec3(1.,.95,.7); float line=smoothstep(.3,.62,l); c.rgb=mix(c.rgb,mix(tint,vec3(1.),.35+.4*l),on*line*.72); c.rgb+=c.rgb*glow.z*(.16+.22*step(.55,fract(bit*5.+T*1.6)))*line;${WRITTEN}`);
/** The two ribbons of the card, as they are painted (ribbon.webp): the pink satin one above, the dotted one below. `way` 1 goes round, 0 from here to there. */
const BAND: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 P0, P1, run; uniform float T, way; out float deep, face, fold; out vec2 u, w, end;
vec2 at(float s){ if(way>.5){ float g=P1.z+s*P1.y*6.2832; return vec2(P0.x+cos(g)*P0.z*(.84+.34*sin(s*3.1416)),P0.y-P1.x*s+sin(g)*P0.w+8.*sin(s*15.-T*3.2+P1.z)*sin(s*3.1416)); } float z=1.-s; vec2 p=z*z*z*P0.xy+3.*z*z*s*P0.zw+3.*z*s*s*P1.xy+s*s*s*P1.zw; vec2 d=normalize(P1.zw-P0.xy); return p+vec2(-d.y,d.x)*run.w*sin(s*9.-T*6.+P0.z*.01)*s*s*2.; }
void main(){ float s=mix(run.x,run.y,a.x); vec2 p=at(s), d=normalize(at(s+.004)-at(s-.004)); float g=P1.z+s*P1.y*6.2832, tw=way>.5?sin(g):sin(s*6.+T*2.2+P1.z*.02); face=tw; deep=way>.5?tw:0.; float wide=run.z*(way>.5?.66+.34*sin(s*9.+T*2.):.36+.64*abs(tw)); if(way>.5) d=normalize(mix(d,vec2(sign(d.x+.0001),0.),.75)); p+=vec2(-d.y,d.x)*(a.y-.5)*wide; u=vec2(s*(way>.5?P1.y*4.6*P0.z:length(P1.zw-P0.xy)*1.1),a.y*2.-1.); fold=sin(s*15.-T*3.2+P1.z+1.1); { float all=way>.5?P1.y*5.2*P0.z:length(P1.zw-P0.xy)*1.1; end=vec2(s-run.x,run.y-s)*all/run.z; } w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, end; in float face, deep, fold; out vec4 o; uniform sampler2D F; uniform vec4 run; uniform float alpha, front, kind;
void main(){ if(w.x<30.||w.x>704.||w.y>872.||w.y<30.||deep*front<0.) discard; float h=abs(u.y), e=fwidth(h)*1.2, nick=min(end.x,end.y)-.62*(1.-h); if(nick<0.) discard; float k=step(0.,face)>.5?kind:1.-kind; float x=abs(fract(u.x/(run.z*9.))*2.-1.);
  vec3 c=textureGrad(F,vec2(.02+.94*x,(k+.5+u.y*.36)*.5),vec2(dFdx(u.x),0.)/run.z*.2,vec2(0.)).rgb; c*=step(0.,face)>.5?1.:.9; /* Satin: it takes the light where it bends towards us, and is deep in its folds, in the few flat tones of the card. */
  float g=fold+.35*u.y; c=mix(c,k<.5?vec3(.86,.12,.42):vec3(.5,.74,.84),(.55*smoothstep(-.3,-.42,g)+.3*smoothstep(-.7,-.8,g))*(k<.5?1.:.75)); c=mix(c,k<.5?vec3(1.,.62,.72):vec3(1.,.99,.97),.7*smoothstep(.45,.56,g)); c=mix(c,vec3(1.,.95,.96),.85*smoothstep(.93,.96,g)*step(h,.55));
  c=mix(c,k<.5?vec3(.78,.05,.33):vec3(.05,.5,.74),max(smoothstep(.82-e,.82,h),smoothstep(.17,.13,nick))); o=vec4(c,smoothstep(1.,1.-e,h)*alpha); }`];
/** Where each stone was printed, and its colour. */
const STONES = [[216, 280, .67, .87, .93], [178, 332, .28, .64, .85], [280, 242, .94, .76, .86], [358, 212, 1, .94, .64], [426, 208, .58, .7, .86], [484, 218, .7, .68, .71], [514, 238, .97, .75, .66], [498, 265, .96, .71, .8], [473, 280, .84, .8, .71], [162, 358, .94, .53, .59]];
/** Where the butterflies sit on the wall, and how large. */
const WALL = [[258, 500, .74], [577, 459, .7], [115, 421, .54], [486, 380, .58]];
const PIECES = 84, PIECE = stonesOf(PIECES, [4, 3], [64, 64], 12), STONE = stonesOf(10, [4, 3], [76, 90]);
/** The great silk bow (bow.webp), as a thing of cloth: the knot, two loops, and the four ends that hang from it. */
const SILK = limbs([
  { way: [[308, 118, 40], [308, 168, 40]] },
  { way: [[280, 141, 40], [170, 135, 90], [70, 135, 110]], on: [0, 0] }, { way: [[338, 141, 40], [440, 130, 90], [550, 130, 110]], on: [0, 0] },
  { way: [[264, 198, 26], [90, 325, 34], [151, 419, 30], [198, 523, 34], [118, 640, 40]], on: [0, 1] }, { way: [[358, 198, 26], [532, 325, 34], [462, 419, 30], [424, 523, 34], [509, 640, 40]], on: [0, 1] },
  { way: [[262, 215, 24], [240, 344, 30], [113, 419, 28], [38, 504, 34], [66, 565, 30]], on: [0, 1] }, { way: [[352, 215, 24], [405, 344, 30], [528, 410, 28], [589, 504, 34], [565, 560, 30]], on: [0, 1] },
]);
const KNOT = figureOf([0, 0, 628, 671], `uniform float lit; ${SILK.glsl}`, "p=limb(b);", "c.rgb=mix(c.rgb,min(vec3(1.),c.rgb*1.25+.28),lit);");
const flutters = (t: number, pull: number, go: number): Bend => (l, j, s) => {
  const side = l % 2 ? -1 : 1; if (l === 0) return 0;
  if (l < 3) return side * (.05 * Math.sin(t * 3.1 + l + j) + .1 * pull - .3 * go * (1 - s)) * (j ? 1 : .7);
  return side * (.035 + .07 * s) * Math.sin(t * 2.7 - s * 3.4 + l * .6) - side * (.5 * go * (1 - s * .5) - .12 * pull);
};
const BITS = fly(".5,.12,.32", "star", "snow");
const middle = (high: boolean) => (high ? [385, 430, .56] : [385, 410, 1]);
/** Its stones: round it in a wide ring that jumps with every hop, and out and home again. */
function stone(i: number, t: number, high: boolean): number[] {
  const [x, y] = STONES[i], env = lives(t, END), late = i * .04, on = ease(t, DANCE + late, 2.7 + late) * (1 - ease(t, 7 + late, 8.4 + late * .5)), age = Math.max(0, t - OPEN), a = i * Math.PI / 5 + 1.9 * Math.max(0, t - DANCE) - 1.2 * slow(age, 1), sin = Math.sin(a), [mx, my, z] = middle(high), beat = BEATS.reduce((b, at) => b + after(t, at + i * .015, 5), 0), far = 1 + .14 * beat + .5 * (1 - Math.exp(-age * 4)) * (1 - ease(age, .7, 1.7));
  return [mix(x, mx + Math.cos(a) * 262 * z * far, on) + env * (1 - on) * 3 * Math.sin(t * 1.2 + i), mix(y, my + 70 + sin * (high ? 60 : 78) + 80 * Math.max(0, sin) - 95 * Math.max(0, -sin) - 26 * beat, on) + env * (1 - on) * 6 * Math.sin(t * 1.6 + i * 1.3) - (age > 0 ? 260 : 80) * on * (1 - on), mix(1, (high ? .62 : .86) * (1 + .16 * sin) * ([1, 1, .86, .86, .92, .92, 1.25, 1.35, 1.35, 1.25][i]), on) * (1 + .16 * beat), env * .08 * Math.sin(t * 1.4 + i) + on * .16 * Math.sin(t * 2.4 + i), 1, 1, .6 * Math.min(1, beat) * on + .7 * after(t, OPEN, 3), on > .3 && sin > 0 && age < .6 ? 1 : 0];
}
/** Butterflies, flowers and diamonds of the card. The first four butterflies sit on the wall at the beginning, and at the end. */
function piece(i: number, t: number, high: boolean): number[] {
  const kind = i % 12, [mx, my, z] = middle(high), flies = kind < 4, home = i < 4 ? WALL[i] : undefined, begin = DANCE + (home ? .1 * i : .25 + 1.6 * rnd(i + 5)), dance = ease(t, begin, begin + .8), age = t - OPEN, none = [0, 0, 0, 0, 1, 1, 0, 1];
  if (!home && (t < begin || age > 2.6)) return none;
  const beat = BEATS.reduce((b, at) => b + after(t, at + .1 * rnd(i), 4), 0), a = i * 2.39996 + (1.3 + .5 * rnd(i + 6)) * (t - DANCE), sin = Math.sin(a), rise = (rnd(i + 7) + .13 * (t - DANCE)) % 1, far = (190 + 120 * rnd(i + 8)) * z * (1 + .2 * beat);
  let x = mx + Math.cos(a) * far, y = my + (flies ? 170 - 330 * rise : 215 - 190 * rise ** 1.4) + sin * 40 - 22 * beat, size = (flies ? .5 + .28 * rnd(i + 9) : kind < 8 ? .38 + .32 * rnd(i + 9) : .4 + .3 * rnd(i + 9)) * (1 + .16 * sin) * (high ? .8 : 1) * dance * (home ? 1 : Math.min(1, 7 * rise, 7 * (1 - rise))), turn = flies ? .3 * Math.cos(a) + .12 * Math.sin(t * 5 + i) : kind < 8 ? t * (rnd(i) - .5) * 4 + i : .25 * Math.sin(t * 2 + i), front = sin > 0 ? 1 : 0;
  if (age > 0) { // The bow lets them all go.
    const g = i * 2.39996, life = 1.5 + 1.1 * rnd(i + 20), d = 60 + (330 + 700 * rnd(i + 21)) * slow(age, 1.8), p = ease(age, 0, .16); x = mix(x, mx + Math.cos(g) * d * (high ? .6 : 1) + (flies ? 26 * Math.sin(age * 4 + i) : 0), p); y = mix(y, my + Math.sin(g) * d * .8 + (flies ? -60 * age : 85 * age * age), p); size = mix(size, (flies ? .55 + .5 * rnd(i + 22) : .4 + .5 * rnd(i + 22)) * (high ? .8 : 1), p) * (home ? 1 : 1 - ease(age / life, .65, 1)); turn += age * (flies ? .4 : 2) * (rnd(i) - .5); front = 1; }
  if (home) { const back = ease(t, 7 + .1 * i, 8.4 + .06 * i), on = dance * (1 - back); x = mix(home[0], Math.min(690, Math.max(44, x)), on); y = mix(home[1], y, on) - 60 * on * (1 - on); size = mix(home[2], Math.max(size, .5), on); turn *= on; }
  const clear = front ? ease(Math.hypot((x - 398) / 80, (y - 385) / 72), .95, 1.4) : 1, flap = flies ? .3 + .7 * Math.abs(Math.cos(t * (8 + 4 * rnd(i)) + i)) : 1, moving = home ? ease(t, begin - .25, begin) * (1 - ease(t, 8.3, 8.5)) : 1;
  return [x, y, size * (home ? Math.max(clear, .999 * (1 - dance)) : clear), turn, mix(1, flap, moving), 1, .5 * after(t, OPEN, 4), front];
}
/** The ribbons that run up round it, two turns after two turns: how far out, where they begin, how wide, and which of the two. */
const COILS: [number, number, number, number, number][] = [[2.0, 215, .4, 44, 0], [2.65, 188, 2.7, 38, 1], [3.3, 232, 4.4, 46, 0], [3.7, 200, 1.2, 40, 1]];

function scatter(k: Kit, t: number) {
  k.clear(); const [mx, my, z] = middle(k.res[0] < k.res[1]);
  WAVES.forEach((at, n) => { const s = t - at, big = n === 4; if (s < 0 || s > 1.3) return; for (let i = 0; i < (big ? 90 : 26); i++) { const id = i + n * 100, life = .5 + (big ? .8 : .45) * rnd(id), p = s / life; if (p > 1) continue; const a = rnd(id + 1) * 6.283, d = (90 + (130 + (big ? 620 : 260) * rnd(id + 2)) * slow(s, 2.4)) * z ** .5; k.bit(mx + Math.cos(a) * d, my + 20 + Math.sin(a) * d * .85, (5 + 10 * rnd(id + 3)) * Math.sin(Math.min(1, p * 1.05) * Math.PI) ** .7, 0, 1, .96, .97, 1, i % 3 ? 0 : 1, i % 3 ? .2 : .5); } });
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, high = res[0] < res[1], { land, stones, pieces, knot, figure, band, bits } = k.programs, [mx, my, z] = middle(high), { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), alpha = 1 - whole, age = Math.max(0, t - OPEN), up = lift(t);
  const wave = (i: number) => (t > WAVES[i] ? 30 + 900 * slow(t - WAVES[i], i === 4 ? .7 : .55) : 0), flash = BEATS.reduce((n, at) => n + after(t, at, 3.2), 0) + 1.4 * after(t, OPEN, 1.6);
  gl.disable(gl.BLEND); k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, soft_: [bump(t, 1.6, 2.4, 7, 8.6), .5 * after(t, OPEN, 3.2), 0, 0], wave1: [wave(0), wave(1), wave(2), 0], wave2: [t > OPEN ? wave(4) : wave(3), 0, 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const sheet = (it: typeof stones, unit: number, all: number[][], front: number) => k.many(it, { F: unit, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, all.length);
  const gems = STONES.map((_, i) => stone(i, t, high)), all = Array.from({ length: PIECES }, (_, i) => piece(i, t, high)), strip = (how: Record<string, number | number[]>) => k.net(band, { F: 8, cam, res, T: t, alpha, front: 0, way: 0, ...how });
  const coil = (front: number) => COILS.forEach(([at, far, from, wide, kind]) => { const come = ease(t, at, at + 1.05), gone = ease(t, at + .75, at + 1.7); if (come <= 0 || gone >= 1) return; strip({ way: 1, front, kind, P0: [mx + 8, high ? 690 : 668, far * (high ? .62 : 1), 46 * (high ? .8 : 1)], P1: [high ? 210 : 205, 1.7, from + 2.6 * (t - at), 0], run: [gone, Math.max(gone + .01, come), wide * (high ? .72 : 1), 0] }); });
  // The bow ties itself behind its head, with a spring, and flies open.
  const tie = t - BOW, tied = tie <= 0 ? 0 : 1 - Math.exp(-tie * 6.5) * Math.cos(tie * 10), pull = bump(t, OPEN - .5, OPEN - .08, OPEN - .04, OPEN + .06), bow = () => {
    if (tie <= 0 || age > .75) return; const S = (high ? .52 : .95) * tied * (1 - .07 * pull) * (1 + .9 * ease(age, 0, .6)), fade = 1 - ease(age, .16, .55);
    k.net(knot, { H: 7, cam, res, mid: [308, 141], face: 1, pose: [mx, my - (high ? 88 : 96), S, .025 * Math.sin(t * 2.4)], squash: [1 + .07 * pull, 1 - .05 * pull], T: t, env: 1, open: 0, alpha: alpha * fade * ease(tie, 0, .1), lit: .4 * after(t, BOW + .12, 5) + .6 * after(t, OPEN, 5), ...SILK.pose(flutters(t, pull, ease(age, 0, .5))) }); };
  const burst = () => { if (age <= 0 || age > 1.7) return; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .26 * (rnd(i + 70) - .5) + .12, late = .05 * rnd(i + 71), go = ease(age, late, late + .5), gone = ease(age, .5 + late, 1.35 + late), R = 640 * (high ? .8 : 1), c = Math.cos(a), s = Math.sin(a), b = i % 2 ? 90 : -90; if (go > 0 && gone < 1) strip({ kind: i % 2, P0: [mx, my - 20, mx + c * R * .3 - s * b, my + s * R * .3 + c * b], P1: [mx + c * R * .65 + s * b, my + s * R * .6 - c * b, mx + c * R, my + s * R * .95 + 60], run: [gone, Math.max(gone + .01, go), (high ? 34 : 50) + 14 * rnd(i + 72), 24] }); } };
  sheet(pieces, 6, all, 0); sheet(stones, 5, gems, 0); bow(); burst(); coil(-1);
  const low = crouch(t), jump = hop(t) + 46 * bump(t, OPEN - .03, OPEN + .2, OPEN + .3, OPEN + .85), size = 1 - (high ? .14 : .2) * up + .06 * bump(t, OPEN, OPEN + .2, 7, 8.2);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [405, 735], face: 1, pose: [405 + 13 * lean(t) - 8 * up, 735 - (high ? 34 : 62) * up - jump * (high ? .8 : 1), size, .05 * lean(t)], squash: [1 + .06 * low - .0007 * jump, 1 - .075 * low + .001 * jump], T: t, env, open: 0, ink, alpha, glow: [t > OPEN ? 1050 - 1150 * ease(t, OPEN, OPEN + .8) : BEATS.reduce((y, at) => (t > at - .05 ? 1050 - 1000 * ease(t, at - .05, at + .55) : y), 2000), 1, flash], ...BODY.pose(moves(t)) });
  coil(1); sheet(stones, 5, gems, 1); sheet(pieces, 6, all, 1); scatter(k, t); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  const ring = (at: number, f: number, how: number) => wind(at, .8, { tone: [[0, f], [1, f * .995]], loud: [[.04, how], [.4, how * .25]], q: 38 });
  wind(.2, 9.8, { kind: "lowpass", tone: [[0, 500], [.3, 700], [.5, 520], [.6, 950], [1, 420]], loud: [[.1, .07], [.5, .09], [.62, .18], [.95, .03]] });
  for (let i = 0; i < 7; i++) wind(DANCE + .1 + i * .09, .1, { kind: "highpass", tone: [[0, 1800], [1, 1200]], loud: [[.3, .1]], pan: [i % 2 ? .6 : -.6, 0] });
  COILS.forEach(([at], i) => wind(at, 1.2, { tone: [[0, 520], [.6, 1700 + 160 * i], [1, 800]], loud: [[.5, .3], [.85, .08]], q: 1.4, pan: i % 2 ? [.7, -.7] : [-.7, .7] }));
  BEATS.forEach((at, i) => { thud(at, 150 + 20 * i, 90, .16, .5); [0, 4, 7, 12].forEach((n, m) => ring(at + .04 + m * .06, 620 * 2 ** ((n + [0, 2, 5, 7][i]) / 12), .24)); });
  wind(BOW, .5, { tone: [[0, 700], [1, 2400]], loud: [[.8, .4]], q: 1.8 }); thud(BOW + .2, 260, 150, .18, .45); wind(OPEN - .55, .55, { tone: [[0, 500], [1, 2800]], loud: [[.92, .4]], q: 1.6 });
  thud(OPEN, 200, 58, .9, .95); wind(OPEN, 2.1, { kind: "highpass", tone: [[0, 1200], [.4, 3000], [1, 2200]], loud: [[.04, .5], [.4, .2], [.9, .03]] }); for (let i = 0; i < 10; i++) ring(OPEN + .06 + i * .09, 930 * 2 ** ([0, 4, 7, 12, 16, 12, 19, 16, 24, 19][i] / 12), .22); say(700, OPEN - .02, .95, 1);
}
export const sylveonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, fore: 5, own: 6, bow: 7, ribbon: 8 }, voices: [700], net: [100, 126], programs: { home: REST, land: LAND, stones: STONE, pieces: PIECE, knot: KNOT, figure: FIGURE, band: BAND, bits: BITS }, paint, score };
