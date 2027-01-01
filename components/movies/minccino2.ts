// Minccino, Temporal Forces 182. "The way it brushes away grime with its tail can be helpful when cleaning. But its focus on spotlessness can make cleaning more of a hassle." It dusts; the dust gets up its nose; it sneezes, and there is more dust than before. At the third sneeze it takes in breath so long that all the balls of dust in the room come flying, and then the whole room goes white. In the end it sweeps the last of it out of the picture, and the room is just as untidy as it was.
import { bump, ease, mix, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, quicker } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.4, FOOT = [366, 456], NOSE = [352, 352], SNEEZE = [[2.95, .45], [4.25, .72], [6.1, 1]], BIG = 6.1;
const LAND = landOf(CARD, 30, "uniform float gust, flap, stool, white; uniform vec2 hop; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.45,length((p-c)/r)); } vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }", `
  /* What hangs swings, what stands hops, and the flowers bow. */
  vec2 q=p; q=mix(q,turn(p,vec2(615.,75.),flap*.16),round_(p,vec2(617.,138.),vec2(95.,98.))); q=mix(q,turn(p,vec2(612.,262.),-flap*.20),round_(p,vec2(612.,325.),vec2(66.,78.)));
  float edge=smoothstep(30.,60.,p.y), string=p.x-mix(218.,30.,(p.y-30.)/660.), lf=smoothstep(-4.,26.,string)*smoothstep(78.,44.,string)*smoothstep(700.,660.,p.y)*edge; q.y-=lf*flap*7.*sin(p.y*.05); q.x-=lf*flap*6.; float str=(p.y-30.)-(p.x-452.)*1.27, rf=smoothstep(-4.,22.,str)*smoothstep(74.,42.,str)*smoothstep(430.,460.,p.x)*smoothstep(704.,680.,p.x)*smoothstep(385.,350.,p.y); q.y+=rf*flap*6.; q.x+=rf*flap*5.*sin(p.x*.05);
  float fl=round_(p,vec2(252.,424.),vec2(78.,72.)); q.x+=fl*(gust*20.*smoothstep(500.,390.,p.y)+2.*sin(T*1.7+p.y*.02)*env); float cu=smoothstep(60.,300.,p.y)*smoothstep(430.,330.,p.y)*(round_(p,vec2(90.,210.),vec2(70.,200.))+round_(p,vec2(372.,200.),vec2(70.,210.))); q.x+=cu*(gust*9.+2.*sin(T*1.1+p.y*.02)*env);
  q.y+=hop.x*(round_(p,vec2(655.,600.),vec2(78.,92.))*15.+round_(p,vec2(515.,590.),vec2(52.,46.))*8.+round_(p,vec2(350.,770.),vec2(75.,70.))*9.); q.y+=hop.y*(round_(p,vec2(160.,540.),vec2(95.,70.))*8.+round_(p,vec2(90.,400.),vec2(85.,90.))*6.+round_(p,vec2(310.,560.),vec2(52.,62.))*6.); q.y-=stool*round_(p,vec2(425.,475.),vec2(88.,58.))*7.; 
  vec3 c=land(q); float far=length(p-vec2(352.,352.)), d=smoothstep(0.,1.,white*1.5-far/620.); return mix(c,vec3(.965,.92,.97),d*.72);`, "vec3(.24,.18,.24)");
const HIM: Shader = figureOf([236.2, 229.2, 300.4, 233.1], "uniform float tail, tilt, ears, puff, lean, white;", `
  float tl=max(smoothstep(463.,488.,b.x),smoothstep(414.,442.,b.x)*smoothstep(380.,394.,b.y)), far=clamp((b.x-418.)/115.,0.,1.); p=turn(p,vec2(418.,408.),tl*tail*(.45+.75*far)); float le=smoothstep(306.,276.,b.x)*smoothstep(372.,350.,b.y), re=smoothstep(392.,424.,b.x)*smoothstep(362.,344.,b.y)*(1.-tl); p=turn(p,vec2(304.,326.),-le*(ears+.03*sin(T*2.3)*env)); p=turn(p,vec2(396.,322.),re*(ears+.03*sin(T*2.1+1.)*env));
  float head=smoothstep(392.,372.,b.y)*(1.-tl)*(1.-smoothstep(390.,402.,b.x)*smoothstep(352.,366.,b.y)); p=turn(p,vec2(362.,388.),head*(tilt+.015*sin(T*1.9)*env)); float up_=(456.-b.y)/225.; p.x+=up_*lean*34.; p.y-=(456.-b.y)*puff; p.x-=(b.x-362.)*puff*.55;`, `
  c.rgb=mix(c.rgb,vec3(.985,.95,.985),.22*min(1.,white));`);

