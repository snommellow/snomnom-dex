// Giratina V, Lost Origin 186. It goes down into the world it was drawn in: a shaft of scribbles without an end, and something looks back out of it. Then it bursts out again and tears the picture with three claws, and the picture grows together.
import { bump, clamp, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, TOP = -170, END = 10.4, HOME = [355, 361], EYE = [360, 372], DOWN = 1.75, OUT = 5.08, CLAWS = [4.2, 4.48, 4.76];
const him = path(soften([[0, ...HOME, 1, 0], [1.2, ...HOME, 1, 0], [1.45, 348, 348, 1.05, -5], [DOWN, 352, 356, .84, 6], [2.05, 358, 370, .4, 26], [2.4, ...EYE, .1, 52], [2.7, ...EYE, .03, 60], [OUT - .15, ...EYE, .04, -34], [5.2, 362, 372, .24, -26], [5.42, 360, 368, .64, -12], [5.65, 353, 354, 1.03, -2], [5.9, 350, 353, 1.09, 1], [6.3, 354, 359, 1.03, 1], [6.9, ...HOME, 1, 0], [END, ...HOME, 1, 0]], .1));
const after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .09) : 0);

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 550, 470, 330], [1.5, 535, 465, 330], [2, 420, 400, 340], [2.6, 360, 375, 335], [3.5, 360, 372, 325], [4.2, 366, 372, 335], [5, 366, 372, 340], [5.8, 420, 400, 345], [6.6, 410, 400, 345], [7.6, 400, 390, 345]]
  : [[1.15, 520, 462, 430], [1.5, 500, 455, 440], [2, 410, 398, 560], [2.6, 362, 376, 540], [3.5, 360, 372, 500], [4.2, 364, 372, 560], [5, 364, 372, 585], [5.8, 366, 372, 655], [6.6, 366, 372, 645], [7.6, 366, 372, 655]], .3);
const quake = (t: number) => .16 * bump(t, 4.7, 5, 5.2, 5.5) + .5 * after(t, 5.62, 2.8) + CLAWS.reduce((n, at) => n + .28 * after(t, at, 4.5), 0);

