// Mega Gengar ex, Ascended Heroes 284. It grins and sinks into the marbled colours; for a moment only its three eyes and the grin are left on them, then those go out too. The colours turn round the place where it was. One hand comes up, then the other, and then it bursts out at you, far too big, and the colours fly off it.
// The colours, the body, the hands and the face are the painting itself; the colours flow along their own strokes.
import { BIT, bump, clamp, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, soften } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11.4;
const SINK = 1.05, FACE = 3.45, LEFT = 4.0, RIGHT = 4.5, BURST = 5.35;

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.9, 372, 451, 389], [2.6, 325, 372, 285], [3.4, 325, 372, 270], [4.3, 367, 430, 375], [5.2, 367, 400, 340], [5.7, 367, 430, 388], [7.4, 367, 451, 389], [9.5, 372, 451, 389]], .32)
  : soften([[.9, 372, 380, 660], [2.6, 330, 345, 450], [3.4, 325, 350, 430], [4.3, 367, 420, 640], [5.2, 367, 372, 590], [5.65, 367, 300, 673], [7.4, 367, 330, 673], [9.5, 367, 400, 673]], .32));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .14) : 0);
const quake = (t: number) => .16 * hit(t, LEFT + .12, 6) + .2 * hit(t, RIGHT + .12, 6) + .45 * hit(t, BURST, 3.6);

/* ---------- How it is drawn ---------- */
const GLOOM = `uniform float night, front; const vec2 PIT=vec2(320.,440.);
vec3 gloom(vec3 c, vec2 p){ float d=length((p-PIT)*vec2(1.,1.2)), k=night*(1.-(1.-smoothstep(front-60.,front+70.,d))*step(1.,front)); vec3 n=c*c*vec3(.6,.4,.8)+c*vec3(.1,.04,.16)+vec3(.02,.0,.045); n*=mix(.45,1.15,smoothstep(40.,420.,d)); return mix(c,n,k)+vec3(1.,.25,.75)*c*1.3*night*exp(-pow((d-front)/42.,2.))*step(1.,front); }`;
/* The colours flow: the same painting, carried along by a stream, in two layers that take turns. */
const LAND = landOf(CARD, 30, `${GLOOM} uniform float flow, whirl, blow; uniform vec4 drops[4];
vec2 stream(vec2 p){ vec2 q=p*.011; float e=.35, a=ns(q+vec2(0.,e))-ns(q-vec2(0.,e)), b=ns(q+vec2(e,0.))-ns(q-vec2(e,0.)); return vec2(a,-b); }
vec3 paint_(vec2 p){ vec2 q=p; vec2 d=p-PIT; float r=length(d*vec2(1.,1.25)); for(int i=0;i<4;i++){ vec2 e=(p-drops[i].xy)*vec2(1.,1.5); float s=length(e)+1., f=drops[i].z; q+=e/s*drops[i].w*exp(-pow((s-f)/30.,2.))*sin((s-f)*.13); }
  if(whirl!=0.){ float a=whirl*exp(-r*r/52000.); vec2 g=q-PIT; q=PIT+vec2(g.x*cos(a)-g.y*sin(a),g.x*sin(a)+g.y*cos(a)); } q-=normalize(d+.01)*30.*blow*exp(-pow((r-front)/70.,2.));
  if(flow<=0.) return land(q); vec2 v=stream(p)*vec2(1.3,.9)*flow; float a=fract(T*.42), b=fract(T*.42+.5); return mix(land(q-v*(a-.5)*74.),land(q-v*(b-.5)*74.),abs(a-.5)*2.); }`,
  `return gloom(paint_(p),p);`, "vec3(.2,.05,.25)");
