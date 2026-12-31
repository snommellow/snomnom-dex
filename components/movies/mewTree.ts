// Mew ex, 30th Celebration 152. It wakes before the great tree and is gone, softly, in a breath of blossoms; the light goes with it. Then it is there again, low between the roots, and rises: slowly, all the way up the trunk to its own place, with blossoms and small lights rising round it, and as it comes by, every blossom on the tree begins to shine. When it is home the light goes out over the picture, and it rains blossoms.
// The tree, Mew, the blossoms and the leaves are the card's own paint, and it is always the painted Mew, the right way up, in front of its tree.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 10.8, WAKE = 1.0, GONE = 1.95, ROOTS = 2.55, RISE = 3.0, HOMEAT = 7.0, STILL = END - 1.9, LOW = 668;
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 420, 372], [2.4, 356, 500, 362], [3.4, 336, 520, 350], [5.2, 346, 470, 350], [HOMEAT, 374, 425, 356], [STILL, 367, 451, 386]], .45)
  : soften([[.95, 380, 330, 610], [1.7, 376, 380, 630], [2.7, 364, 600, 610], [3.3, 362, 606, 590], [4.6, 368, 480, 575], [5.8, 378, 366, 580], [HOMEAT, 386, 325, 600], [STILL, 367, 345, 658]], .45));

const C: Cell = { part: [0, 0, 684, 993], at: [255.4, 128.8], s: 2.6 };
const MEW = posesOf([rigOf(C, [
  [[400, 410, 50], [405, 370, 50], [402, 330, 50]], // body
  [[405, 330, 50], [395, 290, 70], [380, 280, 66]], // head
  [[385, 385, 24], [360, 400, 26], [352, 360, 26]], // the near foot
  [[360, 390, 22], [325, 375, 24], [315, 320, 26]], // the other
  [[402, 432, 20], [375, 475, 20], [320, 502, 22], [272, 470, 22], [275, 420, 22], [310, 392, 20]], // tail, the loop below
  [[320, 372, 16], [334, 320, 16], [328, 262, 18], [348, 200, 22], [400, 166, 26], [480, 146, 32]]])], // tail, the end above
[[1, 1], [2, 1.2], [1, 1.2], [1, 1.1], [0, 1.1], [1, .9, 3]], [688, 997], "c.rgb+=(1.-c.rgb)*mood.x*vec3(1.,.94,.8);");

/* ---------- The way: home, gone, and then up from the roots ---------- */
const up = path(soften([[ROOTS - .4, LOW], [RISE, LOW - 6], [HOMEAT, 366], [HOMEAT + .9, 370], [END, 370]], .7));
/** x, y, size and how much of it is there. */
function where(t: number) {
  if (t < GONE + .3) return [402, 370 - 16 * ease(t, WAKE, GONE + .1), 1, 1 - ease(t, GONE - .25, GONE + .15)];
  const y = up(t)[0], f = clamp((LOW - y) / (LOW - 370)); return [mix(346, 402, ease(f, 0, 1)) - 14 * Math.sin(Math.PI * f), y, 1 + .16 * Math.sin(Math.PI * f), ease(t, ROOTS - .1, ROOTS + .35)];
}

const LANDS = landOf(CARD, 30, "uniform vec4 light_; uniform vec4 dusk;", `
  /* dusk: how dark, how high Mew has come, how far the burst has run, and how strong it is. */
  vec2 far=p-vec2(402.,345.); float d1=length(far), rim=(d1-dusk.z*(1.+.12*(ns(p*.02)-.5)))/110., push=exp(-rim*rim)*dusk.w;
  float side=smoothstep(110.,190.,abs(p.x-372.)), by=exp(-dot(p-light_.xy,p-light_.xy)/30000.)*light_.w; vec2 q=p-far/max(d1,1.)*push*(2.+7.*side)+env*side*(2.2+10.*by)*(vec2(fb(vec2(p.x*.014+T*.55,p.y*.014)),fb(vec2(p.x*.014+6.,p.y*.014-T*.5)))-.5)*2.;
  vec3 c=land(q);
  /* In the dark the blossoms keep their light, from the roots up as Mew comes by them. */
  float kept=mask(q).b, grown=smoothstep(dusk.y-40.,dusk.y+50.,p.y), lit=kept*(.3+.7*grown);
  float glow=exp(-dot(p-light_.xy,p-light_.xy)/34000.)*light_.z, dark=dusk.x*smoothstep(-.6,.5,rim);
  vec3 low=c*vec3(.36,.25,.30)+vec3(.02,.008,.03); low=mix(low,c,clamp(lit*.92+glow*.8,0.,1.));
  c=mix(c,low,dark); c+=c*glow*.2*vec3(1.,.86,.6); c+=c*(1.-c)*push*.8*vec3(1.,.88,.5);
  float ray=env*(1.-dark)*smoothstep(600.,60.,p.y)*smoothstep(170.,60.,abs(p.x-372.))*smoothstep(.45,.8,fb(vec2(p.x*.02+T*.16,3.+T*.1))); c+=vec3(.16,.14,.07)*ray; return c;`, "vec3(.3,.18,.08)");
