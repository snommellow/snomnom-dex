// Venusaur ex, 151 198. Bulbasaur (166), Ivysaur (167) and this one are three gardens by the same artist, and side by side they are one. A petal comes loose from the flower and drifts back to where Bulbasaur sleeps; it lands on the bulb, the bulb swells, and off it goes: a hop to the pond, where Ivysaur's vine touches the water, and another one home, where the flower opens and all of the garden blooms round it.
// Everything that flies about is cut out of the three cards: the petals, the leaves, the vine.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, slow, TURN, quicker } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 13.3;
/** How far to the left the other two gardens are, and from where to where the long picture of both (flow.webp) goes. */
const POND = -604, WOOD = -1178, LONG = { x0: -1148, x1: 100, y0: 96, y1: 872 };
/* ---------- When ---------- */
const LOOSE = 1.05, LANDS = 2.82, JUMP = 3.55, FIRST = 3.86, BANK = 4.18, TOUCH = 4.84, LEAP = 5.62, SECOND = 5.96, HOME = 6.32, OPENS = 6.36, FOLDS = 7.9, BLOOM = 9.2;
/* ---------- Who: on the sheet from where and how large, which place of the card its corner is, and what it turns round ---------- */
const SHEET = [2004, 1690], WHO = [{ at: [0, 0, 1134, 876], from: [149, 161], mid: [357, 330] }, { at: [1140, 0, 861, 666], from: [226, 170], mid: [378, 300] }, { at: [0, 882, 747, 693], from: [130, 129], mid: [255, 262] }];
const V = WHO[0].mid, I = [WHO[1].mid[0] + POND, WHO[1].mid[1]], B = [WHO[2].mid[0] + WOOD, WHO[2].mid[1]];
/* Where they are: x, y, how large, how far round. */
const small = path([[0, ...B, 1, 0], [JUMP - .2, ...B, 1, 0], [JUMP - .04, B[0] - 6, B[1] + 7, 1, -.07], [JUMP + .1, B[0] + 84, B[1] - 34, .94, .1], [FIRST, mix(B[0], I[0], .5), 214, .6, .34], [FIRST + .1, mix(B[0], I[0], .62), 212, .4, .5]]);
const middle = path([[FIRST - .1, mix(B[0], I[0], .4), 214, .4, -.4], [FIRST, mix(B[0], I[0], .5), 214, .6, -.2], [BANK - .1, I[0] - 74, I[1] - 30, .98, .06], [BANK, ...I, 1, 0], [LEAP - .22, ...I, 1, 0], [LEAP - .04, I[0] - 7, I[1] + 7, 1, -.06], [LEAP + .1, I[0] + 80, I[1] - 20, .94, .08], [SECOND, -70, 246, .62, .3], [SECOND + .1, 10, 240, .4, .5]]);
const large = path([[0, ...V, 1, 0], [SECOND - .1, ...V, 1, 0], [SECOND - .09, -120, 250, .3, -.3], [SECOND, -70, 246, .46, -.22], [HOME - .1, 284, 286, .98, -.03], [HOME, ...V, 1, 0], [END, ...V, 1, 0]]);

/* ---------- The camera: as if it stayed in this garden, and how far off it is ---------- */
const away = path([[0, 0], [1.25, 0], [2.42, WOOD], [JUMP - .02, WOOD], [BANK + .06, POND], [LEAP - .02, POND], [HOME + .06, 0], [END, 0]]);
const shots = (wide: number) => (wide < 1
  ? [[.95, 357, 455, 330], [1.3, 355, 455, 325], [1.85, 340, 455, 335], [2.5, 262, 392, 268], [3.3, 256, 372, 250], [JUMP, 262, 374, 254], [FIRST, 320, 420, 320], [BANK, 372, 404, 300], [TOUCH, 366, 430, 318], [5.3, 376, 396, 292], [LEAP, 382, 390, 288], [SECOND, 368, 440, 330], [HOME, 358, 455, 332], [6.7, 356, 455, 325], [7.5, 358, 456, 336], [BLOOM - .25, 357, 430, 312], [BLOOM + .35, 358, 448, 340], [10.9, 362, 462, 345]]
  : [[.95, 357, 300, 480], [1.3, 352, 296, 480], [1.85, 330, 310, 590], [2.5, 268, 250, 440], [3.3, 258, 240, 380], [JUMP, 264, 238, 388], [FIRST, 320, 250, 540], [BANK, 372, 272, 490], [TOUCH, 372, 336, 636], [5.3, 378, 262, 450], [LEAP, 382, 254, 450], [SECOND, 368, 270, 590], [HOME, 360, 312, 610], [6.7, 357, 308, 540], [7.5, 358, 320, 610], [BLOOM - .25, 357, 312, 560], [BLOOM + .35, 358, 306, 648], [10.9, 362, 340, 642]]);
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => .5 * hit(t, BANK, 7) + 1.3 * hit(t, HOME, 4) + 1.3 * hit(t, BLOOM, 3) + .25 * bump(t, 5.2, 5.5, LEAP - .05, LEAP);

