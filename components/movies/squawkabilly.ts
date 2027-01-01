// Squawkabilly ex, Paldea Evolved 264. Every colour is a flock, and every flock has something to say. The white ones shout, the yellow ones shout back, then the blue ones, faster and faster, until all of them shout at once and nobody hears a word.
// The big green one has seen enough. It fills itself with air until it is dark under it, and says it once. The roofs ripple, and everybody is gone. Then it is very quiet. One small feather comes down. And one after the other they drop back to where they sat, and nobody says a word.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 12.8, CALL = 6.05, FEATHER = [6.95, 8.75];
/** Who is blown where, and when it is back again. The big two stay. */
const GONE_: Record<number, number[]> = { 0: [-330, -250, 1.1, 8.55], 1: [-420, -260, -2.2, 8.85], 2: [-380, -330, 2.4, 9.1], 3: [-170, 60, -1.6, 9.45], 4: [330, 190, 2, 9.75], 5: [-300, 330, -1.9, 9.3], 6: [-230, -60, -2, 9.55], 7: [-260, 20, 2.1, 9.7] };
const blownOff = (t: number, who: number, dist: number): number[] => {
  const g = GONE_[who]; if (!g) return [0, 0, 0, 0]; const from = CALL + .05 + dist / 1900, h = t - from, back = g[3]; if (h <= 0) return [0, 0, 0, 0];
  if (t < back - .6) { const s = (1 - Math.exp(-h * 1.5)) * 1.9; return [g[0] * s, g[1] * s * 1.1 + (g[1] > 0 ? 0 : 60 * h * h), g[2] * s * 1.3, h > 1.5 ? 1 : 0]; }
  const u = Math.min(1, (t - back + .6) / .6), y = -430 * (1 - u * u), b = Math.max(0, t - back), hop = b < .42 ? -26 * 4 * (b / .42) * (1 - b / .42) : b < .68 ? -8 * 4 * ((b - .42) / .26) * (1 - (b - .42) / .26) : 0; return [who === 4 ? 0 : -18 * (1 - u), (who === 4 || who === 5 ? -y * .55 : y) + hop, (1 - u) * .5 * Math.sign(g[2]), 0]; };
const landed = (t: number, who: number) => { const g = GONE_[who]; return g ? bump(t, g[3] - .02, g[3] + .05, g[3] + .08, g[3] + .3) : 0; }, shade = (t: number) => ease(t, 5.05, CALL - .15) * (1 - ease(t, CALL, CALL + .18));
const LAND = landOf(CARD, 30, "uniform float ring, loud, shade, blow;", `
  vec2 r=p-vec2(325.,232.); float d=length(r)+1., w=exp(-pow((d-ring)/38.,2.))-.6*exp(-pow((d-ring+80.)/38.,2.)); vec2 e=min(p-30.,vec2(704.,872.)-p); w*=loud*smoothstep(0.,60.,min(e.x,e.y))*step(0.,ring); float roof=smoothstep(330.,365.,p.y); vec2 q=p-r/d*(13.+9.*roof)*w; /* the clouds are blown apart too, and come back slowly */ float sky=smoothstep(345.,300.,p.y)*smoothstep(0.,70.,min(e.x,p.y-30.)); q.x-=sign(p.x-400.)*sky*blow*(34.+16.*sin(p.y*.02)); vec3 c=land(q); c=mix(c,c*vec3(.24,.28,.52),shade*(1.-.45*smoothstep(330.,90.,d))); c+=vec3(.16,.15,.12)*max(0.,w)*.9; return c;`, "vec3(.12,.66,.92)");
