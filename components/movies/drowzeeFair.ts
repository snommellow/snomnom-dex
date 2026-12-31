// Drowzee, Scarlet & Violet 210. It eats dreams, and it has fallen asleep on a bench, in the middle of a fair.
// The tent behind it is white already: that is where it began. With every breath it draws the colour out of the picture, stroke by stroke, into its trunk; what is left are the ink lines, and the wheel stands still, and the people with it. At the third breath there is no colour left but its own. It holds its breath - and then it breathes out, and the whole fair comes back at once, louder than before.
// The strokes, the cabins, the people and it are the card's own paint; only the wheel was made whole, and the square behind the people.
import { bump, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { ringing } from "./ringing";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.7, TRUNK = [543, 424];
/* ---------- Its breath ---------- */
const IN1 = 1.15, IN2 = 2.95, IN3 = 4.75, FULL = 6.35, OUT = 7.0, STILL = END - 1.95;
/** How far round it the colour is gone. */
const goes = path([[IN1, 0], [IN1 + 1.1, 235], [IN2, 205], [IN2 + 1.15, 430], [IN3, 392], [FULL, 960], [OUT, 960]]), gone_ = (t: number) => goes(t)[0];
/** And how far it has come back. */
const back = (t: number) => (t < OUT + .05 ? -80 : 1150 * (1 - Math.exp(-(t - OUT - .05) * 1.55)));
const belly = (t: number) => .6 * bump(t, IN1 - .05, IN1 + 1, IN1 + 1.1, IN2) + .85 * bump(t, IN2, IN2 + 1.1, IN2 + 1.2, IN3) + 1.5 * bump(t, IN3, FULL, OUT, OUT + 1.1) + .4 * bump(t, 8.3, 8.9, 9, STILL);
/** The wheel: it slows as its colour goes, stands, and is thrown round by the breath. */
const turns = path([[.9, 0], [2, .22], [IN2, .52], [IN2 + 1, .80], [IN3 + .6, 1.02], [FULL - .3, 1.10], [OUT, 1.10], [OUT + .25, 1.35], [OUT + 1, 3.9], [8.9, 5.75], [STILL, Math.PI * 2], [END, Math.PI * 2]]), wheel = (t: number) => turns(t)[0];
/** How lively the people are. */
const lively = (t: number) => .55 * ease(t, .95, 1.5) * (1 - ease(t, IN3, FULL - .3)) + 1.9 * bump(t, OUT + .15, OUT + .6, OUT + 1.3, STILL);

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [IN1 + .8, 470, 420, 330], [IN2 + .8, 420, 420, 380], [IN3 + .2, 380, 430, 386], [FULL, 380, 440, 386], [OUT, 520, 425, 300], [OUT + .7, 380, 430, 386], [STILL, 367, 451, 386]], .35)
  : soften([[.95, 367, 330, 640], [IN1 + .6, 514, 400, 350], [IN1 + 1.4, 500, 370, 400], [IN2 + .9, 420, 320, 570], [IN3, 390, 330, 640], [IN3 + 1, 370, 400, 656], [FULL + .15, 370, 380, 656], [OUT - .05, 530, 405, 380], [OUT + .7, 370, 370, 656], [OUT + 1.5, 367, 500, 656], [8.8, 367, 380, 652], [STILL, 367, 330, 645]], .28));

