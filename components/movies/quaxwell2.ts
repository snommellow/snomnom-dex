// Quaxwell, Paldea Evolved 207. It does its hair, and it takes that seriously: one hand, the other hand, a gleam. Then the crest springs loose, all the water in it goes round the kitchen, the lamp swings, the cupboard door flaps. It looks at us. It strokes it down again, slowly. Once more something springs up; once more. Now it sits, and now it may gleam.
// In every drop hangs the painting itself.
import { bump, ease, rnd, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { burst, DROPS, onGlass } from "./drops";
import { CARD, fly, young } from "./young";

const END = 11.1, MID = [375, 470], FACE = [378, 545, 92], POP = 3.3, AGAIN = 6.35;
const LAND = landOf(CARD, 30, "uniform float hit, lamp, door; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }", `
  vec2 q=p; float l=round_(p,vec2(407.,228.),vec2(98.,92.)); vec2 d=p-vec2(404.,140.); q+=vec2(d.y,-d.x)*l*lamp;
  float o=smoothstep(462.,500.,p.x)*smoothstep(180.,205.,p.y)*smoothstep(352.,325.,p.y); q.y+=o*(700.-p.x)*.06*door; q.x+=o*6.*door; float pot=smoothstep(590.,640.,p.x)*smoothstep(330.,400.,p.y)*smoothstep(590.,545.,p.y); q.x+=pot*(3.*sin(T*1.8)*env+9.*hit*sin(T*6.));
  vec3 c=land(q); vec2 g=(p-vec2(407.,240.))/vec2(210.,170.); c+=c*.10*env*exp(-dot(g,g))*(1.+.6*sin(T*1.7)); float sun=ns(vec2(p.x*.009-p.y*.006+T*.12,p.y*.004)); return c*(1.+env*(smoothstep(.45,.85,sun)*.13-.03));`, "vec3(.14,.13,.10)");
const HIM: Shader = figureOf([155, 278, 409, 425], "uniform vec4 hands; uniform float puff, side, lean, low, gleam;", `
  /* The crest: between the hands, from the brow up. */
  float cap=smoothstep(505.,330.,b.y)*smoothstep(262.,300.,b.x)*smoothstep(486.,446.,b.x), tip=smoothstep(430.,282.,b.y)*cap; p.y-=cap*puff*64.; p.x+=tip*side*34.+(b.x-372.)*cap*puff*.10;
  float rh=smoothstep(448.,482.,b.x)*smoothstep(505.,415.,b.y), lh=smoothstep(300.,268.,b.x)*smoothstep(620.,520.,b.y); p+=rh*hands.xy; p+=lh*hands.zw;
  float up=smoothstep(660.,500.,b.y); p=turn(p,vec2(365.,640.),up*(.014*sin(T*1.9)*env+lean)); p.y+=up*(640.-b.y)*low; p.y-=up*(640.-b.y)*.008*sin(T*2.1)*env;`, `
  float fore=texture(M,(w-30.)/vec2(674.,842.)).g; c.a*=1.-fore; float sun=ns(vec2(w.x*.009-w.y*.006+T*.12,w.y*.004)); c.rgb*=1.+env*(smoothstep(.45,.85,sun)*.12-.03);
  /* The gleam that runs over the crest, with the hard edge of the painted light on it. */
  float crest=smoothstep(470.,440.,b_y(own))*smoothstep(.02,.12,c.b-c.r)*smoothstep(462.,446.,own.x)*smoothstep(268.,284.,own.x), a=own.x*.82+own.y*.57-430.-gleam*420., e=smoothstep(26.,23.,abs(a))+.6*smoothstep(7.,5.,abs(a-42.)); c.rgb=mix(c.rgb,vec3(.86,.96,1.),e*crest*.40);`, "float b_y(vec2 o){ return o.y; }");

/** How far the crest stands up: it springs, swings out, and is stroked down in two goes. */
const puff = (t: number) => -.10 * (bump(t, 1.15, 1.45, 1.6, 2) + bump(t, 2, 2.3, 2.45, 2.8)) - .2 * bump(t, 2.9, 3.18, POP - .04, POP + .02) + (t > POP && t < 6 ? (1 + .55 * Math.exp(-(t - POP) * 3) * Math.sin((t - POP) * 17 - .4)) * ease(t, POP, POP + .09) * (1 - .5 * ease(t, 4.75, 5.15) - .5 * ease(t, 5.4, 5.8)) : 0) + (t > AGAIN ? .5 * ease(t, AGAIN, AGAIN + .07) * (1 + .4 * Math.exp(-(t - AGAIN) * 5) * Math.sin((t - AGAIN) * 20)) * (1 - ease(t, 6.98, 7.3)) : 0) - .13 * bump(t, 7.02, 7.35, 7.5, 7.9);
const side = (t: number) => (t > POP ? .8 * Math.exp(-(t - POP) * 1.7) * Math.sin((t - POP) * 9) * ease(t, POP, POP + .1) : 0) + (t > AGAIN ? .35 * Math.exp(-(t - AGAIN) * 4) * Math.sin((t - AGAIN) * 14) : 0);
/** Its hands: [right x, y, left x, y]. They stroke from the top down. */
const stroke = (t: number, a: number, b: number) => { const p = (t - a) / (b - a); return p <= 0 || p >= 1 ? 0 : p < .35 ? -ease(p, 0, .35) : -1 + 2 * ease(p, .35, .8) - ease(p, .8, 1); };
const hands = (t: number) => { const r = stroke(t, 1.05, 2), l = stroke(t, 1.9, 2.85), off = bump(t, POP, POP + .1, 4.1, 4.7), r2 = stroke(t, 4.5, 5.35), l2 = stroke(t, 5.15, 6), off2 = .5 * bump(t, AGAIN, AGAIN + .08, 6.6, 6.85), all = stroke(t, 6.7, 7.9); return [-5 * (r + r2 + all) + 30 * (off + off2), 20 * (r + r2 + all) - 20 * (off + off2), 5 * (l + l2 + all) - 30 * (off + off2), 20 * (l + l2 + all) - 12 * (off + off2)]; };
const shots = (wide: number) => (wide < 1
  ? [[.95, 372, 450, 372], [2.6, 372, 446, 360], [POP + .2, 372, 430, 384], [4.5, 372, 440, 376], [6, 372, 446, 364], [7.6, 372, 440, 362], [END - 2, 366, 446, 384]]
  : [[.95, 372, 440, 630], [2.6, 374, 440, 610], [POP + .2, 368, 388, 654], [4.5, 370, 420, 648], [6, 374, 438, 622], [7.6, 374, 438, 612], [END - 2, 366, 440, 654]]);
const quake = (t: number) => (t > POP && t < POP + 1 ? .5 * Math.exp(-(t - POP) * 5) * ease(t, POP, POP + .07) * (1 - ease(t, POP + .6, POP + 1)) : 0);

const SPARKS = [[330, 318, 1.85, 24], [440, 330, 2.7, 24], [318, 330, 7.95, 40], [430, 302, 8.1, 30]];

export const quaxwell2 = young({
  end: END, top: 30, shots, quake, voice: 913, bits: 1, programs: { land: LAND, him: HIM, drops: DROPS }, land: (t, env) => { const g = t - POP; return { hit: env * bump(t, POP, POP + .1, POP + .5, POP + 2), lamp: env * (.02 * Math.sin(t * 1.5) + (g > 0 ? .13 * Math.exp(-g * 1.1) * Math.sin(g * 6) : 0)), door: env * (g > 0 ? 1.1 * Math.exp(-g * 1.5) * Math.sin(g * 8) : 0) }; },
  draw: (k, t, { env, over, put }) => {
    over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [...MID, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, puff: puff(t) * env, side: side(t) * env, hands: hands(t).map((v) => v * env), low: env * (.05 * bump(t, 2.9, 3.2, POP - .03, POP + .05) - .05 * bump(t, POP, POP + .1, POP + .25, POP + .7) + .03 * bump(t, 6.9, 7.3, 7.5, 7.9)), lean: env * (.025 * bump(t, 1.1, 1.5, 1.7, 2.1) - .025 * bump(t, 1.95, 2.3, 2.5, 2.9) + .03 * bump(t, 4.6, 4.9, 5, 5.4) - .03 * bump(t, 5.3, 5.6, 5.7, 6.1)), gleam: t < 4 ? -1 + 2.2 * ease(t, 1.5, 2.1) * (1 - ease(t, 2.2, 2.25)) + 2.2 * ease(t, 2.35, 2.95) : -1 + 2.2 * ease(t, 7.6, 8.35) });
    k.clear(); SPARKS.forEach(([x, y, at, size]) => { const g = t - at; if (g > 0 && g < .6) fly(k, 0, x, y, size * Math.sin(g / .6 * Math.PI), .2 * g, env); }); put();
    k.clear(); burst(k, t, POP, 150, 1.05, [372, 400, 112, 158], FACE); burst(k, t, AGAIN, 34, .7, [372, 400, 108, 130], FACE, 700); onGlass(k, t, POP + .15, 30, FACE, 7.6, 31); k.bits(k.programs.drops, { O: 9 });
  },
  score: ({ wind, thud, say }) => {
    const rub = (at: number, long = .6) => wind(at, long, { kind: "bandpass", tone: [[0, 900], [.6, 1700], [1, 900]], loud: [[.5, .17]], q: .9 }), blip = (at: number, high: number, how: number) => thud(at, high, high * 1.7, .09, how);
    rub(1.25); rub(2.1); wind(2.9, .4, { kind: "lowpass", tone: [[0, 300], [1, 900]], loud: [[.9, .2]] }); thud(POP, 120, 260, .3, .6); thud(POP + .18, 150, 300, .2, .3); thud(POP + .38, 170, 320, .16, .16); wind(POP, 1.2, { kind: "lowpass", tone: [[0, 3800], [.3, 1800], [1, 500]], loud: [[.06, .6], [.35, .3]] }); say(913, POP + .12, .6, 1.04);
    for (let i = 0; i < 18; i++) blip(POP + .35 + 1.7 * rnd(i) ** 1.3, 380 + 500 * rnd(i + 3), .1); thud(POP + .75, 260, 170, .1, .25); thud(POP + 1.5, 260, 170, .1, .12); rub(4.7); rub(5.35); say(913, 4.2, .35, .9); thud(AGAIN, 150, 300, .2, .4); wind(AGAIN, .5, { kind: "lowpass", tone: [[0, 3000], [1, 700]], loud: [[.1, .25]] }); rub(6.95, .9); say(913, 7.95, .6, 1);
  },
});
