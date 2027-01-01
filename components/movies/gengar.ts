// Gengar, Lost Origin TG06. It melts into its own shadow, and the shadow goes from one of the camp to the next, until there is only a grin left in the dark. Then the fire turns violet and it comes laughing out of the pot.
import { bump, clamp, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften, roomier } from "./hand";

const CARD = { w: 734, h: 1024 }, END = 10.2, HOME = [257, 435], POT = [330, 650], OUT = 5.85, SHOUT = 6.75;
/* Where, how large, how far round, how wide and how high it is pulled. */
const way = path(soften([[0, ...HOME, 1, 0, 1, 1], [1.15, ...HOME, 1, 0, 1, 1], [1.4, 257, 420, 1, 0, .94, 1.07], [1.95, 262, 622, 1, 0, 1.2, .16], [2.25, 330, 560, .8, 4, 1.1, .5], [2.7, 520, 330, .72, 8, .86, 1.12], [3.15, 575, 290, .74, 2, 1, 1], [3.5, 500, 300, .7, -8, 1.1, .92], [3.95, 230, 270, .66, -8, 1.12, .9], [4.3, 165, 270, .7, 0, 1, 1.02], [4.75, 235, 370, 1, 3, 1, 1], [5.4, ...HOME, 1.12, 0, 1, 1], [5.6, ...HOME, 1.12, 0, 1, 1]], .16));
const leap = path(soften([[5.6, POT[0], POT[1] + 60, .2, 0, .8, .8], [OUT, POT[0], POT[1] + 40, .24, 0, .7, 1.1], [6.15, 318, 400, .78, 6, .8, 1.26], [6.4, 285, 330, 1.06, 2, .94, 1.1], [6.62, 262, 398, 1.08, -2, 1.05, .95], [SHOUT, 257, 432, 1.05, 0, 1.03, .97], [7.05, ...HOME, 1, 0, 1, 1], [END, ...HOME, 1, 0, 1, 1]], .1));
const him = (t: number) => (t < 5.72 ? way(t) : leap(t));
const after = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .08) : 0);

const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 300, 430, 330], [1.5, 300, 440, 325], [2, 290, 540, 335], [2.65, 450, 380, 338], [3.2, 510, 320, 338], [3.6, 440, 312, 340], [4.15, 265, 302, 340], [4.55, 235, 312, 338], [5, 290, 430, 330], [5.6, 300, 450, 320], [6.2, 320, 470, 345], [6.8, 305, 440, 345], [7.7, 330, 440, 345]]
  : [[1.15, 292, 432, 470], [1.5, 290, 440, 455], [2, 300, 520, 560], [2.6, 430, 380, 520], [3.15, 480, 315, 440], [3.55, 440, 315, 480], [4.05, 270, 300, 480], [4.4, 250, 305, 440], [5, 280, 425, 480], [5.6, 285, 445, 460], [6.2, 340, 470, 640], [6.8, 340, 440, 640], [7.7, 366, 430, 655]], .28);
const quake = (t: number) => .5 * after(t, SHOUT, 2.6);

const LAND = landOf(CARD, 30, `uniform vec4 ring; uniform float dark, ghost, roar;`, `
  vec3 m=mask(p); vec2 q=p; vec2 k=p-ring.xy; float r=length(k), w=exp(-pow((r-ring.z)/34.,2.))*ring.w; q-=k/max(r,1.)*w*15.;
  /* The fire burns, and the washing moves in the wind. */
  float down=smoothstep(690.,735.,p.y)*smoothstep(560.,520.,p.x)*smoothstep(110.,170.,p.x)*(1.-m.b); q+=env*down*vec2(ns(vec2(p.x*.05,p.y*.04+T*3.2))-.5,(ns(vec2(p.x*.06+9.,p.y*.05+T*3.))-.5)*1.5)*(15.+16.*roar);
  float cloth=smoothstep(122.,150.,p.y)*smoothstep(250.,215.,p.y)*smoothstep(160.,185.,p.x)*smoothstep(500.,470.,p.x); q.x+=env*cloth*sin(T*2.4+p.x*.02)*(p.y-124.)*.055;
  if(mask(q).b>.4&&m.b<.4) q=p; vec3 c=land(q); float lum=dot(c,vec3(.3,.55,.15));
  /* It is night wherever the fire does not reach. */
  float hot=smoothstep(.28,.5,c.r-c.b)*smoothstep(.72,.9,c.r)*smoothstep(690.,725.,p.y)*smoothstep(590.,540.,p.x)*smoothstep(90.,125.,p.x)*(1.-m.b);
  vec2 f=(p-vec2(330.,760.))*vec2(1.,.92); float near=exp(-dot(f,f)/120000.)*(.93+.07*ns(vec2(T*5.,2.)));
  vec3 lamp=mix(vec3(1.05,.62,.34),vec3(.86,.42,1.25),ghost); vec3 night=c*mix(vec3(.17,.17,.33),vec3(.27,.17,.44),ghost)+c*lamp*near*(.24+1.*roar);
  c=mix(c,night,dark); vec3 flame=mix(vec3(.52,.16,.92),vec3(.98,.8,1.),smoothstep(.45,.85,lum)); c=mix(c,flame,hot*ghost); c=mix(c,c*.55,hot*dark*(1.-roar)*(1.-ghost));
  c+=w*(.16+lum*.4)*vec3(.8,.42,1.);
  return c;`, "vec3(.1,.08,.12)");
