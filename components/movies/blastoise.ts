// Blastoise ex, 151 200. Squirtle, Wartortle and Blastoise are one picture on three cards: the beach, the water under it, and the deep. So the camera goes up all three, and comes down again with the one who grows up on the way.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { quicker } from "./hand";

const CARD = { w: 733, h: 1024 }, ART = { x0: 30, y0: 30, x1: 704, y1: 872 }, END = 12.55;
/** Where the water begins: over it is Squirtle's card, under it Wartortle's, and this one from about 100 on. */
const SURFACE = -566, TOP = -1080;
const HOME = [410, 420], SMALL = [385, -768], MIDDLE = [372, -240];
/** On the sheet of the three: where from and how large, in dots of the cards (each is there twice as large), and which place on its own card its corner is. */
const SHEET = [1400, 1212], WHO = { blastoise: { at: [0, 0, 346, 606], from: [244, 139], mid: HOME }, wartortle: { at: [347, 0, 352, 276], from: [197, 322], mid: [372, 460] }, squirtle: { at: [347, 280, 270, 264], from: [250, 284], mid: [385, 442] } };

/* ---------- When: up, in, once, twice, one shot of the cannon on his back, and both of them ---------- */
const JUMP = 3.02, IN = 3.52, FIRST = 4.12, SECOND = 6.02, SHOT = 7.25, FIRE = 9.1;
/* ---------- Where they are: x, y, size, turned how far ---------- */
const small = path([[0, ...SMALL, 1, 0], [2.6, ...SMALL, 1, -2], [2.86, SMALL[0] - 4, SMALL[1] + 12, .97, -9], [JUMP, SMALL[0], SMALL[1] + 4, 1, -4], [3.26, 408, -862, 1.06, 40], [IN, 392, -590, .9, 158], [3.78, 376, -400, .7, 300], [FIRST, 372, -262, .5, 500], [END, 372, -262, .5, 500]]);
const middle = path([[0, 372, -262, .5, -220], [FIRST - .12, 372, -262, .42, -220], [4.4, 374, -244, 1.06, -8], [4.62, MIDDLE[0], MIDDLE[1], 1, 4], [4.86, 384, -246, 1, -3], [5.14, 466, -196, 1.12, 64], [5.4, 430, -40, .84, 190], [5.7, 392, 170, .5, 360], [SECOND, 404, 352, .26, 520], [END, 404, 352, .26, 520]]);
const large = path([[0, ...HOME, 1, 0], [.5, ...HOME, 1, 0], [1.05, HOME[0], HOME[1] + 5, 1, 1], [1.6, ...HOME, 1, 0], [2.2, ...HOME, 1, 0], [SECOND - .1, 408, 560, .4, -26], [6.5, 407, 440, .66, 3], [7.05, 408, 418, .74, 5], [SHOT, 407, 424, .74, 5], [SHOT + .1, 404, 462, .73, -2], [7.85, 408, 424, .76, 3], [8.5, 406, 418, .78, 4], [FIRE - .04, 405, 428, .78, 6], [FIRE + .1, 397, 482, .75, -8], [9.8, 404, 440, .8, 2], [10.55, ...HOME, 1, 0], [END, ...HOME, 1, 0]]);
const isLarge = (t: number) => t < 2.1 || t > SECOND - .1, isMiddle = (t: number) => t > FIRST - .1 && t < SECOND, isSmall = (t: number) => t > 1.6 && t < FIRST;
const put = ([x, y, s, r]: number[], dx: number, dy: number) => { const a = (r * Math.PI) / 180; return [x + (dx * Math.cos(a) - dy * Math.sin(a)) * s, y + (dx * Math.sin(a) + dy * Math.cos(a)) * s]; };
/** Which of them the bubbles go with. */
const diver = (t: number) => (t < FIRST ? small(t) : t < SECOND ? middle(t) : large(t));

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? [[.95, 352, 440, 330], [1.4, 346, 400, 330], [1.8, 320, -40, 330], [2.2, 360, -620, 345], [2.6, 385, -780, 330], [3.05, 392, -800, 330], [3.3, 396, -790, 335], [3.62, 384, -480, 335], [4.1, 374, -272, 320], [4.7, 376, -244, 335], [5.15, 410, -190, 345], [5.5, 414, 30, 340], [5.95, 404, 330, 330], [6.5, 406, 405, 325], [7.1, 407, 395, 322], [7.4, 408, 378, 345], [8.2, 407, 405, 335], [9.0, 405, 412, 312], [9.27, 412, 398, 348], [10.05, 408, 418, 340]]
  : [[.95, 362, 345, 520], [1.4, 352, 325, 500], [1.8, 320, -70, 600], [2.2, 366, -600, 620], [2.6, 392, -775, 520], [3.05, 396, -800, 530], [3.3, 404, -828, 610], [3.62, 386, -470, 600], [4.1, 374, -270, 500], [4.7, 378, -240, 520], [5.15, 412, -196, 600], [5.5, 414, 20, 590], [5.95, 400, 330, 560], [6.5, 404, 400, 620], [7.1, 400, 368, 620], [7.42, 395, 348, 656], [8.2, 395, 385, 650], [9.0, 398, 400, 610], [9.27, 412, 405, 648], [10.05, 408, 400, 640]]);
const quake = (t: number) => .5 * (t > IN ? Math.exp(-(t - IN) * 6) : 0) + .4 * (t > FIRST ? Math.exp(-(t - FIRST) * 6) : 0) + .45 * (t > SHOT ? Math.exp(-(t - SHOT) * 6) : 0) + 1.2 * (t > FIRE ? Math.exp(-(t - FIRE) * 3.6) : 0);

