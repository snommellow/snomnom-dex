// Charizard ex, Obsidian Flames 223. Charizard terastallizes: the colour runs out of the picture, spears of crystal grow in from its edges and shut it away, and all that is left is a light in there that beats. Then it breaks out: the spears fly, the colour comes back like light through a prism, the wings go up and the neck goes back, and it breathes fire that is cut like glass.
// The spears are filled with the silver crystal of the painting, and the fire with the orange of its own neck.
import { BIT, bump, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, soften, quicker, roomier } from "./hand";
import { limbs } from "./limbs";
import { figuresOf, softly, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2, HEART = [360, 500], MOUTH = [312, 318];
/* ---------- When ---------- */
const GREY = 1, SHUT = 2.2, BEATS = [2.42, 2.98, 3.42], BURST = 3.78, FIRE = 5, STAR = 7.35;
const PICTURE: Figure = { sheet: [0, 0, 1348, 1684], part: [30, 30, 674, 842], foot: [0, 0] };

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 360, 420, 370], [SHUT, 360, 470, 330], [3.4, 360, 480, 262], [BURST, 360, 474, 280], [4.4, 362, 400, 390], [FIRE, 330, 360, 330], [6.4, 326, 362, 340], [STAR, 352, 220, 350], [7.95, 356, 280, 372], [8.9, 366, 440, 390], [9.3, 366, 440, 390]], .2)
  : soften([[.95, 362, 360, 560], [SHUT, 362, 440, 520], [3.4, 360, 474, 400], [BURST, 360, 468, 420], [4.4, 364, 340, 640], [FIRE, 336, 330, 560], [6.4, 332, 326, 580], [STAR, 354, 160, 540], [7.95, 360, 236, 600], [8.9, 367, 330, 655], [9.3, 367, 330, 655]], .2));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const roars = (t: number) => bump(t, FIRE - .04, FIRE + .16, 6.15, 6.6);
const quake = (t: number) => BEATS.reduce((sum, at, i) => sum + (.12 + .08 * i) * hit(t, at, 6), 0) + 1.5 * hit(t, BURST, 3.2) + .42 * roars(t) * (.7 + .3 * Math.sin(t * 9));

/* ---------- The body: the whole painting bends, and what is far from it stays ---------- */
const JOINTS = 39, BODY_ = limbs([
  { way: [[360, 720, 100], [360, 570, 95], [372, 470, 62]] },
  { way: [[388, 430, 42], [394, 345, 38], [366, 284, 36], [300, 280, 30]], on: [0, 2], front: 3 },
  { way: [[352, 330, 22], [326, 388, 20]], on: [1, 2], front: 4 },
  { way: [[292, 462, 26], [222, 372, 26], [232, 268, 24], [150, 150, 46], [66, 60, 40]], on: [0, 2], front: 2 },
  { way: [[226, 282, 30], [120, 306, 50], [52, 318, 28]], on: [3, 2] }, { way: [[222, 384, 28], [170, 440, 42], [134, 470, 24]], on: [3, 1] },
  { way: [[440, 462, 26], [512, 372, 26], [484, 272, 24], [590, 150, 46], [674, 60, 40]], on: [0, 2], front: 2 },
  { way: [[492, 282, 30], [600, 300, 50], [668, 340, 28]], on: [6, 2] }, { way: [[512, 388, 28], [540, 436, 42], [558, 458, 24]], on: [6, 1] },
  { way: [[282, 490, 28], [218, 572, 26], [150, 545, 24], [112, 508, 22]], on: [0, 2], front: 3 }, { way: [[438, 490, 28], [505, 576, 26], [562, 556, 22], [600, 512, 24]], on: [0, 2], front: 3 },
]);
const SPECTRUM = "vec3 prism(float x){ return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67))); }";
const LAND = landOf(CARD, 30, "", "return land(p);", "vec3(.1,.09,.13)");
const WHOLE = figuresOf([1348, 1684], "p=mix(p,limb(p),beside(p));", `
  float l=dot(b,vec3(.3,.55,.15)), most=max(b.r,max(b.g,b.b)), least=min(b.r,min(b.g,b.b)), pale=smoothstep(.24,.08,most-least)*smoothstep(.45,.85,l); vec2 h=w-vec2(${HEART}); float d=length(h*vec2(1.,.86))+(ns(vec2(atan(h.y,h.x)*7.,2.))-.5)*90.;
  /* Without its colour: stone, cold and dark. */
  float awake=smoothstep(wave.x+3.,wave.x-3.,d); vec3 stone=vec3(.05,.05,.08)+vec3(.62,.66,.78)*l*mix(.95,.5,wave.y); b=mix(stone,b,awake);
  /* Where the colour comes back the light breaks into all of its colours. */
  float rim=exp(-abs(d-wave.x)/26.)*wave.z; b=mix(b,(prism(d*.011-T)*.75+.3)*(.45+.7*l),min(rim*.85,1.));
  b+=pale*awake*live*(prism(w.x*.0065+w.y*.004-T*.42)-.38)*(.13+.4*wave.w);
  /* The light in there, and what the fire lights. */
  float in_=ember*exp(-dot(h,h)/16000.); b=mix(b,(l*.9+.28)*vec3(1.35,.74,.26),min(in_*1.1,.92)); vec2 f=w-vec2(${MOUTH}); b=mix(b,b*vec3(1.12,.86,.58)+vec3(.05,.015,0.),burn*.8*exp(-dot(f,f)/60000.));
  /* The crown. */
  vec2 s=(w-vec2(350.,95.)); float crown=smoothstep(170.,60.,length(s*vec2(.8,1.)))*smoothstep(.1,.3,most-least); b+=b*crown*glint*(.5+.9*smoothstep(.3,0.,abs(fract(atan(s.y,s.x)*1.6-T*.9)-.5)));`, `uniform vec4 wave; uniform float ember, burn, glint; ${SPECTRUM}`, `${BODY_.glsl}\n${softly(JOINTS)}`);