const LAND = landOf(CARD, TOP, `uniform vec4 ring; uniform vec3 shaft, claws; uniform float go, eyes, heal, live;
/* A place far down: the same scribbles, all the way round and on and on. */
vec3 down(vec2 k, float wide, float speed, float turn_){
  float r=length(k), a=atan(k.x,-k.y)+turn_; float u=abs(mod(a/3.14159+1.,2.)-1.); float z=go*speed-log(max(r,1.)/wide)*.215; float v=abs(mod(z,2.)-1.);
  float lod=clamp(log2(300./max(r,1.)),0.,6.); return textureLod(L,vec2(.03+.94*u,.02+.96*v),lod).rgb;
}
/* How far it is torn there: x how wide, y how far from the middle of the tear, z on which side. */
vec3 tear(vec2 p, float i){ vec2 d=normalize(vec2(-.62,.78)), n=vec2(d.y,-d.x), c=vec2(372.+(i-1.)*132.,372.+(i-1.)*26.); vec2 q=p-c; float al=dot(q,d), ac=dot(q,n)+sin(al*.011)*16.+(ns(vec2(al*.045,i*9.))-.5)*15.; float now=i<.5?claws.x:i<1.5?claws.y:claws.z, far=mix(-460.,430.,now); float shape=smoothstep(-430.,-120.,al)*smoothstep(410.,90.,al)*smoothstep(far,far-110.,al); return vec3(shape*(1.-heal)*(i>.5&&i<1.5?40.:31.),ac,sign(ac)); }`, `
  vec2 q=p; vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/34.,2.))*ring.w; q-=k/max(r,1.)*w*24.;
  float hole=0., rim=0.; for(int i=0;i<3;i++){ vec3 t=tear(p,float(i)); float gap=t.x-abs(t.y); hole=max(hole,smoothstep(-.8,.8,gap)); rim=max(rim,smoothstep(-7.,-5.5,gap)*smoothstep(1.,-.4,gap)*smoothstep(1.,6.,t.x)); q.x-=-t.z*t.x*.8*exp(-max(abs(t.y)-t.x,0.)/95.); }
  /* Everything that is drawn there lives a little. */
  q+=env*(vec2(ns(p*.016+vec2(T*.6,0.)),ns(p*.016+vec2(5.,T*.6)))-.5)*(5.+live*14.);
  vec3 c=land(q); float lum=dot(c,vec3(.33)); vec2 cell=floor(q/27.); c*=1.+env*.5*smoothstep(.72,.95,sin(T*1.7+h1(cell)*40.))*smoothstep(.35,.7,lum);
  vec2 e=p-vec2(${EYE[0]}.,${EYE[1]}.); float er=length(e), ea=atan(e.y,e.x);
  float in_=0.; if(shaft.x>0.||hole>0.){
    /* The shaft opens with a torn edge, as paper has. */
    vec2 dir=e/max(er,1.); float edge=shaft.x*(1.+.24*(ns(dir*3.2+9.)-.5)+.14*(ns(dir*9.+3.)-.5)); in_=smoothstep(edge+1.2,edge-1.2,er); float lip=smoothstep(edge+9.,edge+7.,er)*(1.-in_)*step(1.,shaft.x);
    vec3 a=down(e,190.,1.,shaft.y), b=down(e,320.,1.55,-shaft.y*1.4+1.); float near=smoothstep(.2,.42,dot(b,vec3(.33))); vec3 deep=a*smoothstep(12.,215.,er)*.8; deep=mix(deep,b*smoothstep(60.,300.,er)*1.1,near*smoothstep(70.,190.,er));
    float dk=smoothstep(0.,1.,shaft.z); deep*=1.-dk*.62; deep=mix(deep,deep*vec3(1.35,.5,.62),dk*.7);
    /* Somebody looks out of it. */
    float sz=.55+.5*eyes; vec2 ey=vec2(abs(e.x)/sz-44.,0.); ey.y=e.y/sz+ey.x*.46-(ey.x*ey.x)*.006; float lid=smoothstep(1.,.86,length(ey/vec2(26.,9.5*max(.05,min(1.,eyes*1.6))))); float pup=smoothstep(3.6,2.6,abs(ey.x)); deep=mix(deep,mix(vec3(1.,.16,.12),vec3(1.,.74,.3),smoothstep(12.,2.,length(ey))),lid*step(.01,eyes)); deep*=1.-pup*lid*.9; deep+=vec3(.5,.04,.04)*exp(-dot(ey,ey)/420.)*min(eyes,1.)*.7;
    c=mix(c,vec3(.93,.9,.84)*(.8+.25*ns(p*.3)),lip); c=mix(c,deep,in_);
    c=mix(c,deep*1.15+vec3(.045,0.,.012),hole*(1.-in_));
  }
  c=mix(c,vec3(.93,.9,.84)*(.8+.25*ns(p*.3)),rim*(1.-in_)*smoothstep(1.,.8,heal)); c+=w*(.05+lum*.7)*vec3(1.,.5,.42);
  return c;`, "vec3(.07,.05,.07)");
