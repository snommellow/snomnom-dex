// Eevee ex, Prismatic Evolutions 167. Eevee can become anything. All the colour runs out of the picture and into the crown, until only paper and pencil are left. Eevee looks about. Then one gem of its crown after the other lights up and lets go of a stone, the very stones of the card; Eevee looks after them, and each melts on the paper into one of the eight it could become, in a single colour. There they all are for a moment, its family. With one big swing of its tail it sets them running: the puddles grow, their colours mix and soak into its fur, and out of all of them together the picture is painted again.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, fly, WRITTEN } from "./eevees";
import { ART, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 13.1, SWING = 8.2, POUR = 9.1, BRUSH = [400, 440];
const lives = (t: number) => ease(t, .8, 1.5) * (1 - ease(t, END - 2.9, END - 2));
/** How much of the colour has run into the crown. */
const drained = (t: number) => ease(t, 1.4, 2.9);
/** Where each stone was printed, and its colour. */
const STONES = [[187, 241.6, .31, .34, .39], [139.2, 211.9, .39, .7, .74], [105.8, 178.4, .39, .36, .66], [138.8, 175, .43, .56, .41], [186.2, 164.1, .87, .38, .25], [589.7, 354.4, .93, .39, .57], [525.2, 348.3, .57, .56, .38], [640.8, 349, .92, .53, .26], [630.2, 310.3, .85, .8, .87], [262.6, 170.6, .35, .55, .76], [344.5, 192.4, .58, .76, .87], [424.8, 225.4, .94, .64, .7], [510.1, 254.1, .94, .84, .43], [583.7, 283.6, .56, .54, .81]];
/** The gems of the crown: where, and their colours. */
const GEMS = [[255, 285, .55, .36, .62], [292, 303, .35, .55, .75], [322, 305, .56, .33, .66], [355, 318, .44, .62, .36], [380, 335, .87, .44, .38], [408, 342, .30, .47, .76], [425, 330, .55, .78, .84]];
/** The eight, in the order in which they come: the gem it flies from, its colour, how high it stands on the sheet; and where it is painted, wide and on a phone: x, y, height. */
const KIN: { gem: number; ink: number[]; sheet: number; at: number[][] }[] = [
  { gem: 1, ink: [.25, .55, .80], sheet: .8906, at: [[92, 240, 86], [268, 700, 84]] }, { gem: 4, ink: [.94, .48, .24], sheet: .8906, at: [[657, 486, 104], [484, 606, 92]] }, { gem: 6, ink: [.95, .74, .20], sheet: .8234, at: [[650, 374, 82], [466, 700, 76]] }, { gem: 2, ink: [.70, .45, .80], sheet: .8906, at: [[530, 260, 114], [420, 778, 92]] },
  { gem: 0, ink: [.30, .31, .54], sheet: .8906, at: [[170, 266, 126], [246, 590, 112]] }, { gem: 3, ink: [.42, .64, .32], sheet: .8906, at: [[114, 484, 112], [364, 706, 82]] }, { gem: 5, ink: [.24, .68, .80], sheet: .8906, at: [[86, 356, 118], [258, 786, 94]] }, { gem: 4, ink: [.94, .48, .63], sheet: .8906, at: [[630, 262, 122], [338, 790, 94]] }];
const CELL = [0, 7, 5, 3, 2, 6, 1, 4], FALL = .8, CELL_ = CELL.map((_, n) => CELL.indexOf(n)), FIRST = 3.3, BEAT = .33, OFF = (i: number) => FIRST + BEAT * [0, 1, 3, 5, 2, 4, 6, 7][i], toLeft = (i: number) => [0, 4, 5, 6].includes(i);
function stone(i: number, t: number): number[] {
  // With the colour the stones go into the crown as well, and out of it again when the tail swings.
  const [x, y] = STONES[i], env = lives(t), go = 2 + .06 * (i * 5 % 14), back = POUR + .12 + .03 * (i * 5 % 14), in_ = ease(t, go, go + .95) * (1 - ease(t, back, back + 1)), g = GEMS[i % 7], arc = Math.sin(Math.PI * in_), p = Math.max(0, t - back);
  return [mix(x, g[0], in_) + env * 2 * Math.sin(t * 1.3 + i) * (1 - in_) + 24 * arc * (i % 2 ? 1 : -1), mix(y, g[1] - 10, in_) + env * 4 * Math.sin(t * 1.6 + i * 1.4) * (1 - in_) - 46 * arc, Math.max(.001, 1 - ease(in_, .25, .97)), env * .05 * Math.sin(t * 1.2 + i) + .5 * arc * (i % 2 ? 1 : -1), 1, 1, .55 * ease(in_, 0, .7) + .5 * ease(p, 0, .1) * Math.exp(-p * 2) * env, i < 7 || in_ > .02 ? 0 : 1];
}
/** The camera goes back a little while they come; Eevee itself stays as large as it is on the card. */
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 346, 405, 290], [3.1, 350, 410, 294], [4.9, 367, 556, 330], [8.6, 367, 556, 330], [10, 367, 420, 306], [11.1, 367, 410, 302]]
  : [[1.2, 352, 376, 590], [2.9, 354, 376, 596], [4.9, 367, 376, 655], [8.6, 367, 376, 655], [11.1, 367, 372, 655]], .34);
