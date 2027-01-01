// Leafeon ex, Prismatic Evolutions 144. It lives on sunlight. A sunbeam goes over the forest, and behind it the leaves turn; then the sun is gone, and it is winter and night. Only the leaf of its tail still has some light in it. The first beam of the new year finds it, its body of glass fills up and throws the light on all the trees. Then all of it goes into the tail, and with one stroke of that it is spring.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, WRITTEN } from "./eevees";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 11, DAWN = 5.3, SPRING = 7.05, TAIL = [600, 395], STRIKE = [612, 432];
/** Where each stone was printed, and its colour. */
const STONES = [[190.5, 267, .57, .57, .58], [208, 285, .55, .65, .86], [199, 236.3, .74, .54, .41], [220.2, 219.1, .86, .62, .72], [252.7, 207.7, .73, .76, .55], [296.2, 200.2, .58, .76, .81], [349.1, 198.7, .8, .64, .48], [403.4, 206.8, .67, .72, .58], [476.2, 278.6, .67, .61, .76], [482.8, 254.8, .46, .71, .83], [467, 230.1, .5, .49, .53], [442.5, 215.6, .65, .59, .73], [444.8, 294, .63, .76, .58], [238.1, 298.3, .89, .79, .42]];
/** When the spring reaches a place. */
const reach = (x: number, y: number) => SPRING + Math.hypot(x - STRIKE[0], y - STRIKE[1]) / 760;
/** It gathers itself, its tail up. */
const lifted = (t: number) => bump(t, 6.3, 6.92, 6.97, SPRING);
/** How dark it is, and when its body is full of light. */
const night = (t: number) => ease(t, 3.3, 4.55) * (1 - ease(t, SPRING - .1, SPRING + .75)), full = (t: number) => ease(t, DAWN + .35, SPRING - .3);
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = ease(t, .8, 1.6) * (1 - ease(t, END - 2.9, END - 2)), cold = ease(t, 3.4 + i * .05, 4.1 + i * .05) * (1 - ease(t, reach(x, y) - .55, reach(x, y) - .2)), age = t - reach(x, y) + .3, hop = age > 0 ? Math.sin(age * 5) * Math.exp(-age * 2) : 0;
  return [x + env * 2.5 * Math.sin(t * .9 + i * 1.4), y + env * (1 - cold * .8) * 4 * Math.sin(t * 1.3 + i * .9) + cold * 6 - hop * 10, 1 + .1 * Math.abs(hop), env * .07 * Math.sin(t * 1.1 + i) + hop * .12, 1, 1 - .78 * cold, .7 * bump(age, -.1, .1, .2, .9), i === 12 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.2, 335, 350, 190], [2.1, 350, 380, 262], [3.3, 372, 410, 300], [4.5, 500, 405, 300], [5.2, 490, 400, 292], [6.15, 392, 395, 250], [6.85, 520, 400, 302], [7.2, 520, 408, 302], [8.1, 367, 440, 302], [9.1, 367, 440, 302]]
  : [[1.2, 335, 318, 330], [2.1, 365, 332, 490], [3.3, 385, 352, 640], [4.5, 420, 366, 540], [5.2, 410, 362, 500], [6.1, 366, 334, 430], [6.85, 430, 346, 600], [7.2, 434, 350, 630], [8, 372, 350, 655], [9.1, 367, 350, 655]], .34);
const quake = (t: number) => .3 * (t > SPRING ? Math.exp(-(t - SPRING) * 3) * ease(t, SPRING, SPRING + .1) : 0);