/* ---------- How it is drawn ---------- */
const WATER = `/* Light that comes through the water, on all that is in it. */
float net(vec2 p, float t){ vec2 z=p*.0125; z+=vec2(fb(z*1.3+t*.32),fb(z*1.3-t*.27+4.))*1.5; float a=1.-abs(ns(z*2.4)*2.-1.), b=1.-abs(ns(z*2.4+vec2(t*.4,7.))*2.-1.); return smoothstep(.0,1.,pow(a*b,2.6))*.8; }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel; uniform vec3 cam, gun; uniform vec4 ring; uniform float veil, T, env, open, dim, blast, pull, ink, whole, sheen;
${NOISE}
${WATER}
const vec4 ART=vec4(30.,30.,704.,872.); const float TOP=-1084., SEA=172., FACE=${SURFACE}.;
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
/* All three pictures, one over the other. */
vec3 sea(vec2 q){ float k=open*smoothstep(168.,20.,q.y); vec3 c=vec3(0.); if(k<1.) c=texture(L,inArt(q)).rgb; if(k>0.){ vec2 u=vec2((q.x-30.)/674.,(q.y-TOP)/(SEA-TOP)); c=mix(c,texture(F,clamp(u,.002,.998)).rgb,k); } return c; }
vec3 scene(vec2 p){
  float face=FACE+(ns(vec2(p.x*.013,T*.7))-.5)*34.+sin(p.x*.02+T*2.1)*7.; float under=smoothstep(-6.,6.,p.y-face), col=texture(M,inArt(p)).b*step(30.,p.y);
  vec2 q=p;
  /* Under water all of it sways; over it the waves run in and out again. */
  q+=env*under*(vec2(fb(p*.011+vec2(0.,T*.5)),fb(p*.011+vec2(9.,T*.5)))-.5)*22.;
  float dry=under<1.?smoothstep(-.02,.12,textureLod(F,vec2((p.x-30.)/674.,(p.y-TOP)/(SEA-TOP)),4.).r-textureLod(F,vec2((p.x-30.)/674.,(p.y-TOP)/(SEA-TOP)),4.).b):0.;
  float run=sin(T*1.5-p.y*.008+p.x*.004); q+=(1.-under)*env*(1.-dry)*(vec2(run*9.,run*13.)+(vec2(ns(p*.03+vec2(T*.8,0.)),ns(p*.03+vec2(4.,T*.8)))-.5)*13.);
  /* It is all drawn to him, and thrown back again. */
  vec2 g=p-gun.xy; float far=length(g); q+=g/max(far,1.)*pull*sin(far*.075+T*17.)*9.*exp(-far*far/52000.);
  vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/30.,2.))*ring.w; q-=k/max(r,1.)*w*30.;
  vec3 c;
  if(length(vel)>2.){ c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<8;i++) c+=sea(q+vel*((float(i)+.5+j*.8)/8.-.5)); c/=8.; } else c=sea(q);
  /* The column of bubbles goes up: the drawing itself, twice, one taking over from the other. */
  if(col>.02&&env>0.){ vec2 dir=vec2(-.42,-.9)*46.*env; float t=T*1.15, f0=fract(t), f1=fract(t+.5), b=abs(f0*2.-1.); vec3 one=sea(q-dir*(f0-.5)), two=sea(q-dir*(f1-.5)); c=mix(c,mix(mix(one,two,b),max(one,two),.35*(1.-abs(b*2.-1.))),col); }
  float lum=dot(c,vec3(.3,.55,.15)), deep=smoothstep(-500.,820.,p.y);
  /* Light from above: beams that lean, and the net they draw. */
  float a=p.x+(p.y-FACE)*.2, beam=smoothstep(.5,.86,ns(vec2(a*.017,T*.34))*.62+ns(vec2(a*.043+7.,T*.5))*.38)*(1.-smoothstep(-500.,760.,p.y));
  c+=env*under*(vec3(.55,.95,1.)*beam*(.1+lum*.26)+vec3(.6,1.,1.)*net(p,T)*(lum*.42+.04)*(1.-deep*.55));
  /* The sun on the waves. */
  vec2 cell=floor(p/38.), in_=p-(cell+.25+.5*vec2(h1(cell),h1(cell+7.)))*38.; float tw=max(0.,sin(T*2.6+h1(cell+3.)*40.)); in_=abs(in_); float star=smoothstep(1.,0.,(in_.x*in_.y*1.6+(in_.x+in_.y)*.32)/(.2+4.*tw)); c+=(1.-under)*(1.-dry)*env*star*tw*step(.62,h1(cell+11.))*vec3(1.,1.,.93);
  /* Rings go out from where he stands. */
  vec2 st=(p-vec2(388.,-684.))*vec2(1.,3.1); float sr=length(st)+(ns(p*.05+T)-.5)*20.; for(int i=0;i<3;i++){ float f=fract(T*.42+float(i)/3.), l=abs(sr-(62.+f*150.)); c=mix(c,vec3(.93,1.,.99),(1.-under)*open*smoothstep(7.5*(1.-f)+1.,1.,l)*(1.-f)*smoothstep(0.,.12,f)*.85); }
  /* Where the one becomes the other it foams. */
  float d=p.y-face, holes=fb(vec2(p.x*.032+T*.5,p.y*.055-T*.7)), thick=26.+30.*ns(vec2(p.x*.021-T*.4,3.)); float foam=smoothstep(thick,thick*.35,abs(d+8.)+holes*34.-12.); c=mix(c,mix(vec3(.62,.9,.95),vec3(.97,1.,1.),smoothstep(.36,.56,holes)),foam*open*.96); c*=1.+.14*exp(-abs(d-50.)/46.)*under*open;
  /* The deep goes dark, but for what the cannons light. */
  vec2 e=g/vec2(250.,225.); float lamp=exp(-dot(e,e)); c*=mix(vec3(1.),vec3(.2,.25,.46),dim*(1.-lamp*gun.z)); c+=(c*1.25+vec3(.02,.05,.07))*vec3(.62,.95,1.)*(blast*(lamp*1.05+.25)+gun.z*lamp*.4);
  return c+vec3(.75,.97,1.)*w*(.16+lum*.35);
}
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=max(open,smoothstep(px,-px,d));
  vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*max(open,step(ART.y,p.y)*step(p.y,ART.w)); vec3 print=texture(C,u).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p); a+=((h1(floor(p*2.6))-.5)*.045+(h1(floor(p*1.3)+9.)-.5)*.025)*env; /* grain, as the paper has */
      /* The writing comes back as it was printed: from above, with an edge that is not quite straight. */
      float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05))*(1.-open); print=mix(a,print,max(written,whole));
    }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen);
    c=print;
  }
  if(on<1.){
    vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.42); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.05,.07,.15),z*.42,.75);
    float shade=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*shade; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on);
  }
  o=vec4(c,mix(veil,1.,on));
}`];
/* The three of them: `who` is 0 for the large one, 1 for the middle one, 2 for the small one. */
const SWIM: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid, squash; uniform vec3 cam; uniform vec4 pose, part, sheet; uniform float who, T, env, kick, nod, paddle; out vec2 u, w, own;
vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
float round_(vec2 p, vec2 c, vec2 r){ vec2 e=(p-c)/r; return smoothstep(1.,.45,length(e)); }
void main(){
  u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0] / 2}.,${SHEET[1] / 2}.); vec2 p=part.xy+a*part.zw, b=p; own=b;
  if(who<.5){
    /* He breathes; his head, arm and leg go along in the water, and the cannon jumps back. */
    float in_=sin(T*2.1)*env; p+=(b-vec2(420.,440.))*vec2(.012,.016)*in_*round_(b,vec2(420.,440.),vec2(230.,250.));
    p=turn(p,vec2(392.,392.),(sin(T*1.6+.6)*.035*env+nod)*round_(b,vec2(345.,320.),vec2(135.,120.))*smoothstep(440.,400.,b.x));
    p=turn(p,vec2(322.,420.),(sin(T*1.9)*.1*env+paddle*.4)*smoothstep(335.,300.,b.x)*smoothstep(420.,470.,b.y));
    float leg=smoothstep(520.,640.,b.y)*smoothstep(500.,455.,b.x); p=turn(p,vec2(405.,520.),(sin(T*1.7+1.2)*.09*env+paddle*.3)*leg);
    float gun=smoothstep(222.,196.,b.y); p+=vec2(.3,.95)*kick*26.*gun; p+=vec2(-.35,-.6)*kick*13.*round_(b,vec2(513.,455.),vec2(62.,70.));
  } else if(who<1.5){
    float tail=smoothstep(405.,520.,b.x); p.y+=sin(T*8.5-b.x*.024)*tail*17.*env; p.x+=cos(T*8.5-b.x*.02)*tail*5.*env;
    p=turn(p,vec2(262.,455.),sin(T*8.5+.8)*.3*env*smoothstep(262.,225.,b.x)*smoothstep(425.,455.,b.y));
    p=turn(p,vec2(330.,435.),sin(T*8.5+2.2)*.13*env*smoothstep(350.,420.,b.x)*smoothstep(418.,430.,b.y)*smoothstep(492.,470.,b.y)*smoothstep(450.,435.,b.x));
    float ear=smoothstep(395.,345.,b.y)*(smoothstep(250.,215.,b.x)+smoothstep(338.,360.,b.x)); p.x+=sin(T*9.+b.y*.05)*4.5*ear*env; p.y+=sin(T*7.)*2.5*ear*env;
    p=turn(p,vec2(330.,440.),(sin(T*4.2)*.04*env+nod)*smoothstep(455.,415.,b.y)*smoothstep(420.,370.,b.x));
  } else {
    p=turn(p,vec2(350.,436.),(sin(T*5.2)*.05*env+nod)*smoothstep(455.,425.,b.y)*smoothstep(430.,400.,b.x));
    p=turn(p,vec2(392.,452.),(sin(T*9.)*.16*env+paddle)*smoothstep(395.,425.,b.x)*smoothstep(474.,462.,b.x)*smoothstep(426.,440.,b.y)*smoothstep(500.,484.,b.y));
    p=turn(p,vec2(470.,478.),sin(T*6.3)*.16*env*smoothstep(470.,488.,b.x)*smoothstep(500.,470.,b.y));
  }
  p-=mid; p*=squash*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H; uniform vec3 gun; uniform float who, T, env, open, alpha, dark, blast, wade, gather;