/* ---------- The spears: x, y, which way and how long; how wide, a number of its own, how bright, and how much of it is there ---------- */
const MOST = 54, SPEARS: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 G[${MOST}], K[${MOST}]; out vec2 q, w; flat out vec4 k; flat out vec2 long_;
void main(){ vec4 g=G[gl_InstanceID]; k=K[gl_InstanceID]; q=vec2(a.x*.5+.5,a.y); long_=vec2(g.w,k.x); vec2 d=vec2(cos(g.z),sin(g.z)); w=g.xy+d*q.x*g.w+vec2(-d.y,d.x)*q.y*k.x*.5; vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=k.w<=0.||g.w<=1.?vec4(3.,3.,0,1):vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; flat in vec4 k; flat in vec2 long_; out vec4 o; uniform sampler2D L; uniform float T, ember, veil;
${NOISE}
${SPECTRUM}
vec2 fold(vec2 p){ return 1.-abs(mod(p,2.)-1.); }
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float r=h1(vec2(k.y,1.)), r2=h1(vec2(k.y,2.)), wide=q.x<.22+.2*r?mix(.62,1.,q.x/(.22+.2*r)):(1.-q.x)/(.78-.2*r), v=q.y, half_=long_.y*.5, e=(wide-abs(v))*half_*.93, f=max(fwidth(q.y)*half_,.4); if(e<0.) discard;
  /* Three faces, each with another piece of the painted crystal in it. */
  float ridge=(r-.5)*.7*wide, side=step(ridge,v), cut=step(.55+.2*r2+v*.18*(r-.5),q.x); int n=int(floor(r2*4.)); vec4 at=n==0?vec4(56.,392.,112.,70.):n==1?vec4(582.,398.,108.,74.):n==2?vec4(560.,768.,126.,88.):vec4(86.,770.,110.,84.);
  vec2 z=vec2(q.x*long_.x*.42+side*37.+cut*61.,v*half_*.9+side*23.)/at.zw+r; vec3 c=texture(L,(at.xy+fold(z)*at.zw-30.)/vec2(674.,842.)).rgb; float l=dot(c,vec3(.3,.55,.15));
  c=mix(vec3(l),c,.8)*mix(.62,1.08,side)*mix(1.,1.22,cut)*(.62+.5*k.z); c+=(prism(q.x*1.3+r*3.+T*.12)-.45)*.12*l;
  float dist=length(w-vec2(${HEART})); float lum=dot(c,vec3(.3,.55,.15)); c*=.84; c=mix(c,(lum*.8+.24)*vec3(1.4,.72,.24),min(ember*1.25*exp(-dist*dist/30000.),.94));
  float line=smoothstep(1.4+f,1.4,e), mid=smoothstep(1.1+f,.7,abs(v-ridge)*half_)*step(q.x,.94), tip=smoothstep(1.+f,.6,abs(q.x-.55-.2*r2-v*.18*(r-.5))*long_.x)*.6; c=mix(c,vec3(.96,.97,1.),max(mid*.8,tip)); c=mix(c,vec3(.07,.06,.1),line);
  o=vec4(c,k.w*smoothstep(0.,f,e)); }`];
interface Spear { x: number; y: number; dir: number; long: number; wide: number; at: number; seed: number; light: number }
const ALL: Spear[] = Array.from({ length: MOST }, (_, i) => {
  const ring = i < 30 ? 0 : 1, n = ring ? 24 : 30, a = ((i - 30 * ring + .7 * rnd(i)) / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), out = Math.min(352 / Math.max(Math.abs(c), .01), (s < 0 ? 482 : 384) / Math.max(Math.abs(s), .01)) + 26, x = 366 + c * out, y = HEART[1] + 4 + s * out, tx = HEART[0] + (rnd(i + 60) - .5) * 90 - c * 8, ty = HEART[1] + (rnd(i + 90) - .5) * 100 - s * 10, far = Math.hypot(tx - x, ty - y);
  return { x, y, dir: Math.atan2(ty - y, tx - x) + (rnd(i + 120) - .5) * .16, long: far * (ring ? .62 + .3 * rnd(i + 150) : .84 + .18 * rnd(i + 150)), wide: (ring ? 74 : 104) + 52 * rnd(i + 180), at: GREY + .12 + .5 * rnd(i + 210) + (ring ? .22 : 0), seed: i + 1, light: rnd(i + 240) };
});

/* ---------- Fire cut like glass: every facet is a piece of its neck ---------- */
const LICKS = 26, FLAME: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 box; out vec2 p; void main(){ p=mix(box.xy,box.zw,a*.5+.5); vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D L; uniform float T, alpha, many; uniform vec4 B[${LICKS}];
${NOISE}
void main(){ if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard;
  /* The facets run along with it, and the edge of the fire is the edge of whole facets. */
  vec2 g=(p+vec2(T*250.,-T*22.))/vec2(50.,19.), b=floor(g), who=b, at=vec2(0.); float m=9e9, m2=9e9; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=b+vec2(i,j), s=c+.1+.8*vec2(h1(c),h1(c+31.)), d=g-s; d=vec2(d.x*.8+d.y*.45,d.y); float l=dot(d,d); if(l<m){ m2=m; m=l; who=c; at=s; } else if(l<m2) m2=l; }
  vec2 q=mix(p,at*vec2(50.,19.)-vec2(T*250.,-T*22.),.8); float d=1e4; for(int i=0;i<${LICKS};i++){ if(float(i)>=many) break; vec4 c=B[i]; float e=length((q-c.xy)*vec2(.86,1.))-c.z, h=clamp(.5+.5*(d-e)/16.,0.,1.); d=mix(d,e,h)-16.*h*(1.-h); } if(d>0.) discard;
  float tilt=(h1(who+21.)-.5)*2.2, cutline=dot(g-at,vec2(sin(tilt),cos(tilt))), half2=step(0.,cutline); who+=half2*vec2(71.,13.); float r=h1(who+3.), heat=clamp(-d/46.,0.,1.), edge=min((sqrt(m2)-sqrt(m))*26.,abs(cutline)*24.+.8); vec3 c=texture(L,(vec2(384.,318.)+vec2(h1(who+5.)*34.,h1(who+9.)*132.)-30.+(p-q)*.4)/vec2(674.,842.)).rgb;
  c=mix(c*vec3(1.12,.95,.8),vec3(1.,.86,.42),heat*(.35+.5*r)); c=mix(c,vec3(1.,.98,.86),smoothstep(.72,1.,heat)*step(.4,r)); c*=mix(vec3(.93,.5,.42),vec3(1.14,1.08,1.),smoothstep(.0,.5,h1(who+17.)+heat*.35)); c=mix(c,mix(vec3(.62,.12,.1),vec3(1.,.75,.4),heat),smoothstep(1.9,.7,edge)*.75);
  o=vec4(c,alpha); }`];

