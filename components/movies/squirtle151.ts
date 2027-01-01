// Squirtle, 151 170. It sits in the warm water at the edge of the sea, arms out, and there is a wave on the card, far up at the right. It is waiting for that one.
// The sea draws back; the wave comes, lifts it up, rolls under it and over us, and slides off again, and leaves the sand full of light.
// The foam is the crest as it is painted, pulled straight; the lights are the card's own.
import { bump, ease, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf, quicker, slow } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 10.7, MID = [385, 416], FACE = [338, 352, 74], FROM = [612, 215], WAY = [-.74, .673], HIT = 5.35;
const GLSL = `uniform sampler2D F; uniform vec4 sea; uniform vec2 lace; /* sea: where the crest is, how high, how far the water has drawn back, and how much light there is on it */
const vec2 WAY=vec2(${WAY[0]},${WAY[1]}), SIDE=vec2(.673,.74);
/* How far before the crest p is, and how far along it. */
vec2 crest(vec2 p, float at){ vec2 d=p-vec2(${FROM[0]}.,${FROM[1]}.); float a=dot(d,SIDE); return vec2(dot(d,WAY)-at+a*a/2300.+(ns(vec2(a*.012+T*.35,at*.004))-.5)*34.,a); }
/* Only the thick part of it, there and back. */
vec4 foam(vec2 c, float big, float own){ float o=(26.-c.x/big)/90.; if(o<0.||o>1.) return vec4(0.); float v=c.y/(397.*big)*1.7+own; v=abs(fract(v*.5)*2.-1.)*.47+.45; vec2 j=(vec2(ns(vec2(c.y*.035+own*9.,T*1.5)),ns(vec2(c.y*.035+own*9.+9.,T*1.3)))-.5)*vec2(.07,.02); return texture(F,vec2(clamp(o+j.x,.01,.99),v+j.y)); }
float wet(vec2 p){ return smoothstep(-70.,70.,(p.x-95.)*.9-(p.y-560.)*.45); }`;
const LAND = landOf(CARD, 30, GLSL, `float w=wet(p); vec2 q=p+w*env*(vec2(ns(vec2(p.x*.016+T*.5,p.y*.04)),ns(vec2(p.x*.02+4.,p.y*.05+T*.6)))-.5)*vec2(20.,10.);
  q+=WAY*sea.z*30.*w*(.6+.8*ns(p*.012)); q-=WAY*4.*sin(T*1.5+p.x*.01)*env*w;
  vec2 c=crest(p,sea.x); float before=smoothstep(230.,30.,c.x)*smoothstep(-60.,20.,c.x), behind=smoothstep(40.,-30.,c.x)*smoothstep(-330.,-60.,c.x); q-=WAY*(before*before*96.-behind*30.)*sea.y;
  vec3 col=land(q); float l=dot(col,vec3(.3,.55,.15));
  /* The face of it, with the light through: the card's own deep blue. */
  float face=before*before; col=mix(col,mix(vec3(.0,.50,.74),vec3(.03,.78,.84),smoothstep(130.,16.,c.x))*(.42+.85*l),face*.9*sea.y); col*=1.-.16*sea.y*smoothstep(280.,190.,c.x)*smoothstep(90.,190.,c.x); col=mix(col,col*vec3(.86,1.0,1.04)+vec3(.0,.04,.05),behind*.7*sea.y);
  float big=1.3+1.5*smoothstep(0.,330.,sea.x);
  vec4 a=foam(c,big,0.), b=foam(crest(p+vec2(0.,13.),sea.x-95.*big),big*.72,.37), d=foam(crest(p,sea.x-175.*big),big*.6,.71), e=foam(crest(p,lace.x),1.5,.22);
  col=mix(col,b.rgb,b.a*.72*sea.y); col=mix(col,d.rgb,d.a*.55*sea.y); col=mix(col,a.rgb,a.a*sea.y); col=mix(col,e.rgb,e.a*.8*lace.y);
  return col*(1.+.10*sea.w*w);`, "vec3(.04,.16,.20)");
const HIM: Shader = figureOf([250, 284, 270, 264], "uniform float air, look, glow;", `
  float head=smoothstep(446.,418.,b.y-(b.x-330.)*.18)*smoothstep(450.,425.,b.x), arm=smoothstep(392.,440.,b.x)*smoothstep(436.,450.,b.y)*smoothstep(506.,492.,b.y)*smoothstep(478.,462.,b.x);
  p=mix(p,turn(p,vec2(345.,446.),look*.1+sin(T*1.7)*.018*env),head); p=turn(p,vec2(398.,470.),arm*(sin(T*3.1)*.09*env-air*.30)); p.y-=(540.-b.y)*.018*sin(T*2.)*env; p.x+=(b.x-385.)*.02*air;`, `
  c.rgb*=1.+glow*.05; c.rgb+=vec3(.9,1.,1.)*glow*.035*smoothstep(520.,330.,own.y); if(own.y>505.) c.a*=mix(1.,smoothstep(540.,512.,own.y+6.*sin(own.x*.3+T*4.)),step(.01,air+glow)*0.);`);
