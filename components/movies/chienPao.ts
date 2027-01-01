// Chien-Pao ex, Paldea Evolved 261. It lives where avalanches come down, and it likes to play in them. It lifts its head, and the whole whirl of snow stands still in the air. Then it all comes down.
// It jumps in head first. Nothing but its two blue swords is to be seen, and they go about under the snow like the fins of a fish. And out it comes, and the snow is wound up into its ring again.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { PATCH, RUN, total, veilOf } from "./flow";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 12, STOP = 1.9, FALL = 2.75, DIVE = 3.15, OUT = 7.6, LAND_AT = 8.5;
const spin = (t: number) => .5 * (1 - ease(t, STOP - .55, STOP)) + 2.1 * bump(t, OUT - .1, OUT + .5, 8.6, 9.9) + .5 * ease(t, 9, 10), turned = total((t) => .34 * spin(t) / .5, END), fallen = total((t) => 430 * bump(t, FALL, FALL + .5, 3.9, 4.8) + 46 * bump(t, 3.9, 4.6, OUT, OUT + .4), END);
const LAND = landOf(CARD, 30, `uniform float spin, phase, frost; ${RUN}`, `
  vec2 r=p-vec2(372.,390.); float d=length(r)+1., w=smoothstep(70.,190.,d)*smoothstep(560.,330.,d); float rock=smoothstep(95.,35.,abs(dot(p-vec2(400.,440.),normalize(vec2(.52,.86)))))*smoothstep(260.,120.,length(p-vec2(390.,450.))); vec2 v=vec2(-r.y,r.x)/d*26.*w*(1.-.9*rock)*min(spin*1.5,1.4);
  vec3 c=run(p,v*env,phase); float l=min(c.r,min(c.g,c.b)); c=mix(c,c*vec3(.84,.97,1.10)+vec3(.03,.06,.08)*smoothstep(.3,.8,l),frost); return c;`, "vec3(.22,.38,.62)");
