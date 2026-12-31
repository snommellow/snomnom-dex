// Slowpoke, Scarlet & Violet 204. It has put its head out of a door, and that is as far as it has come.
// The bicycle across the street gets loose, rings and rattles off down the cobbles. Slowpoke smiles. The shadows cross the street, it is evening, the lamps go on, the stars go round, it dawns - its tail has swung perhaps four times - and then, the next morning, it jumps: a bell! And there the bicycle comes rolling home.
// It, the bicycle, the little cloud and every stone are the card's own; only what stood behind them was filled in.
import { bump, clamp, ease, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6, STILL = END - 1.95;
const OFF = 1.2, OUT = 3, JUMP = 7.95, BACK = 8.05, HOME_ = 9.35;
/** The day: how much evening, how much night, how much dawn. */
const evening = (t: number) => ease(t, 3, 3.8) * (1 - ease(t, 4.1, 4.7)), night = (t: number) => ease(t, 4, 4.7) * (1 - ease(t, 6.1, 6.9)), dawn = (t: number) => ease(t, 6.1, 6.7) * (1 - ease(t, 7, 7.7));
/** The bicycle: where its wheels stand, how big, how it leans. Down the street and out; home from the far end. */
function bicycle(t: number): number[] {
  if (t < OUT + .05) { const p = clamp((t - OFF) / (OUT - OFF)), e = p * p * (1.35 - .35 * p); return [614 - 150 * Math.sin(e * 1.5) + 10 * e, 367 + 760 * e, 1 + 3.1 * e, .05 * Math.sin(t * 9) * ease(t, OFF, OFF + .3) * (1 - p * .5)]; }
  const p = clamp((t - BACK) / (HOME_ - BACK)), e = 1 - (1 - p) ** 2.1, s = .16 + .84 * e; return [448 + 166 * e ** 1.15, 246 + 121 * e, s, (.07 * Math.sin(t * 11) * (1 - p) + .05 * Math.exp(-Math.max(0, t - HOME_) * 6) * Math.sin(Math.max(0, t - HOME_) * 18))];
}
const hop = (t: number, at: number, long: number) => { const s = (t - at) / long; return s > 0 && s < 1 ? 4 * s * (1 - s) : 0; };

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [OFF + .3, 385, 430, 386], [OUT - .5, 372, 480, 386], [3.7, 350, 400, 386], [6, 335, 396, 380], [7.6, 250, 430, 262], [JUMP + .3, 260, 420, 280], [BACK + .9, 400, 395, 384], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [OFF + .25, 420, 335, 560], [OUT - .5, 380, 420, 640], [3.6, 367, 312, 650], [5.9, 362, 314, 640], [7.55, 272, 412, 380], [JUMP + .3, 285, 398, 410], [BACK + .8, 367, 335, 632], [STILL - .35, 367, 330, 645]], .36));

/* ---------- The light: flat, as everything here is painted ---------- */
/** `hour_`: evening, night, dawn, how far the stars have turned; `edge_`: where the shadow of the houses lies, from the right and from the left. */
const LIGHT = `uniform vec4 hour_; uniform vec2 edge_; float sh_(float n){ return fract(sin(n*91.7)*4373.3); }
  float roof(float y){ float n=floor(y/86.), f=fract(y/86.); return 46.*sh_(n)+14.*step(.72,f)*step(.5,sh_(n+7.)); }
  float shade(vec2 p){ float x=p.x+(p.y-450.)*.42; float a=x-edge_.x-roof(p.y-p.x*.25+900.), b=edge_.y-x-roof(p.y+p.x*.25+300.); float w=max(fwidth(x),.5); return max(smoothstep(-w,w,a),smoothstep(-w,w,b)); }
  /* What the lamp in the shop reaches, out over the step */
  float lamp(vec2 p){ vec2 a=p-vec2(177.,470.); float w=max(fwidth(p.x),.5); float in_=smoothstep(-w,w,p.x-172.+(p.y-344.)*.046)*smoothstep(-w,w,330.-p.x+(p.y-330.)*.10)*smoothstep(-w,w,p.y-196.)*smoothstep(-w,w,560.-p.y-(p.x-177.)*.42); return in_; }
  vec3 lit(vec3 c, vec2 p, float own){ float s=shade(p)*(1.-hour_.y); c*=mix(vec3(1.),vec3(.80,.81,.87),s); c*=mix(vec3(1.),vec3(1.,.83,.66),hour_.x); c*=mix(vec3(1.),vec3(1.,.88,.90),hour_.z); float l=max(lamp(p),own)*hour_.y; vec3 n=c*vec3(.37,.44,.74); return mix(c,mix(n,c*vec3(1.,.90,.66),l),hour_.y); }`;
