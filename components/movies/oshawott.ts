// Oshawott, White Flare 105. It is fast asleep in a hammock over the surf, and the sea breathes with it.
// Every breath in draws the tide back, every breath out sends a wave up the sand, each further than the last. The third breath is so deep that everything waits for it: the hammock sinks, the flowers are drawn out to sea. Then it lets go, and a great wave runs in under the hammock, tosses it up and leaves again. Oshawott never wakes up.
// The foam of the wave is the card's own surf; the flowers, the stars on the water, the leaves and the palm are the ones that are painted there.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When: in, out; three times ---------- */
const IN1 = 1.15, OUT1 = 2.05, IN2 = 3.05, OUT2 = 4, IN3 = 4.95, OUT3 = 6.35, STILL = END - 1.95;
/** How full its belly is. */
const breath = (t: number) => .55 * bump(t, IN1, OUT1, OUT1 + .02, IN2) + .8 * bump(t, IN2, OUT2, OUT2 + .02, IN3) + 1.7 * bump(t, IN3, OUT3 - .15, OUT3, OUT3 + .55) + .4 * bump(t, 8.1, 8.8, 8.85, 9.4);
/** How far the sea has come up the sand, in dots of the card. */
const tide = (t: number) => -34 * bump(t, IN1, OUT1, OUT1 + .1, OUT1 + .55) + 46 * bump(t, OUT1 + .1, OUT1 + .8, OUT1 + .85, OUT2) - 58 * bump(t, IN2 + .1, OUT2, OUT2 + .05, OUT2 + .5) + 74 * bump(t, OUT2 + .1, OUT2 + .8, OUT2 + .85, OUT3 - .4) - 96 * bump(t, IN3 + .15, OUT3 - .1, OUT3, OUT3 + .5) + 96 * bump(t, OUT3 + .1, OUT3 + .9, OUT3 + 1, STILL + .1);
/** The great wave: where its front is, from the upper left to the lower right. It comes, stands for a moment, and runs back. */
const front = (t: number) => t < OUT3 - .05 ? -90 + 560 * bump(t, OUT1 + .02, OUT1 + .78, OUT1 + .84, IN2 + .75) + 760 * bump(t, OUT2 + .02, OUT2 + .85, OUT2 + .9, IN3 + .95) : t < OUT3 + 1.65 ? mix(-60, 1120, 1 - (1 - clamp((t - OUT3 + .02) / 1.67)) ** 1.5) : mix(1120, -140, ease(t, OUT3 + 1.65, STILL + .15));
/** The hammock: how far it swings to the side, and how high it is thrown. */
const swing = (t: number) => { const live = ease(t, 1, 1.8) * (1 - ease(t, 8.2, STILL)), s = Math.max(0, t - OUT3 - .4); return live * 10 * Math.sin((t - 1.1) * 1.9) + 20 * bump(t, OUT1 + .25, OUT1 + .7, OUT1 + .8, IN2 + .4) + 30 * bump(t, OUT2 + .25, OUT2 + .75, OUT2 + .85, IN3 + .4) + (t > OUT3 + .4 ? 62 * Math.exp(-s * 1.15) * Math.sin(s * 4.3) * (1 - ease(t, 8.6, STILL)) : 0); };
const toss = (t: number) => { const s = Math.max(0, t - OUT3 - .4); return -.06 * bump(t, IN3, OUT3 - .1, OUT3, OUT3 + .3) + (s > 0 ? .24 * Math.exp(-s * 1.35) * Math.sin(Math.min(s * 3.4, 9.42)) * (1 - ease(t, 8.6, STILL)) : 0); };

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [OUT1, 400, 430, 372], [OUT2, 385, 450, 372], [OUT3 - .1, 410, 400, 330], [OUT3 + .5, 380, 450, 386], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 365, 640], [OUT1, 392, 372, 560], [OUT1 + .8, 352, 428, 630], [IN2 + .3, 372, 410, 620], [OUT2, 398, 372, 540], [OUT2 + .8, 350, 438, 640], [IN3 + .5, 385, 400, 580], [OUT3 - .1, 420, 352, 440], [OUT3 + .5, 372, 372, 656], [OUT3 + 1.5, 367, 432, 658], [8.7, 367, 395, 656], [STILL, 367, 365, 650]], .3));

