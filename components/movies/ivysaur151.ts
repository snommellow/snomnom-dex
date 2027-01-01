// Ivysaur, 151 167. On the card it has just touched the pond with the tip of one vine, and looks at itself in the water. So it touches it again: a ring runs out, its face breaks into the colours of the pond, and comes together.
// Then it lifts both vines, high, and brings them down. The ring does not stop at the shore: it runs through the grass and the trees as if all of the garden were painted on water.
// The vine, the petals and the blue drops are the card's own.
import { bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, slow, TURN } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.3, MID = [378, 300], FACE = [378, 350, 52], SHEET = [864, 1080], ONE = 2.35, TWO = 3.3, BOTH = 5.7, TIP = [346, 513], OTHER = [505, 452];
/* ---------- The ground: a pond that is never still, and rings ---------- */
const GLSL = `uniform vec3 tap; uniform vec2 far; uniform float run;
float pondOf(vec2 p){ return smoothstep(418.,452.,p.y+(p.x-346.)*.28); }
float ring(vec2 p, vec2 c, float at, float wide){ vec2 d=(p-c)*vec2(1.,1.5); float r=length(d), w=0.; for(int i=0;i<3;i++){ float f=at-float(i)*wide*3.4; w+=exp(-pow((r-f)/wide,2.))*step(0.,f)*(1.-float(i)*.25); } return w; }
vec2 shift(vec2 p, out float lift){ float pond=pondOf(p); vec2 q=p; lift=0.;
  q+=pond*env*(vec2(ns(vec2(p.x*.02,p.y*.05-T*.9)),ns(vec2(p.x*.03+4.,p.y*.05+T*.8)))-.5)*vec2(8.,4.);
  /* The colours run into each other, and back. */
  q+=pond*run*(vec2(ns(p*vec2(.013,.03)+vec2(T*.5,0.)),ns(p*vec2(.016,.026)+vec2(7.,T*.45)))-.5)*vec2(92.,46.);
  vec2 d=normalize((p-vec2(346.,513.))*vec2(1.,1.5)+.01); float w=ring(p,vec2(346.,513.),tap.x,17.)*tap.y*pond; q-=d*w*15.; lift+=w*.2;
  vec2 e=normalize((p-vec2(420.,486.))*vec2(1.,1.5)+.01); float v=ring(p,vec2(420.,486.),far.x,34.)*far.y; q-=e*v*mix(21.,27.,pond); lift+=v*mix(.13,.2,pond);
  float t=T*.5; return q+(1.-pond)*env*(vec2(fb(p*.0085+vec2(t,0.)),fb(p*.0085+vec2(5.,t)))-.5)*vec2(15.,8.); }`;
const LAND = landOf(CARD, 30, GLSL, `float lift; vec2 q=shift(p,lift); vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15)), pond=pondOf(p); c+=mix(vec3(.85,1.,.6),vec3(.75,1.,1.),pond)*lift*(1.15-l);
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.13,p.y*.006-T*.05)); c*=1.+env*(smoothstep(.45,.85,sun)*.2-.05); vec2 e=(p-vec2(378.,384.))/vec2(140.,24.); return c*(1.-.22*env*exp(-dot(e,e)*1.6));`, "vec3(.05,.10,.10)");
const figure = figureOf([226, 170, 287, 222], "uniform float swell, flap, nod, crouch;", `
  float bud=smoothstep(268.,238.,b.y)*smoothstep(78.,50.,abs(b.x-378.)), x=abs(b.x-378.), leaf=smoothstep(55.,135.,x)*smoothstep(350.,325.,b.y); p.y-=(385.-b.y)*.018*sin(T*1.9)*env; p.y+=nod*8.*round_(b,vec2(378.,345.),vec2(120.,80.));
  p=mix(p,vec2(379.,262.)+(p-vec2(379.,262.))*(1.+vec2(.2,.18)*swell),bud); p=turn(p,vec2(379.,262.),bud*sin(T*2.2)*.045*env); p.y+=leaf*(sin(T*2.4+b.x*.015)*5.*env-flap*24.); p.x+=leaf*sign(b.x-378.)*flap*6.; p.y+=(385.-b.y)*.12*crouch; p.x+=(b.x-378.)*.07*crouch;`, `
  float sun=ns(vec2(w.x*.011+w.y*.004+T*.13,w.y*.006-T*.05)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.18-.04); c.rgb+=c.rgb*swell*.3*smoothstep(268.,238.,own.y)*smoothstep(78.,50.,abs(own.x-378.));`);
