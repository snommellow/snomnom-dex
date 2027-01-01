// Great Tusk ex, Scarlet & Violet 246. Hardly anybody has ever seen it for certain. The whirl in the red sky turns, and comes down as a storm of sand, and in the storm it is night. One eye glows in it, here. Lightning, and something very big stands there, and then it does not. It thunders by. And then the tusks break through.
// The storm is made of the sky's and the dune's own pencil strokes, and goes back up to where it came from.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { PATCH, RUN, total, veilOf } from "./flow";
import { figureOf, landOf } from "./hand";
import { CARD, clear, fly, young } from "./young";

const END = 12.2, EYE = [287, 452], RUSH = 7.05, STOP = 7.75, CRY = 8.35;
const power = (t: number) => .35 + 1.3 * bump(t, 1.2, 2.3, 3.6, 4.6) + 1.9 * bump(t, CRY - .1, CRY + .4, 9.3, 10.1), turned = total((t) => .26 * power(t), END);
const LAND = landOf(CARD, 30, `uniform float power, phase, gust; ${RUN}`, `
  vec2 r=p-vec2(283.,174.); float d=length(r)+1.; float sky=smoothstep(430.,350.,p.y+.10*(p.x-367.)); vec2 v=vec2(-r.y,r.x)/d*(7.+15.*power)*smoothstep(20.,70.,d)*smoothstep(420.,150.,d)*sky-r/d*3.*power*sky; v+=vec2(-20.,2.)*gust*smoothstep(455.,560.,p.y); return run(p,v*env,phase);`, "vec3(.86,.45,.32)");
const HIM = figureOf([148.85, 367.31, 336.15, 188.85], "uniform float head, tail, only, blow, step_;", `
  float n=smoothstep(372.,262.,b.x); p=turn(p,vec2(352.,486.),head*n); float fore=smoothstep(352.,300.,b.x); p.y-=step_*11.*(fore-.45); float q=smoothstep(392.,486.,b.x); p.y-=q*q*tail*26.; float ear=smoothstep(395.,440.,b.x)*smoothstep(432.,412.,b.y); p.y-=ear*blow*7.*sin(T*7.);`, `
  if(only>1.5){ float n=fb(own*.02+vec2(-T*1.5,0.)); c.rgb=mix(vec3(.075,.035,.13),c.rgb*vec3(.34,.24,.40),.5); c.a*=smoothstep(.18,.42,n+.3*smoothstep(560.,470.,own.y))*smoothstep(548.,484.,own.y+70.*(n-.5)); } else if(only>.5){ vec2 e=(own-vec2(${EYE[0]}.,${EYE[1]}.))/vec2(1.55,1.); float d=length(e); float red=smoothstep(.12,.3,c.r-c.b); c.rgb=mix(vec3(1.,.42,.14),min(vec3(1.),c.rgb*1.5+vec3(.15,.10,0.)),smoothstep(16.,9.,d)*red); c.a*=max(smoothstep(15.,10.,d)*red,.62*exp(-d*d/210.)); }`);
