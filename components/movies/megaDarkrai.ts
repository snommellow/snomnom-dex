// Mega Darkrai ex, Pitch Black 116. A nightmare. The light goes out of the painting, from its edges inwards, out of Darkrai too, until only its eye is left, coming nearer in the black. Out of the eye a thin light runs along its edges, and draws it: its spikes, its arms. The green eyes that are painted in the ink open in the dark. Then it draws itself in, throws its arms wide, and the light runs out of it through all the painted veins and makes them glow.
// The ink, its veins, the eyes and Darkrai are the card's own paint, and stay where they are painted; only the light on them changes.
import { bump, ease, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2, FALL = 1.05, BLACK = 2.5, DRAW = 3.15, OPEN = 4.35, ROAR = 6.05, STILL = END - 1.9, MID = [369, 322];
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 378], [BLACK, 367, 380, 330], [DRAW + .3, 367, 350, 290], [OPEN + .5, 367, 420, 372], [ROAR - .2, 367, 390, 344], [ROAR + .5, 367, 440, 388], [STILL, 367, 451, 386]], .45)
  : soften([[.95, 367, 330, 640], [BLACK, 367, 322, 580], [DRAW + .3, 367, 318, 500], [OPEN + .5, 367, 342, 650], [ROAR - .2, 367, 326, 610], [ROAR + .5, 367, 336, 666], [STILL, 367, 345, 658]], .45));

/** The four green eyes of the painting: where each is painted and how far it reaches. */
const PAINTED = [[245, 436, 27], [425, 487, 26], [94, 121, 25], [551, 397, 22]];
const LANDS = landOf(CARD, 30, `uniform vec4 light, E[4], S[4]; uniform vec2 run_;`, `
  vec2 v=p-vec2(${MID[0]}.,${MID[1]}.); float r=length(v*vec2(.82,1.)), far=smoothstep(90.,260.,length(v)); vec2 q=p+env*far*4.*(vec2(ns(p*.012+vec2(T*.35,0.)),ns(p*.012+vec2(7.,-T*.33)))-.5); vec3 c=land(q); float lum=dot(c,vec3(.33));
  /* The edge of the light is as torn as the ink: it runs along the veins first. */
  float torn=r+70.*(fb(p*.014)-.5)-120.*smoothstep(.12,.6,lum), in_=smoothstep(light.x,light.x-110.,torn); vec3 day=c; c*=light.y+(1.-light.y)*in_;
  /* What the light has just reached glows, the veins most. */
  float ring=(torn-run_.x)/85., hot=exp(-ring*ring)*run_.y, after=in_*light.z; c+=day*smoothstep(.08,.5,lum)*(hot*2.1+after)*vec3(1.05,.62,1.15)+day*hot*.7;
  for(int i=0;i<4;i++){ if(E[i].w<=0.) continue; vec2 d=(p-E[i].xy)/E[i].z; d.y/=max(E[i].w,.05); float w=smoothstep(1.,.55,length(d)); c=max(c,day*w*S[i].x*(1.35+.3*sin(T*1.7+float(i)*2.))); vec2 h=(p-E[i].xy)/(E[i].z*2.4); c+=vec3(.2,.34,.03)*exp(-dot(h,h))*S[i].x*.24*E[i].w; }
  return c;`, "vec3(.07,.05,.1)");

