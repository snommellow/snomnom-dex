// Raichu, Paldea Evolved 211. So full that it fell asleep where it lay, with sparks still running over its belly.
// It snores, and with every snore more static gathers in the room: first the cup trembles, then plate and bottle and papers leave the table; the room goes dim, sparks jump from one thing to the next, and at the third snore it floats up itself, bed cover and all, asleep. Then the charge lets go: one great flash - and everything falls back to where it was, and it sleeps on.
// It, the things on the table and the sparks are the card's own; only the bed and the table under them were filled in.
import { bump, clamp, ease, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
const SNORE = [1.1, 2.7, 4.35], ZAP = 6.75, STILL = END - 1.95;
/** How far its belly is up: slowly in, and out with a rattle. */
const breath = (t: number) => bump(t, SNORE[0], SNORE[0] + .75, SNORE[0] + .85, SNORE[0] + 1.5) + 1.1 * bump(t, SNORE[1], SNORE[1] + .75, SNORE[1] + .85, SNORE[1] + 1.55) + 1.5 * bump(t, SNORE[2], SNORE[2] + 1.1, ZAP - .1, ZAP + .05) + .8 * bump(t, 8, 8.7, 8.8, STILL);
/** How much charge there is in the room. */
const charge = (t: number) => (t > ZAP ? .10 * (1 - ease(t, ZAP + .3, 9)) : .25 * ease(t, SNORE[0] + .7, SNORE[0] + 1.6) + .27 * ease(t, SNORE[1] + .6, SNORE[1] + 1.4) + .48 * ease(t, SNORE[2] + .6, ZAP - .5));
/** Fallen since the flash: down, and up again a little, twice. 1 is where it was, 0 the ground. */
const fall = (t: number, high: number, late = 0) => { const s = t - ZAP - .1 - late, long = Math.sqrt(2 * Math.max(high, 1) / 1900); if (s < 0) return 1; if (s < long) return 1 - (s / long) ** 2; let h = .13, at = long; for (let i = 0; i < 2; i++) { const l = 2 * Math.sqrt(2 * high * h / 1900); if (s < at + l) { const p = (s - at) / l; return h * 4 * p * (1 - p); } at += l; h *= .2; } return 0; };

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [SNORE[0] + .8, 400, 370, 340], [SNORE[1] + .4, 330, 640, 330], [SNORE[1] + 1.4, 340, 560, 386], [SNORE[2] + .9, 367, 440, 386], [ZAP - .1, 380, 390, 372], [ZAP + .5, 360, 500, 386], [STILL, 367, 451, 386]], .35)
  : soften([[.95, 367, 370, 640], [SNORE[0] + .7, 430, 340, 500], [SNORE[1], 320, 660, 520], [SNORE[1] + .95, 310, 640, 540], [SNORE[2], 360, 500, 650], [ZAP - .3, 370, 440, 658], [ZAP + .15, 367, 440, 658], [7.9, 367, 420, 658], [STILL, 367, 370, 645]], .3));

