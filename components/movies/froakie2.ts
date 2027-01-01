// Froakie, Chaos Rising 88. "It protects its skin by covering its body in delicate bubbles. Beneath its happy-go-lucky air, it keeps a watchful eye on its surroundings." Three strokes, as a frog swims, and with every one the light runs through the net on the bottom of the pond while the rest grows dark. Then it lets itself sink, and its foam swells and swells, until nothing of it looks out but the two watchful eyes. One kick: it shoots out, the foam flies through the whole pond, and all the light is back. And it hangs there again as if nothing had been.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.6, MID = [388, 360], SHADE = [205, 515], KICKS = [2.1, 3.05, 4.0], SHOOT = 6.75, BALL = 6;
const LAND = landOf(CARD, 30, "uniform sampler2D F; uniform vec4 shadow, r0, r1, r2, r3; uniform vec3 wake; uniform float dark, glow;", `
  float in_=smoothstep(30.,100.,p.x)*smoothstep(704.,630.,p.x)*smoothstep(30.,100.,p.y)*smoothstep(872.,790.,p.y); vec2 q=p; q+=in_*vec2(3.2*sin(p.y*.021+T*1.3),2.6*cos(p.x*.018+T*1.1))*env;
  /* Whatever swims past pushes the water, and the plants bow. */
  vec2 d=p-wake.xy; q-=in_*d/(length(d)+30.)*wake.z*20.*exp(-length(d)/90.);
  float ring=0.; vec4 R[4]=vec4[4](r0,r1,r2,r3); for(int i=0;i<4;i++){ vec2 e=p-R[i].xy; float l=length(e*vec2(1.,1.15)); ring+=R[i].w*smoothstep(R[i].z,R[i].z-30.,l)*smoothstep(R[i].z-230.,R[i].z-40.,l); q-=in_*e/(l+20.)*R[i].w*10.*exp(-pow((l-R[i].z)/34.,2.)); }
  vec3 c=land(q); /* The net of light on the bottom. */
  float l=dot(c,vec3(.35,.5,.15)), net=smoothstep(.50,.78,l)*smoothstep(.34,.10,c.b-c.r*.62); vec3 deep=c*vec3(.20,.33,.46)+vec3(.0,.02,.05);
  vec3 lit=min(vec3(1.),c*1.16+vec3(.10,.08,.0)); float on=clamp(ring+glow,0.,1.3); c=mix(c,deep,dark*(1.-.86*min(1.,on*(.35+.65*net)))); c=mix(c,lit,net*min(1.,on));
  vec2 s=p-shadow.xy; s=vec2(s.x*cos(-shadow.w)-s.y*sin(-shadow.w),s.x*sin(-shadow.w)+s.y*cos(-shadow.w))/shadow.z+vec2(${SHADE[0]}.,${SHADE[1]}.)+1.5*vec2(sin(p.y*.05+T*2.),cos(p.x*.05+T*2.))*env; vec2 u=(s-vec2(80.,390.))/250.; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 f=texture(F,u); c=mix(c,f.rgb*mix(vec3(1.),vec3(.25,.35,.48),dark*(1.-.6*min(1.,on))),f.a*smoothstep(0.,.02,min(min(u.x,1.-u.x),min(u.y,1.-u.y)))); } return c;`, "vec3(.10,.42,.40)");