/* ---------- Colour and ink ---------- */
/** What is left of a painting when its colour is eaten: what is darker than what is round it stays as ink, with a fleck of the colour here and there; just as the tent is painted. */
const EAT = `uniform vec4 eat_;
float hsh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float nse(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+1.),f.x),f.y); }
/* The edge is brushed: streaks that run towards its trunk. */
float edge(vec2 p){ vec2 d=p-vec2(${TRUNK[0]}.,${TRUNK[1]}.); float a=atan(d.y,d.x); return length(d)+(nse(vec2(a*9.,length(d)*.010))-.5)*120.+(nse(vec2(a*30.,length(d)*.03))-.5)*46.; }
float eaten(vec2 p){ float d=edge(p); return smoothstep(0.,26.,eat_.x-d)*(1.-smoothstep(0.,26.,eat_.y-d))*eat_.z; }
vec3 inked(vec3 c, vec3 around, vec2 p){ float l=dot(c,vec3(.3,.55,.15)), a=dot(around,vec3(.3,.55,.15)); float line=smoothstep(.98,.60,l/(a+.05))*.9+smoothstep(.17,.05,l)*.7; vec3 paper=vec3(.985,.975,.965)-.035*nse(p*.6); vec3 b=mix(paper,vec3(.09,.06,.13),clamp(line,0.,1.)); float fleck=smoothstep(.72,.80,nse(p*.115+3.))*.55; return mix(b,mix(c,vec3(1.),.35),fleck*(1.-line)*.8+.05); }`;
const LANDS = landOf(CARD, 30, `${EAT}`, `
  vec2 q=p, d=p-vec2(${TRUNK[0]}.,${TRUNK[1]}.); float r=length(d), e=edge(p);
  /* At the edge the paint is drawn out towards it, or blown away from it. */
  q+=d/(r+1.)*15.*exp(-pow((r-eat_.x-20.)/60.,2.))*smoothstep(20.,120.,r)*eat_.w; q-=d/(r+1.)*14.*exp(-pow((r-eat_.y)/80.,2.))*smoothstep(20.,120.,r)*eat_.z*step(.0,eat_.y);
  q+=env*vec2(1.6*sin(T*.7+p.y*.03),0.)*smoothstep(150.,60.,p.y);
  vec3 c=land(q); vec2 u=inLand(q); float k=eaten(p); if(k>0.) c=mix(c,inked(c,textureLod(L,u,4.2).rgb,p),k);
  c+=vec3(.22,.12,.05)*exp(-pow((e-eat_.y)/60.,2.))*eat_.z*step(0.,eat_.y);
  return c;`, "vec3(.30,.05,.22)");
