// Froakie, Chaos Rising 88. "It protects its skin by covering its body in delicate bubbles. Beneath its happy-go-lucky air, it keeps a watchful eye on its surroundings." So it hangs in its pond and looks bored. And in between, for the blink of an eye, it is gone: only its shadow races over the bottom. Then it hangs there again as if nothing had been. The third time the whole pond goes round after it, and it itself is the only thing that keeps still.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.5, MID = [388, 360], SHADE = [205, 515], HUB = [388, 400], ROUND = 5.35, STOP = 7.35;
const LAND = landOf(CARD, 30, `uniform sampler2D F; uniform vec4 shadow; uniform vec3 wake; uniform float whirl, flow, much, calm; vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }`, `
  float in_=smoothstep(30.,100.,p.x)*smoothstep(704.,630.,p.x)*smoothstep(30.,100.,p.y)*smoothstep(872.,790.,p.y); vec2 q=p; q+=in_*vec2(3.2*sin(p.y*.021+T*1.3),2.6*cos(p.x*.018+T*1.1))*env;
  /* Whatever races past pushes the water, and the plants bow. */
  vec2 d=p-wake.xy; q-=in_*d/(length(d)+30.)*wake.z*20.*exp(-length(d)/90.); vec2 c0=p-vec2(${HUB[0]}.,${HUB[1]}.); float far=length(c0*vec2(1.,.9)); vec2 q0=q; q=mix(q,turn(q,vec2(${HUB[0]}.,${HUB[1]}.),-whirl*exp(-pow(far/235.,2.))),in_);
  vec3 c=land(q); if(calm>0.) c=mix(c,land(q0),smoothstep(0.,.55,calm*1.55-.5*ns(p*.012+2.)-far*.0006)); /* The net of light on the bottom, gold when the water turns. */
  float l=dot(c,vec3(.35,.5,.15)), net=smoothstep(.55,.80,l)*smoothstep(.30,.10,c.b-c.r*.62); float ang=atan(c0.y,c0.x), arm=.5+.5*sin(ang*3.-far*.030-flow); c=mix(c,min(vec3(1.),c*1.10+vec3(.10,.09,.02)),net*much*(.35+.65*arm)); c=mix(c,c*vec3(.80,.90,.94),much*.55*(1.-net)*smoothstep(90.,330.,far));
  c=mix(c,mix(c,vec3(.97,.98,.72),.60),much*.55*smoothstep(.80,.97,arm)*smoothstep(70.,130.,far)*smoothstep(330.,210.,far)*smoothstep(.35,.62,ns(vec2(far*.05,ang*5.-flow*.6))));
  vec2 s=p-shadow.xy; s=vec2(s.x*cos(-shadow.w)-s.y*sin(-shadow.w),s.x*sin(-shadow.w)+s.y*cos(-shadow.w))/shadow.z+vec2(${SHADE[0]}.,${SHADE[1]}.)+1.5*vec2(sin(p.y*.05+T*2.),cos(p.x*.05+T*2.))*env; vec2 u=(s-vec2(80.,390.))/250.; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 f=texture(F,u); c=mix(c,f.rgb,f.a*step(.01,shadow.z)*smoothstep(0.,.02,min(min(u.x,1.-u.x),min(u.y,1.-u.y)))); } return c;`, "vec3(.10,.42,.40)");
const HIM: Shader = figureOf([214.615, 223.846, 325, 310], "uniform float stroke, drift, puff, look;", `
  float hl=smoothstep(312.,282.,b.x)*smoothstep(352.,368.,b.y)*smoothstep(448.,434.,b.y), hr=smoothstep(428.,446.,b.y)*smoothstep(382.,392.,b.x)*smoothstep(446.,432.,b.x), al=smoothstep(392.,412.,b.y)*mix(smoothstep(372.,352.,b.x),smoothstep(384.,374.,b.x),smoothstep(440.,462.,b.y))*max(smoothstep(268.,284.,b.x),smoothstep(440.,452.,b.y)), ar=smoothstep(398.,424.,b.y)*smoothstep(440.,458.,b.x);
  p=turn(p,vec2(318.,372.),hl*(-stroke*.55+.07*sin(T*1.6)*drift)); p=turn(p,vec2(410.,425.),hr*(stroke*.75+.08*sin(T*1.6+1.5)*drift)); p=turn(p,vec2(346.,392.),al*(1.-hl)*(stroke*.85+.07*sin(T*1.3+.6)*drift)); p=turn(p,vec2(446.,398.),ar*(-stroke*.25-.08*sin(T*1.4+2.)*drift));
  float foam=round_(b,vec2(290.,330.),vec2(75.,62.))*smoothstep(332.,312.,b.x); p+=foam*(b-vec2(325.,345.))*(puff+.02*sin(T*2.2)*drift); float head=smoothstep(396.,372.,b.y)*smoothstep(310.,330.,b.x); p=turn(p,vec2(415.,385.),head*look); p.y+=head*1.6*sin(T*1.9)*drift;`, "");