/** Foam, legs, arms and head, each on a sheet of its own, so none of them drags the other along. `kick`: -1 drawn up, 1 stretched out. */
const [HV, HF] = figureOf([214.615, 223.846, 325, 310], "uniform float part, kick, arm, puff, look, drift, dark;", `
  float sw=T*1.7;
  if(part<.5){ float leg=smoothstep(352.,318.,b.x), low=smoothstep(283.,262.,b.x+(b.y-375.)*.3), toe=smoothstep(272.,258.,b.x)*low; p=turn(p,vec2(268.,386.),low*(max(kick,0.)*.50+min(kick,0.)*.55+.10*sin(sw)*drift)); p=turn(p,vec2(334.,388.),leg*(-max(kick,0.)*.95-min(kick,0.)*.30+.07*sin(sw+.7)*drift)); p.y+=leg*max(kick,0.)*(352.-b.x)*.16; p.x-=leg*max(kick,0.)*(352.-b.x)*.12; }
  else if(part<1.5){ float low=smoothstep(446.,458.,b.y+(430.-b.x)*.35); p=turn(p,vec2(430.,458.),low*(-kick*1.25-.10*sin(sw+1.5)*drift)); p=turn(p,vec2(416.,430.),kick*.42+.08*sin(sw+2.)*drift); p.y+=max(kick,0.)*smoothstep(428.,470.,b.y)*20.; }
  else if(part<2.5){ float low=smoothstep(446.,472.,b.y); p=turn(p,vec2(487.,470.),low*(-arm*.50-.10*sin(sw+.4)*drift)); p=turn(p,vec2(444.,404.),-arm*.62-.07*sin(sw+1.2)*drift); }
  else if(part<3.5){ vec2 o=vec2(330.,345.); p+=(b-o)*(puff+.018*sin(T*2.2)*drift)*(1.-.5*smoothstep(350.,470.,b.x)); }
  else if(part<4.5){ float low=smoothstep(440.,462.,b.y); p=turn(p,vec2(326.,452.),low*(max(arm,0.)*.55+min(arm,0.)*.20+.10*sin(sw+.9)*drift)); p=turn(p,vec2(347.,392.),max(arm,0.)*.66+min(arm,0.)*.34+.07*sin(sw+.2)*drift); }
  else { p=turn(p,vec2(415.,385.),look); p.y+=1.8*sin(T*1.9)*drift; }`, `
  float eye=part>4.5?smoothstep(1.06,.98,min(length((own-vec2(396.5,280.5))*vec2(1.,.66)+vec2(0.,0.)),length((own-vec2(487.,312.))*vec2(1.,.68)))/30.)*smoothstep(.02,.16,max(c.r-c.b,.3-dot(c.rgb,vec3(.34)))):0.; c.rgb=mix(c.rgb,c.rgb*vec3(.34,.46,.58)+vec3(.0,.01,.03),dark*(1.-eye));`);
const HIM: Shader = [HV, HF.replace("texture(H,u)", "texture(H,(clamp(u,.003,.997)+vec2(mod(part+.5,3.)-fract(part+.5),step(2.5,part)))/vec2(3.,2.))")];