/** One of them: cut out of the painting by its own box, standing on its own feet. */
const BIRD = figureOf([0, 0, 1, 1], "uniform vec4 box, uv; uniform vec2 foot; uniform float who, wing, puff, ruffle, tilt, shade;", `
  p=box.xy+a*box.zw; b=p; own=b; u=uv.xy+a*uv.zw; float k=clamp((foot.y-b.y)/box.w,0.,1.); vec2 c=vec2(foot.x,foot.y-box.w*.52);
  p+=(p-c)*puff*vec2(1.,.55)*smoothstep(0.,.25,k)*(1.-smoothstep(.62,.9,k)*.75); p.x+=tilt*box.w*k*k; p.y+=abs(tilt)*box.w*.10*k*k; p.x+=ruffle*2.2*sin(T*31.+b.y*.16)*smoothstep(.35,1.,k);
  if(who==0.){ float s=b.x<98.?-1.:1.; vec2 j=vec2(98.+s*12.,252.); float n=smoothstep(4.,24.,abs(b.x-98.))*smoothstep(262.,240.,b.y); p=turn(p,j,s*wing*n); }
  if(who==1.){ float n=smoothstep(214.,230.,b.x)*smoothstep(318.,300.,b.y); p=turn(p,vec2(222.,308.),wing*.55*n); }
  if(who==5.){ float n=smoothstep(262.,246.,b.x)*smoothstep(500.,512.,b.y); p=turn(p,vec2(264.,545.),-wing*.45*n); }
  if(who==8.){ float n=smoothstep(330.,300.,b.x)*smoothstep(255.,285.,b.y); p=turn(p,vec2(350.,262.),wing*.30*n); float m=smoothstep(480.,530.,b.x)*smoothstep(330.,300.,b.y); p=turn(p,vec2(460.,250.),-wing*.22*m); }
  if(who==9.){ float n=smoothstep(600.,566.,b.x)*smoothstep(180.,205.,b.y); p=turn(p,vec2(606.,205.),wing*.24*n); }`, `
  if(who==8.&&(own.x<297.||own.x>547.||(own.x>520.&&own.y<243.))) c.a=0.; if(who==9.&&own.x<546.&&own.y>243.) c.a=0.; if(who==2.&&(own.x>=297.||own.y>333.5)) c.a=0.; if(who==1.&&own.x>257.&&own.y<334.) c.a=0.; c.rgb*=mix(vec3(1.),vec3(.30,.34,.60),shade);`);
const HIM = [37.31, 37.69, 666.54, 826.92];
/** who it is, its box on the card, its feet, when it is its flock's turn (0 white, 1 yellow, 2 blue, 3 the two big ones). */
const BIRDS: { who: number; box: number[]; foot: number[]; flock: number; late: number }[] = [
  { who: 9, box: [522, 37.7, 181.8, 245], foot: [620, 281], flock: 3, late: .1 }, { who: 6, box: [55, 434, 40, 57], foot: [76, 487], flock: 0, late: .07 }, { who: 7, box: [96, 434, 42, 57], foot: [118, 487], flock: 0, late: .14 }, { who: 3, box: [38, 524, 30, 44], foot: [52, 566], flock: 2, late: .12 },
  { who: 2, box: [250, 292, 50, 56], foot: [276, 340], flock: 1, late: .1 }, { who: 1, box: [160, 250, 108, 98], foot: [206, 342], flock: 1, late: 0 }, { who: 0, box: [37.4, 200, 128, 130], foot: [98, 300], flock: 0, late: 0 }, { who: 5, box: [234, 432, 98, 160], foot: [286, 586], flock: 2, late: 0 }, { who: 4, box: [308, 778, 68, 86], foot: [340, 860], flock: 2, late: .2 }, { who: 8, box: [294, 100, 276, 302], foot: [400, 368], flock: 3, late: 0 }];
