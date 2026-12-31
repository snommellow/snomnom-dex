// Mega Lucario ex, Mega Evolution 179. The paint of its aura has gone back into it. Latios dives past, Venusaur comes for it out of the sky; Lucario draws back its fist, and hits: the whole aura bursts out of it, red and blue, stroke by stroke, exactly as it is painted on the card, and Venusaur goes flying.
// The city, the four fighters and the paint are the painting itself, taken apart.
import { BIT, bump, clamp, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, soften } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11;
const DIVE = 1.55, COMES = 2.5, DRAW = 3.5, PUNCH = 4.75, FIST = [152, 330];

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 372, 451, 389], [1.7, 440, 480, 330], [2.5, 430, 400, 320], [3.4, 330, 350, 290], [4.5, 245, 350, 250], [4.95, 290, 370, 330], [6.2, 340, 420, 380], [9.1, 372, 451, 389]], .28)
  : soften([[.95, 372, 400, 660], [1.7, 430, 480, 540], [2.5, 440, 360, 540], [3.4, 350, 325, 560], [4.5, 285, 300, 500], [4.95, 350, 300, 660], [6.2, 366, 360, 673], [9.1, 367, 440, 673]], .28));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => 1.1 * hit(t, PUNCH, 3.6) + .2 * bump(t, DRAW + .3, PUNCH - .2, PUNCH - .05, PUNCH);

/* ---------- How it is drawn ---------- */
const TINT = `uniform float calm, blaze; vec3 tint(vec3 c){ float l=dot(c,vec3(.3,.55,.15)); return mix(c,mix(vec3(l),c,.7)*vec3(.5,.56,.74),calm)+blaze*c*.25; }`;
const LAND = landOf(CARD, 30, `${TINT} uniform float rush;`, `vec2 q=p; vec3 a; vec2 e=p-vec2(${FIST[0]}.,${FIST[1]}.);
  /* While it draws back and when it hits, the city rushes away from the fist. */
  if(abs(rush)>.002){ a=vec3(0.); float j=h1(gl_FragCoord.xy); for(int i=0;i<9;i++) a+=texture(L,inLand(p-e*rush*((float(i)+j)/9.))).rgb; a/=9.; } else a=land(q);
  return tint(a);`, "vec3(.1,.12,.17)");
/* Anybody: a piece of the sheet on a net. \`who\` 0 is Lucario, whose body gives where it moves; the lower left of it stays on the card. */
const PART = `uniform vec4 fist, head, sway; uniform float who;
vec2 bend(vec2 p, float T){
  float w=smoothstep(1.,.12,length((p-vec2(148.,335.))/vec2(165.,215.)))*smoothstep(560.,430.,p.y); vec2 c=vec2(150.,360.); vec2 g=p;
  p+=w*((g-c)*fist.z+fist.xy); { vec2 o=(g-vec2(250.,455.))*w; p+=fist.w*vec2(-o.y,o.x); }
  float h=smoothstep(255.,330.,g.x)*smoothstep(500.,415.,g.y)*(1.-smoothstep(.0,1.,w)); vec2 n=g-vec2(335.,430.); p+=h*(head.z*vec2(-n.y,n.x)+head.xy);
  float arm=smoothstep(380.,520.,g.x)*smoothstep(520.,470.,g.y)*smoothstep(365.,395.,g.y); p+=arm*vec2(head.w*.4,head.w);
  /* The black tassels stream behind, the legs hang. */
  float tail=smoothstep(330.,215.,g.y)*smoothstep(200.,250.,g.x)*smoothstep(292.,270.,g.x)+smoothstep(110.,40.,g.x)*smoothstep(280.,215.,g.y); p+=tail*vec2(sway.x*sin(T*5.2+g.y*.03),sway.x*1.3*sin(T*4.3+g.x*.035));
  float leg=smoothstep(640.,830.,g.y)*smoothstep(80.,110.,g.x)*step(g.x,240.); p.x+=leg*sway.y; float knee=smoothstep(275.,370.,g.x)*smoothstep(575.,650.,g.y); p+=knee*vec2(sway.z,sway.w); return p; }`;
