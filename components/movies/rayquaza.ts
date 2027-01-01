// Rayquaza VMAX, Evolving Skies 218. All of it goes the way its head goes: out past you, between the rocks, up into a storm, and down again. Then it tears the storm open.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, bitsOf, frame, HOME as REST, landOf, layHome, lives, slow, soften } from "./hand";

const CARD = { w: 734, h: 1024 }, TOP = -300, END = 10.2, ROAR = 6.72, LONG = 1185.75, WIDE = 170, JOINTS = 40;
/** The line it lies along on the card, from the tip of its tail to its snout. */
const LINE = [[118, 146], [156, 167], [195, 188], [237, 200], [281, 203], [325, 205], [368, 202], [412, 200], [452, 215], [458, 254], [420, 267], [376, 259], [333, 254], [290, 259], [253, 283], [233, 321], [238, 364], [262, 401], [298, 427], [337, 445], [379, 460], [420, 475], [463, 485], [506, 491], [550, 496], [592, 509], [630, 530], [668, 552]];
/** The way it flies: the same line, once round through everything, and the same line again. The third is how near it is. */
const HOME = LINE.map(([x, y]) => [x, y, 1]), ROUTE = [...HOME, [742, 590, 1.12], [830, 620, 1.35], [960, 600, 1.6], [1050, 480, 1.4], [1010, 330, .9], [860, 240, .66], [720, 215, .56], [610, 262, .53], [530, 345, .51], [430, 372, .49], [330, 318, .47], [262, 236, .46], [180, 206, .46], [92, 262, .47], [60, 360, .48], [120, 440, .49], [235, 430, .5], [330, 330, .51], [398, 190, .53], [470, 40, .55], [590, -80, .62], [640, -190, .68], [520, -262, .74], [360, -236, .8], [250, -170, .86], [120, -60, .93], [70, 80, .98], [110, 220, 1], [185, 340, 1], ...HOME.slice(18)];
/** Close points on it, with how much of its own length lies before each. */
const WAY = (() => {
  const out: number[][] = [], n = ROUTE.length; let far = 0;
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [ROUTE[Math.max(0, i - 1)], ROUTE[i], ROUTE[i + 1], ROUTE[Math.min(n - 1, i + 2)]]; for (let j = 0; j < 14; j++) { const f = j / 14, p = [0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)), last = out.at(-1); if (last) far += Math.hypot(p[0] - last[0], p[1] - last[1]) / ((p[2] + last[2]) / 2); out.push([...p, far]); } }
  const last = out.at(-1)!, e = ROUTE[n - 1]; out.push([...e, far + Math.hypot(e[0] - last[0], e[1] - last[1])]); return out;
})();
const START = WAY[(HOME.length - 1) * 14][3], STOP = WAY.at(-1)![3], after = (joint: number) => WAY[joint * 14][3];
function spot(far: number): number[] { if (far <= 0) return WAY[0]; let a = 0, b = WAY.length - 1; if (far >= WAY[b][3]) { const e = WAY[b], d = WAY[b - 4], l = Math.hypot(e[0] - d[0], e[1] - d[1]), o = far - e[3]; return [e[0] + (e[0] - d[0]) / l * o, e[1] + (e[1] - d[1]) / l * o, 1]; } while (b - a > 1) { const m = (a + b) >> 1; if (WAY[m][3] <= far) a = m; else b = m; } const p = (far - WAY[a][3]) / Math.max(1e-6, WAY[b][3] - WAY[a][3]); return [0, 1, 2].map((i) => mix(WAY[a][i], WAY[b][i], p)); }
/** Where its snout is by then. */
const track = path(soften([[0, START], [1.05, START], [1.38, START - 26], [1.75, START + 240], [2.1, after(33)], [2.6, after(37)], [3.15, after(41)], [3.85, after(45)], [4.6, after(50)], [5.2, after(54)], [5.62, after(56)], [6.1, STOP - 230], [6.7, STOP], [END, STOP]], .16));
const head = (t: number) => track(t)[0];
/** All its joints, as they lie then: x, y, how near. */
function body(t: number): number[][] { const h = head(t), rest = t < 3 ? 1 - ease(t, 1, 1.4) : ease(t, 6.2, 7), env = lives(t, END); return Array.from({ length: JOINTS }, (_, i) => { const s = i / (JOINTS - 1), fly = spot(h - LONG * (1 - s)), lie = spot(START - LONG * (1 - s)), down = ease(t, 5.75 + (1 - s) * .4, 6.7 + (1 - s) * .35), [x, y, z] = [0, 1, 2].map((k) => mix(fly[k], lie[k], down)), go = mix(1, .5, rest) * env; return [x + Math.sin(t * 2.2 - s * 9) * 4 * go * z, y + Math.cos(t * 2.4 - s * 8) * 6.5 * go * z, z]; }); }

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 520, 440, 335], [1.5, 515, 440, 325], [1.8, 480, 420, 345], [2.3, 520, 330, 345], [3, 480, 330, 340], [3.6, 280, 310, 335], [3.95, 300, 285, 335], [4.65, 480, 0, 345], [4.9, 400, -120, 345], [5.2, 215, -40, 345], [5.45, 210, 110, 345], [5.75, 230, 270, 345], [6.1, 370, 400, 345], [6.6, 470, 420, 345], [7.2, 480, 415, 345], [7.7, 450, 410, 345]]
  : [[1.15, 520, 450, 470], [1.5, 540, 460, 430], [1.8, 500, 420, 600], [2.3, 470, 300, 640], [3, 440, 300, 620], [3.6, 330, 300, 560], [3.95, 330, 285, 570], [4.65, 415, -10, 580], [4.9, 390, -160, 580], [5.2, 330, -60, 590], [5.45, 325, 90, 590], [5.75, 330, 250, 600], [6.1, 370, 360, 620], [6.6, 420, 375, 640], [7.2, 420, 360, 655], [7.7, 410, 350, 655]], .3);
