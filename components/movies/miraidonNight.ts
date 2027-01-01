// Miraidon ex, Scarlet & Violet 244. It has come to a window high over the city at night, and somebody small inside looks out at it.
// It is hungry for light: the windows of the city go out one house after the other, the lamp too, and all of it streams to its chest, where one stripe after the other fills up. For a moment it is the only light there is. Then it lets go: its crest strikes out, and the whole city shines as never before.
// It, the little one, the room and every house are the card's own paint; only the city behind the two had to be filled in.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { beforeOf } from "./before";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften, roomier } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const DRINK = 1.15, DARK = 3.7, FILL = 3.1, FULL = 5.75, GO = 6.75, STILL = END - 1.95;
/** How much light has left the city, and how far it has come back (as a ring from its chest). */
const gone_ = (t: number) => ease(t, DRINK, DARK) * (t < GO ? 1 : 0), ring = (t: number) => (t < GO ? -200 : 40 + 1150 * slow(t - GO, 1.35));
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [2.1, 390, 330, 386], [DARK - .3, 430, 330, 370], [FULL - .8, 478, 330, 250], [GO - .35, 470, 340, 236], [GO + .3, 420, 380, 386], [GO + 1.2, 370, 420, 386], [STILL, 367, 451, 386]], .42)
  : soften([[.95, 360, 455, 640], [2.15, 385, 300, 610], [DARK - .3, 420, 310, 540], [FULL - .8, 468, 320, 400], [GO - .35, 466, 326, 380], [GO + .35, 385, 345, 640], [GO + 1.15, 365, 455, 654], [STILL - .3, 367, 420, 645]], .4));

/** The night when the light is gone: `u.x` how much, `u.y` the ring that brings it back, `u.z` how bright the ring is, `u.w` how far it shines afterwards. */
const NIGHT = `uniform vec4 night_; const vec2 CHEST=vec2(476.,342.);
vec3 night(vec3 c, vec2 p, float lit, float inside){ float d=length(p-CHEST), house=.75*ns(p*.016+3.)+.25*ns(p*.041+17.); float mine=.33*smoothstep(520.,90.,d)+.46*house; float back=1.-smoothstep(-110.,20.,night_.y-d-60.*house);
  float off=smoothstep(mine,mine+.34,night_.x*1.1)*back, dim=smoothstep(.1,.95,night_.x)*back; vec3 cold=c*vec3(.20,.20,.40)+vec3(.004,.004,.016); c=mix(c,mix(cold,c*vec3(.26,.27,.46),inside),dim); c=mix(c,cold*.62,lit*off*(1.-inside));
  c+=c*night_.w*(.30+1.0*lit)*(1.-back)*vec3(.95,.95,1.05); c+=vec3(.42,.86,1.)*night_.z*exp(-pow((night_.y-d)/38.,2.))*(.10+.5*lit)*(1.-.55*inside); return c; }`;
const LANDS = landOf(CARD, 30, NIGHT, `vec3 m=mask(p); vec3 c=land(p); return night(c,p,m.g,m.b);`, "vec3(.10,.10,.26)");
const FRONT = beforeOf(NIGHT, `float leaf=smoothstep(560.,640.,p.x)*smoothstep(560.,430.,p.y); q+=leaf*env*vec2(1.7*sin(T*1.1+p.y*.013),1.2*sin(T*.9+p.x*.017)); q-=leaf*night_.z*vec2(5.,-3.)*sin(T*17.+p.y*.02);`,
  `c=night(c,p,0.,1.); float lamp=length((p-vec2(147.,244.))/vec2(38.,38.)); c+=vec3(.0);`);

