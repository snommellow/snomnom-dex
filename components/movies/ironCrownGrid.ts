// Iron Crown ex, Prismatic Evolutions 158: Cobalt Command, Twin Shotels. A moon, a night of squares, and somebody with a horn. It lowers its head and runs the horn into the moon: the moon goes out, and its yellow runs down the horn, through neck and back and legs; and where the hooves come down the squares turn over one after the other and are lit from behind, as windows in a town. Out of squares a moon builds itself, as large as the sky, and rolls away; and it gallops after it, off into the night until it is small, round, and back again, and with one leap it has it on its horn. And all the squares fly home.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { bitsOf, landOf } from "./hand";
import { jointed, skeleton, type Bone, type Hold } from "./joints";
import { CARD, young } from "./young";

const END = 10.8, TOUCH = 1.72, STAMP = 2.6, RISE = 2.85, TURNS = [4.28, 5.3], CATCH = 6.5;
const ALL: Record<string, Bone> = {
  fin: { cut: [532.69,428.46,110.77,114.23,0.37889,0.71944,0.16,0.16732], at: [565,532], to: [645,440], of: "torso" },
  haunch2: { cut: [501.92,528.46,94.23,132.31,0.67333,0.47718,0.13611,0.1938], at: [550,560], to: [590,640], of: "torso" },
  hindF: { cut: [506.54,622.31,70.38,140.38,0.21556,0.47718,0.10167,0.20563], at: [560,645], to: [540,775], of: "haunch2" },
  foreF2: { cut: [320.38,620.38,68.46,153.08,0.11222,0.47718,0.09889,0.22423], at: [335,628], to: [350,770], of: "foreF1" },
  foreF1: { cut: [308.46,578.46,87.31,55.38,0.00444,0.91437,0.12611,0.08113], at: [388,603], to: [320,615], of: "torso" },
  torso: { cut: [336.54,461.54,240.38,138.46,0.32167,0.47718,0.34722,0.20282], at: [450,540], to: [560,560] },
  blade: { cut: [297.31,411.92,56.54,111.92,0.54333,0.71944,0.08167,0.16394], at: [346,515], to: [318,415], of: "neck" },
  neck: { cut: [316.92,308.46,98.08,227.31,0.69889,0.00451,0.14167,0.33296], at: [388,492], to: [365,320], of: "torso" },
  hindN: { cut: [563.46,605.38,71.54,162.31,0.00444,0.47718,0.10333,0.23775], at: [592,640], to: [600,775], of: "haunch" },
  haunch: { cut: [501.92,528.46,94.23,132.31,0.81389,0.47718,0.13611,0.1938], at: [550,560], to: [590,640], of: "torso" },
  foreN2: { cut: [370.38,608.46,79.62,172.31,0.845,0.00451,0.115,0.25239], at: [403,625], to: [410,780], of: "foreN1" },
  foreN1: { cut: [360.38,518.46,69.62,123.46,0.27389,0.71944,0.10056,0.18085], at: [398,545], to: [402,628], of: "torso" },
  wing: { cut: [358.46,440.0,78.46,101.54,0.62944,0.71944,0.11333,0.14873], at: [378,535], to: [436,442], of: "torso" },
  head: { cut: [265.0,304.62,84.23,98.85,0.74722,0.71944,0.12167,0.14479], at: [338,352], to: [262,378], of: "neck" },
  horn: { cut: [324.23,205.38,183.46,130.0,0.00444,0.71944,0.265,0.19042], at: [335,318], to: [505,207], of: "head" },
  front: { cut: [226.15,558.85,477.69,319.62,0.00444,0.00451,0.69,0.46817], at: [450,700], to: [300,860] },
}, { front: FRONT, ...BONES } = ALL, ORDER = Object.keys(BONES);
const moon = path([[RISE - .05, 300, 770, 20], [3.45, 190, 470, 110], [3.9, 130, 270, 125], [4.35, 300, 150, 130], [4.9, 590, 200, 135], [5.35, 560, 330, 145], [5.85, 470, 330, 160], [6.2, 425, 222, 170], [CATCH, 410, 200, 175], [CATCH + .2, 410, 200, 40]]);
/** How its neck and its head are when the horn goes in; and where it has to stand for that, so that the tip is where it should be. */
const LOW = [-.55, -.62], HIGH_ = [-.10, -.30], stand = (x: number, y: number, r: number, [n, h]: number[]) => { const [a, b] = skeleton(BONES, "torso", { x: 0, y: 0, s: 1, r }, { neck: { r: n }, head: { r: h } }).inside("horn", [505, 207]); return [x - a, y - b]; };
const IN = stand(232, 318, -.06, LOW), UP = stand(405, 222, .30, HIGH_);
const run = path([[1.1, 450, 540, 1, 0], [1.42, 486, 552, 1, .05], [TOUCH, IN[0], IN[1], 1, -.06], [1.9, IN[0] + 8, IN[1] + 2, 1, -.04], [2.2, 462, 540, 1, .10], [2.42, 470, 520, 1, .40], [STAMP, 450, 548, 1, -.05], [2.72, 452, 540, 1, 0], [2.92, 478, 560, 1, -.05], [3.35, 400, 440, .84, .14], [3.85, 270, 440, .55, -.03], [4.28, 170, 420, .42, .05], [4.75, 330, 380, .38, -.06], [5.2, 560, 430, .44, .03], [5.55, 560, 510, .64, .04], [5.95, 540, 580, .90, -.03], [6.14, 530, 590, 1, .06], [CATCH, UP[0], UP[1], 1, .30], [6.72, UP[0] + 30, UP[1] + 40, 1, .18], [7.1, 446, 556, 1, -.04], [7.45, 450, 540, 1, 0]]);
/** Which way it looks: it turns round quickly, at the height of a jump. */
const way = (t: number) => { const a = (t - TURNS[0]) / .11, b = (t - TURNS[1]) / .11, s = (v: number) => Math.sin(Math.max(-1, Math.min(1, v)) * Math.PI / 2); return t < 4.8 ? -s(a) : s(b); };
const going = (t: number) => bump(t, 2.85, 3.1, 5.85, 6.1), hop = (t: number) => TURNS.reduce((v, a) => v + 46 * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - a + .2) / .4))), 0);
const shots = (w: number) => { const along: number[][] = []; for (let t = 1.3; t < 7.9; t += .15) { let x = 0, y = 0; for (let d = -4; d <= 4; d++) { const a = run(t + d * .09); x += a[0] / 9; y += (a[1] - (130 - 50 * going(t + d * .09)) * a[2]) / 9; } const m = moon(t), g = bump(t, 3.2, 3.9, 5.8, 6.6); along.push(w < 1 ? [t, mix(mix(x - 40, 245, bump(t, 1.3, 1.62, 1.95, 2.5)), .55 * x + .45 * m[0], g), 430, 384] : [t, 367, mix(y, .78 * y + .22 * m[1], g) - 62 * bump(t, 1.3, 1.65, 1.85, 2.2) - 60 * bump(t, 6.15, 6.45, 6.65, 7.1) + 120 * bump(t, 2.3, 2.62, 2.85, 3.3), 654]); } return w < 1 ? [[.95, 400, 430, 384], ...along, [END - 2, 400, 430, 384]] : [[.95, 367, 410, 654], ...along, [END - 2, 367, 410, 654]]; };
const LAND = landOf(CARD, 30, `uniform float out_, wave, big, home_, blink, late; uniform vec3 disc; uniform vec2 hoof, feet; uniform float tread;
vec3 unlit(vec3 c){ float ye=smoothstep(.55,.75,min(c.r,c.g))*smoothstep(.10,.25,min(c.r,c.g)-c.b); c=mix(c,mix(c,vec3(.10,.23,.52),ye),out_); return mix(c,c*vec3(.62,.66,.80),blink); }
float lit(vec2 m, vec2 id){ float x=h1(id+.37), a_=0.; float d=length((m-hoof)*vec2(.8,1.)); a_=smoothstep(-20.,60.,wave-d-70.*x)*smoothstep(150.,60.,wave-d-250.*step(.62,x)*(1.+.0*x)); a_=max(a_,step(.80,x)*smoothstep(0.,90.,wave-d)*(1.-late)*(.55+.45*sin(T*2.+x*60.))); a_=max(a_,big*smoothstep(disc.z+14.,disc.z-14.,length(m-disc.xy))); a_=max(a_,tread*smoothstep(74.,26.,length((m-feet)*vec2(.75,1.3)))); return clamp(a_,0.,1.); }`, `
  const float S=33.7; vec2 o=vec2(30.,30.), g=(p-o)/S, id=floor(g), m=o+(id+.5)*S, f=g-id-.5; float on=env>.01?lit(m,id):0.; vec2 q=p+env*(1.-smoothstep(0.,.02,on))*3.*smoothstep(620.,500.,p.y)*vec2(sin(p.y*.02+T*1.3),cos(p.x*.02+T)); vec3 c=land(q);
  /* The moon that is painted there: it goes out, and comes on again. */
  float ye=smoothstep(.55,.75,min(c.r,c.g))*smoothstep(.10,.25,min(c.r,c.g)-c.b); c=mix(c,mix(c,vec3(.10,.23,.52),ye),out_); float halo=exp(-max(0.,length(p-vec2(199.,322.))-60.)*.02)*home_; c+=vec3(.35,.34,.14)*halo;
  c=mix(c,c*vec3(.62,.66,.80),blink);
  if(on>.001){ float an=on*3.14159, cs=cos(an), x_=f.x/max(abs(cs),.03); vec3 back_=vec3(.05,.06,.20); vec3 k_=back_; if(abs(x_)<.5){ vec2 s_=m+vec2(x_*(cs<0.?-1.:1.),f.y)*S; if(cs>0.) k_=unlit(land(s_))*(1.-.35*on); else { float e_=max(abs(x_),abs(f.y)), t_=h1(id*1.7+3.); vec3 win=mix(vec3(.94,.92,.48),vec3(.98,.78,.36),step(.72,t_)); win=mix(win,vec3(.55,.86,.95),step(.9,t_)*(1.-big)); k_=mix(win,vec3(.36,.80,.93),smoothstep(.385,.405,e_)); k_=mix(k_,vec3(.07,.10,.30),smoothstep(.45,.465,e_)); k_*=.90+.10*sin(T*3.+t_*30.); } } c=mix(c,k_,step(.001,on)); c+=vec3(.25,.22,.08)*(1.-abs(cs))*on; }
  return c;`, "vec3(.05,.14,.34)");
