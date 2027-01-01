// Umbreon V, Evolving Skies 189. Two big ones have it with its back to the alley, and they come closer. It looks at them. The lantern goes out, a cloud goes over the moon, and there are only two red eyes and some yellow rings, now here, now there, and nearer every time. Then the moon comes out: it sits right behind them, as large as the wall, and its light runs over them. When the lantern burns again Umbreon sits where it sat; the two of them look up over the edge very carefully, and it looks back once.
// The alley, Umbreon and the two are the painting, and nothing else is in it: Umbreon only ever sits as it is painted, and the moonlight is the painting lit up.
import { bump, ease, mix, clamp, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2, SHEET = [1970, 1940];
/* ---------- When ---------- */
const NEAR = 1.3, DARK = 2.15, AWAY = 2.95, FIRST = 5, SECOND = 5.45, SITS = 6.2, LIGHT = 6.75, GLARE = 7.74;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 300, 300], [1.9, 385, 330, 330], [2.7, 372, 270, 270], [3.3, 300, 290, 380], [3.9, 440, 320, 380], [4.6, 380, 380, 389], [SECOND, 375, 420, 389], [6.2, 385, 360, 389], [7.3, 380, 330, 350], [8.4, 372, 400, 380], [9.3, 370, 430, 389]], .26)
  : soften([[.95, 385, 290, 480], [1.9, 380, 330, 600], [2.7, 375, 246, 430], [3.3, 330, 250, 620], [3.9, 400, 270, 640], [4.6, 372, 360, 673], [SECOND + .05, 367, 385, 673], [6.2, 372, 320, 660], [7.2, 385, 292, 560], [8.1, 367, 345, 673], [9.4, 367, 345, 673]], .26));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .12 * bump(t, NEAR, NEAR + .2, 1.8, 2.1) + .5 * hit(t, FIRST + .04, 4) + .8 * hit(t, SECOND + .16, 4);

/* ---------- Where its eyes and rings are in the dark: from when, until when, where it sits, how large it is there, and how it leans ---------- */
const SEEN = [[3.04, 3.62, 168, 300, .6, -.06], [3.6, 4.14, 596, 352, .78, .07], [4.12, 4.6, 214, 452, 1.02, -.05], [4.62, 6.02, 385, 800, 2.05, 0]];

const SIT = limbs([{ way: [[395, 400, 70], [385, 330, 60], [364, 255, 44], [360, 205, 48]] }, { way: [[338, 182, 14], [315, 160, 18], [290, 142, 14]], on: [0, 3], front: 3 }, { way: [[390, 182, 14], [412, 160, 18], [438, 142, 14]], on: [0, 3], front: 3 }, { way: [[468, 348, 14], [488, 320, 22], [500, 288, 26], [512, 258, 16]], on: [0, 0], front: 3 }]);
/* In the dark only the rings and the eyes are left of it. `move`: how dark it is, how much its rings shine, how red its eyes are, how much of it is nothing but them. */
/* Which of it is ring (red) and which is eye (green) lies beside it on the sheet. */
const NIGHT = `float ring=0., eye=0.; if(who<.5){ vec2 g=texture(H,u+vec2(${(660 / 1970).toFixed(6)},0.)).rg; ring=g.r; eye=g.g; } vec3 day=b; b*=mix(vec3(1.),vec3(.17,.18,.33),move.x); b=mix(b,min(vec3(1.),day*vec3(.55,.52,.36)+vec3(.50,.44,.20)),ring*move.y); b=mix(b,min(vec3(1.),day*1.25+vec3(.14,.02,.02)),eye*max(move.y,move.z)); a*=mix(1.,max(ring,eye),move.w);`;
const SITS_ = figuresOf(SHEET, "p=limb(p);", NIGHT, "", SIT.glsl);
/* The two: they breathe, and their manes move. `move`: how dark, how much moonlight falls on them. */
const TWO = figuresOf(SHEET, "float up=clamp((872.-p.y)/420.,0.,1.); p.x+=live*up*(3.*sin(T*1.9+who+p.y*.012)+2.*up*sin(T*3.1+p.x*.03)); p.y+=live*up*2.5*sin(T*1.6+who*2.+p.x*.006);",
  "b*=mix(vec3(1.),vec3(.2,.2,.38),move.x); b+=b*move.y*vec3(1.1,1.05,.7)+move.y*vec3(.05,.05,.02);");
