// Where Charizard comes from: in the middle of its movie, while it is down in the volcano, one follows the lava into the canyon under it. That is Charmander's card and Charmeleon's (151 168 and 169), by the same artist, one over the other. Charmander looks up, jumps, lands on the ledge as Charmeleon, and leaps on into the fire, out of which Charizard comes. The rest of the movie is as it was.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";

/** From when to when, what it stands in for (the time of the movie without it), and so how much longer it all is. */
const FROM = 2.42, LONG = 3.6, BACK = 3.3, TO = FROM + LONG, MORE = TO - BACK;
/** The canyon: Charmeleon's card as it is, Charmander's `DOWN` lower. The picture (flow.webp) goes from `TOP` to `END`. */
const DOWN = 680, TOP = 126, END = 872 + DOWN;
/* ---------- When, from its beginning ---------- */
const SEE = .6, JUMP = 1.98, LAND = 2.5, LEAP = 3.02, GONE = 3.32;
const LOW = [250, 542 + DOWN], HIGH = [430, 322];

/** The camera: into the crater; down along the lava; up again. The first and the last are the movie's own. */
const PIT = [152, 501, 84], between = (a: number[], b: number[], p: number) => { const w = a[2] * (b[2] / a[2]) ** p, f = (w - a[2]) / (b[2] - a[2]); return [Math.max(38 + w / 2, mix(a[0], b[0], f)), mix(a[1], b[1], f), w]; };
const canyon = path([[.3, 560, 210, 420], [SEE, 548, 300, 430], [.9, 470, 640, 500], [1.16, 318, 1010, 470], [1.38, 262, 1132, 372], [1.62, 256, 1146, 318], [JUMP, 262, 1120, 350], [2.2, 330, 780, 520], [LAND, 430, 262, 440], [2.72, 432, 236, 372], [LEAP, 440, 228, 392], [GONE, 560, 170, 420]]);

const LAND_: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D O; uniform vec2 res, vel; uniform vec3 cam; uniform float T, light, hot; uniform vec2 lamp;
${NOISE}
vec3 at(vec2 p){ return texture(O,vec2((clamp(p.x,31.,703.)-30.)/674.,(clamp(p.y,${TOP + 1}.,${END - 1}.)-${TOP}.)/${END - TOP}.)).rgb; }
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; vec3 c=vec3(0.); float fast=length(vel);
  if(fast>2.){ float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=at(p+vel*((float(i)+.5+j*.8)/9.-.5)); c/=9.; } else c=at(p);
  /* The lava runs, and all of it lights up when they burn. */
  float lava=smoothstep(.28,.5,min(c.r,c.g*1.25)-c.b)*smoothstep(.55,.8,c.r); float run=fb(vec2(p.x*.05,p.y*.045-T*1.9)); c=mix(c,mix(vec3(1.,.42,.1),vec3(1.,.93,.5),smoothstep(.35,.72,run)),lava*(.55+.4*hot)); 
  vec2 e=p-lamp; float l=exp(-dot(e,e)/30000.); c+=(c*.85+.05)*vec3(1.,.45,.15)*light*l;
  c+=((h1(floor(p*2.6))-.5)*.05+(h1(floor(p*1.3)+9.)-.5)*.035); o=vec4(c,1.); }`];
/** Charmander is 0 on the sheet, Charmeleon 1. The head nods round the neck, the tail swings from its root, the flame flickers. */
const FAM: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 pose; uniform vec2 squash; uniform float who, T, nod, tail; out vec2 u, b;
vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
void main(){ u=vec2((a.x+who)*.5,a.y); vec2 p=a*vec2(200.,190.); b=p;
  if(who<.5){ float t=smoothstep(112.,62.,p.x)*smoothstep(92.,112.,p.y+.7*max(0.,80.-p.x)); p=turn(p,vec2(112.,152.),t*(tail+.09*sin(T*4.6-p.x*.03))); float h=smoothstep(116.,92.,b.y)*smoothstep(78.,92.,b.x); p=turn(p,vec2(118.,112.),h*nod); }
  else { float t=smoothstep(130.,166.,p.x)*smoothstep(150.,120.,p.y); p=turn(p,vec2(136.,120.),t*(tail+.1*sin(T*4.6+p.y*.03))); float h=smoothstep(112.,84.,b.x)*smoothstep(136.,112.,b.y); p=turn(p,vec2(98.,104.),h*nod); }
  p-=vec2(100.,182.); p*=squash; p-=vec2(0.,-60.); p*=pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); p+=vec2(0.,-60.)*pose.z+pose.xy; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, b; out vec4 o; uniform sampler2D F; uniform float who, T, flare; uniform vec4 tint;
${NOISE}
void main(){ vec2 c0=who<.5?vec2(57.,102.):vec2(171.,52.), z=(b-c0)/vec2(26.,40.); float f=smoothstep(1.,.75,length(z)); vec2 q=u+f*(vec2(ns(b*.075+vec2(T*6.,0.)),ns(b*.06+vec2(T*6.,5.)))-.5)*vec2(.018,.05)*(1.+.5*flare);
  vec4 c=texture(F,q); if(c.a<.004) discard; c.rgb+=f*vec3(.2,.09,.02)*(.6+fb(vec2(T*9.,b.y*.05))+flare); c.rgb=mix(c.rgb,tint.rgb,tint.a); o=c; }`];