const quake = () => 0;
/** The flowers that are painted there, and when the paint reaches each. */
const FLOWERS = [[217, 564, 150], [555, 405, 122], [498, 648, 125], [45, 150, 95], [680, 138, 90], [292, 172, 48]], WAVE = 1.35, AT = FLOWERS.map(([x, y]) => POUR + .12 - Math.log(1 - Math.hypot(x - BRUSH[0], y - BRUSH[1]) / 1150) / WAVE);
const shut = (i: number, t: number) => { const p = t - AT[i]; return .9 * ease(t, 1.6 + .1 * i, 3) * (p < 0 ? 1 : Math.exp(-p * 2.7) * Math.cos(p * 4.6)); };

const LAND = landOf(CARD, 30, `uniform sampler2D O; uniform vec4 S[6], A[8], I[8], tell; uniform float wave;
/* Density of one colour on the paper: the stain and, in it, who it is. It begins as a round blot where the stone melts and creeps outwards, slower and slower. Its outline is one soft, smooth line that only gets larger: no grain in it, which would flicker as the edge crawls over it. Only when it rests does the edge dry darker. */
float drop_(vec2 p, vec4 a, float cell, float more){ vec2 v=p-a.xy; float h=a.z, t=a.w, r=length(v), big=1.+3.4*more; if(t<=0.||r>h*1.05*big) return 0.;
  float x=clamp(t/2.1,0.,1.), s=(1.-(1.-x)*(1.-x))*big; float g=atan(v.y,v.x+.0001), c=cell*2.4, side=.085*sin(2.*g+c)+.060*sin(3.*g+c*1.7+1.)+.040*sin(5.*g+c*2.3+2.)+.018*sin(8.*g+c*3.1);
  float e=(.66+side*min(1.,s*1.2))*h*s-r, in_=smoothstep(-3.,3.5,e), rest=smoothstep(1.3,2.3,t)*(1.-smoothstep(0.,.1,more)), d=in_*(.19+.13*exp(-max(e-2.,0.)/4.)*rest);
  vec2 u=v/(h*I[int(cell)].w)+.5; if(all(greaterThan(u,vec2(.01)))&&all(lessThan(u,vec2(.99)))){ float k=textureLod(O,(u+vec2(mod(cell,4.),floor(cell/4.)))/vec2(4.,2.),0.).r, come=smoothstep(.45,1.75,t)*smoothstep(0.,.16*h,e+.05*h*x); d=max(d,d*.55+k*come*1.05*(1.-smoothstep(.02,.30,more))); }
  return min(d,1.); }
/* The brush strokes of the card's own background, without its colours: pieces from two clean places, laid down every which way so that nothing repeats. */
float strokes(vec2 p){ vec2 g=p/72., c=floor(g); float s=0., all=0.; for(int i=0;i<4;i++){ vec2 q=c+vec2(float(i&1),float(i/2)), v=(g-q)*72.; float a=h1(q+3.)*6.2832, w=(1.-abs(g.x-q.x))*(1.-abs(g.y-q.y)); w*=w; v=mat2(cos(a),-sin(a),sin(a),cos(a))*v; vec2 z=((h1(q+9.)<.55?vec2(520.,545.):vec2(832.,408.))+v*1.05)/vec2(1213.,1516.); s+=w*dot(textureLod(L,z,.5).rgb-textureLod(L,z,5.5).rgb,vec3(.3,.5,.2)); all+=w*w; } return s/sqrt(all); }
/* When it grows again and meets the others: how much of its colour there is, softer and softer at the edge, so that they mix. */
float wet_(vec2 p, vec4 a, float cell, float more){ float h=a.z*(.56*(1.+3.4*more)); vec2 v=p-a.xy; float r=length(v)/h, n=(ns(mat2(.82,.57,-.57,.82)*v*.014+cell*17.)-.5)*.36; return smoothstep(0.,.35+.5*more,1.-r+n); }`, `
  vec2 q=p; for(int i=0;i<6;i++){ vec2 v=q-S[i].xy; float d=length(v)/S[i].z; if(d<1.){ float f=(1.-d*d); f*=f; float k=S[i].w*f, r=k*.45; v*=1.+k*.8; q=S[i].xy+vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r)); } }
  q+=env*vec2(2.2*sin(T*1.1+p.y*.012),1.6*sin(T*.9+p.x*.013))*smoothstep(40.,130.,min(p.x-10.,724.-p.x));
  vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2));
  /* Paper, and what the pencil had drawn on it: the lines and shadows of the picture itself. */
  float near=dot(textureLod(L,inLand(q),3.6).rgb,vec3(.3,.5,.2)), pencil=clamp((near-l)*2.6,0.,.75), grain=ns(p*.55)*.5+ns(p*vec2(.16,.9))*.5; vec3 paper=vec3(.975,.955,.915)*(.955+.05*grain)-vec3(.50,.52,.50)*pencil*(.65+.5*grain)-vec3(.10,.10,.08)*smoothstep(.75,.35,near);
  /* Edges as wet paint has them on rough paper. */
  float rough=(ns(p*.021)-.5)*74.+(ns(p*.075)-.5)*26.+(ns(p*.3)-.5)*5.; float r=length((p-vec2(335.,265.))*vec2(1.,.82));
  float left=tell.x>0.?smoothstep(-26.,20.,r+rough-mix(820.,-70.,tell.x)):0.; float wet=0.; vec3 tint=vec3(0.); float much=0.;
  vec3 pool=vec3(.93,.80,.76); if(left>0.){ float more=tell.y; vec3 stain=vec3(1.); float on=0.; for(int i=0;i<8;i++) if(A[i].w>0.){ float d=drop_(p,A[i],float(i),more); on=max(on,d); stain*=1.-d*(1.-I[i].rgb); }
    /* Under the paint the pencil is rubbed out, so that nothing crosses them. */
    vec3 bare=vec3(.975,.955,.915)*(.955+.05*grain); paper=mix(paper,bare,min(.96,on*6.)); vec3 one=paper*stain;
    if(more>0.){ vec3 sum=vec3(0.); float all=0., most=0.; for(int i=0;i<8;i++){ float w=wet_(p,A[i],float(i),more); most=max(most,w); w*=w; w*=w; sum+=I[i].rgb*w; all+=w; } if(all>.0001) pool=sum/all;
      float deep=.42+.20*(ns(p*.012+4.)-.5)+.12*(ns(p*.05)-.5)+.16*most*(1.-most)*4.; float stroke=strokes(p);
      vec3 run=mix(paper,bare,most)*mix(vec3(1.),pool*1.06,most*clamp(deep-stroke*1.5,.12,.95))+stroke*.75*most; one=mix(one,run,smoothstep(0.,.45,more)); }
    paper=one; }
  if(wave>0.) { float turn_=atan(p.y-440.,p.x-399.9), e=wave-length(p-vec2(400.,440.))-26.*sin(3.*turn_+1.)-17.*sin(5.*turn_+2.5)-9.*sin(8.*turn_), in_=smoothstep(-34.,34.,e); wet=max(wet,in_); float w=in_*exp(-max(e,0.)/130.)*smoothstep(1050.,560.,wave)*1.3; vec3 band=mix(vec3(1.),pool,.72); tint+=band*w; much+=w; }
  tint/=max(much,.001); vec3 done=mix(c,tint*(.72+.42*l)*mix(1.,.94,grain),min(.85,much));
  /* Where it dries the paint is a little darker at its edge. */
  vec3 o_=mix(c,paper,left*(1.-wet)); o_=mix(o_,done,left*wet); float edge=wet*(1.-wet)*4.*left; o_=mix(o_,o_*mix(vec3(.80),tint+.2,min(1.,much)),edge*.45); return o_;`, "vec3(.62,.55,.47)");