const SHEET = [1710, 850];
/* `who`: 0 its body, 1 the left hand, 2 the right hand, 3 its face alone, on the colours. */
const WHO: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot; uniform vec3 cam; uniform vec4 sheet, part, pose; uniform float T, who, live, grab, lids; out vec2 u, w, own;
void main(){ u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0]}.,${SHEET[1]}.); vec2 p=part.xy+a*part.zw, g=p; own=p;
  if(who<.5||who>2.5){ /* The spikes on its back wave like smoke; the head breathes. */ float s=smoothstep(330.,560.,g.x)*smoothstep(420.,250.,g.y)+smoothstep(210.,80.,g.y); p+=s*live*vec2(5.*sin(T*2.3-g.y*.02),7.*sin(T*2.6-g.x*.018)); p.y+=live*3.*sin(T*1.5); if(who>2.5) p.y=mix(g.y<330.?292.:g.y<385.?354.:g.y,p.y,g.y<385.?lids:1.); }
  else { vec2 d=g-foot; float up=smoothstep(10.,-170.,d.y); p.x+=up*(live*6.*sin(T*2.1+who*2.)+grab*26.*(who<1.5?1.:-1.)*up); p.y+=up*(live*3.*sin(T*2.7+g.x*.03)+abs(grab)*16.*up); }
  p-=foot; float r=pose.w; p*=pose.z; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+foot+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H, M; uniform float alpha, T, who, pool, eyes;
${NOISE}
${GLOOM}
/* Where the colours close over it. */
float level(float x){ return mix(mix(468.,404.,smoothstep(300.,440.,x)),350.,smoothstep(440.,610.,x)); }
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(H,u); float a=c.a*alpha; if(a<.004) discard; float f=texture(M,(own-30.)/vec2(674.,842.)).g; vec3 b=c.rgb;
  if(who>2.5){ a*=smoothstep(.3,.75,f); b=c.rgb*1.12+c.rgb*c.rgb*.25; }
  else { float at=who<.5?level(w.x):who<1.5?620.-.38*(w.x-90.):474.-.3*(w.x-420.), n=9.*(ns(vec2(w.x*.05,T*1.6))-.5)+4.*sin(w.x*.06+T*3.); float d=w.y-at-n; a*=mix(1.,smoothstep(5.,-3.,d),pool);
    vec3 g=mix(gloom(b,w),b,.42); float rim=pool*exp(-pow((d+5.)/9.,2.)); b=mix(g,b*1.1,max(eyes*f,0.)); b=mix(b,vec3(1.,.16,.66),rim*.75*(1.-f)); }
  if(a<.004) discard; o=vec4(b,a); }`];
/* 0 a drop of colour, thick, with its lighter rim; 1 a glint; 2 a ring on the colours; 3 a soft light. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; ${NOISE}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float a=0., r=length(q), add=1.; vec3 b=c.rgb;
  if(k.x<.5){ vec2 s=q; s.y*=s.y<0.?.72+.0*k.y:1.25; s.x*=1.5+.9*max(0.,-q.y); s+=.22*(vec2(ns(q*2.2+k.y*31.),ns(q*2.2+k.y*57.+9.))-.5); float e=length(s); a=smoothstep(.86,.78,e); b=mix(c.rgb,c.rgb*.42+vec3(.08,.0,.12),smoothstep(.5,.62,length(s-vec2(.1,.12)))); b=mix(b,min(vec3(1.),c.rgb*1.3+.25),smoothstep(.24,.16,length(s+vec2(.22,.2)))); }
  else if(k.x<1.5){ vec2 s=abs(q); a=clamp(1.15-(s.x*s.y*70.+max(s.x,s.y)*1.15),0.,1.); add=0.; }
  else if(k.x<2.5){ vec2 s=q*vec2(1.,1.9); vec2 g=normalize(q+.0001); float e=length(s)+.3*(ns(g*1.6+k.y*13.)-.5)+.1*(ns(g*5.+k.y*5.)-.5), l=ns(g*2.6+k.y*7.+3.); a=smoothstep(.02+.06*l,.0,abs(e-.76))*smoothstep(.25,.6,l); }
  else { a=pow(max(0.,1.-r),2.); add=0.; }
  o=vec4(b,add)*a*c.a; }`];