const over = (lod: string) => `{ float k=eaten(w); if(k>0.) b=mix(b,inked(b,textureLod(H,u,${lod}).rgb,w),k); }`;
const SHEET: [number, number] = [1540, 1010];
const WHEEL: Figure = { sheet: [0, 0, 1000, 1000], part: [74, 61, 314, 314], foot: [232.7, 216.6] }, DRO: Figure = { sheet: [1010, 0, 301, 198], part: [488.1, 369.6, 115.8, 76.2], foot: [546, 440] }, PEOPLE: Figure = { sheet: [0, 200, 674, 642], part: [30, 230, 674, 642], foot: [367, 860] };
/** The wheel is painted a little flat, and turns so. */
const TURN = figuresOf(SHEET, "vec2 z=(g-foot)/vec2(1.,.945); float a=move.x; p=foot+vec2(z.x*cos(a)-z.y*sin(a),z.x*sin(a)+z.y*cos(a))*vec2(1.,.945);", over("4.5"), EAT);
/** It breathes: its head goes up on its arms, the trunk swells, the ears follow. `move`: breath, trunk, ears. */
const SLEEP = figuresOf(SHEET, "float up=smoothstep(442.,392.,g.y); p.y-=move.x*7.*up; p.x+=(g.x-foot.x)*.06*move.x*smoothstep(446.,415.,g.y); float tr=spot(g,vec2(541.,424.),vec2(26.,24.)); p+=(g-vec2(541.,424.))*tr*.26*move.y; p.y-=5.*tr*max(move.y,0.); p=mix(p,turn(p,vec2(516.,396.),-move.z*.4),spot(g,vec2(497.,377.),vec2(26.,24.))); p=mix(p,turn(p,vec2(588.,402.),move.z*.4),spot(g,vec2(604.,405.),vec2(24.,20.)));", "b*=1.+.12*move.w;");
/** Everybody in the square, one after the other: where they stand, how tall, how wide. They sway, and hop when the colours come back. */
const WHO = [[158, 592, 170, 38], [218, 592, 185, 38], [268, 720, 190, 40], [358, 690, 150, 34], [326, 866, 270, 58], [212, 868, 230, 58], [390, 866, 130, 40], [431, 690, 135, 30], [527, 700, 150, 42], [622, 742, 190, 42], [505, 866, 190, 50], [592, 856, 190, 48]];
const CROWD = figuresOf([674, 842], `vec2 sum=vec2(0.); float all=.0001; for(int i=0;i<12;i++){ vec4 q=W_[i]; float in_=smoothstep(q.w*1.25,q.w*.5,abs(g.x-q.x))*smoothstep(q.z*1.12,q.z*.9,q.y-g.y)*smoothstep(-26.,0.,q.y-g.y); in_*=1.+float(i)*.35; float h=clamp((q.y-g.y)/q.z,0.,1.2), f=T*(2.1+.23*float(i))+float(i)*1.7; sum+=in_*vec2(sin(f)*9.*h*h*live, -max(0.,sin(f*1.55+1.))*11.*move.x*smoothstep(0.,.12,h)); all+=in_; } p+=sum/max(all,1.);`, over("4.2"), EAT, "uniform vec4 W_[12];");
/** Bush and stand again, in front of the wheel. */
const FRONT: typeof REST = [REST[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D W, M; uniform vec2 res; uniform vec3 cam; uniform float on; ${EAT}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>400.) discard; vec2 u=(p-30.)/vec2(674.,842.); float a=texture(M,u).g*smoothstep(396.,378.,p.y); if(a<.004) discard; vec3 c=texture(W,u).rgb; float k=eaten(p); if(k>0.) c=mix(c,inked(c,textureLod(W,u,4.2).rgb,p),k); o=vec4(c,a*on); }`];
const PIECES = piecesOf(200, 4, [800, 600], "", false, EAT); PIECES[1] = PIECES[1].replace("o=vec4(t.rgb*c.rgb*(k.y<0.?.88:1.),1.)", "vec3 b=t.rgb*c.rgb; if(i<2.5){ float e=eaten(w); b=mix(b,inked(b,vec3(.42,.30,.45),w),e); } o=vec4(b,1.)");

/** The strokes: where each lies in the picture, when the edge gets there, and how it flies. */
const STROKES = Array.from({ length: 210 }, (_, i) => { const x = 40 + 655 * rnd(i + 3), y = 40 + 825 * rnd(i + 7), d = Math.hypot(x - TRUNK[0], y - TRUNK[1]); let at = 99; for (let t = IN1; t < FULL; t += .03) if (gone_(t) > d) { at = t; break; }
  const kind = y < 300 ? (x < 260 ? [3, 4, 3][i % 3] : [5, 7][i % 2]) : y < 520 ? [6, 9, 5][i % 3] : [8, 10, 4, 11][i % 4]; return { x, y, d, at: d < 70 ? 99 : at + .18 * rnd(i), kind, long: .55 + d / 900 + .25 * rnd(i + 1), side: rnd(i + 2) - .5, s: 14 + 15 * rnd(i + 5) }; });

/** No stroke crosses a face: how far (x, y) is from the family by the hut and the heads in front. */
const clear = (x: number, y: number) => ease(Math.hypot((x - 196) / 92, (y - 490) / 118), .85, 1.15) * (y > 600 ? .55 : 1);

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const inhale = bump(t, IN1, IN1 + .3, IN1 + .9, IN1 + 1.2) + bump(t, IN2, IN2 + .3, IN2 + .95, IN2 + 1.2) + bump(t, IN3, IN3 + .4, FULL - .3, FULL), eat = { eat_: [t < IN1 ? -80 : gone_(t), back(t), 1 - ease(t, 8.6, STILL), inhale] };
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...eat });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const all = { M: 1, ink: 0, res, cam, T: t, who: 0, pose: [0, 0, 1, 0], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0, ...eat };
  const bits = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); if (programs.bits.at.eat_) gl.uniform4fv(programs.bits.at.eat_, eat.eat_); k.bits(programs.bits); k.clear(); usual(); };

  /* The wheel, and its cabins, which hang straight however it turns */
  const a = wheel(t), speed = (wheel(t + .03) - wheel(t - .03)) / .06; k.net(programs.turn, { ...all, H: 5, ...WHEEL, move: [a, 0, 0, 0] }); k.clear();
  for (let i = 0; i < 16; i++) { const b = -Math.PI / 2 + i * Math.PI / 8 + a, x = 232.7 + Math.cos(b) * 121, y = 216.6 + Math.sin(b) * 114 + 10; if (y < 322) piece(k, x, y, 15.6, -.16 * speed * Math.cos(b) * .3 + .05 * Math.sin(t * 2.2 + i) * lively(t), 0, i % 3, gone * ease(322 - y, 0, 8)); }
  bits(); k.quad(programs.front, { W: 9, M: 1, res, cam, on: gone, ...eat });
  k.net(programs.crowd, { ...all, H: 6, ...PEOPLE, "W_[0]": WHO.flat(), live: lively(t), move: [Math.max(0, lively(t) - .7), 0, 0, 0] });

  /* Drowzee. Nothing takes its own colour */
  const b = belly(t), puff = bump(t, OUT - .02, OUT + .12, OUT + .5, OUT + 1.2), nose = .55 * inhale * (1 + .25 * Math.sin(t * 17)) + 1.1 * puff + .5 * bump(t, FULL, FULL + .3, OUT - .1, OUT);
  k.net(programs.sleep, { ...all, H: 5, ...DRO, pose: [0, 0, 1 + .012 * b, .012 * b * Math.sin(t)], move: [b, nose, .5 * inhale * Math.sin(t * 5) * .4 + 1.1 * bump(t, OUT, OUT + .1, OUT + .2, OUT + .9) + .25 * bump(t, IN1 + 1.4, IN1 + 1.5, IN1 + 1.6, IN1 + 1.8), ease(t, IN1, FULL) * (1 - ease(t, OUT, 8.6))] });

  /* The strokes: into its trunk with every breath, and out again, all together */
  STROKES.forEach((o, i) => {
    const s = t - o.at; if (s > 0 && s < o.long) { const p = s / o.long, q = p * p * (1.15 - .15 * p), dx = TRUNK[0] - o.x, dy = TRUNK[1] - o.y, bend = Math.sin(Math.PI * p) * o.side * .5, at = (z: number) => [o.x + dx * z - dy * bend, o.y + dy * z + dx * bend], [x, y] = at(q), [u, v] = at(q + .02); piece(k, x, y, o.s * (1 - .8 * ease(p, .45, 1)) * ease(p, 0, .12), Math.atan2(v - y, u - x), 0, o.kind, clear(x, y) * gone * ease(p, 0, .1) * (1 - ease(p, .93, 1))); }
    const e = t - OUT - .04 - .5 * rnd(i + 30); const far = o.d * (.75 + .3 * rnd(i)); if (e > 0 && e < 1.25) { const p = e / 1.25, q = 1 - (1 - p) ** 2.6, dx = (o.x - TRUNK[0]) * .95, dy = (o.y - TRUNK[1]) * .95, bend = Math.sin(Math.PI * q) * o.side * .4, x = TRUNK[0] + dx * q - dy * bend, y = TRUNK[1] + dy * q + dx * bend - 20 * Math.sin(Math.PI * q); if (far > 60) piece(k, x, y, o.s * 1.25 * ease(p, 0, .4), Math.atan2(dy, dx) + o.side * (1 - 2 * q), 0, o.kind, clear(x, y) * gone * ease(p, 0, .06) * (1 - ease(p, .6, 1))); }
  });
  bits(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the fair, its breath, and quiet. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  const TUNE = [523, 659, 784, 659, 698, 880, 784, 587, 659, 784, 1047, 784];
  for (let i = 0, t = .35; t < IN3 + 1.1; i++, t += .27 + Math.max(0, t - IN2 - .6) * .05) ring(t, TUNE[i % 12] * 2, .022 * (1 - ease(t, IN2, IN3 + 1.2)), .35, -.5 + .1 * (i % 3));
  ([[IN1, 1.2, .24], [IN2, 1.3, .32], [IN3, 1.65, .44]] as const).forEach(([at, long, how]) => { wind(at, long, { kind: "bandpass", tone: [[0, 300], [.7, 720], [1, 560]], loud: [[.4, how * .7], [.8, how]], q: 1, pan: [.1, .4] }); for (let i = 0; i < 7; i++) thud(at + .15 + long * i / 8, 74, 60, .1, .16 * how * 2); });
  [IN1 + 1.25, IN2 + 1.35].forEach((at) => wind(at, .55, { kind: "lowpass", tone: [[0, 600], [1, 320]], loud: [[.3, .10]], pan: [.4, .3] }));
  say(96, OUT - .3, .5, .7); wind(OUT, 2.1, { kind: "lowpass", tone: [[0, 700], [.15, 2600], [1, 600]], loud: [[.07, .55], [.4, .24], [.8, .08]], pan: [.4, -.2] }); thud(OUT, 84, 46, .5, .5);
  for (let i = 0; i < 17; i++) { const t = OUT + .25 + .15 * i; ring(t, TUNE[i % 12] * 2, .03 * (1 - i / 22), .4, -.5 + .1 * (i % 3)); if (i % 2 === 0) ring(t, TUNE[(i / 2) % 12], .022 * (1 - i / 22), .5, .2); }
}

export const drowzeeFair: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .2 * bump(t, OUT, OUT + .05, OUT + .2, OUT + .7), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, people: 6, home: 9 }, voices: [96], net: [50, 50], programs: { home: REST, land: LANDS, turn: TURN, sleep: SLEEP, crowd: CROWD, front: FRONT, bits: PIECES }, paint, score };
