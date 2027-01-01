// Frogadier, Chaos Rising 89. "Its swiftness is unparalleled." How does one show that? It kicks the lake up into the air, and then it is so quick that everything else stands still: every drop hangs where it is, the waves do not move, the light is cold. Only Frogadier goes here and there between them and gives each a tap. When time runs on, all of them fly at once.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 11.5, MID = [345, 400], KICK = 2.55, HOLD = 3.35, GO = 6.9;
/** Its own stops between the drops. */
const TAPS = [[3.85, 250, 338], [4.5, 462, 356], [5.15, 296, 312], [5.8, 448, 318]];
/** Time as everything else has it: it runs, comes to a stop, and runs on. */
const time = (t: number) => t < HOLD - .3 ? t : t < HOLD ? HOLD - .3 + .3 * (1 - (1 - (t - HOLD + .3) / .3) ** 2) / 2 : t < GO ? HOLD - .15 : t < GO + .15 ? HOLD - .15 + (t - GO) ** 2 / .3 : HOLD - .15 + t - GO - .075;
const LAND = landOf(CARD, 30, "uniform float cold, now, heave; uniform vec3 ring; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  float in_=smoothstep(30.,100.,p.x)*smoothstep(704.,630.,p.x)*smoothstep(872.,800.,p.y)*smoothstep(30.,90.,p.y), sea=smoothstep(430.,560.,p.y), leaf=smoothstep(330.,200.,p.y)*smoothstep(330.,220.,p.x); vec2 q=p;
  q+=in_*env*(sea*vec2(5.*sin(p.y*.03+now*2.2),4.*sin(p.x*.022+now*2.6))+leaf*vec2(3.5*sin(now*2.+p.y*.03),2.*cos(now*1.7+p.x*.03))+(1.-sea)*(1.-leaf)*vec2(1.5*sin(now+p.y*.02),0.)); q.y+=in_*sea*heave*26.*sin(p.x*.016+1.2)*smoothstep(560.,660.,p.y);
  float far=length((p-ring.xy)*vec2(1.,1.9)); q+=in_*sea*(p-ring.xy)/(far+20.)*ring.z*16.*sin(far*.07-now*11.)*exp(-far/260.);
  vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2)); vec3 blue=mix(vec3(.02,.05,.26),vec3(.46,.76,1.),smoothstep(.04,.92,l)); blue=mix(blue,c,.20); return mix(c,blue*.80,cold*(.82+.18*smoothstep(120.,420.,length(p-vec2(360.,380.)))));`, "vec3(.16,.40,.62)");
/** Its body and its four limbs, each laid on its own, so none of them drags the other along. */
const HIM: Shader = figureOf([72.692, 175.769, 483.85, 507.3], "uniform float crouch, kick, reach, back, scarf, away, part;", `
  if(part<.5){ float tail=smoothstep(352.,300.,b.x)*smoothstep(298.,282.,b.y)*smoothstep(215.,235.,b.y), head=smoothstep(272.,246.,b.y)*smoothstep(330.,352.,b.x)*(1.-tail); p=turn(p,vec2(410.,280.),head*(.06*crouch-.05*kick+.018*sin(T*1.7)*env)); p.y+=tail*scarf*7.*sin(T*9.+b.x*.04); p=turn(p,vec2(345.,275.),tail*scarf*.13); }
  else if(part<1.5){ p=turn(p,vec2(345.,308.),back+.05*sin(T*1.9)*env); p=turn(p,vec2(225.,375.),smoothstep(360.,390.,p.y)*(back*.45+.06*sin(T*1.9-.8)*env)); }
  else if(part<2.5){ p=turn(p,vec2(322.,426.),-crouch*.26+kick*.32); p=turn(p,vec2(222.,477.),smoothstep(470.,496.,p.y)*(crouch*.40-kick*.34)); }
  else if(part<3.5){ p=turn(p,vec2(460.,368.),reach+.05*sin(T*2.1+1.)*env); p=turn(p,vec2(521.,490.),smoothstep(480.,505.,p.y)*reach*.45); }
  else { p=turn(p,vec2(372.,442.),crouch*.24-kick*.40); p=turn(p,vec2(466.,488.),smoothstep(486.,493.,p.y)*(-crouch*.42+kick*.45)); }`, `
  vec2 a=own; float cut=377.+(325.-a.x)*.72; bool arm=a.x<352.&&a.y<min(cut,322.+(350.-a.x)*1.2)&&a.y>297.+(345.-a.x)*.25, leg=a.x<(a.y>500.?300.:337.)&&a.y>=cut&&a.y>398., hand=a.y>360.&&a.x>min(450.+(a.y-365.)*.42,a.y>505.?470.:999.), foot=!hand&&a.y>430.&&a.x>(a.y>500.?300.:352.);
  bool on=part<.5?!((arm&&a.x<340.)||(leg&&a.x<325.)||(hand&&a.y>374.)||(foot&&(a.x>388.||a.y>454.))):part<1.5?arm:part<2.5?leg:part<3.5?hand:foot; if(!on) c.a=0.;
  /* What the painting shows of the water before its feet stays before them. */
  c.a*=1.-texture(M,(w-30.)/vec2(674.,842.)).g*(1.-away);`);
const SPLASH: Shader = figureOf([0, 0, 195, 200], "uniform float cold;", "", "float l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,c.rgb*vec3(.86,.94,1.05),cold);");

const at = path([[0, 345, 400], [2.05, 345, 400], [2.4, 338, 428], [KICK, 342, 420], [2.85, 352, 330], [3.2, 350, 312], [3.62, 350, 312], [3.74, 262, 337], [TAPS[0][0], 250, 338], [4.28, 247, 341], [4.4, 450, 356], [TAPS[1][0], 462, 356], [4.93, 465, 359], [5.05, 308, 313], [TAPS[2][0], 296, 312], [5.58, 293, 315], [5.7, 436, 319], [TAPS[3][0], 448, 318], [6.2, 451, 321], [6.34, 356, 330], [6.45, 348, 332], [GO, 348, 332], [7.1, 348, 312], [7.45, 346, 330], [7.72, 345, 436], [7.85, 345, 440], [8.3, 345, 396], [8.7, 345, 400], [END, 345, 400]]);
const speed = (t: number) => { const [x, y] = at(t + .02), [u, v] = at(t - .02); return Math.min(1, Math.hypot(x - u, y - v) / .04 / 900); };
const cold = (t: number) => ease(t, HOLD - .25, HOLD + .1) * (1 - ease(t, GO - .02, GO + .22));
/** Each drop: thrown up by the kick, held, tapped by whoever comes near it, and off. */
const DROPS = Array.from({ length: 170 }, (_, i) => { const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (.10 + 1.15 * rnd(i) ** .8), v = 380 + 860 * rnd(i + 200) ** .8; return { x: 330 + side * 90 * rnd(i + 400), y: 575 + 40 * rnd(i + 401), vx: Math.cos(a) * v, vy: Math.sin(a) * v, late: .16 * rnd(i + 600), size: 7 + 17 * rnd(i + 800) ** 2.2, kind: [0, 2, 4, 2, 5, 3, 4, 1][i % 8] }; });
const DRAG = 1.5, held = (i: number, g: number) => { const d = DROPS[i], s = (1 - Math.exp(-g * DRAG)) / DRAG; return [d.x + d.vx * s, d.y + d.vy * s + 210 * g * g]; };
const tapped = DROPS.map((_, i) => { const [x, y] = held(i, HOLD - .15 - KICK - DROPS[i].late); let best = 0, far = 1e9; TAPS.forEach(([, a, b], j) => { const d = Math.hypot(x - a - 40, y - b); if (d < far) { far = d; best = j; } }); return TAPS[best][0] - .1 + .32 * rnd(i + 950); });
function water(k: Kit, t: number, front: boolean) {
  k.clear(); const [hx, hy] = at(t), face = [hx + 85, hy - 168, 92], now = time(t), c = cold(t);
  for (let i = front ? 1 : 0; i < DROPS.length; i += 2) {
    const d = DROPS[i], g = now - KICK - d.late; if (g < 0) continue; let [x, y] = held(i, g); const when = tapped[i], hit = t > when ? 1 : 0, u = Math.max(0, t - GO - .5 * rnd(i + 970) * .15); let a = ease(g, 0, .07);
    if (u > 0) { const [x0, y0] = held(i, HOLD - .15 - KICK - d.late), w = Math.atan2(y0 - 300, x0 - 348), v = 520 + 520 * rnd(i + 980), s = (1 - Math.exp(-u * 2.4)) / 2.4; x = x0 + Math.cos(w) * v * s; y = y0 + Math.sin(w) * v * s * .9 + 330 * u * u; if (y > 700 + 130 * rnd(i + 990)) continue; a *= 1 - ease(u, 1.1, 1.7); }
    const lit = bump(t, when, when + .07, when + .12, when + .6), wob = hit && t < GO ? .10 * Math.sin((t - when) * 16) * Math.exp(-(t - when) * 2.2) : 0, one = 1 + .9 * lit; x += wob * 60; if (x < 20 || x > 714 || y > 880 || y < 10) continue;
    fly(k, d.kind, x, y, d.size * (front ? 1.15 : .9) * (1 + lit * .18 + wob), i + (u > 0 ? u * 5 : g * 1.5) * (i % 4 < 2 ? 1 : -1), a * clear(x, y, face), 1, [mix(1, .86, c) * one, mix(1, .95, c) * one, mix(1, 1.06, c) * one]); }
  for (let i = front ? 1 : 0; i < 60; i += 2) { // where it comes down again
    const h = t - 7.74 - .1 * rnd(i + 1200), life = .7 + .6 * rnd(i + 1201); if (h < 0 || h > life) continue; const a = -Math.PI * (.06 + .88 * rnd(i + 1202)), v = 260 + 330 * rnd(i + 1203), s = (1 - Math.exp(-h * 1.8)) / 1.8, x = 330 + 130 * (rnd(i + 1204) - .5) + Math.cos(a) * v * s, y = 600 + Math.sin(a) * v * s + 380 * h * h; fly(k, [0, 2, 4, 5][i % 4], x, y, 6 + 12 * rnd(i + 1205), i + h * 4, ease(h, 0, .05) * (1 - ease(h, life - .3, life)) * clear(x, y, face), 1); }
}
const shots = (w: number) => (w < 1 ? [[.95, 350, 400, 384], [2.3, 348, 410, 384], [3.3, 352, 360, 384], [TAPS[0][0], 318, 340, 384], [TAPS[1][0], 400, 350, 384], [TAPS[2][0], 340, 330, 384], [TAPS[3][0], 400, 330, 384], [GO, 352, 350, 384], [7.9, 350, 410, 384], [END - 2, 366, 446, 384]]
  : [[.95, 366, 340, 648], [2.3, 364, 350, 654], [3.15, 366, 268, 654], [4.6, 366, 282, 654], [5.9, 366, 264, 654], [GO, 366, 270, 654], [7.15, 366, 266, 654], [8, 366, 362, 654], [END - 2, 366, 372, 654]]);

export const frogadier2 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - 7.74; return g > 0 && g < .8 ? .4 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .4, .8)) : 0; }, voice: 657, bits: 6, more: { splash: 6 }, programs: { land: LAND, him: HIM, splash: SPLASH },
  land: (t, env) => ({ cold: cold(t) * env, now: time(t), heave: env * (bump(time(t), KICK - .05, KICK + .25, KICK + .4, KICK + 1.3) + .8 * bump(t, 7.7, 7.9, 8, 8.7)), ring: [335, 615, env * (bump(time(t), KICK, KICK + .2, KICK + .4, KICK + 1.5) + bump(t, 7.72, 7.9, 8.1, 9))] }),
  draw: (k, t, { env, over, put }) => {
    const now = time(t), c = cold(t), jet = (x: number, face: number, size: number, from: number, long: number, clock: number) => { const h = (clock - from) / long; if (h <= 0 || h >= 1) return; const up = 4 * h * (1 - h), y = 640 + 110 - up * 260 * size; over(); k.net(k.programs.splash, { H: 6, M: 1, res: k.res, cam: k.cam, mid: [97, 200], pose: [x, y + 100 * size, size, face * .22], squash: [1, 1], face, T: t, env, open: 0, alpha: ease(h, 0, .12) * (1 - ease(h, .78, 1)), cold: c }); };
    jet(225, 1, 1.05, KICK - .02, 1.15, now); jet(470, -1, 1.15, KICK + .03, 1.2, now); jet(250, 1, .8, 7.72, .95, t); jet(440, -1, .85, 7.75, 1, t); water(k, t, false); put();
    const [x, y] = at(t), s = speed(t), low = bump(t, 2.1, 2.38, 2.44, KICK + .06) + bump(t, 7.66, 7.78, 7.86, 8.25), kick = bump(t, KICK - .06, KICK + .18, KICK + .45, HOLD + .2) + .55 * bump(t, 7, 7.12, 7.3, 7.65), tap = TAPS.reduce((q, [a]) => q + bump(t, a - .16, a + .02, a + .12, a + .42), 0), away = ease(t, 2.5, 2.7) * (1 - ease(t, 7.6, 7.72)), lean = Math.max(-.16, Math.min(.16, (at(t + .03)[0] - at(t - .03)[0]) * .004));
    const one = (dt: number, alpha: number) => { const [u, v] = dt ? at(t - dt) : [x, y]; for (const part of [3, 1, 4, 0, 2]) { over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [mix(MID[0], u, env), mix(MID[1], v, env) + env * 3 * Math.sin(t * 2) * (1 - away), 1, env * (lean + .05 * bump(t, KICK, KICK + .2, KICK + .5, HOLD + .1))], squash: [1, 1], face: 1, T: t, env, open: 0, alpha, away: away * env, part, crouch: env * low, kick: env * kick, reach: env * (-.75 * tap - .35 * kick + .25 * low), back: env * (.35 * kick + .30 * tap + .5 * bump(t, GO - .1, GO + .05, GO + .3, GO + .7) - .15 * low), scarf: env * (.25 + .75 * Math.max(s, bump(t, KICK, KICK + .2, KICK + .5, HOLD), bump(t, 7.3, 7.5, 7.7, 7.9))) }); } };
    if (s > .3) [.11, .07, .035].forEach((dt, i) => one(dt, env * s * (.15 + .10 * i))); one(0, 1); water(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const bell = (a: number, f: number, how: number) => { thud(a, f, f * .998, .9, how); thud(a, f * 2.01, f * 2, .5, how * .3); }, splash = (a: number, how: number) => { thud(a, 130, 50, .25, how); wind(a, 1.1, { kind: "bandpass", tone: [[0, 900], [.25, 2400], [1, 700]], loud: [[.1, how * .8], [.4, how * .3]], q: .5 }); };
    say(657, 1.3, .5, 1); wind(.9, 2.3, { kind: "lowpass", tone: [[0, 500], [1, 700]], loud: [[.5, .10]] }); splash(KICK, .7); wind(HOLD - .3, .5, { kind: "lowpass", tone: [[0, 2400], [1, 160]], loud: [[.1, .3]] }); wind(HOLD, 3.6, { kind: "lowpass", tone: [[0, 190], [1, 230]], loud: [[.3, .13], [.9, .13]] });
    TAPS.forEach(([a], i) => { wind(a - .24, .32, { tone: [[0, 700], [.5, 2000], [1, 800]], loud: [[.5, .22]], q: .7, pan: i % 2 ? [-.5, .5] : [.5, -.5] }); [0, 1, 2, 3, 4].forEach((j) => bell(a + j * .075, [587, 659, 784, 880][i] * [1, 1.25, 1.5, 2, 2.5][j], .045)); });
    say(657, GO - .2, .6, 1.08); splash(GO, .55); wind(GO, 1.3, { kind: "highpass", tone: [[0, 3200], [1, 2600]], loud: [[.15, .16], [.5, .07]] }); splash(7.74, .55); for (let i = 0; i < 14; i++) thud(7.9 + i * .07, 600 + 700 * rnd(i), 500, .05, .05);
  },
});