/* ---------- How it is drawn ---------- */
const SWAY = `/* How the wind moves what grows there. */
vec2 sway(vec2 p){ float t=T*.55; return env*(vec2(fb(p*.0085+vec2(t,0.)),fb(p*.0085+vec2(5.,t)))-.5)*vec2(17.,9.); }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel; uniform vec3 cam, tap, wave, shade; uniform float veil, T, env, open, ink, whole, sheen, dull;
${NOISE}
${SWAY}
const vec4 ART=vec4(30.,30.,704.,872.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
vec3 one(vec2 q){ vec3 c=vec3(0.); if(q.x>28.||open<.01) c=texture(L,inArt(q)).rgb; if(open>0.&&q.x<${LONG.x1}.){ vec2 u=vec2((q.x-(${LONG.x0}.))/${LONG.x1 - LONG.x0}.,(q.y-${LONG.y0}.)/${LONG.y1 - LONG.y0}.); vec4 f=texture(F,clamp(u,.001,.999)); c=mix(c,f.rgb,q.x<31.?1.:f.a); } return c; }
vec3 land(vec2 q){ if(length(vel)<2.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=one(q+vel*((float(i)+.5+j*.8)/9.-.5)); return c/9.; }
vec3 scene(vec2 p){
  vec2 q=p+sway(p); float lift=0.;
  /* The pond: it is never quite still, and rings go out from where the vine touches it. */
  float pond=open*smoothstep(${POND + 70}.,${POND + 130}.,p.x)*smoothstep(${POND + 700}.,${POND + 610}.,p.x)*smoothstep(410.,450.,p.y+(p.x-(${POND}.)-346.)*.28);
  if(pond>0.){ vec2 d=(p-vec2(${POND + 346}.,510.))*vec2(1.,1.75); float r=length(d); q+=pond*(vec2(ns(vec2(p.x*.02,p.y*.05-T*.9)),ns(vec2(p.x*.03+4.,p.y*.05+T*.8)))-.5)*vec2(8.,4.)*env; if(tap.z>0.){ float w=0.; for(int i=0;i<3;i++){ float f=tap.x-float(i)*70.; w+=exp(-pow((r-f)/17.,2.))*step(0.,f); } w*=tap.z*pond; q-=normalize(d+.001)*w*15.; lift+=w*.2; } }
  /* The garden blooms from where Venusaur lands, outwards. */
  vec2 g=p-vec2(357.,400.); float far=length(g*vec2(1.,1.12))+(ns(p*.02)-.5)*70., w=exp(-pow((far-wave.x)/46.,2.))*wave.y; q-=g/max(far,1.)*w*34.;
  vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15));
  if(dull>0.){ float sleeps=dull*smoothstep(60.,230.,p.x)*smoothstep(wave.x-30.,wave.x+50.,far); c=mix(c,mix(vec3(l),c,.35)*vec3(.62,.86,.66)*.86,sleeps); }
  c+=c*w*.3+vec3(1.,.8,.55)*w*.05+vec3(.8,1.,.95)*lift*(1.2-l);
  /* Sun through the leaves, and the shadow under whoever stands there. */
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.13,p.y*.006-T*.05)); c*=1.+env*(smoothstep(.45,.85,sun)*.24-.06);
  vec2 e=(p-shade.xy)/vec2(150.,26.); c*=1.-shade.z*exp(-dot(e,e)*1.6);
  return c;
}
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=max(open,smoothstep(px,-px,d)); vec3 c=vec3(0.);
  if(on>0.){
    float art=max(open,step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w)); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p); a+=((h1(floor(p*2.6))-.5)*.04+(h1(floor(p*1.3)+9.)-.5)*.022)*env;
      float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05))*(1.-open); print=mix(a,print,max(written,whole));
    }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){
    vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.06,.1,.08),z*.42,.75);
    float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on);
  }
  o=vec4(c,mix(veil,1.,on));
}`];
/* The three of them, on a net: 0 Venusaur, 1 Ivysaur, 2 Bulbasaur. What grows in front of them at home stays in front (mask: green, blue). */
const GROW: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid, squash; uniform vec3 cam; uniform vec4 pose, part, sheet; uniform float who, T, env, swell, flap, nod; out vec2 u, w, own;
${TURN}
void main(){
  u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0]}.,${SHEET[1]}.); vec2 p=part.xy+a*part.zw, b=p; own=b; float breath=sin(T*(who>1.5?2.3:1.9))*env;
  if(who<.5){
    float x=abs(b.x-357.), f=smoothstep(328.,296.,b.y)*mix(1.,smoothstep(290.,250.,b.y),smoothstep(66.,40.,x));
    p.y-=(425.-b.y)*.014*breath; p.y+=nod*9.*round_(b,vec2(357.,390.),vec2(150.,90.));
    /* The flower: folded up, open, and beating slowly. */
    p=mix(p,vec2(357.,300.)+(p-vec2(357.,300.))*vec2(mix(.5,1.,swell),mix(.8,1.,swell)),f); p.y+=f*smoothstep(26.,150.,x)*(sin(T*1.7-x*.013)*5.5*env-flap*24.); p.x+=f*sign(b.x-357.)*smoothstep(26.,150.,x)*flap*7.;
    float leaf=smoothstep(100.,165.,x)*smoothstep(288.,318.,b.y)*smoothstep(372.,345.,b.y); p.y+=leaf*(sin(T*2.1+b.x*.02)*4.5*env-flap*15.);
  } else if(who<1.5){
    float bud=smoothstep(268.,238.,b.y)*smoothstep(78.,50.,abs(b.x-378.)); p.y-=(385.-b.y)*.016*breath; p.y+=nod*8.*round_(b,vec2(378.,345.),vec2(120.,80.));
    p=mix(p,vec2(379.,262.)+(p-vec2(379.,262.))*(1.+vec2(.2,.17)*swell),bud); p=turn(p,vec2(379.,262.),bud*(sin(T*2.2)*.045*env+sin(T*31.)*.03*swell));
    float x=abs(b.x-378.), leaf=smoothstep(55.,135.,x)*smoothstep(350.,325.,b.y); p.y+=leaf*(sin(T*2.4+b.x*.015)*5.*env-flap*22.);
  } else {
    float bulb=smoothstep(258.,222.,b.y+22.*smoothstep(228.,250.,b.x)); p.y-=(345.-b.y)*.03*breath; p=mix(p,vec2(238.,258.)+(p-vec2(238.,258.))*(1.+vec2(.17,.22)*swell+vec2(-.012,.03)*breath),bulb); p=turn(p,vec2(238.,258.),bulb*sin(T*29.)*.025*swell); p.y+=nod*7.*round_(b,vec2(320.,290.),vec2(90.,75.));
  }
  p-=mid; p*=pose.z; p.y=mix(p.y,p.y*squash.y,1.)+(1.-squash.y)*90.*pose.z; p.x*=squash.x; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H, M; uniform float who, T, env, open, alpha, behind, lit;