/* ---------- The room ---------- */
/** The room when the charge has drunk its light: the colours of its own shadows. `room_`: charge, flash, jolt, dent of the bed. */
const DIM = `uniform vec4 room_; uniform vec4 spark_[6]; uniform float float_; vec3 dim(vec3 c, vec2 p){ float l=dot(c,vec3(.3,.55,.15)); vec3 b=mix(c,mix(vec3(l),c,.75)*vec3(.47,.46,.66),room_.x*.96); float g=0.; for(int i=0;i<6;i++){ vec2 d=p-spark_[i].xy; g+=spark_[i].z/(1.+dot(d,d)/5200.); } b+=c*vec3(.78,.86,.42)*min(g,1.3)*room_.w; return b; }`;
const LANDS = landOf(CARD, 30, `${DIM} float at_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.3,length((p-c)/r)); }`, `
  vec2 q=p; float bed=smoothstep(250.,330.,p.x)*smoothstep(280.,420.,p.y)*smoothstep(700.,560.,p.y); q.y-=room_.z*26.*bed*exp(-pow((p.x-440.)/170.,2.));
  q.y+=room_.z*10.*at_(p,vec2(290.,640.),vec2(90.,70.)); q.y+=room_.z*9.*at_(p,vec2(80.,200.),vec2(90.,150.));
  /* The pictures on the wall swing, the cover's edge stirs. */
  vec2 f=vec2(340.,-30.); float in_=smoothstep(115.,92.,p.y)*smoothstep(262.,290.,p.x)*smoothstep(412.,392.,p.x); float a=room_.x*.030*sin(T*3.1)*env; q=mix(q,f+vec2((q-f).x*cos(a)-(q-f).y*sin(a),(q-f).x*sin(a)+(q-f).y*cos(a)),in_);
  vec3 c=land(q); c*=1.-float_*vec3(.40,.36,.26)*smoothstep(1.,.25,length((p-vec2(420.,470.))/vec2(270.,130.)))*smoothstep(.1,.5,float_+.0); c=dim(c,p);
  return c;`, "vec3(.32,.24,.36)");

/* ---------- Who and what ---------- */
const SHEET: [number, number] = [1750, 1420], C: Cell = { part: [0, 0, 1407, 1413], at: [152.7, 91.5], s: 2.6 };
const RAI = posesOf([rigOf(C, [
  [[245, 335, 80], [330, 335, 100], [430, 360, 86]], // belly
  [[430, 360, 80], [515, 375, 84]], // head
  [[548, 335, 30], [600, 330, 34], [668, 300, 22]], [[498, 482, 30], [540, 510, 38], [590, 575, 24]], // ears
  [[385, 232, 18], [432, 203, 20], [520, 190, 44], [595, 145, 36], [655, 98, 16]], // tail
  [[290, 215, 34], [340, 160, 30], [395, 140, 22]], [[235, 370, 54], [185, 300, 36], [186, 225, 28]], // legs
  [[440, 300, 24], [418, 275, 32], [404, 292, 24]], [[385, 432, 36], [350, 420, 40], [364, 392, 26]], // paws
  [[246, 396, 14], [203, 450, 20], [212, 520, 20], [262, 518, 18], [282, 450, 16]]])], // the cord of its tail
  [[1, 1], [2, 1], [1, 1.1, 1], [1, 1.1, 1], [1, 1], [0, 1.1], [0, 1.1], [1, 1.25], [1, 1.2], [0, 1.1]], SHEET, "c.rgb=mix(dim(c.rgb,w),c.rgb*vec3(1.10,1.08,.92),mood.x);", DIM);
RAI.shader[0] = RAI.shader[0].replace("uniform float face;", "uniform float face, puff;").replace("vec2 p=limb(b)", "vec2 mid=vec2(449.,632.), away=b-mid; b=mid+away*(1.+puff*.075*smoothstep(1.,.2,length(away/vec2(330.,360.)))); vec2 p=limb(b)");
const THINGS: Figure[] = [
  { sheet: [1420, 980, 320, 186], part: [106.2, 802.3, 123.1, 71.5], foot: [170, 840] }, { sheet: [1420, 0, 225, 244], part: [147.7, 699.2, 86.5, 93.8], foot: [190, 745] },
  { sheet: [1420, 580, 216, 205], part: [238.8, 718.5, 83.1, 78.8], foot: [281, 757] }, { sheet: [1420, 1180, 191, 192], part: [335, 792.3, 73.5, 73.8], foot: [372, 829] },
  { sheet: [1420, 800, 132, 164], part: [277.3, 802.7, 50.8, 63.1], foot: [302, 834] }, { sheet: [1420, 260, 200, 300], part: [200.4, 758.8, 76.9, 115.4], foot: [238, 815] }];
