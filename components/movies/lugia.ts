// Lugia V, Silver Tempest 186. It goes up into the storm. Below, somebody in a small boat sees its shadow in the clouds, and then the sea stands up before them. It dives through the wave, and the storm opens.
import { bump, clamp, ease, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, TOP = -300, END = 10.5, HOME = [367, 299], FLASH = [2.75, 3.75], BREAK = 5.72;
const him = path(soften([[0, ...HOME, 1, 0], [1.2, ...HOME, 1, 0], [1.42, 366, 322, 1, 2], [1.75, 380, 190, 1.02, 0], [2.15, 420, -180, 1.05, -8], [2.4, 440, -520, 1.05, -10], [2.5, 880, -520, .42, 4], [2.6, 880, 440, .42, 4], [2.72, 850, 446, .42, 4], [3.4, 520, 462, .42, 1], [4, 150, 440, .43, -3], [4.4, -180, 410, .44, -6], [4.55, -180, -480, .5, 14], [4.75, 540, -480, .5, 14], [5.2, 545, -260, .56, 18], [5.47, 455, 95, .75, 15], [BREAK, 400, 250, .92, 8], [6, 368, 322, 1.04, 1], [6.3, 366, 306, 1.02, -1], [6.7, ...HOME, 1, 0], [END, ...HOME, 1, 0]], .1));
const after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .1) : 0);
const flash = (t: number) => FLASH.reduce((n, at) => n + bump(t, at, at + .14, at + .16, at + .75), 0);

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 250, 440, 340], [1.5, 260, 430, 340], [1.95, 330, 330, 345], [2.45, 420, 375, 345], [3.1, 508, 555, 340], [3.5, 505, 560, 335], [4.2, 500, 470, 335], [4.9, 460, 440, 340], [5.45, 420, 350, 345], [6.05, 330, 340, 345], [6.6, 290, 350, 345], [7.6, 340, 360, 345]]
  : [[1.15, 235, 448, 440], [1.5, 245, 430, 450], [1.95, 335, 300, 600], [2.45, 410, 350, 590], [3.1, 468, 540, 505], [3.5, 466, 540, 490], [4.2, 450, 500, 560], [4.9, 420, 470, 620], [5.4, 400, 350, 650], [5.9, 372, 330, 655], [6.6, 366, 330, 650], [7.6, 366, 345, 655]], .3);
const quake = (t: number) => .12 * bump(t, 4, 4.8, 5.5, 5.7) + .6 * after(t, BREAK, 2.5);

/** How far its wings are down: far off, as a shadow, they beat slowly and wide. */
const beat = (t: number) => {
  const env = lives(t, END), far = bump(t, 2.3, 2.6, 4.5, 4.9);
  return -.7 * bump(t, 1.2, 1.42, 1.45, 1.75) + bump(t, 1.5, 1.8, 1.85, 2.35) + 1.1 * Math.sin(t * 4.2) * far + .7 * bump(t, 4.7, 5, 5.5, 5.9) - .75 * bump(t, 5.7, 6.05, 6.1, 6.6) + .55 * bump(t, 6.3, 6.7, 6.75, 7.4) + .22 * Math.sin(t * 2) * env * (1 - far);
};

const LAND = landOf(CARD, TOP, `uniform vec4 ring; uniform vec3 sun; uniform float dark, flash_, open_;`, `
  vec2 q=p; vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/46.,2.))*ring.w; q-=k/max(r,1.)*w*30.;
  /* The clouds turn over, the sea goes up and down. */
  float sea=smoothstep(690.,760.,p.y); vec2 z=p*.0055; q+=env*(1.-sea)*(vec2(fb(z+vec2(T*.17,0.)),fb(z+vec2(7.,T*.15)))-.5)*74.; q+=env*sea*vec2(sin(p.y*.05+T*2.),sin(p.x*.022+T*2.3+p.y*.03))*vec2(5.,9.);
  /* When it is through, they draw back from where it is. */
  float hole=exp(-r*r/90000.)*open_; q-=k/max(r,1.)*hole*40.;
  vec3 c=land(q); float lum=dot(c,vec3(.3,.5,.2)); c=mix(c,c*vec3(.36,.42,.54),dark*(1.-.25*hole));
  /* Light inside the clouds: only where they are thin. */
  float thin=smoothstep(.36,.72,fb(p*.009+vec2(T*.12,3.))); vec2 f=p-vec2(300.,80.); c+=flash_*(vec3(.55,.8,.82)*thin*exp(-dot(f,f)/190000.)*.75+lum*.22)*(1.-sea*.5);
  vec2 u=p-sun.xy; float far=length(u), rays=smoothstep(.44,.8,ns(u/max(far,1.)*3.6+vec2(T*.1,T*.07)+20.)*.6+ns(u/max(far,1.)*8.+vec2(3.,T*.13)+40.)*.4); c+=sun.z*vec3(.72,.95,.9)*(rays*(.07+lum*.34)*exp(-far/620.)+exp(-far*far/26000.)*.28);
  c+=w*(.05+lum*.6)*vec3(.7,1.,.98);
  return c;`, "vec3(.07,.1,.12)");