/** The card's own dust before its feet: it goes where it goes. What hides the far dune stays. */
const DUST = figureOf([141.54, 471.15, 462.69, 158.08], "uniform float far, high;", "p.x+=far*smoothstep(452.,402.,b.x); p.y-=high*9.*smoothstep(640.,540.,b.y)*(.5+.5*sin(b.x*.05+T*3.));", "");
const STORM = veilOf("uniform float reach, much, phase, night, flash; uniform vec4 gap;", `
  vec2 C=vec2(283.,174.), r=p-C; float d=length(r), bow=.10*sin(p.x*.006+T*.5); vec2 q=vec2(p.x+p.y*.16,p.y+p.x*bow); float a1=phase*560., a2=phase*880.;
  /* the dune's long pencil lines, the low sky, and the red under the whirl: each of them runs the way it was drawn */
  vec3 s1=patch_(vec2(q.x*.62+a1,q.y*.62),vec4(262.,522.,468.,588.)), s2=patch_(vec2(q.x*.7+a2,q.y*.7+20.*sin(q.x*.006)),vec4(70.,286.,420.,404.)), s3=patch_(vec2(q.x*.6+a2*1.3,q.y*.6),vec4(90.,206.,330.,290.)), s4=patch_(vec2(q.x*.7+a1*1.2,q.y*.55),vec4(40.,590.,240.,690.));
  float n1=fb(vec2(q.x*.0055+phase*3.1,q.y*.021)), n2=fb(vec2(q.x*.010+phase*5.3,q.y*.045+9.)), n3=ns(vec2(q.x*.02+phase*13.,q.y*.16));
  c.rgb=mix(s1,s2,.25+.5*smoothstep(.42,.62,n1)); c.rgb=mix(c.rgb,s4,smoothstep(.50,.72,fb(vec2(q.x*.004+phase*2.2+5.,q.y*.016)))*.6); c.rgb=mix(c.rgb,s3,smoothstep(.56,.74,n2)*.75); c.rgb+=(n3-.5)*.07;
  float lum=dot(c.rgb,vec3(.3,.5,.2)); vec3 dusk=mix(vec3(.10,.05,.17),vec3(.62,.16,.22),smoothstep(.42,.86,lum+.3*(n2-.5))); dusk=mix(dusk,vec3(.24,.20,.52),.6*smoothstep(.54,.72,n1)); c.rgb=mix(c.rgb,mix(dusk,c.rgb*vec3(.44,.28,.38),.45),night*(1.-.72*flash)); c.rgb+=vec3(.36,.26,.26)*flash*night*smoothstep(520.,40.,length(p-vec2(470.,150.)))*(.5+n2);
  float w=reach-d*.92+150.*(n1-.5)+46.*(n2-.5); c.a=much*smoothstep(-30.,110.,w)*mix(1.,smoothstep(.30,.56,n1*.7+n2*.4),.34-.26*smoothstep(260.,560.,w));
  float open_=gap.w*smoothstep(1.25,.45,length((p-gap.xy)/vec2(gap.z*1.35,gap.z))+.5*(n2-.5)); c.a*=1.-open_;`, PATCH);
