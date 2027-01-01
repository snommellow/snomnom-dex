// Charizard ex, 151 199. Into the card, after Charizard down into the volcano, up again with it, and back out to the card.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { quicker } from "./hand";
import { withFamily } from "./charizardFamily";

const CARD = { w: 733, h: 1024 }, ART = { x0: 30, y0: 30, x1: 704, y1: 872 }, CRATER = [150, 497], END = 11.2;
const HIM = { x: 285, y: 222, w: 340, h: 206 }, HOME = [HIM.x + HIM.w / 2, HIM.y + HIM.h / 2];

/* ---------- Where he is: x, y, size, how far he tips (nose up is less than 0), which way he looks ---------- */
const fly = path([[0, ...HOME, 1, 0, 1], [.42, ...HOME, 1, 0, 1], [.72, HOME[0] - 4, HOME[1] + 12, 1, 5, 1], [1.0, HOME[0] + 22, HOME[1] - 40, 1.35, -16, 1], [1.25, HOME[0] + 36, HOME[1] - 260, 2.2, -28, 1], [1.45, HOME[0] + 70, HOME[1] - 660, 3, -34, 1]]);
const dive = path([[1.45, 570, -90, 1.2, 34, -1], [1.78, 392, 268, .84, 40, -1], [2.0, 262, 392, .46, 48, -1], [2.24, 160, 482, .16, 62, -1], [2.3, 150, 500, .1, 64, -1]]);
const back = path([[3.62, 152, 500, .1, -72, 1], [3.9, 186, 408, .46, -58, 1], [4.3, 330, 338, 1.4, -26, 1], [4.6, 420, 290, 1.6, -14, 1], [4.85, 620, 110, 2.1, -26, 1], [5.08, 980, -190, 2.3, -28, 1], [5.26, 860, 60, .6, 16, -1], [5.6, 560, 205, .58, 19, -1], [5.95, 262, 372, .5, 20, -1], [6.14, 150, 404, .5, -4, -1], [6.34, 20, 320, .62, -26, -1], [6.52, -190, 190, .8, -28, -1], [6.6, -240, 330, 1.2, -6, 1], [6.9, 120, 318, 1.34, -12, 1], [7.1, 372, 300, 1.26, -6, 1], [7.34, HOME[0] + 6, HOME[1] - 12, 1.08, 2, 1], [7.7, ...HOME, 1, 0, 1], [END, ...HOME, 1, 0, 1]]);
const isThere = (t: number) => t < 2.3 || t > 3.62, him = (t: number) => (t < 1.45 ? fly(t) : t < 3 ? dive(t) : back(t));
/** How often he has beaten his wings by then, and how strongly he does. */
const beats = path([[0, 0], [.5, 0], [1.6, 2.9], [2.3, 3.4], [3.6, 3.4], [4.5, 6.1], [5.1, 7.4], [5.6, 8.3], [6.1, 8.6], [6.6, 9.9], [7.5, 11.8], [9.5, 14.2], [END, 15]]), force = (t: number) => (t < 3 ? bump(t, .45, .7, 1.7, 2) : bump(t, 3.6, 3.9, 9, 9.9) * (1 - .8 * bump(t, 5.55, 5.75, 6.02, 6.16)));
const hover = (t: number) => bump(t, 7.3, 7.8, 9.1, 10);
/** A place on him, from his middle, as it is on the card at that time. */
function on(t: number, dx: number, dy: number) { const [x, y, s, r, f] = him(t), a = (r * f * Math.PI) / 180, X = dx * s * f, Y = dy * s; return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)]; }

