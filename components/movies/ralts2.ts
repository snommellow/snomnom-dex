// Ralts, Scarlet & Violet 211. "The horns on its head provide a strong power that enables it to sense people's emotions." They are moving in, the girl is happy, and Ralts feels it: and when Ralts is happy, nothing in the room wants to stay on the ground. First the tape measure, then the cloths out of the box, then the plant, and then Ralts itself. Her father has to stand on his toes to keep hold of his box. Until Ralts notices what it is doing, and everything drops back where it was.
// What flies is cut out of this very card.
import { bump, ease, mix, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.3, MID = [427, 300], GLOW = 1.75, OFF = 3.7, OOPS = 7.05, DOWN = 7.5;
const LAND = landOf(CARD, 30, "uniform float float_, dent; uniform vec2 ring; float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); } vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }", `
  vec2 q=p; /* The pictures sway on their nails, the towel lifts. */
  q=mix(q,turn(p,vec2(355.,108.),.20*float_*sin(T*2.6)),round_(p,vec2(355.,160.),vec2(58.,80.))); q=mix(q,turn(p,vec2(447.,34.),.05*float_*sin(T*2.1+1.)),round_(p,vec2(445.,100.),vec2(78.,105.)));
  float towel=smoothstep(96.,84.,p.x)*smoothstep(198.,212.,p.y)*smoothstep(290.,256.,p.y); q.y+=towel*float_*(16.+5.*sin(T*3.+p.x*.06)); q.x+=towel*float_*6.*sin(T*2.4+p.y*.05);
  q.y-=dent*round_(p,vec2(428.,384.),vec2(120.,46.))*13.;
  float far=length((p-vec2(430.,260.))*vec2(1.,1.1)), w=exp(-pow((far-ring.x)/46.,2.))*ring.y; q+=normalize(p-vec2(430.,260.)+.01)*w*8.;
  vec3 c=land(q); c+=c*vec3(.20,.10,.15)*w; float sun=ns(vec2(p.x*.008-p.y*.006+T*.10,p.y*.004)); return c*(1.+env*(smoothstep(.45,.85,sun)*.10-.02)+.05*float_);`, "vec3(.12,.15,.12)");
const HIM: Shader = figureOf([370, 196, 114, 188], "uniform float lean, puff, legs, glow;", `
  float head=smoothstep(318.,296.,b.y); p=turn(p,vec2(418.,312.),head*(lean+.03*sin(T*1.9)*env)); float s_=smoothstep(330.,384.,b.y); p.x+=s_*legs*9.*sin(T*3.2+b.x*.04); p.y+=s_*legs*(8.+5.*sin(T*2.7+b.x*.05)); p.x+=(b.x-420.)*puff*.5; p.y+=(380.-b.y)*(puff-.010*sin(T*2.2)*env);`, `
  float horn=smoothstep(.18,.34,c.r-c.g)*smoothstep(272.,262.,own.y); c.rgb+=vec3(.20,.28,.24)*horn*glow; c.rgb*=1.+.05*glow;`);
const GIRL: Shader = figureOf([150, 220, 225, 240], "uniform float lean, rise, hair;", `
  float k=smoothstep(446.,372.,b.y)*(1.-.85*smoothstep(305.,350.,b.x)*smoothstep(380.,410.,b.y)); p.y-=k*rise; p=turn(p,vec2(215.,440.),k*(lean+.010*sin(T*2.1)*env));
  float h=smoothstep(372.,352.,b.y), side=clamp((b.x-245.)/62.,-1.,1.), low=smoothstep(262.,336.,b.y)*h*smoothstep(.45,.8,abs(side)); p=turn(p,vec2(245.,362.),h*lean*.9); p.y-=low*hair*(15.+3.*sin(T*3.+b.x*.06)); p.x+=low*hair*side*9.;`, "");
const MAN: Shader = figureOf([440, 30, 225, 280], "uniform float rise, tilt;", `
  float k=smoothstep(298.,236.,b.y); p.y-=k*rise; float box_=smoothstep(655.,560.,b.x)*smoothstep(246.,206.,b.y)*smoothstep(70.,96.,b.y+max(0.,545.-b.x)); p=turn(p,vec2(640.,130.),box_*tilt);`, "");

/** What flies: where it lies, how large it is there; when it gets up, where in the ring it goes, when it is back. */
const THINGS = [[344.5, 470, 48.5, 2.75, 1.9, 7.42], [311, 482.5, 58, 3.1, 2.95, 7.5], [417.5, 487, 54.5, 2.5, .85, 7.36], [393, 507, 66, 3.4, 4, 7.58], [465, 702, 112, 3.2, 6.1, 7.66], [553, 384, 42, 2, 5.05, 7.3]];
/** How far the ring has gone round: slowly, then faster, and then not at all. */
const round = (t: number) => .55 * Math.max(0, t - 2.4) + 1.9 * ease(t, 4.6, 6.9);
const land = (t: number, at: number) => { const p = Math.max(0, Math.min(1, (t - OOPS - .06) / (at - OOPS - .06))); return p * p; };
const bounce = (t: number, at: number) => { const g = t - at; return g < 0 || g > .6 ? 0 : 15 * Math.exp(-g * 5) * Math.abs(Math.sin(g * 10.5)) * (1 - ease(g, .45, .6)); };
function things(k: Kit, t: number, front: boolean) {
  k.clear();
  THINGS.forEach(([x0, y0, size, at, seat, back], i) => {
    const u = ease(t, at, at + 1.25), d = land(t, back), on = u * (1 - d), a = seat + round(Math.min(t, OOPS)), wide = 1 + .12 * bump(t, 4.8, 6, 6.6, 7), x1 = 482 + Math.cos(a) * 126 * wide, y1 = 262 + Math.sin(a) * 138 * wide + 7 * Math.sin(t * 2 + i * 2), near = Math.sin(a) > .1 || on < .6; if (near !== front) return;
    const up = Math.sin(Math.min(1, u) * Math.PI) * 26 * (i === 4 ? 2 : 1) * (1 - d), small = i === 4 ? .74 : 1, wob = Math.sin(t * 2.2 + i * 1.7); fly(k, i, mix(x0, x1, on), mix(y0, y1, on) - up - bounce(t, back), size * mix(1, small * (1 + .10 * Math.sin(a)), on), on * (i === 4 ? .22 * wob : .45 * wob + .25), 1, i < 4 ? 1 - .22 * on * (.5 + .5 * Math.sin(t * 2.7 + i)) : 1);
  });
}
/** How high Ralts is. */
const high = (t: number) => 62 * ease(t, OFF, OFF + 1.3) * (1 - land(t, DOWN)) + 16 * bump(t, 5, 5.9, 6.5, 7) + (t < OOPS ? 6 * Math.sin(t * 2.1) * ease(t, OFF + .4, OFF + 1.4) : 6 * Math.sin(OOPS * 2.1) * (1 - land(t, DOWN))) + bounce(t, DOWN) * .8;
const shots = (wide: number) => (wide < 1
  ? [[.95, 346, 420, 384], [2.4, 348, 400, 384], [4, 372, 372, 384], [6.4, 384, 350, 384], [OOPS + .1, 380, 356, 384], [DOWN + .5, 360, 420, 384], [END - 2, 366, 446, 384]]
  : [[.95, 372, 330, 630], [2.4, 374, 322, 630], [4, 380, 272, 640], [6.4, 380, 222, 654], [OOPS + .1, 380, 232, 652], [DOWN + .4, 376, 320, 654], [END - 2, 366, 330, 654]]);
const quake = (t: number) => { const g = t - DOWN; return g > 0 && g < 1 ? .32 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .6, 1)) : 0; };

