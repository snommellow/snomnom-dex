// Umbreon VMAX, Evolving Skies 215. The lights of the town go out, and he goes into the dark until only his rings are left. Then they shine again, small, on the little roof below. He looks at the moon, crouches, and springs: one long leap, up beside the moon. There he hangs, and with three beats of his rings he grows, each time larger, till he comes down on the tower as large as the card has him. He reaches for the moon, and it answers with a ring like his own.
// It is the figure of the card all the time, on its joints; ears and tail hang behind whatever he does.
import { bump, clamp, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, HOME as REST, landOf, layHome, lives, slow, soften } from "./hand";
import { limbs, type Bend } from "./limbs";

const CARD = { w: 734, h: 1024 }, TOP = -250, END = 12.4, HOME = [430, 400], SEAT = [434, 553], MOON = [210, 120];
const OUT = 1.15, SIT = 2.02, GO = 3.55, TOP_ = 4.6, LAND = 6.62, TOUCH = 8.2, GROW = [5.12, 5.62, 6.12];
/** Where he is, how large, and how steep, from the little roof on: the crouch, the leap, how he hangs in the air, the three beats, the tower. */
const way = path(soften([[0, ...SEAT, .3, 0], [3.0, ...SEAT, .3, 0], [3.44, 441, 562, .3, 7], [GO, 437, 556, .3, 4], [3.7, 412, 486, .32, -20], [3.9, 380, 392, .35, -28], [4.15, 348, 300, .39, -24], [4.4, 326, 240, .43, -15], [TOP_, 316, 214, .455, -9], [4.85, 312, 205, .47, -5], [GROW[0], 314, 206, .48, -3], [GROW[0] + .24, 330, 214, .63, -1], [GROW[1], 334, 222, .64, 0], [GROW[1] + .24, 360, 246, .81, 1], [GROW[2], 366, 258, .82, 2], [GROW[2] + .2, 402, 318, .97, 2], [LAND, HOME[0], HOME[1] + 12, 1.02, 0], [LAND + .22, ...HOME, 1, 0], [END, ...HOME, 1, 0]], .075));
const him = (t: number) => (t < SIT ? [...HOME, 1, 0] : way(t));
/** How fast he goes up or down, for all that hangs on him: 1 is very fast. */
const rush = (t: number) => (t < SIT + .1 ? 0 : clamp((way(t + .03)[1] - way(t - .03)[1]) / .06 / 480 / (way(t)[2] + .55), -1, 1));
const after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .16) : 0);
const PULSES = [2.3, 2.85], ANSWERS = [TOUCH + .1, TOUCH + .42, TOUCH + .74];

const shots = (wide: number) => soften(wide < 1
  ? [[1, 412, 405, 340], [1.4, 410, 420, 330], [2.1, 425, 550, 280], [3.4, 420, 540, 250], [3.62, 412, 510, 262], [3.95, 372, 370, 300], [4.4, 312, 220, 330], [5.05, 300, 196, 350], [5.9, 350, 250, 380], [LAND, 412, 380, 372], [7.4, 410, 370, 360], [TOUCH, 330, 250, 400], [9.1, 340, 290, 400], [9.9, 400, 390, 380]]
  : [[1, 412, 285, 470], [1.4, 418, 330, 460], [2.1, 436, 556, 360], [3.4, 424, 562, 325], [3.62, 414, 534, 345], [3.95, 368, 388, 410], [4.4, 300, 228, 460], [5.05, 292, 200, 490], [5.9, 340, 240, 610], [LAND, 412, 330, 658], [7.4, 405, 300, 600], [TOUCH, 345, 208, 600], [9.1, 345, 220, 640], [9.9, 385, 330, 658]], .26);
const quake = (t: number) => .6 * after(t, LAND, 3.8) + .12 * after(t, TOUCH, 3) + GROW.reduce((n, at) => n + .13 * after(t, at, 5), 0);