/* ---------- The camera ---------- */
const shots = (wide: number) => [[.95, 455, 315, 560], [1.4, 446, 262, 570], [1.75, 380, 330, 545], [2.05, 270, 430, 500], [2.42, 215, 490, 450], [3.3, 262, 668, 500], [3.56, 264, 650, 510], [4.0, 270, 440, 600], [4.5, wide < 1 ? 486 : 420, 335, 650], [5, wide < 1 ? 440 : 400, 320, 655], [5.6, wide < 1 ? 400 : 372, 330, 655], [6.15, wide < 1 ? 280 : 350, 372, 640], [6.6, wide < 1 ? 340 : 367, 340, 655], [7.1, wide < 1 ? 470 : 430, 318, 620], [8.1, 452, 312, 545], [8.8, 448, 318, 575]];
const quake = (t: number) => .5 * bump(t, 2.25, 2.3, 2.4, 2.8) + .55 * ease(t, 2.6, 3.5) * (1 - ease(t, 3.5, 3.6)) + 1.5 * ease(t, 3.5, 3.56) * Math.exp(-Math.max(0, t - 3.56) * 2.1) + .5 * ease(t, 7.68, 7.76) * Math.exp(-Math.max(0, t - 7.76) * 2.6) + .55 * ease(t, 6.06, 6.12) * Math.exp(-Math.max(0, t - 6.12) * 3);

