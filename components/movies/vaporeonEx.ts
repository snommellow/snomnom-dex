// Vaporeon ex, Prismatic Evolutions 149. It looks at itself in the pool, dives, and is gone; only its reflection is still there, and swims on by itself. The pool has risen and lies still, a black mirror before the great window. Then the moon goes by behind the glass, wakes pane after pane and wave after wave, and out of its own reflection Vaporeon leaps back.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, cutsOf, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11.4, DIVE = 1.9, HIT = 2.53, LEAP = 7, POOL = 797, MIRROR = 436;
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
/** Where each stone was printed, and its colour. */
const STONES = [[513, 365.6, .34, .59, .35], [56.9, 333.8, .54, .54, .47], [78.2, 293.5, .47, .59, .69], [125.9, 274.5, .66, .56, .43], [200.3, 264.8, .64, .63, .35], [294.8, 266.3, .59, .48, .61], [388, 278.7, .38, .38, .46], [461.5, 302.6, .55, .64, .68], [504.1, 326.1, .6, .46, .61], [488, 379.1, .73, .31, .27], [455.4, 384.2, .19, .44, .62], [400.1, 394.7, .33, .59, .62], [154.8, 375.8, .54, .52, .57], [106.1, 358.6, .69, .46, .28], [79.4, 357.2, .77, .34, .53]];
/** How high the water stands, in dots of the card. */
const level = path(soften([[1, POOL], [2.75, POOL], [3.75, MIRROR], [6.6, MIRROR], [7.05, MIRROR - 20], [7.7, 690], [8.3, POOL], [END, POOL]], .22));
/** The moon: how dark it is for it, and where it stands behind the glass. */
const night = (t: number) => ease(t, 2.6, 3.9) * (1 - ease(t, LEAP - .05, LEAP + .7)), moon = (t: number) => mix(-60, 830, ease(t, 4.15, 7.15) * .55 + clamp((t - 4.15) / 3) * .45);
/** Waves of glass: how high they stand over the water. */
const swell = (t: number) => bump(t, 4.9, 6.7, 7.1, 8);
/** How its reflection swims in the mirror, upside down under the line of the water: by from right to left, in again from the right, and there it comes to rest where it will leap: how far along, how far round. */
const swims = (t: number) => bump(t, 3.2, 3.5, 6, 6.6);
const by = path([[3.3, 1040, .1], [3.8, 690, .17], [4.4, 250, .12], [5.05, -360, .2]]), again = path(soften([[4.65, 1080, .18], [5.3, 660, .17], [5.9, 400, .08], [6.35, 332, .01], [6.6, 330, 0], [END, 330, 0]], .14));
/** The place of its reflection: x, y, how far round. */
const mirrored = (t: number): number[] => { const [x, turn] = (t < 4.9 ? by : again)(t); return [x, level(t)[0] + 6 + 5 * swims(t) * (1 + Math.sin(t * 4.4)) + 26 * bump(t, 6.3, 6.85, 6.88, LEAP) - 90 * ease(t, LEAP - .08, LEAP + .12), turn]; };
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = lives(t), late = (i * 7 % 15) * .03, lv = level(Math.min(t, LEAP))[0];
  // They fall in after it, and float on the mirror in a long row; when it leaps they are flung up, and come down where they were.
  const down = ease(t, HIT + .15 + late, HIT + 1 + late), up = ease(t, LEAP + .02 + late * .4, LEAP + .24 + late * .4), home = ease(t, LEAP + .55 + late, 8.95 + late * .5), fx = 52 + 45 * ((i * 4) % 15), fy = lv - 7 + 5 * Math.sin(t * 1.9 + fx * .03), on = down * (1 - home), lit = ease(moon(t), fx - 50, fx + 20), age = Math.max(0, t - LEAP - late * .4), high = up * (1 - home) * (285 * Math.sin(Math.min(1.5, age * 3.2)) + 26 * (i % 4));
  return [mix(x, fx + 24 * Math.sin(i * 2.1) * up, on) + env * 2.5 * Math.sin(t * 1.2 + i), mix(y, fy - high, on) + env * (1 - on) * 4 * Math.sin(t * 1.5 + i * 1.3) - 70 * Math.sin(Math.PI * down) * (1 - up), mix(1, .72, on), env * .05 * Math.sin(t * 1.1 + i * 2.2) + on * (.34 * Math.sin(t * 1.5 + fx * .05) + 1.2 * up * (1 - home) * Math.sin(age * 4 + i)), 1, 1 - .85 * down * (1 - Math.max(lit, up)), .55 * bump(moon(t), fx - 50, fx + 20, fx + 40, fx + 150) * down * (1 - up) + .35 * bump(t, LEAP, LEAP + .12, LEAP + .2, LEAP + .8), i < 2 || (i > 9 && i < 13) ? (on > .02 && on < .999 || down > .5 && on > .02 ? 1 : 0) : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 292, 470, 215], [1.9, 300, 500, 285], [2.35, 318, 520, 300], [2.85, 330, 660, 290], [3.5, 335, 530, 300], [4.4, 315, 535, 270], [5.6, 330, 525, 285], [6.7, 345, 500, 300], [7.2, 340, 440, 302], [9.3, 350, 450, 302]]
  : [[1.2, 292, 455, 320], [1.9, 320, 470, 520], [2.35, 335, 480, 600], [2.85, 340, 640, 560], [3.6, 345, 535, 610], [4.4, 325, 540, 540], [5.6, 345, 510, 600], [6.7, 360, 455, 650], [7.25, 364, 385, 655], [9.3, 367, 358, 655]], .32);
