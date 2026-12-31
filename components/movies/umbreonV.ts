// Umbreon V, Evolving Skies 189. Two big ones have it with its back to the alley, and they come closer. It looks at them. The lantern goes out, and then there are only two red eyes and some yellow rings, first on the wall, then over the roofs, across the moon, behind them, everywhere. Two blades of moonlight come down. When the lantern burns again Umbreon sits where it sat, and the two of them look up over the edge very carefully.
// The alley, Umbreon and the two are the painting; the blades are strokes of the brush that painted the moon.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs, type Limb } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2, SHEET = [1970, 1940], MOON = [392, 97];
/* ---------- When ---------- */
const NEAR = 1.3, DARK = 2.15, JUMP = 2.95, FIRST = 5.05, SECOND = 5.5, LIGHT = 5.65, SITS = 6.55, PEEK = 7.7;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 300, 300], [1.9, 385, 330, 330], [2.7, 372, 270, 260], [3.4, 370, 270, 380], [4.2, 370, 330, 389], [4.95, 380, 330, 389], [SECOND, 360, 450, 389], [6.4, 370, 430, 389], [7.4, 380, 330, 330], [8.4, 372, 400, 380], [9.3, 370, 430, 389]], .26)
  : soften([[.95, 385, 290, 480], [1.9, 380, 330, 600], [2.7, 375, 250, 420], [3.3, 367, 222, 673], [4.2, 367, 222, 673], [5, 367, 230, 673], [SECOND + .05, 367, 420, 673], [6.3, 367, 340, 673], [7.2, 385, 285, 520], [8.1, 367, 345, 673], [9.4, 367, 345, 673]], .26));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .12 * bump(t, NEAR, NEAR + .2, 1.8, 2.1) + .45 * hit(t, FIRST + .12, 5) + .9 * hit(t, SECOND + .12, 4) + .12 * hit(t, SITS, 7);

/* ---------- Umbreon in the air: where, how large, how far round, and which way it looks (-1 is to the right) ---------- */
const AIR = path(soften([[JUMP, 372, 262, .92, .5], [3.2, 300, 150, .74, .55], [3.45, 180, 105, .6, .1], [3.62, 110, 170, .55, -.5], [3.8, 190, 130, .6, .5], [4.05, 392, 112, .62, 0], [4.3, 560, 130, .7, -.5], [4.42, 640, 230, .8, -.7], [4.55, 520, 360, 1, -.15], [4.8, 260, 330, 1.05, .35], [5, 180, 180, .8, .7], [5.25, 330, 104, .66, .2], [5.6, 420, 104, .66, -.1], [6, 480, 150, .7, -.35], [6.35, 430, 290, .82, -.3], [SITS, 392, 338, .84, 0]], .07));
/** Which way it is turned: it goes round in the air at the ends of its way. */
const FACE = path([[0, 1], [3.55, 1], [3.72, -1], [4.36, -1], [4.5, 1], [4.93, 1], [5.08, -1], [5.95, -1], [6.12, 1], [END, 1]]);

const SIT = limbs([{ way: [[395, 400, 70], [385, 330, 60], [364, 255, 44], [360, 205, 48]] }, { way: [[338, 182, 14], [315, 160, 18], [290, 142, 14]], on: [0, 3], front: 3 }, { way: [[390, 182, 14], [412, 160, 18], [438, 142, 14]], on: [0, 3], front: 3 }, { way: [[468, 348, 14], [488, 320, 22], [500, 288, 26], [512, 258, 16]], on: [0, 0], front: 3 }]);
const P = [240, 250, 300, 130.6], at = (x: number, y: number, r: number): [number, number, number] => [P[0] + x * P[2], P[1] + y * P[3], r];
const RUN_: Limb[] = [{ way: [at(.5, .42, 36), at(.33, .42, 30), at(.2, .38, 20), at(.1, .38, 24)] }, { way: [at(.5, .42, 36), at(.72, .45, 30)] }, { way: [at(.74, .34, 9), at(.84, .28, 13), at(.98, .28, 12)], on: [1, 1], front: 2 }, { way: [at(.31, .62, 14), at(.2, .8, 9), at(.07, .95, 8)], on: [0, 1], front: 2 }, { way: [at(.26, .6, 11), at(.15, .75, 8), at(.02, .86, 7)], on: [0, 1] }, { way: [at(.74, .56, 14), at(.86, .62, 9), at(.98, .83, 8)], on: [1, 1], front: 2 }, { way: [at(.68, .62, 11), at(.79, .74, 8), at(.89, .92, 7)], on: [1, 1] }, { way: [at(.21, .28, 10), at(.3, .17, 12), at(.41, .1, 9)], on: [0, 2], front: 2 }];
const RUN = limbs(RUN_);

