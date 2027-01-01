// Quaxwell, Paldea Evolved 207. It does its hair, and it takes that seriously. It strokes, and a bit springs up. It strokes again, and more springs up, and the lamp swings. Now with both hands, as hard as it can, all of it pressed down; and everything goes off at once, all the water in the crest, over the whole kitchen and into the lamp. Dark. Only in the drops there is still light. Slowly, in the dark, it strokes it down; and when the gleam runs over the crest, the light comes back from there.
// In every drop hangs the painting itself.
import { bump, ease, rnd, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { burst, DROPS, onGlass } from "./drops";
import { CARD, fly, young } from "./young";

const END = 12, MID = [375, 470], FACE = [378, 545, 92], POPS = [[1.95, .42], [3.45, .78], [5.5, 1.3]], POP = POPS[2][0], GLEAM = 8.35;
const LAND = landOf(CARD, 30, "uniform float hit, lamp, door, out_, back_; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  vec2 q=p; float l=round_(p,vec2(407.,228.),vec2(98.,92.)); vec2 d=p-vec2(404.,140.); q+=vec2(d.y,-d.x)*l*lamp;
  float o=smoothstep(462.,500.,p.x)*smoothstep(180.,205.,p.y)*smoothstep(352.,325.,p.y); q.y+=o*(700.-p.x)*.06*door; q.x+=o*6.*door; float pot=smoothstep(590.,640.,p.x)*smoothstep(330.,400.,p.y)*smoothstep(590.,545.,p.y); q.x+=pot*(3.*sin(T*1.8)*env+9.*hit*sin(T*6.));
  vec3 c=land(q); vec2 g=(p-vec2(407.,240.))/vec2(210.,170.); c+=c*.10*env*exp(-dot(g,g))*(1.+.6*sin(T*1.7)); float sun=ns(vec2(p.x*.009-p.y*.006+T*.12,p.y*.004)); c*=1.+env*(smoothstep(.45,.85,sun)*.13-.03);
  /* The lamp is out; the light comes back from the crest. */
  float far=length((p-vec2(372.,390.))*vec2(1.,.92))+(ns(p*.02)-.5)*46., lit=smoothstep(0.,-90.,far-back_), edge=exp(-pow((far-back_+40.)/60.,2.))*out_*step(1.,back_); vec3 night=c*vec3(.10,.15,.27)+vec3(.004,.010,.022); return mix(c,night,out_*(1.-lit))+c*edge*.35;`, "vec3(.14,.13,.10)");
const HIM: Shader = figureOf([155, 278, 409, 425], "uniform vec4 hands; uniform float puff, side, lean, low, gleam, out_, back_;", `
  /* The crest: between the hands, from the brow up. */
  float cap=smoothstep(505.,330.,b.y)*smoothstep(262.,300.,b.x)*smoothstep(486.,446.,b.x), tip=smoothstep(430.,282.,b.y)*cap; p.y-=cap*puff*64.; p.x+=tip*side*34.+(b.x-372.)*cap*puff*.10;
  float rh=smoothstep(448.,482.,b.x)*smoothstep(505.,415.,b.y), lh=smoothstep(300.,268.,b.x)*smoothstep(620.,520.,b.y); p+=rh*hands.xy; p+=lh*hands.zw;
  float up=smoothstep(660.,500.,b.y); p=turn(p,vec2(365.,640.),up*(.014*sin(T*1.9)*env+lean)); p.y+=up*(640.-b.y)*low; p.y-=up*(640.-b.y)*.008*sin(T*2.1)*env;`, `
  float fore=texture(M,(w-30.)/vec2(674.,842.)).g; c.a*=1.-fore; float sun=ns(vec2(w.x*.009-w.y*.006+T*.12,w.y*.004)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.12-.03);
  /* The gleam that runs over the crest, with the hard edge of the painted light on it. */
  float crest=smoothstep(470.,440.,b_y(own))*smoothstep(.02,.12,c.b-c.r)*smoothstep(462.,446.,own.x)*smoothstep(268.,284.,own.x), a=own.x*.82+own.y*.57-430.-gleam*420., e=smoothstep(26.,23.,abs(a))+.6*smoothstep(7.,5.,abs(a-42.)); float far=length((w-vec2(372.,390.))*vec2(1.,.92)), lit=smoothstep(0.,-90.,far-back_), lum=dot(c.rgb,vec3(.3,.55,.15)); vec3 night=c.rgb*vec3(.15,.22,.36)+vec3(.02,.05,.08)*lum; c.rgb=mix(c.rgb,night,out_*(1.-lit)); c.rgb=mix(c.rgb,vec3(.86,.96,1.),e*crest*mix(.40,.85,out_));`, "float b_y(vec2 o){ return o.y; }");

/** How far the crest stands up: each time it springs higher, swings out, and is stroked down. */
const press = (t: number) => bump(t, 4.35, 4.95, POP - .05, POP + .02);
const puff = (t: number) => { let v = -.12 * (bump(t, .95, 1.3, 1.5, 1.9) + bump(t, 2.5, 2.9, 3.1, 3.42)) - .42 * press(t) - .14 * bump(t, 7.6, 7.95, 8.1, 8.6);
  POPS.forEach(([at, how], i) => { const g = t - at; if (g > 0) v += how * ease(g, 0, .08) * (1 + .5 * Math.exp(-g * 3.4) * Math.sin(g * 17 - .4)) * (i < 2 ? 1 - ease(g, .55, i ? .98 : 1.02) : 1 - .35 * ease(t, 6.75, 7.1) - .65 * ease(t, 7.2, 7.75)); }); return v; };
const side = (t: number) => POPS.reduce((v, [at, how]) => { const g = t - at; return g > 0 && g < 3 ? v + .8 * how * Math.exp(-g * 1.9) * Math.sin(g * 9) * ease(g, 0, .1) : v; }, 0);
/** Its hands: [right x, y, left x, y]. They stroke from the top down. */
const stroke = (t: number, a: number, b: number) => { const p = (t - a) / (b - a); return p <= 0 || p >= 1 ? 0 : p < .35 ? -ease(p, 0, .35) : -1 + 2 * ease(p, .35, .8) - ease(p, .8, 1); };
const hands = (t: number) => { const r = stroke(t, .8, 1.95) + stroke(t, 2.45, 3.45) + stroke(t, 6.45, 7.3) + .8 * stroke(t, 7.5, 8.5), l = stroke(t, 1, 1.95) * .6 + stroke(t, 2.35, 3.35) + stroke(t, 6.75, 7.75) + .8 * stroke(t, 7.5, 8.5), down = press(t), off = .35 * bump(t, POPS[0][0], POPS[0][0] + .08, 2.1, 2.5) + .65 * bump(t, POPS[1][0], POPS[1][0] + .08, 3.8, 4.3) + 1.15 * bump(t, POP, POP + .1, 6.1, 6.6);
  return [-7 * r - 8 * down + 30 * off, 27 * r + 20 * down - 24 * off, 7 * l + 8 * down - 30 * off, 27 * l + 20 * down - 16 * off]; };
/** The lamp goes out when the water gets there, and how far the light has come back. */
const dark = (t: number) => (t > POP && t < GLEAM + 2 ? ease(t, POP + .16, POP + .62) : 0), back = (t: number) => (t < GLEAM ? -200 : 1150 * ease(t, GLEAM, GLEAM + 1.3));
const shots = (wide: number) => (wide < 1
  ? [[.95, 372, 450, 372], [1.9, 372, 446, 362], [2.2, 372, 440, 376], [3.3, 372, 446, 362], [3.7, 372, 436, 380], [POP - .1, 372, 450, 360], [POP + .25, 372, 430, 384], [6.4, 372, 440, 376], [8.1, 372, 436, 362], [9.2, 372, 436, 380], [END - 2, 366, 446, 384]]
  : [[.95, 372, 440, 630], [1.9, 374, 440, 612], [2.2, 370, 420, 640], [3.3, 374, 438, 610], [3.7, 370, 404, 650], [POP - .1, 374, 446, 600], [POP + .25, 368, 384, 654], [6.4, 370, 410, 650], [8.1, 374, 430, 616], [9.2, 368, 416, 652], [END - 2, 366, 440, 654]]);
const quake = (t: number) => (t > POP && t < POP + 1 ? .6 * Math.exp(-(t - POP) * 5) * ease(t, POP, POP + .07) * (1 - ease(t, POP + .6, POP + 1)) : 0);

const SPARKS = [[318, 330, GLEAM - .05, 44], [430, 302, GLEAM + .2, 34], [372, 262, GLEAM + .45, 30]];

export const quaxwell2 = young({
  end: END, top: 30, shots, quake, voice: 913, bits: 1, programs: { land: LAND, him: HIM, drops: DROPS }, land: (t, env) => { const swing = (how: number, off: number, at: number, by: number) => { const g = t - at; return g > 0 ? how * Math.exp(-g * off) * Math.sin(g * by) : 0; };
    return { out_: dark(t) * env, back_: back(t), hit: env * (.5 * bump(t, 3.45, 3.55, 3.9, 4.8) + bump(t, POP, POP + .1, POP + .5, POP + 2)), lamp: env * (.02 * Math.sin(t * 1.5) + swing(.05, 1.6, POPS[0][0], 6) + swing(.11, 1.3, POPS[1][0], 6) + swing(.24, .75, POP, 5.4)), door: env * (swing(.5, 1.8, POPS[1][0], 8) + swing(1.5, 1.2, POP, 8)) }; },
  draw: (k, t, { env, over, put }) => {
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, puff: puff(t) * env, side: side(t) * env, hands: hands(t).map((v) => v * env), out_: dark(t) * env, back_: back(t), low: env * (.07 * press(t) + .03 * bump(t, 2.9, 3.2, 3.42, 3.5) - .03 * bump(t, 3.45, 3.55, 3.65, 4) - .07 * bump(t, POP, POP + .09, POP + .25, POP + .8) + .03 * bump(t, 7.6, 7.95, 8.1, 8.6)), lean: env * (.04 * bump(t, .9, 1.35, 1.6, 1.95) - .04 * bump(t, 2.4, 2.8, 3, 3.4) + .045 * bump(t, 6.5, 6.85, 6.95, 7.3) - .045 * bump(t, 7.1, 7.4, 7.5, 7.8)), gleam: -1 + 2.2 * ease(t, GLEAM - .25, GLEAM + .75) });
    k.clear(); SPARKS.forEach(([x, y, at, size]) => { const g = t - at; if (g > 0 && g < .6) fly(k, 0, x, y, size * Math.sin(g / .6 * Math.PI), .2 * g, env); }); put();
k.clear(); burst(k, t, POPS[0][0], 26, .6, [372, 400, 104, 120], FACE, 300); burst(k, t, POPS[1][0], 76, .85, [372, 400, 110, 145], FACE, 700); burst(k, t, POP, 220, 1.35, [372, 400, 116, 168], FACE); onGlass(k, t, POP + .15, 44, FACE, 8.6, 31); k.bits(k.programs.drops, { O: 9 });
  },
  score: ({ wind, thud, say }) => {
    const rub = (at: number, long = .6) => wind(at, long, { kind: "bandpass", tone: [[0, 900], [.6, 1700], [1, 900]], loud: [[.5, .17]], q: .9 }), blip = (at: number, high: number, how: number) => thud(at, high, high * 1.7, .09, how);
POPS.forEach(([at, how], n) => { thud(at, 190 - 35 * n, 330 - 35 * n, .2 + .05 * n, .28 + .28 * how); thud(at + .18, 170, 300, .2, .2 * how); wind(at, .5 + .5 * how, { kind: "lowpass", tone: [[0, 3600], [.3, 1700], [1, 500]], loud: [[.06, .5 * how], [.35, .24 * how]] }); for (let i = 0; i < 5 + 8 * n; i++) blip(at + .3 + 1.5 * how * rnd(i + n * 20) ** 1.3, 380 + 500 * rnd(i + 3), .09); });
    rub(1.05); rub(2.6); rub(6.6, .7); rub(6.9, .7); rub(7.6, .8); wind(4.4, 1.1, { kind: "lowpass", tone: [[0, 260], [1, 1000]], loud: [[.9, .3]] }); say(913, 2.12, .35, 1.06); say(913, 3.65, .45, 1.06); say(913, POP + .6, .55, .94); thud(POP + .22, 900, 240, .09, .3); thud(POP + .95, 260, 170, .1, .25); thud(POP + 1.7, 260, 170, .1, .12);
    wind(GLEAM - .2, 1.6, { kind: "bandpass", tone: [[0, 1200], [.5, 2600], [1, 1600]], loud: [[.4, .2]], q: .8 }); say(913, GLEAM + .7, .6, 1);
  },
});
