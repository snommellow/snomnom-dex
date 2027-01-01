// Gardevoir ex, 245 198. Ralts (211), Kirlia (212) and this one are the same sofa in the same room, with years in between. The red ball of wool slips out of Gardevoir's arms, and wherever it bounces it is earlier: Kirlia and the newborn, then the first day with Ralts. Ralts jumps after it and grows up on the way, Kirlia dances with it, and it is back in Gardevoir's arms; and out of the pictures on the wall the two of them come once more, for the photo.
// The rooms, the three, the wool and its thread are all from the three cards.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, figureOf, frame, soften, TURN, roomier, quicker } from "./hand";
import { limbs, type Bend, type Limb } from "./limbs";

const CARD = { w: 734, h: 1024 }, END = 13.6;
/* ---------- When ---------- */
const SLIPS = .85, FIRST = 1.62, SECOND = 2.62, SITS = 3.5, JUMP = 4.35, GROWS = 4.86, LANDS = 5.36, BACK = 6.72, CAUGHT = 7.3, RUNS = 7.5, COME = 9.35, PHOTO = 10.75, LEAVE = 11.35;
/* ---------- Who: on the sheet from where and how large, which place of the card its corner is, and what it turns round ---------- */
const SHEET = [1880, 1250], WHO = [{ at: [0, 0, 864, 1224], from: [100, 134], mid: [300, 400] }, { at: [866, 0, 654, 966], from: [150, 224], mid: [262, 400] }, { at: [1530, 0, 342, 564], from: [370, 196], mid: [425, 340] }], WOOL = [866, 980], R = 17;
/* ---------- The wool: where it is, and how it flies from here to there ---------- */
const HAND = [355.2, 303.6], arc = (t: number, [a, x, y]: number[], [b, X, Y]: number[], up: number) => { const p = clamp((t - a) / (b - a)); return [mix(x, X, p), mix(y, Y, p) - up * 4 * p * (1 - p)]; };
const ROUND = (t: number) => { const a = (t - LANDS) * 5.1 - 2.2; return [256 + 108 * Math.cos(a), 318 + 26 * Math.sin(a) - 16 * Math.sin((t - LANDS) * 2.3), Math.sin(a)]; };
function wool(t: number): number[] {
  if (t <= SLIPS) return [HAND[0], HAND[1] - 5 * bump(t, .55, .75, .76, SLIPS)];
  if (t < FIRST) return arc(t, [SLIPS, ...HAND], [FIRST, 300, 530], 150);
  if (t < SECOND) return arc(t, [FIRST, 300, 530], [SECOND, 566, 432], 190);
  if (t < 3.12) return arc(t, [SECOND, 566, 432], [3.12, 536, 360], 62);
  if (t < 3.36) return arc(t, [3.12, 536, 360], [3.36, 520, 360], 14);
  if (t < JUMP + .12) return [mix(520, 503, ease(t, 3.2, 3.8)) - 1.5 * bump(t, 3.36, 3.5, 3.5, 3.7), 360];
  const up = arc(t, [JUMP + .12, 503, 360], [LANDS + .2, 330, 330], 170), on = ease(t, GROWS, LANDS + .3), r = ROUND(t), a = [mix(up[0], r[0], on), mix(up[1], r[1], on)], home = ease(t, 6.45, CAUGHT);
  return [mix(a[0], HAND[0], home), mix(a[1], HAND[1] - 5 * bump(t, CAUGHT - .1, CAUGHT, CAUGHT, CAUGHT + .3), home) - 60 * bump(t, 6.45, 6.85, 6.85, CAUGHT) - (11 + 2 * Math.sin(t * 3)) * bump(t, RUNS, RUNS + .5, 9.1, 9.8)];
}
const behind = (t: number) => t > LANDS - .3 && t < 6.6 && ROUND(t)[2] < 0;
/* ---------- Where they are: x, y, how large, how far round ---------- */
const ralts = path([[0, 425, 340, 1, 0], [JUMP - .02, 425, 341, 1, 0], [JUMP + .1, 414, 312, 1, -.06], [4.66, 372, 284, 1.02, -.2], [GROWS + .02, 330, 286, 1.08, -.26], [GROWS + .5, 268, 330, 1.3, -.1]]);
const kirlia = path([[0, 262, 400, 1, 0], [GROWS - .1, 322, 312, .78, .16], [GROWS + .16, 296, 322, .88, .12], [LANDS - .02, 262, 404, 1, 0], [LANDS + .4, 262, 398, 1, 0], [5.95, 262, 384, 1, 0], [6.4, 262, 372, 1, 0], [BACK + .3, 270, 364, 1.02, .02], [BACK + .7, 280, 362, 1.03, .03]]);
/* ---------- What year it is: 0 now, 1 Kirlia, 2 Ralts; and from where the other one comes ---------- */
const YEARS = [[FIRST, 300, 540, 0, 1], [SECOND, 560, 446, 1, 2], [GROWS, 326, 300, 2, 1], [BACK, 300, 330, 1, 0]];
const year = (t: number) => { const i = YEARS.filter(([at]) => t >= at).length - 1; if (i < 0) return { ring: [0, 0, -99, 0], from: 0, to: 0 }; const [at, x, y, from, to] = YEARS[i], p = (t - at) / .92; return p >= 1 ? { ring: [0, 0, -99, 0], from: to, to } : { ring: [x, y, 840 * p ** 1.35 - 6, 1 - ease(p, .72, 1)], from, to }; };

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 318, 392, 252], [SLIPS + .4, 316, 394, 254], [FIRST, 306, 414, 270], [2.1, 400, 462, 320], [SECOND, 500, 450, 320], [3.2, 466, 440, 292], [JUMP, 456, 434, 284], [GROWS, 340, 446, 318], [LANDS, 270, 452, 316], [6.3, 268, 448, 312], [BACK, 290, 430, 296], [CAUGHT, 312, 396, 256], [8.3, 424, 400, 318], [9, 330, 400, 318], [10, 203, 430, 304], [11.1, 206, 430, 306], [11.9, 209, 431, 309]], .24)
  : soften([[.95, 336, 278, 470], [SLIPS + .4, 330, 290, 500], [FIRST, 320, 404, 560], [2.1, 392, 372, 580], [SECOND, 430, 330, 540], [3.2, 452, 300, 440], [JUMP, 440, 282, 440], [GROWS, 356, 280, 560], [LANDS, 316, 350, 570], [6.3, 300, 340, 540], [BACK, 320, 330, 570], [CAUGHT, 330, 300, 500], [8.3, 392, 288, 560], [9.2, 346, 292, 610], [10, 340, 300, 620], [11.1, 342, 300, 622], [11.9, 350, 320, 632]], .24));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => .18 * hit(t, FIRST, 8) + .14 * hit(t, SECOND, 8) + .3 * hit(t, LANDS, 7);

