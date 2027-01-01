// Glaceon ex, Prismatic Evolutions 150. The great star of ice behind it melts into the dusk, and one single snowflake comes down, which is that star in small, and lands on its nose. From there the crystal grows, arm by arm, over everything, till the whole picture is ice and only its eye still lives. Light comes up behind it, the ice breaks chunk by chunk from the rim to the middle, and the arms of the star come back, one after the other, each to the place where it is painted.
import { bump, ease, NOISE, path, rnd, type Kit, type Shader, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf, roomier } from "./hand";
import { chime, crack, creep, shatter } from "./iceSounds";
import { limbs, type Bend } from "./limbs";

const END = 11.7, TOUCH = 2.95, CRACKS = [5.15, 5.6, 6.05], BREAK = 6.55, NOSE = [366, 447], HUB = [367, 452];
const STONES = [[222.8, 257.4, .39, .4, .43], [188, 274, .62, .68, .8], [168.1, 310.8, .43, .71, .32], [195.6, 325, .91, .52, .35], [245.1, 322.9, .26, .6, .81], [311.7, 311.3, .57, .77, .88], [385.7, 290.1, .93, .74, .84], [451.1, 264.4, .95, .84, .38], [474.6, 193.4, .9, .5, .52], [508, 211.6, .54, .55, .57], [492.7, 236.1, .44, .48, .68], [433.2, 194.6, .6, .6, .44]];
const MID = [340, 258], RAD = [172, 62], ROUND = STONES.map(([x, y]) => { const u = (x - MID[0]) / RAD[0], v = (y - MID[1]) / RAD[1]; return [Math.atan2(v, u), Math.hypot(u, v)]; });
const REST = END - 2.95, turned = path(soften([[1, 0], [4, .2], [6.5, .24], [7.1, 2.2], [8, 5], [8.7, 6.15], [REST + .3, Math.PI * 2], [END, Math.PI * 2]], .35));
/** How far it is ice itself: then it is quite still. */
const hard = (t: number) => ease(t, 3.2, 3.9) * (1 - ease(t, BREAK, BREAK + .12)), lives = (t: number) => ease(t, .8, 1.6) * (1 - ease(t, REST - .2, REST + .8)), dusk = (t: number) => ease(t, 1.15, 2.2);
const floats = (t: number) => { const env = lives(t) * (1 - hard(t)), up = bump(t, BREAK - .02, BREAK + .6, 7.6, REST + .5); return [env * 4 * Math.sin(t * .8), env * 7 * Math.sin(t * 1.1) - 24 * up, env * .015 * Math.sin(t * .7 + 1) - .05 * bump(t, BREAK, 7.1, 7.6, REST + .4)]; };
/** When each arm of the star comes home: the sixteen of them, once round. */
const home = (i: number) => 7.12 + i * .066;
function stone(i: number, t: number): number[] {
  const [a0, far] = ROUND[i], a = a0 + turned(t)[0], wide = 1 + .3 * bump(t, BREAK, BREAK + .65, 7.8, REST + .3), [fx, fy] = floats(t), env = lives(t), near = 1 + .14 * (Math.sin(a) - Math.sin(a0)), still = hard(t), dim = dusk(t) * (1 - ease(t, 7.9 + i * .03, 8.5 + i * .03));
  return [MID[0] + fx * .8 + Math.cos(a) * RAD[0] * far * wide, MID[1] + fy * .8 + Math.sin(a) * RAD[1] * far * (1 + .5 * (wide - 1)) + env * (1 - still) * 4 * Math.sin(t * 1.5 + i * 1.6), near, env * (1 - still) * .08 * Math.sin(t * 1.3 + i * 2.1), 1, 1 - .3 * dim, .55 * bump(t, 8 + i * .03, 8.12 + i * .03, 8.2 + i * .03, 8.9 + i * .03), Math.sin(a) > -.35 ? 1 : 0];
}
/** The snowflake: where it is, how large, how far round. It rocks down like a feather, and stays on its nose. */
const flake = path(soften([[1.3, 508, 212, 27, -.9], [1.75, 452, 268, 25, -.4], [2.2, 402, 330, 21, .5], [2.6, 384, 402, 16, .3], [TOUCH, NOSE[0], NOSE[1] - 3, 13, .02], [9, NOSE[0], NOSE[1] - 3, 13, .02]], .22));
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 390, 400, 190], [1.8, 440, 330, 240], [2.4, 395, 390, 200], [2.95, 378, 436, 122], [3.35, 378, 436, 128], [4.7, 370, 448, 302], [5.5, 372, 446, 285], [6.45, 374, 444, 262], [7.1, 368, 452, 302], [9.6, 367, 462, 302]]
  : [[1.2, 390, 388, 320], [1.8, 440, 318, 400], [2.4, 395, 376, 330], [2.95, 380, 430, 205], [3.35, 380, 430, 212], [4.7, 368, 428, 645], [5.5, 370, 428, 600], [6.45, 374, 428, 540], [7.1, 367, 424, 655], [9.6, 367, 396, 655]], .3);