/** In goes the breath, long and longer, and out again. */
const breath = (t: number) => SNEEZE.reduce((s, [a, h]) => s + h * bump(t, a - (h === 1 ? 1.15 : .62), a - .12, a - .05, a + .02), 0);
const out = (t: number) => SNEEZE.reduce((s, [a, h]) => s + h * bump(t, a - .03, a + .07, a + .16, a + .55 + .3 * h), 0);
const ring = (t: number, late = 0) => SNEEZE.reduce((s, [a, h]) => { const g = t - a - late; return s + (g > 0 && g < 2.2 ? h * Math.exp(-g * 2.1) * Math.cos(g * 9) * ease(g, 0, .08) * (1 - ease(g, 1.5, 2.2)) : 0); }, 0);
const jump = (t: number) => SNEEZE.reduce((s, [a, h]) => { const g = (t - a - .03) / (.34 + .5 * h); return s + (g > 0 && g < 1 ? 4 * g * (1 - g) * 118 * h * h : 0); }, 0);
const land = SNEEZE.map(([a, h]) => a + .03 + .34 + .5 * h);
const white = (t: number) => .30 * bump(t, 4.3, 4.6, 4.9, 5.9) + 1.05 * bump(t, BIG - .01, BIG + .22, BIG + .75, 8.4);
const SWEEP = 8.05;
/** Its tail: it dusts at the beginning, and at the end there is one great stroke. */
const wag = (t: number) => .34 * Math.sin((t - 1.15) * 7.4) * bump(t, 1.1, 1.4, 2.2, 2.55) + .24 * Math.sin((t - 3.5) * 8) * bump(t, 3.35, 3.5, 3.7, 3.95) - .62 * bump(t, SWEEP - .5, SWEEP - .12, SWEEP - .06, SWEEP + .16) + .42 * bump(t, SWEEP, SWEEP + .2, SWEEP + .32, SWEEP + .95) + .05 * Math.sin(t * 1.8) - .30 * breath(t) + .55 * out(t);
/** The balls of dust: each comes with a sneeze, rolls to its place, is drawn in by the third breath and blown out again. */
const inhale = (t: number) => ease(t, BIG - 1.05, BIG - .03) ** 1.7;
function dust(k: Kit, t: number, front: boolean) {
  k.clear(); const jumpY = jump(t), face = [350, 338 - jumpY, 64];
  for (let i = 0; i < 16; i++) { // what the tail stirs up at first; one of it goes for the nose
    const h = t - 1.25 - i * .085, life = 1 + .5 * rnd(i); if (h < 0 || h > life || (i % 2 === 1) !== front) continue; const a = -.2 - 1.3 * rnd(i + 1), v = 60 + 90 * rnd(i + 2), d = (1 - Math.exp(-h * 2)) / 2; fly(k, i % 2, 515 + Math.cos(a) * v * d, 335 + Math.sin(a) * v * d, 7 + 13 * rnd(i + 3) + 8 * h, h + i, ease(h, 0, .15) * (1 - ease(h, life - .5, life)) * .95, 1); }
  if (front) { const u = ease(t, 1.8, 2.72); if (t > 1.7 && t < 2.8) fly(k, 0, mix(505, NOSE[0] - 8, u) + 10 * Math.sin(t * 5), mix(320, NOSE[1] + 14, u) - 96 * Math.sin(u * Math.PI), 13 - 5 * u, t * 2, ease(t, 1.7, 1.9) * (1 - ease(t, 2.68, 2.8)), 1); }
  SNEEZE.slice(0, 2).forEach(([a, much], j) => { const n = j ? 34 : 14; for (let i = front ? 1 : 0; i < n; i += 2) {
    const s = i + 50 + j * 60, h = t - a - .05 * rnd(s); if (h < 0 || t > BIG) continue; const side = rnd(s + 1) < .66 ? -1 : 1, x1 = NOSE[0] + side * (80 + (side < 0 ? 210 : 260) * rnd(s + 2)), floor = [470, 560, 640, 700][i % 4] + 20 * rnd(s + 3), u = 1 - Math.exp(-h * 2.1), y1 = mix(NOSE[1] + 14, floor, ease(h, .1, 1.1) ** 1.4) - 130 * much * Math.sin(Math.min(1, h / 1.1) * Math.PI), hopped = h > 1.1 ? 20 * Math.exp(-(h - 1.1) * 3) * Math.abs(Math.sin((h - 1.1) * 7)) : 0, w = inhale(t) * (1 - .25 * rnd(s + 4) * (1 - ease(t, BIG - .2, BIG - .03))), x = mix(NOSE[0] + (x1 - NOSE[0]) * u, NOSE[0] - 6, w), y = mix(y1 - hopped, NOSE[1] + 12, w) - 50 * Math.sin(w * Math.PI), size = (15 + 17 * rnd(s + 5)) * ease(h, 0, .3) * (1 - .72 * w); fly(k, i % 2, x, y, size, h * 1.5 * side + i + w * 5, (w > .5 ? 1 - ease(w, .8, .97) : Math.max(.0, clear(x, y, face))) * ease(h, 0, .06), 1); } });
  // The third: towards us, and through the room.
  for (let i = front ? 1 : 0; i < 120; i += 2) { const s = i + 300, h = t - BIG - .10 * rnd(s); if (h < 0) continue; const a = rnd(s + 1) * 6.283, u = 1 - Math.exp(-h * 2.6), r = (120 + 330 * rnd(s + 2)) * u, still = .35 + .65 * rnd(s + 7), go = ease(t, SWEEP - .02 + (1 - rnd(s + 6)) * .3, SWEEP + .55 + .3 * rnd(s + 5)) ** 1.5, fall = 95 * still * Math.max(0, h - .5) ** 1.1, x = NOSE[0] + Math.cos(a) * r * 1.1 + 12 * Math.sin(h * 1.4 + i) + go * 760, y = Math.min(NOSE[1] + Math.sin(a) * r * .9 + fall, 690 + 150 * rnd(s + 8)) - 150 * go * Math.sin(go * 2.6), size = (13 + 27 * rnd(s + 3) ** 2) * ease(h, 0, .22) * (front ? 1.15 : .8); if (t > 9) continue; fly(k, i % 2, x, y, size, h * (a > 3 ? 1 : -1) + i + go * 6, ease(h, 0, .05) * (1 - ease(t, 8.7, 9)) * clear(x, y, face), 1); }
  if (!front) for (let i = 0; i < 150; i++) { // the room fills up with it, and the tail sweeps it out
    const s = i + 900, u0 = (i + .5) / 150, r = 60 + 460 * Math.sqrt(u0), a = i * 2.39996, x0 = 367 + Math.cos(a) * r * .86, y0 = 380 + Math.sin(a) * r * 1.08, h = t - BIG - .02 - r / 1500; if (h < 0) continue;
    const e = 1 - Math.exp(-h * 5), go = ease(t, SWEEP - .95 + .9 * rnd(s + 1), SWEEP + .25 + .6 * rnd(s + 1)) ** 1.6, x = mix(NOSE[0], x0, e) + 7 * Math.sin(h * 1.6 + i) + go * 900, y = mix(NOSE[1], y0, e) + 6 * Math.cos(h * 1.4 + i) - 130 * Math.sin(go * 2.4); if (x > 820) continue;
    fly(k, i % 3 ? 1 : 0, x, y, (58 + 34 * rnd(s + 2)) * ease(h, 0, .4) * (1 - .45 * go), h * .5 * (i % 2 ? 1 : -1) + i + go * 4, 1, 1); }
  for (let i = front ? 1 : 0; i < 12; i += 2) { const h = t - BIG - .04 - .1 * rnd(i + 600), life = 2; if (h < 0 || h > life) continue; const a = -Math.PI * (.1 + .8 * rnd(i + 601)), v = 480 + 300 * rnd(i + 602), d = (1 - Math.exp(-h * 1.7)) / 1.7, x = 200 + 420 * rnd(i + 604) + Math.cos(a) * v * d + 30 * Math.sin(h * 3 + i), y = 560 + 60 * rnd(i + 605) + Math.sin(a) * v * d + 120 * h * h; fly(k, 2, x, y, 26 + 12 * rnd(i + 603), h * 2.2 + i, ease(h, 0, .08) * (1 - ease(h, life - .5, life)) * clear(x, y, [face[0], face[1], 90]), Math.cos(h * 3 + i)); }
}
const shots = (wide: number) => (wide < 1
  ? [[.95, 380, 420, 384], [2.7, 366, 410, 384], [BIG - .2, 360, 400, 384], [BIG + .4, 364, 390, 384], [7.5, 370, 420, 384], [END - 2, 366, 446, 384]]
  : [[.95, 380, 366, 630], [2.7, 378, 362, 636], [BIG - .15, 376, 358, 636], [BIG + .35, 370, 318, 654], [7.3, 370, 360, 654], [END - 2, 366, 380, 654]]);