/** Fire all over the screen, flat, in the three colours it has on the card. `hole` is how much of it is gone, `slide` up to where it hangs. */
const FIRE: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform vec2 res; uniform float T, hole, slide, run_;
${NOISE}
void main(){ vec2 p=vec2((s.x-.5)*res.x/res.y,s.y); float n=fb(vec2(p.x*4.2,p.y*1.5-run_)), m=fb(vec2(p.x*9.,p.y*2.6-run_*1.7)+3.), v=n*.7+m*.3;
  float edge=slide+(ns(vec2(p.x*5.,run_*.8))-.5)*.34+(ns(vec2(p.x*15.,run_*1.5))-.5)*.12, in_=min(v-mix(.08,.8,hole),(edge-p.y)*.9); float e=fwidth(in_)*1.2; if(in_<-e) discard;
  float w=v+.25*smoothstep(.16,.0,in_)*-1.; vec3 c=w>.56?vec3(1.,.95,.66):w>.43?vec3(1.,.76,.24):w>.3?vec3(1.,.52,.15):vec3(.93,.31,.1); c+=(h1(floor(gl_FragCoord.xy*.5))-.5)*.05; o=vec4(c,smoothstep(-e,e,in_)); }`];
const SPARKS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o;
${NOISE}
void main(){ float a=1.; vec3 b=c.rgb;
  if(k.x<.5){ float e=max(abs(q.x),abs(q.y)); a=1.-smoothstep(1.-max(k.y,fwidth(e)*1.5),1.,e); }
  else if(k.x<1.5){ float r=length(q), g=h1(floor(w*2.4)); a=1.-smoothstep(.985-fwidth(r)*1.5,.985,r); float s=dot(q,vec2(.62,-.74))+(g-.5)*.3; b=mix(b,b*vec3(.9,.84,.86),smoothstep(.1,-.8,s+(g-.5)*.5)); a*=mix(1.,smoothstep(-1.,-.15,s),k.y); }
  else { float n=ns(vec2(q.x*2.2,q.y*1.1)+k.y*40.)-.5; vec2 e=vec2(q.x+n*.5,q.y); float wd=.62*sqrt(clamp((e.y+1.)*.5,0.,1.))*sqrt(clamp(1.-e.y,0.,1.)); a=1.-smoothstep(wd-.05,wd,abs(e.x)); }
  o=vec4(b*c.a*a,c.a*a); }`];
const HOT: [number, number, number][] = [[1, .94, .62], [1, .74, .27], [1, .5, .16], [.93, .3, .12]];