const quake = (t: number) => .3 * (t > LEAP ? Math.exp(-(t - LEAP) * 3) * ease(t, LEAP, LEAP + .08) : 0);

const EDGE = "float edge(float x){ return water.x+water.y*(3.*sin(x*.017+T*1.5)+2.*sin(x*.041-T*2.1)); }";
const LAND = landOf(CARD, 30, `uniform vec4 water, lune; uniform float hit, swell_;
uniform sampler2D O;
${EDGE}
/* A row of glass waves; y is where the water stands. */
vec4 row(vec2 p, float y, float at){ vec2 u=(p-vec2(at,y-72.))/vec2(1040.,259.); vec4 c=texture(O,u); return vec4(c.rgb,c.a*step(0.,u.y)*smoothstep(.98,.5,u.y)*step(0.,u.x)*step(u.x,1.)); }
/* The place by night: the moon behind the glass, a flat disc, and what it has woken keeps its light. */
vec3 nightly(vec3 c, vec2 p){ float l=dot(c,vec3(.3,.55,.15)); vec3 dim=mix(c,vec3(l),.45)*vec3(.17,.23,.43)+vec3(.0,.006,.03); float woke=smoothstep(lune.y+30.,lune.y-60.,p.x+34.*(ns(p*.03)-.5))*lune.z, in_=smoothstep(88.,92.,p.x)*smoothstep(652.,648.,p.x)*step(p.y,798.); dim=mix(dim,c*vec3(.62,.72,.95)+vec3(.0,.01,.04),woke*mix(.35,1.,in_));
  float d=length(p-vec2(lune.y,338.-.0006*(lune.y-367.)*(367.-lune.y))); float disc=smoothstep(55.,53.,d), ring=smoothstep(3.2,1.6,abs(d-54.)); vec3 pane_=mix(c*.55+vec3(.52,.52,.44),vec3(1.,.98,.86),.35); dim=mix(dim,pane_,disc*in_*(.55+.45*smoothstep(.1,.35,l))); dim=mix(dim,vec3(1.,.97,.82),ring*in_*.7*step(.12,l)); dim+=c*vec3(.75,.82,.95)*exp(-max(0.,d-53.)/62.)*(1.-disc)*mix(.25,.85,in_); return dim; }`, `
  float y=edge(p.x), up=smoothstep(795.,770.,water.x), under=smoothstep(-.8,.8,p.y-y)*up, deep=clamp((p.y-y)/300.,0.,1.); vec2 q=p;
  /* The pool itself is never quite still. */
  float pool=smoothstep(799.,806.,p.y)*(1.-up); q.x+=env*pool*(4.*sin(p.y*.16-T*2.6)+2.*sin(p.y*.09+T*1.7));
  vec3 c=land(q); c=mix(c,nightly(c,q),lune.x);
  { float d=length(vec2(p.x-335.,(p.y-832.)*3.1)); for(int i=0;i<4;i++){ float z=hit*250.-float(i)*52., on=smoothstep(5.,3.,abs(d-z))*step(1.,z)*smoothstep(1.7,.3,hit-float(i)*.12)*step(803.,p.y)*(1.-up); c=mix(c,i%2==0?vec3(.86,.97,1.):vec3(.4,.75,.85),on*.85); } }
  /* The mirror: the window upside down, drawn together towards us, broken into long flat lenses. */
  if(under>0.){ float k=(p.y-y), band=sin(k*.11+2.4*sin(p.x*.012+T*.7)-T*1.3)+.6*sin(k*.27-p.x*.02+T*1.9); vec2 r=vec2(p.x+(1.5+k*.035)*band*2.2,y-k*1.25); vec3 m=textureLod(L,inLand(r),.6).rgb; m=mix(m,nightly(m,r),lune.x); m=m*mix(vec3(.62,.74,.86),vec3(.34,.46,.64),deep)+vec3(.0,.012,.035);
    float lens=smoothstep(.0,.03,fwidth(k))*smoothstep(1.28,1.36,band)*smoothstep(4.,30.,k); m=mix(m,m*1.25+vec3(.05,.11,.16),lens*.6); m=mix(m,vec3(.02,.03,.09),smoothstep(.07,.03,abs(band-1.3))*.45*smoothstep(4.,30.,k)); c=mix(c,m,under);
    float line=smoothstep(2.6,1.2,abs(k)); c=mix(c,mix(vec3(.5,.75,.92),vec3(1.),.4),line*up*.9); }
  /* Waves of glass stand up before the window; they have their colours from the moon. */
  if(swell_>.01){ float y1=y+150.-128.*swell_, y2=y+190.-120.*swell_; vec4 far=row(vec2(734.-p.x,p.y),y1,-150.-50.*sin(T*.6)), near=row(p,y2,-170.+60.*sin(T*.7+1.)); float woke=max(smoothstep(lune.y+50.,lune.y-50.,p.x),1.-lune.x);
    float lf=dot(far.rgb,vec3(.3,.5,.2)), ln=dot(near.rgb,vec3(.3,.5,.2)); vec3 cf=mix(vec3(lf)*vec3(.22,.3,.52),far.rgb*vec3(.72,.8,.95),woke), cn=mix(vec3(ln)*vec3(.25,.33,.56),near.rgb*1.04,woke); float there=step(y-90.,p.y)*smoothstep(0.,.25,swell_); c=mix(c,cf,far.a*there); c=mix(c,cn,near.a*there); }
  return c;`, "vec3(.12,.2,.36)");