const PIECES = piecesOf(150, 9, [1350, 150], "a=max(smoothstep(.55,.4,r),.42*smoothstep(1.,.3,r));");
function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, [x, y, size, there] = where(t), rising = bump(t, ROOTS + .1, RISE + .7, HOMEAT - .7, HOMEAT + .2), night = ease(t, GONE - .3, 3.0) * (t > HOMEAT + 2 ? 0 : 1), run = Math.max(0, t - HOMEAT) * 470, near = ease(t, ROOTS - .2, ROOTS + .5) * (1 - ease(t, HOMEAT + .2, HOMEAT + 1.3));
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, light_: [x, y - 10, near, .35 * rising], dusk: [night, t < ROOTS ? 900 : y - 10, t < HOMEAT ? -400 : run, bump(t, HOMEAT, HOMEAT + .3, HOMEAT + .6, HOMEAT + 1.7)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const start = () => { k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); }, done = () => { k.bits(programs.bits); k.clear(); usual(); };

  const mewAt = () => { if (there < .01) return;
    const joy = bump(t, HOMEAT - .1, HOMEAT + .5, HOMEAT + .7, HOMEAT + 1.9), wave = t * 2.5;
    // It floats: the arms and feet hang a little, the long tail trails below and follows.
    const how: Sway = (l, j) => env * Math.sin(t * 1.4 - j * .7 + l) * [0, .012, .02, .02, .018, .035][l] + rising * [0, -.05, .13, -.10, .03, 0][l] * (j > 1 ? .6 : 1) + joy * [.01, .05, -.14, .11, 0, .035][l] + rising * (l === 4 ? .045 * Math.sin(wave - j * .8) : l === 5 ? .06 * Math.sin(wave - j * .8) : 0);
    MEW.draw(k, programs.mew, 0, 0, 0, { pose: [x + 3, y, size / C.s * mix(.9, 1, there), .05 * rising * Math.cos(Math.PI * clamp((LOW - y) / 298))], face: 1, alpha: gone * there, T: t, M: 1, mood: [.75 * (1 - there) + .04 * rising, 0, 0, 0] }, how); };
  /** What rises with it: blossoms, a leaf now and then, and the small lights that hang in the painting. They turn slowly round it as they go up, and stay behind. */
  const along = (front: boolean) => { if (t < ROOTS || t > HOMEAT + 2.6) return; for (let i = 0; i < 150; i++) {
    const born = ROOTS + (HOMEAT - ROOTS - .3) * (i / 150), age = t - born, life = 1.7 + 1.3 * rnd(i + 20); if (age < 0 || age > life) continue; const [bx, by] = where(born), p = age / life, a = rnd(i + 21) * 6.2832 + age * (.8 + .5 * rnd(i + 23)); if (Math.sin(a) > 0 !== front) continue;
    const light = i % 5 > 2, wide = (62 + 96 * rnd(i + 22)) * (.8 + .35 * p), lift = 104 * age * (.55 + .6 * rnd(i + 24)), depth = (Math.sin(a) + 1) / 2;
    piece(k, bx + Math.cos(a) * wide, by + 62 - 70 * rnd(i + 25) + Math.sin(a) * wide * .26 - lift, light ? 2.6 + 2.8 * rnd(i) : (i % 10 === 1 ? 17 : 10 + 6 * rnd(i + 26)) * mix(.75, 1.1, depth) * ease(age, 0, .4), i + age * .9 * (rnd(i + 27) - .5), light ? 0 : .7 * Math.sin(age * 1.6 + i), light ? 50 : i % 10 === 1 ? 3 + (i / 10 | 0) % 3 : i % 10 === 6 ? 6 + i % 3 : i % 3, bump(p, 0, .14, .6, 1) * gone * env); } };

  /** Where it goes and where it comes, blossoms and small lights: in to it, or off it. */
  const puff = (at: number, [px, py, s]: number[], comes: boolean, seed: number) => { const age = t - at; if (age < -.45 || age > 1.5) return;
    for (let i = 0; i < 44; i++) { const a = i * 2.39996 + seed, own = rnd(i + seed), light = i % 3 === 0, reach = (44 + 70 * own) * s, out = comes ? mix(1.25, .75, ease(age, -.45, .5)) + .35 * ease(age, .3, 1.5) : .5 + .8 * ease(age, -.45, 1.4), seen = comes ? ease(age, -.45, -.05) * (1 - ease(age, .4, .9 + .6 * own)) : ease(age, -.35, .02) * (1 - ease(age, .3, .8 + .6 * own)); if (seen < .01) continue; const b = a + out * .9;
      piece(k, px + Math.cos(b) * reach * out, py - 12 * s + Math.sin(b) * reach * out * 1.15 - 26 * Math.max(0, age), light ? 3 + 3 * own : (i % 8 === 1 ? 15 : 9 + 5 * rnd(i + seed + 1)) * Math.sqrt(s), b * 1.2, light ? 0 : .7 * Math.sin(age * 2 + i), light ? 50 : i % 8 === 1 ? 3 + i % 3 : i % 8 === 5 ? 6 + i % 3 : i % 3, seen * gone); } };
  /** Home: from the crown of the tree the blossoms come down, slowly, all over the picture. */
  const rain = (front: boolean) => { if (t < HOMEAT - .2) return; for (let i = 0; i < 120; i++) { const age = t - HOMEAT + .2 - 1.1 * rnd(i + 206), life = 2 + 1.1 * rnd(i + 200); if (age < 0 || age > life) continue; const near = .6 + .7 * rnd(i + 201) ** 2; if (near > .95 !== front) continue; const p = age / life, leaf = i % 6 === 0;
    piece(k, 50 + 640 * rnd(i + 202) + 22 * Math.sin(age * 1.3 + i), 40 + 560 * rnd(i + 203) + 88 * age * near, (leaf ? 18 : 13) * near * (.8 + .4 * rnd(i + 204)) * ease(age, 0, .5), i + age * .9 * (rnd(i + 205) - .5), .8 * Math.sin(age * 1.5 + i), leaf ? 3 + (i / 6 | 0) % 3 : i % 7 === 1 ? 6 + i % 3 : i % 3, bump(p, 0, .2, .6, 1) * gone * env); } };
  start(); along(false); rain(false); if (t < GONE + 1.6) puff(GONE, [402, 356, 1], false, 7); else puff(ROOTS, where(ROOTS), true, 24); done();
  mewAt();
  start(); if (t < GONE + 1.6) puff(GONE, [402, 356, 1], false, 60); else puff(ROOTS, where(ROOTS), true, 81); along(true); rain(true); done();

  start();
  for (let i = 0; i < 40; i++) { const life = 4 + 3 * rnd(i + 60), p = ((t + 20 * rnd(i + 61)) % life) / life; piece(k, 60 + 620 * rnd(i + 62) + 10 * Math.sin(t + i), 780 - 700 * p * (.4 + .6 * rnd(i + 63)), 2 + 2.6 * rnd(i + 64), 0, 0, 50, .85 * env * bump(p, 0, .2, .7, 1)); }
  done();
  layHome(k, t, END, ink, CARD.w);
}