const HIM = figureOf([176.54, 176.15, 320, 317.69], "uniform float head, tail, only; uniform vec4 legs;", `
  /* its four legs, each from its own joint: near and far in front, near and far behind */ float f1=smoothstep(352.,398.,b.y)*smoothstep(366.,388.,b.x)*smoothstep(452.,444.,b.x), f2=smoothstep(336.,372.,b.y)*smoothstep(444.,452.,b.x), h1=smoothstep(412.,462.,b.y)*smoothstep(330.,316.,b.x), h2=smoothstep(388.,420.,b.y)*smoothstep(324.,338.,b.x)*smoothstep(388.,374.,b.x);
  p=turn(p,vec2(404.,348.),legs.x*f1); p=turn(p,vec2(438.,334.),legs.y*f2); p=turn(p,vec2(304.,412.),legs.z*h1); p=turn(p,vec2(352.,386.),legs.w*h2);
  float n=smoothstep(330.,250.,b.y)*smoothstep(330.,385.,b.x); p=turn(p,vec2(410.,310.),head*n); float q=smoothstep(300.,236.,b.x)*smoothstep(300.,330.,b.y); p=turn(p,vec2(290.,415.),tail*q);`, `
  vec2 a1=vec2(420.,202.), d1=vec2(46.,92.), a2=vec2(434.,196.), d2=vec2(58.,100.); float h1_=clamp(dot(own-a1,d1)/dot(d1,d1),0.,1.), h2_=clamp(dot(own-a2,d2)/dot(d2,d2),0.,1.); float d=min(length(own-a1-d1*h1_)-13.,length(own-a2-d2*h2_)-11.);
  if(only>.5){ float k=smoothstep(3.,-1.,d); c.rgb=mix(c.rgb,vec3(.30,.86,.93),.16)*1.12+vec3(.01,.05,.07); c.a*=k; }
`);
/** All the snow that hung in the air. Its edge is as ragged as the strokes it is made of. */
const SNOW = veilOf("uniform float front, rest, fallen, calm; uniform vec4 W[6]; uniform vec3 hole;", `
  float n=fb(vec2(p.x*.011,p.y*.007-fallen*.006)), m=fb(vec2(p.x*.030+4.,p.y*.016-fallen*.014)); float edge=front+120.*(n-.5)+46.*(m-.5)-26.*sin(p.x*.011+1.); float up=rest-90.*(n-.5)-34.*(m-.5)+18.*sin(p.x*.014+T*.5);
  vec2 q=vec2(p.x+.34*p.y,p.y-.10*p.x)+54.*(vec2(ns(vec2(p.x*.009+3.,(p.y-fallen)*.008)),ns(vec2(p.x*.008+9.,(p.y-fallen)*.009+5.)))-.5); vec3 s1=patch_(vec2(q.x,q.y-fallen),vec4(120.,585.,330.,705.)), s2=patch_(vec2(q.x*.9+70.,q.y*.9-fallen*1.35),vec4(500.,760.,692.,866.));
  c.rgb=mix(s1,s2,smoothstep(.38,.58,n)); float l=dot(c.rgb,vec3(.3,.5,.2)); vec3 ice=mix(vec3(.30,.50,.78),vec3(.95,.98,1.),smoothstep(.18,.74,l+.22*(m-.5))); c.rgb=mix(c.rgb,ice,.66); c.rgb=mix(c.rgb,vec3(.90,.95,1.),.30*smoothstep(.34,.70,m)); c.rgb*=mix(vec3(1.),mix(vec3(.66,.79,.98),vec3(1.10,1.12,1.14),smoothstep(0.,330.,p.y-rest)),calm);
  /* where the swords went by, the snow is thrown open */ for(int i=0;i<6;i++){ if(W[i].z<=0.) continue; vec2 e=p-W[i].xy; float r=length(e/vec2(1.5,1.)); c.rgb=mix(c.rgb,vec3(.36,.62,.84),W[i].z*.55*smoothstep(W[i].w,W[i].w*.25,r+16.*(m-.5))); c.rgb=mix(c.rgb,vec3(.95,.98,1.),W[i].z*.75*smoothstep(W[i].w*.42,W[i].w*.06,abs(r-W[i].w)+9.*(m-.4))); }
  c.a=smoothstep(26.,-26.,p.y-edge)*smoothstep(-14.,26.,p.y-up)*(hole.z>1.?mix(1.,smoothstep(hole.z*.55,hole.z*1.1,length((p-hole.xy)*vec2(.8,1.))+min(hole.z*1.5,210.)*(n-.5)+min(hole.z,110.)*(m-.5)),smoothstep(15.,70.,hole.z)):1.); c.rgb=mix(c.rgb,vec3(.96,.98,1.),.7*smoothstep(44.,0.,abs(p.y-edge))*(1.-calm)+.6*smoothstep(30.,0.,abs(p.y-up)));`, PATCH);