/** Neck and head, the long back, three legs, and the arms out of its shoulders: two to the left, one high over it with a side arm, one round to the right that joins the high one, whose other hand is there too. */
const BODY = limbs([
  { way: [[400, 510, 75], [490, 510, 60], [560, 490, 50], [625, 505, 42]] },
  { way: [[400, 510, 75], [320, 490, 85], [250, 440, 80], [215, 350, 62], [235, 270, 50], [290, 190, 36]] },
  { way: [[335, 548, 38], [290, 580, 26], [240, 615, 16]], on: [1, 1] }, { way: [[265, 500, 38], [190, 520, 30], [112, 550, 15]], on: [1, 2] }, { way: [[235, 440, 40], [165, 452, 28], [70, 470, 14]], on: [1, 2] },
]);
/** On a layer of their own, for they pass in front of its back. The first is the shoulders they hang on. */
const ARMS = limbs([
  { way: [[400, 510, 75], [490, 510, 60], [560, 490, 50], [625, 505, 42]], front: .0001 },
  { way: [[465, 440, 34], [435, 385, 32], [385, 340, 32], [320, 345, 32], [255, 360, 30], [190, 348, 28], [122, 337, 18]], on: [0, 1] },
  { way: [[490, 435, 34], [490, 350, 36], [440, 285, 36], [370, 245, 34], [300, 216, 30], [230, 230, 28], [165, 265, 24], [135, 300, 15]], on: [0, 1] },
  { way: [[515, 430, 34], [525, 350, 36], [540, 270, 36], [510, 205, 36], [430, 185, 34], [345, 185, 32], [290, 152, 26], [242, 116, 15]], on: [0, 1] },
  { way: [[378, 180, 22], [372, 145, 18], [365, 104, 13]], on: [3, 5] },
  { way: [[530, 425, 28], [580, 375, 26], [610, 310, 26], [624, 245, 26], [585, 222, 24], [550, 222, 22]], on: [0, 1] },
  { way: [[518, 208, 30], [540, 165, 28], [500, 128, 24], [452, 114, 14]], on: [3, 3] },
]);
/** Every arm has a wave of its own that runs out to its tip, and trails behind what the body does; the back swings against the neck. */
const moves = (t: number, arms: boolean): Bend => {
  const env = lives(t, END), how = (late: number) => .62 + .5 * bump(t - late, 1.15, 1.7, 2.3, 2.9) + .75 * bump(t - late, 5, 5.5, 6.6, 7.8);
  return (of, j, s) => {
    const l = arms && of ? of + 4 : of;
    if (l === 0) return env * (.05 * Math.sin(t * 1.9 - s * 1.6) - .1 * bump(t, 5.35, 5.7, 6.1, 6.9) + .06 * bump(t, 1.15, 1.45, 1.6, 2));
    if (l === 1) return j ? env * how(s * .15) * .085 * Math.sin(t * 1.9 - 1 - s * 2.6) : 0;
    if (l < 5 || l === 8) return env * .16 * Math.sin(t * 2.3 - s * 1.5 + l * 1.7);
    const side = l === 9 ? 1 : -1, fling = bump(t - s * .22, 1.2, 1.55, 1.9, 2.5) - .8 * bump(t - s * .22, 5.15, 5.5, 5.75, 6.5);
    return env * (l === 9 ? .35 : 1) * ((.045 + .1 * s) * how(s * .3) * Math.sin(t * 2.15 - s * 3.1 + l * 1.3) + side * .07 * s * fling);
  };
};
const figure = (of: { glsl: string }) => figureOf([52, 83, 606, 556], `${of.glsl} uniform float dim, lit;`, ` p=limb(b);`, `
  float gold=smoothstep(.22,.42,c.r-c.b)*smoothstep(.45,.65,c.g), red=smoothstep(.3,.5,c.r-c.g); c.rgb=mix(c.rgb,c.rgb*vec3(.34,.2,.26),dim); c.rgb+=(gold*vec3(.3,.22,.08)+red*vec3(.34,.05,.02))*lit*(.6+.4*sin(T*6.+own.x*.03));`);
/* 0 a pearl as in the picture, 1 a line, 2 a scrap of the paper, 3 a star of four points. */
const BITS = bitsOf(`
  if(k.x<.5){ float r=length(q); e=fwidth(r)*1.4; a=smoothstep(1.,1.-e,r); b=mix(b*.45,b,smoothstep(.5,-.6,dot(q,vec2(.5,.8)))); b=mix(b,vec3(1.),smoothstep(.26+e,.26,length(q-vec2(-.34,-.36)))); b=mix(b,vec3(.03,.02,.05),smoothstep(.82-e,.82,r)); }
  else if(k.x<1.5){ float r=abs(q.y)-(1.-q.x*q.x)*k.y; e=fwidth(q.y); a=smoothstep(e,-e,r); }
  else if(k.x<2.5){ float g=atan(q.y,q.x), r=length(q)*(1.+.24*sin(g*2.+k.y*30.)+.16*sin(g*3.-k.y*17.)+.07*sin(g*7.+k.y*9.)); e=fwidth(r)*1.3; a=smoothstep(.8,.8-e,r); b=texture(L,fract(vec2(.1)+k.y*vec2(7.3,3.1))*.8+.1+q*.045).rgb*1.15; b=mix(b,vec3(.93,.9,.84),smoothstep(.68-e,.68,r)); }
  else { vec2 z=abs(q); float r=min(min(z.x*7.+z.y,z.y*7.+z.x),length(q)*4.4); e=fwidth(r); a=smoothstep(1.+e*.5,1.-e*.5,r); }`);