/* ---------- The sea ---------- */
const LANDS = landOf(CARD, 30, `uniform vec4 sea_;
/* How much of the tide a place feels: the sand in the shadow at the right lies higher. */
float feels(vec2 p){ return smoothstep(90.,640.,p.y)*(1.-smoothstep(380.,560.,p.x-(p.y-700.)*.25)*smoothstep(560.,700.,p.y))*(1.-.75*smoothstep(330.,640.,p.x)); }
/* The surf of the card, laid out in a row: q.x along the wave, q.y how far behind its front. */
vec4 surf(vec2 q){ float x=abs(mod(q.x,440.)-220.)+44.; vec2 u=vec2(x,842.-q.y*.92+14.*sin(q.x*.021)-.06*x); if(q.y<0.||u.y<596.) return vec4(0.); vec3 c=textureLod(L,inLand(u),0.).rgb; float white=smoothstep(.60,.86,min(c.r,min(c.g,c.b))+(ns(q*.045)-.5)*.34); return vec4(c,white*smoothstep(0.,12.,q.y)*smoothstep(245.,150.,q.y)); }`, `
  float f=feels(p); vec2 way=vec2(.30,.95), q=p-way*sea_.x*f; float wet=smoothstep(760.,560.,p.y+.35*max(0.,p.x-330.));
  q+=env*wet*vec2(1.9*sin(p.y*.035+T*1.5)+1.2*sin(p.x*.06-T*1.1),2.1*sin(p.x*.03+T*1.2+p.y*.013));
  q.x=q.x<31.?62.-q.x:q.x>703.?1406.-q.x:q.x; vec3 c=land(q);
  /* The white net of light on the water comes and goes. */
  float lit=smoothstep(.62,.95,min(c.r,c.g))*wet; c+=lit*.10*env*sin(T*2.1+p.x*.02+p.y*.017);
  /* The great wave, all of it out of the card's own foam: water first, then its white edge. */
  if(sea_.z>0.){ vec2 a=normalize(vec2(.50,.866)), b=vec2(a.y,-a.x); float along=dot(p,b)+400., far=sea_.y-dot(p,a)+(ns(vec2(along*.0075,3.+T*.2))-.5)*130.+(ns(vec2(along*.03,9.))-.5)*22.; float over=smoothstep(-2.,26.,far)*sea_.z;
    vec3 blue=mix(vec3(.06,.62,.80),vec3(.02,.38,.68),smoothstep(60.,460.,far)+.3*(ns(p*.024+vec2(T*.7,-T*.9))-.5)); float net=abs(ns(p*vec2(.022,.03)+vec2(T*.35,-T*.8))-.5); blue=mix(blue,vec3(.62,.93,.96),smoothstep(.055,.012,net)*.62);
    c=mix(c,mix(c*vec3(.72,.92,1.02),blue,.74),over*smoothstep(640.,120.,far)); vec4 s3=surf(vec2(along*1.07+90.,(far-330.)*1.05)), s2=surf(vec2(along*1.13+170.,(far-165.)*1.05)), s1=surf(vec2(along,far*.86));
    c=mix(c,s3.rgb,s3.a*.6*sea_.z); c=mix(c,s2.rgb,s2.a*.85*sea_.z); c=mix(c,vec3(.02,.20,.42),smoothstep(-34.,0.,far)*(1.-smoothstep(0.,4.,far))*.42*sea_.z); c=mix(c,max(s1.rgb,vec3(.86,.93,.95)),min(1.,s1.a*1.25+smoothstep(0.,7.,far)*smoothstep(46.,14.,far+18.*ns(p*.08)))*sea_.z); }
  return c;`, "vec3(.03,.22,.34)");

/* ---------- Who and what ---------- */
const HAMMOCK = 0, OSHA = 1, LEFT = 2, RIGHT = 3, SHEET: [number, number] = [1980, 1900];
const ALL: Figure[] = [
  { sheet: [0, 0, 1314, 1365], part: [30, 30, 673.8, 700], foot: [440, 385] },
  { sheet: [1330, 0, 640, 683], part: [318.8, 227.3, 246.2, 262.7], foot: [440, 385] },
  { sheet: [1330, 700, 417, 782], part: [124.6, 30, 160.4, 300.8], foot: [205, 40] },
  { sheet: [0, 1380, 518, 491], part: [504.6, 551.9, 199.2, 188.8], foot: [700, 700] }];