${NOISE}
${SWAY}
void main(){
  vec4 c=texture(H,u); if(c.a<.004) discard;
  if(behind>0.){ vec2 q=w+sway(w); if(who>.5) q+=who<1.5?vec2(${-POND}.,400.):vec2(${-WOOD}.,0.); vec3 m=texture(M,(clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; c.a*=1.-behind*(who<.5?m.g:m.b); }
  float sun=ns(vec2(w.x*.011+w.y*.004+T*.13,w.y*.006-T*.05)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.2-.05); c.rgb+=(c.rgb*.42+vec3(.09,.075,.01))*lit;
  if(open<.5&&(w.x<30.||w.x>704.||w.y<30.)||w.y>872.) c.a=0.; o=vec4(c.rgb,c.a*alpha);
}`];
/* A vine: the one on Ivysaur's card, pulled straight, and laid along any line. Its tip keeps its shape however long it is. */
const POINTS = 14, VINE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float far, thick; out vec2 u, w;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4);
  float s=a.x*far, end=far-s, at=end<62.?215.7-end:s/max(far-62.,1.)*153.7; u=vec2(760.+at*3.,1301.+a.y*94.)/vec2(${SHEET[0]}.,${SHEET[1]}.); p+=vec2(-d.y,d.x)*(a.y-.5)*31.3*thick; w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H; uniform float open;
void main(){ vec4 c=texture(H,u); if(c.a<.004||(open<.5&&(w.x<30.||w.x>704.||w.y<30.))||w.y>872.) discard; o=c; }`];
/* What the pond shows of Ivysaur. */
const MIRROR: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; out vec2 q, w; void main(){ q=a*.5+.5; w=vec2(${POND + 346}.,398.)+q*vec2(124.,102.); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; out vec4 o; uniform sampler2D H; uniform float T, alpha, rough;
${NOISE}
void main(){ vec2 z=q+(vec2(ns(vec2(w.y*.1-T*1.6,w.x*.03)),ns(vec2(w.x*.05,w.y*.08+T*1.3)))-.5)*vec2(.05,.03)*(1.+rough*1.3); if(z.x<0.||z.y<0.||z.x>1.||z.y>1.) discard; vec4 c=texture(H,(vec2(1520.,1290.)+z*vec2(372.,306.))/vec2(${SHEET[0]}.,${SHEET[1]}.)); o=vec4(c.rgb,c.a*alpha); }`];
/* What flies about: 0 and 1 petals, 2 the red leaf, 3 to 5 green ones, 6 a blossom, all of them as they are on the cards, turning over in the air; 7 a grain of light or a drop. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D H; uniform float open;
void main(){ if((open<.5&&(w.x<30.||w.x>704.||w.y<30.))||w.y>872.) discard;
  if(k.x<6.5){ float f=max(abs(k.y),.16); vec2 z=vec2(q.x/f*(k.y<0.?-1.:1.),q.y); if(abs(z.x)>1.) discard; float i=floor(k.x+.5); vec2 at=vec2(860.+mod(i,6.)*204.,982.+floor(i/6.)*204.)+z*98.; vec4 t=texture(H,at/vec2(${SHEET[0]}.,${SHEET[1]}.)); o=vec4(t.rgb*c.rgb*(k.y<0.?.86:1.),1.)*t.a*c.a; }
  else { float r=length(q), e=fwidth(r), a=1.-smoothstep(.9-e-k.y,.9,r); o=vec4(c.rgb,1.)*a*c.a; } }`];

/* ---------- Vines ---------- */
type Line = number[][];
const line = (points: Line) => { const at = [0]; points.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])); }); return { way: path(points.map((p, i) => [at[i], ...p])), far: at[at.length - 1] }; };
const on = (dx: number, points: Line) => line(points.map(([x, y]) => [x + dx, y]));
const TOPOND = on(POND, [[283, 259], [259, 242.7], [239, 233], [219.6, 231.8], [204, 233], [194.6, 240.5], [186, 253.6], [178, 271], [174, 290.6], [175, 308], [182.6, 332], [191, 353.7], [202, 375.5], [217.5, 395], [237, 406], [254.5, 411], [280.6, 412.5], [306.7, 413.5], [321, 418], [333, 432], [341, 449], [345, 467], [346, 484], [346, 513]]);
const ASIDE = on(POND, [[427, 228], [435.4, 222.5], [452.7, 214], [466.5, 209], [477.8, 207.5], [488, 210.5], [496, 219.3], [503, 232.3], [506, 246], [501.5, 260], [492, 279], [485.5, 291], [479.4, 305], [477.5, 314], [477.5, 349]]);
const LEFT = line([[232, 345], [190, 352], [150, 338], [118, 304], [100, 260], [98, 214], [116, 178], [148, 164], [176, 178]]), RIGHT = line([[482, 345], [524, 352], [566, 336], [600, 300], [620, 254], [622, 206], [604, 168], [572, 154], [544, 170]]);
/** One of them, so much of it (0 to 1), and how it swings: `curl` rolls its end up. */
function vine(k: Kit, open: number, { way, far }: ReturnType<typeof line>, much: number, t: number, swing: number, curl: number, thick: number) {
  if (much <= .01) return; const is = far * much, V: number[] = [];
  let [x, y] = way(0); const step = is / (POINTS - 1);
  for (let i = 0; i < POINTS; i++) {
    V.push(x, y, 0, 0); const s = (i + .5) * step, a = way(Math.max(0, s - 2)), b = way(s + 2), p = i / (POINTS - 1), turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + swing * Math.sin(t * 5.2 - p * 4.5) * p + curl * p * p;
    x += Math.cos(turn) * step; y += Math.sin(turn) * step;
  }
  // Without swing or curl it lies exactly where it is printed.
  const still = 1 - clamp((Math.abs(swing) + Math.abs(curl)) / .02); if (still > 0) for (let i = 0; i < POINTS; i++) { const [X, Y] = way(i * step); V[i * 4] = mix(V[i * 4], X, still); V[i * 4 + 1] = mix(V[i * 4 + 1], Y, still); }
  k.net(k.programs.vine, { H: 3, cam: k.cam, res: k.res, "V[0]": V, far: Math.max(is / thick, 1), thick: thick * clamp(is / 70), open });
}