const HIM: Shader = [figure[0].replace("u=a;", `u=a*vec2(861.,666.)/vec2(${SHEET[0]}.,${SHEET[1]}.);`), figure[1]];
/* ---------- A vine: the one on the card, pulled straight (on the sheet), along any line ---------- */
const POINTS = 14, VINE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float far; out vec2 u, w;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4);
  float s=a.x*far, end=far-s, at=end<62.?215.7-end:s/max(far-62.,1.)*153.7; u=vec2(at*3.,671.+a.y*94.)/vec2(${SHEET[0]}.,${SHEET[1]}.); p+=vec2(-d.y,d.x)*(a.y-.5)*31.3; w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H;
void main(){ vec4 c=texture(H,u); if(c.a<.004||w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; o=c; }`];
/* What the pond shows of it. */
const MIRROR: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; out vec2 q, w; void main(){ q=a*.66+.5; w=vec2(346.,398.)+q*vec2(124.,102.); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; out vec4 o; uniform sampler2D H; uniform float T, env, alpha;
${NOISE}
${TURN}
${GLSL}
void main(){ float l; vec2 z=(shift(w,l)-vec2(346.,398.))/vec2(124.,102.); if(z.x<0.||z.y<0.||z.x>1.||z.y>1.) discard; vec4 c=texture(H,(vec2(0.,770.)+z*vec2(372.,306.))/vec2(${SHEET[0]}.,${SHEET[1]}.)); o=vec4(c.rgb+vec3(.75,1.,1.)*l*.6,c.a*alpha*(1.-.75*min(1.,run))); }`];

type Line = number[][];
/** As many points as there are, at even distances along it. */
const even = (points: Line) => { const at = [0]; points.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])); }); const way = path(points.map((p, i) => [at[i], ...p])); return Array.from({ length: POINTS }, (_, i) => way((i / (POINTS - 1)) * at[at.length - 1])); };
const LEFT = [even([[283, 259], [259, 242.7], [239, 233], [219.6, 231.8], [204, 233], [194.6, 240.5], [186, 253.6], [178, 271], [174, 290.6], [175, 308], [182.6, 332], [191, 353.7], [202, 375.5], [217.5, 395], [237, 406], [254.5, 411], [280.6, 412.5], [306.7, 413.5], [321, 418], [333, 432], [341, 449], [345, 467], [346, 484], [346, 513]]),
  even([[283, 259], [250, 238], [214, 236], [184, 258], [172, 300], [182, 344], [210, 376], [246, 392], [284, 394], [314, 404], [332, 424], [338, 446]]),
  even([[283, 259], [246, 250], [206, 262], [172, 260], [150, 226], [150, 186], [172, 154], [206, 146], [236, 158], [246, 178]])];
const RIGHT = [even([[427, 228], [435.4, 222.5], [452.7, 214], [466.5, 209], [477.8, 207.5], [488, 210.5], [496, 219.3], [503, 232.3], [506, 246], [501.5, 260], [492, 279], [485.5, 291], [479.4, 305], [477.5, 314], [477.5, 349]]),
  even([[427, 228], [452, 232], [484, 252], [520, 258], [554, 238], [568, 204], [560, 170], [534, 152], [508, 158], [498, 176]]),
  even([[427, 228], [462, 204], [504, 204], [532, 232], [540, 276], [536, 322], [524, 366], [512, 408], [506, 430], [505, 452]])];
