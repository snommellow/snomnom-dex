// Floragato, Paldea Evolved 197. The flower it wears is its weapon: it throws it on a vine, like a yo-yo. Here it plays with it on its branch: over to the roof next door, up along its tiles, and back; then round over its head, faster and faster, until the petals of all the pots under the wall go round with it. One crack, and they snow down over the yard.
// The flower is the one on its chest, the vine is its scarf pulled straight, the petals are those in the air of the card.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.1, MID = [512, 300], FACE = [468, 160, 64], CHEST = [484, 228], OFF = 1.35, ROUND = 3.95, CRACK = 6.35, HIT = 6.5, BACK = 7.35;
const LAND = landOf(CARD, 30, `uniform vec4 blast; uniform float whirl;`, `
  vec2 q=p+env*(vec2(fb(p*.009+vec2(T*.5,0.)),fb(p*.009+vec2(5.,T*.5)))-.5)*vec2(14.,8.)*(1.+whirl);
  float leaf=smoothstep(.0,.12,land(p).g-max(land(p).b,land(p).r*.96)+.04); vec2 h=p-vec2(484.,150.); float fh=length(h); q-=leaf*vec2(-h.y,h.x)/max(fh,1.)*exp(-fh*fh/70000.)*whirl*(7.+5.*sin(T*9.-fh*.03));
  vec2 g=p-blast.xy; float far=length(g)+(ns(p*.03)-.5)*40., w=blast.w*exp(-pow((far-blast.z)/42.,2.)); q-=g/max(far,1.)*w*leaf*24.;
  vec3 c=land(q); c+=c*w*.10+vec3(1.,.95,.75)*w*.03; float a=p.x*.79-p.y*.61, r=smoothstep(.55,.85,ns(vec2(a*.02+T*.12,T*.1)))*smoothstep(620.,120.,p.y); c+=vec3(1.,.98,.86)*r*.10*env;
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.13,p.y*.006-T*.05)); return c*(1.+env*(smoothstep(.45,.85,sun)*.18-.04));`, "vec3(.07,.11,.08)");
const HIM: Shader = figureOf([395, 82, 233, 428], "uniform float head, lean, scarf, wag, low, arms, ears;", `
  float up=smoothstep(505.,330.,b.y), h=smoothstep(268.,222.,b.y)*smoothstep(560.,520.,b.x+max(0.,b.y-190.)*.6); p.x+=up*up*lean*44.; p.y+=up*low*24.; float paws=smoothstep(296.,352.,b.y)*smoothstep(392.,372.,b.y)*smoothstep(532.,506.,b.x); p+=paws*arms*vec2(-20.,-26.); float ear=smoothstep(142.,92.,b.y); p.x+=ear*ears*12.; p.y+=ear*abs(ears)*5.; p.y-=up*(505.-b.y)*.012*sin(T*1.9)*env;
  p=mix(p,turn(p,vec2(490.+lean*20.,250.),head+.03*sin(T*1.8)*env),h); float sc=smoothstep(518.,560.,b.x)*smoothstep(150.,180.,b.y)*smoothstep(290.,262.,b.y); p.y+=sc*(sin(T*3.4-b.x*.04)*5.*env-24.*scarf); p.x+=sc*scarf*11.;
  float t=smoothstep(562.,592.,b.x)*smoothstep(280.,296.,b.y)*smoothstep(400.,370.,b.y); p=mix(p,turn(p,vec2(566.,340.),.24*sin(T*2.7)*env-.85*wag),t);`, `
  float sun=ns(vec2(w.x*.011+w.y*.004+T*.13,w.y*.006-T*.05)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.16-.03);`);
