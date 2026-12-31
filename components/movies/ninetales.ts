// Ninetales, Obsidian Flames 199. A thousand years in nine tails, and fires that lead people astray in the wood.
// The light goes out of the forest until only it is left. Then its tails take light, one after the other, and each lets go of a flame. The nine circle it, closer and faster; it lifts its head - and they rush out between the trees, and where they pass the wood is golden again, as it is on the card.
// Everything is the card's own: it, the boughs in front of it, the leaves and the flecks of light; and the flames are the tips of its own tails. Only the wood behind it had to be filled in.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { ringing } from "./ringing";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6;
/* ---------- When ---------- */
const DUSK = 1.0, FIRST = 2.35, EACH = .31, ROUND = 5.2, BURST = 6.85, STILL = END - 1.95;
/** The tip of each tail, and its middle, in the order they take light. */
const TAILS = [[353, 552, 215, 535], [172, 505, 215, 478], [180, 402, 215, 402], [190, 338, 240, 355], [262, 302, 295, 345], [246, 205, 330, 290], [388, 156, 420, 270], [564, 405, 500, 425], [580, 472, 500, 505]];
const lit = (i: number) => FIRST + EACH * i - .012 * i * i;
/** How bright the day is, and how far its light has run from it. */
const day = (t: number) => 1 - ease(t, DUSK, FIRST) * (1 - ease(t, BURST + .1, BURST + 1.5));
const reach = (t: number) => (t < BURST ? 0 : 900 * slow(t - BURST, 1.7));

/** Where flame i is: out of its tail, round it, and off into the wood. */
const OUT = [[90, 700], [40, 560], [70, 420], [60, 230], [190, 60], [330, 40], [560, 90], [690, 300], [640, 620]];
const flame = (i: number, t: number) => {
  const [x0, y0] = TAILS[i], s = t - lit(i); if (s < 0) return [x0, y0, 0, 0];
  const ring = (at: number) => { const p = Math.max(0, at - ROUND), a = (i / 9) * Math.PI * 2 + .55 * at + 2.1 * p * p * .9, r = mix(1, .62, ease(at, ROUND, BURST)); return [345 + Math.cos(a) * 225 * r, 372 + Math.sin(a) * 150 * r, Math.sin(a)]; };
  const own = ring(t), away = ease(s, .1, 1.35), hang = [x0 + 9 * Math.sin(t * 2 + i), y0 - 34 * slow(s, 3)];
  let x = mix(hang[0], own[0], away), y = mix(hang[1], own[1], away) - 26 * Math.sin(Math.PI * away), size = ease(s, 0, .28) * (1 + .1 * Math.sin(t * 9 + i * 2)), near = own[2] * away;
  const o = t - BURST; if (o > 0) { const [a, b] = ring(BURST), p = slow(o, 2.1), side = Math.sin(p * Math.PI) * 46 * (i % 2 ? 1 : -1), dx = OUT[i][0] - a, dy = OUT[i][1] - b, d = Math.hypot(dx, dy) + 1; x = a + dx * p - (dy / d) * side; y = b + dy * p + (dx / d) * side; size = (1.15 - .5 * p) * (1 - ease(o, .75 + .06 * i, 1.7 + .05 * i)); near = -1; }
  return [x, y, size, near];
};

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [DUSK + .9, 330, 400, 340], [FIRST + .5, 300, 430, 330], [4.4, 370, 370, 345], [ROUND + .5, 362, 385, 372], [BURST, 372, 380, 330], [BURST + .9, 367, 430, 386], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 370, 640], [DUSK + .9, 345, 385, 560], [FIRST + .5, 290, 440, 460], [FIRST + 1.4, 300, 340, 500], [4.55, 385, 330, 560], [ROUND + .5, 367, 370, 600], [BURST - .05, 385, 365, 460], [BURST + .75, 367, 370, 656], [8.4, 367, 362, 656], [STILL, 367, 370, 645]], .3));

