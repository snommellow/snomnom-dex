// Gardevoir ex, Paldean Fates 233. While the two Pachirisu sleep it dances down to the lake. One toe touches the water, light runs out over it in rings, and wherever a ring goes a star comes up. They all dance round it, higher and higher, until it throws its arms open; then they come down like snow over the sleeping ones, and it is back where it was before they notice.
// The lake and Gardevoir are the painting. The stars are the ones on its dress, a white dot with strokes of ink round it, and the ones over the lake; the flowers are those by the stump.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6, MID = [330, 400], TOE = [336, 512];
/* ---------- When ---------- */
const OFF = 1.55, TOUCH = 3.6, OPEN = 6.35, BACK = 6.8, HOME = 9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 370, 260, 330], [1.8, 340, 330, 380], [2.8, 340, 400, 340], [TOUCH, 345, 440, 300], [4.5, 345, 430, 320], [5.6, 350, 380, 389], [OPEN, 350, 360, 389], [7, 355, 400, 389], [8, 370, 590, 389], [9.2, 370, 460, 389], [9.7, 368, 450, 389]], .3)
  : soften([[.95, 370, 230, 520], [1.8, 350, 290, 655], [2.3, 385, 300, 660], [2.9, 385, 340, 620], [TOUCH, 345, 408, 480], [4.5, 350, 400, 540], [5.6, 360, 345, 660], [OPEN, 367, 300, 673], [6.85, 367, 310, 673], [8, 380, 592, 640], [8.45, 378, 560, 660], [9.2, 367, 330, 673], [9.8, 367, 312, 673]], .3));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .08) : 0);
const quake = (t: number) => .2 * hit(t, OPEN, 4);

/* ---------- Its way: where its middle is, how large, how far it leans; and which way it is turned ---------- */
const FLY = path(soften([[.3, 330, 400, 1, 0], [1.2, 330, 400, 1, 0], [OFF, 334, 408, .99, .04], [2, 372, 350, .9, .14], [2.5, 452, 292, .72, .2], [3, 420, 340, .54, -.04], [TOUCH, 340, 416, .43, 0], [4.1, 338, 412, .43, .03], [4.7, 330, 396, .47, -.05], [5.3, 352, 370, .54, .05], [5.9, 338, 340, .6, -.04], [OPEN, 345, 318, .66, 0], [6.75, 345, 322, .66, .02], [7.3, 262, 430, .56, -.10], [7.8, 268, 552, .52, .02], [8.2, 292, 548, .54, .06], [8.7, 325, 450, .82, .03], [HOME + .15, 330, 402, .99, 0], [9.5, 330, 400, 1, 0], [END, 330, 400, 1, 0]], .16));
const FACE = path([[0, 1], [2.05, 1], [2.55, -1], [4.55, -1], [4.95, 1], [5.35, 1], [5.75, -1], [6.85, -1], [7.3, 1], [END, 1]]);