/** Each vine: printed, lifted a little, high up, and on the water. */
const held = (t: number) => {
  const up = bump(t, 1.35, 1.95, ONE - .22, ONE) + bump(t, ONE + .2, TWO - .35, TWO - .2, TWO), high = ease(t, TWO + .5, 4.9) * (1 - ease(t, BOTH - .2, BOTH)), down = ease(t, BOTH - .2, BOTH) * (1 - ease(t, BOTH + .75, BOTH + 1.7));
  const wave = (i: number, s: number) => { const p = i / (POINTS - 1); return [5 * high * p * Math.sin(t * 3.1 - p * 4 + s), 5 * high * p * Math.cos(t * 2.6 - p * 3 + s)]; };
  return [LEFT[0].map(([x, y], i) => { const [a, b] = wave(i, 0); return [mix(mix(x, LEFT[1][i][0], up), LEFT[2][i][0], high) + a, mix(mix(y, LEFT[1][i][1], up), LEFT[2][i][1], high) + b]; }), RIGHT[0].map(([x, y], i) => { const [a, b] = wave(i, 2), w = high + down; return w < .001 ? [x, y] : [mix(x, (RIGHT[1][i][0] * high + RIGHT[2][i][0] * down) / w, Math.min(1, w)) + a, mix(y, (RIGHT[1][i][1] * high + RIGHT[2][i][1] * down) / w, Math.min(1, w)) + b]; })];
};
const vine = (k: Kit, points: Line) => k.net(k.programs.vine, { H: 3, cam: k.cam, res: k.res, "V[0]": points.flatMap(([x, y]) => [x, y, 0, 0]), far: points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0) });

const water = (t: number) => {
  const at = t < TWO ? ONE : TWO, g = t - at, b = t - BOTH;
  return { tap: [Math.max(0, g) * 235, g > 0 ? ease(g, 0, .08) * Math.exp(-g * 1.3) * (at === TWO ? 1.15 : 1) * (1 - ease(t, TWO - .15, TWO) * (at === ONE ? 1 : 0)) : 0, 0], far: [Math.max(0, b) * 560, b > 0 ? ease(b, 0, .1) * (1 - ease(b, .95, 1.75)) : 0], run: .55 * bump(t, ONE, ONE + .3, ONE + .35, ONE + .95) + .75 * bump(t, TWO, TWO + .3, TWO + .4, TWO + 1.1) + 1.25 * bump(t, BOTH, BOTH + .35, BOTH + .6, BOTH + 1.9) };
};
const shots = (wide: number) => (wide < 1
  ? [[.95, 366, 430, 336], [1.9, 364, 420, 290], [TWO, 364, 420, 276], [4.9, 366, 400, 300], [BOTH, 372, 414, 304], [6.5, 366, 440, 340], [END - 2, 366, 444, 344]]
  : [[.95, 364, 360, 600], [1.9, 362, 388, 500], [TWO, 364, 392, 480], [4.3, 368, 336, 500], [4.9, 368, 300, 540], [BOTH, 372, 350, 560], [6.5, 366, 352, 652], [END - 2, 366, 356, 654]]);
const quake = (t: number) => (t > BOTH ? .9 * Math.exp(-(t - BOTH) * 4) * ease(t, BOTH, BOTH + .05) : 0);

function bits(k: Kit, t: number, front: boolean) {
  k.clear();
  // Drops: from the tip, and where it goes in.
  if (front) for (const [at, [x0, y0], n, how] of [[ONE, TIP, 16, 1], [TWO, TIP, 24, 1.15], [BOTH, TIP, 90, 2.1], [BOTH + .02, OTHER, 90, 2.1]] as [number, number[], number, number][]) {
    const age = t - at; if (age < 0 || age > 1.5) continue;
    for (let i = 0; i < n; i++) { const side = rnd(i + at) * 2 - 1, v = (110 + 190 * rnd(i + at + 1)) * how, x = x0 + side * (8 + 120 * how * age), y = y0 - v * age + 430 * age * age; if (y > y0 + 14) continue; const vy = -v + 860 * age, vx = side * 120 * how; fly(k, 3, x, y, (2.4 + 4.6 * rnd(i + at + 2)) * (how > 2 ? 1.25 : 1) * ease(age, 0, .1), Math.atan2(vy, vx) - Math.PI / 2, clear(x, y, FACE)); }
  }
  if (front && t > 1.4 && t < ONE) for (let i = 0; i < 4; i++) { const age = t - 1.62 - i * .17; if (age < 0 || 458 + 300 * age * age > 512) continue; fly(k, 3, 343, 458 + 300 * age * age, 3.2, 0, ease(age, 0, .08)); }
  // Petals off the trees, when the ring goes through them.
  for (let i = front ? 1 : 0; i < 130; i += 2) {
    const x0 = 50 + 640 * rnd(i + 30), y0 = 130 + 330 * rnd(i + 31), at = BOTH + .1 + Math.hypot(x0 - 420, (y0 - 486) * 1.5) / 560, g = t - at, life = 1.1 + .9 * rnd(i + 32); if (g < 0 || g > life) continue;
    const x = x0 + (x0 - 400) * .5 * slow(g, 2) + 14 * Math.sin(g * 4 + i), y = y0 - 130 * (.5 + rnd(i + 33)) * slow(g, 2.4) + 62 * g * g;
    fly(k, i % 3, x, y, (6 + 7 * rnd(i + 34)) * (front ? 1.2 : .9) * ease(g, 0, .16), i + g * 2 * (rnd(i + 35) - .5), (1 - ease(g / life, .7, 1)) * clear(x, y, FACE), Math.cos(g * (4 + 3 * rnd(i + 36)) + i));
  }
}

