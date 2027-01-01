// Ivysaur, Mega Evolution 134. "The more sunlight Ivysaur bathes in, the more strength wells up within it, allowing the bud on its back to grow larger." It drinks the light out of its garden: three times a light runs up its vines, the bud swells and glows, and the garden is darker for it. When all is black but the bud, it lets go. Leaves and petals fly out of it and cut the dark to pieces, and through the cuts the colours come back. (Its attack on this card is called Razor Leaf.)
import { bump, ease, mix, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";
import { BACK, flat, LOOP, swing, vineOf } from "./vines";

const END = 11.6, MID = [345, 390], DRINKS = [2.05, 3.05, 4.05], GO = 5.55, BUD = [366, 235];
/** The cuts: a place on each, which way it runs, how bent it is, and when. */
const CUTS = [[170, 235, -.75, .0016, 0], [585, 330, -1.15, -.0015, .1], [300, 585, .25, -.0014, .2], [95, 430, 1.35, .0014, .28], [590, 620, -.45, .0015, .36], [480, 100, .35, .0015, .44], [210, 760, -.15, -.0012, .5]];
const LAND = landOf(CARD, 30, `uniform vec4 Z[${CUTS.length}], W[${CUTS.length}]; uniform float dark_, drink, glow; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }`, `
  float in_=smoothstep(30.,110.,p.x)*smoothstep(704.,620.,p.x)*smoothstep(30.,110.,p.y)*smoothstep(872.,790.,p.y); vec2 q=p; float sky=smoothstep(600.,500.,p.y);
  q+=in_*sky*vec2(4.5*sin(p.y*.016+T*1.1),4.*cos(p.x*.014+T*.9))*env; q.x+=in_*(1.-sky)*3.5*sin(T*1.4+p.y*.02+p.x*.01)*env; /* What is drunk up runs towards the bud. */
  vec2 d=p-vec2(366.,260.); float far=length(d); q+=in_*d/(far+1.)*drink*9.*sin(far*.030+T*9.);
  vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15)), here=smoothstep(0.,.30,dark_*1.35-far/1500.-.12*ns(p*.01+vec2(0.,T*.2))); here=max(here,smoothstep(.93,1.,dark_)); vec3 deep=c*c*vec3(.06,.05,.09)+vec3(.004,.004,.012); deep+=c*vec3(.95,.34,.42)*glow*exp(-far/170.)*.62;
  vec3 o=mix(c,deep,here); float cut_=0., rim=0.; vec4 ink_=vec4(0.); for(int i=0;i<${CUTS.length};i++){ vec4 z=Z[i], v=W[i]; if(v.x<=0.) continue; vec2 e=p-z.xy, t_=vec2(cos(z.z),sin(z.z)); float a=dot(e,t_), b=dot(e,vec2(-t_.y,t_.x))+z.w*a*a, s=3.+abs(b)-v.x*smoothstep(v.w*2.6,v.w*.7,abs(a)); cut_=max(cut_,smoothstep(1.5,-1.5,s)); /* Each begins as a crescent like the petals of the painting: pink to orange, with a light edge on its inner side. */ float at=(a+v.w)/(2.*v.w), tp=sqrt(max(0.,1.-pow(abs(at*2.-1.),2.)))*step(0.,at)*sqrt(clamp((v.y-at)/.42,0.,1.)), wide=26.*tp*(.35+.65*at), in_2=smoothstep(1.2,-1.2,abs(b)-wide)*smoothstep(.6,2.5,wide)*v.z; vec3 k_=mix(mix(vec3(.45,.12,.62),vec3(.96,.10,.42),smoothstep(0.,.45,at)),vec3(1.,.72,.25),smoothstep(.5,1.,at)); k_=mix(k_,vec3(.66,.94,.97),smoothstep(wide-5.5,wide-3.5,b)*.95); ink_=mix(ink_,vec4(k_,1.),in_2); }
  o=mix(o,c*1.04,cut_); return mix(o,ink_.rgb,ink_.a*step(.01,dark_));`, "vec3(.07,.07,.12)");
const HIM: Shader = figureOf([148.8, 138.8, 375.7, 413.8], "uniform float fill, open_, leaf, lunge, night, glow;", `
  /* The bud: it grows from where it sits. */
  float bud=smoothstep(305.,272.,b.y)*smoothstep(218.,276.,b.x+max(0.,b.y-262.)*.6)*smoothstep(470.,448.,b.x), up_=(300.-b.y)/160.; p.x+=bud*(b.x-366.)*fill*(1.+.25*sin(clamp(up_,0.,1.)*3.14)); p.y-=bud*(300.-b.y)*fill*.72; p.x+=bud*(b.x-366.)*open_*max(0.,up_)*.9;
  /* The leaves round it lift and fall. */
  float L=smoothstep(262.,215.,b.x)*smoothstep(360.,335.,b.y), R=smoothstep(462.,495.,b.x)*smoothstep(375.,345.,b.y); p=turn(p,vec2(275.,325.),L*(leaf+.03*sin(T*1.8)*env)); p=turn(p,vec2(455.,300.),-R*(leaf+.03*sin(T*1.8+1.)*env));
  float hind=smoothstep(262.,240.,b.x)*smoothstep(355.,385.,b.y), fore=smoothstep(445.,500.,b.y)*smoothstep(385.,350.,b.x)*smoothstep(262.,290.,b.x), other=smoothstep(425.,455.,b.x)*smoothstep(455.,480.,b.y); p=turn(p,vec2(262.,372.),hind*lunge*.34); p=turn(p,vec2(325.,440.),-fore*lunge*.26); p=turn(p,vec2(430.,462.),-other*lunge*.22);
  float head=smoothstep(318.,345.,b.y)*smoothstep(282.,310.,b.x)*smoothstep(500.,478.,b.y); p.y+=head*(2.*sin(T*2.)*env-lunge*5.);`, `
  float l=dot(c.rgb,vec3(.3,.55,.15)), rose=smoothstep(.16,.34,c.r-c.g)*smoothstep(315.,300.,own.y)*smoothstep(1.15,.95,length((own-vec2(366.,228.))/vec2(92.,98.))); vec3 deep=mix(c.rgb*vec3(.20,.26,.34),c.rgb,smoothstep(.66,.9,l)); float near=exp(-length(own-vec2(366.,290.))/105.); deep+=c.rgb*vec3(1.,.62,.66)*near*glow*.85;
  c.rgb=mix(c.rgb,deep,night*(1.-rose*min(1.,glow*1.1))); /* Lit from within: its folds stay, and the light in it is that of its own bright edge. */
  float core=exp(-pow(length((own-vec2(366.,240.))/vec2(62.,74.)),2.)*.9); c.rgb+=rose*glow*(vec3(.40,.16,.14)*(.35+core)+vec3(.35,.38,.20)*core*(.6+.4*sin(T*5.+own.y*.03)));`);

const drunk = (t: number) => DRINKS.reduce((s, a) => s + ease(t, a + .82, a + 1.18), 0) / 3;
/** How full the bud is, and how it gives all that away. */
const fill = (t: number) => t < GO ? .30 * drunk(t) + DRINKS.reduce((s, a) => s + .05 * bump(t, a + .85, a + 1.02, a + 1.06, a + 1.35), 0) + .05 * bump(t, GO - .5, GO - .06, GO - .02, GO + .02) : mix(.33, 0, ease(t, GO, GO + .22)) - .15 * bump(t, GO + .08, GO + .24, GO + .3, GO + .75) + .05 * bump(t, GO + .6, GO + .85, GO + .95, GO + 1.4);
const dark = (t: number) => (.18 * ease(t, 1.3, 2.2) + .82 * drunk(t)) * (1 - ease(t, GO + 1.35, GO + 1.9));
const glow = (t: number) => (t < GO ? drunk(t) + .25 * bump(t, GO - .5, GO - .1, GO, GO + .1) : 1.25 * Math.exp(-(t - GO) * 1.7)) * (1 - ease(t, 8, 8.7));
const body = (t: number) => [14 * bump(t, GO - .02, GO + .18, GO + .6, GO + 1.6), DRINKS.reduce((s, a) => s + 7 * bump(t, a + .8, a + .98, a + 1, a + 1.3), 0) + 20 * bump(t, GO - .6, GO - .1, GO - .05, GO + .1) - 40 * bump(t, GO, GO + .25, GO + .55, GO + 1.35) + 3 * Math.sin(t * 1.9)];
const shots = (wide: number) => (wide < 1
  ? [[.95, 352, 380, 384], [2.2, 360, 380, 384], [GO - .2, 356, 360, 384], [GO + .5, 364, 380, 384], [7.6, 362, 400, 384], [END - 2, 366, 446, 384]]
  : [[.95, 366, 330, 640], [2.2, 366, 320, 644], [GO - .15, 366, 292, 640], [GO + .5, 366, 290, 654], [7.4, 366, 330, 654], [END - 2, 366, 360, 654]]);
function leaves(k: Kit, t: number, front: boolean) {
  k.clear(); const face = [395, 430, 100];
  for (let i = front ? 1 : 0; i < 84; i += 2) { // out of the bud, spinning, along wide curves
    const h = t - GO - .55 * rnd(i) ** 1.5, life = 1.1 + 1.2 * rnd(i + 1); if (h < 0 || h > life) continue; const a = rnd(i + 2) * 6.283, r = (620 + 260 * rnd(i + 3)) * (1 - Math.exp(-h * 1.55)), turn = a + .9 * h * (i % 4 < 2 ? 1 : -1), x = BUD[0] + Math.cos(turn) * r, y = BUD[1] + Math.sin(turn) * r * .85 + 22 * h * h; fly(k, i % 5 < 3 ? 2 : i % 2, x, y, (15 + 21 * rnd(i + 4)) * (front ? 1.25 : .9) * ease(h, 0, .18), turn * 2 + h * 9, ease(h, 0, .08) * (1 - ease(h, life - .5, life)) * clear(x, y, face), Math.cos(h * 2.4 + i) * .35 + .8); }
  for (let i = front ? 1 : 0; i < 50; i += 2) { // what comes down afterwards
    const h = t - GO - .7 - 1.3 * rnd(i + 300), fall = 95 + 70 * rnd(i + 301); if (h < 0) continue; const x = 40 + 660 * rnd(i + 302) + 34 * Math.sin(h * 1.8 + i), y = 10 + fall * h; if (y > 900) continue; fly(k, i % 3, x, y, 11 + 14 * rnd(i + 303), .9 * Math.sin(h * 1.8 + i) + i, ease(h, 0, .2) * (1 - ease(t, 8.5, 9.2)) * clear(x, y, face), Math.cos(h * 2 + i)); }
  for (let i = front ? 1 : 0; i < 60; i += 2) { // petals that are drawn in with the light
    const a = DRINKS[i % 3] + .1 + .5 * rnd(i + 400), h = (t - a) / .85; if (h < 0 || h > 1) continue; const w = rnd(i + 401) * 6.283, r = (190 + 190 * rnd(i + 402)) * (1 - h * h), x = BUD[0] + Math.cos(w + h * 1.1) * r, y = 270 + Math.sin(w + h * 1.1) * r * .85; fly(k, i % 2, x, y, (8 + 9 * rnd(i + 403)) * (1 - .6 * h), w + h * 4, ease(h, 0, .25) * (1 - ease(h, .8, 1)) * clear(x, y, face), Math.cos(h * 5 + i)); }
}

export const ivysaur134 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - GO; return g > 0 && g < .9 ? .5 * Math.exp(-g * 5) * ease(g, 0, .08) * (1 - ease(g, .5, .9)) : 0; }, voice: 2, bits: 4, more: { vines: 6 }, programs: { land: LAND, him: HIM, back: vineOf(0, 2), loop: vineOf(1, 2) },
  land: (t, env) => ({ dark_: dark(t) * env, glow: glow(t) * env, drink: env * DRINKS.reduce((s, a) => s + bump(t, a + .05, a + .5, a + .7, a + 1.1), 0), "Z[0]": CUTS.flatMap(([x, y, a, b]) => [x, y, a, b]), "W[0]": CUTS.flatMap(([, , , , late]) => { const g = t - GO - .04 - late; return g < 0 || t > GO + 2 ? [0, 0, 0, 0] : [1 + 520 * ease(g, .2, 1.1) ** 1.7, 1.15 * ease(g, 0, .2), 1 - ease(g, .38, .95), 150 + 60 * Math.sin(late * 20)]; }) }),
  draw: (k, t, { env, over, put }) => {
    const [x, y] = body(t), by = [x * env, y * env], n = Math.min(1, dark(t) * 1.15) * env * (1 - ease(t, GO + .05, GO + .6)), more = { F: 6, res: k.res, cam: k.cam, night: n }, lash = bump(t, GO - .5, GO - .1, GO, GO + .2) * .35 - bump(t, GO + .05, GO + .3, GO + .4, GO + 1.2) * .5;
    const run = (from: number, to: number, late = 0) => { const i = DRINKS.findIndex((a) => t > a + late && t < a + 1.05 + late); if (i < 0) return [0, 0, .1, 0]; const h = (t - DRINKS[i] - late) / 1.05; return [mix(from, to, h), 1.15 * env * ease(h, 0, .12) * (1 - ease(h, .88, 1)), .07, 0]; };
    over(); k.net(k.programs.back, { ...more, pulse: run(.1, 1.05), "V[0]": flat(swing(BACK, [0, 0], (f) => env * .05 * f * Math.sin(t * 1.7 - f * 3)).map(([X, Y], i) => [X + by[0] * (i / 27) ** 2, Y + by[1] * (i / 27) ** 2])) });
    over(); k.net(k.programs.loop, { ...more, pulse: run(1.05, -.05), "V[0]": flat(swing(LOOP, by, (f) => env * (lash * .55 * f + .05 * Math.sin(t * 1.5 - f * 5) * f + .02 * Math.sin(t * 2.3 - f * 9)))) });
    leaves(k, t, false); fly(k, 3, 570.5, 210, 54, 0, env, 1, Array(3).fill(1 - .88 * n)); put();
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [MID[0] + by[0], MID[1] + by[1], 1, env * (.05 * bump(t, GO - .6, GO - .1, GO - .04, GO + .1) - .09 * bump(t, GO, GO + .22, GO + .5, GO + 1.3))], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, fill: fill(t) * env, open_: env * .55 * bump(t, GO - .03, GO + .1, GO + .28, GO + .8), leaf: env * (-.10 * drunk(t) * (1 - ease(t, GO, GO + .2)) + .34 * bump(t, GO, GO + .18, GO + .5, GO + 1.2)), lunge: env * (-.5 * bump(t, GO - .6, GO - .1, GO - .04, GO + .1) + bump(t, GO, GO + .22, GO + .6, GO + 1.4)), night: n, glow: glow(t) * env });
    leaves(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const bell = (a: number, f: number, how: number) => { thud(a, f, f * .998, .9, how); thud(a, f * 2.01, f * 2, .5, how * .3); };
    say(2, 1.35, .5, 1); DRINKS.forEach((a, i) => { wind(a, 1.15, { kind: "lowpass", tone: [[0, 260 + 90 * i], [.85, 900 + 350 * i], [1, 300]], loud: [[.75, .26 + .07 * i]] }); [0, 1, 2].forEach((j) => bell(a + .85 + j * .07, [392, 494, 587][i] * [1, 1.26, 1.5][j], .06)); thud(a + .9, 110 + 20 * i, 60, .25, .35); });
    say(2, GO - .25, .7, 1.06); thud(GO, 95, 38, .5, .9); wind(GO - .02, 1.9, { kind: "lowpass", tone: [[0, 3200], [1, 260]], loud: [[.04, .62], [.4, .25]] }); CUTS.forEach(([x, , , , late]) => wind(GO + late, .34, { tone: [[0, 1100], [.4, 3000], [1, 1400]], loud: [[.35, .22]], q: .7, pan: [-.5, x / 500 - .7] })); wind(6.3, 2.4, { kind: "highpass", tone: [[0, 3600], [1, 3000]], loud: [[.3, .07]] }); say(2, 8.1, .35, 1.02);
  },
});
