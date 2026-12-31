// Ethan's Ho-Oh ex, Destined Rivals 230. It beats its wings and is gone over the clouds, and one feather comes down to Ethan. Then the rainbow, and it comes back through the clouds with the whole sky alight.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, TOP = -250, END = 10.3, HOME = [366, 330], RISE = 1.62, CATCH = 3.72, BURST = 4.05, BACK = 5.55, FIRE = 6.55;
const bird = path(soften([[0, ...HOME, 1, 0], [1.3, ...HOME, 1, 0], [RISE, HOME[0] + 4, HOME[1] + 26, .99, 2], [1.95, 360, 130, 1.1, -5], [2.35, 330, -300, 1.3, -12], [2.7, 300, -720, 1.4, -14], [BURST - .1, 760, -30, .12, -14], [4.3, 640, -48, .13, -10], [4.6, 470, -92, .15, -4], [4.9, 285, -84, .18, 6], [5.15, 150, -20, .23, 24], [5.35, 104, 62, .3, 34], [BACK, 130, 150, .4, 24], [5.85, 240, 250, .66, 8], [6.15, 345, 312, .94, 0], [6.35, HOME[0] + 6, HOME[1] + 16, 1.04, -1], [FIRE, HOME[0], HOME[1] - 4, 1.01, 0], [6.85, ...HOME, 1, 0], [END, ...HOME, 1, 0]], .12));
const feather = path(soften([[2.1, 470, -190, 0], [2.5, 520, -40, 1], [2.85, 440, 90, 0], [3.15, 520, 230, 1], [3.42, 470, 340, .2], [CATCH, 512, 424, .6], [4.2, 508, 418, .5], [4.6, 540, 250, 1], [5, 610, 60, 0]], .14));

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 250, 250, 335], [1.5, 240, 235, 325], [1.95, 330, 190, 345], [2.35, 440, 60, 345], [2.9, 480, 250, 335], [3.4, 510, 430, 315], [3.75, 512, 420, 315], [4.4, 480, 130, 340], [4.9, 330, -10, 345], [5.3, 215, 60, 345], [5.7, 215, 220, 345], [6.2, 235, 300, 345], [FIRE, 232, 300, 345], [7.3, 245, 325, 345], [7.7, 350, 380, 345]]
  : [[1.15, 270, 255, 460], [1.5, 262, 240, 440], [1.95, 350, 150, 600], [2.35, 400, 0, 600], [2.9, 430, 330, 520], [3.4, 462, 500, 470], [3.75, 466, 495, 480], [4.4, 410, 110, 600], [4.9, 372, -25, 640], [5.3, 358, 50, 650], [5.7, 350, 200, 650], [6.2, 360, 300, 650], [FIRE, 365, 310, 640], [7.2, 366, 372, 655], [7.8, 366, 385, 655]], .3);
const quake = (t: number) => .2 * bump(t, 1.75, 1.95, 2.1, 2.5) + .55 * (t > FIRE ? Math.exp(-(t - FIRE) * 2.4) : 0);
/** How far round the bow has been drawn: it comes out of the bird. */
const BOW = [390, 330, 440];