const C: Cell = { part: [0, 0, 1752, 1230], at: [30, 68.46], s: 2.5994 };
const BODY = posesOf([rigOf(C, [
  [[369, 400, 70], [369, 322, 105], [369, 262, 70]],
  [[366, 292, 30], [364, 222, 22], [365, 184, 18], [357, 145, 16], [361, 107, 14], [356, 84, 12]], // the white flame of its hair
  [[262, 318, 40], [205, 322, 36], [159, 334, 32], [115, 311, 28], [72, 330, 26], [28, 320, 26]], // the arms
  [[478, 318, 40], [540, 318, 36], [588, 330, 32], [632, 311, 28], [675, 327, 26], [706, 318, 26]],
  [[268, 276, 30], [245, 257, 22], [210, 222, 18], [186, 201, 14]], // the four points of its collar
  [[312, 262, 28], [299, 211, 22], [270, 191, 18], [257, 157, 15], [245, 133, 12]],
  [[430, 262, 28], [434, 207, 22], [461, 184, 18], [474, 161, 15], [485, 138, 12]],
  [[462, 274, 30], [484, 249, 22], [503, 241, 20], [516, 218, 16], [535, 195, 12]],
  [[365, 400, 28], [363, 445, 20], [370, 476, 16], [368, 526, 12]]])], [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1]], [1752, 1230],
  "vec3 was_=c.rgb; float lum=dot(c.rgb,vec3(.33)); float hair=smoothstep(.3,.75,lum)*smoothstep(52.,30.,abs(b_.x-365.))*smoothstep(372.,322.,b_.y); float bolt=smoothstep(.06,.14,c.r-c.g)*smoothstep(.3,.5,lum)*smoothstep(48.,60.,abs(b_.x-365.)); float eye=smoothstep(.1,.4,c.r-c.g)*(1.-smoothstep(16.,40.,length(b_-vec2(358.,314.)))); c.rgb*=1.+mood.x*(1.-hair)*1.1; c.rgb+=c.rgb*hair*mood.z*.16; c.rgb+=vec3(1.,.5,.66)*bolt*mood.w; c.rgb+=vec3(1.,.2,.62)*eye*mood.y+vec3(.9,.1,.5)*mood.y*.24*exp(-dot(b_-vec2(357.,312.),b_-vec2(357.,312.))/420.); float reach_=length((b_-vec2(358.,314.))*vec2(.62,1.)), on_=smoothstep(draw_.x,draw_.x-70.,reach_), edge_=smoothstep(.42,.72,lum)*(1.-.55*hair)+bolt; vec3 thin_=was_*edge_*on_*draw_.y*vec3(1.15,.86,1.3)+was_*exp(-pow((reach_-draw_.x+35.)/45.,2.))*draw_.y*1.2; vec3 pupil_=was_*smoothstep(26.,12.,length((b_-vec2(357.,312.))*vec2(1.,1.15)))*smoothstep(.06,.25,was_.r-was_.g)*2.1+vec3(.62,.06,.36)*exp(-dot(b_-vec2(357.,312.),b_-vec2(357.,312.))/190.); c.rgb=mix(thin_+pupil_*draw_.w,c.rgb,draw_.z);", "uniform vec4 draw_;\n#define b_ (u*vec2(1752.,1230.)/2.5994+vec2(30.,68.46))");
