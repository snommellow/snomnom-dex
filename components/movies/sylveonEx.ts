// Sylveon ex, Prismatic Evolutions 156. The room is a music box. Somebody has shut it: the light goes, and everything stands still. Then the two ribbons of the card run up round Sylveon, turn after turn, and the room begins to go round like a carousel, stones and all, its wallpaper lighting up diamond by diamond. The ribbons tie themselves into a great silk bow behind it, and when its ends are pulled the room itself comes to life: the diamonds of its window turn over one after the other, the curtains swing, the great bow on the wall flutters and all the flowers spring open.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11.6, WIND = 3.3, BOW = 7.15;
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
const shade = (t: number) => ease(t, 1.5, 2.9) * (1 - ease(t, BOW - .05, BOW + .7));
/** How far the room has gone round: twice its own width, so that it comes home; slowly first, like a music box. */
const ROUND_ = 1348, turned = path(soften([[1, 0], [WIND + .5, 0], [4.7, 90], [5.6, 430], [6.4, 910], [7, 1230], [7.5, ROUND_], [END, ROUND_]], .45));
/** How far the box is wound up. */
const TIE = 5.75, spun = (t: number) => ease(t, WIND, 5.9), after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);
/** The middle of it all, and how large: closer together on a phone. */
const middle = (high: boolean) => (high ? [385, 425, .56] : [385, 410, 1]), lift = (t: number) => ease(t, 4, 5.6) * (1 - ease(t, 8.1, 9.3));
/** Where each stone was printed, and its colour. */
const STONES = [[396.4, 249.1, .64, .15, .2], [432.9, 285.2, .63, .81, .85], [183.7, 375, .34, .66, .45], [163.1, 355.2, .86, .3, .35], [496.9, 259.2, .95, .52, .65], [510.4, 230.2, .96, .53, .46], [214.7, 279.6, .52, .78, .87], [176.8, 330.4, .3, .49, .76], [279.7, 241.1, .91, .61, .76], [355.3, 212.1, .98, .89, .47], [426.9, 207.9, .5, .57, .82], [482, 218.6, .59, .6, .61], [472.3, 278.9, .82, .71, .53]];
/** The way they hang round its head, one behind the other. */
const PLACE = [5, 9, 0, 1, 10, 8, 2, 11, 3, 4, 6, 7, 12], LIT = (i: number) => 3.6 + PLACE[i] * .11;
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = lives(t), still = 1 - bump(t, 1.7, 2.6, WIND + .2, 4.4), cold = ease(t, 1.7 + PLACE[i] * .05, 2.3 + PLACE[i] * .05) * (1 - ease(t, LIT(i), LIT(i) + .25)), on = ease(t, 4 + PLACE[i] * .03, 5.15 + PLACE[i] * .02) * (1 - ease(t, 8.1 + i * .02, 9.25 + i * .025));
  // Horses of a carousel: round, and up and down.
  const a = Math.PI + .3 + PLACE[i] * mix(.2, .4833, ease(t, 5, 6.3) * (1 - ease(t, 7.1, 8.25))) - 6.2832 * turned(t)[0] / ROUND_, sin = Math.sin(a), p = Math.max(0, t - LIT(i)), out = bump(t, BOW - .03, BOW + .2, 7.5, 8.5);
  return [mix(x, 367 + Math.cos(a) * (272 + 26 * out), on) + env * still * 2 * Math.sin(t * 1.3 + i), mix(y, 428 + sin * 128 + 24 * Math.sin(t * 2.6 + PLACE[i] * 1.9), on) + env * still * (1 - on) * 4 * Math.sin(t * 1.6 + i * 1.3), mix(1, 1.06 + .2 * sin, on), env * still * .05 * Math.sin(t * 1.2 + i) + on * .12 * Math.sin(t * 2.6 + PLACE[i] * 1.9 + 1), 1, 1 - .82 * cold, .8 * ease(p, 0, .1) * Math.exp(-p * 2.2) * env + .45 * out, on > .03 ? (sin > 0 ? 1 : 0) : i < 3 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 385, 395, 205], [1.9, 375, 420, 285], [2.9, 375, 430, 285], [3.7, 390, 440, 215], [4.9, 372, 440, 290], [6.3, 370, 445, 302], [6.95, 390, 440, 262], [7.4, 368, 440, 302], [9.5, 368, 440, 302]]
  : [[1.2, 385, 385, 350], [1.9, 372, 390, 600], [2.9, 370, 395, 560], [3.7, 385, 415, 390], [4.9, 372, 400, 600], [6.3, 367, 400, 655], [6.95, 385, 420, 520], [7.4, 367, 400, 655], [9.5, 367, 370, 655]], .34);
