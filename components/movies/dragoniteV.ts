// Dragonite V, Evolving Skies 192. It lies on its back in the air and laughs, and the red birds go past. Then it tips over and drops into the mist, the whole flock after it; for a moment there is only the cloud. It shoots out again, swings over the valley from one side to the other with the birds behind it, spins once like a top, throws its wings open, and the wind of that blows the mist out of the valley.
// Dragonite, Fearow and every Spearow are cut out of the painting, the mist is the painted mist, and the wind is brushed in its colours.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4, MID = [350, 370];
/* ---------- When ---------- */
const TIP = 2.2, GONE = 3.24, OUT = 3.42, GALE = 6.95;
const CLOUD = [285, 668];

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 430, 300, 330], [1.9, 400, 330, 370], [2.9, 345, 440, 390], [3.3, 310, 540, 390], [3.7, 360, 540, 390], [4.45, 460, 440, 390], [5.1, 420, 310, 390], [5.65, 280, 340, 390], [6.3, 310, 400, 390], [6.95, 350, 380, 380], [7.4, 350, 420, 389], [8.6, 352, 440, 389], [9.4, 352, 440, 389]], .3)
  : soften([[.95, 430, 280, 520], [1.9, 400, 320, 600], [2.9, 367, 430, 660], [3.3, 350, 520, 655], [3.7, 360, 500, 655], [4.4, 380, 430, 673], [5.1, 367, 290, 673], [5.65, 350, 310, 673], [6.3, 350, 390, 673], [6.95, 360, 370, 650], [7.4, 367, 400, 673], [8.6, 367, 360, 650], [9.4, 367, 360, 650]], .3));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .08) : 0);
const quake = (t: number) => .35 * hit(t, OUT + .1, 4) + .8 * hit(t, GALE, 3);

/* ---------- Its way: where its middle is, how large, and how far it has turned. Once all the way round, so it ends as it began ---------- */
const FLY = soften([[.3, 350, 370, 1, 0], [1.5, 350, 370, 1, 0], [TIP, 356, 346, 1.03, .1], [2.7, 338, 430, .86, -.28], [3.1, 305, 590, .5, -.5], [GONE, 288, 660, .36, -.4], [3.33, 296, 664, .38, -.1], [OUT, 322, 630, .42, .12], [3.75, 450, 500, .56, .3], [4.4, 540, 350, .64, .2], [5.15, 420, 245, .72, -.3], [5.65, 225, 290, .86, -.5], [6.1, 250, 430, 1, -.15], [6.48, 330, 430, 1.06, -.25], [GALE, 340, 392, 1.1, -6.1], [7.5, 350, 372, 1.05, -6.3], [8.6, 350, 366, 1, -6.2832], [9.4, 350, 370, 1, -6.2832]], .17);
const fly = path(FLY);
/** Where it has gone: nothing of it is seen inside the cloud. */
const seen = (t: number) => 1 - bump(t, GONE - .1, GONE, OUT - .08, OUT + .02);

const BODY_ = limbs([
  { way: [[331, 433, 80], [410, 335, 66], [475, 295, 36]] },
  { way: [[480, 270, 34], [475, 215, 46]], on: [0, 2], front: 4 },
  { way: [[318, 500, 50], [252, 552, 38], [153, 545, 34], [81, 486, 24]], on: [0, 0] },
  { way: [[275, 365, 42], [215, 396, 36], [122, 355, 40]], on: [0, 0] }, { way: [[425, 395, 46], [395, 460, 46], [377, 535, 44]], on: [0, 0], front: 2 },
  { way: [[366, 285, 28], [406, 262, 28]], on: [0, 1], front: 2 }, { way: [[475, 385, 32], [444, 336, 28]], on: [0, 1], front: 2 },
  { way: [[362, 262, 26], [290, 225, 40], [222, 182, 26]], on: [0, 1] }, { way: [[500, 368, 24], [560, 372, 44], [643, 450, 28]], on: [0, 1] },
  { way: [[450, 186, 12], [440, 160, 12], [474, 140, 10]], on: [1, 1], front: 3 }, { way: [[500, 196, 12], [545, 175, 12], [594, 180, 10]], on: [1, 1], front: 3 },
]);
/* The birds beat their wings: what is far out along them comes nearer, and lifts. `move` is which way the wings lie, how far they are folded, and how large it is. */
const WHO = figuresOf([1700, 1220], `if(who<.5) p=limb(p); else { vec2 d=p-foot, v=vec2(cos(move.x),sin(move.x)); float far=dot(d,v), k=smoothstep(.1,.45,abs(far)/move.z); d-=v*far*k*move.y*.5; d+=vec2(v.y,-v.x)*k*abs(far)*move.y*.75; p=foot+d; }`,
  `b*=mix(vec3(1.),vec3(1.06,1.03,.97),shine.r); float mist=smoothstep(0.,1.,move.w); b=mix(b,vec3(.80,.89,.93),mist);`, "", BODY_.glsl);