const SPARKS = piecesOf(150, 1, [150, 150], "a=smoothstep(1.,0.,r); a*=a;");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, age = t - ROAR;
  const night = ease(t, FALL, BLACK - .1) * (1 - ease(t, ROAR, ROAR + 1)), come = bump(t, BLACK - .4, DRAW + .2, DRAW + .5, OPEN + .6), hold = bump(t, ROAR - .9, ROAR - .25, ROAR - .14, ROAR + .18), burst = bump(t, ROAR - .05, ROAR + .3, ROAR + .8, ROAR + 2.6), drawn = ease(t, DRAW, OPEN + .5);
  /* It blinks once, slowly, before the light comes. */
  const blink = 1 - .92 * bump(t, BLACK + .22, BLACK + .36, BLACK + .38, BLACK + .54);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, light: [t < ROAR ? 900 - 1000 * ease(t, FALL, BLACK) ** .8 : -60 + 960 * ease(t, ROAR, ROAR + 1.5), .012 + .988 * (t < FALL ? 1 : ease(t, ROAR + .9, ROAR + 2)), .55 * bump(t, ROAR + .1, ROAR + .7, ROAR + 1.1, ROAR + 2.9), 0], run_: [Math.max(0, age) * 640 - 20, age > 0 ? bump(age, 0, .12, .7, 1.4) : 0],
    "E[0]": PAINTED.flatMap(([x, y, r], i) => { const at = OPEN + [.35, 0, .55, .2][i]; return [x, y, r * 1.12, ease(t, at, at + .5) * (1 - ease(t, ROAR + .5, ROAR + 1.4))]; }), "S[0]": PAINTED.flatMap(() => [1 - ease(t, ROAR + .4, ROAR + 1.3), 0, 0, 0]) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), bits = (draw: () => void) => { k.clear(); gl.useProgram(programs.bits.p); draw(); k.bits(programs.bits); k.clear(); usual(); };

  /* ---------- Darkrai: hangs in the air like smoke; every arm is one slow wave that runs outwards. It draws them in and spreads them wide. ---------- */
  const how: Sway = (l, j) => {
    if (l === 0) return env * .01 * Math.sin(t * 1.1 + j);
    if (l === 1) return env * (.045 + .05 * burst) * Math.sin(t * 2.4 - j * 1) * Math.min(1, j * .5);
    if (l < 4) { const side = l === 2 ? 1 : -1; return side * (env * .04 * Math.sin(t * 1.25 - j * .75) - .085 * come * (j < 4 ? 1 : .4) - .1 * hold * (j < 4 ? 1 : .4) + .03 * burst * (j < 4 ? 1 : .3)); }
    if (l === 8) return env * .06 * Math.sin(t * 1.7 - j * .9);
    const side = l < 6 ? -1 : 1; return side * (env * .03 * Math.sin(t * 1.4 - j * .8 + (l % 2)) + .05 * come + .09 * hold - .035 * burst);
  };
  const s = 1 + .16 * come - .05 * hold + .06 * burst, full = 1 - ease(t, FALL + .35, BLACK - .15) + ease(t, ROAR - .05, ROAR + .45);
  BODY.draw(k, programs.body, 0, 0, 0, { pose: [MID[0], MID[1] + 12 * come + 9 * hold - 3 * burst + 4 * env * Math.sin(t * 1.1), s / C.s, env * .012 * Math.sin(t * .9)], face: 1, alpha: gone, T: t, mood: [.45 * burst, .55 * burst + .3 * night, .3 * burst, .55 * burst], draw_: [30 + 330 * drawn, night * drawn ** .4 * (.95 + .12 * Math.sin(t * 2.2) + .5 * hold) * (t > DRAW ? 1 : 0), full, night * blink * (1 + .3 * hold)] }, how);

  /* ---------- Sparks of its white flame ---------- */
  bits(() => { for (let i = 0; i < 80; i++) { const start = ROAR - .02 + .7 * rnd(i + 200), life = 1.1 + 1.1 * rnd(i + 201), p = (t - start) / life; if (p <= 0 || p >= 1) continue; const a = -1.57 + (rnd(i + 202) - .5) * 2.8, d = (60 + 290 * rnd(i + 203)) * (1 - (1 - p) ** 2); k.bit(362 + Math.cos(a) * d + 8 * Math.sin(t * 3 + i), 190 + Math.sin(a) * d, 2.4 + 3 * rnd(i + 204), 0, .97, .82, 1, .9 * bump(p, 0, .12, .5, 1) * gone, 50, 0); } });
  layHome(k, t, END, ink, CARD.w);
}

function score({ wind, thud, say }: Sounds) {
  wind(FALL - .05, BLACK - FALL + .5, { deep: true, kind: "lowpass", tone: [[0, 520], [1, 140]], loud: [[.35, .5], [.9, .25]], pan: [-.4, .3] });
  thud(BLACK, 56, 34, .5, .36); wind(BLACK, ROAR - BLACK, { deep: true, kind: "lowpass", tone: [[0, 130], [1, 250]], loud: [[.3, .3], [.92, .46]] }); say(491, BLACK + .5, .4, .74);
  wind(DRAW, OPEN - DRAW + .7, { kind: "bandpass", tone: [[0, 620], [1, 900]], loud: [[.5, .13], [.85, .06]], q: .8, pan: [0, .4] });
  thud(ROAR, 74, 28, .8, .8); say(491, ROAR - .05, 1, .72); wind(ROAR - .04, 2.8, { deep: true, kind: "lowpass", tone: [[0, 380], [.15, 1500], [.7, 600], [1, 200]], loud: [[.08, .95], [.5, .42]], pan: [.3, -.3] }); wind(ROAR + .05, 1.6, { kind: "bandpass", tone: [[0, 620], [.4, 900], [1, 520]], loud: [[.2, .28], [.7, .1]], q: .6, pan: [-.6, .6] });
}
export const megaDarkrai: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { bare: 0, mask: 1, card: 2, him: 5, home: 9 }, voices: [491], net: [96, 72], programs: { home: REST, land: LANDS, body: BODY.shader, bits: SPARKS }, paint, score };
