// Quaquaval ex, Paldea Evolved 260. Quaxly (206), Quaxwell (207) and this one have all stood at the same mirror. A flick of the wing, water runs down the glass, and who looks out of it is another one: the little one that waves, the one that does its hair, and the dancer, with a ribbon of water round it.
// The drops are the two that are painted on Quaxly's card; the water has the three blues and the white of the dancer's own crest.
import { bump, clamp, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, roomier, quicker } from "./hand";
import { drawer, figuresOf, piecesOf, PLACES, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 14, SHEET = [2564, 1182];
/* ---------- When ---------- */
const RUNS = [{ at: 1.5, to: 2, seed: 3 }, { at: 3.62, to: 1, seed: 11 }, { at: 5.62, to: 0, seed: 23 }], LONG = .92, DANCE = 6.55, BEAT = .56, POSE = 10.6;
/* ---------- Who: 0 Quaquaval, 1 Quaxwell, 2 Quaxly ---------- */
const WHO: Figure[] = [{ sheet: [0, 0, 1018, 1182], part: [117, 112, 509, 591], foot: [380, 660] }, { sheet: [1024, 0, 818, 850], part: [155, 278, 409, 425], foot: [360, 690] }, { sheet: [1848, 0, 716, 532], part: [225, 406, 358, 266], foot: [430, 660] }];

const shots = (wide: number) => (wide < 1
  ? [[.95, 380, 420, 330], [1.5, 366, 410, 338], [2.4, 408, 500, 262], [3.5, 412, 506, 246], [4.4, 362, 470, 306], [5.5, 366, 466, 290], [6.5, 372, 420, 330], [7.4, 368, 416, 338], [8.6, 384, 414, 332], [9.7, 368, 410, 338], [POSE, 380, 400, 324], [11.6, 372, 420, 342], [12.05, 372, 420, 342]]
  : [[.95, 380, 300, 500], [1.5, 366, 320, 560], [2.4, 410, 510, 470], [3.5, 412, 516, 440], [4.4, 362, 430, 520], [5.5, 366, 420, 490], [6.5, 372, 350, 610], [7.4, 356, 356, 630], [8.6, 388, 350, 600], [9.7, 364, 346, 640], [POSE, 380, 316, 570], [11.6, 372, 340, 645], [12.05, 372, 340, 645]]);
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => .16 * RUNS.reduce((sum, { at }) => sum + hit(t, at, 5), 0) + .25 * hit(t, POSE, 5);

/** The dance: which side he is on (-1 to 1), one step to every beat; on every beat he is down, and between them up. */
const on = (t: number) => bump(t, DANCE - .1, DANCE + .35, POSE - .75, POSE - .3);
const step = (t: number) => { const s = Math.sin(((t - DANCE) / BEAT) * Math.PI); return Math.sign(s) * Math.abs(s) ** .62 * on(t); };
const lifts = (t: number) => Math.abs(Math.cos(((t - DANCE) / BEAT) * Math.PI)) ** 1.5 * on(t);
/* ---------- How it is drawn ---------- */
/* Water that runs down the glass: `gone(p)` is how far over `p` its edge has come already, and `lens(p)` how it bends what is behind it. */
const RUN = `uniform vec4 run;
float r1(float i){ return h1(vec2(i*.37+run.y,run.y*1.7+3.)); }
float soft(float a, float b, float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
/* A sheet, and in front of it what runs ahead: every drip has its own place, its own width and its own hurry. */
float base(vec2 p){ return run.x-330.-p.y+(ns(vec2(p.x*.009,run.y))-.5)*120.; }
float gone(vec2 p){ float d=-base(p); for(int n=0;n<2;n++){ float w=n==0?74.:43., i=floor(p.x/w); for(int j=-1;j<2;j++){ float c=i+float(j)+float(n)*50., x=(i+float(j)+.25+.5*r1(c))*w, r=(n==0?13.:7.)+(n==0?13.:7.)*r1(c+20.), len=run.x-330.+(n==0?330.:230.)*r1(c+40.)*r1(c+60.)+20.; vec2 q=vec2(p.x-x,max(p.y-len,0.)); d=soft(d,length(q)-r,22.); } } return -d; }
vec2 lens(vec2 p){ float g=gone(p), w=run.z*smoothstep(-2.,10.,g)*exp(-max(base(p),0.)/150.); return w*vec2(ns(vec2(p.x*.05,p.y*.02-T*5.))-.5,(ns(vec2(p.x*.045+7.,p.y*.016-T*4.))-.5)*1.6)*7.; }`;
const LAND = landOf(CARD, 30, `${PLACES}
${RUN}
uniform vec2 turn_;`, `
  float g=gone(p); vec3 c=place(run.z>0.&&g<0.?turn_.x:turn_.y,p+lens(p));
  /* Sun from the window, moving a little. */
  float sun=ns(vec2(p.x*.009-p.y*.006+T*.12,p.y*.004)); c*=1.+env*(smoothstep(.45,.85,sun)*.14-.03); return c;`, "vec3(.12,.12,.1)");
const BODY = figuresOf(SHEET, `
  float beat=sin(T*2.2)*live, hold=smoothstep(645.,500.,g.y)*(who<.5?mix(1.,smoothstep(590.,515.,g.x),step(332.,g.y)):1.);
  if(who<.5){
    float side=smoothstep(590.,540.,g.x), w=sin(T*1.7)*live;
    /* Tail and hair and crest come after; the head keeps looking down on us. */
    float tail=smoothstep(480.,530.,g.x)*smoothstep(330.,380.,g.y)*smoothstep(560.,500.,g.y)*side; p=turn(p,vec2(500.,530.),tail*(.045*sin(T*2.4)*live-.13*move.z));
    float arm=smoothstep(262.,205.,g.x)*smoothstep(360.,430.,g.y); p=turn(p,vec2(245.,385.),arm*(.022*sin(T*2.1+.6)*live+.1*move.z));
    float hand=spot(g,vec2(315.,375.),vec2(75.,55.)); p.y+=hand*(beat*2.-move.z*9.);
    float crest=spot(g,vec2(405.,160.),vec2(105.,75.)); p=turn(p,vec2(352.,228.),crest*(.05*sin(T*2.5+1.)*live-.2*move.z));
    float hair=smoothstep(455.,520.,g.x)*smoothstep(330.,280.,g.y); p=turn(p,vec2(450.,265.),hair*(.07*sin(T*2.5+2.)*live+.24*move.z));
    float head=smoothstep(352.,290.,g.y); p=turn(p,vec2(385.,345.),head*(.022*sin(T*1.7+1.)*live+move.y));
    p=turn(p,vec2(380.,650.),hold*(.012*w+move.x)); p.y-=hold*(600.-g.y)*.006*beat;
  } else if(who<1.5){
    /* Both hands through its hair. */
    float r=smoothstep(430.,470.,g.x)*smoothstep(520.,440.,g.y), l=smoothstep(290.,262.,g.x)*smoothstep(560.,470.,g.y); p+=r*vec2(5.*move.y,-16.*move.y); p+=l*vec2(-3.*move.y,13.*move.y);
    p=turn(p,vec2(360.,640.),hold*(.018*sin(T*1.9)*live+move.x)); p.y-=hold*(640.-g.y)*.012*beat;
  } else {
    float arm=smoothstep(12.,-16.,g.x-mix(328.,372.,(g.y-500.)/110.)); p=turn(p,vec2(338.,632.),arm*(.2*move.y+.03*sin(T*2.)*live));
    float tuft=spot(g,vec2(368.,425.),vec2(44.,46.)); p=turn(p,vec2(388.,462.),tuft*(.1*sin(T*3.2)*live+.12*move.y));
    float up=smoothstep(655.,540.,g.y); p=turn(p,vec2(430.,650.),up*(.03*sin(T*2.4)*live+move.x)); p.y-=up*(650.-g.y)*(.02*beat+move.z); }`, `
  if(run.z>0.){ if((side>0.&&gone(w)<0.)||(side<0.&&gone(w)>=0.)) discard; vec4 e=texture(H,u+lens(w)*.8/vec2(${(SHEET[0] / 2).toFixed(1)},${(SHEET[1] / 2).toFixed(1)})); b=e.rgb; a=min(a,e.a*alpha+.0); }
  float sun=ns(vec2(w.x*.009-w.y*.006+T*.12,w.y*.004)); b*=1.+live*(smoothstep(.45,.85,sun)*.12-.03);`, `uniform float side; ${RUN}`);
/* The water itself, in the flat colours and the hard edges of the card. */
const WATER: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; out vec2 p; void main(){ p=cam.xy+a*vec2(.5,-.5)*cam.z*vec2(1.,res.y/res.x); gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform float T, alpha;
${NOISE}
${RUN}
void main(){ if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; float g=gone(p), up=base(p); if(g<-1.5||up>330.) discard;
  float x=p.x+(ns(vec2(p.y*.014-T*1.6,3.))-.5)*14., thick=exp(-max(up,0.)/95.), s1=ns(vec2(x*.034,(p.y-run.x)*.004+run.y)), s2=ns(vec2(x*.055+4.,(p.y-run.x)*.006+run.y));
  vec4 c=vec4(.60,.88,.97,.42*thick);
  float deep=smoothstep(.60,.62,s1)*smoothstep(230.,90.,up), lit=smoothstep(.70,.72,s2)*smoothstep(9.,13.,g)*smoothstep(210.,110.,up);
  c=mix(c,vec4(.20,.69,.85,.62),deep); c=mix(c,vec4(.95,.99,1.,.92),lit);
  /* Its edge: a dark line, a band of blue, and the light in every drop. */
  float e=max(1.,fwidth(g)), near=smoothstep(40.,-20.,up); c=mix(c,vec4(.64,.9,.98,.6),near*smoothstep(4.,5.,g)); c=mix(c,vec4(.18,.68,.86,.8),near*smoothstep(6.+e,6.,g)); float shine=gone(p+vec2(-3.4,4.)); c=mix(c,vec4(.97,1.,1.,.96),near*smoothstep(9.,10.,g)*smoothstep(9.,8.,shine)); c=mix(c,vec4(.14,.26,.55,.92),smoothstep(1.5+e,1.5,g)); c.a*=smoothstep(-e,e*.3,g);
  o=vec4(c.rgb,c.a*alpha); }`];
/* A ribbon of water round the dancer. */
const POINTS = 30, RIBBON: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; out vec2 w; out vec3 at;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec4 p1=V[i], p2=V[i+1], p0=i>0?V[i-1]:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2]:p2*2.-p1;
  vec4 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t); vec2 d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t).xy+1e-4);
  at=vec3(a.x,a.y*2.-1.,p.z); w=p.xy+vec2(-d.y,d.x)*(a.y-.5)*2.*max(p.w,0.); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 w; in vec3 at; out vec4 o; uniform float T, front, alpha;
${NOISE}
void main(){ if(at.z*front<0.||w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float y=at.y+.16*sin(at.x*34.-T*9.), e=abs(at.y), f=fwidth(at.y);
  vec3 c=vec3(.17,.67,.85); c=mix(c,vec3(.60,.88,.97),smoothstep(.02,.02+f*2.,y+.1)); c=mix(c,vec3(.95,.99,1.),smoothstep(0.,f*2.,.17-abs(y-.42))*step(.3,ns(vec2(at.x*26.-T*4.,1.)))); c=mix(c,vec3(.13,.2,.47),smoothstep(.84-f,.84,e));
  o=vec4(c*(front<0.?.86:1.),alpha*(1.-smoothstep(1.-f*1.5,1.,e))); }`];

/* ---------- What flies about ---------- */
let dances = false;
const drop = (k: Kit, x: number, y: number, size: number, turn: number, a: number, kind: number) => k.bit(x, y, size, turn, 1, 1, 1, a * (dances ? ease(Math.hypot(x - 394, y - 262), 46, 74) : 1), kind, 1);
/** Drops off a wing, or off the glass: where from, which way, and how wide. */
function splash(k: Kit, t: number, at: number, [x, y]: number[], dir: number, wide: number, n: number, force: number, size: number, seed: number) {
  const age = t - at; if (age < 0 || age > 1.7) return;
  for (let i = 0; i < n; i++) { const life = .6 + rnd(i + seed); if (age > life) continue; const p = age / life, a = dir + (rnd(i + seed + 1) - .5) * wide, d = force * (.35 + .8 * rnd(i + seed + 2)) * slow(age, 2), vy = Math.sin(a) * force * Math.exp(-2 * age) + 760 * age, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d + 380 * age * age; drop(k, X, Y, size * (.3 + .9 * rnd(i + seed + 3) ** 2) * ease(age, 0, .06) * (1 - ease(p, .85, 1)), Math.atan2(vy, Math.cos(a) * force * Math.exp(-2 * age)) - .6, 1, i % 3 ? 1 : 0); }
}
/** Where the ribbon is at `s` (0 its end, 1 its head). */
const LAG = .72, turned = (t: number) => { const a = t - 6.25, late = Math.max(0, t - (POSE - 1)); return 1.02 * a + .75 * late * late; };
const coil = (t: number, s: number) => { const u = Math.min(t, POSE) - (1 - s) * LAG, a = Math.PI * (.5 + 2 * turned(u)) + .35 * step(u), rise = ease(u, POSE - 1.1, POSE), y = mix(590 - 135 * ease(u, 6.4, 7.4) + 52 * Math.sin((u - 7.1) * 2.1) * on(u), 440, rise), r = mix(226 + 16 * lifts(u), 256, rise); return [372 + 34 * step(u - .08) + Math.cos(a) * r, y + Math.sin(a) * 56 + Math.cos(a) * 26 - 22 * lifts(u), Math.sin(a), u]; };

function paint(k: Kit, t: number) {
  dances = t > 6.2;
  const { gl, res, programs, cam } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const n = RUNS.findLastIndex(({ at }) => t >= at), it = RUNS[Math.max(n, 0)], age = n < 0 ? -1 : (t - it.at) / LONG, runs = age >= 0 && age < 1.5, was = n < 1 ? 0 : RUNS[n - 1].to, is = n < 0 ? 0 : it.to;
  const run = [runs ? 20 + 1420 * Math.max(age, 0) ** 1.35 : 9000, it.seed, runs ? Math.max(.01, 1 - ease(age, 1.15, 1.5)) : 0, 0];
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, run, turn_: runs ? [was, is] : [is, is] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), draw = drawer(k, "body", WHO, { T: t, live: env, run, ink, side: 0, alpha: gone });
  const flick = bump(t, 1.12, 1.42, 1.5, 2) + bump(t, POSE - .2, POSE, POSE + .12, POSE + .8), s0 = step(t), s1 = step(t - .09), s2 = step(t - .17), up = lifts(t), spin = bump(t, POSE - .75, POSE - .45, POSE - .15, POSE);
  const show = (who: number, side: number) => {
    if (who === 0) draw(0, { side, stretch: [1 - .012 * up, 1 + .022 * up], move: [.035 * flick + .078 * s0 - .03 * spin, .07 * flick - .05 * bump(t, .98, 1.12, 1.16, 1.34) - .085 * s1 - .07 * spin, flick + 1.15 * s2 - .5 * spin, 0] });
    else if (who === 1) { const comb = Math.sin(clamp((t - 4.45) / 1) * Math.PI * 4) * bump(t, 4.4, 4.55, 5.3, 5.5); draw(1, { side, move: [.03 * comb + .05 * bump(t, 5.3, 5.55, 5.7, 6), comb + .4 * bump(t, 5.3, 5.55, 5.7, 6), 0, 0] }); }
    else { const wave = bump(t, 2.3, 2.5, 3.3, 3.6); draw(2, { side, move: [.035 * wave * Math.sin(t * 5.2 + 1), wave * Math.sin(t * 10.4), .04 * bump(t, 3.36, 3.5, 3.56, 3.7), 0] }); }
  };
  const V: number[] = [], shown = ease(t, 6.25, 6.5) * (1 - ease(t, POSE + .02, POSE + .3)), ribbon = (front: number) => { if (shown > 0) { over(); k.net(programs.ribbon, { res, cam, T: t, front, alpha: gone, "V[0]": V }); } };
  if (shown > 0) for (let i = 0; i < POINTS; i++) { const s = i / (POINTS - 1), [x, y, z] = coil(t, s); V.push(x, y, z, (3 + 21 * Math.sin(s * Math.PI) ** .7 * (.85 + .15 * z)) * shown * ease(Math.min(s, 1 - s), 0, .06)); }
  ribbon(-1);
  if (runs) { show(was, -1); show(is, 1); } else show(is, 0);
  ribbon(1);
  if (runs) { over(); k.quad(programs.water, { res, cam, T: t, run, alpha: run[2] }); }
  k.clear();
  // Drops hang in the air there, as they are painted; they drift.
  for (let i = 0; i < 26; i++) { const p = (t * (.06 + .05 * rnd(i)) + rnd(i + 1)) % 1, x = 60 + 620 * rnd(i + 2); drop(k, x + Math.sin(t * 1.3 + i) * 9, 760 - 660 * p, 2.5 + 7 * rnd(i + 3) ** 2, Math.sin(t + i) * .5, Math.sin(p * Math.PI) * env * gone * .95, i % 2); }
  splash(k, t, 1.36, [200, 560], -1.1, 1.5, 34, 720, 11, 40); splash(k, t, 3.52, [250, 520], -1.2, 1.7, 30, 620, 10, 140); splash(k, t, 5.5, [520, 330], -1.7, 2, 30, 620, 10, 240);
  // Beads that the water leaves on the glass, and that run down after it, one by one.
  RUNS.forEach(({ at, seed }) => { for (let i = 0; i < 26; i++) { const born = at + .3 + .6 * rnd(i + seed), a = t - born, life = 1.1 + .8 * rnd(i + seed + 1); if (a < 0 || a > life) continue; const x = 45 + 640 * rnd(i + seed + 2), y = 60 + 1100 * ((born - at) / LONG) ** 1.35 * rnd(i + seed + 3) + 150 * Math.max(0, a - .3 * rnd(i)) ** 2; drop(k, x, y, (3 + 6 * rnd(i + seed + 4)) * ease(a, 0, .12) * (1 - ease(a / life, .75, 1)), -.75, 1, 1); } });
  // Every step throws some, to the side he goes to.
  for (let i = 0; i < 6; i++) { const at = DANCE + (i + .5) * BEAT, side = i % 2 ? -1 : 1; if (at < POSE - .7) splash(k, t, at, [372 + side * 170, 520], -1.57 + side * .75, .9, 22, 620, 9, 500 + 37 * i); }
  // The ribbon throws drops, and in the end it is nothing else.
  if (t > 6.4 && t < POSE + .3) for (let i = 0; i < 150; i++) { const born = 6.4 + (POSE - 6.4) * (i / 150), a = t - born, life = .5 + .4 * rnd(i + 300); if (a < 0 || a > life) continue; const [x, y] = coil(born, 1); drop(k, x + (x - 372) * .9 * a + 30 * (rnd(i + 301) - .5), y - 120 * a * rnd(i + 302) + 420 * a * a, (3 + 6 * rnd(i + 303)) * (1 - ease(a / life, .6, 1)), i, 1, i % 3 ? 1 : 0); }
  const past = t - POSE + .1; if (past > 0 && past < 2.1) for (let i = 0; i < 120; i++) { const life = .8 + 1.1 * rnd(i + 400), age2 = past - .2 * rnd(i + 405); if (age2 < 0 || age2 > life) continue; const s = rnd(i + 401), [x, y] = coil(POSE, s), a = Math.atan2(y - 380, x - 372) + (rnd(i + 402) - .5) * .9, d = (190 + 520 * rnd(i + 403)) * slow(age2, 2.2); drop(k, x + Math.cos(a) * d, y + Math.sin(a) * d + 230 * age2 * age2, (4 + 11 * rnd(i + 404) ** 2) * ease(age2, 0, .12) * (1 - ease(age2 / life, .8, 1)), a + age2 * 2, 1, i % 3 ? 1 : 0); }
  k.set(programs.bits, { F: 5, open: 0 }); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const drip = (at: number, high: number, how: number) => wind(at, .1, { tone: [[0, high], [1, high * 2]], loud: [[.2, how]], q: 9 });
  wind(1.15, .4, { tone: [[0, 500], [.6, 1900], [1, 700]], loud: [[.6, .3]], q: .8, pan: [.2, -.4] });
  for (const { at, seed } of RUNS) { wind(at - .1, .4, { tone: [[0, 900], [.4, 3000], [1, 1200]], loud: [[.25, .4]], q: .6 }); wind(at, 1.5, { kind: "lowpass", tone: [[0, 2800], [.5, 1400], [1, 400]], loud: [[.12, .5], [.6, .3], [.95, .03]], pan: [-.2, .2] }); thud(at + .04, 180, 80, .25, .25); for (let i = 0; i < 6; i++) drip(at + .7 + .9 * rnd(i + seed), 700 + 900 * rnd(i + seed + 1), .14); }
  say(912, 2.45, .6, 1); say(913, 4.5, .55, 1); say(914, POSE - .1, .9, 1); say(914, .95, .35, 1.05);
  for (const at of [4.5, 4.75, 5, 5.25]) wind(at, .2, { tone: [[0, 1800], [1, 3000]], loud: [[.4, .1]], q: .9 });
  for (let i = 0; i < 6; i++) { const at = DANCE + (i + .5) * BEAT; thud(at, 170, 92, .16, .3); wind(at - .2, .42, { tone: [[0, 600], [.5, 1700], [1, 800]], loud: [[.45, .2]], pan: i % 2 ? [.5, -.5] : [-.5, .5] }); for (let j = 0; j < 2; j++) drip(at + .12 + .2 * rnd(i * 3 + j), 800 + 900 * rnd(i * 5 + j), .1); }
  say(914, DANCE + .1, .45, 1.08); wind(POSE - 1.7, 1.8, { kind: "bandpass", tone: [[0, 420], [.5, 1100], [1, 2300]], loud: [[.3, .3], [.85, .5]], q: 1, pan: [-.7, .7] }); for (let i = 0; i < 4; i++) wind(POSE - 1.6 + i * .4, .4, { tone: [[0, 700], [.5, 1900], [1, 800]], loud: [[.4, .2]], pan: i % 2 ? [.6, -.6] : [-.6, .6] });
  thud(POSE, 150, 52, .7, .7); wind(POSE, 1.4, { tone: [[0, 3400], [1, 900]], loud: [[.05, .5], [.4, .2]], q: .5 }); for (let i = 0; i < 9; i++) drip(POSE + .5 + 1.3 * rnd(i + 70), 800 + 1100 * rnd(i + 71), .13);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const quaquavalEx: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 122, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, flow: 6 }, voices: [912, 913, 914], net: [56, 64], programs: { land: LAND, body: BODY, water: WATER, ribbon: RIBBON, bits: piecesOf(128, 8, [1024, 128]) }, paint, score }, 0.7), 1.75, 5.6, 1.1);