/* ---------- How it is drawn ---------- */
const WHEN = `/* What lies inside the ring is another year; its edge is wet paint. */
float inside(vec2 p){ vec2 d=p-ring.xy; float far=length(d)+(ns(p*.021+ring.xy)-.5)*54.+(ns(p*.085)-.5)*13.; return ring.z-far; }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel, years; uniform vec3 cam, shade, feet, flash; uniform vec4 ring; uniform float veil, T, env, ink, whole, sheen, rock, warm;
${NOISE}
${WHEN}
const vec4 ART=vec4(30.,30.,704.,872.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
float at(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.35,length((p-c)/r)); }
vec3 room(vec2 p, float y){
  vec2 q=p; float b=sin(T*1.5), n=sin(T*2.1+1.);
  if(y<.5){
    /* The leaves move. */
    float leaf=max(at(p,vec2(640.,150.),vec2(120.,130.)),smoothstep(260.,120.,p.x)*smoothstep(400.,470.,p.y)); q+=leaf*env*(vec2(ns(p*.03+vec2(T*.8,0.)),ns(p*.03+vec2(4.,T*.7)))-.5)*8.;
    return texture(L,inArt(q)).rgb;
  }
  if(y<1.5){ q+=at(p,vec2(640.,250.),vec2(100.,150.))*env*(vec2(ns(p*.03+vec2(T*.8,0.)),ns(p*.03+vec2(4.,T*.7)))-.5)*8.; vec2 u=inArt(q); return texture(F,vec2(.5+u.x*.5,u.y)).rgb; }
  q-=env*(at(p,vec2(575.,110.),vec2(175.,115.))*vec2(2.*n,4.5*sin(T*2.6))); q+=at(p,vec2(478.,655.),vec2(90.,80.))*env*(vec2(ns(p*.03+vec2(T*.8,0.)),ns(p*.03+vec2(4.,T*.7)))-.5)*9.; vec2 u=inArt(q); return texture(F,vec2(u.x*.5,u.y)).rgb;
}
vec3 scene(vec2 p){
  float d=ring.w>0.?inside(p):-999., w=ring.w*exp(-d*d/900.); vec2 c=normalize(p-ring.xy+.01), q=p-c*w*13.; vec3 a=room(q,ring.w>0.&&d>0.?years.y:years.x);
  float l=dot(a,vec3(.3,.55,.15)); a+=ring.w*(exp(-pow(d/3.2,2.))*vec3(.62,.56,.46)*(1.1-l*.6)+exp(-pow((d-11.)/11.,2.))*vec3(.16,.11,.07));
  /* The sun comes through the window. */
  float sun=ns(vec2(p.x*.009+p.y*.005+T*.11,p.y*.004-T*.04)); a*=1.+env*(smoothstep(.45,.85,sun)*.17-.04);
  vec2 e=(p-shade.xy)/vec2(24.,6.); a*=1.-shade.z*exp(-dot(e,e)); e=(p-feet.xy)/vec2(74.,13.); a*=1.-feet.z*exp(-dot(e,e)*1.4);
  float f=length(p-flash.xy); a+=a*flash.z*(.35+.65*exp(-f/260.))*vec3(1.,.96,.88)+vec3(1.,.95,.85)*flash.z*.12; a*=mix(vec3(1.),vec3(1.05,1.,.93),warm); return a;
}
vec3 land(vec2 p){ if(length(vel)<3.) return scene(p); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<5;i++) c+=scene(p+vel*((float(i)+.5+j*.8)/5.-.5)); return c/5.; }
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(${CARD.w / 2}.,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d); vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(118.,p.y)*step(p.y,ART.w); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){ vec3 a=land(p); a+=((h1(floor(p*2.6))-.5)*.035+(h1(floor(p*1.3)+9.)-.5)*.02)*env; float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05)); print=mix(a,print,max(written,whole)); }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){ vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.09,.09,.06),z*.42,.75); float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on); }
  o=vec4(c,mix(veil,1.,on));
}`];
/* The three, on a net: 0 Gardevoir, 1 Kirlia, 2 Ralts. `only`: 1 inside the ring, -1 outside, 0 everywhere. */
const GROW: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, mid, squash; uniform vec3 cam; uniform vec4 pose, part, sheet; uniform float who, T, env, face, dance, nod, lift, skirt; out vec2 u, w;
${TURN}
void main(){
  u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0]}.,${SHEET[1]}.); vec2 p=part.xy+a*part.zw, b=p; float breath=sin(T*1.8)*env;
  if(who<.5){
    /* The gown swings from the hips, the head turns after it. */
    float g=smoothstep(350.,530.,b.y), tail=smoothstep(330.,110.,b.x)*g; p.x+=g*(skirt*20.*(.5+.5*sin(b.x*.02+1.))+env*4.*sin(T*1.6-b.y*.012+b.x*.008)); p.y-=tail*(skirt*10.+env*2.5*sin(T*1.6-1.)); 
    float up=smoothstep(545.,360.,b.y); p.y-=up*(breath*1.8+lift*9.); p.x+=up*up*env*2.6*sin(T*.95); float head=smoothstep(262.,232.,b.y); p=turn(p,vec2(298.,244.),head*(nod*.09+env*.022*sin(T*1.25+.6)));
    float hair=head*smoothstep(205.,245.,b.y); p.x+=hair*(env*2.4*sin(T*2.+1.)-nod*7.); float arm=smoothstep(280.,300.,b.y)*smoothstep(352.,335.,b.y)*smoothstep(262.,300.,b.x); p.y+=arm*lift*7.;
  } else if(who<1.5){
    float d=b.x-262., cloth=smoothstep(384.,440.,b.y)*step(b.y,472.)*smoothstep(8.,46.,abs(d)), arms=smoothstep(30.,96.,abs(d))*smoothstep(372.,392.,b.y)*smoothstep(432.,418.,b.y);
    p.y-=smoothstep(540.,400.,b.y)*breath*2.; float round=T*7.; 
    /* Turning: what she wears goes up all round, and a wave runs through it. */
    p.y-=cloth*(dance*(26.+13.*sin(round-d*.035))+skirt*26.+env*3.*sin(T*2.2-d*.02)); p.x+=cloth*sign(d)*(dance*12.+skirt*5.); p.y-=arms*(dance*(18.+12.*sin(round*.5+sign(d)*1.2))+env*3.*sin(T*2.+sign(d)));
    float legs=smoothstep(440.,535.,b.y); p.x+=legs*(dance*11.*sin(round*.5)+env*1.5*sin(T*1.9)); float head=smoothstep(392.,372.,b.y); p=turn(p,vec2(272.,372.),head*(nod*.12+dance*.11*sin(round*.5)+env*.028*sin(T*1.7))); float lock_=head*smoothstep(300.,372.,b.y); p.x+=lock_*sign(d)*dance*10.*(1.+.5*sin(round-1.))+lock_*env*2.*sin(T*2.4);
    p=turn(p,vec2(275.,530.),dance*.07*sin(round*.5+.8));
  } else {
    p.y-=smoothstep(378.,250.,b.y)*breath*2.; float head=smoothstep(306.,292.,b.y); p=turn(p,vec2(416.,302.),head*(nod+env*.035*sin(T*1.9))); p.x+=head*env*1.4*sin(T*1.9); float horn=smoothstep(232.,205.,b.y); p.x+=horn*env*1.6*sin(T*3.1);
    float foot=smoothstep(440.,470.,b.x)*smoothstep(345.,356.,b.y); p.y-=foot*(skirt*16.+env*2.5*max(0.,sin(T*4.4)));
  }
  p-=mid; float ground=who<.5?140.:who<1.5?140.:38.; p.y=ground+(p.y-ground)*squash.y; p*=pose.z; p.x*=squash.x*face; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1);
}`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H, M; uniform vec4 ring; uniform vec3 flash; uniform float who, T, env, alpha, only, behind, lit, seen, warm;
${NOISE}
${WHEN}
void main(){
  vec4 c=texture(H,u); if(c.a<.004||w.x<30.||w.x>704.||w.y<118.||w.y>872.) discard;
  if(only!=0.) c.a*=smoothstep(-1.5,1.5,inside(w)*only);
  if(behind>0.) c.a*=1.-behind*texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).g;
  /* Out of the pictures on the wall it comes in grains, which close up. */
  /* Come and gone like a memory: a wide, soft edge from the head down, a little warm where it is thin. */
  if(seen<1.){ float a=smoothstep(0.,.75,seen*1.75-clamp((570.-w.y)/420.,0.,1.)); c.rgb+=vec3(.32,.24,.12)*(1.-a); c.a*=a; }
  float sun=ns(vec2(w.x*.009+w.y*.005+T*.11,w.y*.004-T*.04)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.15-.04); c.rgb+=(c.rgb*.4+vec3(.1,.075,.03))*lit; float f=length(w-flash.xy); c.rgb+=c.rgb*flash.z*(.35+.65*exp(-f/260.))*vec3(1.,.96,.88)+vec3(1.,.95,.85)*flash.z*.12; c.rgb*=mix(vec3(1.),vec3(1.05,1.,.93),warm);
  o=vec4(c.rgb,c.a*alpha);
}`];
/* The people, each on a layer of their own: where on the sheet, which place of the card that is, how they bend, and what year it is. */
const person = (at: number[], part: number[], way: Limb[]) => { const body = limbs(way); return { body, shader: figureOf(part, `${body.glsl} uniform vec4 ring; uniform vec3 flash; uniform float only, warm;`, `u=(vec2(${at[0]}.,${at[1]}.)+a*vec2(${at[2]}.,${at[3]}.))/vec2(1640.,640.); p=limb(b);`, `
  if(w.y<118.) discard; if(only!=0.) c.a*=smoothstep(-1.5,1.5,inside(w)*only);
  float sun=ns(vec2(w.x*.009+w.y*.005+T*.11,w.y*.004-T*.04)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.17-.04); float f=length(w-flash.xy); c.rgb+=c.rgb*flash.z*(.35+.65*exp(-f/260.))*vec3(1.,.96,.88)+vec3(1.,.95,.85)*flash.z*.12; c.rgb*=mix(vec3(1.),vec3(1.05,1.,.93),warm);`, WHEN) }; };
