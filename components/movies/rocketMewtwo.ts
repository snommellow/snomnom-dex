// Team Rocket's Mewtwo ex, Destined Rivals 231. The one in front smiles, and the light in the hall goes out. In the dark two eyes begin to burn; blue fire runs up the arms, and what is loose in the hall starts to float. Between the hands the Erasure Ball grows until it bends everything round it. It draws in to a point, and then it erases: the painting goes away in a wave until there are only pencil lines on paper, and Mewtwo alone still has its colours. Then the paint comes back.
// Both of them are cut out of the painting, the hall is painted on behind them, the fire is drawn like the blue rags of fire on the card, and the pencil lines are the painting's own edges.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4;
/* ---------- When ---------- */
const DARK = 1.75, EYES = 2.45, FIRE = 3.1, GROW = 3.7, POINT = 5.75, ERASE = 6.05, PAINT = 7.35;
const MID = [487, 440], BALL = [487, 392];

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 215, 300, 330], [1.7, 225, 270, 290], [2.5, 480, 250, 235], [3.05, 480, 240, 225], [3.9, 470, 380, 350], [5.3, 450, 420, 389], [POINT, 480, 420, 330], [6.35, 440, 440, 389], [7.4, 400, 440, 389], [8.6, 420, 440, 389], [9.4, 420, 440, 389]], .26)
  : soften([[.95, 250, 230, 470], [1.7, 240, 215, 400], [2.5, 470, 196, 330], [3.05, 478, 200, 310], [3.9, 440, 290, 580], [5.3, 400, 278, 670], [POINT, 440, 285, 600], [6.35, 367, 268, 673], [7.4, 367, 272, 673], [8.6, 367, 320, 664], [9.4, 367, 325, 660]], .26));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);
const quake = (t: number) => .25 * hit(t, FIRE, 5) + .3 * ease(t, 4.4, POINT) * (1 - ease(t, POINT, POINT + .1)) + 1.1 * hit(t, ERASE, 3.2);

