// Lugia ex, Pocket C2 116. It pushes off into the deep, small and blue between the ruins, and swims round and round; the water goes along, faster and faster, until all of it turns round Lugia. Then it spreads its wings, and the whirlpool flies apart.
// The canyon, Lugia and what the water looks like are the painting: the strokes and flecks of foam are those round its wing.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, laidOver, WHOLE, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.8, MID = [430, 500], EYE = [352, 420];
/* ---------- When ---------- */
const PUSH = 1.75, AWAY = 3, STILL = 6.5, BURST = 7.05, HOME = 9.2;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 430, 400, 340], [1.8, 420, 430, 389], [2.6, 470, 390, 389], [3.2, 430, 390, 389], [4.2, 360, 395, 389], [4.8, 355, 400, 389], [6.4, 355, 400, 389], [BURST, 356, 410, 340], [7.6, 367, 430, 389], [9, 370, 450, 389], [9.9, 368, 450, 389]], .3)
  : soften([[.95, 440, 345, 560], [1.8, 400, 372, 673], [2.6, 367, 300, 673], [3.4, 367, 350, 520], [4.6, 367, 390, 673], [6.4, 362, 410, 673], [BURST, 356, 410, 560], [7.6, 367, 400, 673], [8.6, 367, 385, 673], [9.9, 367, 376, 673]], .3));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .08) : 0);
const quake = (t: number) => .12 * hit(t, PUSH, 4) + .12 * bump(t, 4.8, 6.6, BURST - .1, BURST) + .9 * hit(t, BURST, 2.6);

/* ---------- Its way: where, how large, how far round, which way it looks (1 is to the right), how deep it is ---------- */
const GOES = path(soften([[.3, 430, 500, 1, 0, 1, 0], [1.3, 430, 500, 1, 0, 1, 0], [PUSH, 424, 516, 1, .05, 1, 0], [2.15, 470, 400, .8, -.15, 1, .15], [2.6, 530, 330, .5, .1, 1, .45], [AWAY, 512, 372, .42, 0, 1, .5]], .1));
const COMES = path(soften([[STILL, 352, 420, .50, .1, 1, .32], [BURST - .08, 352, 420, .54, .05, 1, .2], [7.5, 356, 414, .62, -.04, 1, .1], [8, 300, 452, .82, .12, 1, 0], [8.55, 372, 520, 1.03, .06, 1, 0], [HOME, 426, 504, 1.01, 0, 1, 0], [9.6, 430, 500, 1, 0, 1, 0], [END, 430, 500, 1, 0, 1, 0]], .12));
/** Round and round: far off it swims to the left, in front to the right. */
function circles(t: number) {
  const u = t - AWAY, turn = -1.2 - 1.5 * u - .4 * u * u, r = 158 - 22 * ease(u, 1, 3.4), far = .5 - .5 * Math.sin(turn + 1.1), x = EYE[0] + Math.cos(turn + 1.1) * r;
  // Far off it goes one way, in front the other; at the ends of the circle it is seen from behind, and thin.
  const side = clamp(-5 * Math.sin(turn + 1.1), -1, 1);
  return [x, 415 - 82 * far + 40 * (1 - far), mix(.55, .26, far), .34 * side, -side, far];
}
function at(t: number) {
  if (t <= AWAY - .35) return GOES(t); if (t >= STILL + .3) return COMES(t);
  if (t < AWAY + .35) { const a = GOES(t), b = circles(Math.max(t, AWAY - .35)), p = ease(t, AWAY - .35, AWAY + .35); return a.map((v, i) => (i === 4 ? b[i] : mix(v, b[i], p))); }
  if (t > STILL - .5) { const a = circles(t), b = COMES(t), p = ease(t, STILL - .5, STILL + .3); return a.map((v, i) => (i === 4 ? a[i] : mix(v, b[i], p))); }
  return circles(t);
}