const FOLK = {
  /* The child: back, head, the fist under the chin. */
  girl: person([0, 0, 450, 480], [150, 220, 225, 240], [{ way: [[214, 452, 70], [222, 400, 60], [228, 352, 44]] }, { way: [[232, 346, 18], [232, 305, 62], [234, 255, 60]], on: [0, 2], front: 2.4 }, { way: [[240, 420, 20], [262, 388, 15], [268, 352, 17]], on: [0, 1], front: 1.8 }]),
  /* The mother: back, head, the newborn on her arm. */
  mum: person([458, 0, 420, 580], [338, 125, 210, 290], [{ way: [[455, 402, 80], [470, 320, 60], [462, 250, 34]] }, { way: [[455, 245, 18], [446, 205, 52], [448, 160, 48]], on: [0, 2], front: 2.4 }, { way: [[452, 372, 40], [425, 335, 42], [394, 290, 40]], on: [0, 0], front: 1.6 }]),
  /* Years on: back, head, the hand with the needle, the other one. */
  knit: person([886, 0, 410, 610], [352, 140, 205, 305], [{ way: [[455, 385, 90], [456, 320, 60], [457, 252, 36]] }, { way: [[459, 246, 18], [458, 208, 46], [464, 165, 44]], on: [0, 2], front: 2.4 }, { way: [[405, 334, 20], [424, 308, 17], [404, 278, 14]], on: [0, 1], front: 2 }, { way: [[500, 338, 24], [474, 326, 18], [450, 316, 16]], on: [0, 1], front: 1.8 }]),
  /* He, with the camera on his knees: back, head. */
  man: person([1304, 0, 320, 560], [570, 248, 160, 280], [{ way: [[668, 520, 90], [668, 450, 76], [660, 396, 40]] }, { way: [[660, 392, 26], [642, 340, 62], [650, 285, 60]], on: [0, 2], front: 2.4 }]),
};
type Folk = keyof typeof FOLK;
/** What they do: she cheers when Ralts jumps, she rocks the child and looks after Kirlia, she knits and laughs, and he counts to three. */
const does = (who: Folk, t: number, env: number): Bend => {
  const s = (f: number, o = 0) => Math.sin(t * f + o) * env, laugh = Math.max(0, Math.sin(t * 15)) * env;
  if (who === "girl") { const wow = bump(t, 2.9, 3.15, 3.4, 3.9), up = bump(t, JUMP - .05, JUMP + .16, GROWS + .3, GROWS + .9), near = .5 * bump(t, 3.5, 3.8, 4, JUMP), joy = up * Math.sin(t * 17) * .5; return (l, j) => (l === 0 ? [.02 * s(1.7) + .05 * near - .035 * up, .025 * s(1.7, -.5) + .06 * near - .05 * up + .03 * joy, 0][j] : l === 1 ? (j ? .012 * s(2.3) : .05 * s(1.3, 1) + .1 * wow + .1 * near - .2 * up + .05 * joy) : j ? .06 * s(3.4) - .1 * up + .16 * joy : -.13 * up + .03 * s(1.7)); }
  if (who === "mum") { const rock = s(2.1), after = bump(t, 1.9, 2.2, 2.4, 2.9) + bump(t, 5.3, 5.7, 6.3, 6.9); return (l, j) => (l === 0 ? [.022 * rock, .03 * Math.sin(t * 2.1 - .5) * env, 0][j] : l === 1 ? (j ? .01 * rock : .045 * s(1.05, .6) - .075 * after) : j ? .03 * Math.sin(t * 2.1 - .7) * env : -.075 * rock); }
  if (who === "knit") { const see = .8 * bump(t, .7, 1, 1.4, 1.9) + bump(t, BACK + .3, CAUGHT, 8.6, 9.5), joy = bump(t, 9.8, 10.2, 11, 11.7), work = env * (1 - .7 * joy), n = t * 7.4; return (l, j) => (l === 0 ? [.014 * s(1.6), .02 * s(1.6, -.5) + .02 * joy + .014 * laugh * joy, 0][j] : l === 1 ? (j ? .012 * s(2) : .05 * s(1.15) - .11 * see + .11 * joy + .035 * laugh * joy) : l === 2 ? (j ? .2 * Math.sin(n) * work : .1 * Math.sin(n + 1) * work) : j ? -.12 * Math.sin(n + .6) * work : -.06 * Math.sin(n + 1.6) * work); }
  const joy = bump(t, 9.3, 9.8, 10.4, 10.7), aim = bump(t, 10.4, PHOTO - .05, PHOTO + .15, 11.7); return (l, j) => (l === 0 ? [.012 * s(1.5) - .02 * aim, .016 * s(1.5, -.5) - .035 * aim + .012 * laugh * joy, 0][j] : j ? 0 : .035 * s(1.2, 2) + .06 * joy + .03 * laugh * joy - .1 * aim);
};
/* The thread: two strands, one round the other. */
const POINTS = 24, THREAD: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float thick; out vec2 u, w; out float on;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4); on=mix(V[i].w,V[i+1].w,t);
  u=vec2(mix(V[i].z,V[i+1].z,t),a.y*2.-1.); p+=vec2(-d.y,d.x)*(a.y-.5)*thick*mix(.55,1.,on); w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; in float on; out vec4 o; uniform float alpha;