/** Whose turn it is, and when: always a little sooner than one expects. */
const TURNS: number[][] = (() => { const out: number[][] = []; let t = 1.3, gap = .56; for (let i = 0; t < 4.75; i++) { out.push([t, i % 3]); t += gap; gap = Math.max(.15, gap * .86); } return out; })();
const calls = (t: number, flock: number, late: number) => Math.min(1.25, TURNS.reduce((s, [a, f]) => s + (f === flock ? bump(t, a + late - .02, a + late + .07, a + late + .13, a + late + .32) : 0), 0) + (flock < 3 ? bump(t, 4.6, 4.85, 5.25, 5.5) * (.55 + .45 * Math.sin(t * 24 + flock * 2 + late * 9)) : 0));
const full = (t: number) => ease(t, 4.95, CALL - .12) * (1 - ease(t, CALL - .02, CALL + .16)), loud = (t: number) => bump(t, CALL - .02, CALL + .1, CALL + .55, CALL + .9);
const fall = path([[FEATHER[0], 330, 30], [7.25, 372, 96], [7.55, 300, 150], [7.85, 388, 212], [8.15, 312, 262], [8.45, 362, 318], [FEATHER[1], 330, 352]]);
function feathers(k: Kit, t: number) {
  k.clear(); for (let i = 0; i < 110; i++) { const h = t - CALL - .25 * rnd(i), long = .8 + .9 * rnd(i + 3); if (h <= 0 || h > long) continue; const a = Math.PI * (1.02 + 1.0 * (i / 110)) + .2 * rnd(i + 5), v = 420 + 330 * rnd(i + 7), s = (1 - Math.exp(-h * 2.6)) / 2.6; const x = 420 + Math.cos(a) * (70 + v * s), y = 262 + Math.sin(a) * (80 + v * s) + 90 * h * h; fly(k, 0, x, y, 8 + 11 * rnd(i + 9), i + 3 * h * Math.sin(i), clear(x, y, [330, 196, 62]) * clear(x, y, [580, 150, 70]) * ease(h, 0, .05) * (1 - ease(h, long * .55, long)), Math.cos(h * 7 + i), [1, 1, 1]); }
  TURNS.forEach(([a, f], n) => { const all = BIRDS.filter((b) => b.flock === f); for (let i = 0; i < 9; i++) { const h = t - a - .05 - .05 * rnd(i + n), long = .7 + .5 * rnd(i + n * 3); if (h <= 0 || h > long) continue; const b = all[i % all.length], x = b.foot[0] + b.box[2] * .5 * (rnd(i + n * 7) - .5), y = b.foot[1] - b.box[3] * .5, u = -Math.PI * (.12 + .76 * rnd(i + n * 5)), v = 150 + 170 * rnd(i + n * 2), s = (1 - Math.exp(-h * 2.4)) / 2.4; const X = x + Math.cos(u) * v * s, Y = y + Math.sin(u) * v * s + 95 * h * h; fly(k, 0, X, Y, 8 + 8 * rnd(i + n), i + 3 * h * Math.sin(i + n), clear(X, Y, [330, 196, 62]) * clear(X, Y, [580, 150, 70]) * ease(h, 0, .05) * (1 - ease(h, long * .6, long)), Math.cos(h * 7 + i), [1, 1, 1]); } });
  if (t > FEATHER[0] && t < FEATHER[1] + .9) { const [x, y] = fall(t), [x2] = fall(t + .06); fly(k, 0, x, y, 19, .09 * Math.max(-9, Math.min(9, x2 - x)), ease(t, FEATHER[0], FEATHER[0] + .12) * (1 - ease(t, FEATHER[1] + .35, FEATHER[1] + .9)), 1); }
}
const flies = (t: number) => { const s = ease(t, CALL + .02, CALL + .4) * (1 - ease(t, CALL + .03, CALL + .1)); return [-5 * s + 3 * Math.sin(t * 2.3), -8 * Math.sin(t * 2.9) + 13 * s]; };
const shots = (w: number) => (w < 1 ? [[.95, 366, 430, 384], [2.1, 240, 380, 384], [3.6, 260, 400, 384], [4.7, 300, 390, 384], [5.8, 360, 350, 384], [6.7, 330, 400, 384], [8.6, 300, 390, 384], [9.7, 260, 400, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 316, 654], [2.6, 366, 340, 654], [4.7, 366, 318, 654], [5.9, 366, 262, 654], [6.8, 366, 300, 654], [8.3, 366, 300, 654], [9.7, 366, 348, 654], [END - 2, 366, 320, 654]]);

