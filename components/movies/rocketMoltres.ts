// Team Rocket's Moltres ex, Destined Rivals 229. Somebody stands on a railing over the city at night, and has Moltres come.
// The fire draws back from the picture until nothing is left but the dark, and one row of windows after the other goes out. Then something burns, far down in the street: it runs up the great wing, over the back and round behind whoever stands there, the ring closes, last of all comes the head - and as its crest flares up the whole city is alight again.
// Every flame is the painting's own, and runs the way the brush went. Only the city behind the bird had to be filled in.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const OUT = 1, DARK = 2.55, COMES = 3.75, ROUND = 6.55, CREST = 7.3, STILL = END - 1.95;
/** How far along its way the fire is: the way is painted into order.webp. */
const front = (t: number) => (t < 3.2 ? mix(1.34, -.16, ease(t, OUT, DARK)) : t < ROUND ? mix(-.16, .87, clamp((t - COMES) / (ROUND - COMES)) ** 1.25) : mix(.87, 1.36, ease(t, ROUND - .05, CREST + .12)));
/** The same way, on the card. */
const WAY = path([[-.16, 704, 900], [0, 704, 880], [.08, 560, 860], [.17, 380, 830], [.27, 200, 800], [.34, 90, 750], [.40, 150, 700], [.47, 260, 610], [.53, 350, 530], [.58, 430, 440], [.63, 452, 350], [.68, 420, 255], [.74, 300, 150], [.80, 180, 128], [.84, 90, 160], [.88, 50, 250], [.93, 200, 300], [1.2, 235, 330]]);

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [2.1, 300, 400, 386], [DARK + .5, 250, 380, 380], [COMES + .2, 430, 640, 386], [COMES + 1.3, 220, 640, 386], [ROUND - .6, 330, 290, 386], [ROUND + .1, 235, 300, 330], [CREST - .05, 225, 330, 262], [CREST + .5, 290, 360, 386], [STILL, 367, 451, 386]], .42)
  : soften([[.95, 367, 330, 640], [2.1, 330, 340, 620], [DARK + .5, 280, 340, 480], [COMES + .25, 420, 660, 600], [COMES + 1.3, 270, 640, 560], [ROUND - .65, 330, 270, 600], [ROUND + .1, 260, 290, 460], [CREST - .05, 236, 326, 380], [CREST + .5, 330, 330, 640], [STILL - .3, 367, 330, 645]], .4));

