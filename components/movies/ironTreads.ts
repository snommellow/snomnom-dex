// Iron Treads ex, Scarlet & Violet 248. A machine alone on a grey moonlit slope. It switches itself off, and the stars have the night to themselves. Then it starts again: one red panel after the other, at last the dots of its eye.
// It has all this slope and nobody is looking. It rolls itself up until it is nothing but a wheel of red light, shoots up the slope, over the edge and right across the stars, and lands where it stood. And then its Triple Laser: three lines of light, and three stars answer.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { total, veilOf } from "./flow";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 12.8, STARS = [[434, 155], [559.5, 256], [624.5, 137.5]], FROM = [[462, 262], [541, 352], [502, 330]], FIRE = [9.1, 9.28, 9.46], ROLL = 4.95, DROP = 7.62, STAND = 8.35;
/** Where the slope's edge runs on the card. */
const rim = path([[20, 578], [84, 577], [175, 580], [215, 578], [255, 571], [300, 562], [340, 551], [380, 539], [420, 524], [460, 508], [500, 496], [530, 482], [560, 463], [590, 440], [620, 412], [645, 386], [662, 366], [690, 348]]);
/** Where the middle of the ball goes, and how fast it spins: on the slope, over its edge, across the sky, and down again. */
const ball = path([[0, 0, 0], [ROLL, 0, 0], [5.25, 0, 9], [5.72, -6, 5], [5.95, -96, 36], [6.1, -112, 42], [6.35, 30, -14], [6.5, 168, -88], [6.66, 236, -170], [6.84, 218, -218], [7.05, 120, -236], [7.28, -16, -206], [7.5, -108, -74], [DROP, -130, 46], [7.85, -66, 24], [8.1, -14, 4], [STAND, 0, 0], [END, 0, 0]]);
const pace = (t: number) => ease(t, ROLL + .05, 5.6) ** 1.5 * (1 - ease(t, 7.75, STAND)), raw = total(pace, END), turns = (t: number) => 2 * Math.PI * 11 * raw(t) / raw(END), rides = (t: number) => bump(t, 5.3, 5.8, 7.7, 8.2);
const place = (t: number, env: number) => { const [x, y] = ball(t); return [400 + env * x, 500 + env * y, 1, 0]; };
/** 0 nothing, 1 to 6 the panels, 6 to 8 the eye. */
const on = (t: number) => t < 2.6 ? 8 * (1 - ease(t, 1.15, 2.15)) : path([[2.6, 0], [3, 0], [3.1, 1], [3.3, 1], [3.4, 2], [3.6, 2], [3.7, 3], [3.9, 3], [4, 4], [4.15, 4], [4.25, 5], [4.4, 5], [4.5, 6], [4.62, 6], [4.95, 8], [END, 8]])(t)[0], night = (t: number) => ease(t, 1.3, 2.3) * (1 - ease(t, 4.55, 5.1)), flare = (t: number) => FIRE.map((a) => bump(t, a + .1, a + .3, 10.1, 10.7));
const LAND = landOf(CARD, 30, "uniform float night, glow, shine; uniform vec2 at;", `
  vec3 c=land(p); vec3 m=mask(p); float l=max(c.r,max(c.g,c.b)), star=smoothstep(.62,.95,min(c.r,c.g)); vec3 d=mix(c*vec3(.42,.46,.62),c*vec3(.30,.33,.46),m.g); d=mix(d,c*(1.02+.16*sin(T*2.6+9.*ns(p*.012))),star*(1.-m.g)); c=mix(c,d,night);
  float r=length((p-at)/vec2(1.5,1.)); c+=vec3(.55,.05,.09)*glow*exp(-r/95.)*(.35+.65*m.g)*.55; c+=(1.-m.g)*shine*c*vec3(.55,.5,.5)*(.4+smoothstep(.35,.9,l)); return c;`, "vec3(.16,.32,.38)");
