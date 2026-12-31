// Pikachu ex, Ascended Heroes 276. Hide-and-seek in the wood. It hears you, is behind the tree with one hop, and forgets its tail. It peeks out, sees that it is found, jumps down onto the stump and lets its spark run up through the leaves for joy. Then it goes back to its tree.
// The wood, the tree in front and Pikachu are the painting; the lightning is painted like Pikachu: a yellow with an orange rim, no glow.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11, FOOT = [385, 590];
/* ---------- When ---------- */
const HEARS = 1.25, HIDES = 2.05, HID = 2.5, PEEKS = 3.65, OUT = 4.85, DOWN = 5.45, SPARK = 6.45, LANDS = 7.2, BACK = 8, HOME = 8.5;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 360, 330], [1.9, 390, 380, 340], [2.6, 470, 430, 330], [3.5, 450, 430, 290], [4.5, 460, 400, 300], [5.3, 390, 480, 389], [6.2, 350, 470, 340], [SPARK + .2, 365, 400, 389], [7.6, 367, 430, 389], [8.6, 370, 420, 389], [9.2, 370, 430, 389]], .28)
  : soften([[.95, 370, 340, 560], [1.9, 390, 360, 600], [2.6, 440, 420, 560], [3.5, 450, 440, 470], [4.5, 440, 390, 500], [5.3, 370, 480, 660], [6.2, 350, 500, 560], [SPARK + .2, 367, 360, 673], [7.6, 367, 420, 673], [8.6, 367, 390, 673], [9.2, 367, 380, 673]], .28));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);
const quake = (t: number) => .16 * hit(t, DOWN, 7) + .6 * hit(t, SPARK + .05, 4.5) + .1 * hit(t, LANDS, 8);

/* ---------- Where it is: how far from its place, how large, how far it leans, and how high it is in a hop ---------- */
const AT = path(soften([[0, 0, 0, 1, 0], [HIDES, 0, 0, 1, 0], [HID, 238, -10, .97, .08], [PEEKS, 238, -10, .97, .05], [PEEKS + .5, 150, -6, .98, -.2], [4.4, 146, -6, .98, -.2], [4.65, 176, -6, .97, -.05], [OUT, 170, -4, .98, .04], [DOWN, -38, 72, 1.1, 0], [BACK, -38, 72, 1.1, 0], [HOME, 0, 0, 1, 0], [END, 0, 0, 1, 0]], .1));
const HOPS = [[HIDES, HID, 54], [OUT, DOWN, 120], [SPARK, LANDS, 128], [BACK, HOME, 66], [1.3, 1.52, 12]];
const high = (t: number) => HOPS.reduce((sum, [a, b, h]) => { const p = (t - a) / (b - a); return sum + (p > 0 && p < 1 ? 4 * h * p * (1 - p) : 0); }, 0);
/** Down before a hop, long in it, and down again when it lands. */
const squash = (t: number) => HOPS.reduce((sum, [a, b, h]) => { const how = Math.min(1, h / 90); return sum + how * (-bump(t, a - .26, a - .06, a - .04, a + .07) + .55 * bump(t, a, a + .1, a + .14, b - .05) - .9 * hit(t, b - .03, 9)); }, 0);

const BODY_ = limbs([
  { way: [[372, 555, 78], [375, 465, 72], [385, 390, 66], [390, 310, 78]] },
  { way: [[318, 306, 18], [265, 316, 28], [195, 332, 24]], on: [0, 3], front: 3 }, { way: [[404, 270, 20], [401, 220, 24], [396, 150, 20]], on: [0, 3], front: 3 },
  { way: [[294, 500, 12], [268, 478, 24], [235, 445, 34], [185, 422, 52], [130, 428, 52]], on: [0, 0], front: 2 },
  { way: [[456, 414, 22], [484, 428, 24], [510, 440, 18]], on: [0, 2], front: 3 }, { way: [[325, 574, 13], [312, 606, 15]], on: [0, 0], front: 2 }, { way: [[448, 548, 13], [472, 554, 12]], on: [0, 0], front: 2 },
]);
/* `move`: how much its cheeks spark. The tree in front stands still, only the leaves below it stir. */
const WHO = figuresOf([2163, 1684], `if(who<.5) p=limb(p); else { float in_=smoothstep(700.,790.,p.y)*smoothstep(330.,430.,p.x+(p.y-760.)*.6); p+=live*in_*vec2(sin(T*1.4+p.y*.021+p.x*.013)*3.4+move.x*9.*sin(T*17.+p.x*.03),cos(T*1.2+p.x*.018)*2.2); }`,
  `if(who<.5){ float ch=max(smoothstep(20.,9.,length(own-vec2(456.,370.))),smoothstep(19.,8.,length(own-vec2(324.,397.)))); b=mix(b,mix(b,vec3(1.,.93,.55),.7),ch*move.x); b+=move.y*b*vec3(.05,.05,.05); } else b+=b*move.y*vec3(.5,.45,.2)*smoothstep(900.,300.,w.y);`, "", BODY_.glsl);