/** Under the snow. */
const swim = path([[DIVE, 0, 30], [3.9, -30, 250], [4.15, -190, 250], [4.6, -215, 215], [5.35, 130, 170], [5.6, 190, 200], [5.95, 150, 290], [6.7, -170, 300], [6.95, -190, 250], [OUT - .1, 0, 235], [OUT, 0, 230]]);
const body = path([[0, 0, 0, 0], [STOP, 0, 0, 0], [FALL + .1, -6, 10, .05], [DIVE, 0, -50, -.16], [DIVE + .28, 46, -62, .12], [DIVE + .55, 96, 40, .42], [DIVE + .8, 120, 260, .55], [OUT - .35, -70, 300, -.42], [OUT, -50, 90, -.38], [OUT + .32, -14, -116, -.16], [OUT + .55, 0, -92, .03], [LAND_AT - .03, 0, 6, .03], [LAND_AT + .16, 0, 9, 0], [LAND_AT + .5, 0, 0, 0], [END, 0, 0, 0]]);
const hidden = (t: number) => t > DIVE + .82 && t < OUT - .14, front = (t: number) => mix(-120, 1080, ease(t, FALL, 4.05) ** 1.15), rest = (t: number) => t < OUT - .2 ? mix(-200, 205, ease(t, 3.7, 4.7)) : mix(205, 1020, ease(t, OUT - .2, OUT + .95));
function flakes(k: Kit, t: number) {
  k.clear(); const KIND = [0, 1, 3, 4, 5], go = ease(t, FALL, FALL + .7);
  for (let i = 0; i < 70; i++) { // what hangs in the air, and falls with the rest
    const a0 = i * 2.399, d = 130 + 260 * rnd(i), a = a0 + turned(t) * 1.3 * (1 - d / 700), x = 372 + Math.cos(a) * d * 1.02, y = 400 + Math.sin(a) * d, g = bump(t, 1, 1.7, 3.1, 3.7) + bump(t, OUT + .2, OUT + .8, 9.2, 9.9), drop = t < 5 ? go * go * (200 + 900 * rnd(i + 7)) * (t - FALL) : 0;
    fly(k, KIND[i % 5], x, y + drop, 9 + 15 * rnd(i + 3), a + 1.9, g * .95, 1, [1, 1, 1]);
  }
  for (let i = 0; i < 70; i++) { // the snow its hind foot takes along
    const born = (i % 2 ? DIVE : OUT + .05) + .85 * (i / 70), h = t - born, long = .30 + .25 * rnd(i + 4); if (h <= 0 || h > long || (i % 2 && born > DIVE + .6)) continue; const [x, y, r] = body(born), fx = 340 + x + Math.cos(r) * -50 - Math.sin(r) * 42, fy = 440 + y + Math.sin(r) * -50 + Math.cos(r) * 42; fly(k, KIND[i % 5], fx + 26 * (rnd(i) - .5) - 40 * h, fy + 20 * (rnd(i + 2) - .6) + 260 * h * h + 50 * h, 15 + 14 * rnd(i + 6), i, ease(h, 0, .03) * (1 - ease(h, long * .5, long)), 1);
  }
  for (const [at, x0, y0, n] of [[DIVE + .55, 480, 430, 40], [OUT, 360, 560, 64], [LAND_AT, 380, 470, 30]]) for (let i = 0; i < n; i++) {
    const h = t - at - .08 * rnd(i), long = .55 + .6 * rnd(i + 31); if (h <= 0 || h > long) continue; const a = -Math.PI * (.08 + .84 * rnd(i + 2)), v = (at === LAND_AT ? 190 : 330) + 330 * rnd(i + 5), s = (1 - Math.exp(-h * 2.2)) / 2.2;
    fly(k, KIND[i % 5], x0 + 120 * (rnd(i + 8) - .5) + Math.cos(a) * v * s, y0 + Math.sin(a) * v * s + 430 * h * h, 9 + 19 * rnd(i + 12), a + 1.57 + h * 2, ease(h, 0, .05) * (1 - ease(h, long * .5, long)), 1);
  }
}
const shots = (w: number) => (w < 1 ? [[.95, 366, 430, 384], [STOP, 366, 360, 384], [3.2, 380, 360, 384], [4.4, 280, 440, 384], [5.5, 480, 440, 384], [5.95, 500, 450, 384], [6.8, 300, 470, 384], [OUT + .2, 366, 380, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 380, 654], [STOP, 366, 300, 654], [3.3, 366, 330, 654], [4.6, 366, 430, 654], [6.6, 366, 450, 654], [OUT + .25, 366, 300, 654], [END - 2, 366, 380, 654]]);

