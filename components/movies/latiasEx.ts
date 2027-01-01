// Latias ex, 239 191. Latios (203) flies in the same evening, a little further down the river: his sun is the light on her face. Latias leaves her card and flies to where he comes out of the sun; they greet, chase each other round in one ring, and come home together. Then he goes back into his sun, and she looks after him.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, soften, TURN, spread } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11.7;
/** How far to the left his card is, and where the sun is there. */
const HIS = -590, SUN = [HIS + 490, 285];
/* ---------- When ---------- */
const OFF = 1.45, SEEN = 2.75, MEET = 3.95, ROUND = 4.7, TURNS = 1.5, UP = ROUND + TURNS, HOME = 7.15, LEAVE = 8.95;
/* ---------- Who: on the sheet from where and how large, which place of the card its corner is, how many dots each unit has, and what it turns round ---------- */
const SHEET = [1904, 2530], WHO = [{ at: [0, 0, 1904, 1300], from: [88, 134], fine: 2, mid: [500, 450] }, { at: [0, 1306, 1242, 1224], from: [84, 102], fine: 3, mid: [320, 320] }];

/* ---------- Where they are: x, y, how large, how far round ---------- */
/** The middle of the ring they fly in, and how much smaller all of it is on a narrow screen. */
const ring = (tall: boolean) => (tall ? { x: -322, y: 372, k: .66, r: 94 } : { x: -214, y: 326, k: 1, r: 86 });
/** From here to there by way of a bend. */
const hers = soften([[0, 500, 450, 1, 0], [1.05, 500, 450, 1, 0], [1.32, 522, 456, 1.02, .07], [OFF + .12, 470, 436, .97, -.05], [1.95, 230, 372, .72, -.1], [2.35, 60, 336, .47, -.04], [2.75, -40, 326, .38, .03], [3.3, -76, 322, .36, 0], [ROUND, -82, 320, .36, .02]], .1);
const his = soften([[2.6, SUN[0], SUN[1], .012, -.3], [SEEN, SUN[0], SUN[1], .02, -.3], [3.15, SUN[0] - 90, SUN[1] - 42, .13, -.34], [3.5, SUN[0] - 228, SUN[1] - 34, .32, -.1], [MEET, -340, 322, .5, .06], [4.3, -348, 326, .5, 0], [ROUND, -346, 326, .5, 0]], .1);
const back = soften([[6, 1160, 20, 1.2, -.34], [6.2, 980, 130, 1.2, -.32], [6.45, 720, 290, 1.16, -.26], [6.8, 545, 420, 1.08, -.12], [HOME, 506, 448, 1.03, -.02], [7.5, 496, 456, 1, .03], [8, 500, 450, 1, 0], [END, 500, 450, 1, 0]], .12);
const comes = soften([[6.7, 1000, -60, .62, -.5], [7.1, 860, 60, .56, -.4], [7.75, 650, 214, .38, -.1], [8.3, 628, 240, .36, .03], [LEAVE - .16, 638, 236, .36, .06], [LEAVE + .1, 590, 222, .34, -.1], [LEAVE + .45, 330, 172, .2, -.12], [LEAVE + .85, 96, 214, .05, -.05], [LEAVE + 1, 70, 222, .012, 0], [END, 70, 222, .012, 0]], .1);
/** On a narrow screen he stays under her head, where one sees both. */
const under = soften([[6.7, 900, 120, .62, -.5], [7.1, 700, 330, .56, -.4], [7.75, 300, 520, .44, -.12], [8.3, 236, 506, .42, .03], [LEAVE - .16, 246, 510, .42, .06], [LEAVE + .1, 206, 490, .4, -.1], [LEAVE + .5, 106, 370, .24, .5], [LEAVE + .85, 114, 250, .05, .5], [LEAVE + 1, 112, 226, .012, .4], [END, 112, 226, .012, .4]], .1);
const A = path(hers), B = path(his), C = path(back), D = path(comes), E = path(under);
/** How far round they are: slowly at first, then faster. */
const angle = (t: number) => { const p = clamp((t - ROUND) / TURNS); return -4 * Math.PI * (p * p * (2 - p)); };
function latias(t: number, tall: boolean): number[] {
  if (t >= 6.36) return C(t); const { x, y, k, r } = ring(tall), near = ease(t, 2, SEEN), a = A(Math.min(t, ROUND)), here = [mix(a[0], x + (a[0] + 214) * k, near), mix(a[1], y + (a[1] - 326) * k, near), a[2] * mix(1, k, near), a[3]];
  if (t < ROUND - .3) return here;
  // Round, and at the end straight up and away.
  const on = ease(t, ROUND - .3, ROUND + .35), f = angle(t), out = Math.max(0, t - UP), P = [x + Math.cos(f) * r * 1.12, y + Math.sin(f) * r * 1.12 - 760 * out - 2600 * out * out], turn = f + Math.PI / 2 * ease(t, ROUND - .3, ROUND + .3);
  return [mix(here[0], P[0], on), mix(here[1], P[1], on), here[2] * mix(1, .76, on), mix(here[3], turn, on)];
}
function latios(t: number, tall: boolean): number[] {
  if (t >= 6.7) return (tall ? E : D)(t); const { x, y, k, r } = ring(tall), b = B(Math.min(t, ROUND)), sun = 1 - ease(t, SEEN, 3.4), here = [mix(x + (b[0] + 214) * k, b[0], sun), mix(y + (b[1] - 326) * k, b[1], sun), b[2] * k, b[3]];
  if (t < ROUND - .3) return here;
  const on = ease(t, ROUND - .3, ROUND + .35), out = Math.max(0, t - UP), f = angle(t) + Math.PI - 4.6 * out, away = Math.max(0, out - .12), P = [x + Math.cos(f) * r * 1.12 + 300 * away, y + Math.sin(f) * r * 1.12 - 5200 * away * away], turn = f - Math.PI / 2 - Math.PI / 2 * (1 - ease(t, ROUND - .3, ROUND + .3));
  return [mix(here[0], P[0], on), mix(here[1], P[1], on), here[2] * mix(1, .8, on), mix(here[3], turn, on)];
}