/* ---------- The wood ---------- */
/** Night in the card's own browns: what is dark there already, is what everything becomes. */
const LIGHT = `uniform vec4 F_[9], sun_; vec3 night(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); return mix(vec3(l),c,.85)*c*vec3(.34,.27,.30)+vec3(.012,.010,.022); }
/* Lit as paint is: in steps with a brushed edge, not as a lamp would. */
float glow(vec2 p, float n){ float s=0.; for(int i=0;i<9;i++){ vec2 d=p-F_[i].xy; float r=F_[i].w; s+=F_[i].z/(1.+dot(d,d)/(r*r)*5.); } s+=n*.16*min(s,1.); return s; }
float sunny(vec2 p, float n){ float d=length((p-vec2(367.,380.))*vec2(1.,.9))+n*70.; return max(sun_.x,1.-smoothstep(sun_.y-120.,sun_.y,d)*1.); }
vec3 lightOn(vec3 c, vec2 p, float n){ float g=glow(p,n), s=sunny(p,n); vec3 b=mix(night(c),c*vec3(1.04,.90,.70),clamp(g*.85,0.,1.)); b+=c*vec3(1.,.62,.22)*max(0.,g-.9)*.28; b=mix(b,c,s); float d=length((p-vec2(367.,380.))*vec2(1.,.9))+n*70.; b=mix(b,min(c*vec3(1.20,1.12,1.0)+vec3(.10,.075,.02),vec3(1.,.97,.80)),sun_.z*.72*exp(-pow((d-sun_.y+60.)/85.,2.))); return b; }`;
const LANDS = landOf(CARD, 30, LIGHT, `
  vec2 q=p; float leaves=smoothstep(330.,120.,p.y); q+=env*leaves*vec2(2.*sin(T*.9+p.y*.03),1.6*sin(T*1.2+p.x*.03)); q+=sun_.z*normalize(p-vec2(367.,380.)+.01)*-5.*exp(-pow((length(p-vec2(367.,380.))-sun_.y+60.)/80.,2.));
  vec3 c=land(q); float n=fb(p*.021)-.5; c=lightOn(c,p,n);
  return c;`, "vec3(.45,.30,.10)");
