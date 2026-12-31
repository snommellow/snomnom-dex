// Magikarp, Paldea Evolved 203. It tumbles down the falls, flops once, climbs all the way up again, and wakes the Gyarados that is drawn in the sky.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";

const CARD = { w: 734, h: 1021 }, ART = { x0: 30, y0: 28, x1: 702, y1: 868 }, END = 10.4;
const HOME = [352, 368], POOL = 800;

/* ---------- Where he is: x, y, size, and how far he is turned (nose up is less than 0) ---------- */
const him = path([
  [0, ...HOME, 1, 0], [.45, ...HOME, 1, 0], [.62, HOME[0], HOME[1] - 14, 1, -12], [.95, 372, 500, .8, 60], [1.3, 356, 660, .62, 190], [1.62, 340, 930, .55, 300],
  // One try, and not a good one.
  [2.05, 330, 940, .5, 318], [2.38, 338, 706, .55, 322], [2.55, 346, 690, .56, 372], [2.72, 354, 712, .56, 425], [3.0, 366, 940, .52, 455],
  // The one that counts: round the rock, over the edge and up into the sky.
  [3.72, 372, 940, .5, 668], [4.0, 392, 700, .6, 672], [4.28, 458, 580, .6, 684], [4.56, 428, 450, .6, 655], [4.85, 372, 300, .56, 668], [5.15, 352, 180, .46, 690], [5.5, 336, 132, .4, 712], [6.6, 334, 142, .4, 726], [6.85, 336, 172, .44, 770], [7.2, 346, 300, .8, 1010], [7.45, HOME[0], HOME[1] + 6, 1.05, 1086], [7.7, ...HOME, 1, 1080], [END, ...HOME, 1, 1080]]);
const wiggle = (t: number) => .25 * ease(t, .3, .5) + .5 * ease(t, .5, .7) - .35 * ease(t, 1.9, 2.1) + .6 * bump(t, 2.3, 2.45, 2.7, 2.9) + .5 * bump(t, 3.75, 3.9, 5, 5.4) - .22 * ease(t, 5, 5.4) - .1 * ease(t, 7.4, 8.8);
/** The times he goes through the water: where, and how hard. */
const SPLASH = [[1.5, 342, .8], [2.24, 332, .5], [2.86, 360, .6], [3.86, 380, 1.5]];
/** A place on him, from his middle, as it is on the card at that time. */
function on(t: number, dx: number, dy: number) { const [x, y, s, r] = him(t), a = (r * Math.PI) / 180; return [x + (dx * Math.cos(a) - dy * Math.sin(a)) * s, y + (dx * Math.sin(a) + dy * Math.cos(a)) * s]; }
/** Lightning: how bright it is. */
const BOLTS = [5.38, 5.56, 6.5], flash = (t: number) => BOLTS.reduce((n, b, i) => n + (t > b ? [.75, 1, .5][i] * Math.exp(-(t - b) * 6.5) * ease(t, b, b + .04) : 0), 0);
const wake = (t: number) => bump(t, 5.4, 5.85, 6.8, 7.9), roar = (t: number) => bump(t, 5.85, 6.05, 6.5, 6.8);

/* ---------- The camera ---------- */
const shots = (wide: number) => [[.8, 362, 400, 610], [1.2, 354, 600, 590], [1.62, 346, 715, 560], [2.45, 344, 722, 500], [3.1, 356, 735, 480], [3.72, 366, 738, 470], [4.05, 385, 690, 520], [4.55, 412, 470, 580], [4.95, 380, 270, 610], [5.4, wide < 1 ? 440 : 430, 190, 580], [6.3, wide < 1 ? 460 : 440, 180, 545], [6.8, 420, 200, 580], [7.3, 368, 350, 650], [7.8, 366, 372, 640], [8.1, 366, 372, 645]];
const quake = (t: number) => SPLASH.reduce((n, [at, , hard]) => n + (t > at ? hard * .5 * Math.exp(-(t - at) * 5) : 0), 0) + .5 * bump(t, 3.2, 3.7, 3.75, 3.95) + .8 * roar(t) + .7 * flash(t) + .7 * (t > 7.42 ? Math.exp(-(t - 7.42) * 5) : 0);