const LAND = landOf(CARD, 30, "uniform float front, blown, sun; uniform vec2 at;", `
  vec2 d=p-at; float r=length(d)+1., ring=exp(-pow((r-front)/85.,2.))*blown; vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,60.,min(e.x,e.y));
  /* The mist is never quite still, and trees bend when the wind comes by. */
  float pale=smoothstep(.62,.84,dot(land(p),vec3(.33))); vec2 q=p+in_*env*(vec2(fb(p*.006+vec2(T*.11,0.))-.5,fb(p*.006+vec2(9.,T*.09))-.5)*(16.+26.*pale)-d/r*ring*26.+vec2(sin(T*7.+p.y*.04),0.)*ring*4.);
  vec3 c=land(q); /* Behind the wind the valley is clear and has the sun on it. */ float clear=sun*smoothstep(front+60.,front-160.,r); float l=dot(c,vec3(.3,.55,.15)); vec3 n=mix(c,(c-.5)*1.13+.475,clear); n=mix(n,n*vec3(1.05,1.02,.98)+vec3(.02,.012,.0),clear); float ray=smoothstep(.35,.9,fb(vec2((p.x+p.y*.55)*.012,T*.12)))*smoothstep(760.,120.,p.y); return n+vec3(.085,.07,.035)*ray*clear+ring*.10*vec3(.9,1.,1.);`, "vec3(.62,.75,.8)");
/* 0 a puff of the painted mist, 1 a stroke of wind, 2 a leaf, 3 a small feather. */
const BITS = bitsOf(`float r=length(q);
  if(k.x<.5){ float n=fb(q*1.7+k.y*31.), m=fb(q*4.6+k.y*17.); a=smoothstep(.98,.25,r+(n-.5)*.9+(m-.5)*.28); vec2 at=(vec2(120.,350.)+q*vec2(52.,24.)+k.y*vec2(24.,10.)+(m-.5)*vec2(30.,16.))/vec2(674.,842.); b=texture(L,at).rgb*c.rgb; b=mix(b,b*vec3(.86,.92,.98),smoothstep(-.1,.8,q.y+(n-.5))); }
  else if(k.x<1.5){ float x=q.x*.5+.5, arch=(k.y-.5)*1.1, y=q.y*2.4-arch*(1.-q.x*q.x), wide=.36*pow(x,.6)*pow(1.-x,.5)*2.; float hair=ns(vec2(q.x*2.+k.y*40.,y*11.)); a=smoothstep(0.,.5,(wide-abs(y))/max(wide,.02)+(hair-.6)*.7)*smoothstep(0.,.25,x)*smoothstep(1.,.6,x); }
  else if(k.x<2.5){ float f=max(abs(cos(k.y)),.2); vec2 z=vec2(q.x,q.y/f); float w=.42*(1.-z.x*z.x); a=smoothstep(.06,-.06,abs(z.y)-w); b*=mix(.82,1.1,smoothstep(-.1,.1,z.y)); }
  else { float x=q.x*.5+.5, y=q.y*2.2-.4*(1.-q.x*q.x)+.2, w=.42*sqrt(max(x*(1.-x),0.))*1.7; a=smoothstep(.08,-.05,abs(y)-w)*(.75+.25*ns(vec2(q.x*3.,y*16.)+k.y*20.)); b=mix(b,vec3(.98,.9,.82),smoothstep(.55,1.,x)); }`);

