// Pidgey, Obsidian Flames 207. Eight of them sit in the bushes round bus stop 01. "Docile, it prefers to avoid conflict. If disturbed, however, it can ferociously strike back." So they play hide and seek, always on the beat: one ducks, one is there again. Then all are gone and it is quite still. And then the whole flock comes out of the bushes at once.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.6, BEAT = .36, FIRST = 1.3, BURST = 5.95, BACK = 8.35;
/** The bushes shake where somebody has just moved, and bow when all of them beat their wings. The same for what sits behind them. */
const SWAY = `vec2 sway(vec2 p){ float free_=1.-smoothstep(-60.,0.,min(min(p.x-484.,682.-p.x),p.y-484.)); vec2 d=vec2(0.); for(int i=0;i<8;i++){ vec4 s=stir[i]; if(s.z<=0.) continue; vec2 e=(p-s.xy)/vec2(130.,75.); float k=exp(-dot(e,e)*1.6)*s.z; d+=k*vec2(7.*sin(T*31.+p.x*.03),3.*sin(T*37.+p.x*.06)); } d.x+=gust*(9.*sin(p.y*.045+p.x*.012-T*11.)+4.); d.y+=gust*3.*sin(p.x*.06+T*13.); float edge=smoothstep(30.,70.,p.x)*smoothstep(704.,664.,p.x); return p+d*free_*edge; }`;
const LAND = landOf(CARD, 30, `uniform vec4 stir[8]; uniform float gust, hit; ${SWAY}`, `
  vec2 q=sway(p); float sign=smoothstep(484.,490.,p.x)*smoothstep(682.,676.,p.x)*smoothstep(470.,500.,p.y); q.x+=sign*hit*5.*sin(T*34.)*(860.-p.y)/370.; return land(q);`, "vec3(.96,.90,.10)");
const SEEN = `vec2 at=sway(w); float before=texture(O,(at-30.)/vec2(674.,842.)).r; c.a*=1.-smoothstep(order-.03,order+.02,before); if(w.y>seat-4.) c.a=0.;`;
const SITS = (box: number[]): Shader => figureOf(box, "uniform vec4 stir[8], cut; uniform float gust, order, seat;", "", `if(own.x<cut.x||own.y<cut.y||own.x>cut.z||own.y>cut.w) discard; ${SEEN}`, `uniform sampler2D O; ${SWAY}`);
const WINGS: Shader = figureOf([262.7, 212.7, 356.92, 276.15], "uniform vec4 stir[8]; uniform float gust, order, seat, flap, legs;", `
  float up_=smoothstep(408.,385.,b.y), wl=smoothstep(402.,338.,b.x)*up_, wr=smoothstep(458.,522.,b.x)*up_, tipl=smoothstep(335.,300.,b.x)*up_, tipr=smoothstep(527.,562.,b.x)*up_; p=turn(p,vec2(330.,275.),tipl*flap*.35); p=turn(p,vec2(535.,275.),-tipr*flap*.35); p=turn(p,vec2(386.,322.),wl*flap); p=turn(p,vec2(474.,322.),-wr*flap); p.y+=smoothstep(425.,470.,b.y)*legs;`, SEEN, `uniform sampler2D O; ${SWAY}`);

/** Who sits where: sheet (0 the one, 1 the other, 2 the one with open wings), what of it, behind which bush, where that bush ends, its middle, how far down it ducks, its note. */
const WHO = [
  { sheet: 0, cut: [200, 72, 345, 185], order: .1, seat: 250, mid: [265, 150], deep: 78, note: 988 },
  { sheet: 1, cut: [515, 95, 704, 275], order: .22, seat: 314, mid: [585, 215], deep: 124, note: 880 },
  { sheet: 2, cut: [], order: .4, seat: 477, mid: [430, 400], deep: 152, note: 740 },
  { sheet: 1, cut: [40, 255, 230, 505], order: .5, seat: 515, mid: [132, 430], deep: 188, note: 659 },
  { sheet: 1, cut: [235, 440, 390, 672], order: .6, seat: 676, mid: [315, 590], deep: 152, note: 587 },
  { sheet: 0, cut: [75, 612, 372, 800], order: .72, seat: 848, mid: [200, 740], deep: 160, note: 494 },
  { sheet: 0, cut: [385, 668, 612, 872], order: .85, seat: 999, mid: [500, 800], deep: 212, note: 440 },
  { sheet: 0, cut: [130, 808, 270, 872], order: .95, seat: 999, mid: [205, 872], deep: 64, note: 392 }];