/* ---------- The camera: as if it stayed on her card, and how far off it is ---------- */
const far = (wide: boolean) => path(soften([[0, 0], [OFF, 0], [2.6, wide ? -562 : -668], [5.95, wide ? -562 : -668], [6.8, 0], [END, 0]], .22));
const AWAY = [far(false), far(true)], away = (t: number, wide: number) => AWAY[wide < 1 ? 0 : 1](t);
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 262, 400, 330], [1.3, 270, 400, 332], [1.9, 300, 420, 342], [2.6, 345, 440, 342], [3.4, 345, 440, 338], [4.3, 346, 436, 322], [5.4, 346, 440, 340], [UP, 346, 436, 340], [7, 300, 440, 342], [7.7, 246, 424, 336], [8.8, 240, 420, 332], [9.6, 240, 424, 334], [10, 280, 440, 340]], .22)
  : soften([[.95, 270, 268, 470], [1.3, 282, 272, 476], [1.9, 330, 310, 620], [2.6, 352, 318, 690], [3.4, 352, 312, 640], [4.3, 350, 310, 566], [5.4, 352, 326, 690], [UP, 352, 322, 690], [7, 372, 320, 630], [7.7, 378, 318, 630], [8.8, 378, 312, 634], [9.6, 356, 306, 620], [10, 357, 308, 623]], .22));
const quake = (t: number) => .25 * bump(t, OFF, OFF + .1, OFF + .15, OFF + .7) + .3 * bump(t, UP - .1, UP, UP + .1, UP + .6);