export const squawkabilly = young({
  end: END, shots, quake: () => 0, voice: 931, bits: 2, programs: { land: LAND, him: BIRD },
  land: (t, env) => ({ ring: t < CALL ? -200 : 1050 * (1 - Math.exp(-(t - CALL) * 1.5)) / 1.1, loud: env * loud(t), shade: env * shade(t), blow: env * bump(t, CALL, CALL + .5, 7.6, 10) }),
  draw: (k, t, { env, over, put }) => {
    for (const b of BIRDS) {
      const big = b.flock === 3, c = env * calls(t, b.flock, b.late), dist = Math.hypot(b.foot[0] - 400, b.foot[1] - 250), when = CALL + .04 + dist / 1500, ticks = blownOff(t, b.who, dist), plop = env * landed(t, b.who), blown = big && b.who === 8 ? 0 : env * bump(t, when, when + .16, CALL + .5, CALL + 1.05), still = ease(t, CALL + .3, CALL + .8) * (1 - ease(t, 9.9, 10.6)), side = b.foot[0] < 400 ? -1 : 1;
      const boss = b.who === 8, f = env * full(t) * (boss ? 1 : .0), l = env * loud(t) * (boss ? 1 : 0), idle = env * (1 - still) * .008 * Math.sin(t * 2.4 + b.who), glance = env * bump(t, 4.6, 4.85, 5, 5.1) * (big ? .05 : 0) + (boss ? env * .035 * bump(t, 2.3, 2.6, 4.5, 4.8) * Math.sin(t * 5) : 0);
      const follow = env * ease(t, 7, 7.3) * (1 - ease(t, 9, 9.6)) * .05 * Math.max(-1, Math.min(1, (fall(Math.min(t, 9))[0] - b.foot[0]) / 60)) * (boss ? .3 : 1);
      const hop = big ? 0 : env * 56 * c * Math.min(1, b.box[3] / 80), [fx, fy] = b.who === 0 ? flies(t).map((v) => v * env) : [0, 0], flap = b.who === 0 ? env * (.34 * Math.sin(t * (10 + 6 * c)) * (1 - .55 * still) - .25 * c) : env * (.7 * c * Math.sin(t * 26) + .06 * Math.sin(t * 2 + b.who));
      if (ticks[3] && env > 0) continue;
      over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: b.foot, pose: [b.foot[0] + fx + env * ticks[0], b.foot[1] + fy - hop + env * ticks[1], 1, env * ticks[2]], squash: [1 + .16 * plop - .12 * c + .03 * f - .05 * l, 1 + .19 * c + .05 * f + .03 * l - .07 * blown - .24 * plop + idle], face: 1, T: t, env, open: 0, alpha: 1,
        box: b.box, uv: [(b.box[0] - HIM[0]) / HIM[2], (b.box[1] - HIM[1]) / HIM[3], b.box[2] / HIM[2], b.box[3] / HIM[3]], foot: b.foot, who: b.who, shade: boss ? 0 : env * shade(t) * (big ? .7 : 1), wing: boss ? env * (.9 * l + .35 * f) : b.who === 9 ? env * (.25 * Math.sin(t * 1.8) + 1.1 * blown) : flap, puff: .21 * f - .05 * l + (big ? 0 : .11 * c), ruffle: blown + .5 * l, tilt: side * .15 * blown + glance + follow + (boss ? .055 * f - .10 * l : 0) + (big ? 0 : .12 * c * (b.foot[0] < 300 ? 1 : -1)) });
    }
    feathers(k, t); put();
  },
  score: ({ wind, thud, say }) => {
    TURNS.forEach(([a, f], i) => { say(931, a, Math.min(.46, .24 + .02 * i), [1.55, 1.32, 1.18][f]); }); [4.72, 4.9, 5.08].forEach((a, i) => say(931, a, .34, [1.5, 1.28, 1.4][i])); wind(5, 1.05, { kind: "bandpass", q: .8, tone: [[0, 260], [1, 760]], loud: [[.6, .24], [.96, .34]] });
    say(931, CALL - .01, 1, .72); thud(CALL, 150, 52, .7, .85); wind(CALL, 1.7, { kind: "bandpass", q: .5, tone: [[0, 1100], [1, 360]], loud: [[.08, .7], [.5, .3]], pan: [.1, -.7] }); [7.2, 7.5, 7.8, 8.1].forEach((a, i) => wind(a, .4, { kind: "highpass", tone: [[0, 2600], [1, 3400]], loud: [[.5, .035]], pan: i % 2 ? [.3, -.3] : [-.3, .3] }));
    Object.values(GONE_).forEach(([x, , , back], i) => { if (i) { thud(back, 300 - 14 * i, 120, .1, .34); thud(back + .42, 260, 130, .06, .12); } if (i === 2 || i === 5) say(931, back + .05, .12, 1.7); void x; });
  },
});
