// Crocalor, Paldea Evolved 202. What it wears on its head is an egg of fire, and when it sings, the egg hops. Here the whole greengrocer's hops with it: the apples and the peach on the floor first, then the crates. Faster, until it sings out loud: the crown burns up to the ceiling, the fruit flies through it and is roasted golden. Then everything comes down where it lay, one after the other, in time.
// The fruit is the card's own, and the fire is painted like its crown: flat, with a red line round it and yellow diamonds.
import { bump, ease, mix, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, quicker } from "./hand";
import { burns, FIRES, MOST, type Blob } from "./skeledirgeEx";
import { CARD, fly, young } from "./young";

const END = 11, MID = [350, 260], SONG = 6.05, FALL = 7.3;
/** The beats, and how high they hop on each. */
const BEATS: number[][] = [[1.2, 30], [1.75, 46], [2.3, 58], [2.85, 68], [3.4, 76], [3.9, 82], [4.3, 70], [4.65, 62], [4.95, 54], [5.2, 44], [5.42, 34], [5.6, 24]], NEXT = BEATS.map(([at], i) => (BEATS[i + 1]?.[0] ?? 5.76) - at);
/** The three on the floor: the piece, where they lie, how large, and when they are back. */
const FLOOR = [[0, 101.5, 263.5, 34, 8.22], [1, 137, 336.5, 33, 8.5], [3, 84, 629, 38, 7.95]];
const beat = (t: number) => { for (let i = BEATS.length - 1; i >= 0; i--) { const g = (t - BEATS[i][0]) / NEXT[i]; if (g >= 0) return g < 1 ? [g, BEATS[i][1], i] : [0, 0, i]; } return [0, 0, -1]; };
const hop = (t: number) => { const [g, h] = beat(t); return 4 * g * (1 - g) * h; };
/** The push it gives itself on each beat. */
const push = (t: number) => BEATS.reduce((s, [at, h]) => s + (.35 + h / 110) * bump(t, at - .05, at + .05, at + .08, at + .3), 0);
const fire = (t: number) => .10 * push(t) * ease(t, 1.1, 2.6) + bump(t, SONG, SONG + .3, FALL - .35, FALL + .5);
const LAND = landOf(CARD, 30, "uniform vec4 warm; uniform float push, grand; uniform vec4 lie[3]; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  /* What lies in the crates hops too, each on its own; it goes through them as a wave. */
  vec2 q=p, n=floor(p/vec2(44.,40.)), m=(n+.5)*vec2(44.,40.); float crates=smoothstep(452.,486.,p.x)*smoothstep(150.,210.,p.y)*smoothstep(620.,560.,p.y-(p.x-500.)*.4), bag=round_(p,vec2(305.,455.),vec2(120.,90.)); float wave=sin(T*11.-p.x*.03-p.y*.02); q.y+=(crates+bag)*(push*3.2+grand*3.5)*wave*(.5+.5*h1(n))*round_(p,m,vec2(27.,25.));
  vec3 c=land(q); for(int i=0;i<3;i++){ vec4 l=lie[i]; vec2 d=(p-l.xy-vec2(-5.-l.w*.25,l.z*.55))/vec2(l.z*1.02,l.z*.62); c*=1.-.42*(1.-.55*clamp(l.w/90.,0.,1.))*env*smoothstep(1.05,.75,length(d)); }
  vec2 g=(p-warm.xy)/vec2(330.,260.); float w=warm.z*exp(-dot(g,g)*1.2); c=mix(c,c*vec3(.72,.66,.78),warm.w); c+=(c*.55+vec3(.15,.06,0.))*w;
  float sun=ns(vec2(p.x*.008+p.y*.004+T*.12,p.y*.005-T*.05)); return c*(1.+env*(smoothstep(.45,.85,sun)*.14-.03));`, "vec3(.05,.12,.13)", false);
const HIM: Shader = figureOf([130, 94, 410, 328], "uniform vec4 warm; uniform float push, egg, kickk, wave;", `
  p.y+=push*8.*smoothstep(420.,300.,b.y)-egg*.10; float crown=round_(b,vec2(437.,215.),vec2(125.,92.)); p.x+=crown*(sin(T*8.+b.y*.08)*2.2+sin(T*12.+b.x*.12)*1.2)*env*(1.+wave); p+=crown*(b-vec2(440.,226.))*vec2(.05,.08)*wave;
  float e=smoothstep(168.,140.,b.y)*smoothstep(372.,392.,b.x)*smoothstep(506.,486.,b.x); p.y-=e*egg; p=turn(p,vec2(300.,260.),-.045*push*smoothstep(330.,420.,b.x));
  float leg=smoothstep(345.,395.,b.y)*smoothstep(380.,360.,b.x); p=turn(p,vec2(350.,340.),leg*(.10*sin(T*4.2)*env+.24*kickk)); float arm=round_(b,vec2(385.,330.),vec2(62.,72.)); p=turn(p,vec2(345.,270.),arm*(.06*sin(T*4.2+1.4)*env-.24*kickk));
  float t=smoothstep(215.,185.,b.x)*smoothstep(190.,165.,b.y); p=turn(p,vec2(205.,190.),t*(.09*sin(T*3.1)*env-.16*kickk));`, `
  vec2 z=(w-vec2(440.,120.))/vec2(330.,260.); c.rgb=mix(c.rgb,c.rgb*vec3(.86,.80,.88),warm.w); c.rgb+=(c.rgb*.20+vec3(.08,.03,0.))*warm.z*exp(-dot(z,z)*1.2);`);
const shots = (wide: number) => (wide < 1
  ? [[.95, 290, 400, 380], [2.3, 262, 430, 384], [3.9, 266, 430, 384], [5.6, 320, 400, 376], [SONG + .3, 330, 400, 384], [FALL, 320, 410, 384], [8.3, 270, 440, 384], [END - 2, 366, 446, 384]]
  : [[.95, 350, 262, 610], [2.3, 340, 270, 640], [3.9, 360, 250, 640], [5.6, 380, 232, 590], [SONG + .3, 368, 216, 652], [FALL, 367, 220, 654], [8.3, 366, 300, 654], [END - 2, 366, 320, 654]]);
const quake = (t: number) => (t > SONG ? .8 * Math.exp(-(t - SONG) * 2.2) * ease(t, SONG, SONG + .08) : 0) + FLOOR.reduce((s, [, , , , at]) => s + (t > at && t < at + .9 ? .16 * Math.exp(-(t - at) * 6) * ease(t, at, at + .08) * (1 - ease(t, at + .5, at + .9)) : 0), 0);

/** Where the piece that lies at x, y is: how high, how far from its place, how warm. */
function high(t: number, i: number, x: number, y: number, back: number) {
  if (t < SONG) return [x, y - hop(t) * (1 - .18 * i), beat(t)[0], 0];
  const g = (t - SONG) / (back - SONG), tx = [240, 335, 150][i], ty = [100, 84, 128][i]; if (g >= 1) { const h = (t - back) / .3; return [x, y - (h < 1 ? 4 * h * (1 - h) * 13 : 0), 0, 0]; }
  const up = ease(g, 0, .34), down = Math.max(0, (g - .56) / .44), d = down * down; return [mix(mix(x, tx, up), x, ease(g, .5, .9)), mix(mix(y, ty, 1 - (1 - Math.min(1, g / .36)) ** 2.4) + 10 * Math.sin(g * 9), y, d), 0, bump(g, .2, .4, .66, .98)];
}
const round = (x: number, y: number, cx: number, cy: number, r: number): [number, number] => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, n = (d ** 4 + r ** 4) ** .25 / d; return d > r * 2.2 ? [x, y] : [cx + dx * n, cy + dy * n]; };
const gold = (w: number) => [1 + .22 * w, 1 - .04 * w, 1 - .36 * w];
function fruit(k: Kit, t: number, front: boolean) {
  k.clear(); if (front) FLOOR.forEach(([kind, x, y, size, back], i) => { const [fx, fy, , warm] = high(t, i, x, y, back), air = Math.max(0, y - fy); fly(k, kind, fx, fy, size, (t > SONG && t < back ? Math.sin((t - SONG) / (back - SONG) * Math.PI) * (i % 2 ? -.9 : .9) : 0) + .0016 * air * Math.sin(t * 5 + i), 1, 1, gold(warm)); });
  // Those out of the crates and the bag go up with them, and back in.
  for (let i = front ? 0 : 1; i < 20; i += 2) {
    const left = rnd(i + 20) < .35, x0 = left ? 240 + 120 * rnd(i + 21) : 500 + 170 * rnd(i + 21), y0 = left ? 410 + 70 * rnd(i + 22) : 260 + 250 * rnd(i + 22), at = SONG + .05 + .35 * rnd(i + 23), life = 1.25 + .45 * rnd(i + 24), g = (t - at) / life; if (g < 0 || g > 1) continue;
    // They go round its face and round the egg, not over them.
    const [x, y] = round(...round(x0 + (rnd(i + 25) - .5) * 220 * Math.sin(g * Math.PI), y0 - (y0 - 40 - 130 * rnd(i + 26)) * (1 - (2 * g - 1) ** 2), 455, 272, 118), 440, 122, 74), a = ease(g, 0, .025) * (1 - ease(g, .975, 1)); fly(k, [2, 2, 3, 1, 0][i % 5], x, y, (24 + 9 * rnd(i + 27)) * (front ? 1.1 : .9) * (.45 + .55 * bump(g, 0, .1, .9, 1)), i + g * 5 * (rnd(i + 28) - .5), a, 1, gold(bump(g, .25, .5, .7, 1)));
  }
  // Bits of peel jump off the floor where they land.
  if (front) FLOOR.forEach(([, x, y, size, back], n) => { [...BEATS.map(([at, h]) => [at, h / 90]), [back, 1]].forEach(([at, how], j) => { const g = t - at; if (g < 0 || g > .5) return; for (let i = 0; i < 4; i++) { const s = n * 50 + j * 9 + i, a = rnd(s) * Math.PI; fly(k, 4, x + Math.cos(a) * (size + 90 * how * g), y + size * .7 - Math.sin(a) * 150 * how * g + 330 * g * g, 4.5 * (.6 + .6 * rnd(s + 1)) * ease(g, 0, .05), s + g * 8, 1 - ease(g, .3, .5)); } }); });
}

export const crocalor2 = quicker(young({
  end: END, top: 30, shots, quake, voice: 910, bits: 7, programs: { land: LAND, him: HIM, fires: FIRES }, land: (t, env) => { const f = Math.min(1, fire(t)); return { warm: [440, 120, f * env * (.92 + .08 * Math.sin(t * 23)), env * bump(t, 4.6, 5.9, FALL - .2, FALL + .8)], push: push(t) * env, grand: env * bump(t, SONG, SONG + .15, FALL, FALL + .6), "lie[0]": FLOOR.flatMap(([, x, y, size, back], i) => { const h = y - high(t, i, x, y, back)[1]; return [x, y, size, Math.max(0, h)]; }) }; },
  draw: (k, t, { env, over, put }) => {
    const f = fire(t), p = push(t); fruit(k, t, false); put(); over();
    const blobs: Blob[] = []; if (f > .02) { burns(blobs, t, 440, 205, 16, 56 * Math.min(1, f) * (f < .3 ? .9 : 1), 210, 60 + 190 * f, 3, 1.5); burns(blobs, t, 440, 190, 13, 62 * ease(f, .35, 1), 310, 210 * f, 40, 1.7); }
    if (blobs.length) { const L = blobs.slice(0, MOST); k.quad(k.programs.fires, { res: k.res, cam: k.cam, box: [30, 30, 704, 420], T: t, alpha: env, open: 0, many: L.length, wall: 1e5, grown: 1, "B[0]": [...L.flat(), ...Array((MOST - L.length) * 4).fill(0)] }); }
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, warm: [440, 120, Math.min(1, f) * env, env * bump(t, 4.6, 5.9, FALL - .2, FALL + .8)], push: env * (p - 1.2 * bump(t, SONG - .22, SONG - .06, SONG - .02, SONG + .05)), egg: env * (t < SONG ? hop(t) * .24 : 26 * bump(t, SONG, SONG + .14, SONG + .5, FALL)), kickk: env * (p * .7 + 1.2 * bump(t, SONG, SONG + .15, SONG + .6, FALL + .2)), wave: env * (.5 * p + 1.5 * bump(t, SONG, SONG + .2, FALL - .2, FALL + .5)) });
    fruit(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    BEATS.forEach(([at, h], i) => { thud(at, 200 - 4 * i, 90, .13, .3 + h / 200); thud(at + .01, 330 + (i % 3) * 50, 200, .06, .16); if (i < 6) say(910, at, .32, [.94, 1, 1.06, .94, 1, 1.12][i]); else if (i === 6) say(910, at, .5, 1.1); });
    wind(4.3, 1.8, { kind: "lowpass", tone: [[0, 250], [1, 1100]], loud: [[.9, .4]] }); say(910, SONG, 1, 1.02); thud(SONG + .02, 120, 40, .8, .9); wind(SONG, 1.9, { deep: true, kind: "lowpass", tone: [[0, 300], [.15, 1500], [.7, 700], [1, 200]], loud: [[.08, 1], [.6, .6]] }); wind(SONG, 1.9, { kind: "bandpass", tone: [[0, 700], [.2, 1700], [1, 500]], loud: [[.1, .4], [.6, .2]], q: .6 });
    for (let i = 0; i < 9; i++) thud(FALL + .1 + .09 * i + .03 * rnd(i), 230 + 90 * rnd(i + 2), 110, .1, .28); FLOOR.forEach(([, , , , at], i) => { thud(at, 190 - 20 * i, 80, .17, .6); thud(at + .3, 210, 110, .09, .25); }); say(910, 8.62, .4, 1.04);
  },
}), 1.0, 5.0, 1.0);