/* In the dark only the rings and the eyes are left of it. `move`: how dark it is, how much its rings shine, how red its eyes are, how much it is only an outline before the moon. */
const NIGHT = `float ring=smoothstep(.42,.6,b.r)*smoothstep(.36,.52,b.g)*mix(smoothstep(.02,.1,b.r-b.b)*spots(own),smoothstep(.03,.14,b.r-b.b),who), eye=max(smoothstep(.42,.6,b.r)*smoothstep(.42,.26,b.g),(1.-who)*smoothstep(.06,.16,b.r-b.g)*max(dab(own,vec2(337.,203.),19.),dab(own,vec2(386.,203.),19.))); vec3 day=b; b*=mix(vec3(1.),vec3(.17,.18,.33),move.x); b=mix(b,min(vec3(1.),day*vec3(1.16,1.1,.9)+vec3(.1,.08,0.)),ring*move.y); b=mix(b,min(vec3(1.),day*1.25+vec3(.14,.02,.02)),eye*max(move.y,move.z));`;
/** Where its rings are when it sits: the light along its back is not one of them. */
const SPOTS = `float dab(vec2 p, vec2 c, float r){ return smoothstep(r,r-5.,length(p-c)); } float spots(vec2 p){ return max(max(max(dab(p,vec2(311.,163.),23.),dab(p,vec2(414.,163.),23.)),max(dab(p,vec2(363.,185.),21.),dab(p,vec2(376.,328.),32.))),max(dab(p,vec2(433.,364.),30.),dab(p,vec2(493.,303.),29.))); }`;
const SITS_ = figuresOf(SHEET, "p=limb(p);", NIGHT, SPOTS, SIT.glsl), RUNS_ = figuresOf(SHEET, "p=limb(p);", NIGHT, SPOTS, RUN.glsl);
/* The two: they breathe, and their manes move. `move`: how dark, how much moonlight falls on them. */
const TWO = figuresOf(SHEET, "float up=clamp((872.-p.y)/420.,0.,1.); p.x+=live*up*(3.*sin(T*1.9+who+p.y*.012)+2.*up*sin(T*3.1+p.x*.03)); p.y+=live*up*2.5*sin(T*1.6+who*2.+p.x*.006);",
  "b*=mix(vec3(1.),vec3(.2,.2,.38),move.x); b+=b*move.y*vec3(1.1,1.05,.7)+move.y*vec3(.05,.05,.02);");
const LAND = landOf(CARD, 30, "uniform float dark, lamp, flash; uniform vec4 cut;", `
  vec3 c=land(p); float moon=smoothstep(82.,64.,length(p-vec2(392.,97.))), halo=exp(-max(0.,length(p-vec2(392.,97.))-66.)/90.);
  /* The lantern: what it lights goes dark with it. */
  float by=exp(-length((p-vec2(196.,170.))*vec2(1.,.8))/120.); c*=1.-(1.-lamp)*by*.55; float glass=smoothstep(26.,10.,length((p-vec2(194.,164.))*vec2(1.2,.7))); c=mix(c,vec3(.17,.15,.23)*(.6+c),glass*(1.-lamp));
  vec3 night=c*vec3(.17,.18,.36)+vec3(.0,.0,.012); night=mix(night,c*vec3(.92,.95,1.),moon*.9); night+=halo*(1.-moon)*vec3(.10,.10,.17); c=mix(c,night,dark);
  /* Moonlight runs over the bricks where a blade goes by. */ float d=dot(p-cut.xy,vec2(cos(cut.z),sin(cut.z))); c+=c*exp(-d*d/5200.)*cut.w*vec3(1.6,1.5,1.); return c+flash*c*vec3(1.,.95,.7);`, "vec3(.36,.32,.45)");