export const minccino2 = quicker(young({
  end: END, top: 30, shots, quake: (t) => { const g = t - BIG; return g > 0 && g < .9 ? .5 * Math.exp(-g * 5) * ease(g, 0, .08) * (1 - ease(g, .5, .9)) : 0; }, voice: 572, bits: 3, programs: { land: LAND, him: HIM },
  land: (t, env) => ({ gust: env * (ring(t) * 1.1 + .25 * breath(t)), flap: env * (ring(t, .05) + .06 * Math.sin(t * 2.2)), hop: [env * SNEEZE.reduce((s, [a, h]) => s + h * Math.abs(Math.sin((t - a - .05) * 9)) * bump(t, a + .05, a + .1, a + .3, a + .5 + .35 * h), 0), env * SNEEZE.reduce((s, [a, h]) => s + h * Math.abs(Math.sin((t - a - .09) * 8)) * bump(t, a + .09, a + .16, a + .4, a + .6 + .3 * h), 0)], stool: env * (.5 * breath(t) + land.reduce((s, a, i) => s + SNEEZE[i][1] * bump(t, a - .02, a + .06, a + .1, a + .4), 0)), white: white(t) * env }),
  draw: (k, t, { env, over, put }) => {
    dust(k, t, false); put(); const b = breath(t), o = out(t), sniff = .18 * Math.sin(t * 15) * bump(t, 2.5, 2.6, 2.75, 2.95), hit = land.reduce((s, a, i) => s + SNEEZE[i][1] * bump(t, a - .02, a + .07, a + .11, a + .38), 0), turnt = bump(t, SWEEP - .5, SWEEP - .1, SWEEP - .04, SWEEP + .2);
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: FOOT, pose: [FOOT[0] + env * 20 * bump(t, BIG, BIG + .4, BIG + .5, BIG + .9), FOOT[1] - jump(t) * env, 1, env * (.16 * bump(t, BIG + .02, BIG + .25, BIG + .5, BIG + .85))], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, tail: wag(t) * env, tilt: env * (.24 * b - .26 * o + sniff * .3 + .08 * turnt), ears: env * (-.20 * b + .42 * o + .10 * hit + sniff), puff: env * (.07 * b - .09 * o - .10 * hit + .02 * Math.sin(t * 2)), lean: env * (.55 * b - .5 * o + .4 * turnt - .35 * bump(t, SWEEP, SWEEP + .2, SWEEP + .35, SWEEP + .9) + .10 * Math.sin((t - 1.15) * 7.4) * bump(t, 1.1, 1.4, 2.2, 2.55)), white: white(t) * env * .8 });
    dust(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const brush = (a: number, long: number, how: number) => wind(a, long, { kind: "highpass", tone: [[0, 2800], [.4, 4400], [1, 3000]], loud: [[.3, how]] }), pling = (a: number, f: number, how: number) => { thud(a, f, f * .998, .5, how); thud(a, f * 3, f * 2.99, .15, how * .25); };
    say(572, 1, .45, 1); for (let i = 0; i < 4; i++) { brush(1.2 + i * .3, .26, .12); pling(1.25 + i * .3, [659, 784, 880, 1047][i], .06); }
    SNEEZE.forEach(([a, h], i) => { const long = h === 1 ? 1.15 : .62; wind(a - long, long, { tone: [[0, 500], [1, 1300 + 500 * h]], loud: [[.85, .20 * h + .08], [.95, .02]], q: 1.2 }); say(572, a - .02, .45 + .25 * h, 1.28 - .08 * i); wind(a, .5 + .9 * h, { kind: "lowpass", tone: [[0, 3800], [1, 300]], loud: [[.05, .62 * h], [.35, .18 * h]] }); thud(a + .01, 130, 50, .2 + .2 * h, .7 * h); for (let j = 0; j < 3 + 4 * i; j++) pling(a + .15 + j * .07, 700 + 900 * rnd(j + i * 9), .035); thud(land[i], 160, 80, .12, .4 * h); });
    brush(6.4, 1.7, .10); wind(SWEEP - .05, .9, { tone: [[0, 600], [.4, 2200], [1, 900]], loud: [[.3, .42]], q: .7, pan: [0, .8] }); brush(SWEEP - .02, .8, .2); [784, 988, 1175].forEach((f, i) => pling(8.75 + i * .1, f, .07)); say(572, 8.85, .35, 1.06);
  },
}), 1.1, 2.8, 0.35);