const FIGURE = figureOf([30, 208, 455, 455], "uniform float shade, glow, wisp, laugh, lit;", `
    /* Under its arms it is only smoke, as long as it has not landed. */
    float low=smoothstep(520.,663.,b.y); p.x=mix(p.x,262.+(p.x-262.)*(1.-.86*low)+sin(b.y*.05-T*9.)*26.*low,wisp); p.y+=low*low*wisp*190.;
    p.y+=max(0.,b.y-610.)*.8*(1.-wisp)*(1.-shade); float up=smoothstep(330.,215.,b.y), ear=up*(smoothstep(170.,60.,b.x)+smoothstep(370.,420.,b.x)); p.x+=sin(T*2.1+b.x*.01)*4.*env*up; p.y+=laugh*-9.*up+ear*laugh*-7.;
    float jaw=smoothstep(490.,560.,b.y)*smoothstep(215.,270.,b.x)*smoothstep(450.,400.,b.x)*smoothstep(650.,580.,b.y); p.y+=jaw*laugh*11.;
    p.x+=shade*sin(b.y*.03+T*5.)*7.; p.y+=sin(T*2.)*env*3.*smoothstep(640.,300.,b.y);`, `
  float eye=smoothstep(.3,.42,c.r-c.g)*step(own.y,470.)*step(330.,own.y), teeth=smoothstep(.8,.92,min(c.r,min(c.g,c.b)))*step(445.,own.y)*step(own.y,563.), on=max(eye,teeth);
  vec3 was=c.rgb; float a0=c.a; c.rgb=mix(c.rgb,vec3(.05,.02,.09),shade); c.a*=mix(1.,.9*smoothstep(663.,600.,own.y),shade); c.rgb=mix(c.rgb,was*mix(vec3(1.),mix(vec3(1.),vec3(1.12,.86,.92),eye),shade),on*max(glow,1.-shade)); c.a=mix(c.a,a0,on*glow);
  c.rgb=mix(c.rgb,c.rgb*vec3(.98,.78,1.12)+vec3(.1,.02,.16)*smoothstep(300.,640.,own.y),lit*(1.-shade)); c.a*=mix(1.,smoothstep(663.,590.,own.y),wisp);
  vec3 cover=mask_(w); c.a*=1.-cover.b; c.a*=1.-cover.g;`, "vec3 mask_(vec2 w){ return texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb*step(30.,w.y); }");