const quake = (t: number) => .25 * bump(t, 1.4, 1.65, 2, 2.4) + .15 * bump(t, 5.2, 5.6, 6.1, 6.6) + .7 * (t > ROAR ? Math.exp(-(t - ROAR) * 1.9) : 0);
const STRIKES = [4.6, 5.35, ROAR + .12, ROAR + .62], flash = (t: number) => STRIKES.reduce((n, at) => n + (t > at ? Math.exp(-(t - at) * 3.6) * ease(t, at, at + .14) * .75 : 0), 0);

const LAND = landOf(CARD, TOP, `uniform vec4 ring; uniform vec3 eye; uniform float storm, clear_, mist_, flash, sun;
vec4 cloud(vec2 p, float cover){ vec2 z=p*vec2(.0042,.0066)+vec2(T*.05,0.); float d=fb(z+(fb(z*1.7+3.)-.5)*.6); return vec4(vec3(smoothstep(.3,.7,fb(z*1.6+vec2(0.,.4)))),smoothstep(.62-cover*.42,.7-cover*.42,d)); }
/* Banks of cloud, one before another, each with a round drawn top. */
vec4 banks(vec2 p, float up){ vec3 o=vec3(.2,.235,.36); vec2 n2=vec2(fb(p*.021+vec2(T*.12,0.)),fb(p*.021+vec2(4.,T*.1)))-.5; vec2 n3=vec2(ns(p*.13),ns(p*.13+9.))-.5; float grain_=fb(p*vec2(.03,.05)+n2*2.)-.5;
  for(int i=5;i>=0;i--){ float f=float(i), W_=100.+f*18., x=p.x+n2.x*46.+n3.x*7.+T*(8.+f*8.)*(mod(f,2.)<.5?1.:-1.)+f*431., y0=-300.+f*122.+(1.-up)*(-260.-f*70.)+sin(x*.006+f)*30., y=p.y+n2.y*46.+n3.y*7.-y0; if(y<-W_*1.7) continue; float d=-1e3, l=0.;
    for(int s=0;s<2;s++){ float w=s==0?W_:W_*.55, a=x+float(s)*37., c0=floor(a/w); for(int n=-1;n<=1;n++){ float c=c0+float(n), r=w*(.62+.3*h1(vec2(c,f+float(s)*9.))); vec2 k=vec2(a-(c+.4+.2*h1(vec2(c,f+3.)))*w,y+(s==0?0.:w*.6)-22.*h1(vec2(c,f+5.))); float e=r-length(k); l+=exp(-dot(k,k)/(r*r)*1.6)*clamp(.5-k.y/r*.75-k.x/r*.3,0.,1.2); d=max(d,e); } }
    d=max(d,y); float a=smoothstep(-2.,3.,d); if(a<.001) continue; float lit=smoothstep(.25,.95,l*.62+grain_*.5)*smoothstep(170.,-30.,y); vec3 c=mix(mix(vec3(.23,.27,.41),vec3(.33,.38,.53),f/5.),mix(vec3(.47,.53,.68),vec3(.68,.73,.84),f/5.),lit); c+=exp(-d/7.)*.07+grain_*.05; o=mix(o,c,a); if(a>.99) break; }
  float end=330.+30.*sin(p.x*.02+T*.3)+36.*(ns(p*.02+T*.2)-.5); return vec4(o,smoothstep(end,end-150.,p.y)); }`, `
  vec3 m=mask(p); vec2 q=p; vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/34.,2.))*ring.w; q-=k/max(r,1.)*w*34.;
  /* The trees stir, and more so when it goes by. */
  float low=smoothstep(240.,330.,p.y); q+=env*low*(vec2(ns(p*.03+vec2(T*1.2,0.)),ns(p*.03+vec2(5.,T*1.2)))-.5)*(6.+w*20.);
  vec3 c=land(q); float lum=dot(c,vec3(.3,.55,.15));
  /* The sun comes down between the rocks. */
  float a_=p.x*.92+p.y*.42; c+=env*sun*vec3(1.,.95,.72)*smoothstep(.52,.8,ns(vec2(a_*.013,T*.16))*.7+ns(vec2(a_*.034,T*.25))*.3)*(.07+lum*.2)*smoothstep(900.,60.,p.y);
  /* A sea of mist lies in the valley, and moves. */
  float far=exp(-pow(length((p-eye.xy)*vec2(1.,1.5))/(40.+150.*eye.z),2.)), gone=smoothstep(clear_-90.,clear_+30.,r); vec4 f=cloud(vec2(p.x*.8+T*36.,p.y*1.7+40.*sin(p.x*.008)),.62); float lay=smoothstep(330.,640.,p.y+34.*sin(p.x*.011+T*.5)); float fog=lay*(.34+.62*f.a)*(1.-far*.8)*mist_*mix(1.,gone,step(1.,clear_)); c=mix(c,mix(vec3(.62,.71,.82),vec3(.95,.97,1.),f.r*.75+.2),fog*.93);
  /* The storm, and how it is torn open. */
  vec4 s1=banks(p,storm); float over=(1.-m.g); float edge=smoothstep(clear_-50.,clear_+70.,r+(ns(p*.018+T)-.5)*110.); if(clear_<1.) edge=1.;
  c=mix(c,c*vec3(.42,.47,.66),storm*edge*.85); c=mix(c,s1.rgb,s1.a*over*edge*min(1.,storm*1.8));
  c+=storm*edge*min(flash,1.)*(vec3(.8,.6,.85)*(.05+.16*s1.r*s1.a)+c*.34); c+=vec3(1.,.93,.75)*smoothstep(70.,0.,abs(r-clear_))*step(1.,clear_)*(1.-smoothstep(500.,900.,clear_))*.4*over;
  c+=(1.-storm*edge)*min(flash,1.)*c*.16;
  return c+vec3(.72,1.,.86)*w*(.16+lum*.4);`, "vec3(.1,.13,.17)");