const quake = () => 0;

const LAND = landOf(CARD, 30, `uniform vec4 box_, live; uniform float wave;
vec4 lozenge(vec2 p){ vec2 v=p-vec2(535.,451.), g=vec2(v.x*1.365+v.y,v.x*1.365-v.y)/116., i=floor(g), f=fract(g)-.5; vec2 c=i+.5; return vec4(535.+(c.x+c.y)*58./1.365,451.+(c.x-c.y)*58.,h1(i+3.),max(abs(f.x),abs(f.y))); }
/* The flowers of the room: where, and how large. */
const vec3 FL[26]=vec3[26](vec3(557.,520.,34.),vec3(577.,580.,28.),vec3(623.,558.,33.),vec3(665.,571.,22.),vec3(525.,612.,24.),vec3(128.,561.,24.),vec3(109.,622.,25.),vec3(92.,660.,19.),vec3(507.,676.,28.),vec3(553.,713.,25.),vec3(479.,743.,26.),vec3(161.,725.,22.),vec3(197.,722.,25.),vec3(255.,725.,25.),vec3(77.,762.,26.),vec3(136.,777.,30.),vec3(164.,813.,25.),vec3(208.,806.,24.),vec3(324.,799.,27.),vec3(418.,782.,27.),vec3(487.,765.,25.),vec3(488.,806.,24.),vec3(541.,815.,26.),vec3(582.,801.,25.),vec3(614.,767.,27.),vec3(628.,806.,26.));
/* When the cry of the bow reaches a place, in seconds. */
float arrives(float r){ return -log(max(.02,1.-r/1000.))/1.5; }
vec2 about(vec2 p){ float x=mod(p.x-30.+box_.y,1348.); return vec2(30.+(x>674.?1348.-x:x),p.y); }`, `
  vec2 q=about(p); q+=env*(1.-box_.z)*vec2(2.4*sin(T*1.2+p.y*.014),0.)*smoothstep(120.,20.,min(q.x-30.,704.-q.x));
  float flip=1., behind=0., A=live.x; vec4 tile=lozenge(q);
  if(A>0.){ float age=live.y; vec2 v0=q-vec2(385.,330.); float r0=length(v0), since=age-arrives(r0);
    /* One swell goes out through all of it, as through cloth. */
    q-=normalize(v0+.01)*A*(11.*exp(-pow((r0-wave)/70.,2.))+4.*sin(r0*.028-age*6.)*smoothstep(0.,.3,since)*exp(-max(0.,since)*.9));
    /* Curtains and ribbons hang at the top and swing below. */
    float side=smoothstep(185.,120.,q.x)+smoothstep(545.,600.,q.x), hang=smoothstep(40.,330.,q.y)*smoothstep(760.,600.,q.y); q.x+=A*side*hang*smoothstep(0.,.4,since)*(15.*sin(age*3.1-q.y*.0125+(q.x>367.?0.:2.1))+5.*sin(age*5.3-q.y*.026));
    /* The great bow on the wall. */
    vec2 b=q-vec2(598.,233.); float fb=smoothstep(1.,.25,length(b/vec2(150.,125.))), ang=A*fb*.17*sin(age*4.4)*smoothstep(0.,.25,since); b=vec2(b.x*cos(ang)-b.y*sin(ang),b.x*sin(ang)+b.y*cos(ang)); b/=1.+A*fb*vec2(.11*sin(age*6.2),-.07*sin(age*6.2)); q=vec2(598.,233.)+b;
    /* The flowers spring open, and go on nodding. */
    for(int i=0;i<26;i++){ vec2 d=q-FL[i].xy; float n=length(d)/(FL[i].z*1.75); if(n<1.){ float f=1.-n*n; f*=f; float s=age-arrives(length(FL[i].xy-vec2(385.,330.)))-.05; if(s>0.){ float k=exp(-s*2.1)*sin(s*9.5)*.50+.07*(1.-exp(-s*3.))*sin(s*3.+float(i)*1.7), rot=.55*exp(-s*1.5)*sin(s*6.)+.10*(1.-exp(-s*3.))*sin(s*2.3+float(i)); k*=A*f; rot*=A*f; d*=1.-k*.8; q=FL[i].xy+vec2(d.x*cos(rot)-d.y*sin(rot),d.x*sin(rot)+d.y*cos(rot)); } break; } }
    /* The diamonds of the window turn over, each when it is its turn: once, and once again. */
    tile=lozenge(q); vec2 m=tile.xy-vec2(367.,345.); float win=m.y<0.?step(length(m/vec2(178.,183.)),1.):step(abs(m.x),172.)*step(m.y,345.);
    vec2 in3=q-vec2(367.,345.); win*=(in3.y<0.?step(length(in3/vec2(189.,193.)),1.):step(abs(in3.x),189.))*(tile.x>470.&&tile.y>430.?0.:1.);
    if(win>0.){ float a0=age-arrives(length(tile.xy-vec2(385.,330.)))-.04-tile.z*.10, ph=smoothstep(0.,.62,a0)+smoothstep(.95,1.6,a0); flip=cos(ph*3.14159); float w=max(.03,abs(flip)); vec2 e=q-tile.xy; e.x/=w; float in2=abs(e.x)*1.365+abs(e.y); behind=smoothstep(57.,59.5,in2)*step(w,.999); q=tile.xy+e*min(1.,57.5/max(in2,.01)); } }
  vec3 c=vec3(0.); if(box_.x>2.){ for(int i=0;i<5;i++) c+=texture(L,inLand(about(p+vec2((float(i)-2.)*.2*box_.x,0.)))).rgb; c/=5.; } else c=land(q);
  vec2 v=p-vec2(409.,448.); float l=dot(c,vec3(.3,.5,.2)), r=length(v), a=atan(v.y,v.x);
  /* The lid is shut: blue and violet, and only round Sylveon is there a little light. */
  float n=ns(p*.02); vec3 night=mix(c,vec3(l),.25)*mix(vec3(.115,.095,.25),vec3(.22,.17,.42),box_.w); night+=c*exp(-dot(v*vec2(1.,.8),v*vec2(1.,.8))/mix(16000.,52000.,box_.w))*vec3(.50,.30,.48)*(.34+.72*box_.w);
  /* The diamonds of the wallpaper are its lamps: one after the other, in pink, in blue and in cream, and all of them when it opens. */
  vec4 z=lozenge(q); float wall=smoothstep(.66,.44,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b))), in_=smoothstep(.5,.46,z.w), beat=pow(.5+.5*sin(T*2.6-z.z*31.),6.); vec3 hue=z.z<.34?vec3(1.,.55,.74):z.z<.67?vec3(.50,.84,.98):vec3(.80,.62,1.); vec3 mid=textureLod(L,inLand(z.xy),3.).rgb; wall*=smoothstep(.44,.32,max(mid.r,max(mid.g,mid.b))-min(mid.r,min(mid.g,mid.b))); float far=length((z.xy-vec2(395.,420.))*vec2(1.,1.1)), pass=step(1.,wave)*exp(-pow((far-wave*.85)/(far<wave*.85?120.:40.),2.))*smoothstep(900.,500.,wave);
  night+=hue*wall*in_*(.55+.45*l)*beat*box_.w*.62;
  float front=wave-r-22.*(ns(vec2(a*3.,2.))-.5), came=wave>0.?smoothstep(-20.,26.,front):0.; c=mix(c,mix(night,c,came),box_.z);
  c+=vec3(1.,.70,.84)*exp(-pow((front-4.)/20.,2.))*.3*step(1.,wave)*smoothstep(820.,420.,wave);
  c=mix(c,hue,min(1.,pass)*wall*in_*.7);
  /* A turning diamond catches the light, and behind it there is a glow; on its back it has the other colour of the wall. */
  if(live.x>0.&&flip<.9999){ vec3 glow_=mix(vec3(1.,.97,.90),vec3(1.,.80,.88),tile.z), back=mix(c,tile.z<.5?vec3(1.,.66,.76):vec3(.50,.82,.93),.62); c=mix(c,back,step(flip,0.)*came); c+=.34*pow(1.-abs(flip),2.)*came*(1.-behind); c=mix(c,glow_,behind*came); }
  return c;`, "vec3(.62,.32,.45)");
