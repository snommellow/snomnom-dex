// Tinkaton ex, Paldea Evolved 262. Tinkatink (216), Tinkatuff (217) and this one live in the same cave, painted three times from the same spot. Every blow of a hammer goes through the cave as a wave, and behind it the cave is another one: Tinkaton's takes us back to the first gem, Tinkatink taps it until the blue comes, Tinkatuff jumps, and Tinkaton falls from above into her own.
// The gems and the stars that fly about are cut out of the three cards.
import { bump, clamp, ease, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, landOf, slow, roomier, quicker } from "./hand";
import { drawer, figuresOf, piecesOf, PLACES, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.3, SHEET = [3000, 1560];
/* ---------- When ---------- */
const BACK = 1.72, TAPS = [2.62, 3.08, 3.62], BLUE = 3.62, HOP = 4.78, GOLD = 5.62, FALL = 5.42, HOME = 5.92, ONE = 7.6, TWO = 9.35;
/* ---------- Who: 0 Tinkaton, 1 Tinkatuff, 2 Tinkatink ---------- */
const WHO: Figure[] = [{ sheet: [0, 0, 1110, 1226], part: [149, 30, 555, 613], foot: [360, 632] }, { sheet: [1120, 0, 1200, 1480], part: [213, -120, 600, 740], foot: [390, 590] }, { sheet: [2360, 0, 500, 570], part: [205, 280, 250, 285], foot: [330, 532] }];
/** The blows that change the cave: when, where from, and whose cave it is behind the wave. */
const WAVES = [{ at: BACK, x: 360, y: 640, to: 2 }, { at: BLUE, x: 246, y: 486, to: 1 }, { at: GOLD, x: 390, y: 588, to: 0 }, { at: ONE, x: 360, y: 640, to: 0 }, { at: TWO, x: 360, y: 640, to: 0 }];

const shots = (wide: number) => (wide < 1
  ? [[.95, 366, 440, 330], [1.35, 372, 430, 338], [BACK, 366, 452, 330], [2.2, 338, 440, 262], [3.3, 330, 432, 236], [BLUE, 332, 436, 240], [4.3, 404, 430, 306], [HOP, 408, 410, 318], [GOLD, 404, 452, 312], [HOME, 364, 458, 328], [6.6, 360, 456, 334], [ONE - .25, 364, 430, 338], [ONE, 362, 458, 330], [8.3, 362, 448, 334], [TWO - .3, 366, 410, 344], [TWO, 360, 462, 330], [10.2, 360, 456, 336], [11.3, 364, 452, 342]]
  : [[.95, 362, 400, 520], [1.35, 372, 372, 560], [BACK, 364, 440, 540], [2.2, 342, 424, 430], [3.3, 334, 420, 392], [BLUE, 336, 428, 400], [4.3, 408, 414, 540], [HOP, 414, 392, 570], [GOLD, 404, 452, 520], [HOME, 364, 440, 570], [6.6, 364, 424, 600], [ONE - .25, 366, 390, 616], [ONE, 364, 432, 590], [8.3, 365, 408, 610], [TWO - .3, 368, 346, 650], [TWO, 362, 440, 600], [10.2, 364, 420, 625], [11.3, 368, 410, 640]]);
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => 1.1 * hit(t, BACK, 4) + .16 * (hit(t, TAPS[0], 9) + hit(t, TAPS[1], 9)) + .5 * hit(t, BLUE, 5) + .3 * hit(t, HOP + .36, 7) + 1.2 * hit(t, GOLD, 4) + 1.6 * hit(t, HOME, 3.6) + .9 * hit(t, ONE, 5) + 1.3 * hit(t, TWO, 3.4);

/* ---------- How it is drawn ---------- */
/* How far `p` is from the blow, by the ragged edge of the wave: broken like the crystals there. */
const RING = `uniform vec4 ring;
float facet(float x){ float i=floor(x), f=x-i; return mix(h1(vec2(mod(i,46.),3.)),h1(vec2(mod(i+1.,46.),3.)),f); }
float far(vec2 p){ vec2 d=(p-ring.xy)*vec2(1.,1.08); float a=(atan(d.y,d.x)/6.28319+.5)*46.; return length(d)*(1.+.13*(facet(a)-.5))+(ns(p*.05)-.5)*16.; }`;
const LAND = landOf(CARD, 30, `${PLACES}
${RING}
uniform vec2 turn_; uniform vec3 shade; uniform float glow;`, `
  float d=far(p), in_=step(d,ring.z), w=ring.w*exp(-pow((d-ring.z+34.)/40.,2.)); vec2 q=p-normalize(p-ring.xy+.01)*w*20.;
  float who=in_>.5?turn_.y:turn_.x; vec3 c=place(who,q); float l=dot(c,vec3(.3,.55,.15));
  /* Light wanders over the crystals. */
  float gleam=smoothstep(.62,.9,ns(vec2(p.x*.016+p.y*.01-T*.5,p.y*.012+T*.12))); c+=c*gleam*.34*env;
  /* Her last blow wakes the light in every crystal: what is pale there shines. */
  if(glow>0.){ float far_=smoothstep(0.,120.,ring.w>0.?ring.z-d:999.); c+=c*glow*far_*(.1+.36*smoothstep(.42,.8,l)*(.72+.28*sin(T*5.+h1(floor(p*.03))*6.3))); }
  /* The wave, in the dry brush the cave is painted with: a pale edge, and grains of it that stay behind. */
  if(ring.w>0.){ float e=ring.z-d, dust=h1(floor(p*.9)); c=mix(c,mix(vec3(1.,.95,1.),vec3(.99,.99,.8),ns(p*.02)),ring.w*in_*max(smoothstep(9.,5.,e),step(dust,.62*exp(-e/34.))*.85)); c+=c*w*.35; }
  vec2 g=(p-shade.xy)/vec2(190.,34.); c*=1.-shade.z*exp(-dot(g,g)*1.5);
  return c;`, "vec3(.1,.06,.16)");
const BODY = figuresOf(SHEET, `
  float beat=sin(T*2.1)*live;
  if(who<.5){
    /* Her hair is heavier than she is: it comes after. */
    float l=spot(g,vec2(205.,520.),vec2(110.,150.)), r=spot(g,vec2(530.,520.),vec2(95.,170.));
    p.x+=(l*sin(T*1.8)+r*sin(T*1.8+.8))*4.*live-l*move.z*16.+r*move.z*16.; p.y-=(l+r)*move.z*20.;
    float bow=spot(g,vec2(372.,280.),vec2(95.,60.)); p.y+=bow*(beat*2.5-move.z*12.); p.y-=(632.-g.y)*.008*beat;
    float hand=spot(g,vec2(470.,545.),vec2(85.,70.)); p=turn(p,vec2(415.,520.),hand*(.12*sin(T*2.6)*live-.3*move.y));
    p.x+=move.x*max(0.,632.-g.y)*smoothstep(632.,300.,g.y);
  } else if(who<1.5){
    float tail=smoothstep(500.,545.,g.x)*smoothstep(330.,430.,g.y)*smoothstep(500.,470.,g.y); p.x+=tail*(sin(T*3.)*4.*live+move.z*12.); p.y-=tail*(move.z*22.+beat*3.);
    float skirt=spot(g,vec2(478.,545.),vec2(40.,26.)); p.y-=skirt*(move.z*14.+beat*2.);
    p.y-=(590.-g.y)*.012*beat; p.x+=move.x*max(0.,590.-g.y)*smoothstep(590.,430.,g.y);
  } else {
    p.y-=(532.-g.y)*.02*beat; float bun=spot(g,vec2(302.,326.),vec2(34.,30.)); p=turn(p,vec2(312.,350.),bun*(.12*sin(T*3.1)*live-.5*move.z));
    p=turn(p,vec2(350.,525.),move.x*smoothstep(525.,455.,g.y)); }`, `
  if(ring.w>0.) a*=side>0.?step(far(w),ring.z):side<0.?step(ring.z,far(w)):1.;
  float gleam=smoothstep(.62,.9,ns(vec2(w.x*.016+w.y*.01-T*.5,w.y*.012+T*.12))); b+=b*gleam*.16*live;`, `uniform float side; ${RING}`);

/* ---------- What flies about ---------- */
const GEMS = [0, 1, 2, 3, 4, 5, 6, 7, 11];
const gem = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a: number, light = 1) => { const f = .72 + .28 * Math.cos(over); k.bit(x, y, size, turn, light, light, light, a, kind, f); };
const star = (k: Kit, x: number, y: number, size: number, a: number, kind = 9) => k.bit(x, y, size, 0, 1.28, 1.24, 1.12, a, kind, 1);
/** Gems and stars from where a hammer has hit. */
function burst(k: Kit, t: number, at: number, x: number, y: number, n: number, force: number, size: number, seed: number, front: boolean) {
  const age = t - at; if (age < 0 || age > 1.9) return;
  for (let i = front ? 1 : 0; i < n; i += 2) {
    const life = .7 + 1.1 * rnd(i + seed); if (age > life) continue;
    const p = age / life, a = -Math.PI * (.04 + .92 * rnd(i + seed + 1)), v = force * (.45 + .75 * rnd(i + seed + 2)), far = v * slow(age, 2), X = x + Math.cos(a) * (12 + far), Y = y + Math.sin(a) * far * .9 + force * .85 * age * age, s = size * (.55 + .8 * rnd(i + seed + 3)) * ease(age, 0, .05) * (1 - ease(p, .8, 1));
    if (i % 5 < 3) gem(k, X, Y, s, i + age * (rnd(i + 4) - .5) * 11, age * 9 + i, GEMS[(i * 7 + seed) % 9], 1); else star(k, X, Y - 30 * age, s * 1.25 * (.75 + .25 * Math.sin(t * 17 + i)), 1 - ease(p, .6, 1), 8 + i % 3);
  }
}
/** The stars the cave glitters with, where they are painted, for each of the three. */
const GLITTER = [[[557, 257], [571, 308], [455, 150], [482, 316], [604, 748], [168, 806], [92, 640], [600, 600], [250, 330], [120, 430]], [[600, 545], [530, 655], [380, 690], [160, 300], [640, 330], [96, 700], [470, 700]], [[424, 408], [488, 370], [458, 445], [512, 350], [600, 510], [500, 520], [655, 560], [120, 500], [330, 690]]];

