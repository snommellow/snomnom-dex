// Glaceon ex, Prismatic Evolutions 150, and its Frost Bullet. It breathes out, and where its breath goes the picture freezes: crystals grow on from its feet, painted like the star of ice on the card, the snow stops in the air, and at last Glaceon is ice itself. Only its eye still moves. Three blows, and the ice breaks chunk by chunk, from the rim in to the middle, each cut like a stone of the card: each shows Glaceon from closer by or from farther off, and together they are another picture. Then they fly apart with what is in them, and the blades of the card come together round it as its star, and fly.
import { bump, ease, mix, NOISE, path, rnd, type Kit, type Shader, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { chime, crack, creep, shatter } from "./iceSounds";
import { limbs, type Bend } from "./limbs";

const END = 10, BREAK = 5.35, CRACKS = [3.85, 4.3, 4.75];
const STONES = [[221.8, 257, .4, .41, .45], [189.8, 277, .58, .65, .79], [166.8, 306, .49, .67, .35], [195.8, 325, .92, .59, .3], [244.8, 322, .16, .64, .85], [311.8, 310, .55, .84, .93], [385.8, 291, .96, .78, .87], [451.8, 264, .97, .89, .38], [493.8, 234, .44, .49, .74], [507.8, 212, .58, .6, .62], [473.8, 197, .92, .57, .55], [433.8, 197, .63, .64, .46]];
const MID = [340, 258], RAD = [172, 62], ROUND = STONES.map(([x, y]) => { const u = (x - MID[0]) / RAD[0], v = (y - MID[1]) / RAD[1]; return [Math.atan2(v, u), Math.hypot(u, v)]; });
const turned = path(soften([[1, 0], [4.4, .25], [5.3, .3], [5.9, 2.4], [6.9, 5], [8, 6.1], [8.6, Math.PI * 2], [END, Math.PI * 2]], .35));
/** How far it is ice itself: then it is quite still. */
const hard = (t: number) => ease(t, 3.25, 4.05) * (1 - ease(t, BREAK, BREAK + .12));
const floats = (t: number) => { const env = ease(t, .4, 1.4) * (1 - ease(t, 7.9, 8.8)) * (1 - hard(t)), up = bump(t, BREAK - .02, BREAK + .5, 6.6, 8.1); return [env * 5 * Math.sin(t * .9), env * 9 * Math.sin(t * 1.25) - 26 * up, env * .02 * Math.sin(t * .8 + 1) - .06 * bump(t, BREAK, 5.8, 6.2, 7.6)]; };
function stone(i: number, t: number): number[] {
  const [a0, far] = ROUND[i], a = a0 + turned(t)[0], wide = 1 + .32 * bump(t, BREAK, 6, 6.6, 7.9), [fx, fy] = floats(t), env = ease(t, .4, 1.4) * (1 - ease(t, 8, 8.7)), near = 1 + .14 * (Math.sin(a) - Math.sin(a0));
  const ice = ease(t, 2.3 + i * .1, 2.7 + i * .1) * (1 - ease(t, BREAK, BREAK + .2)); return [MID[0] + fx * .8 + Math.cos(a) * RAD[0] * far * wide, MID[1] + fy * .8 + Math.sin(a) * RAD[1] * far * (1 + .5 * (wide - 1)) + env * (1 - ice) * 4 * Math.sin(t * 1.7 + i * 1.6), near * (1 + .3 * bump(t, BREAK, BREAK + .16, BREAK + .3, 6.4)), env * .1 * Math.sin((t - ice) * 1.4 + i * 2.1), 1, 1, .5 * ice + .6 * bump(t, BREAK, BREAK + .1, BREAK + .2, BREAK + .9), Math.sin(a) > -.35 ? 1 : 0];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 390, 400, 190], [1.9, 380, 440, 260], [3.1, 372, 455, 300], [3.9, 390, 430, 235], [5.1, 388, 432, 245], [5.5, 384, 440, 275], [6.1, 368, 470, 302], [7.85, 367, 470, 302]]
  : [[1.15, 390, 392, 300], [1.9, 380, 385, 450], [3.1, 370, 392, 630], [3.9, 390, 400, 430], [5.1, 388, 402, 455], [5.5, 384, 396, 520], [6.1, 370, 380, 645], [7.85, 367, 378, 655]], .3);