/** The game: who, on which beat it goes, on which it is there again. At the end they all go, from below to above. */
const GAME: [number, number, number][] = [[3, 0, 2], [0, 1, 3], [1, 2, 4], [2, 3, 5], [3, 4, 6], [5, 5, 7], [4, 6, 8], [7, 7, 9], [6, 8, 10], [5, 9, 99], [4, 10, 99], [7, 10.25, 99], [6, 10.5, 99], [3, 10.75, 99], [0, 11, 99], [2, 11.25, 99], [1, 11.5, 99]];
const on = (k: number) => FIRST + k * BEAT, HOME_AT = [2, 0, 7, 1, 3, 4, 5, 6].map((k) => BACK + .09 * k);
/** How far it has ducked: 1 is gone. A little under 0 it stretches for joy. */
const ducked = (i: number, t: number) => {
  if (t > HOME_AT[i]) { const h = t - HOME_AT[i]; return (1 - ease(h, 0, .15)) - .12 * bump(h, .08, .16, .2, .4); } let d = 0;
  for (const [who, a, b] of GAME) if (who === i) { const down = on(a), up = b > 90 ? 99 : on(b); if (t > down - .09) d = t < up ? ease(t, down - .02, down + .12) - .06 * bump(t, down - .09, down - .04, down - .03, down + .01) : 1 - ease(t, up, up + .13) - .14 * bump(t, up + .05, up + .15, up + .18, up + .36); }
  return i === 1 ? d - .42 * bump(t, 5.55, 5.63, 5.76, 5.82) : d;
};
/** Those that come out: from whose bush, and on which place in the ring. The one with the open wings is in the middle. */
const FLOCK = [[2, 0], [0, 1], [1, 2], [3, 3], [4, 4], [5, 5]], out = (j: number) => BURST + (j ? .05 + .055 * j : 0);
const ring = (j: number, t: number): [number, number] => { const a = -1.9 + (j - 1) * 1.2566 + 5.4 * ease(t, BURST + .2, BACK) + .4 * (t - BURST); return [367 + 335 * Math.cos(a), 400 + 290 * Math.sin(a)]; };
const MAIN = path([[BURST, 430, 560], [BURST + .24, 430, 330], [BURST + .5, 410, 372], [7.1, 372, 350], [7.9, 400, 330], [BACK + .1, 430, 300], [BACK + .36, 430, 360], [BACK + .5, 430, 560]]);
const where = (j: number, t: number): [number, number] => { if (!j) { const [x, y] = MAIN(t); return [x, y]; } const w = WHO[FLOCK[j][0]], t0 = out(j), up = ease(t, t0, t0 + .5), down = ease(t, HOME_AT[FLOCK[j][0]] - .5, HOME_AT[FLOCK[j][0]]), [rx, ry] = ring(j, t), y0 = w.seat > 900 ? 1000 : w.seat + 90; return [mix(mix(w.mid[0], rx, up), w.mid[0], down), mix(mix(y0, ry, ease(t, t0, t0 + .36)), y0, down ** 1.6) - 130 * bump(t, t0, t0 + .22, t0 + .26, t0 + .6) - 190 * bump(t, HOME_AT[FLOCK[j][0]] - .5, HOME_AT[FLOCK[j][0]] - .28, HOME_AT[FLOCK[j][0]] - .26, HOME_AT[FLOCK[j][0]])]; };
const stir = (t: number) => WHO.flatMap(({ mid, seat }, i) => { const v = Math.abs(ducked(i, t + .03) - ducked(i, t - .05)), was = Math.abs(ducked(i, t - .06) - ducked(i, t - .2)), fl = FLOCK.findIndex(([w]) => w === i), o = fl < 0 ? 0 : bump(t, out(fl) - .22, out(fl) - .05, out(fl) + .1, out(fl) + .5) * 1.4; return [mid[0], Math.min(seat - 70, 840), t > 1 && t < 9.3 ? Math.min(1.6, v * 1.5 + was * .8 + o) : 0, 0]; });
function loose(k: Kit, t: number) {
  k.clear(); const [mx, my] = MAIN(Math.max(t, BURST)), face = [mx, my - 100, 74];
  FLOCK.forEach(([who], j) => { const w = WHO[who], y0 = Math.min(w.seat - 110, 800); for (let i = 0; i < 17; i++) { const s = j * 40 + i, h = t - out(j) - .04 - .05 * rnd(s), life = 1.2 + 1.1 * rnd(s + 1); if (h < 0 || h > life) continue; const a = -Math.PI * (.12 + .76 * rnd(s + 2)), v = 420 + 520 * rnd(s + 3), d = (1 - Math.exp(-h * 2.2)) / 2.2, x = w.mid[0] + 110 * (rnd(s + 4) - .5) + Math.cos(a) * v * d + 22 * Math.sin(h * 5 + i), y = y0 + Math.sin(a) * v * d + 190 * h * h, kind = i % 3 ? 2 + i % 2 : i % 2; fly(k, kind, x, y, (kind < 2 ? 21 : 16) + 9 * rnd(s + 5), i + h * 5 * (i % 2 ? 1 : -1), ease(h, 0, .05) * (1 - ease(h, life - .25, life)) * clear(x, y, face), Math.cos(h * 4 + i) * .6 + .55); } });
  WHO.forEach((w, i) => { GAME.forEach(([who, , b], g) => { if (who !== i || b > 90) return; for (let n = 0; n < 4; n++) { const s = g * 9 + n + 500, h = t - on(b) - .03; if (h < 0 || h > .8) continue; const side = n % 2 ? 1 : -1, x = w.mid[0] + side * (46 + 34 * rnd(s)) + side * 190 * h, y = Math.min(w.seat - 120, 790) - 250 * h + 520 * h * h; fly(k, 2 + n % 2, x, y, 11 + 6 * rnd(s + 2), n + h * 7, ease(h, 0, .05) * (1 - ease(h, .55, .8)), 1); } }); });
}
const shots = (w: number) => (w < 1 ? [[.95, 330, 420, 384], [1.9, 290, 430, 384], [3.1, 330, 430, 384], [3.9, 320, 520, 384], [5.2, 330, 480, 384], [5.8, 430, 420, 384], [6.5, 395, 420, 384], [8.2, 400, 430, 384], [END - 2, 366, 446, 384]]
  : [[.95, 366, 286, 648], [2.4, 366, 300, 654], [3.5, 366, 520, 654], [4.5, 366, 640, 654], [5.3, 366, 400, 654], [5.8, 366, 300, 654], [7.2, 366, 318, 654], [8.4, 366, 330, 654], [END - 2, 366, 380, 654]]);