const quake = (t: number) => .3 * (t > BREAK ? Math.exp(-(t - BREAK) * 3.4) * ease(t, BREAK, BREAK + .05) : 0) + .12 * CRACKS.reduce((s, at) => s + (t > at ? Math.exp(-(t - at) * 9) * ease(t, at, at + .03) : 0), 0);

/** What is frozen: pale, in the blue and lavender of the card. */
const FROST = `vec3 frozen(vec3 c, vec2 p){ float l=dot(c,vec3(.3,.5,.2)); return mix(vec3(.46,.62,.86),vec3(.95,.98,1.),smoothstep(.1,.9,l)); }`;
/** The star of the card: eight arms, eight small blades between them. `arm` says how far inside an arm a place is, `v` from its middle. */
const STAR = `const float STEP=.7853982; const vec2 HUB=vec2(367.,452.);
float fold(vec2 v){ return abs(mod(atan(v.y,v.x)+1.5707963+STEP*.5,STEP)-STEP*.5); }
float arm(vec2 v){ float g=fold(v), r=length(v); vec2 q=vec2(sin(g),cos(g))*r, A=vec2(63.14,152.44), B=vec2(0.,284.), d=B-A; return (d.x*(q.y-A.y)-d.y*(q.x-A.x))/length(d); }
float side(vec2 q, vec2 A, vec2 B){ vec2 d=B-A; return (d.x*(q.y-A.y)-d.y*(q.x-A.x))/length(d); }
float kite(vec2 v){ float g=fold(v), r=length(v); vec2 q=vec2(sin(g),cos(g))*r, W=262.*vec2(.2838,.9589); return min(-side(q,W,292.*vec2(.38268,.92388)),side(q,W,163.*vec2(.38268,.92388))); }`;
const LAND = landOf(CARD, 30, `uniform vec4 cold; uniform vec4 S[4]; uniform float lit; float there(int i){ return S[i/4][i%4]; } ${FROST} ${STAR}
float lum(vec3 c){ return dot(c,vec3(.3,.5,.2)); }`, `
  vec3 c=land(p); vec2 v=p-HUB, u=inLand(p); float r=length(v), a=atan(v.y,v.x)+1.5707963;
  if(cold.x>0.){
    /* The lace goes, and comes back line by line, from the middle outwards. */
    vec3 plain=textureLod(L,u,3.6).rgb; float line=smoothstep(.02,.09,lum(plain)-lum(c)), way=r+46.*(ns(p*.03)-.5)+22.*sin(a*8.), drawn=max(1.-cold.x,smoothstep(cold.y+16.,cold.y-16.,way)); c=mix(mix(c,plain,line*.92),c,drawn);
    c+=line*exp(-pow((way-cold.y)/20.,2.))*vec3(.5,.62,.7)*step(1.,cold.y);
    /* The star: every arm is there or not. */
    int n=int(mod(floor(a/STEP*2.+.5),16.)), m=int(mod(floor(a/STEP+.5),8.))*2, k=int(mod(floor(a/STEP),8.))*2+1; float dark_=0., is=max(smoothstep(-1.5,1.5,arm(v))*(1.-there(m)),smoothstep(-1.5,1.5,kite(v))*(1.-there(k)));
    dark_=max(smoothstep(-1.5,1.5,arm(v))*there(m),smoothstep(-1.5,1.5,kite(v))*there(k))*lit; vec3 mist=mix(min(textureLod(L,u,5.6).rgb,vec3(.76,.86,.94)),vec3(.70,.82,.92),.86); c=mix(c,mist,is*cold.x);
    /* Dusk, till the light goes out from the middle. */
    float dark=cold.x*(1.-smoothstep(cold.z+50.,cold.z-50.,r+30.*(ns(p*.02)-.5))); dark*=1.-.62*dark_; vec3 blue=c*c*vec3(.10,.25,.44)+c*vec3(.02,.05,.10); c=mix(c,blue,dark*.94);
    c+=exp(-r*r/30000.)*cold.w*vec3(.22,.42,.55); c+=exp(-pow((r-cold.z)/30.,2.))*step(1.,cold.z)*smoothstep(700.,300.,cold.z)*vec3(.28,.33,.36);
  }
  return c;`, "vec3(.6,.76,.88)");
