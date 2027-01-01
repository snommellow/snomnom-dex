// Tarountula, Scarlet & Violet 199. It hangs there as a ball of thread, and Scyther has seen it. But a ball on a thread is a yo-yo. Scyther strikes, and it is gone up its thread; it comes down behind, far too fast, touches the ground and is up again; the other blade misses too. Then it takes a run: out to the left, close over the ground, against the trunk so that the leaves fall, and straight onto Scyther's nose. For a while there is no Scyther in the picture.
// "The thread it secretes from its rear is as strong as wire."
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.1, HOOK = [512, 20], REST = [200, 308], CUT1 = 1.95, CUT2 = 3.62, TRUNK = 5.98, NOSE = 6.32;
/** Where the ball is. */
const ball = path([[0, 200, 308], [1, 200, 308], [1.35, 176, 322], [1.72, 268, 300], [CUT1 - .03, 352, 190], [CUT1 + .14, 455, -90], [2.55, 380, -110], [2.72, 352, 60], [2.92, 322, 300], [3.08, 314, 356], [3.18, 310, 360], [3.4, 276, 262], [CUT2 - .05, 246, 196], [CUT2 + .13, 268, 352], [CUT2 + .24, 270, 364], [4.1, 222, 330], [4.5, 142, 288], [4.72, 126, 276], [5.05, 196, 336], [5.35, 124, 236], [5.52, 116, 222], [5.72, 190, 470], [5.85, 350, 590], [TRUNK, 566, 486], [TRUNK + .05, 570, 474], [NOSE, 352, 142], [NOSE + .06, 346, 150], [6.7, 210, 330], [7, 158, 372], [7.35, 236, 318], [7.75, 262, 300], [8.2, 186, 318], [8.6, 206, 305], [8.95, 200, 308], [END, 200, 308]]);
/** How far it has spun: whole turns only, and quick ones. */
const spun = (t: number) => Math.PI * 2 * (-ease(t, CUT1 - .15, CUT1 + .2) - ease(t, 2.6, 3.15) + ease(t, 3.2, 3.55) - ease(t, CUT2 - .02, CUT2 + .3) + 2 * ease(t, 5.5, TRUNK) - 2 * ease(t, TRUNK, NOSE) + 2 * ease(t, NOSE, 7.05));
const LAND = landOf(CARD, 30, "uniform float hit, blow;", `
  float tree=smoothstep(600.,660.,p.x+max(0.,p.y-600.)*.45)*smoothstep(760.,600.,p.y); vec2 q=p; q.x-=tree*hit*9.*smoothstep(760.,300.,p.y); /* The strokes of the sky drift, those of the ground stay. */
  float sky=smoothstep(646.,628.,p.y)*smoothstep(628.,540.,p.x); vec2 a=q; a.x+=sky*(7.*sin(p.y*.045+T*.55)*env+blow*26.*sin(p.y*.06)*smoothstep(30.,80.,p.x)); return land(a);`, "vec3(.12,.20,.26)");
