// Fuecoco, Paldea Evolved 201. It sits in the backpack in the cart and hums to itself, and when Fuecoco likes its song it sings louder. So loud that the shelf hears it: one bag of chips falls on its head, and then the whole top shelf comes down. It ducks into the bag. When all is quiet the crest looks out, then the eyes, and up it comes again, with its apple, and sings on as if nothing had been. One last bag was still to come.
// What falls is what stands on the shelves of the card.
import { bump, ease, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11, MID = [420, 400], HUM = [1.05, 1.45], LOUD = 1.95, BONK = 2.7, DOWN = 2.77, RAIN = 3, STILL = 5.4, UP = 6.55, LAST = 7.25;
const TOP = 268;
/** Blows on the cart: when, and how hard. */
const BLOWS: number[][] = [[BONK, .5], ...Array.from({ length: 9 }, (_, i) => [RAIN + .2 + i * .25, .55 + .45 * Math.sin((i + 1) / 10 * Math.PI)]), [UP, .7], [LAST, .5]];
const jig = (t: number) => BLOWS.reduce((s, [at, how]) => (t > at ? s + how * Math.exp(-(t - at) * 7) * Math.sin((t - at) * 26) : s), 0);
const SHOP = `uniform vec4 ring; uniform float jig, fright;
/* The cart and what is in it give a little when something lands there. */
float cartAt(vec2 p){ vec2 d=(p-vec2(390.,540.))/vec2(290.,190.); return smoothstep(1.,.45,length(d)); }`;
const LAND = landOf(CARD, 30, SHOP, `
  vec2 q=p; q.y-=cartAt(p)*jig*6.;
  /* What hangs, swings: the red banner, the bag on its hook, the round sign. */
  float a=smoothstep(426.,438.,p.x)*smoothstep(484.,472.,p.x)*smoothstep(40.,235.,p.y)*smoothstep(262.,236.,p.y); q.x+=a*6.*(sin(T*2.3)*env+ring.w*2.*sin(T*17.)); vec2 h=p-vec2(118.,102.); float g=smoothstep(95.,40.,length(h-vec2(0.,50.))); float w1=g*(.035*sin(T*2.6+1.)*env+.06*ring.w*sin(T*19.)); q+=vec2(-h.y,h.x)*w1;
  /* The song goes along the shelves, and everything on them hops. */
  vec2 v=p-ring.xy; float far=length(v), r=ring.w*exp(-pow((far-ring.z)/60.,2.)); float shelf=smoothstep(470.,420.,p.y)*smoothstep(560.,520.,p.x); q.y+=shelf*r*9.; q.x+=shelf*r*3.*sin(p.x*.12);
  /* Who does the shopping looks up. */
  float who=smoothstep(530.,590.,p.x)*smoothstep(430.,330.,p.y); q.y+=who*(1.5*sin(T*1.7)*env+6.*fright); q.x+=who*2.*sin(T*1.3)*env;
  vec3 c=land(q); c+=c*r*shelf*.14;
  return c;`, "vec3(.10,.12,.10)");
const HIM: Shader = figureOf([308, 257, 198, 227], `uniform vec4 pose2; uniform float crest, tilt; ${SHOP}`, `
  float up=clamp((476.-b.y)/215.,0.,1.); p.y+=cartAt(vec2(420.,470.))*jig*6.; p=turn(p,vec2(440.,470.),tilt*up); p.y=476.-(476.-p.y)*(1.+pose2.z); p.x=430.+(p.x-430.)*(1.-pose2.z*.55);
  float c1=smoothstep(325.,290.,b.y)*smoothstep(402.,414.,b.x); p=turn(p,vec2(436.,328.),c1*crest); p+=pose2.xy; `, `
  /* The edge of the bag it goes down behind. */
  float k=w.x<412.?.0058:.0025, rim=474.5-k*(w.x-412.)*(w.x-412.), d=clamp(pose2.y/30.,0.,1.); if(w.x>356.) c.a*=mix(1.,smoothstep(1.,-1.,w.y-rim),step(.02,d)); else c.a*=mix(1.,smoothstep(476.,472.,w.y),step(.3,d));
  c.rgb*=1.-.45*smoothstep(-60.,10.,w.y-rim)*d;`);

/** How far down in the bag it is: 0 is as on the card. */
const deep = path([[0, 0], [DOWN, 0], [DOWN + .34, 226], [STILL, 226], [STILL + .3, 156], [STILL + .62, 156], [STILL + .9, 100], [UP - .14, 100], [UP - .03, 116], [UP + .14, 0], [END, 0]]);
const aside = (t: number) => 22 * ease(t, DOWN, DOWN + .12) * (1 - ease(t, UP - .02, UP + .14));
const sing = (t: number) => HUM.reduce((s, at, i) => s + (.035 + .012 * i) * bump(t, at, at + .1, at + .16, at + .36), 0) - .07 * bump(t, LOUD - .28, LOUD - .1, LOUD - .05, LOUD) + .13 * bump(t, LOUD - .02, LOUD + .1, LOUD + .45, LOUD + .68) - .13 * bump(t, BONK - .03, BONK + .08, BONK + .1, DOWN + .16) + .16 * bump(t, UP + .04, UP + .16, UP + .2, UP + .42) - .05 * bump(t, UP + .36, UP + .46, UP + .5, UP + .66) - .11 * bump(t, LAST - .01, LAST + .06, LAST + .1, LAST + .36) + .05 * bump(t, LAST + .68, LAST + .78, LAST + .84, LAST + 1.1);
const tilt = (t: number) => .03 * Math.sin(t * 2.1) * (1 - bump(t, DOWN, DOWN + .1, STILL, STILL + .2)) + HUM.reduce((s, at, i) => s + (i % 2 ? -.04 : .05) * bump(t, at - .05, at + .12, at + .22, at + .5), 0) - .06 * bump(t, LOUD - .28, LOUD - .1, LOUD, LOUD + .1) + .07 * bump(t, LOUD, LOUD + .12, LOUD + .45, LOUD + .7) + .07 * bump(t, STILL + .95, STILL + 1, STILL + 1.05, STILL + 1.15) - .06 * bump(t, LAST + .2, LAST + .42, LAST + .54, LAST + .75);
const shots = (wide: number) => (wide < 1
  ? [[.95, 400, 420, 372], [LOUD, 400, 410, 366], [BONK, 400, 400, 372], [RAIN + .8, 380, 440, 384], [STILL, 396, 430, 370], [UP - .1, 408, 420, 346], [UP + .3, 406, 410, 356], [LAST + .7, 402, 400, 366], [END - 2, 366, 446, 384]]
  : [[.95, 404, 350, 610], [LOUD, 396, 340, 580], [BONK, 388, 312, 600], [RAIN + .8, 370, 350, 654], [STILL, 390, 360, 600], [UP - .1, 404, 372, 520], [UP + .3, 400, 346, 560], [LAST + .7, 396, 340, 590], [END - 2, 366, 366, 654]]);
const quake = (t: number) => BLOWS.reduce((s, [at, how]) => s + (t > at && t < at + 1 ? .4 * how * Math.exp(-(t - at) * 6) * ease(t, at, at + .07) * (1 - ease(t, at + .6, at + 1)) : 0), 0);

/** One thing that comes off the shelf: straight down, a hop off what it hits, and past us out of the picture. */
function tumble(k: Kit, g: number, kind: number, x: number, hit: number, side: number, size: number, seed: number) {
  const V = 1500, t0 = Math.sqrt(2 * (hit + 80) / V); if (g < 0) return; let px = x, py: number, s = size, turn = (rnd(seed) - .5) * .8 + g * (rnd(seed + 1) - .5) * 5;
  if (g < t0) py = -80 + .5 * V * g * g; else { const h = g - t0; if (h > 1.3) return; py = hit - 420 * h + .5 * 1700 * h * h; px += side * (150 + 130 * rnd(seed + 2)) * h; s *= 1 + .55 * h; turn += side * 3.4 * h; }
  if (py < 960) fly(k, kind, px, py, s, turn, 1);
}
const SIZE = [50, 46, 36, 42];
function rain(k: Kit, t: number, front: boolean) {
  for (let i = 0; i < 30; i++) { if ((i % 3 === 0) === front) continue; const at = RAIN + 2 * Math.pow(i / 30, .85), kind = [0, 3, 0, 1, 2, 0, 3, 1][i % 8], x = 60 + 560 * ((i * .618 + .2) % 1); tumble(k, t - at + .5, kind, x, x > 320 && x < 540 ? 372 + 30 * rnd(i) : x > 540 ? 250 + 60 * rnd(i) : 480 + 90 * rnd(i), x > 400 ? 1 : -1, SIZE[kind] * (front ? 1.15 : .95), i * 7); }
}
/** The bag that lands on its head, and slides off behind. */
function hat(k: Kit, t: number, at: number, stay: number) {
  const g = t - at; if (g < -.6 || g > stay + .9) return; let x = 452, y: number, turn = .1; const head = TOP + 8 - 205 * sing(t) + jig(t) * 6;
  if (g < 0) { y = head - 30 - 1500 * g * g - 500 * -g; turn += g * .9; } else if (g < stay) { y = head - 30 - 26 * Math.sin(Math.min(1, g / .24) * Math.PI); turn += .1 * Math.sin(g * 9) * Math.exp(-g * 3) + 1.1 * ease(g, stay - .3, stay); x += 24 * ease(g, stay - .3, stay); y += 8 * ease(g, stay - .3, stay); } else { const h = g - stay; x += 24 + 270 * h; y = head - 22 - 130 * h + 900 * h * h; turn += 1.1 + 5 * h; }
  fly(k, 0, x, y, 46, turn, 1);
}

export const fuecoco2 = young({
  end: END, top: 30, shots, quake, voice: 909, bits: 4, programs: { land: LAND, him: HIM }, land: (t, env) => { const g = t - LOUD; return { ring: [400, 380, g > 0 ? 40 + 620 * Math.min(1, g / .9) : 0, env * (g > 0 ? ease(g, 0, .08) * (1 - ease(g, .5, 1)) : 0)], jig: jig(t) * env, fright: env * (bump(t, LOUD + .1, LOUD + .25, LOUD + .6, LOUD + 1.1) + .8 * bump(t, RAIN + .1, RAIN + .3, STILL - .5, STILL)) }; },
  draw: (k, t, { env, over, put }) => {
    over(); const [d] = deep(t), ring = [0, 0, 0, 0];
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, ring, jig: jig(t) * env, pose2: [aside(t) * env, d * env, sing(t) * env, 0], tilt: tilt(t) * env, crest: env * (.05 * Math.sin(t * 3.1) + .16 * bump(t, LOUD, LOUD + .1, LOUD + .4, LOUD + .7) * Math.sin(t * 30) + .28 * bump(t, STILL + .25, STILL + .35, STILL + .6, STILL + .75) * Math.sin((t - STILL) * 24) + .2 * bump(t, UP, UP + .1, UP + .2, UP + .7) * Math.sin((t - UP) * 20)) });
    k.clear(); rain(k, t, false); hat(k, t, BONK, .28); hat(k, t, LAST, .7); rain(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    HUM.forEach((at, i) => say(909, at, .34, .96 + .05 * i)); say(909, LOUD, .85, 1.02); wind(LOUD, .9, { kind: "lowpass", tone: [[0, 500], [.3, 1500], [1, 400]], loud: [[.15, .5], [.6, .25]], pan: [0, -.5] });
    const bag = (at: number, how: number, pan = 0) => { thud(at, 150, 70, .16, .5 * how); for (let i = 0; i < 4; i++) wind(at + .02 * i + .03 * rnd(at + i), .07 + .05 * rnd(i), { tone: [[0, 3200 + 900 * rnd(i + at)], [1, 1800]], loud: [[.15, .3 * how]], q: .8, pan: [pan, pan] }); };
    for (let i = 0; i < 6; i++) thud(LOUD + .25 + .1 * i, 420 + 60 * rnd(i), 260, .05, .16); bag(BONK, .8); wind(DOWN + .05, .3, { tone: [[0, 1400], [1, 500]], loud: [[.3, .3]], q: .7 });
    for (let i = 0; i < 22; i++) { const at = RAIN + .1 + i * .11 + .05 * rnd(i), how = .5 + .5 * Math.sin((i + 1) / 23 * Math.PI), pan = rnd(i + 5) * 1.4 - .7; if (i % 3 === 0) bag(at, how, pan); else { thud(at, 190 + 200 * rnd(i), 90, .14, .55 * how); if (i % 3 === 1) thud(at + .01, 640 + 160 * rnd(i), 520, .09, .16 * how); } }
    wind(RAIN, 2.6, { kind: "lowpass", deep: true, tone: [[0, 200], [.5, 700], [1, 200]], loud: [[.5, .6]] }); thud(STILL - .1, 560, 470, .1, .12);
    wind(STILL + .1, .2, { tone: [[0, 900], [1, 1600]], loud: [[.5, .14]], q: 1 }); wind(STILL + .7, .2, { tone: [[0, 900], [1, 1600]], loud: [[.5, .14]], q: 1 }); wind(UP - .05, .3, { tone: [[0, 600], [1, 1900]], loud: [[.5, .34]], q: .8 }); thud(UP + .12, 170, 90, .2, .5); say(909, UP + .14, .8, 1.06); bag(LAST, .8); bag(LAST + 1.25, .35, .3);
  },
});