/** How high each goes at last, how far to the side, how it turns, and from how much charge on. */
const FLY = [[250, -28, -.5, .40], [330, -62, .42, .34], [390, 18, .65, .20], [330, 210, -.38, .10], [300, 118, .55, .16], [440, -70, -.75, .26]];
const THING = figuresOf(SHEET, "", "b=dim(b,w); b=mix(b,vec3(1.,1.,.88),move.x);", DIM);
const PIECES = piecesOf(256, 4, [1024, 512], `
  if(i<50.5){ a=pow(max(0.,1.-r),2.3); }
  else { /* a longer spark: a thin, shaky line with little curls, as the painted ones are */ float s=floor(fract(k.x)*211.), wd=k.y, x=(q.x+1.)*7.; float n=floor(x), f=fract(x), g=smoothstep(.12,.88,f); float y=mix(hh(vec2(n,s))-.5,hh(vec2(n+1.,s))-.5,g)*.34*smoothstep(1.,.75,abs(q.x))+.05*sin(x*9.+s)*(hh(vec2(n+3.,s))-.3)*smoothstep(1.,.8,abs(q.x)); float l=abs(q.y-y)/(1.+2.2*abs(hh(vec2(n+1.,s))-hh(vec2(n,s)))*.34*7.*smoothstep(0.,.3,f*(1.-f)*2.)); a=smoothstep(wd*1.5,wd*.7,l)*step(abs(q.x),.98); float m=hh(vec2(n+7.,s)); if(m>.72){ float z=abs(q.y-y-(f-.4)*.16*sign(m-.86)); a=max(a,smoothstep(wd*1.2,wd*.5,z)*step(.4,f)*smoothstep(1.,.85,f)); } a*=.55+.45*hh(vec2(floor(x*2.),s+4.)); }`, false, "float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }");