/* ---------- How it is drawn ---------- */
const AIR = `/* The evening: light from his sun on all of it. */
float glow(vec2 p){ return exp(-length((p-vec2(${SUN[0]}.,${SUN[1]}.))*vec2(1.,1.2))/210.); }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel; uniform vec3 cam; uniform float veil, T, env, open, ink, whole, sheen, flare;
${NOISE}
${AIR}
const vec4 ART=vec4(30.,30.,704.,872.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
vec3 one(vec2 p){
  /* Clouds go by, the river is never still. */
  float high=smoothstep(330.,180.,p.y); vec2 q=p+env*high*vec2(sin(T*.35)*7.+(ns(p*.012+vec2(T*.25,0.))-.5)*10.,(ns(p*.015+vec2(3.,T*.2))-.5)*5.); vec2 v=p-vec2(${HIS}.,0.); float wet=smoothstep(330.,400.,p.y)*smoothstep(60.,-60.,p.x); q+=wet*env*(vec2(ns(vec2(p.x*.02,p.y*.06-T*.9)),ns(vec2(p.x*.03+4.,p.y*.05+T*.7)))-.5)*vec2(9.,4.);
  vec3 c=vec3(0.); float side=open*smoothstep(108.,36.,p.x+(ns(p*.018)-.5)*26.); if(side<1.) c=texture(L,inArt(q)).rgb; if(side>0.) c=mix(c,texture(F,inArt(q-vec2(${HIS}.,0.))).rgb,side);
  float l=dot(c,vec3(.3,.55,.15)); c+=vec3(1.,.86,.6)*wet*env*smoothstep(.62,.95,l)*smoothstep(.62,.9,ns(vec2(p.x*.07,p.y*.16-T*1.7)))*.32; return c;
}
vec3 land(vec2 q){ if(length(vel)<2.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=one(q+vel*((float(i)+.5+j*.8)/9.-.5)); return c/9.; }
vec3 scene(vec2 p){
  vec3 c=land(p); vec2 d=p-vec2(${SUN[0]}.,${SUN[1]}.); float g=glow(p), a=atan(d.y,d.x), ray=ns(vec2(a*5.+T*.12,1.5))*.6+ns(vec2(a*13.-T*.1,7.))*.4;
  c+=env*vec3(1.,.72,.4)*(g*(.02+.03*sin(T*1.3)+flare*.34)+smoothstep(.55,.85,ray)*exp(-length(d)/420.)*(.08+flare*.16)); float sun=ns(vec2(p.x*.008+p.y*.004+T*.12,p.y*.005-T*.05)); c*=1.+env*(smoothstep(.45,.85,sun)*.16-.04); return c;
}
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=max(open,smoothstep(px,-px,d)); vec3 c=vec3(0.);
  if(on>0.){
    float art=max(open,step(ART.x,p.x)*step(p.x,ART.z)*step(118.,p.y)*step(p.y,ART.w)); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){ vec3 a=scene(p); a+=((h1(floor(p*2.6))-.5)*.035+(h1(floor(p*1.3)+9.)-.5)*.02)*env; float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05))*(1.-open); print=mix(a,print,max(written,whole)); }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){ vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.12,.06,.05),z*.42,.75); float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on); }
  o=vec4(c,mix(veil,1.,on));
}`];
/* The two of them, on a net: 0 Latias, 1 Latios. `beat`: the wings, -1 up to 1 down. */
const FLY: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid; uniform vec3 cam; uniform vec4 pose, part, sheet; uniform float who, T, env, face, beat, nod, tail; out vec2 u, w;
${TURN}
/* A wing bends from its root on, more and more. */
vec2 wing(vec2 p, vec2 b, vec2 root, vec2 dir, float wide, float r, float only){ vec2 d=b-root; float l=dot(d,dir), s=abs(d.x*dir.y-d.y*dir.x), m=smoothstep(6.,120.,l)*smoothstep(wide,wide*.72,s-l*.02)*only; vec2 z=turn(p,root,r*m*(.72+l*.0016)); return z-dir*m*l*(1.-cos(r*1.35))*.55; }
void main(){
  u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0]}.,${SHEET[1]}.); vec2 p=part.xy+a*part.zw, b=p; float breath=sin(T*1.7)*env;
  if(who<.5){
    float v=b.x-323., back=265.+1.1015*v-.001985*v*v; p=wing(p,b,vec2(505.,398.),vec2(-.304,-.953),86.,beat*.42,smoothstep(0.,34.,back-b.y)*smoothstep(76.,40.,(b.x-505.)*-.953+(b.y-398.)*.304+.12*((b.x-505.)*-.304+(b.y-398.)*-.953))); p=wing(p,b,vec2(604.,468.),vec2(.92,-.392),100.,beat*.4,1.);
    float neck=smoothstep(470.,170.,b.x+(b.y-300.)*.35)*step(b.x,430.); p=turn(p,vec2(430.,400.),neck*(nod*.16+.028*breath)); float ear=smoothstep(235.,160.,b.y)*step(b.x,350.); p.x+=ear*(1.5*breath+beat*3.);
    float low=smoothstep(610.,700.,b.y); p=turn(p,vec2(560.,640.),low*(tail*.4+.05*sin(T*2.3)*env)); float hand=smoothstep(400.,340.,b.x)*smoothstep(478.,500.,b.y); p=turn(p,vec2(392.,508.),hand*(beat*.16+.05*breath-nod*.2));
  } else {
    p=wing(p,b,vec2(338.,292.),vec2(-.55,-.835),70.,-beat*.42,1.); p=wing(p,b,vec2(286.,350.),vec2(-1.,-.04),60.,-beat*.4,1.);
    float neck=smoothstep(262.,190.,b.y-(b.x-400.)*.25)*smoothstep(356.,386.,b.x); p=turn(p,vec2(378.,258.),neck*(nod*.2+.03*breath)); float arm=smoothstep(404.,440.,b.x)*smoothstep(290.,306.,b.y)*step(b.y,360.); p=turn(p,vec2(404.,306.),arm*(beat*.14+.05*breath+nod*.2));
    float low=smoothstep(430.,480.,b.y); p=turn(p,vec2(330.,420.),low*(-tail*.3+.05*sin(T*2.1)*env));
  }
  p-=mid; p*=pose.z; p.x*=face; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H; uniform float who, T, env, open, alpha, lit, haze;