const where = path([[0, 0], [2.9, 0], [2.95, 150], [3.75, 140], [3.8, -60], [4.6, -70], [4.65, 640], [4.95, 640], [5.75, -560], [5.8, -560], [5.85, 60], [6.55, 52], [6.62, 430], [RUSH, 420], [STOP - .1, -34], [STOP + .25, -22], [CRY + .5, -18], [9.6, 0], [END, 0]]);
/** Night in the storm, and the three times it lightens. */
const FLASH = [3.95, 5.95], flash = (t: number) => FLASH.reduce((s, a) => s + bump(t, a, a + .06, a + .12, a + .55) * (1 - .5 * bump(t, a + .14, a + .18, a + .2, a + .26)), 0) + bump(t, CRY - .02, CRY + .1, CRY + .2, CRY + .9), night = (t: number) => ease(t, 1.9, 2.9) * (1 - ease(t, RUSH + .15, STOP + .05)), passes = (t: number) => bump(t, 4.95, 5.05, 5.6, 5.72);
const head = path([[0, 0], [1.3, 0], [2, -.05], [3.4, -.05], [3.7, 0], [6.7, .10], [RUSH + .2, .13], [STOP, .05], [CRY - .22, .11], [CRY + .1, -.15], [9.05, -.14], [9.7, 0], [END, 0]]);
const seen = (t: number) => bump(t, 3, 3.2, 3.5, 3.7) * (1 - .9 * bump(t, 3.32, 3.37, 3.39, 3.46)) + .9 * bump(t, FLASH[0], FLASH[0] + .1, FLASH[0] + .3, FLASH[0] + .6) + passes(t) + bump(t, FLASH[1], FLASH[1] + .1, FLASH[1] + .35, FLASH[1] + .6) + bump(t, RUSH + .05, RUSH + .2, STOP + .2, STOP + .6) + .8 * bump(t, CRY - .2, CRY + .1, CRY + .5, 9.5), shape = (t: number) => FLASH.reduce((s, a) => s + .95 * bump(t, a, a + .05, a + .2, a + .6), 0) + .8 * passes(t);
const reach = (t: number) => t < 6 ? 980 * ease(t, 1.75, 3.7) - 60 : 980 * (1 - ease(t, CRY + .08, 9.55)) - 60, much = (t: number) => t < CRY ? ease(t, 1.75, 2.3) * (1 - .22 * bump(t, STOP - .25, STOP, 8.3, 8.5)) : 1;
function strokes(k: Kit, t: number) {
  k.clear(); for (let i = 0; i < 74; i++) { // what its tusks throw up
    const born = RUSH + .12 + .66 * (i / 74), h = t - born, long = .55 + .6 * rnd(i + 9); if (h <= 0 || h > long) continue; const x0 = where(born)[0] + 196 + 50 * rnd(i), y0 = 560 + 18 * rnd(i + 3), a = Math.PI * (.62 + .62 * rnd(i + 5)), v = 240 + 330 * rnd(i + 7), s = (1 - Math.exp(-h * 2.4)) / 2.4, x = x0 + Math.cos(a) * v * s * 1.5, y = y0 - Math.abs(Math.sin(a)) * v * s + 210 * h * h;
    fly(k, [0, 1, 2, 5][i % 4], x, y, 26 + 30 * rnd(i + 11), .25 * Math.sin(i) + (x < x0 ? .25 : -.2) * h, .95 * ease(h, 0, .07) * (1 - ease(h, long * .5, long)), i % 2 ? 1 : -1);
  }
  for (let i = 0; i < 60; i++) { const born = 4.98 + .7 * (i / 60), h = t - born, long = .5 + .4 * rnd(i + 9); if (h <= 0 || h > long) continue; const x0 = where(born)[0] + 330 + 90 * (rnd(i) - .5), x = x0 - 60 * h + 50 * h * Math.sin(i), y = 566 - 150 * rnd(i + 7) * (1 - Math.exp(-h * 3)) + 90 * h * h; fly(k, [1, 2, 1, 5][i % 4], x, y, 28 + 34 * rnd(i + 11), .25 * Math.sin(i), .8 * ease(h, 0, .07) * (1 - ease(h, long * .4, long)), i % 2 ? 1 : -1, [.50, .32, .44]); }
  for (let i = 0; i < 46; i++) { const g = ease(t, 1.5, 2.6) * (1 - ease(t, 3.9, 4.4)) + bump(t, CRY, CRY + .3, 9.2, 9.8), u = (rnd(i) + t * (.42 + .3 * rnd(i + 20))) % 1; if (g < .01) continue; const out = t > 6, a = i * 2.4 + t * 1.5 + u * 2.2, d = (out ? 1 - u : u) * 430 + 20, x = 283 + Math.cos(a) * d * 1.1, y = 174 + Math.sin(a) * d * .85 + 40 * u; fly(k, i % 4 ? 5 : 4, x, y, 20 + 18 * rnd(i + 4), [.5, -1.1, .35][i % 3] + .25 * Math.sin(a), g * .5 * Math.sin(u * Math.PI) * (out ? clear(x, y, [300, 460, 130]) : 1), 1, out ? [1, 1, 1] : [mix(1, .55, night(t)), mix(1, .32, night(t)), mix(1, .46, night(t))]); }
}
const shots = (w: number) => (w < 1 ? [[.95, 366, 446, 384], [2.1, 330, 360, 384], [3.1, 420, 440, 384], [3.7, 400, 440, 384], [4, 290, 440, 384], [4.6, 290, 440, 384], [5, 400, 440, 384], [5.6, 300, 440, 384], [6, 400, 440, 384], [6.5, 390, 440, 384], [RUSH, 330, 440, 384], [STOP, 300, 450, 384], [CRY + .4, 300, 400, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 420, 654], [2, 366, 300, 654], [3, 366, 430, 654], [7, 366, 440, 654], [STOP, 366, 430, 654], [CRY + .5, 366, 340, 654], [END - 2, 366, 400, 654]]);