/** The sunbeam: `sun` is where it falls, how broad, how strong, and how far down it has come. It falls from the upper right. */
const BEAM = `uniform vec4 sun; float across(vec2 p){ return p.x+.46*(p.y-400.); }
float fall(vec2 p){ vec2 O=vec2(sun.x+330.,-300.); return O.x+(p.x-O.x)*(700./max(60.,p.y-O.y))-sun.x; }
float wave(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(fract(sin(i*91.7)*437.5),fract(sin(i*91.7+91.7)*437.5),f); }
float beam(vec2 p){ float u=fall(p), v=u/sun.y; float w=exp(-v*v*1.15), rays=.66*wave(u*.034+T*.10)+.38*wave(u*.088-T*.07+7.); return w*(.16+1.2*smoothstep(.22,.84,rays))*sun.z*smoothstep(sun.w+90.,sun.w-90.,p.y)*mix(1.12,.78,clamp((p.y-170.)/480.,0.,1.)); }`;
const PANES = `/* Three-cornered panes, each corner pushed out of its place: a number and a colour for each, and the lead between them. */
vec2 knot(vec2 i){ return i+(vec2(h1(i),h1(i+17.3))-.5)*.62; }
float side(vec2 p, vec2 a, vec2 b){ vec2 d=b-a; return (d.x*(p.y-a.y)-d.y*(p.x-a.x))/length(d); }
vec4 pane(vec2 v, float e){ vec2 c=floor(v); vec4 o_=vec4(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 i=c+vec2(x,y), A=knot(i), B=knot(i+vec2(1.,0.)), C=knot(i+vec2(0.,1.)), D=knot(i+1.);
  float m=min(side(v,A,B),min(side(v,B,C),side(v,C,A))), n=min(side(v,B,D),min(side(v,D,C),side(v,C,B))); if(m>=0.) o_=vec4(h1(i+3.1),h1(i+8.7),smoothstep(e*1.6+.012,.0,m),0.); else if(n>=0.) o_=vec4(h1(i+31.1),h1(i+48.7),smoothstep(e*1.6+.012,.0,n),0.); } return o_; }`;
const LAND = landOf(CARD, 30, `uniform sampler2D W; uniform vec4 year, dark; uniform vec3 thrown; uniform float dusk; ${BEAM}
${PANES}
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
float bunch(vec2 p, vec2 at, float r){ return smoothstep(r,r*.82,length((p-at)*vec2(1.,.8))); }`, `
  float low=smoothstep(360.,700.,p.y)+smoothstep(420.,560.,p.x)*.5; vec2 q=p+env*(1.+4.*year.w)*(.4+low)*sin(vec2(p.x*.021+p.y*.034+T*1.4,p.x*.03-p.y*.02+T*1.6));
  vec3 c=land(q), base=c; float l=lum(c), green=smoothstep(.0,.1,c.g-max(c.r*.98,c.b*.96)), u=across(p)+70.*(ns(p*.018)-.5)+34.*(ns(p*.07+4.)-.5);
  /* Behind the beam it is autumn: one leaf turns before the other. */
  float turned=smoothstep(year.x+26.,year.x-26.,u), hue=ns(p*.03+9.); vec3 gold=mix(vec3(.93,.47,.16),vec3(1.02,.76,.28),smoothstep(.25,.75,hue)); c=mix(c,gold*(l*1.42+.05),turned*green*.92); c=mix(c,vec3(l)*vec3(1.16,.96,.72),turned*(1.-green)*.55);
  /* Then the leaves are gone, and there is snow on the bare wood (winter.webp). */
  float white=smoothstep(year.y+34.,year.y-34.,u), up=.5; vec3 bare=texture(W,inLand(p)).rgb; c=mix(c,bare,white);
  /* Night, and the lights in it: the leaf of its tail, then the beam, then what its body throws. */
  vec3 day=c; c=mix(c,c*vec3(.10,.15,.33)+white*smoothstep(.62,.95,lum(c))*vec3(.05,.07,.11)+vec3(.006,.012,.035),dark.x);
  float t_=length((p-dark.zw)*vec2(1.,1.15)); c+=day*vec3(.28,.95,.46)*exp(-t_*t_/17000.)*dark.y*(1.+.3*up);
  c*=mix(vec3(1.),vec3(.74,.72,.74),min(1.,dusk)); float b=beam(p);
  c=mix(c,day*vec3(1.,.9,.64),clamp(b*dark.x*.8,0.,1.)); c*=1.+b*vec3(.42,.33,.12); vec3 air=vec3(.40,.30,.11)*b*(.75+.25*ns(p*.02+T*.15)); c=1.-(1.-min(c,vec3(1.)))*(1.-air);
  if(thrown.x>1.){ vec2 v=p-vec2(385.,425.); float r=length(v), a=thrown.y, reach_=smoothstep(thrown.x+40.,thrown.x-80.,r)*smoothstep(760.,240.,r)*thrown.z; v=vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));
    /* Panes, small near its body and larger the farther they fall, in the colours of its glass. */
    vec4 f=pane(v*(7.2/(120.+r)),cam.z/res.x*7.2/(120.+r)); float on=smoothstep(.34,.52,f.x), k=reach_*(.24+.7*on)*(1.-.45*f.z); vec3 glass=f.y<.34?vec3(.62,.93,.42):f.y<.62?vec3(1.,.87,.40):f.y<.8?vec3(1.,.66,.36):f.y<.92?vec3(.42,.88,.78):vec3(1.,.72,.78); c=mix(c,max(c,glass*(day*.86+.08)),k); }
  /* And where the light has been it is spring, with a torn edge. */
  vec2 v_=p-vec2(612.,432.); float r_=length(v_), d=r_, again=0.; if(year.z>1.){ vec4 f=pane(v_*(7.2/(120.+r_)),.02); d+=120.*(f.x-.5); } again=smoothstep(year.z+5.,year.z-5.,d)*step(1.,year.z); c=mix(c,base*(1.+.12*year.w)+base*b*.25,again);
  float edge=smoothstep(44.,0.,abs(d-year.z+18.))*step(1.,year.z)*(1.-smoothstep(420.,800.,year.z)); c=mix(c,vec3(.93,.98,.55)*(.6+.55*l),edge*.7);
  /* The grapes light up like lamps, one bunch after the other. */
  float ripe=smoothstep(.12,.3,min(base.r,base.g)-base.b)*smoothstep(.45,.65,base.r), lit=0.;
  lit+=bunch(p,vec2(534.,330.),38.)*smoothstep(.0,.12,year.w-.15); lit+=bunch(p,vec2(622.,238.),44.)*smoothstep(.0,.12,year.w-.45); lit+=bunch(p,vec2(101.,526.),44.)*smoothstep(.0,.12,year.w-.55); lit+=bunch(p,vec2(218.,753.),56.)*smoothstep(.0,.12,year.w-.6); lit+=bunch(p,vec2(296.,714.),50.)*smoothstep(.0,.12,year.w-.5); lit+=bunch(p,vec2(101.,792.),46.)*smoothstep(.0,.12,year.w-.7);
  c=mix(c,base*vec3(1.2,1.08,.7)+vec3(.24,.17,.0),min(1.,lit)*again*ripe*.95); { float h=0.; h+=exp(-dot(p-vec2(534.,330.),p-vec2(534.,330.))/4200.)*smoothstep(.0,.12,year.w-.15)+exp(-dot(p-vec2(622.,238.),p-vec2(622.,238.))/4800.)*smoothstep(.0,.12,year.w-.45)+exp(-dot(p-vec2(101.,526.),p-vec2(101.,526.))/4800.)*smoothstep(.0,.12,year.w-.55)+exp(-dot(p-vec2(255.,735.),p-vec2(255.,735.))/9000.)*smoothstep(.0,.12,year.w-.55); c+=h*again*(c*.45+vec3(.10,.07,.0)); }
  return c;`, "vec3(.45,.6,.42)");