const HIM = figureOf([76.54, 216.92, 519.62, 363.85], "uniform float on_, night, trail, wave, spin, arc; uniform vec2 back;", "p+=back*smoothstep(0.,1.,trail); if(arc>.001||trail>.01) u=vec2(.62,.55);", `
  const vec2 C=vec2(395.,402.); float rr=length(own-C); if(trail>.01){ float ring=smoothstep(181.,172.,rr)*smoothstep(96.,150.,rr); float mid=smoothstep(176.,166.,rr)*smoothstep(146.,160.,rr); c=vec4(mix(vec3(.80,.07,.15),vec3(1.,.44,.42),mid),ring*(.45+.55*mid)*(1.-trail)*(1.-trail)*.26); }
  else if(arc>.001){ /* so fast that one sees all of it at once: the painting itself, drawn along the way it turns */ vec3 sum=vec3(0.), hot_=vec3(0.); float n=0., jit=h1(own*.73); for(int i=0;i<22;i++){ float q=(float(i)+jit)/22.-.5, g=-(spin+q*arc); vec2 d=own-C; vec2 v=C+vec2(d.x*cos(g)-d.y*sin(g),d.x*sin(g)+d.y*cos(g)); vec2 tx=(v-vec2(76.54,216.92))/vec2(519.62,363.85); vec4 k=texture(H,clamp(tx,0.,1.))*step(0.,min(min(tx.x,tx.y),min(1.-tx.x,1.-tx.y))); sum+=k.rgb*k.a; n+=k.a; hot_+=k.rgb*k.a*smoothstep(.12,.34,k.r-max(k.g,k.b))/22.; }
    float full=smoothstep(.35,1.5,arc), disc=smoothstep(178.,172.,rr); vec3 m=mix(vec3(.13,.11,.17),sum/max(n,.01),smoothstep(.02,.22,n/22.)); m=mix(m,m*vec3(.86,.86,.96),full); float lamp_=smoothstep(.05,.34,hot_.r), turn_=.5+.5*cos(atan(own.y-C.y,own.x-C.x)-T*13.); vec3 band=mix(vec3(.50,.03,.08),vec3(1.,.14,.20),smoothstep(.05,.42,hot_.r)); band=mix(band,vec3(1.,.60,.56),.75*smoothstep(.30,.55,hot_.r)*turn_*turn_); m=mix(m,band,full*lamp_*.62); m+=vec3(.40,.02,.05)*full*smoothstep(118.,158.,rr)*(.45+.55*turn_); m=mix(m,vec3(.06,.05,.09),full*.8*smoothstep(171.,177.,rr)*.7); c=vec4(m,mix(smoothstep(.2,.6,n/22.),disc,full)*mix(1.,disc,full)); }
  float red=smoothstep(.10,.30,c.r-max(c.g,c.b)), seam1=302.+max(0.,own.x-480.)*.52, seam2=392.+max(0.,own.x-500.)*.45; float i=own.x<480.&&own.y<300.?clamp((own.x-250.)/200.,0.,1.):own.x<432.?0.:own.y<seam1?1.:own.y<seam2?(own.x<517.?2.:3.):(own.x<517.?4.:5.); vec2 e=own-vec2(428.,358.); float eye=step(abs(e.x),36.)*step(abs(e.y),28.); if(eye>.5) i=6.+clamp((386.-own.y)/48.,0.,1.)*1.4;
  float dots=smoothstep(.55,.8,min(c.g,c.b))*step(487.,own.x)*step(235.,own.y), lamp=max(red,dots), lit=smoothstep(i,i+.55,on_);
  if(trail<.01&&arc<=.001){ vec3 cold=c.rgb*mix(vec3(1.),vec3(.27,.31,.46),night); float run=wave*(.5+.5*sin(own.y*.07+own.x*.03-T*16.)); vec3 hot=min(vec3(1.),c.rgb*(1.06+.5*run)+vec3(.10,.02,.03)*(.4+run)); c.rgb=mix(cold,mix(c.rgb*vec3(.20,.12,.16),hot,lit),lamp); }
  c.a*=1.-smoothstep(.72,.97,min(texture(M,(w-30.)/vec2(674.,842.)).g,texture(M,(w+vec2(-3.,-3.5)-30.)/vec2(674.,842.)).g));`);