export const greatTusk = young({
  end: END, shots, quake: () => 0, voice: 984, bits: 6, more: { dust: 6 }, programs: { land: LAND, him: HIM, dust: DUST, storm: STORM },
  land: (t, env) => ({ power: env * power(t), phase: turned(t), gust: env * (ease(t, 1.4, 2.6) * (1 - ease(t, CRY + .8, 9.8))) }),
  draw: (k, t, { env, over, put }) => {
    const x = env * where(t)[0], run = bump(t, RUSH - .05, RUSH + .1, STOP - .2, STOP) + passes(t), step = env * run * Math.sin(t * 27), brake = env * bump(t, STOP - .12, STOP + .05, STOP + .1, STOP + .45), seenNow = env * Math.max(0, seen(t)), breath = env * .008 * Math.sin(t * 2.2);
    const pose = { M: 1, res: k.res, cam: k.cam, mid: [330, 540], pose: [330 + x, 540 + 3 * step, 1, env * (-.035 * run + .03 * brake) + .012 * step], squash: [1 + .05 * env * run - .045 * brake - breath, 1 - .03 * env * run + .04 * brake + breath], face: 1, T: t, env, open: 0, head: env * head(t)[0] + .02 * step, tail: env * (.5 * Math.sin(t * 2.1) * (1 - run) + .8 * run), step_: env * run * Math.sin(t * 27 + 1.2) + env * .9 * bump(t, CRY - .1, CRY + .12, 9, 9.5) - env * .5 * bump(t, CRY - .5, CRY - .2, CRY - .15, CRY), blow: env * (run + .25 + .8 * bump(t, CRY, CRY + .2, 9.1, 9.6)) };
    over(); k.net(k.programs.him, { H: 3, ...pose, alpha: 1, only: 0 }); k.net(k.programs.dust, { H: 6, M: 1, res: k.res, cam: k.cam, mid: [0, 0], pose: [0, 0, 1, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, far: x, high: env * (.3 + run + brake) });
    const r = reach(t); over(); if (r > -50 && env > 0) k.quad(k.programs.storm, { L: 0, M: 1, res: k.res, cam: k.cam, T: t, env, phase: turned(t) * 1.5, reach: r, much: much(t) * env, night: env * night(t), flash: Math.min(1, flash(t)), gap: [300 + x, 455, 265, env * (t < RUSH ? 0 : .96 * ease(t, RUSH + .1, STOP))] });
    const dim = env * shape(t); if (dim > .005) { over(); k.net(k.programs.him, { H: 3, ...pose, alpha: Math.min(.95, dim), only: 2 }); }
    strokes(k, t); put(); if (seenNow > .005) { over(); k.net(k.programs.him, { H: 3, ...pose, alpha: seenNow, only: 1 }); }
  },
  score: ({ wind, thud, say }) => {
    wind(1.1, 6.2, { kind: "bandpass", q: .6, tone: [[0, 240], [.3, 620], [.45, 420], [.8, 520], [1, 760]], loud: [[.12, .14], [.4, .42], [.55, .22], [.8, .24], [.95, .4]] }); wind(1.6, 4, { kind: "highpass", tone: [[0, 3200], [1, 4200]], loud: [[.3, .07], [.7, .05]] });
    thud(3, 74, 60, .5, .22); FLASH.forEach((a) => { thud(a + .22, 58, 26, 1.5, .5); wind(a + .2, 1.5, { kind: "lowpass", tone: [[0, 340], [1, 80]], loud: [[.1, .42], [.5, .2]] }); }); for (let i = 0; i < 7; i++) thud(4.95 + i * .11, 86, 42, .17, .22 + .07 * Math.sin(i * .5)); wind(4.8, 1.1, { kind: "lowpass", tone: [[0, 220], [.5, 900], [1, 260]], loud: [[.5, .45], [.9, .15]], pan: [.9, -.9] }); for (let i = 0; i < 6; i++) thud(RUSH + .02 + i * .12, 92, 46, .16, .34 + .05 * i); wind(RUSH, 1.3, { kind: "lowpass", tone: [[0, 300], [.5, 1400], [1, 400]], loud: [[.4, .5], [.7, .4]] }); thud(STOP, 110, 38, .5, .6);
    say(984, CRY - .02, .95, .94); wind(CRY, 2.1, { kind: "bandpass", q: .5, tone: [[0, 420], [1, 1500]], loud: [[.2, .42], [.7, .2]] });
  },
});
