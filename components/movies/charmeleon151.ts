// Charmeleon, 151 169. It looks down into the glowing valley. The lava cools, and everything gets grey and dark.
// It does not like that. Its tail lashes, its flame flares up, and the lava lights again, thread by thread, from the top down into the valley, until the smoke stands bright behind it as on the card.
// The sparks are the card's yellow squares; the torn flames come out of its own.
import { bump, ease, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.4, MID = [440, 226], FACE = [402, 238, 36], TIP = [501, 213], FLARE = 5.3, RUN = 5.55;
const GLSL = `uniform vec4 fire; uniform float run, tremor; /* fire: how dark, how strong its flame is, how high, and how much light comes from below */
vec3 night(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); return mix(vec3(l),c,.6)*vec3(.15,.125,.15); }
float near(vec2 p, float wide){ vec2 d=p-vec2(501.,192.-fire.z*26.); return exp(-dot(d,d)/(wide*wide)); }
/* The thread: has the fire come this far, and is it here right now? */
vec2 thread(float order){ float d=run-order; return vec2(smoothstep(0.,.03,d),exp(-pow(d/.045,2.))); }
float haze(vec2 p){ vec3 k=mask(p); return min(k.g/.45,1.)*thread(k.b).x; }`;
const LAND = landOf(CARD, 30, GLSL, `vec3 c0=land(p); float pale=smoothstep(.55,.75,min(c0.r,min(c0.g,c0.b))+.06); vec2 q=p+pale*env*(vec2(ns(p*.012+vec2(T*.3,0.)),ns(p*.012+vec2(5.,T*.42)))-.5)*vec2(18.,26.); vec3 cq=land(q); q=mix(p,q,smoothstep(.5,.66,min(cq.r,min(cq.g,cq.b))+.06));
  vec3 c=land(q), m=mask(p); vec2 h=thread(m.b); float cold=fire.x, lava=clamp((m.g-.46)/.5,0.,1.);
  float valley=smoothstep(.1,1.,fire.w+(p.y-500.)*.0006-pale*.0); vec3 o=mix(night(c),c,1.-cold*(1.-valley));
  o+=c*vec3(1.05,.5,.3)*fire.y*near(p,90.+80.*fire.z)*cold*.9*(1.-valley);
  vec3 ember=c*vec3(.34,.13,.08); vec3 glow=c*(1.06+.1*sin(T*3.+p.y*.03)*env)+vec3(.35,.28,.12)*h.y*cold; o=mix(o,mix(c,mix(ember,glow,h.x),cold),lava);
  float z=haze(p); o+=(c*.9+vec3(.07,.04,.0))*vec3(1.1,.72,.3)*z*cold*(1.-lava)*(1.-.6*valley)*1.1; return o;`, "vec3(.07,.055,.05)");
const HIM: Shader = figureOf([350, 140, 180, 172], "uniform float size, lash, air, look, angry;", `
  float f=smoothstep(480.,486.,b.x)*smoothstep(220.,211.,b.y), up=max(0.,${TIP[1]}.-b.y)/54., tail=smoothstep(462.,506.,b.x)*smoothstep(292.,232.,b.y), head=smoothstep(432.,404.,b.x+(b.y-240.)*.35)*smoothstep(290.,262.,b.y);
  vec2 g=b-vec2(${TIP[0]}.,${TIP[1]}.), zs=vec2(mix(min(size,1.),pow(max(size,1.),.62),step(1.,size)),size), h=g*zs; h.x+=sin(T*11.-up*3.2)*up*up*3.4*env*min(size,1.6)+sin(T*17.3-up*5.)*up*1.1*env-lash*up*up*9.; p+=f*(h-g);
  p=mix(p,turn(p,vec2(480.,268.),lash*.3+sin(T*1.8)*.03*env),tail); float body=smoothstep(296.,262.,b.y)*(1.-tail); p.y-=body*3.4*air*smoothstep(385.,440.,b.x+40.); p=mix(p,turn(p,vec2(418.,256.),look*.16),head); p+=head*angry*vec2(-3.,3.);`, `
  vec3 day=c.rgb; float flame=smoothstep(481.,486.,own.x)*smoothstep(217.,211.,own.y), v=smoothstep(.1,1.,fire.w), e=fire.y*near(w,62.+75.*fire.z);
  vec3 lo=mix(day,mix(night(day)*1.15+day*vec3(1.35,.8,.55)*e,day,v),fire.x); lo+=day*vec3(.5,.28,.08)*fire.x*(1.-v)*haze(vec2(330.,w.y+260.))*1.4; lo+=day*vec3(.26,.12,.05)*fire.z*near(w,120.); c.rgb=mix(lo,day*(1.+.25*fire.z)+vec3(.06,.02,0.)*fire.z,flame);`, `vec3 mask(vec2 p){ return texture(M,(clamp(p,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; }
${GLSL}`);

const flame = (t: number) => 1 - .45 * bump(t, 2.3, 3.6, FLARE - .35, FLARE) + 1.5 * bump(t, FLARE - .02, FLARE + .2, FLARE + .8, FLARE + 2.1);
const fire = (t: number) => { const s = flame(t); return [ease(t, 2.1, 3.9) * (1 - ease(t, 8.05, 8.35)), Math.min(1, s) * (.94 + .06 * Math.sin(t * 19)), Math.max(0, s - 1) / 2.3, ease(t, RUN + .75, RUN + 2.3)]; };
const run = (t: number) => (t < RUN ? -.2 : -.05 + 1.15 * Math.min(1, (t - RUN) / 1.9) ** 1.25);
const shots = (wide: number) => (wide < 1
  ? [[.95, 410, 450, 300], [2.2, 416, 446, 280], [4, 420, 424, 270], [FLARE, 430, 390, 272], [FLARE + .6, 416, 396, 300], [7.2, 372, 430, 340], [END - 2, 366, 446, 342]]
  : [[.95, 420, 300, 560], [2.2, 424, 286, 490], [4, 428, 262, 456], [FLARE, 428, 232, 450], [FLARE + .6, 410, 232, 530], [7.2, 372, 312, 648], [END - 2, 366, 324, 654]]);
const quake = (t: number) => (t > FLARE ? .5 * Math.exp(-(t - FLARE) * 4) * ease(t, FLARE, FLARE + .08) : 0);

/** Where the threads run, from the top down: for the sparks they throw. */
const THREADS = [[[560, 130], [551, 240], [588, 330], [580, 450], [586, 560]], [[24, 330], [42, 400], [55, 560], [100, 680]], [[86, 200], [95, 330], [142, 480]]];
const along = (line: number[][], p: number) => { const f = Math.min(.999, p) * (line.length - 1), i = Math.floor(f), u = f - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * u, line[i][1] + (line[i + 1][1] - line[i][1]) * u]; };
function bits(k: Kit, t: number, front: boolean) {
  k.clear(); const d = fire(t);
  // Always a few, rising out of the valley; hardly any when it is cold.
  for (let i = front ? 1 : 0; i < 60; i += 2) { const life = 3 + 2 * rnd(i), g = (t + life * rnd(i + 1)) % life, x = 30 + 660 * rnd(i + 2) + 18 * Math.sin(g * 1.7 + i), y = 830 - 640 * (g / life) * (.6 + .5 * rnd(i + 3)), a = Math.min(1, 1 - d[0] * .9 + d[3]); fly(k, 0, x, y, (2.6 + 3.6 * rnd(i + 4) ** 2) * (front ? 1.3 : .9), i + g, .95 * a * ease(t, .5, 1) * ease(g, 0, .4) * (1 - ease(g, life - .8, life)) * clear(x, y, FACE), Math.cos(g * 2 + i)); }
  const g0 = t - FLARE; if (g0 < 0) return;
  for (let i = front ? 1 : 0; i < 150; i += 2) {
    const g = g0 - .5 * rnd(i + 60) ** 1.4, life = .9 + 1.1 * rnd(i + 61); if (g < 0 || g > life) continue; const a = -Math.PI / 2 + (rnd(i + 62) - .5) * 2.2, r = (140 + 320 * rnd(i + 63)) * slow(g, 2), x = TIP[0] + Math.cos(a) * r + 16 * Math.sin(g * 5 + i), y = TIP[1] - 46 + Math.sin(a) * r + 30 * g * g;
    fly(k, 0, x, y, (2.8 + 4.4 * rnd(i + 64)) * ease(g, 0, .07), i + g * 6, (1 - ease(g / life, .6, 1)) * clear(x, y, FACE), Math.cos(g * 7 + i), [1.1, .5 + .5 * (1 - g / life), .6]);
  }
  // Where the fire comes along, the lava spits.
  for (let j = 0; j < THREADS.length; j++) for (let i = front ? 1 : 0; i < 64; i += 2) {
    const p = rnd(i + j * 90 + 120), [x0, y0] = along(THREADS[j], p), order = y0 / 872 * .62 + (x0 < 150 ? .3 : 0), at = RUN + 1.9 * Math.max(0, (order + .05) / 1.15) ** .8, g = t - at, life = .8 + .8 * rnd(i + j + 121); if (g < 0 || g > life) continue;
    const vx = (rnd(i + j + 122) - .5) * 190, x = x0 + vx * g, y = y0 - (90 + 170 * rnd(i + j + 123)) * g + 210 * g * g; fly(k, 0, x, y, (3 + 4.6 * rnd(i + j + 124)) * ease(g, 0, .06), i + g * 5, (1 - ease(g / life, .6, 1)) * clear(x, y, FACE), Math.cos(g * 6 + i), [1.12, 1.05, 1]);
  }
  if (!front) for (let i = 0; i < 14; i++) { const g = g0 - .1 - .05 * i, life = .5 + .3 * rnd(i + 90); if (g < 0 || g > life) continue; const p = g / life; fly(k, 2, TIP[0] - 2 + (rnd(i + 91) - .5) * 44 * slow(g, 3), TIP[1] - 56 - (60 + 70 * rnd(i + 92)) * slow(g, 2.6), (28 - 20 * p) * (.6 + .5 * rnd(i + 93)) * ease(g, 0, .08), (rnd(i + 94) - .5) * .7, 1 - ease(p, .55, 1)); }
}