const LAND = landOf(CARD, 30, "uniform sampler2D F; uniform float home, light, front; uniform vec2 at;", `
  vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,50.,min(e.x,e.y))*env; float d=length(p-at), ring=exp(-pow((d-front)/70.,2.))*light;
  /* Leaves stir in the wood, more where the spark goes by. */ float top=smoothstep(330.,180.,p.y); vec2 q=p+in_*top*vec2(sin(T*1.1+p.y*.03+p.x*.017),cos(T*.9+p.x*.025))*(1.6+7.*ring);
  vec2 u=clamp((q-30.)/vec2(674.,842.),.0015,.9985); vec3 c=mix(land(q),texture(F,u).rgb,home);
  /* The beams of the sun come and go a little. */ float beam=smoothstep(.35,.85,fb(vec2((p.x*.8+p.y*.55)*.013,T*.16)))*smoothstep(700.,60.,p.y); c+=c*beam*.14*in_;
  return c+c*vec3(.26,.23,.08)*ring;`, "vec3(.72,.76,.5)");
/* 0 lightning, painted like its tail, 1 a leaf, 2 a mote in the sun, 3 the shadow under it, 4 a blade of grass, 5 a small star. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.2;
  if(k.x<.5){ /* c.r: which one, c.g: how thick, k.y: how far it has run (to 1), and how much of it is gone again (to 2). */ float x=q.x*.5+.5, n=4.6, f=fract(x*n+c.r*7.), up=step(f,.68), z=mix((1.-f)/.32,f/.68,up), high=(.17+.05*c.r)*smoothstep(0.,.05,x)*mix(1.,.45,x), slope=high*n*.5*mix(-3.1,1.47,up), y=q.y-(z-.5)*high;
    float head=min(k.y,1.), tail=max(k.y-1.,0.)*1.1, w=c.g*pow(max(1.-x,0.),.7)*smoothstep(-.02,.05,x)*smoothstep(head+.001,head-.22,x)*smoothstep(tail-.12,tail+.16,x), d=abs(y)/sqrt(1.+slope*slope)-w, rim=c.g*.24; a=smoothstep(px,-px,d)*step(.004,w);
    b=mix(vec3(.99,.80,.13),vec3(1.,.95,.66),smoothstep(-px,px,-y-w*.12)); b=mix(b,vec3(.60,.29,.08),smoothstep(-rim-px,-rim+px,d)); }
  else if(k.x<1.5){ float f=max(abs(cos(k.y)),.18); vec2 z=vec2(q.x,q.y/f); float w=.5*(1.-z.x*z.x)*(1.-.25*z.x), d=abs(z.y)-w; a=smoothstep(px*2./f,-px,d); b*=z.y>.04*sin(z.x*4.)?.72:1.; b=mix(b,b*1.22+vec3(.05,.06,0.),smoothstep(.05,-.02,abs(z.y+.22)-.09)*step(abs(z.x),.55)); }
  else if(k.x<2.5) a=smoothstep(.9,.35,r);
  else if(k.x<3.5) a=smoothstep(1.,.45,length(q*vec2(1.,3.6))+(ns(q*7.+k.y)-.5)*.25);
  else if(k.x<4.5){ float x=q.x*.5+.5, d=abs(q.y-.25*(1.-q.x*q.x)+.12)-.13*(1.-x); a=smoothstep(px,-px,d); }
  else { float g=atan(q.y,q.x), s=mix(.95,.3,pow(abs(sin(g*2.)),.6)); a=smoothstep(px,-px*2.,r-s); b=mix(b,vec3(1.,1.,.92),smoothstep(.05,-.1,r-s*.6)); }`);
const ALL: Figure[] = [{ sheet: [0, 0, 1105, 1300], part: [105, 125, 425, 500], foot: FOOT }, { sheet: [1115, 0, 1048, 1684], part: [180, 30, 524, 842], foot: [600, 872] }];

/* ---------- Lightning: each one is a crooked way, which it runs along once ---------- */
const BOLTS = Array.from({ length: 15 }, (_, i) => { const big = i < 9, j = big ? i / 8 : (i - 8.5) / 6; return { turn: -Math.PI * (big ? -.06 + 1.12 * j : .02 + .96 * j) + (rnd(i + 3) - .5) * .1, from: big ? 120 : 210, long: big ? 200 + 75 * rnd(i + 4) : 95 + 40 * rnd(i + 4), wide: big ? .055 : .06, at: SPARK + .03 + (big ? .12 : .3) * rnd(i + 9), takes: .75 + .3 * rnd(i + 5), who: rnd(i + 6) }; });

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const [dx, dy, size, lean] = AT(t), up = high(t), sq = squash(t), since = t - SPARK, light = since > 0 ? ease(since, 0, .08) * (1 - ease(since, .25, 1.5)) : 0, front = since > 0 ? 60 + 700 * slow(since, 1.3) : 0;
  const near = 1 - ease(Math.hypot(dx, dy, up * 1.4), 2, 26), CHEST = [345, 640 - 150 - high(SPARK + .15)];
  k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, home: mix(1, near, env), light, front, at: CHEST }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }; k.clear();
  const X = FOOT[0] + dx, Y = FOOT[1] + dy;
  k.bit(X - 12, Y - 8, 118 * size * (1 - up / 420), 0, .2, .2, .06, .5 * (1 - near) * (1 - up / 220) * gone, 3, 0);
  const GREEN = [[.62, .74, .22], [.36, .55, .24], [.8, .84, .32], [.24, .44, .24]], leaf = (x: number, y: number, s: number, turn: number, roll: number, a: number, i: number) => { const [r, g, b] = GREEN[i % 4]; k.bit(x, y, s, turn, r, g, b, a * gone, 1, roll); };
  const fall = (inFront: boolean) => { if (since > .1) for (let i = 0; i < 54; i++) { const u = since - .12 - 1.1 * rnd(i + 20), life = 2.2 + 1.2 * rnd(i + 21); if (u < 0 || u > life || (i % 4 === 0) !== inFront) continue; const f = rnd(i + 22), x = (inFront ? (i % 8 ? 40 + 130 * f : 540 + 150 * f) : 50 + 640 * f) + 26 * Math.sin(u * 2.4 + i), y = 40 + 260 * rnd(i + 23) + 105 * u + 26 * u * u; leaf(x, y, 8 + 9 * rnd(i + 24), .8 * Math.sin(u * 2.4 + i) + i, u * (3 + 2 * rnd(i + 25)) + i, ease(u, 0, .25) * (1 - ease(u / life, .75, 1)), i); } };
  // Lightning, behind it and through the wood: first all the rims, then the yellow, then the light in it.
  if (since > 0 && since < 1.5) for (const { turn, from, long, wide, at, takes, who } of BOLTS) { const u = (t - at) / takes; if (u <= 0 || u >= 1) continue; const d = from + long + 24 * u; k.bit(CHEST[0] + Math.cos(turn) * d, CHEST[1] + Math.sin(turn) * d, long, turn, who, wide * (1 - .3 * ease(u, .5, 1)), 0, gone, 0, u < .34 ? 1.22 * ease(u, 0, .34) : 1 + ease(u, .5, 1)); }
  fall(false);
  for (let i = 0; i < 26; i++) { const u = (t * (.06 + .05 * rnd(i + 60)) + rnd(i + 61)) % 1; k.bit(60 + 440 * rnd(i + 62) + 24 * Math.sin(t * .8 + i), 620 - 540 * u, 2.4 + 3 * rnd(i + 63), 0, 1, .98, .78, .6 * Math.sin(u * 3.14) * env * gone, 2, 0); }
  if (since > 0 && since < 2.4) for (let i = 0; i < 34; i++) { const u = since - .1 - .5 * rnd(i + 40), life = .5 + .9 * rnd(i + 41); if (u < 0 || u > life) continue; const a = -3.14 * rnd(i + 42), d = 120 + 330 * rnd(i + 43) + 60 * u; k.bit(CHEST[0] + Math.cos(a) * d, CHEST[1] + Math.sin(a) * d + 40 * u * u, (7 + 9 * rnd(i + 44)) * Math.sin(u / life * 3.14), .3 * i, 1, .88, .35, gone, 5, 0); }
  flush();
  // Pikachu: it breathes, its ears listen, its tail cannot keep still.
  const calm = env * (1 - .7 * bump(t, HEARS, HEARS + .1, HIDES, HID)), listen = bump(t, HEARS, HEARS + .16, HIDES - .1, HIDES + .2), peek = bump(t, PEEKS, PEEKS + .45, 4.4, 4.7), hidden = bump(t, HID - .1, HID + .15, PEEKS, PEEKS + .4), charge = bump(t, 5.7, 6.35, SPARK, SPARK + .2), joy = bump(t, SPARK, SPARK + .15, LANDS - .1, LANDS + .15), glad = bump(t, LANDS, LANDS + .3, BACK - .1, BACK + .2), air = Math.min(1, up / 60);
  const body = BODY_.pose((l, j, s) => {
    const slowly = Math.sin(t * 1.9 - s * 1.6) * calm, wag = Math.sin(t * 9 - s * 2);
    switch (l) {
      case 0: return [.006, .012, .02, 0][j] * slowly + [0, .0, .1, 0][j] * listen - [0, .02, .09, 0][j] * peek + [.0, .03, .06, 0][j] * glad * Math.sin(t * 8) - [0, .03, .06, 0][j] * charge;
      case 1: return (j ? .09 : .05) * slowly + (j ? .16 : .2) * listen - .12 * peek * Math.sin(t * 6) - .22 * charge - .25 * air * (j ? 1 : .6) + .28 * joy + .08 * glad * wag;
      case 2: return (j ? .08 : .04) * Math.sin(t * 2.2 - s) * calm - (j ? .06 : .1) * listen + .1 * peek * Math.sin(t * 6 + 1) + .22 * charge - .12 * joy + .16 * air * (j ? 1 : .5) + .08 * glad * wag;
      case 3: return .03 * Math.sin(t * 2.1 - s * 2) * calm + (.05 + .04 * j) * hidden * Math.sin(t * 7 - s * 2.4) * (.55 + .45 * Math.sin(t * 2.3)) + .05 * glad * wag + .09 * charge - .07 * joy - .04 * air;
      case 4: return (j ? .05 : .03) * Math.sin(t * 2.3) * calm + (j ? .1 : .16) * listen * .4 - .5 * joy * (j ? .5 : 1) + .35 * charge * (j ? .4 : 1) - .3 * peek * (j ? .2 : 1) + .2 * glad * Math.sin(t * 8 + 1);
      case 5: return .35 * air; default: return .3 * air;
    }
  });
  const draw = drawer(k, "who", ALL, { T: t, ink, live: env, alpha: gone }), quiver = charge * Math.sin(t * 47) * 1.4;
  draw(0, { ...body, pose: [dx + quiver, dy - up, size, lean + .05 * joy * Math.sin(t * 9)], stretch: [1 - .1 * sq, 1 + .15 * sq + .006 * Math.sin(t * 1.9) * calm], move: [Math.max(charge, light * .8), light, 0, 0] });
  // Small ones about its cheeks before it lets go.
  if (charge > 0 || joy > 0) for (let i = 0; i < 10; i++) {
    const p = t * 2.6 + rnd(i), u = p % 1, n = Math.floor(p), side = i % 2, a = (side ? -.25 : 3.3) + (rnd(i + n * 7) - .5) * 1.9, how = Math.max(charge, joy * .8), l = (22 + 20 * rnd(i + n)) * how, d = 26 + l + 6 * u; if (l < 3) continue;
    k.bit(X + (side ? 78 : -66) * size + Math.cos(a) * d, Y - up + (side ? -216 : -190) * size + Math.sin(a) * d, l, a, rnd(i + n * 3), .1, 0, gone, 0, u < .45 ? 1.22 * ease(u, 0, .45) : 1 + ease(u, .5, 1));
  }
  flush();
  draw(1, { move: [light * .5 + .35 * hit(t, HID - .08, 5) + .2 * hit(t, OUT, 6), light * .6, 0, 0] });
  // Leaves it kicks up, leaves that come down after the spark, motes in the sun, grass where it lands.
  for (const [at, x, y, n] of [[HID - .06, 600, 575, 14], [OUT + .04, 540, 575, 12], [DOWN, 345, 655, 22], [LANDS, 345, 655, 16], [HOME, 385, 585, 9]]) { const u = t - at; if (u < 0 || u > 1.3) continue; for (let i = 0; i < n; i++) { const side = rnd(i + at) * 2 - 1, v = 150 + 260 * rnd(i + at + 1), life = .7 + .6 * rnd(i + 2), a = ease(u, 0, .05) * (1 - ease(u / life, .65, 1)); if (i % 2) leaf(x + side * 90 + side * 190 * slow(u, 2), y - v * slow(u, 2.4) + 170 * u * u, 7 + 6 * rnd(i + 3), i + u * 4 * side, u * 9 + i, a, i); else k.bit(x + side * 100 + side * 130 * slow(u, 2), y - v * .8 * slow(u, 2.4) + 230 * u * u, 9 + 5 * rnd(i + 4), i + u * 5 * side, .68, .76, .2, a * gone, 4, 0); } }
  fall(true);
  flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.3, 10.2, { kind: "bandpass", tone: [[0, 1900], [.5, 2600], [1, 1900]], loud: [[.1, .07], [.9, .06]], q: .6 });
  wind(HEARS, .12, { kind: "bandpass", tone: [[0, 2600], [1, 1800]], loud: [[.3, .3]], q: 3, pan: [-.7, -.7] }); say(25, 1.4, .45, 1.15);
  const rustle = (at: number, how: number, pan: number) => { for (let i = 0; i < 4; i++) wind(at + i * .07, .1, { kind: "bandpass", tone: [[0, 3400 - i * 300], [1, 2200]], loud: [[.3, how]], q: 1, pan: [pan, pan] }); };
  thud(HIDES, 190, 120, .1, .25); rustle(HID - .1, .35, .5); for (let i = 0; i < 4; i++) wind(2.8 + i * .22, .09, { kind: "bandpass", tone: [[0, 900], [1, 700]], loud: [[.4, .1]], q: 2, pan: [.1, .1] }); say(25, 4.05, .5, 1.25);
  rustle(OUT, .35, .4); wind(OUT, .5, { deep: true, kind: "lowpass", tone: [[0, 400], [.5, 1200], [1, 300]], loud: [[.4, .35]], pan: [.4, 0] }); thud(DOWN, 130, 70, .16, .5); rustle(DOWN, .25, 0);
  for (let i = 0; i < 9; i++) wind(5.75 + i * .075, .05, { kind: "bandpass", tone: [[0, 2600 + i * 260], [1, 4200]], loud: [[.2, .1 + .03 * i]], q: 6 });
  say(25, SPARK - .12, 1, 1); thud(SPARK + .03, 110, 38, .6, .7); wind(SPARK + .02, 1, { kind: "highpass", tone: [[0, 1200], [1, 3800]], loud: [[.05, .55], [.4, .25]] }); for (let i = 0; i < 12; i++) wind(SPARK + .05 + i * .065 * (1 + .3 * rnd(i)), .045, { kind: "bandpass", tone: [[0, 3000 + 2000 * rnd(i + 1)], [1, 2000]], loud: [[.15, .5 - .03 * i]], q: 4, pan: [rnd(i) * 2 - 1, rnd(i) * 2 - 1] });
  thud(LANDS, 140, 80, .13, .35); rustle(7.1, .16, -.4); rustle(7.6, .12, .4); thud(HOME, 170, 100, .1, .22); say(25, 8.75, .4, 1.2);
}

export const pikachuTree: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 5 }, voices: [25], net: [50, 50], programs: { land: LAND, who: WHO, bits: BITS }, paint, score };