const DRAGON: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 P[${JOINTS}]; uniform float roar; out vec2 u, w, own; out float near;
vec3 at(float s){ float f=clamp(s,0.,1.)*${JOINTS - 1}.; int i=min(int(f),${JOINTS - 2}); float t=f-float(i); vec3 b=P[i].xyz, c=P[i+1].xyz, z=i>0?P[i-1].xyz:2.*b-c, d=i<${JOINTS - 2}?P[i+2].xyz:2.*c-b; return .5*(2.*b+(c-z)*t+(2.*z-5.*b+4.*c-d)*t*t+(3.*b-z-3.*c+d)*t*t*t); }
void main(){ float s=1.-a.y, n=(a.x*2.-1.)*${WIDE}.; u=vec2(s,a.x); own=vec2(s*${LONG},n); vec3 c=at(s), d=at(s+.012)-at(s-.012); vec2 g=normalize(d.xy+1e-5);
  n+=roar*15.*smoothstep(1040.,1180.,own.x)*smoothstep(6.,34.,n)-roar*7.*smoothstep(1040.,1180.,own.x)*smoothstep(4.,-24.,n);
  vec2 p=c.xy+vec2(-g.y,g.x)*n*c.z; w=p; near=c.z; vec2 v=(p-cam.xy)/cam.z*2.; gl_Position=vec4(v.x,-v.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, own; in float near; out vec4 o; uniform sampler2D H, M; uniform float T, env, open, alpha, storm, flash, power;
void main(){
  if(w.x<30.||w.x>704.||w.y>872.||(open<.5&&w.y<30.)) discard; vec4 c=texture(H,u); if(c.a<.004) discard; vec3 m=texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb*step(30.,w.y);
  /* Far off it goes behind the rocks, and pales. */
  c.a*=1.-m.b*smoothstep(.5,.42,near); /* Its tail is always behind the tree. */ c.a*=1.-m.g*smoothstep(800.,740.,own.x); c.rgb=mix(c.rgb,vec3(.6,.69,.8)*mix(1.,.6,storm),smoothstep(.75,.25,near)*.32);
  c.rgb*=mix(vec3(1.),vec3(.62,.66,.86),storm*.7); c.rgb+=c.rgb*flash*.5;
  /* Its marks shine, one after another from the tail to the head. */
  float yel=smoothstep(.12,.3,min(c.r,c.g)-c.b)*smoothstep(.55,.75,c.r); float run=exp(-pow((own.x-power*1500.)/110.,2.)); c.rgb+=(yel*.9+.35)*run*vec3(1.,.85,.35)*step(.001,power); float rim=smoothstep(.98,.45,c.a); c.rgb+=rim*vec3(.6,.1,.4)*(.25+run);
  o=vec4(c.rgb,c.a*alpha);
}`];
/* The pink strokes that come down all over the valley: they are printed there. */
const STROKE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, from, to; uniform vec3 cam; uniform float thick; out vec2 q, w; void main(){ q=a; vec2 d=normalize(to-from), p=mix(from,to,a.y*.5+.5)+vec2(-d.y,d.x)*a.x*thick*3.; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; out vec4 o; uniform float how, down; void main(){ if(w.x<30.||w.x>704.) discard; float x=abs(q.x)*3., y=q.y*.5+.5; float a=smoothstep(1.,.75,x), g=exp(-x*x*.7)*.45; float on=step(y,down)*how; vec3 c=mix(vec3(1.,.42,.72),vec3(1.,.93,.97),smoothstep(.75,.35,x)); o=vec4(c*max(a,g),max(a,g*.5))*on; }`];
const BITS = bitsOf(`
  if(k.x<.5){ float r=abs(q.y)-(1.-q.x*q.x)*k.y; e=fwidth(q.y); a=smoothstep(e,-e,r); }
  else if(k.x<1.5){ vec4 z=texture(O,vec2((floor(k.y*2.99)+q.x*.5+.5)/3.,q.y*.5+.5)); a=z.a; b*=z.rgb*1.08; }
  else if(k.x<2.5){ float r=length(q)+(ns(q*2.1+k.y*50.)-.5)*.6; a=smoothstep(.95,.45,r); b=mix(c.rgb*vec3(.74,.79,.88),c.rgb,smoothstep(.3,-.5,q.y+(ns(q*3.+k.y*9.)-.5)*.7)); }
  else { vec2 z=q*vec2(1.,2.1); float r=length(z)+z.x*z.y*.3; e=fwidth(r); a=smoothstep(.9,.9-e*1.4,r); b*=.75+.35*step(0.,q.y); }`, "uniform sampler2D O;", true);

function scatter(k: Kit, t: number, front: boolean, joints: number[][]) {
  k.clear(); const env = lives(t, END);
  // Leaves in the wind; many of them when it goes off, and when it roars.
  for (let i = front ? 1 : 0; i < 80; i += 2) { const fast = 60 + 130 * rnd(i), x = 20 + ((rnd(i + 1) * 720 + t * fast) % 720), y = 120 + rnd(i + 2) * 700 + Math.sin(t * 2 + i) * 22, big = front && i % 16 === 1; k.bit(x, y, big ? 11 : 2.6 + 3.4 * rnd(i + 3), t * (2 + rnd(i) * 3) + i, ...([[.5, .68, .3], [.72, .82, .42], [.32, .52, .3]] as [number, number, number][])[i % 3], env * (big ? .7 : .95), 3, 0); }
  for (const [at, x0, y0, n] of [[1.42, 420, 450, 110], [ROAR, 560, 520, 150]]) for (let i = front ? 1 : 0; i < n; i += 2) { const age = t - at - rnd(i + 20) * .15, life = .7 + rnd(i + 21); if (age < 0 || age > life) continue; const a = rnd(i + 22) * 6.283, d = 40 + 170 * rnd(i + 25) + (200 + 600 * rnd(i + 23)) * slow(age, 1.7); k.bit(x0 + Math.cos(a) * d, y0 + Math.sin(a) * d * .7 + 90 * age * age, (3 + 6 * rnd(i + 24)) * ease(age, 0, .2), age * 5 + i, ...((i % 2 ? [.6, .78, .36] : [.4, .6, .32]) as [number, number, number]), 1 - ease(age / life, .6, 1), 3, 0); }
  // It draws the mist along behind it, and the wind off its back.
  if (t > 1.4 && t < 6.7) for (let i = front ? 1 : 0; i < 150; i += 2) { const age = ((t * (1 + rnd(i + 40) * .6) + rnd(i + 41)) % 1) * .9, born = t - age; if (born < 1.45 || born > 6.4) continue; const s = .1 + .85 * rnd(i + 42), [x, y, z] = spot(head(born) - LONG * (1 - s)), on = Math.sin(age / .9 * Math.PI), a = rnd(i + 43) * 6.283; if (i % 5 < 2 && born > 2 && z < .6) k.bit(x + Math.cos(a) * 34 * z, y + Math.sin(a) * 34 * z + 10 * age, (22 + 44 * rnd(i + 44)) * z * (.5 + age), i, .93, .96, 1, .5 * on, 2, rnd(i)); }
  // The red clouds of the card, that turn where its horn is.
  if (t > 6.45 && t < 8.7) { const [x, y] = joints[JOINTS - 7]; for (let i = 0; i < 8; i++) { const on = bump(t, 6.5 + i * .03, 7.3, 7.7, 8.6), a = i * .785 + t * (1.7 + .2 * (i % 2)), Y = Math.sin(a), light = front ? 1 : .9; if (Y > 0 !== front) continue; k.bit(x + Math.cos(a) * (150 + 46 * (i % 2)), y - 150 + Y * 40 + (i % 2) * 92 - 40, (58 + 24 * rnd(i + 3)) * on, Math.atan2(Math.cos(a) * .27, -Math.sin(a)), light, light, light, 1, 1, rnd(i)); } }
  // Sparks where the strokes come down.
  STRIKES.forEach((at, j) => { const age = t - at; if (age < 0 || age > .8) return; const x = strikeAt(j); for (let i = front ? 1 : 0; i < 26; i += 2) { const id = i + j * 40, life = .3 + .5 * rnd(id), a = -Math.PI * rnd(id + 1), d = (160 + 380 * rnd(id + 2)) * slow(age, 3); if (age < life) k.bit(x + 20 + Math.cos(a) * d, 610 + Math.sin(a) * d + 260 * age * age, 9 + 16 * rnd(id + 3), a, 1, .62, .85, 1 - age / life, 0, .07); } });
}
const strikeAt = (j: number) => [130, 610, 90, 655][j];

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, dragon, stroke, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), J = body(t), open = ease(t, 1.1, 1.45) * (1 - ease(t, 7.6, 8.1)), age = t - ROAR, F = flash(t), storm = bump(t, 3.7, 4.9, 7.4, 8.5);
  const mouth = [634, 540], ring = age > 0 ? [...mouth, 20 + 1000 * (1 - (1 - clamp(age / 1.3)) ** 2), 1.2 * Math.exp(-age * 1.7) * (1 - ease(age, .95, 1.3))] : [0, 0, 0, 0], H = J[JOINTS - 1], mid = J[JOINTS >> 1];
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open, ink, whole, sheen, ring: age > 0 ? ring : [...mouth, 0, 0], eye: [(H[0] + mid[0]) / 2, (H[1] + mid[1]) / 2, clamp(H[2])], storm, clear_: age > 0 ? 1.5 + 1150 * ease(t, ROAR, ROAR + 1.5) : 0, mist_: env * bump(t, 1.2, 2.2, 7.3, 8.5), flash: F, sun: 1 - storm });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), strokes = (front: boolean) => STRIKES.forEach((at, j) => { const old = t - at; if (old < 0 || old > .7 || (j % 2 === 1) !== front) return; const x = strikeAt(j); over(); k.quad(stroke, { cam, res, from: [x - 70, TOP - 60], to: [x + 26, 640], thick: mix(12, 3, old / .7), how: ease(old, 0, .08) * (1 - ease(old, .15, .7)), down: ease(old, 0, .16) * 1.01 }); });
  k.set(bits, { O: 6 }); scatter(k, t, false, J); k.bits(bits); strokes(false);
  k.net(dragon, { H: 3, M: 1, cam, res, "P[0]": J.flatMap((p) => [...p, 0]), roar: bump(t, ROAR - .06, ROAR + .06, ROAR + .8, ROAR + 1.15) + .35 * bump(t, .95, 1.1, 1.2, 1.35), T: t, env, open, alpha: 1 - whole, storm: storm * (1 - ease(t, ROAR, ROAR + .9)), flash: F, power: t > 5.9 && t < ROAR + .5 ? clamp((t - 5.95) / .75) : 0 });
  strokes(true); scatter(k, t, true, J); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.4, { kind: "lowpass", tone: [[0, 420], [.4, 700], [.6, 340], [.75, 900], [1, 320]], loud: [[.1, .1], [.55, .2], [.8, .1], [.95, .02]], q: .4 });
  wind(1.4, 1.1, { tone: [[0, 320], [.4, 1500], [1, 380]], loud: [[.4, .6], [.8, .14]], pan: [-.4, .8] }); wind(1.4, 1.1, { deep: true, kind: "lowpass", tone: [[0, 260], [1, 120]], loud: [[.4, 1.4]] });
  for (const [at, from, to] of [[2.6, .7, .1], [3.35, .1, -.5], [4.25, -.4, .3]]) wind(at, .8, { tone: [[0, 500], [.5, 1050], [1, 420]], loud: [[.5, .2]], pan: [from, to] });
  STRIKES.forEach((at, j) => { wind(at, .16, { kind: "highpass", tone: [[0, 2000], [1, 900]], loud: [[.05, j < 2 ? .34 : .2]] }); wind(at + .03, 1.4, { deep: true, kind: "lowpass", tone: [[0, 800], [.2, 280], [1, 80]], loud: [[.03, j < 2 ? 1.3 : .7], [.3, .5]] }); });
  wind(5.3, 1.3, { tone: [[0, 380], [.7, 1700], [1, 500]], loud: [[.65, .6], [.9, .16]], pan: [-.6, .2] });
  say(384, .82, .3, 1.05); say(384, ROAR - .05, 1, .86); thud(ROAR, 100, 30, 1.7, 1.2); wind(ROAR, 2, { kind: "lowpass", tone: [[0, 4200], [.35, 1300], [1, 240]], loud: [[.03, .65], [.45, .3]] });
}
export const rayquaza: Movie = { end: END, card: CARD, art: ART, top: TOP + 8, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, red: 6 }, voices: [384], net: [46, 150], programs: { home: REST, land: LAND, dragon: DRAGON, stroke: STROKE, bits: BITS }, paint, score };