const BODY_ = limbs([
  { way: [[481, 548, 88], [560, 440, 60], [620, 352, 36], [628, 288, 28], [616, 232, 40]] },
  { way: [[440, 612, 60], [333, 660, 50], [190, 655, 42], [80, 606, 30], [-12, 548, 22], [-96, 534, 16]], on: [0, 0] },
  { way: [[438, 474, 34], [323, 492, 56], [212, 484, 66]], on: [0, 0] }, { way: [[600, 480, 26], [560, 620, 48], [456, 712, 52], [338, 742, 44]], on: [0, 0], front: 2 }, { way: [[384, 566, 14], [304, 586, 26]], on: [0, 0], front: 2 },
]);
/* `move`: how deep it is, how much light is on it, how much its eye shines. */
const WHO = figuresOf([1550, 1200], "p=limb(p);", "float l=dot(b,vec3(.3,.5,.2)); b=mix(b,vec3(.01,.07,.42)*(.35+1.5*l)+b*vec3(.10,.16,.22),move.x*.86); b+=move.y*b*vec3(.30,.36,.34); float eye=smoothstep(15.,6.,length(own-vec2(633.,239.)))*smoothstep(.45,.7,b.g); b=mix(b,vec3(.8,1.,1.),eye*move.z); a*=1.-.25*move.x;", "", BODY_.glsl), HOMES = laidOver(figuresOf([1348, 1684], ""));
const LAND = landOf(CARD, 30, "uniform float whirl, spin, front, blown, light; uniform vec2 at;", `
  vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,70.,min(e.x,e.y))*env; vec2 d=p-vec2(352.,420.); float r=length(d)+1., ring=exp(-pow((r-front)/70.,2.))*blown;
  /* Everything in the water goes along with the whirlpool, more in the middle; the rock stays. */ float a=whirl*in_*exp(-r*r/62000.)*1.05; vec2 q=vec2(352.,420.)+vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)); q+=in_*((vec2(fb(p*.008+vec2(T*.14,0.)),fb(p*.008+vec2(9.,T*.12)))-.5)*22.-d/r*ring*30.);
  vec3 c=land(q); float l=dot(c,vec3(.25,.4,.35));
  /* Light from above that moves over the ruins. */ float ray=smoothstep(.45,.8,fb(vec2((p.x+p.y*.35)*.014,T*.17)))*smoothstep(760.,60.,p.y); c+=c*ray*in_*vec3(.35,.55,.6);
  /* The water that turns, in strokes: pale where it foams. */ float g=atan(d.y,d.x), wide=smoothstep(60.,150.,r)*smoothstep(560.,330.,r); float g2=atan(-d.y,-d.x), go=spin*(1.+90./(r+60.)), side=smoothstep(-.35,.35,d.x/r); float s=mix(fb(vec2((g2+go)*2.546+r*.011+40.,r*.024)),fb(vec2((g+go)*2.546+r*.011,r*.024)),side), h=mix(ns(vec2((g2+go)*7.+r*.03+40.,r*.11)),ns(vec2((g+go)*7.+r*.03,r*.11)),side); g=0.; float foam=smoothstep(.46,.68,s*.72+h*.32)*wide; c=mix(c,mix(vec3(.04,.16,.50),vec3(.42,.66,.88),smoothstep(.6,.95,s*.6+h*.45)),foam*whirl*in_*.8); c+=whirl*in_*vec3(.0,.035,.12)*wide*s;
  c+=light*exp(-r/190.)*vec3(.10,.30,.48); return c+ring*vec3(.16,.36,.5)*(.4+h);`, "vec3(.02,.08,.30)");