const quake = (t: number) => .45 * (t > BREAK ? Math.exp(-(t - BREAK) * 3.2) * ease(t, BREAK, BREAK + .05) : 0) + .2 * CRACKS.reduce((s, at) => s + (t > at ? Math.exp(-(t - at) * 9) * ease(t, at, at + .03) : 0), 0);

/** What is frozen: pale, in the blue and lavender of the card. */
const FROST = `vec3 frozen(vec3 c, vec2 p){ float l=dot(c,vec3(.3,.5,.2)); return mix(vec3(.46,.62,.86),vec3(.95,.98,1.),smoothstep(.1,.9,l)); }`;
const LAND = landOf(CARD, 30, `uniform vec4 cold; uniform vec2 ice; ${FROST}`, `
  vec3 c=land(p); vec2 v=p-vec2(372.,452.); float r=length(v);
  /* The star of ice behind it takes the light, ray after ray, all the way round. */
  float a=atan(v.y,v.x), ray=pow(.5+.5*sin(a*3.+T*.9),6.)+.6*pow(.5+.5*sin(a*5.-T*.7+1.),8.); c+=env*ray*smoothstep(330.,60.,r)*.1*vec3(.8,.95,1.);
  float w=exp(-pow((r-cold.x)/34.,2.))*cold.y; c=mix(c,vec3(.97,.99,1.),w*.55);
  c=mix(c,c*vec3(.74,.84,.98),cold.z);
  float d=length((p-vec2(352.,462.))*vec2(1.,1.15))+80.*(ns(p*.022)-.5)+34.*(ns(p*.07)-.5), hard=smoothstep(ice.x+4.,ice.x-4.,d)*ice.y; c=mix(c,mix(c*vec3(.96,1.02,1.06)+.03,frozen(c,p),.5),hard); c=mix(c,vec3(1.),smoothstep(9.,2.,abs(d-ice.x))*ice.y*step(1.,ice.x));
  
  return c;`, "vec3(.6,.76,.88)");