const LANDS = landOf(CARD, TOP, `uniform vec4 ring, ring2; uniform float out_, back, night, fall, gold, moonlit;`, `
  vec3 m=mask(p); float tower=m.b, seaish=smoothstep(548.,556.,p.y)*smoothstep(700.,660.,p.y)*(1.-tower); vec2 q=p;
  vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/26.,2.))*ring.w; q-=k/max(r,1.)*w*20.*(1.-tower);
  vec2 k2=p-ring2.xy; float r2=length(k2), w2=exp(-pow((r2-ring2.z)/40.,2.))*ring2.w; q-=k2/max(r2,1.)*w2*26.*(1.-tower);
  /* The lights in the sky drift, and turn round him when he calls them. */
  float sky=(1.-tower)*smoothstep(560.,520.,p.y)*smoothstep(106.,130.,length(p-vec2(210.,120.)));
  q+=env*sky*(vec2(fb(p*.009+vec2(T*.22,0.)),fb(p*.009+vec2(5.,T*.2)))-.5)*30.; if(mask(q).b>.03&&tower<.5||length(q-vec2(210.,120.))<97.) q=mix(q,p,sky); q.x+=env*seaish*(ns(vec2(p.x*.02,p.y*.35-T*1.3))-.5)*16.;
  vec3 c=land(q); float lum=dot(c,vec3(.3,.55,.15)), moon=smoothstep(95.,92.,length(p-vec2(210.,120.)));
  c+=env*sky*vec3(.05,.4,.28)*smoothstep(.5,.8,fb(vec2(p.x*.008+T*.1,p.y*.022-p.x*.006)))*.7*smoothstep(330.,60.,p.y);
  /* Stars, and they fall when he lets go. */
  vec2 st=p+vec2(-.45,-1.)*fall*170.; vec2 cell=floor(st/23.), in_=st-(cell+.2+.6*vec2(h1(cell),h1(cell+7.)))*23.; float tw=.55+.45*sin(T*(1.5+3.*h1(cell+3.))+h1(cell+5.)*40.), len=1.+fall*fall*10.; vec2 ax=normalize(vec2(-.45,-1.)); float al=dot(in_,-ax), ac=abs(dot(in_,vec2(ax.y,-ax.x))); float star=smoothstep(1.7,.4,length(vec2(ac,al/len)))*step(.45,h1(cell+11.)); c+=env*sky*star*tw*vec3(.85,1.,.95)*smoothstep(430.,250.,p.y);
  c+=env*seaish*smoothstep(.6,.78,ns(vec2(p.x*.035,p.y*.3-T*1.7)))*vec3(.5,.9,.8)*.5*exp(-abs(p.x-215.)/120.);
  /* All the windows: they go out from here to there, and come on again from where he lands. */
  float lit=1.-smoothstep(-20.,20.,p.x-(740.-out_*760.)+(h1(floor(p/34.))-.5)*90.); lit=max(lit,smoothstep(20.,-20.,length(p-vec2(520.,560.))-back*760.)); vec2 at=inArt(p); float glow=textureLod(M,at,3.6).g*step(30.,p.y);
  c=mix(c,c*vec3(.1,.11,.2),m.g*(1.-lit)); float low=smoothstep(690.,760.,p.y)*(1.-tower); c=mix(c,c*vec3(.26,.27,.42),low*(1.-lit)*env);
  c=mix(c,c*vec3(.26,.32,.52),night*(1.-moon*.8)*(1.-.75*gold)*(1.-.6*seaish*exp(-abs(p.x-215.)/90.))); c+=lit*env*(m.g*vec3(.5,.34,.08)+glow*vec3(1.,.62,.16)*.55)*(.85+.15*sin(T*3.+floor(p.x/40.)*2.));
  /* What goes through it all when he lands, and with each of his rings. */
  c+=vec3(1.,.86,.36)*w*(.12+lum*.9); 
  c+=vec3(1.,.8,.32)*w2*(.1+lum*.75)*(1.-tower*.6);
  /* The moon answers him: a ring of gold in it, like his own, and its light on everything. */
  float mr=length(p-vec2(210.,120.)), about=atan(p.y-120.,p.x-210.); c=mix(c,c*vec3(.94,.97,1.02)+vec3(.05,.05,.02),moon*moonlit*.6);
  float r3=54.+2.5*(ns(vec2(about*3.+9.,3.))-.5), line=smoothstep(10.5,8.5,abs(mr-r3)); vec3 disk=mix(c*vec3(1.,.93,.7),vec3(.98,.76,.24)*(.9+.16*ns(vec2(about*9.,mr*.12))),line*.92)+vec3(1.,.85,.4)*.1*exp(-abs(mr-r3)/18.); c=mix(c,disk,moon*gold*smoothstep(gold*118.+14.,gold*118.-14.,mr));
  c+=(vec3(1.,.78,.3)*gold*.9+vec3(.75,1.,.85)*moonlit*.3)*exp(-max(0.,mr-90.)/70.)*(1.-moon)*(1.-tower);
  return c;`, "vec3(.05,.08,.12)");