/* ---------- Who ---------- */
const SHEET: [number, number] = [2040, 1688], C: Cell = { part: [0, 0, 1474, 1193], at: [118.5, 125.4], s: 2.6 }, P: Cell = { part: [0, 1199, 604, 487], at: [205.4, 458.5], s: 2.6 };
/** `mood`: how dark it is, how far the stripes have filled, how it flares up, how much the light of the ring is on it. The stripes go round the yellow in the middle, from the top. */
const LIGHT = `vec2 g=(u*vec2(${SHEET[0]}.,${SHEET[1]}.)-vec2(0.,0.))/2.6+vec2(118.5,125.4); vec2 r=g-vec2(476.,342.); float at=atan(r.y,r.x), round_=smoothstep(118.,96.,length(r))*smoothstep(440.,456.,g.x)*smoothstep(248.,276.,g.y+.25*(g.x-520.));
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), white=smoothstep(.62,.9,mn), cyan=smoothstep(.22,.5,c.b-c.r)*smoothstep(.55,.8,c.g), sun=smoothstep(.35,.6,c.r-c.b)*smoothstep(.75,.95,c.g); float turn=(at+.95)/2.95; float on=smoothstep(turn-.02,turn+.05,mood.y*1.12);
  vec3 low=c.rgb*vec3(.20,.19,.38), full=c.rgb; float crest=smoothstep(236.,214.,g.y)*smoothstep(400.,420.,g.x), line=max(white,cyan)*(1.-round_);
  float keep=max(round_*max(white,cyan)*on,sun*round_*smoothstep(.0,.35,mood.y)); keep=max(keep,round_*.40*on); keep=max(keep,smoothstep(50.,38.,length(r+vec2(0.,2.)))*round_*smoothstep(.0,.35,mood.y)); keep=max(keep,smoothstep(.75,1.,mood.y)*line*.9); keep=max(keep,crest*smoothstep(.22,.5,mx)*smoothstep(.7,1.,mood.y)); keep=max(keep,.17*smoothstep(.1,1.,mood.y)*exp(-dot(r,r)/22000.)); vec3 v=mix(full,mix(low,full,keep),mood.x);
  float edge=exp(-pow((turn-mood.y*1.12)/.05,2.))*round_*mood.x*step(.02,mood.y)*step(mood.y,.99); v+=vec3(.45,.95,1.)*edge*.55; v+=c.rgb*keep*mood.x*.32*(.8+.2*sin(T*9.)); v+=(vec3(.40,.75,.9)*max(line,round_*max(white,max(cyan,sun)))+c.rgb*.28)*mood.z; c.rgb=v;`;
const MIR = posesOf([rigOf(C, [
  [[330, 430, 95], [400, 400, 90], [450, 385, 70]], // body
  [[472, 385, 78], [520, 325, 76], [522, 265, 54]], // chest
  [[492, 275, 44], [478, 235, 46], [478, 190, 44]], // head
  [[452, 185, 26], [442, 150, 26], [475, 132, 34]], // crest, left
  [[525, 215, 24], [545, 180, 26], [558, 142, 26]], // crest, right
  [[440, 335, 34], [415, 275, 24], [388, 215, 18]], // the long curl
  [[250, 320, 48], [262, 262, 34], [325, 218, 28], [368, 185, 24], [310, 176, 20], [238, 188, 18], [180, 203, 22], [126, 206, 20]], // tail
  [[515, 442, 32], [568, 500, 38], [625, 545, 36], [665, 565, 30]], // front leg
  [[395, 420, 48], [412, 470, 44]], // claws
  [[285, 385, 70], [270, 445, 60]], // thigh
])], [[1, 1], [2, 1.05], [2, 1.1, 1], [2, 1.1, 2], [2, 1.1, 2], [2, 1], [0, 1], [2, 1], [1, 1], [0, 1]], SHEET, LIGHT);
/** The little one: body and head, ear, tail. */
const PUP = posesOf([rigOf(P, [
  [[345, 625, 56], [372, 585, 44], [380, 555, 40]],
  [[385, 525, 44], [385, 495, 46], [405, 468, 26]],
  [[305, 605, 34], [262, 585, 36], [245, 552, 38], [245, 525, 28]],
  [[392, 600, 24], [402, 628, 22]],
])], [[1, 1], [2, 1.1], [0, 1], [1, 1]], SHEET, "c.rgb=mix(c.rgb,c.rgb*vec3(.30,.27,.46),mood.x); c.rgb+=c.rgb*vec3(.7,.95,1.1)*mood.y; ");

