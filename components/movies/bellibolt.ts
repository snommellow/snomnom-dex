// Iono's Bellibolt ex, Journey Together 183. A frog that makes light when somebody presses its belly, and somebody who likes to press it.
// The light goes out in the middle of the show: the screen is dark, everything is dark. So Iono takes Bellibolt in both arms and squeezes. The belly gives way, a little light comes on in it, the screen flickers - and it is dark again. Once more. And then with all the strength there is: it swells up, and all the light of Paldea comes out of its belly at once, with stars in it. The show goes on, and Bellibolt still wobbles.
// Both of them, the screen and every star are taken out of the painting.
import { bump, clamp, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { ringing } from "./ringing";
import type { Cell } from "./strip";
import { figuresOf, piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const OFF = 1.35, ONE = 2.4, TWO = 3.95, DEEP = 5.35, ALL = 6.45, STILL = END - 1.95;
/** How hard it is squeezed. Over 0 it gives way; afterwards it wobbles like a jelly. */
const SQUEEZE = path(soften([[0, 0], [ONE - .45, 0], [ONE - .3, -.12], [ONE, .62], [ONE + .22, .62], [ONE + .45, 0], [TWO - .5, 0], [TWO - .32, -.18], [TWO, .84], [TWO + .28, .84], [TWO + .5, 0], [DEEP - .1, 0], [DEEP + .3, .5], [ALL - .3, 1.18], [ALL - .02, 1.3], [ALL + .16, -.55], [ALL + .5, .1], [ALL + 1, 0], [END, 0]], .07));
const wobble = (t: number) => [[ONE + .3, .5], [TWO + .36, .75], [ALL + .06, 1.5]].reduce((sum, [a, how]) => { const s = t - a; return s > 0 ? sum + how * Math.sin(s * 15) * Math.exp(-s * 2.5) * Math.min(1, s * 9) : sum; }, 0);
/** How much light there is, from its belly. It stutters while there is not enough. */
const power = (t: number) => { const stutter = .86 + .14 * Math.sin(t * 19) * Math.sin(t * 8.7); const one = bump(t, ONE - .3, ONE + .06, ONE + .3, ONE + .85) * .42 * stutter, two = bump(t, TWO - .2, TWO + .04, TWO + .42, TWO + 1.05) * .66 * (.86 + .14 * stutter), deep = ease(t, DEEP, ALL - .1) * .55 * (1 - ease(t, ALL - .05, ALL + .02)); return Math.max(one, two, deep, ease(t, ALL - .04, ALL + .08)); };
const off = (t: number) => ease(t, OFF, OFF + .5) * (1 - ease(t, ALL, ALL + .35));
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 300, 451, 386], [OFF + .4, 262, 455, 386], [ONE, 262, 500, 372], [TWO, 258, 480, 386], [DEEP + .2, 262, 505, 380], [ALL - .05, 292, 560, 330], [ALL + .45, 270, 440, 386], [ALL + 1.6, 256, 330, 386], [STILL, 300, 451, 386]], .32)
  : soften([[.95, 367, 370, 650], [OFF + .4, 365, 385, 650], [ONE, 350, 485, 640], [TWO, 355, 460, 645], [DEEP + .2, 350, 480, 620], [ALL - .05, 355, 540, 520], [ALL + .45, 367, 420, 656], [ALL + 1.6, 367, 235, 652], [STILL, 367, 370, 650]], .32));