/** Its back from hip to shoulder, neck and head, both ears, both forelegs, the hind leg and the tail. */
const BODY = limbs([
  { way: [[540, 590, 95], [520, 500, 95], [485, 420, 72], [445, 350, 52]] },
  { way: [[442, 330, 48], [432, 270, 62], [425, 235, 70], [385, 245, 45]], on: [0, 3], front: 2 },
  { way: [[478, 232, 28], [530, 245, 28], [590, 280, 28], [652, 310, 14]], on: [1, 2], front: 2 }, { way: [[490, 258, 24], [540, 295, 26], [590, 340, 26], [626, 388, 14]], on: [1, 2], front: 2 },
  { way: [[430, 360, 36], [380, 325, 32], [335, 275, 28], [305, 238, 22], [284, 228, 14]], on: [0, 3], front: 2 }, { way: [[440, 400, 34], [390, 390, 28], [335, 370, 22], [293, 382, 14]], on: [0, 3], front: 2 },
  { way: [[500, 515, 55], [430, 525, 50], [440, 590, 30], [415, 650, 18]], on: [0, 1] }, { way: [[580, 480, 45], [628, 540, 34], [615, 595, 34], [565, 635, 28], [492, 662, 12]], on: [0, 0], front: 2 },
]);
/** He crouches, stretches out into the leap, gathers himself in the air; and then he stretches a paw out to the moon. Ears and tail come after, the tips last. */
const moves = (t: number): Bend => {
  const env = lives(t, END), down = (d: number) => (t - d > LAND ? Math.sin((t - d - LAND) * 9) * Math.exp(-(t - d - LAND) * 3) * ease(t - d, LAND, LAND + .12) : 0), reach = (d: number) => bump(t - d, 7.45, TOUCH, 8.9, 9.7), back = (d: number) => bump(t - d, 7.1, 7.5, 7.6, 8);
  const low = (d: number) => bump(t - d, 3.0, 3.42, 3.47, 3.68), long = (d: number) => bump(t - d, 3.52, 3.8, 4.15, TOP_ + .1), hang = (d: number) => bump(t - d, 4.25, 4.85, 5.1, 5.6), beat = (d: number) => GROW.reduce((n, at) => n + after(t - d, at, 5.5), 0), look = bump(t, 2.3, 2.75, 3.0, 3.35), flick = after(t, 2.62, 8) - after(t, 2.8, 8), slowly = bump(t, 6.9, 7.2, 9.9, 10.4);
  return (l, j, s) => {
    const breath = env * Math.sin(t * 1.9 - s * 1.4), drag = rush(t - .05 - .13 * s);
    if (l === 0) return j ? .026 * breath + .1 * low(.02) - .09 * long(s * .05) + .05 * hang(0) - .05 * beat(.02) + .1 * down(s * .06) + .05 * back(0) - .05 * reach(0) : 0;
    if (l === 1) return j > 1 ? 0 : env * .032 * Math.sin(t * 1.5 - 1) - .13 * low(.05) + .12 * look + .07 * long(.05) - .05 * hang(.1) + .1 * beat(.05) - .12 * down(.1) - .06 * back(.05) + .09 * reach(.05);
    if (l < 4) return env * (.03 + .04 * s) * Math.sin(t * 2.2 - s * 2.2 + l * .8) - (.16 + .12 * s) * drag * (l === 2 ? 1 : .85) + .12 * low(.06) - .2 * flick * (l === 3 ? 1 : .35) - .09 * beat(.08 + s * .1) - .2 * down(.1 + s * .1) - .1 * reach(s * .15) + .06 * back(s * .1);
    if (l === 4) return .028 * breath - (j ? .1 : .16) * low(.03) + (j < 2 ? .15 : .06) * long(.02 + s * .06) - (j ? .13 : .08) * hang(s * .08) + .1 * beat(.04 + s * .06) - .16 * down(.03 + s * .07) - .16 * back(s * .06) + (j === 0 ? .16 : j < 3 ? .1 : -.12) * reach(s * .08);
    if (l === 5) return env * (.04 + .04 * s) * Math.sin(t * 2.1 - s * 1.8 + 1.5) - (j ? .12 : .18) * low(.05) + (j < 2 ? .13 : .05) * long(.05 + s * .07) - (j ? .16 : .1) * hang(.06 + s * .1) + .11 * beat(.07 + s * .06) - .16 * down(.05 + s * .07) - .1 * reach(s * .1);
    if (l === 6) return .02 * breath + (j ? .1 : -.1) * low(.0) + (j ? -.12 : .16) * long(.04 + s * .08) + (j ? .12 : -.1) * hang(.05);
    return env * (.05 + .08 * s) * Math.sin(t * 2.1 - s * 2.6) + (.12 + .16 * s) * drag + .08 * low(.05) + .07 * beat(.1 + s * .12) + .1 * slowly * Math.sin(t * 1.3 - s * 1.6) + .2 * down(.06 + s * .15) - .1 * reach(s * .2);
  };
};
const FIGURE = figureOf([255, 170, 425, 520], `${BODY.glsl} uniform float dark, aura, behind, shine;`, `
    p=limb(b); p+=(b-vec2(470.,460.))*vec2(.012,.016)*sin(T*2.)*env*round_(b,vec2(470.,460.),vec2(200.,240.));`, `
  float yel=smoothstep(.16,.32,min(c.r,c.g)-c.b)*smoothstep(.3,.5,c.g), red=smoothstep(.3,.5,c.r-c.g)*step(own.y,265.)*smoothstep(394.,400.,own.x)*smoothstep(450.,440.,own.x)*step(215.,own.y), on=max(yel,red), rim=smoothstep(.98,.5,c.a);
  c.a*=mix(smoothstep(.72,.98,c.a),1.,aura); c.rgb+=rim*aura*vec3(.5,.05,.35)*env*(.3+.3*sin(T*5.+own.y*.03));
  vec3 bare=c.rgb; c.rgb=mix(c.rgb,vec3(.012,.012,.03),min(dark,1.)); c.rgb=mix(c.rgb,bare*(1.+shine*mix(.3,1.,yel)),on*(1.-max(0.,dark-1.))); c.rgb+=yel*shine*vec3(.34,.27,.07);
  c.a*=1.-behind*mask_(w);`, "float mask_(vec2 w){ return texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).b*step(30.,w.y)*smoothstep(330.,350.,w.x); }");