export const charmeleon151 = young({
  end: END, shots, quake, voice: 5, top: 60, bits: 3, programs: { land: LAND, him: HIM }, land: (t) => ({ fire: fire(t), run: run(t), tremor: 0 }),
  draw: (k, t, { env, over, put }) => {
    bits(k, t, false); put(); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, fire: fire(t), run: run(t), size: flame(t),
      lash: env * (.5 * bump(t, 3.5, 3.8, 3.85, 4.1) - .6 * bump(t, 3.95, 4.2, 4.25, 4.5) + .9 * bump(t, 4.45, 4.95, 5.05, FLARE) - .75 * bump(t, FLARE - .12, FLARE + .08, FLARE + .2, FLARE + .9)), air: env * (.5 * Math.sin(t * 2.2) + bump(t, 4.5, 5.1, FLARE, FLARE + .5)), look: env * (-.55 * bump(t, 2.5, 3.2, 4.3, 4.8) + .7 * bump(t, 4.7, FLARE, FLARE + .5, FLARE + 1.1) - .45 * bump(t, FLARE + .8, 6.6, 7.3, 8.2)), angry: env * bump(t, 2.5, 3.2, 4.4, 4.9) });
    bits(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const fizz = (at: number, n: number, how: number) => { for (let i = 0; i < n; i++) wind(at + i * .1 + .07 * rnd(i + at), .05 + .06 * rnd(i), { tone: [[0, 1300 + 1500 * rnd(i + 2)], [1, 600]], loud: [[.1, how * (.4 + .6 * rnd(i + 3))]], q: 1.2 }); };
    wind(.3, 3.4, { deep: true, kind: "lowpass", tone: [[0, 380], [1, 110]], loud: [[.15, .7], [.6, .4]] }); fizz(.4, 20, .1); wind(2.2, 1.7, { kind: "bandpass", tone: [[0, 1100], [1, 260]], loud: [[.3, .16]], q: .8 });
    for (const [at, how] of [[3.55, .6], [4, .7], [4.55, 1]]) wind(at, .35, { tone: [[0, 500], [.5, 1500], [1, 600]], loud: [[.5, .24 * how]], q: 1.2, pan: [.1, .5] });
    say(5, FLARE - .25, .66, .96); thud(FLARE, 110, 34, 1.1, 1); wind(FLARE, 1.6, { deep: true, kind: "lowpass", tone: [[0, 260], [.1, 1500], [1, 180]], loud: [[.05, 1.2], [.4, .5]] }); fizz(FLARE + .1, 14, .15);
    wind(RUN, 2.7, { deep: true, kind: "lowpass", tone: [[0, 90], [.5, 420], [1, 200]], loud: [[.35, 1], [.75, .7]] }); wind(RUN + .1, 2.3, { tone: [[0, 500], [.6, 1500], [1, 600]], loud: [[.5, .28], [.8, .12]], q: .5, pan: [.5, -.5] }); fizz(RUN + .2, 24, .17); for (let i = 0; i < 6; i++) wind(RUN + .2 + i * .27, .06, { tone: [[0, 1700], [1, 450]], loud: [[.1, .28]], q: 1, pan: [.7 - i * .26, .7 - i * .26] });
  },
});
