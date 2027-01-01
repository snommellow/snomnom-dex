// Hisuian Growlithe (181) and Perrin (220), Twilight Masquerade: the same moment from both sides. Growlithe jumps up at a camera, Perrin holds it, and in its lens Growlithe is painted once more.
// So the way from one card to the other goes through the lens, in one go: what Growlithe's card shows is what the glass shows, and round the glass is Perrin's card. At the end the shutter closes, and what it has caught is the card.
// Both cards have the same movie, each from its own side of the glass. `zoom` is 1 in front of the lens, where Growlithe is, and 0 behind it.
import { bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften, spread } from "./hand";
import { posesOf } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece as laid, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.8, HOME_AT = END - 2.12;
/** The glass on Perrin's card: its middle, how large it is, how much nearer one has to go until it is all there is, and what of Growlithe's card is in the middle of it. */
const LENS = [264, 314.5], GLASS = 46, NEAR = 9, SEEN = [367, 420];
/** The last click. */
const SHUT = 9.3;
/** One side each: when one goes through the glass and back, when Growlithe jumps (and how near it comes), when Perrin takes a picture. */
const SIDES = [
  { zoom: [[0, 1], [2.72, 1], [3.95, 0], [6.1, 0], [7.35, 1], [END, 1]], hops: [[1.38, .42, .14], [1.98, .62, .42], [3.98, .5, .5], [4.52, .52, .8], [5.12, .74, 1.15], [7.3, .44, .16], [7.86, .44, .22], [8.48, .98, .62]], clicks: [5.5], views: [[.95, 367, 400, 650], [2.3, 367, 400, 640], [3.0, 367, 405, 656], [4.0, 367, 318, 640], [5.5, 367, 316, 610], [6.2, 367, 318, 620], [7.3, 367, 400, 656], [8.3, 367, 396, 636], [9.1, 367, 400, 656], [HOME_AT, 367, 400, 656]] },
  { zoom: [[0, 0], [1.72, 0], [2.95, 1], [5.95, 1], [7.2, 0], [END, 0]], hops: [[3.05, .42, .14], [3.58, .44, .22], [4.16, .86, .6], [5.16, .42, .16], [7.24, .5, .5], [7.8, .52, .8], [8.4, .78, 1.2]], clicks: [4.62], views: [[.95, 367, 312, 650], [1.7, 367, 316, 620], [2.9, 367, 400, 656], [4.0, 367, 398, 640], [6.0, 367, 404, 656], [7.2, 367, 316, 650], [8.6, 367, 313, 654], [HOME_AT, 367, 312, 656]] }];

/* ---------- The two places ---------- */
const AROUND = (unit: string) => `uniform sampler2D ${unit === "L" ? "sides" : "sides2"};
vec2 back_(vec2 q){ q.x=q.x<31.?62.-q.x:q.x>703.?1406.-q.x:q.x; q.y=q.y<31.?62.-q.y:q.y>871.?1742.-q.y:q.y; return (clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.); }
/** Beside each of the two cards its painting goes on. */
vec3 place_(vec2 q){ vec3 c=texture(${unit},back_(q)).rgb; if(q.x>42.&&q.x<692.) return c; float r=step(367.,q.x), e=r>.5?q.x-694.:40.-q.x, y=q.y<31.?62.-q.y:q.y>871.?1742.-q.y:q.y; return mix(c,textureLod(${unit === "L" ? "sides" : "sides2"},vec2((clamp(mix(q.x+194.,q.x-694.,r),1.,233.)+234.*r)/468.,(clamp(y,31.,871.)-30.)/842.),0.).rgb,smoothstep(0.,8.,e)*smoothstep(233.,190.,e)); }`;
/** Under the trees, behind the glass. `way`: where the glass is now, how large everything is, and how fast that changes. */
const TREES = (unit: string): Shader => landOf(CARD, 30, `${unit === "L" ? "" : "uniform sampler2D O;"} uniform vec4 way, wind_; ${AROUND(unit)}
vec3 leaves(vec2 q){ /* The further from the middle the leaves are, the nearer they are to us, and the more they move. */
  vec2 d=q-vec2(390.,330.); float far=smoothstep(90.,420.,length(d)); q+=far*(vec2(ns(q*.011+vec2(T*.5,0.)),ns(q*.011+vec2(7.,T*.45)))-.5)*(13.*env+30.*wind_.x)+d*.05*wind_.y*far; return mix(place_(q),vec3(1.,1.,.9),.55*wind_.z); }`, `vec2 a=way.xy; if(abs(way.w)<.004) return leaves(vec2(${LENS.join(",")})+(p-a)/way.z); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=leaves(vec2(${LENS.join(",")})+(p-a)/(way.z*(1.+way.w*((float(i)+.5+j*.9)/9.-.5)))); return c/9.;`, "vec3(.22,.26,.06)");