/** Boughs and trunk again, in front of it. */
const FRONT: typeof REST = [REST[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D L, M; uniform vec2 res; uniform vec3 cam; uniform float on;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); } float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+7.)*.28+ns(p*4.3+3.)*.17; }
${LIGHT}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 u=(p-30.)/vec2(674.,842.); float a=texture(M,u).g; if(a<.004) discard; float n=fb(p*.021)-.5; o=vec4(lightOn(texture(L,u).rgb,p,n),a*on); }`];

/* ---------- It ---------- */
const SHEET: [number, number] = [1095, 1092], C: Cell = { part: [0, 0, 1091, 1088], at: [165, 148.5], s: 2.6 };
const NIN = posesOf([rigOf(C, [
  [[300, 470, 34], [365, 440, 40], [415, 420, 36]], // back
  [[415, 420, 32], [414, 370, 34], [440, 362, 22]], // neck and head
  [[418, 345, 34], [427, 270, 40], [388, 215, 26], [388, 158, 14]], // up
  [[385, 335, 30], [340, 278, 34], [280, 243, 26], [246, 205, 16]],
  [[312, 420, 30], [318, 350, 34], [285, 315, 28]],
  [[285, 425, 30], [255, 355, 40], [200, 330, 26]],
  [[270, 455, 24], [220, 435, 32], [178, 405, 28]],
  [[265, 480, 20], [210, 485, 22], [172, 508, 20]],
  [[250, 510, 24], [205, 525, 34], [260, 540, 24], [352, 552, 14]],
  [[438, 405, 24], [480, 432, 26], [535, 428, 18], [565, 406, 10]],
  [[445, 470, 26], [482, 510, 26], [535, 512, 18], [581, 472, 10]],
  [[400, 480, 30], [402, 535, 26]], [[290, 480, 26], [285, 522, 26]]])], // legs
  [[1, 1], [2, 1], [1, .9, 1], [1, .8, 1], [0, .9], [0, .9], [0, .9], [0, .9], [0, 1], [2, .95], [2, .95], [1, 1.3], [0, 1.3]], SHEET, `
  float n=fb(w*.03)-.5, own=0.; for(int i=0;i<9;i++){ vec2 d=w-A_[i].xy, e=w-B_[i].xy; own+=B_[i].z*(exp(-dot(d,d)/2600.)+exp(-dot(e,e)/1100.)); }
  vec3 base=c.rgb, dark=mix(base*base*vec3(.46,.38,.36),base*vec3(.62,.52,.44),.45); float g=glow(w,n)*.55+own; vec3 b=mix(dark,base,clamp(g,0.,1.)); b+=vec3(.30,.17,.03)*clamp(own-.5,0.,1.); c.rgb=mix(b,base,sunny(w,n)); c.rgb+=vec3(.16,.10,.02)*sun_.z*.8;`, `${LIGHT} uniform vec4 A_[9], B_[9];`);
const PIECES = piecesOf(200, 4, [800, 600], "if(i<50.5){ a=pow(max(0.,1.-r),2.2); } else if(i<51.5){ a=smoothstep(1.,.75,r); }");

/** Flecks of light and leaves that hang in the wood, and are thrown up by the light. */
const DUST = Array.from({ length: 90 }, (_, i) => ({ x: 40 + 650 * rnd(i + 2), y: 60 + 600 * rnd(i + 4), s: 3.5 + 6 * rnd(i + 6), kind: i % 6 === 0 ? 10 + (i % 2) : 4 + (i % 6) }));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const flames = TAILS.map((_, i) => flame(i, t)), F_ = flames.flatMap(([x, y, s, near]) => [x, y, s * .8, 66 + 16 * near]), sun = [t < BURST ? day(t) : ease(t, BURST + 1.3, BURST + 2.1), t < BURST ? 0 : reach(t), bump(t, BURST, BURST + .15, BURST + .5, BURST + 1.7), 0];
  const named = { "F_[0]": F_ };
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...named, sun_: sun });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), add = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE); usual();
  const bits = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); };
  const fires = (front: boolean) => {
    k.clear(); flames.forEach(([x, y, s, near], i) => { if (s > .01 && near > 0 === front) k.bit(x, y, 78 * s, 0, 1, .60, .16, .55 * Math.min(1, s) * gone, 50, 1); }); add(); bits();
    flames.forEach(([x, y, s, near], i) => { if (s < .01 || near > 0 !== front) return; const [a, b] = flame(i, t - .03), dx = x - a, dy = y - b, sp = Math.hypot(dx, dy) / .03, lean = clamp(sp / 420) * .95, up = Math.atan2(dx, -dy), turn = -Math.sin(up) * lean * 1.35 + .16 * Math.sin(t * 8 + i * 1.9);
      for (let j = 7; j > 0; j--) { const [u, v, z] = flame(i, t - j * .045); if (z > .02) piece(k, u, v, 17 * z * (1 - j / 9), turn, 0, 0, .34 * (1 - j / 8) * gone); }
      piece(k, x, y, (27 + 2.5 * Math.sin(t * 13 + i * 3)) * s, turn, i % 2 ? .3 : Math.PI + .3, 0, Math.min(1, s * 1.6) * gone, 1.06); });
    usual(); bits();
  };
  fires(false);

  /* Its tails breathe like fire; each starts when it takes light, and all of them fan out when the flames go */
  const calm = 1 - ease(t, 8.7, STILL), fan = bump(t, BURST - .1, BURST + .3, BURST + .9, BURST + 2.2), brace = bump(t, ROUND + .3, BURST - .15, BURST - .05, BURST + .25), WHICH = [6, 5, 4, 3, 2, 1, 0, 7, 8];
  const how: Sway = (l, j) => {
    if (l === 0) return j === 1 ? .010 * env * Math.sin(t * 1.4) - .02 * brace : .012 * env * Math.sin(t * 1.4 - .5) + .015 * fan;
    if (l === 1) return (j === 1 ? .5 : 1) * (.10 * brace * 1.1 - .13 * fan + .018 * env * Math.sin(t * 1.2)) - .05 * bump(t, FIRST, FIRST + .6, 4.4, 5.1);
    if (l > 10) return 0; const i = WHICH[l - 2], s = t - lit(i), flick = s > 0 ? Math.exp(-s * 1.7) * Math.sin(s * 8) * .16 : 0, way = l === 9 || l === 10 ? 1 : l === 8 ? .6 : -1;
    return j * (.6 + .2 * j) * (.030 * env * Math.sin(t * 1.7 - j * .8 + l * 1.1) + flick * .7 * calm + .035 * way * fan - .03 * way * brace);
  };
  const glows = TAILS.map(([, , ,], i) => ease(t, lit(i) - .12, lit(i) + .25) * (.62 + .10 * Math.sin(t * 5 + i * 1.7)) + .5 * bump(t, lit(i) - .1, lit(i) + .1, lit(i) + .2, lit(i) + .7));
  const ties = { "A_[0]": TAILS.flatMap(([, , a, b]) => [a, b, 0, 0]), "B_[0]": TAILS.flatMap(([x, y], i) => [x, y, glows[i], 0]) };
  NIN.draw(k, programs.nin, 0, 0, 0, { pose: [365, 440, 1 / C.s, 0], face: 1, alpha: gone, T: t, ...named, ...ties, sun_: sun }, how); usual();
  k.quad(programs.front, { L: 0, M: 1, res, cam, on: gone, ...named, sun_: sun });
  fires(true);

  /* The flecks of light: they hang in the dark and shine where a flame goes by; the light throws them all up, and they sink back */
  DUST.forEach((o, i) => { const on = ease(t, DUSK + .1 + .5 * rnd(i), DUSK + 1 + rnd(i)) * (1 - ease(t, 8.3 + rnd(i) * .4, STILL)); if (on <= 0) return;
    const x0 = o.x + 12 * Math.sin(t * .6 + i), y0 = o.y + ((t * (7 + 8 * rnd(i))) % 60) - 30, d0 = Math.hypot(x0 - 367, y0 - 380) + 1, hit = t - BURST - d0 / 1500, p = hit > 0 ? slow(hit, 2.4) : 0, x = x0 + ((x0 - 367) / d0) * 110 * p, y = y0 + ((y0 - 380) / d0) * 80 * p + 55 * Math.max(0, hit) * p * .7;
    let near = 0; flames.forEach(([a, b, s]) => { near = Math.max(near, s * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 9000)); }); const light = Math.max(.22 + .8 * near, t < BURST ? day(t) : ease(hit, 0, .15)); piece(k, x, y, o.s * (o.kind > 9 ? 2 : 1) * (1 + .4 * bump(t, BURST, BURST + .3, BURST + .6, BURST + 1.6)), i + t * (.5 + hit * .01), t * (1 + rnd(i)) + i, o.kind, on * gone * clamp(light * 1.15 - .2, 0, 1), light); });
  usual(); bits(); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the wood, nine notes, and the fire. */
function score(all: Sounds) {
  const { wind, thud, say } = all, ring = ringing(all);
  wind(DUSK - .1, 3.4, { kind: "lowpass", tone: [[0, 700], [.4, 320], [1, 380]], loud: [[.3, .13], [.8, .08]], pan: [-.3, .3] });
  const NOTES = [294, 349, 392, 440, 523, 587, 698, 784, 880]; TAILS.forEach(([x], i) => { const pan = (x - 367) / 420; ring(lit(i), NOTES[i], .06, 1.8, pan); ring(lit(i) + .02, NOTES[i] / 2, .03, 1.4, pan); wind(lit(i) - .06, .7, { kind: "bandpass", tone: [[0, 380], [.4, 820], [1, 560]], loud: [[.2, .17], [.6, .06]], q: .7, pan: [pan, pan] }); });
  wind(ROUND - .1, 1.85, { kind: "bandpass", tone: [[0, 340], [.85, 980], [1, 900]], loud: [[.5, .14], [.93, .36]], q: .6, pan: [-.4, .4] }); thud(BURST - .02, 74, 40, .8, .5); say(38, BURST + .02, .95, .85);
  wind(BURST - .03, 2.5, { kind: "lowpass", tone: [[0, 900], [.12, 3000], [1, 700]], loud: [[.07, .5], [.4, .2], [.8, .07]], pan: [0, .2] }); [587, 880, 1175].forEach((f, i) => ring(BURST + .05 + .07 * i, f, .05, 2.6, (i - 1) * .4));
  for (let i = 0; i < 10; i++) ring(BURST + .7 + .17 * i, NOTES[(i * 4) % 9] * 2, .014, 1, rnd(i) - .5);
}

export const ninetales: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .22 * bump(t, BURST, BURST + .05, BURST + .2, BURST + .8), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [38], net: [52, 52], programs: { home: REST, land: LANDS, nin: NIN.shader, front: FRONT, bits: PIECES }, paint, score };