const LAND = landOf(CARD, 30, "uniform float dark, lamp, flash, moonlit; uniform vec4 cut;", `
  vec3 c=land(p); float moon=smoothstep(82.,64.,length(p-vec2(392.,97.))), halo=exp(-max(0.,length(p-vec2(392.,97.))-66.)/90.);
  /* The lantern: what it lights goes dark with it. */
  float by=exp(-length((p-vec2(196.,170.))*vec2(1.,.8))/120.); c*=1.-(1.-lamp)*by*.55; float glass=smoothstep(26.,10.,length((p-vec2(194.,164.))*vec2(1.2,.7))); c=mix(c,vec3(.17,.15,.23)*(.6+c),glass*(1.-lamp));
  vec3 night=c*vec3(.17,.18,.36)+vec3(.0,.0,.012); night*=mix(.5,1.,moonlit); night=mix(night,c*mix(vec3(.16,.17,.30),vec3(.96,.97,1.),moonlit),moon*.9); night+=halo*(1.-moon)*vec3(.12,.12,.20)*moonlit; c=mix(c,night,dark);
  /* Moonlight runs over the bricks where a blade goes by. */ float d=dot(p-cut.xy,vec2(cos(cut.z),sin(cut.z))); c+=c*exp(-d*d/9000.)*cut.w*vec3(4.2,4.1,3.5); return c+flash*c*vec3(1.,.95,.7);`, "vec3(.36,.32,.45)");
/* Snow off the wall, and dust. */
const BITS = bitsOf(`float r=length(q), n=fb(q*2.+k.y*30.); a=smoothstep(.95,.2,r+(n-.5)*mix(.35,1.,k.x))*mix(.95,.8,k.x); b*=.8+.4*n;`);

const ALL: Figure[] = [{ sheet: [0, 0, 650, 741], part: [280, 130, 250, 285], foot: [385, 410] }, { sheet: [0, 760, 480, 1176], part: [30, 284, 240, 588], foot: [140, 872] }, { sheet: [490, 760, 1016, 840], part: [196, 452, 508, 420], foot: [460, 872] }];