const LIGHT = `
  /* The yellow of the moon, on its way from the horn to the hooves. */
  float way_=max(0.,length(own-vec2(455.,215.))*.55+max(0.,own.y-300.)*.9), line=exp(-pow((way_-flow)/46.,2.)), l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,vec3(.96,.93,.50)*(.55+.75*l),line*.9*step(.001,flow)*step(flow,760.)); float gone=smoothstep(40.,-20.,way_-flow); c.rgb=mix(c.rgb,c.rgb*vec3(1.05,1.14,1.05)+vec3(.16,.16,.02)*smoothstep(.35,.7,l),glow*gone);`;
const CROWN = jointed("uniform float flow, glow;", LIGHT), CLOUD = jointed("uniform float blink;", "c.rgb=mix(c.rgb,c.rgb*vec3(.62,.66,.80),blink);");
const SQUARE = bitsOf("float e_=max(abs(q.x),abs(q.y)); a=smoothstep(1.,.94,e_); b=mix(c.rgb,vec3(.36,.80,.93),smoothstep(.72,.78,e_)); b=mix(b,vec3(.07,.10,.30),smoothstep(.87,.91,e_));");
/** Four legs at a gallop: each on its own time, and the lower half folds while the leg comes forward. */
function legs(t: number, env: number) {
  const g = env * going(t), f = (t - 3) * 2 * Math.PI * 2.5, rear = env * bump(t, 2.12, 2.4, 2.45, STAMP), leap = env * bump(t, 6.1, 6.32, 6.6, 7), ram = env * bump(t, 1.2, 1.42, 1.5, TOUCH), push = env * bump(t, TOUCH - .2, TOUCH, 1.95, 2.25), paw = env * bump(t, 1.95, 2.05, 2.1, 2.2);
  const one = (p: number, a: number, b: number) => [a * g * Math.sin(f + p), b * g * Math.max(0, Math.cos(f + p + .5))];
  const fn = one(0, .62, -.88), ff = one(.75, .60, -.9), hn = one(2.7, .50, .75), hf = one(3.4, .50, .75), still = env * .015 * Math.sin(t * 2);
  return { foreN1: { r: fn[0] + .75 * rear + .70 * leap - .22 * ram + .24 * push + still }, foreN2: { r: fn[1] - 1.15 * rear - 1.05 * leap - .1 * push }, foreF1: { r: ff[0] + .55 * rear + .50 * leap + .18 * ram - .10 * push + paw * .2 }, foreF2: { r: ff[1] - .80 * rear - .75 * leap - .25 * ram + .1 * push },
    haunch: { r: hn[0] - .30 * rear - .46 * leap + .16 * ram - .20 * push }, hindN: { r: hn[1] + .05 * rear + .12 * leap - .1 * ram + .16 * push }, haunch2: { r: hf[0] - .22 * rear - .34 * leap + .10 * ram - .28 * push }, hindF: { r: hf[1] + .04 * rear + .1 * leap + .2 * push } } as Record<string, Hold>;
}
function pose(t: number, env: number) {
  const a = run(t), g = env * going(t), f = (t - 3) * 2 * Math.PI * 2.5, w = way(t), low = env * bump(t, 1.35, TOUCH - .03, 1.84, 2.25), up = env * bump(t, 6.12, CATCH - .04, CATCH + .15, 7.1), rear = env * bump(t, 2.1, 2.4, 2.45, STAMP), breath = env * Math.sin(t * 2), down = env * bump(t, STAMP - .05, STAMP + .06, STAMP + .12, 2.95), turn = mix(1, w, env);
  const holds: Record<string, Hold> = { ...legs(t, env), neck: { r: LOW[0] * low + HIGH_[0] * up - .10 * g * Math.sin(f + .6) - .10 * g + .12 * rear - .10 * down + .025 * breath, bend: .04 * breath }, head: { r: LOW[1] * low + HIGH_[1] * up + .10 * g * Math.sin(f + 1.4) - .22 * rear + .06 * down + .03 * env * Math.sin(t * 2 + 1) }, horn: { bend: .03 * breath - .05 * g * Math.sin(f) }, blade: { r: .05 * breath + .16 * g * Math.sin(f + 1) },
    wing: { r: .06 * env * (1 + Math.sin(t * 2)) + .16 * rear + (.13 + .13 * Math.sin(f)) * g + .22 * up, bend: .12 * up }, fin: { r: .10 * env * Math.sin(t * 2.7) + .30 * g * Math.sin(f + 2) + .25 * rear + .30 * up, bend: .18 * g * Math.sin(f + 1.2) + .05 * breath } };
  return skeleton(BONES, "torso", { x: mix(450, a[0], env), y: mix(540, a[1] - hop(t) - a[2] * 15 * going(t) * Math.sin(f + 1), env), s: mix(1, a[2], env), r: env * a[3] * (turn < 0 ? 1 : 1) + .085 * g * Math.sin(f), tilt: [Math.abs(turn) < .08 ? .08 * Math.sign(turn || 1) : turn, 0, 0, 1] }, holds);
}
/** Its squares, once the horn is in it: out with a start, and then one behind the other to where the moon hangs. */
function squares(k: Kit, t: number) {
  for (let i = 0; i < 110; i++) { const q = rnd(i * 3.3), r = rnd(i * 7.1), s = t - CATCH - .05 * r, a = 2.4 * i, d = 175 * Math.sqrt((i + .5) / 110); if (s <= 0 || t > 8.3) continue; const out = 1 - Math.exp(-s * 5), x0 = 410 + Math.cos(a) * (d + 190 * out * (.4 + r)), y0 = 200 + Math.sin(a) * (d + 170 * out * (.4 + q)) + 90 * s * s, go = ease(t, CATCH + .45 + .55 * q, CATCH + .95 + .55 * q); if (go >= 1) continue; k.bit(x0 + (199 + Math.cos(a) * 50 * r - x0) * go, y0 + (322 + Math.sin(a) * 50 * r - y0) * go - 60 * Math.sin(go * Math.PI) * (q - .3), 15 * (1 - .5 * go), (q - .5) * 7 * s * (1 - go), i % 5 ? .94 : .98, i % 5 ? .92 : .78, i % 5 ? .48 : .36, 1, 0, q); }
}
const dim = (t: number) => bump(t, TOUCH, TOUCH + .5, CATCH, 7.5);