/* The water it sits in, with its feet: it goes where Squirtle goes, and the edge runs out into the sea. */
const FEET: Shader = figureOf([216, 410, 344, 214], "uniform float low;", `p.x+=sin(T*3.+b.y*.05)*2.4*env; p.y+=sin(T*2.4+b.x*.03)*2.*env; p.y=mix(p.y,520.+(p.y-520.)*(1.-.28*low),smoothstep(500.,560.,b.y));`, ``);

const at = path([[1, 385, 416, 0], [1.45, 386, 417, .03], [1.85, 378, 398, -.07], [2.2, 380, 406, .03], [2.65, 388, 424, .05], [3.9, 404, 428, .09], [4.8, 408, 424, .1], [HIT, 400, 404, .05], [HIT + .45, 374, 352, -.13], [HIT + .95, 350, 372, .1], [HIT + 1.6, 362, 430, .06], [HIT + 2.2, 382, 420, -.03], [8.25, 385, 416, 0]]);
const sea = (t: number) => [t < 3.3 ? 0 : t < HIT ? 300 * ((t - 3.3) / (HIT - 3.3)) ** 1.7 : 300 + 620 * ((t - HIT) / 1.75) ** 1.12, ease(t, 3.25, 3.75) * (1 - ease(t, HIT + 1.3, HIT + 1.75)), ease(t, 1.8, 3.9) * (1 - ease(t, HIT - .9, HIT + .1)) - .8 * bump(t, HIT, HIT + .7, HIT + .9, HIT + 2.3), .35 * ease(t, 1, 2) * (1 - ease(t, 7.6, 8.3)) + bump(t, HIT + .6, HIT + 1.3, HIT + 1.7, 8.5)];
const lace = (t: number) => t < 3.2 ? [150 + 250 * ease(t, 1, 1.85) - 260 * ease(t, 1.95, 2.9), ease(t, 1, 1.3) * (1 - ease(t, 2.3, 2.9))] : [480 * slow(Math.max(0, t - HIT - .35), 1.5) - 130 * ease(t, HIT + 1.7, 8.6), ease(t, HIT + .4, HIT + .8) * (1 - ease(t, 7.6, 8.5))];
const shots = (wide: number) => (wide < 1
  ? [[.95, 362, 440, 306], [2.4, 368, 440, 288], [4.3, 388, 424, 306], [HIT, 382, 410, 304], [HIT + .5, 366, 400, 306], [HIT + 1.4, 360, 430, 336], [END - 2, 366, 444, 342]]
  : [[.95, 372, 372, 570], [2.4, 380, 376, 520], [4.3, 398, 366, 610], [HIT, 386, 372, 606], [HIT + .5, 372, 376, 610], [HIT + 1.4, 366, 390, 648], [END - 2, 366, 380, 654]]);
const quake = (t: number) => (t > HIT ? .9 * Math.exp(-(t - HIT) * 3) * ease(t, HIT, HIT + .1) : 0);

function bits(k: Kit, t: number, front: boolean) {
  k.clear();
  // Spray off the crest: more of it the higher it stands.
  for (let i = front ? 1 : 0; i < 260; i += 2) {
    const born = 3.7 + 3 * rnd(i), g = t - born, life = .6 + .6 * rnd(i + 1); if (g < 0 || g > life) continue; const [W, high] = sea(born), a = (rnd(i + 2) - .5) * 760, s = W - a * a / 2300 + 12, big = .6 + 1.2 * Math.min(1, W / 420), v = 150 + 170 * rnd(i + 3);
    const x = FROM[0] + WAY[0] * (s + v * g) + .673 * a, y = FROM[1] + WAY[1] * (s + v * g) + .74 * a - (70 + 150 * rnd(i + 4)) * big * g + 260 * g * g; fly(k, 2 + (i >> 1) % 2, x, y, (1.8 + 7 * rnd(i + 5) ** 3) * big * ease(g, 0, .08), i + g * 2, high * (1 - ease(g / life, .55, 1)) * clear(x, y, FACE));
  }
  // It splashes up round Squirtle.
  const g0 = t - HIT + .12, [cx, cy] = at(t);
  if (g0 > 0) for (let i = front ? 1 : 0; i < 190; i += 2) {
    const g = g0 - .7 * rnd(i + 40), life = .7 + .6 * rnd(i + 41); if (g < 0 || g > life) continue; const side = rnd(i + 42) * 2 - 1, v = 130 + 230 * rnd(i + 43) * (1 - Math.abs(side) * .4), x = cx + 5 + side * (88 + 170 * g), y = cy + 112 - v * g + 420 * g * g; if (y > cy + 176) continue;
    fly(k, 2 + (i >> 1) % 2, x, y, (2.2 + 9 * rnd(i + 44) ** 3) * ease(g, 0, .08), i + g * 2.4, (1 - ease(g / life, .6, 1)) * clear(x, y, [cx - 47, cy - 64, FACE[2]]));
  }
  // The lights on the water and on the wet sand.
  if (!front) return;
  for (let i = 0; i < 84; i++) {
    const late = i > 15, from = late ? HIT + .9 + 1.2 * rnd(i + 70) : 1 + 1.3 * rnd(i + 70), to = late ? 8.35 : HIT - .3, x = late ? 60 + 620 * rnd(i + 71) : 430 + 250 * rnd(i + 71), y = late ? 190 + 600 * rnd(i + 72) : 260 + 360 * rnd(i + 72), p = (t * (1 + .7 * rnd(i + 73)) + rnd(i + 74)) % 1, a = bump(t, from, from + .2, to - .3, to) * Math.sin(p * Math.PI) ** 3; if (a < .02) continue;
    fly(k, i % 2, x, y, (11 + 17 * rnd(i + 75) ** 2) * (.5 + .5 * a), .3 * rnd(i), a * clear(x, y, [cx - 47, cy - 64, 86]), 1, [1.15, 1.15, 1.1]);
  }
}