void main(){ if(w.x<30.||w.x>704.||w.y<118.||w.y>872.) discard; float r=abs(u.y), e=fwidth(r)*1.2, l=smoothstep(.2,.9,abs(fract(u.x*.13+u.y*.32)-.5)*2.); vec3 c=mix(vec3(.86,.1,.16),vec3(.97,.34,.36),(1.-l)*.7*(1.-r)); c=mix(c,vec3(.36,.05,.1),smoothstep(.52,.86,r)); o=vec4(c,(1.-smoothstep(1.-e,1.,r))*alpha*smoothstep(0.,.25,on)); }`];
/* What flies about: 0 the wool, 1 a grain of light, 2 a bit of fluff. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D H;
void main(){ if(w.x<30.||w.x>704.||w.y<118.||w.y>872.) discard;
  if(k.x<.5){ vec4 t=texture(H,(vec2(${WOOL[0] + 120}.,${WOOL[1] + 120}.)+q*106.)/vec2(${SHEET[0]}.,${SHEET[1]}.)); o=vec4(t.rgb+t.rgb*k.y*.35,1.)*t.a*c.a; }
  else { float r=length(q), e=fwidth(r), a=1.-smoothstep(.9-e-k.y,.9,r); o=vec4(c.rgb,1.)*a*c.a; } }`];