/** Where it swims: a pull, a glide, a pull. */
const at = path([[0, 388, 360, 0], [1.75, 388, 361, 0], [1.98, 380, 378, -.05], [KICKS[0], 392, 368, .02], [2.4, 462, 292, .15], [2.85, 474, 290, .07], [2.96, 468, 304, 0], [KICKS[1], 452, 306, -.05], [3.36, 322, 342, -.16], [3.8, 300, 352, -.08], [3.91, 306, 370, 0], [KICKS[2], 318, 362, .04], [4.3, 404, 300, .12], [4.7, 410, 306, .04], [5.5, 392, 392, 0], [6.3, 388, 408, 0], [SHOOT - .05, 388, 432, 0], [SHOOT + .06, 388, 400, 0], [SHOOT + .32, 384, 262, -.07], [SHOOT + .7, 382, 244, -.03], [8.3, 386, 330, .03], [9, 388, 360, 0], [END, 388, 360, 0]]);
const shade = (t: number) => { const [x, y, a] = at(t - .05); return [SHADE[0] + (x - MID[0]) * .84, SHADE[1] + (y - MID[1]) * .74, a]; };
const speed = (t: number) => { const [x, y] = at(t + .02), [u, v] = at(t - .02); return Math.min(1, Math.hypot(x - u, y - v) / .04 / 700); };
/** Drawn up, and stretched with a jerk; the arms the other way about. */
const ALL = [...KICKS, SHOOT];
const kick = (t: number) => ALL.reduce((s, a, i) => s - bump(t, a - .34, a - .06, a - .03, a + .05) + (i === 3 ? 1.15 : 1) * bump(t, a - .03, a + .13, a + .34, a + .85), 0);
const arm = (t: number) => ALL.reduce((s, a, i) => s + .75 * bump(t, a - .30, a - .05, a, a + .07) - (i === 3 ? 1.15 : .95) * bump(t, a, a + .2, a + .42, a + .95), 0) + .35 * bump(t, 5, 5.8, 6.4, SHOOT - .05) + .45 * bump(t, 7.7, 8.1, 8.3, 8.9);
const night = (t: number) => .34 * ease(t, KICKS[0], 2.5) + .26 * ease(t, KICKS[1], 3.5) + .26 * ease(t, KICKS[2], 4.5) + .10 * ease(t, 5, 6) - .96 * ease(t, SHOOT, SHOOT + .42);
/** Light that runs out over the bottom from where it kicked. */
const ring = (t: number, i: number) => { const g = t - ALL[i], [x, y] = at(ALL[i]), big = i === 3; return g < 0 || g > 2.4 ? [0, 0, 0, 0] : [SHADE[0] + (x - MID[0]) * .84 + 60, SHADE[1] + (y - MID[1]) * .7, (big ? 1150 : 620) * (1 - Math.exp(-g * 1.25)), (big ? 1.25 : 1) * ease(g, 0, .1) * (1 - ease(g, big ? 1.1 : .7, big ? 2.3 : 1.7))]; };