function score({ wind, thud, say }: Sounds) {
  const leaves = (at: number, how: number, side: number) => wind(at, .9, { kind: "highpass", tone: [[0, 3200], [.4, 4800], [1, 3400]], loud: [[.3, .16 * how], [.7, .07 * how]], pan: [side, side * .3] });
  const puffs = (at: number, how: number, side: number) => { wind(at - .1, .5, { kind: "bandpass", tone: [[0, 700], [.4, 1250], [1, 900]], loud: [[.3, .3 * how], [.7, .08 * how]], q: .6, pan: [side, side] }); leaves(at - .05, 1.1 * how, side); };
  say(151, WAKE + .15, .55, 1.05); puffs(GONE, .6, 0); puffs(ROOTS, .55, -.2); say(151, ROOTS + .45, .4, 1.1);
  // One long, soft breath of wind that comes up with it.
  wind(RISE - .3, HOMEAT - RISE + .5, { kind: "bandpass", tone: [[0, 340], [.6, 620], [1, 760]], loud: [[.25, .13], [.7, .24], [.9, .16]], q: .6, pan: [-.3, .2] });
  [3.5, 4.5, 5.4, 6.2].forEach((at, i) => leaves(at, .5 + .1 * i, i % 2 ? .4 : -.4));
  thud(HOMEAT, 90, 62, .4, .16); wind(HOMEAT - .1, 2.3, { deep: true, kind: "lowpass", tone: [[0, 420], [.3, 900], [1, 380]], loud: [[.25, .34], [.6, .16]], pan: [0, 0] }); leaves(HOMEAT + .1, 1.1, -.4); leaves(HOMEAT + .7, .9, .5); leaves(HOMEAT + 1.4, .55, 0); say(151, HOMEAT + .2, .75, 1.1);
}

export const mewTree: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [151], net: [48, 64], programs: { home: REST, land: LANDS, mew: MEW.shader, bits: PIECES }, paint, score };