${NOISE}
${AIR}
void main(){
  vec4 c=texture(H,u); if(c.a<.004||(open<.5&&(w.x<30.||w.x>704.||w.y<118.))||w.y>872.||(ajar<.004&&w.x>704.)) discard;
  float sun=ns(vec2(w.x*.008+w.y*.004+T*.12,w.y*.005-T*.05)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.14-.04); c.rgb+=(c.rgb*.5+vec3(.16,.09,.04))*glow(w)*env*.32; c.rgb=mix(c.rgb,vec3(1.,.83,.58),haze); c.rgb+=(c.rgb*.4+vec3(.1,.07,.05))*lit; o=vec4(c.rgb,c.a*alpha);
 if(w.x>704.) o.a*=ajar/max(.004,max(ajar,open)); }`];
/* What they leave behind in the air: a stroke of the brush, dry at its end. */
const POINTS = 24, TRAIL: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float thick; out vec2 u, w; out float on;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4); on=mix(V[i].w,V[i+1].w,t);
  u=vec2(mix(V[i].z,V[i+1].z,t),a.y*2.-1.); p+=vec2(-d.y,d.x)*(a.y-.5)*thick*(.35+.65*on); w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; in float on; out vec4 o; uniform float alpha, open; uniform vec3 hue;
${NOISE}
void main(){ if((open<.5&&(w.x<30.||w.x>704.||w.y<118.))||w.y>872.||(ajar<.004&&w.x>704.)) discard; float r=abs(u.y), hair=ns(vec2(u.x*.012,u.y*7.+3.))*.6+ns(vec2(u.x*.03,u.y*17.))*.4, a=smoothstep(1.,.55,r)*smoothstep(1.-on-.12,1.-on+.3,hair)*on; o=vec4(mix(hue,vec3(1.,.95,.84),smoothstep(.5,0.,r)*.75),a*alpha);  if(w.x>704.) o.a*=ajar/max(.004,max(ajar,open)); }`];
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform float open;
void main(){ if((open<.5&&(w.x<30.||w.x>704.||w.y<118.))||w.y>872.||(ajar<.004&&w.x>704.)) discard; float r=length(q), a=0.;
  if(k.x<.5){ float e=fwidth(r); a=1.-smoothstep(.9-e-k.y,.9,r); } else { vec2 d=abs(q); a=max(0.,1.-r)*(exp(-d.y*22.)*(1.-d.x)+exp(-d.x*22.)*(1.-d.y))+exp(-r*r*26.); a=min(a,1.); }
  o=vec4(c.rgb,1.)*a*c.a;  if(w.x>704.) o*=ajar/max(.004,max(ajar,open)); }`];

function trail(k: Kit, t: number, where: (t: number) => number[], from: number, open: number, hue: number[], thick: number, alpha: number) {
  if (alpha <= .01 || t < from) return; const V: number[] = []; let long = 0, last = where(t);
  for (let i = 0; i < POINTS; i++) { const s = i / (POINTS - 1), p = where(Math.max(from, t - .04 - s * .62)); long += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; V.push(p[0] + 5 * Math.sin(s * 7 - t * 3) * s, p[1] + 5 * Math.cos(s * 6 + t * 2) * s, long, 1 - s); }
  k.gl.blendFuncSeparate(k.gl.SRC_ALPHA, k.gl.ONE_MINUS_SRC_ALPHA, k.gl.ONE, k.gl.ONE); k.net(k.programs.trail, { cam: k.cam, res: k.res, "V[0]": V, thick, hue, open, alpha: alpha * clamp((long - 60) / 160) });
}
function lights(k: Kit, t: number, env: number, open: number, front: boolean, tall: boolean) {
  k.clear(); const [cx, cy, cw] = k.cam, high = cw * k.res[1] / k.res[0];
  for (let i = front ? 1 : 0; i < 70; i += 2) { const p = (t * (.12 + .1 * rnd(i)) + rnd(i + 1)) % 1, X = ((rnd(i + 2) * 900 - cx * (front ? 1.25 : .8)) % (cw * 1.2) + cw * 1.2) % (cw * 1.2) - cw * .6; k.bit(cx + X, cy + (.55 - p * 1.1) * high, (1.2 + 2.2 * rnd(i + 5)) * (front ? 1.6 : 1), 0, 1, .9, .66, .75 * Math.sin(p * Math.PI) * env, 0, .6); }
  // He is first a spark in the sun, and in the end again.
  if (!front) { const a = bump(t, SEEN - .55, SEEN - .1, SEEN + .05, SEEN + .5); if (a > 0) k.bit(SUN[0], SUN[1], 74 * a, t * .5, 1, .97, .86, a, 1, 0); }
  const gone = bump(t, LEAVE + .8, LEAVE + 1, LEAVE + 1.02, LEAVE + 1.45); if (front && gone > 0) k.bit(tall ? 112 : 72, tall ? 226 : 222, 50 * gone, t * .6, 1, .97, .88, gone, 1, 0);
  // Light comes off them as they go round.
  if (t > ROUND - .1 && t < UP + .5) for (let i = front ? 1 : 0; i < 170; i += 2) { const life = .5 + .5 * rnd(i + 20), age = (t + rnd(i + 21) * life) % life, born = t - age; if (born < ROUND || born > UP + .3) continue; const red = i % 4 < 2, [x, y, z] = (red ? latias : latios)(born, tall), p = age / life; k.bit(x + (rnd(i + 22) - .5) * 200 * z, y + (rnd(i + 23) - .5) * 200 * z + 22 * age, (1.3 + 2.6 * rnd(i + 24)) * (1 - p * .5), 0, 1, red ? .62 + .3 * rnd(i) : .92, red ? .5 + .2 * rnd(i) : 1, Math.sin(p * Math.PI), 0, .5); }
  k.set(k.programs.bits, { open }); k.bits(k.programs.bits);
}

function paint(k: Kit, t: number) {
  const { gl, res, programs } = k, wide = res[0] / res[1], tall = wide < 1; k.cam = [k.cam[0] + away(t, wide)[0], k.cam[1], k.cam[2]]; const cam = k.cam;
  const { env, vel, whole, ink, sheen } = frame(t, END, (u) => { const [x, y, w] = k.shot(u); return [x + away(u, wide)[0], y, w]; }), open = ease(t, 1.2, 1.4) * (1 - ease(t, 6.95, 7.2));
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, open, ink, whole, sheen, flare: .5 * bump(t, SEEN - .5, SEEN, SEEN + .1, 3.6) + 1.1 * bump(t, ROUND + .5, UP, UP + .12, UP + .9) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, draw = (who: number, pose: number[], how: Record<string, number>) => { const { at, from, fine, mid } = WHO[who]; gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.net(programs.fly, { H: 3, cam, res, mid, sheet: at, part: [...from, at[2] / fine, at[3] / fine], pose, who, T: t, env, open, alpha, face: 1, nod: 0, tail: 0, lit: 0, haze: 0, ...how }); };
  const L = (u: number) => latias(u, tall), O = (u: number) => latios(u, tall), a = L(t), b = O(t), thick = tall ? 30 : 46;
  lights(k, t, env, open, false, tall);
  const chase = bump(t, ROUND - .05, ROUND + .4, UP + .1, UP + .5);
  if (t > 2.6 && t < LEAVE + 1) {
    trail(k, t, O, t < 6.7 ? 2.8 : 6.75, open, [.36, .6, .98], thick * .8 * clamp(b[2] / .3), .75 * (chase + bump(t, 2.9, 3.2, 3.5, 3.9) + bump(t, LEAVE, LEAVE + .2, LEAVE + .7, LEAVE + .95)) * alpha);
    const hover = Math.sin(t * 2.1), speed = bump(t, 3, 3.2, 3.5, 3.9), quick = Math.sin(t * 13) * (speed + bump(t, LEAVE - .1, LEAVE + .1, LEAVE + .6, LEAVE + .9)); 
    draw(1, [b[0], b[1] + hover * 4 * (1 - chase) * clamp(b[2] / .4), b[2], b[3]], { face: t >= 6.7 ? -1 : 1, beat: .42 * Math.sin(t * 5.2) * (1 - chase) + .5 * quick + chase * (.45 + .2 * Math.sin(t * 9)), nod: .8 * bump(t, MEET + .1, MEET + .3, MEET + .36, MEET + .65) - .35 * bump(t, 8, 8.3, 8.6, LEAVE), tail: speed + chase * .8, haze: .75 * (1 - ease(b[2], .03, .26)), lit: .15 * chase });
  }
  trail(k, t, L, t < 6.36 ? OFF : 6.36, open, [.98, .4, .38], thick * clamp(a[2] / .36, 0, 2.2), .75 * (chase + bump(t, OFF + .1, 1.9, 2.3, 2.8)) * alpha);
  const dash = bump(t, OFF - .05, OFF + .15, 2.2, 2.9) + bump(t, 6.3, 6.45, 6.85, 7.4), hang = 1 - clamp(dash + chase);
  draw(0, [a[0] + env * hang * 2.5 * Math.sin(t * 1.1), a[1] + env * hang * 7 * Math.sin(t * 1.9 + .4) * clamp(a[2] * 1.4), a[2], a[3]], { beat: env * hang * .4 * Math.sin(t * 4.4) - .9 * bump(t, 1.1, 1.36, 1.38, OFF + .06) + 1 * bump(t, OFF, OFF + .13, OFF + .15, OFF + .42) + dash * .5 * Math.sin(t * 10.5) + chase * (.42 + .2 * Math.sin(t * 9 + 1)), nod: -.5 * bump(t, .6, .95, 1.05, 1.4) + .8 * bump(t, MEET + .35, MEET + .52, MEET + .56, ROUND) + .55 * bump(t, 7.9, 8.2, 8.5, 8.9) - .5 * bump(t, LEAVE + .1, LEAVE + .5, 9.7, 10.4), tail: dash * .8 + chase * .6 + .4 * bump(t, HOME, HOME + .2, HOME + .25, 8.3), lit: .12 * chase });
  lights(k, t, env, open, true, tall);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.2, 11, { tone: [[0, 420], [.3, 760], [.6, 900], [1, 420]], loud: [[.1, .1], [.5, .14], [.9, .08]], q: .5 });
  const flap = (at: number, how: number, pan = 0) => wind(at, .3, { deep: true, kind: "lowpass", tone: [[0, 260], [.4, 900], [1, 200]], loud: [[.35, how]], pan: [pan, pan] });
  for (const [at, how] of [[.8, .3], [1.05, .3]]) flap(at, how); say(380, .95, .6, 1); thud(OFF, 120, 50, .4, .5);
  wind(OFF, 1.5, { tone: [[0, 500], [.3, 1900], [1, 500]], loud: [[.25, .5], [.8, .1]], pan: [.4, -.5] }); wind(OFF, 1.2, { deep: true, kind: "lowpass", tone: [[0, 300], [.4, 900], [1, 150]], loud: [[.3, .7]] });
  wind(SEEN + .2, 1.1, { tone: [[0, 1700], [.6, 1100], [1, 500]], loud: [[.6, .4]], pan: [.1, -.5] }); say(381, MEET, .75, 1); say(380, MEET + .4, .65, 1.04);
  for (let i = 0; i < 4; i++) wind(ROUND + .1 + i * .4 - i * i * .02, .62, { tone: [[0, 500], [.5, 1500 + 220 * i], [1, 600]], loud: [[.5, .24 + .05 * i]], q: .8, pan: i % 2 ? [-.6, .6] : [.6, -.6] });
  wind(UP - .1, 1, { tone: [[0, 700], [.5, 2500], [1, 1200]], loud: [[.4, .42]] }); wind(6.35, 1.1, { tone: [[0, 1600], [.4, 1900], [1, 500]], loud: [[.4, .5]], pan: [.6, -.1] }); flap(7, .8); flap(7.3, .55); say(381, 8.2, .5, 1);
  wind(LEAVE, 1.2, { tone: [[0, 600], [.3, 2100], [1, 900]], loud: [[.25, .4], [.8, .08]], pan: [.4, -.7] }); say(380, LEAVE + .55, .6, 1.02); flap(9.6, .22);
}

export const latiasEx: Movie = spread({ end: END, card: CARD, art: ART, top: 118, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, river: 5 }, voices: [380, 381], net: [64, 72], programs: { land: LAND, fly: FLY, trail: TRAIL, bits: BITS }, paint, score }, 1.42, 6.3);