const LANDS = landOf(CARD, 30, `uniform sampler2D W, H, O; uniform vec4 fire_, night_, beat_; uniform vec3 at_;
  vec3 home(vec2 q){ return texture(W,inArt(q)).rgb; }
  /* A piece of the painted fire, laid on again and again, turned over at its edges */
  vec3 flame(vec2 q){ vec2 z=abs(fract(q/vec2(300.,300.))*2.-1.); return texture(W,inArt(mix(vec2(505.,360.),vec2(655.,560.),z))).rgb; }
  float ease_(float x){ x=clamp(x*1.3,0.,1.); return x*x*(3.-2.*x); }
  float grown(vec2 p){ vec2 e=min(p-30.,vec2(704.,872.)-p); return smoothstep(0.,70.,min(e.x,e.y)); }`, `
  vec2 u=inArt(p); vec4 f=texture(H,u); vec2 way=normalize(f.rg*2.-1.+.0001), side=vec2(-way.y,way.x); vec2 px=vec2(1./337.,1./421.); vec3 at4=(texture(O,u).rgb*2.+texture(O,u+px*vec2(1.5,.6)).rgb+texture(O,u-px*vec2(1.5,.6)).rgb+texture(O,u+px*vec2(-.6,1.5)).rgb+texture(O,u-px*vec2(-.6,1.5)).rgb)/6.; float o=at4.r*1.275; vec2 lane=vec2(o*1500.,(at4.g-.5)*880.);
  /* The night: windows go out one after the other, and all come on again from where its crest is */
  vec3 c=land(p), day=c; float d=length(p-vec2(238.,300.)), who=mask(p).b, lit=mask(p).g; float sweep=(p.x*.5+p.y)/1250., mine=.55*sweep+.30*ns(p*.021)+.12*h1(floor(p/9.)+3.), again=1.-smoothstep(-90.,0.,night_.y-d-50.*mine);
  float off=smoothstep(mine,mine+.10,night_.x*1.12)*again, dim=ease_(night_.x)*again; c=mix(c,c*vec3(.42,.44,.66),dim*(1.-.35*who)); c=mix(c,vec3(.085,.07,.14)+c*vec3(.18,.15,.24),lit*off*.92);
  c+=vec3(1.,.55,.32)*night_.z*exp(-pow((night_.y-d)/46.,2.))*(.10+.9*lit)*.6;
  /* What the fire lights as it goes by */
  float g=length(p-at_.xy); c+=(day*1.5+.10)*vec3(1.,.40,.14)*at_.z*(.95*exp(-g*g/26000.)+.42*exp(-g/230.));
  /* The bird moves: the great wing bends from the shoulder, the head from the neck */
  float room=grown(p); vec2 q=p; float wing=smoothstep(560.,1080.,p.x+p.y*1.05)*room; q+=wing*beat_.x*vec2(-13.,-19.); float back=smoothstep(330.,60.,p.y+.25*p.x)*room; q+=back*beat_.x*vec2(4.,11.);
  float head=exp(-pow(length((p-vec2(240.,385.))/vec2(96.,120.)),4.))*smoothstep(172.,214.,p.x+max(0.,(p.y-440.))*.4); { vec2 r=q-vec2(330.,300.); float a=beat_.y*head; q=vec2(330.,300.)+vec2(r.x*cos(a)-r.y*sin(a),r.x*sin(a)+r.y*cos(a)); }
  /* The hair and the jacket in the hot wind */
  float hair=smoothstep(34.,8.,length((p-vec2(122.,288.))*vec2(1.,1.15))); q.x+=hair*beat_.z*(1.1+1.4*sin(T*9.+p.y*.22)); float hem=smoothstep(40.,10.,length((p-vec2(112.,398.))*vec2(1.,.9))); q+=hem*beat_.z*vec2(2.*sin(T*7.+p.y*.12),.8*sin(T*8.));
  /* The painted flames run along: two layers, each fading while the other begins again */
  { vec2 r=p-vec2(262.,262.); q-=r*vec2(.30,.34)*fire_.w*exp(-dot(r,r)/9000.)*(1.-smoothstep(330.,372.,p.y))*smoothstep(150.,200.,p.x); }
  vec3 b=home(q); float run=f.b*fire_.z*room; { vec2 v=way*(15.+22.*fire_.w)*run; float j=ns(p*.014)*.7, h=fract(T*.85+j), i=fract(h+.5); vec3 x=texture(W,inArt(q-v*(h-.5)),-.3).rgb, y=texture(W,inArt(q-v*(i-.5)),-.3).rgb; b=mix(b,mix(x,y,abs(h*2.-1.)),smoothstep(0.,.12,run)); }
  b*=1.+.16*f.b*fire_.w*(.6+.4*sin(T*11.+ns(p*.02)*9.));
  /* It is there as far as the fire has come: tongues of it run ahead */
  float n=ns(vec2(lane.x*.012-T*1.6,lane.y*.045)), m=ns(p*.05+vec2(0.,T*1.3)); float age=fire_.x-o+(n-.55)*.12+(m-.5)*.03, w=max(fwidth(age),.003);
  float here=smoothstep(0.,w*1.6,age), hairy=ns(vec2(lane.x*.02-T*2.4,lane.y*.16)), deep=age+(hairy-.5)*.045; vec3 hot=vec3(.80,.13,.07); hot=mix(hot,vec3(.95,.33,.10),smoothstep(.006,.016,deep)); hot=mix(hot,vec3(.99,.60,.17),smoothstep(.022,.034,deep)); hot=mix(hot,vec3(1.,.86,.46),smoothstep(.044,.066,deep)); hot*=.90+.22*hairy; b=mix(b,hot,(1.-smoothstep(.075,.135,deep))*fire_.y);
  c=mix(c,b,here); return c;`, "vec3(.16,.08,.16)");