/* ---------- What it does ---------- */
const BODY = { sheet: [0, 0, 940, 850], part: [205, 60, 470, 425], foot: [380, 420] }, HAND = [{ sheet: [950, 0, 370, 640], part: [60, 310, 185, 320], foot: [150, 560] }, { sheet: [1325, 0, 380, 510], part: [415, 225, 190, 255], foot: [500, 450] }];
const INKS = [[.98, .88, .2], [.93, .12, .14], [.72, .9, .16], [.45, .2, .72], [.98, .14, .62], [.62, .55, .9]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole;
  const night = ease(t, .9, 2.1) * (1 - ease(t, BURST + 1.4, BURST + 1.65)), front = t > BURST ? 1 + 900 * ease(t, BURST, BURST + 1.55) : 0, gloom = { night, front };
  const ring = (x: number, y: number, at: number, far: number, much: number) => (t > at ? [x, y, far * slow(t - at, 1.3), much * ease(t, at, at + .2) * (1 - ease(t, at + .5, at + 1.9))] : [x, y, 0, 0]);
  const drops = [t < FACE ? ring(310, 455, SINK + .8, 330, 13) : ring(310, 455, BURST - .06, 520, 20), ring(150, 575, LEFT, 260, 13), ring(500, 460, RIGHT, 260, 14), ring(320, 430, FACE - .35, 300, 10)];
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...gloom, flow: env * (1 + .8 * night), whirl: 1.5 * bump(t, SINK + .3, BURST - .3, BURST - .05, BURST + 1.5), blow: t > BURST ? 1 - ease(t, BURST + .8, BURST + 1.5) : 0, drops: drops.flat() });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const how = { H: 3, M: 1, res, cam, T: t, ...gloom, live: env, grab: 0, lids: 1, alpha: gone, pool: 0, eyes: 0 };
  const under = ease(t, SINK, SINK + 1.35), age = t - BURST;
  // Out of the colours: too big, then back to its size, with a sway that dies down.
  const out = age > 0 ? ease(t, BURST - .02, BURST + .3) : 0, over = age > 0 ? .42 * out * (1 - ease(t, BURST + .3, BURST + 1.75)) + .04 * Math.sin(age * 5) * Math.exp(-age * 1.3) * out : 0;
  const pool = bump(t, SINK - .3, SINK + .1, BURST + .12, BURST + .5);
  const body = () => { if (t < BURST) { if (under < 1) k.net(programs.who, { ...how, who: 0, ...BODY, pose: [-8 * under, 420 * under, 1 - .04 * under, .1 * under], pool, eyes: night }); } else k.net(programs.who, { ...how, who: 0, ...BODY, pose: [-6 * over, 330 * (1 - out) + 26 * over, 1 + over, -.16 * over + .12 * (1 - out)], pool, eyes: 1 - ease(t, BURST + .5, BURST + 1.6) }); };
  body();
  // The hands: down with it, then up, one after the other, and hold on.
  HAND.forEach((h, i) => { const up = i ? RIGHT : LEFT, down = ease(t, SINK + .1 + .15 * i, SINK + 1.05 + .15 * i), rise = ease(t, up, up + .32), high = 1 - down + rise, more = .16 * hit(t, up + .1, 3) + (age > 0 ? .5 * over : 0); if (high < .01) return;
    k.net(programs.who, { ...how, who: 1 + i, ...h, pose: [(i ? 40 : -30) * over, 300 * (1 - Math.min(1, high)) - 22 * hit(t, up + .1, 4), 1 + more, (i ? .1 : -.1) * hit(t, up + .1, 2.4)], pool: bump(t, SINK - .3, SINK + .1, BURST + .1, BURST + .5), grab: bump(t, up + .3, up + .65, BURST - .1, BURST + .2) + .25 * bump(t, .3, .7, SINK + .1, SINK + .5), eyes: 0 }); });
  // Only its face, for a moment.
  const face = bump(t, SINK + .7, SINK + 1.2, FACE - .3, FACE); if (face > .01) { const lids = 1 - .92 * bump(t, 2.72, 2.8, 2.82, 2.93) - .9 * ease(t, FACE - .3, FACE - .05); k.net(programs.who, { ...how, who: 3, ...BODY, pose: [9 * Math.sin((t - SINK) * 1.5) * face, 6 * Math.sin((t - SINK) * 2.3) * face + 14 * ease(t, FACE - .4, FACE), 1 + .05 * ease(t, SINK + 1, FACE), .05 * Math.sin((t - SINK) * 1.7) * face], lids, alpha: face * gone }); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.clear();
  // Rings on the colours.
  const rings = (x: number, y: number, at: number, size: number) => { for (let i = 0; i < 3; i++) { const g = t - at - i * .22; if (g > 0 && g < 1.5) k.bit(x, y, 30 + size * slow(g, 1.4), 0, ...(INKS[i ? 5 : 4] as [number, number, number]), .75 * ease(g, 0, .15) * (1 - ease(g, .5, 1.5)), 2, (i * .37 + at) % 1); } };
  rings(310, 462, SINK + .75, 190); rings(320, 440, FACE - .2, 130); rings(150, 580, LEFT, 150); rings(500, 465, RIGHT, 160);
  // Drops of colour, thrown up.
  const splash = (x: number, y: number, at: number, n: number, v: number, seed: number) => { for (let i = 0; i < n; i++) { const j = seed + i * 7, g = t - at - .12 * rnd(j), life = .8 + .9 * rnd(j + 1); if (g < 0 || g > life) continue; const a = -1.5708 + (rnd(j + 2) - .5) * 2.7, s = v * (.45 + .75 * rnd(j + 3)), vx = Math.cos(a) * s, vy = Math.sin(a) * s, px = x + (n > 50 ? 400 : 90) * (rnd(j + 4) - .5) + vx * g, py = y + vy * g + 420 * g * g, c = INKS[(i + seed) % 6]; k.bit(px, py, (5 + 13 * rnd(j + 5) ** 2) * (v > 500 ? 1.5 : 1) * ease(g, 0, .1) * (1 - ease(g, life * .7, life)), Math.atan2(vy + 840 * g, vx) - 1.5708, c[0], c[1], c[2], gone, 0, rnd(j + 6)); } };
  splash(150, 570, LEFT + .05, 22, 330, 3); splash(500, 455, RIGHT + .05, 24, 340, 40); splash(340, 490, BURST, 80, 640, 90); splash(310, 460, SINK + .75, 12, 210, 200);
  if (age > 0 && age < 1.2) k.bit(320, 380, 420 * ease(age, 0, .25), 0, 1, .3, .8, .5 * ease(age, 0, .1) * (1 - ease(age, .15, 1.1)), 3, 0);
  // A glint on the grin.
  [[2.35, 1], [7.35, 1.2]].forEach(([at, s]) => { const on = bump(t, at, at + .16, at + .2, at + .6); if (on > .01) k.bit(338, 392, 46 * s * on, (t - at) * .8, 1, 1, 1, on, 1, 0); });
  // Slow bubbles that rise out of the colours.
  for (let i = 0; i < 22; i++) { const p = (rnd(i) + t * .11 * (1 + rnd(i + 1))) % 1, x = 60 + 620 * rnd(i + 2) + 10 * Math.sin(t * 1.4 + i), y = mix(860, 180, p) + 40 * (rnd(i + 3) - .5), c = INKS[i % 6]; k.bit(x, y, 3 + 5 * rnd(i + 4), 0, c[0], c[1], c[2], bump(p, 0, .1, .8, 1) * env * .9 * gone, 0, rnd(i + 5)); }
  k.set(programs.bits, {}); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  say(94, .75, .45, .82); wind(SINK, 1.7, { deep: true, kind: "lowpass", tone: [[0, 900], [.6, 260], [1, 130]], loud: [[.3, .5], [.8, .2]] });
  wind(2.2, 3.1, { kind: "bandpass", tone: [[0, 260], [.5, 420], [1, 1100]], loud: [[.4, .2], [.95, .36]], q: 1.1, pan: [-.5, .5] });
  thud(LEFT + .1, 90, 40, .28, .5); wind(LEFT, .6, { kind: "lowpass", tone: [[0, 1500], [1, 240]], loud: [[.2, .5], [.6, .12]], pan: [-.6, -.3] });
  thud(RIGHT + .1, 84, 36, .3, .55); wind(RIGHT, .6, { kind: "lowpass", tone: [[0, 1500], [1, 240]], loud: [[.2, .5], [.6, .12]], pan: [.6, .3] });
  thud(BURST, 110, 32, .6, .8); wind(BURST - .1, 1.9, { deep: true, kind: "lowpass", tone: [[0, 500], [.15, 2600], [1, 180]], loud: [[.1, .85], [.4, .35]], pan: [0, 0] }); wind(BURST + .1, 1.8, { kind: "highpass", tone: [[0, 2600], [1, 5200]], loud: [[.08, .2], [.4, .07]], pan: [-.4, .4] }); say(94, BURST + .15, 1, .72);
}

export const megaGengar: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [94], net: [44, 44], programs: { land: LAND, who: WHO, bits: BITS }, paint, score };