/* ---------- Mewtwo and the one in front ---------- */
const HIM = limbs([
  { way: [[455, 610, 60], [480, 450, 90], [492, 340, 40], [492, 280, 44]] },
  { way: [[494, 262, 26], [494, 190, 46]], on: [0, 3], front: 2 },
  { way: [[360, 500, 60], [330, 620, 36], [340, 690, 34]], on: [0, 1] }, { way: [[555, 500, 60], [540, 650, 34], [580, 760, 36], [595, 845, 60]], on: [0, 1], front: 2 },
  { way: [[560, 660, 30], [690, 655, 34], [790, 560, 30], [798, 440, 28], [720, 345, 30], [590, 385, 44]], on: [0, 0], front: 4 },
]);
const ARMS = [limbs([{ way: [[431, 303, 40], [366, 338, 40], [293, 385, 40], [262, 470, 60]] }]), limbs([{ way: [[552, 303, 40], [597, 349, 40], [642, 406, 40], [652, 490, 60]] }])], SHOULDER = [[431, 303], [552, 303]];
const MAN = limbs([{ way: [[170, 900, 160], [170, 700, 160], [165, 500, 130], [160, 340, 90]] }, { way: [[165, 320, 60], [205, 200, 100]], on: [0, 3], front: 2 }, { way: [[200, 560, 70], [320, 650, 60]], on: [0, 2] }]);
/* The two share a shader; the joints of each are put in before it is drawn. */
const ERASED = `uniform vec4 wave; uniform vec2 at;
/* How far it is erased here: 1 is only pencil. The edge of the wave is torn. */
float torn(vec2 p){ vec2 d=p-at; float a=atan(d.y,d.x); return length(d)+26.*(abs(fract(a*4.3+ns(vec2(a*3.+9.,2.))*2.)-.5)*2.-.5)+22.*(ns(p*.03)-.5); }
float erased(float r){ return smoothstep(wave.x+3.,wave.x-3.,r)*smoothstep(wave.y-3.,wave.y+3.,r); }
vec3 rim(vec3 c, float r){ float a=exp(-abs(r-wave.x)/9.)*step(1.,wave.x)*wave.z, b=exp(-abs(r-wave.y)/7.)*step(1.,wave.y)*wave.w; return mix(mix(c,vec3(.36,.45,.95),min(1.,a*1.25)),vec3(.78,.93,1.),min(1.,exp(-abs(r-wave.x)/3.5)*step(1.,wave.x)*wave.z+b*.8)); }
vec3 paper(vec2 p){ return vec3(.945,.935,.95)-.05*ns(p*.9)-.035*ns(p*vec2(.12,.5)); }`;
const look = (whose: string) => `
  ${whose === "him" ? `/* Its eyes, and the blue that lies on it. */ float e=exp(-dot((own-vec2(474.,184.))/vec2(10.,5.),(own-vec2(474.,184.))/vec2(10.,5.)))+exp(-dot((own-vec2(517.,184.))/vec2(10.,5.),(own-vec2(517.,184.))/vec2(10.,5.)));
  float l=dot(b,vec3(.3,.55,.15)); vec3 n=b*vec3(.13,.13,.24)+vec3(.0,.0,.012); n+=l*l*vec3(.16,.34,.95)*fire*(.55+.45*sin(T*17.+own.y*.02)*.3); b=mix(b,n,night); b+=power*vec3(.10,.14,.34)*l*exp(-dot(own-at,own-at)/26000.); b=mix(b,b*vec3(1.12,.82,1.2),power*.35);
  b+=eyes*(vec3(.55,.75,1.)*min(1.,e*1.3)+vec3(.9)*pow(min(1.,e),3.));`
  : `float l=dot(b,vec3(.3,.55,.15)), side=smoothstep(110.,330.,own.x+own.y*.12); vec3 n=b*vec3(.12,.11,.2); n+=l*vec3(.2,.42,1.)*fire*side*(.75+.12*sin(T*17.)); b=mix(b,n,night); b+=power*l*side*vec3(.16,.22,.55);
  float r=torn(w), g=erased(r); if(g>0.){ vec2 px=vec2(1.6)/vec2(2480.,1552.); vec3 k=vec3(.3,.55,.15); float gx=dot(texture(H,u+vec2(px.x,0.)).rgb-texture(H,u-vec2(px.x,0.)).rgb,k), gy=dot(texture(H,u+vec2(0.,px.y)).rgb-texture(H,u-vec2(0.,px.y)).rgb,k); float line=smoothstep(.035,.15,length(vec2(gx,gy)))*(.62+.38*ns(w*1.7)); line=max(line,smoothstep(.985,.6,c.a)*.8); float hatch=smoothstep(.55,.9,sin((w.x+w.y)*1.15+ns(w*.05)*5.)*.5+.5)*smoothstep(.17,.04,dot(c.rgb,k))*.3; b=mix(b,mix(paper(w),vec3(.2,.17,.3),max(line,hatch)),g); } b=rim(b,r);`}`;