export const squirtle151 = quicker(young({
  end: END, shots, quake, voice: 7, bits: 5, more: { feet: 6, wave: 7 }, programs: { land: LAND, him: HIM, feet: FEET }, land: (t, env) => { const [a, b, c, d] = sea(t); return { F: 7, sea: [a, b, c * env, d * env], lace: lace(t) }; },
  draw: (k, t, { env, over, put }) => {
    const [x0, y0, turn] = at(t), x = x0, y = y0 + 3 * Math.sin(t * 1.9) * env, lift = (416 - y0) / 64, s = 1 + .05 * bump(t, HIT, HIT + .4, HIT + .6, HIT + 1.3), glow = bump(t, 3.9, HIT, HIT + .3, HIT + 1.2);
    bits(k, t, false); put(); over(); const same = { M: 1, res: k.res, cam: k.cam, mid: MID, pose: [x, y, s, turn], squash: [1, 1], face: 1, T: t, env, open: 0 };
    k.net(k.programs.him, { ...same, H: 3, alpha: 1, air: env * (.9 * bump(t, 1.45, 1.8, 1.95, 2.4) + 1.3 * bump(t, HIT - .1, HIT + .35, HIT + .6, HIT + 1.3) + .5 * bump(t, 2.2, 3.4, 4.6, HIT)), look: env * (.9 * bump(t, 1.8, 2.8, 4.6, HIT) - 1.1 * bump(t, HIT, HIT + .4, HIT + .55, HIT + 1.1) + .5 * bump(t, HIT + 1, HIT + 1.5, 7.2, 8)), glow });
    k.net(k.programs.feet, { ...same, pose: [x, y, s, turn * .5], H: 6, alpha: 1, low: Math.max(0, lift) });
    bits(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const wash = (at0: number, long: number, how: number, from: number, to: number) => { wind(at0, long, { kind: "lowpass", tone: [[0, from], [.5, to], [1, from * .8]], loud: [[.45, .5 * how], [.75, .22 * how]], pan: [.5, -.3] }); wind(at0, long, { tone: [[0, from * 2], [.5, to * 2], [1, from * 2]], loud: [[.5, .16 * how], [.8, .07 * how]], q: .4, pan: [.5, -.3] }); };
    wash(.9, 1.5, 1, 420, 1300); wash(1.9, 2, .6, 900, 300); say(7, 1.75, .5, 1.06);
    wind(3.3, 2.4, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 520]], loud: [[.9, 1]] }); wash(3.9, 2.2, 1.2, 420, 1500); thud(HIT + .1, 95, 36, 1.1, .6); wind(HIT, 1.8, { deep: true, kind: "lowpass", tone: [[0, 1300], [.3, 800], [1, 160]], loud: [[.1, 1.2], [.5, .6]] }); wash(HIT + .1, 2, 1.7, 700, 2200); say(7, HIT + .45, .62, 1.1);
    wash(HIT + 1.6, 1.9, .7, 1300, 500); for (let i = 0; i < 16; i++) wind(HIT + 1.2 + 1.8 * rnd(i), .07, { tone: [[0, 900 + 900 * rnd(i + 1)], [1, 1500]], loud: [[.2, .1]], q: 7, pan: [1.4 * rnd(i + 2) - .7, 0] });
  },
}), 2.2, 4.2, 0.6);