/** The two of them: x and y of the feet, how large, turned how far, how squashed. Going up it is a ball of fire, and in the middle of that it grows up. */
const GROWS = 2.24, jump = path([[JUMP, ...LOW, 1, 0], [2.08, 262, 1130, 1, 1.4], [GROWS, 330, 730, .92, 4.4], [2.38, 408, 316, 1, 6], [2.44, 430, 280, 1, 6.2], [LAND, ...HIGH, 1, Math.PI * 2], [LEAP, ...HIGH, 1, Math.PI * 2], [3.12, 468, 276, 1.02, Math.PI * 2 + .12], [GONE, 566, 40, 1.1, Math.PI * 2 + .5]]);
const where = (s: number) => jump(s);
function body(s: number) {
  const low = bump(s, JUMP - .24, JUMP - .05, JUMP - .02, JUMP + .06) + .9 * bump(s, LAND - .02, LAND + .05, LAND + .07, LAND + .28) + bump(s, LEAP - .2, LEAP - .04, LEAP, LEAP + .06), long = bump(s, JUMP, JUMP + .07, 2.2, 2.36) + bump(s, LEAP + .02, LEAP + .1, 3.4, 3.5);
  return { squash: [1 + .13 * low - .12 * long, 1 - .17 * low + .2 * long], who: s < GROWS ? 0 : 1, nod: s < GROWS ? -.13 * bump(s, 1.2, 1.5, 1.72, 1.86) + .12 * low : -.2 * bump(s, 2.62, 2.76, 2.94, 3.04) + .14 * low, tail: s < GROWS ? .24 * bump(s, 1.3, 1.6, 1.8, 1.95) - .2 * low : -.22 * low + .14 * bump(s, 2.6, 2.76, 2.94, 3.04), flare: 1.6 * bump(s, 1.5, 1.8, JUMP, 2.1) + 1.8 * bump(s, 2.58, 2.76, 3, 3.3), tint: .96 * bump(s, JUMP + .06, 2.16, 2.32, LAND - .02) + .8 * ease(s, LEAP + .08, GONE - .04) };
}
function scatter(k: Kit, s: number, front: boolean) {
  k.clear(); const [cx, cy, cw] = k.cam;
  // The clouds of Charmeleon's card, thick where the two cards meet, and the square lights that are on both.
  if (!front) for (let i = 0; i < 46; i++) { const y = 690 + 200 * rnd(i + 3), size = 26 + 52 * rnd(i + 4); k.bit(20 + 700 * ((i * .618) % 1) + 16 * Math.sin(s + i), y, size, 0, mix(.9, .8, (y - 690) / 200), mix(.83, .6, (y - 690) / 200), mix(.72, .52, (y - 690) / 200), .5, 1, .85); }
  for (let i = front ? 1 : 0; i < 90; i += 2) { const p = (s * (.12 + .16 * rnd(i)) + rnd(i + 1)) % 1; k.bit(cx + (rnd(i + 2) - .5) * cw * 1.1, cy + (.5 - p) * cw * 1.6, (1 + 1.9 * rnd(i + 5)) * (front ? 1.25 : 1), s * (rnd(i) - .5) * 4 + i, ...HOT[Math.floor(3.9 * rnd(i + 6))], .85 * Math.sin(p * Math.PI), 0, .06); }
  // From the flame on its tail.
  const [x, y] = where(s), sits = s < JUMP + .02 || (s > LAND && s < LEAP), tail = s < GROWS ? [-43, -92] : [71, -140];
  if (!front) for (let i = 0; i < 60; i++) { const born = 1 + 2.1 * rnd(i + 10), age = s - born; if (age < 0 || age > .6 || (born > JUMP - .05 && born < LAND) || !sits) continue; const p = age / .6; k.bit(x + tail[0] + (rnd(i + 11) - .5) * 26, y + tail[1] - 90 * age - 10 * rnd(i + 12), 1.4 + 2.6 * rnd(i + 13), age * 6 + i, ...HOT[Math.min(3, Math.floor(p * 4))], 1 - p, 0, .06); }
  // The fire it goes up in.
  for (const [a, b] of [[JUMP, LAND - .03], [LEAP, GONE]]) for (let i = front ? 1 : 0; i < 210; i += 2) { const born = a + (b - a) * (i / 210), age = s - born, life = .16 + .34 * rnd(i + 20); if (age < 0 || age > life) continue; const p = age / life, [u, v] = where(born), side = rnd(i + 21) - .5, big = i % 5 !== 0; k.bit(u + side * 66 * (.6 + p), v - 34 + 70 * age + 26 * (rnd(i + 22) - .5), big ? mix(34, 9, p) * (.6 + .7 * rnd(i + 23)) : 2.4 + 3 * rnd(i + 24), big ? side * 1.4 + (a === LEAP ? .4 : 0) + Math.PI : i + age * 7, ...HOT[Math.min(3, Math.floor(p * 3.6))], 1 - ease(p, .75, 1), big ? 2 : 0, big ? rnd(i + 25) : .06); }
  // Dust where it takes off and where it lands.
  for (const [at, [fx, fy], n] of [[JUMP, LOW, 34], [LAND, HIGH, 40], [LEAP, HIGH, 26]] as [number, number[], number][]) for (let i = front ? 1 : 0; i < n; i += 2) { const age = s - at, life = .45 + .35 * rnd(i + 30); if (age < 0 || age > life) continue; const p = age / life, a = rnd(i + 31) * Math.PI, d = 130 * (1 - Math.exp(-age * 5)) * (.4 + rnd(i + 32)); k.bit(fx + Math.cos(a) * d, fy + 2 - Math.sin(a) * d * .42, (9 + 19 * rnd(i + 33)) * ease(age, 0, .1) * (1 - ease(p, .4, 1)), 0, at === JUMP ? .93 : .9, at === JUMP ? .72 : .83, at === JUMP ? .64 : .74, .62, 1, .9); }

}
function show(k: Kit, s: number, before: Movie["paint"]) {
  const { gl, res } = k, { canyon: rock, family, flames, sparks } = k.programs, [kx, ky] = k.cam, own = k.shot(FROM + s), shakes = [kx - own[0], ky - own[1]], covered = s > .5 && s < GONE;
  if (!covered) { // Still, or again, the volcano from over it.
    const first = s < 1; const p = ease(s, GONE, LONG); k.cam = first ? between(k.shot(FROM), PIT, ease(s, 0, .5)) : between(PIT, k.shot(TO), p); before(k, first ? FROM + .12 * ease(s, 0, .36) : mix(BACK - .2, BACK, p));
  } else {
    const c = canyon(s), a = canyon(s - .012), b = canyon(s + .012), B = body(s), pose = where(s), wide = Math.min(c[2], 652, 1120 * res[0] / res[1]), half = wide / 2; k.cam = [clamp(c[0], 38 + half, 696 - half) + shakes[0], clamp(c[1], TOP + 6 + half * res[1] / res[0], END - 6 - half * res[1] / res[0]) + shakes[1], wide];
    const lamp = [pose[0], pose[1] - 90], light = .55 * bump(s, 1.5, 1.8, JUMP, 2.05) + 1.2 * bump(s, JUMP, JUMP + .1, LAND, LAND + .5) + .6 * bump(s, 2.6, 2.76, 3, 3.1) + 1.4 * ease(s, LEAP, LEAP + .12);
    gl.disable(gl.BLEND); k.quad(rock, { O: 6, res, cam: k.cam, T: s, vel: [(b[0] - a[0]) * .8, (b[1] - a[1]) * .8], light, lamp, hot: ease(s, 2.6, 3.2) }); gl.enable(gl.BLEND);
    scatter(k, s, false); k.bits(sparks);
    if (s < GONE + .02) k.net(family, { F: 5, res, cam: k.cam, T: s, pose, ...B, tint: [1, .8, .34, B.tint] });
    scatter(k, s, true); k.bits(sparks);
  }
  // Through the fire: it opens downwards to let one in, comes down again after the leap, and thins out over the crater.
  const hole = s < .5 ? 1 - clamp((s - .1) / .38) : s > GONE ? clamp((s - GONE) / (LONG - GONE + .06)) : 0, slide = s < .5 ? 2 : s < 1.1 ? mix(1.35, -.35, clamp((s - .5) / .42)) : s < 3 ? -1 : mix(-.35, 1.35, clamp((s - LEAP - .02) / (GONE - LEAP - .04))) + (s > GONE ? 1 : 0);
  if (hole < 1 && slide > -.34) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.quad(flames, { res, T: s, hole, slide, run_: s < 1 ? -s * 2.6 : s * 2.2 }); }
}
/** The movie with this in it. */
export function withFamily(movie: Movie): Movie {
  const own = (t: number) => (t < FROM ? t : t > TO ? t - MORE : t < FROM + 1 ? FROM : BACK);
  return {
    ...movie, end: movie.end + MORE, files: { ...movie.files, fam: 5, flow: 6 }, voices: [...movie.voices, 4, 5], programs: { ...movie.programs, canyon: LAND_, family: FAM, flames: FIRE, sparks: SPARKS },
    shots: (wide) => movie.shots(wide).map(([t, ...rest]) => [t > FROM ? t + MORE : t, ...rest]),
    quake: (t) => { const s = t - FROM; return s > 0 && s < LONG ? .35 * bump(s, .1, .3, .4, .8) + .5 * bump(s, JUMP, JUMP + .04, JUMP + .06, JUMP + .4) + .6 * bump(s, LAND, LAND + .03, LAND + .05, LAND + .4) + .55 * ease(s, LEAP, LONG) : movie.quake(own(t)); },
    paint: (k, t) => { const s = t - FROM; if (s > 0 && s < LONG) { const shot = k.shot; show(k, s, (kit, u) => { kit.shot = () => k.cam; movie.paint(kit, u); kit.shot = shot; }); return; } if (s <= 0) { movie.paint(k, t); return; } const shot = k.shot; k.shot = (u) => shot(u + MORE); movie.paint(k, t - MORE); k.shot = shot; },
    score: (s: Sounds) => {
      const later = (at: number) => (at >= 2.29 ? at + MORE : at); movie.score({ wind: (at, long, how) => s.wind(later(at), long, how), thud: (at, ...rest) => s.thud(later(at), ...rest), make: (at, ...rest) => s.make(later(at), ...rest), say: (who, at, ...rest) => s.say(who, later(at), ...rest) });
      const at = (x: number) => FROM + x; s.wind(at(0), 1.3, { deep: true, kind: "lowpass", tone: [[0, 200], [.3, 900], [1, 160]], loud: [[.3, 1.3], [.9, .1]] }); s.wind(at(.4), .95, { tone: [[0, 1300], [1, 320]], loud: [[.3, .34], [.9, .05]], pan: [.4, -.4] });
      s.say(4, at(1.32), .55, 1); s.wind(at(1.5), .5, { deep: true, kind: "lowpass", tone: [[0, 200], [1, 900]], loud: [[.9, .8]] }); s.thud(at(JUMP), 150, 60, .3, .6); s.wind(at(JUMP), .62, { deep: true, kind: "lowpass", tone: [[0, 700], [.5, 2400], [1, 500]], loud: [[.2, 1.4], [.8, .8]] }); s.wind(at(JUMP), .6, { tone: [[0, 400], [1, 2200]], loud: [[.7, .4]] });
      s.thud(at(LAND), 120, 44, .5, .9); s.say(5, at(LAND + .1), .7, 1); s.wind(at(LEAP), .8, { deep: true, kind: "lowpass", tone: [[0, 600], [.5, 2600], [1, 300]], loud: [[.25, 1.6], [.9, .4]] }); s.thud(at(LEAP), 140, 50, .4, .7);
    },
  };
}