export const chienPao = young({
  end: END, shots, quake: () => 0, voice: 1002, bits: 6, programs: { land: LAND, him: HIM, snow: SNOW },
  land: (t, env) => ({ spin: env * spin(t) * 2, phase: turned(t), frost: env * ease(t, STOP - .15, STOP + .2) * (1 - ease(t, FALL + .2, FALL + .8)) }),
  draw: (k, t, { env, over, put }) => {
    const [x, y, r] = body(t).map((v) => v * env), gather = env * bump(t, 2.55, 2.9, 2.95, 3.12), hit = env * bump(t, LAND_AT - .02, LAND_AT + .09, LAND_AT + .13, LAND_AT + .5), air = env * (bump(t, DIVE - .05, DIVE + .15, DIVE + .5, DIVE + .8) + bump(t, OUT - .2, OUT, OUT + .4, LAND_AT - .1)), breath = env * .009 * Math.sin(t * 2.5);
    const all = { H: 3, M: 1, res: k.res, cam: k.cam, mid: [340, 440], squash: [1 + .05 * gather + .05 * hit - .03 * air - breath, 1 - .06 * gather - .06 * hit + .04 * air + breath], face: 1, T: t, env, open: 0, head: env * (-.10 * bump(t, 1.3, STOP, 2.5, 2.9) + .05 * Math.sin(t * 1.6) * (1 - air) + .09 * hit - .10 * bump(t, 8.9, 9.2, 9.5, 9.9)), tail: env * (.16 * Math.sin(t * 2.2) - .30 * air + .16 * gather) };
    const leap = bump(t, DIVE - .06, DIVE + .16, DIVE + .6, DIVE + .8), out = bump(t, OUT - .2, OUT + .02, OUT + .42, LAND_AT - .04), tuck = bump(t, OUT + .38, OUT + .62, LAND_AT - .12, LAND_AT), pat = [1.22, 1.58, 9.2, 9.55].reduce((s, a) => s + bump(t, a - .16, a, a + .03, a + .17), 0);
    const legs = [-.62 * leap - .58 * out - .2 * tuck + .16 * gather - .42 * pat, -.50 * leap - .46 * out - .12 * tuck + .12 * gather, .50 * leap + .46 * out - .42 * tuck - .14 * gather + .08 * hit, .40 * leap + .36 * out - .34 * tuck - .12 * gather].map((v) => v * env);
    if (!hidden(t)) { over(); k.net(k.programs.him, { ...all, legs, pose: [340 + x, 440 + y, 1, r], alpha: 1, only: 0 }); }
    if (t > FALL && t < OUT + 1.1 && env > 0) {
      const W = [0, 1, 2, 3, 4, 5].flatMap((i) => { const s = t - .05 - i * .17, on = s > 3.95 && s < OUT - .2; const [u, v] = swim(s); return [366 + u + 62, 262 + v - 20, on ? (1 - i / 6) * ease(s, 3.95, 4.3) * (1 - ease(t, OUT - .2, OUT + .1)) : 0, 24 + 15 * i]; }), burst = ease(t, OUT - .28, OUT + .5) * 560;
      over(); k.quad(k.programs.snow, { L: 0, M: 1, res: k.res, cam: k.cam, T: t, env, front: front(t), rest: rest(t), fallen: fallen(t), calm: ease(t, 3.8, 4.7), "W[0]": W, hole: [350, 470, burst] });
    }
    const gone = bump(t, 3.95, 4.3, OUT - .42, OUT - .16); if (gone > .005) { const [u, v] = swim(t), [u2] = swim(t + .05); over(); k.net(k.programs.him, { ...all, legs: [0, 0, 0, 0], squash: [1, 1], mid: [450, 246], pose: [450 + u, 262 + v + 5 * Math.sin(t * 5), 1, .28 * Math.max(-1, Math.min(1, (u2 - u) / 14)) - .05], head: 0, tail: env * .16 * Math.sin(t * 6), alpha: gone * env, only: 1 }); }
    flakes(k, t); put();
  },
  score: ({ wind, thud, say }) => {
    const chime = (a: number, f: number, how: number) => { thud(a, f, f, .9, how); thud(a, f * 2.01, f * 2.01, .5, how * .4); };
    wind(.9, 1.1, { kind: "bandpass", q: .7, tone: [[0, 700], [1, 300]], loud: [[.2, .28], [.7, .18]] }); chime(STOP - .02, 1318, .09); chime(STOP + .12, 1760, .06); say(1002, 2.2, .5, 1.03);
    wind(FALL - .05, 2.2, { kind: "lowpass", tone: [[0, 160], [.35, 900], [1, 220]], loud: [[.3, .75], [.55, .6], [.9, .18]] }); thud(3.5, 76, 30, .9, .6); thud(3.85, 64, 30, .8, .45);
    wind(4.5, 1.2, { kind: "bandpass", q: .7, tone: [[0, 420], [.5, 900], [1, 500]], loud: [[.5, .24], [.8, .14]], pan: [-.6, .6] }); wind(5.8, 1.3, { kind: "bandpass", q: .7, tone: [[0, 480], [.5, 1000], [1, 520]], loud: [[.5, .26], [.8, .14]], pan: [.6, -.6] }); [4.6, 5.1, 6.1, 6.6].forEach((a, i) => chime(a, [1046, 1174, 1318, 1568][i], .045));
    thud(OUT - .1, 120, 40, .5, .6); wind(OUT - .1, 2.4, { kind: "bandpass", q: .5, tone: [[0, 400], [.3, 1500], [1, 700]], loud: [[.15, .6], [.6, .3]] }); say(1002, OUT + .12, .9, 1.02); thud(LAND_AT, 96, 50, .25, .4);
  },
});