/* 0 a fleck of foam, 1 a stroke of it, bent round the middle, 2 a bubble. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.3;
  if(k.x<.5){ float n=ns(q*2.3+k.y*40.); a=smoothstep(.12,-.1,r-.55-.55*(n-.5)); b*=.85+.3*n; }
  else if(k.x<1.5){ /* k.y: which one, and how much it is bent. */ float x=q.x*.5+.5, own_=floor(k.y), y=q.y+fract(k.y)*(q.x*q.x-.4), n=ns(vec2(q.x*3.+own_*7.3,y*70.)), m=ns(vec2(q.x*9.+own_*3.1,y*30.+4.)), w=.035+.03*fract(own_*.37); a=smoothstep(w,w*.2,abs(y)*(.6+n))*smoothstep(0.,.35,x)*smoothstep(1.,.7,x)*smoothstep(.12,.55,m); b=mix(b,vec3(.86,.95,1.),smoothstep(.55,.85,n)*.6); }
  else { float d=abs(r-.72)-.10; a=smoothstep(.09,-.05,d)*.75+smoothstep(.72,.60,r)*.16; vec2 g=q-vec2(-.25,-.28); a=max(a,smoothstep(.24,.12,length(g))); b=mix(b,vec3(.92,.98,1.),smoothstep(.24,.12,length(g))); }`);
const ALL: Figure[] = [{ sheet: [0, 0, 1550, 1200], part: [-108.07, 197.65, 764.3, 591.72], foot: MID }];
const BLUES = [[.40, .62, .82], [.60, .80, .94], [.26, .46, .74], [.78, .90, .98]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const [X, Y, size, lean, side, deep] = at(t), home = 1 - bump(t, .45, 1.05, 9.75, 10.4), still = env * bump(t, .95, 1.6, 8.9, 9.75), since = t - BURST, whirl = ease(t, 3, 6.3) * (1 - ease(t, BURST - .05, BURST + 1.25)), spun = (T: number) => { const u = Math.max(0, T - AWAY); return -(.35 * u + .34 * u * u); }, spin = -spun(Math.min(t, BURST + .6)), blown = since > 0 ? ease(since, 0, .08) * (1 - ease(since, .5, 1.6)) : 0;
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, whirl, spin, front: 30 + 760 * slow(Math.max(0, since), 1.3), blown, light: bump(t, 5.8, BURST, BURST + .15, 8.6), at: EYE }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }; k.clear();
  /* ---------- How it swims: a stroke of the wings goes on through all of it to the tip of the tail ---------- */
  const swim = bump(t, 2, 2.5, STILL - .2, STILL + .4), pace = 3.1, beat = Math.sin(t * pace * 1.6), push = bump(t, 1.3, PUSH - .05, PUSH, PUSH + .3), stroke = hit(t, PUSH, 2.2) + hit(t, 7.75, 1.6), gather = bump(t, STILL - .1, BURST - .1, BURST - .02, BURST + .12), open = ease(t, BURST - .02, BURST + .22) * (1 - ease(t, 7.7, 8.8));
  const body = BODY_.pose((l, j, s) => {
    const slowly = Math.sin(t * 1.5 - s * 2) * still;
    switch (l) {
      case 0: return [.0, .035, .045, .05, 0][j] * slowly + [0, -.04, -.06, -.05, 0][j] * push + [0, .05, .07, .06, 0][j] * swim * Math.sin(t * pace) + [0, .10, .12, .12, 0][j] * gather - [0, .06, .08, .08, 0][j] * open;
      case 1: return (.022 + .028 * s) * Math.sin(t * 1.7 - s * 3) * still + (.07 + .10 * s) * swim * Math.sin(t * pace * 1.6 - s * 3.4) + .08 * push * (j ? 1 : .4) - .13 * stroke * (.3 + s) + .10 * gather - .06 * open;
      case 2: return (j ? .08 : .05) * slowly + (j ? .22 : .16) * swim * beat - .22 * push + .26 * stroke * Math.sin(Math.min(3, (t > 5 ? t - 7.75 : t - PUSH) * 5)) + .26 * gather - .24 * open;
      case 3: return (j ? .022 : .012) * Math.sin(t * 1.5 + 1 - s * 2) * still - (j ? .06 : .03) * swim * beat - .045 * push * (j ? 1 : .5) + .05 * gather * (j ? 1 : .4) - .055 * open * (j ? 1 : .4);
      default: return .1 * Math.sin(t * 2 + 1) * still + .16 * swim * beat;
    }
  });
  const strokes = (inFront: boolean) => {
    // Foam that goes round with the water, further in all the time, and flies out at the end.
    if (whirl > .01 || (since > 0 && since < 2)) for (let i = 0; i < 380; i++) {
      const f = i % 9 === 0; if (f !== inFront) continue; const life = 2.2 + 1.6 * rnd(i), p = ((t + 9 * rnd(i + 1)) / life) % 1, turn0 = rnd(i + 2) * 6.283, r0 = mix(430, 95, p ** 1.2) * (.8 + .35 * rnd(i + 3)), fast = 1 + 90 / (r0 + 60), out = since > 0 ? 640 * slow(since, 1.7) * (.6 + .7 * rnd(i + 4)) : 0, r = r0 + out, a = turn0 + spun(Math.min(t, BURST + .5)) * fast * .9, x = EYE[0] + Math.cos(a) * r, y = EYE[1] + Math.sin(a) * r;
      const show = (since > 0 ? 1 - ease(since, .5, 1.7) : whirl) * ease(p, 0, .12) * (1 - ease(p, .86, 1)) * gone * (inFront ? .75 : .9), [R, G, B] = BLUES[i % 4], kind = i % 2 === 0 ? 0 : i % 13 === 1 ? 2 : 1, long = 1 + Math.min(1, .35 * Math.max(0, t - 4)); if (show < .01) continue;
      if (kind === 1) { const l = Math.min(.62 * r, (50 + 90 * rnd(i + 5)) * (r / 300 + .3) * long); k.bit(x, y, l, a - 1.57, R, G, B, show * .62, 1, i + Math.min(.95, l / (2 * r))); } else k.bit(x, y, (kind ? 5 : 1.6) + (kind ? 5 : 4.5) * rnd(i + 7) ** 2 * (inFront ? 1.5 : 1), a, R, G, B, show, kind, rnd(i + 8));
    }
  };
  strokes(false);
  // It flies apart: bubbles and flecks from the middle.
  if (since > 0 && since < 2.4) for (let i = 0; i < 150; i++) { const life = .9 + 1.4 * rnd(i + 60); if (since > life) continue; const a = rnd(i + 61) * 6.283 - .7 * slow(since, 2), d = 60 + 640 * slow(since, 1.8) * (.3 + .8 * rnd(i + 62)), [R, G, B] = BLUES[i % 4]; k.bit(EYE[0] + Math.cos(a) * d, EYE[1] + Math.sin(a) * d - 50 * since * since, 2 + 7 * rnd(i + 63), i, R, G, B, ease(since, 0, .07) * (1 - ease(since / life, .5, 1)) * gone, i % 4 < 3 ? 0 : 2, rnd(i + 64)); }
  // Bubbles that rise all the time, and more of them where it goes.
  for (let i = 0; i < 40; i++) { const u = (t * (.09 + .08 * rnd(i + 40)) + rnd(i + 41)) % 1; k.bit(50 + 640 * rnd(i + 42) + 14 * Math.sin(t * 1.3 + i), 880 - 860 * u, 2.5 + 5 * rnd(i + 43), 0, .55, .78, .95, .6 * Math.sin(u * 3.14) * env * gone, i % 3 ? 2 : 0, rnd(i)); }
  if (t > PUSH - .1 && t < 9.6) for (let i = 0; i < 130; i++) { const born = PUSH + (9.1 - PUSH) * i / 130, u = t - born, life = .7 + .6 * rnd(i + 50); if (u < 0 || u > life) continue; const [x, y, s, , f] = at(born), a = rnd(i + 51) * 6.283, d = 190 * s * Math.sqrt(rnd(i + 52)); k.bit(x + Math.cos(a) * d - 60 * s * f, y + Math.sin(a) * d * .6 - 70 * u, (3 + 8 * rnd(i + 53)) * (.35 + .8 * s), i, .62, .83, .97, .85 * ease(u, 0, .1) * (1 - ease(u / life, .5, 1)) * gone, i % 4 ? 2 : 0, rnd(i + 54)); }
  flush();
  const draw = drawer(k, "who", ALL, { T: t, ink, live: env, alpha: gone }), wide = Math.sign(side || 1) * Math.max(.2, Math.abs(side));
  draw(0, { ...body, pose: [X - MID[0], Y - MID[1] + 7 * Math.sin(t * 1.4) * still, size, lean + .05 * swim * beat], stretch: [wide, 1], move: [deep, bump(t, 6.2, BURST, BURST + .4, 8.8), bump(t, 6.3, BURST - .1, 7.6, 8.6), 0] });
  strokes(true);
  flush();
  if (home > .003) drawer(k, "home", [WHOLE], { T: t, ink, live: 0, alpha: home * gone, F: 5 })(0);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.3, 11.2, { deep: true, kind: "lowpass", tone: [[0, 200], [.5, 260], [1, 190]], loud: [[.1, .7], [.9, .6]] });
  const bubble = (at: number, pan: number) => { for (let i = 0; i < 4; i++) wind(at + i * .06, .06, { deep: true, kind: "bandpass", tone: [[0, 330 + 90 * i], [1, 620 + 120 * i]], loud: [[.3, .22]], q: 9, pan: [pan, pan] }); };
  [.8, 2, 2.5, 4.1, 8.3, 9.3].forEach((at, i) => bubble(at, i % 2 ? .4 : -.4)); say(249, 1.2, .35, .85);
  thud(PUSH, 95, 40, .5, .5); wind(PUSH, 1.5, { deep: true, kind: "lowpass", tone: [[0, 260], [.25, 1000], [1, 200]], loud: [[.2, 1], [.6, .4]], pan: [0, .5] });
  for (let i = 0; i < 3; i++) wind([3.3, 4.6, 5.5][i], 1.1, { deep: true, kind: "lowpass", tone: [[0, 220], [.5, 620 + 160 * i], [1, 220]], loud: [[.5, .5 + .15 * i]], pan: i % 2 ? [.7, -.7] : [-.7, .7] });
  wind(3.4, BURST - 3.4, { deep: true, kind: "bandpass", tone: [[0, 120], [.7, 380], [1, 760]], loud: [[.8, 1], [.97, 1.2]], q: 1.4, pan: [-.4, .4] });
  say(249, BURST - .12, 1.05, .92); thud(BURST, 66, 24, 1.4, 1.3); wind(BURST, 2.4, { deep: true, kind: "lowpass", tone: [[0, 2300], [.25, 800], [1, 170]], loud: [[.05, 1.4], [.4, .7]] }); for (let i = 0; i < 6; i++) bubble(BURST + .2 + i * .17, rnd(i) * 2 - 1);
  wind(7.7, 1.4, { deep: true, kind: "lowpass", tone: [[0, 220], [.4, 760], [1, 200]], loud: [[.4, .7]], pan: [-.5, .2] });
}

export const lugiaDeep: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 5 }, voices: [249], net: [56, 50], programs: { land: LAND, who: WHO, home: HOMES, bits: BITS }, paint, score };