const STONE = stonesOf(14, [4, 4], [64, 84]);
const BODY = limbs([
  { way: [[478, 602, 40], [456, 525, 46], [430, 462, 56], [372, 455, 56], [322, 432, 46]] },
  { way: [[320, 402, 26], [325, 352, 56], [330, 285, 62]], on: [0, 4], front: 2.2 },
  { way: [[284, 296, 18], [268, 250, 24], [266, 206, 20]], on: [1, 2], front: 1.6 }, { way: [[392, 306, 18], [424, 282, 24], [464, 256, 18]], on: [1, 2], front: 1.6 },
  { way: [[446, 436, 12], [495, 433, 14], [532, 428, 24], [575, 405, 46], [635, 372, 44], [704, 366, 26]], on: [0, 2], front: 1.3 },
  { way: [[310, 470, 22], [275, 499, 18], [234, 506, 18]], on: [0, 4], front: 1.3 }, { way: [[322, 494, 16], [312, 528, 16], [294, 552, 16]], on: [0, 4] },
  { way: [[384, 492, 20], [398, 532, 16], [350, 566, 18]], on: [0, 3] },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .8, 1.6) * (1 - ease(t, END - 2.9, END - 2)), sway = (d: number, v = 1.2) => Math.sin(t * v - d), look = bump(t, 1.4, 2.3, 2.9, 3.9), cold = bump(t, 3.7, 4.8, DAWN + .25, 6.3), drink = bump(t, DAWN + .35, 6.5, 6.75, 7.5), lift = bump(t, 6.3, 6.92, 6.97, SPRING + .01), slap = bump(t, SPRING - .07, SPRING + .09, SPRING + .55, 8.6), ring = t > SPRING ? Math.sin((t - SPRING) * 8) * Math.exp(-(t - SPRING) * 2.2) * ease(t, SPRING, SPRING + .15) : 0;
  return (l, j, s) => {
    if (l === 0) return env * .006 * sway(s) + .014 * cold - .008 * drink - .02 * lift + .02 * slap;
    // It looks after the light, hangs its head in the dark, and holds its face into the first beam.
    if (l === 1) return j ? .03 * env * sway(1.4) * .3 : env * .02 * sway(1.6) + .1 * look - .24 * cold + .12 * drink + .08 * lift - .13 * slap + .03 * ring;
    if (l === 2) return env * .025 * sway(2 + s, 1.6) - .2 * cold + .1 * drink + .1 * lift + .1 * ring;
    if (l === 3) return env * .025 * sway(2.6 + s, 1.5) + .24 * cold - .1 * drink - .1 * lift - .12 * ring;
    if (l === 4) return env * (.02 + .035 * s) * sway(s * 2.4, 1.3) + .09 * cold * (1 - s) - .2 * lift * (1 - .3 * s) + .2 * slap * (1 - .6 * s) + .1 * ring * s;
    if (l === 5) return env * .012 * sway(1, 1.1) + (j ? .2 : -.14) * drink - .16 * lift + .16 * slap;
    return env * .008 * sway(2 + l);
  };
};
const FIGURE = figureOf([225, 136, 479, 489], `uniform vec4 feel; uniform float ink, charge; ${BODY.glsl}`, " p=limb(b); p.y-=feel.w*(602.-b.y)*.035;", `
  float l=dot(c.rgb,vec3(.3,.55,.15)), leaf=smoothstep(520.,560.,own.x); vec3 was=c.rgb, cold=mix(was,vec3(l)*vec3(.82,.92,1.08),.4)*mix(vec3(1.),vec3(.2,.26,.46),feel.x);
  /* The leaf of its tail keeps its light. Its glass fills from the head down, stone by stone. */
  vec3 cells=vec3(ns(own*.045),ns(own*.045+7.),ns(own*.12+3.)); float glassy=smoothstep(385.,425.,own.y); vec4 f=pane(own*vec2(.032,.036),.02); float way=own.y+.35*abs(own.x-340.)+glassy*70.*(f.x-.5), fill=smoothstep(feel.y+mix(30.,5.,glassy),feel.y-mix(30.,5.,glassy),way);
  vec3 kept=was*(1.05+.25*feel.x+.3*charge)+charge*vec3(.05,.08,.02), glow=was*(1.04+.13*sin(T*2.2+cells.x*20.)*cells.y*smoothstep(390.,430.,own.y))*vec3(1.03,1.,.9)+smoothstep(.55,.95,l)*vec3(.05,.045,.0);
  c.rgb=mix(mix(was,cold,min(1.,feel.x*1.4)),kept,leaf); c.rgb=mix(c.rgb,glow,fill*feel.z*step(.09,l)); c.rgb+=exp(-pow((way-feel.y)/mix(26.,12.,glassy),2.))*mix(.45,1.,glassy)*step(.12,l)*feel.z*step(feel.y,900.)*vec3(.42,.36,.12);${WRITTEN}`, `${BEAM}
${PANES}`);
/** What flies: 0 a leaf, 1 snow, 2 a light, 3 a leaf full of light. The leaves are cut out of the card's own painting (vine.webp): five of its vine, 5 the leaf of its tail, 6 a head of its white flowers. `k.y` is which one, and after the point how much of it turns to us; a colour is what autumn has made of it, and without one it is as painted. */
const VINE = `float n=floor(k.y+.001), f=max(fract(k.y+.001),.14); vec2 z=vec2(q.x/f,q.y); vec4 leaf=texture(H,(vec2(mod(n,4.),floor(n/4.))+clamp(z,-.99,.99)*.5+.5)/vec2(4.,2.));
  float bright=step(2.5,k.x); if(floor(k.x+.5)==0.||bright>0.){ a=leaf.a*step(abs(z.x),.99); float l=dot(leaf.rgb,vec3(.3,.55,.15)), dry=step(.01,c.r+c.g+c.b); b=mix(leaf.rgb,mix(vec3(l)*.4,c.rgb*(min(l,.52)*1.75+.05+.12*smoothstep(.6,.95,l)),smoothstep(.12,.4,l)),dry); b+=bright*(leaf.rgb*.55+vec3(.1,.16,.04))*smoothstep(.12,.3,l); }
  else if(floor(k.x+.5)==1.){ a=smoothstep(1.,mix(.2,.75,k.y),length(q)); }
  else { vec2 v=abs(q)*vec2(1.5,1.); float r=pow(v.x,.7)+pow(v.y,.7); e=fwidth(r)*1.2; a=max(smoothstep(1.,1.-e,r),smoothstep(1.,.1,length(q)*1.3)*.35); }`;