/* 0 smoke with an ink line, 1 a flame, 2 something out of the pot, 3 a spark. */
const BITS = bitsOf(`
  float ink=0.;
  if(k.x<.5){ vec2 z=vec2(q.x,q.y*1.35); float d=1e3, d2=1e3; for(int i=0;i<6;i++){ float h=fract(k.y*(13.+float(i)*7.)+float(i)*.37), x=(float(i)-2.5)*.24, y=.3-.5*h*(1.-abs(x)*.9), z0=.24+.2*(1.-abs(x))*(.6+.4*h); d=min(d,length(z-vec2(x,y))-z0); d2=min(d2,length(z-vec2(x-.07,y-.16))-z0*.86); } d=max(d,z.y-.62); e=fwidth(d)*1.3; a=smoothstep(0.,-e,d); b=mix(b*.72,b,smoothstep(e,-e,d2)); ink=smoothstep(-.075-e,-.075,d); }
  else if(k.x<1.5){ vec2 z=q; z.x+=sin(q.y*3.2+k.y*25.)*.2*(1.-q.y)*.6; float r=abs(z.x)*1.9/max(.05,(q.y+1.)*.62)+max(0.,q.y-.2)*max(0.,q.y-.2)*2.2; e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r)*step(-.98,q.y); b=mix(vec3(.99,.88,1.),b,smoothstep(.42,.42+e,r+max(0.,-q.y)*.3)); }
  else if(k.x<2.5){ float g=atan(q.y,q.x), n=4.+floor(k.y*3.), z=6.2832/n, r=length(q)*cos(floor(.5+g/z)*z-g)*1.25; e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); b*=.8+.25*step(0.,dot(q,vec2(-.5,-.8))); ink=smoothstep(.76-e,.76,r); }
  else { float r=length(q); e=fwidth(r)*1.4; a=smoothstep(1.,1.-e,r); }
  b=mix(b,vec3(.08,.05,.1),ink);`);
type Rgb = [number, number, number];
const FOOD: Rgb[] = [[.95, .55, .24], [.93, .95, .92], [.86, .75, .25], [.62, .3, .6], [.45, .66, .3]], VIOLET: Rgb[] = [[.56, .26, .88], [.74, .38, .96], [.42, .2, .7]], EMBER: Rgb[] = [[1, .62, .2], [1, .82, .36], [.98, .42, .14]];

function scatter(k: Kit, t: number, front: boolean) {
  k.clear(); const env = ease(t, .5, 1.1) * (1 - ease(t, 8.4, 9.3)), ghost = ease(t, 5.3, OUT) * (1 - ease(t, 7.6, 8.6));
  // Sparks out of the fire.
  if (front) for (let i = 0; i < 46; i++) { const p = (t * (.3 + .3 * rnd(i)) + rnd(i + 1)) % 1, c = (rnd(i + 5) < ghost ? VIOLET : EMBER)[i % 3]; k.bit(180 + rnd(i + 2) * 300 + Math.sin(t * 2 + i) * 14 * p, 800 - p * 420, (1.4 + 2.4 * rnd(i + 3)) * (1 - p), 0, ...c, env * Math.min(1, p * 8) * (1 - .6 * bump(t, 1.6, 2.2, 4.8, 5.4)), 3, 0); }
  // Smoke where it goes, as its shadow.
  if (!front && t > 1.45 && t < 5.4) for (let i = 0; i < 90; i++) { const born = 1.45 + i * .04, age = t - born, life = .5 + .5 * rnd(i + 20); if (age < 0 || age > life) continue; const [x, y, s] = him(born), p = age / life; k.bit(x + (rnd(i + 21) - .5) * 300 * s, y + (rnd(i + 22) - .2) * 200 * s - 34 * age, (8 + 26 * rnd(i + 23)) * Math.sin(p * Math.PI) ** .6, 0, .24, .15, .36, .85 * (1 - ease(p, .6, 1)), 0, rnd(i)); }
  // Out of the pot: flames round its rim, smoke, and the soup.
  const age = t - OUT;
  if (t > 5.35 && t < 8) for (let i = 0; i < 40; i++) { if ((i % 2 === 1) !== front) continue; const p = (t * (1.3 + .7 * rnd(i + 40)) + rnd(i + 41)) % 1, on = ease(t, 5.35, OUT + .1) * (1 - ease(t, 7, 8)), a = rnd(i + 42) * 6.283; k.bit(POT[0] + Math.cos(a) * 104, POT[1] + 14 + Math.sin(a) * 18 - p * 150 * on, (14 + 30 * rnd(i + 43)) * (1 - p) * on * Math.min(1, p * 6), Math.sin(t * 6 + i) * .14, ...VIOLET[i % 3], 1, 1, rnd(i)); }
  if (age > 0 && age < 2.6) for (let i = front ? 1 : 0; i < 96; i += 2) {
    const old = age - rnd(i + 60) * .34, a = -Math.PI * (.12 + .76 * rnd(i + 61)), food = i % 5 < 2, v = 300 + 560 * rnd(i + 62); if (old < 0) continue;
    if (food) { const x = POT[0] + (rnd(i + 63) - .5) * 120 + Math.cos(a) * v * .62 * old, y = POT[1] + Math.sin(a) * v * 1.25 * old + 620 * old * old; k.bit(x, y, (8 + 13 * rnd(i + 64)) * ease(old, 0, .12), old * (3 + 4 * rnd(i + 65)) * (i % 4 < 2 ? 1 : -1), ...FOOD[(i + (i % 3)) % 5], 1, 2, rnd(i + 66)); }
    else { const life = .8 + .8 * rnd(i + 67), p = old / life; if (p > 1) continue; const d = v * slow(old, 2.4); k.bit(POT[0] + Math.cos(a) * d * 1.15, POT[1] - 20 + Math.sin(a) * d, (20 + 44 * rnd(i + 68)) * Math.sin(Math.PI * Math.min(1, p * .9 + .08)) ** .7, 0, ...VIOLET[i % 3], 1 - ease(p, .75, 1), 0, rnd(i)); }
  }
}