/** A crown of glass water, that stands on `G.y`. */
const CROWN: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 G; out vec2 u, w; void main(){ u=a*.5+.5; w=vec2(G.x+a.x*.5*G.z,G.y+(a.y*.5-.5)*G.w); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float alpha; void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y>872.) discard; o=vec4(c.rgb,c.a*alpha*smoothstep(1.,.86,u.y)); }`];
/** How it goes in: how far down, and how far round. */
const dive = path(soften([[0, 0, 0], [DIVE, 0, 0], [2.06, 16, .01], [2.3, -84, -.05], [2.48, -36, -.02], [2.76, 270, .05], [3.1, 780, .07], [END, 780, .07]], .07));
const STONE = stonesOf(15, [4, 4], [84, 110]);
const BODY = limbs([
  { way: [[330, 800, 70], [350, 690, 85], [385, 600, 95], [330, 545, 80]] },
  { way: [[292, 520, 46], [292, 470, 78], [290, 390, 82], [292, 280, 70], [292, 180, 60]], on: [0, 3], front: 2 },
  { way: [[225, 500, 40], [150, 470, 56], [90, 425, 44], [34, 408, 34]], on: [1, 1], front: 2.6 }, { way: [[362, 495, 40], [420, 480, 50], [468, 445, 30], [510, 430, 18]], on: [1, 1], front: 2.6 },
  { way: [[470, 560, 60], [540, 555, 56], [575, 480, 44], [560, 390, 42], [560, 320, 36], [570, 295, 30]], on: [0, 2], front: 2.4 },
  { way: [[572, 290, 24], [560, 250, 44], [545, 212, 40]], on: [4, 5], front: 1.4 }, { way: [[580, 298, 22], [625, 325, 40], [668, 365, 28]], on: [4, 5], front: 1.4 },
  { way: [[495, 620, 50], [515, 690, 46], [545, 720, 40]], on: [0, 2] }, { way: [[490, 690, 26], [492, 750, 26], [500, 765, 26]], on: [7, 1] },
]);
const moves = (t: number): Bend => {
  const env = lives(t), sway = (d: number, v = 1.4) => Math.sin(t * v - d), up = bump(t, LEAP - .05, LEAP + .2, 7.9, 9.1), ring = t > LEAP ? Math.sin((t - LEAP) * 7) * Math.exp(-(t - LEAP) * 1.8) * ease(t, LEAP, LEAP + .15) : 0, look = bump(t, .95, 1.4, 1.65, 2.15), low = bump(t, DIVE, 2.06, 2.1, 2.3), fall = bump(t, 2.15, 2.45, 2.85, 3.2), still = bump(t, 3.3, 4, 6.4, 7), see = bump(t, 4.6, 5.3, 6.1, 6.9), coil = bump(t, 6.3, 6.85, 6.9, LEAP + .05), swim = swims(t);
  return (l, j, s) => {
    const fin = env * (.04 + .06 * s) * sway(1.6 + s * 2, 1.9) + .09 * still * Math.sin(t * 2.2 - s * 2.2) + .2 * up * (1 - s * .5) + .1 * ring - .14 * low + .3 * fall * (1 - s * .4) - .16 * coil + .2 * swim * Math.sin(t * 5.2 - s * 2);
    if (l === 0) return env * .008 * sway(s) + still * .025 * Math.sin(t * 1.7 - s * 2) + .03 * coil + swim * .09 * Math.sin(t * 4.4 - s * 2);
    if (l === 1) return j ? 0 : env * .03 * sway(1.2) + .13 * look + .11 * see * Math.sin((t - 4.6) * 1.9) + .06 * ring - .07 * up + .1 * low - .1 * fall + .1 * coil;
    if (l === 2) return fin;
    if (l === 3) return -fin;
    if (l === 4) return env * (.02 + .04 * s) * sway(s * 2.6, 1.5) + .07 * still * Math.sin(t * 1.9 - s * 3) - .07 * up * s + .07 * ring + .08 * low - .15 * fall * (1 - s * .5) - .07 * coil + .17 * swim * Math.sin(t * 4.4 - 1.5 - s * 3);
    if (l === 5 || l === 6) return env * .08 * sway(3 + s, 1.6) + .15 * ring;
    return env * .01 * sway(l) + still * .07 * Math.sin(t * 2.1 + l) + swim * .2 * Math.sin(t * 4.4 + l);
  };
};
/** `melt`: whether it ends at the pool, how dark it is, whether it is only the reflection, how much light is in it. */
const FIGURE = figureOf([30, 131, 645, 710], `uniform vec4 melt, water, lune; uniform float ink; ${BODY.glsl}`, ` p=limb(b); { float k=max(0.,790.-b.y); p.x+=melt.z*(1.5+k*.015)*(1.1*sin(k*.06-T*1.3+b.x*.006)+.6*sin(k*.13+T*1.9)); }
`, `
  float y=water.x+water.y*(3.*sin(w.x*.017+T*1.5)+2.*sin(w.x*.041-T*2.1)), up=smoothstep(795.,770.,water.x);
  if(melt.x>0.&&w.y>790.) c.a*=smoothstep(mix(960.,808.,melt.x),mix(950.,797.,melt.x),w.y);
  /* Standing in front of the risen water it is cut off where the water begins. */
  if(melt.z<.5) c.a*=1.-up*smoothstep(-1.,1.,w.y-y)*melt.w;
  float l=dot(c.rgb,vec3(.3,.55,.15));
  if(melt.z>.5){ c.a*=smoothstep(-1.,1.,w.y-y); float k=w.y-y, band=sin(k*.11+2.4*sin(w.x*.012+T*.7)-T*1.3)+.6*sin(k*.27-w.x*.02+T*1.9); float woke=smoothstep(lune.y+50.,lune.y-70.,w.x+30.*sin(own.y*.03)); vec3 dim=mix(c.rgb,vec3(l),.35)*vec3(.43,.56,.82)+vec3(.0,.015,.05); c.rgb=mix(dim,c.rgb*vec3(.8,.9,1.03),woke); c.rgb=mix(c.rgb,c.rgb*1.2+vec3(.04,.09,.13),smoothstep(1.28,1.36,band)*.5); c.rgb=mix(c.rgb,vec3(.02,.03,.09),smoothstep(.07,.03,abs(band-1.3))*.4); c.rgb*=1.-.35*clamp(k/340.,0.,1.); }
  else { c.rgb=mix(c.rgb,c.rgb*vec3(.42,.52,.8),melt.y); }
  c.rgb+=c.rgb*max(0.,melt.w-1.)*(.14+.2*sin(own.x*.07+own.y*.05+T*5.));${WRITTEN}`);
/** The bubbles of the card (0 to 5), its drop (6) and its splash (7), and four of its sparkles (8 to 11). */
const BITS = cutsOf(4, 3), ROUND = [5, 1, 5, 2, 6, 0, 5, 4];

/** Where it stands while it leaps, and how free a place is of its face: nothing flies over that. */
function leap(t: number): number[] { const up = Math.max(0, t - LEAP + .06), hang = Math.sin(clamp(up / 1.7) * Math.PI); return [mix(322, 330, ease(up, 0, 1.2)), mix(MIRROR + 620, POOL, 1 - Math.exp(-up * 6.5)) - 120 * hang * hang, 1, mix(-.2, 0, ease(up, .05, 1.3))]; }
function free(t: number): (x: number, y: number) => number { const [x0, y0, , r] = leap(t), dx = -38, dy = 472 - POOL, fx = x0 + dx * Math.cos(r) - dy * Math.sin(r), fy = y0 + dx * Math.sin(r) + dy * Math.cos(r); return (x, y) => ease(Math.hypot(x - fx, y - fy), 74, 112); }
function scatter(k: Kit, t: number) {
  k.clear(); const lv = level(t)[0], calm = 1 - ease(t, END - 2.9, END - 2.1);
  // Nothing goes over the face of the reflection.
  const [mx, my, mr] = mirrored(t), hx = mx - 38 * Math.cos(mr) - 182 * Math.sin(mr), hy = my - 38 * Math.sin(mr) + 182 * Math.cos(mr), shy = (x: number, y: number) => ease(Math.hypot(x - hx, y - hy), 72, 108);
  // The splash where it goes in.
  for (let i = 0; i < 110; i++) { const age = t - HIT - .3 * rnd(i); if (age < 0) continue; const y = POOL - (330 + 520 * rnd(i + 2)) * age + 700 * age * age; if (y < Math.min(POOL, lv)) k.bit(335 + 230 * (rnd(i + 1) - .5) + 620 * (rnd(i + 1) - .5) * age, y, 5 + 11 * rnd(i + 3) ** 2, 0, 1, 1, 1, 1, ROUND[i % 8], 0); }
  // Bubbles hang before the window, as on the card, and rise; the moon is in them too.
  for (let i = 0; i < 26; i++) { const born = 3.2 + 2.2 * rnd(i + 10), age = t - born, x = 50 + 630 * rnd(i + 12) + 10 * Math.sin(age * 1.4 + i), y = lv - 24 * age - 6, lit = .4 + .6 * ease(moon(t), x - 60, x + 30); if (age < 0) continue; k.bit(x, y, (6 + 13 * rnd(i + 14) ** 2) * ease(age, 0, .4), 0, lit, lit, lit, (1 - ease(t, LEAP, LEAP + .3)) * ease(age, 0, .3), i % 6, 0); }
  // A string of bubbles comes off it where it swims, darker where the moon has not been.
  if (t > 3.4 && t < 7) for (let i = 0; i < 44; i++) { const age = (t * .9 + rnd(i + 120)) % 1, born = t - age / .9, late = i % 2 > 0; if (late ? born < 4.8 || born > 6.2 : born < 3.4 || born > 4.95) continue; const [bx] = (late ? again : by)(born), x = bx + 190 + 210 * (rnd(i + 121) - .5), y = lv + 60 + 190 * rnd(i + 122) - 60 * age, lit = .42 + .55 * ease(moon(t), x - 60, x + 30); if (y > lv + 14) k.bit(x, y, (4 + 9 * rnd(i + 123) ** 2) * ease(age, 0, .12) * (1 - ease(age, .6, 1)), 0, lit, lit, lit, 1, i % 6, 0); }
  // Where the moon is, light lies on the water.
  for (let i = 0; i < 40; i++) { const life = .7 + .6 * rnd(i + 70), n = Math.floor((t + rnd(i + 71) * 3) / life), age = t + rnd(i + 71) * 3 - n * life, id = i + n * 61, d = 260 * rnd(id + 72) ** 1.4, x = moon(t - age) + (rnd(id + 73) - .5) * (60 + .5 * d); if (x < 40 || x > 694) continue; k.bit(x, lv + 8 + d, shy(x, lv + 8 + d) * (7 + 9 * rnd(id + 74)) * Math.sin(age / life * Math.PI), 0, 1, 1, 1, night(t) * ease(t, 4.2, 4.8), 8 + id % 4, 0); }
  const age = t - LEAP;
  if (age > 0) {
    const from = MIRROR - 10, clear = free(t);
    // Jets of water, each a string of drops along one bow.
    for (let j = 0; j < 17; j++) { const a = -1.571 + (j - 8) * .165 + .05 * (rnd(j + 90) - .5), v = 620 + 330 * rnd(j + 91), x0 = 330 + (j - 8) * 30; for (let n = 0; n < 8; n++) { const s = age - n * .042 - .05 * rnd(j + 92); if (s < 0 || s > 1.1) continue; const y = from + Math.sin(a) * v * s + 620 * s * s; if (y > 860) continue; const x = x0 + Math.cos(a) * v * s; k.bit(x, y, clear(x, y) * (16 - n * 1.5) * (.6 + .6 * rnd(j + n * 7)) * ease(s, 0, .08) * (1 - ease(s, .6, 1.1)) * (n ? 1 : 1.5), n ? 0 : Math.atan2(Math.cos(a) * v, -(Math.sin(a) * v + 1240 * s)) + (Math.sin(a) * v + 1240 * s > 0 ? 3.1416 : 0), 1, 1, 1, 1, n ? ROUND[(j * 3 + n) % 8 % 4] : 6, 0); } }
    for (let i = 0; i < 120; i++) { const life = 1.1 + 1 * rnd(i + 30), p = age / life; if (p > 1) continue; const a = -1.571 + 2.7 * (rnd(i + 31) - .5), v = 320 + 800 * rnd(i + 32), d = slow(age, 1.6) * v, x = 330 + 330 * (rnd(i + 33) - .5) + Math.cos(a) * d, y = from + Math.sin(a) * d + 600 * age * age; k.bit(x, y, clear(x, y) * (6 + 15 * rnd(i + 34) ** 2) * ease(age, 0, .06) * (1 - ease(p, .7, 1)), ROUND[i % 8] === 6 ? Math.cos(a) * .8 : 0, 1, 1, 1, 1, ROUND[i % 8], 0); }
    for (let i = 0; i < 36; i++) { const born = .3 + 1.6 * rnd(i + 60), s = age - born; if (s < 0 || s > .8) continue; const x = 60 + 620 * rnd(i + 61), y = 190 + 420 * rnd(i + 62); k.bit(x, y, clear(x, y) * (10 + 13 * rnd(i + 63)) * Math.sin(s / .8 * Math.PI), 0, 1, 1, 1, calm, 8 + i % 4, 0); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, crown, figure, bits } = k.programs, { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), lv = level(t)[0], water = [lv, ease(POOL - lv, 6, 90) * (1 + 2.4 * bump(t, LEAP - .05, LEAP + .15, 7.6, 8.2)), 0, 0], lune = [night(t), moon(t), ease(t, 4.1, 4.5), 0], all = STONES.map((_, i) => stone(i, t));
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, O: 6, hit: Math.max(0, t - HIT), res, cam, T: t, env, vel, open: 0, ink, whole, sheen, water, lune, swell_: swell(t) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 15);
  const him = (more: Record<string, number | number[]>) => k.net(figure, { H: 3, M: 1, cam, res, T: t, env, open: 0, ink, squash: [1, 1], face: 1, alpha, water, lune, ...BODY.pose(moves(t)), ...more });
  const crowns = (at: number, x: number, y: number, w: number, h: number) => { const on = t - at; if (on > 0 && on < 1.1) k.many(crown, { F: 7, res, cam, alpha: alpha * (1 - ease(on, .8, 1.1)), G: [x, y, w * (.72 + .4 * slow(on, 5)), h * ease(on, 0, .2) * (1 - ease(on, .32, 1.1))] }, 1); };
  // In the water there is still somebody: its reflection swims by in the mirror, comes back, and gathers itself.
  for (const way of [by, again]) if (way === by ? t > 3.3 && t < 5.05 : t > 4.65 && t < LEAP + .2) { const [x, turn] = way(t); him({ mid: [330, POOL], squash: [1, -.56], pose: [x, mirrored(t)[1], 1, turn], melt: [0, 0, 1, 1], alpha: alpha * (1 - ease(t, LEAP - .02, LEAP + .2)) }); }
  gem(0);
  if (t < 3.2) { const [down, turn] = dive(t); him({ mid: [330, POOL], pose: [330, POOL + down, 1, turn], melt: [ease(t, 2.15, 2.45), 0, 0, 0] }); }
  else if (t > LEAP - .06) {
    crowns(LEAP - .06, 320, lv + 50, 660, 330);
    // And out of it, a long bow through the air; it comes down on its one paw as on the card.
    him({ mid: [330, POOL], pose: leap(t), melt: [0, 0, 0, 1 + bump(t, LEAP, LEAP + .2, 7.8, 8.8)] });
  }
  gem(1); crowns(HIT - .04, 335, POOL + 26, 430, 300);
  scatter(k, t); if (whole <= 0) k.bits(bits, { B: 8 });
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 10.6, { kind: "lowpass", tone: [[0, 500], [.28, 300], [.4, 190], [.62, 900], [1, 380]], loud: [[.1, .07], [.35, .1], [.5, .07], [.63, .28], [.95, .03]] });
  for (let i = 0; i < 20; i++) { const at = HIT + .1 + .8 * rnd(i + 80), f = 500 + 700 * rnd(i + 81); thud(at, f, f * 1.7, .09, .08 + .08 * rnd(i)); }
  thud(HIT, 170, 60, .5, .55); wind(HIT - .03, .9, { kind: "lowpass", tone: [[0, 4200], [.4, 1800], [1, 500]], loud: [[.05, .45], [.4, .18]] });
  // Water rises, and is still.
  wind(2.8, 1.3, { deep: true, kind: "lowpass", tone: [[0, 260], [.6, 700], [1, 180]], loud: [[.6, .8], [.95, .1]] });
  // Its reflection swims by, and comes back.
  wind(3.4, 1.5, { kind: "lowpass", tone: [[0, 220], [.5, 480], [1, 220]], loud: [[.5, .2]], pan: [.8, -.8] }); wind(4.95, 1.5, { kind: "lowpass", tone: [[0, 220], [.5, 520], [1, 220]], loud: [[.5, .22]], pan: [.8, 0] });
  // Glass, very softly, while the moon goes by.
  for (let i = 0; i < 9; i++) wind(4.4 + i * .27, .7, { kind: "bandpass", tone: [[0, 1500 + 130 * ((i * 5) % 7)], [1, 1500 + 130 * ((i * 5) % 7)]], loud: [[.3, .05], [.7, .02]], q: 14, pan: [-.7 + i * .16, -.6 + i * .16] });
  wind(4.9, 2.1, { deep: true, kind: "lowpass", tone: [[0, 160], [.9, 900]], loud: [[.85, 1]] });
  thud(LEAP, 130, 42, 1, .75); wind(LEAP - .05, 2, { kind: "lowpass", tone: [[0, 5600], [.3, 3000], [1, 480]], loud: [[.04, .65], [.35, .32], [.8, .05]] }); say(134, LEAP + .1, .9, 1);
}
export const vaporeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, waves: 6, crown: 7, bits: 8 }, voices: [134], net: [130, 140], programs: { land: LAND, stones: STONE, crown: CROWN, figure: FIGURE, bits: BITS }, paint, score };