export const ivysaur151 = young({
  end: END, shots, quake, voice: 2, bits: 4, programs: { land: LAND, him: HIM, vine: VINE, mirror: MIRROR },
  land: (t) => water(t),
  draw: (k, t, { env, over, put }) => {
    const [left, right] = held(t), w = water(t), crouch = .8 * bump(t, TWO + .5, 4.7, BOTH - .2, BOTH - .05) + bump(t, BOTH - .04, BOTH + .1, BOTH + .16, BOTH + .6);
    bits(k, t, false); put(); over(); k.quad(k.programs.mirror, { H: 3, cam: k.cam, res: k.res, T: t, env, alpha: 1, ...w }); vine(k, left); over();
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, crouch, swell: clamp(ease(t, TWO + .6, 5.1) * (1 - ease(t, BOTH, BOTH + .5))) + .35 * bump(t, BOTH, BOTH + .12, BOTH + .2, BOTH + .7), flap: .35 * bump(t, ONE, ONE + .2, ONE + .25, ONE + .7) + .9 * bump(t, TWO + .5, 4.8, BOTH - .15, BOTH) - .5 * bump(t, BOTH - .05, BOTH + .1, BOTH + .15, BOTH + .6), nod: bump(t, 1.5, 1.95, 4, 4.5) - .8 * bump(t, 4.3, 4.9, BOTH - .2, BOTH) + .9 * bump(t, BOTH - .05, BOTH + .1, BOTH + .3, BOTH + .9) });
    vine(k, right); bits(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const drop = (at: number, how: number) => { wind(at, .16, { tone: [[0, 520], [1, 1150]], loud: [[.2, .4 * how]], q: 8 }); wind(at + .11, .12, { tone: [[0, 800], [1, 1500]], loud: [[.2, .25 * how]], q: 9 }); wind(at, .8, { kind: "lowpass", tone: [[0, 1600], [1, 300]], loud: [[.05, .25 * how], [.4, .1 * how]] }); };
    wind(.3, 1.6, { tone: [[0, 500], [.5, 1100], [1, 600]], loud: [[.4, .16]], q: .5 }); wind(1.4, .5, { tone: [[0, 600], [1, 1500]], loud: [[.6, .14]], q: 1 }); drop(ONE, 1); wind(ONE + .25, .6, { tone: [[0, 600], [1, 1600]], loud: [[.6, .14]], q: 1 }); drop(TWO, 1.15);
    wind(TWO + .5, 1.6, { kind: "bandpass", tone: [[0, 300], [1, 1300]], loud: [[.85, .24]], q: 1.2 }); say(2, 4.7, .6, 1); wind(BOTH - .22, .3, { tone: [[0, 700], [.6, 2300], [1, 900]], loud: [[.6, .3]], q: 1 });
    drop(BOTH, 1.2); thud(BOTH, 120, 38, .9, .8); wind(BOTH, 1.5, { deep: true, kind: "lowpass", tone: [[0, 1500], [.3, 600], [1, 120]], loud: [[.03, 1.1], [.4, .45]] }); wind(BOTH + .1, 2.1, { tone: [[0, 700], [.25, 2000], [1, 700]], loud: [[.2, .32], [.6, .15], [.9, .05]], q: .4, pan: [-.4, .4] });
  },
});
