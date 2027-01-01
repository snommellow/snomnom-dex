// Eiscue ex, Obsidian Flames 222. It has tied three candles to its back and flies. Nobody has told it that candles burn down. One goes out, then another, then the big one, and for a moment it hangs there in the air and nothing happens at all. Then it falls.
// The snow is hard, and it bounces. That was what the candles needed: all three light at once. Off it goes, comes back behind the iceberg, and because it is so glad, it flies a loop. Its fire stays in the sky as a ring.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.6, OFF = [1.2, 1.55, 1.9], FALL = 2.3, HIT = 3, LIT = [3.1, 3.17, 3.24], GONE = 3.92, LOOP = [4.95, 5.95], R = 98;
const flown = path([[0, 0, 0, 0], [1.9, 0, 0, 0], [2.1, -3, -9, .03], [FALL, -3, -7, .05], [2.6, -6, 34, -.12], [HIT, -14, 196, -.34], [HIT + .07, -16, 203, -.20], [3.2, -22, 176, -.02], [3.34, -34, 158, .08], [3.5, -70, 152, .16], [GONE, -520, 96, .22], [3.98, -560, 90, .2], [4.1, -560, 90, .2],
  [4.15, 700, 236, .2], [4.2, 650, 226, .2], [4.6, 330, 118, .22], [LOOP[0], 172, 82, .16], [5.45, 92, 74, .08], [LOOP[1], 10, 62, .1], [6.35, -300, 10, .1], [6.55, -540, -20, .1], [6.6, -560, -20, .1], [6.72, -560, -20, .1],
  [6.77, 700, -128, -.14], [6.82, 648, -126, -.14], [7.4, 190, -46, -.12], [7.85, -40, 8, -.05], [8.2, 8, 2, .03], [8.55, 0, 0, 0], [END, 0, 0, 0]]);
/** Out of the picture it goes round to the other side, and nobody sees that. In between, once round in the air. */
const around = (t: number) => 2 * Math.PI * ease(t, LOOP[0], LOOP[1]);
const way = (t: number) => { const [x, y, r] = t > 4.1 && t < 4.15 ? flown(4.15) : t > 6.72 && t < 6.77 ? flown(6.77) : flown(t), a = around(t); return t > LOOP[0] && t < LOOP[1] ? [x - R * Math.sin(a), y - R * (1 - Math.cos(a)), r + a] : [x, y, r]; };
/** How high each of the three flames stands: small above, the big one, small below. */
const flame = (t: number, i: number) => { const n = [0, 2, 1][i], a = OFF[n], b = LIT[[1, 2, 0][i]]; const dies = ease(t, a, a + .16) - .6 * bump(t, a + .22, a + .28, a + .30, a + .38); return Math.max(0, t < b - .05 ? 1 - dies : ease(t, b, b + .07) * (1 + 1.5 * bump(t, b, b + .1, 3.7, 4.1) + .7 * bump(t, 4.1, 4.3, 7.4, 8.1))); };
const LAND = landOf(CARD, 30, "uniform vec4 shade;", `
  vec3 c=land(p); /* its shadow on the snow: one flat grey, as the card has it */ vec2 e=(p-shade.xy)/vec2(104.,13.)/max(shade.z,.2); float d=length(e)+.05*sin(atan(e.y,e.x)*5.); c=mix(c,vec3(.855,.86,.865),shade.w*smoothstep(1.015,.985,d)*step(.985,min(c.r,c.b))); return c;`, "vec3(.70,.88,.95)");
/** The bird, and each of its three flames, one under the other in him.webp; the white light round each of them the same way in glow.webp. */
const HIM = figureOf([61.92, 276.15, 390, 220], "uniform float drag, flap, peek, part, how, glow;", `
  u.y=(a.y+part)*.25; if(part>.5){ vec2 j=part<1.5?vec2(294.,318.):part<2.5?vec2(333.,348.):vec2(321.,399.); vec2 q=p-j; float far=max(q.x,0.); q*=vec2(how,.35+.65*how); q.y+=far*(.06*sin(T*21.-far*.08+part)+.04*sin(T*35.))*env+far*drag*.4; p=j+q; p.y+=smoothstep(262.,300.,j.x)*drag*4.; }
  else { float foot=smoothstep(262.,300.,b.x); p.y+=foot*drag*4.; float fin=smoothstep(395.,345.,b.y)*smoothstep(170.,138.,b.x); p=turn(p,vec2(152.,400.),flap*fin); float fin2=smoothstep(444.,466.,b.y)*smoothstep(150.,164.,b.x)*step(b.x,210.); p=turn(p,vec2(170.,440.),-flap*fin2); }`, `
  if(part>.5&&glow<.5) c.rgb=min(vec3(1.),c.rgb*(1.+.07*sin(T*19.+own.x*.1)*env));
  /* the hill and the iceberg stand before it */ if(peek>.5){ vec2 q=(w-30.)/vec2(674.,842.); vec3 l=texture(L,q).rgb; c.a*=1.-step(440.,w.y)*smoothstep(.035,.06,length(l-vec3(.706,.894,.957))); }`, "uniform sampler2D L;");