/* ---------- The birds: where each is painted on the card, and where on the sheet ---------- */
const FEAROW: Figure = { sheet: [1186, 0, 510, 400], part: [475.4, 580.6, 214.7, 168.4], foot: [586, 660] };
const SMALL: Figure[] = [[636.2, 511.6, 69.9, 1186, 410], [447.6, 582.3, 61.5, 1346, 410], [396.7, 669.9, 61.5, 1506, 410], [76.4, 814.7, 69.9, 1186, 570], [195.1, 842.4, 75.8, 1346, 570], [355.8, 804.1, 61.5, 1506, 570], [455.6, 800.8, 75.8, 1186, 730], [560.8, 841.2, 75.8, 1346, 730], [412.2, 871.9, 75.8, 1506, 730], [114.2, 192.6, 49.7, 1186, 890], [65.4, 256.1, 52.2, 1346, 890], [144.5, 262, 52.2, 1506, 890], [86.5, 198.9, 28.6, 1186, 1050]].map(([x, y, s, u, v]) => ({ sheet: [u, v, 150, 150], part: [x, y, s, s], foot: [x + s / 2, y + s / 2] }));
const ALL = [{ sheet: [0, 0, 1176, 944], part: [54.5, 117.7, 618.7, 496.7], foot: MID }, FEAROW, ...SMALL], N = SMALL.length;
/** Bird `i` (0 is Fearow) at `t`: x, y, how large. It keeps its own place in the flock, a little behind Dragonite. */
function birdAt(i: number, t: number) {
  const home = ALL[i + 1].foot, late = .2 + .045 * i, [x, y, s] = fly(t - late), away = ease(t, TIP + .05 * i, TIP + 1.1 + .05 * i) * (1 - ease(t, 7.5 + .04 * i, 9.3)), own = rnd(i + 3), a = i * 2.4 + t * (1.7 + .5 * own), wide = (i ? 215 + 75 * own : 275) * (.42 + .62 * s), gust = 95 * hit(t, GALE, 1.7);
  return [mix(home[0] + 9 * Math.sin(t * 1.3 + i) * ease(t, .3, 1), x + Math.cos(a) * (wide + gust), away) - (i > 8 ? 26 * bump(t, .4, 1.6, 1.8, 3) : 0), mix(home[1] + 7 * Math.sin(t * 1.7 + i * 2) * ease(t, .3, 1), y + Math.sin(a) * (wide + gust) * .72, away), mix(1, (i ? .75 + .5 * own + (i > 8 ? .45 : 0) : .92) * (.45 + .65 * s), away), away, Math.sin(a)];
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole, since = t - GALE, blown = since > 0 ? ease(since, 0, .08) * (1 - ease(since, .7, 1.5)) : 0, front = since > 0 ? 40 + 1000 * slow(since, .95) : 0; gl.disable(gl.BLEND);
  const [X, Y, size, round] = fly(t);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, at: [X, Y], front, blown, sun: since > 0 ? 1 - ease(t, 8.6, 10.2) : 0 }); gl.enable(gl.BLEND); if (whole >= 1) return;
  // Two kinds of flying: it lies on its back and laughs, or it beats its wings.
  const laugh = env * (1 - ease(t, TIP - .3, TIP + .3)) + env * ease(t, 7.7, 8.6), busy = bump(t, TIP + .1, TIP + .6, GALE - .3, GALE), curl = bump(t, TIP - .5, TIP, TIP + .3, TIP + .8) + bump(t, GALE - .55, GALE - .1, GALE, GALE + .2), open = ease(t, GALE - .02, GALE + .22) * (1 - ease(t, 7.6, 9.1)), beat = Math.sin(t * 8.5), ha = Math.sin(t * 10.5) * (.6 + .4 * Math.sin(t * 1.9));
  const bend = BODY_.pose((l, j, s) => {
    const slowly = Math.sin(t * 2 - s * 1.7) * env;
    switch (l) {
      case 0: return .022 * ha * laugh * (j ? 1 : .4) + .015 * slowly - .1 * curl + .07 * open;
      case 1: return .05 * ha * laugh - .14 * curl + .16 * open + .06 * busy * Math.sin(t * 3);
      case 2: return .1 * Math.sin(t * 2.3 - s * 2.6) * env * (1 + .8 * busy) + .16 * curl - .1 * open;
      case 3: return (j ? .16 : .1) * Math.sin(t * 5.2 - j) * laugh + .2 * curl - .13 * open + .1 * busy * Math.sin(t * 4 + 1);
      case 4: return (j ? .12 : .06) * Math.sin(t * 5.2 + 2.6 - j) * laugh - .13 * curl + .12 * open + .08 * busy * Math.sin(t * 4 + 3);
      case 5: return .14 * ha * laugh - .16 * open + .1 * slowly; case 6: return .1 * Math.sin(t * 10.5 + 1) * laugh + .3 * open;
      case 7: return (j ? .3 : .24) * beat * busy + .05 * slowly - .22 * curl + .2 * open; case 8: return -(j ? .3 : .24) * beat * busy - .05 * slowly + .22 * curl - .24 * open;
      default: return .12 * Math.sin(t * 3.1 - s * 2 + l) * env * (1 + 1.2 * busy);
    }
  });
  const draw = drawer(k, "who", ALL, { T: t, ink, live: env, alpha: gone }), over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const birds = Array.from({ length: N + 1 }, (_, i) => {
    const [x, y, s, away, near] = birdAt(i, t), [x1, y1] = birdAt(i, t + .06), { foot, part } = ALL[i + 1], head = i ? -2 : -2.25;
    // It looks where it goes, more and more once it has left its place.
    const v = [(x1 - x) / .06, (y1 - y) / .06], far = Math.hypot(v[0], v[1]) + 60, dir = [mix(Math.cos(head), v[0] / far, away) + .02, mix(Math.sin(head), v[1] / far, away)], turn = Math.atan2(dir[1], dir[0]) - head;
    const flap = (i ? .5 + .5 * Math.sin(t * (13 + 3 * rnd(i)) + i * 2) : .5 + .5 * Math.sin(t * 7)) * env, hid = away * bump(t, GONE - .5 + .03 * i, GONE - .1 + .03 * i, OUT + .02 * i, OUT + .25 + .02 * i);
    return { behind: away > .3 && near < 0, who: i + 1, more: { pose: [x - foot[0], y - foot[1], s, turn], move: [i ? -.38 : -.58, flap * (i ? .95 : .6), part[2], .85 * hid], alpha: gone * (1 - .45 * hid) } };
  });
  for (const b of birds) if (b.behind) draw(b.who, b.more);
  const wind = (front: boolean) => {
  // Wisps that it draws after it on the way round.
  for (let i = 0; i < 64; i++) { if (front) break; const born = OUT + .1 + (GALE - OUT - .1) * i / 64, age = t - born; if (age < 0 || age > 1) continue; const [x, y, s] = fly(born), [x1, y1] = fly(born + .05), a = Math.atan2(y1 - y, x1 - x), side = (rnd(i) - .5) * 230 * s; k.bit(x - Math.sin(a) * side, y + Math.cos(a) * side, (60 + 80 * rnd(i + 2)) * (.6 + .6 * s) * (1 + .4 * age), a, .95, .99, 1, .62 * ease(age, 0, .14) * (1 - ease(age, .3, 1)) * gone, 1, rnd(i + 5)); }
    for (let i = 0; i < 110; i++) { if (since < 0 || front !== (i % 9 === 0)) continue; const at = .5 * rnd(i + 7) ** 1.6, u = since - at, life = .7 + .7 * rnd(i + 8); if (u < 0 || u > life) continue; const p = u / life, a = rnd(i) * 6.283 + 1.5 * slow(u, 1.6), d = (front ? 330 : 90) + 620 * slow(u, 1.5) * (.6 + .6 * rnd(i + 9)); k.bit(X + Math.cos(a) * d, Y + Math.sin(a) * d * .8, 55 + 85 * rnd(i + 10) + 60 * p, a + 1.15, .96, 1, 1, .75 * ease(p, 0, .16) * (1 - ease(p, .45, 1)) * gone, 1, rnd(i + 11)); }
  };
  over(); k.clear(); wind(false); k.set(programs.bits, { L: 0 }); k.bits(programs.bits); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const there = seen(t); if (there > .003) draw(0, { ...bend, pose: [X - MID[0], Y - MID[1], size, round], move: [0, 0, 0, .7 * (1 - there)], shine: [since > 0 ? 1 - ease(t, 8.6, 10) : 0, 0, 0, 0], alpha: gone * there });
  for (const b of birds) if (!b.behind) draw(b.who, b.more);
  over(); k.clear();
  // The mist it goes into: it closes over it, swells, and is thrown up when it comes out again.
  const fog = bump(t, 2.7, GONE - .25, GALE, GALE + .7) * gone, swell = bump(t, GONE, OUT, OUT, OUT + .9), burst = Math.max(0, t - OUT);
  if (fog > 0) for (let i = 0; i < 40; i++) { const a = rnd(i + 1) * 6.283, r = Math.sqrt(rnd(i + 2)), up = i % 3 === 0 ? slow(burst, 2.4) * (190 + 220 * rnd(i + 5)) : 0, x = CLOUD[0] + Math.cos(a) * r * (175 + 40 * swell) + 12 * Math.sin(t * .7 + i) + up * (.5 + .7 * Math.cos(a)), y = CLOUD[1] + 14 + Math.sin(a) * r * (50 + 22 * swell) - up * .75 + 30 * burst * burst * (up ? .3 : 0), d = Math.hypot(x - X, y - Y) + 1, push = since > 0 ? 420 * slow(since, 2) : 0; k.bit(x + (x - X) / d * push, y + (y - Y) / d * push, (62 + 62 * rnd(i + 3)) * (1 + .25 * swell + .2 * Math.min(burst, 1.5) * (up ? 1 : 0)), .5 * Math.sin(i) + .08 * t, 1, 1, 1, fog * (up ? 1 - ease(burst, .5, 1.7) : 1) * .82, 0, rnd(i + 4)); }
  // A few strokes of the gale in front, and leaves and small feathers that come down slowly.
  if (since > 0) {
    wind(true);
    const GREEN = [[.45, .58, .36], [.35, .52, .44], [.58, .66, .4], [.3, .47, .45]], RED = [[.93, .5, .47], [.86, .58, .4]];
    for (let i = 0; i < 74; i++) { const life = 1.6 + 1.6 * rnd(i + 30); if (since > life) continue; const p = since / life, feather = i % 5 === 0, a = rnd(i + 31) * 6.283, d = 60 + (260 + 520 * rnd(i + 32)) * slow(since, 1.7), [r, g, b] = feather ? RED[i % 2] : GREEN[i % 4]; k.bit(X + Math.cos(a + .5 * since) * d + 16 * Math.sin(t * 2 + i), Y + 40 + Math.sin(a + .5 * since) * d * .85 + 34 * since * since, (feather ? 11 : 6) + 6 * rnd(i + 33), a + since * (2 + 2 * rnd(i + 34)), r, g, b, ease(p, 0, .06) * (1 - ease(p, .7, 1)) * gone, feather ? 3 : 2, since * (4 + 3 * rnd(i + 35)) + i); }
  }
  k.set(programs.bits, { L: 0 }); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.4, 10, { deep: true, kind: "bandpass", tone: [[0, 260], [.5, 420], [1, 260]], loud: [[.1, .22], [.85, .2]], q: .7 });
  for (let i = 0; i < 9; i++) wind(.6 + i * .19, .13, { kind: "bandpass", tone: [[0, 900], [1, 500]], loud: [[.4, .05]], q: 2, pan: [-.5, .3] });
  say(149, .95, .4, 1.25); say(21, 1.75, .28, 1.2); wind(TIP, 1.7, { deep: true, kind: "lowpass", tone: [[0, 1500], [1, 240]], loud: [[.3, .7], [1, .2]], pan: [.2, -.3] });
  wind(GONE - .1, .6, { deep: true, kind: "lowpass", tone: [[0, 220], [1, 500]], loud: [[.6, .4]] }); thud(OUT, 120, 48, .5, .5); wind(OUT - .05, 1.2, { deep: true, kind: "lowpass", tone: [[0, 400], [.2, 2100], [1, 500]], loud: [[.12, 1], [.6, .4]], pan: [-.3, .5] }); say(22, OUT + .35, .35, 1);
  for (let i = 0; i < 7; i++) wind(OUT + .3 + i * .3, .24, { deep: true, kind: "lowpass", tone: [[0, 260], [.4, 800], [1, 240]], loud: [[.4, .4]], pan: [.5 - i * .15, .4 - i * .15] });
  thud(GALE, 95, 30, 1.1, .9); wind(GALE - .04, 2.6, { deep: true, kind: "lowpass", tone: [[0, 500], [.08, 3000], [.4, 900], [1, 220]], loud: [[.05, 1.5], [.4, .6]], pan: [-.2, .3] }); wind(GALE, 2.8, { kind: "bandpass", tone: [[0, 600], [.3, 1500], [1, 700]], loud: [[.12, .5], [.6, .2]], q: 1.2, pan: [.5, -.5] }); say(149, GALE - .02, .95, .95);
  say(21, 8.1, .22, 1.3); say(21, 8.5, .16, 1.1);
}

export const dragoniteV: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [149, 21, 22], net: [52, 44], programs: { land: LAND, who: WHO, bits: BITS }, paint, score };