const STONE = stonesOf(12, [4, 3], [64, 84]);
const BODY = limbs([
  { way: [[360, 560, 70], [430, 540, 62], [432, 465, 48]] },
  { way: [[405, 445, 34], [385, 410, 52], [370, 370, 66], [365, 280, 70], [350, 190, 90]], on: [0, 2], front: 2 },
  { way: [[428, 372, 20], [470, 340, 34], [530, 315, 34], [570, 305, 20]], on: [1, 2], front: 1.6 },
  { way: [[425, 395, 14], [470, 418, 20], [525, 450, 26], [548, 524, 44]], on: [1, 2], front: 1.7 }, { way: [[330, 418, 14], [300, 455, 20], [250, 475, 26], [220, 514, 28]], on: [1, 2], front: 1.7 },
  { way: [[300, 640, 70], [250, 700, 44], [245, 770, 40], [290, 830, 44], [340, 868, 60]], on: [0, 0] },
  { way: [[450, 575, 28], [478, 600, 24], [494, 650, 22]], on: [0, 1] }, { way: [[380, 590, 34], [395, 555, 26], [385, 520, 26]], on: [0, 0], front: 1.4 }, { way: [[345, 680, 44], [400, 690, 26], [455, 695, 24]], on: [0, 0] },
]);
const moves = (t: number): Bend => {
  const env = lives(t) * (1 - hard(t)), sway = (d: number, v = 1.2) => Math.sin(t * v - d), see = bump(t, 1.4, 2, 2.35, 3), touch = bump(t, TOUCH - .05, TOUCH + .12, TOUCH + .2, 3.7), ring = t > BREAK ? Math.sin((t - BREAK) * 5.5) * Math.exp(-(t - BREAK) * 1.5) * ease(t, BREAK, BREAK + .15) : 0, wide = bump(t, BREAK, BREAK + .6, 7.7, REST + .3);
  return (l, j, s) => {
    if (l === 0) return env * .01 * sway(s) - .03 * wide;
    // It looks up at the flake, and follows it down.
    if (l === 1) return j ? 0 : env * .025 * sway(1.1, 1) + .13 * see - .05 * touch + .03 * ring + .04 * wide;
    if (l === 2) return env * .035 * sway(1.6 + s, 1.5) + .1 * see - .12 * touch + .12 * ring - .12 * wide * (1 - s);
    if (l === 3) return env * (.04 + .07 * s) * sway(1.4 + s * 2.2, 1.4) - .1 * touch - .24 * wide * (1 - s * .4) + .12 * ring;
    if (l === 4) return env * (.04 + .07 * s) * sway(1.9 + s * 2.2, 1.4) + .1 * touch + .24 * wide * (1 - s * .4) - .12 * ring;
    if (l === 5) return env * (.02 + .04 * s) * sway(1 + s * 2.6, 1.1) - .1 * wide * s + .05 * ring;
    return env * .035 * sway(l * .8 + s, 1.3) + .05 * ring;
  };
};
const FIGURE = figureOf([203, 166, 378, 706], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  float l=dot(c.rgb,vec3(.3,.5,.2)); vec3 blue=c.rgb*vec3(.34,.5,.72)+pow(l,3.)*vec3(.04,.10,.16); float dark=feel.x*(1.-smoothstep(feel.y+50.,feel.y-50.,length(w-vec2(367.,452.)))); c.rgb=mix(c.rgb,blue,dark*.85);
  /* The light that comes up behind it runs along its edges, and the flake lights its nose. */
  c.rgb+=c.rgb*feel.z*.35; c.rgb+=exp(-dot(w-vec2(366.,444.),w-vec2(366.,444.))/900.)*feel.w*vec3(.2,.3,.36);${WRITTEN}`, FROST);
const BITS = fly(".53,.58,.83", "snow", "star");
/** One flake: the star of the card, small. `at` is where, how large and how far round. */
const FLAKE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 at; out vec2 u, w; void main(){ u=a*.5+.5; vec2 q=a*at.z; float r=at.w; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); w=at.xy+q; vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float how, light;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(F,u); o=vec4(min(vec3(1.),c.rgb*(1.02+.25*light)+.12*light),c.a*how); }`];
/** The arms of the star on their way home: `G` is how far out each still is, how far turned, how much of it there is, and its light. */
const ARMS: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 G[16]; out vec2 v, w; flat out vec2 k; flat out int id;
void main(){ id=gl_InstanceID; vec4 g=G[id]; float at=float(id)*.3926991-1.5707963; vec2 q=vec2(148.+a.x*150.,a.y*128.); v=vec2(q.x*cos(at)-q.y*sin(at),q.x*sin(at)+q.y*cos(at)); q.x-=190.; q=vec2(q.x*cos(g.y)-q.y*sin(g.y),q.x*sin(g.y)+q.y*cos(g.y))*(1.+g.x*.0012); q.x+=190.+g.x; q=vec2(q.x*cos(at)-q.y*sin(at),q.x*sin(at)+q.y*cos(at)); w=vec2(367.,452.)+q; k=g.zw; vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=g.z<=0.?vec4(3.,3.,0,1):vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 v, w; flat in vec2 k; flat in int id; out vec4 o; uniform sampler2D F; ${STAR}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float at=atan(v.y,v.x)+1.5707963-float(id)*.3926991; at=abs(mod(at+3.14159265,6.2831853)-3.14159265); if(at>STEP*.5) discard; float in_=(id%2)==0?smoothstep(-1.,1.,arm(v)):smoothstep(-1.,1.,kite(v))*step(arm(v),.5); vec4 c=texture(F,v/584.+.5); o=vec4(min(vec3(1.),mix(c.rgb*vec3(.42,.62,.82),c.rgb,min(1.,k.y*1.3))+k.y*vec3(.12,.2,.26)),c.a*in_*k.x); }`];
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
/** The crystal that grows from its nose, over everybody: the same star, larger and larger, one arm before the other. What it has reached one sees through its facets; only the eye stays as it was. */
const CRYSTAL: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; out vec2 p; void main(){ vec2 s=a*vec2(.5,-.5); p=cam.xy+s*vec2(cam.z,cam.z*res.y/res.x); gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D M, F; uniform vec2 res; uniform vec3 cam; uniform vec4 grow; uniform float how; ${NOISE} ${FROST} ${STAR}
vec3 at(vec2 s){ return texture(M,vec2((s.x-cam.x)/cam.z+.5,.5-(s.y-cam.y)/cam.z*res.x/res.y)).rgb; }
void main(){ if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 v=p-vec2(366.,444.); float r=length(v), g=atan(v.y,v.x)+1.5707963; int n=int(mod(floor(g/STEP+.5),8.));
  /* Each arm starts a little after another, and is a little slower or faster. */
  float late=h1(vec2(float(n),5.)), R=max(0.,grow.x-late*150.*smoothstep(0.,300.,grow.x)), s=R/284.; if(s<.02) discard; vec2 z=v/s; float d=max(arm(z),kite(z))*s, wide=1.2*cam.z/res.x;
  float fill=smoothstep(560.,900.,R)*1.; d=max(d,(R*.92-r)*fill-(1.-fill)*400.); if(d<-wide) discard; float a=smoothstep(-wide,wide,d);
  /* The painted lines and facets of the star, over and over, each time finer: so it is never larger than it is painted. */
  float oct=floor(log2(max(s,.05)/1.15)), f=fract(log2(max(s,.05)/1.15)); vec2 q=v/ (s); float rr=length(q); vec4 one=texture(F,q/584.+.5); vec2 q2=v/(284./284.)/1.02; vec2 cell=mod(q2+292.,584.)-292.; vec4 two=texture(F,cell/584.+.5);
  vec3 ice=mix(vec3(.74,.87,.96),one.rgb,one.a*smoothstep(3.4,1.6,s)); ice=mix(ice,two.rgb,two.a*smoothstep(1.4,2.6,s)); float l=dot(ice,vec3(.3,.5,.2));
  vec2 off=normalize(v+.001)*(l-.82)*26.*min(1.,s*2.); vec3 c=at(p+off); float light=grow.y*exp(-dot(p-HUB,p-HUB)/90000.); vec3 z_=mix(c*vec3(.92,1.04,1.1),frozen(c,p),.42)*(.72+.42*l); z_=mix(z_,ice,.16); z_+=smoothstep(.86,.97,l)*(.13+.34*light)*vec3(.7,.92,1.)+light*vec3(.0,.07,.11);
  /* A white rim, thick as in the painting, where it is growing. */
  z_=mix(z_,vec3(.97,.99,1.),smoothstep(3.4,.6,d)*(1.-.0*fill));
  float eye=max(smoothstep(1.05,.6,length((p-vec2(410.,413.)-grow.zw)/vec2(17.,14.))),smoothstep(1.05,.4,length((p-vec2(347.,422.)-grow.zw)/vec2(10.,7.)))); vec3 e=at(p); z_=mix(z_,e*1.1+vec3(.0,.08,.13)*(.4+.6*grow.y),eye);
  o=vec4(min(z_,vec3(1.)),a*how); }`];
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
/** The snow stops in the air with everything else. */
const clock = (t: number) => (t < 3 ? t : t < 4 ? 3 + .5 * (1 - (4 - t) ** 2) : t < BREAK ? 3.5 : 3.5 + (t - BREAK));
function scatter(k: Kit, t: number) {
  k.clear(); const age = t - BREAK, env = lives(t), dim = 1 - .25 * dusk(t) * (1 - ease(t, 7.9, 8.6));
  const [fx, fy] = floats(t);
  for (let i = 0; i < 90; i++) { const v = 16 + 34 * rnd(i + 10), c = clock(t), x = 20 + ((700 * rnd(i + 11) + 12 * c + 12 * Math.sin(c * .9 + i)) % 700), y = 150 + ((720 * rnd(i + 12) + v * c) % 720); k.bit(x, y, ease(Math.hypot(x - 380 - fx, y - 418 - fy), 55, 85) * (3.5 + 7 * rnd(i + 13) ** 2), 0, dim, dim, 1, env * dusk(t) * .9, 1, 0); }
  // Its breath, when the flake has touched it.
  for (let i = 0; i < 46; i++) { const born = TOUCH + .12 + .6 * rnd(i), a = t - born, life = 1; if (a < 0 || a > life) continue; const d = 120 * slow(a, 1.5) * (.6 + .8 * rnd(i + 1)); k.bit(382 - .55 * d + 20 * (rnd(i + 2) - .5) * a * 3, 452 + .75 * d + 20 * (rnd(i + 3) - .5) * a * 3, 3 + 24 * a * (.5 + rnd(i + 4)), i, .9, .97, 1, .17 * Math.sin(a / life * Math.PI) * (1 - ease(t, 3.4, 3.8)), 0, .1); }
  // What falls from the arms as they come home.
  if (age > 0) for (let i = 0; i < 128; i++) { const n = i % 16, s = t - home(n) - .02, life = .7 + .5 * rnd(i + 30); if (s < 0 || s > life) continue; const a = n * Math.PI / 8 - Math.PI / 2 + (rnd(i + 31) - .5) * .32, d = 170 + 120 * rnd(i + 32) + 90 * slow(s, 3); k.bit(HUB[0] + Math.cos(a) * d, HUB[1] + Math.sin(a) * d + 70 * s * s, (4.5 + 9 * rnd(i + 33)) * (1 - ease(s / life, .4, 1)), 0, 1, 1, 1, .95, 1, 0); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits, flakes, arms, crystal } = k.programs, { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), all = STONES.map((_, i) => stone(i, t)), [fx, fy, fr] = floats(t);
  const glow = bump(t, 4.75, 5.9, BREAK + .02, BREAK + .6), out = t < 7.95 ? -90 : -90 + 1010 * ease(t, 7.95, 9.1), there = Array.from({ length: 16 }, (_, i) => (t < 5 ? 1 - ease(t, 1.15 + i * .045, 1.6 + i * .045) : ease(t, home(i), home(i) + .12)));
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "S[0]": there, lit: t > 6 ? 1 : 0, cold: [dusk(t) * (1 - ease(t, 9.2, 9.6)), t < 8 ? 0 : 60 + 640 * ease(t, 8, 9.15), out, glow + .8 * bump(t, 7.7, 8.05, 8.15, 8.9)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 12);
  if (t > BREAK && t < home(15) + .5) k.many(arms, { F: 8, res, cam, "G[0]": Array.from({ length: 16 }, (_, i) => { const p = ease(t, home(i) - .5, home(i) + .02), off = (1 - p) ** 1.4; return [560 * off, (i % 2 ? 1 : -1) * 1.3 * off, ease(t, home(i) - .5, home(i) - .38) * (1 - ease(t, home(i) + .14, home(i) + .42)), .55 * bump(t, home(i) - .06, home(i) + .03, home(i) + .06, home(i) + .34)]; }).flat() }, 16);
  gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [380, 540], face: 1, pose: [380 + fx, 540 + fy, 1 + .03 * bump(t, BREAK, 7.1, 7.7, REST + .3), fr], squash: [1, 1], T: t, env, open: 0, ink, alpha, feel: [dusk(t) * (1 - ease(t, 9.2, 9.6)), out, glow, bump(t, 2.5, TOUCH, 3.3, 3.7)], ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t); if (whole > 0) return; k.bits(bits); k.clear();
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  if (t > 1.3 && t < 3.6) { const [x, y, size, r] = flake(t); k.quad(flakes, { F: 8, res, cam, at: [x, y, size, r], how: ease(t, 1.3, 1.6) * (1 - ease(t, 3.3, 3.55)), light: bump(t, TOUCH - .05, TOUCH + .1, 3.2, 3.5) }); }
  if (t > TOUCH + .15 && t < BREAK + .3) { look(gl, res); k.quad(crystal, { M: SEEN, F: 8, res, cam, how: 1 - ease(t, BREAK - .02, BREAK + .28), grow: [13 + 34 * ease(t, TOUCH + .15, 3.5) + 1500 * ease(t, 3.3, 5) ** 2, glow, fx, fy] }); }
  broken(k, t);
}
/** The sounds of the ice, each worked out once. */
const FROSTS = creep(2), BLOWS = [crack(.25, 3), crack(.55, 9), crack(1, 17)];
function score({ wind, thud, make, say }: Sounds) {
  wind(.2, 6, { kind: "highpass", tone: [[0, 2600], [.5, 4000], [1, 3000]], loud: [[.15, .03], [.6, .05], [.95, .012]] }); make(TOUCH - .02, chime, .28, .05);
  wind(TOUCH + .1, 1, { kind: "highpass", tone: [[0, 1400], [1, 2900]], loud: [[.3, .15], [.8, .05]] }); make(3.1, FROSTS, .8, 0); BLOWS.forEach((b, i) => { make(CRACKS[i], b, .7 + .22 * i, [-.25, .3, 0][i]); thud(CRACKS[i], 72, 62, .16, .2 + .1 * i); });
  make(BREAK - .01, shatter, 1.4); thud(BREAK, 62, 48, .5, .5); wind(BREAK, 3, { kind: "highpass", tone: [[0, 1800], [.3, 3000], [1, 2500]], loud: [[.12, .14], [.6, .08], [.95, .01]], pan: [-.5, .5] });
  for (let i = 0; i < 16; i += 4) make(home(i), BLOWS[0], .22, Math.sin(i * Math.PI / 8) * .5); make(home(15), chime, .7, .1); say(471, 7.98, .9, 1);
}
export const glaceonEx: Movie = roomier({ end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, frost: 7, cut: 6, flake: 8 }, voices: [471], net: [80, 150], programs: { land: LAND, stones: STONE, arms: ARMS, glass: GLASS, crack: CRACK, crystal: CRYSTAL, flakes: FLAKE, figure: FIGURE, bits: BITS }, paint, score }, 0.5);