const BEAMS = veilOf("uniform vec4 B[3]; uniform vec3 how; uniform float left_;", `
  for(int i=0;i<3;i++){ float h=i==0?how.x:i==1?how.y:how.z; if(h<=0.) continue; vec2 a=B[i].xy, b=B[i].zw, n=b-a; float l=length(n), u=dot(p-a,n)/l; float gone=min(h*1.6,1.)*l; float v=abs(dot(p-a,vec2(-n.y,n.x))/l), in_=smoothstep(-2.,3.,u)*smoothstep(gone+2.,gone-5.,u); float wid=mix(4.6,1.8,u/l); float core=smoothstep(wid*.55,wid*.15,v), edge=smoothstep(wid,wid*.55,v); float soft_=exp(-v/9.)*.45; vec3 col=mix(vec3(.93,.10,.18),vec3(1.,.93,.90),core); float k=max(edge,soft_)*in_*left_; c.rgb=mix(c.rgb,col,k/(c.a+k+1e-4)); c.a=max(c.a,k); }`);
function stars(k: Kit, t: number) {
  k.clear(); flare(t).forEach((f, i) => { if (f > .005) { const [x, y] = STARS[i]; fly(k, 0, x, y, 30 + 46 * f + 3 * Math.sin(t * 7 + i), .05 * Math.sin(t * 2 + i), f, 1); } });
  for (let i = 0; i < 60; i++) { const s = i % 3, h = t - FIRE[s] - .22 - .25 * rnd(i), long = .7 + .6 * rnd(i + 4); if (h <= 0 || h > long) continue; const a = i * 2.399, v = 60 + 130 * rnd(i + 8), d = v * (1 - Math.exp(-h * 2.6)) / 1.6; fly(k, 1 + i % 3, STARS[s][0] + Math.cos(a) * d, STARS[s][1] + Math.sin(a) * d, 7 + 9 * rnd(i + 12), a, (1 - h / long) * .95, 1); }
}
/** What the wheel throws off: where it stands and spins, where it leaves the edge, where it comes down. */
function sparks(k: Kit, t: number) {
  k.clear(); for (let i = 0; i < 190; i++) { const born = i < 150 ? 5.3 + 2.9 * (i / 150) : DROP + .05 * rnd(i), h = t - born, long = .4 + .5 * rnd(i + 3); if (h <= 0 || h > long || (born > 6.62 && born < 7.5)) continue; const [x, y] = ball(born), a = i < 150 ? Math.PI * (1.0 + .32 * rnd(i + 5)) : -Math.PI * rnd(i + 5), v = 260 + 420 * rnd(i + 7), s = (1 - Math.exp(-h * 2.4)) / 2.4; fly(k, 1 + i % 3, 395 + x + 120 * (rnd(i + 9) - .7) + Math.cos(a) * v * s, 402 + y + 150 + Math.sin(a) * v * s + 260 * h * h, 9 + 13 * rnd(i + 11), a + 3 * h, ease(h, 0, .04) * (1 - ease(h, long * .4, long)), 1); }
}
const shots = (w: number) => (w < 1 ? [[.95, 366, 430, 384], [2.6, 400, 390, 384], [4.6, 420, 390, 384], [5.5, 390, 420, 384], [6.05, 330, 440, 384], [6.6, 510, 400, 384], [7.1, 480, 380, 384], [DROP, 300, 420, 384], [STAND, 400, 400, 384], [9.5, 440, 330, 384], [END - 2, 366, 446, 384]] : [[.95, 366, 400, 654], [2.6, 366, 360, 654], [4.7, 366, 380, 654], [6.05, 366, 420, 654], [6.55, 366, 330, 654], [7.05, 366, 236, 654], [DROP, 366, 400, 654], [8.5, 366, 350, 654], [9.6, 366, 290, 654], [END - 2, 366, 390, 654]]);