/* ---------- What flies about ---------- */
const GREEN = [3, 4, 5], PINK = [0, 1, 0, 1, 0, 6, 1];
const leaf = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a: number, light = 1) => k.bit(x, y, size, turn, light, light, light, a, kind, Math.abs(Math.cos(over)) < .05 ? .05 : Math.cos(over));
/** Leaves (or petals) close round the one who grows, and burst. */
function change(k: Kit, t: number, at: number, x: (t: number) => number[], r: number, size: number, n: number, kinds: number[], seed: number, front: boolean) {
  const age = t - at; if (age < -.3 || age > 2) return;
  const near = ease(age, -.27, -.05);
  if (age < 0) { const [X, Y] = x(t); for (let i = front ? 1 : 0; i < n; i += 2) { const a = rnd(i + seed) * Math.PI * 2 + age * 9, d = mix(2.4, .86 * Math.sqrt(rnd(i + seed + 1)), near) * r; leaf(k, X + Math.cos(a) * d, Y + Math.sin(a) * d * .82, size * (.7 + .6 * rnd(i + seed + 2)) * near, a + 1.2, age * 12 + i, kinds[i % kinds.length], near); } return; }
  const [X, Y] = x(at); for (let i = front ? 1 : 0; i < n; i += 2) { const life = .55 + 1.1 * rnd(i + seed + 3); if (age > life) continue; const p = age / life, a = rnd(i + seed) * Math.PI * 2, d = .86 * Math.sqrt(rnd(i + seed + 1)) * r + (260 + 720 * rnd(i + seed + 4)) * slow(age, 3.4); leaf(k, X + Math.cos(a) * d + 260 * slow(age, 3), Y + Math.sin(a) * d * .82 + 90 * age * age - 40 * age, size * (.7 + .6 * rnd(i + seed + 2)) * (1 - .35 * p), a + 1.2 + age * 3 * (rnd(i) - .5), age * (5 + 6 * rnd(i + 5)) + i, kinds[i % kinds.length], 1 - ease(p, .75, 1)); }
}
/** Out to the sides and up from the ground, where somebody takes off or lands. */
function kick(k: Kit, t: number, at: number, x: number, y: number, wide: number, size: number, n: number, kinds: number[], seed: number, front: boolean) {
  const age = t - at; if (age < 0 || age > 1.7) return;
  for (let i = front ? 1 : 0; i < n; i += 2) { const life = .6 + rnd(i + seed); if (age > life) continue; const p = age / life, side = rnd(i + seed + 1) * 2 - 1, v = 200 + 420 * rnd(i + seed + 2); leaf(k, x + side * wide * .55 + side * wide * 3.2 * slow(age, 3), y - v * slow(age, 2.6) + 190 * age * age, size * (.6 + .7 * rnd(i + seed + 3)) * ease(age, 0, .08), i + age * 3 * side, age * 8 + i, kinds[i % kinds.length], 1 - ease(p, .7, 1)); }
}
const top = (t: number) => { const s = ease(t, 2.95, 3.4); return [B[0] - 14, 150 - 22 * s]; };
const loose = path([[LOOSE, 246, 232, 24, .4, 0], [1.3, 206, 196, 26, -.3, 1.2], [1.6, 20, 214, 27, .5, 4], [2, -560, 176, 27, -.4, 8], [2.36, -868, 118, 26, .4, 10.6], [2.6, -958, 122, 25, -.3, 11.8], [LANDS, B[0] - 14, 150, 24, .5, 12.566], [END, B[0] - 14, 150, 24, .5, 12.566]]);
function scatter(k: Kit, t: number, front: boolean, env: number) {
  k.clear(); const [cx, cy, cw] = k.cam, tall = cw * k.res[1] / k.res[0];
  // Grains of light in the sun, everywhere.
  for (let i = front ? 1 : 0; i < 60; i += 2) { const p = (t * (.1 + .1 * rnd(i)) + rnd(i + 1)) % 1, X = ((rnd(i + 2) * 900 - cx * .9) % (cw * 1.2) + cw * 1.2) % (cw * 1.2) - cw * .6; k.bit(cx + X + Math.sin(t * 1.4 + i) * 8, cy + (.55 - p * 1.1) * tall, (1.2 + 2.2 * rnd(i + 5)) * (front ? 1.5 : 1), 0, 1, .98, .72, .8 * Math.sin(p * Math.PI) * env, 7, .5); }
  // One petal comes loose, others after it, and all of them go where the camera goes.
  if (front && t > LOOSE && t < JUMP + .3) { const [x, y, size, turn, over] = loose(t), sits = ease(t, LANDS - .02, LANDS), [bx, by] = top(t), off = Math.max(0, t - JUMP + .02); leaf(k, mix(x, bx, sits) - 60 * off, mix(y, by, sits) - 420 * off + 900 * off * off, size * ease(t, LOOSE, LOOSE + .14), turn, over + off * 14, 0, 1 - ease(off, .15, .3)); }
  if (t > 1.1 && t < 3.2) for (let i = front ? 1 : 0; i < 44; i += 2) { const born = 1.12 + .55 * rnd(i + 20), age = t - born, life = 1 + .5 * rnd(i + 21); if (age < 0 || age > life) continue; const p = age / life, x = mix(150 + 330 * rnd(i + 22), -700 - 420 * rnd(i + 23), ease(p, -.12, 1.05)); leaf(k, x, 180 + 230 * rnd(i + 24) + Math.sin(age * 4 + i) * 34 + (tall > 500 ? 150 * rnd(i + 25) : 0), (10 + 13 * rnd(i + 26)) * (front ? 1.25 : .9), age * 3 + i, age * 7 + i, PINK[i % 7], ease(p, 0, .1) * (1 - ease(p, .8, 1))); }
  // The bulb fills with light before the hop.
  if (t > 2.85 && t < JUMP) for (let i = front ? 1 : 0; i < 50; i += 2) { const p = (t * 1.5 + rnd(i + 30)) % 1, a = rnd(i + 31) * Math.PI * 2, d = (1 - p * p) * (70 + 90 * rnd(i + 32)); k.bit(B[0] - 14 + Math.cos(a) * d, 200 + Math.sin(a) * d * .8, 1.6 + 2.4 * rnd(i + 33), 0, .9, 1, .5, Math.sin(p * Math.PI) * ease(t, 2.85, 3.1), 7, .4); }
  kick(k, t, JUMP - .02, B[0], 345, 120, 15, 46, GREEN, 500, front); change(k, t, FIRST, (u) => { const [x, y] = small(u); return [x, y - 12]; }, 110, 31, 170, GREEN, 700, front);
  kick(k, t, BANK - .02, I[0], 380, 150, 13, 30, GREEN, 900, front);
  // Leaves it had round it come along for a while.
  if (t > JUMP - .05 && t < FIRST + .5) for (let i = front ? 1 : 0; i < 34; i += 2) { const [x, y, size, turn] = small(Math.min(t, FIRST)), u = -118 + 120 * rnd(i + 70), v = 40 + 52 * rnd(i + 71), off = Math.max(0, t - JUMP - .12 - .25 * rnd(i + 72)); leaf(k, x + (u * Math.cos(turn) - v * Math.sin(turn)) * size - 330 * off, y + (u * Math.sin(turn) + v * Math.cos(turn)) * size + 30 * off + 500 * off * off, (17 + 9 * rnd(i + 73)) * size * ease(t, JUMP - .05, JUMP + .04), i + off * 5, 1 + rnd(i) * .7 + off * 9, GREEN[i % 3], 1 - ease(off, .3, .55)); }
  // The vine touches the pond.
  if (front && t > TOUCH && t < TOUCH + .8) for (let i = 0; i < 20; i++) { const age = t - TOUCH, side = rnd(i + 40) * 2 - 1, v = 90 + 210 * rnd(i + 41), y = 512 - v * age + 520 * age * age; if (y > 520) continue; k.bit(POND + 346 + side * (13 + 210 * age), y, (1.8 + 2.8 * rnd(i + 42)) * ease(age, 0, .1), 0, .5, .86, .97, 1, 7, .12); }
  if (t > 5.1 && t < LEAP) for (let i = front ? 1 : 0; i < 60; i += 2) { const p = (t * 1.6 + rnd(i + 50)) % 1, a = rnd(i + 51) * Math.PI * 2, d = (1 - p * p) * (80 + 90 * rnd(i + 52)); k.bit(I[0] + Math.cos(a) * d, 215 + Math.sin(a) * d * .8, 1.6 + 2.6 * rnd(i + 53), 0, 1, .82, .8, Math.sin(p * Math.PI) * ease(t, 5.1, 5.35), 7, .4); }
  kick(k, t, LEAP - .02, I[0], 380, 130, 14, 40, [3, 4, 5, 0, 1], 1100, front); change(k, t, SECOND, middle, 122, 34, 170, PINK, 1300, front);
  // It lands, the flower opens, and it rains petals.
  kick(k, t, HOME - .01, V[0], 432, 230, 18, 60, [0, 3, 1, 2, 0, 5, 6], 1500, front);
  if (t > OPENS && t < OPENS + 2) for (let i = front ? 1 : 0; i < 40; i += 2) { const age = t - OPENS - .2 * rnd(i + 160), life = .9 + .9 * rnd(i + 161); if (age < 0 || age > life) continue; const a = -Math.PI * rnd(i + 162), d = 60 + 420 * rnd(i + 163) * slow(age, 2.4); leaf(k, V[0] + Math.cos(a) * d, 240 + Math.sin(a) * d * .8 + 60 * age * age, (8 + 9 * rnd(i + 164)) * ease(age, 0, .1), i + age * 2, age * 6 + i, PINK[i % 7], 1 - ease(age / life, .65, 1)); }
  // The sun goes into the folded flower.
  if (t > FOLDS && t < BLOOM + .05) for (let i = front ? 1 : 0; i < 190; i += 2) { const p = (t * (1.05 + .5 * rnd(i + 170)) + rnd(i + 171)) % 1, a = rnd(i + 172) * Math.PI * 2 + 1.5 * p * p, d = (1 - p * p) * (120 + 300 * rnd(i + 173)) + 26, size = 1.8 + 3.4 * rnd(i + 174); k.bit(V[0] + Math.cos(a) * d, 232 + Math.sin(a) * d * .8, size * (1 - .4 * p), 0, 1, .96, .58, Math.sin(p * Math.PI) * bump(t, FOLDS, FOLDS + .45, BLOOM - .08, BLOOM + .04), 7, .4); }
  // Where the wave goes over the garden, blossoms come up, one after another.
  if (t > BLOOM) for (let i = front ? 1 : 0; i < 120; i += 2) { const x = 40 + 655 * rnd(i + 180), y = front ? 470 + 390 * rnd(i + 181) : 130 + 340 * rnd(i + 181), far = Math.hypot(x - 357, (y - 400) * 1.12), at = BLOOM + 1.5 * (1 - Math.sqrt(Math.max(0, 1 - clamp((far - 40) / 900)))) + .1 * rnd(i + 182), age = t - at, life = 1.5 + .6 * rnd(i + 183); if (age < 0 || age > life) continue; if (!front && Math.abs(x - 357) < 190) continue; leaf(k, x, y - 16 * ease(age, 0, .5), (11 + 12 * rnd(i + 184)) * (ease(age, 0, .24) + .22 * bump(age, .14, .26, .28, .5)) * (1 - ease(age, life - .5, life)), i + .5 * Math.sin(age * 3 + i), .35 * Math.sin(age * 2 + i), i % 3 === 0 ? 1 : 6, 1 - ease(age, life - .35, life)); }
  if (t > BLOOM) for (let i = front ? 1 : 0; i < 190; i += 2) { const born = BLOOM + .02 + .5 * rnd(i + 60) ** 2, age = t - born, life = 1.3 + 1.3 * rnd(i + 61); if (age < 0 || age > life || (front && i % 3)) continue; const p = age / life, a = -Math.PI * (.02 + .96 * rnd(i + 62)), d = 40 + (520 + 760 * rnd(i + 63)) * slow(age, 2.6), fall = 34 * age * age + 26 * age; leaf(k, V[0] + Math.cos(a) * d + Math.sin(age * 3 + i) * 16 * p, 235 + Math.sin(a) * d * .8 + fall * (1 + rnd(i + 64)), (9 + 13 * rnd(i + 65)) * (front ? 1.25 : .9) * ease(age, 0, .12), i + age * 2 * (rnd(i + 66) - .5), age * (3 + 4 * rnd(i + 67)) + i, PINK[i % 7], 1 - ease(p, .72, 1)); }
}