const LANDS = landOf(CARD, 30, `${LIGHT} uniform sampler2D H; uniform vec4 by_; uniform vec4 puff_[5]; uniform float jolt_; uniform vec3 sky_;
  vec3 heaven(vec2 p, vec3 day){ vec3 e=mix(vec3(.98,.70,.42),vec3(.96,.55,.47),step(150.+5.*sin(p.x*.05),p.y)); vec3 m=mix(vec3(.98,.76,.72),vec3(1.,.86,.66),step(140.+4.*sin(p.x*.06),p.y)); vec3 n=mix(vec3(.13,.18,.40),vec3(.19,.26,.50),step(165.+5.*sin(p.x*.05+1.),p.y)); /* Each comes up from the roofs or down from above, with a clean edge */ float wave=5.*sin(p.x*.045+T*.6); vec3 c=mix(day,e,smoothstep(-1.,1.,p.y+wave-mix(262.,14.,sky_.x))); c=mix(c,m,smoothstep(-1.,1.,p.y+wave-mix(262.,14.,sky_.z))); float dark=smoothstep(-1.,1.,mix(14.,262.,sky_.y)-p.y-wave); c=mix(c,n,dark);
    vec2 d=p-vec2(400.,300.); float a=hour_.w; d=vec2(d.x*cos(a)-d.y*sin(a),d.x*sin(a)+d.y*cos(a)); vec2 g=floor(d/25.), f=fract(d/25.)-.5; float r=sh_(g.x*7.1+g.y*31.3); f-=vec2(sh_(r*9.)-.5,sh_(r*17.)-.5)*.6; f*=25.; float w=.5, z=1.1+1.3*sh_(r*5.); float star=smoothstep(z+w,z-w,length(f)); if(r>.86) star=max(star,max(smoothstep(.9,.4,abs(f.x))*step(abs(f.y),4.6),smoothstep(.9,.4,abs(f.y))*step(abs(f.x),4.6))); return mix(c,vec3(1.,.98,.88),star*step(.42,r)*dark); }`, `
  vec2 q=p; vec2 k=clamp((p-30.)/vec2(674.,842.),.0015,.9985);
  /* Washing and sign stir; the stones rattle under the bicycle */
  float wash=smoothstep(8.,0.,abs(p.x-435.)-26.)*smoothstep(92.,100.,p.y)*smoothstep(136.,124.,p.y); q.x+=wash*(p.y-92.)*.13*sin(T*(4.+7.*jolt_)+p.x*.14)*env;
  float sign=smoothstep(5.,0.,abs(p.x-383.)-25.)*smoothstep(4.,0.,abs(p.y-150.)-27.); q.x+=sign*(p.y-122.)*.10*sin(T*3.1)*env*(.35+jolt_);
  vec2 d=(p-by_.xy)/vec2(70.,24.)/by_.z; q.y+=by_.w*2.2*by_.z*exp(-dot(d,d))*sin(T*60.+floor(p.x/16.)*2.+floor(p.y/14.)*3.)*step(396.,p.y);
  vec3 c=land(q), was=c; vec4 m=texture(M,k); float sky=smoothstep(.3,.7,m.g), open_=m.b;
  c=lit(c,p,0.); vec3 h=heaven(p,was); 
  for(int i=0;i<5;i++){ vec4 f=puff_[i]; vec2 u=(p-f.xy)/f.z; if(abs(u.x)>17.||abs(u.y)>19.||f.w<.01) continue; vec4 z=texture(H,(vec2(400.,160.)+(u+vec2(16.55,19.25))*2.6)/vec2(1024.,640.)); vec3 b=mix(z.rgb,z.rgb*vec3(1.,.84,.74),hour_.x+hour_.z*.5); b=mix(b,z.rgb*vec3(.50,.58,.86),hour_.y); h=mix(h,b,z.a*f.w); }
  c=mix(c,h,sky);
  c=mix(c,vec3(1.,.83,.42)*mix(vec3(1.),was/.30,.25),open_*hour_.y);
  return c;`, "vec3(.86,.86,.90)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [1024, 640], B: Cell = { part: [0, 0, 289, 323], at: [166.3, 365.4], s: 2.6 }, L: Cell = { part: [400, 0, 190, 74], at: [167.4, 315.7], s: 2.6 };
/** The post of the door it looks out of: nothing of it is seen on the other side. */
const POST = "if(w.x<177.5-(w.y-344.)*.046) discard; c.rgb=lit(c.rgb,w,1.);";
const SLO = posesOf([rigOf(B, [[[170, 455, 44], [196, 428, 46], [226, 428, 46]], [[250, 396, 14], [260, 384, 13]], [[200, 400, 14], [188, 390, 14]], [[197, 462, 14], [206, 478, 14]], [[250, 456, 12], [262, 463, 13]]])], [[1, 1], [2, 1], [2, 1], [1, 1], [1, 1]], SHEET, POST, LIGHT);
SLO.shader[0] = SLO.shader[0].replace("uniform float face;", "uniform float face; uniform vec2 squash;").replace("p.x*=face;", "p.x*=face*(1.+(1.-squash.x)*.7); p.y=squash.y+(p.y-squash.y)*squash.x;");
const TAIL = posesOf([rigOf(L, [[[168, 331, 13], [186, 331, 13], [208, 332, 12], [234, 325, 10]]])], [[1, 1]], SHEET, POST, LIGHT);
const BIKE: Figure[] = [{ sheet: [700, 0, 138, 261], part: [582.7, 273.8, 53.1, 100.4], foot: [614, 367] }];
const THING = figuresOf(SHEET, "", "b=lit(b,w,0.);", LIGHT);

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, e = evening(t), n = night(t), d = dawn(t), [x, y, s, r] = bicycle(t), here = t < OUT + .05 || t > BACK;
  const rolls = t < OUT ? ease(t, OFF, OFF + .3) * (1 - ease(t, OUT - .1, OUT)) : bump(t, BACK, BACK + .2, HOME_ - .4, HOME_);
  // Shadows: from the right they come over the street, in the morning they go away to the left
  const hour = { hour_: [e, n, d, .5 * (t - 5)], edge_: [t < 5.4 ? 1300 - 1500 * ease(t, 2.1, 4.5) : 1300, t > 5.4 ? 900 - 1200 * ease(t, 6.5, 8) : -400] };
  // Little clouds: the painted one drifts off, others hurry over; at last it is back in its place
  const drift = (from: number, at: number, long: number, y0: number, size: number) => { const p = (t - at) / long; return p < 0 || p > 1 ? [0, 0, 1, 0] : [from + (740 - from) * p, y0 - 16 * Math.sin(p * 3), size, 1]; };
  const home = t > 7.3 ? [563.85 - 220 * (1 - ease(t, 7.3, STILL - .1)), 72.75, 1, 1] : [563.85 + 210 * Math.max(0, t - 1.4) ** 1.6 * .5, 72.75, 1, t < 4 ? 1 : 0];
  const puffs = [home, drift(380, 2.6, 1.5, 120, .8), drift(380, 3.5, 1.3, 78, 1.15), drift(380, 4.7, 1.7, 110, .7), drift(380, 5.9, 1.4, 64, 1)];
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, H: 5, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...hour, by_: [x, y, s, here ? rolls : 0], sky_: [ease(t, 2.9, 3.8) * (t < 5 ? 1 : 0), n, t < 5 ? 0 : 1 - ease(t, 6.9, 7.7)], jolt_: bump(t, OFF, OFF + .6, OUT, OUT + 1) + .5 * bump(t, 3, 3.5, 6.8, 7.6), "puff_[0]": puffs.flat() });
  gl.enable(gl.BLEND); if (whole >= 1) return; gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);

  /* Its tail, which takes its time; and it: a breath, a slow look after what is long gone - and at last the fright */
  const up = 25 * hop(t, JUMP, .42) + 7 * hop(t, JUMP + .5, .24), down = .13 * bump(t, JUMP - .22, JUMP - .05, JUMP - .02, JUMP + .06) + (t > JUMP + .42 ? .15 * Math.exp(-(t - JUMP - .42) * 7) * Math.cos((t - JUMP - .42) * 16) * ease(t, JUMP + .42, JUMP + .46) : 0), air = env * Math.sin(t * 1.5), look = ease(t, 2.6, 6.2) * (1 - ease(t, 6.6, 7.6)), late = 25 * hop(t - .07, JUMP, .42), fly = (up - late) / 25;
  const swing: Sway = (_, j) => (j ? env * (.10 * Math.sin(t * 1.25 - j * .6) + .02 * j * Math.sin(t * 1.25 - 1)) - .5 * fly * j * .5 : 0);
  TAIL.draw(k, programs.tail, 0, 0, 0, { pose: [186, 331 - up * .25, 1 / 2.6, 0], face: 1, alpha: gone, T: t, ...hour }, swing);
  const how: Sway = (l, j) => { if (j === 0) return 0; if (l === 0) return j === 1 ? 0 : .012 * air + .10 * look - .10 * up / 25; if (l === 1) return .9 * fly + .04 * air; if (l === 2) return -.9 * fly - .04 * air; return (l === 3 ? .3 : -.12) * up / 25; };
  SLO.draw(k, programs.slo, 0, 0, 0, { pose: [196, 428 - up + 1.2 * air * 0, 1 / 2.6, 0], squash: [1 - down + .014 * air, 52], face: 1, alpha: gone, T: t, ...hour }, how);
  if (here) k.net(programs.thing, { H: 5, M: 1, ink: 0, res, cam, T: t, who: 0, ...BIKE[0], pose: [x - 614, y - 367 - rolls * s * 1.6 * Math.abs(Math.sin(t * 23)), s, r], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone * (t < OUT + 1 ? 1 : ease(t, BACK, BACK + .15)), open: 0, ...hour });
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: a bell, cobbles, a whole day going by, and the bell again. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  const bell = (at: number, loud: number, side: number) => { ring(at, 2093, .10 * loud, .5, side); ring(at + .13, 2093, .12 * loud, .8, side); };
  wind(.5, 9, { kind: "lowpass", tone: [[0, 420], [.45, 300], [1, 460]], loud: [[.2, .07], [.8, .06]] }); bell(OFF - .12, 1, .6);
  for (let i = 0; i < 24; i++) { const p = i / 24, t = OFF + .1 + (OUT - OFF) * p; thud(t, 260 - 90 * p + 40 * rnd(i), 140, .045, .10 + .34 * p * p); } wind(OFF + .3, OUT - OFF + .3, { kind: "bandpass", tone: [[0, 500], [1, 760]], loud: [[.7, .22], [.92, .30]], pan: [.5, .1] });
  wind(2.9, 1.8, { kind: "bandpass", tone: [[0, 420], [1, 520]], loud: [[.5, .13]], pan: [.5, -.3] }); for (let i = 0; i < 26; i++) ring(4.5 + 1.8 * (i / 26) + .03 * rnd(i), 4186 + 90 * (i % 3), .011 + .006 * (i % 2), .06, -.4 + .8 * rnd(i + 2)); say(79, 5.1, .16, .4);
  for (let i = 0; i < 5; i++) ring(6.7 + .16 * i + .05 * rnd(i), [2637, 3136, 2794, 3136, 3520][i], .016, .12, .4); thud(JUMP, 190, 260, .12, .35); say(79, JUMP + .02, .6, 1); thud(JUMP + .42, 130, 70, .22, .7); thud(JUMP + .74, 130, 80, .12, .3);
  for (let i = 0; i < 16; i++) { const p = i / 16, t = BACK + .1 + (HOME_ - BACK) * p; thud(t, 280 + 40 * rnd(i), 170, .04, .05 + .14 * p); } bell(HOME_ - .1, .8, .6);
}

export const slowpokeDay: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, him: 5, home: 9 }, voices: [79], net: [50, 50], programs: { home: REST, land: LANDS, slo: SLO.shader, tail: TAIL.shader, thing: THING }, paint, score };