/** On the rocks, in front of it: all of it lies inside the glass. */
const ROCKS = (unit: string): Shader => [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D ${unit}; uniform vec2 res; uniform vec3 cam; uniform float ajar; uniform vec4 way, ring_, under; uniform float alpha, T, env;
${NOISE}
${AROUND(unit)}
vec3 rock(vec2 q){ vec3 c=place_(q); /* The shadow of who jumps, in the dark of the card. */ vec2 d=(q-vec2(352.,620.))/vec2(230.,250.)/under.x; return c*mix(vec3(1.),vec3(.50,.46,.36),under.y*smoothstep(1.,.25,length(d))); }
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if((ajar<.004&&(p.x<30.||p.x>704.))||p.y<30.||p.y>872.) discard; vec2 d=p-ring_.xy; float l=length(d)/ring_.z; if(l>1.02) discard; float g=way.z/${NEAR.toFixed(1)};
  /* Glass is round: what is near its edge is drawn in, so nothing but the painting is in it. */
  vec2 q0=d/g, f=abs(q0), lim=vec2(332.,385.), from=lim*.72; q0=mix(q0,sign(q0)*mix(f,from+(lim-from)*(1.-exp(-(f-from)/(lim-from))),step(from,f)),smoothstep(0.,.2,ring_.w)); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<7;i++) c+=rock(vec2(${SEEN.join(",")})+q0/(1.+way.w*((float(i)+.5+j*.9)/7.-.5))); c/=7.;
  c*=1.-.62*ring_.w*smoothstep(.72,1.02,l); o=vec4(c,alpha*smoothstep(1.02,1.-.03,l)); if(p.x<30.||p.x>704.) o.a*=ajar; }`];
/** Six blades that close, in the black, violet and green of the camera on the card. */
const BLADES: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform vec2 res; uniform vec3 cam; uniform float ajar; uniform vec4 ring_; uniform float open_, light;
${NOISE}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if((ajar<.004&&(p.x<30.||p.x>704.))||p.y<30.||p.y>872.) discard; vec2 d=(p-ring_.xy)/ring_.z; float l=length(d); if(l>1.005) discard; float t=(1.-open_)*.9+.25;
  /* Which blade this is on, and how far in; the seams between them are bent like the blades. */
  float u=t+l*.55, m1=-9., m2=-9., id=0.; for(int i=0;i<6;i++){ float r=float(i)*1.0471976+u, m=dot(d,vec2(cos(r),sin(r))); if(m>m1){ m2=m1; m1=m; id=float(i); } else if(m>m2) m2=m; }
  float e=m1-open_, aa=1.6*cam.z/res.x/ring_.z, seam=m1-m2; float w=.5+.5*ns(d*9.+id*9.); vec3 c=mix(vec3(.065,.05,.09),vec3(.19,.17,.24),clamp(.35*w+.9*smoothstep(.0,.55,seam)*(.35+.1*mod(id,2.)),0.,1.)); c=mix(vec3(.02,.016,.03),c,smoothstep(0.,.05,seam)); c=mix(c,vec3(.36,.55,.56),.85*(1.-smoothstep(.010,.010+aa*2.,seam))*step(.0,e)); c=mix(vec3(.42,.62,.62),c,smoothstep(.008,.008+aa*2.,e)); float a=smoothstep(-aa,aa,e);
  float soft_=smoothstep(1.005,.985,l); o=vec4(mix(c,vec3(1.,1.,.94),light),max(a,light)*soft_); if(p.x<30.||p.x>704.) o.a*=ajar; }`];