const behind = (t: number) => t > 4.12 && t < 4.97;
function sparks(k: Kit, t: number, env: number) {
  k.clear(); const own = [[489.6, 243.8, 34], [551.7, 260.6, 48.7], [534.6, 298.1, 85], [531, 356, 54.1], [621.7, 338.9, 49.1], [525.6, 391, 45.8], [596.3, 383.1, 23]], go = t < 2.5 ? ease(t, 1.2, 2.5) * (2 - ease(t, 2.1, 2.5)) : 0; // its own seven, left behind
  own.forEach(([x, y, r], i) => { const h = Math.max(0, t - 1.05 - .1 * i), gone = Math.min(1, h * 1.5); if (t < 2.9) fly(k, i, x + env * (150 * h * h + 40 * h), y + env * 4 * Math.sin(t * 3 + i) * (h > 0 ? 1 : 0), r, env * .04 * Math.sin(t * 9 + i), 1 - env * ease(gone, .55, 1)); });
  for (let i = 0; i < 230; i++) { // and what it throws off when it goes: in the loop it stays where it was, and makes a ring
    const born = 3.14 + i * .0215; if (born > 8) break; const ring = born > LOOP[0] && born < LOOP[1], h = t - born, long = ring ? 1.25 + .5 * rnd(i) : .55 + .35 * rnd(i); if (h <= 0 || h > long) continue; if ((born > GONE && born < 4.16) || (born > 6.56 && born < 6.78)) continue; const [x, y, r] = way(born), big = Math.min(1, Math.hypot(way(born + .04)[0] - way(born - .04)[0], way(born + .04)[1] - way(born - .04)[1]) / 30); if (big < .12) continue;
    const a = r + (rnd(i + 5) - .5) * (ring ? .35 : .5), x0 = 265 + x + 150 * Math.cos(r), y0 = 385 + y - 40 + 150 * Math.sin(r) + 50 * (rnd(i + 8) - .5), go = ring ? 26 * h : 30 + 200 * h; fly(k, i % 7, x0 + Math.cos(a) * go, y0 + Math.sin(a) * go + (ring ? 46 * h * h : 0), (26 + 30 * rnd(i + 2)) * (.5 + .5 * big), a + (ring ? .5 * h * Math.sin(i) : 0), env * ease(h, 0, .05) * (1 - ease(h, long * .55, long)), 1); }
  for (let i = 0; i < 46; i++) { const at = i < 30 ? HIT : 3.3 + .02 * (i - 30), h = t - at, long = .5 + .45 * rnd(i + 3); if (h <= 0 || h > long) continue; const a = i < 30 ? -Math.PI * (.06 + .88 * rnd(i)) : -.1 - .8 * rnd(i), v = 190 + 260 * rnd(i + 5), s = (1 - Math.exp(-h * 2)) / 2, x0 = 210 + way(at)[0] + 110 * (rnd(i + 9) - .5); fly(k, 7, x0 + Math.cos(a) * v * s * 1.3, 640 + Math.sin(a) * v * s + 420 * h * h, 9 + 17 * rnd(i + 11), i + 5 * h * (i % 2 ? 1 : -1), env * (1 - ease(h, long * .7, long)), 1); } // chips of the hard snow
  own.forEach(([x, y, r], i) => { const a = 7.75 + .06 * i, h = ease(t, a, a + .55); if (t > a) fly(k, i, mix(x - 210, x, h), y + env * 4 * Math.sin(t * 3 + i), r, env * .05 * Math.sin(t * 9 + i), ease(h, .1, .5)); });
}
const shots = (w: number) => (w < 1 ? [[.95, 366, 420, 384], [2.1, 290, 380, 384], [HIT - .1, 270, 500, 384], [3.3, 260, 500, 384], [3.9, 230, 470, 384], [4.3, 490, 450, 384], [4.9, 440, 420, 384], [5.45, 330, 360, 384], [6, 300, 390, 384], [6.9, 470, 360, 384], [8, 300, 400, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 400, 654], [2.1, 366, 366, 654], [HIT, 366, 520, 654], [3.3, 366, 520, 654], [4.1, 366, 470, 654], [4.85, 366, 400, 654], [5.3, 366, 306, 654], [5.8, 366, 356, 654], [6.3, 366, 340, 654], [6.9, 366, 330, 654], [8.1, 366, 380, 654], [END - 2, 366, 400, 654]]);