/** `on_`: how dark it is, how much light its belly gives, how far that has come, the screen. */
const LIGHTS = `uniform vec4 on_; const vec2 LAMP=vec2(372.,640.);
vec3 night(vec3 c, vec2 p, float self){ float l=dot(c,vec3(.3,.5,.2)), d=length((p-LAMP)*vec2(1.,.92)); vec3 n=mix(vec3(l),c,.55)*vec3(.135,.115,.31)+vec3(.014,.008,.040); float reach=on_.y*exp(-d/(120.+330.*on_.y)); float k=on_.x*(1.-clamp(reach*1.5,0.,1.))*(1.-self); vec3 v=mix(c,n,k); v+=c*vec3(1.,.86,.34)*reach*on_.x*.62; float R=exp(-pow((d-on_.z)/90.,2.)); return v+(c*.8+.10)*vec3(1.,.93,.55)*R*step(.5,on_.z)*exp(-on_.z/620.); }`;
const LANDS = landOf(CARD, 30, `${LIGHTS} uniform float show_;`, `vec3 c=land(p); vec3 v=night(c,p,0.);
  /* The screen: nothing but a grey shimmer while there is no light, lines that jump, and then the show */
  float e1=210.-.385*(p.x-75.)-p.y, e2=210.+1.625*(p.x-75.)-p.y, in_=smoothstep(-2.,3.,min(e1,e2/1.9)); if(in_>0.){ float line=.5+.5*sin(p.y*1.7+p.x*.65), roll=fract((p.y+p.x*.385)*.004-T*.55), jump=(ns(vec2(floor((p.y+p.x*.385)*.22),T*17.))-.5)*30.*(1.-show_)*on_.x; vec3 w=land(p+vec2(jump,-.385*jump)*step(p.x+jump,520.)); float g=ns(p*.35+vec2(T*41.,T*-33.)); vec3 dead=vec3(.050,.045,.10)+vec3(.10,.11,.17)*g*(.35+.65*line)*(.5+.5*smoothstep(.1,.0,abs(roll-.5)-.05)); vec3 live=w*(1.+.10*(line-.5)*on_.x)*mix(1.,1.12,show_*on_.x); v=mix(v,mix(dead,live,show_),in_*clamp(on_.x*1.6,0.,1.)); }
  return v;`, "vec3(.94,.80,.52)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2040, 3360], BEL: Cell = { part: [0, 0, 1282, 1793], at: [46.5, 72.3], s: 1.95 }, IONO: Cell = { part: [0, 1799, 1402, 1557], at: [30, 243.5], s: 2.08 };
/** `move`: how hard it is squeezed, how it wobbles, breath. What lies at the edge of the picture stays there. */
const SOFT = figuresOf(SHEET, `float q=move.x, jig=move.y, edge=smoothstep(704.,560.,g.x), belly=spot(g,vec2(372.,620.),vec2(400.,330.));
  if(who<.5){ /* Soft all through: pressed in at the side, it goes up and out */
    p.x+=q*24.*smoothstep(560.,140.,g.x)*smoothstep(330.,560.,g.y); p.y-=q*36.*smoothstep(760.,300.,g.y); p.x+=(g.x-400.)*q*-.035*edge; vec2 b=g-vec2(400.,470.); p+=b*q*.10*spot(g,vec2(400.,440.),vec2(230.,150.))*vec2(edge,1.);
    p.x+=jig*edge*(9.*sin(g.y*.011+.6)+4.*sin(g.y*.021)); p.y+=jig*(7.*sin(g.x*.010+1.)+5.*belly); p.y-=move.z*4.*smoothstep(760.,250.,g.y); }
  else { float in_=smoothstep(30.,110.,g.x), arm=smoothstep(600.,680.,g.y+.12*(g.x-200.))*smoothstep(170.,300.,g.x); /* Iono: the head goes in to the cheek, the arm pulls tight */
    vec2 n=turn(g,vec2(100.,560.),.075*q*smoothstep(600.,470.,g.y)); p=mix(p,n,in_*(1.-arm)); p.x+=20.*q*in_*(1.-arm)*smoothstep(760.,420.,g.y); p.y+=9.*q*in_*(1.-arm)*smoothstep(620.,480.,g.y);
    p.y-=(20.*q)*arm*spot(g,vec2(360.,720.),vec2(300.,190.)); p.y+=17.*q*spot(g,vec2(530.,610.),vec2(170.,130.)); p.x-=13.*q*spot(g,vec2(530.,640.),vec2(170.,160.));
    p.y+=jig*(4.*in_+5.*arm)*.55; p.x+=jig*edge*in_*3.; p.y-=move.z*3.*in_*smoothstep(700.,400.,g.y);
    /* and the ends of the hair and the bow come after */ p.x+=in_*smoothstep(400.,270.,g.y)*(5.*move.w+3.*jig); }`,
  `if(who<.5){ float d=length((own-vec2(372.,640.))*vec2(1.,.95)), yellow=smoothstep(.25,.5,min(b.r,b.g)-b.b)*smoothstep(.55,.8,b.r), bulb=smoothstep(150.,128.,d), up=on_.y; vec3 lit=night(b,w,0.); vec3 self=b*mix(vec3(.34,.27,.36),vec3(1.12),clamp(up*1.7,0.,1.)); b=mix(lit,mix(lit,self,on_.x),max(bulb*max(yellow,smoothstep(.7,.95,min(b.r,min(b.g,b.b)))),yellow*step(g_(own),0.)*.9*up)); /* The whole belly glows from inside */ float in_=smoothstep(300.,60.,length((own-vec2(360.,560.))*vec2(1.,.95))); b+=(b*1.2+.05)*vec3(1.,.80,.26)*in_*up*on_.x*.62; b+=vec3(1.,.93,.45)*exp(-d*d/16000.)*up*on_.x*.45; }
  else b=night(b,w,0.);`, `${LIGHTS} float g_(vec2 p){ return p.y-330.; }`);
const STARS = piecesOf(256, 4, [1024, 512]);
/** The stars of the card: where, how large, which. They stay where they are when all the others have gone by. */
const PAINTED = [[552, 745, 110.5, 0], [620, 583, 63.1, 1], [503.1, 565.9, 33.8, 2], [647.9, 306.1, 40.1, 3], [618, 262, 21, 4], [652, 440, 21, 5]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k), s = t - ALL;
  const q = SQUEEZE(t)[0] * env, w = wobble(t) * env, dark = off(t) * .97, up = power(t), breath = env * Math.sin(t * 2.1), on_ = [dark, t > ALL + 2.6 ? 0 : up, s < 0 ? 0 : 60 + 900 * slow(s, .9), 0];
  const show = clamp((up - .30) * 2.4) * (up < .9 ? (Math.sin(t * 27) + Math.sin(t * 41) > -.7 ? 1 : .25) : 1);
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, on_, show_: show });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  const star = (x: number, y: number, size: number, turn: number, kind: number, a: number) => piece(k, x, y, size, turn, 0, kind, a * gone);
  /* Stars that come out of the belly: a few, some more, and then all there are */
  const pop = (at: number, n: number, far: number, seed: number, front: boolean, big = 1) => { const age = t - at; if (age < 0) return; for (let i = 0; i < n; i++) { if ((i % 3 > 0) !== front) continue; const late = .16 * rnd(i + seed), life = .75 + 1.25 * rnd(i + seed + 1), a = age - late; if (a < 0 || a > life) continue; const way = 6.283 * (i / n) + .5 * rnd(i + seed + 2), d = 70 + slow(a, 2.4) * far * (.7 + 1.9 * rnd(i + seed + 3)), p = a / life, kind = i % 6; star(368 + Math.cos(way) * d, 610 + Math.sin(way) * d * 1.08 + 46 * a * a, (kind === 0 ? 92 : kind < 4 ? 58 : 40) * big * (.6 + .7 * rnd(i + seed + 4)) * ease(a, 0, .12) * (1 - .55 * p) * (.86 + .14 * Math.sin(t * 13 + i * 2)), way * .4 + a * (rnd(i) - .5) * 1.8, kind, 1 - ease(p, .6, 1)); } };
  pop(ONE - .04, 9, 190, 10, false, .6); pop(TWO - .04, 20, 280, 60, false, .8); pop(ALL, 110, 560, 120, false); ready();
  if (s > 0) { dab(372, 600, 520, 0, [1, .95, .60], .75 * Math.exp(-s * 2.2) * gone, 2); layDabs(k, "dabs"); }

  const hair = env * Math.sin(t * 2.4 + 1), who = ({ part, at, s: z }: Cell, n: number) => { k.net(programs.soft, { H: 5, M: 1, ink: 0, res, cam, T: t, sheet: part, part: [at[0], at[1], part[2] / z, part[3] / z], foot: [367, 872], pose: [0, 0, 1, 0], stretch: [1, 1], move: [q, w, breath, hair * .6], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0, who: n, on_ }); usual(); };
  who(BEL, 0);
  // Light comes out between belly and arm
  if (up * dark > .02 || s > 0) { const l = s < 0 ? up * dark : Math.exp(-s * 1.8); for (let i = 0; i < 12; i++) { const a = i * .5236 + t * .22, L = (150 + 170 * rnd(i + 2)) * (.5 + .8 * l); dab(372 + Math.cos(a) * L * .72, 636 + Math.sin(a) * L * .72, L * .62, a, [1, .92, .48], .34 * l * gone * (.75 + .25 * Math.sin(t * 7 + i * 2)), 2); } dab(372, 636, 200 * (.6 + .5 * l), 0, [1, .94, .55], .55 * l * gone, 2); layDabs(k, "dabs"); }
  who(IONO, 1);

  pop(ONE - .04, 9, 190, 10, true, .6); pop(TWO - .04, 20, 280, 60, true, .8); pop(ALL, 110, 560, 120, true);
  PAINTED.forEach(([x, y, size, kind], i) => { const dim = 1 - ease(t, OFF - .1 + .07 * i, OFF + .3 + .07 * i), again = s < 0 ? 0 : ease(s, .7 + .16 * i, 1.05 + .16 * i), a = Math.max(dim, again), big = again > 0 ? 1 + .6 * Math.sin(Math.PI * clamp((s - .7 - .16 * i) / .6)) : 1; if (a > 0) star(x, y, size * (.4 + .6 * a) * big * (1 + .06 * env * Math.sin(t * 5 + i * 2)), .10 * env * Math.sin(t * 1.3 + i), kind, a); });
  ready(); if (s > 0) { dab(372, 610, 430, 0, [1, .96, .70], .85 * Math.exp(-s * 4) * gone, 2); layDabs(k, "dabs"); }
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the current goes, rubber that is squeezed, a hum that rises, and little bells for the stars. */
function score(sounds: Sounds) {
  const { wind, thud, say, make } = sounds, ring = ringing(sounds);
  const hum = (at: number, long: number, from: number, to: number, how: number) => make(at, (rate) => { let a = 0; return Float32Array.from({ length: Math.floor(rate * long) }, (_, n) => { const p = n / rate / long, f = from + (to - from) * p * p; a += 6.283 * f / rate; return Math.min(1, p / .08) * Math.min(1, (1 - p) / .12) * (Math.sin(a) + .4 * Math.sin(2 * a) + .18 * Math.sin(3 * a)); }); }, how);
  const rubber = (at: number, long: number, how: number) => make(at, (rate) => { let a = 0; return Float32Array.from({ length: Math.floor(rate * long) }, (_, n) => { const s = n / rate, p = s / long, f = 150 + 70 * Math.sin(p * 3.1) + 9 * Math.sin(s * 95); a += 6.283 * f / rate; const x = Math.sin(a + 1.6 * Math.sin(a * .5)); return Math.sin(Math.PI * p) ** .7 * x * (.6 + .4 * Math.sin(s * 210)); }); }, how, -.1);
  hum(OFF - .1, .8, 190, 42, .10); thud(OFF + .02, 90, 40, .3, .3);
  rubber(ONE - .3, .45, .09); hum(ONE - .15, .95, 90, 150, .07); thud(ONE + .42, 160, 70, .22, .22);
  rubber(TWO - .34, .55, .11); hum(TWO - .2, 1.2, 100, 210, .085); thud(TWO + .48, 170, 70, .25, .28);
  rubber(DEEP, .55, .08); rubber(DEEP + .5, .6, .11); hum(DEEP, ALL - DEEP, 90, 330, .11); wind(DEEP, ALL - DEEP, { kind: "bandpass", tone: [[0, 400], [1, 1500]], loud: [[.6, .1], [.98, .3]] });
  say(939, ALL - .04, .95, 1); thud(ALL, 120, 38, .9, .8); wind(ALL, 2.2, { deep: true, tone: [[0, 380], [.3, 180], [1, 70]], loud: [[.05, .6], [.35, .3], [.8, .08]] });
  const bells = [1047, 1319, 1568, 2093, 1760, 2637]; for (let i = 0; i < 4; i++) ring(ONE + .05 + .08 * i, bells[i], .04, .5, rnd(i) - .5); for (let i = 0; i < 7; i++) ring(TWO + .05 + .07 * i, bells[i % 6], .045, .55, rnd(i + 3) * 1.2 - .6); for (let i = 0; i < 20; i++) ring(ALL + .06 + .075 * i, bells[(i * 5) % 6] * (i % 4 === 3 ? 1.5 : 1), .05 * (1 - i / 34), .8, rnd(i + 9) * 1.5 - .75);
  PAINTED.forEach((_, i) => ring(ALL + .85 + .16 * i, bells[5 - i], .035, .7, i % 2 ? .4 : -.4)); wind(ALL + .2, 2.6, { kind: "highpass", tone: [[0, 3200], [1, 4200]], loud: [[.1, .05], [.6, .02]] });
}

export const bellibolt: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .55 * bump(t, ALL, ALL + .04, ALL + .18, ALL + .9), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [939], net: [48, 60], programs: { home: REST, land: LANDS, soft: SOFT, bits: STARS, dabs: DABS }, paint, score };