/* ---------- Who ---------- */
const SHEET: [number, number] = [2400, 1760];
const rig = (cell: Cell, ways: [number, number, number][][], hang: [number, number, number?][], look: string) => posesOf([rigOf(cell, ways)], hang, SHEET, look, "uniform vec4 ring_;");
const GROWL = rig({ part: [0, 0, 1142, 1754], at: [115, 43.08], s: 2.08 }, [
  [[367, 700, 130], [352, 585, 140], [350, 500, 130]], [[351, 462, 120], [346, 350, 160], [346, 262, 130]], [[360, 222, 34], [310, 165, 74], [195, 92, 66]], [[196, 388, 16], [162, 376, 36], [136, 366, 34]], [[440, 300, 16], [478, 268, 36], [504, 246, 34]],
  [[328, 735, 48], [316, 808, 62], [309, 866, 56]], [[552, 712, 44], [598, 758, 54], [630, 800, 50]]],
  [[1, 1], [2, 1.15], [2, 1.05, 1], [2, 1.1, 1], [2, 1.1, 1], [1, 1.1], [1, 1.1]], "if(length(w-ring_.xy)>ring_.z*.985||w.y<30.) c.a=0.; c.rgb*=1.-.62*ring_.w*smoothstep(.72,1.02,length(w-ring_.xy)/ring_.z);");
const PERRIN = rig({ part: [1150, 0, 1129, 1445], at: [97.69, 191.15], s: 2.08 }, [
  [[320, 860, 190], [325, 665, 110], [346, 552, 100]], [[432, 456, 34], [480, 352, 122], [506, 246, 110]], [[345, 470, 70], [285, 360, 100], [262, 290, 84]], [[226, 668, 34], [230, 560, 44], [226, 455, 44]], [[538, 510, 34], [522, 610, 46], [478, 706, 42]]],
  [[1, 1], [2, 1.15], [2, 1.15], [1, 1.02], [2, 1.02]], "if(w.y<30.) c.a=0.;");
const FEET = [352, 585], HIPS = [325, 665], PIECES = piecesOf(200, 4, [800, 200]);