const BODY_ = limbs([
  { way: [[402, 340, 40], [392, 275, 42], [350, 200, 74]] },
  { way: [[405, 248, 18], [452, 200, 26], [512, 112, 24]], on: [0, 1], front: 3 }, { way: [[428, 262, 15], [486, 246, 20], [570, 218, 18]], on: [0, 1], front: 3 },
  { way: [[388, 372, 52], [300, 432, 70], [200, 404, 62], [90, 350, 62]], on: [0, 0] }, { way: [[378, 410, 52], [308, 520, 80], [240, 600, 50]], on: [0, 0] }, { way: [[414, 372, 26], [428, 480, 34], [404, 560, 42], [350, 614, 20]], on: [0, 0] },
]);
/* `move`: how bright it is, and whether it is only its picture in the water. */
const WHO = figuresOf([1404, 1378], "p=limb(p); p.x+=move.y*3.5*sin(p.y*.09+T*4.);", "b*=1.+.12*move.x; b=mix(b,b*vec3(.62,.86,1.05),move.y); a*=mix(1.,texture(M,(w-30.)/vec2(674.,842.)).g*(.75+.25*sin(w.y*1.1+T*3.)),move.y);", "", BODY_.glsl);
const LAND = landOf(CARD, 30, "uniform sampler2D F; uniform float home, front, rings, glow, night, soft; uniform vec2 at;", `
  vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,40.,min(e.x,e.y))*env, water=texture(M,(p-30.)/vec2(674.,842.)).g;
  /* The two are asleep, and Wooper goes up and down in the water. */ vec2 q=p; float z=smoothstep(105.,45.,length((p-vec2(478.,735.))*vec2(1.,.95))); q.y+=in_*z*(p.y-800.)*.018*sin(T*1.7); float o=smoothstep(52.,34.,length(p-vec2(572.,530.))); q.y+=in_*o*(2.*sin(T*1.5)+3.*rings*sin(T*4.));
  /* Water: it is never still; the rings lift it. */ vec2 d=(p-at)*vec2(1.,3.1); float r=length(d)+.01, wave=0., line=0.;
  for(int i=0;i<5;i++){ float f=front-float(i)*62.-6.*float(i*i); if(f<0.) break; float x=r-f+5.*(ns(vec2(atan(d.y,d.x)*5.+float(i)*9.,2.))-.5), far=exp(-f/420.); wave+=exp(-x*x/160.)*far; line+=smoothstep(3.6,1.2,abs(x))*far*(.55+.45*step(.34,ns(vec2(atan(d.y,d.x)*16.,float(i)*5.+3.)))); }
  q+=in_*water*(vec2(sin(p.y*.35+T*1.6)*1.5,0.)+d/r*wave*rings*vec2(5.,2.2)); vec2 u=clamp((q-30.)/vec2(674.,842.),.0015,.9985); vec3 c=mix(land(q),texture(F,u).rgb,home);
  c*=1.-night*vec3(.30,.24,.14); /* Light on the water, in strokes as the lake is painted. */ float hatch=smoothstep(.45,.62,ns(vec2(p.x*.05,p.y*.62))); c+=water*rings*(wave*.30*vec3(.55,.95,1.)*(.5+.5*hatch)+glow*exp(-r/230.)*.34*vec3(.5,.92,1.)*(.35+.65*hatch)); c=mix(c,vec3(.95,1.,1.),min(1.,line)*water*rings*.92);
  /* And on the sleeping ones when the stars come down. */ return c+c*z*soft*vec3(.24,.26,.2);`, "vec3(.10,.34,.46)");
