// Snom, Temporal Forces 168. The last cold hour of the night: it hangs under its branch and sways like jelly. A lump of snow comes down on its head. It bears it for a moment, shakes itself, and the powder flies: and just then the sun comes up through it all, through the icicles and through Snom.
// The wood, the branch, the icicles and Snom are the painting itself, taken apart; the lump is made of the snow on the branch.
import { BIT, bump, clamp, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, soften, spread } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 10.8;
const FALL = 2.95, HIT = 3.42, SHAKE = 4.95, RISE = 5.2;
const SUN = [66, 632], HAT = [258, 164];

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 372, 451, 389], [1.7, 360, 400, 345], [2.9, 345, 330, 325], [3.5, 335, 315, 300], [4.8, 330, 320, 290], [5.3, 340, 350, 325], [6.6, 362, 430, 384], [8.9, 372, 451, 389]], .32)
  : soften([[.95, 372, 330, 640], [1.7, 385, 325, 600], [2.8, 372, 262, 580], [3.4, 352, 222, 545], [4.7, 335, 236, 500], [5.3, 345, 262, 580], [6.5, 366, 320, 673], [8.9, 367, 340, 673]], .32));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);
const quake = (t: number) => .3 * hit(t, HIT, 7);

/* ---------- How it is drawn ---------- */
/* The hour: blue before the sun, and where its light has come to, day. */
const HOUR = `uniform float night, front;
vec3 hour(vec3 c, vec2 p){ float d=length((p-vec2(${SUN[0]}.,${SUN[1]}.))*vec2(1.,.9)), dark=night*smoothstep(front-190.,front+130.,d), edge=night*exp(-pow((d-front+20.)/120.,2.))*step(1.,front);
  float l=dot(c,vec3(.3,.55,.15)); vec3 n=mix(c,vec3(l),.3); n=mix(n*n*(1.6-.6*n),n,.35)*vec3(.40,.50,.70)+vec3(.004,.012,.03); return mix(c,n,dark)+c*vec3(.5,.3,.12)*edge; }`;
const LAND = landOf(CARD, 30, `${HOUR} uniform float glint, beam;`, `vec3 m=mask(p); vec3 a=hour(land(p),p);
  float b=(p.x*.9+p.y*.42-glint)/60.; a+=m.b*vec3(.55,.5,.5)*exp(-b*b);
  /* The sun itself, and its rays in the powder. */
  vec2 e=p-vec2(${SUN[0]}.,${SUN[1]}.); float r=length(e), g=atan(e.y,e.x); a+=beam*vec3(1.,.62,.34)*(.55*exp(-r/70.)+.2*exp(-r/260.)); float ray=ns(vec2(g*9.,T*.22))*.6+ns(vec2(g*23.+4.,T*.3))*.4; a+=beam*vec3(1.,.74,.5)*smoothstep(.45,.85,ray)*.3*exp(-r/420.)*smoothstep(20.,120.,r);
  a+=beam*m.b*vec3(.4,.24,.1)*exp(-r/420.); return a;`, "vec3(.07,.08,.13)");