const BODY = limbs([
  { way: [[340, 628, 70], [340, 560, 80], [315, 500, 72]] },
  { way: [[308, 478, 50], [305, 410, 78], [312, 320, 100], [335, 215, 150], [345, 130, 130]], on: [0, 2], front: 2 },
  { way: [[262, 325, 14], [232, 270, 24], [204, 196, 24]], on: [1, 2], front: 1.7 }, { way: [[388, 356, 16], [450, 342, 24], [548, 322, 24]], on: [1, 2], front: 1.7 },
  { way: [[420, 512, 26], [470, 500, 46], [530, 450, 66], [585, 365, 40]], on: [0, 1], front: 1.3 },
]);
/** It throws the stones itself, one to a beat, left and right in turn: how much it is at it, to which side the head goes (-1 left, 1 right; farthest just after the stone has gone), and the small lift on every throw. */
const glad = (t: number) => ease(t, FIRST - .3, FIRST + .1) * (1 - ease(t, FIRST + 7 * BEAT + .15, FIRST + 7 * BEAT + .85));
const looks = (t: number) => -glad(t) * Math.cos(Math.PI * (t - FIRST - .1) / BEAT);
const bounce = (t: number) => glad(t) * (.5 + .5 * Math.cos(2 * Math.PI * (t - FIRST - .06) / BEAT));
const swish = (t: number) => Math.sin(Math.PI * (t - FIRST - .1) / BEAT);
const moves = (t: number): Bend => {
  const env = lives(t), still = 1 - .7 * bump(t, 2.4, 2.9, 3.5, 4), sway = (d: number, v = 1.6) => Math.sin(t * v - d), left = bump(t, 1.7, 2.2, 2.4, 2.95), right = bump(t, 2.5, 3, 3.1, 3.7), wind = bump(t, SWING - .75, SWING - .2, SWING - .15, SWING + .12), see = looks(t), late = looks(t - .09), joy = glad(t), hit = bump(t, SWING - .05, SWING + .2, SWING + .5, SWING + 1.5), ring = t > SWING ? Math.sin((t - SWING) * 7) * Math.exp(-(t - SWING) * 1.7) * ease(t, SWING + .1, SWING + .3) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .006 * still * sway(s) + .022 * see * s - .016 * wind + .016 * hit;
    if (l === 1) return j ? 0 : env * .018 * still * sway(1.1) - .06 * left + .065 * right + .085 * see + .05 * wind - .05 * hit;
    if (l === 2) return env * .04 * still * sway(1.4 + s) + .07 * left - .05 * right - .15 * late * (.6 + .4 * s) + .07 * joy * swish(t) * s - .07 * wind + .1 * hit + .08 * ring;
    if (l === 3) return env * .04 * still * sway(2 + s) - .07 * right + .05 * left - .13 * late * (.6 + .4 * s) - .07 * joy * swish(t + .05) * s + .07 * wind - .1 * hit + .08 * ring;
    return env * (.03 + .04 * s) * still * sway(s * 2, 1.9) + .12 * joy * (.5 + .5 * s) * swish(t - .12 * s) + .17 * wind * (1 - .2 * s) - .25 * hit * (1 - .25 * s) + .1 * ring;
  };
};
/** `feel`: how much of its colour is gone, how far down the paint has run, how wet it shines. */
const FIGURE = figureOf([191, 93, 403, 552], `uniform vec4 feel, G[7], J[7], E[8], I[8]; uniform float ink; ${BODY.glsl}`, " p=limb(b);", `
  vec3 was=c.rgb; float l=dot(was,vec3(.3,.5,.2)), near=dot(textureLod(H,u,3.4).rgb,vec3(.3,.5,.2)), pencil=clamp((near-l)*2.2,0.,.7), grain=ns(own*.55); vec3 paper=vec3(.985,.965,.93)*(.96+.05*grain)-vec3(.60,.62,.60)*pencil*1.15-vec3(.42,.43,.42)*smoothstep(.97,.62,textureLod(H,u,1.6).a)*(.7+.5*grain)-vec3(.20,.20,.18)*smoothstep(.72,.25,near);
  float eye=max(smoothstep(1.1,.9,length((own-vec2(272.,391.))/vec2(13.5,21.5))),smoothstep(1.1,.9,length((own-vec2(344.,404.))/vec2(13.5,22.)))); paper=mix(paper,was,eye);
  /* Its colour leaves it from the feet up, into the gems of the crown; they keep theirs. */
  float band=0.; vec3 gem=vec3(0.), lit=vec3(0.); float all=0.; for(int i=0;i<7;i++){ vec2 z=own-G[i].xy; band=max(band,smoothstep(1.25,.75,length(z/vec2(17.,27.)))); float w=exp(-abs(own.x+14.*sin(own.y*.03+float(i))-G[i].x)/16.); gem+=J[i].rgb*w; all+=w; lit+=J[i].w*(J[i].rgb*J[i].rgb*.55+was*.12)*smoothstep(1.12,.86,abs(z.x)/17.+abs(z.y)/27.); } gem/=max(all,.0001); band=max(band,smoothstep(8.,-8.,own.y-(294.+(own.x-250.)*.33))*smoothstep(.16,.02,was.r-was.b));
  float rough=(ns(own*.04)-.5)*70.+(ns(own*.16)-.5)*16., up=(own.y+rough)*.5+length(own-vec2(330.,300.))*.5, gone=feel.x>0.?smoothstep(-14.,14.,up-mix(640.,90.,feel.x))*(1.-band):0.;
  /* And comes back running down through the fur, every gem its own stream. */
  float run=mix(250.,720.,feel.y)+46.*sin(own.x*.13+2.*sin(own.x*.047))*smoothstep(0.,.15,feel.y)+rough*.5, e=run-max(own.y,560.-own.y), in_=smoothstep(-5.,5.,e)*step(.001,feel.y); float fresh=exp(-max(e,0.)/80.)*(1.-smoothstep(.75,1.,feel.y))*(1.-eye);
  vec3 wet=mix(was,gem*(.62+.55*l),.8*fresh); c.rgb=mix(was,mix(paper,wet,in_),gone); c.rgb=mix(c.rgb,wet,step(.001,feel.y)*in_*(1.-gone)*(1.-band)); c.rgb+=lit+was*(band*feel.w*.35+feel.z*.10);
  /* The paint of the eight soaks into its fur, each colour where it came in: only the light fur takes it, and the face stays as it is. */
  { vec3 sum=vec3(0.); float all=.0001, top=0.; for(int i=0;i<8;i++) if(E[i].z>0.){ float d=length(own-E[i].xy)+(ns(own*.03+float(i)*5.)-.5)*60.+(ns(own*.11)-.5)*16., w=smoothstep(E[i].w,E[i].w*.55,d)*E[i].z, near_=w*exp(-d/22.); sum+=I[i].rgb*near_; all+=near_; top=max(top,w); } sum/=all;
    float takes=(.25+.75*smoothstep(.45,.85,l))*smoothstep(.95,1.25,length((own-vec2(308.,392.))/vec2(74.,74.)))*(1.-band)*top; c.rgb=mix(c.rgb,c.rgb*mix(vec3(1.),sum*1.25,.72)+sum*.10,takes); }${WRITTEN}`);