const LAND = landOf(CARD, TOP, `uniform vec4 ring; uniform vec3 sun, bow; uniform float dusk, fire, part_;`, `
  vec3 m=mask(p); float him_=m.b; vec2 q=p; vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/38.,2.))*ring.w; q-=k/max(r,1.)*w*36.*(1.-him_);
  /* The clouds roll, slowly; the wind of its wings hurries them. */
  float sky=1.-smoothstep(.02,.3,him_); vec2 z=p*.006; vec2 roll=vec2(fb(z+vec2(T*.11,0.)),fb(z+vec2(7.,T*.13)))-.5; q+=env*sky*roll*62.*smoothstep(880.,700.,p.y);
  if(mask(q).b>.03&&him_<.5) q=mix(p,q,.15); vec3 c=land(q); float lum=dot(c,vec3(.33,.5,.17)); vec2 u=p-sun.xy; float far=length(u);
  /* Evening, until it comes back. */
  vec3 eve=vec3(lum)*vec3(.44,.42,.72)*1.02+c*vec3(.18,.13,.22); c=mix(c,eve,dusk*(1.-.35*him_));
  /* Light between the clouds. */
  float rays=smoothstep(.42,.8,ns(u/max(far,1.)*3.4+vec2(T*.13,T*.1)+20.)*.6+ns(u/max(far,1.)*8.+vec2(3.,T*.2)+40.)*.4); c+=sun.z*sky*(vec3(1.,.72,.34)*rays*(.06+lum*.42)*exp(-far/520.)+vec3(1.,.8,.45)*exp(-far*far/14000.)*.5);
  /* The bow. */
  float b=length((p-bow.xy)*vec2(1.,1.))-440., a=atan(p.y-bow.y,p.x-bow.x), n=b/64.+.5, on=step(0.,n)*step(n,1.)*smoothstep(0.,.12,n)*smoothstep(1.,.88,n); float turn_=(a+3.1416)/3.1416; on*=smoothstep(bow.z-.02,bow.z+.03,turn_)*step(turn_,1.02)*sky; vec3 rb=clamp(abs(mod(n*.8*6.+vec3(1.2,5.2,3.2),6.)-3.)-1.,0.,1.); rb=mix(vec3(1.),rb,.72); float streak=.8+.4*(ns(vec2(b*.22,a*9.))-.5);
  c=mix(c,1.-(1.-c)*(1.-rb*.8*streak),on*.72*part_);
  /* Fire goes over the clouds and they take it. */
  float fl=fb(vec2(p.x*.012,p.y*.012+T*.9)), hot=fire*sky*smoothstep(.42,.72,fl+lum*.35-.12); c=mix(c,c*vec3(1.25,.86,.6)+vec3(.24,.08,.0),fire*sky*.6); c+=hot*vec3(.5,.24,.04)*(.3+lum*.5);
  float tongues=smoothstep(.4,.75,fb(k/max(r,1.)*(3.+r*.004)+vec2(T*1.1,-T*1.6)+30.)); c+=w*sky*mix(vec3(1.,.36,.06),vec3(1.,.86,.4),tongues)*(.35+.75*tongues)+w*him_*vec3(.5,.26,.08);
  c+=him_*env*sun.z*vec3(.16,.1,.03)*(1.-dusk)*lum;
  return c;`, "vec3(.18,.1,.09)");
const BIRD = figureOf([-200, -170, 1010, 930], "uniform float beat, dark, blaze, over;", `
    vec2 sh=vec2(455.,250.), sl=vec2(330.,310.);
    /* The far wing, up; the near one, out to the left; the tail and the feet follow. */
    float w1=smoothstep(0.,1.,clamp(dot(b-sh,normalize(vec2(.62,-.78)))/360.,0.,1.))*smoothstep(345.,300.,b.y), w2=smoothstep(335.,-60.,b.x)*smoothstep(290.,335.,b.y+(330.-b.x)*.12);
    p=turn(p,sh,(beat*.72+sin(T*1.9)*.05*env)*w1); vec2 ax=normalize(vec2(.62,-.78)); float al=dot(p-sh,ax); p-=ax*al*w1*.22*abs(beat);
    p=turn(p,sl,(-beat*.7-sin(T*1.9)*.05*env)*w2);
    float tail=smoothstep(470.,660.,b.x)*smoothstep(330.,430.,b.y); p=turn(p,vec2(490.,380.),(sin(T*2.1-b.x*.008)*.07*env-beat*.16)*tail);
    float feet=smoothstep(420.,500.,b.y)*smoothstep(560.,520.,b.x)*smoothstep(400.,440.,b.x); p=turn(p,vec2(490.,420.),(sin(T*2.4)*.05*env+beat*.14)*feet);
    float head=smoothstep(330.,210.,b.x)*smoothstep(330.,270.,b.y); p=turn(p,vec2(330.,270.),(sin(T*1.6)*.03*env+beat*.09)*head); p.y+=beat*-10.;`, `
  float hot=smoothstep(.35,.7,c.r-c.b); c.rgb+=hot*blaze*vec3(.34,.17,.03)*(.5+.9*ns(own*.03+vec2(0.,T*3.))); c.rgb=mix(c.rgb,mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.5)*vec3(.62,.55,.86),dark); c.rgb=mix(c.rgb,vec3(1.,.8,.46),over*.55); c.a*=1.-texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).b*step(30.,w.y);`, "");