/** Its body, the wing to the left, the neck, the great wing over it, the tail beside that, the wing to the right, and the fins on its back. */
const BODY = limbs([
  { way: [[320, 300, 70], [410, 300, 110], [480, 330, 75]] }, { way: [[410, 430, 60], [415, 470, 40]] },
  { way: [[290, 300, 62], [225, 300, 58], [150, 270, 55], [85, 272, 62], [30, 285, 80]], on: [0, 0] },
  { way: [[275, 345, 34], [215, 350, 32], [180, 385, 30], [165, 430, 28], [172, 475, 28], [195, 505, 38], [235, 525, 38]], on: [0, 0], front: 2 },
  { way: [[575, 290, 78], [590, 205, 84], [598, 120, 90], [600, 30, 98]], on: [0, 2] }, { way: [[425, 215, 40], [455, 120, 46], [475, 30, 48]], on: [0, 1] },
  { way: [[500, 335, 60], [570, 360, 60], [640, 355, 75], [704, 350, 90]], on: [0, 2] },
  { way: [[325, 262, 30], [265, 230, 45], [205, 215, 36]], on: [0, 0] }, { way: [[362, 215, 24], [330, 180, 30], [295, 162, 24]], on: [0, 0] },
]);
/** `beat` is up (-1) or down (1). The tips are always a little later than what they hang on, and the neck swings against it. */
const moves = (t: number): Bend => {
  const env = lives(t, END), late = (s: number) => beat(t - s * .16);
  return (l, j, s) => {
    if (l < 2) return 0;
    if (l === 2) return -late(s) * .2 + env * .03 * Math.sin(t * 1.7 - s * 2);
    if (l === 6) return late(s) * .24 + env * .03 * Math.sin(t * 1.7 - s * 2 + .4);
    if (l === 3) return j > 4 ? 0 : env * ((.05 + .05 * s) * Math.sin(t * 1.75 - s * 2.6) - .09 * late(s + .6) + .1 * bump(t, 5.6, 6, 6.3, 7.2) * (j < 2 ? -1 : 1));
    if (l === 4) return env * (.05 * Math.sin(t * 1.5 - s * 1.8) + .07 * late(s + .4));
    if (l === 5) return env * (.06 * Math.sin(t * 1.9 - s * 2 + 1) - .07 * late(s + .5));
    return env * (.1 * Math.sin(t * 2.6 - s * 2 + l) - .1 * late(s + .8));
  };
};
const LUGIA = figureOf([30, 30, 674, 538], `${BODY.glsl} uniform float shadow, cloud, wet, lit;`, ` p=limb(b); float in_=length((b-vec2(400.,320.))/vec2(110.,120.)); p+=(b-vec2(400.,320.))*.014*sin(T*1.9)*env*smoothstep(1.,.3,in_);`, `
  vec2 away=vec2(min(own.x-30.,704.-own.x),own.y-30.); float edge=min(away.x,away.y)+(ns(own*.03+vec2(T*.5,0.))-.5)*70.; c.a*=mix(1.,smoothstep(15.,105.,edge),cloud);
  float lum=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,vec3(.05,.085,.115),shadow); c.a*=mix(1.,.78*smoothstep(.2,.62,fb(w*.011+vec2(T*.3,0.))+.2),shadow);
  c.rgb=mix(c.rgb,c.rgb*vec3(.55,.66,.78),wet); c.rgb+=lit*lum*vec3(.16,.26,.26);`);