export const ironTreads = young({
  end: END, shots, quake: (t) => t > DROP && t < DROP + .6 ? .3 * Math.exp(-(t - DROP) * 7) * ease(t, DROP, DROP + .05) * (1 - ease(t, DROP + .35, DROP + .6)) : 0, voice: 990, bits: 4, programs: { land: LAND, him: HIM, beams: BEAMS },
  land: (t, env) => { const [x, y] = place(t, env); return { night: env * night(t), glow: env * (on(t) / 8) * (.35 + .9 * night(t) + .6 * rides(t) + .8 * bump(t, 8.7, 9.1, 9.9, 10.5)), at: [x + 120, y - 20], shine: env * .9 * flare(t).reduce((a, b) => a + b, 0) / 3 }; },
  draw: (k, t, { env, over, put }) => {
    const wake = env * .6 * bump(t, 4.72, 4.86, 4.9, 5.05), recoil = env * FIRE.reduce((s, a) => s + bump(t, a - .05, a + .08, a + .12, a + .4), 0), sink = env * 7 * bump(t, 1.5, 2.2, 4.55, 4.9), fast = env * pace(t), thump = env * bump(t, DROP - .02, DROP + .07, DROP + .1, DROP + .4);
    const all = (at: number[]) => ({ H: 3, M: 1, res: k.res, cam: k.cam, mid: [400, 500], pose: at, squash: [1 + .05 * thump, 1 - .07 * thump], face: 1, T: t, env, open: 0, on_: mix(8, on(t), env), night: env * night(t), wave: env * bump(t, 8.6, 8.9, 9.8, 10.3), spin: env * turns(t), arc: 1.9 * fast, back: [0, 0] });
    sparks(k, t); put(); over(); const q = rides(t) * env; if (q > .02) { let last = [1e4, 1e4]; for (let i = 24; i > 0; i--) { const s = Math.max(5.1, t - i * .0142), at = place(s, env); if (Math.hypot(at[0] - last[0], at[1] - last[1]) < 2.5) continue; last = at; k.net(k.programs.him, { ...all(at), trail: .03 + i / 25.5, alpha: Math.min(1, q * 1.4) }); } }
    const at = place(t, env); k.net(k.programs.him, { ...all([at[0] - 2 * recoil, at[1] + sink - 5 * wake + 3 * recoil, 1, -.012 * recoil]), trail: 0, alpha: 1 });
    const how = FIRE.map((a) => Math.min(1, Math.max(0, (t - a) / .28))), left = 1 - ease(t, 10.05, 10.4);
    if (t > FIRE[0] && left > .005) { over(); k.quad(k.programs.beams, { L: 0, M: 1, res: k.res, cam: k.cam, T: t, env, left_: left * env, "B[0]": FROM.flatMap((f, i) => [f[0], f[1], ...STARS[i]]), how }); }
    stars(k, t); put();
  },
  score: ({ wind, thud, say }) => {
    wind(1.1, 1.3, { kind: "lowpass", tone: [[0, 420], [1, 70]], loud: [[.1, .30], [.8, .14]] }); [3.05, 3.35, 3.65, 3.95, 4.2, 4.45].forEach((a, i) => { thud(a, 330 + 62 * i, 330 + 62 * i, .16, .13); thud(a, 120, 70, .08, .2); }); wind(4.5, .7, { kind: "lowpass", tone: [[0, 90], [1, 460]], loud: [[.5, .25], [.9, .18]] }); say(990, 4.72, .45, 1);
    wind(4.95, 1.25, { kind: "lowpass", tone: [[0, 90], [1, 820]], loud: [[.4, .24], [.95, .46]] }); for (let i = 0; i < 9; i++) thud(5.2 + .46 * Math.sqrt(i) * .62, 88 + 9 * i, 60, .1, .2); wind(6.1, 1.5, { kind: "bandpass", q: .6, tone: [[0, 520], [.4, 1250], [1, 460]], loud: [[.3, .62], [.6, .34], [.9, .4]], pan: [.3, -.6] });
    thud(DROP, 92, 28, .9, .85); wind(DROP, .9, { kind: "lowpass", tone: [[0, 700], [1, 90]], loud: [[.06, .5], [.6, .2]] }); wind(8.6, 2, { kind: "lowpass", tone: [[0, 120], [.4, 540], [1, 240]], loud: [[.3, .3], [.8, .26]] }); FIRE.forEach((a, i) => { const f = [392, 494, 587][i]; thud(a, f / 2, f / 2, 1.1, .2); thud(a + .2, f * 2, f * 2, 1.3, .1); thud(a + .2, f * 3, f * 3, .9, .05); }); say(990, 9.02, .75, 1.02);
  },
});
