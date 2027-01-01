// Bulbasaur, Mega Evolution 133. In the painting it runs through the dark with its vines flung wide, and round it the night is all coloured strokes. The garden goes out; and wherever the end of a vine strikes, one of these painted strokes lights up and the light runs along it. First with the vine on the left, then with the other on the right, and at last a great leap with both of them whirling, and every flower below comes on.
// When which part of the painting lights up is written in when.webp.
import { bump, ease, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";
import { EDGE, flat, LEFT, RIGHT, swing, vineOf } from "./vines";

const END = 11.5, MID = [405, 400], DRAW = 2.95, LEAP = 5.35, FULL = 6.35;
const LAND = landOf(CARD, 30, "uniform sampler2D W; uniform float dark_, blow, clock;", `
  /* The swirls of the night turn a little, the flowers below nod. */
  float in_=smoothstep(30.,110.,p.x)*smoothstep(704.,620.,p.x)*smoothstep(30.,110.,p.y); vec2 q=p; float sky=in_*smoothstep(660.,560.,p.y), low=smoothstep(620.,760.,p.y)*smoothstep(872.,800.,p.y);
  float born=texture(W,(p-30.)/vec2(674.,842.))  .r*4.5+2.95+(h1(gl_FragCoord.xy)-.5)*.02, g=clock-born, live=exp(-max(g,0.)*2.2)*step(0.,g)*dark_;
  q+=sky*vec2(5.*sin(p.y*.016+T*1.1),4.*cos(p.x*.014+T*.9))*(env+blow*1.6+live*1.6); q.x+=low*in_*(4.*sin(T*1.5+p.y*.02+p.x*.01)*env+9.*(blow+live)*sin(T*4.+p.x*.02));
  vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15)); vec3 deep=c*c*vec3(.05,.06,.10)+vec3(.004,.004,.014)+vec3(.012,.016,.05)*l;
  float on=smoothstep(0.,mix(1.5,.28,smoothstep(.05,.22,l)),g), flash=on*live; vec3 fresh=c+c*flash*.32+vec3(1.,.55,.45)*flash*smoothstep(.12,.55,l)*.16; return mix(c,mix(deep,fresh,on),dark_);`, "vec3(.07,.07,.12)");
const HIM: Shader = figureOf([271.2, 283.1, 262.9, 230], "uniform float run_, nod, seed, night, stretch;", `
  float hind=smoothstep(352.,332.,b.x)*smoothstep(425.,462.,b.y), mid_=smoothstep(345.,362.,b.x)*smoothstep(430.,412.,b.x)*smoothstep(470.,488.,b.y), fore=smoothstep(480.,500.,b.x)*smoothstep(385.,402.,b.y), paw=round_(b,vec2(425.,430.),vec2(44.,48.))*step(b.x,470.);
  p=turn(p,vec2(338.,436.),hind*run_*.55); p.x-=mid_*run_*15.; p=turn(p,vec2(486.,412.),-fore*run_*.34); p.y-=paw*run_*7.; p.x+=paw*run_*5.;
  float bulb=smoothstep(405.,360.,b.x)*smoothstep(430.,380.,b.y); p.y-=bulb*(385.-min(b.y,385.))*seed; p.x-=bulb*seed*(345.-b.x)*.5; float head=smoothstep(385.,425.,b.x)*smoothstep(412.,384.,b.y); p=turn(p,vec2(402.,392.),head*(nod+.018*sin(T*2.1)*env)); p.x+=(b.x-400.)*stretch; p.y-=(b.y-420.)*stretch*.8;`, `
  float l=dot(c.rgb,vec3(.3,.55,.15)); vec3 deep=mix(c.rgb*vec3(.20,.30,.38),c.rgb,smoothstep(.62,.88,l)); c.rgb=mix(c.rgb,deep,night*.86);`);

/** How far each vine has swung. The great leap takes both once round, and once round is where they were. */
const turnL = path([[0, 0], [2.45, 0], [2.9, .42], [3.3, -1.1], [3.62, -2.0], [4.1, -1.3], [4.62, -.2], [5.1, .45], [LEAP, .5], [5.7, -1.7], [6.05, -4.2], [6.45, -6.1], [6.8, -6.5], [7.2, -6.2832], [END, -6.2832]]);
const turnR = path([[0, 0], [3.2, 0], [3.65, -.5], [4.05, .9], [4.4, 1.75], [4.8, 1.1], [5.15, -.35], [LEAP, -.45], [5.7, 1.6], [6.05, 4.1], [6.45, 6.05], [6.8, 6.5], [7.2, 6.2832], [END, 6.2832]]);
/** The leaps: where its body is. */
const at = path([[0, 0, 0], [2.6, 0, 0], [2.88, -6, 22], [3.25, -52, -64], [3.62, -66, 12], [3.72, -64, 20], [4.1, 40, -66], [4.5, 62, 12], [4.62, 60, 22], [5.1, 6, 30], [LEAP, 0, 34], [5.8, 2, -86], [6.3, 6, -92], [6.85, 4, 8], [7, 2, 16], [7.5, 0, -6], [8, 0, 0], [END, 0, 0]]);
const shape = (rest: [number, number][], turn: (t: number) => number[], t: number, side: number) => {
  const env = ease(t, .95, 1.6) * (1 - ease(t, 8.6, 9.3)), [x, y] = at(t), round = t > 7.75;
  return swing(rest, [x, y], (f) => (round ? 0 : turn(t - .17 * f)[0] + (turn(t - .17 * f)[0] - turn(t - .17 * f - .12)[0]) * -.28 * f) + env * (.075 * Math.sin(t * 1.9 - f * 3.4 + side) * f + .03 * Math.sin(t * 2.7 - f * 6 + side)));
};
const tip = (rest: [number, number][], turn: (t: number) => number[], t: number, side: number) => shape(rest, turn, t, side)[26];
const night = (t: number) => ease(t, 1.5, 2.6) * (1 - ease(t, 7.75, 8.3));
const shots = (wide: number) => (wide < 1
  ? [[.95, 372, 400, 384], [2.6, 380, 400, 384], [3.5, 300, 380, 384], [4.4, 440, 390, 384], [LEAP, 390, 410, 384], [6.2, 390, 340, 384], [7.2, 382, 410, 384], [END - 2, 366, 446, 384]]
  : [[.95, 380, 340, 640], [2.6, 380, 340, 644], [3.6, 372, 338, 654], [4.5, 372, 360, 654], [LEAP, 372, 350, 654], [6.1, 370, 262, 654], [7, 370, 330, 654], [END - 2, 366, 372, 654]]);
function petals(k: Kit, t: number, front: boolean) {
  k.clear(); const [bx, by] = at(t), face = [480 + bx, 345 + by, 62];
  for (let i = front ? 1 : 0; i < 120; i += 2) { // loosened by the ends of the vines
    const left = i % 4 < 2, born = (left ? DRAW : DRAW + .82) + (i / 120) * 3.4, h = t - born, life = 1.3 + rnd(i + 90); if (h < 0 || h > life) continue; const [x0, y0] = left ? tip(LEFT, turnL, born, 0) : tip(RIGHT, turnR, born, 2), a = rnd(i + 91) * 6.283, v = 50 + 130 * rnd(i + 92), d = (1 - Math.exp(-h * 2.2)) / 2.2, x = x0 + Math.cos(a) * v * d - 24 * h, y = y0 + Math.sin(a) * v * d + 34 * h * h; fly(k, i % 3 === 0 ? 1 : 0, x, y, (9 + 15 * rnd(i + 93)) * (front ? 1.2 : .85), a + h * (1.6 + rnd(i + 94)), ease(h, 0, .15) * (1 - ease(h, life - .5, life)) * clear(x, y, face), Math.cos(h * 3 + i)); }
  for (let i = front ? 1 : 0; i < 90; i += 2) { // and with the great leap the whole air is full of them
    const h = t - FULL - .5 * rnd(i + 200), life = 1.5 + 1.1 * rnd(i + 201); if (h < 0 || h > life) continue; const a = rnd(i + 202) * 6.283, r = 70 + 420 * (1 - Math.exp(-h * 1.5)) * (.35 + .65 * rnd(i + 203)), x = 405 + Math.cos(a + h * .55) * r, y = 320 + Math.sin(a + h * .55) * r * .9 + 26 * h * h; fly(k, i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0, x, y, (i % 7 === 0 ? 22 : 13) + 17 * rnd(i + 204) * (front ? 1.3 : 1), a + h * 1.3, ease(h, 0, .2) * (1 - ease(h, life - .7, life)) * clear(x, y, face), Math.cos(h * 2.2 + i)); }
}

export const bulbasaur133 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 1, bits: 3, more: { vines: 6, when: 7 }, programs: { land: LAND, him: HIM, left: vineOf(0, 3), right: vineOf(1, 3), edge: vineOf(2, 3) },
  land: (t, env) => ({ W: 7, clock: t, dark_: night(t) * env, blow: env * (bump(t, 3.1, 3.4, 3.6, 4.2) + bump(t, 3.9, 4.2, 4.5, 5) + 1.6 * bump(t, 5.6, 6.2, 6.8, 7.9)) * .6 }),
  draw: (k, t, { env, over, put }) => {
    const n = night(t) * env, more = { F: 6, res: k.res, cam: k.cam, pulse: [0, 0, .1, 0] }, [x, y] = at(t), [x1, y1] = at(t - .05);
    over(); k.net(k.programs.edge, { ...more, night: n * (1 - ease(t, FULL + .1, FULL + .5)), "V[0]": flat(swing(EDGE, [0, 0], (f) => env * .02 * Math.sin(t * 1.4 + f * 4))) });
    petals(k, t, false); put(); const mine = n * (1 - .55 * ease(t, 3.2, 5.2)) * (1 - ease(t, FULL - .2, FULL + .3)), wet = (a: number) => [1, 1.1 * env * bump(t, a - .25, a + .1, 7, 7.7), .045, 0];
    over(); k.net(k.programs.left, { ...more, night: mine, pulse: wet(DRAW), "V[0]": flat(shape(LEFT, turnL, t, 0)) }); over(); k.net(k.programs.right, { ...more, night: mine, pulse: wet(DRAW + .82), "V[0]": flat(shape(RIGHT, turnR, t, 2)) });
    const down = bump(t, 2.6, 2.84, 2.9, 3.05) + bump(t, 3.56, 3.68, 3.72, 3.9) + bump(t, 4.45, 4.6, 4.66, 4.8) + 1.25 * bump(t, 4.9, 5.24, LEAP, LEAP + .18) + bump(t, 6.85, 6.97, 7.02, 7.3), up = bump(t, 2.95, 3.12, 3.25, 3.5) + bump(t, 3.78, 3.96, 4.1, 4.4) + 1.3 * bump(t, LEAP, LEAP + .25, 5.9, 6.5);
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [MID[0] + x, MID[1] + y, 1, env * Math.max(-.22, Math.min(.22, (y - y1) * .010))], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, night: mine, run_: env * (1.05 * down - .75 * up + .10 * Math.sin(t * 2.4)), nod: env * (-.10 * up + .08 * down + .012 * (x - x1)), seed: env * (.10 * up - .11 * down + .012 * Math.sin(t * 2.2)), stretch: env * (.05 * up - .05 * down) });
    petals(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const swish = (a: number, long: number, how: number, from: number, to: number) => wind(a, long, { tone: [[0, 400], [.5, 1500], [1, 600]], loud: [[.5, how]], q: .8, pan: [from, to] }), bell = (a: number, f: number, how: number) => { thud(a, f, f * .998, .8, how); thud(a, f * 2.01, f * 2, .4, how * .3); };
    wind(1.4, 1.5, { deep: true, kind: "lowpass", tone: [[0, 700], [1, 160]], loud: [[.4, .42]] }); say(1, 2.55, .5, 1); swish(2.9, .8, .34, .1, -.7); swish(3.85, .75, .34, -.1, .7); [2.9, 3.74, 4.6, 6.95].forEach((a, i) => thud(a, 140, 60, .18, i === 3 ? .55 : .35)); [392, 494, 587, 659, 784, 880, 988, 1175].forEach((f, i) => bell(DRAW + .1 + i * .27, f, .05));
    say(1, LEAP - .05, .65, 1.08); swish(LEAP, .9, .45, -.6, .6); swish(5.8, .9, .45, .6, -.6); wind(FULL - .1, 1.9, { kind: "lowpass", tone: [[0, 500], [.35, 2400], [1, 300]], loud: [[.3, .5]] }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(FULL + i * .1, f, .07)); say(1, 7.9, .4, 1.04);
  },
});