const STONE = stonesOf(12, [4, 3], [75, 86]);
const BODY = limbs([
  { way: [[360, 560, 70], [430, 540, 62], [432, 465, 48]] },
  { way: [[405, 445, 34], [385, 410, 52], [370, 370, 66], [365, 280, 70], [350, 190, 90]], on: [0, 2], front: 2 },
  { way: [[428, 372, 20], [470, 340, 34], [530, 315, 34], [570, 305, 20]], on: [1, 2], front: 1.6 },
  { way: [[425, 395, 14], [470, 418, 20], [525, 450, 26], [548, 524, 44]], on: [1, 2], front: 1.7 }, { way: [[330, 418, 14], [300, 455, 20], [250, 475, 26], [220, 514, 28]], on: [1, 2], front: 1.7 },
  { way: [[300, 640, 70], [250, 700, 44], [245, 770, 40], [290, 830, 44], [340, 868, 60]], on: [0, 0] },
  { way: [[450, 575, 28], [478, 600, 24], [494, 650, 22]], on: [0, 1] }, { way: [[380, 590, 34], [395, 555, 26], [385, 520, 26]], on: [0, 0], front: 1.4 }, { way: [[345, 680, 44], [400, 690, 26], [455, 695, 24]], on: [0, 0] },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .4, 1.3) * (1 - ease(t, 7.9, 8.7)) * (1 - hard(t)), sway = (d: number, v = 1.4) => Math.sin(t * v - d), blow = bump(t, 1.45, 1.95, 2.5, 3), ring = t > BREAK ? Math.sin((t - BREAK) * 7) * Math.exp(-(t - BREAK) * 1.6) : 0, curl = bump(t, 2.7, 3.5, 5.3, BREAK + .1), wide = bump(t, BREAK, 5.8, 6.4, 7.9) + .5 * bump(t, BREAK + 1.5, BREAK + 1.66, BREAK + 1.76, BREAK + 2.2);
  return (l, j, s) => {
    if (l === 0) return env * .015 * sway(s) + .03 * curl - .03 * wide;
    if (l === 1) return j ? 0 : env * .05 * sway(1.1, 1.1) + (blow ? -.1 * blow : 0) + .04 * ring;
    if (l === 2) return env * .06 * sway(1.6 + s, 1.9) - .1 * blow + .16 * ring - .12 * wide * (1 - s);
    if (l === 3) return env * (.06 + .1 * s) * sway(1.4 + s * 2.2, 1.7) - .16 * curl - .24 * wide * (1 - s * .4) + .14 * ring;
    if (l === 4) return env * (.06 + .1 * s) * sway(1.9 + s * 2.2, 1.7) + .16 * curl + .24 * wide * (1 - s * .4) - .14 * ring;
    if (l === 5) return env * (.03 + .05 * s) * sway(1 + s * 2.6, 1.3) + .06 * curl - .1 * wide * s + .06 * ring;
    return env * .05 * sway(l * .8 + s, 1.5) + .06 * ring;
  };
};
const FIGURE = figureOf([203, 166, 378, 706], `uniform vec4 feel; uniform float ink; uniform vec2 ice; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.3,.5,.2)), line=exp(-pow((own.y+own.x*.35-feel.x)/26.,2.)); c.rgb+=c.rgb*line*.5+line*vec3(.12,.16,.18)*step(.2,l); c.rgb=mix(c.rgb,c.rgb*1.16+.03,feel.y);
  /* It freezes from its feet up; the eye stays as it is, and lights. */
  float eye=max(smoothstep(1.05,.9,length((own-vec2(410.,413.))/vec2(17.,14.))),smoothstep(1.05,.9,length((own-vec2(346.,418.))/vec2(12.,10.))));
  float hard=smoothstep(feel.z-8.,feel.z+8.,own.y+26.*(ns(own*.05)-.5)); c.rgb=mix(c.rgb,frozen(c.rgb,own),hard*.62*(1.-eye)); c.rgb=mix(c.rgb,vec3(1.),smoothstep(7.,1.,abs(own.y+26.*(ns(own*.05)-.5)-feel.z))*.9*(1.-eye)); c.rgb+=eye*feel.w*(vec3(.05,.42,.6)*(.35+l)+.12);
  ${WRITTEN}`, FROST);
const BITS = fly(".53,.58,.83", "snow", "streak");