const MARKS = [[150.6, 197.1, 33], [536, 134.8, 27.3], [661.2, 161, 32.8], [408.5, 324.2, 21.9], [601.7, 411, 56.5], [453.1, 129.4, 52.2], [404.4, 358.5, 35.6]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, q = charge(t), b = breath(t), flash = bump(t, ZAP - .10, ZAP + .06, ZAP + .10, ZAP + .6);
  const hover = 84 * ease(t, SNORE[2] + .7, ZAP - .45) * (1 + .06 * Math.sin(t * 2)), up = t < ZAP ? hover : 84 * fall(t, 84), land = t - ZAP - .1 - Math.sqrt(168 / 1900), jolt = land > 0 ? Math.exp(-land * 5) * Math.cos(land * 15) : 0;
  /* Where the things are */
  const at = THINGS.map((o, i) => { const [high, side, turn, from] = FLY[i], p = clamp((q - from) / (1 - from)), rise = t > ZAP ? 1 : ease(p, 0, 1) * .92 + .08 * clamp(p * 6), late = .05 * rnd(i), f = t > ZAP ? fall(t, high * .9, late) : rise, s = t > ZAP ? f : rise, shiver = (q > from * .35 && t < ZAP ? 1.2 * clamp((q - from * .35) * 12) * (1 - rise * .6) : 0) * Math.sin(t * 47 + i * 2); const down = t > ZAP ? ease(t, ZAP + .1, ZAP + .1 + Math.sqrt(2 * high * .9 / 1900) + late) : 0; const x = side * (t > ZAP ? (1 - down) : rise) + 5 * Math.sin(t * 1.4 + i * 2) * rise * (t > ZAP ? 1 - down : 1), y = -high * .9 * s + 7 * Math.sin(t * 1.8 + i) * rise * (t > ZAP ? 0 : 1); return { x: x + shiver, y, r: turn * (t > ZAP ? 1 - down : rise) + .05 * Math.sin(t * 1.3 + i) * rise * (t > ZAP ? 1 - down : 1) + (t > ZAP ? 0 : shiver * .012), cx: o.foot[0] + x, cy: o.foot[1] + y }; });
  const beat = (i: number, rate: number) => { const c = Math.floor(t * rate + i * .37); return { on: rnd(c * 7 + i * 13) , s: c * 3 + i, f: t * rate + i * .37 - c }; };
  const lights = at.map(({ cx, cy }, i) => { return [cx, cy, q * (.34 + .22 * Math.sin(t * 5.1 + i * 2.3) + .12 * Math.sin(t * 8.3 + i)), 0]; }); lights[0] = [400, 330 - up, .25 + q * .9, 0];
  const room = { room_: [Math.min(1, q * 1.02) * (1 - flash), flash, jolt, t > ZAP ? .5 : ease(t, SNORE[0] + .6, SNORE[1])], "spark_[0]": lights.flat() };
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...room, float_: up / 84 });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), add = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE); usual();
  const bits = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); };

  /* Its shadow on the bed while it floats is the bed's own dent; then it, asleep whatever happens */
  const stiff = q * (1 + .12 * Math.sin(t * 40) * q), limp = t > ZAP ? Math.exp(-(t - ZAP - .3) * 4) * Math.sin(Math.max(0, t - ZAP - .3) * 16) * .16 * ease(t, ZAP + .3, ZAP + .35) : 0, air = env * Math.sin(t * 1.6), hang = up / 84;
  const how: Sway = (l, j) => {
    if (l === 0) return j === 1 ? .010 * air : -.012 * air - .02 * hang;
    if (l === 1) return .03 * air + .05 * b * .4 + .10 * hang * (1 + .3 * Math.sin(t * 1.7)) - limp * .4;
    if (l === 2) return -.22 * stiff + .05 * air - limp; if (l === 3) return .26 * stiff * .8 - .04 * air + limp;
    if (l === 4) return (-.09 * stiff + .02 * env * Math.sin(t * 1.4 - j) + limp * .5);
    if (l === 5) return (-.05 * b - .10 * hang + .02 * air - limp) * (j === 1 ? .7 : 1); if (l === 6) return (.05 * b + .07 * hang - .02 * air + limp) * .8;
    if (l < 9) return (l === 7 ? 1 : -1) * (.05 * b + .03 * air + .12 * hang * Math.sin(t * 1.9)) + limp * .5;
    return (.05 * env * Math.sin(t * 1.5 - j * .7) - .06 * stiff + limp * .6);
  };
  RAI.draw(k, programs.rai, 0, 0, 0, { pose: [330 + 3 * Math.sin(t * 1.1) * hang, 335 - up - 3 * b + 7 * Math.max(0, jolt), 1 / C.s, -.045 * hang + .02 * hang * Math.sin(t * 1.3)], face: 1, alpha: gone, T: t, mood: [flash * .9, 0, 0, 0], puff: b * (1 + (t > SNORE[0] && b > .3 ? .05 * Math.sin(t * 38) : 0)), ...room }, how); usual();
  THINGS.forEach((o, i) => k.net(programs.thing, { H: 5, M: 1, ink: 0, res, cam, T: t, who: i, ...o, pose: [at[i].x, at[i].y, 1, at[i].r], stretch: [1, 1], move: [flash * .55, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0, ...room }));

  /* The sparks */
  k.clear(); const spark = (x: number, y: number, s: number, r: number, a: number, seed: number) => k.bit(x, y, s, r, .84, 1, .62, a * gone, 51 + (seed % 97) / 211, 1.25 / s);
  lights.forEach(([x, y, z], i) => k.bit(x, y, i ? 74 : 200, 0, .72, .95, .35, .30 * z * gone * (t > ZAP ? 0 : 1), 50, 1)); if (flash > 0) k.bit(400, 330, 620, 0, 1, 1, .72, .62 * flash * gone, 50, 1); add(); bits(); usual();
  MARKS.forEach(([x, y, s], i) => { const z = beat(i + 20, 4 + 5 * q), still = Math.max(1 - ease(t, 1, 1.4), ease(t, 8.7 + .06 * i, 9)); if (still > .5 || z.on > .55) piece(k, x + (still > .5 ? 0 : 10 * (rnd(z.s) - .5)), y - up * (i > 1 ? 1 : .6), s * (still > .5 ? 1 : .8 + .5 * rnd(z.s + 1)), still > .5 ? 0 : .7 * (rnd(z.s + 2) - .5), 0, i, gone * (still > .5 ? .8 : 1 - z.f * .5)); });
  for (let i = 0; i < 9; i++) { const z = beat(i, 7), a = at[i % 6], c = i < 6 ? { cx: 330 + 200 * rnd(z.s + 5), cy: 400 - up } : at[(i * 2 + 1) % 6], dx = c.cx - a.cx, dy = c.cy - a.cy, d = Math.hypot(dx, dy); if (t < ZAP && z.on < (q - .2) * .8 && d < 620) { spark(a.cx + dx / 2, a.cy + dy / 2, d / 2, Math.atan2(dy, dx), Math.min(1, z.f * 6) * (1 - z.f * .8) * .95, z.s); } }
  if (t > ZAP - .02 && t < ZAP + .42) for (let i = 0; i < 15; i++) { const c = Math.floor((t - ZAP) * 22), a = (i / 15) * 6.283 + rnd(c + i) * .5, s = 110 + 210 * rnd(c * 3 + i), o = 60 + 60 * rnd(i + c); spark(395 + Math.cos(a) * (o + s), 330 + Math.sin(a) * (o + s) * .95, s, a, 1 - ease(t, ZAP + .16, ZAP + .42), c * 31 + i); }
  bits(); usual(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: snores, crackling, china. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  SNORE.forEach((at, i) => { const how = .8 + .25 * i; wind(at, .85 + .3 * (i === 2 ? 1 : 0), { kind: "bandpass", tone: [[0, 190], [.7, 330], [1, 300]], loud: [[.4, .16 * how], [.85, .3 * how]], q: 1.2, pan: [.2, .2] }); for (let j = 0; j < 9; j++) thud(at + .2 + .07 * j, 92, 74, .055, .22 * how); if (i < 2) wind(at + .95, .7, { kind: "lowpass", tone: [[0, 700], [1, 340]], loud: [[.25, .14], [.7, .05]], pan: [.2, .3] }); });
  for (let i = 0; i < 46; i++) { const t = SNORE[0] + .8 + (ZAP - SNORE[0] - .8) * Math.sqrt(i / 46) + .05 * rnd(i); wind(t, .035 + .04 * rnd(i + 3), { kind: "highpass", tone: [[0, 3200], [1, 4600]], loud: [[.2, .05 + .16 * (i / 46)]], pan: [rnd(i) - .5, rnd(i) - .5] }); }
  for (let i = 0; i < 14; i++) ring(SNORE[0] + 1.1 + .13 * i, 2093 + 130 * (i % 3), .010 + .004 * (i % 2), .12, -.1); wind(SNORE[2] + .8, ZAP - SNORE[2] - .8, { deep: true, tone: [[0, 110], [1, 240]], loud: [[.6, .2], [.95, .42]] });
  wind(ZAP - .01, .5, { kind: "highpass", tone: [[0, 1800], [1, 900]], loud: [[.03, .8], [.3, .3]] }); wind(ZAP, 2, { deep: true, tone: [[0, 320], [.2, 150], [1, 70]], loud: [[.05, .9], [.4, .35]] }); thud(ZAP, 70, 34, .8, .8);
  FLY.forEach(([high], i) => { const t = ZAP + .1 + Math.sqrt(1.8 * high / 1900); thud(t, 210 + 40 * i, 120, .09, .3); if (i > 1) ring(t, 1500 + 260 * i, .045, .5, .1 * i - .4); }); thud(ZAP + .36, 96, 50, .35, .65); say(26, 8.15, .35, .75);
}

export const raichuNap: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .8 * bump(t, ZAP, ZAP + .03, ZAP + .12, ZAP + .6), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [26], net: [50, 50], programs: { home: REST, land: LANDS, rai: RAI.shader, thing: THING, bits: PIECES }, paint, score };