function paint(k: Kit, t: number) {
  const { gl, res, programs } = k; k.cam = [k.cam[0] + away(t)[0], k.cam[1], k.cam[2]]; const cam = k.cam;
  const { env, vel, whole, ink, sheen } = frame(t, END, (u) => { const [x, y, w] = k.shot(u); return [x + away(u)[0], y, w]; }), open = ease(t, .95, 1.2) * (1 - ease(t, 6.75, 7.1));
  const since = t - TOUCH, tap = [Math.max(0, since) * 235, 0, since > 0 ? ease(since, 0, .08) * Math.exp(-since * 1.15) : 0], grown = Math.max(0, t - BLOOM), wave = t < 4 ? [2000, 0] : [grown > 0 ? 40 + 900 * (1 - (1 - clamp(grown / 1.5)) ** 2) : -200, grown > 0 ? 1.35 * ease(grown, 0, .08) * (1 - ease(grown, .7, 1.45)) : 0];
  const who = t < 2.3 ? 0 : t < FIRST ? 2 : t < SECOND ? 1 : 0, pose = who === 0 ? large(t) : who === 1 ? middle(t) : small(t), air = who === 0 ? (t > 4 ? HOME - t : 0) : who === 1 ? Math.max(BANK - t, t - LEAP) : t - JUMP, stands = 1 - clamp(air / .12);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, open, ink, whole, sheen, tap, wave: [...wave, 0], shade: [pose[0], who === 0 ? 428 : who === 1 ? 380 : 346, .3 * stands * env * (who ? 1 : .6)], dull: bump(t, 4.6, 5.4, 11.3, 11.7) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), fly = (front: boolean) => { scatter(k, t, front, env); k.set(programs.bits, { H: 3, open }); k.bits(programs.bits); };
  const crouch = bump(t, JUMP - .22, JUMP - .06, JUMP - .03, JUMP + .05) + bump(t, BANK - .01, BANK + .06, BANK + .08, BANK + .34) + bump(t, LEAP - .24, LEAP - .06, LEAP - .03, LEAP + .05) + 1.1 * bump(t, HOME - .01, HOME + .06, HOME + .09, HOME + .42) + .8 * bump(t, FOLDS + .2, BLOOM - .2, BLOOM - .05, BLOOM + .1), reach = bump(t, JUMP + .02, JUMP + .1, FIRST, BANK - .02) + bump(t, LEAP + .02, LEAP + .1, SECOND, HOME - .02);
  const opened = t < 4 ? 1 : mix(.12, 1, ease(t, OPENS, OPENS + .34)) + .1 * bump(t, OPENS + .16, OPENS + .36, OPENS + .4, OPENS + .8) - .62 * bump(t, FOLDS, BLOOM - .3, BLOOM - .04, BLOOM + .2) + .27 * bump(t, BLOOM + .02, BLOOM + .3, BLOOM + .6, BLOOM + 1.7), swell = who === 0 ? opened : who === 1 ? ease(t, 5.05, 5.5) : ease(t, 2.95, 3.4);
  fly(false);
  const alpha = 1 - whole, vines = who === 1;
  if (vines) {
    const shows = ease(t, BANK + .04, BANK + .3) * (1 - ease(t, LEAP - .12, LEAP + .02)); if (shows > 0) { over(); k.quad(programs.mirror, { H: 3, cam, res, T: t, alpha: shows, rough: tap[2] + 1 - shows }); }
    vine(k, open, TOPOND, ease(t, BANK + .08, TOUCH) * (1 - ease(t, 5.22, 5.58)), t, .5 * (1 - ease(t, 4.5, TOUCH)) + .3 * ease(t, 5.2, 5.4), -1.1 * (1 - ease(t, 4.4, TOUCH - .04)), 1);
  }
  const lash = ease(t, 6.72, 7.16) * (1 - .42 * bump(t, FOLDS, BLOOM - .3, BLOOM - .05, BLOOM + .25)) * (1 - ease(t, 10.55, 11.15)); if (who === 0 && t > 4) for (const it of [LEFT, RIGHT]) vine(k, open, it, lash, t + (it === LEFT ? 0 : .5), .2 + .3 * (1 - ease(t, 6.9, 7.4)), (it === LEFT ? 1 : -1) * (.5 * Math.sin(t * 2.6) + 1.1 * (1 - ease(t, 6.9, 7.4)) + .8 * bump(t, FOLDS, BLOOM - .3, BLOOM - .05, BLOOM + .3)), 1.5);
  const { at, from, mid } = WHO[who];
  k.net(programs.grow, { H: 3, M: 1, cam, res, mid, sheet: at, part: [...from, at[2] / 3, at[3] / 3], pose, squash: [1 + .1 * crouch - .06 * reach, 1 - .14 * crouch + .08 * reach], who, T: t, env, open, alpha, behind: stands, swell, flap: bump(t, .45, .8, .85, 1.3) * .5 + reach + bump(t, OPENS, OPENS + .3, OPENS + .34, OPENS + .8) * .7 + .55 * bump(t, 7, 7.3, 7.35, 7.9) - .45 * bump(t, FOLDS, BLOOM - .3, BLOOM - .05, BLOOM) + 1.1 * bump(t, BLOOM, BLOOM + .24, BLOOM + .3, BLOOM + .9) + .5 * bump(t, BLOOM + .9, BLOOM + 1.2, BLOOM + 1.25, BLOOM + 1.8), nod: crouch * .8 - bump(t, 4.45, 4.62, 4.7, 5) - .8 * bump(t, 6.85, 7.1, 7.3, 7.7) + .7 * bump(t, FOLDS, BLOOM - .3, BLOOM - .06, BLOOM + .08) - 1.1 * bump(t, BLOOM + .02, BLOOM + .25, BLOOM + .7, BLOOM + 1.4), lit: who === 2 ? .4 * bump(t, 2.95, 3.4, JUMP, FIRST) : who === 1 ? .45 * bump(t, 5.1, 5.5, LEAP, SECOND) + .4 * bump(t, FIRST - .1, FIRST, FIRST + .02, BANK) : t > 4 ? .6 * bump(t, SECOND - .1, SECOND, SECOND + .1, HOME + .15) + .22 * bump(t, OPENS, OPENS + .2, OPENS + .3, OPENS + .9) + .5 * bump(t, FOLDS + .1, BLOOM - .1, BLOOM + .1, BLOOM + 1.2) : 0 });
  if (vines) vine(k, open, ASIDE, ease(t, BANK + .2, 4.72) * (1 - ease(t, 5.2, 5.52)), t, .4 * (1 - ease(t, 4.5, 4.8)) + .25 * ease(t, 5.2, 5.4), .9 * (1 - ease(t, 4.45, 4.8)), 1);
  fly(true);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.2, 2.6, { tone: [[0, 500], [.4, 900], [.7, 1500], [1, 600]], loud: [[.2, .12], [.6, .3], [.9, .1]], q: .5, pan: [.4, -.5] });
  wind(1.2, 1.4, { deep: true, kind: "lowpass", tone: [[0, 200], [.5, 800], [1, 200]], loud: [[.5, .6], [.9, .1]] });
  wind(2.9, .65, { kind: "bandpass", tone: [[0, 300], [1, 1500]], loud: [[.9, .26]], q: 1.4 });
  const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 9; i++) wind(at + rnd(i + at) * long, .1 + .1 * rnd(i + 3), { tone: [[0, 2600 + 1800 * rnd(i + 1)], [1, 1500]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
  rustle(2.6, .4, .1); rustle(JUMP - .1, .35, .3); thud(JUMP, 170, 80, .25, .4); wind(JUMP, .6, { tone: [[0, 500], [.5, 1500], [1, 700]], loud: [[.4, .3]], pan: [-.3, .3] }); say(1, JUMP - .3, .6, 1);
  for (const at of [FIRST, SECOND]) { rustle(at - .1, .5, .34); wind(at - .3, .8, { kind: "bandpass", tone: [[0, 380], [.45, 2200], [1, 600]], loud: [[.4, .34]], q: 1.2 }); }
  thud(BANK, 140, 60, .35, .6); rustle(BANK, .3, .26); say(2, BANK + .1, .6, 1);
  wind(4.4, .45, { tone: [[0, 600], [1, 1900]], loud: [[.7, .2]], q: 1 }); wind(TOUCH, .16, { tone: [[0, 520], [1, 1150]], loud: [[.2, .4]], q: 8 }); wind(TOUCH + .11, .12, { tone: [[0, 800], [1, 1500]], loud: [[.2, .25]], q: 9 }); wind(TOUCH, .7, { kind: "lowpass", tone: [[0, 1600], [1, 300]], loud: [[.05, .25], [.4, .1]] });
  wind(5.1, .55, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 460]], loud: [[.9, 1]] }); thud(LEAP, 160, 70, .3, .5); wind(LEAP, .7, { tone: [[0, 400], [.5, 1500], [1, 500]], loud: [[.45, .34]], pan: [-.3, .2] });
  thud(HOME, 100, 27, 1.3, 1.1); wind(HOME, 1.6, { deep: true, kind: "lowpass", tone: [[0, 1500], [.3, 500], [1, 90]], loud: [[.02, 1.7], [.35, .7]] }); rustle(HOME, .7, .34); say(3, 6.75, .85, 1);
  wind(OPENS, 1.1, { tone: [[0, 700], [.3, 1700], [1, 700]], loud: [[.2, .28]], q: .5 }); wind(FOLDS, BLOOM - FOLDS, { kind: "bandpass", tone: [[0, 260], [1, 1500]], loud: [[.85, .3]], q: 1.2 }); thud(BLOOM, 104, 30, 1.2, .9); wind(BLOOM, 1.7, { deep: true, kind: "lowpass", tone: [[0, 1400], [.3, 560], [1, 100]], loud: [[.04, 1.2], [.4, .5]] }); rustle(BLOOM, 1.3, .3); say(3, BLOOM + .1, .9, .95); wind(BLOOM, 2.4, { tone: [[0, 700], [.2, 2100], [1, 700]], loud: [[.12, .4], [.5, .2], [.9, .06]], q: .4, pan: [-.4, .4] }); for (const at of [6.8, 7.05, 10.6]) wind(at, .32, { tone: [[0, 700], [.5, 2200], [1, 900]], loud: [[.4, .24]], q: 1, pan: at === 7.05 ? [.2, .7] : [-.2, -.7] });
}

/** Those who come first have cards of their own, so here they are quicker. */
export const venusaurEx: Movie = quicker({ end: END, card: CARD, art: ART, top: LONG.y0, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, flow: 5 }, voices: [1, 2, 3], net: [64, 72], programs: { land: LAND, grow: GROW, vine: VINE, mirror: MIRROR, bits: BITS }, paint, score }, 1.3, 6.1, 1.2);