function paint(k: Kit, t: number) {
  const { gl, res, programs } = k, cam = k.cam, { env, vel, whole, ink, sheen } = frame(t, END, k.shot); gl.disable(gl.BLEND);
  const n = WAVES.findLastIndex(({ at }) => t >= at), wave = WAVES[Math.max(n, 0)], age = n < 0 ? -1 : t - wave.at, runs = age >= 0 && age < .75, was = n < 1 ? 0 : WAVES[n - 1].to, is = n < 0 ? 0 : wave.to;
  const ring = [wave.x, wave.y, runs ? 30 + 1500 * age + 500 * age * age : 9000, runs ? (wave.at === ONE ? .6 : 1) * (1 - ease(age, .55, .75)) : 0], falls = clamp((t - FALL) / (HOME - FALL));
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ring, turn_: runs ? [was, is] : [is, is], shade: [360, 632, t > GOLD && t < HOME + .3 ? .5 * ease(t, FALL, HOME) * (1 - ease(t, HOME, HOME + .3)) : 0], glow: t > TWO ? Math.exp(-Math.max(0, t - TWO - .5) * .9) * (1 - ease(t, 10.9, 12)) : 0 });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const draw = drawer(k, "body", WHO, { T: t, live: env, ring, ink, side: 0, alpha: 1 - whole });
  const fly = (front: boolean) => {
    k.clear();
    // Dust in the light, and what glitters.
    const [cx, cy, cw] = cam, tall = cw * res[1] / res[0];
    for (let i = front ? 1 : 0; i < 44; i += 2) { const p = (t * (.09 + .08 * rnd(i)) + rnd(i + 1)) % 1, X = ((rnd(i + 2) * 900 - cx * .6) % (cw * 1.2) + cw * 1.2) % (cw * 1.2) - cw * .6; star(k, cx + X + Math.sin(t + i) * 8, cy + (.55 - p * 1.1) * tall, (2.6 + 3.4 * rnd(i + 5)) * (.6 + .4 * Math.sin(t * 6 + i)), .9 * Math.sin(p * Math.PI) * env, 10); }
    if (!front) { burst(k, t, BACK, 360, 640, 60, 760, 13, 10, front); burst(k, t, TAPS[0], 246, 486, 14, 330, 7, 90, front); burst(k, t, TAPS[1], 246, 486, 22, 400, 8, 130, front); burst(k, t, BLUE, 246, 486, 50, 640, 11, 170, front); burst(k, t, HOP + .36, 390, 588, 26, 480, 10, 240, front); burst(k, t, GOLD, 390, 588, 70, 860, 15, 300, front); burst(k, t, HOME, 360, 640, 70, 860, 15, 400, front); burst(k, t, ONE, 360, 640, 44, 700, 13, 700, front); burst(k, t, TWO, 360, 640, 130, 1150, 19, 800, front); }
    else {
      (GLITTER[is] ?? []).forEach(([x, y], i) => { const all = t > TWO ? ease(t, TWO + .15 + .05 * i, TWO + .3 + .05 * i) * (1 - ease(t, TWO + 1.1, TWO + 2)) * (.8 + .2 * Math.sin(t * 9 + i)) : 0, on = Math.max(all * 1.25, Math.max(0, Math.sin(t * 2.6 + i * 2.3)) ** 5 * ease(age < 0 ? 1 : age, .35, .6)) * env; if (on > .03) star(k, x, y, 9 + 17 * on, on, 8 + i % 2); });
      burst(k, t, BACK, 360, 640, 60, 760, 16, 10, front); burst(k, t, TAPS[0], 246, 486, 14, 330, 8, 90, front); burst(k, t, TAPS[1], 246, 486, 22, 400, 9, 130, front); burst(k, t, BLUE, 246, 486, 50, 640, 13, 170, front); burst(k, t, HOP + .36, 390, 588, 26, 480, 11, 240, front); burst(k, t, GOLD, 390, 588, 70, 860, 18, 300, front); burst(k, t, HOME, 360, 640, 70, 860, 18, 400, front); burst(k, t, ONE, 360, 640, 44, 700, 15, 700, front); burst(k, t, TWO, 360, 640, 130, 1150, 24, 800, front);
      // After she has landed it rains stars for a while.
      if (t > TWO) for (let i = 0; i < 64; i++) { const born = TWO + .15 + 1.1 * rnd(i + 600), a = t - born, life = 1.5 + rnd(i + 601); if (a < 0 || a > life) continue; const p = a / life; star(k, 50 + 640 * rnd(i + 602) + Math.sin(a * 2 + i) * 10, 110 + 380 * rnd(i + 603) + 120 * a, (6 + 13 * rnd(i + 604) ** 2) * (.7 + .3 * Math.sin(t * 9 + i)), ease(p, 0, .15) * (1 - ease(p, .6, 1)), 8 + i % 3); }
    }
    // When she goes up for the last one, the gems on the ground come up after her, and the blow throws them out.
    if (t > TWO - .95 && t < TWO + 1.3) for (let i = front ? 1 : 0; i < 54; i += 2) { const up = ease(t, TWO - .95 + .25 * rnd(i + 900), TWO - .15), off = Math.max(0, t - TWO), x = 60 + 620 * rnd(i + 901), y = 650 + 60 * rnd(i + 902) - up * (40 + 210 * rnd(i + 903)), a = Math.atan2(y - 660, x - 360), d = 900 * (.5 + .7 * rnd(i + 904)) * slow(off, 2.2); gem(k, x + Math.cos(a) * d + 3 * Math.sin(t * 9 + i) * up, y + Math.sin(a) * d + 420 * off * off, (front ? 15 : 11) * (.5 + .8 * rnd(i + 905)) * ease(up, 0, .25) * (1 - ease(off, .7, 1.25)), i + up * 1.4 + off * 6, up * 3 + off * 9 + i, GEMS[i % 9], 1); }
    k.set(programs.bits, { F: 5, open: 0 }); k.bits(programs.bits);
  };
  fly(false);
  const show = (who: number, side: number) => {
    if (who === 0) {
      if (t > 4) { if (t < GOLD) return; const y = -900 * (1 - falls ** 1.7), sit = bump(t, HOME - .01, HOME + .07, HOME + .1, HOME + .5), hop = bump(t, ONE - .46, ONE - .17, ONE - .12, ONE), high = bump(t, TWO - .8, TWO - .3, TWO - .17, TWO), low = bump(t, ONE - .68, ONE - .5, ONE - .46, ONE - .34) + 1.7 * bump(t, TWO - 1.25, TWO - .9, TWO - .84, TWO - .68) + bump(t, ONE - .01, ONE + .05, ONE + .08, ONE + .4) + 1.6 * bump(t, TWO - .01, TWO + .05, TWO + .1, TWO + .55), roar = .6 * bump(t, 6.3, 6.5, 6.6, 6.9) + bump(t, TWO + .35, TWO + .65, TWO + 1, TWO + 1.6) + .9 * hop + 1.2 * high; draw(0, { side, pose: [0, y - 44 * hop - 80 * high, 1, 0], stretch: [1 + .1 * sit + .06 * low - .03 * (hop + high) - .05 * (1 - falls) * (falls > 0 ? 1 : 0), 1 - .12 * sit - .08 * low + .05 * (hop + high) + .07 * ease(falls, 0, .3) * (1 - ease(falls, .9, 1)) + .02 * roar], move: [.05 * roar + .04 * high, roar, .8 * bump(t, ONE - .12, ONE - .04, ONE, ONE + .4) + 1.2 * bump(t, TWO - .17, TWO - .04, TWO, TWO + .6) - .3 * low + (falls < 1 ? falls : 0) + .9 * bump(t, HOME, HOME + .03, HOME + .06, HOME + .6) - .5 * sit, 0] }); return; }
      const up = bump(t, 1.2, 1.5, 1.56, BACK), low = bump(t, 1.02, 1.17, 1.2, 1.32) + bump(t, BACK - .01, BACK + .05, BACK + .08, BACK + .4); draw(0, { side, pose: [0, -74 * up, 1, 0], stretch: [1 + .06 * low - .03 * up, 1 - .08 * low + .05 * up], move: [.12 * up, up, .8 * bump(t, 1.5, 1.6, BACK, BACK + .4) - .3 * low, 0] });
    } else if (who === 1) {
      const wind = bump(t, 4.2, 4.6, HOP + .02, HOP + .3), one = clamp((t - HOP) / .36), two = clamp((t - 5.2) / (GOLD - 5.2)), y = -64 * 4 * one * (1 - one) - 92 * 4 * two * (1 - two), low = bump(t, HOP - .2, HOP - .05, HOP - .02, HOP + .06) + .8 * bump(t, HOP + .35, HOP + .41, 5.16, 5.24) + bump(t, GOLD - .01, GOLD + .05, GOLD + .08, GOLD + .3), air = (one > 0 && one < 1 ? Math.sin(one * Math.PI) : 0) + (two > 0 && two < 1 ? Math.sin(two * Math.PI) : 0);
      draw(1, { side, pose: [0, y, 1, 0], stretch: [1 + .08 * low - .04 * air, 1 - .1 * low + .06 * air], move: [.1 * wind + .1 * air + .012 * Math.sin(t * 34) * bump(t, 4.35, 4.6, HOP - .1, HOP), 0, two > .5 && two < 1 ? 1 : one > .5 && one < 1 ? .8 : -.3 * low, 0] });
    } else {
      // Up with the little hammer, and down on the gem.
      const lift = TAPS.reduce((sum, at, i) => sum + (i === 2 ? 1.5 : 1) * (bump(t, at - .3, at - .1, at - .08, at) * .17 - bump(t, at - .05, at, at + .04, at + .17) * .24), 0), low = TAPS.reduce((sum, at) => sum + bump(t, at - .02, at + .02, at + .04, at + .2), 0), hop = clamp((t - BLUE + .28) / .28);
      draw(2, { side, pose: [0, -46 * 4 * hop * (1 - hop), 1, 0], stretch: [1 + .06 * low, 1 - .07 * low], move: [lift, 0, low, 0] });
    }
  };
  if (runs && was !== is) { show(was, -1); show(is, 1); } else show(is, 0);
  fly(true);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const ring = (at: number, how: number, high: number) => { for (const [i, f] of [1, 2.76, 5.4].entries()) wind(at, 1.1 - .25 * i, { kind: "bandpass", tone: [[0, high * f], [1, high * f * .985]], loud: [[.01, how * (1 - .28 * i)], [.25, how * .3], [.8, .02]], q: 34 }); };
  const chips = (at: number, how: number) => { for (let i = 0; i < 7; i++) wind(at + .06 + .5 * rnd(i + at), .1, { kind: "bandpass", tone: [[0, 3200 + 3600 * rnd(i + 2)], [1, 3000 + 3000 * rnd(i + 2)]], loud: [[.05, how * (.5 + .5 * rnd(i))]], q: 16 }); };
  wind(1.15, .5, { kind: "bandpass", tone: [[0, 260], [1, 1100]], loud: [[.8, .3]], q: 1 }); say(959, 1.1, .6, 1);
  thud(BACK, 120, 34, 1, 1); ring(BACK, .5, 420); wind(BACK, 1, { deep: true, kind: "lowpass", tone: [[0, 1800], [1, 160]], loud: [[.03, 1.2], [.4, .4]] }); chips(BACK, .2);
  say(957, 2.2, .5, 1); TAPS.forEach((at, i) => { thud(at, 260, 120, .12, .25 + .12 * i); ring(at, .2 + .1 * i, 1050); chips(at, .12 + .05 * i); }); wind(BLUE, .9, { kind: "lowpass", tone: [[0, 2600], [1, 260]], loud: [[.05, .5], [.5, .2]], pan: [-.4, .5] });
  say(958, 4.15, .6, 1); thud(HOP + .36, 150, 60, .4, .6); ring(HOP + .36, .2, 620); wind(5.2, .4, { kind: "bandpass", tone: [[0, 400], [1, 1500]], loud: [[.7, .3]], q: 1 });
  thud(GOLD, 125, 36, .9, 1); ring(GOLD, .46, 520); chips(GOLD, .22); wind(GOLD, 1, { deep: true, kind: "lowpass", tone: [[0, 2000], [1, 160]], loud: [[.03, 1.1], [.4, .4]] });
  wind(FALL, HOME - FALL, { kind: "bandpass", tone: [[0, 1900], [1, 500]], loud: [[.8, .34]], q: 1.2 }); thud(HOME, 98, 25, 1.5, 1.25); ring(HOME, .62, 360); chips(HOME, .3); wind(HOME, 1.7, { deep: true, kind: "lowpass", tone: [[0, 1600], [.3, 500], [1, 90]], loud: [[.02, 1.8], [.35, .7]] }); say(959, 6.35, .6, 1.05);
  thud(ONE, 120, 36, .9, .8); ring(ONE, .42, 420); chips(ONE, .2); wind(TWO - 1.2, 1.05, { kind: "bandpass", tone: [[0, 180], [1, 1000]], loud: [[.85, .34]], q: 1 });
  thud(TWO, 92, 22, 1.8, 1.4); ring(TWO, .7, 310); ring(TWO + .05, .3, 620); chips(TWO, .34); chips(TWO + .4, .2); wind(TWO, 2, { deep: true, kind: "lowpass", tone: [[0, 1700], [.3, 500], [1, 90]], loud: [[.02, 1.9], [.35, .7]] }); say(959, TWO + .35, .95, 1);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const tinkatonEx: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 122, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, flow: 6 }, voices: [957, 958, 959], net: [48, 56], programs: { land: LAND, body: BODY, bits: piecesOf(128, 8, [1024, 256]) }, paint, score }, 0.65), 1.75, 5.55, 1);