/** The snow stops in the air with everything else. */
const clock = (t: number) => (t < 2.6 ? t : t < 3.6 ? 2.6 + .5 * (1 - (3.6 - t) ** 2) : t < BREAK ? 3.1 : 3.1 + (t - BREAK));
/** Blades and lights as they are painted on the card (ice.webp): eight pieces of different shapes, then the yellow, the light blue, the blue and the rose light. */
const SHARD = stonesOf(26, [4, 3], [150, 96], 12), BLADE = stonesOf(10, [4, 3], [150, 96], 1);
function shard(i: number, t: number): number[] {
  const age = t - BREAK - .12 * rnd(i + 80), kind = i % 12, light = kind > 7; if (age < 0) return [0, 0, 0, 0, 1, 1, 0, 1];
  if (light) { // They light up one after the other, where they are, and go out.
    const at = .1 + 2.1 * rnd(i + 81), s = age - at, life = .75 + .5 * rnd(i + 82), g = i * 2.4, d = 150 + 190 * rnd(i + 83); return s < 0 || s > life ? [0, 0, 0, 0, 1, 1, 0, 1] : [372 + Math.cos(g) * d * 1.05, 420 + Math.sin(g) * d * .8 - 8 * s, (.42 + .75 * rnd(i + 84)) * Math.sin(s / life * Math.PI), 0, 1, 1, 0, 1]; }
  /* A few large ones, some smaller. */ const large = i % 4 === 0, life = .75 + .45 * rnd(i + 81), g = i * 2.39996 + rnd(i + 85), r0 = 60 + 190 * rnd(i + 82), d = r0 + ((large ? 420 : 260) + 330 * rnd(i + 83)) * slow(age, 1.7), spin = (rnd(i + 86) - .5) * 5; if (age > life) return [0, 0, 0, 0, 1, 1, 0, 1];
  // Thin things that turn over in the air: now and then one sees them from the side.
  return [372 + Math.cos(g) * d, 420 + Math.sin(g) * d * .82 + 90 * age * age, (large ? .8 + .25 * rnd(i + 84) : .4 + .25 * rnd(i + 84)) * ease(age, 0, .1) * (1 - ease(age / life, .6, 1)), g + spin * age, .35 + .65 * Math.abs(Math.cos(age * (2 + 2 * rnd(i + 87)) + i)), 1, .3 * Math.max(0, Math.cos(age * 4 + i)) ** 6, 0];
}
/** Ten blades, slim and broad, long and short: the star of the card, that opens behind it, turns, draws back, and goes off. */
const STAR = [[0, 1.7, .95], [.6, .75, .3], [1, 1.1, .75], [1.75, .6, .28], [2.35, 1.25, .5], [3.14, 1.75, .8], [3.7, .85, .32], [4.12, 1.2, .9], [4.9, .7, .35], [5.62, 1.4, .55]];
function blade(i: number, t: number, high: boolean): number[] {
  const [angle, long, thick] = STAR[i], age = t - BREAK, s = age - .62 - i * .03, u = age - 1.62 - (i % 2) * .07, a = angle + .5 * slow(Math.max(0, s), 1.8); if (s < 0 || u > .6) return [0, 0, 0, 0, 1, 1, 0, 0];
  const grow = 1 - Math.exp(-s * 6) * Math.cos(s * 7), z = high ? .78 : 1, d = (74 + 104 * long) * z * grow - 22 * ease(age, 1.38, 1.6) + (u > 0 ? 1900 * u * u + 420 * u : 0);
  return [372 + Math.cos(a) * d, 430 + Math.sin(a) * d, thick * z * grow, a, long / thick, 1, .5 * bump(age, 1.4, 1.62, 1.64, 1.9) + .2 * Math.max(0, Math.sin(t * 5 + i)) ** 4, 0];
}
/** The broken ice, painted like the star of ice on the card (frost.webp). Every crystal of it is a piece of its own (cut.webp: which place is which piece): the middle of each, and half its width and height. */
const ICE: number[][] = [[435.1, 468.1, 66.0, 57.9], [349.5, 509.9, 58.6, 54.6], [312.4, 416.2, 65.4, 60.0], [394.6, 380.8, 61.3, 54.9], [557.7, 403.7, 102.4, 93.3], [486.6, 572.9, 96.7, 93.3], [351.8, 645.4, 103.4, 82.2], [214.3, 528.8, 92.7, 94.3], [216.0, 338.7, 94.3, 97.7], [345.8, 266.6, 90.0, 93.0], [497.1, 278.7, 85.6, 99.7], [630.5, 485.0, 74.8, 157.7], [570.5, 730.3, 134.8, 143.5], [347.5, 799.0, 172.5, 74.8], [152.0, 716.8, 124.0, 157.0], [105.5, 440.1, 77.5, 147.2], [157.0, 172.9, 129.0, 144.9], [361.3, 100.4, 174.9, 72.4], [575.3, 182.3, 130.1, 154.3]];
const PIECE = `uniform sampler2D O, C; const ivec2 SIZE=ivec2(1000,1250);
/* How much of this place belongs to that piece, with a soft edge. */
float mine(vec2 u, int id){ vec2 g=u*vec2(SIZE)-.5, f=fract(g); ivec2 i=ivec2(floor(g)); float s=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ int n=int(texelFetch(C,clamp(i+ivec2(x,y),ivec2(0),SIZE-1),0).r*63.75+.5); s+=(n==id?1.:0.)*(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y); } return smoothstep(.2,.8,s); }
vec3 paint(vec2 u){ return texture(O,u).rgb; }`;
/** What is between the pieces: the cracks, and the splinters in them. They run inwards with every blow. */
const CRACK: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; out vec2 p; void main(){ vec2 s=a*vec2(.5,-.5); p=cam.xy+s*vec2(cam.z,cam.z*res.y/res.x); gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform float run, how; ${NOISE} ${PIECE}
void main(){ vec2 u=(p-30.)/vec2(674.,842.); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) discard; float d=length(p-vec2(368.,452.))+44.*(ns(p*.035)-.5); float a=mine(u,0)*smoothstep(run-14.,run,d)*how; if(a<.004) discard; o=vec4(paint(u),a); }`];
/** One piece: `A` where it belongs, `B` how far it has come from there, its size and turn, `E` how much closer one sees through it, how light it is, how much of it there is, and how wide it looks. */
const GLASS: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 A[${ICE.length}], B[${ICE.length}], E[${ICE.length}]; out vec2 q; flat out vec4 at, is; flat out int id;
void main(){ id=gl_InstanceID; at=A[id]; is=E[id]; vec4 b=B[id]; q=a*at.zw; vec2 p=q*b.z*vec2(is.w,1.); float r=b.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+at.xy+b.xy; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=is.z<=0.?vec4(3.,3.,0.,1.):vec4(s.x,-s.y*res.x/res.y,0.,1.); }`, `#version 300 es
precision highp float; in vec2 q; flat in vec4 at, is; flat in int id; out vec4 o; uniform sampler2D M; uniform vec2 res; uniform vec3 cam; ${PIECE}
void main(){ vec2 u=(at.xy+q-30.)/vec2(674.,842.); float a=mine(u,id+1); if(a<.004) discard;
  /* The painting says how the light falls on it; through it one sees what stands behind, from closer by or from farther off. */
  vec3 ice=paint(u); float l=dot(ice,vec3(.3,.5,.2)), on=abs(is.x-1.); vec2 to=at.xy, s=to+q/is.x+(l-.8)*22.*min(1.,on*2.);
  vec3 c=texture(M,vec2((s.x-cam.x)/cam.z+.5,.5-(s.y-cam.y)/cam.z*res.x/res.y)).rgb; c=mix(c*(.62+.44*l),ice,.3); c=mix(c,vec3(1.),smoothstep(.93,.985,l)*.6); c+=is.y*vec3(.8,.92,1.); o=vec4(min(c,vec3(1.)),a*is.z); }`];