/* ---------- The thread, from the wool to her lap: as it is printed, or behind the wool wherever it was ---------- */
const PRINTED = [[368, 304], [378.2, 319.9], [392.5, 335.7], [405.4, 345.7], [417, 351.8]], lies = path(PRINTED.map((p, i) => [i / 4, ...p]));
function thread(k: Kit, t: number, alpha: number) {
  const V: number[] = [], [x, y] = wool(t), tied = 1 - ease(t, 1.3, 1.75) + ease(t, CAUGHT - .25, CAUGHT + .2), slack = Math.hypot(x - HAND[0], y - HAND[1]), free = ease(slack, 0, 30); let far = 0, last = [x, y];
  for (let i = 0; i < POINTS; i++) {
    const s = i / (POINTS - 1), p = lies(s), hang = [mix(x + 6, 417, s), mix(y + 4, 351.8, s) + (26 + slack * .12) * 4 * s * (1 - s) + 5 * Math.sin(t * 7 - s * 6) * s * (1 - s) * 4], a = [mix(p[0] + x - HAND[0], hang[0], free), mix(p[1] + (y - HAND[1]) * (1 - s), hang[1], free)];
    const age = s * .66, q = wool(Math.max(SLIPS, t - age)), trail = [q[0] - 14 * Math.sin(s * 9 + t * 3) * s, q[1] + 40 * age * age + 9 * Math.sin(s * 11 - t * 4) * s], P = [mix(trail[0], a[0], tied), mix(trail[1], a[1], tied)];
    far += Math.hypot(P[0] - last[0], P[1] - last[1]); last = P; V.push(P[0], P[1], far, mix(1 - s * s, 1, tied));
  }
  k.gl.blendFuncSeparate(k.gl.SRC_ALPHA, k.gl.ONE_MINUS_SRC_ALPHA, k.gl.ONE, k.gl.ONE); k.net(k.programs.thread, { cam: k.cam, res: k.res, "V[0]": V, thick: 4.6, alpha });
}