const WHO: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot; uniform vec3 cam; uniform vec4 sheet, part, pose, wing; uniform float T; out vec2 u, w; ${PART}
void main(){ u=(sheet.xy+a*sheet.zw)/vec2(1684.,1464.); vec2 p=part.xy+a*part.zw;
  if(who<.5) p=bend(p,T);
  else if(who<1.5){ /* Venusaur: the flower and the leaves nod after the body. */ float up=smoothstep(255.,110.,p.y); p.x+=up*wing.x; p.y+=up*wing.y*(p.x-550.)*.01; float paw=smoothstep(470.,410.,p.x)*smoothstep(200.,230.,p.y); p.y+=paw*wing.z; }
  else { /* Latios: its wings beat a little. */ float l=smoothstep(490.,410.,p.x)*smoothstep(660.,560.,p.y), r=smoothstep(540.,600.,p.x); p+=l*vec2(wing.x,-wing.x*.4)+r*vec2(-wing.y*.3,wing.y); }
  p-=foot; p*=pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+foot+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D H; uniform float alpha, T, near; uniform vec2 glow;
${TINT}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(H,u); if(near>.5){ vec2 d=vec2(1.6)/vec2(1684.,1464.)*near; c=(c+texture(H,u+d)+texture(H,u-d)+texture(H,u+vec2(d.x,-d.y))+texture(H,u+vec2(-d.x,d.y)))/5.; }
  float a=c.a*alpha; if(a<.004) discard; vec3 b=tint(c.rgb); float r=length(w-vec2(${FIST[0]}.,${FIST[1]}.)); b+=(vec3(.05,.42,.95)*glow.x+vec3(.95,.1,.06)*glow.y)*exp(-r*r/14000.)*(.25+c.rgb); o=vec4(b,a); }`];
/* The paint. It lies over them all and gives where Lucario gives. \`out_\` is how far it has come out, \`flow\` lets red and blue change places along it. */
const AURA: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform float T; out vec2 u, w; ${PART}
void main(){ vec2 p=vec2(30.,30.)+a*vec2(674.,842.); u=a; p=bend(p,T); w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F, M; uniform float ink, out_, flow, alpha, T, blaze;
${NOISE}
float at(vec2 p, float n){ return texture(F,vec2(p.x,(clamp(p.y,.001,.999)+n)/3.)).r; }
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float d=at(u,2.)*360.; vec2 q=u*vec2(674.,842.); float ang=atan(q.y-300.,q.x-122.);
  /* Each bristle comes to its end at its own time. */
  float hair=ns(vec2(ang*46.,3.))*.65+ns(vec2(ang*15.,9.))*.35, front=out_*470.-34.+(hair-.5)*110.*smoothstep(1.02,.6,out_); float a=at(u,0.)*smoothstep(front+7.,front-7.,d); if(a<.01) discard;
  float m=at(u,1.); float wave=.5+.5*sin(d*.021-T*6.5); m=mix(m,wave,flow); m=smoothstep(.1,.9,m);
  vec3 b=mix(vec3(0.,.655,.93),vec3(.935,.04,.115),m)+vec3(.16,.02,.1)*(m*(1.-m)*2.); b+=blaze*.3+.55*exp(-pow((d-front)/26.,2.))*step(out_,.98); a*=1.-texture(M,u).r*smoothstep(0.,.05,ink*1.12-w.y/1024.-.035*ns(w*.05)); o=vec4(b,a*alpha); }`];