export const ironCrownGrid = young({
  end: END, top: 30, shots, quake: (t) => .16 * bump(t, TOUCH, TOUCH + .04, TOUCH + .1, 2.1) + .24 * bump(t, STAMP, STAMP + .03, STAMP + .1, 3.1) + .3 * bump(t, CATCH, CATCH + .04, CATCH + .1, 6.9), voice: 1023, bits: 1, programs: { land: LAND, him: CROWN, cloud: CLOUD, square: SQUARE },
  land: (t, env) => { const at = pose(t, env).where("torso", [450, 800]); return { out_: env * bump(t, TOUCH, TOUCH + .25, 7.2, 7.8), wave: t > STAMP ? 80 + 1000 * (t - STAMP) : -400, big: env * bump(t, RISE, RISE + .3, CATCH, CATCH + .12), home_: env * (.6 * bump(t, TOUCH - .25, TOUCH, TOUCH + .05, TOUCH + .3) + bump(t, 7.2, 7.7, 7.8, 8.4)), blink: env * dim(t), late: ease(t, 6.2, 7), disc: moon(t), hoof: [400, 760], feet: at, tread: env * going(t) }; },
  draw: (k, t, { env, over }) => {
    over(); if (env > 0 && t > CATCH) { k.clear(); squares(k, t); k.bits(k.programs.square); over(); }
    pose(t, env).draw(k, "him", ORDER, { T: t, env, flow: env > 0 ? 800 * ease(t, TOUCH, STAMP + .05) : 0, glow: env * bump(t, TOUCH, TOUCH + .1, 7, 7.7) });
    skeleton({ front: FRONT }, "front", { x: FRONT.at[0], y: FRONT.at[1], s: 1, r: 0 }, {}).draw(k, "cloud", ["front"], { T: t, env, blink: env * dim(t) });
  },
  score: ({ wind, thud, say }) => {
    wind(1.45, .3, { kind: "lowpass", tone: [[0, 200], [1, 700]], loud: [[.8, .4]] }); thud(TOUCH, 1180, 1150, .5, .22); thud(TOUCH + .02, 590, 580, .6, .25); thud(TOUCH, 120, 60, .3, .5); wind(TOUCH, .9, { kind: "bandpass", q: 1, tone: [[0, 1300], [1, 300]], loud: [[.2, .35]] }); thud(STAMP, 110, 44, .35, .9); for (let i = 0; i < 16; i++) thud(STAMP + .08 + .06 * i, [520, 620, 780, 930][i % 4], [515, 610, 770, 920][i % 4], .09, .15); say(1023, STAMP + .1, .5, 1);
    for (let i = 0; i < 7; i++) for (const [d, h] of [[0, .22], [.07, .15], [.19, .2], [.25, .13]]) { const a = 3.15 + i * .4 + d, s = run(a); if (TURNS.every((x) => Math.abs(x - a) > .17) && a < 6.05) thud(a, 250, 150, .05, h * (.4 + .6 * s[2])); } for (let i = 0; i < 20; i++) thud(3.2 + i * .145, [780, 930, 1040, 1240][i % 4], [770, 920, 1030, 1230][i % 4], .1, .08);
    wind(6.12, .45, { kind: "lowpass", tone: [[0, 240], [1, 900]], loud: [[.7, .5]] }); thud(CATCH, 96, 40, .6, .9); thud(CATCH, 1240, 1200, .8, .28); thud(CATCH + .01, 930, 915, .8, .25); wind(CATCH, 1.2, { kind: "bandpass", q: .5, tone: [[0, 1900], [1, 600]], loud: [[.05, .6]] }); say(1023, CATCH + .1, .7, 1.1); thud(7.1, 120, 60, .2, .5); for (let i = 0; i < 12; i++) thud(7 + .06 * i, 700 + 45 * i, 690 + 45 * i, .09, .13);
  },
});