/* ---------- Its other end: from the wool past the three pictures on the wall, behind Gardevoir, and round the place where the two come back ---------- */
const LAID = (() => { const P = [[355, 296], [405, 268], [470, 246], [552, 226], [612, 196], [618, 152], [578, 128], [530, 150], [482, 172], [438, 152], [396, 130], [340, 128], [280, 136], [214, 168], [150, 152], [92, 168], [62, 230], [84, 300], [150, 326], [214, 300], [236, 246], [200, 206]], at = [0]; P.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])); }); return { way: path(P.map((p, i) => [at[i], ...p])), far: at[at.length - 1] }; })();
const gets = (t: number) => ease(t, RUNS, COME + .3) * (1 - ease(t, LEAVE - .1, LEAVE + .95));
function looks(k: Kit, t: number, alpha: number) {
  const much = gets(t) * LAID.far; if (much < 3) return; const V: number[] = [], [hx, hy] = wool(t);
  for (let i = 0; i < POINTS; i++) { const s = (i / (POINTS - 1)) * much, [x, y] = LAID.way(s), near = ease(s, 0, 60), live = near * ease(much - s, 0, 50); V.push(mix(hx, x, near) + 3.5 * Math.sin(t * 3.1 - s * .021) * live, mix(hy, y, near) + 5 * Math.sin(t * 2.6 - s * .027 + 1) * live, s, 1); }
  k.gl.blendFuncSeparate(k.gl.SRC_ALPHA, k.gl.ONE_MINUS_SRC_ALPHA, k.gl.ONE, k.gl.ONE); k.net(k.programs.thread, { cam: k.cam, res: k.res, "V[0]": V, thick: 4.6, alpha });
}