/* ---------- How it is drawn ---------- */
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel, hero; uniform vec3 cam; uniform vec4 ring; uniform float veil, T, env, dim, flash, wake, jaw, ink, whole, sheen, fast;
${NOISE}
const vec4 ART=vec4(30.,28.,702.,868.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
vec3 land(vec2 q){ vec2 u=inArt(q); float lod=max(0.,log2(cam.z/res.x*2.)); if(length(vel)<2.) return textureLod(L,u,lod).rgb; vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<5;i++) c+=textureLod(L,inArt(q+vel*((float(i)+.5+j*.8)/5.-.5)),lod).rgb; return c/5.; }
vec3 scene(vec2 p){
  vec2 q=p; vec3 m=texture(M,inArt(p)).rgb; float wet=m.g, gy=smoothstep(.05,.8,m.r);
  /* The one in the sky: it breathes, and its mouth opens. */
  q+=gy*wake*vec2(sin(T*1.7+p.y*.022)*5.,sin(T*1.25+p.x*.016)*7.); q.y-=jaw*gy*15.*smoothstep(148.,196.,p.y)*exp(-pow((p.x-512.)/46.,2.));
  /* Leaves and flowers stir. */
  float still=(1.-wet)*smoothstep(230.,300.,p.y); q+=env*still*(vec2(ns(p*.021+vec2(0.,T*.9)),ns(p*.021+vec2(5.,T*.9)))-.5)*7.;
  vec2 k=p-ring.xy; float r=length(k*vec2(1.,1.15)), w=exp(-pow((r-ring.z)/20.,2.))*ring.w; q-=normalize(k+.001)*w*13.;
  vec3 c;
  if(wet>.02&&env>0.){
    /* Its lines run down: the drawing itself goes along, twice, one taking over from the other. */
    vec2 dir=(texture(F,inArt(p)).rg*2.-1.); float a=30.*env, t=T*fast; float f0=fract(t), f1=fract(t+.5), b=abs(f0*2.-1.);
    vec3 one=land(q-dir*(f0-.5)*a), two=land(q-dir*(f1-.5)*a); vec3 run=mix(one,two,b); run=mix(run,max(one,two),.35*(1.-abs(b*2.-1.)));
    /* And light goes down over it. */
    float x=(p.x-(335.-.44*(p.y-500.)))/max(20.,200.+.25*(p.y-500.)); vec2 g=vec2(x*46.,p.y*.017-T*2.7); float low=smoothstep(440.,490.,p.y);
    float l=ns(g)*.65+ns(g*vec2(2.3,1.7)+11.)*.35; run+=vec3(.75,.97,1.)*smoothstep(.66,.8,l)*.6*length(dir)*env*low; run=mix(run,run*vec3(.55,.62,.85),smoothstep(.36,.2,l)*.6*env*low);
    c=mix(land(q),run,smoothstep(.02,.5,wet));
  } else c=land(q);
  vec3 f=texture(F,inArt(p)).rgb; float lum=dot(c,vec3(.3,.55,.15));
  /* Stars. */
  c*=1.+env*.55*step(p.y,430.)*(1.-wet)*(ns(vec2(p*.06)+vec2(T*1.7,0.))-.5)*2.;
  /* Dark but for what is near him, and the water. */
  vec2 e=(p-hero)/vec2(215.,190.); float lamp=exp(-dot(e,e)); c*=1.-dim*(1.-max(lamp*.95,wet*.62));
  /* It wakes: line by line, cold light runs through it. */
  float go=smoothstep(0.,.25,wake*1.5-length((p-vec2(520.,140.))*vec2(1.,.8))*.0016); vec3 cold=vec3(.42,.92,1.)*(lum*2.1+pow(lum,3.)*1.2); c=mix(c,cold,gy*go*wake*.8); c+=cold*gy*go*wake*.35*smoothstep(.55,.75,ns(vec2(p.x*.02-T*2.4,p.y*.02)));
  float i0=length((q-vec2(525.,121.))*vec2(1.,.8)), i1=length((q-vec2(550.,137.))*vec2(1.,.9)); c=mix(c,vec3(1.,.13,.08),smoothstep(5.,3.4,min(i0,i1))*wake);
  /* Lightning: its own bolts first, and then every line there is. */
  c*=1.+flash*1.05; c+=flash*f.b*vec3(1.,.95,.7)*1.1; c+=vec3(.8,.95,1.)*w*lum*1.4;
  return c;
}
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(367.,510.5), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d);
  vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w); vec3 print=texture(C,u).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p); a+=(h1(floor(p*2.4))-.5)*.03*env;
      /* The writing comes back as it was printed: from above, with an edge that is not quite straight. */
      float written=texture(M,inArt(p)).b*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05)); print=mix(a,print,max(written,whole));
    }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen);
    c=print;
  }
  if(on<1.){
    vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.55); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.05,.06,.12),z*.55,.7);
    float shade=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*shade; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on);
  }
  o=vec4(c,mix(veil,1.,on));
}`];
const FLY: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid, squash; uniform vec3 cam; uniform vec4 pose; uniform float bend, T, env; out vec2 u, w;
vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
void main(){
  u=a; vec2 p=vec2(190.,225.)+a*vec2(362.,320.), b=p;
  /* His tail beats, his fins row and his whiskers float along. */
  float t=smoothstep(318.,225.,b.x)*smoothstep(372.,338.,b.y); p=turn(p,vec2(296.,325.),sin(T*23.)*bend*.62*t);
  float l=smoothstep(446.,470.,b.y); p=turn(p,vec2(310.,452.),sin(T*23.-1.1)*bend*.42*l);
  float n=smoothstep(446.,500.,b.x)*smoothstep(330.,350.,b.y); p+=env*n*vec2(sin(T*5.+b.y*.03)*4.,sin(T*4.1+b.x*.03)*8.);
  float m=smoothstep(262.,215.,b.x)*smoothstep(378.,392.,b.y)*smoothstep(450.,436.,b.y); p+=env*m*vec2(sin(T*4.6+b.y*.03)*4.,sin(T*4.4+b.x*.03+2.)*8.);
  /* All of him goes from side to side. */
  p=turn(p,mid,sin(T*23.+.8)*bend*.13); p.y+=sin(T*23.-b.x*.017)*bend*7.;
  p-=mid; p*=squash*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H; uniform float T, alpha, flash, under, cold;
${NOISE}
void main(){
  vec4 c=texture(H,u); if(c.a<.004) discard; c.rgb*=1.+flash*.35; c.rgb=mix(c.rgb,c.rgb*vec3(.62,.85,1.12),cold);
  /* Below the water there is nothing to be seen of him. */
  float line=800.+(ns(vec2(w.x*.07,T*5.))-.5)*26.; c.a*=mix(1.,smoothstep(line+2.,line-2.,w.y),under);
  if(w.x<30.||w.x>702.||w.y<28.||w.y>868.) c.a=0.;
  o=vec4(c.rgb,c.a*alpha);
}`];
/* What flies about, in the ways the card is drawn: drops, scratched lines, stars and curls of foam. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o;
${NOISE}
void main(){
  if(w.x<30.||w.x>702.||w.y<28.||w.y>868.) discard;
  float a, e; vec3 b=c.rgb;
  if(k.x<.5){ vec2 z=q*vec2(1.,1.+.45*q.x); float r=length(z)+(ns(q*2.3+k.y*50.)-.5)*.3; e=fwidth(r); a=1.-smoothstep(.8-e,.8+e,r); vec2 i=q-vec2(.1,-.05); float in0=length(i*vec2(1.,1.7))+(ns(q*4.+k.y*9.)-.5)*.35; b=mix(vec3(.12,.42,.5),b,smoothstep(.2,.2+e+.05,in0)); }
  else if(k.x<1.5){ float r=abs(q.y)-(1.-q.x*q.x)*k.y; e=fwidth(q.y); a=smoothstep(e,-e,r); }
  else if(k.x<2.5){ vec2 z=abs(q); float r=min(z.x*7.+z.y,z.y*7.+z.x); r=min(r,length(q)*4.2); e=fwidth(r); a=smoothstep(1.+e*.5,1.-e*.5,r); }
  else { float r=length(q), n=ns(q*2.2+k.y*50.)*.24, g=atan(q.y,q.x); float turn=(g+3.14159)/6.28318, line=abs(r-mix(.24,.72,turn)-n*.5)-.2*smoothstep(0.,.25,turn)*smoothstep(1.02,.55,turn)*(.6+n*2.); e=fwidth(q.x)*1.5; a=smoothstep(e,-e,line)*step(.03,turn); a=max(a,smoothstep(.17+e,.17-e,length(q-vec2(-.2,-.03)))); }
  o=vec4(b*c.a*a,c.a*a);
}`];

const drop = (k: Kit, x: number, y: number, size: number, turn: number, a: number, i: number) => k.bit(x, y, size, turn, .96, 1, 1, a, 0, rnd(i));
const HUES: [number, number, number][] = [[1, 1, 1], [.62, .95, 1], [1, .86, .35], [1, .55, .75], [.6, 1, .75]];
/** All that flies about, behind him or before him. */
function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = ease(t, .5, 1) * (1 - ease(t, 8.3, 9.2));
  // Spray where the falls come down, all the time.
  for (let i = front ? 1 : 0; i < 90; i += 2) { const p = (t * (.75 + rnd(i) * .6) + rnd(i + 1)) % 1, x = 205 + rnd(i + 2) * 290, up = 26 + 50 * rnd(i + 3); if (rnd(i + 4) < .72) drop(k, x + (rnd(i + 5) - .5) * 60 * p, 842 - Math.sin(p * Math.PI) * up, (2 + 4 * rnd(i + 6)) * (1 - p * .4), i + t, env * Math.min(1, (1 - p) * 4) * Math.min(1, p * 6), i); else k.bit(x, 846 - p * 16, (7 + 9 * rnd(i + 7)) * Math.sin(p * Math.PI), rnd(i) * 1.6 - .8 + p * .8, .93, 1, 1, env, 3, rnd(i + 8)); }
  if (!front) for (let i = 0; i < 40; i++) { const p = (t * (.8 + rnd(i + 70) * .6) + rnd(i + 71)) % 1, x = 400 + rnd(i + 72) * 145; drop(k, x + (rnd(i + 73) - .5) * 40 * p, 452 - Math.sin(p * Math.PI) * 24 + p * p * 60, 1.4 + 2.6 * rnd(i + 74), i + t, env * Math.min(1, (1 - p) * 4), i); }
  // Drops that go down with the water, over the lower fall.
  if (!front) for (let i = 0; i < 46; i++) { const p = (t * (.55 + rnd(i + 100) * .4) + rnd(i + 101)) % 1, y = 480 + p * p * 350 + p * 20, u = rnd(i + 102), x = 335 - .44 * (y - 500) + u * (200 + .25 * (y - 500)); k.bit(x, y, 9 + 16 * rnd(i + 103) * (.4 + p), Math.atan2(1, -.44 + .25 * u), .85, .98, 1, .8 * env * Math.sin(p * Math.PI), 1, .035); }
  // He goes through the water.
  SPLASH.forEach(([at, x, hard], n) => { for (let i = front ? 1 : 0; i < 150 * hard; i += 2) {
    const id = i + n * 311, age = t - at - rnd(id) * .07, life = .55 + rnd(id + 1) * .75; if (age < 0 || age > life) continue;
    const a = (rnd(id + 2) - .5) * 2.1, v = (190 + 430 * rnd(id + 3)) * Math.sqrt(hard), X = x + Math.sin(a) * v * age * .62 + (rnd(id + 4) - .5) * 130, Y = POOL + 10 - Math.cos(a) * v * age + 640 * age * age, p = age / life, fade = 1 - ease(p, .75, 1), kind = rnd(id + 5);
    if (Y > POOL + 34) continue;
    if (kind < .7) drop(k, X, Y, (2.5 + 7 * rnd(id + 6) * Math.sqrt(hard)) * (1 - p * .45), age * 5 + id, fade, id); else if (kind < .86) { const vx = Math.sin(a) * v * .62, vy = -Math.cos(a) * v + 1280 * age; k.bit(X, Y, 14 + 22 * rnd(id + 6), Math.atan2(vy, vx), .8, .97, 1, fade, 1, .06); } else k.bit(X, Math.min(Y, POOL + 20), (8 + 15 * rnd(id + 6)) * (1 - p * .6), id + age * 2, .95, 1, 1, fade, 3, rnd(id + 7));
  } });
  // What he throws up on his way through the falls, and what still drips from him over them.
  for (let i = front ? 1 : 0; i < 260; i += 2) {
    const born = i < 60 ? .62 + (i / 60) * .85 : 3.86 + ((i - 60) / 200) * 1.65, age = t - born, life = .35 + rnd(i + 500) * .55; if (age < 0 || age > life) continue;
    const s = him(born)[2], [x, y] = on(born, (rnd(i + 501) - .6) * 170, (rnd(i + 502) - .5) * 180), p = age / life, vx = (rnd(i + 503) - .5) * 190, vy = i < 60 ? -60 - 120 * rnd(i + 504) : 40 + 120 * rnd(i + 504), fade = 1 - ease(p, .65, 1);
    if (rnd(i + 505) < .7) drop(k, x + vx * age, y + vy * age + 330 * age * age, (2 + 5.5 * rnd(i + 506)) * Math.sqrt(s) * (1 - p * .4), i + age * 6, fade, i); else k.bit(x + vx * age, y + vy * age + 330 * age * age, 10 + 18 * rnd(i + 506), Math.atan2(vy + 660 * age, vx), .82, .98, 1, fade, 1, .05);
  }
  // Under the water: only bubbles.
  if (!front) for (let i = 0; i < 26; i++) { const born = 3.02 + rnd(i + 700) * .75, age = t - born, life = .4 + .3 * rnd(i + 701); if (age < 0 || age > life) continue; const p = age / life; k.bit(368 + (rnd(i + 702) - .5) * 80, 832 - p * 34, (3 + 7 * rnd(i + 703)) * Math.sin(p * Math.PI), i, .95, 1, 1, 1, 3, rnd(i)); }
  // Stars.
  if (!front) for (let i = 0; i < 46; i++) { const x = 40 + rnd(i + 800) * 650, y = 60 + rnd(i + 801) * 330, s = Math.max(0, Math.sin(t * (1.6 + rnd(i + 802) * 1.8) + i * 2.4)), c = HUES[i % 5]; k.bit(x, y, (3 + 8 * rnd(i + 803)) * s, 0, ...c, env * .9 * s * (Math.abs(x - 330) > 95 || y < 60 ? 1 : 0), 2, 0); }
  // Its eyes.
  const w = wake(t); if (!front && w > 0) for (const [x, y, s] of [[525, 121, 17], [550, 137, 19]]) k.bit(x + Math.sin(t * 1.7 + y * .022) * -5 * w, y + Math.sin(t * 1.25 + x * .016) * -7 * w, s * (.42 * w + .5 * roar(t)), .1, 1, .3, .2, w, 2, 0);
  // It roars: scratches fly out of its mouth. And he lands in his place, and they fly from him.
  const rays = (at: number, long: number, x: number, y: number, r0: number, r1: number, n: number, seed: number, hue: (i: number) => number) => { const p = (t - at) / long; if (p <= 0 || p >= 1) return; for (let i = 0; i < n; i++) { const a = (i + rnd(i + seed)) / n * Math.PI * 2, q = clamp(p * 1.35 - rnd(i + seed + 1) * .35), r = r0 + (r1 - r0) * (1 - (1 - q) ** 2.4) * (.7 + .5 * rnd(i + seed + 2)); k.bit(x + Math.cos(a) * r, y + Math.sin(a) * r * .9, (18 + 46 * rnd(i + seed + 3)) * Math.sin(Math.PI * Math.min(1, q + .08)), a, ...HUES[hue(i)], q > 0 ? 1 - ease(q, .7, 1) : 0, 1, .035); } };
  if (!front) { for (let n = 0; n < 3; n++) rays(5.9 + n * .2, .75, 514, 172, 26, 330, 34, 900 + n * 50, () => 1); rays(7.42, .8, HOME[0], HOME[1], 120, 330, 84, 1100, (i) => (i % 3 ? 0 : 2)); }
  if (t > 7.42) for (let i = front ? 1 : 0; i < 130; i += 2) { const age = t - 7.42 - rnd(i + 1300) * .05, life = .7 + rnd(i + 1301) * .8; if (age < 0 || age > life) continue; const a = rnd(i + 1302) * Math.PI * 2, v = 150 + 330 * rnd(i + 1303), slow = (1 - Math.exp(-age * 2.4)) / 2.4, p = age / life; drop(k, HOME[0] + Math.cos(a) * (105 + v * slow), HOME[1] + Math.sin(a) * (95 + v * slow) + 190 * age * age, (2.4 + 6 * rnd(i + 1304)) * (1 - p * .5), i + age * 4, 1 - ease(p, .6, 1), i); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, shot } = k, { land, flyer, bits } = k.programs;
  const was = shot(t - .012), now = shot(t + .012), env = ease(t, .3, .9) * (1 - ease(t, 8.5, 9.4)), vel = [(now[0] - was[0]) * .6 * env, (now[1] - was[1]) * .6 * env], whole = t < .3 ? 1 : t > 9.55 ? ease(t, 9.55, 9.8) : 1 - ease(t, .3, .42);
  const [x, y, size, r] = him(t), F = flash(t), W = wake(t), dim = .62 * ease(t, 1.2, 2) * (1 - ease(t, 4.3, 5)) + .24 * ease(t, 3, 3.6) * (1 - ease(t, 3.84, 3.94)) + .6 * bump(t, 4.8, 5.3, 6.7, 7.5), late = t > 7.42 ? t - 7.42 : -1;
  const ring = late >= 0 ? [...HOME, 90 + 620 * (1 - (1 - clamp(late / 1)) ** 2), Math.exp(-late * 2.6) * (1 - ease(late, .7, 1))] : [514, 172, 20 + 520 * (((t - 5.9) / .34) % 1), .5 * roar(t)];
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, hero: [x, Math.min(y, POOL)], dim, flash: F, wake: W, jaw: roar(t), ink: t < 4 ? 1 - ease(t, .3, .85) : ease(t, 8.3, 9.5), whole, sheen: t > 9.4 ? mix(-.35, 1.7, ease(t, 9.4, 10.35)) : -9, fast: 1.55, ring });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  scatter(k, t, false); k.bits(bits);
  // Longer the faster he goes, and flat for a moment where he lands.
  const a = him(t - .02), b = him(t + .02), v = Math.hypot(b[0] - a[0], b[1] - a[1]) / .04, long = Math.min(.16, v / 5200) * (t < 7.2 ? 1 : 0), land2 = late >= 0 ? Math.sin(late * 17) * Math.exp(-late * 6) * .11 : 0;
  k.net(flyer, { H: 3, cam, res, mid: HOME, pose: [x, y + Math.sin(t * 2.6) * 4 * bump(t, 5.4, 5.9, 6.5, 6.8) + Math.sin(t * 2.2) * 5 * bump(t, 7.7, 8.1, 8.4, 9.2), size, (r * Math.PI) / 180], squash: [1 + long + land2, 1 - long * .7 - land2], bend: wiggle(t), T: t, env, flash: F, cold: .45 * W * (1 - ease(t, 6.7, 7.1)), under: ease(t, 1.3, 1.4) * (1 - ease(t, 4.02, 4.1)), alpha: 1 - whole });
  scatter(k, t, true); k.bits(bits);
}