/** The hammock hangs by its two rods, so the middle of it swings furthest, and whoever lies in it swings along. `move`: the swing, the throw, the breath, and a twitch. */
const WHO = figuresOf(SHEET, `
  if(who<1.5){ vec2 A=vec2(270.,95.), d=vec2(.545,.838); float along=clamp(dot(g-A,d)/650.,0.,1.), s=sin(along*3.1416); vec2 side=vec2(d.y,-d.x);
    if(who>.5){ /* breathing: the belly fills, the head goes back a little and the arm goes up with it */
      p+=(g-vec2(455.,395.))*spot(g,vec2(452.,398.),vec2(118.,100.))*move.z*.115;
      float head=smoothstep(35.,-45.,dot(g-vec2(405.,345.),normalize(vec2(.62,.78)))); p=mix(p,turn(p,vec2(430.,345.),-.085*move.z+.02*sin(T*1.7)*live),head);
      p+=vec2(-3.,-5.)*move.z*spot(g,vec2(412.,388.),vec2(52.,34.));
      p+=(g-vec2(378.,362.))*spot(g,vec2(378.,362.),vec2(24.,19.))*(.55*max(0.,move.z-.2));
      float foot=smoothstep(430.,452.,g.y)*smoothstep(480.,496.,g.x); p=mix(p,turn(p,vec2(505.,425.),move.w),foot); float ear=smoothstep(262.,244.,g.y)*smoothstep(395.,420.,g.x); p=mix(p,turn(p,vec2(438.,258.),-.7*move.w),ear);
      float tail=smoothstep(518.,535.,g.x)*smoothstep(410.,380.,g.y); p=mix(p,turn(p,vec2(520.,368.),.8*move.w+.03*sin(T*2.3)*live),tail); }
    else p+=side*2.2*live*s*sin(along*9.-T*2.6);
    p+=side*move.x*s; p+=(p-vec2(440.,385.))*move.y*s; }
  else if(who<2.5) p=turn(p,vec2(205.,30.),move.x*smoothstep(40.,330.,g.y)+.012*live*sin(T*1.7+g.y*.02));
  else p=turn(p,vec2(720.,650.),move.x*smoothstep(700.,520.,g.x)+.014*live*sin(T*1.5+g.x*.02));`);