const THREAD: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, A, B; uniform vec3 cam; uniform float sag; out vec2 u, w;
void main(){ vec2 C=(A+B)*.5+vec2(sag*.35,sag); float t=a.y; vec2 p=mix(mix(A,C,t),mix(C,B,t),t), d=normalize(mix(C-A,B-C,t)+1e-4); p+=vec2(-d.y,d.x)*(a.x-.5)*9.5; u=vec2(a.x,t*length(B-A)); w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D N; 
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float r=texture(N,vec2(u.x*.02,u.y*.012)).r-.5, x=u.x+r*.07, e=fwidth(u.x)*1.2, a=smoothstep(.02,.02+e,x)*smoothstep(.98,.98-e,x); vec3 c=mix(vec3(.97,.98,1.),vec3(.66,.69,.76),smoothstep(.70,.86,1.-x+r*.16)); o=vec4(c,a); }`];
const HIM: Shader = figureOf([30, -20, 580, 310], "uniform float right_, left_, look, up, down;", `
  float R=max(smoothstep(476.,496.,b.x),smoothstep(98.,116.,b.y)*smoothstep(425.,445.,b.x))*smoothstep(20.,42.,b.y), L=smoothstep(206.,172.,b.x), hd=smoothstep(52.,84.,b.y)*(1.-R)*(1.-L); p=turn(p,vec2(495.,74.),R*right_); p=turn(p,vec2(196.,34.),L*left_); p.x+=hd*look*20.; p=turn(p,vec2(395.,50.),hd*look*-.10); p.y+=hd*down; p.y+=(1.-R)*(1.-L)*2.*sin(T*2.)*env*hd; p.y-=up;`, "");

const right = path([[0, 0], [1.05, 0], [1.6, -.62], [1.78, -.70], [CUT1 - .08, -.3], [CUT1 + .08, 1.02], [CUT1 + .2, 1.14], [2.7, .12], [3, 0], [4.7, 0], [5.3, -.5], [6.1, -.58], [NOSE, -.4], [NOSE + .2, -1.1], [7.6, -.5], [8.5, 0], [END, 0]]);
const left = path([[0, 0], [2.7, 0], [3.2, .34], [3.42, .38], [CUT2 - .08, .1], [CUT2 + .06, -.82], [CUT2 + .18, -.92], [4.3, -.1], [4.6, 0], [5, .1], [5.5, .34], [6.1, .38], [NOSE, .25], [NOSE + .2, .9], [7.6, .4], [8.5, 0], [END, 0]]);
const gone = (t: number) => (t < NOSE ? 0 : 330 * (1 - (1 - Math.min(1, (t - NOSE) / .34)) ** 2) * (1 - ease(t, 7.75, 8.75)));
const shots = (wide: number) => (wide < 1
  ? [[.95, 290, 420, 384], [CUT1, 346, 400, 384], [2.9, 340, 410, 384], [3.6, 300, 420, 384], [4.6, 250, 420, 384], [5.45, 250, 420, 384], [TRUNK, 444, 430, 384], [NOSE, 380, 410, 384], [7.1, 300, 420, 384], [8.4, 306, 430, 384], [END - 2, 366, 446, 384]]
  : [[.95, 350, 240, 640], [CUT1, 360, 220, 650], [2.6, 360, 224, 654], [3.15, 360, 240, 654], [CUT2, 360, 230, 654], [4.5, 358, 232, 654], [5.45, 358, 236, 654], [5.85, 364, 410, 654], [NOSE, 366, 250, 654], [7.1, 366, 290, 654], [8.4, 366, 262, 654], [END - 2, 366, 262, 654]]);
const quake = (t: number) => [[TRUNK, .7], [NOSE, .6]].reduce((s, [a, h]) => { const g = t - a; return s + (g > 0 && g < .9 ? h * Math.exp(-g * 6) * ease(g, 0, .06) * (1 - ease(g, .5, .9)) : 0); }, 0);

/** The two leaves of the painting, and, after the trunk was hit, many more. */
function leaves(k: Kit, t: number, front: boolean) {
  k.clear(); const gust = bump(t, CUT1 - .05, CUT1 + .5, 7.6, 9), side = (i: number) => Math.sin(t * 1.9 + i * 2) * 16 * gust;
  if (front) { fly(k, 1, 569 + side(0) - 26 * bump(t, CUT1, CUT1 + .5, 3, 5), 356 + 40 * bump(t, CUT1, CUT1 + .9, 6, 8.8) + 3 * Math.sin(t * 1.7) * ease(t, 1, 2) * (1 - ease(t, 8.4, 9)), 37, .5 * Math.sin(t * 1.6) * gust, 1); fly(k, 2, 98 + side(1) - 14 * bump(t, CUT2, CUT2 + .5, 5, 7), 500 + 34 * bump(t, CUT1, CUT1 + .9, 6, 8.8), 36, .5 * Math.sin(t * 1.4 + 2) * gust, 1); }
  for (let i = front ? 1 : 0; i < 54; i += 2) { const g = t - TRUNK - .55 * rnd(i) ** 2, fast = 150 + 120 * rnd(i + 3), x0 = 250 + 440 * Math.sqrt(rnd(i + 1)), y = -25 - 40 * rnd(i + 2) + fast * g + 60 * g * g; if (g < 0 || y > 905) continue; const a = t * (2 + 1.4 * rnd(i + 5)) + i, x = x0 - 70 * g + 30 * Math.sin(a), size = (13 + 13 * rnd(i + 4)) * (front ? 1.25 : .9); fly(k, 1 + (i >> 1) % 2, x, y, size, .9 * Math.sin(a) + i, (1 - ease(t, 8.5, 9)) * (front ? clear(x, y, [ball(t)[0], ball(t)[1], 74]) : 1), Math.cos(a * .9 + i)); }
}
/** What it sweats: four drops hang in the painting. */
const DROPS = [[346, 315, 19, 0], [374, 385, 17, .62], [298, 423, 18, .78], [396, 452, 18, .78]];
function sweat(k: Kit, t: number) {
  DROPS.forEach(([x, y, s, r], i) => { const f = Math.max(0, t - 1.15 - .07 * i); if (f < .9) fly(k, 3, x + 14 * f, y + 40 * f + 620 * f * f, s, r + .5 * f, 1); const u = ease(t, 8.2 + .06 * i, 8.85 + .05 * i); if (u > 0) { const [bx, by] = ball(t); fly(k, 3, mix(bx + 55, x, u), mix(by + 10, y, u) - 30 * Math.sin(u * Math.PI), s * ease(u, 0, .3), r - .8 * (1 - u), 1); } });
  [[CUT1 - .1, 250, 250], [4.72, 130, 310], [TRUNK, 560, 480], [NOSE, 360, 150]].forEach(([at, x, y], j) => { for (let i = 0; i < 9; i++) { const g = t - at, a = -Math.PI * rnd(i + j * 20), v = 160 + 260 * rnd(i + j * 20 + 7); if (g > 0 && g < .8) fly(k, 3, x + Math.cos(a) * v * g, y + Math.sin(a) * v * g + 560 * g * g, (8 + 9 * rnd(i + 40)) * (1 - ease(g, .6, .8)), Math.atan2(1120 * g + Math.sin(a) * v, Math.cos(a) * v), ease(g, 0, .05)); } });
}

export const tarountula2 = young({
  end: END, top: 30, shots, quake, voice: 917, bits: 4, programs: { land: LAND, thread: THREAD, him: HIM }, land: (t, env) => { const g = t - TRUNK; return { hit: env * (g > 0 ? Math.exp(-g * 4) * Math.cos(g * 26) * ease(g, 0, .04) * 1.2 : 0), blow: env * (bump(t, CUT1 - .1, CUT1 + .05, CUT1 + .1, CUT1 + .7) + bump(t, CUT2 - .1, CUT2 + .05, CUT2 + .1, CUT2 + .7)) }; },
  draw: (k, t, { env, over, put }) => {
    leaves(k, t, false); put(); const [x, y] = ball(t), still = [mix(REST[0], x, env), mix(REST[1], y, env)];
    over(); k.net(k.programs.thread, { res: k.res, cam: k.cam, A: HOOK, B: still, N: 4, sag: 26 * (1 - bump(t, 1.5, 1.7, 8, 8.9)) + 20 * bump(t, CUT1, CUT1 + .3, 2.5, 2.8) });
    const flat = bump(t, TRUNK - .02, TRUNK + .03, TRUNK + .05, TRUNK + .14) + bump(t, NOSE - .01, NOSE + .03, NOSE + .05, NOSE + .16), behind = t > 1.74 && t < 2.92, it = () => { k.clear(); sweat(k, t); fly(k, 0, still[0], still[1], 102 * (1 - .07 * flat), env * (spun(t) + .10 * Math.sin(t * 3) * ease(t, 1, 1.5) * (1 - ease(t, 8.3, 9))), 1, 1 - .12 * flat); put(); };
    /* On its way up and down it is behind Scyther: nobody's face is covered. */
    if (behind) it();
    over(); const see = Math.max(-1, Math.min(1, (x - 350) / 230)), rest = -.65; k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: [0, 0], pose: [0, 0, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, right_: right(t)[0] * env, left_: left(t)[0] * env, look: env * (see - rest) * ease(t, 1.1, 1.5) * (1 - ease(t, 8.3, 8.9)), up: gone(t) * env, down: env * (10 * bump(t, 1.2, 1.6, CUT1, 2.6) + 12 * bump(t, CUT2 - .3, CUT2 - .05, CUT2 + .1, CUT2 + .7) + 9 * bump(t, 5, 5.5, 6, NOSE)) });
    if (!behind) it(); leaves(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const swish = (at: number, how: number) => wind(at - .1, .36, { tone: [[0, 900], [.5, 2600], [1, 1000]], loud: [[.45, how]], q: .7 }), boing = (at: number, how: number) => { thud(at, 120, 260, .16, how); thud(at + .07, 180, 330, .14, how * .5); };
    say(917, 1.15, .5, 1.05); swish(CUT1, .42); wind(CUT1 - .1, .3, { tone: [[0, 500], [1, 2200]], loud: [[.6, .2]], q: 2 }); wind(2.6, .55, { tone: [[0, 1900], [1, 600]], loud: [[.6, .2]], q: 1.4 }); boing(3.14, .5); wind(3.2, .35, { tone: [[0, 600], [1, 1700]], loud: [[.5, .15]], q: 1.4 }); swish(CUT2, .42); boing(CUT2 + .2, .5); say(917, 4.5, .45, 1.1);
    wind(5.4, .65, { tone: [[0, 500], [1, 1900]], loud: [[.8, .34]], q: .8 }); thud(TRUNK, 130, 45, .35, .85); thud(TRUNK, 320, 190, .09, .3); wind(TRUNK + .1, 2.6, { kind: "bandpass", tone: [[0, 3200], [1, 2200]], loud: [[.2, .17], [.6, .1]], q: .5 }); thud(NOSE, 210, 90, .22, .8); boing(NOSE + .02, .45); wind(NOSE + .05, .5, { tone: [[0, 700], [1, 2600]], loud: [[.4, .3]], q: 1 }); say(917, 7.15, .6, 1.02);
  },
});