function movieOf(side: 0 | 1): Movie {
  const { zoom, hops, clicks, views } = SIDES[side], z = path(soften(zoom, .16)), view = soften(views, .3), tall = soften([[.95, 367, 451, 386], [1.35, 367, 451, 386], ...zoom.slice(1, -1).map(([t, near]) => [t, near ? 367 : 350, near ? 451 : 420, 384]), [HOME_AT, 367, 451, 386]], .3);
  const shots = (wide: number) => (wide < 1 ? tall : view);
  /** How much larger than on Perrin's card everything is, and where the glass is then. */
  const wayAt = (t: number) => { const n = z(t)[0], s = Math.pow(NEAR, n), live = frame(t, END, () => [367, 400, 656]).env * (1 - n) * (side ? ease(t, 1.02, 2) : 1), k = (s - 1) / (NEAR - 1); return { n, s, x: mix(LENS[0], SEEN[0], Math.sqrt(k)) + 3 * live * Math.sin(t * 1.4) * (side ? 1 - ease(t, HOME_AT - .5, HOME_AT) : 1), y: mix(LENS[1], SEEN[1], Math.sqrt(k)) + (2.5 * Math.sin(t * 1.9) * live + clicks.reduce((v, c) => v + 7 * bump(t, c - .05, c + .03, c + .05, c + .3), 0) * (1 - n)) * (side ? 1 - ease(t, HOME_AT - .5, HOME_AT) : 1) }; };
  /** How near Growlithe is: it jumps towards us, for we look down on it. */
  const near = (t: number) => hops.reduce((s, [at, long, much]) => { const p = (t - at) / long; return p > 0 && p < 1 ? s + much * Math.pow(4 * p * (1 - p), .8) : s - .035 * (bump(t, at - .16, at - .03, at, at + .06) + bump(t, at + long - .02, at + long + .06, at + long + .08, at + long + .2)); }, 1);

  function paint(k: Kit, t: number) {
    for (const { p, at } of Object.values(k.programs)) if (at.sides2) { k.gl.useProgram(p); k.gl.uniform1i(at.sides2, 12); }
    const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), way = wayAt(t), rush = Math.log(wayAt(t + .014).s / wayAt(t - .014).s) * .7, r = GLASS * way.s * (1 + .9 * ease(way.n, .8, 1)), glass = 1 - ease(way.n, .62, 1);
    const gust = bump(t, 1.0, 1.5, 1.8, 2.8) * .5 * side + clicks.reduce((v, c) => v + bump(t, c, c + .2, c + .3, c + 1.5), 0) * (1 - way.n), units = { L: 0, O: 6 }, flash = clicks.reduce((v, c) => v + bump(t, c + .03, c + .07, c + .1, c + .5), 0) * (1 - way.n);
    gl.disable(gl.BLEND);
    k.quad(programs.trees, { ...units, M: 1, C: 2, res, cam, T: t, env, vel: [0, 0], open: 0, ink, whole, sheen, way: [way.x, way.y, way.s, rush], wind_: [gust, gust, flash, 0] }); void vel;
    gl.enable(gl.BLEND); if (whole >= 1) return;
    const plain = { face: 1, alpha: 1 - whole, T: t, ring_: [way.x, way.y, r, glass] };
    /* ---------- Perrin ---------- */
    if (way.n < .995) {
      const tilt = env * (.03 * Math.sin(t * 1.5) + .085 * clicks.reduce((v, c) => v + bump(t, c - .9, c - .4, c - .1, c + .5), 0)) * (side ? 1 - ease(t, HOME_AT - .6, HOME_AT - .05) : 1) + (side ? .04 * bump(t, 1.02, 1.3, 1.45, 1.9) - .085 * bump(t, 7.9, 8.6, SHUT - .2, SHUT) : 0);
      PERRIN.draw(k, programs.perrin, 0, 0, 0, { ...plain, pose: [way.x + (HIPS[0] - LENS[0]) * way.s, way.y + (HIPS[1] - LENS[1]) * way.s, way.s / 2.08, 0] }, (l, j) => (l === 1 ? tilt * (j === 1 ? 1 : .6) : l === 3 ? .35 * tilt * (j === 1 ? 1 : -1) : l === 4 ? -.7 * tilt * (j === 1 ? 1 : .6) : 0));
    }
    /* ---------- What the glass shows ---------- */
    const there = side ? ease(t, 1.3, 1.9) * (1 - ease(t, SHUT + .02, SHUT + .04)) : 1, size = near(t), up = clamp((size - 1) * 2.2);
    if (there > 0) {
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.quad(programs.rocks, { ...units, res, cam, T: t, env, alpha: there * (1 - whole), way: [way.x, way.y, way.s, rush], ring_: [way.x, way.y, r, glass], under: [1 + .35 * up, .75 * up, 0, 0] });
      const g = way.s / NEAR, calm = side ? 1 : 1 - ease(t, HOME_AT - .5, HOME_AT - .05), joy = side ? ease(way.n, .05, .3) : ease(t, .95, 1.3) * calm, wag = Math.sin(t * 15), flap = hops.reduce((v, [at, long]) => v + bump(t, at, at + long * .3, at + long * .5, at + long) - .8 * bump(t, at + long * .7, at + long, at + long + .05, at + long + .28), 0), down = -18 * (size - 1);
      GROWL.draw(k, programs.growl, 0, 0, 0, { ...plain, alpha: there * (1 - whole), pose: [way.x + (FEET[0] - SEEN[0]) * g, way.y + (FEET[1] + 120 * (size - 1) + down - SEEN[1]) * g, g * size / 2.08, .03 * joy * Math.sin(t * 7.5)] },
        (l, j) => (l === 0 ? (j === 2 ? -.03 * wag * joy : 0) : l === 1 ? (j === 1 ? .045 : .02) * joy * Math.sin(t * 7.5 + 1) : l === 2 ? [0, .17, .2][j] * wag * joy + .2 * flap * (j === 1 ? 1 : .6) : l === 3 ? (.3 * flap + .05 * joy * Math.sin(t * 15 + 1)) * (j === 1 ? 1 : .6) : l === 4 ? -(.3 * flap + .05 * joy * Math.sin(t * 15)) * (j === 1 ? 1 : .6) : l === 5 ? .16 * Math.max(0, flap) * (j === 1 ? 1 : .5) : -.16 * Math.max(0, flap) * (j === 1 ? 1 : .5)));
    }
    /* ---------- Leaves ---------- */
    k.clear();
    for (let i = 0; i < 46; i++) { const v = 46 + 60 * rnd(i + 3), span = 1060, blown = clicks.reduce((s, c) => s + (t > c ? 210 * slow(t - c, 1.6) * rnd(i + 12) : 0), 0), y = ((rnd(i + 1) * span + v * t * 1.3) % span) - 90, x = 30 + 674 * rnd(i) + 30 * Math.sin(t * 1.3 + i) + blown, on = env * (rnd(i + 8) < .7 + .3 * clamp(gust) ? 1 : 0) * (1 - ease(way.n, .04, .3)); if (on > .02) { const face = ease(Math.hypot(x - 485, y - 340), 125, 170) * ease(Math.hypot(x - way.x, y - way.y), 66, 84); laid(k, x, y, (13 + 13 * rnd(i + 4)) * Math.sqrt(on) * face, t * (1 + rnd(i)) + i, t * (2 + 2 * rnd(i + 6)) + i, i % 4, 1); } }
    gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits);
    /* ---------- The shutter: in the glass, and at last over everything ---------- */
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); for (const c of clicks) { const closed = bump(t, c - .07, c - .005, c + .04, c + .17), light = .9 * bump(t, c + .03, c + .07, c + .09, c + .3); if (closed > 0 || light > 0) k.quad(programs.blades, { res, cam, ring_: [way.x, way.y, way.n > .9 ? 760 : r, 0], open_: mix(1.02, -.02, closed), light: way.n > .9 ? 0 : light * .8 }); }
    layHome(k, t < 4 ? t : t > SHUT + .02 ? END - 1 : t, END, ink, CARD.w);
    if (t > SHUT - .2 && t < SHUT + .6) { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); const closed = bump(t, SHUT - .17, SHUT, SHUT + .07, SHUT + .42); k.quad(programs.blades, { res, cam, ring_: [367, 420, 760, 0], open_: mix(1.02, -.02, closed), light: 0 }); }
  }

  /** What is heard, and when. */
  function score({ wind, thud, say, make }: Sounds) {
    /** A camera: the blades close, the mirror falls back. */
    const click = (when: number, how: number) => [0, .085].forEach((d, n) => make(when + d, (rate) => { const len = Math.round(rate * .05), o = new Float32Array(len); for (let i = 0; i < len; i++) { const s = i / rate; o[i] = ((rnd(i * 1.3 + n) - .5) * Math.exp(-s * 190) + .35 * Math.sin(s * 6.283 * (n ? 780 : 1250)) * Math.exp(-s * 130)) * Math.min(1, s * 3000); } return o; }, how * (n ? .7 : 1)));
    const pass = (when: number, way: number) => wind(when, 1.3, { kind: "bandpass", tone: way > 0 ? [[0, 320], [.6, 1100], [1, 500]] : [[0, 900], [.5, 1000], [1, 280]], loud: [[.45, .42], [.8, .12]], q: .7, pan: [0, 0] });
    wind(.9, END - 2.4, { kind: "highpass", tone: [[0, 2600], [.5, 3300], [1, 2500]], loud: [[.15, .07], [.5, .1], [.9, .05]] });
    zoom.forEach(([t, n], i) => { if (i && zoom[i - 1][1] !== n) pass(zoom[i - 1][0], n ? 1 : -1); });
    hops.forEach(([at, long, much]) => { const inside = z(at)[0] > .5 ? 1 : .25; wind(at, .24, { kind: "lowpass", tone: [[0, 300], [1, 700]], loud: [[.3, .3 * inside]] }); thud(at + long, 120, 62, .13, (.16 + .3 * much) * inside); });
    if (side) { say(58, 3.0, .7, 1); say(58, 4.1, 1, 1); } else { say(58, 1.1, .9, 1); say(58, 8.42, 1, 1); }
    clicks.forEach((c) => click(c - .02, .6)); click(SHUT - .05, .9);
  }
  const mine = side ? { trees: TREES("L"), rocks: ROCKS("O") } : { trees: TREES("O"), rocks: ROCKS("L") };
  return spread({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9, sides2: 12 }, voices: [58], net: [56, 64], programs: { home: REST, ...mine, perrin: PERRIN.shader, growl: GROWL.shader, blades: BLADES, bits: PIECES }, paint, score }, 1.5);
}
export const growlithe = movieOf(0), perrin = movieOf(1);