export const pidgey207 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 16, bits: 4, more: { flock: 8, rest: 6, order: 7 }, programs: { land: LAND, one: SITS([30, 70, 674, 802]), other: SITS([30, 90, 674, 590]), wings: WINGS },
  land: (t, env) => ({ "stir[0]": stir(t), gust: env * (bump(t, BURST, BURST + .25, 7.8, 8.9)), hit: env * bump(t, BURST + .15, BURST + .25, BURST + .5, BURST + 1.1) * .8 }),
  draw: (k, t, { env, over, put }) => {
    const common = { M: 1, O: 7, res: k.res, cam: k.cam, T: t, env, open: 0, alpha: 1, "stir[0]": stir(t), gust: env * bump(t, BURST, BURST + .25, 7.8, 8.9) }, P = k.programs;
    const sitting = (i: number) => { const w = WHO[i], d = ducked(i, t) * (t < 9.3 ? 1 : 0); if (d >= .995) return; over(); const calm = env * (1 - Math.min(1, Math.abs(d) * 9)), breath = .008 * Math.sin(t * 3 + i * 1.7) * calm, tilt = env * .035 * Math.sin(t * 1.3 + i * 2) * calm * (w.seat > 900 ? .4 : 1);
      const pose = [w.mid[0], w.mid[1] + d * (d > 0 ? w.deep : 46), 1, w.sheet === 2 ? 0 : tilt], squash = [1 - breath + .05 * Math.max(0, d) * (1 - d), 1 + breath - .25 * Math.min(0, d)];
      if (w.sheet === 2) k.net(P.wings, { ...common, H: 3, mid: w.mid, pose, squash: [squash[0] * (1 - .46 * Math.max(0, d)), squash[1]], face: 1, order: w.order, seat: w.seat, legs: 0, flap: env * (.05 * Math.sin(t * 2.6) + .30 * Math.max(0, d) + (t > HOME_AT[2] ? .4 * bump(t, HOME_AT[2], HOME_AT[2] + .12, HOME_AT[2] + .2, HOME_AT[2] + .5) : .3 * bump(t, on(5), on(5) + .1, on(5) + .2, on(5) + .5))) });
      else k.net(w.sheet ? P.other : P.one, { ...common, H: w.sheet ? 6 : 8, mid: w.mid, pose, squash, face: 1, cut: w.cut, order: w.order, seat: w.seat }); };
    const flying = (j: number) => { const who = WHO[FLOCK[j][0]], from = out(j), to = HOME_AT[FLOCK[j][0]] + (j ? 0 : .02); if (t < from || t > to) return; const [x, y] = where(j, t), [x1] = where(j, t + .03), [x0] = where(j, t - .03), lean = Math.max(-.3, Math.min(.3, (x1 - x0) / .06 * .0005)), beat = Math.sin((t - from) * 21 + j * 1.3); over(); k.net(P.wings, { ...common, H: 3, mid: [430, 400], pose: [x, y - 9 * beat, 1, lean], squash: [1 - .4 * ease(y, who.seat - 40, who.seat + 70), 1], face: j % 2 ? -1 : 1, order: who.order, seat: t < from + .3 || t > to - .27 ? who.seat : 9999, legs: 5 * beat, flap: -.10 + .36 * beat }); };
    for (let i = 0; i < 8; i++) { sitting(i); const j = FLOCK.findIndex(([w]) => w === i); if (j > 0) flying(j); } flying(0); if (t > BURST + .5 && t < BACK) for (let j = 1; j < 6; j++) if (where(j, t)[1] > 440) flying(j); loose(k, t); put();
  },
  score: ({ wind, thud, say }) => {
    const pock = (a: number, f: number, how: number) => { thud(a, f, f * .97, .12, how); thud(a, f * 2, f * 1.98, .05, how * .3); }, rustle = (a: number, how: number) => wind(a, .2, { kind: "highpass", tone: [[0, 2400], [1, 3400]], loud: [[.3, how]] });
    say(16, .95, .35, 1); GAME.forEach(([who, a, b]) => { pock(on(a) + .02, WHO[who].note * .75, .16); rustle(on(a), .07); if (b < 90) { pock(on(b) + .02, WHO[who].note, .22); rustle(on(b), .09); } }); for (let i = 0; i < 11; i++) thud(on(i), 110, 70, .08, .2); pock(5.58, 1180, .1);
    say(16, BURST - .02, .75, 1.05); say(16, BURST + .5, .35, 1.2); say(16, BURST + 1.25, .35, .94); thud(BURST, 120, 46, .3, .55); wind(BURST - .03, 2.9, { kind: "bandpass", tone: [[0, 700], [.2, 1500], [.8, 1200], [1, 600]], loud: [[.08, .5], [.4, .26], [.85, .22]], q: .5 }); for (let i = 0; i < 15; i++) wind(BURST + .1 + i * .15, .12, { kind: "lowpass", tone: [[0, 900], [1, 400]], loud: [[.4, .16]], pan: [i % 2 ? .4 : -.4, i % 2 ? .2 : -.2] });
    WHO.forEach((w, i) => { pock(HOME_AT[i] + .06, w.note, .2); rustle(HOME_AT[i], .08); }); say(16, HOME_AT[2] + .25, .45, 1);
  },
});