/** Its foam: where each ball ends up round it, and when it swells. The eyes stay free. */
const FOAM = Array.from({ length: 150 }, (_, i) => { const a = rnd(i + 1) * 6.283, far = Math.sqrt(rnd(i + 2)), x = 6 + Math.cos(a) * 205 * far, y = 62 + Math.sin(a) * 128 * far, low = Math.min(1, Math.max(0, (y + 70) / 190)); return { x, y, born: 4.75 + 1.45 * (1 - low) * .75 + .42 * rnd(i + 3), size: 21 + 26 * rnd(i + 4), front: i % 5 > 1, kind: i % 3 === 1 ? 0 : BALL, turn: (rnd(i + 5) - .5) * .9 }; }).sort((a, b) => a.y - b.y);
function foam(k: Kit, t: number, front: boolean) {
  const g = t - SHOOT; if (t < 4.7 || g > 3) return; const [hx, hy] = at(Math.min(t, SHOOT - .05)), n = Math.max(0, night(t)), dim = mix(1, .62, n);
  FOAM.forEach((f, i) => {
    if (f.front !== front) return; const e = ease(t, f.born, f.born + .5), eyes = Math.hypot((f.x - 54) / 116, (f.y + 66) / 66); if (e <= 0 || (front && eyes < 1 + f.size / 95)) return;
    let x = hx + f.x * (1 - .22 * (1 - e)) + 2.4 * Math.sin(t * 2.1 + i), y = hy + f.y + 26 * (1 - e) + 2.4 * Math.cos(t * 1.8 + i * 2), a = 1, size = f.size * (e + .18 * Math.sin(e * Math.PI)) * (1 + .03 * Math.sin(t * 3 + i) + .07 * bump(t, SHOOT - .3, SHOOT - .05, SHOOT, SHOOT + .04));
    if (g > 0) { const w = Math.atan2(f.y - 50, f.x * .9) + (rnd(i + 7) - .5) * .5, v = 560 + 760 * rnd(i + 8), d = (1 - Math.exp(-g * 2.5)) / 2.5, life = 1.3 + 1.4 * rnd(i + 9); x += Math.cos(w) * v * d + 12 * Math.sin(g * 3 + i) * g; y += Math.sin(w) * v * d - 46 * g * g; if (g > life) return; const pop = ease(g, life - .09, life); size *= (1 + .3 * pop); a = 1 - pop; const [fx, fy] = at(t); if (front) a *= clear(x, y, [fx + 54, fy - 62, 92]); }
    fly(k, f.kind, x, y, size, f.turn + g * 0, a, 1, [dim, mix(1, .72, n), mix(1, .84, n)]); });
}
function bubbles(k: Kit, t: number, front: boolean) {
  const [hx, hy] = at(t), face = [hx + 54, hy - 60, 98], n = Math.max(0, night(t)), c = [mix(1, .6, n), mix(1, .72, n), mix(1, .85, n)];
  for (let i = front ? 1 : 0; i < 34; i += 2) { // those it always has round it
    const rise = 24 + 20 * rnd(i), y = 860 - (((t - .9) * rise + 800 * rnd(i + 1)) % 800), x = 50 + 630 * rnd(i + 2) + 9 * Math.sin(t * 1.4 + i), on = ease(t, 1, 1.7) * (1 - ease(t, 9, 9.6)) * ease(y, 60, 130) * (1 - ease(y, 790, 850)); fly(k, 2 + i % 2, x, y, 4 + 6 * rnd(i + 3), 0, on * clear(x, y, face), 1, c); }
  ALL.forEach((from, j) => { const m = j === 3 ? 90 : 44; for (let i = front ? 1 : 0; i < m; i += 2) { // and those its feet leave behind
    const s = i + j * 200 + 50, born = from + .34 * i / m, h = t - born, life = 1.1 + 1.2 * rnd(s); if (h < 0 || h > life) continue; const [x0, y0] = at(born), w = (j === 3 ? 1.57 : [2.5, .7, 2.5][j]) + (rnd(s + 1) - .5) * 1.5, v = 120 + 320 * rnd(s + 2), d = (1 - Math.exp(-h * 2.6)) / 2.6, x = x0 - 40 + 90 * (rnd(s + 3) - .5) + Math.cos(w) * v * d + 9 * Math.sin(h * 4 + i), y = y0 + 90 + Math.sin(w) * v * d - 40 * h * h - 12 * h, kind = i % 5 < 2 ? 0 : i % 5 === 2 ? 1 : 2 + i % 2; fly(k, kind, x, y, (kind < 2 ? 6 + 12 * rnd(s + 4) ** 2 : 5 + 7 * rnd(s + 4)) * ease(h, 0, .15), 0, ease(h, 0, .06) * (1 - ease(h, life - .2, life)) * clear(x, y, face), 1, c); } });
  for (let i = front ? 1 : 0; i < 46; i += 2) { // blossoms and leaves, torn up from the bottom
    const g = t - SHOOT - .2 * rnd(i + 900), life = 1.7 + rnd(i + 901); if (g < 0 || g > life) continue; const w = -Math.PI * (.05 + .9 * rnd(i + 902)), v = 420 + 620 * rnd(i + 903), d = (1 - Math.exp(-g * 2)) / 2, x = 366 + 420 * (rnd(i + 904) - .5) + Math.cos(w) * v * d, y = 620 + 120 * rnd(i + 905) + Math.sin(w) * v * d + 50 * g * g; fly(k, 4 + i % 2, x, y, 9 + 10 * rnd(i + 906), i + g * 2, ease(g, 0, .1) * (1 - ease(g, life - .5, life)) * clear(x, y, face), Math.cos(g * 3 + i)); }
}
const shots = (w: number) => { const keys = [[.95, 388, 400, 1]]; for (let t = 1.7; t < 9.3; t += .38) { const [x, y] = at(t - .05); keys.push([t, x, y, 1]); } return [...keys.map(([t, x, y]) => w < 1 ? [t, mix(384, Math.min(510, Math.max(222, x + 2)), ease(t, 1.5, 2.3) * (1 - ease(t, 8.4, 9.2))), mix(404, y + 46, .35), 384] : [t, 367, Math.max(216, y + 14), 648]), w < 1 ? [END - 2, 366, 446, 384] : [END - 2, 367, 396, 654]]; };