const HOW = `uniform float night, fire, power, eyes;\n${ERASED}`;
const FIG = [2480, 1552], ALL: Figure[] = [{ sheet: [0, 0, 1104, 1440], part: [225, 130, 575, 750], foot: MID }, { sheet: [1114, 0, 820, 1552], part: [20, 96, 410, 776], foot: [170, 872] }, { sheet: [1944, 0, 528, 528], part: [225, 280, 220, 220], foot: SHOULDER[0] }, { sheet: [1944, 540, 408, 576], part: [530, 280, 170, 240], foot: SHOULDER[1] }];
const LAND = landOf(CARD, 30, `${HOW} uniform float pull;`, `
  vec2 d=p-at; float r=length(d)+1.; /* The ball bends what is behind it. */ vec2 q=p-d/r*pull*exp(-r/120.)*46.; float s=torn(p); q-=d/r*24.*exp(-pow((r-wave.x)/50.,2.))*wave.z;
  vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15)); /* The window breathes with light. */ float red=smoothstep(.12,.4,c.r-c.g); c*=1.+env*.07*red*sin(T*1.7+p.y*.01);
  vec3 n=c*vec3(.10,.10,.17); n+=(c*vec3(.35,.55,1.6)+l*vec3(.02,.05,.22))*fire*.62*exp(-r*r/70000.)*(.85+.15*sin(T*19.)); c=mix(c,n,night); c=mix(c,c*vec3(.72,.6,1.05),power*.75*(1.-.4*exp(-r*r/50000.))); c+=power*vec3(.10,.10,.34)*exp(-r*r/22000.);
  float g=erased(s); if(g>0.){ vec3 k=vec3(.3,.55,.15); float e=1.5; float gx=dot(texture(L,inLand(q+vec2(e,0.))).rgb-texture(L,inLand(q-vec2(e,0.))).rgb,k), gy=dot(texture(L,inLand(q+vec2(0.,e))).rgb-texture(L,inLand(q-vec2(0.,e))).rgb,k); float line=smoothstep(.04,.2,length(vec2(gx,gy)))*(.55+.45*ns(p*1.7)); c=mix(c,mix(paper(p),vec3(.3,.26,.4),line*.85),g); } return rim(c,s);`, "vec3(.12,.05,.1)");