/* ---------- How it is drawn ---------- */
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C; uniform vec2 res, par, vel; uniform vec3 cam; uniform vec4 ring; uniform float veil, T, env, drift, glow, light, dim, far, ink, whole, sheen, heat;
${NOISE}
const vec4 ART=vec4(30.,30.,704.,872.); const vec2 CR=vec2(150.,497.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
vec3 scene(vec2 p, float blur){
  float near=texture(M,inArt(p)).b, sky=1.-smoothstep(430.,475.,p.y);
  /* What is near goes past faster than what is far. */
  vec2 q=p+par*(near-.12);
  /* The clouds go along, and swell. The moon stays. */
  q.x-=drift*sky*(1.-smoothstep(400.,560.,p.x))*(.55+.45*smoothstep(430.,150.,p.y));
  q+=env*sky*(vec2(fb(p*.018+vec2(0.,T*.55)),fb(p*.018+vec2(9.,T*.55)))-.5)*13.*(1.-smoothstep(430.,540.,p.x));
  /* The air over the crater trembles. */
  vec2 d=p-CR; q.x+=heat*sin(p.y*.32+T*17.)*1.7*exp(-d.x*d.x/3600.)*smoothstep(14.,-20.,d.y)*smoothstep(-190.,-20.,d.y);
  /* He roars, and it goes through everything. */
  vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/26.,2.))*ring.w; q-=normalize(k+.001)*w*17.;
  vec2 u=inArt(q); float speed=length(vel); vec3 c, m=texture(M,u).rgb;
  if(speed>2.){ c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<7;i++) c+=texture(L,inArt(q+vel*((float(i)+.5+j*.8)/7.-.5)),blur).rgb; c/=7.; } else c=texture(L,u,blur).rgb;
  /* The lava runs down. */
  float run=fb(vec2(q.x*.05,q.y*.045-T*1.5)), pool=smoothstep(520.,500.,q.y), hot=m.g;
  float beat=mix(run,fb(q*.06+vec2(T*.4,-T*.5)),pool);
  vec3 fire=mix(vec3(1.,.33,.08),vec3(1.,.93,.5),smoothstep(.35,.72,beat+glow*.16));
  c=mix(c,fire,hot*env*.75); c+=vec3(1.,.42,.1)*hot*glow*.55;
  /* Its light on the land. */
  vec2 e=d*vec2(1.,1.25); float lamp=exp(-dot(e,e)/52000.), veins=textureLod(M,u,4.5).g;
  c=mix(c,c*vec3(.44,.36,.62),dim); float room=1.-.82*smoothstep(.45,.95,dot(c,vec3(.3,.5,.2))); c+=(c*.8+.06)*vec3(1.,.42,.13)*(light*(lamp*1.5+.22)*room+veins*glow*2.2); c=mix(c,c*vec3(1.,.8,.66),clamp(light*.5*(1.-room)*(.35+lamp),0.,.6));
  c+=vec3(1.,.9,.78)*w*.17;
  return c;
}
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d);
  vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w); vec3 print=texture(C,u).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p,far); a+=((h1(floor(p*2.6))-.5)*.05+(h1(floor(p*1.3)+9.)-.5)*.035)*env; /* grain, as the paper has */
      /* The writing comes back as it was printed: from above, with an edge that is not quite straight. */
      float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05));
      print=mix(a,print,max(written,whole));
    }
    /* A last light over it. */
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen);
    c=print;
  }
  if(on<1.){
    /* Round it is the same place, far out of focus. */
    vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.42); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.09,.07,.17),z*.42,.75);
    float shade=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*shade; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on);
  }
  o=vec4(c,mix(veil,1.,on));
}`];
const FLY: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid; uniform vec3 cam; uniform vec4 pose; uniform float flap, lag, T, env, roar; out vec2 u; out vec2 w; out float dark, thin;
float line(float x){ return x<430.?mix(376.,371.,clamp((x-372.)/58.,0.,1.)):x<480.?mix(371.,350.,(x-430.)/50.):x<520.?mix(350.,331.,(x-480.)/40.):mix(331.,302.,clamp((x-520.)/36.,0.,1.)); }
void main(){
  u=a; vec2 p=vec2(285.,222.)+a*vec2(340.,206.); dark=0.;
  /* The wings: all above his back goes down and up again, the tips a little later. */
  float d=line(p.x)-p.y; float is=smoothstep(2.,16.,d)*(p.y<283.?1.-smoothstep(560.,568.,p.x):1.-smoothstep(550.,557.,p.x))*(p.y<338.?1.:step(368.,p.x));
  float k=mix(1.,1.-1.5*mix(flap,lag,smoothstep(20.,110.,d)),is); float to=d*k; dark=is*(1.-k)*.22; thin=mix(1.,smoothstep(.1,.45,abs(k)),is*(1.-smoothstep(376.,404.,p.x))); p.y+=d-to; p.x+=is*(1.-k)*d*-.1;
  /* His tail goes after him, and his head goes up when he roars. */
  float t=clamp((470.-p.x)/180.,0.,1.); p.y+=sin(T*4.4-p.x*.018)*t*t*13.*env;
  float n=smoothstep(548.,572.,p.x)*smoothstep(338.,306.,p.y), q=-.3*roar*n; vec2 c=vec2(556.,322.), z=p-c; p=c+vec2(z.x*cos(q)-z.y*sin(q),z.x*sin(q)+z.y*cos(q));
  p-=mid; p*=pose.y; p.x*=pose.w; float r=pose.z; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); w=mid; p+=vec2(cam.x,cam.y)*0.; 
  vec2 at=vec2(pose.x,0.); p+=vec2(at.x,lagY_); w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`.replace("uniform float flap", "uniform float lagY_, flap"), `#version 300 es
precision highp float; in vec2 u, w; in float dark, thin; out vec4 o; uniform sampler2D H; uniform vec4 tint; uniform float T, env, light, alpha, burn;
${NOISE}
void main(){
  vec2 q=u; vec2 p=vec2(285.,222.)+u*vec2(340.,206.); float f=smoothstep(380.,360.,p.x);
  /* The flame on his tail. */
  q+=env*f*(vec2(fb(p*.07+vec2(T*7.,0.)),fb(p*.07+vec2(T*7.,5.)))-.5)*vec2(.055,.075)*(1.+(372.-p.x)*.012);
  vec4 c=texture(H,q); if(c.a<.004) discard;
  c.rgb*=1.-dark; c.rgb=mix(c.rgb,tint.rgb,tint.a*(1.-f)); c.rgb+=(c.rgb*.9+.05)*vec3(1.,.45,.15)*light*(.35+.65*smoothstep(280.,410.,p.y))*(1.-f); c.rgb+=f*env*vec3(.22,.1,.02)*(.6+fb(vec2(T*9.,p.y*.05)));
  if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) c.a*=0.;
  o=vec4(c.rgb,c.a*alpha*thin);
}`];
/* Sparks (squares, as on the card), puffs of smoke and flames. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o;
${NOISE}
void main(){
  if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard;
  float a=1.; vec3 b=c.rgb;
  if(k.x<.5){ float e=max(abs(q.x),abs(q.y)); a=1.-smoothstep(1.-max(k.y,fwidth(e)*1.5),1.,e); }
  /* Flat and round like the clouds on the card: lit from one side, grainy below. */
  else if(k.x<1.5){ float r=length(q), g=h1(floor(w*2.4)); a=1.-smoothstep(.985-fwidth(r)*1.5,.985,r); float s=dot(q,vec2(.62,-.74))+(g-.5)*.3, rim=length(q-vec2(-.2,.24))+(g-.5)*.05; b=mix(b,min(vec3(1.),b*1.03+vec3(.09,.08,.07)),smoothstep(.96,.985,rim)*k.y); b=mix(b,b*vec3(.9,.84,.95),smoothstep(.1,-.8,s+(g-.5)*.5)); a*=mix(1.,smoothstep(-1.,-.15,s),k.y); }
  else { float n=ns(vec2(q.x*2.2,q.y*1.1)+k.y*40.)-.5; vec2 e=vec2(q.x+n*.5,q.y); float wd=.62*sqrt(clamp((e.y+1.)*.5,0.,1.))*sqrt(clamp(1.-e.y,0.,1.)); a=1.-smoothstep(wd-.05,wd,abs(e.x)); }
  o=vec4(b*c.a*a,c.a*a*(k.x>1.5?.92:1.));
}`];
/* The vortex of his attack: bands of fire that turn round him, flat in three colours. */
const SPIN: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid; uniform vec3 cam; uniform float R; out vec2 q, w; void main(){ q=a; vec2 p=mid+a*vec2(R,R*.62); w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; out vec4 o; uniform float T, power, side;
${NOISE}
void main(){
  if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard;
  float t=-.34, c=cos(t), z=sin(t); vec2 e=vec2(q.x*c-q.y*z,(q.x*z+q.y*c)*2.15); float r=length(e), a=atan(e.y,e.x);
  if(side*e.y<0.) discard;
  float w0=a-T*6.6; vec2 at=vec2(cos(w0),sin(w0)); float n=fb(at*3.4+vec2(r*5.5,-r*4.)+T*.5), n2=fb(at*7.+vec2(-r*9.,r*7.)); float arm=.5+.5*sin(w0*2.+r*9.);
  float band=abs(r-.76-(n-.5)*.34); float v=(1.-band/.2)*.55*(.45+.55*arm)+(n2-.5)*1.25-.28+power*.36;
  v-=smoothstep(.8,.99,max(abs(q.x),abs(q.y)))*1.3;
  if(v<.02) discard;
  vec3 b=v>.42?vec3(1.,.95,.66):v>.22?vec3(1.,.74,.2):vec3(.95,.33,.1); float f=smoothstep(.02,.02+fwidth(v)*1.5,v)*min(1.,power*1.4); o=vec4(b*f*.96,f*.8);
}`];