/* Snom and the lump: pieces of one sheet. */
const PIECE: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot, squash; uniform vec3 cam; uniform vec4 sheet, part, pose, jelly; uniform float T, own; out vec2 u, w, l;
void main(){ u=(sheet.xy+a*sheet.zw)/vec2(1152.,1500.); vec2 p=part.xy+a*part.zw; l=p;
  if(own>.5){
    /* Along the branch, and away from it. It holds on up there; the farther from the branch, the more it gives. */
    vec2 dir=vec2(.829,.559), away=vec2(-.559,.829); float d=max(0.,dot(p-vec2(285.,166.),away)), h=clamp(d/250.,0.,1.3), s=dot(p-vec2(285.,166.),dir);
    p+=dir*(jelly.x*h*h+jelly.y*h*sin(T*37.-h*2.2)); p+=away*(jelly.z*h+jelly.w*sin(s*.028+T*7.)*h*h);
    float head=smoothstep(1.,.2,length((p-vec2(262.,190.))/vec2(130.,150.))); p.y+=squash.y*head;
  } else p=(p-foot)*squash+foot;
  p=(p-foot)*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, l; out vec4 o; uniform sampler2D H; uniform float T, alpha, own, glow, run;
${NOISE}
${HOUR}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(H,u); float a=c.a*alpha; if(a<.004) discard; vec3 b=hour(c.rgb,w);
  if(own>.5){ /* Its body is clear ice: the sun stands in it. The white of the face only grows warm. */
    float ice=smoothstep(.03,.16,c.b-c.r)*smoothstep(0.,40.,dot(l-vec2(360.,330.),vec2(.72,.69))+30.); float f=.5+.5*sin(l.x*.021+l.y*.034-T*1.7+1.6*sin(l.y*.017+T*.8)); b+=glow*ice*vec3(1.,.66,.42)*(.05+.2*f*f*(1.-.6*dot(c.rgb,vec3(.33)))); b+=glow*(1.-ice)*vec3(.05,.02,.0);
    float q=(l.x*.83+l.y*.56-run)/26.; b+=exp(-q*q)*(.05+.2*ice)*vec3(.9,.92,1.); }
  o=vec4(b,a); }`];
/* 0 a flake, near ones out of focus; 1 powder, a soft cloud with grain in it; 2 a glitter in the sun; 3 a crumb of snow. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o;
${NOISE}
${HOUR}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float r=length(q), a; vec3 b=hour(c.rgb,w);
  if(k.x>.5&&k.x<1.5||k.x>2.5) b=mix(b,c.rgb,.3); if(k.x<.5) a=1.-smoothstep(1.-k.y,1.,r);
  else if(k.x<1.5){ float n=ns(q*2.2+k.y*40.)*.6+ns(q*5.+k.y*70.)*.4; a=smoothstep(1.,.15,r+.55*(n-.5))*(.35+.65*n); a*=smoothstep(1.,.8,r); }
  else if(k.x<2.5){ vec2 s=abs(q); a=clamp(1.15-(s.x*s.y*60.+max(s.x,s.y)*1.15),0.,1.); b=c.rgb; }
  else { float t_=atan(q.y,q.x), e=r*(1.08+.07*sin(t_*2.+k.y*9.)+.05*sin(t_*5.+k.y*31.)); a=1.-smoothstep(.55,1.,e); b*=1.-.28*smoothstep(-.2,.8,q.y); }
  o=vec4(b,k.x>1.5&&k.x<2.5?.0:1.)*a*c.a; }`];