const BITS = bitsOf(VINE);
/** Which leaf, and how much of it one sees while it turns over. */
const turns = (which: number, a: number) => which + .16 + .8 * Math.abs(Math.cos(a));
const AUTUMN = [[.9, .52, .18], [.82, .36, .16], [.96, .76, .32]];
/** The leaves of the vine that open again, where they are painted: x, y, how large, which one, and how far round. */
const BUDS = [[193, 441, 36, 1, .1], [204, 498, 40, 0, .1], [126, 470, 38, 4, -.2], [112, 378, 34, 2, .5], [94, 576, 40, 1, -.1], [168, 576, 34, 2, .2], [626, 289, 40, 4, .4], [633, 385, 40, 1, -.4], [665, 420, 36, 0, .3], [60, 370, 32, 0, .5], [668, 232, 38, 2, -.3], [585, 262, 30, 1, .4]];
/** Where white flowers open. */
const MEADOW = Array.from({ length: 30 }, (_, i) => { const a = rnd(i + 3); return i % 3 === 0 ? [40 + 200 * a, 600 + 60 * rnd(i + 9)] : [500 + 195 * a, 470 + 130 * rnd(i + 9) + 60 * (1 - a)]; });

function scatter(k: Kit, t: number, calm: number) {
  k.clear(); const dim = 1 - .72 * night(t), u = (x: number, y: number) => x + .46 * (y - 400);
  // Leaves let go where the beam has just been, and rock down.
  for (let i = 0; i < 46; i++) {
    const x0 = 40 + 660 * rnd(i + 2), y0 = 170 + 250 * rnd(i + 4), born = 1.95 + 1.15 * u(x0, y0) / 760 + .4 * rnd(i), age = t - born, life = 1.7 + .5 * rnd(i + 1); if (age < 0 || age > life) continue;
    const c = AUTUMN[i % 3], x = x0 + 46 * Math.sin(age * 1.9 + i) - 14 * age, y = y0 + 78 * age + 12 * Math.cos(age * 3.8 + 2 * i); if (Math.hypot((x - 330) / 78, (y - 300) / 78) < 1) continue;
    k.bit(x, y, (12 + 9 * rnd(i + 5)) * ease(age, 0, .4), .7 * Math.sin(age * 1.9 + i) + i, c[0] * dim, c[1] * dim, c[2] * dim, (1 - ease(age, life - .5, life)) * (1 - ease(t, 4.2, 4.8)), 0, turns(i % 5, age * 1.6 + i));
  }
  // Snow, large and slow; what comes into a light shines.
  for (let i = 0; i < 120; i++) {
    const born = 3.3 + 1.3 * rnd(i + 11), v = 20 + 34 * rnd(i + 12), age = t - born; if (age < 0 || t > SPRING + .9) continue;
    const x = 20 + ((700 * rnd(i + 13) + 12 * age + 10 * Math.sin(age * 1.1 + i)) % 700), y = 150 + ((560 * rnd(i + 14) + v * age) % 560), gone = ease(t, reach(x, y) - .25, reach(x, y) + .05), near = Math.exp(-(((x - TAIL[0]) / 120) ** 2) - ((y - TAIL[1]) / 105) ** 2), l = Math.min(1, .5 + .5 * near + (1 - night(t)) * .4 + full(t));
    k.bit(x, y - 14 * gone, 2.2 + 4 * rnd(i + 15) ** 2, 0, l * .95, l * (.97 + .03 * near), l, ease(age, 0, .6) * (1 - gone) * .9 * (1 - full(t) * Math.exp(-(((x - 390) / 190) ** 2) - ((y - 420) / 170) ** 2)), 1, rnd(i + 16));
  }
  // Dust in the first beam.
  for (let i = 0; i < 34; i++) { const age = t - DAWN - .3 - 1.4 * rnd(i + 70), life = 1.3; if (age < 0 || age > life) continue; const y = 210 + 330 * rnd(i + 71) + 16 * age, x = 372 + 80 * (rnd(i + 72) * 2 - 1) - .47 * (y - 400); k.bit(x, y, 4 + 7 * rnd(i + 73), 0, 1, .95, .6, Math.sin(age / life * Math.PI) * .9, 2, 0); }
  const gone = t - SPRING;
  if (gone > 0) {
    // The stroke itself: the leaf of its tail, blade after blade, along the way the tail has gone, and the vine's leaves torn along with it.
    if (gone < .95) for (let j = 13; j >= 0; j--) { const s = gone - j * .014; if (s <= 0) continue; const a = -.62 + 1.75 * ease(s, 0, .28) + .3 * s - j * .1 * ease(s, 0, .28), far = 176 + 300 * slow(s, 2.4) + (j % 2) * 16, out = 1 - ease(gone, .4 + .02 * (13 - j), .62 + .022 * (13 - j)); k.bit(452 + Math.cos(a) * far, 415 + Math.sin(a) * far, (122 - 5.5 * j) * ease(s, 0, .08) * (.6 + .4 * out), a + 1.62, 0, 0, 0, out, 3, 5.96); }
    if (gone < 1.1) for (let i = 0; i < 70; i++) { const s = gone - .3 * rnd(i + 90); if (s <= 0) continue; const a = -.8 + 2.1 * ease(s, 0, .34) * (.55 + .45 * rnd(i + 91)) + .5 * s, far = (100 + 90 * rnd(i + 92)) + 380 * slow(s, 2.2); k.bit(452 + Math.cos(a) * far, 415 + Math.sin(a) * far, (11 + 15 * rnd(i + 93)) * ease(s, 0, .1), a + s * 6 + i, 0, 0, 0, 1 - ease(s, .55, .8), 0, turns(i % 5, s * 7 + i)); }
    BUDS.forEach(([x, y, size, which, r], i) => { const age = t - reach(x, y) - .05; if (age <= 0) return; const s = 1 - Math.exp(-age * 5) * Math.cos(age * 6), out = 1 - ease(age, .75, 1.35); if (out > 0) k.bit(x, y + 5 * (1 - s), size * s, r + .9 * Math.exp(-age * 4) * (i % 2 ? 1 : -1), 0, 0, 0, out, 0, which + .16 + .82 * Math.min(1, age * 2.4)); });
    MEADOW.forEach(([x, y], i) => { const age = t - reach(x, y) - .1 - .3 * rnd(i + 50); if (age <= 0) return; const s = 1 - Math.exp(-age * 5) * Math.cos(age * 6), out = 1 - ease(t, 8.6, 9.3); k.bit(x, y, (12 + 11 * rnd(i + 30)) * s, i, 0, 0, 0, out, 0, 6.96); });
    // Green leaves go up with the warm air, round it.
    for (let i = 0; i < 64; i++) { const age = gone - .5 * rnd(i + 20), life = 1.5 + .7 * rnd(i + 21); if (age < 0 || age > life) continue; const a = 6.283 * rnd(i + 22) + .9 * slow(age, 1) * 1.4, d = 95 + (170 + 330 * rnd(i + 23)) * slow(age, 1.3) * 1.3, x = 470 + Math.cos(a) * d, y = 440 + Math.sin(a) * d * .55 - 95 * age; if (Math.hypot((x - 325) / 85, (y - 300) / 85) < 1) continue; k.bit(x, y, (8 + 10 * rnd(i + 24)) * ease(age, 0, .25), a + age * 2 + i, 0, 0, 0, (1 - ease(age / life, .7, 1)) * calm, 0, turns(i % 5, age * 2.2 + i)); }
    for (let i = 0; i < 44; i++) { const born = .15 + 1.5 * rnd(i + 40), age = gone - born; if (age < 0 || age > .9) continue; k.bit(60 + 620 * rnd(i + 41), 200 + 380 * rnd(i + 42) - 16 * age, (6 + 9 * rnd(i + 43)) * Math.sin(age / .9 * Math.PI), 0, 1, .98, .72, 1, 2, 0); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, { vel, whole, ink, sheen } = frame(t, END, k.shot), env = ease(t, .8, 1.6) * (1 - ease(t, END - 2.9, END - 2)), all = STONES.map((_, i) => stone(i, t)), gone = Math.max(0, t - SPRING), calm = 1 - ease(t, END - 2.8, END - 2.1);
  // The beam of the old year goes from left to right and out; that of the new one comes down on it, and grows.
  const first = t < 4.6, sun = first ? [mix(-40, 900, ease(t, 1.4, 4.1)), 150, 1.05 * ease(t, 1.45, 2) * (1 - ease(t, 3.4, 4.2)), 1000] : [372, 78 + 50 * full(t) + 130 * ease(t, SPRING, SPRING + 1.1), 1.15 * ease(t, DAWN, DAWN + .3) * (1 - ease(t, SPRING + .5, SPRING + 1.7)), 120 + 560 * ease(t, DAWN, DAWN + .7)];
  const feel = [night(t), t < DAWN + .3 ? 100 : t < SPRING + 1.6 ? 190 + 560 * ease(t, DAWN + .35, SPRING - .35) : 1000, ease(t, DAWN + .35, DAWN + .6) * (1 - ease(t, SPRING + .3, SPRING + 1.5)), bump(t, DAWN + .6, 6.3, 6.5, 6.9) - .7 * lifted(t) + .8 * bump(t, SPRING - .08, SPRING + .12, SPRING + .4, 8.4) - .5 * bump(t, 3.8, 4.8, DAWN + .2, 6.2)], lamp = .55 + .75 * bump(t, 6.25, 6.9, SPRING, 7.5) + .12 * Math.sin(t * 1.7);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, W: 6, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sun, dusk: bump(t, 1.5, 2.2, 3.2, 3.9), dark: [night(t), night(t) * lamp * ease(t, 3.8, 4.8) * (1 - .4 * full(t) * (1 - lifted(t))), TAIL[0] - 26 * lifted(t), TAIL[1] - 6 - 84 * lifted(t)], thrown: [t > DAWN + .8 ? 90 + 700 * ease(t, DAWN + .8, SPRING + .1) : 0, .5 * (t - DAWN), 1 - ease(t, SPRING + .15, SPRING + 1)], year: [t < 1.7 ? -900 : mix(-140, 950, ease(t, 1.62, 4.3)), t < 3 ? -900 : mix(-120, 980, ease(t, 3.05, 4.7)), gone > 0 ? 1100 * (1 - Math.exp(-gone * 1.05)) : 0, ease(gone, .1, 1.3) * (1 - ease(t, 8.4, 9.2))] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 14);
  gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [478, 602], face: 1, pose: [478, 602, 1, 0], squash: [1, 1], T: t, env, open: 0, ink, alpha, sun, feel, charge: bump(t, 6.25, 6.9, SPRING + .1, 7.9), ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t, calm); if (whole <= 0) { k.set(bits, { H: 7 }); k.bits(bits); }
}
function score({ wind, thud, say }: Sounds) {
  // Air in the leaves, then nearly nothing, then everything breathes in.
  wind(.2, 10, { kind: "lowpass", tone: [[0, 700], [.3, 480], [.45, 240], [.62, 420], [.7, 1300], [1, 500]], loud: [[.1, .1], [.3, .15], [.45, .05], [.6, .08], [.7, .32], [.95, .03]] });
  for (let i = 0; i < 10; i++) wind(2.1 + i * .19, .4, { kind: "highpass", tone: [[0, 2300], [1, 3400]], loud: [[.25, .04], [.6, .015]], pan: [-.6 + i * .12, -.5 + i * .12] });
  wind(3.2, 2.2, { tone: [[0, 460], [.5, 620], [1, 400]], loud: [[.4, .12]], q: 5, pan: [-.4, .4] });
  wind(DAWN, 1.8, { kind: "highpass", tone: [[0, 1600], [1, 3600]], loud: [[.7, .1], [.95, .16]] }); wind(SPRING - .05, 2.6, { kind: "highpass", tone: [[0, 1700], [.4, 2900], [1, 2100]], loud: [[.12, .26], [.5, .12]], pan: [-.3, .3] });
  wind(6.3, .75, { tone: [[0, 300], [1, 1400]], loud: [[.9, .34]], pan: [.5, .7] }); wind(SPRING - .09, .5, { kind: "highpass", tone: [[0, 900], [.3, 5000], [1, 1800]], loud: [[.18, .6], [.5, .14]], pan: [.7, -.5] }); thud(SPRING, 120, 52, .7, .6); say(470, SPRING + .12, .9, 1);
}
export const leafeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, vine: 7, winter: 6 }, voices: [470], net: [110, 112], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