function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), [x, y, s, r, sx, sy] = him(t), late = t - SHOUT;
  const shade = ease(t, 1.3, 1.85) * (1 - ease(t, OUT + .1, 6.3)), dark = .5 * ease(t, 1.3, 2) + .5 * ease(t, 4.3, 4.95) - .3 * ease(t, OUT - .1, 6.4) - .62 * ease(t, 7.2, 8.4), ghost = ease(t, 5.3, OUT) * (1 - ease(t, 7.5, 8.5)), roar = bump(t, 5.35, 6.1, 7, 8.2);
  const laugh = (.5 + .5 * Math.sin(t * 17)) * Math.max(bump(t, 4.85, 5.05, 5.45, 5.65), bump(t, 6.55, SHOUT, 7.5, 8)) + .35 * bump(t, .7, 1, 1.15, 1.4), switch_ = 1 - bump(t, 5.6, 5.7, 5.74, OUT);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ring: late > 0 ? [260, 470, 40 + 900 * (1 - (1 - clamp(late / 1.2)) ** 2), .9 * Math.exp(-late * 2) * (1 - ease(late, .8, 1.2)) * ease(late, 0, .08)] : [0, 0, 0, 0], dark: clamp(dark) * (1 - whole), ghost, roar });
  gl.enable(gl.BLEND);
  if (whole >= 1) return;
  scatter(k, t, false); k.bits(bits);
  k.net(figure, { H: 3, M: 1, cam, res, mid: HOME, face: 1, pose: [x, y, s, (r * Math.PI) / 180], squash: [sx * (1 - .012 * laugh), sy * (1 + .018 * laugh)], T: t, env, open: 0, alpha: (1 - whole) * switch_, shade, glow: shade, wisp: bump(t, 5.72, 5.74, 6.3, 6.72), laugh, lit: ghost * .8 });
  scatter(k, t, true); k.bits(bits);
}
function score({ wind, thud, say }: Sounds) {
  for (let i = 0; i < 34; i++) wind(.25 + i * .27 + rnd(i) * .2, .05, { tone: [[0, 1400 + 2200 * rnd(i + 1)], [1, 900]], loud: [[.1, .1 + .1 * rnd(i + 2)]], q: 2 });
  wind(.2, 9.4, { deep: true, kind: "lowpass", tone: [[0, 260], [.5, 170], [.62, 520], [1, 240]], loud: [[.1, .3], [.5, .14], [.64, .6], [.95, .06]] });
  wind(1.35, .8, { kind: "lowpass", tone: [[0, 900], [1, 130]], loud: [[.4, .4]] });
  for (const [at, pan] of [[2.4, .5], [3.55, -.5]] as const) wind(at, .75, { tone: [[0, 260], [.5, 620], [1, 240]], loud: [[.5, .34]], q: 3, pan: [-pan, pan] });
  wind(5.2, .75, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 560]], loud: [[.92, 1.6]] });
  thud(OUT, 130, 38, 1, 1); wind(OUT, 1.6, { kind: "lowpass", tone: [[0, 2600], [.3, 1100], [1, 240]], loud: [[.05, .55], [.5, .2]] });
  thud(SHOUT, 96, 30, 1.2, .9); for (let i = 0; i < 5; i++) thud(7.35 + i * .13 + rnd(i) * .08, 300 + 160 * rnd(i + 4), 150, .09, .2);
  say(94, 4.95, .4, .8); say(94, SHOUT - .1, .9, .95);
}
export const gengar: Movie = roomier({ end: END, card: CARD, art: ART, top: 126, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [94], net: [64, 70], programs: { land: LAND, figure: FIGURE, bits: BITS }, paint, score }, 0.55);