/** Ethan, on a layer of his own: back, head, the hair under the cap, the fist, the arm that hangs. */
const BOY = limbs([
  { way: [[650, 900, 95], [635, 790, 85], [620, 690, 75], [596, 606, 46]] },
  { way: [[588, 588, 26], [574, 540, 58], [572, 484, 62], [590, 448, 30]], on: [0, 3], front: 3 },
  { way: [[556, 470, 16], [524, 474, 18], [482, 486, 12]], on: [1, 2], front: 3 },
  { way: [[694, 640, 26], [678, 676, 26], [640, 690, 24]], on: [0, 2], front: 1.6 },
  { way: [[548, 780, 22], [530, 830, 24], [500, 872, 18]], on: [0, 1], front: 1.6 },
]);
const ETHAN = figureOf([330, 400, 420.5, 500.9], `${BOY.glsl} uniform float dusk, sun, fire;`, "p=limb(b);", `
  float lum=dot(c.rgb,vec3(.33,.5,.17)); vec3 eve=vec3(lum)*vec3(.44,.42,.72)*1.02+c.rgb*vec3(.18,.13,.22); c.rgb=mix(c.rgb,eve,dusk*.62); c.rgb+=env*sun*vec3(.16,.1,.03)*(1.-dusk)*lum+fire*vec3(.3,.15,.04)*(.35+lum)*smoothstep(700.,470.,own.y);`);