/** The two ribbons of the card, as they are painted (ribbon.webp): the pink satin one above, the dotted one below. `way` 1 goes round, 0 from here to there. */
const BAND: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 P0, P1, run; uniform float T, way; out float deep, face, fold; out vec2 u, w, end;
vec2 at(float s){ if(way>.5){ float g=P1.z+s*P1.y*6.2832; return vec2(P0.x+cos(g)*P0.z*(.84+.34*sin(s*3.1416)),P0.y-P1.x*s+sin(g)*P0.w+8.*sin(s*15.-T*3.2+P1.z)*sin(s*3.1416)); } float z=1.-s; vec2 p=z*z*z*P0.xy+3.*z*z*s*P0.zw+3.*z*s*s*P1.xy+s*s*s*P1.zw; vec2 d=normalize(P1.zw-P0.xy); return p+vec2(-d.y,d.x)*run.w*sin(s*9.-T*6.+P0.z*.01)*s*s*2.; }
void main(){ float s=mix(run.x,run.y,a.x); vec2 p=at(s), d=normalize(at(s+.004)-at(s-.004)); float g=P1.z+s*P1.y*6.2832, tw=way>.5?sin(g):sin(s*6.+T*2.2+P1.z*.02); face=tw; deep=way>.5?tw:0.; float wide=run.z*(way>.5?.66+.34*sin(s*9.+T*2.):.36+.64*abs(tw)); if(way>.5) d=normalize(mix(d,vec2(sign(d.x+.0001),0.),.75)); p+=vec2(-d.y,d.x)*(a.y-.5)*wide; u=vec2(s*(way>.5?P1.y*4.6*P0.z:length(P1.zw-P0.xy)*1.1),a.y*2.-1.); fold=sin(s*15.-T*3.2+P1.z+1.1); { float all=way>.5?P1.y*5.2*P0.z:length(P1.zw-P0.xy)*1.1; end=vec2(s-run.x,run.y-s)*all/run.z; } w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, end; in float face, deep, fold; out vec4 o; uniform sampler2D F; uniform vec4 run; uniform float alpha, front, kind, dark;
void main(){ if(w.x<30.||w.x>704.||w.y>872.||w.y<30.||deep*front<0.) discard; float h=abs(u.y), e=fwidth(h)*1.2, nick=min(end.x,end.y)-.62*(1.-h); if(nick<0.) discard; float k=step(0.,face)>.5?kind:1.-kind; float x=abs(fract(u.x/(run.z*9.))*2.-1.);
  vec3 c=textureGrad(F,vec2(.02+.94*x,(k+.5+u.y*.36)*.5),vec2(dFdx(u.x),0.)/run.z*.2,vec2(0.)).rgb; c*=step(0.,face)>.5?1.:.9; /* Satin: it takes the light where it bends towards us, and is deep in its folds, in the few flat tones of the card. */
  float g=fold+.35*u.y; c=mix(c,k<.5?vec3(.86,.12,.42):vec3(.5,.74,.84),(.55*smoothstep(-.3,-.42,g)+.3*smoothstep(-.7,-.8,g))*(k<.5?1.:.75)); c=mix(c,k<.5?vec3(1.,.62,.72):vec3(1.,.99,.97),.7*smoothstep(.45,.56,g)); c=mix(c,vec3(1.,.95,.96),.85*smoothstep(.93,.96,g)*step(h,.55));
  c=mix(c,k<.5?vec3(.78,.05,.33):vec3(.05,.5,.74),max(smoothstep(.82-e,.82,h),smoothstep(.17,.13,nick))); c*=mix(vec3(1.),vec3(.74,.64,.90),dark); o=vec4(c,smoothstep(1.,1.-e,h)*alpha); }`];
/** The great silk bow (bow.webp), as a thing of cloth: the knot, two loops, and the four ends that hang from it. */
const SILK = limbs([
  { way: [[308, 118, 40], [308, 168, 40]] },
  { way: [[280, 141, 40], [170, 135, 90], [70, 135, 110]], on: [0, 0] }, { way: [[338, 141, 40], [440, 130, 90], [550, 130, 110]], on: [0, 0] },
  { way: [[264, 198, 26], [90, 325, 34], [151, 419, 30], [198, 523, 34], [118, 640, 40]], on: [0, 1] }, { way: [[358, 198, 26], [532, 325, 34], [462, 419, 30], [424, 523, 34], [509, 640, 40]], on: [0, 1] },
  { way: [[262, 215, 24], [240, 344, 30], [113, 419, 28], [38, 504, 34], [66, 565, 30]], on: [0, 1] }, { way: [[352, 215, 24], [405, 344, 30], [528, 410, 28], [589, 504, 34], [565, 560, 30]], on: [0, 1] },
]);
const SATIN = figureOf([0, 0, 628, 671], `uniform float lit, dark; ${SILK.glsl}`, "p=limb(b);", "c.rgb=mix(c.rgb*mix(vec3(1.),vec3(.76,.66,.92),dark),min(vec3(1.),c.rgb*1.25+.28),lit);");
const flutters = (t: number, pull: number, go: number): Bend => (l, j, s) => {
  const side = l % 2 ? -1 : 1; if (l === 0) return 0;
  if (l < 3) return side * (.05 * Math.sin(t * 3.1 + l + j) + .1 * pull - .3 * go * (1 - s)) * (j ? 1 : .7);
  return side * (.035 + .07 * s) * Math.sin(t * 2.7 - s * 3.4 + l * .6) - side * (.5 * go * (1 - s * .5) - .12 * pull);
};
const BODY = limbs([
  { way: [[405, 735, 70], [405, 640, 80], [410, 540, 62], [410, 480, 44]] },
  { way: [[408, 468, 34], [392, 400, 72], [375, 330, 90], [355, 260, 90], [320, 215, 60], [285, 150, 60]], on: [0, 3], front: 2 },
  { way: [[438, 338, 14], [480, 332, 22], [540, 352, 24], [566, 390, 24], [560, 412, 20]], on: [1, 2], front: 1.7 },
  { way: [[320, 400, 24], [280, 455, 26], [225, 465, 26], [196, 410, 28], [210, 340, 34], [260, 310, 34]], on: [1, 1], front: 1.7 },
  { way: [[360, 472, 14], [300, 505, 20], [255, 560, 22], [255, 606, 20]], on: [0, 3], front: 1.5 }, { way: [[455, 465, 14], [494, 490, 18], [490, 535, 16], [472, 570, 11]], on: [0, 3], front: 1.2 },
  { way: [[290, 655, 30], [225, 615, 32], [205, 550, 26], [222, 515, 14]], on: [0, 1], front: 1.2 },
]);
const moves = (t: number): Bend => {
  const env = lives(t), still = 1 - .85 * bump(t, 1.8, 2.7, WIND, 4.3), sway = (d: number, v = 1.5) => Math.sin(t * v - d), droop = bump(t, 1.8, 2.8, 3.4, 4.5), dance = bump(t, 4.2, 5.4, 6.5, 7), wake = bump(t, 3.5, 4.1, 4.6, 5.3), pull = bump(t, 6.55, BOW - .04, BOW, BOW + .15), up = bump(t, BOW - .03, BOW + .28, 7.9, 9.2), ring = t > BOW ? Math.sin((t - BOW) * 7) * Math.exp(-(t - BOW) * 1.9) * ease(t, BOW, BOW + .14) : 0, beat = Math.sin(t * 2.6) * dance;
  return (l, j, s) => {
    if (l === 0) return env * .006 * still * sway(s) + .018 * beat - .012 * pull;
    if (l === 1) return j ? (j > 2 ? env * .03 * still * sway(1 + j, 1.8) + .03 * beat + .05 * ring : 0) : env * .02 * still * sway(1.2) + .07 * droop * 1 - .05 * wake - .05 * beat + .06 * pull - .05 * up + .03 * ring;
    if (l === 2) return env * (.03 + .05 * s) * still * sway(s * 2.8) + .08 * droop - .07 * wake - .05 * Math.sin(t * 2.6 - s * 2) * dance + .06 * pull - .09 * up * (1 - .4 * s) + .04 * ring;
    if (l === 3) return s * (env * .03 * still * sway(1 + s * 2.4) - .03 * droop + .025 * Math.sin(t * 2.6 - s * 2) * dance + .03 * up + .02 * ring);
    if (l === 4) return (env * .016 * still * sway(0, 1.3) + .014 * beat + .016 * up - .014 * pull) * (1 - 2 * s);
    if (l === 5) return (env * .016 * still * sway(2, 1.3) + .012 * beat - .014 * up + .012 * pull) * (1 - 2 * s);
    return s * (env * .035 * still * sway(s * 2, 1.7) - .02 * droop + .03 * Math.sin(t * 2.6 - 1 - s) * dance - .05 * up + .03 * ring);
  };
};
/** `feel`: how dark it is, how many lamps are lit, how bright the bow is, how much of it opens. */
const FIGURE = figureOf([160, 100, 419, 651], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b); { vec2 k=b-vec2(409.,448.); float f=exp(-dot(k*vec2(1.,1.25),k*vec2(1.,1.25))/2600.); p+=k*f*feel.w; }", `
  float l=dot(c.rgb,vec3(.3,.5,.2)), d=length(own-vec2(409.,448.)); vec3 was=c.rgb, night=mix(was,vec3(l),.15)*mix(vec3(.24,.20,.45),vec3(.56,.47,.74),feel.y); night+=was*vec3(1.,.62,.78)*(feel.z*(exp(-d*d/9000.)*.5+.15*exp(-d/170.)));
  /* Lamplight goes over it from side to side as the room turns. */
  float pass=.5+.5*sin(own.x*.016-T*3.1); night+=was*vec3(.50,.34,.26)*pass*pass*feel.y;
  float eye=max(smoothstep(1.05,.8,length((own-vec2(354.,396.))/vec2(18.,23.))),smoothstep(1.05,.8,length((own-vec2(420.,368.))/vec2(18.,23.)))); night=mix(night,was*.92,eye*.75);
  float bow=step(.1,was.r-was.g)*smoothstep(36.,28.,length((own-vec2(409.,448.))*vec2(1.,1.3))); night=mix(night,was*1.08,bow*min(1.,feel.z*1.2)); c.rgb=mix(was,night,feel.x);${WRITTEN}`);
const STONE = stonesOf(13, [4, 4], [84, 92]), PIECES = 84, PIECE = stonesOf(PIECES, [4, 3], [64, 64], 12), BITS = fly(".72,.16,.40", "star");
/** The ribbons that run up round it: when, how far out, where they begin, how wide, and which of the two. */
const COILS: [number, number, number, number, number][] = [[3.25, 222, .4, 44, 0], [3.85, 196, 2.7, 38, 1], [4.45, 236, 4.4, 46, 0], [4.9, 206, 1.2, 40, 1]];
/** Butterflies, flowers and diamonds of the card (own.webp): a few butterflies all the time, and everything out of the bow. */
function piece(i: number, t: number, high: boolean): number[] {
  const kind = i % 12, flies = kind < 4, none = [0, 0, 0, 0, 1, 1, 0, 1], [mx, my, z] = middle(high), age = t - BOW, calm = 1 - ease(t, END - 3.1, END - 2.3), light = 1 - .45 * shade(t);
  if (i < 28 && flies) { // These are always there; while the box is shut they too stand still.
    const w = t < 1.9 ? t : t < WIND + .6 ? 1.9 : 1.9 + (t - WIND - .6) * ease(t, WIND + .6, WIND + 1.6), a = i * 2.4 + w * (.5 + .25 * rnd(i)), x = mx + Math.cos(a) * (200 + 110 * rnd(i + 1)) * (high ? .72 : 1), y = my + 40 + Math.sin(a * 1.3) * (110 + 90 * rnd(i + 2)), clear = ease(Math.hypot((x - 388) / 92, (y - 400) / 100), 1, 1.4);
    return [x, y, (.38 + .26 * rnd(i + 3)) * (high ? .85 : 1) * ease(t, .8, 1.5) * calm * clear, .3 * Math.sin(w * 1.6 + i), .3 + .7 * Math.abs(Math.cos(w * 5 + i)), light, 0, i % 2];
  }
  if (age < 0 || calm <= 0) return none;
  const life = 1.5 + 1.2 * rnd(i + 20), p = age / life; if (p > 1) return none;
  const a = i * 2.39996, d = 70 + (330 + 720 * rnd(i + 21)) * slow(age, 1.8), x = mx + Math.cos(a) * d * z ** .4 + (flies ? 26 * Math.sin(age * 4 + i) : 0), y = my - 70 + Math.sin(a) * d * .8 + (flies ? -50 * age : 80 * age * age);
  return [x, y, (.45 + .55 * rnd(i + 22)) * (high ? .8 : 1) * ease(age, 0, .16) * (1 - ease(p, .65, 1)) * calm * ease(Math.hypot((x - 388) / 92, (y - 400) / 100), 1, 1.35), (flies ? .3 * Math.sin(age * 5 + i) : age * 2.4 * (rnd(i) - .5) + i), flies ? .3 + .7 * Math.abs(Math.cos(age * 9 + i)) : 1, 1, .4 * after(t, BOW, 4), i % 3 ? 0 : 1];
}
function scatter(k: Kit, t: number) {
  k.clear(); const calm = 1 - ease(t, END - 3, END - 2.2), [mx, my, z] = middle(k.res[0] < k.res[1]);
  // Notes of the box: small stars where a stone lights up.
  STONES.forEach((_, i) => { const at = t - LIT(i); if (at < 0 || at > .75) return; const [x, y] = stone(i, t), c = STONES[i]; for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i, d = 30 + 60 * slow(at, 3); k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d, (5 + 5 * rnd(i + j * 3)) * (1 - at / .75), 0, .6 + .4 * c[2], .6 + .4 * c[3], .6 + .4 * c[4], 1, 0, 0); } });
  const age = t - BOW; if (age > 0) for (let i = 0; i < 80; i++) { const life = .6 + .9 * rnd(i + 40), p = age / life; if (p > 1) continue; const a = rnd(i + 41) * 6.283, d = (110 + 720 * rnd(i + 42) * slow(age, 2.2)) * z ** .4, x = mx + Math.cos(a) * d, y = my - 50 + Math.sin(a) * d * .85; k.bit(x, y, (5 + 9 * rnd(i + 43)) * Math.sin(Math.min(1, p) * Math.PI) * ease(Math.hypot((x - 388) / 92, (y - 400) / 100), 1, 1.35), 0, 1, .97, .95, calm, 0, .2); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, pieces, band, satin, figure, bits } = k.programs, all = STONES.map((_, i) => stone(i, t)), { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), dark = shade(t), x = turned(t)[0], speed = (turned(t + .012)[0] - turned(t - .012)[0]) * .5, out = spun(t), up = bump(t, BOW - .04, BOW + .25, 7.8, 9.1), wave = t > BOW ? 1000 * (1 - Math.exp(-(t - BOW) * 1.5)) : 0;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, box_: [speed, x % ROUND_, dark, out], wave, live: [t > BOW ? ease(t, BOW, BOW + .15) * (1 - ease(t, 8.5, 9.55)) : 0, Math.max(0, t - BOW), 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, high = res[0] < res[1], [mx, my] = middle(high), up_ = lift(t), age = t - BOW, all_ = Array.from({ length: PIECES }, (_, i) => piece(i, t, high));
  const sheet = (it: typeof stones, unit: number, what: number[][], front: number) => k.many(it, { F: unit, res, cam, front, alpha, "G[0]": what.flatMap((g) => g.slice(0, 4)), "K[0]": what.flatMap((g) => g.slice(4)) }, what.length);
  const strip = (how: Record<string, number | number[]>) => k.net(band, { F: 8, cam, res, T: t, alpha, front: 0, way: 0, dark, ...how });
  const coil = (front: number) => COILS.forEach(([at, wide, from, broad, kind]) => { const come = ease(t, at, at + 1.15), gone = ease(t, at + .95, at + 2); if (come <= 0 || gone >= 1) return; strip({ way: 1, front, kind, P0: [mx + 8, high ? 690 : 672, wide * (high ? .62 : 1), 46 * (high ? .8 : 1)], P1: [high ? 215 : 215, 1.7, from + 2.4 * (t - at), 0], run: [gone, Math.max(gone + .01, come), broad * (high ? .72 : 1), 0] }); });
  const pull = bump(t, BOW - .5, BOW - .08, BOW - .03, BOW + .06), dance = bump(t, 4.2, 5.4, 6.5, 7);
  // The bow: its loops are drawn out of the knot, with a spring; and when the ends are pulled they run back into it.
  const tie = t - TIE, silk = () => {
    if (tie <= 0 || age > .42) return; const off = ease(age, .03, .42), on = 1 - Math.exp(-tie * 6) * Math.cos(tie * 9), S = (high ? .5 : .74) * (.55 + .45 * Math.min(1, tie / .3)) * (1 - .05 * pull);
    k.net(satin, { H: 7, cam, res, mid: [308, 141], face: 1, pose: [mx - 4, my - (high ? 92 : 90) - 12 * up, S, .03 * Math.sin(t * 2.6)], squash: [Math.max(.02, on * (1 + .09 * pull) * (1 - off)), Math.max(.05, Math.min(1.06, on) * (1 - .05 * pull) * (1 - .75 * off))], T: t, env: 1, open: 0, alpha, dark: dark * .8, lit: .35 * after(t, TIE + .1, 5) + .4 * after(t, BOW, 5), ...SILK.pose(flutters(t, pull, .5 * ease(age, 0, .3))) }); };
  const burst = () => { if (age <= 0 || age > 1.75) return; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .26 * (rnd(i + 70) - .5) + .12, late = .05 * rnd(i + 71), go = ease(age, late, late + .5), gone = ease(age, .5 + late, 1.4 + late), R = 640 * (high ? .8 : 1), c = Math.cos(a), s = Math.sin(a), b = i % 2 ? 90 : -90, y0 = my - 95; if (go > 0 && gone < 1) strip({ kind: i % 2, P0: [mx, y0, mx + c * R * .3 - s * b, y0 + s * R * .3 + c * b], P1: [mx + c * R * .65 + s * b, y0 + s * R * .6 - c * b, mx + c * R, y0 + s * R * .95 + 60], run: [gone, Math.max(gone + .01, go), (high ? 34 : 50) + 14 * rnd(i + 72), 24] }); } };
  sheet(pieces, 6, all_, 0); sheet(stones, 5, all, 0); burst(); silk(); coil(-1);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [405, 735], face: 1, pose: [405 - 8 * up_, 735 - (high ? 30 : 56) * up_ - 7 * Math.abs(Math.sin(t * 2.6)) * dance - 26 * up, (1 - (high ? .12 : .17) * up_) * (1 - .015 * pull + .02 * up), .014 * Math.sin(t * 2.6) * dance], squash: [1, 1], T: t, env, open: 0, ink, alpha, feel: [dark, out, ease(t, 2.6, 3.4) * .7 + .5 * pull + .5 * up, 0], ...BODY.pose(moves(t)) });
  coil(1); sheet(stones, 5, all, 1); sheet(pieces, 6, all_, 1); scatter(k, t); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 1.7, { kind: "lowpass", tone: [[0, 700], [1, 200]], loud: [[.2, .1], [.9, .02]] }); thud(1.95, 90, 50, .35, .3);
  // The ratchet of the key, slow, then quicker; cloth going round.
  for (let i = 0, at = WIND; i < 26 && at < 6.5; i++, at += .2 - .0045 * i) wind(at, .05, { kind: "bandpass", tone: [[0, 1900], [1, 1100]], loud: [[.1, .13]], q: 3, pan: [i % 2 ? .25 : -.25, 0] });
  wind(WIND, 3.3, { kind: "bandpass", tone: [[0, 420], [.5, 700], [1, 1200]], loud: [[.2, .1], [.9, .3]], q: 1.4, pan: [-.6, .6] }); wind(4, 3.1, { deep: true, kind: "lowpass", tone: [[0, 110], [1, 560]], loud: [[.9, .75]] });
  for (let i = 0; i < 13; i++) wind(3.6 + i * .11, .75, { kind: "bandpass", tone: [[0, 1250 * 2 ** ([0, 4, 7, 12, 7, 4, 5, 9, 12, 9, 7, 11, 12][i] / 12)], [1, 1250 * 2 ** ([0, 4, 7, 12, 7, 4, 5, 9, 12, 9, 7, 11, 12][i] / 12)]], loud: [[.05, .12], [.4, .04]], q: 30, pan: [Math.cos(i), Math.cos(i)] });
  wind(TIE - .1, .55, { kind: "bandpass", tone: [[0, 700], [1, 2000]], loud: [[.8, .3]], q: 1.6 }); thud(TIE + .2, 240, 140, .18, .35);
  thud(BOW, 120, 42, .9, .65); wind(BOW - .03, 1.1, { kind: "lowpass", tone: [[0, 4200], [.3, 1700], [1, 400]], loud: [[.05, .5], [.5, .16]] }); wind(BOW, 2.3, { deep: true, kind: "lowpass", tone: [[0, 1300], [1, 200]], loud: [[.06, .9], [.5, .35], [.9, .05]] }); say(700, BOW + .08, .9, 1);
}
export const sylveonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, own: 6, bow: 7, ribbon: 8 }, voices: [700], net: [104, 156], programs: { land: LAND, stones: STONE, pieces: PIECE, band: BAND, satin: SATIN, figure: FIGURE, bits: BITS }, paint, score };