/* 0 a rag of blue fire, 1 a splinter, 2 a flash that breaks, 3 a spark, 4 the ball. All of it flat and with corners, as on the card. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.2;
  if(k.x<.5){ float n=k.y*40., x=q.x*.5+.5, wob=(ns(vec2(x*3.+n,T*3.+n))-.5)*.9*x+(ns(vec2(x*8.+n,T*5.))-.5)*.3, y=abs(q.y+wob), wide=(.62*pow(max(x,0.),.45)*(1.-x))*(.7+.6*ns(vec2(x*7.+n,n+T*2.))); float d=wide-y; a=smoothstep(0.,px*1.5+.02,d); b=mix(vec3(.26,.38,.84),vec3(.36,.52,.95),step(.5,ns(q*4.+n))); b=mix(b,vec3(.63,.87,1.),smoothstep(.075,.03,d)*step(.2,x)); b*=c.rgb; }
  else if(k.x<1.5){ float n=floor(k.y*5.); float f=1e3; for(int i=0;i<4;i++){ float g=float(i)*1.5708+h1(vec2(n,float(i)))*1.1; f=min(f,.32+.5*h1(vec2(n+7.,float(i)))-dot(q,vec2(cos(g),sin(g)))); } a=smoothstep(-px,px,f)*step(r,.98); b*=q.x*.6+q.y>.05?1.:1.7; b=mix(b,vec3(.55,.75,1.),smoothstep(.09,.03,f)*.8); }
  else if(k.x<2.5){ float x=q.x*4., n=floor(k.y*50.), i=floor(x), f=fract(x), y0=(h1(vec2(i,n))-.5)*1.1, y1=(h1(vec2(i+1.,n))-.5)*1.1, end=1.-q.x*q.x, y=mix(y0,y1,f)*end; float d=abs(q.y*2.2-y); a=smoothstep(.09,.04,d)*end+smoothstep(.4,.0,d)*.25*end; b=mix(vec3(.4,.5,1.),vec3(.92,.97,1.),smoothstep(.07,.02,d)); }
  else if(k.x<3.5){ vec2 s=abs(q); a=clamp(1.-s.x-s.y*(9.+16.*s.x),0.,1.); a*=a*(1.6-.6*a); }
  else { /* The ball: near-black violet, with rags of magenta and blue that turn in it, and a hard bright edge. */ float g=atan(q.y,q.x), s=r/.62; vec2 v=vec2(g*1.6+s*2.6-T*3.4,s*2.2-T*1.1); float n=ns(vec2(v.x+20.,v.y+8.))*.6+ns(v*2.3+31.)*.4, edge=.62+.035*(ns(vec2(g*3.+T*4.,T*3.))-.5)*2.; b=vec3(.07,.03,.15); b=mix(b,vec3(.42,.12,.5),step(.5,n)*step(s,.95)); b=mix(b,vec3(.86,.25,.55),step(.64,n)*step(s,.88)); b=mix(b,vec3(.3,.42,.92),smoothstep(.74,.78,s)); b=mix(b,vec3(.8,.94,1.),smoothstep(.9,.94,s)); b=mix(b,vec3(.95,.8,1.),step(s,.14+.03*sin(T*23.))); float in_=smoothstep(edge+px,edge-px,r), halo=exp(-max(r-edge,0.)*9.)*.62*smoothstep(1.,.8,r); a=max(in_,halo); b=mix(vec3(.34,.42,.95),b,in_); }`, "uniform float T;");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const night = bump(t, DARK - .18, DARK + .22, GROW + .6, POINT) * (.94 + .06 * Math.sin(t * 40) * (1 - ease(t, DARK, DARK + .5))), fire = ease(t, FIRE - .1, FIRE + .6), grow = ease(t, GROW, POINT - .3), draw_in = ease(t, POINT - .2, ERASE - .04), power = grow * (1 - ease(t, ERASE, ERASE + .5)), eyes = bump(t, EYES, EYES + .3, 6.6, 8.2) * (.85 + .15 * Math.sin(t * 13));
  const up = ease(t, FIRE, 4.6) * (1 - ease(t, 7.2, 9)), low = bump(t, DARK - .1, 2.6, FIRE, FIRE + .8), crouch = bump(t, 5.2, POINT, ERASE - .05, ERASE + .12), open = ease(t, ERASE - .03, ERASE + .2) * (1 - ease(t, 6.9, 8.8));
  const y = 30 * low - 34 * up + 16 * crouch - 12 * open + 6 * Math.sin(t * 1.9) * env, size = 1 + .05 * up + .05 * open, at = [BALL[0], BALL[1] + y];
  const since = t - ERASE, back = t - PAINT, wave = [since > 0 ? 20 + 1150 * slow(since, .7) : 0, back > 0 ? 14 + 980 * slow(back, .55) : 0, since > 0 ? 1 - ease(since, .7, 1.2) : 0, back > 0 ? 1 - ease(back, .8, 1.3) : 0];
  const how = { T: t, res, cam, night, fire: fire * (.8 + .2 * Math.sin(t * 11)), power, eyes, wave, at };
  k.quad(programs.land, { L: 0, M: 1, C: 2, env, vel, open: 0, ink, whole, sheen, pull: grow * (1 - draw_in) + 1.6 * draw_in * (since < 0 ? 1 : 0), ...how }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.set(programs.bits, { T: t, L: 0 }); k.bits(programs.bits); k.clear(); }, SHARD = [[.2, .12, .22], [.13, .2, .22], [.62, .16, .28], [.3, .12, .2]];
  // What is loose in the hall floats up, circles the ball, and is thrown out.
  const loose = (front: boolean) => { for (let i = front ? 1 : 0; i < 76; i += 2) { const born = FIRE + .3 + 1.6 * rnd(i), u = t - born; if (u < 0 || t > PAINT + 1) continue; const a = rnd(i + 1) * 6.283 + u * (.5 + .5 * rnd(i + 2)) * (1 + 1.4 * grow), far = mix(330, 150 + 120 * rnd(i + 3), ease(u, 0, 2.4)) * (1 - .55 * draw_in * (since < 0 ? 1 : 0)) + (since > 0 ? 760 * slow(since, 1.3) * (.6 + .7 * rnd(i + 5)) : 0), [r, g, b] = SHARD[i % 4], x = BALL[0] + Math.cos(a) * far * 1.15, yy = at[1] + Math.sin(a) * far * .8 + 160 * (1 - ease(u, 0, 1.6)), s = (6 + 13 * rnd(i + 6) ** 2) * (front ? 1.35 : .85), lit = .45 + .55 * grow; k.bit(x, yy, s, a * 1.7 + u, r * lit, g * lit, b * lit + .05, ease(u, 0, .5) * (1 - ease(since, .5, 1.1)) * gone, 1, rnd(i + 7)); } };
  k.clear(); loose(false); flush(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const slowly = (s: number, by = 1) => Math.sin(t * 1.9 * by - s * 1.9) * env, shake = Math.sin(t * 31) * grow * (1 - ease(t, ERASE, ERASE + .3)) * .012;
  const him = HIM.pose((l, j, s) => { switch (l) {
    case 0: return .012 * slowly(s) + .02 * crouch - .02 * open;
    case 1: return .02 * slowly(s) + .05 * low;
    case 2: return [.04, .08][j] * slowly(s) + [.05, .14][j] * up - .08 * crouch + .1 * open; case 3: return [.02, .04, .06][j] * slowly(s + 1) - [.03, .07, .08][j] * up + .05 * crouch - .06 * open;
    default: return .016 * Math.sin(t * 2.3 - s * 3.4) * env * (1 + .4 * up) - .006 * crouch + .008 * open;
  } });
  const arm = (side: number) => ARMS[side].pose((_, j, s) => (side ? -1 : 1) * ([.02, .03, .05][j] * slowly(s + side * .3) + [.34, .2, .3][j] * up * (1 - open) + [.62, .16, .06][j] * open - [.02, .16, .34][j] * crouch - .06 * low) + shake * (1 + j)), arms = [arm(0), arm(1)];
  const net = { H: 3, M: 1, ink, live: env, open: 0, move: [0, 0, 0, 0], shine: [1, 1, 1, 0], stretch: [1, 1], alpha: gone, ...how };
  // The arms hang on the chest, wherever that is just now.
  const chest = him["Q[0]"].slice(12, 15), hung = SHOULDER.map(([sx, sy]) => { const dx = sx - 492, dy = sy - 280, c = Math.cos(chest[2]), z = Math.sin(chest[2]); return [mix(MID[0], chest[0] + dx * c - dy * z, size) - sx, mix(MID[1], chest[1] + dx * z + dy * c, size) + y - sy, size, chest[2]]; });
  /** Where joint `j` of an arm is on the card. */
  const joint = (side: number, j: number) => { const Q = arms[side]["Q[0]"], [dx, dy, z, a] = hung[side], [sx, sy] = SHOULDER[side], u = (Q[j * 4] - sx) * z, v = (Q[j * 4 + 1] - sy) * z; return [sx + dx + u * Math.cos(a) - v * Math.sin(a), sy + dy + u * Math.sin(a) + v * Math.cos(a)]; };
  const palms = [0, 1].map((side) => { const a = joint(side, 2), b = joint(side, 3); return [mix(a[0], b[0], .6), mix(a[1], b[1], .6)]; });
  // Rags of fire: from both arms and the shoulders, most of them behind it.
  const burn = env * (.5 * (1 - ease(t, 1.2, DARK)) + 1.1 * fire * (1 - .5 * ease(t, 7.6, 9.4)));
  const rags = (front: boolean) => { if (burn > .01) for (let i = 0; i < 74; i++) { if ((i % 5 === 0) !== front) continue; const life = .55 + .6 * rnd(i), clock = t / life + rnd(i + 1), p = clock % 1, turn = Math.floor(clock), side = i % 2, f = rnd(i * 3.1 + turn) * 2.9, j = Math.floor(f), a = joint(side, j), e = joint(side, j + 1); if (rnd(i + 9 + turn) > burn) continue; const off = rnd(i + turn) - .5, x = mix(a[0], e[0], f - j) + off * 46, yy = mix(a[1], e[1], f - j) - 8 - (46 + 60 * grow) * p; k.bit(x + (side ? 26 : -26) * p, yy, (9 + 20 * rnd(i + turn * 2.7) ** 1.6) * (.65 + .5 * Math.sin(p * 3.14)) * (.85 + .45 * grow), 1.57 + off * 1.8 + .2 * Math.sin(t * 4 + i), 1, 1, 1, ease(p, 0, .15) * (1 - ease(p, .6, 1)) * gone, 0, rnd(i + 2)); } };
  rags(false); flush(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  k.net(programs.him, { ...net, who: 0, ...ALL[0], ...him, pose: [0, y, size, 0] });
  for (const side of [0, 1]) k.net(programs.arm, { ...net, who: 2, ...ALL[2 + side], ...arms[side], pose: hung[side] });
  rags(true);
  // The ball, and what runs into it.
  const ball = since < 0 ? ease(t, GROW, GROW + .3) * (12 + 74 * grow) * (1 - .93 * draw_in) : 0;
  if (ball > 1) {
    for (let i = 0; i < 46; i++) { const p = (t * (1.1 + .5 * rnd(i)) + rnd(i + 1)) % 1, a = rnd(i + 2 + Math.floor(t * (1.1 + .5 * rnd(i)) + rnd(i + 1))) * 6.283 + p * 1.6, d = mix(ball * 1.1 + 170, ball * .5, p * p); k.bit(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, (12 + 20 * rnd(i + 3)) * (1 - .5 * p), a + .5, 1, 1, 1, ease(p, 0, .3) * (1 - ease(p, .85, 1)) * ease(t, GROW, GROW + .6) * gone, 0, rnd(i + 4)); }
    k.bit(at[0], at[1], ball / .62, 0, 1, 1, 1, gone, 4, .3);
    // From the hands to the ball it flashes, a new one every little while.
    for (let i = 0; i < 6; i++) { const now = Math.floor(t * 14 + i * .37), h = palms[i % 2]; if (rnd(now * 1.7 + i) > .25 + .35 * grow) continue; const a = rnd(now + i * 5) * 6.283, x = at[0] + Math.cos(a) * ball * .8, yy = at[1] + Math.sin(a) * ball * .8, l = Math.hypot(x - h[0], yy - h[1]); k.bit((x + h[0]) / 2, (yy + h[1]) / 2, l / 2, Math.atan2(yy - h[1], x - h[0]), 1, 1, 1, .9 * gone, 2, rnd(now + i)); }
  }
  // The eyes flare up when they open.
  const flare = bump(t, EYES - .04, EYES + .1, EYES + .16, EYES + .6); if (flare > .01) { const q = him["Q[0]"], h = [mix(MID[0], q[20], size) + 2, mix(MID[1], q[21], size) + y - 5]; for (const s of [-1, 1]) k.bit(h[0] + s * 21, h[1], 70 * flare, 0, .75, .9, 1, flare * gone, 3, 0); }
  // It lets go: flashes and rags of fire go out with the wave.
  if (since > 0 && since < 1.3) { for (let i = 0; i < 46; i++) { const life = .4 + .7 * rnd(i + 60); if (since > life) continue; const p = since / life, a = rnd(i + 61) * 6.283, d = 30 + 130 * rnd(i + 66) + 900 * slow(since, 1.1) * (.55 + .5 * rnd(i + 62)); k.bit(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, (14 + 48 * rnd(i + 63) ** 1.7) * (1 - .4 * p), a + 3.14, 1, 1, 1, (1 - ease(p, .55, 1)) * gone, i % 4 === 0 ? 2 : 0, rnd(i + 64)); } }
  flush(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const brace = .8 * grow * (1 - ease(t, 7, 8.8)) + hit(t, ERASE, 2.2), man = MAN.pose((l, j) => (l === 0 ? [.006, .008, .012][j] * Math.sin(t * 1.4 - j * .5) * env - [.004, .012, .02][j] * brace : l === 1 ? .018 * Math.sin(t * 1.4 - 1.4) * env - .05 * bump(t, .7, 1.3, 1.9, 2.6) - .03 * brace : .012 * Math.sin(t * 1.4 - 1) * env));
  k.net(programs.man, { ...net, who: 1, ...ALL[1], ...man, pose: [0, 0, 1, 0] });
  loose(true); flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.4, 1.5, { deep: true, kind: "bandpass", tone: [[0, 70], [1, 74]], loud: [[.1, .5], [.92, .5]], q: 6 }); wind(.4, 1.4, { kind: "bandpass", tone: [[0, 240], [1, 240]], loud: [[.1, .12], [.95, .12]], q: 9 });
  thud(DARK - .1, 82, 34, .7, .8); wind(DARK - .1, .5, { deep: true, kind: "lowpass", tone: [[0, 900], [1, 80]], loud: [[.1, .5]] }); wind(DARK + .3, 1.2, { deep: true, kind: "bandpass", tone: [[0, 60], [1, 110]], loud: [[.8, .3]], q: 4 });
  wind(EYES - .05, 1, { kind: "bandpass", tone: [[0, 900], [.12, 2600], [1, 1400]], loud: [[.08, .3], [.4, .08]], q: 7 }); thud(FIRE, 110, 45, .5, .6); wind(FIRE - .05, 1.6, { deep: true, kind: "lowpass", tone: [[0, 260], [.2, 1600], [1, 600]], loud: [[.15, .9], [.6, .4]] });
  wind(GROW, POINT - GROW, { deep: true, kind: "bandpass", tone: [[0, 70], [1, 210]], loud: [[.3, .5], [.95, 1.1]], q: 5 }); wind(GROW, POINT - GROW + .1, { kind: "bandpass", tone: [[0, 320], [1, 1500]], loud: [[.4, .1], [.97, .32]], q: 6 });
  for (let i = 0; i < 13; i++) wind(GROW + .3 + i * .135, .07, { kind: "highpass", tone: [[0, 2400 + 1600 * rnd(i)], [1, 1500]], loud: [[.2, .1 + .012 * i]], pan: [rnd(i) - .5, rnd(i + 1) - .5] });
  say(150, 4.3, .5, .85); wind(POINT - .15, .36, { kind: "bandpass", tone: [[0, 2600], [1, 200]], loud: [[.2, .3], [.8, .1]], q: 2 });
  thud(ERASE, 100, 24, 1.6, 1.2); wind(ERASE, 1.7, { deep: true, kind: "lowpass", tone: [[0, 3200], [.2, 1100], [1, 120]], loud: [[.03, 1.6], [.3, .6]] }); say(150, ERASE + .02, 1, .92);
  // Paper: a pencil that rubs, and then a brush.
  for (let i = 0; i < 6; i++) wind(ERASE + .5 + i * .13, .1, { kind: "bandpass", tone: [[0, 3000], [1, 3800]], loud: [[.5, .08]], q: 1.4, pan: [-.4 + i * .15, -.3 + i * .15] });
  wind(PAINT, 1.7, { kind: "bandpass", tone: [[0, 500], [.4, 1300], [1, 600]], loud: [[.25, .5], [.7, .2]], q: .9, pan: [0, .4] }); wind(PAINT + .1, 2.6, { deep: true, kind: "bandpass", tone: [[0, 60], [1, 74]], loud: [[.4, .5], [.8, .3]], q: 5 });
}

export const rocketMewtwo: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [150], net: [52, 60], programs: { land: LAND, him: figuresOf(FIG, "p=limb(p);", look("him"), HOW, HIM.glsl), man: figuresOf(FIG, "p=limb(p);", look("man"), HOW, MAN.glsl), arm: figuresOf(FIG, "p=limb(p);", look("him"), HOW, ARMS[0].glsl), bits: BITS }, paint, score };
