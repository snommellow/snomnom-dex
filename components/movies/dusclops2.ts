// Dusclops, Shrouded Fable 69. It looks over the hedge with its one round eye, and whatever it looks at has to follow. First a leaf that was falling; then all leaves, the flowers of the hedge, the ball tugs at its place, and the garden hose rises like a snake before its charmer. Rings of its eye's own two blues run over the dark garden. Then it blinks, and everything falls back to where it was.
import { bump, ease, mix, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";
import { swing, vineOf, flat } from "./vines";

const END = 11.5, MID = [257, 420], EYE = [257, 352], PULSES = [1.9, 3.0, 4.1, 5.05, 5.85, 6.5], BLINK = 7.1;
/** Where the hose lies (laid out by frogs/cut8.py), from beyond the picture to its mouth. */
const HOSE: [number, number][] = [[787.9, 809.3], [769.6, 805.2], [751.3, 801.2], [733.0, 797.1], [714.7, 793.1], [696.3, 789.5], [678.1, 784.9], [660.0, 779.9], [641.7, 775.8], [623.5, 771.4], [605.2, 768.8], [586.5, 767.5], [567.7, 766.6], [549.1, 768.3], [530.9, 771.6], [512.6, 775.4], [494.5, 780.2], [476.3, 784.5], [458.4, 790.0], [440.8, 796.7], [423.3, 803.3], [405.7, 809.9], [388.1, 816.4], [370.6, 823.0], [353.1, 829.7], [335.7, 836.7], [318.3, 843.8], [301.0, 851.0]];
const LAND = landOf(CARD, 30, `uniform vec4 rings[3]; uniform float dark_, tug, shake; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.5,length((p-c)/r)); }`, `
  float in_=smoothstep(30.,80.,p.x)*smoothstep(704.,650.,p.x); vec2 q=p; float tree=smoothstep(215.,90.,p.y)*smoothstep(95.,150.,p.x)*smoothstep(460.,400.,p.x); q.y+=tree*(2.2*sin(T*1.5+p.x*.02)*env+tug*4.*sin(T*6.+p.x*.03)); float hedge=smoothstep(440.,475.,p.y)*smoothstep(700.,640.,p.y)*smoothstep(112.,140.,p.x); q.y+=hedge*in_*(shake*9.*sin(p.x*.035+T*15.)+tug*3.*sin(p.x*.03-T*5.)); q.x+=hedge*tug*(p.x-257.)*.02;
  float ball=round_(p,vec2(42.,858.),vec2(150.)); q.y+=ball*(tug*6.*abs(sin(T*7.))+shake*10.*abs(sin(T*12.))); q.x+=ball*tug*2.5*sin(T*5.);
  vec3 c=land(q); float far=length(p-vec2(${EYE[0]}.,${EYE[1]}.)), l=dot(c,vec3(.3,.5,.2)); vec3 deep=c*vec3(.26,.24,.36)+vec3(.035,.012,.075)*smoothstep(.1,.5,l); c=mix(c,deep,dark_*(.72+.28*smoothstep(90.,420.,far)));
  /* The painted ring of its eye, grown: the blue or the violet of it between two thick black lines, each with the gap at the upper left that the card's has. */
  float ang=atan(p.y-${EYE[1]}.,p.x-${EYE[0]}.); for(int i=0;i<3;i++){ vec4 r=rings[i]; if(r.w<=0.) continue; float wob=(ns(vec2(cos(ang),sin(ang))*3.+r.z*5.)-.5)*9., d=far-r.x-wob, half_=r.y*r.w, thick=5.6*r.w*(.85+.3*ns(vec2(ang*4.,r.z))), a=fract((ang+2.35+r.z*1.3)/6.2832+.5)-.5; float gap=smoothstep(.0,3.,abs(a)*6.2832*far-15.), gap2=smoothstep(.0,3.,abs(fract(a+.97)-.5)*6.2832*far-9.);
    vec3 k=mix(mix(vec3(.34,.70,.93),vec3(.40,.52,.80),smoothstep(-.2,1.,cos(ang-.6))*.0+smoothstep(half_*.1,half_*.9,d)*.55),vec3(.53,.32,.60),step(.5,fract(r.z*.5))); k*=1.-.25*dark_; c=mix(c,k,smoothstep(1.,-1.,abs(d)-half_)*step(.5,r.w)); float ln=max(smoothstep(1.,-1.,abs(d-half_)-thick*.5)*gap,smoothstep(1.,-1.,abs(d+half_)-thick*.5)*gap2); c=mix(c,vec3(.008,.008,.014),ln); }
  return c;`, "vec3(.10,.40,.46)");
const HIM: Shader = figureOf([112.308, 218.846, 302.69, 248.85], "uniform float glow, blink, down; uniform vec2 gaze;", `
  float wisp=smoothstep(262.,232.,b.y)*smoothstep(262.,345.,b.x), knot=smoothstep(282.,250.,b.y); p.y+=wisp*(6.*sin(T*3.4-b.x*.05)*env+glow*10.*sin(T*9.-b.x*.07)); p.x+=knot*2.*sin(T*1.8)*env; float up_=(470.-b.y)/250.; p.x+=up_*4.*sin(T*1.2)*env; p.y-=(470.-b.y)*(.012*sin(T*2.)*env+glow*.035); float iris=smoothstep(19.,12.,length(b-vec2(257.,353.))); p+=iris*gaze; p.y+=down+smoothstep(450.,466.,b.y)*18.;`, `
  vec2 e=own-vec2(257.,353.); float r=length(e), eye=smoothstep(27.5,26.,r); float lid=step(e.y,mix(-30.,29.,min(1.,blink*1.05))); vec3 skin=vec3(.245,.43,.49), shut=mix(skin,vec3(.01,.01,.02),smoothstep(3.4,2.2,abs(e.y-mix(-30.,6.,blink)))*step(.02,blink)*step(r,24.5)); vec3 body=c.rgb; float l=dot(c.rgb,vec3(.33)); vec3 deep=c.rgb*vec3(.34,.32,.46)+vec3(.10,.04,.14)*exp(-r/60.)*smoothstep(.05,.2,l); body=mix(body,deep,glow*(1.-eye)); body=mix(body,min(vec3(1.),body*1.22),glow*eye); float covered=eye*step(r,24.5)*lid*step(.02,blink); body=mix(body,mix(shut,shut*vec3(.40,.38,.52)+vec3(.08,.03,.11)*step(.1,shut.g),glow),covered); c.rgb=body;
  /* The hedge and the trunk lie before it. */
  c.a*=1.-texture(M,(w-30.)/vec2(674.,842.)).g;`);

/** What lies and hangs about: cell, where it belongs, how large; when it is called, and on which round it goes. */
const THINGS = [[0, 435.5, 157, 28.5, 2.0], [1, 335.5, 166, 24.5, 1.3], [2, 216, 204, 23, 2.25], [3, 142, 335.5, 18.5, 2.5], [4, 236.5, 521.5, 24.5, 3.2], [5, 399, 516, 23, 3.35], [6, 510, 563.5, 22, 3.6], [7, 618, 525, 23, 3.5], [8, 476, 739, 26, 4.2], [9, 308, 766.5, 20, 4.25], [10, 255.5, 804.5, 28.5, 4.35], [11, 604, 847, 34, 4.45]];
const turned = (t: number) => { const a = t - 1.3; return a < 0 ? 0 : 1.1 * a + .30 * Math.min(a, 5.8) ** 2; };
const place = (i: number, t: number) => {
  const [, x, y, , call] = THINGS[i], called = ease(t, call, call + 1.15), drop = BLINK + .12 + .22 * rnd(i + 5), g = t - drop; const orbit = (q: number): [number, number, number] => { const a = (i / THINGS.length) * 6.2832 + turned(q) * .62 + .4, r = i % 2 ? 205 : 158; return [EYE[0] + 30 + Math.cos(a) * r * 1.16, EYE[1] - 8 + Math.sin(a) * r * .72, a]; };
  const q = Math.min(t, drop), [ox, oy, a] = orbit(q), lift = Math.sin(called * Math.PI) * -26; let X = mix(x, ox, called), Y = mix(y, oy, called) + lift, turn = called * (a * 1.3 + i), flip = mix(1, Math.cos(q * 2.6 + i), called * (i < 4 || (i > 7 && i < 11) ? .75 : .25));
  if (g > 0) { const u = Math.min(1, g / (.75 + .25 * rnd(i + 9))), low = Y < y, k = u * u * (3 - 2 * u), fall = low ? u * u : k; X = mix(X, x, k); Y = mix(Y, y, fall) - (u >= 1 ? 9 * Math.max(0, Math.sin((g - 1) * 9)) * Math.exp(-(g - 1) * 5) * (g > 1 && g < 2 ? 1 - ease(g, 1.6, 2) : 0) : 0); const rest = Math.round(turn / 6.2832) * 6.2832; turn = mix(turn, rest, k); flip = mix(flip, 1, k); }
  return [X, Y, turn, flip, Math.sin(a) > -.25 || called < .5 || g > 0 ? 1 : 0];
};
const spell = (t: number) => PULSES.reduce((s, a, i) => s + ease(t, a, a + .5) / PULSES.length * (i < 2 ? 1 : 1), 0) * (1 - ease(t, BLINK, BLINK + .35));
function things(k: Kit, t: number, env: number, front: number) {
  k.clear(); const on = spell(t) * env, d = mix(1, .62, on); THINGS.forEach(([cell, x, y, r], i) => { const [X, Y, turn, flip, near] = place(i, t); if (near !== front) return; const l = mix(d, 1, ease(t, THINGS[i][4], THINGS[i][4] + .8) * .8), sway = i < 4 && t < THINGS[i][4] ? env * 4 * Math.sin(t * 1.6 + i) : 0, px = mix(x, X, env) + sway, py = mix(y, Y, env); fly(k, cell, px, py, r, turn * env, Math.max(.0, t > THINGS[i][4] && t < BLINK + 1.3 ? clear(px, py, [EYE[0], EYE[1], 34]) : 1), flip * env + 1 - env, i < 4 || (i > 7 && i < 11) ? [l * (1 + on), l * (1 + on), l * (1 + on)] : [l, l, Math.min(1, l * 1.05)]); });
}
const shots = (w: number) => (w < 1 ? [[.95, 312, 420, 384], [1.9, 300, 420, 384], [4.2, 300, 430, 384], [6.8, 312, 430, 384], [7.9, 312, 440, 384], [END - 2, 366, 446, 384]] : [[.95, 362, 372, 648], [1.9, 362, 366, 652], [4.2, 364, 392, 654], [6.8, 364, 376, 654], [7.9, 364, 392, 654], [END - 2, 366, 404, 654]]);

export const dusclops2 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 356, bits: 12, more: { hose: 6 }, programs: { land: LAND, him: HIM, hose: vineOf(0, 1, 50) },
  land: (t, env) => ({ dark_: spell(t) * env, tug: env * ease(t, 4.3, 5.6) * (1 - ease(t, BLINK, BLINK + .15)), shake: env * (bump(t, BLINK + .5, BLINK + .6, BLINK + .75, BLINK + 1.2) * .8), "rings[0]": [...PULSES.map((a, i) => ({ h: t - a, i })).filter(({ h }) => h > 0 && h < 1.85).slice(-3).flatMap(({ h, i }) => [24 + 620 * (1 - Math.exp(-h * 1.5)), 11 + 9 * h, i, env * ease(h, 0, .15) * (1 - ease(t, BLINK, BLINK + .2))]), ...Array(12).fill(0)].slice(0, 12) }),
  draw: (k, t, { env, over, put }) => {
    const on = spell(t), rise = ease(t, 4.4, 5.9) * (1 - ease(t, BLINK + .05, BLINK + .8)), sway = Math.sin(t * 3.1) * .16 + Math.sin(t * 1.9 + 1) * .08, line = swing(HOSE, [0, 0], (f) => env * (rise * (1.15 * ease(f, .05, .42) + .62 * ease(f, .42, .9) + sway * ease(f, .1, .9)) + .05 * bump(t, BLINK + .75, BLINK + .85, BLINK + .95, BLINK + 1.3) * f));
    things(k, t, env, 0); put(); const hit = bump(t, BLINK - .08, BLINK + .02, BLINK + .1, BLINK + .3) + bump(t, BLINK + .42, BLINK + .5, BLINK + .54, BLINK + .66) + bump(t, 1.42, 1.5, 1.53, 1.64), look = place(1, Math.max(t, 1.05)), dx = look[0] - EYE[0], dy = look[1] - EYE[1], far = Math.hypot(dx, dy) + 1, follow = env * (1 - .6 * ease(t, 3, 4));
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [MID[0], MID[1], 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, glow: on * env, blink: Math.min(1, hit) * env, down: env * (64 * bump(t, BLINK + .6, BLINK + .8, BLINK + 1, BLINK + 1.5) - 5 * PULSES.reduce((s, p) => s + bump(t, p - .05, p + .08, p + .15, p + .5), 0)), gaze: [7 * dx / far * follow, 6 * dy / far * follow] });
    over(); k.net(k.programs.hose, { F: 6, res: k.res, cam: k.cam, night: on * env * .55 * (1 - rise * .6), pulse: [0, 0, .1, 0], "V[0]": flat(line) }); things(k, t, env, 1); put();
  },
  score: ({ wind, thud, say }) => {
    const gong = (a: number, f: number, how: number) => { thud(a, f, f * .99, 1.5, how); thud(a, f * 1.5, f * 1.49, 1.1, how * .5); thud(a, f * 2.02, f * 2, .8, how * .3); };
    say(356, 1.15, .4, 1); PULSES.forEach((a, i) => { gong(a, [147, 165, 175, 196, 220, 247][i], .2 + .025 * i); wind(a, 1.2, { kind: "lowpass", tone: [[0, 300], [.4, 700 + 130 * i], [1, 220]], loud: [[.2, .16 + .03 * i]] }); }); wind(4.2, 3, { kind: "bandpass", tone: [[0, 500], [.9, 1500], [1, 600]], loud: [[.5, .12], [.93, .24]], q: .6 }); [0, 1, 2, 3, 4, 5].forEach((i) => wind(2.1 + i * .82, .6, { kind: "highpass", tone: [[0, 3000], [.5, 4200], [1, 3000]], loud: [[.5, .05 + .012 * i]], pan: [-.5, .5] }));
    thud(BLINK, 500, 180, .07, .35); thud(BLINK + .46, 460, 170, .06, .25); THINGS.forEach((_, i) => thud(BLINK + .95 + .28 * rnd(i + 5) + .03 * i, 190 + 120 * rnd(i), 90, .07, .16)); thud(BLINK + .82, 120, 55, .16, .5); wind(BLINK + .6, .6, { kind: "highpass", tone: [[0, 2600], [1, 3600]], loud: [[.3, .13]] }); say(356, 8.55, .4, 1.02);
  },
});