/* 0 a ring of light left behind, 1 a blade of moonlight, 2 a fleck of paint, 3 dust, 4 a stroke it leaves in the air. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.3;
  if(k.x<.5){ vec2 z=q*vec2(1.,1.25); float d=abs(length(z)-.7+(ns(q*3.+k.y*30.)-.5)*.1)-.13; a=smoothstep(px+.05,-.03,d)*(.75+.25*ns(q*9.+k.y*9.)); a+=exp(-max(d,0.)*9.)*.28*smoothstep(1.,.8,r); b=mix(b,vec3(1.,.98,.82),smoothstep(-.02,-.12,d)*.6); }
  else if(k.x<1.5){ float g=atan(q.y,q.x+.25), n=ns(vec2(g*5.+k.y*9.,length(q+vec2(.25,0.))*26.)), o_=length(q), in_=length(q+vec2(.42,0.))-.02; float d=max(o_-.94,.93-in_)+(n-.5)*.035; a=smoothstep(px,-.03,d); float edge=smoothstep(-.14,0.,o_-.94); b=mix(vec3(.72,.70,.95),vec3(1.,.95,.70),smoothstep(-.02,-.1,.93-in_-.02)); b=mix(b,vec3(1.,1.,.94),edge); b*=.9+.2*n; a*=.88+.12*n; float h=exp(-max(d,0.)*10.)*.35*smoothstep(1.,.9,r); a=max(a,h); }
  else if(k.x<2.5){ vec2 z=q*vec2(1.,2.1); float d=max(abs(z.x)*.8+abs(z.y)*.6,abs(z.y))-.72+(ns(q*4.+k.y*50.)-.5)*.5; a=smoothstep(.08,-.05,d); b*=.85+.3*ns(vec2(q.x*2.,q.y*9.)+k.y*20.); }
  else if(k.x<3.5){ float n=fb(q*2.+k.y*30.); a=smoothstep(.95,.2,r+(n-.5)*1.)*.8; b*=.8+.4*n; }
  else { float x=q.x*.5+.5, w=.6*pow(x,.8)*pow(1.-x,.4), hair=ns(vec2(q.x*2.+k.y*40.,q.y*9.)); a=smoothstep(0.,.35,w-abs(q.y)+(hair-.6)*.3)*smoothstep(0.,.5,x); }`);

const ALL: Figure[] = [{ sheet: [0, 0, 650, 741], part: [280, 130, 250, 285], foot: [385, 410] }, { sheet: [660, 0, 1300, 566], part: P, foot: [390, 315] }, { sheet: [0, 760, 480, 1176], part: [30, 284, 240, 588], foot: [140, 872] }, { sheet: [490, 760, 1016, 840], part: [196, 452, 508, 420], foot: [460, 872] }];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const flick = 1 - .5 * (.5 + .5 * Math.sin(t * 33)) * bump(t, DARK - .75, DARK - .4, DARK, DARK + .1) - .3 * (.5 + .5 * Math.sin(t * 31)) * bump(t, LIGHT + .1, LIGHT + .2, LIGHT + .5, LIGHT + .9), lamp = flick * (1 - ease(t, DARK - .05, DARK + .03) * (1 - ease(t, LIGHT + .12, LIGHT + .3))), dark = ease(t, DARK - .1, DARK + .25) * (1 - ease(t, LIGHT - .05, LIGHT + .55)) * .97;
  // The two blades: from the moon down over them.
  const blade = (from: number) => { const p = (t - from) / .3; return p < 0 || p > 1.5 ? null : p; }, b1 = blade(FIRST), b2 = blade(SECOND), now = b2 ?? b1, side = b2 !== null ? 1 : -1, sweep = now === null ? 0 : ease(now, 0, .45) * (1 - ease(now, .8, 1.5)), flash = .55 * hit(t, FIRST + .14, 9) + 1.1 * hit(t, SECOND + .14, 6);
  const where = (p: number, s: number) => { const e = p * p * (1.6 - .6 * p); return [mix(MOON[0], s > 0 ? 470 : 220, e), mix(MOON[1], 660, e), mix(30, 215, Math.min(1, e * 1.3))]; }, cut = now === null ? [0, 0, 0, 0] : [where(now, side)[0], where(now, side)[1], side > 0 ? 1.35 : 1.8, sweep];
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, dark: dark * env, lamp: mix(1, lamp, env), flash, cut }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const how = { T: t, ink, live: env, alpha: gone }, sit = drawer(k, "sits", ALL, how), run = drawer(k, "runs", ALL, how), two = drawer(k, "two", ALL, how), over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); };
  const shine = ease(t, DARK - .3, DARK) * (1 - ease(t, LIGHT + .6, SITS + .6)), look = Math.max(bump(t, 1.7, 2.1, 8.2, 9), .8 * bump(t, 6.9, 7.2, 8.4, 9)), own = [dark * env, shine, look * env, 0];
  const air = t > JUMP && t < SITS, [x, y, s, turn] = AIR(t), face = FACE(t)[0], wide = Math.sign(face || 1) * Math.max(.16, Math.abs(face));
  k.clear();
  // What it leaves behind in the air: its rings, one after the other, and strokes of dark blue.
  if (t > JUMP && t < SITS + .6) for (let i = 0; i < 90; i++) { const born = JUMP + (SITS - JUMP) * i / 90, age = t - born; if (age < 0 || age > .62) continue; const [X, Y, S, r] = AIR(born), f = FACE(born)[0], a = (1 - ease(age, 0, .62)) * ease(age, .02, .07) * gone * (.35 + .65 * dark), put = (dx: number, dy: number, size: number, n: number) => { const u = dx * f * S, v = dy * S; k.bit(X + u * Math.cos(r) - v * Math.sin(r), Y + u * Math.sin(r) + v * Math.cos(r), size * S * (1 - .3 * age), r + n, .98, .82, .38, a * .8, 0, rnd(i + n)); }; if (i % 2) put(-62, -4, 13, .3); else put(68, 0, 16, .8); if (i % 3 === 0) put(132, -29, 9, 1.4); const [X1, Y1] = AIR(born + .03); k.bit(X, Y + (rnd(i) - .5) * 40 * S, 62 * S, Math.atan2(Y1 - Y, X1 - X), .09, .09, .2, a * .5, 4, rnd(i + 4)); }
  flush();
  // Umbreon on the wall: it breathes, its ears turn, it makes itself small, and it is gone; and when it is back it lands softly.
  const crouch = bump(t, JUMP - .3, JUMP - .05, JUMP, JUMP + .08) + 1 * hit(t, SITS - .02, 7), calm = env * (1 - .6 * bump(t, 1.4, 2, 2.7, 3)), sitting = t < JUMP + .01 ? 1 - ease(t, JUMP - .035, JUMP) : ease(t, SITS - .05, SITS + .02);
  const body = SIT.pose((l, j, u) => { const slowly = Math.sin(t * 1.8 - u * 1.6); switch (l) { case 0: return [.0, .012, .03][j] * slowly * calm + [.0, -.03, .1][j] * bump(t, 1.5, 2.1, 2.7, 2.95) + [0, .02, -.05][j] * bump(t, 7, 7.5, 8.1, 8.8); case 1: return (j ? .1 : .06) * Math.sin(t * 2.1 - u) * env - .22 * bump(t, 1.2, 1.35, 1.5, 1.7) - .3 * crouch - .16 * bump(t, 7.9, 8, 8.15, 8.4); case 2: return -(j ? .1 : .06) * Math.sin(t * 2.4 - u + 1) * env + .24 * bump(t, 1.45, 1.6, 1.75, 1.95) + .3 * crouch; default: return (.1 + .06 * j) * Math.sin(t * 2.2 - u * 2) * env + .14 * bump(t, 7, 7.3, 7.6, 8) * Math.sin(t * 7 - u * 2); } });
  if (sitting > .003) sit(0, { ...body, pose: [0, 0, 1, 0], stretch: [1 + .1 * crouch + .004 * Math.sin(t * 1.8) * env, 1 - .2 * crouch + .008 * Math.sin(t * 1.8) * env], move: own, alpha: gone * sitting });
  if (air || t > JUMP - .04 && t < SITS + .04) {
    const step = t * 10.5, reach = Math.sin(step), flight = RUN.pose((l, j) => { switch (l) { case 0: return [.05, .05, -.04][j] * reach; case 1: return -.12 * reach; case 2: return .16 * Math.sin(t * 9 - j) + .1; case 3: return (j ? -.5 : .55) * (.5 - .5 * reach); case 4: return (j ? -.5 : .5) * (.5 - .5 * Math.sin(step - .7)); case 5: return (j ? .55 : -.6) * (.5 - .5 * reach); case 6: return (j ? .5 : -.55) * (.5 - .5 * Math.sin(step - .6)); default: return .08 * Math.sin(t * 12); } });
    const front = y > 250 && t > 4.4 && t < 4.95, a = gone * ease(t, JUMP - .02, JUMP + .02) * (1 - ease(t, SITS - .04, SITS + .02)), it = () => run(1, { ...flight, pose: [x - 390, y - 315, s, turn], stretch: [wide, 1], move: own, alpha: a });
    if (!front) it(); brutes(); if (front) it();
  } else brutes();
  /** The two in front: they come closer, are hit, go down, and look up again. */
  function brutes() {
    const threat = bump(t, NEAR, NEAR + .6, DARK, DARK + .5), lost = bump(t, 3.1, 3.5, FIRST, FIRST + .1), one = hit(t, FIRST + .13, 5), down = ease(t, SECOND + .1, SECOND + .42) * (1 - .84 * ease(t, PEEK, PEEK + .55)) * (1 - ease(t, PEEK + .9, PEEK + 1.7)), fear = down * 0 + 2.4 * Math.sin(t * 34) * bump(t, PEEK, PEEK + .3, PEEK + .9, PEEK + 1.4);
    const lit = (now === null ? 0 : sweep * .5) + flash * .6, m = [dark * env * .96, lit, 0, 0];
    two(3, { pose: [10 * threat + 14 * lost * Math.sin(t * 4.1) - 26 * one + fear, 340 * down + 16 * one, 1 + .075 * threat, .03 * lost * Math.sin(t * 4.1 + .6) - .07 * one + .05 * down], stretch: [1 + .06 * down, 1 - .12 * down], move: m });
    two(2, { pose: [-6 * threat + 10 * lost * Math.sin(t * 3.7 + 2) - 14 * one - 26 * down + fear, 505 * down + 20 * one, 1 + .06 * threat, .07 * threat + .05 * lost * Math.sin(t * 3.7) - .16 * one - .14 * down], move: m });
  }
  // The blades themselves, with what they strike out of the wall.
  for (const [from, sd] of [[FIRST, -1], [SECOND, 1]]) {
    const p = blade(from); if (p !== null) for (let g = 3; g >= 0; g--) { const q = p - g * .11; if (q < 0) continue; const [X, Y, S] = where(q, sd), a = (1 - ease(q, .85, 1.35)) * ease(q, 0, .12) * (g ? .3 - .07 * g : 1) * gone; k.bit(X, Y, S * (sd > 0 ? 1.12 : .95), 1.57 + sd * (.75 - .5 * q), 1, 1, 1, a, 1, .3 + sd * .2); }
    const u = t - from - .15; if (u > 0 && u < 2.4) for (let i = 0; i < (sd > 0 ? 88 : 40); i++) { const life = .5 + 1.7 * rnd(i + 11); if (u > life) continue; const f = rnd(i + 12) - .5, X0 = (sd > 0 ? 440 : 250) + f * 330, Y0 = 560 + f * 90 * sd, v = 260 + 520 * rnd(i + 13), a = -1.57 + f * 1.9 + .3 * sd, X = X0 + Math.cos(a) * v * slow(u, 2), Y = Y0 + Math.sin(a) * v * slow(u, 2) + 210 * u * u, [r, g, b] = i % 3 === 0 ? [1, .93, .66] : i % 3 === 1 ? [.55, .47, .86] : [.42, .4, .72], fade = (1 - ease(u / life, .6, 1)) * ease(u, 0, .04) * gone; k.bit(X, Y, 4 + 7 * rnd(i + 14), a + u * 5 * f, r, g, b, fade, 2, rnd(i + 15)); }
    if (u > 0 && u < 1.3) for (let i = 0; i < 18; i++) { const f = rnd(i + 51) - .5; k.bit((sd > 0 ? 440 : 260) + f * 420 * (1 + u), 640 - 70 * slow(u, 2) * rnd(i + 52), 40 + 60 * u + 30 * rnd(i + 53), i, .45, .42, .6, .34 * ease(u, 0, .1) * (1 - ease(u, .3, 1.3)) * gone, 3, rnd(i + 54)); }
  }
  // It lands on the wall: a little dust.
  const l = t - SITS; if (l > 0 && l < .9) for (let i = 0; i < 14; i++) { const f = i % 2 ? 1 : -1; k.bit(388 + f * (40 + 110 * rnd(i) * slow(l, 3) * 2), 404 - 12 * l * rnd(i + 1), 9 + 20 * l, i, .72, .66, .74, .4 * (1 - ease(l, .2, .9)) * gone, 3, rnd(i + 2)); }
  // Moonlight settles for a while.
  if (t > SECOND + .3 && t < 10) for (let i = 0; i < 46; i++) { const u = t - SECOND - .3 + rnd(i) * 2.2, v = u % 3.6 / 3.6; k.bit(60 + 620 * rnd(i + 1) + 18 * Math.sin(t + i), 90 + 520 * v, 2.2 + 3 * rnd(i + 2), i + t, 1, .94, .68, .75 * Math.sin(v * 3.14) * ease(t, SECOND + .3, 6.4) * (1 - ease(t, 8.6, 9.8)) * gone, 2, rnd(i + 3)); }
  flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.4, 9.8, { deep: true, kind: "lowpass", tone: [[0, 260], [.5, 340], [1, 260]], loud: [[.1, .3], [.9, .25]] });
  thud(NEAR + .05, 70, 34, .6, .7); thud(NEAR + .55, 64, 30, .6, .8); wind(NEAR, 1, { deep: true, kind: "bandpass", tone: [[0, 120], [.5, 170], [1, 110]], loud: [[.5, .9]], q: 4 });
  for (let i = 0; i < 4; i++) wind(DARK - .45 + i * .12, .04, { kind: "bandpass", tone: [[0, 3200], [1, 2100]], loud: [[.3, .25]], q: 5, pan: [-.5, -.5] }); thud(DARK, 150, 40, .5, .5); say(197, 2.35, .5, .9);
  [3, 3.55, 4.25, 4.7, 5].forEach((at, i) => wind(at, .42, { kind: "bandpass", tone: [[0, 500], [.4, 1700 + 200 * i], [1, 400]], loud: [[.4, .42]], q: 1.4, pan: i % 2 ? [.6, -.6] : [-.6, .6] }));
  for (const [at, how, p] of [[FIRST, .8, -.4], [SECOND, 1.2, .4]]) { wind(at, .34, { kind: "bandpass", tone: [[0, 1200], [.6, 5200], [1, 2600]], loud: [[.6, how]], q: 2.2, pan: [0, p] }); wind(at + .06, .9, { kind: "bandpass", tone: [[0, 4200], [1, 3300]], loud: [[.1, .16]], q: 14, pan: [p, p] }); thud(at + .13, 120, 34, .5, how * .8); wind(at + .13, 1, { deep: true, kind: "lowpass", tone: [[0, 1800], [1, 220]], loud: [[.04, how * .8]] }); }
  wind(SECOND + .3, .7, { deep: true, kind: "bandpass", tone: [[0, 300], [1, 130]], loud: [[.2, .8]], q: 3 }); thud(SITS, 170, 90, .1, .25); say(197, 7.05, .8, 1);
  for (let i = 0; i < 6; i++) wind(PEEK + .1 + i * .11, .05, { kind: "bandpass", tone: [[0, 260], [1, 200]], loud: [[.4, .2]], q: 4 });
}

export const umbreonV: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [197], net: [48, 44], programs: { land: LAND, sits: SITS_, runs: RUNS_, two: TWO, bits: BITS }, paint, score };