export const ralts2 = young({
  end: END, top: 30, shots, quake, voice: 280, bits: 6, more: { folk: 6, man: 7 }, programs: { land: LAND, him: HIM, girl: GIRL, man: MAN },
  land: (t, env) => { const g = [GLOW, 4.9].map((a) => t - a), i = g[1] > 0 ? 1 : 0; return { float_: env * (ease(t, 2, 3.4) * (1 - ease(t, OOPS, DOWN)) + .5 * (t > DOWN ? Math.exp(-(t - DOWN) * 2.2) * ease(t, DOWN, DOWN + .1) : 0)), dent: env * (t > DOWN ? 1.3 * Math.exp(-(t - DOWN) * 4.5) * Math.cos((t - DOWN) * 15) * ease(t, DOWN, DOWN + .07) : 0), ring: [Math.max(0, g[i]) * 330, env * ease(g[i], 0, .3) * (1 - ease(g[i], .9, 1.9))] }; },
  draw: (k, t, { env, over, put }) => {
    const who = { M: 1, res: k.res, cam: k.cam, squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1 }, free = ease(t, 2.6, 3.8) * (1 - ease(t, OOPS + .05, DOWN)), hop = bump(t, 1.05, 1.25, 1.32, 1.5) + .8 * bump(t, 1.5, 1.68, 1.74, 1.95);
    over(); k.net(k.programs.man, { ...who, H: 7, mid: [0, 0], pose: [0, 0, 1, 0], rise: env * (free * (13 + 3 * Math.sin(t * 2.3)) + 5 * bump(t, 5, 5.8, 6.4, 7) - 3 * bump(t, DOWN, DOWN + .1, DOWN + .15, DOWN + .5)), tilt: env * (.035 * free + .02 * free * Math.sin(t * 2.9) - .02 * bump(t, DOWN, DOWN + .1, DOWN + .15, DOWN + .5)) });
    things(k, t, false); put(); over(); const h = high(t) * env, off = ease(h, 4, 40);
    k.net(k.programs.him, { ...who, H: 3, mid: MID, pose: [MID[0] + off * 7 * Math.sin(t * 1.3), MID[1] - h, 1, off * .07 * Math.sin(t * 1.7)], lean: env * (-.10 * bump(t, 1.2, 1.5, 2, 2.6) + .08 * bump(t, 4.9, 5.4, 6.2, 6.9) - .07 * bump(t, OOPS - .1, OOPS + .05, DOWN, DOWN + .2) + .06 * bump(t, 8, 8.3, 8.6, 9.1)), puff: env * (-.05 * bump(t, OFF - .5, OFF - .15, OFF - .05, OFF + .3) + .04 * bump(t, OFF, OFF + .3, OFF + .5, OFF + 1) - .15 * bump(t, DOWN - .01, DOWN + .08, DOWN + .12, DOWN + .36) + .05 * bump(t, DOWN + .3, DOWN + .44, DOWN + .5, DOWN + .75)), legs: off, glow: env * (ease(t, GLOW - .4, GLOW) * (1 - ease(t, OOPS, OOPS + .25))) * (.75 + .25 * Math.sin(t * 5)) });
    over(); k.net(k.programs.girl, { ...who, H: 6, mid: [0, 0], pose: [0, 0, 1, 0], lean: env * (.05 * bump(t, 3.6, 4.4, 6.4, 7) + .03 * Math.sin(t * 2.4) * free - .05 * bump(t, OOPS + .3, DOWN + .1, DOWN + .2, DOWN + .6)), rise: env * (7 * hop + 9 * free + 3 * Math.sin(t * 2.6) * free - 5 * bump(t, DOWN, DOWN + .12, DOWN + .2, DOWN + .5) + 6 * (bump(t, 8, 8.15, 8.2, 8.38) + bump(t, 8.38, 8.52, 8.57, 8.75))), hair: env * (free + .3 * hop + .6 * bump(t, DOWN - .1, DOWN + .02, DOWN + .06, DOWN + .5)) });
    things(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const bell = (at: number, high: number, how: number) => { thud(at, high, high * .997, .7, how); thud(at, high * 2.01, high * 2, .4, how * .3); };
    say(280, 1.35, .5, 1); [523, 659, 784].forEach((f, i) => bell(GLOW + i * .12, f, .08)); wind(GLOW, 1.8, { kind: "lowpass", tone: [[0, 300], [.5, 800], [1, 400]], loud: [[.4, .22]] });
    THINGS.forEach(([, , , at, , back], i) => { bell(at, [587, 659, 523, 784, 440, 880][i], .07); wind(at, .9, { tone: [[0, 500], [1, 1100]], loud: [[.4, .07]], q: .9 }); thud(back, i === 4 ? 150 : 210, i === 4 ? 70 : 90, i === 4 ? .18 : .1, i === 4 ? .5 : .2); });
    say(280, OFF, .45, 1.08); wind(OFF, 3.5, { kind: "lowpass", tone: [[0, 350], [.6, 900], [1, 300]], loud: [[.25, .2], [.75, .3]] }); [523, 587, 659, 784, 880, 1047].forEach((f, i) => bell(4.9 + i * .26, f, .055)); say(280, OOPS - .05, .5, 1.2); wind(OOPS, .5, { tone: [[0, 1500], [1, 400]], loud: [[.7, .22]], q: .8 }); thud(DOWN, 130, 55, .3, .55); wind(DOWN, .5, { kind: "lowpass", tone: [[0, 900], [1, 200]], loud: [[.05, .35]] }); say(280, 8.2, .4, 1.02);
  },
});