/** What is heard, and when. */
function score({ wind, say }: Sounds) {
  // The falls: near below, far up in the sky.
  wind(.2, 9.4, { kind: "lowpass", tone: [[0, 500], [.13, 2400], [.4, 2100], [.5, 900], [.6, 600], [.75, 1500], [1, 300]], loud: [[.12, .2], [.4, .22], [.52, .07], [.66, .06], [.76, .14], [.9, .07]], q: .3 });
  wind(.2, 9.2, { deep: true, kind: "lowpass", tone: [[0, 200], [1, 200]], loud: [[.13, .5], [.4, .55], [.52, .12], [.66, .12], [.76, .3], [.95, .05]] });
  for (const [at, , hard] of [...SPLASH, [7.42, 0, .9]]) { wind(at - .02, .5 + hard * .35, { kind: "bandpass", tone: [[0, 900], [.15, 2600], [1, 700]], loud: [[.04, .55 * hard], [.3, .22 * hard]], q: .4 }); wind(at - .02, .3, { deep: true, kind: "lowpass", tone: [[0, 500], [1, 120]], loud: [[.06, 1.5 * hard], [.5, .4 * hard]] }); }
  wind(3.9, 1.5, { tone: [[0, 500], [.6, 1500], [1, 500]], loud: [[.3, .28], [.8, .1]], q: .6 });
  for (const [i, at] of BOLTS.entries()) { const how = [.8, 1, .5][i]; wind(at, .16, { kind: "highpass", tone: [[0, 1800], [1, 900]], loud: [[.05, .4 * how], [.4, .1 * how]] }); wind(at + .04, 1.9, { deep: true, kind: "lowpass", tone: [[0, 900], [.2, 300], [1, 80]], loud: [[.03, 1.7 * how], [.25, .8 * how], [.6, .4 * how]] }); }
  say(130, 5.88, .75, .86); say(129, 2.42, .4, 1.08); say(129, 7.5, .8, 1);
}

export const magikarp: Movie = { end: END, card: CARD, art: ART, top: 40, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, flow: 5 }, voices: [129, 130], net: [72, 64], programs: { land: LAND, flyer: FLY, bits: BITS }, paint, score };