const POINTS = 12, VINE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float far; out vec2 u, w;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4);
  u=vec2(abs(fract(a.x*far/220.+.02)*2.-1.)*.96+.02,a.y); p+=vec2(-d.y,d.x)*(a.y-.5)*mix(13.,10.5,a.x); w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; o=c; }`];

/** Where the flower rolls: on the tiles of the brick house. */
const roof = (x: number) => 247 + (x - 100) * .42;
/** Where the flower is, and how far it has rolled. */
const going = path([[0, ...CHEST, 0], [OFF, ...CHEST, 0], [1.58, 438, 270, -.5], [1.78, 372, 284, -1.2], [2.06, 262, roof(262), -2.4], [2.16, 244, roof(244) - 9, -3.2], [2.28, 226, roof(226), -4.2], [2.95, 118, roof(118), -9.6], [3.1, 110, roof(110) - 5, -10], [3.45, 210, 196, -6], [3.75, 330, 92, -2.4], [ROUND, 368, 62, 0]]);
const spin = (t: number) => { const g = Math.max(0, t - ROUND); return Math.PI + 2.9 * g + 1.75 * g * g; };
const STOP = spin(CRACK - .12);
function flower(t: number): number[] {
  if (t < ROUND) return going(t);
  const turn = (u: number) => { const a = spin(u), r = 118 + 22 * ease(u, ROUND, CRACK - .3); return [486 + Math.cos(a) * r, 62 + Math.sin(a) * 18, a, Math.sin(a)]; };
  if (t < CRACK - .12) { const [x, y, a] = turn(t), e = ease(t, ROUND, ROUND + .3), [gx, gy] = going(ROUND); return [mix(gx, x, e), mix(gy, y, e), a]; }
  const [x, y] = turn(CRACK - .12), p = Math.min(1, (t - CRACK + .12) / (HIT - CRACK + .12)), q = p * p;
  if (t < HIT) return [mix(x, 158, q), mix(y, 226, q) - 60 * Math.sin(p * Math.PI), STOP + 4 * p];
  const b = ease(t, HIT + .22, BACK), hang = Math.min(1, (t - HIT) / .22); return [mix(158 - 8 * Math.sin(hang * Math.PI), CHEST[0], b) + 30 * Math.sin(b * Math.PI), mix(226, CHEST[1], b) + 74 * Math.sin(b * Math.PI), (1 - b) * 9];
}
/** The vine between its chest and the flower: it bows after where the flower goes. */
function vine(t: number, from: number[]) {
  const [x, y] = flower(t), [x0, y0] = flower(t - .05), dx = x - from[0], dy = y - from[1], n = Math.hypot(dx, dy) || 1, vx = (x - x0) * 20, vy = (y - y0) * 20, across = Math.max(-1, Math.min(1, (vx * -dy / n + vy * dx / n) / 900)), slack = 44 * (1 - bump(t, CRACK, HIT - .02, HIT + .1, HIT + .3)) * Math.min(1, n / 200);
  return Array.from({ length: POINTS }, (_, i) => { const p = i / (POINTS - 1), s = Math.sin(p * Math.PI), back = -across * 60 * s * Math.min(1, n / 160) * (1 + .4 * p); return [from[0] + dx * p - dy / n * back, from[1] + dy * p + dx / n * back + slack * s * (t > ROUND && t < CRACK ? .1 : .8)]; });
}
const shots = (wide: number) => (wide < 1
  ? [[.95, 420, 400, 372], [1.7, 384, 400, 384], [2.5, 342, 400, 384], [3.1, 342, 400, 384], [4.1, 420, 400, 378], [CRACK - .1, 408, 400, 380], [HIT, 362, 410, 384], [BACK, 372, 420, 384], [END - 2, 366, 446, 384]]
  : [[.95, 440, 270, 590], [1.8, 390, 262, 630], [2.6, 366, 262, 654], [3.5, 372, 240, 654], [4.6, 400, 214, 640], [CRACK - .1, 392, 214, 646], [HIT, 370, 236, 654], [BACK, 368, 270, 654], [END - 2, 366, 272, 654]]);
const quake = (t: number) => (t > HIT ? .7 * Math.exp(-(t - HIT) * 4.5) * ease(t, HIT, HIT + .05) : 0);

function petals(k: Kit, t: number, front: boolean, env: number) {
  k.clear();
  for (let i = front ? 1 : 0; i < 40; i += 2) { const p = (t * (.07 + .05 * rnd(i)) + rnd(i + 1)) % 1, x = 30 + 680 * rnd(i + 2) - 50 * p + 15 * Math.sin(t * 1.2 + i), y = 60 + 800 * p; fly(k, i % 4, x, y, (3.6 + 3.6 * rnd(i + 3)) * (front ? 1.3 : 1), i + t * (rnd(i) - .5) * 1.6, Math.sin(p * Math.PI) ** .6 * env * clear(x, y, FACE), Math.cos(t * (1.4 + rnd(i + 4)) + i)); }
  // The flower skips over the tiles.
  if (front) for (let i = 0; i < 34; i++) { const at = 2.06 + .9 * (i / 34), g = t - at; if (g < 0 || g > .8) continue; const [x0, y0] = going(at), x = x0 + 8 + 120 * rnd(i + 50) * g + 20 * g, y = y0 + 18 - (60 + 110 * rnd(i + 51)) * g + 240 * g * g; fly(k, i % 4, x, y, (3.4 + 3.6 * rnd(i + 52)) * ease(g, 0, .08), i + g * 4, 1 - ease(g, .5, .8), Math.cos(g * 7 + i)); }
  // Up from the pots, and round with it.
  if (t > ROUND - .1) for (let i = front ? 1 : 0; i < 340; i += 2) {
    const born = ROUND + 1.9 * rnd(i + 70), up = ease(t, born, born + 1.15), before = Math.min(t, CRACK), a = rnd(i + 71) * 6.283 + (spin(before) - spin(born)) * (.62 + .2 * rnd(i + 72)); if (t < born) continue;
    const r = mix(70 + 190 * rnd(i + 73), 120 + 190 * rnd(i + 73), up), yy = mix(880, 40 + 300 * rnd(i + 74) ** 1.2, up), s = Math.sin(a); if (front !== s > 0) { if (t < CRACK) continue; } let x = 484 + Math.cos(a) * r, y = yy + s * r * .24, al = ease(t, born, born + .25), size = (6.5 + 8 * rnd(i + 75)) * (1 + .22 * s);
    if (t > CRACK) { const g = Math.max(0, t - HIT + .1 * rnd(i + 76)), life = 1.5 + 1.3 * rnd(i + 77); if (g > life) continue; const b = rnd(i + 78) * 6.283, d = (190 + 470 * rnd(i + 79)) * slow(g, 2.1), pull = ease(t, CRACK, HIT); x = mix(x, mix(x, 300, .45), pull) + Math.cos(b) * d + 14 * Math.sin(g * 3 + i) * Math.min(1, g); y = mix(y, mix(y, 210, .3), pull) + Math.sin(b) * d * .7 + 62 * g * g + 26 * g; al *= 1 - ease(g / life, .72, 1); size *= 1 + .25 * ease(g, 0, .3); }
    fly(k, [0, 1, 2, 0, 3, 1, 0, 2][(i >> 1) % 8], x, y, size, i + t * 2, al * clear(x, y, FACE), Math.cos(t * (3 + 3 * rnd(i + 80)) + i));
  }
}

export const floragato2 = young({
  end: END, top: 30, shots, quake, voice: 907, bits: 5, more: { vine: 6 }, programs: { land: LAND, him: HIM, vine: VINE }, land: (t, env) => { const g = t - HIT; return { blast: [158, 226, g > 0 ? 20 + 640 * slow(g, 1.1) : -300, g > 0 ? ease(g, 0, .06) * (1 - ease(g, .5, 1.2)) : 0], whirl: env * ease(t, ROUND, CRACK - .4) * (1 - ease(t, CRACK - .1, CRACK + .5)) }; },
  draw: (k, t, { env, over, put }) => {
    const [x, y, turn] = flower(t), behind = t > ROUND && t < CRACK - .12 && Math.sin(spin(t)) < 0, pull = bump(t, 3.02, 3.14, 3.22, 3.6), lean = env * (-.5 * bump(t, 1.72, 2.02, 2.8, 3.1) + .5 * pull + .35 * bump(t, 5.4, 6.15, CRACK - .1, CRACK) - .95 * bump(t, CRACK - .06, HIT, HIT + .16, BACK)), low = env * (bump(t, OFF - .1, OFF + .1, OFF + .15, OFF + .4) + 1.1 * bump(t, CRACK - .1, HIT, HIT + .1, HIT + .6) + .7 * bump(t, BACK - .04, BACK + .05, BACK + .1, BACK + .4));
    /* It hops when it throws, and when it cracks it. */ const hop = env * (-16 * bump(t, OFF + .02, 1.62, 1.66, 1.9) - 40 * bump(t, CRACK - .12, HIT - .02, HIT + .04, HIT + .34)), on = bump(t, ROUND + .1, ROUND + .7, CRACK - .6, CRACK - .1), sway = on * Math.cos(Math.min(spin(t), spin(5.2))) * (1 - ease(t, 4.6, 5.6)) * env;
    const from = [CHEST[0] + 37 * (lean + .4 * sway) * .42, CHEST[1] + 18 * low + hop], out = t > OFF && t < BACK;
    const line = () => { if (!out) return; over(); const v = vine(t, from); k.net(k.programs.vine, { F: 6, cam: k.cam, res: k.res, "V[0]": v.flatMap(([a, b]) => [a, b, 0, 0]), far: v.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - v[i - 1][0], p[1] - v[i - 1][1]) : 0), 0) }); };
    const bloom = () => { k.clear(); const sit = out ? 1 : 0; fly(k, 4, mix(from[0], x, sit), mix(from[1], y, sit), 20.6 * (1 + .42 * (ease(t, OFF, OFF + .35) * (1 - ease(t, BACK - .3, BACK)))) * (1 + .2 * bump(t, HIT - .06, HIT, HIT + .06, HIT + .3)), turn, 1); put(); };
    petals(k, t, false, env); put(); line(); if (behind) bloom(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [MID[0], MID[1] + hop, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, lean: lean + .4 * sway, low, arms: env * (.7 * bump(t, OFF - .02, 1.6, 1.75, 2.2) + .6 * bump(t, 3.0, 3.16, 3.3, 3.7) + .5 * bump(t, ROUND + .2, ROUND + .9, CRACK - .5, CRACK - .1) + 1.1 * bump(t, CRACK - .06, HIT, HIT + .2, BACK)), ears: env * (.8 * bump(t, 2.02, 2.1, 2.14, 2.4) - bump(t, HIT - .02, HIT + .07, HIT + .14, HIT + .7) + .7 * bump(t, 8.4, 8.5, 8.55, 8.75) + .7 * bump(t, 8.8, 8.9, 8.95, 9.2)), head: env * (.06 * bump(t, 1.8, 2.1, 2.9, 3.2) - .08 * bump(t, 4.1, 4.6, CRACK - .2, CRACK) + .13 * bump(t, CRACK - .06, HIT, HIT + .2, BACK) + (t > ROUND && t < CRACK ? .03 * Math.cos(spin(t)) : 0)), scarf: env * (bump(t, 4.6, 5.8, CRACK, HIT) - 1.1 * bump(t, CRACK, HIT, HIT + .1, HIT + .7)), wag: env * (bump(t, 3, 3.2, 3.3, 3.7) + 1.1 * bump(t, CRACK - .05, HIT, HIT + .1, HIT + .6) + .4 * bump(t, 1.4, 1.7, 1.8, 2.2)) });
    if (!behind) bloom(); petals(k, t, true, env); put();
  },
  score: ({ wind, thud, say }) => {
    const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 8; i++) wind(at + rnd(i + at) * long, .1 + .1 * rnd(i + 3), { tone: [[0, 2500 + 1700 * rnd(i + 1)], [1, 1500]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
    wind(.3, 1.6, { tone: [[0, 600], [.5, 1100], [1, 600]], loud: [[.4, .15]], q: .5 }); wind(OFF, .6, { tone: [[0, 700], [.7, 1700], [1, 900]], loud: [[.6, .24]], q: 1.1, pan: [.3, 0] }); thud(2.06, 210, 110, .16, .5);
    for (let i = 0; i < 9; i++) thud(2.24 + i * .08, 260 - 6 * i, 150, .07, .22 - .012 * i); wind(3.05, .7, { tone: [[0, 700], [.5, 1900], [1, 900]], loud: [[.4, .24]], q: 1.1, pan: [-.4, .3] }); say(907, 3.5, .55, 1);
    for (let i = 0, at = ROUND + .5; at < CRACK - .15 && i < 14; i++) { const a = STOPS(i); at = a; if (a > CRACK - .15) break; wind(a - .16, .34, { tone: [[0, 600], [.5, 1300 + 60 * i], [1, 600]], loud: [[.5, .15 + .016 * i]], q: 1, pan: [-.5, .5] }); } rustle(4.6, 1.6, .2); wind(ROUND + .4, 2.1, { kind: "lowpass", tone: [[0, 300], [1, 1100]], loud: [[.9, .4]] });
    wind(CRACK - .1, .3, { tone: [[0, 900], [.7, 2600], [1, 1400]], loud: [[.7, .34]], q: 1, pan: [.3, -.6] }); thud(HIT, 180, 52, .6, .9); wind(HIT, .12, { kind: "highpass", tone: [[0, 2600], [1, 1600]], loud: [[.1, .3]], pan: [-.5, -.5] }); wind(HIT, 1.7, { kind: "lowpass", tone: [[0, 2200], [.3, 900], [1, 260]], loud: [[.04, .7], [.4, .28]], pan: [-.4, .2] }); rustle(HIT + .05, 1.6, .3); say(907, HIT + .12, .7, 1.04); thud(BACK, 170, 90, .18, .35);
  },
});
/** When it comes past in front for the `i`th time. */
function STOPS(i: number) { const want = 2 * Math.PI * i + 1.5 * Math.PI; return ROUND + (-2.9 + Math.sqrt(2.9 * 2.9 + 4 * 1.75 * want)) / (2 * 1.75); }