/* ---------- What flies about: 0 a chip of crystal with two faces, 1 the thin white star of the painting ---------- */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float a=0.; vec3 b=c.rgb;
  if(k.x<.5){ vec2 z=vec2(q.x/max(abs(k.y),.2),q.y); float e=1.-abs(z.x)*2.1-abs(z.y+z.x*.25), f=fwidth(e); a=smoothstep(0.,f,e); b*=z.x<.06?.62:1.12; b=mix(b,vec3(.98),smoothstep(.1+f,.04,abs(z.x-.06))*.7); b=mix(b,vec3(.08,.07,.12),smoothstep(.16+f,.1,e)*.8); }
  else { vec2 z=abs(q); float r=length(q), x=min(z.x,z.y), y=max(z.x,z.y), g=abs(z.x-z.y)*.7071; a=max(smoothstep(.022,.004,x)*(1.-y),smoothstep(.02,.004,g)*(1.-smoothstep(.1,.5,r))*.8); a=max(a,smoothstep(.13,.02,r)); a=max(a,exp(-r*9.)*.4); }
  o=vec4(b,1.)*a*c.a; }`];
const TINTS = [[.95, .97, 1], [1, .55, .3], [.35, .8, .85], [.95, .4, .65], [1, .85, .45], [.55, .5, .95], [.9, .92, .96]];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), since = t - BURST, roar = roars(t), beats = BEATS.reduce((sum, at) => sum + bump(t, at - .05, at + .05, at + .08, at + .42), 0);
  const ember = t < BURST ? (.5 * beats + .16) * ease(t, 1.7, SHUT) + .5 * ease(t, BURST - .22, BURST) : .9 * (1 - ease(t, BURST, BURST + .9)), up = ease(t, BURST, BURST + .3) * (1 - ease(t, 4.45, FIRE));
  const flap = t < BURST ? .035 * Math.sin(t * 1.7) * env * (1 - ease(t, 1.2, SHUT)) - .05 * ease(t, SHUT, BURST) : .1 * up + (.045 * Math.sin((t - BURST) * 3.1) + .02 * roar * Math.sin(t * 15)) * env - .07 * roar, neck = .06 * Math.sin(t * 1.5) * env * (t < BURST ? 1 - ease(t, 1.2, SHUT) : 1) - .1 * ease(t, SHUT, BURST) * (1 - ease(t, BURST, BURST + .2)) + .15 * bump(t, 4.35, FIRE - .12, FIRE - .08, FIRE + .12) - .1 * roar;
  const bend = BODY_.pose((l, j, s) => {
    const sway = Math.sin(t * 2.2 - s * 1.6) * env * (t < SHUT + .2 ? 1 - ease(t, 1.2, SHUT) : ease(t, BURST, BURST + .5));
    switch (l) {
      case 0: return (j ? .5 : 1) * .014 * sway - .012 * roar;
      case 1: return neck * [.55, .6, .9][j] + .012 * sway;
      case 2: return -.16 * roar - .1 * up + .015 * sway;
      case 3: return flap * [1, .5, .8, .5][j] + .012 * sway; case 6: return -flap * [1, .5, .8, .5][j] - .012 * sway;
      case 4: case 5: return .05 * Math.sin(t * 3.1 - s * 2) * env * (up + .3) - flap * .6; case 7: case 8: return -.05 * Math.sin(t * 3.1 - s * 2) * env * (up + .3) + flap * .6;
      case 9: return [.09, .12, .1][j] * up + .025 * sway + .05 * roar; default: return -[.09, .12, .1][j] * up - .025 * sway - .05 * roar;
    }
  });
  const wave = t < BURST ? [mix(760, -60, ease(t, GREY, SHUT - .15)), ease(t, SHUT - .5, SHUT), .35 * bump(t, GREY, GREY + .2, 1.7, SHUT - .1), 0] : [30 + 900 * slow(since, 1.15), 1 - ease(since, .3, 1), 1 - ease(since, .5, 1.1), .16 * bump(t, BURST + .2, BURST + .7, 4.8, 5.6) + bump(t, STAR - .2, STAR + .2, 8, 9)];
  k.net(programs.body, { H: 0, M: 1, res, cam, T: t, ink, ...PICTURE, pose: [0, 0, 1, 0], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, 1, 1, .1 * hit(t, BURST, 9)], live: env, who: 0, open: 0, alpha: gone, ...bend, wave, ember, burn: roar * (.85 + .15 * Math.sin(t * 31)), glint: bump(t, STAR - .3, STAR + .15, 7.9, 8.7) + .6 * bump(t, BURST, BURST + .2, 4.2, 4.8) });
  // The spears grow, tremble with every beat, and fly.
  if (t > GREY && since < .75) {
    const G: number[] = [], K: number[] = []; for (const [i, s] of ALL.entries()) {
      const grown = ease(t, s.at, s.at + .62) ** .8, off = Math.max(0, since - .06 * rnd(i + 300)), far = 1250 * off + 900 * off * off, shake = beats * 2.4 * Math.sin(t * 60 + i), c = Math.cos(s.dir), n = Math.sin(s.dir), back = bump(t, BURST - .22, BURST - .03, BURST, BURST + .04) * 12 + beats * (16 + 26 * rnd(i + 360)) * ease(t, SHUT, BURST);
      G.push(s.x - c * (far + back) + n * shake, s.y - n * (far + back) - c * shake, s.dir + (rnd(i + 330) - .5) * 1.7 * off, s.long * grown); K.push(s.wide * (.55 + .45 * grown), s.seed, s.light, off > .7 ? 0 : 1);
    }
    k.many(programs.spears, { L: 0, res, cam, T: t, ember, "G[0]": G, "K[0]": K }, MOST);
  }
  if (roar > .01) {
    const all: number[][] = []; for (let i = 0; i < LICKS; i++) { const p = (t * 1.75 + i / LICKS) % 1, born = t - p / 1.75; if (born < FIRE - .02 || born > 6.32) continue; const d = 400 * p ** .92, sway = Math.sin(born * 7) * 26 * p + Math.sin(i * 2.4) * 20 * p; all.push([MOUTH[0] - 6 - d, MOUTH[1] + 12 + d * .1 + sway, (11 + 66 * p ** .8) * (1 - ease(p, .72, 1)), 0]); }
    if (all.length) { const V = new Array(LICKS * 4).fill(0); all.forEach((b, i) => b.forEach((v, c) => { V[i * 4 + c] = v; })); over(); k.quad(programs.flame, { L: 0, res, cam, T: t, alpha: 1, many: all.length, "B[0]": V, box: [Math.min(...all.map((b) => b[0] - b[2] * 1.2)) - 34, Math.min(...all.map((b) => b[1] - b[2])) - 30, Math.max(...all.map((b) => b[0] + b[2])) + 24, Math.max(...all.map((b) => b[1] + b[2])) + 30] }); }
  }
  k.clear(); const chip = (x: number, y: number, size: number, turn: number, over_: number, c: number[], a: number) => k.bit(x, y, size, turn, c[0], c[1], c[2], a, 0, Math.cos(over_)), star = (x: number, y: number, size: number, a: number) => k.bit(x, y, size, 0, 1, 1, 1, a, 1, 0);
  // Its painted stars twinkle, where they are.
  [[626, 178], [600, 250], [604, 316], [252, 382], [656, 520], [130, 705], [660, 640], [605, 812], [94, 845], [666, 798], [138, 452], [440, 170]].forEach(([x, y], i) => { const on = Math.max(0, Math.sin(t * 2.4 + i * 1.7)) ** 6 * env * (t < BURST ? 1 - ease(t, 1.2, 1.8) : ease(since, .4, .8)); if (on > .03) star(x, y, 12 + 34 * on, on * gone); });
  if (since > 0 && since < 3) for (let i = 0; i < 230; i++) { const life = .8 + 2 * rnd(i + 400); if (since > life) continue; const a = rnd(i + 401) * Math.PI * 2, d = 30 + 250 * rnd(i + 406) + (160 + 860 * rnd(i + 402) ** .8) * slow(since, 1.9), p = since / life; chip(HEART[0] + Math.cos(a) * d, HEART[1] + Math.sin(a) * d * .95 + 55 * since * since, (5 + 19 * rnd(i + 403) ** 2) * ease(since, 0, .06) * (1 - ease(p, .75, 1)), a + since * (rnd(i + 404) - .5) * 7, since * (4 + 6 * rnd(i + 405)) + i, TINTS[i % 7], 1); }
  if (t > FIRE && t < 7.4) for (let i = 0; i < 90; i++) { const born = FIRE + 1.35 * rnd(i + 500), age = t - born, life = .5 + .6 * rnd(i + 501); if (age < 0 || age > life) continue; const p = age / life, d = 640 * slow(age, 1.2); chip(MOUTH[0] - 20 - d, MOUTH[1] + 14 + (rnd(i + 502) - .5) * d * .8 - 60 * age * age, (4 + 8 * rnd(i + 503)) * (1 - ease(p, .6, 1)), age * 6 + i, age * 9 + i, TINTS[[1, 4, 1, 3][i % 4]], 1); }
  // The points of the crown catch the light, one after the other.
  [[228, 128], [226, 200], [290, 236], [352, 262], [462, 238], [482, 156], [544, 82], [350, 88]].forEach(([x, y], i) => { const at = i === 7 ? STAR + .62 : STAR - .1 + i * .1, on = bump(t, at, at + .1, at + .16, at + (i === 7 ? 1 : .55)); if (on > .02) star(x, y, (i === 7 ? 210 : 62) * on, on * gone); });
  k.set(programs.bits, {}); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const glass = (at: number, long: number, n: number, how: number) => { for (let i = 0; i < n; i++) wind(at + long * rnd(i + at * 3), .12 + .14 * rnd(i + 1), { kind: "bandpass", tone: [[0, 2600 + 4200 * rnd(i + 2)], [1, 2500 + 4000 * rnd(i + 2)]], loud: [[.04, how * (.4 + .6 * rnd(i + 3))]], q: 20 }); };
  wind(GREY, 1.3, { kind: "lowpass", tone: [[0, 1400], [1, 180]], loud: [[.2, .4], [.8, .2]] }); glass(GREY + .2, 1, 22, .2); for (const at of [1.5, 1.8, 2.1]) thud(at, 210, 90, .16, .3);
  BEATS.forEach((at, i) => thud(at, 78, 38, .5, .5 + .16 * i)); wind(3.3, .5, { deep: true, kind: "lowpass", tone: [[0, 90], [1, 700]], loud: [[.92, 1]] });
  thud(BURST, 120, 26, 1.5, 1.25); wind(BURST, 1.6, { deep: true, kind: "lowpass", tone: [[0, 2600], [.3, 700], [1, 100]], loud: [[.02, 1.7], [.35, .6]] }); glass(BURST, 1.3, 34, .34); wind(BURST + .1, .9, { deep: true, kind: "lowpass", tone: [[0, 200], [.4, 800], [1, 200]], loud: [[.4, .8]] });
  say(6, FIRE - .1, 1, .95); wind(FIRE - .05, 1.8, { deep: true, kind: "lowpass", tone: [[0, 400], [.15, 1700], [.7, 1300], [1, 260]], loud: [[.1, 1.1], [.7, .9], [.97, .05]], pan: [.2, -.4] }); wind(FIRE, 1.6, { kind: "highpass", tone: [[0, 3000], [1, 4600]], loud: [[.1, .2], [.8, .12]] });
  for (let i = 0; i < 7; i++) wind(STAR - .1 + i * .1, .7, { kind: "bandpass", tone: [[0, 1700 * 1.12 ** i], [1, 1690 * 1.12 ** i]], loud: [[.02, .22], [.4, .06]], q: 30 }); wind(STAR + .62, 1.6, { kind: "bandpass", tone: [[0, 3800], [1, 3780]], loud: [[.02, .34], [.5, .08]], q: 30 });
}

export const charizardCrystal: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2 }, voices: [6], net: [68, 84], programs: { land: LAND, body: WHOLE, spears: SPEARS, flame: FLAME, bits: BITS }, paint, score }, 0.6), SHUT - .05, BURST - .1, .62);