/* 0 a star, 1 a ring in the air, 3 dust. */
const BITS = bitsOf(`
  if(k.x<.5){ vec2 z=abs(q); float r=min(z.x*6.+z.y,z.y*6.+z.x); r=min(r,length(q)*4.); e=fwidth(r); a=smoothstep(1.+e*.5,1.-e*.5,r); }
  else if(k.x<1.5){ float r=length(q*vec2(1.,2.7)), wd=mix(.2,.05,k.y); e=fwidth(r); a=smoothstep(wd+e,wd-e,abs(r-.72)); a=max(a,.35*smoothstep(.27,.0,abs(r-.72))); b*=.9+.2*ns(q*5.+k.y); }
  else { float r=length(q)+(ns(q*2.3+k.y*50.)-.5)*.5; a=smoothstep(.95,.35,r); }`, "", true);
const GOLD: [number, number, number][] = [[1, .93, .5], [1, 1, .86], [1, .82, .3]], PINK: [number, number, number][] = [[1, .45, .85], [.78, .4, 1], [1, .8, .96]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = lives(t, END);
  // Fireflies of the town, over the roofs.
  if (!front) for (let i = 0; i < 44; i++) { const p = (t * (.05 + .07 * rnd(i)) + rnd(i + 1)) % 1; k.bit(40 + rnd(i + 2) * 650 + Math.sin(t * 1.3 + i) * 12, 860 - p * 520, 1.3 + 1.7 * rnd(i + 3), 0, 1, .85, .45, env * Math.sin(p * Math.PI) * (.5 + .5 * Math.sin(t * 3 + i * 2)), 3, rnd(i)); }
  // He pushes off: a ring of gold on the roof, dust, and stars that he draws after him.
  const off = t - GO - .04; if (off > 0 && off < 1.3) { if (!front) for (let n = 0; n < 2; n++) { const p = clamp((off - n * .14) / 1.05); if (p > 0 && p < 1) k.bit(446, 652, 14 + 88 * slow(p, 2.2) * (1 - .3 * n), 0, 1, .82, .32, (1 - p) * ease(p, 0, .08), 1, p); } for (let i = front ? 1 : 0; i < 36; i += 2) { const life = .5 + .6 * rnd(i + 60), p = off / life; if (p > 1) continue; const a = Math.PI * rnd(i + 61), d = (40 + 130 * rnd(i + 62)) * slow(off, 3); k.bit(446 + Math.cos(a) * d * 1.5, 650 - Math.sin(a) * d * .45, (5 + 11 * rnd(i + 63)) * (.5 + p), i, .3, .24, .46, .4 * (1 - p) * ease(off, 0, .06), 3, rnd(i)); } }
  if (t > GO && t < 6.2) for (let i = front ? 1 : 0; i < 130; i += 2) { const born = GO + .06 + (i / 130) * (TOP_ - GO), age = t - born, life = .6 + 1 * rnd(i + 30); if (age < 0 || age > life) continue; const [x, y, s] = him(born), p = age / life, c = i % 4 ? GOLD[i % 3] : PINK[i % 2]; k.bit(x + (rnd(i + 31) - .3) * 330 * s, y + (rnd(i + 32) - .1) * 420 * s + 40 * age * age, (2.5 + 6 * rnd(i + 33)) * (1 - p) * (.7 + s), i, ...c, ease(age, 0, .06) * (1 - p), 0, 0); }
  // With every beat of his rings a ring goes out from him, and he is larger.
  GROW.forEach((at, n) => { const age = t - at; if (age <= 0 || age > 1.2) return; const [x, y, s] = him(at + .1); if (!front) k.bit(x + 10, y + 20 * s, (110 + 60 * n) * (.8 + 2.2 * slow(age, 2.6)), -.12, 1, .84, .36, .85 * (1 - ease(age, .1, 1)) * ease(age, 0, .08), 1, .72 + .28 * clamp(age)); for (let i = front ? 1 : 0; i < 44; i += 2) { const life = .6 + .6 * rnd(i + n * 50), p = age / life; if (p > 1) continue; const a = rnd(i + n * 50 + 1) * 6.283, d = (150 * s + (120 + 330 * rnd(i + n * 50 + 2)) * slow(age, 2.4)); k.bit(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, (3 + 8 * rnd(i + n * 50 + 3)) * (1 - p), i + age, ...(i % 4 ? GOLD[i % 3] : PINK[i % 2]), ease(age, 0, .06) * (1 - p), 0, 0); } });
  if (t > LAND && t < 8.4) for (let i = front ? 1 : 0; i < 190; i += 2) { const age = t - LAND, life = .6 + .9 * rnd(i + 90); if (age > life) continue; const p = age / life, a = -Math.PI * rnd(i + 91), v = 240 + 620 * rnd(i + 92), d = v * slow(age, 2.6), x = 520 + (rnd(i + 93) - .5) * 180 + Math.cos(a) * d, y = 610 + Math.sin(a) * d * .8 + 210 * age * age; if (i % 4 < 2) k.bit(x, y, (4 + 10 * rnd(i + 94)) * (1 - p), i + age * 2, ...GOLD[i % 3], (1 - ease(p, .6, 1)) * ease(age, 0, .06), 0, 0); else k.bit(x, y, (10 + 24 * rnd(i + 94)) * (.5 + p), i, .3, .22, .42, .38 * (1 - p) * ease(age, 0, .08), 3, rnd(i)); }
  // The moon's gold comes down over the town.
  if (t > TOUCH) for (let i = front ? 1 : 0; i < 230; i += 2) { const age = t - TOUCH - .1 - 1.1 * rnd(i + 150), life = 1.1 + 1.3 * rnd(i + 151); if (age < 0 || age > life) continue; const p = age / life, a = rnd(i + 152) * 6.283, d = 60 + (160 + 520 * rnd(i + 153)) * slow(age, 1.5), x = MOON[0] + Math.cos(a) * d * 1.2, y = MOON[1] + Math.sin(a) * d + 90 * age * age, c = i % 5 ? GOLD[i % 3] : PINK[2]; k.bit(x, y, (3 + 8 * rnd(i + 154)) * ease(age, 0, .15) * (1 - p) * (.75 + .25 * Math.sin(t * 9 + i)), i * .7, ...c, 1 - ease(p, .7, 1), 0, 0); }
}