/** Off and away, past the edge of the picture, and back from another side: [time, x, y, turned]. */
const lane = path([[0, 388, 360, 0], [2.2, 388, 360, 0], [2.42, 380, 372, -.12], [2.62, 620, 190, .1], [2.74, 980, -60, .1], [2.9, 980, -60, 0], [2.92, -260, 470, 0], [3.02, -260, 470, -.05], [3.3, 330, 372, -.05], [3.44, 404, 356, .04], [3.62, 384, 361, -.01], [3.8, 388, 360, 0],
  [4.1, 388, 360, 0], [4.28, 396, 352, .1], [4.46, 190, 560, -.25], [4.58, -260, 760, -.25], [4.7, -260, 760, 0], [4.72, 1000, 560, 0], [4.8, 1000, 560, .05], [5.06, 450, 366, .05], [5.2, 376, 358, -.05], [5.34, 388, 360, 0], [END, 388, 360, 0]]);
/** Out of sight it changes sides at once, so that nothing ever flashes across. */
const way = (t: number) => lane(t > 2.9 && t < 2.92 ? 2.9 : t > 4.7 && t < 4.72 ? 4.7 : t);
const laps = (t: number) => { const u = Math.min(1, Math.max(0, (t - ROUND - .12) / (STOP - ROUND - .12))); return -Math.PI / 2 + Math.PI * 2 * 4 * (u * u * (3 - 2 * u) * .6 + u * .4); };
const wide = (t: number) => ease(t, ROUND + .05, ROUND + .7) * (1 - ease(t, STOP - .55, STOP + .02));
const pose = (t: number): number[] => { if (t < ROUND || t > STOP + .05) return way(t); const a = laps(t), r = wide(t); return [388 - 30 * r + Math.cos(a) * 138 * r, 360 + (Math.sin(a) * 112 + 26) * r, .16 * Math.cos(a) * r]; };
/** The shadow lies where the light throws it, and takes a little longer. */
const shade = (t: number) => { const [x, y, a] = pose(t - .035); return [SHADE[0] + (x - MID[0]) * .84, SHADE[1] + (y - MID[1]) * .74, a]; };
const speed = (t: number) => { const [x, y] = pose(t + .02), [u, v] = pose(t - .02), s = Math.hypot(x - u, y - v) / .04; return x < -200 || x > 920 || u < -200 || u > 920 ? 0 : Math.min(1, s / 1500); };
const DASH: number[][] = [[2.42, 2.76], [3.0, 3.42], [4.28, 4.6], [4.78, 5.16], [ROUND + .1, STOP]];
function bubbles(k: Kit, t: number, front: boolean) {
  k.clear(); const [hx, hy] = pose(t), face = [hx + 32, hy - 52, 104];
  for (let i = front ? 1 : 0; i < 34; i += 2) { // those it always has round it
    const fall = 24 + 20 * rnd(i), y = 860 - (((t - .9) * fall + 800 * rnd(i + 1)) % 800), x = 50 + 630 * rnd(i + 2) + 9 * Math.sin(t * 1.4 + i), on = ease(t, 1, 1.7) * (1 - ease(t, 8.9, 9.5)) * ease(y, 60, 130) * (1 - ease(y, 790, 850)); fly(k, 2 + i % 2, x, y, 4 + 6 * rnd(i + 3), 0, on * clear(x, y, face), 1); }
  DASH.forEach(([from, to], j) => { const n = j === 4 ? 190 : 46; for (let i = front ? 1 : 0; i < n; i += 2) { // and those it leaves behind
    const s = i + j * 200 + 50, born = mix(from, to, i / n), h = t - born, life = (j === 4 ? 1.5 : 1.1) + 1.2 * rnd(s); if (h < 0 || h > life) continue; let [x0, y0] = pose(born); if (x0 < -40 || x0 > 780) continue; x0 += 110 * (rnd(s + 1) - .5); y0 += 120 * (rnd(s + 2) - .5) + 20; const c = j === 4 ? whirl(t) - whirl(born) : 0, X = x0 - HUB[0], Y = y0 - HUB[1], x = HUB[0] + X * Math.cos(c) - Y * Math.sin(c) + 10 * Math.sin(h * 4 + i), y = HUB[1] + X * Math.sin(c) + Y * Math.cos(c) - 42 * h * h - 14 * h, kind = i % 5 < 2 ? 0 : i % 5 === 2 ? 1 : 2 + i % 2; fly(k, kind, x, y, (kind < 2 ? 6 + 13 * rnd(s + 3) ** 2 : 5 + 7 * rnd(s + 3)) * ease(h, 0, .18), 0, ease(h, 0, .06) * (1 - ease(h, life - .3, life)) * clear(x, y, face) * .96, 1); } });
  for (let i = front ? 1 : 0; i < 30; i += 2) { // loose leaves and blossoms from the bottom go round with it
    const on = ease(t, ROUND + .2 + .5 * rnd(i + 900), ROUND + .7 + .5 * rnd(i + 900)) * (1 - ease(t, 8.2, 9)); if (on <= 0) continue; const a = rnd(i + 901) * 6.283 + whirl(t) * (1.1 + .3 * rnd(i + 902)), r = 150 + 190 * rnd(i + 903), x = HUB[0] + Math.cos(a) * r, y = HUB[1] + 20 + Math.sin(a) * r * .9 + 26 * ease(t, STOP, 9); fly(k, 4 + i % 2, x, y, 9 + 9 * rnd(i + 904), a * 1.5, on * clear(x, y, face), Math.cos(t * 3 + i)); }
}
/** How far the water has turned: it takes after it, and runs on when it has long stopped. */
const run = path([[0, 0], [ROUND, 0], [5.9, .5], [6.5, 1.9], [7.1, 3.9], [STOP, 4.7], [7.9, 5.7], [8.5, 6.17], [9, 6.2832], [END, 6.2832]]), whirl = (t: number) => run(t)[0];
const shots = (w: number) => (w < 1 ? [[.95, 384, 400, 384], [2.3, 384, 400, 384], [5.3, 384, 410, 384], [6.4, 384, 420, 384], [7.6, 384, 410, 384], [END - 2, 366, 446, 384]] : [[.95, 380, 376, 640], [2.3, 380, 376, 644], [5.3, 378, 384, 654], [6.5, 370, 404, 654], [7.6, 374, 392, 654], [END - 2, 366, 396, 654]]);