const LAMPS = [[1, .93, .62], [.62, .93, 1], [1, .62, .78], [.98, .98, .9]];
/** Where the light comes from: the lamp, and the houses, from far off to near. */
const FROM = Array.from({ length: 58 }, (_, i) => i < 7 ? { x: 147 + 14 * (rnd(i) - .5), y: 243 + 14 * (rnd(i + 1) - .5), at: 1.35 + .16 * i, kind: 0, side: 60 } : { x: 60 + 600 * rnd(i + 3), y: 60 + 470 * rnd(i + 5), at: DRINK + .1 + 2.1 * (i / 58) + .25 * rnd(i + 9), kind: i % 4, side: (rnd(i + 11) - .5) * 330 });

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k);
  const dark = gone_(t), R = ring(t), flash = bump(t, GO, GO + .07, GO + .3, GO + 1.5), after = bump(t, GO + .1, GO + .6, GO + 1.1, STILL - .3), night_ = [dark > 0 || t < GO ? dark : 1, R, flash, .55 * after], back = t < GO ? 1 : 0;
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, night_ });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();

  /* Miraidon: it hangs there, breathes the light in, curls up round it, and throws itself open */
  const fill = ease(t, FILL, FULL), air = env * Math.sin(t * 1.55), draw_ = bump(t, DRINK, 2.4, FULL, GO - .1), curl = bump(t, FULL - .5, GO - .3, GO - .07, GO + .1), s = t - GO, open = s > 0 ? ease(s, 0, .16) * (1 - ease(s, 1.1, 2.5)) : 0, ringing = s > 0 && s < 2.4 ? Math.exp(-s * 2.6) * Math.sin(s * 13) : 0, hum = curl * Math.sin(t * 47) * .006;
  const alive: Sway = (l, j) => [
    [0, .012 * air + .05 * curl - .06 * open, .02 * air + .07 * curl - .07 * open][j],
    [0, .02 * air + .03 * draw_ + .08 * curl - .10 * open, .02 * air + .05 * curl - .07 * open][j],
    [0, -.03 * air + .04 * draw_ - .13 * curl + .12 * open + hum, -.02 * air - .05 * curl + .06 * open][j],
    [0, .05 * env * Math.sin(t * 3.1) - .13 * open - .08 * ringing, .07 * env * Math.sin(t * 3.1 - .8) - .2 * open - .12 * ringing][j],
    [0, .05 * env * Math.sin(t * 2.8 + 1) + .15 * open + .09 * ringing, .07 * env * Math.sin(t * 2.8) + .2 * open + .12 * ringing][j],
    [0, .035 * env * Math.sin(t * 1.4) - .06 * curl + .10 * open, .07 * env * Math.sin(t * 1.4 - .7) - .10 * curl + .16 * open][j],
    .05 * env * Math.sin(t * 1.35 - j * .62) * (j > 0 ? 1 : 0) + (j > 1 ? .02 * curl - .05 * open - .05 * ringing * Math.cos(j) : 0),
    [0, .02 * Math.sin(t * 1.5 - .5) * env + .10 * curl - .12 * open, .03 * Math.sin(t * 1.5 - 1) * env + .10 * curl - .12 * open, .05 * curl - .1 * open][j],
    [0, .035 * air + .07 * curl - .08 * open][j], [0, .02 * air + .05 * curl - .04 * open][j]][l];
  const lit = t > GO ? ease(R, 0, 160) : 0;
  MIR.draw(k, programs.mir, 0, 0, 0, { pose: [400 + 5 * curl - 7 * open, 400 + 5 * air + 13 * curl - 17 * open - 6 * ringing, (1 + .004 * air - .014 * curl + .022 * open) / C.s, .012 * air + .025 * curl - .03 * open], face: 1, alpha: gone, T: t, mood: [dark * (1 - lit) * back, fill, flash + .30 * after, 0] }, alive); usual();

  /* The light on its way to it: out of every window, in a bow, faster and faster */
  FROM.forEach((o, i) => { const long = 1.25 + .35 * rnd(i + 20), age = t - o.at; if (age < 0 || age > long + .3) return; const c = LAMPS[o.kind], end = [482 + 40 * (rnd(i + 21) - .5), 336 + 46 * (rnd(i + 22) - .5)];
    for (let j = 0; j < 18; j++) { const p = clamp((age - j * .0125) / long); if (p <= 0 || p >= 1) continue; const e = p * p * (1.6 - .6 * p), dx = end[0] - o.x, dy = end[1] - o.y, d = Math.hypot(dx, dy) + 1, bow = Math.sin(e * Math.PI) * o.side * Math.min(1, d / 300); dab(o.x + dx * e - (dy / d) * bow, o.y + dy * e + (dx / d) * bow, (16 - .72 * j) * (.7 + .5 * rnd(i + 30)), 0, c, (1 - j / 19) * (j ? .5 : 1) * ease(p, 0, .08) * (1 - ease(p, .93, 1)) * gone * .85, 2); } });
  /* The light in its chest */
  const heart = dark * back * fill; if (heart > 0) { dab(476, 342 + 5 * air + 11 * curl, 150 + 60 * fill + 7 * Math.sin(t * 9), 0, [.36, .72, .95], .30 * heart * gone, 2); dab(470, 340 + 5 * air + 11 * curl, 84 + 30 * curl, 0, [1, .88, .35], .42 * heart * gone, 2); }
  /* It lets go: lines of light, the colour of its crest */
  for (let i = 0; i < 84; i++) { const age = t - GO - .10 * rnd(i), life = .45 + .75 * rnd(i + 1); if (age < 0 || age > life) continue; const a = i / 84 * Math.PI * 2 + rnd(i + 2) * .3, v = 700 + 900 * rnd(i + 3), d = 60 + slow(age, 2.4) * v, p = age / life; dab(476 + Math.cos(a) * d, 336 + Math.sin(a) * d, (12 + 34 * rnd(i + 4) ** 2) * (1 - .5 * p), a, [[.35, .86, .98], [.95, .98, 1], [1, .93, .45], [.93, .70, .92]][i % 4], (1 - p * p) * gone, i % 3 === 0 ? 2 : 0, rnd(i)); }
  if (flash > 0) dab(478, 320, 330, 0, [.75, .95, 1], .34 * flash * gone, 2);
  layDabs(k, "dabs");

  k.quad(programs.front, { L: 0, M: 1, res, cam, T: t, env, night_, on: gone }); usual();
  /* The little one looks after the lights, ducks in the dark, and jumps for joy */
  const look = bump(t, 1.7, 2.3, 3.1, 3.8), duck = bump(t, DARK - .3, DARK + .3, GO - .3, GO + .05), glad = ease(t, GO + .1, GO + .4) * (1 - ease(t, STILL - .7, STILL)), hop = (at: number, h: number) => { const p = (t - at) / .42; return p > 0 && p < 1 ? h * 4 * p * (1 - p) : 0; }, up = hop(GO + .08, 34) + hop(GO + .56, 20) + hop(GO + 1.02, 12), press = bump(t, GO - .12, GO + .02, GO + .06, GO + .14) + .7 * bump(t, GO + .46, GO + .5, GO + .54, GO + .62), wag = Math.sin(t * (glad > 0 ? 15 : 5));
  PUP.draw(k, programs.pup, 0, 0, 0, { pose: [372, 585 - up + 4 * duck + 3 * press, (1 - .02 * duck - .02 * press) / P.s, -.018 * look + .015 * duck - .02 * glad * (up > 0 ? 1 : 0)], face: 1, alpha: gone, T: t, mood: [dark * back * (1 - .30 * fill), .35 * flash + .10 * after, 0, 0] },
    (l, j) => [[0, .012 * env * Math.sin(t * 2.2) + .03 * duck, .02 * env * Math.sin(t * 2.2)][j], [0, -.09 * look + .10 * duck + .02 * env * Math.sin(t * 1.8), -.07 * look + .04 * duck - .05 * glad][j], j ? wag * (.045 * env + .075 * glad) * (.6 + .3 * j) - .06 * duck : 0, 0][l]);
  usual(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the city breathes out, a hum that rises with every stripe, and the discharge. */
function score({ wind, thud, say, make }: Sounds) {
  wind(DRINK, 2.7, { kind: "bandpass", tone: [[0, 260], [.6, 620], [1, 420]], loud: [[.3, .10], [.75, .20]], pan: [-.5, .3] }); wind(DRINK + .4, 5.1, { deep: true, tone: [[0, 70], [.8, 150], [1, 210]], loud: [[.4, .22], [.9, .5]] });
  for (let i = 0; i < 5; i++) { const at = FILL + .15 + .5 * i; make(at, (rate) => { const long = 1.5, f = 98 * [1, 1.125, 1.25, 1.5, 1.6875][i]; return Float32Array.from({ length: Math.floor(rate * long) }, (_, n) => { const s = n / rate; return Math.min(1, s / .12) * Math.exp(-s * 2) * (Math.sin(6.283 * f * s) + .4 * Math.sin(6.283 * f * 2 * s + 1) * (1 + .3 * Math.sin(s * 38)) + .16 * Math.sin(6.283 * f * 3 * s)); }); }, .085 + .012 * i, .1); }
  wind(FULL, GO - FULL, { kind: "bandpass", tone: [[0, 300], [.9, 900], [1, 700]], loud: [[.5, .10], [.95, .26]] });
  say(1008, GO - .05, .95, .9); thud(GO, 96, 34, .8, .75); thud(GO + .02, 180, 60, .3, .4); wind(GO, 2.8, { kind: "lowpass", tone: [[0, 700], [.1, 2600], [.45, 1000], [1, 280]], loud: [[.05, .55], [.3, .28], [.8, .06]], pan: [.3, -.3] });
  [.50, .98, 1.44].forEach((s, i) => thud(GO + s, 150, 90, .06, .16 - .04 * i));
}

export const miraidonNight: Movie = roomier({ end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .10 * bump(t, FULL - .4, GO - .2, GO - .1, GO) + .75 * bump(t, GO, GO + .05, GO + .15, GO + .9), files: { land: 0, mask: 1, card: 2, him: 5, home: 9 }, voices: [1008], net: [52, 46], programs: { home: REST, land: LANDS, mir: MIR.shader, pup: PUP.shader, front: FRONT, dabs: DABS }, paint, score }, 0.6);