/* 0 a splinter of glass, 1 a stroke of paint that flies by itself, 2 the ring, 3 a speck of light. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; ${NOISE}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float a=0.; vec3 b=c.rgb;
  if(k.x<.5){ vec2 s=q; s.x+=s.y*(k.y-.5); float e=max(abs(s.x)*2.6+abs(s.y)*.9,abs(s.y)); a=smoothstep(1.,.86,e); float f=step(0.,s.x+.12*s.y); b=mix(vec3(.42,.6,.78),vec3(.93,.98,1.),f); b=mix(vec3(.2,.34,.52),b,smoothstep(.98,.76,e)); }
  else if(k.x<1.5){ float t=q.x*.5+.5, y=(q.y+.12*sin(t*2.4+k.y*6.)*(.5+k.y))*3.4, hair=ns(vec2(q.y*26.+k.y*90.,k.y*7.)), tip=smoothstep(0.,.5,t)*smoothstep(1.02,.62+.38*hair,t), w_=.95*tip*(.72+.28*ns(vec2(q.y*9.,k.y*50.))); a=smoothstep(w_,w_-.1,abs(y))*step(.02,tip); a*=1.-smoothstep(.62,.7,ns(vec2(q.y*34.+k.y*60.,t*1.5)))*smoothstep(.4,.9,t); }
  else if(k.x<2.5){ float r=length(q), g=atan(q.y,q.x), h=ns(vec2(g*7.+20.,k.y*20.)), f=ns(vec2(g*2.2+20.+k.y*9.,2.)), w_=.055*h*smoothstep(.3,.6,f)+.004; a=smoothstep(w_,w_*.6,abs(r-.88-.03*h)); }
  else { float r=length(q); a=exp(-r*r*5.)*smoothstep(1.,.7,r); }
  o=vec4(b,k.x>2.5?0.:1.)*a*c.a; }`];

/* ---------- What they do ---------- */
/** Where everything of Lucario is. */
function lucario(t: number, env: number) {
  const back = bump(t, DRAW, DRAW + .8, PUNCH - .1, PUNCH + .02), out = t > PUNCH ? ease(t, PUNCH - .03, PUNCH + .1) * (1 - ease(t, PUNCH + .55, PUNCH + 1.7)) : 0, after = hit(t, PUNCH + .1, 2.4) * Math.sin((t - PUNCH - .1) * 12), tense = back * Math.sin(t * 55) * .8, wind = Math.sin(t * 2.1) * env;
  return { fist: [-26 * back + 34 * out + tense + 3 * wind, 34 * back - 20 * out + 3 * Math.sin(t * 1.7) * env + 4 * after, -.2 * back + .62 * out + .03 * after, -.1 * back + .07 * out], head: [6 * wind - 9 * back + 12 * out, 2 * Math.sin(t * 2.6) * env + 7 * back - 5 * out, .035 * wind + .1 * back - .1 * out + .03 * after, 7 * Math.sin(t * 2.4 + 1) * env - 16 * back + 20 * out], sway: [env * (5 + 5 * out), env * 8 * Math.sin(t * 2.2) - 12 * back + 16 * out, env * 3 * Math.sin(t * 2.4) + 8 * out, env * 4 * Math.sin(t * 2.4 + .6) - 9 * back + 5 * out] };
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot);
  const calm = bump(t, .8, 1.6, PUNCH - .02, PUNCH + .1) * .62 + .3 * bump(t, DRAW, DRAW + .7, PUNCH - .04, PUNCH + .04), blaze = 1.1 * hit(t, PUNCH, 6), tint = { calm, blaze }, j = lucario(t, env), charge = bump(t, DRAW - .1, PUNCH - .3, PUNCH + .3, PUNCH + 1.1);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...tint, rush: -.05 * bump(t, DRAW, DRAW + .9, PUNCH - .1, PUNCH) + .24 * hit(t, PUNCH, 4.2) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const gone = 1 - whole, him = { H: 3, res, cam, T: t, ...tint, glow: [0, 0], near: 0, alpha: gone, fist: [0, 0, 0, 0], head: [0, 0, 0, 0], sway: [0, 0, 0, 0], wing: [0, 0, 0, 0] };
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  // Latios: from close by, over the camera, down to where it is painted; and there it glides on the spot.
  const d = ease(t, DIVE, DIVE + 1.5), far = t < DIVE - .3 ? 0 : 1 - (1 - d) ** 1, early = t < DIVE - .28 ? ease(t, .5, DIVE - .3) : 0, r = 1 - far;
  const lx = t < DIVE - .28 ? 190 * early ** 2 : -330 * r, ly = t < DIVE - .28 ? 260 * early ** 2 : -560 * r, ls = t < DIVE - .28 ? 1 : 1 + 1.5 * r * r;
  if (t < DIVE - .28 || t > DIVE) k.net(programs.who, { ...him, who: 2, sheet: [1070, 590, 410, 510], part: [400, 525, 205, 255], foot: [510, 680], pose: [lx + 4 * Math.sin(t * 1.5) * env, ly + 5 * Math.sin(t * 1.9 + 1) * env, ls, .05 * Math.sin(t * 1.3) * env - .3 * r * (t > DIVE ? 1 : 0)], wing: [7 * Math.sin(t * 4.2) * env, 8 * Math.sin(t * 4.2 + .4) * env, 0, 0], near: 2 * r * (t > DIVE ? 1 : 0) });
  // Venusaur: it goes up, comes down on it, and is thrown back.
  const up = bump(t, 1, COMES - .1, COMES, COMES + 1.1), on = bump(t, COMES, PUNCH - .15, PUNCH, PUNCH + .22), fly = t > PUNCH ? bump(t, PUNCH + .02, PUNCH + .5, PUNCH + .8, PUNCH + 2.3) : 0, whirl = hit(t, PUNCH, 1.5) * Math.sin((t - PUNCH) * 8);
  const vx = 40 * up - 128 * on + 62 * fly + 4 * Math.sin(t * 1.4) * env, vy = -92 * up + 34 * on - 58 * fly + 6 * Math.sin(t * 1.8) * env;
  k.net(programs.who, { ...him, who: 1, sheet: [1070, 0, 610, 580], part: [395, 95, 305, 290], foot: [545, 260], pose: [vx, vy, 1 - .16 * up + .34 * on - .2 * fly, .05 * Math.sin(t * 1.3) * env - .12 * on + .28 * fly + .1 * whirl], wing: [7 * Math.sin(t * 2.6) * env - 14 * on + 24 * whirl, 5 * Math.sin(t * 2.2) * env + 8 * whirl, 7 * Math.sin(t * 3) * env - 22 * on + 12 * fly, 0] });
  k.net(programs.who, { ...him, ...j, who: 0, sheet: [0, 0, 1064, 1460], part: [28, 120, 532, 730], foot: [0, 0], pose: [0, 0, 1, 0], glow: [charge * (.55 + .3 * Math.sin(t * 17)), charge * (.45 + .3 * Math.sin(t * 17 + 2.4))] });
  // The paint draws back into it at first, and comes out again with the blow.
  const out = t < 3 ? 1.12 - 1.05 * ease(t, .75, 1.7) : t < PUNCH ? .07 : .07 + 1.05 * (1 - (1 - clamp((t - PUNCH) / .85)) ** 2.4), flow = bump(t, PUNCH, PUNCH + .2, PUNCH + 1.6, PUNCH + 3.2) + .8 * bump(t, .75, 1.2, PUNCH - .2, PUNCH);
  k.net(programs.aura, { F: 5, M: 1, ink, res, cam, T: t, ...j, who: 0, out_: out, flow: Math.min(1, flow), alpha: gone, blaze: .5 * blaze });
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  k.clear(); const F = [FIST[0] + j.fist[0], FIST[1] + j.fist[1]], BLUE = [0, .655, .93], RED = [.935, .04, .115];
  // Paint is drawn into the fist, faster and faster.
  for (let i = 0; i < 90; i++) { const life = .5 + .35 * rnd(i + 4), age = (t + rnd(i) * life) % life, born = t - age; if (born < DRAW - .25 || born > PUNCH - .25) continue; const p = age / life, a = rnd(i + Math.floor(born / life) * 7) * 6.283, far_ = (130 + 210 * rnd(i + 2)) * (1 - p * p), b = a + .9 * (1 - p) + 1.2 * p, x = F[0] + Math.cos(b) * far_, y = F[1] + Math.sin(b) * far_ * .9, [cr, cg, cb] = i % 2 ? BLUE : RED; k.bit(x, y, (26 + 34 * rnd(i + 3)) * (.35 + .65 * Math.sin(Math.PI * Math.min(1, p * 1.05))), b + .5, cr, cg, cb, bump(p, 0, .2, .85, 1), 1, rnd(i + 9)); }
  // The blow: two rings, strokes in every direction, and the windows of the city.
  const age = t - PUNCH;
  if (age > 0 && age < 1) { const [x, y] = [F[0] + 20, F[1] - 30]; for (const [d_, c_] of [[0, BLUE], [.07, RED], [.15, [1, 1, 1]]] as const) if (age > d_) k.bit(x, y, 60 + 640 * slow(age - d_, 2.6), age, c_[0], c_[1], c_[2], .95 * (1 - ease(age, .3 + d_, .85)), 2, d_ * 5); }
  if (age > 0 && age < 1.3) for (let i = 0; i < 70; i++) { const a = i / 70 * 6.283 + .2 * rnd(i), v = 900 + 1500 * rnd(i + 1), far_ = 60 + slow(age, 3.4) * v, life = .45 + .7 * rnd(i + 6), [cr, cg, cb] = i % 2 ? BLUE : RED; if (age < life) k.bit(F[0] + Math.cos(a) * far_, F[1] + Math.sin(a) * far_, (40 + 95 * rnd(i + 3)) * (1 - .4 * age / life), a + Math.PI, cr, cg, cb, 1 - ease(age, life * .6, life), 1, rnd(i + 2)); }
  if (age > 0) for (let i = 0; i < 110; i++) { const a = rnd(i + 7) * 6.283, v = 200 + 700 * rnd(i + 8), far_ = 20 + 90 * rnd(i + 14) + slow(age, 1.7) * v, life = 1.6 + 2.2 * rnd(i + 9); if (age > life) continue; const near = rnd(i + 12); k.bit(F[0] + 80 + Math.cos(a) * far_, F[1] + 40 + Math.sin(a) * far_ + 34 * age * age, 3.5 + 11 * near ** 3, a + age * (1.5 + 3 * rnd(i + 3)) * Math.exp(-age * .5), 1, 1, 1, (1 - ease(age, life * .6, life)) * gone, 0, rnd(i + 5)); }
  // The splinters that are in the picture anyway glitter now and then, and the sparks at Zapdos.
  for (let i = 0; i < 26; i++) { const s = Math.max(0, Math.sin(t * 2.4 + i * 2.1)) ** 9 * env * gone; if (s > .04) k.bit(375 + 300 * rnd(i + 30), 480 + 330 * rnd(i + 31), 4 + 7 * s, 0, .8, .93, 1, s * .8, 3, 0); }
  k.set(programs.bits, {}); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.7, 1.1, { kind: "highpass", tone: [[0, 3600], [1, 1400]], loud: [[.4, .14], [.9, .05]] });
  wind(DIVE - .1, 1.5, { kind: "bandpass", tone: [[0, 500], [.45, 2100], [1, 420]], loud: [[.4, .55], [.7, .2]], q: .8, pan: [-.6, .5] });
  say(3, COMES + .15, .55, .82); wind(COMES, 1.9, { deep: true, kind: "lowpass", tone: [[0, 180], [.8, 520], [1, 300]], loud: [[.7, .4], [.95, .2]], pan: [.5, .1] });
  wind(DRAW, PUNCH - DRAW, { kind: "bandpass", tone: [[0, 260], [.7, 1100], [1, 3000]], loud: [[.6, .3], [.97, .6]], q: 1.1, pan: [.2, -.3] }); say(448, PUNCH - .28, 1, .92);
  thud(PUNCH, 90, 26, .7, 1); thud(PUNCH + .04, 210, 60, .2, .5); wind(PUNCH, .5, { kind: "lowpass", tone: [[0, 5200], [1, 300]], loud: [[.03, 1], [.4, .3]] }); wind(PUNCH + .05, 2.2, { kind: "highpass", tone: [[0, 2600], [.4, 5200], [1, 6400]], loud: [[.06, .34], [.4, .12], [.8, .04]], pan: [-.3, .5] });
  wind(PUNCH + .3, 2.6, { deep: true, kind: "lowpass", tone: [[0, 420], [1, 110]], loud: [[.1, .5], [.6, .16]] });
}

export const megaLucario: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, paint: 5 }, voices: [3, 448], net: [44, 52], programs: { land: LAND, who: WHO, aura: AURA, bits: BITS }, paint, score };