const HOT: [number, number, number][] = [[1, .94, .62], [1, .74, .27], [1, .5, .16], [.93, .3, .12]];
const spark = (k: Kit, x: number, y: number, size: number, turn: number, heat: number, a: number) => { const c = HOT[Math.min(3, Math.floor((1 - heat) * 4))]; k.bit(x, y, size, turn, ...c, a, 0, size > 9 ? .55 : .06); };
/** All that flies about, behind him or before him. */
function scatter(k: Kit, t: number, front: boolean) {
  k.clear();
  const env = ease(t, .5, 1.1) * (1 - ease(t, 9.5, 10.3));
  if (!front) {
    // A thin smoke, as is printed there, and then the great one.
    for (let i = 0; i < 9; i++) { const p = (t * .22 + i / 9) % 1; k.bit(CRATER[0] + 8 + Math.sin(i * 2.1 + t) * 9 + p * 34, CRATER[1] - 12 - p * 125, 5 + p * 25, 0, .97, .85, .87, .42 * env * Math.sin(p * Math.PI), 1, 0); }
    for (let i = 0; i < 230; i++) {
      const born = 3.5 + (i / 230) * 1.7, age = t - born, life = 1.5 + rnd(i + 50) * 1.1; if (age < 0 || age > life) continue;
      const p = age / life, up = 1 - Math.exp(-age * 2.1), v = 170 + rnd(i + 9) * 270, side = (rnd(i + 20) - .5), warm = Math.exp(-age * 2.7), pale = rnd(i + 3) * .5 + .5 * up, c = [mix(.79, .97, pale), mix(.6, .77, pale), mix(.74, .79, pale)];
      k.bit(CRATER[0] + side * 44 + side * up * (90 + v * .42) + age * 12, CRATER[1] + 4 - up * v, (10 + up * (26 + 30 * rnd(i + 7))) * (1 - ease(p, .55, 1)) * (1 - ease(t, 5 + rnd(i + 8) * .4, 5.7 + rnd(i + 8) * .4)), 0, mix(c[0], 1, warm), mix(c[1], .52, warm), mix(c[2], .16, warm), ease(age, 0, .08), 1, .85);
    }
    // The fire in the middle of it.
    for (const [at, n, high] of [[3.48, 110, 1], [6.06, 64, .8]]) for (let i = 0; i < n; i++) { const born = at + rnd(i + 200) * (at < 4 ? 1.25 : .5), age = t - born, life = .3 + rnd(i + 210) * .42; if (age < 0 || age > life) continue; const p = age / life, side = rnd(i + 220) - .5, c = HOT[Math.min(3, Math.floor(p * 3.4))]; k.bit(CRATER[0] + side * 46 * (1 + p * 1.6), CRATER[1] + 6 - (1 - (1 - p) ** 2) * (150 + 130 * rnd(i + 230)) * high, mix(44, 14, p) * (.6 + .7 * rnd(i + 240)), side * 1.5, ...c, .95 * (1 - ease(p, .7, 1)), 2, rnd(i + 250)); }
  }
  // Sparks that are always there.
  for (let i = front ? 1 : 0; i < 70; i += 2) { const p = (t * (.1 + rnd(i) * .13) + rnd(i + 1)) % 1, big = front && i % 14 === 1; spark(k, ART.x0 + rnd(i + 2) * 720 - 70 + p * 130 + Math.sin(t * 1.7 + i) * 7, 860 - rnd(i + 3) * 240 - p * 540, big ? 11 + rnd(i) * 9 : 1.6 + rnd(i + 4) * 2.6, t * (rnd(i + 5) - .5) * 5 + i, .3 + .7 * rnd(i + 6), (big ? .4 : .85) * env * Math.sin(p * Math.PI)); }
  // Out of the lava, while it gathers.
  if (!front) for (let i = 0; i < 80; i++) { const born = 2.3 + rnd(i + 300) * 1.5, age = t - born, life = .8 + rnd(i + 310) * .7; if (age < 0 || age > life) continue; const p = age / life; spark(k, 80 + rnd(i + 320) * 440 + Math.sin(age * 5 + i) * 6, 850 - rnd(i + 330) * 250 - age * (60 + 130 * rnd(i + 340)), 1.6 + 3 * rnd(i + 350), age * 5 + i, 1 - p * .7, Math.sin(p * Math.PI)); }
  // He goes in, and out again.
  const burst = (at: number, n: number, from: number, fast: boolean) => { for (let i = front ? 1 : 0; i < n; i += 2) { const age = t - at - rnd(i + from) * (fast ? .55 : .06), life = .6 + rnd(i + from + 1) * (fast ? 1.5 : .6); if (age < 0 || age > life) continue; const a = (rnd(i + from + 2) - .5) * (fast ? 2.1 : 2.4), v = (fast ? 260 : 130) * (.4 + rnd(i + from + 3)), slow = (1 - Math.exp(-age * 1.9)) / 1.9, big = front && fast && i % 10 === 1; spark(k, CRATER[0] + Math.sin(a) * v * slow * 1.5, CRATER[1] - Math.cos(a) * v * slow * 1.4 + age * age * 95, (big ? 9 + 10 * rnd(i) : 2 + 3.4 * rnd(i + from + 4)) * (1 - age / life * .4), age * 8 * (rnd(i) - .5) + i, 1 - age / life * .9, (big ? .7 : 1) * (1 - ease(age / life, .6, 1))); } };
  burst(2.24, 60, 400, false); burst(3.52, 260, 600, true); burst(6.08, 190, 1600, true);
  // What his tail leaves behind.
  if (!front) for (let i = 0; i < 196; i++) { const born = i < 50 ? .55 + (i / 50) * 1.7 : 3.66 + ((i - 50) / 146) * 6, age = t - born, life = .35 + rnd(i + 900) * .6; if (age < 0 || age > life) continue; const [x, y] = on(born, -150 + rnd(i) * 14, 32 + rnd(i + 1) * 20), s = him(born)[2], p = age / life; spark(k, x + (rnd(i + 2) - .6) * 60 * age * s, y + (rnd(i + 3) - .62) * 70 * age, (2 + 3.2 * rnd(i + 4)) * Math.sqrt(s) * (1 - p * .5), age * 7 + i, 1 - p, 1 - ease(p, .5, 1)); }
  // Round him, when he roars.
  const power = bump(t, 7.62, 7.95, 8.6, 9.3);
  if (power > 0) for (let i = 0; i < 170; i++) { const a = rnd(i + 1200) * Math.PI * 2 + (t - 7.6) * (5.4 + rnd(i + 1210) * 3), r = (140 + 70 * rnd(i + 1220)) * mix(.45, 1.12, ease(t, 7.6, 8.4)) * (1 + .25 * ease(t, 8.6, 9.3)), y = Math.sin(a); if (y > 0 !== front) continue; const X = Math.cos(a) * r, Y = y * r * .32 + (rnd(i + 1230) - .5) * 34, c = Math.cos(-.34), s = Math.sin(-.34); spark(k, HOME[0] + X * c + Y * s * -1, HOME[1] + X * s + Y * c, (1.7 + 3.6 * rnd(i + 1240)) * (front ? 1.25 : .85), a * 2, rnd(i + 1250), power); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, shot } = k, { land, flyer, bits, spin } = k.programs;
  const was = shot(t - .012), now = shot(t + .012), env = ease(t, .3, .9) * (1 - ease(t, 9.4, 10.3)), vel = [(now[0] - was[0]) * .7 * env, (now[1] - was[1]) * .7 * env], whole = t < .3 ? 1 : t > 10.4 ? ease(t, 10.4, 10.65) : 1 - ease(t, .3, .42);
  const light = .5 * bump(t, 2.22, 2.28, 2.35, 2.9) + ease(t, 3.48, 3.56) * (1.15 * Math.exp(-Math.max(0, t - 3.56) * 1.15)) * (.86 + .14 * Math.sin(t * 34)) + .38 * bump(t, 7.7, 7.95, 8.5, 9.2) + .7 * bump(t, 6.04, 6.12, 6.2, 7), glow = env * .3 + .55 * ease(t, 2.3, 3.45) * (1 - ease(t, 3.6, 5.6)) * (.75 + .25 * Math.sin(t * t * 3.4)), dim = .72 * ease(t, 2.3, 3.2) * (1 - ease(t, 3.5, 3.62)) + .2 * bump(t, 7.5, 7.75, 8.6, 9.3);
  const big = t > 3 ? him(t)[2] : 1, ring = [HOME[0] + 128, HOME[1] - 48, 40 + 640 * (1 - (1 - clamp((t - 7.72) / .95)) ** 2), t > 7.72 ? Math.exp(-(t - 7.72) * 2.6) * (1 - ease(t, 8.4, 8.7)) : 0];
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, par: [(cam[0] - HOME[0]) * -.13 * env, (cam[1] - HOME[1]) * -.13 * env], vel, drift: 42 * (t < 3 ? ease(t, .4, 2.6) : 1 - ease(t, 3.6, 10.2)), glow, light, dim, far: clamp((big - 1.1) * 3, 0, 2.2), ink: t < 4 ? 1 - ease(t, .3, .85) : ease(t, 9.2, 10.4), whole, sheen: t > 10.25 ? mix(-.35, 1.7, ease(t, 10.25, 11.15)) : -9, heat: env, ring });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const swirl = bump(t, 7.62, 8, 8.5, 9.15), turn = (side: number) => { if (swirl <= 0) return; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.quad(spin, { cam, res, mid: [HOME[0], HOME[1] + 4], R: 238 * mix(.55, 1.05, ease(t, 7.6, 8.4)), T: t, power: swirl, side }); };
  scatter(k, t, false); k.bits(bits); turn(-1);
  if (isThere(t)) {
    const [x, y, s, r, f] = him(t), b = beats(t)[0] * Math.PI * 2, F = force(t), wing = (q: number) => F * (.5 - .5 * Math.cos(q)), bob = hover(t);
    k.net(flyer, { H: 3, cam, res, mid: HOME, pose: [x + Math.sin(t * 1.9) * 4 * bob, s, (r * f * Math.PI) / 180 + Math.sin(t * 1.3) * .03 * bob, Math.abs(f) < .12 ? .12 * Math.sign(f || 1) : f], lagY_: y + (Math.sin(b) * 6 - 2) * F * s, flap: wing(b), lag: wing(b - .75), T: t, env, roar: bump(t, 7.6, 7.76, 8.4, 8.85), tint: [.2, .07, .13, clamp(.8 * ease(t, 1.9, 2.24) * (1 - ease(t, 3, 3.6)) + (t > 3 ? .85 * (1 - ease(t, 3.75, 4.15)) : 0))], light: light * .75, alpha: 1 - whole });
  }
  turn(1); scatter(k, t, true); k.bits(bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(0, 1.2, { tone: [[0, 260], [.7, 900], [1, 500]], loud: [[.5, .16], [1, .03]] });
  const flap = (at: number, how: number) => wind(at, .26, { kind: "lowpass", tone: [[0, 260], [.3, 760], [1, 170]], loud: [[.25, how], [.6, how * .4]], q: .6 });
  // One for every time a wing comes down.
  for (let t = .4, was = 0; t < 9.9; t += .01) { const b = Math.floor(beats(t)[0] + .72); if (b > was && force(t) > .25 && isThere(t)) flap(t - .06, .5 * force(t) * Math.min(1.3, him(t)[2])); was = b; }
  wind(1.45, .95, { tone: [[0, 1500], [.8, 420], [1, 200]], loud: [[.6, .34], [.9, .4]], pan: [.4, -.4] });
  thud(2.23, 120, 38, .7, .8); wind(2.22, .7, { kind: "lowpass", tone: [[0, 1800], [1, 160]], loud: [[.04, .5], [.5, .14]], pan: [-.4, -.4] });
  wind(2.3, 1.35, { deep: true, kind: "lowpass", tone: [[0, 70], [1, 240]], loud: [[.3, .5], [.95, 1.5]] });
  thud(3.5, 95, 27, 1.7, 1.15); wind(3.48, 2.5, { deep: true, kind: "lowpass", tone: [[0, 2600], [.25, 700], [1, 110]], loud: [[.02, 2.1], [.3, 1], [.7, .3]] }); wind(3.48, 1.4, { kind: "lowpass", tone: [[0, 5200], [.4, 1500], [1, 300]], loud: [[.02, .55], [.4, .22]] });
  wind(4.02, .9, { tone: [[0, 300], [.45, 1300], [1, 260]], loud: [[.45, .5], [.8, .1]], pan: [-.6, .5] });
  wind(4.7, .7, { tone: [[0, 900], [1, 300]], loud: [[.3, .4], [.9, .05]], pan: [.1, .8] }); wind(5.3, 1.1, { tone: [[0, 500], [.75, 1500], [1, 420]], loud: [[.72, .42], [.95, .1]], pan: [.7, -.6] }); thud(6.08, 105, 32, .9, .8); wind(6.06, 1.3, { deep: true, kind: "lowpass", tone: [[0, 2200], [.3, 700], [1, 130]], loud: [[.04, 1.1], [.4, .4]], pan: [-.4, -.2] }); wind(6.5, .8, { tone: [[0, 300], [.5, 1200], [1, 260]], loud: [[.5, .45], [.9, .08]], pan: [-.8, .3] });
  say(6, 7.64, .8, .94);
  wind(7.65, 1.7, { tone: [[0, 380], [.35, 1150], [1, 300]], loud: [[.2, .34], [.6, .26]], q: .5, pan: [-.5, .5] }); thud(7.7, 80, 40, .8, .5);
  wind(8.85, 1.3, { tone: [[0, 900], [1, 230]], loud: [[.3, .13], [.9, .02]] });
}

const alone: Movie = { end: END, card: CARD, art: ART, top: 122, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [6], net: [68, 42], programs: { land: LAND, flyer: FLY, bits: BITS, spin: SPIN }, paint, score };
/** With Charmander and Charmeleon, who are in the canyon under it. */
/** Those who come first have cards of their own, so here they are quicker. */
export const charizard: Movie = quicker(withFamily(alone), 2.95, 5.65, 0.9);