function paint(k: Kit, t: number) {
  const [hx, hy] = him(t), beat = GROW.findLast((at) => t > at && t < GROW[2] + 1); const { gl, res, cam } = k, { land, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), late = t - LAND;
  const open = ease(t, 1.1, 1.45) * (1 - ease(t, 8.9, 9.4)), pulse = [...PULSES, ...GROW, LAND, ...ANSWERS].reduce((n, at) => n + after(t, at, 3.4), 0), last = ANSWERS.findLast((at) => t > at), gold = ease(t, TOUCH, TOUCH + .7) * (1 - ease(t, 9.5, 10.3));
  const ring = late > 0 ? [520, 600, 40 + 900 * (1 - (1 - clamp(late / 1)) ** 2), 1.1 * Math.exp(-late * 3) * ease(late, 0, .1)] : [0, 0, 0, 0];
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open, ink, whole, sheen, ring, ring2: last ? [...MOON, 92 + 720 * (t - last), 1.2 * Math.exp(-(t - last) * 2.2) * ease(t, last, last + .12)] : beat ? [hx, hy, 60 + 760 * (t - beat), .8 * Math.exp(-(t - beat) * 3) * ease(t, beat, beat + .1)] : [0, 0, 0, 0], out_: ease(t, OUT, 1.9), back: 1.2 * ease(t, TOUCH + .05, TOUCH + 1.1), night: .85 * bump(t, OUT, 1.9, TOUCH, TOUCH + 1), gold, moonlit: bump(t, 1.8, 2.6, 9, 10) * (.7 + .3 * after(t, PULSES[1], 2)), fall: 0 });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  k.set(bits, {}); scatter(k, t, false); k.bits(bits);
  // It is always the one of the card: large on the tower, small on the roof and through the air, and large again.
  const draw = ([x, y, s, r]: number[], seen: number, first: boolean) => {
    const land_ = late > 0 ? Math.sin(late * 19) * Math.exp(-late * 6.5) * .08 : 0, v = first ? 0 : rush(t), low = bump(t, 3.0, 3.42, 3.47, 3.62), puff = GROW.reduce((n, at) => n + (t > at ? Math.sin((t - at) * 15) * Math.exp(-(t - at) * 7) * .05 : 0), 0), wide = 1 + land_ + .05 * low - .06 * Math.abs(v) + puff;
    k.net(figure, { H: 3, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y + Math.sin(t * 1.7) * 2.5 * env * s ** 2, s, (r * Math.PI) / 180], squash: [wide, 2 - wide - .03 * low], T: t, env, open, alpha: seen * (1 - whole), dark: first ? ease(t, 1.12, 1.55) + ease(t, 1.72, 1.98) : ease(t, 1.9, 2.05) * (1 - ease(t, 2.3, 2.9)) + .72 * bump(t, 4, 4.45, 5, 5.4), aura: 1, behind: first ? 1 : ease(t, GROW[2] + .08, LAND - .04), shine: first ? 1.1 * bump(t, 1.2, 1.5, 1.65, 1.95) : .3 + .9 * pulse + .5 * gold, ...BODY.pose(moves(t)) });
  };
  if (t < 2) draw([...HOME, 1, 0], 1 - ease(t, 1.8, 1.99), true);
  if (t > 2) draw(him(t), ease(t, 2.02, 2.3), false);
  scatter(k, t, true); k.bits(bits); layHome(k, t, END, ink);
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 11.6, { kind: "lowpass", tone: [[0, 340], [.3, 520], [.5, 380], [1, 300]], loud: [[.1, .07], [.5, .09], [.95, .02]], q: .4 });
  wind(1, 1.1, { deep: true, kind: "lowpass", tone: [[0, 700], [1, 120]], loud: [[.45, .6]] }); for (let i = 0; i < 7; i++) thud(OUT + .1 + i * .09, 210 - i * 12, 90, .07, .18);
  for (const [i, at] of PULSES.entries()) wind(at, .7, { tone: [[0, 740 + i * 248], [1, 740 + i * 248]], loud: [[.1, .12], [.5, .04]], q: 40 });
  wind(3.05, .5, { kind: "lowpass", tone: [[0, 300], [1, 180]], loud: [[.5, .16]] }); thud(GO + .02, 150, 70, .12, .4); wind(GO, 1.25, { tone: [[0, 380], [.35, 1300], [1, 420]], loud: [[.18, .42], [.6, .14]], q: .7, pan: [.3, -.3] });
  GROW.forEach((at, i) => { thud(at, 96 - i * 14, 44 - i * 5, .5, .55 + .15 * i); wind(at, .8, { tone: [[0, 494 * [1, 1.25, 1.5][i]], [1, 494 * [1, 1.25, 1.5][i]]], loud: [[.08, .2], [.5, .06]], q: 32 }); wind(at - .04, .6, { deep: true, kind: "lowpass", tone: [[0, 160], [.4, 620], [1, 200]], loud: [[.3, .7 + .2 * i]] }); });
  thud(LAND, 115, 30, 1.3, 1.2); wind(LAND - .01, 1.2, { kind: "lowpass", tone: [[0, 3200], [1, 220]], loud: [[.03, .6], [.4, .2]] });
  ANSWERS.forEach((at, i) => { thud(at, 160, 70, .5, .35); wind(at, 1.5, { tone: [[0, 660 * [1, 1.25, 1.5][i]], [1, 655 * [1, 1.25, 1.5][i]]], loud: [[.06, .2], [.5, .07]], q: 34 }); });
  wind(TOUCH, 2.6, { kind: "highpass", tone: [[0, 3200], [.4, 5600], [1, 7200]], loud: [[.1, .14], [.6, .06]] });
  say(197, LAND + .14, .8, .84); say(197, 2.6, .3, 1.12); say(197, GROW[1] + .1, .5, .96);
}
export const umbreon: Movie = { end: END, card: CARD, art: ART, top: TOP + 8, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 9 }, voices: [197], net: [70, 84], programs: { home: REST, land: LANDS, figure: FIGURE, bits: BITS }, paint, score };