/* The boat and who is in it. */
const BOAT = figureOf([30, 30, 674, 842], "uniform float roll, dim, rim;", `p=turn(p,vec2(430.,1050.),roll); p.y+=sin(T*2.1)*5.*env+roll*60.; p.y=max(p.y,30.);`, `float lum=dot(c.rgb,vec3(.33)); c.rgb*=1.-.42*dim; c.rgb+=rim*(vec3(.4,.6,.62)*smoothstep(.16,.5,lum)+vec3(.03,.05,.05));`);
/* The sea, standing up: a wave painted like the sea of the card. `rise`: how far. `through`: it has been broken, there. */
const WAVE: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D O; uniform vec2 res; uniform vec3 cam; uniform float T, rise, fall, lit; uniform vec4 through;
${NOISE}
vec4 sea(vec2 p){ return texture(O,(p-vec2(-13.,0.))/vec2(760.,949.)); }
void main(){
  vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y>872.) discard;
  vec2 k=p-through.xy; float r=length(k)+(ns(k*.03+T)-.5)*60.*step(1.,through.z), gone=smoothstep(through.z+12.,through.z-12.,r)*step(1.,through.z);
  /* It leans over more the higher it is, and heaves. */
  vec2 q=p; q.y-=735.-715.*rise+640.*fall; float low=clamp(q.y/900.,0.,1.); q.x+=(1.-low)*(34.-46.*rise)+7.*sin(q.y*.012+T*1.6)*(1.-low); q.y=(q.y-164.)/(.86+.14*rise)+164.+8.*sin(q.x*.011-T*1.5)+4.*sin(q.x*.027+T*2.1);
  /* The paint itself runs up its face and over: two layers that take turns, so that none of it ever jumps. */
  vec2 e=(q-vec2(560.,330.))/vec2(330.,300.); vec2 way=normalize(vec2(-e.y*.7+.25,-1.+.9*smoothstep(-.2,1.2,e.x)))*(26.+30.*smoothstep(900.,250.,q.y)); way+=(vec2(ns(q*.012),ns(q*.012+9.))-.5)*30.;
  float f1=fract(T*.8), f2=fract(T*.8+.5); vec4 c=mix(sea(q-way*(f1-.5)),sea(q-way*(f2-.5)),abs(f1*2.-1.));
  float l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb*=.8+.16*rise; c.rgb+=lit*l*vec3(.2,.36,.36);
  float edge=exp(-pow((r-through.z)/26.,2.))*step(1.,through.z); c.rgb=mix(c.rgb,vec3(.86,.95,.95),edge*.8*smoothstep(.3,.6,ns(k*.06+T)+l*.3)); c.rgb+=(h1(floor(p*2.6))-.5)*.03;
  float a=c.a*(1.-gone)*smoothstep(0.,.04,rise)*(1.-smoothstep(.75,1.,fall)); o=vec4(c.rgb*a,a);
}`];
/** Where its top is. */
const TOPS = [.287, .278, .276, .231, .182, .173, .24, .231, .29, .391, .414], topOf = (x: number, rise: number) => { const u = clamp((x + 13) / 760) * 10, i = Math.min(9, Math.floor(u)); return 735 - 715 * rise + 949 * (TOPS[i] + (TOPS[i + 1] - TOPS[i]) * (u - i)); };
/* 0 a drop, 1 rain, 2 spray, 3 lightning's own light is in the land. */
const BITS = bitsOf(`
  if(k.x<.5){ float r=length(q); e=fwidth(r)*1.4; a=smoothstep(1.,1.-e,r)*(.62+.38*smoothstep(.3,1.,r)); b=mix(b,vec3(1.),smoothstep(.36+e,.36,length(q-vec2(-.3,-.34)))); }
  else if(k.x<1.5){ float r=abs(q.y)-(1.-q.x*q.x)*k.y; e=fwidth(q.y); a=smoothstep(e,-e,r); }
  else { float r=length(q)+(ns(q*1.9+k.y*50.)-.5)*.6; a=smoothstep(.95,.25,r)*(.72+.28*ns(q*3.+k.y*20.)); b=mix(b*.84,b,smoothstep(.5,-.6,q.y+(ns(q*2.+k.y*9.)-.5)*.6)); }`, "", true);
const WATER: [number, number, number][] = [[.86, .96, .97], [.62, .82, .85], [.42, .64, .69]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = lives(t, END), rain = env * (.45 + .55 * bump(t, 1.8, 2.6, 5.4, 6)) * (1 - ease(t, BREAK, 7)), a = 1.24;
  if (rain > 0) for (let i = front ? 1 : 0; i < 260; i += 2) { const v = 1.2 + .9 * rnd(i), p = (t * v + rnd(i + 1)) % 1, y = -330 + p * 1230, x = (rnd(i + 2) * 900 - 60 - (y / Math.tan(a)) * .9 + 900) % 900 - 60; k.bit(x, y, 15 + 17 * rnd(i + 3), Math.PI - a, ...WATER[i % 2], .42 * rain, 1, .03); }
  // Off it goes.
  if (t > 1.5 && t < 3) for (let i = front ? 1 : 0; i < 60; i += 2) { const age = t - 1.5 - rnd(i + 10) * .3, life = .6 + .7 * rnd(i + 11); if (age < 0 || age > life) continue; const p = age / life; k.bit(110 + rnd(i + 12) * 560 + (rnd(i + 13) - .5) * 200 * age, 470 - 330 * rnd(i + 14) - 200 * age, (22 + 44 * rnd(i + 15)) * (.6 + p), i, .55, .68, .7, .3 * Math.sin(p * Math.PI), 2, rnd(i)); }
  // Spray along the top of the wave.
  if (t > 4.1 && t < BREAK) for (let i = front ? 1 : 0; i < 90; i += 2) { const age = (t * (1 + rnd(i + 30)) + rnd(i + 31)) % 1, x = 70 + rnd(i + 32) * 600, u = (x - 430) / 430, rise = ease(t - age * .4, 3.95, 5.35), y = topOf(x, rise) + 14; k.bit(x - 60 * age * Math.sign(u), y - 60 * age + 130 * age * age, (i % 3 ? 2 + 4 * rnd(i + 33) : 22 + 34 * rnd(i + 33)) * (1 - age) * rise, i, ...WATER[i % 3], (i % 3 ? .8 : .42) * Math.min(1, age * 6) * (1 - age), i % 3 ? 0 : 2, rnd(i)); }
  // Through it.
  const age = t - BREAK + .2;
  if (age > 0 && age < 2.4) for (let i = front ? 1 : 0; i < 330; i += 2) {
    const old = age - rnd(i + 50) * .16, life = .8 + 1.3 * rnd(i + 51), p = old / life; if (old < 0 || p > 1) continue; const g = rnd(i + 52) * 6.283, v = 260 + 980 * rnd(i + 53), d = 40 + 90 * rnd(i + 54) + v * slow(old, 2), x = 385 + Math.cos(g) * d, y = 330 + Math.sin(g) * d * .75 + 330 * old * old;
    if (i % 6 < 2) k.bit(x, y, (40 + 90 * rnd(i + 55)) * (.5 + p) * ease(old, 0, .12), i, .84, .93, .94, .5 * (1 - p), 2, rnd(i)); else k.bit(x, y, (1.8 + 5.5 * rnd(i + 55) ** 2) * (1 - p * .7), 0, ...WATER[i % 3], 1 - ease(p, .7, 1), 0, 0);
  }
  // And it still drips from it, in the light.
  if (front && t > 6 && t < 9) for (let i = 0; i < 44; i++) { const p = (t * (.6 + .5 * rnd(i + 70)) + rnd(i + 71)) % 1; k.bit(80 + rnd(i + 72) * 560, 200 + 130 * rnd(i + 73) + 520 * p * p, 1.6 + 2.6 * rnd(i + 74), 0, ...WATER[0], .8 * Math.sin(p * Math.PI) * bump(t, 6, 6.4, 7.6, 8.8), 0, 0); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, lugia, boat, wave, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), [x, y, s, r] = him(t), late = t - BREAK, open = ease(t, 1.15, 1.45) * (1 - ease(t, 7.2, 7.7));
  const dark = .9 * ease(t, 1.7, 2.6) * (1 - ease(t, BREAK, 6.9)), spark = flash(t), rise = ease(t, 3.95, 5.35), roll = (.035 * Math.sin(t * 1.9) + .012 * Math.sin(t * 3.7)) * env * (1 + .8 * bump(t, 4, 5, 5.8, 7)) * (.35 + .65 * dark), far = bump(t, 2.44, 2.5, 4.56, 4.7);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open, ink, whole, sheen, ring: late > 0 ? [385, 330, 60 + 900 * (1 - (1 - clamp(late / 1.5)) ** 2), Math.exp(-late * 1.6) * (1 - ease(late, 1, 1.5)) * ease(late, 0, .1)] : [385, 300, 0, 0], sun: [420, 40, .95 * ease(t, BREAK, 6.9) * (1 - ease(t, 8, 9.1))], dark, flash_: spark, open_: ease(t, BREAK, 7) * (1 - ease(t, 7.6, 8.8)) });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const clear = lives(t, END);
  const fly = () => k.net(lugia, { H: 3, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y + Math.sin(t * 1.7) * 5 * env, s, (r * Math.PI) / 180], squash: [1, 1], T: t, env, open, alpha: 1 - whole, shadow: far * (1 - .25 * spark), cloud: clear, ...BODY.pose(moves(t)), wet: dark * (1 - far), lit: ease(t, BREAK, 6.6) * (1 - ease(t, 8, 9)) });
  scatter(k, t, false); k.bits(bits);
  if (t < BREAK) fly();
  if (t > 3.9 && t < 7.4) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.quad(wave, { O: 6, res, cam, T: t, rise, fall: ease(t, BREAK + .1, 7.2), lit: .5 * bump(t, 5, 5.6, 6, 6.8), through: [390, 320, late > -.3 ? 400 * ease(late, -.22, .06) + 900 * ease(late, 0, 1.4) + 1.1 : 0, 0] }); }
  if (t >= BREAK) fly();
  k.net(boat, { H: 5, M: 1, cam, res, mid: [0, 0], face: 1, pose: [0, 0, 1, 0], squash: [1, 1], T: t, env, open, alpha: 1 - whole, roll, dim: dark, rim: .5 * spark + .35 * bump(t, 5.2, 5.8, 6.4, 7.6) });
  scatter(k, t, true); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.6, { kind: "lowpass", tone: [[0, 420], [.25, 760], [.54, 620], [.7, 340], [1, 260]], loud: [[.1, .12], [.25, .22], [.54, .28], [.8, .08], [.95, .02]], q: .4 });
  wind(1.7, 4.3, { tone: [[0, 3400], [1, 2900]], loud: [[.2, .12], [.9, .12]], q: .4 });
  wind(1.45, 1, { deep: true, kind: "lowpass", tone: [[0, 300], [1, 110]], loud: [[.2, 1.3]] }); wind(1.5, 1.1, { tone: [[0, 380], [.35, 1200], [1, 380]], loud: [[.3, .42], [.8, .06]] });
  for (const at of FLASH) { wind(at + .28, 1.5, { deep: true, kind: "lowpass", tone: [[0, 420], [1, 80]], loud: [[.05, 1.1], [.4, .5]] }); thud(at + .28, 74, 34, 1, .5); }
  wind(3.95, 1.85, { deep: true, kind: "lowpass", tone: [[0, 110], [1, 680]], loud: [[.92, 1.8]] }); wind(4.75, 1, { tone: [[0, 420], [.9, 1700], [1, 1200]], loud: [[.9, .42]] });
  thud(BREAK, 104, 30, 1.5, 1.2); wind(BREAK, 2.6, { kind: "lowpass", tone: [[0, 5000], [.25, 1900], [1, 300]], loud: [[.03, .75], [.35, .34]] });
  say(249, .95, .35, .95); say(249, 3.35, .22, .8); say(249, 5.98, .95, .92);
}
export const lugia: Movie = { end: END, card: CARD, art: ART, top: TOP + 8, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, fore: 5, wave: 6 }, voices: [249], net: [84, 76], programs: { home: REST, land: LAND, lugia: LUGIA, boat: BOAT, wave: WAVE, bits: BITS }, paint, score };