${NOISE}
${WATER}
void main(){
  vec4 c=texture(H,u); if(c.a<.004) discard; float lum=dot(c.rgb,vec3(.3,.55,.15)), under=smoothstep(-10.,10.,w.y-(${SURFACE}.));
  c.rgb+=env*under*vec3(.6,1.,1.)*net(w,T)*(lum*.45+.03)*(1.-.4*smoothstep(-300.,600.,w.y));
  /* In the dark there is only an edge of light on him. */
  float rim=c.a-texture(H,u+vec2(.0045,.0075)).a; c.rgb=mix(c.rgb,c.rgb*vec3(.09,.16,.32)+vec3(.12,.42,.55)*clamp(rim,0.,1.),dark);
  vec2 g=w-gun.xy; float lamp=exp(-dot(g,g)/42000.); c.rgb+=(c.rgb*.9+.03)*vec3(.62,.95,1.)*(blast*(.12+lamp*.22)+gun.z*lamp*.25);
  /* It gathers in the two barrels. */
  if(who<.5&&gather>0.){ float a=length((own-vec2(518.,463.))*vec2(1.,.85)), b=length((own-vec2(402.,164.))*vec2(1.,1.5)); float n=ns(own*.13+vec2(T*6.,-T*9.)); c.rgb=mix(c.rgb,vec3(.86,1.,1.),gather*smoothstep(19.,8.,min(a,b)+n*9.)); }
  /* The waves go round him where he stands in them. */
  if(who>1.5&&wade>0.){ float l=w.y+756.+(-w.x+385.)*0.; float line=${SMALL[1]}.+84.+sin(w.x*.06+T*3.)*4.+(ns(vec2(w.x*.05,T*1.6))-.5)*13.; c.rgb=mix(c.rgb,vec3(.95,1.,1.),wade*smoothstep(9.,3.,abs(w.y-line))*step(.01,l)); c.a*=mix(1.,smoothstep(line+5.,line,w.y),wade); }
  if(w.x<30.||w.x>704.||(open<.5&&(w.y<30.||w.y>872.))) c.a=0.;
  o=vec4(c.rgb,c.a*alpha);
}`];
/* What flies about: 0 a bubble as they are drawn on the card, 1 a line, 2 a piece of the card's own column of bubbles, 3 a drop. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D L;
${NOISE}
void main(){
  if(w.x<30.||w.x>704.||w.y>872.) discard;
  float a, e; vec3 b=c.rgb;
  if(k.x<.5){ vec2 z=q*vec2(1.3,1.02); float r=length(z)+(ns(q*2.6+k.y*50.)-.5)*.13; e=fwidth(r)*1.4; float way=dot(normalize(q+.0001),vec2(-.5,-.86)), wide=.13+.17*smoothstep(-.2,1.,way)+.1*smoothstep(.55,1.,-way); a=smoothstep(.95,.95-e,r)*smoothstep(.95-wide-e*1.5,.95-wide,r); float in_=smoothstep(.95,.9,r); b=mix(vec3(.25,.72,.9),b,a); a=max(a*(.8+.2*ns(q*7.)),in_*.2); a=max(a,smoothstep(.17+e,.17-e,length((z-vec2(-.3,-.42))*vec2(1.,.7)))*.95); }
  else if(k.x<1.5){ float r=abs(q.y)-(1.-q.x*q.x)*k.y; e=fwidth(q.y); a=smoothstep(e,-e,r); }
  else if(k.x<2.5){ vec2 at=mix(vec2(92.,86.),vec2(204.,254.),k.y)+q*27.; vec3 t=textureLod(L,(at-30.)/vec2(674.,842.),0.).rgb; float r=length(q)+(ns(q*2.4+k.y*70.)-.5)*.5; float l=min(t.r,min(t.g,t.b)); a=smoothstep(.95,.62,r)*mix(smoothstep(.14,.42,l),1.,.35*smoothstep(.8,.2,r)); b=t*1.12*c.rgb; }
  else { vec2 z=q*vec2(1.,1.+.45*q.x); float r=length(z)+(ns(q*2.3+k.y*50.)-.5)*.3; e=fwidth(r); a=1.-smoothstep(.8-e,.8+e,r); b=mix(vec3(.35,.78,.86),b,smoothstep(.15,.4,length(q-vec2(.12,-.05)))); }
  o=vec4(b*c.a*a,c.a*a);
}`];
/* What comes out of a cannon, and what turns round them: in flat colours, white at its heart, as the bubbles are. */
const JET: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, from, dir; uniform vec3 cam; uniform vec3 size; out vec2 q; void main(){ q=vec2(a.x*2.-1.,a.y); float w=mix(size.y,size.z,pow(q.y,.8))*1.5; vec2 p=from+dir*(q.y*size.x-6.)+vec2(-dir.y,dir.x)*q.x*w; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec3 size; uniform float T, power, born;
${NOISE}
void main(){
  float wide=mix(size.y,size.z,pow(q.y,.8)), y=q.y*size.x, x=q.x*1.5, X=x*wide; float n=fb(vec2(X*.045+3.,y*.013-T*7.)), n2=ns(vec2(X*.13,y*.02-T*10.)), n3=ns(vec2(X*.06+9.,y*.06-T*8.));
  float v=1.-abs(x)/(.82+(n3-.5)*.75*smoothstep(0.,.2,q.y)); float head=smoothstep(born,born-.16,q.y+(n-.5)*.2), h=v+(n-.5)*.9-q.y*.35;
  float a=smoothstep(0.,.06,h)*head*power; if(a<.01) discard;
  vec3 c=h>.42+.25*n2?vec3(.96,1.,1.):h>.2?vec3(.64,.93,1.):vec3(.24,.68,.92); c=mix(c,vec3(.4,.82,.97),smoothstep(.6,.66,n2)*.7);
  a*=mix(.95,.6,q.y)*smoothstep(1.,.75,q.y); o=vec4(c,a);
}`];
const SPIN: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid; uniform vec3 cam; uniform float R; out vec2 q, w; void main(){ q=a; vec2 p=mid+a*vec2(R,R*.8); w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; out vec4 o; uniform float T, power, side;
${NOISE}
void main(){
  if(w.x<30.||w.x>704.) discard; float v=0., heart=0.;
  /* Three rings of water, each leaning another way. */
  for(int i=0;i<3;i++){ float f=float(i), t=-.42+f*.42, c=cos(t), z=sin(t); vec2 e=vec2(q.x*c-q.y*z,(q.x*z+q.y*c)*(2.5-f*.25)); e.y+=(f-1.)*.36; if(side*e.y<-.012) continue; float r=length(e), a=atan(e.y,e.x)-T*(8.-f*1.3)-f*2.; vec2 at=vec2(cos(a),sin(a)); float n=fb(at*2.6+vec2(r*8.,f*5.)), lines=ns(vec2(r*34.+n*5.,f*9.)+at*1.4); float band=1.-abs(r-.72-(n-.5)*.26)/.2; float tail=.35+.65*(.5+.5*sin(a*1.+f)); float h=band*tail*1.1+(lines-.5)*2.1-.42+power*.2; v=max(v,h*step(0.,band)); }
  v-=smoothstep(.86,1.,max(abs(q.x),abs(q.y)))*2.; if(v<.05) discard; float f=smoothstep(.05,.05+fwidth(v)*1.5,v)*power; vec3 b=v>.62?vec3(.93,1.,1.):v>.3?vec3(.55,.88,.98):vec3(.2,.62,.88); f*=.8; o=vec4(b*f,f);
}`];