/** He looks after the bird, wherever it is; its wind goes through his hair; when it comes back he is up on his toes, and his fist goes up. */
const watches = (t: number): Bend => {
  const env = lives(t, END), gust = bump(t, RISE - .05, RISE + .25, 2.1, 3) + .8 * bump(t, FIRE - .15, FIRE + .1, 7, 8), up = .2 * bump(t, RISE + .05, 2.1, 2.5, 3), falls = -.1 * bump(t, 2.9, 3.6, BURST, 4.5), round = .15 * bump(t, 4.2, 4.6, 5, 5.7) - .05 * bump(t, 5.1, 5.5, 5.8, 6.3), joy = bump(t, FIRE, FIRE + .3, 7.3, 8);
  const cheer = joy * Math.sin((t - FIRE) * 9) * Math.exp(-Math.max(0, t - FIRE) * .8);
  return (l, j) => {
    if (l === 0) return [.012 * Math.sin(t * 1.5) * env + .03 * gust, .018 * Math.sin(t * 1.5 - .4) * env + .035 * gust + .02 * cheer, .02 * Math.sin(t * 1.5 - .8) * env + .02 * gust][j] ?? 0;
    if (l === 1) return j === 0 ? .5 * (up + falls + round) + .02 * Math.sin(t * 1.3) * env : j === 1 ? .5 * (up + falls + round) + .04 * cheer : 0;
    if (l === 2) return env * (.05 + .05 * j) * Math.sin(t * 3.1 - j) + gust * (.16 + .12 * Math.sin(t * 17 - j * 1.4)) * (j ? 1 : .6);
    if (l === 3) return .02 * Math.sin(t * 1.5) * env + (j ? .1 : .26) * joy + .12 * cheer;
    return env * .04 * Math.sin(t * 1.7 - j) - .1 * gust * (j ? 1 : .5);
  };
};
/* One long feather, drawn as they are on its wings: red, white, green at its end. */
const PLUME: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 pose; uniform float flat_; out vec2 q; void main(){ q=a; float c=cos(pose.w), s=sin(pose.w); vec2 p=vec2(a.x*.24*flat_,a.y)*pose.z; p.x+=a.y*a.y*pose.z*.14; p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+pose.xy; vec2 v=(p-cam.xy)/cam.z*2.; gl_Position=vec4(v.x,-v.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float how, warm;
void main(){ float y=q.y, x=q.x, wide=.92*pow(max(0.,1.-pow(abs(y*1.02+.06),2.6)),.62)*smoothstep(1.,.35,y); float e=max(fwidth(x),.02); float a=smoothstep(wide+e,wide-e,abs(x))*step(-.97,y)*step(y,.78); float quill=smoothstep(.075+e,.075,abs(x))*step(y,.99)*step(-.8,y); float cut=smoothstep(.0,.05,abs(fract((y+abs(x)*.34)*3.2)-.5)-.03*step(.5,abs(x)))*1.; float v=y+abs(x)*.22; vec3 c=mix(vec3(.45,.72,.2),vec3(1.,.97,.9),smoothstep(-.62,-.56,v)); c=mix(c,vec3(.86,.2,.1),smoothstep(-.2,-.13,v)); c*=.86+.2*step(0.,x)+.1*sin(v*46.); c=mix(c,vec3(1.,.82,.42),quill*.85); c+=warm*vec3(.24,.15,.05); a=max(a*mix(1.,cut,step(.62,abs(x)/max(wide,.01))),quill); o=vec4(c*a,a)*how; }`];
/* 0 a small feather, 1 a spark, 2 cloud, 3 a flame. */
const BITS = bitsOf(`
  if(k.x<.5){ vec2 z=vec2(q.x+q.y*q.y*.2-.08,q.y); float wide=.3*pow(max(0.,1.-pow(abs(z.y+.12)*1.06,2.4)),.6), x=abs(z.x), v=z.y+x*.9; e=max(fwidth(z.x),.02); float slit=smoothstep(.06,.0,abs(fract(v*2.6+k.y)-.5))*smoothstep(.45,.8,x/max(wide,.01)); a=smoothstep(wide+e,wide-e,x)*step(-.98,z.y)*step(z.y,.82)*(1.-slit); b=mix(b,vec3(1.,.95,.84),smoothstep(-.38,-.5,v)*.85); b=mix(b,vec3(.6,.78,.28),smoothstep(-.62,-.74,v)); b*=.84+.2*step(0.,z.x)+.07*sin(v*40.); float quill=smoothstep(.035+e,.03,x)*step(-.7,z.y); b=mix(b,vec3(1.,.8,.45),quill); a=max(a,quill*step(z.y,.97)); }
  else if(k.x<1.5){ float r=length(q); a=smoothstep(1.,.5,r); }
  else if(k.x<2.5){ float r=length(q)+(ns(q*2.1+k.y*50.)-.5)*.6; a=smoothstep(.95,.45,r); b=mix(c.rgb*vec3(.8,.72,.84),c.rgb,smoothstep(.3,-.5,q.y+(ns(q*3.+k.y*9.)-.5)*.7)); }
  else { vec2 z=q; z.x+=sin(q.y*3.+k.y*20.)*.16*(1.-q.y)*.6; float r=abs(z.x)*2.1/max(.05,(q.y+1.)*.62)+max(0.,q.y-.2)*max(0.,q.y-.2)*2.2; e=fwidth(r); a=smoothstep(1.,1.-e*1.6,r)*step(-.98,q.y); b=mix(vec3(1.,.9,.5),b,smoothstep(.25,.6,r)); }`, "", true);
const WARM: [number, number, number][] = [[1, .82, .36], [1, .52, .16], [1, .94, .7]], PLUMES: [number, number, number][] = [[.88, .22, .1], [.96, .62, .16], [.8, .16, .1]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = lives(t, END), [bx, by] = bird(t);
  // The lights that hang in the air on the card.
  for (let i = front ? 1 : 0; i < 70; i += 2) { const p = (t * (.06 + .09 * rnd(i)) + rnd(i + 1)) % 1; k.bit(34 + rnd(i + 2) * 666 + Math.sin(t + i) * 16, 850 - p * 760, 1.6 + 3.2 * rnd(i + 3), 0, ...WARM[i % 3], env * Math.sin(p * Math.PI) * (.4 + .5 * Math.sin(t * 2.4 + i * 2)), 1, 0); }
  // Off it goes: feathers and torn cloud where it was.
  if (t > RISE && t < 3.4) for (let i = front ? 1 : 0; i < 120; i += 2) { const age = t - RISE - rnd(i + 20) * .3, life = .8 + .9 * rnd(i + 21); if (age < 0 || age > life) continue; const p = age / life, a = Math.PI * (.05 + .9 * rnd(i + 22)), d = (260 + 560 * rnd(i + 23)) * slow(age, 2.1), x = 360 + (rnd(i + 24) - .5) * 380 + Math.cos(a) * d, y = 330 + Math.sin(a) * d * .7 - 160 * age; if (i % 4 < 2) k.bit(x, y, 34 + 60 * rnd(i + 25), i, 1, .87, .78, .32 * Math.sin(p * Math.PI), 2, rnd(i)); else k.bit(x + Math.sin(age * 6 + i) * 16, y, 7 + 9 * rnd(i + 25), age * 3 + i, ...PLUMES[i % 3], 1 - ease(p, .7, 1), 0, 0); }
  // What falls from the one feather.
  if (t > 2.1 && t < 5) for (let i = 0; i < 34; i++) { if ((i % 2 === 1) !== front) continue; const age = (t * 1.1 + rnd(i + 60)) % 1, born = t - age; if (born < 2.1 || born > 4.9) continue; const [x, y] = feather(born); k.bit(x + (rnd(i + 61) - .5) * 44, y + (rnd(i + 62) - .5) * 60 + 46 * age * age, 1.4 + 2.6 * rnd(i + 63), 0, ...WARM[i % 3], (1 - age) * .95, 1, 0); }
  // Sparks behind it, on its way round.
  if (t > BURST && t < FIRE) for (let i = front ? 1 : 0; i < 150; i += 2) { const age = ((t * (1 + rnd(i + 80)) + rnd(i + 81)) % 1) * .8, born = t - age; if (born < BURST) continue; const [x, y, s] = bird(born); k.bit(x + (rnd(i + 82) - .5) * 420 * s, y + (rnd(i + 83) - .3) * 240 * s + 50 * age, (3 + 10 * rnd(i + 84)) * (.35 + s) * (1 - age), i, ...WARM[i % 3], 1 - age / .8, 1, 0); }
  // It comes home and everything takes fire: flames in a ring, sparks, feathers.
  const age = t - FIRE;
  if (age > 0 && age < 1.1) for (let i = 0; i < 92; i++) { const a = i / 92 * 6.283 + rnd(i) * .05, d = 40 + 900 * (1 - (1 - clamp(age / 1.15)) ** 2) * (.94 + .12 * rnd(i + 100)); if (Math.sin(a) > 0 !== front) continue; k.bit(bx + Math.cos(a) * d, by - 20 + Math.sin(a) * d, (22 + 58 * rnd(i + 101) ** 2) * (1 - ease(age, .5, 1.1)), a + Math.PI / 2, ...(i % 2 ? WARM[1] : [1, .36, .1] as [number, number, number]), 1 - ease(age, .7, 1.1), 3, rnd(i) + age * .45); }
  if (age > 0 && t < 9.5) for (let i = front ? 1 : 0; i < 260; i += 2) { const old = age - rnd(i + 120) * .2, life = 1 + 1.7 * rnd(i + 121); if (old < 0 || old > life) continue; const p = old / life, a = rnd(i + 122) * 6.283, d = 90 + 130 * rnd(i + 125) + (260 + 900 * rnd(i + 123)) * slow(old, 2.1), x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * .8; if (i % 10 < 2) k.bit(x + Math.sin(old * 5 + i) * 22, y + 95 * old * old, (13 + 20 * rnd(i + 124)) * ease(old, 0, .12), old * 2.4 + i, ...PLUMES[i % 3], 1 - ease(p, .75, 1), 0, 0); else k.bit(x + Math.sin(old * 3 + i) * 12, y - 40 * old, (2.5 + 5.5 * rnd(i + 124)) * (1 - p), 0, ...WARM[i % 3], 1 - p, 1, 0); }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, him, boy, plume, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), [x, y, s, r] = bird(t), open = ease(t, 1.1, 1.45) * (1 - ease(t, 7.3, 7.8)), age = t - FIRE;
  // One great beat to go, quick ones far away, and one to stop.
  const away = bump(t, 2, 2.5, 5.8, 6.35), beat = .34 * bump(t, .9, 1.15, 1.2, 1.5) * Math.sin((t - .9) * 7.5) + .5 * bump(t, 1.2, 1.55, 1.6, 1.85) - .85 * bump(t, 1.58, 1.95, 1.98, 2.5) + Math.sin(t * 8.4) * .55 * away + .45 * bump(t, 5.95, 6.32, 6.35, 6.65) - .6 * bump(t, 6.35, FIRE + .12, FIRE + .15, 7.5) + .16 * Math.sin(t * 2.6) * env * (1 - away);
  const dusk = ease(t, 1.9, 2.7) * (1 - ease(t, BURST, 5)), light = Math.max(.35 * env * (1 - dusk), bump(t, BURST - .1, BURST + .35, 5, 5.7));
  // Where the bird is on the bow says how much of it there is.
  const along = clamp((Math.atan2(y - BOW[1], x - BOW[0]) + Math.PI) / Math.PI), bow = t < BURST ? 1.1 : t < 5.25 ? along : 0;
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open, ink, whole, sheen, ring: age > 0 ? [x, y - 20, 40 + 900 * (1 - (1 - clamp(age / 1.15)) ** 2), 1.15 * Math.exp(-age * 1.5) * (1 - ease(age, .8, 1.15))] : [x, y, 0, 0], sun: t > BURST - .2 ? [mix(mix(700, x, ease(t, BURST, 4.5)), 350, ease(t, 5.1, 5.9)), mix(mix(-40, y, ease(t, BURST, 4.5)), 300, ease(t, 5.1, 5.9)), light] : [350, 300, light], bow: [BOW[0], BOW[1], bow], dusk, fire: .9 * bump(age, 0, .3, .9, 2.4), part_: bump(t, BURST, BURST + .1, 7.7, 8.7) });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  scatter(k, t, false); k.bits(bits);
  k.net(him, { H: 3, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y + Math.sin(t * 1.9) * 4 * env * (1 - away), s, (r * Math.PI) / 180], squash: [1, 1], T: t, env, open, alpha: 1 - whole, beat, dark: dusk * (t < 3 ? .5 : 0), blaze: .55 * light * (t > BURST ? 1 : .5) + 1.1 * bump(age, -.1, .1, .4, 1.8), over: t > BURST ? 1 - ease(t, 4.9, 5.7) : 0 });
  const hop = t > FIRE ? Math.max(0, Math.sin((t - FIRE) * 8.2)) * 9 * Math.exp(-(t - FIRE) * 1.1) * ease(t, FIRE, FIRE + .1) : 0;
  k.net(boy, { H: 5, M: 1, cam, res, mid: [640, 880], face: 1, pose: [640, 880 - hop, 1, 0], squash: [1, 1], T: t, env, open, alpha: 1 - whole, dusk, sun: light, fire: bump(age, 0, .2, .6, 1.9), ...BOY.pose(watches(t)) });
  if (t > 2.1 && t < 5) { const [fx, fy, sway] = feather(t); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.quad(plume, { cam, res, pose: [fx, fy, 46, (sway - .5) * 1.7 + Math.sin(t * 3.1) * .18], flat_: .72 + .28 * Math.cos(t * 4), how: ease(t, 2.1, 2.3) * (1 - ease(t, 4.7, 5)), warm: ease(t, 3.4, 4) }); }
  scatter(k, t, true); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.6, { kind: "lowpass", tone: [[0, 380], [.35, 300], [.6, 620], [1, 280]], loud: [[.1, .1], [.35, .05], [.62, .17], [.95, .02]], q: .4 });
  const flap = (at: number, how: number, pan = 0) => wind(at, .34, { kind: "lowpass", tone: [[0, 260], [.4, 900], [1, 200]], loud: [[.35, how]], pan: [pan, pan] });
  flap(.78, .32); flap(1, .28); flap(RISE - .04, 1.1); wind(RISE, 1, { deep: true, kind: "lowpass", tone: [[0, 320], [1, 110]], loud: [[.2, 1.3]] }); wind(1.75, 1.1, { tone: [[0, 400], [.3, 1500], [1, 420]], loud: [[.3, .42], [.8, .06]] });
  for (const [i, f] of [1568, 1318, 1760].entries()) wind(2.5 + i * .4, .8, { tone: [[0, f], [1, f]], loud: [[.12, .1], [.6, .03]], q: 60 });
  for (const [i, f] of [523, 659, 784, 1047].entries()) wind(CATCH + .16 + i * .11, 1.5, { tone: [[0, f], [1, f]], loud: [[.1, .13], [.6, .05]], q: 55 });
  wind(BURST - .1, 1.6, { kind: "lowpass", tone: [[0, 300], [.4, 2100], [1, 500]], loud: [[.3, .3]] });
  for (let i = 0; i < 6; i++) flap(4.2 + i * .3, .1 + i * .05, .6 - i * .25);
  wind(5.4, 1.15, { tone: [[0, 340], [.75, 1500], [1, 420]], loud: [[.75, .5]], pan: [-.7, .1] }); flap(6.4, 1.2);
  thud(FIRE, 108, 32, 1.5, 1.2); wind(FIRE, 2.4, { kind: "lowpass", tone: [[0, 3200], [.25, 1100], [1, 260]], loud: [[.03, .7], [.4, .3]] }); wind(FIRE + .05, 1.7, { deep: true, kind: "lowpass", tone: [[0, 520], [1, 110]], loud: [[.1, 1.4], [.5, .5]] });
  say(250, .9, .25, 1.05); say(250, 4.35, .28, 1.12); say(250, FIRE - .02, .95, .94);
}
export const hoOh: Movie = { end: END, card: CARD, art: ART, top: TOP + 8, shots, quake, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, ethan: 5 }, voices: [250], net: [80, 76], programs: { home: REST, land: LAND, him: BIRD, boy: ETHAN, plume: PLUME, bits: BITS }, paint, score };