export const eiscue = young({
  end: END, shots, quake: () => 0, voice: 875, bits: 8, more: { glow: 6 }, programs: { land: LAND, him: HIM },
  land: (t, env) => { const [x, y] = way(t); return { shade: [230 + x, 648, .55 + .45 * ease(y, -60, 210), env * ease(y, -40, 120) * (behind(t) ? 0 : 1)] }; },
  draw: (k, t, { env, over, put }) => {
    const [x, y, r] = way(t).map((v) => v * env), [x2, y2] = way(t + .03).map((v) => v * env), looping = t > LOOP[0] - .03 && t < LOOP[1], fast = looping ? .8 : Math.min(1, Math.abs(x2 - x) / 22), falls = env * bump(t, FALL + .05, 2.7, HIT - .05, HIT + .02), wait = env * bump(t, 2, 2.08, 2.2, 2.35), sway = env * 2.5 * Math.sin(t * 2.4) * (1 - ease(t, 1.5, 1.95) + ease(t, 8.6, 9.2)), stop = env * bump(t, 7.8, 8, 8.1, 8.45), bounce = env * bump(t, HIT - .01, HIT + .05, HIT + .08, 3.3), cough = env * OFF.reduce((s, a) => s + bump(t, a + .2, a + .27, a + .3, a + .42), 0);
    if (!behind(t)) { sparks(k, t, env); put(); } else { sparks(k, t, env); put(); }
    const all = { H: 3, M: 1, L: 0, res: k.res, cam: k.cam, mid: [235, 385], pose: [235 + x, 385 + y + sway - 5 * cough, 1, r + .025 * cough], squash: [1 + .07 * fast - .05 * stop + .16 * bounce - .04 * falls, 1 - .05 * fast + .05 * stop + .06 * falls - .22 * bounce], face: 1, T: t, env, open: 0, alpha: 1, peek: behind(t) ? 1 : 0, drag: env * Math.max(-1, Math.min(1, looping ? 0 : -(y2 - y) / 9)) * .55, flap: env * (.10 * Math.sin(t * 3) * (1 - wait) + .42 * falls * .5 * Math.sin(t * 26)) }, fire = [0, 1, 2].map((i) => mix(1, flame(t, i), env));
    over(); for (const glow of [1, 0]) for (const part of [1, 2, 3, 0]) { const how = part ? fire[part - 1] : 1; if (how > .03) k.net(k.programs.him, { ...all, H: glow ? 6 : 3, glow, part, how, alpha: glow ? ease(how, .03, .5) : 1 }); }
  },
  score: ({ wind, thud, say }) => {
    OFF.forEach((a, i) => { wind(a, .4, { kind: "bandpass", q: .8, tone: [[0, 900 - 180 * i], [1, 260]], loud: [[.15, .3 + .06 * i], [.6, .1]] }); thud(a, 250 - 40 * i, 90, .10, .25); }); thud(2.14, 660, 655, .18, .08); say(875, 2.2, .36, 1.28);
    wind(FALL, .72, { kind: "bandpass", q: 1.1, tone: [[0, 1500], [1, 420]], loud: [[.6, .24], [.95, .36]] }); thud(HIT, 120, 44, .4, .8); thud(HIT + .01, 420, 210, .09, .3); wind(HIT, .5, { kind: "highpass", tone: [[0, 2200], [1, 3200]], loud: [[.08, .2], [.5, .06]] }); LIT.forEach((a, i) => { thud(a, 130 + 30 * i, 62, .2, .44 + .08 * i); }); wind(LIT[0], .95, { kind: "lowpass", tone: [[0, 1700], [.5, 1100], [1, 300]], loud: [[.08, .62], [.5, .42]], pan: [0, -.8] });
    wind(4.1, 1, { kind: "bandpass", q: .6, tone: [[0, 300], [.6, 900], [1, 700]], loud: [[.5, .5], [.95, .34]], pan: [.9, .2] }); wind(LOOP[0], 1.75, { kind: "bandpass", q: .7, tone: [[0, 620], [.3, 1350], [.6, 700], [1, 300]], loud: [[.3, .55], [.6, .4], [.9, .14]], pan: [.2, -.9] }); wind(6.75, 1.4, { kind: "bandpass", q: .6, tone: [[0, 320], [.5, 900], [1, 220]], loud: [[.4, .5], [.85, .16]], pan: [.9, -.1] }); say(875, 5.05, .85, 1.14); say(875, 8.4, .45, 1);
  },
});