/* ---------- What it does ---------- */
/** How it hangs: along the branch, trembling, away from the branch, and how its spikes run after. */
function jelly(t: number, env: number) {
  const wind = env * (1 - .75 * bump(t, HIT - .1, HIT + .2, SHAKE - .2, SHAKE)), sway = wind * (9 * Math.sin(t * 1.75 - .6) + 3 * Math.sin(t * 3.1)), knock = hit(t, HIT, 3.2) * Math.sin((t - HIT) * 15), after = hit(t, SHAKE + .75, 2.1) * Math.sin((t - SHAKE - .75) * 11);
  const shake = bump(t, SHAKE, SHAKE + .18, SHAKE + .55, SHAKE + 1), gather = bump(t, SHAKE - .5, SHAKE - .08, SHAKE - .02, SHAKE + .14);
  return { along: sway + 9 * knock + 15 * after - 13 * gather, shake: 21 * shake, away: env * 3 * Math.sin(t * 2.3) + 10 * knock - 13 * gather + 7 * after, ripple: env * 1.6 + 3 * Math.abs(after), head: 15 * hit(t, HIT, 2.6) * Math.cos((t - HIT) * 13) + 7 * bump(t, HIT, HIT + .1, SHAKE - .1, SHAKE + .1), turn: env * .016 * Math.sin(t * 1.75) + .03 * knock + .05 * shake * Math.sin(t * 18.5) + .025 * after };
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot);
  const night = ease(t, .7, 1.7) * (1 - ease(t, RISE + 2.2, RISE + 2.6)), front = t > RISE ? 1300 * ease(t, RISE, RISE + 2.3) ** 1.25 : -400, beam = bump(t, RISE, RISE + .9, RISE + 2.2, END - 1.6), hour = { night, front };
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...hour, beam, glint: t < 3 ? -100 + 900 * ease(t, 1.3, 3) : t > HIT && t < SHAKE ? -100 + 900 * ease(t, HIT, HIT + .9) : t > RISE + 1 ? -100 + 900 * ease(t, RISE + 1, RISE + 2.6) : -900 });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const j = jelly(t, env), him = { H: 3, res, cam, T: t, ...hour };
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  k.net(programs.piece, { ...him, sheet: [0, 0, 1152, 1194], part: [196, 142, 384, 398], foot: [440, 270], squash: [1, j.head], pose: [440, 270, 1, j.turn], jelly: [j.along, j.shake, j.away, j.ripple], own: 1, alpha: 1 - whole, glow: bump(t, RISE + .7, RISE + 1.6, RISE + 2.6, END - 1.7), run: t < 3 ? 250 + 480 * ease(t, 1.5, 2.9) : t > RISE + .9 ? 250 + 480 * ease(t, RISE + .9, RISE + 2.4) : -900 });
  // The lump: it falls, sits there, and goes to pieces.
  if (t > FALL && t < SHAKE + .3) {
    const fell = clamp((t - FALL) / (HIT - FALL)), sits = t > HIT, y = sits ? HAT[1] + j.head * .8 : mix(-30, HAT[1], fell * fell), flat = sits ? .24 * hit(t, HIT, 4) * Math.cos((t - HIT) * 13) + .1 : -.06, tilt = sits ? -.12 + j.turn * 2 + .05 * Math.sin(t * 5) * ease(t, HIT, HIT + .5) : -.5 + .38 * fell, off = ease(t, SHAKE + .06, SHAKE + .26);
    k.net(programs.piece, { ...him, sheet: [0, 1197, 450, 300], part: [-58, -62, 116, 77], foot: [0, 0], squash: [1 + flat, 1 - flat], pose: [HAT[0] + (sits ? j.along * .25 : 0) + (t > SHAKE ? 9 * Math.sin(t * 37) * ease(t, SHAKE, SHAKE + .1) : 0), y - off * 26, 1 + off * .25, tilt], jelly: [0, 0, 0, 0], own: 0, alpha: 1 - off, glow: 0, run: -900 });
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  k.clear(); const tall = cam[2] * res[1] / res[0], big = cam[2] / 500, gone = 1 - whole;
  // A trickle from the branch before it comes, crumbs when it lands.
  for (let i = 0; i < 22; i++) { const age = t - (FALL - .75 + rnd(i) * .8); if (age > 0 && age < 1.1) k.bit(HAT[0] - 18 + 46 * rnd(i + 5) + 8 * Math.sin(age * 5 + i), 40 + 260 * age * age * (.8 + .5 * rnd(i + 2)), 1.6 + 2.6 * rnd(i + 3), 0, .93, .92, .97, 1 - ease(age, .8, 1.1), 3, rnd(i)); }
  for (let i = 0; i < 34; i++) { const age = t - HIT; if (age < 0 || age > 1) break; const a = Math.PI * (1 + rnd(i)), v = 50 + 130 * rnd(i + 1); k.bit(HAT[0] + Math.cos(a) * (34 + v * age), HAT[1] + 4 + Math.sin(a) * v * age * .8 + 260 * age * age, 2 + 4 * rnd(i + 2), 0, .93, .92, .97, 1 - ease(age, .55, 1), 3, rnd(i)); }
  // The powder: thrown off all round it, held up by the air, glittering once the sun is in it.
  const drag = (age: number, how: number) => (1 - Math.exp(-age * how)) / how;
  for (let i = 0; i < 70; i++) { const age = t - SHAKE - .05 - .6 * rnd(i + 11), life = 1.5 + 1.3 * rnd(i + 4); if (age < 0 || age > life) continue; const a = rnd(i) * 6.283, v = 230 + 420 * rnd(i + 1), far = drag(age, 2.6) * v, p = age / life; k.bit(290 + 60 * (rnd(i + 7) - .5) + Math.cos(a) * far + 14 * age, 230 + 90 * (rnd(i + 8) - .5) + Math.sin(a) * far * .72 + 16 * age * age, 26 + 74 * Math.sqrt(p) * (.6 + .6 * rnd(i + 2)), i * 2.4 + t * .15, .97, .94, .97, .62 * ease(p, 0, .08) * (1 - p) ** 1.3 * gone, 1, rnd(i + 3)); }
  for (let i = 0; i < 90; i++) { const age = t - SHAKE - .02 - .5 * rnd(i + 21), life = .7 + .8 * rnd(i + 6); if (age < 0 || age > life) continue; const a = rnd(i + 50) * 6.283, v = 260 + 620 * rnd(i + 1), far = drag(age, 2.2) * v; k.bit(280 + Math.cos(a) * (50 + far), 215 + Math.sin(a) * (50 + far) * .8 + 230 * age * age, 1.6 + 4.6 * rnd(i + 2) ** 2, 0, .96, .95, .99, 1 - ease(age, life * .6, life), 3, rnd(i)); }
  const dust = bump(t, SHAKE + .35, RISE + 1.2, END - 2.6, END - 1.2);
  if (dust > .01) for (let i = 0; i < 230; i++) { const near = rnd(i + 3), fall = (t * (.025 + .05 * near) + rnd(i + 9)) % 1, x = 30 + ((rnd(i) + t * .012 * (1 + near) + .012 * Math.sin(t * .9 + i)) % 1) * 674, y = 30 + fall * 842, on = Math.max(0, Math.sin(t * (2.6 + 2.4 * rnd(i + 5)) + i * 1.7)) ** 5, lit = ease(front, Math.hypot(x - SUN[0], y - SUN[1]) - 60, Math.hypot(x - SUN[0], y - SUN[1]) + 120), edge = bump(fall, 0, .06, .92, 1); if (on * lit > .03) k.bit(x, y, 3 + 7 * near * (.5 + .5 * on), 0, 1, .88 + .1 * rnd(i + 6), .74 + .24 * rnd(i + 7), dust * on * lit * edge, 2, 0); }
  // It snows a little all the time, as on the card.
  for (let i = 0; i < 70; i++) { const near = rnd(i + 3) ** 2, fall = (t * (.05 + .13 * near) + rnd(i)) % 1, x = cam[0] + (((rnd(i + 1) + t * .02 * (1 + near) + .02 * Math.sin(t * 1.1 + i)) % 1) - .5) * cam[2] * 1.12; k.bit(x, cam[1] + (fall - .5) * tall * 1.12, (1.1 + 6.5 * near) * big, 0, .98, .96, 1, env * (.75 - .5 * near), 0, .45 + .5 * near); }
  k.set(programs.bits, hour); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.6, 4.4, { kind: "bandpass", tone: [[0, 320], [.4, 620], [1, 380]], loud: [[.25, .22], [.7, .16]], q: .8, pan: [-.5, .4] }); say(872, 1.25, .45, 1.2);
  wind(FALL - .7, .9, { kind: "highpass", tone: [[0, 3200], [1, 2200]], loud: [[.3, .08], [.8, .16]], pan: [-.2, -.2] });
  thud(HIT, 120, 58, .22, .5); wind(HIT, .3, { kind: "bandpass", tone: [[0, 1500], [1, 600]], loud: [[.08, .5], [.5, .16]], q: .8, pan: [-.2, -.2] }); say(872, HIT + .3, .5, 1.35);
  for (let i = 0; i < 9; i++) wind(SHAKE + i * .085, .1, { kind: "bandpass", tone: [[0, 1900 - i * 90], [1, 900]], loud: [[.15, .34 - i * .025], [.6, .1]], q: 1, pan: [i % 2 ? .4 : -.4, i % 2 ? -.4 : .4] });
  wind(SHAKE + .1, 2.8, { kind: "highpass", tone: [[0, 1800], [.4, 3600], [1, 5200]], loud: [[.08, .4], [.35, .16], [.8, .05]], pan: [-.3, .3] }); wind(RISE, 3.6, { deep: true, kind: "lowpass", tone: [[0, 160], [.5, 520], [1, 220]], loud: [[.35, .4], [.8, .2]] }); say(872, RISE + 1.5, .75, 1.05);
}

export const snomBranch: Movie = spread({ end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [872], net: [26, 26], programs: { land: LAND, piece: PIECE, bits: BITS }, paint, score }, 1.5);