/** The moon comes out from behind its cloud. */
const moonlit = (t: number) => 1 - .94 * ease(t, DARK + .1, AWAY) * (1 - ease(t, FIRST - .04, FIRST + .16));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const flick = 1 - .5 * (.5 + .5 * Math.sin(t * 33)) * bump(t, DARK - .75, DARK - .4, DARK, DARK + .1) - .3 * (.5 + .5 * Math.sin(t * 31)) * bump(t, LIGHT + .1, LIGHT + .2, LIGHT + .5, LIGHT + .9), glare = bump(t, GLARE - .14, GLARE, GLARE + .2, 8.75);
  const lamp = flick * (1 - ease(t, DARK - .05, DARK + .03) * (1 - ease(t, LIGHT + .02, LIGHT + .2))) * (1 - .8 * glare), dark = Math.max(ease(t, DARK - .1, DARK + .25) * (1 - ease(t, LIGHT - .1, LIGHT + .5)) * .97, .74 * glare);
  /* The moonlight runs over them, from the left, and back from the right: a band of it, across the whole painting. */
  const run = (from: number) => { const p = (t - from) / .5; return p < 0 || p > 1 ? 0 : Math.sin(p * Math.PI); }, one = run(FIRST), two_ = run(SECOND), flash = .5 * hit(t, FIRST + .06, 5) + .75 * hit(t, SECOND + .1, 4.5), sweep = Math.max(one, two_), at = t < SECOND ? mix(-60, 760, (t - FIRST) / .5) : mix(800, -60, (t - SECOND) / .5);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, dark: dark * env, lamp: mix(1, lamp, env), flash, moonlit: moonlit(t), cut: [at, 400, t < SECOND ? .34 : -.34, sweep] }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const how = { T: t, ink, live: env, alpha: gone }, sit = drawer(k, "sits", ALL, how), two = drawer(k, "two", ALL, how), flush = () => { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); };
  const shine = ease(t, DARK - .3, DARK) * (1 - ease(t, LIGHT + .1, LIGHT + .9)) + glare, look = Math.max(bump(t, 1.7, 2.1, 8.2, 9), glare);
  k.clear();
  /* Umbreon as it is painted: it breathes, its ears turn, its tail goes from side to side; before it is gone it makes itself small. */
  const body = (t0: number, t1: number) => {
    const crouch = bump(t, AWAY - .3, AWAY - .06, AWAY, AWAY + .08) + .8 * hit(t, LIGHT, 7), perk = bump(t, t0, t0 + .12, t0 + .2, t0 + .5), rise = bump(t, FIRST - .1, FIRST + .15, SECOND + .2, t1), calm = env * (1 - .6 * bump(t, 1.4, 2, 2.7, 3));
    return SIT.pose((l, j, u) => { const slowly = Math.sin(t * 1.8 - u * 1.6); switch (l) {
      case 0: return [.0, .012, .03][j] * slowly * calm + [.0, -.03, .1][j] * bump(t, 1.5, 2.1, 2.7, 2.95) + [0, .02, -.05][j] * bump(t, 7, 7.5, 8.1, 8.8) + [0, .03, -.06][j] * rise + [0, 0, .05][j] * perk;
      case 1: return (j ? .1 : .06) * Math.sin(t * 2.1 - u) * env - .22 * bump(t, 1.2, 1.35, 1.5, 1.7) - .3 * crouch - .2 * perk + .12 * glare;
      case 2: return -(j ? .1 : .06) * Math.sin(t * 2.4 - u + 1) * env + .24 * bump(t, 1.45, 1.6, 1.75, 1.95) + .3 * crouch + .2 * perk - .12 * glare;
      default: return (.1 + .06 * j) * Math.sin(t * 2.2 - u * 2) * env + .16 * (rise + glare) * Math.sin(t * 7 - u * 2); } });
  };
  /* Snow lies on the wall: it jumps when the light comes and when the two go down, and then it comes down slowly through the moonlight, always behind Umbreon. */
  for (const [from, n, much] of [[FIRST, 40, .7], [SECOND + .12, 90, 1]]) { const u = t - from; if (u < 0 || u > 3.4) continue; for (let i = 0; i < n; i++) { const life = 1.2 + 2 * rnd(i + 11); if (u > life) continue; const f = rnd(i + 12) - .5, d = slow(u, 2.2), v = (110 + 250 * rnd(i + 13)) * much; k.bit(367 + f * 600 + f * 160 * d + 14 * Math.sin(t * 1.3 + i), 398 - v * d + 46 * u * u, 1.6 + 3.4 * rnd(i + 14) ** 2, i, .88, .89, 1, .7 * ease(u, 0, .08) * (1 - ease(u / life, .6, 1)) * gone, 0, rnd(i + 15)); } }
  flush();
  const wall = t < AWAY + .2 ? 1 - ease(t, AWAY - .06, AWAY + .08) : ease(t, SITS, SITS + .14), only = t < AWAY + .2 ? ease(t, 2.72, AWAY - .06) : 1 - ease(t, LIGHT - .1, LIGHT + .12);
  if (wall > .003) sit(0, { ...body(SITS, SITS + 1), stretch: [1 + .004 * Math.sin(t * 1.8) * env, 1 + .008 * Math.sin(t * 1.8) * env], move: [dark * env, shine, look * env, only], alpha: gone * wall });
  /* In the dark: first the rings, then the eyes, and nearer each time. The last time the moon comes out behind it. */
  const big = SEEN.length - 1;
  SEEN.forEach(([from, to, x, y, s, lean], i) => { const on = ease(t, from, from + .12) * (1 - ease(t, to - .14, to)); if (on <= .003) return; const out = i < big ? 1 : 1 - ease(t, FIRST - .04, FIRST + .14);
    sit(0, { ...body(from, to), pose: [x - 385, y - 410 - (i < big ? 8 * s * ease(t, from, to) : 16 * bump(t, FIRST - .05, FIRST + .2, SECOND + .2, to)), s, lean], move: [dark * env * (1 - .55 * clamp(flash + sweep * .4)), 1, 1, out], alpha: gone * on }); });
  /** The two in front: they come closer, turn round after it, are driven down, and look up again. */
  const threat = bump(t, NEAR, NEAR + .6, DARK, DARK + .5), lost = bump(t, 3, 3.4, FIRST - .1, FIRST + .05), struck = hit(t, FIRST + .06, 4.5), down = ease(t, SECOND + .08, SECOND + .46) * (1 - .62 * bump(t, 7, 7.42, GLARE - .02, GLARE + .12)) * (1 - ease(t, 8.35, 9.3)), fear = 2.4 * Math.sin(t * 34) * (bump(t, 7.1, 7.3, 8.6, 9.2) + .8 * bump(t, FIRST, FIRST + .1, SECOND, SECOND + .3));
  const lit = sweep * .75 + flash * .7, m = [dark * env * .96 * (1 - .4 * clamp(flash)), lit, 0, 0];
  two(2, { pose: [10 * threat + 16 * lost * Math.sin(t * 4.1) - 30 * struck + fear, 340 * down + 22 * struck, 1 + .075 * threat, .035 * lost * Math.sin(t * 4.1 + .6) - .09 * struck + .05 * down], stretch: [1 + .06 * down, 1 - .12 * down], move: m });
  two(1, { pose: [-6 * threat + 12 * lost * Math.sin(t * 3.7 + 2) - 18 * struck - 26 * down + fear, 505 * down + 26 * struck, 1 + .06 * threat, .07 * threat + .06 * lost * Math.sin(t * 3.7) - .18 * struck - .14 * down], move: m });
  const s = t - SECOND - .1; if (s > 0 && s < 1.6) for (let i = 0; i < 26; i++) { const f = rnd(i + 51) - .5; k.bit(367 + f * 620 * (1 + .3 * s), 800 - 150 * slow(s, 2) * rnd(i + 52), 46 + 70 * s + 30 * rnd(i + 53), i, .36, .34, .54, .42 * ease(s, 0, .12) * (1 - ease(s, .3, 1.6)) * gone, 1, rnd(i + 54)); }
  flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.4, 9.8, { deep: true, kind: "lowpass", tone: [[0, 260], [.5, 340], [1, 260]], loud: [[.1, .3], [.9, .25]] });
  thud(NEAR + .05, 70, 34, .6, .7); thud(NEAR + .55, 64, 30, .6, .8); wind(NEAR, 1, { deep: true, kind: "bandpass", tone: [[0, 120], [.5, 170], [1, 110]], loud: [[.5, .9]], q: 4 });
  for (let i = 0; i < 4; i++) wind(DARK - .45 + i * .12, .04, { kind: "bandpass", tone: [[0, 3200], [1, 2100]], loud: [[.3, .25]], q: 5, pan: [-.5, -.5] }); thud(DARK, 150, 40, .5, .5); say(197, 2.35, .5, .9);
  SEEN.forEach(([at, , x], i) => { wind(at - .08, .5, { kind: "lowpass", tone: [[0, 300], [.4, 900 + 160 * i], [1, 260]], loud: [[.35, .3 + .08 * i]], pan: [(x - 367) / 300, (x - 367) / 300] }); thud(at + .04, 72, 40, .3, .3 + .12 * i); });
  wind(4.5, .6, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 420]], loud: [[.9, .7]] });
  say(197, FIRST - .02, .95, .74); for (const [at, how, p] of [[FIRST, .8, -.5], [SECOND, 1, .5]]) { wind(at, 1.1, { kind: "lowpass", tone: [[0, 500], [.25, 2000], [1, 300]], loud: [[.2, .55 * how], [.6, .2 * how]], pan: [p, -p] }); thud(at + .05, 92, 32, .7, how * .7); }
  wind(SECOND + .2, .9, { deep: true, kind: "bandpass", tone: [[0, 300], [1, 130]], loud: [[.2, .8]], q: 3 }); thud(SECOND + .4, 60, 30, .5, .7); for (let i = 0; i < 4; i++) wind(LIGHT + .05 + i * .13, .04, { kind: "bandpass", tone: [[0, 2100], [1, 3000]], loud: [[.3, .2]], q: 5, pan: [-.5, -.5] });
  for (let i = 0; i < 6; i++) wind(7.15 + i * .09, .05, { kind: "bandpass", tone: [[0, 260], [1, 200]], loud: [[.4, .2]], q: 4 }); say(197, GLARE - .03, .8, 1); thud(GLARE + .08, 70, 36, .4, .5);
}

export const umbreonV: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [197], net: [48, 44], programs: { land: LAND, sits: SITS_, two: TWO, bits: BITS }, paint, score };