const STONE = stonesOf(14, [4, 4], [112, 128]), PETALS = stonesOf(56, [4, 2], [60, 60], 8), BITS = fly(".45,.34,.34", "star");
/** The stone of the card that belongs to each of them (its place on the sheet), and how large it is there: it is this stone that falls, and melts into paint. */
const MELT = [[9, .50], [4, .62], [12, .42], [13, .42], [0, .76], [3, .76], [10, .36], [5, .60]];

/** How far the paint of each has come to Eevee, and where it goes in. */
const runs = (i: number, t: number) => Math.min(1, Math.max(0, (t - SWING - .06 - .035 * i) / .95));
const enters = (i: number, high: boolean) => { const [x, y] = KIN[i].at[high ? 1 : 0], dx = x - 360, dy = y - 455, d = Math.hypot(dx, dy); return [360 + dx / d * (dx > 0 && !high ? 190 : 95), 455 + dy / d * (high ? 120 : 70)]; };
/** Where a drop is on its way. */
/** It swings out round the head, never across the face. */
function flight(i: number, t: number, high: boolean): number[] { const k = KIN[i], [x, y] = k.at[high ? 1 : 0], p = (t - OFF(i)) / FALL, e = p * (.55 + .45 * p), n = 1 - e, [a, b] = GEMS[high ? (toLeft(i) ? 0 : 6) : k.gem], [u, v] = high ? [toLeft(i) ? 120 : 560, 380] : [mix(a, x, .5), Math.min(b, y) - 80]; return [n * n * a + 2 * n * e * u + e * e * x, n * n * b + 2 * n * e * v + e * e * y, p]; }
/** The small sparkles of the card: rose, yellow, lilac, mint, blue. */
const SOFT = [[.99, .76, .76], [.99, .93, .62], [.80, .70, .93], [.72, .90, .80], [.66, .86, .95]];
/** The stones on their way down. */
function falling(t: number, high: boolean) {
  const at = Array.from({ length: 14 }, () => [0, 0, 0, 0]);
  KIN.forEach((_, i) => { const [x, y, p] = flight(i, Math.min(t, OFF(i) + FALL), high), melt = ease(t, OFF(i) + FALL - .04, OFF(i) + FALL + .7), [cell, size] = MELT[i]; if (p > 0 && melt < 1) at[cell] = [x, y, size * ease(p, 0, .35) * (1 - melt), (i % 2 ? 1 : -1) * 1.1 * (1 - p)]; });
  return { "G[0]": at.flat(), "K[0]": at.flatMap(() => [1, 1, 0, 1]) };
}
/** Petals and leaves of the card's own flowers, let go by the last swing. They turn over as they fly, and then drift down. */
function petals(t: number, front: number) {
  const age = t - POUR, G: number[] = [], K: number[] = [];
  for (let i = 0; i < 56; i++) {
    const life = 1.5 + 1.5 * rnd(i + 50), p = age / life, near = i % 3 === 0 ? 1 : 0; if (p <= 0 || p >= 1 || near !== front) { G.push(0, 0, 0, 0); K.push(1, 1, 0, near); continue; }
    const a = -2.9 + 3.6 * rnd(i + 51), d = 30 + (240 + 760 * rnd(i + 52)) * slow(age, 1.8), x = BRUSH[0] + Math.cos(a) * d + 14 * Math.sin(age * 2.4 + i), y = BRUSH[1] + Math.sin(a) * d * .8 + 34 * age * age;
    G.push(x, y, (.42 + .55 * rnd(i + 53) ** 1.3) * ease(age, 0, .16) * (1 - ease(p, .68, 1)) * (near ? ease(Math.hypot(x - 308, y - 400), 92, 124) : 1), a + Math.PI / 2 + age * (.5 + .9 * rnd(i)) * (i % 2 ? 1 : -1)); K.push(.62 + .38 * Math.cos(age * (1.6 + rnd(i + 7)) + i), 1, 0, near);
  }
  return { "G[0]": G, "K[0]": K };
}
function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const calm = 1 - ease(t, END - 3, END - 2.2), high = k.res[0] < k.res[1], face = (x: number, y: number) => ease(Math.hypot(x - 308, y - 400), 78, 104);
  // The colour goes into the crown as the card's small sparkles.
  if (!front && t > 1.4 && t < 3.6) for (let i = 0; i < 120; i++) { const born = 1.4 + 1.25 * rnd(i), p = (t - born) / (.6 + .35 * rnd(i + 1)); if (p < 0 || p > 1) continue; const x0 = 40 + 655 * rnd(i + 2), y0 = 150 + 650 * rnd(i + 3), g = GEMS[i % 7], e = p * p, c = SOFT[i % 5]; k.bit(mix(x0, g[0], e) + 40 * Math.sin(p * 3.1 + i) * (1 - p), mix(y0, g[1], e), (5 + 10 * rnd(i + 4)) * Math.sin(p * Math.PI), 0, mix(c[0], g[2], p * .6), mix(c[1], g[3], p * .6), mix(c[2], g[4], p * .6), .9, 0, 0); }
  // Behind each falling stone a few sparkles stay in the air for a moment.
  if (!front) KIN.forEach((_, i) => { for (let j = 0; j < 5; j++) { const s = OFF(i) + .1 + .13 * j, p = (t - s) / .6; if (p <= 0 || p >= 1) continue; const [x, y] = flight(i, s, high), c = SOFT[(i + j) % 5]; k.bit(x + 12 * (rnd(i * 9 + j) - .5), y + 12 * (rnd(i * 9 + j + 3) - .5), (9 + 8 * rnd(i * 5 + j)) * Math.sin(p * Math.PI), 0, c[0], c[1], c[2], .95, 0, 0); } });
  // The last swing: between the petals, sparkles.
  const age = t - POUR; if (age > 0) for (let i = 0; i < 46; i++) { if ((i % 3 === 0) !== front) continue; const p = (age - .25 * rnd(i + 9)) / (1 + 1.5 * rnd(i + 50)); if (p <= 0 || p >= 1) continue; const a = -2.9 + 3.6 * rnd(i + 151), d = 40 + (260 + 780 * rnd(i + 152)) * slow(age, 1.8), x = BRUSH[0] + Math.cos(a) * d, y = BRUSH[1] + Math.sin(a) * d * .8, c = SOFT[i % 5]; k.bit(x, y, (10 + 15 * rnd(i + 153)) * Math.sin(Math.min(1, p * 1.3) * Math.PI * .5) * (1 - ease(p, .55, 1)) * (front ? face(x, y) : 1), 0, c[0], c[1], c[2], calm * .95, 0, 0); }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits, petals: flying } = k.programs, high = res[0] < res[1], all = STONES.map((_, i) => stone(i, t)), { vel, whole, ink, sheen } = frame(t, END, k.shot), env = lives(t), wave = t > POUR ? 1150 * (1 - Math.exp(-(t - POUR) * WAVE)) : 0, over = t > POUR + 3, hop = Math.sin(Math.PI * ease(t, POUR - .08, POUR + .5));
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "S[0]": FLOWERS.flatMap(([x, y, r], i) => [x, y, r, shut(i, t)]), O: 6, "A[0]": CELL_.flatMap((i) => [...KIN[i].at[high ? 1 : 0], t < POUR + 3 ? Math.max(0, t - OFF(i) - FALL) : 0]), "I[0]": CELL_.flatMap((i) => [...KIN[i].ink, 1 / KIN[i].sheet]), tell: [over ? 0 : drained(t), ease(t, SWING + .04, POUR + .35), 0, 0], wave });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((g) => g.slice(0, 4)), "K[0]": all.flatMap((g) => g.slice(4)) }, 14);
  const loose = (front: number) => { if (t > POUR && t < POUR + 3.1) k.many(flying, { F: 7, res, cam, front, alpha, ...petals(t, front) }, 56); };
  scatter(k, t, false); if (whole <= 0) k.bits(bits); gem(0); loose(0);
  const run = ease(t, 4, 6.2), up = bounce(t), crouch = bump(t, SWING - .75, SWING - .2, SWING - .15, SWING + .05);
  k.net(figure, { H: 3, M: 1, cam, res, mid: [350, 640], face: 1, pose: [350 + 5 * looks(t), 640 - 26 * hop - 6 * up, 1, 0], squash: [1 + .025 * crouch - .02 * hop - .012 * up, 1 - .04 * crouch + .025 * hop + .02 * up], T: t, env, open: 0, ink, alpha, feel: [over ? 0 : ease(t, 1.7, 3.1), over ? 0 : run, bump(t, POUR, POUR + .3, POUR + .85, POUR + 2), bump(t, 2.3, 3.1, 3.8, 4.7)], "E[0]": KIN.flatMap((_, i) => { const m = runs(i, t); return [...enters(i, high), ease(m, .5, .8) * (1 - ease(t, POUR + .3, POUR + 1.4)), 30 + 250 * ease(m, .5, 1) + 160 * ease(t, POUR, POUR + 1)]; }), "I[0]": KIN.flatMap((d) => [...d.ink, 0]), "G[0]": GEMS.flatMap((g) => [g[0], g[1], 0, 0]), "J[0]": GEMS.flatMap((g, i) => [g[2], g[3], g[4], KIN.reduce((s, d, n) => (high ? (toLeft(n) ? 0 : 6) : d.gem) === i ? Math.max(s, bump(t, OFF(n) - .35, OFF(n), OFF(n) + .1, OFF(n) + .6)) : s, 0)]), ...BODY.pose(moves(t)) });
  gem(1); if (t > OFF(0) && t < OFF(7) + FALL + .75) k.many(stones, { F: 5, res, cam, front: 1, alpha, ...falling(t, high) }, 14); loose(1); scatter(k, t, true); if (whole <= 0) k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  wind(1.4, 2.2, { kind: "lowpass", tone: [[0, 300], [1, 1300]], loud: [[.3, .1], [.85, .2]], pan: [0, 0] }); say(133, 2.95, .5, 1);
  KIN.forEach((d, i) => { const at = OFF(i) + FALL; wind(OFF(i) - .06, .3, { kind: "lowpass", tone: [[0, 500], [.4, 1500], [1, 600]], loud: [[.3, .1]], pan: toLeft(i) ? [0, -.5] : [0, .5] }); const side = (d.at[0][0] - 367) / 400; thud(at, 300 + 34 * (i * 5 % 7), 170, .12, .17); wind(at, .45, { kind: "lowpass", tone: [[0, 1500], [1, 380]], loud: [[.1, .13]], pan: [side, side] }); });
  wind(SWING - .75, .8, { deep: true, kind: "lowpass", tone: [[0, 120], [1, 620]], loud: [[.92, .7]] }); thud(SWING, 150, 70, .3, .3); wind(SWING + .05, .95, { kind: "bandpass", tone: [[0, 420], [.5, 760], [1, 1250]], loud: [[.3, .22], [.9, .3]], q: 1.1, pan: [-.5, .3] }); thud(POUR, 110, 44, .6, .55);
  wind(POUR - .03, .9, { kind: "lowpass", tone: [[0, 3600], [.3, 1600], [1, 500]], loud: [[.06, .6], [.5, .2]], pan: [.6, -.5] }); wind(POUR, 2.5, { deep: true, kind: "lowpass", tone: [[0, 1400], [1, 200]], loud: [[.06, .95], [.45, .4], [.9, .06]] }); say(133, POUR + .1, .95, 1);
}
export const eeveeEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, family: 6, bits: 7 }, voices: [133], net: [100, 138], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS, petals: PETALS }, paint, score };