const FIRE = [[.88, .20, .10], [.95, .36, .12], [.98, .55, .18], [.99, .74, .30], [1, .90, .55]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k);
  const s = front(t), [fx, fy] = WAY(clamp(s, -.16, 1.2)), runs = bump(t, OUT, OUT + .25, DARK - .2, DARK + .1) + bump(t, COMES - .5, COMES, ROUND + .4, CREST + .3), burst = bump(t, CREST - .06, CREST + .1, CREST + .5, CREST + 1.7);
  const strike = t > CREST - .35 ? -.55 * bump(t, CREST - .4, CREST - .12, CREST - .08, CREST + .08) + 1.25 * bump(t, CREST - .02, CREST + .2, CREST + .3, CREST + .85) - .5 * bump(t, CREST + .7, CREST + 1.05, CREST + 1.1, CREST + 1.7) : 0;
  const beat = env * .55 * Math.sin(t * 2.3) * (1 - burst) + strike, nod = -.10 * bump(t, CREST - .5, CREST - .14, CREST - .1, CREST + .08) + .085 * bump(t, CREST, CREST + .18, CREST + .6, CREST + 1.5) + .012 * env * Math.sin(t * 1.7);
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, H: 5, O: 6, W: 9, res, cam, T: t, env, vel, open: 0, ink, whole, sheen,
    fire_: [s, clamp(runs * 1.2), env, burst], night_: [ease(t, 1.7, 3.35), t > CREST ? 30 + 1100 * slow(t - CREST, 1.5) : -200, bump(t, CREST, CREST + .06, CREST + .5, CREST + 1.3), 0], beat_: [beat, nod, env * (.35 + 1.1 * runs + 1.2 * burst), 0], at_: [fx, fy, runs * (.9 + .1 * Math.sin(t * 23))] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.clear();
  /* A spark, far down in the street, before it is a fire */
  const glim = bump(t, COMES - 1, COMES - .55, COMES - .1, COMES + .25); if (glim > 0) for (let i = 0; i < 7; i++) { const p = ease(t, COMES - 1, COMES + .1); dab(mix(455, 640, p) + 9 * Math.sin(i * 2 + t * 7), mix(640, 846, p * p) + 7 * Math.cos(i * 3 + t * 8), (7 + 24 * p) * (.6 + .5 * rnd(i)), 1.1 + .9 * Math.sin(i + t * 5), FIRE[1 + (i % 4)], glim * gone); }
  /* Strokes of fire off its front, thrown the way it runs */
  const throwing = (from: number, to: number, n: number, back: number) => { for (let i = 0; i < n; i++) { const born = mix(from, to, i / n), age = t - born, life = .35 + .55 * rnd(i + 40); if (age < 0 || age > life) continue; const o = front(born), [x, y] = WAY(clamp(o, -.16, 1.2)), [x1, y1] = WAY(clamp(o + .03, -.16, 1.2)), a = Math.atan2(y1 - y, x1 - x) + (rnd(i + 3) - .5) * 1.5 + back, v = 150 + 330 * rnd(i + 7), d = slow(age, 2.6) * v, p = age / life, wide = 90 * (rnd(i + 9) - .5); dab(x + wide * Math.sin(a) + Math.cos(a) * d, y - wide * Math.cos(a) + Math.sin(a) * d - 60 * age, (8 + 20 * rnd(i + 5) ** 2) * (1 - .55 * p), a + .5 * Math.sin(age * 6 + i), FIRE[i % 5], ease(age, 0, .05) * (1 - p * p) * gone, 0, rnd(i)); } };
  throwing(OUT + .1, DARK - .1, 110, 0); throwing(COMES, ROUND + .5, 230, 0);
  /* The crest: out on all sides, and up */
  for (let i = 0; i < 120; i++) { const age = t - CREST - .12 * rnd(i + 70), life = .7 + 1.1 * rnd(i + 50); if (age < 0 || age > life) continue; const a = -Math.PI / 2 + (rnd(i + 51) - .5) * 5, v = 300 + 700 * rnd(i + 52), d = slow(age, 2.3) * v, p = age / life, b = a + .6 * age * (rnd(i + 53) - .5) * 3; dab(245 + Math.cos(b) * (30 + d), 300 + Math.sin(b) * (26 + d) - 70 * age * age, (9 + 24 * rnd(i + 54) ** 2) * (1 - .6 * p), b, FIRE[i % 5], ease(age, 0, .05) * (1 - ease(p, .55, 1)) * gone, 0, rnd(i)); }
  /* Embers rise as long as it burns */
  for (let i = 0; i < 34; i++) { const long = 1.7 + rnd(i) * 1.3, p = (t / long + rnd(i + 11)) % 1, on = env * (t < DARK ? 1 - ease(t, OUT + .4, DARK) : ease(t, ROUND - 1, ROUND)); if (on <= 0) continue; dab(40 + 660 * rnd(i + 12) + 20 * Math.sin(p * 6 + i), 880 - 860 * p * (.5 + .5 * rnd(i + 13)) - 260 * rnd(i + 14), 5 + 5 * rnd(i + 15), i + p * 4, FIRE[2 + (i % 3)], on * Math.sin(p * Math.PI) * .9 * gone, 0, rnd(i)); }
  layDabs(k, "dabs"); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: a fire that goes out, the city far below, and the fire again. */