/* 0 a star as on its dress, 1 a star as over the lake, 2 a flower, 3 a stroke of light that follows it, 4 a drop. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.2, g=atan(q.y,q.x);
  if(k.x<.5){ float n=ns(vec2(g*2.2+k.y*30.,3.)); float dot_=r-.42-.05*n; float ray=abs(fract(g/6.2832*11.+k.y*3.)-.5)*r*.57, tick=max(ray-.035,max(.56+.08*n-r,r-.78-.2*n)); float ink=smoothstep(px,-px,tick), core=smoothstep(px,-px,dot_); a=max(core,ink*.85); b=mix(vec3(.05,.27,.40),b,core); }
  else if(k.x<1.5){ vec2 z=abs(q); float ray=min(z.x*(9.+26.*z.y)+z.y,z.y*(9.+26.*z.x)+z.x); vec2 v=abs(vec2(q.x+q.y,q.x-q.y))*.707; float slant=min(v.x*(12.+30.*v.y)+v.y,v.y*(12.+30.*v.x)+v.x)*1.9; a=max(smoothstep(.96,.80,ray),smoothstep(.96,.75,slant)); a=max(a,smoothstep(.25,.17,r)); a=max(a,exp(-r*4.2)*.42*smoothstep(1.,.7,r)); }
  else if(k.x<2.5){ float f=max(abs(cos(k.y)),.3); vec2 z=vec2(q.x,q.y/f); g=atan(z.y,z.x); r=length(z); float s=.5+.34*abs(sin(g*2.5)); float d=r-s; a=smoothstep(px*2.,-px,d); b=mix(b,vec3(.06,.30,.38),smoothstep(-.13,-.05,d)*.85); b=mix(b,vec3(.72,.90,.45),smoothstep(.2,.14,r)); }
  else if(k.x<3.5){ float x=q.x*.5+.5, y=abs(q.y-.22*(1.-q.x*q.x)*(k.y-.5)), w=.17*pow(max(x,0.),.7)*pow(max(1.-x,0.),.45)*2.; float hair=ns(vec2(q.x*3.+k.y*40.,q.y*26.)); a=smoothstep(0.,.05,w-y)*smoothstep(.25,.55,hair+.25*x)*smoothstep(0.,.3,x); }
  else { float d=length(vec2(q.x,q.y*.62+.1*q.y*q.y))-.45; a=smoothstep(px,-px,d); b=mix(b,vec3(.10,.42,.60),smoothstep(-.16,-.08,d)); }`);
const ALL: Figure[] = [{ sheet: [0, 0, 1404, 1378], part: [40, 100, 540, 530], foot: MID }];

/* ---------- The stars: each comes up out of the water where a ring goes by, dances round it, and falls ---------- */
const STARS = Array.from({ length: 118 }, (_, i) => { const a = rnd(i + 1) * 6.283, r = 40 + 230 * Math.sqrt(rnd(i + 2)), x = clamp(TOE[0] + Math.cos(a) * r, 110, 560), y = clamp(TOE[1] + Math.sin(a) * r * .24, 452, 548); return { x, y, born: TOUCH + .15 + Math.hypot(x - TOE[0], (y - TOE[1]) * 3.1) / 240 + .5 * rnd(i + 3), a: rnd(i + 4) * 6.283, wide: 105 + 125 * rnd(i + 5), high: rnd(i + 6), size: 5 + 7.5 * rnd(i + 7) ** 2, kind: i % 9 === 0 ? 2 : i % 2 ? 0 : 1, to: [50 + 640 * rnd(i + 8), rnd(i + 9)] }; });
function starAt(i: number, t: number) {
  const s = STARS[i], u = t - s.born, join = ease(u, .3, 1.7), [X, Y, S] = FLY(Math.min(t, OPEN)), turn = s.a + 1.9 * (Math.min(t, OPEN) - TOUCH) + .5 * (Math.max(0, Math.min(t, OPEN) - 4.4)) ** 1.5, wide = s.wide * (.62 + .7 * S) * (1 - .22 * bump(t, OPEN - .45, OPEN - .05, OPEN, OPEN + .1));
  let x = mix(s.x + 7 * Math.sin(u * 3 + i), X + Math.cos(turn) * wide, join), y = mix(s.y - 46 * ease(u, 0, .8), Y + 120 - 260 * s.high * ease(t, s.born, 5.9) + Math.sin(turn) * wide * .3, join); const near = mix(1, Math.sin(turn), join), v = t - OPEN;
  if (v > 0) { const dx = x - X, dy = y - Y - 30, l = Math.hypot(dx, dy) + 30, far = 300 * slow(v, 2.6) * (.6 + .8 * rnd(i + 12)); x += dx / l * far * 1.5; y += dy / l * far * .8 - 130 * slow(v, 2.2) * rnd(i + 13); const fall = Math.max(0, v - .45); y += 150 * (fall - slow(fall, 1.4)); const over = ease(v, .5, 2.2) * .6; x = mix(x, s.to[0], over) + 15 * Math.sin(v * 1.7 + i) * ease(v, .3, 1); }
  return [x, y, near, ease(u, 0, .3) * (t < OPEN ? 1 : 1 - ease(t, 8.7 + .5 * s.to[1], 9.5 + .7 * s.to[1])) * (y > 700 ? 1 - ease(y, 730, 830) : 1)];
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const [X, Y, size, lean] = FLY(t), face = FACE(t)[0], wide = Math.sign(face || 1) * Math.max(.17, Math.abs(face)), /* What is printed round it changes for the empty lake, and back, only while it stands on its place. */ near = 1 - bump(t, .35, 1.05, 9.6, 10.4), age = t - TOUCH, rings = age > 0 ? 1 - ease(t, 6.6, 8.6) : 0, night = bump(t, 2.6, 4, 7.6, 9.4);
  k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, home: mix(1, near, env), at: TOE, front: age > 0 ? age * 118 : -1, rings, glow: bump(t, TOUCH, 4.4, OPEN, 8), night: night * .8, soft: bump(t, 7.2, 8.1, 9.2, 10) }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }; k.clear();
  // Its body: the dress always comes a little after it.
  const [xa, ya] = FLY(t - .1), [xb, yb] = FLY(t + .02), pull = clamp((xb - xa) / .12 / 230, -1, 1) * (wide < 0 ? -1 : 1), lift = clamp((yb - ya) / .12 / 230, -1, 1), wind = bump(t, OPEN - .6, OPEN - .1, OPEN, OPEN + .15), open = ease(t, OPEN - .02, OPEN + .3) * (1 - ease(t, BACK - .1, BACK + .7)), swing = 1 - Math.abs(face), dance = bump(t, 1, 1.6, 8.6, 9.6);
  const body = BODY_.pose((l, j, s) => {
    const w = Math.sin(t * 1.7 - s * 2.2) * env, d = Math.sin(t * 2.6 - s * 1.8) * dance;
    switch (l) {
      case 0: return [.0, .05, .07][j] * d + [0, .012, .02][j] * w - .1 * wind * (j ? 1 : 0) + .07 * open * (j ? 1 : 0);
      case 1: return (j ? .10 : .07) * w + (j ? .16 : .13) * d + .5 * wind * (j ? .8 : 1) - .24 * open * (j ? .3 : 1); case 2: return (j ? .09 : .06) * Math.sin(t * 1.7 + 1.4 - s * 2) * env + (j ? .15 : .12) * Math.sin(t * 2.6 + 2 - s * 1.8) * dance - .42 * wind * (j ? .8 : 1) + .14 * open;
      case 3: return .055 * Math.sin(t * 2.1 - s * 3.1) * env + .05 * d - .10 * pull * (.5 + s) + .16 * swing * (.4 + s) + .09 * lift - .10 * wind + .11 * open;
      case 4: return .04 * Math.sin(t * 2.1 + .8 - s * 2.6) * env - .09 * pull * (.4 + s) + .10 * swing - .07 * open + .05 * wind; default: return .035 * Math.sin(t * 2.1 + 2 - s * 2.6) * env - .07 * pull * (.4 + s) - .06 * swing - .05 * open;
    }
  });
  const draw = drawer(k, "who", ALL, { T: t, ink, live: env, alpha: gone }), up = 6 * Math.sin(t * 1.5) * dance * size, shown = bump(t, 2.9, 3.4, 5.6, OPEN);
  if (shown > .01) { const foot = Y + 226 * size + up; draw(0, { ...body, pose: [X - MID[0], TOE[1] + (TOE[1] - foot) * .5 + 226 * size * .62 - MID[1] + 2, size, -lean], stretch: [wide, -.62], move: [0, 1, 0, 0], alpha: .5 * shown * gone }); }
  const stars = (front: boolean) => { if (t < TOUCH || t > 10.3) return; for (let i = 0; i < STARS.length; i++) { const s = STARS[i]; if (t < s.born) continue; const [x, y, n, a] = starAt(i, t); if (n > .12 !== front || a <= 0) continue; const big = s.size * (1 + .3 * n) * (1 + .22 * Math.sin(t * 5 + i * 2)) * (.72 + .5 * ease(t, 4.4, OPEN)); k.bit(x, y, big * (s.kind === 1 ? 2.1 : s.kind === 2 ? 1.1 : 1), s.kind === 1 ? 0 : i + t * (s.kind === 2 ? .8 : .2), .97, 1, .99, a * gone, s.kind, s.kind === 2 ? t * 1.6 + i : rnd(i)); } };
  // Strokes of light behind it where it goes, as long as it goes fast; and round it in the dance.
  for (let i = 0; i < 100; i++) { const born = OFF + (HOME - OFF) * i / 100, u = t - born; if (u < 0 || u > .8) continue; const [x, y, s] = FLY(born), [x1, y1] = FLY(born + .05), v = Math.hypot(x1 - x, y1 - y) / .05, a = clamp((v - 90) / 220) * ease(u, 0, .12) * (1 - ease(u, .25, .8)); if (a <= .01) continue; const side = (rnd(i) - .5) * 330 * s, turn = Math.atan2(y1 - y, x1 - x); k.bit(x - Math.sin(turn) * side, y + Math.cos(turn) * side + 40 * s, 46 + 50 * rnd(i + 1), turn, .80, .97, 1, .7 * a * gone, 3, rnd(i + 2)); if (i % 2) k.bit(x - Math.sin(turn) * side * 1.1, y + Math.cos(turn) * side + 60 * s + 24 * u, 5 + 5 * rnd(i + 3), i, .97, 1, 1, a * gone, i % 4 === 1 ? 0 : 1, rnd(i)); }
  stars(false); flush();
  draw(0, { ...body, pose: [X - MID[0], Y - MID[1] + up, size, lean + .03 * Math.sin(t * 1.3) * dance], stretch: [wide, 1], move: [bump(t, 4, OPEN, 7, 8.6), 0, 0, 0] });
  stars(true);
  // The toe in the water.
  if (age > 0 && age < .9) for (let i = 0; i < 13; i++) { const side = rnd(i + 70) * 2 - 1, v = 60 + 95 * rnd(i + 71); k.bit(TOE[0] - 18 + side * (8 + 60 * age), TOE[1] - v * age + 190 * age * age, 3 + 2.4 * rnd(i + 72), side * .5, .92, 1, 1, ease(age, 0, .04) * (1 - ease(age, .5, .85)) * gone, 4, 0); }
  // When it throws its arms open: a wreath of stars and flowers.
  const v = t - OPEN; if (v > 0 && v < 1.6) for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + .1 * rnd(i), life = .8 + .7 * rnd(i + 80); if (v > life) continue; const d = 60 + 430 * slow(v, 1.9) * (.75 + .35 * rnd(i + 81)); k.bit(X + Math.cos(a) * d, Y - 10 + Math.sin(a) * d * .82 + 30 * v * v, (i % 3 ? 7 + 6 * rnd(i + 82) : 17), i % 3 ? a : 0, .97, 1, 1, ease(v, 0, .08) * (1 - ease(v / life, .55, 1)) * gone, i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : 2, i % 3 === 2 ? v * 3 + i : rnd(i)); }
  // The stars over the lake twinkle all the time.
  for (let i = 0; i < 16; i++) { const p = t * (.35 + .25 * rnd(i + 90)) + rnd(i + 91), u = p % 1, n = Math.floor(p); k.bit(90 + 560 * rnd(i + n * 3), 240 + 220 * rnd(i + n * 5 + 1), 10 * Math.sin(u * 3.14), 0, .97, 1, 1, .85 * Math.sin(u * 3.14) * env * gone, 1, 0); }
  flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const bell = (at: number, tone: number, how: number, long = 1.3, pan = 0) => { wind(at, long, { kind: "bandpass", tone: [[0, tone], [1, tone]], loud: [[.02, how], [.25, how * .4]], q: 40, pan: [pan, pan] }); };
  wind(.3, 10.8, { kind: "bandpass", tone: [[0, 420], [.5, 620], [1, 420]], loud: [[.1, .12], [.9, .1]], q: .7 });
  for (let i = 0; i < 5; i++) wind(.8 + i * 2.1, 1.1, { deep: true, kind: "bandpass", tone: [[0, 210], [.5, 300], [1, 190]], loud: [[.5, .12]], q: 3, pan: [.3, .3] });
  say(282, 1.05, .4, 1.1); wind(OFF, 1.9, { kind: "bandpass", tone: [[0, 500], [.4, 1300], [1, 450]], loud: [[.4, .3]], q: 1.2, pan: [-.3, .4] });
  thud(TOUCH, 420, 230, .12, .25); wind(TOUCH, .35, { kind: "bandpass", tone: [[0, 1500], [1, 700]], loud: [[.1, .35]], q: 3 });
  [1047, 1319, 1568, 2093, 1760, 2349, 2637, 2093, 3136, 2637, 3520, 3136, 4186].forEach((f, i) => bell(TOUCH + .12 + i * .2, f, .9, 1.3, (i % 3 - 1) * .5));
  wind(4.4, 2, { kind: "bandpass", tone: [[0, 500], [.9, 1900], [1, 1600]], loud: [[.85, .45]], q: 1.2, pan: [-.5, .5] }); say(282, OPEN - .05, .85, 1); thud(OPEN, 100, 45, .8, .4); wind(OPEN, 1.7, { kind: "bandpass", tone: [[0, 2600], [1, 700]], loud: [[.05, .55]], q: .9 }); [2093, 2637, 3136, 4186].forEach((f, i) => bell(OPEN + .02 + i * .04, f, 1.1, 2.2, i / 2 - .75));
  for (let i = 0; i < 9; i++) bell(7 + i * .27, [3136, 2637, 2349, 2093, 1760, 1568, 1319, 1175, 1047][i], .5, 1.2, rnd(i) - .5); wind(BACK, 1.5, { kind: "bandpass", tone: [[0, 500], [.5, 1100], [1, 420]], loud: [[.4, .25]], q: 1.2, pan: [.3, -.2] }); say(417, 9.4, .16, .8);
}

export const gardevoirLake: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 5 }, voices: [282, 417], net: [54, 54], programs: { land: LAND, who: WHO, bits: BITS }, paint, score };