type Rgb = [number, number, number];
const PEARL: Rgb[] = [[1, .32, .16], [.98, .56, .2], [.2, .62, .86], [.86, .16, .16]], STAR: Rgb[] = [[1, 1, .95], [1, .82, .5], [.7, .9, 1]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = lives(t, END), [cx, cy] = EYE;
  if (!front) for (let i = 0; i < 40; i++) k.bit(45 + rnd(i) * 645, 45 + rnd(i + 1) * 810, 4 + 7 * rnd(i + 2), 0, ...STAR[i % 3], env * Math.max(0, Math.sin(t * (1.2 + rnd(i + 3)) + i * 2)) ** 3 * (1 - bump(t, DOWN, 2.2, 3.8, 4.1)), 3, 0);
  // It all flies past, on the way down.
  const deep = bump(t, 1.9, 2.4, 3.3, 3.8);
  if (deep > 0) for (let i = front ? 1 : 0; i < 150; i += 2) { const p = (t * (.55 + .35 * rnd(i + 10)) + rnd(i + 11)) % 1, a = rnd(i + 12) * 6.283 + t * .25, z = 26 + 620 * p * p * p, x = cx + Math.cos(a) * z, y = cy + Math.sin(a) * z, s = (2 + 24 * p * p) * (.4 + .8 * rnd(i + 13)), on = deep * ease(p, .05, .3); if (i % 6 < 2) k.bit(x, y, s * 1.8, a, ...STAR[i % 3], on * .7, 1, .05); else if (i % 6 < 4) k.bit(x, y, s * .8, 0, ...PEARL[i % 4], on, 0, 0); else k.bit(x, y, s * 1.2, t * 2 + i, 1, 1, 1, on, 2, rnd(i)); }
  // Out it comes, with scraps of the picture.
  const age = t - 5.2;
  if (age > 0 && age < 2.6) for (let i = front ? 1 : 0; i < 170; i += 2) { const old = age - rnd(i + 30) * .3, life = .9 + 1.1 * rnd(i + 31), p = old / life; if (old < 0 || p > 1) continue; const a = rnd(i + 32) * 6.283, d = 120 * rnd(i + 34) + (320 + 780 * rnd(i + 33)) * slow(old, 2.1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .9 + 120 * old * old; if (i % 8 < 4) k.bit(x, y, (6 + 20 * rnd(i + 35)) * ease(old, 0, .15) * (1 - ease(p, .7, 1)), old * 4 * (i % 4 < 2 ? 1 : -1) + i, 1, 1, 1, 1, 2, rnd(i + 36)); else if (i % 8 < 6) k.bit(x, y, (4 + 9 * rnd(i + 35)) * (1 - p), 0, ...PEARL[i % 4], 1, 0, 0); else k.bit(x, y, (6 + 12 * rnd(i + 35)) * (1 - p), i, ...STAR[i % 3], 1 - p, 3, 0); }
  // What the claws tear off.
  CLAWS.forEach((at, c) => { const age = t - at; if (age > 0 && age < 1.7) for (let i = front ? 1 : 0; i < 46; i += 2) { const n = i + c * 50, u = rnd(n + 60), old = age - u * .2, life = .7 + .8 * rnd(n + 61), p = old / life; if (old < 0 || p > 1) continue; const al = -330 + 640 * u, x = 372 + (c - 1) * 132 - .62 * al, y = 372 + (c - 1) * 26 + .78 * al, side = rnd(n + 62) < .5 ? -1 : 1, d = (90 + 330 * rnd(n + 63)) * slow(old, 2.4); k.bit(x + side * d * .78, y + side * d * .5 + 260 * old * old, (4 + 11 * rnd(n + 64)) * (1 - ease(p, .65, 1)), old * 5 * side + n, ...(i % 3 ? [1, 1, 1] as Rgb : PEARL[n % 4]), 1, i % 3 ? 2 : 0, rnd(n + 65)); } });
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, back, arms, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), [x, y, s, r] = him(t), late = t - 5.55;
  const wide = t < 3.2 ? 620 * ease(t, 1.5, 2.55) ** 1.5 : t < 4.4 ? 620 * (1 - ease(t, 3.3, 4.1)) ** 1.3 : 400 * bump(t, 4.98, 5.5, 5.75, 6.75), dark = ease(t, 2.4, 3.2) * (1 - ease(t, 5.3, 6.1));
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ring: late > 0 ? [355, 365, 60 + 860 * (1 - (1 - clamp(late / 1.2)) ** 2), .9 * Math.exp(-late * 1.9) * (1 - ease(late, .8, 1.2)) * ease(late, 0, .1)] : [355, 365, 0, 0], shaft: [wide > 1 ? wide : 0, .55 * (t - 1.5) * bump(t, 1.4, 2.6, 9, 9.5), dark], claws: CLAWS.map((at) => ease(t, at, at + .2)), go: 1.25 * ease(t, 1.4, 4) + (t - 1.4) * .13, eyes: (.15 + .85 * ease(t, 3.2, 4.8)) * ease(t, 2.85, 3.15) * (1 - ease(t, OUT, 5.3)), heal: ease(t, 5.9, 7.2), live: bump(t, 1.2, 1.7, 5.9, 7) });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  scatter(k, t, false); k.bits(bits);
  if (s > .045) for (const [it, H, of] of [[back, 3, BODY], [arms, 5, ARMS]] as const) k.net(it, { H, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y + Math.sin(t * 1.6) * 4 * env * Math.min(1, s), s, (r * Math.PI) / 180], squash: [1, 1], T: t, env, open: 0, alpha: (1 - whole) * ease(s, .045, .13), ...of.pose(moves(t, of === ARMS)), dim: 1 - ease(s, .1, .7), lit: .8 * bump(t, 5.3, 5.7, 6.8, 8) });
  scatter(k, t, true); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.4, { deep: true, kind: "lowpass", tone: [[0, 150], [.3, 260], [.45, 120], [1, 160]], loud: [[.1, .5], [.3, .9], [.6, .5], [.95, .06]] });
  wind(1.35, 1.4, { tone: [[0, 1500], [1, 180]], loud: [[.3, .42], [.8, .16]], q: 1.4 }); wind(1.5, 1, { deep: true, kind: "lowpass", tone: [[0, 520], [1, 90]], loud: [[.3, 1.2]] });
  for (let i = 0; i < 8; i++) wind(2.1 + i * .2, .34, { tone: [[0, 500 + 900 * rnd(i)], [1, 240]], loud: [[.3, .15]], q: 2.5, pan: [i % 2 ? -.7 : .7, 0] });
  for (const at of [2.9, 3.3, 3.95]) thud(at, 62, 40, .4, .8);
  wind(4.7, .95, { deep: true, kind: "lowpass", tone: [[0, 80], [1, 620]], loud: [[.93, 1.8]] });
  thud(5.55, 108, 30, 1.4, 1.1); wind(5.2, 1.5, { kind: "lowpass", tone: [[0, 3400], [.3, 1200], [1, 240]], loud: [[.04, .6], [.4, .2]] });
  for (const [i, at] of CLAWS.entries()) { wind(at - .02, .42, { tone: [[0, 3600], [.5, 1500], [1, 600]], loud: [[.12, .6], [.5, .16]], q: 1.1, pan: [-.4 + i * .4, -.4 + i * .4] }); thud(at + .02, 190, 60, .3, .5); }
  wind(5.95, 1.1, { kind: "lowpass", tone: [[0, 300], [1, 1300]], loud: [[.7, .22]] });
  say(487, 3.02, .3, .7); say(487, 5.5, .95, .88);
}
export const giratina: Movie = { end: END, card: CARD, art: ART, top: 40, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, fore: 5 }, voices: [487], net: [84, 78], programs: { home: REST, land: LAND, back: figure(BODY), arms: figure(ARMS), bits: BITS }, paint, score };