/** What has been drawn up to now, as a picture for the pieces. */
const seen = new WeakMap<WebGL2RenderingContext, { it: WebGLTexture; w: number; h: number }>(), SEEN = 9;
function look(gl: WebGL2RenderingContext, [w, h]: number[]) {
  let s = seen.get(gl); gl.activeTexture(gl.TEXTURE0 + SEEN);
  if (!s) { s = { it: gl.createTexture(), w: 0, h: 0 }; seen.set(gl, s); gl.bindTexture(gl.TEXTURE_2D, s.it); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  gl.bindTexture(gl.TEXTURE_2D, s.it); if (s.w !== w || s.h !== h) { gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, w, h, 0); s.w = w; s.h = h; } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
}
/** How near one sees through each of them. */
const ZOOMS = [1.12, 1.3, .9, 1.2, 1.35, .82, 1.18, 1.42, .86, 1.25, .8, 1.3, .85, 1.2, .78, 1.38, .88, 1.24, .8];
function broken(k: Kit, t: number) {
  const age = t - BREAK; if (t < CRACKS[0] || age > 1.3) return;
  const { gl, res, cam } = k, A: number[] = [], B: number[] = [], E: number[] = []; look(gl, res);
  ICE.forEach(([x, y, w, h], i) => {
    // The first blow breaks the rim, one chunk after the other, the next what is inside of it, and the last the middle.
    const d = Math.hypot(x - 368, y - 452), n = i < 4 ? 2 : i < 11 ? 1 : 0, blow = CRACKS[n] + .02 + .045 * ((i * 3) % (n ? n > 1 ? 4 : 7 : 8)), u = Math.max(0, t - blow), on = 1 - Math.exp(-u * 9) * Math.cos(u * 11), zoom = ZOOMS[i] ** on * (1 + .04 * on * Math.sin(t * 1.6 + i * 2)), again = n < 2 && t > CRACKS[2] ? Math.exp(-(t - CRACKS[2]) * 8) * Math.sin((t - CRACKS[2]) * 34) : 0, hit = (u > 0 ? Math.exp(-u * 8) * Math.sin(u * 34) : 0) + again;
    const s = Math.max(0, age - .07 * rnd(i + 501)), far = d + 30, out = 330 * s + 1500 * s * s, ux = (x - 368) / far, uy = (y - 452) / far; // Toward us and past the edge.
    A.push(x, y, w, h); B.push(ux * (out + 1.2 * hit), uy * (out + 1.2 * hit) + 260 * s * s, 1 + .5 * s + 1.4 * s * s, (rnd(i + 502) - .5) * 1.6 * s);
    E.push(zoom, (u > 0 ? .5 * Math.exp(-u * 9) : 0) + .12 * bump(t, BREAK - .1, BREAK, BREAK + .04, BREAK + .5), u > 0 ? ease(u, 0, .05) * (1 - ease(s, .6, 1.1)) : 0, Math.max(.14, Math.abs(Math.cos(s * (1.2 + 2.6 * rnd(i + 504))))));
  });
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const run = 520 - 290 * ease(t, CRACKS[0], CRACKS[0] + .3) - 130 * ease(t, CRACKS[1], CRACKS[1] + .3) - 140 * ease(t, CRACKS[2], CRACKS[2] + .2); if (age < .3) k.quad(k.programs.crack, { O: 7, C: 6, res, cam, run, how: ease(t, CRACKS[0], CRACKS[0] + .05) * (1 - ease(age, 0, .28)) });
  k.many(k.programs.glass, { M: SEEN, O: 7, C: 6, res, cam, "A[0]": A, "B[0]": B, "E[0]": E }, ICE.length);
}
function scatter(k: Kit, t: number) {
  k.clear(); const age = t - BREAK, env = ease(t, .4, 1) * (1 - ease(t, 8, 8.9));
  // It breathes out.
  for (let i = 0; i < 70; i++) { const born = 1.5 + 1.1 * rnd(i), a = t - born, life = 1.1; if (a < 0 || a > life) continue; const d = 230 * slow(a, 1.3) * (.6 + .8 * rnd(i + 1)); k.bit(376 - .72 * d + 26 * (rnd(i + 2) - .5) * a * 4, 452 + .62 * d + 30 * (rnd(i + 3) - .5) * a * 4, 4 + 44 * a * (.5 + rnd(i + 4)), i, .95, .985, 1, .34 * Math.sin(a / life * Math.PI), 0, .1); }
  // Snow, and after the pane is broken a blizzard that goes round it.
  for (let i = 0; i < 170; i++) { const v = 30 + 50 * rnd(i + 10), x = 20 + ((700 * rnd(i + 11) + 18 * clock(t) + 14 * Math.sin(clock(t) + i)) % 700), y = 150 + ((720 * rnd(i + 12) + v * clock(t)) % 720); k.bit(x, y, 2 + 4 * rnd(i + 13) ** 2, 0, 1, 1, 1, env * .9, 0, .4 + .5 * rnd(i)); }
  if (age > 0) {
    for (let i = 0; i < 190; i++) { const on = ease(age, .05, .5) * (1 - ease(t, 7.2, 8.4)), s = rnd(i + 20), a = rnd(i + 21) * 6.283 + (2.6 - 1.2 * s) * (age + 3 * slow(age, 1.4) * .4), d = 130 + 330 * s, x = 372 + Math.cos(a) * d, y = 440 + Math.sin(a) * d * .5 + (rnd(i + 22) - .5) * 260; k.bit(x, y, i % 3 ? 2.5 + 4 * rnd(i + 23) : 15 + 16 * rnd(i + 24), Math.atan2(Math.cos(a) * .5, -Math.sin(a)), 1, 1, 1, on * (i % 3 ? .95 : .6), i % 3 ? 0 : 1, .7); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, shards, blades, figure, bits } = k.programs, ice = [t < 1.75 ? 0 : 620 * ease(t, 1.75, 3.7) ** 1.3, 1 - ease(t, BREAK + .02, BREAK + .5)], { env, vel, whole, ink, sheen } = frame(t, END, k.shot), all = STONES.map((_, i) => stone(i, t)), age = Math.max(0, t - BREAK), [fx, fy, fr] = floats(t);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ice, cold: [age > 1.62 ? 30 + 1300 * slow(age - 1.62, 1.6) : 40 + 900 * slow(age, 1.3), age > 1.62 ? .8 * Math.exp(-(age - 1.62) * 2.4) : age > 0 ? Math.exp(-age * 1.8) : 0, ease(t, 2.2, 3.4) * (1 - ease(t, BREAK, BREAK + .5)) * .7, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 12);
  const all_ = Array.from({ length: 26 }, (_, i) => shard(i, t)), star = Array.from({ length: 10 }, (_, i) => blade(i, t, res[0] < res[1])), fly_ = (front: number) => { if (age <= 0 || age > 4) return; const of = (l: number[][], a: number, b: number) => l.flatMap((s) => s.slice(a, b)); k.many(blades, { F: 8, res, cam, front, alpha, "G[0]": of(star, 0, 4), "K[0]": of(star, 4, 8) }, 10); k.many(shards, { F: 8, res, cam, front, alpha, "G[0]": of(all_, 0, 4), "K[0]": of(all_, 4, 8) }, 26); };
  fly_(0); gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [380, 540], face: 1, pose: [380 + fx, 540 + fy, 1 + .03 * bump(t, BREAK, 5.8, 6.4, 7.6), fr], squash: [1, 1], T: t, env, open: 0, ink, alpha, ice, feel: [age > 0 ? 200 + 900 * ease(age, .1, 1.3) : -200, bump(t, BREAK, 5.7, 6.6, 7.8), t < BREAK + .06 ? mix(900, 130, ease(t, 2.9, 4.05)) : 900, bump(t, 3.9, 4.2, BREAK, BREAK + .6) * (.55 + .45 * Math.sin(t * 5))], ...BODY.pose(moves(t)) });
  gem(1); fly_(1); scatter(k, t); if (whole <= 0) { k.bits(bits); broken(k, t); }
}
/** The sounds of the ice, each worked out once. */
const FROSTS = creep(2.3), BLOWS = [crack(.25, 3), crack(.55, 9), crack(1, 17)];
function score({ wind, thud, make, say }: Sounds) {
  // Cold air, thin and far away, and the breath.
  wind(.2, 5.1, { kind: "highpass", tone: [[0, 2600], [.5, 4200], [1, 3000]], loud: [[.15, .035], [.6, .06], [.95, .015]] }); wind(1.45, 1.1, { kind: "highpass", tone: [[0, 1400], [1, 3000]], loud: [[.3, .16], [.8, .05]] });
  make(1.75, FROSTS, .8, -.1); BLOWS.forEach((b, i) => { make(CRACKS[i], b, .75 + .25 * i, [-.25, .3, 0][i]); thud(CRACKS[i], 74, 62, .16, .2 + .1 * i); });
  make(BREAK - .01, shatter, 1.5); thud(BREAK, 62, 46, .5, .55); make(BREAK + .6, chime, .5, .15); make(BREAK + 1.62, BLOWS[0], .5, .3); wind(BREAK + 1.62, .7, { kind: "highpass", tone: [[0, 2400], [.3, 6200], [1, 4000]], loud: [[.08, .28], [.5, .07]] });
  wind(BREAK, 3.4, { kind: "highpass", tone: [[0, 1800], [.3, 3400], [1, 2600]], loud: [[.12, .16], [.6, .09], [.95, .01]], pan: [.6, -.6] }); say(471, BREAK + .1, .9, 1);
}
export const glaceonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, frost: 7, cut: 6, ice: 8 }, voices: [471], net: [80, 150], programs: { land: LAND, stones: STONE, shards: SHARD, blades: BLADE, glass: GLASS, crack: CRACK, figure: FIGURE, bits: BITS }, paint, score };