export const froakie2 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 656, bits: 6, more: { shade: 6 }, programs: { land: LAND, him: HIM },
  land: (t, env) => { const [x, y, a] = shade(t), [hx, hy] = pose(t), w = whirl(t); return { F: 6, shadow: [mix(SHADE[0], x, env), mix(SHADE[1], y, env), 1, a * env], wake: [hx, hy + 60, env * speed(t) * (t > ROUND && t < STOP ? .55 : 1)], whirl: t > 9.05 ? 0 : w, calm: ease(t, 7.55, 9), flow: w * 3, much: env * bump(t, ROUND + .3, 6.5, 7.5, 8.8) }; },
  draw: (k, t, { env, over, put }) => {
    bubbles(k, t, false); put(); const [x, y, a] = pose(t), s = speed(t), still = ease(t, 1, 1.5) * (1 - s), lap = t > ROUND + .1 && t < STOP;
    const at = (dt: number, alpha: number) => { const [u, v, r] = dt ? pose(t - dt) : [x, y, a]; over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [mix(MID[0], u, env), mix(MID[1], v, env) + 5 * Math.sin(t * 1.7) * still * env, 1, r * env], squash: [1, 1], face: 1, T: t, env, open: 0, alpha, drift: env * (1 - .8 * s), stroke: env * (lap ? .75 * Math.sin(t * 17) * wide(t) : .9 * s - .55 * (bump(t, 2.2, 2.38, 2.42, 2.5) + bump(t, 4.1, 4.25, 4.28, 4.36) + bump(t, ROUND - .1, ROUND + .05, ROUND + .08, ROUND + .2))), puff: env * (.10 * bump(t, 3.3, 3.5, 3.6, 4) + .14 * bump(t, 5.05, 5.2, 5.25, 5.5) + .22 * bump(t, STOP - .1, STOP + .15, STOP + .3, STOP + 1)), look: env * (.03 * Math.sin(t * 1.1) + .07 * bump(t, 7.8, 8, 8.5, 8.8)) }); };
    if (s > .35) { at(.075, .16 * s * env); at(.045, .24 * s * env); at(.02, .34 * s * env); } at(0, 1); bubbles(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const blub = (a: number, f: number, how: number) => thud(a, f, f * 1.7, .09, how), zip = (a: number, how: number, from: number, to: number) => wind(a, .5, { kind: "lowpass", tone: [[0, 300], [.3, 1500], [1, 260]], loud: [[.25, how]], pan: [from, to] });
    wind(.9, 8.4, { kind: "lowpass", tone: [[0, 260], [.5, 330], [1, 240]], loud: [[.1, .10], [.85, .09]] }); say(656, 1.3, .45, 1); [1.2, 1.7, 2.0, 3.75, 3.95, 8.2, 8.6, 8.9].forEach((a, i) => blub(a, 330 + 60 * (i % 4), .10));
    zip(2.4, .5, 0, .8); zip(2.98, .5, -.8, 0); zip(4.25, .5, 0, -.8); zip(4.76, .5, .8, 0); for (let i = 0; i < 26; i++) blub((i < 7 ? 2.5 + i * .06 : i < 13 ? 4.35 + (i - 7) * .06 : 5.5 + (i - 13) * .15), 380 + 420 * rnd(i), .07);
    wind(ROUND, 3.5, { kind: "lowpass", tone: [[0, 260], [.5, 1300], [.62, 900], [1, 220]], loud: [[.3, .35], [.55, .52], [.7, .25]] }); [0, 1, 2, 3].forEach((i) => wind(ROUND + .25 + i * .42, .42, { tone: [[0, 500], [.5, 1300], [1, 500]], loud: [[.5, .16]], q: .8, pan: [i % 2 ? .6 : -.6, i % 2 ? -.6 : .6] })); [523, 659, 784, 1047].forEach((f, i) => thud(7.5 + i * .11, f, f, .7, .06)); say(656, 8.35, .4, 1.03);
  },
});