export const froakie2 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - SHOOT; return g > 0 && g < .8 ? .35 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 656, bits: 7, more: { shade: 6 }, programs: { land: LAND, him: HIM },
  land: (t, env) => { const [x, y, a] = shade(t), [hx, hy] = at(t); return { F: 6, shadow: [mix(SHADE[0], x, env), mix(SHADE[1], y, env), 1, a * env], wake: [hx, hy + 60, env * speed(t)], dark: Math.max(0, night(t)) * env, glow: .30 * bump(t, 2.1, 3, 4.6, 5.6) * env, r0: ring(t, 0), r1: ring(t, 1), r2: ring(t, 2), r3: ring(t, 3) }; },
  draw: (k, t, { env, over, put }) => {
    const all = (front: boolean) => { k.clear(); foam(k, t, front); bubbles(k, t, front); over(); put(); }; all(false);
    const [x, y, a] = at(t), still = 1 - speed(t), deep = Math.max(0, night(t)) * .8 * env, K = kick(t) * env, A = arm(t) * env;
    for (const part of [0, 1, 3, 2, 4, 5]) { over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [mix(MID[0], x, env), mix(MID[1], y, env) + 4 * Math.sin(t * 1.7) * still * env, 1, a * env], squash: [1 - .035 * K, 1 + .035 * K], face: 1, T: t, env, open: 0, alpha: 1, part, kick: K, arm: A, drift: env * (.4 + .6 * still), dark: deep,
      puff: env * (ALL.reduce((s, b) => s + .10 * bump(t, b - .3, b - .05, b, b + .2), 0) + .22 * bump(t, 4.6, 5.6, SHOOT - .1, SHOOT + .1)), look: env * (.03 * Math.sin(t * 1.1) + .09 * bump(t, 1.2, 1.4, 1.6, 1.85) - .07 * bump(t, 5.3, 5.5, 5.8, 6) + .07 * bump(t, 5.9, 6.1, 6.35, 6.55) - .06 * bump(t, 8.2, 8.5, 8.8, 9.1)) }); }
    all(true);
  },
  score: ({ wind, thud, say }) => {
    const blub = (a: number, f: number, how: number) => thud(a, f, f * 1.7, .09, how), pull = (a: number, how: number, from: number, to: number) => { wind(a - .05, .75, { kind: "lowpass", tone: [[0, 260], [.25, 1100], [1, 220]], loud: [[.2, how]], pan: [from, to] }); thud(a, 120, 60, .16, how * .5); }, bell = (a: number, f: number, how: number) => { thud(a, f, f * .998, .8, how); thud(a, f * 2, f * 2, .5, how * .3); };
    wind(.9, 8.6, { kind: "lowpass", tone: [[0, 260], [.5, 330], [1, 240]], loud: [[.1, .10], [.85, .09]] }); say(656, 1.25, .45, 1); pull(KICKS[0], .5, -.1, .4); pull(KICKS[1], .5, .3, -.5); pull(KICKS[2], .5, -.4, .2); KICKS.forEach((a, i) => [0, 1, 2].forEach((j) => bell(a + .12 + j * .13, [392, 440, 494][i] * [1, 1.25, 1.5][j], .05)));
    for (let i = 0; i < 20; i++) blub(4.85 + i * .09, 260 + 20 * i + 120 * rnd(i), .06 + .002 * i); wind(4.8, 1.95, { kind: "lowpass", tone: [[0, 200], [1, 520]], loud: [[.9, .22]] });
    thud(SHOOT, 150, 46, .4, .7); wind(SHOOT, 2, { kind: "lowpass", tone: [[0, 2400], [.3, 1300], [1, 260]], loud: [[.05, .6], [.4, .3]] }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(SHOOT + .08 + i * .1, f, .07)); for (let i = 0; i < 26; i++) blub(SHOOT + .3 + 2.1 * rnd(i + 40), 420 + 620 * rnd(i), .06); say(656, 8.45, .4, 1.03);
  },
});