/** The palm leaf hangs over everything, out of focus. */
const PALM: typeof REST = [REST[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D O; uniform vec2 res; uniform vec3 cam; uniform float gust, on;
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; float right=step(440.,p.x); vec2 q=p; q.x+=gust*right*smoothstep(60.,480.,p.y); q.y+=gust*(1.-right)*smoothstep(470.,190.,p.x)*.7; o=texture(O,(q-30.)/vec2(674.,842.)); o.a*=on; }`];
const PIECES = piecesOf(256, 4, [1024, 1024]);

/** The flowers on the water: where, how large, how much each feels the sea. */
const FLOWERS = [[147.8, 348.8, 41.3, .5], [149.8, 534.8, 44.3, .9], [206.7, 500.9, 33.8, .8], [78.8, 672.8, 36, 1.2], [534.8, 205.9, 35.8, .3], [40, 516, 38, .9]];
const STARS = [[482, 112, 40, 6], [565, 118, 27, 5], [80, 118, 34, 5], [52, 370, 22, 7], [80, 490, 24, 7], [140, 483, 17, 7], [97, 552, 26, 8], [195, 592, 36, 8], [160, 690, 34, 8], [330, 160, 24, 6], [420, 210, 28, 5], [600, 330, 24, 6]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const sea = tide(t), F = front(t), wave = t > OUT1 && t < STILL + .15 ? 1 : 0, side = swing(t), up = toss(t), air = breath(t), gust = env * (3 * Math.sin(t * 1.3) + 2 * Math.sin(t * 2.3)) + 16 * bump(t, OUT3 + .1, OUT3 + .45, OUT3 + .5, OUT3 + 1.7);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sea_: [sea, F, wave, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 5); k.bits(programs.bits); k.clear(); usual(); };
  const more = { H: 3, M: 1, ink: 0, res, cam, T: t, stretch: [1, 1], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0 }, one = (who: number, pose: number[], move: number[]) => k.net(programs.who, { ...more, ...ALL[who], who, pose, move });
  k.clear();
  /* On the water: the flowers go where the sea goes, and the great wave carries them along in a turn */
  FLOWERS.forEach(([x, y, s, much], i) => {
    const hit = OUT3 + .05 + (Math.max(0, x * .5 + y * .866 + 60) / 1180) ** 1.22 * 1.75, ride = bump(t, hit, hit + .5, hit + .55, STILL - .1), a = env * Math.sin(t * 1.4 + i * 2);
    piece(k, x + .3 * sea * much + 3 * a + 62 * ride * (.6 + .5 * rnd(i)), y + .95 * sea * much + 2.4 * env * Math.sin(t * 1.9 + i) + 44 * ride * (.5 + .6 * rnd(i + 4)), s * (1 + .16 * ride), .1 * a + (i % 2 ? 1 : -1) * 1.5 * ride, 0, i % 5, gone);
  });
  /* The stars on the water open and close; after the wave they are everywhere for a moment */
  STARS.forEach(([x, y, s, kind], i) => { const p = clamp(.5 + .75 * Math.sin(t * (1.7 + .5 * rnd(i)) + i * 2.4)); piece(k, x, y + .4 * sea * ease(y, 200, 700), s * (.35 + .75 * p), 0, 0, kind, p * env * gone * .85); });
  ready();
  one(HAMMOCK, [0, 0, 1, 0], [side, up, air, 0]);
  const twitch = .22 * bump(t, 2.5, 2.62, 2.66, 2.9) - .16 * bump(t, 4.75, 4.87, 4.9, 5.1) + .5 * bump(t, OUT3 + .3, OUT3 + .55, OUT3 + .6, OUT3 + 1.3);
  one(OSHA, [10 * bump(t, OUT3 + .3, OUT3 + .6, OUT3 + .65, OUT3 + 1.3), -20 * bump(t, OUT3 + .3, OUT3 + .62, OUT3 + .64, OUT3 + 1.05), 1, -.0024 * side + .06 * bump(t, OUT3 + .35, OUT3 + .7, OUT3 + .75, OUT3 + 1.5)], [side, up, air, twitch]);
  one(LEFT, [0, 0, 1, 0], [-.0016 * side - .05 * bump(t, OUT3 + .2, OUT3 + .5, OUT3 + .55, OUT3 + 1.6), 0, 0, 0]); one(RIGHT, [0, 0, 1, 0], [.0018 * side + .06 * bump(t, OUT3 + .7, OUT3 + 1, OUT3 + 1.05, OUT3 + 2), 0, 0, 0]);
  /* Spray: the wave breaks under the hammock and goes up on both sides of it, drops and petals */
  for (let i = 0; i < 170; i++) {
    const f = rnd(i + 11), born = OUT3 + .34 + .95 * f + .1 * rnd(i + 12), age = t - born, life = .75 + .85 * rnd(i + 13); if (age < 0 || age > life) continue;
    const left = i % 2 ? 1 : -1, x = mix(250, 560, f) + left * mix(85, 150, rnd(i + 14)), y = mix(170, 660, f) - left * 55, d = (1 - Math.exp(-age * 2.6)) / 2.6, vx = left * (60 + 210 * rnd(i + 15)) + 60, vy = -250 - 330 * rnd(i + 16), kind = i % 9 === 0 ? 13 : i % 7 === 0 ? 6 : 9 + (i % 4);
    piece(k, x + vx * d, y + vy * d + 330 * age * age, (kind === 13 ? 13 : kind === 6 ? 24 : 6 + 17 * rnd(i + 17)) * ease(age, 0, .1) * (1 - .4 * age / life), i + age * (kind === 13 ? 5 : 1.4) * left, kind === 13 ? age * 6 : 0, kind, (1 - ease(age, life * .55, life)) * gone);
  }
  ready();
  k.quad(programs.palm, { O: 6, res, cam, gust, on: gone });
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the sea, and somebody who sleeps. */
function score({ wind, thud, say }: Sounds) {
  const draws = (at: number, long: number, how: number) => wind(at, long, { kind: "bandpass", tone: [[0, 420], [.7, 900], [1, 700]], loud: [[.3, .05 * how], [.85, .13 * how]], q: .5, pan: [.1, -.3] });
  const comes = (at: number, long: number, how: number) => { wind(at, long, { kind: "lowpass", tone: [[0, 500], [.35, 1900], [1, 600]], loud: [[.3, .34 * how], [.6, .2 * how]], pan: [-.4, .1] }); wind(at + .1, long * .9, { kind: "highpass", tone: [[0, 2600], [.4, 4200], [1, 3200]], loud: [[.35, .12 * how], [.7, .07 * how]], pan: [-.3, .2] }); };
  const snore = (at: number, long: number, how: number) => wind(at, long, { kind: "bandpass", tone: [[0, 170], [.6, 250], [1, 220]], loud: [[.4, .12 * how], [.85, .2 * how]], q: 2.4 });
  draws(IN1, 1, .8); snore(IN1, .9, .7); comes(OUT1, 1.3, .7);
  draws(IN2, 1.1, 1); snore(IN2, 1.05, 1); comes(OUT2, 1.35, 1); say(501, OUT2 + .3, .16, .8);
  draws(IN3, 1.6, 1.35); snore(IN3, 1.5, 1.5);
  comes(OUT3 - .02, 2, 1.9); wind(OUT3, 1.6, { deep: true, tone: [[0, 160], [.4, 320], [1, 120]], loud: [[.3, .5], [.7, .2]] }); thud(OUT3 + .36, 74, 38, .5, .36);
  wind(OUT3 + .9, 1.6, { kind: "highpass", tone: [[0, 3600], [1, 5200]], loud: [[.1, .10], [.5, .05]], pan: [-.2, .4] }); say(501, OUT3 + .75, .32, .86);
  draws(8.1, .8, .7); comes(8.8, 1.4, .5);
}

export const oshawott: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, years: 6, home: 9 }, voices: [501], net: [48, 56], programs: { home: REST, land: LANDS, who: WHO, palm: PALM, bits: PIECES }, paint, score };