/* ---------- What flies about ---------- */
const FRAMES = [[395, 160], [482, 146], [578, 160]], KIR = [187, 392], RAL = [101, 215];
const ROLL = path([[0, 0], [SLIPS, 0], [SECOND, 9], [SITS, 11], [JUMP + .1, 10.6], [CAUGHT, 2 * Math.PI], [END, 2 * Math.PI]]);
function ball(k: Kit, t: number, alpha: number) {
  const [x, y] = wool(t);
  k.clear(); k.bit(x, y, 18, ROLL(t)[0], 1, 1, 1, alpha, 0, .8 * bump(t, GROWS, LANDS + .1, 6.7, CAUGHT)); k.set(k.programs.bits, { H: 3 }); k.bits(k.programs.bits);
}
function lights(k: Kit, t: number, env: number, front: boolean) {
  k.clear(); const [cx, cy, cw] = k.cam, tall = cw * k.res[1] / k.res[0];
  for (let i = front ? 1 : 0; i < 56; i += 2) { const p = (t * (.09 + .09 * rnd(i)) + rnd(i + 1)) % 1; k.bit(cx + (rnd(i + 2) - .5) * cw * 1.1 + Math.sin(t * 1.2 + i) * 9, cy + (.55 - p * 1.1) * tall, (1 + 2 * rnd(i + 5)) * (front ? 1.4 : 1), 0, 1, .97, .8, .75 * Math.sin(p * Math.PI) * env, 1, .6); }
  // Where the wool bounces it leaves some fluff behind.
  if (front) for (const [at, x, y] of [[FIRST, 300, 546], [SECOND, 566, 447], [3.12, 536, 376]]) { const age = t - at; if (age < 0 || age > .9) continue; for (let i = 0; i < 16; i++) { const a = Math.PI * (1 + rnd(i + at)), v = 60 + 130 * rnd(i + 7), far = v * (1 - Math.exp(-age * 4)) / 2; k.bit(x + Math.cos(a) * far * 1.5, y + Math.sin(a) * far + 26 * age * age, 1.4 + 2 * rnd(i + 9), 0, .98, .5, .55, (1 - age / .9) * .9, 1, .5); } }
  // The wool is held up by nobody, while Kirlia dances with it.
  if (t > GROWS && t < CAUGHT + .3) for (let i = front ? 1 : 0; i < 90; i += 2) { const age = (t * 1.3 + rnd(i + 30)) % 1, was = t - age * .75; if (was < GROWS + .1 || was > CAUGHT) continue; const [x, y] = wool(was); k.bit(x + (rnd(i + 31) - .5) * 26, y + (rnd(i + 32) - .5) * 24 + 16 * age, (1.4 + 2.6 * rnd(i + 33)) * (1 - age * .6), 0, 1, .62 + .3 * rnd(i), .82, Math.sin(Math.min(1, age * 5) * Math.PI / 2) * (1 - age), 1, .5); }
  // The end of the thread glitters where it goes, and each picture lights up as it passes.
  if (t > RUNS && t < COME + .9) for (let i = front ? 1 : 0; i < 110; i += 2) { const age = (t * 1.1 + rnd(i + 60)) % 1, was = t - age * .9; if (was < RUNS + .05 || was > COME + .3) continue; const [x, y] = LAID.way(gets(was) * LAID.far); k.bit(x + (rnd(i + 61) - .5) * 30, y + (rnd(i + 62) - .5) * 26 + 18 * age, (1.5 + 2.7 * rnd(i + 63)) * (1 - .6 * age), 0, 1, .93, .66, Math.sin(Math.min(1, age * 5) * Math.PI / 2) * (1 - age), 1, .5); }
  // Out of the pictures on the wall, and back into them.
  for (let i = front ? 1 : 0; i < 260; i += 2) {
    const [fx, fy] = FRAMES[i % 3], small = i % 5 < 2, [tx, ty] = small ? RAL : KIR, x = tx + (rnd(i + 41) - .5) * (small ? 84 : 150), y = ty + (rnd(i + 42) - .5) * (small ? 130 : 270), sx = fx + (rnd(i + 43) - .5) * 44, sy = fy + (rnd(i + 44) - .5) * 40;
    const out = clamp((t - COME + .45 - .5 * rnd(i + 45)) / .75), home = clamp((t - LEAVE - .45 * rnd(i + 46)) / .8); if (out <= 0 || (out >= 1 && home <= 0) || home >= 1) continue;
    const p = home > 0 ? 1 - ease(home, 0, 1) : ease(out, 0, 1), bow = Math.sin(p * Math.PI) * (40 + 60 * rnd(i + 47)); k.bit(mix(sx, x, p), mix(sy, y, p) - bow, 1.5 + 2.8 * rnd(i + 48), 0, 1, .9, .58, Math.sin(Math.PI * clamp(home > 0 ? home : out)) ** .5, 1, .5);
  }
  k.set(k.programs.bits, { H: 3 }); k.bits(k.programs.bits);
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), { ring, from, to } = year(t), now = ring[3] > 0 || ring[2] > -90;
  const [x, y] = wool(t), floor = t < 2.4 ? 547 : t < 2.9 ? 450 : 378, near = t > SLIPS + .3 && t < JUMP + .5 ? clamp(1 - (floor - 17 - y) / 90) : 0, there = ease(t, COME, COME + .75) * (1 - ease(t, LEAVE, LEAVE + .75)), flash = [545, 560, .42 * bump(t, PHOTO, PHOTO + .26, PHOTO + .28, PHOTO + 1)];
  const feet = to === 1 && t > GROWS ? [270, 540, .34 * clamp(1 - Math.abs(kirlia(t)[1] - 402) / 60)] : to === 1 || from === 1 ? [270, 540, .3 * env] : [240, 538, .16 * env], warm = env * .8;
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, ink, whole, sheen, ring, years: [from, to], rock: Math.sin(t * 1.7), warm, shade: [x, floor, .42 * near * near], feet, flash });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, draw = (who: number, pose: number[], how: Record<string, number | number[]>) => { const { at, from: corner, mid } = WHO[who]; gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.net(programs.grow, { H: 3, M: 1, cam, res, mid, sheet: at, part: [...corner, at[2] / 3, at[3] / 3], pose, squash: [1, 1], who, T: t, env, face: 1, dance: 0, nod: 0, lift: 0, skirt: 0, ring, flash, only: 0, behind: 0, lit: 0, seen: 1, warm, alpha, ...how }); };
  // The people, in their year.
  const folk = (who: Folk, y: number) => { const only = now ? (to === y ? 1 : from === y ? -1 : 9) : to === y ? 0 : 9; if (only > 1) return; gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.net(programs[who], { H: 6, M: 1, cam, res, mid: [0, 0], pose: [0, 0, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha, ring, flash, only, warm, ...FOLK[who].body.pose(does(who, t, env)) }); };
  looks(k, t, alpha);
  folk("girl", 2); folk("mum", 1); folk("knit", 0); folk("man", 0);
  const seen = (who: number) => (now ? (to === who ? 1 : from === who ? -1 : 9) : to === who ? 0 : 9), hidden = behind(t), hop = (at: number) => bump(t, at, at + .16, at + .17, at + .36);
  lights(k, t, env, false);
  // The two of them, as they were.
  if (there > 0) {
    const kh = hop(10.15) + hop(PHOTO + .1), rh = hop(10.28) + hop(PHOTO);
    draw(2, [101, 272 - 15 * rh, .84, .03 * Math.sin(t * 3)], { seen: there, face: -1, nod: -.09 + .07 * Math.sin(t * 3.1), skirt: rh, squash: [1 - .05 * rh, 1 + .06 * rh], lit: .1 });
    draw(1, [KIR[0], 400 - 12 * kh, 1, 0], { seen: there, behind: 1, nod: .25 * Math.sin(t * 2.2), dance: .22 * bump(t, 10, 10.5, 11, 11.4), skirt: kh * .7, lit: .1 });
  }
  if (seen(0) < 9) draw(0, [300, 400, 1, 0], { only: seen(0), behind: 1, nod: bump(t, .6, SLIPS + .1, 1.1, 1.7) + .7 * bump(t, CAUGHT - .2, CAUGHT + .1, CAUGHT + .2, 7.9) - .8 * bump(t, RUNS + .1, RUNS + .6, 8.3, 9.1) - .7 * bump(t, 9.7, 10.2, 11.1, 11.7), lift: bump(t, .5, .74, .78, 1) - .8 * bump(t, CAUGHT - .06, CAUGHT + .08, CAUGHT + .1, CAUGHT + .5) + 1.15 * bump(t, RUNS, RUNS + .5, 9, 9.7), skirt: .9 * bump(t, .7, 1.1, 1.2, 1.9) + 1 * bump(t, BACK, BACK + .4, BACK + .5, 8.1) + .8 * bump(t, RUNS + .3, 8.4, 9, 10) + .4 * bump(t, PHOTO - .1, PHOTO + .2, PHOTO + .2, 11.6), lit: .2 * bump(t, BACK, BACK + .3, BACK + .5, CAUGHT + .6) + .16 * bump(t, RUNS, RUNS + .5, 9.1, 9.8) });
  if (t < GROWS && seen(2) < 9) { const crouch = bump(t, JUMP - .22, JUMP - .06, JUMP - .04, JUMP + .05), up = bump(t, JUMP, JUMP + .1, 4.8, 5.3); draw(2, ralts(t), { only: seen(2), nod: -.13 * bump(t, 2.9, 3.1, 3.2, 3.5) + .2 * bump(t, 3.3, 3.62, 3.9, JUMP) - .1 * up, skirt: up + bump(t, 3.02, 3.12, 3.14, 3.4), squash: [1 + .1 * crouch - .06 * up, 1 - .15 * crouch + .08 * up] }); }
  if (t >= GROWS && seen(2) < 9) draw(2, ralts(t), { only: seen(2), skirt: 1, nod: -.1, squash: [.94, 1.08] });
  if (hidden) { thread(k, t, alpha); ball(k, t, alpha); }
  if (seen(1) < 9) { const land = bump(t, LANDS - .02, LANDS + .07, LANDS + .09, LANDS + .4), fall = bump(t, GROWS - .1, GROWS, LANDS - .1, LANDS + .1); draw(1, t < 4 ? [262, 400, 1, 0] : kirlia(t), { only: seen(1), nod: t < 4 ? -.5 * bump(t, 1.7, 2, 2.2, 2.7) : .5 * bump(t, 5.4, 5.7, 5.8, 6.2), dance: bump(t, LANDS + .1, 5.8, 6.4, 7.2), skirt: fall - .35 * land + (t < 4 ? .7 * bump(t, FIRST + .05, 1.95, 2, 2.6) : 0), squash: [1 + .06 * land, 1 - .08 * land], lit: .55 * bump(t, GROWS - .1, GROWS, GROWS + .05, LANDS) }); }
  if (!hidden) { thread(k, t, alpha); ball(k, t, alpha); }
  lights(k, t, env, true);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 8; i++) wind(at + rnd(i + at) * long, .1 + .1 * rnd(i + 3), { tone: [[0, 2200 + 1500 * rnd(i + 1)], [1, 1300]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
  wind(.2, 3, { tone: [[0, 500], [.5, 900], [1, 500]], loud: [[.3, .08], [.8, .06]], q: .5 }); rustle(.65, .4, .12);
  for (const [at, how] of [[FIRST, .5], [SECOND, .42], [3.12, .26], [3.36, .12]]) thud(at, 150, 78, .22, how);
  for (const at of [FIRST, SECOND, GROWS, BACK]) wind(at, 1.05, { tone: [[0, 380], [.5, 1500], [1, 700]], loud: [[.3, .24], [.7, .12]], q: .7, pan: at === SECOND ? [.5, -.5] : [-.2, .3] });
  say(280, 3.15, .6, 1.05); rustle(JUMP - .1, .3, .16); thud(JUMP, 190, 110, .18, .24); wind(JUMP, .6, { tone: [[0, 500], [.6, 1400], [1, 700]], loud: [[.4, .2]] });
  say(281, LANDS + .1, .6, 1); thud(LANDS, 170, 90, .2, .28); for (const at of [5.6, 6.05, 6.5]) wind(at, .5, { tone: [[0, 700], [.5, 1900], [1, 900]], loud: [[.45, .14]], q: 1.1, pan: [-.6, .6] });
  thud(CAUGHT, 160, 100, .16, .22); say(282, CAUGHT + .12, .62, 1); wind(RUNS, 2.1, { tone: [[0, 700], [.5, 1900], [1, 1100]], loud: [[.2, .12], [.8, .14]], q: 1.3, pan: [.5, -.6] }); rustle(RUNS, 1.6, .07); say(282, RUNS + .25, .45, 1.06); wind(COME - .3, 1.4, { tone: [[0, 1400], [.5, 2600], [1, 1700]], loud: [[.5, .1]], q: 1.4 });
  wind(PHOTO - .02, .06, { tone: [[0, 3200], [1, 1600]], loud: [[.2, .34]], q: 2 }); wind(PHOTO + .07, .07, { tone: [[0, 1800], [1, 900]], loud: [[.2, .26]], q: 2 }); wind(LEAVE, 1.4, { tone: [[0, 1700], [.5, 2400], [1, 1200]], loud: [[.4, .08]], q: 1.4 });
}

/** Those who come first have cards of their own, so here they are quicker. */
export const gardevoirEx: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 118, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, years: 5, folk: 6 }, voices: [280, 281, 282], net: [64, 72], programs: { land: LAND, grow: GROW, girl: FOLK.girl.shader, mum: FOLK.mum.shader, knit: FOLK.knit.shader, man: FOLK.man.shader, thread: THREAD, bits: BITS }, paint, score }, 0.65), 1.2, 6.5, 1.3);