const PALE: [number, number, number][] = [[1, 1, 1], [.86, .98, 1], [.7, .94, 1]];
const bubble = (k: Kit, x: number, y: number, size: number, i: number, a: number) => k.bit(x, y, size, (rnd(i + 31) - .5) * .9, ...PALE[i % 3], a, 0, rnd(i + 7)), puff = (k: Kit, x: number, y: number, size: number, turn: number, i: number, a: number) => k.bit(x, y, size, turn, 1, 1, 1, a, 2, rnd(i + 5));
const slow = (age: number, how: number) => (1 - Math.exp(-age * how)) / how;
/** The two barrels, as he is then: the one on his back, and the one that looks at you. */
const barrels = (t: number) => { const h = large(t), kick = recoil(t); return [put(h, -8 + 8 * kick, -258 + 25 * kick), put(h, 108, 43)]; };
const back = (t: number, at: number) => (t > at ? Math.exp(-(t - at) * 4.5) * ease(t, at, at + .04) : 0), recoil = (t: number) => back(t, FIRE) + .6 * back(t, SHOT), firing = (t: number) => bump(t, FIRE, FIRE + .05, FIRE + .85, FIRE + 1.25), shooting = (t: number) => bump(t, SHOT, SHOT + .05, SHOT + .2, SHOT + .5);
/** A ball of bubbles round the one who grows: it comes together, and bursts. */
function change(k: Kit, at: number, x: number, y: number, r: number, seed: number, front: boolean, out: number) {
  return (t: number) => {
    const age = t - at, near = ease(age, -.42, -.06);
    if (age < 0 && near > 0) for (let i = front ? 1 : 0; i < 110; i += 2) { const a = rnd(i + seed) * Math.PI * 2 + age * 7, d = mix(2.6, .72 * Math.sqrt(rnd(i + seed + 1)), near) * r, [X, Y] = [x + Math.cos(a) * d, y + Math.sin(a) * d * .9]; if (i % 3) puff(k, X, Y, (12 + 20 * rnd(i + seed + 2)) * near * r / 85, a, i, near); else bubble(k, X, Y, 4 + 10 * rnd(i + seed + 2), i, near); }
    if (age >= 0) for (let i = front ? 1 : 0; i < 190; i += 2) { const life = .5 + rnd(i + seed) * 1.1; if (age > life) continue; const p = age / life, a = rnd(i + seed + 1) * Math.PI * 2, v = (.35 + rnd(i + seed + 2)) * out, d = r * .5 * rnd(i + seed + 3) + v * slow(age, 2.6), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d - age * age * 90 - age * 30, f = 1 - ease(p, .6, 1); if (i % 5 === 0 || (age < .3 && i % 2)) puff(k, X, Y, (16 + 24 * rnd(i + seed + 4)) * (1 - p * .7) * r / 85, a + age * 2, i, f); else bubble(k, X, Y, (3 + 11 * rnd(i + seed + 5) ** 2 * 1.4) * (1 - p * .2), i, f); }
  };
}
/** All that flies about, behind them or before them. */
function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = ease(t, .5, 1.1) * (1 - ease(t, 10.85, 11.65)), [, camY, camW] = k.cam, tall = camW * k.res[1] / k.res[0];
  // Bubbles that are always there, wherever one looks under the water.
  for (let i = front ? 1 : 0; i < 54; i += 2) { const size = front && i % 18 === 1 ? 13 + rnd(i) * 9 : 2 + 5.5 * rnd(i + 1) ** 2, y0 = rnd(i + 2) * 900 - t * (50 + size * 9), y = camY - tall * .6 + ((((y0 - camY) % (tall * 1.2)) + tall * 1.2) % (tall * 1.2)); if (y > SURFACE + 34) bubble(k, 40 + rnd(i + 3) * 655 + Math.sin(t * 1.8 + i) * 8, y, size, i, env * .8); }
  // He breathes out, and all of it goes up, and we go with it.
  if (t < 3) for (let i = front ? 1 : 0; i < 330; i += 2) {
    const born = .95 + (i / 330) ** .8 * 1, age = t - born; if (age < 0 || age > 1.7) continue;
    const up = age * 330 + age * age * 420, side = rnd(i + 40) - .5, x = 330 + side * (40 + Math.min(330, up * .5)) + Math.sin(age * 5 + i) * 7 + 16 * age, y = 392 - up * (.8 + .35 * rnd(i + 41)); if (y < SURFACE + 14) continue;
    const s = .35 + ease(age, 0, .5) * .65; if (i % 4 < 2) puff(k, x, y, (12 + 22 * rnd(i + 42)) * s, i + age, i, ease(age, 0, .1) * .95); else bubble(k, x, y, (4 + 13 * rnd(i + 43) ** 2) * s, i, ease(age, 0, .1));
  }
  // The camera comes through, and he jumps in: drops over the water, bubbles under it.
  const splash = (at: number, x: number, how: number, seed: number) => { for (let i = front ? 1 : 0; i < 170 * how; i += 2) { const age = t - at - rnd(i + seed) * .08, life = .55 + .75 * rnd(i + seed + 1); if (age < 0 || age > life) continue; const a = (rnd(i + seed + 2) - .5) * 2, v = (170 + 420 * rnd(i + seed + 3)) * Math.sqrt(how), X = x + Math.sin(a) * v * age * .7 + (rnd(i + seed + 4) - .5) * 150 * how, Y = SURFACE - Math.cos(a) * v * age + 640 * age * age, p = age / life; if (Y > SURFACE + 14) continue; if (i % 7 < 5) k.bit(X, Y, (3 + 8 * rnd(i + seed + 5)) * (1 - p * .4), age * 5 + i, .96, 1, 1, 1 - ease(p, .75, 1), 3, rnd(i)); else k.bit(X, Y, 14 + 24 * rnd(i + seed + 6), Math.atan2(-Math.cos(a) * v + 1280 * age, Math.sin(a) * v * .7), .9, 1, 1, 1 - ease(p, .6, 1), 1, .06); } };
  splash(2.08, 350, .7, 2000); splash(IN - .03, 392, 1.25, 2200);
  // Round Squirtle's feet the water plays, and it runs off him when he jumps.
  if (t > 1.9 && t < 3.9) for (let i = front ? 1 : 0; i < 60; i += 2) { const p = (t * (.7 + rnd(i + 60) * .5) + rnd(i + 61)) % 1, a = rnd(i + 62) * Math.PI * 2; if (t - p < 1.7 || t > JUMP + p * .8) continue; k.bit(SMALL[0] + Math.cos(a) * (70 + 26 * p), SMALL[1] + 88 + Math.sin(a) * 12 - Math.sin(p * Math.PI) * 26 * rnd(i + 63), (2 + 4 * rnd(i + 64)) * (1 - p * .5), i + t, .96, 1, 1, Math.min(1, p * 6) * (1 - p), 3, rnd(i)); }
  for (let i = front ? 1 : 0; i < 130; i += 2) { const born = JUMP + (i / 130) * .5, age = t - born, life = .4 + .4 * rnd(i + 80); if (age < 0 || age > life) continue; const [x, y] = put(small(born), (rnd(i + 81) - .5) * 150, 40 + 55 * rnd(i + 82)), Y = y + (rnd(i + 83) * 90) * age + 560 * age * age; if (Y < SURFACE) k.bit(x + (rnd(i + 84) - .5) * 150 * age, Y, 2 + 5 * rnd(i + 85), i + age * 5, .96, 1, 1, 1 - ease(age / life, .6, 1), 3, rnd(i)); }
  // What goes down with them, and stays behind.
  if (t > IN) for (let i = front ? 1 : 0; i < 330; i += 2) { const born = IN + (i / 330) * (SECOND - IN), age = t - born, quiet = born > 4.35 && born < 4.95; if (age < 0 || age > 1.3 || (quiet && i % 5)) continue; const life = .5 + .8 * rnd(i + 90); if (age > life) continue; const at = diver(born), [x, y] = put(at, (rnd(i + 91) - .5) * 190, (rnd(i + 92) - .5) * 170), p = age / life, X = x + (rnd(i + 93) - .5) * 70 * age, Y = y - age * (50 + 150 * rnd(i + 94)); if (Y < SURFACE + 12) continue; const s = Math.sqrt(at[2]); if (i % 6 < 2 && !quiet) puff(k, X, Y, (9 + 17 * rnd(i + 95)) * s * (1 - p * .6), i + age, i, 1 - ease(p, .5, 1)); else bubble(k, X, Y, (2.5 + 9 * rnd(i + 96) ** 2) * s * 1.2, i, 1 - ease(p, .7, 1)); }
  change(k, FIRST, 372, -262, 92, 3000, front, 560)(t); change(k, SECOND, 404, 356, 74, 3400, front, 430)(t);
  // Everything is drawn into the barrels.
  if (t > 8 && t < FIRE + .1) { const two = barrels(t); for (let i = front ? 1 : 0; i < 260; i += 2) { const p = (t * (1.5 + rnd(i + 110)) + rnd(i + 111)) % 1, [x, y] = two[i % 4 < 2 ? 0 : 1], a = rnd(i + 112) * Math.PI * 2 + p * p * 1.8, d = (1 - p * p) * (110 + 190 * rnd(i + 113)), on = bump(t, 8, 8.5, FIRE - .04, FIRE + .02) * Math.sin(p * Math.PI), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, own = large(t), [fx, fy] = put(own, -62, -112); if (Math.hypot(X - fx, Y - fy) < 112 * own[2]) continue; if (i % 3) k.bit(X, Y, 9 + 26 * p, a + .35, .8, .98, 1, on, 1, .05); else bubble(k, X, Y, (3 + 8 * rnd(i + 114)) * (1 - p * .7), i, on); } }
  // The one shot: straight up, and the water closes after it.
  if (t > SHOT && t < SHOT + 1.9) for (let i = front ? 1 : 0; i < 150; i += 2) { const born = SHOT + (i / 150) * .24, age = t - born, life = .5 + .85 * rnd(i + 230); if (age < 0 || age > life) continue; const [x, y] = barrels(born)[0], p = age / life, a = -Math.PI / 2 - .17 + (rnd(i + 231) - .5) * .5, d = 1500 * (.1 + .9 * rnd(i + 232)) * slow(age, 2.7), X = x + Math.cos(a) * d + 14 * Math.sin(age * 6 + i), Y = y + Math.sin(a) * d - 110 * age * age - 30 * age; if (i % 5 < 2) puff(k, X, Y, (10 + 16 * rnd(i + 233)) * (1 - p * .5), i + age, i, 1 - ease(p, .55, 1)); else bubble(k, X, Y, 3 + 9 * rnd(i + 234) ** 2, i, 1 - ease(p, .75, 1)); }
  // It fires: along the way of each of them, and out to all sides.
  if (t > FIRE && t < FIRE + 3.1) {
    for (let i = front ? 1 : 0; i < 600; i += 2) {
      const born = FIRE + (i / 600) * 1.02, age = t - born, life = .5 + .85 * rnd(i + 130); if (age < 0 || age > life) continue;
      const up = i % 4 < 2, [x, y] = barrels(born)[up ? 0 : 1], p = age / life, spread = (rnd(i + 131) - .5) * (up ? .62 : 1), a = (up ? -Math.PI / 2 - .17 : .98) + spread, v = (up ? 1750 : 1250) * (.12 + .95 * rnd(i + 132)), d = v * slow(age, 2.5), size = 1 + (up ? .8 : 2) * ease(d, 0, 300), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d - 130 * age * age - 24 * age;
      if (i % 5 < 2) puff(k, X, Y, (11 + 20 * rnd(i + 133)) * size * (1 - p * .55), i + age, i, 1 - ease(p, .55, 1)); else bubble(k, X, Y, (3 + 10 * rnd(i + 134) ** 2) * size, i, 1 - ease(p, .75, 1));
    }
    // And for a while bubbles go up all over.
    if (t > 9.3) for (let i = front ? 1 : 0; i < 150; i += 2) { const born = 9.3 + (i / 150) * 1.3, age = t - born, life = 1.2 + rnd(i + 150) * .8; if (age < 0 || age > life) continue; const p = age / life; bubble(k, 40 + rnd(i + 151) * 650 + Math.sin(age * 4 + i) * 9, 860 - rnd(i + 152) * 330 - age * (170 + 240 * rnd(i + 153)), 3 + 13 * rnd(i + 154) ** 2, i, Math.min(1, p * 8) * (1 - ease(p, .7, 1)) * (1 - ease(t, 11.05, 11.65))); }
  }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, shot } = k, { land, swim, bits, jet, spin } = k.programs;
  const was = shot(t - .012), now = shot(t + .012), env = ease(t, .3, .9) * (1 - ease(t, 10.75, 11.65)), vel = [(now[0] - was[0]) * .55 * env, (now[1] - was[1]) * .55 * env], whole = t < .3 ? 1 : t > 11.7 ? ease(t, 11.7, 11.95) : 1 - ease(t, .3, .42);
  const open = ease(t, 1, 1.3) * (1 - ease(t, 10.1, 10.4)), fire = firing(t), shot1 = shooting(t), hold = bump(t, 8.02, 8.85, FIRE - .02, FIRE + .05), two = barrels(t), blast = t > FIRE ? 1.05 * Math.exp(-(t - FIRE) * 2.4) + .2 * fire : t > SHOT ? 1.15 * Math.exp(-(t - SHOT) * 2.3) * ease(t, SHOT, SHOT + .05) : 0, gun = [(two[0][0] + two[1][0]) / 2, (two[0][1] + two[1][1]) / 2, .55 * hold + .5 * fire + .6 * shot1], dim = .95 * ease(t, 5.35, 6) * (1 - .2 * ease(t, SHOT, SHOT + .3)) * (1 - ease(t, FIRE, FIRE + 1.35));
  const lateFire = t - FIRE, lateGrow = t - FIRST, lateShot = t - SHOT, ring = lateFire > 0 ? [gun[0], gun[1], 30 + 720 * (1 - (1 - clamp(lateFire / 1.05)) ** 2), Math.exp(-lateFire * 2.4) * (1 - ease(lateFire, .8, 1.1))] : lateShot > 0 ? [two[0][0], two[0][1], 20 + 420 * (1 - (1 - clamp(lateShot / .9)) ** 2), .6 * Math.exp(-lateShot * 3) * (1 - ease(lateShot, .6, .9))] : lateGrow > 0 ? [372, -262, 30 + 460 * (1 - (1 - clamp(lateGrow / .9)) ** 2), .75 * Math.exp(-lateGrow * 3) * (1 - ease(lateGrow, .6, .9))] : [0, 0, 0, 0];
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, open, dim, blast, gun, pull: hold, ring, ink: t < 4 ? 1 - ease(t, .3, .85) : ease(t, 10.6, 11.65), whole, sheen: t > 11.55 ? mix(-.35, 1.7, ease(t, 11.55, 12.5)) : -9 });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const rings = (side: number) => { for (const [at, x, y, R] of [[FIRST, 372, -262, 215], [SECOND, 404, 356, 180]]) { const power = bump(t, at - .45, at - .12, at + .06, at + .4); if (power > 0) { over(); k.quad(spin, { cam, res, mid: [x, y], R: R * mix(.7, 1.25, ease(t, at - .4, at + .4)), T: t, power, side }); } } };
  const stream = (i: number) => { const power = t < FIRE ? (i ? 0 : .9 * shot1) : fire, since = t < FIRE ? SHOT : FIRE; if (power <= 0) return; const [x, y] = two[i], a = ((large(t)[3] + (i ? 57 : -98)) * Math.PI) / 180; k.net(jet, { cam, res, from: [x, y], dir: [Math.cos(a), Math.sin(a)], size: i ? [360, 19, 170] : t < FIRE ? [560, 15, 74] : [640, 19, 120], T: t, power, born: ease(t, since - .02, since + .22) * 1.3 }); };
  const figure = (who: number, { at, from, mid }: (typeof WHO)["blastoise"], pose: number[], more: Record<string, number | number[]>) => k.net(swim, { H: 3, cam, res, mid, sheet: at, part: [...from, at[2], at[3]], pose: [pose[0], pose[1], pose[2], (pose[3] * Math.PI) / 180], squash: [1, 1], who, T: t, env, open, alpha: 1 - whole, dark: 0, blast, gun, kick: 0, nod: 0, paddle: 0, wade: 0, gather: 0, ...more });
  scatter(k, t, false); k.bits(bits); rings(-1); stream(0);
  if (isSmall(t)) { const p = small(t), dip = bump(t, 2.62, 2.86, JUMP - .04, JUMP + .06), fly = bump(t, JUMP, JUMP + .12, IN - .08, IN); figure(2, WHO.squirtle, [p[0], p[1] + Math.sin(t * 3.4) * 3.5 * (1 - ease(t, 2.7, 2.9)), p[2] * (1 - ease(t, FIRST - .16, FIRST)), p[3]], { squash: [1 + .06 * dip - .05 * fly, 1 - .09 * dip + .07 * fly], nod: -.1 * bump(t, 2.3, 2.5, 2.7, 2.9), paddle: -.16 * fly, wade: 1 - ease(t, JUMP, JUMP + .1) }); }
  if (isMiddle(t)) { const p = middle(t); figure(1, WHO.wartortle, [p[0], p[1] + Math.sin(t * 2.6) * 4, p[2] * ease(t, FIRST - .1, FIRST + .02) * (1 - ease(t, SECOND - .12, SECOND)), p[3]], { nod: -.12 * bump(t, 4.5, 4.7, 4.85, 5), dark: .5 * ease(t, 5.5, 6) }); }
  if (isLarge(t)) { const p = large(t), float_ = env * (t > FIRE ? ease(t, 9.8, 10.4) : 1 - hold); figure(0, WHO.blastoise, [p[0], p[1] + Math.sin(t * 1.5) * 4 * float_, p[2], p[3]], { dark: t > 4 ? .97 * (1 - .3 * ease(t, SHOT, SHOT + .12) - (t > SHOT ? .5 * ease(t, SHOT, SHOT + .06) * Math.exp(-(t - SHOT) * 1.7) : 0)) * (1 - ease(t, 8.2, 8.9)) : 0, kick: recoil(t), nod: -.07 * hold + .1 * recoil(t) - .05 * bump(t, .7, 1, 1.15, 1.5), paddle: .5 * recoil(t) - .3 * hold, gather: hold }); }
  stream(1); rings(1); scatter(k, t, true); k.bits(bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  // Deep water, the beach, and down again.
  wind(.2, 2, { deep: true, kind: "lowpass", tone: [[0, 160], [.6, 260], [1, 700]], loud: [[.2, .7], [.8, .5]] });
  wind(.9, 1.2, { kind: "lowpass", tone: [[0, 300], [.8, 1500], [1, 2600]], loud: [[.3, .14], [.9, .34]], q: 2 });
  wind(2.04, 1.6, { tone: [[0, 1800], [.3, 900], [.7, 1500], [1, 700]], loud: [[.05, .4], [.3, .16], [.6, .2]], q: .3, pan: [.3, -.3] });
  wind(JUMP - .02, .4, { tone: [[0, 500], [.5, 1300], [1, 700]], loud: [[.4, .22]] });
  wind(IN - .02, .9, { kind: "bandpass", tone: [[0, 1100], [.12, 2600], [1, 420]], loud: [[.04, .75], [.3, .28]], q: .4 }); thud(IN, 150, 48, .45, .6);
  wind(IN + .1, 8.4, { deep: true, kind: "lowpass", tone: [[0, 420], [.35, 200], [1, 170]], loud: [[.04, .8], [.35, .6], [.9, .35]] });
  for (const at of [FIRST, SECOND]) { wind(at - .42, .5, { kind: "bandpass", tone: [[0, 380], [1, 2100]], loud: [[.9, .32]], q: 1.4 }); wind(at - .02, .8, { kind: "lowpass", tone: [[0, 2600], [1, 260]], loud: [[.04, .5], [.4, .16]] }); thud(at, 130, 52, .5, .55); }
  // Bubbles.
  for (let i = 0; i < 26; i++) { const at = [1, 3.7, 9.4][i % 3] + rnd(i) * 1.3, f = 380 + rnd(i + 1) * 700; wind(at, .09, { tone: [[0, f], [1, f * 1.8]], loud: [[.3, .16]], q: 9 }); }
  wind(5.1, .8, { tone: [[0, 900], [1, 260]], loud: [[.4, .3]], pan: [.4, -.2] });
  wind(8.05, 1.05, { deep: true, kind: "lowpass", tone: [[0, 80], [1, 420]], loud: [[.9, 1.5]] });
  thud(SHOT, 120, 42, .6, .6); wind(SHOT - .02, 1, { kind: "lowpass", tone: [[0, 3400], [.4, 1300], [1, 240]], loud: [[.03, .5], [.4, .2]] });
  thud(FIRE, 105, 28, 1.5, 1.15); wind(FIRE - .02, 1.5, { kind: "lowpass", tone: [[0, 4200], [.4, 1700], [1, 260]], loud: [[.02, .8], [.45, .45]] }); wind(FIRE - .02, 2.2, { deep: true, kind: "lowpass", tone: [[0, 1800], [.3, 600], [1, 100]], loud: [[.02, 1.9], [.3, 1], [.7, .3]] });
  say(7, 2.5, .65, 1); say(8, 4.55, .65, 1); say(9, 6.45, .5, .9); say(9, FIRE + .05, .85, .95);
}

/** The two who come first have cards of their own: here they take less time than they were given, and he has the rest. */
export const blastoise: Movie = quicker({ end: END, card: CARD, art: ART, top: TOP, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, flow: 5 }, voices: [7, 8, 9], net: [64, 72], programs: { land: LAND, swim: SWIM, bits: BITS, jet: JET, spin: SPIN }, paint, score }, 1.7, 6, .95);