function score({ wind, thud, say }: Sounds) {
  wind(.7, 2, { kind: "lowpass", tone: [[0, 900], [.4, 1300], [1, 200]], loud: [[.25, .30], [.6, .22], [.9, .04]], pan: [.3, -.3] });
  wind(2.1, 2.4, { kind: "bandpass", tone: [[0, 210], [.5, 260], [1, 230]], loud: [[.4, .10], [.8, .08]] });
  for (let i = 0; i < 6; i++) thud(2 + .2 * i + .05 * rnd(i), 330 - 20 * i, 200, .05, .10);
  wind(COMES - .8, ROUND - COMES + 1.2, { kind: "bandpass", tone: [[0, 240], [.5, 560], [1, 1100]], loud: [[.3, .10], [.7, .38], [.92, .46]], pan: [.7, -.5] }); wind(COMES, ROUND - COMES + .5, { deep: true, tone: [[0, 90], [.8, 210], [1, 160]], loud: [[.5, .30], [.9, .5]] });
  for (let i = 0; i < 26; i++) thud(COMES + .1 + 2.7 * (i / 26) + .05 * rnd(i), 420 + 260 * rnd(i + 3), 180, .03, .05 + .08 * (i / 26));
  wind(ROUND + .05, .75, { kind: "bandpass", tone: [[0, 700], [.8, 300], [1, 260]], loud: [[.4, .16], [.85, .10]] });
  say(146, CREST - .05, .9, .86); thud(CREST, 92, 34, .8, .7); wind(CREST, 2.6, { kind: "lowpass", tone: [[0, 600], [.12, 2300], [.5, 900], [1, 260]], loud: [[.05, .6], [.35, .32], [.8, .08]], pan: [-.3, .3] }); wind(CREST, 1.8, { deep: true, tone: [[0, 260], [1, 80]], loud: [[.05, .6], [.6, .2]] });
}

export const rocketMoltres: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .12 * bump(t, COMES + .6, COMES + 1.4, ROUND, ROUND + .4) + .9 * bump(t, CREST - .02, CREST + .05, CREST + .15, CREST + .9), files: { land: 0, mask: 1, card: 2, flow: 5, order: 6, home: 9 }, voices: [146], net: [8, 8], programs: { home: REST, land: LANDS, dabs: DABS }, paint, score };
