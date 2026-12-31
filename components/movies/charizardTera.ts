// Charizard ex, Paldean Fates 234. It stands in crystal, and the whole picture is made of facets. The light goes out of the stone until only the fire in its throat is left; that beats twice, cracks run from it, and the picture bursts into its own facets. They go round it while it breathes fire, and then they come home, from the ground up, the crown last of all.
// Every shard is a piece of the painting, and it goes back to exactly where it was painted.
import { bump, clamp, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, soften } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11.7;
/* ---------- When ---------- */
const DARK = 1, BEAT = 1.95, AGAIN = 2.5, BURST = 3.05, FIRE = 4.05, HOME = 5.95, CROWN = 7.25, SET = 7.95;
const HEART = [366, 372], MID = [372, 372];

/* ---------- The camera ---------- */
const shots = (tall: number) => (tall < 1
  ? soften([[.95, 370, 330, 330], [1.9, 374, 356, 250], [AGAIN, 374, 358, 240], [BURST, 372, 362, 262], [3.6, 368, 380, 400], [FIRE, 374, 410, 430], [5.3, 378, 436, 440], [HOME + .4, 372, 420, 420], [CROWN, 372, 240, 380], [SET + .1, 372, 232, 360], [8.7, 370, 300, 400], [9.8, 367, 380, 440]], .24)
  : soften([[.95, 368, 300, 610], [1.9, 372, 344, 400], [AGAIN, 372, 348, 380], [BURST, 370, 350, 420], [3.6, 367, 330, 674], [FIRE, 367, 330, 640], [5.3, 368, 350, 610], [HOME + .4, 367, 420, 674], [CROWN, 367, 226, 640], [SET + .1, 367, 212, 610], [8.7, 367, 240, 650], [9.8, 367, 270, 674]], .24));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const roars = (t: number) => bump(t, FIRE, FIRE + .22, FIRE + 1.25, FIRE + 1.8);
const quake = (t: number) => .16 * hit(t, BEAT, 6) + .26 * hit(t, AGAIN, 6) + .9 * hit(t, BURST, 3.6) + .5 * roars(t) * (.7 + .3 * Math.sin(t * 9)) + .5 * hit(t, SET, 4);

/* ---------- The facets: the same ones in the picture and in the air ---------- */
const G = 46, ACROSS = Math.ceil(733 / G) + 1, DOWN = Math.ceil(900 / G) + 1;
/** A number of its own for every place, the same here and on the graphics chip. */
const own = (x: number, y: number, k: number) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 2246822519)) >>> 0; n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0; return ((n ^ (n >>> 16)) & 65535) / 65535; };
const FACETS = `float own(ivec2 c, int k){ uint n=uint(c.x)*374761393u+uint(c.y)*668265263u+uint(k)*2246822519u; n=(n^(n>>13))*1274126177u; return float((n^(n>>16))&65535u)/65535.; }
/* Which facet p is in, and how far it is to the next one. The corners are drawn long, like crystal. */
ivec2 other;
vec3 facet(vec2 p){ vec2 g=p/${G}.; ivec2 b=ivec2(floor(g)); float a=9e9, e=9e9; ivec2 who=b; other=b; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 c=b+ivec2(i,j); vec2 d=g-vec2(c)-vec2(.08+.84*own(c,1),.08+.84*own(c,2)); d=vec2(d.x+d.y*.35,d.y*.8); float l=dot(d,d); if(l<a){ e=a; other=who; a=l; who=c; } else if(l<e){ e=l; other=c; } } return vec3(vec2(who),(sqrt(e)-sqrt(a))*${G}.); }`;
interface Stone { x: number; y: number; cx: number; cy: number; go: number; back: number; far: number; round: number; high: number; spin: number; near: number }
const STONES: Stone[] = [];
for (let cy = 0; cy < DOWN; cy++) for (let cx = 0; cx < ACROSS; cx++) {
  const x = (cx + .08 + .84 * own(cx, cy, 1)) * G, y = (cy + .08 + .84 * own(cx, cy, 2)) * G, d = Math.hypot(x - HEART[0], y - HEART[1]), crown = y < 262 && Math.abs(x - 378) < 215 - y * .35, r = (k: number) => own(cx, cy, k);
  STONES.push({ x, y, cx, cy, go: BURST + d * .00022 + r(3) * .07, back: crown ? CROWN + .5 * (Math.abs(x - 380) / 200) * r(4) - (y / 262) * .1 : HOME + .95 * clamp((880 - y) / 850) + .16 * r(4), far: 175 + 215 * r(5), round: Math.atan2(y - MID[1], x - MID[0]) + (r(6) - .5) * .9, high: (r(7) - .5) * 430, spin: (r(8) < .5 ? -1 : 1) * (1.3 + 2 * r(9)), near: r(10) });
}

/* ---------- How it is drawn ---------- */
const N = 13, MOVES = `uniform vec4 P[${N}], Q[${N}]; vec2 moved(vec2 p){ vec2 q=p; for(int i=0;i<${N};i++){ vec2 d=(p-P[i].xy)/P[i].zw; float w=exp(-dot(d,d)*1.9); if(w<.01) continue; vec2 v=p-P[i].xy; q-=w*(Q[i].xy+vec2(-v.y,v.x)*Q[i].z+v*Q[i].w); } return q; }`;
const PLACE = `const vec4 ART=vec4(30.,30.,704.,872.); vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; precision highp int; in vec2 s; out vec4 o;
uniform sampler2D L, M, C; uniform vec2 res, vel; uniform vec3 cam; uniform float veil, T, env, ink, whole, sheen, sleep, wakes, open, crack, ember, burn, glint;
${NOISE}
${PLACE}
${MOVES}
${FACETS}
vec3 one(vec2 p){
  vec2 q=moved(p); float hot=texture(M,inArt(q)).r; if(hot>.02){ vec2 n=vec2(fb(vec2(q.x*.04,q.y*.032+T*1.9)),fb(vec2(q.x*.04+9.,q.y*.032+T*1.7+4.)))-.5; q+=n*vec2(22.,28.)*hot*env*(1.+burn*.8); }
  vec3 c=texture(L,inArt(q)).rgb; vec2 m=texture(M,inArt(q)).rg; float l=dot(c,vec3(.3,.5,.2)); c+=c*env*m.r*(ns(vec2(q.x*.05,q.y*.04+T*2.6))-.4)*(.8+burn);
  /* Asleep: deep stone, violet, with the light only on its edges. */
  vec3 dark=vec3(.016,.01,.035)+vec3(.2,.1,.3)*smoothstep(.08,.95,l)*.75; float lit=mix(1.-sleep,1.,m.g*wakes); lit=max(lit,1.-max(sleep,open));
  float t=length((p-vec2(${HEART}))/vec2(1.,1.35)), throat=exp(-t/58.)*ember; vec3 d=mix(dark,c,clamp(lit,0.,1.)); d+=c*vec3(1.,.34,.16)*throat*1.7*(1.-lit); d+=c*vec3(1.,.4,.25)*burn*m.g*exp(-t/190.)*.5; return d;
}
vec3 land(vec2 q){ if(length(vel)<3.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<4;i++) c+=one(q+vel*((float(i)+.5+j*.8)/4.-.5)); return c/4.; }
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d); vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){
      vec3 a=land(p); vec3 f=facet(p); float mine=own(ivec2(f.xy),11), t=length(p-vec2(${HEART}));
      /* Cracks run from the throat along the edges of the facets. */
      float reach=smoothstep(40.,-20.,t-crack-(mine-.5)*90.); /* Not all of them, and none the same width. */
      ivec2 pair=ivec2(f.xy)+other; float most=own(pair,12), thin=.35+1.5*ns(p*.045+3.); float splits=smoothstep(.42,.5,most)*thin+.1; a+=vec3(1.,.36,.2)*reach*smoothstep(-60.,40.,crack)*splits*(exp(-f.z/(.35+.75*thin))*1.6+exp(-f.z/9.)*.16)*(.75+.35*ns(vec2(T*5.,mine*30.)));
      /* A facet here and there takes the light and gives it back. */
      float g=pow(max(0.,sin(T*1.5+mine*40.)),60.)*env*(1.-sleep*.7)*.3; float run=exp(-pow((p.y*.7+p.x*.45-glint+(mine-.5)*130.)/52.,2.)); a+=(a*.9+.05)*(g+run*.8);
      a+=((h1(floor(p*2.6))-.5)*.035+(h1(floor(p*1.3)+9.)-.5)*.02)*env; float written=texture(M,inArt(p)).b*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05)); print=mix(a,print,max(written,whole)); }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){ vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.06,.03,.09),z*.42,.75); float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on); }
  o=vec4(c,mix(veil,1.,on));
}`];
/* One shard: where it is, how large, how far round; then where it was painted, how far it is turned over, whether it is behind; and which one it is, and how much light it has just caught. */
const SHARDS: Shader = [`#version 300 es
in vec2 a; in vec4 i0, i1; in vec2 i2; uniform vec2 res; uniform vec3 cam; out vec2 q, w; flat out vec4 c; flat out vec2 k;
void main(){ q=i1.xy+a*${(G * 1.2).toFixed(1)}; vec2 b=a*i0.z; b.x*=cos(i1.z); float r=i0.w; vec2 p=vec2(b.x*cos(r)-b.y*sin(r),b.x*sin(r)+b.y*cos(r))+i0.xy; w=p; c=i1; k=i2; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; precision highp int; in vec2 q, w; flat in vec4 c; flat in vec2 k; out vec4 o; uniform sampler2D L, M; uniform float hotter, cold;
${PLACE}
${MOVES}
${FACETS}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.||q.x<30.||q.x>704.||q.y<30.||q.y>872.) discard;
  vec3 f=facet(q); if(int(f.x)+int(f.y)*64!=int(k.x+.5)) discard; vec2 v=moved(q); float him=texture(M,inArt(v)).g; float away=clamp(abs(sin(c.z*.5))*3.,0.,1.); if(him>.5) discard;
  if(c.a<.75&&texture(M,inArt(moved(w))).g>.42) discard;
  vec3 b=texture(L,inArt(v)).rgb; b=mix(b,vec3(.016,.01,.035)+vec3(.2,.1,.3)*smoothstep(.08,.95,dot(b,vec3(.3,.5,.2)))*.75,cold); float face=cos(c.z), shine=pow(abs(face),14.); b*=mix(1.,.62+.6*abs(face),away); b+=(b*1.1+vec3(.16,.08,.2))*shine*away*.55; b+=mix(vec3(1.,.75,.95),vec3(1.,.45,.2),hotter)*exp(-f.z/1.5)*(away*.6+k.y); b+=b*k.y*.9*(1.-cold); b*=mix(1.,.6,step(c.a,.75)); b=mix(b,b*vec3(1.5,.72,.55)+vec3(.12,.02,0.),hotter*away*.45); o=vec4(b,1.); }`];
/* 0 and 1 the flames of the card, 2 that of its tail, 8 a spark, 9 the light round it. */
const FLAMES: Shader = [`#version 300 es
in vec2 a; in vec4 i0, i1; in vec2 i2; uniform vec2 res; uniform vec3 cam; out vec2 q, w; out vec4 c; out vec2 k;
void main(){ q=a; float r=i0.w; vec2 p=vec2(a.x*cos(r)-a.y*sin(r),a.x*sin(r)+a.y*cos(r))*i0.z+i0.xy; w=p; c=i1; k=i2; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D H;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard;
  if(k.x<7.5){ vec4 t=texture(H,(vec2(128.+floor(k.x+.5)*256.,128.)+q*122.)/vec2(1024.,256.)); float e=smoothstep(k.y-.06,k.y+.1,t.a*(1.02-.55*length(q))); o=vec4(t.rgb*c.rgb,1.)*t.a*e*c.a; }
  else { float r=length(q), a=k.x<8.5?1.-smoothstep(.45,.95,r):pow(max(0.,1.-r),2.); o=vec4(c.rgb,k.x<8.5?1.:.25)*a*c.a; } }`];

/* ---------- The shards on their way ---------- */
function shards(k: Kit, t: number, moves: Record<string, number[]>) {
  k.clear(); const list: { z: number; one: Parameters<Kit["bit"]> }[] = [], FULL = G * 1.2;
  for (const s of STONES) {
    const out = ease(t, s.go, s.go + .95), land = s.back + .72, back = ease(t, s.back, land), e = out * (1 - back), age = Math.max(0, t - s.go), a = s.round + s.spin * .1 + (1.05 + .35 * s.near) * (1 - Math.exp(-age * .9)) + .42 * age, z = Math.sin(a), far = s.far * (1 + .22 * Math.exp(-age * 1.6)), size = mix(1, (.62 + .44 * (z * .5 + .5)) * (.72 + .5 * s.near), e);
    const X = MID[0] + Math.cos(a) * far, Y = MID[1] + 30 + z * (far * .3 + 105) + s.high * (.72 - .2 * z), light = t < BURST + .4 ? hit(t, s.go - .05, 5) * .8 : bump(t, land - .1, land, land + .03, land + .55) * .75;
    list.push({ z: e < .02 ? -9 : z, one: [mix(s.x, X, e), mix(s.y, Y, e), FULL * size, e * (s.spin * .35 + s.spin * .28 * age), s.x, s.y, e * s.spin * (1.1 + .75 * age), z < 0 && e > .5 ? .5 : 1, s.cx + s.cy * 64, light] });
  }
  list.sort((a, b) => a.z - b.z).forEach((it) => k.bit(...it.one)); k.set(k.programs.shards, { L: 0, M: 1, hotter: roars(t), cold: 1 - ease(t, BURST, BURST + .22), ...moves }); k.bits(k.programs.shards);
}
function flames(k: Kit, t: number, env: number) {
  k.clear(); const [cx, cy, cw] = k.cam, tall = cw * k.res[1] / k.res[0];
  for (let i = 0; i < 60; i++) { const p = (t * (.2 + .2 * rnd(i)) + rnd(i + 1)) % 1, a = Math.sin(p * Math.PI) * env; k.bit(cx + (rnd(i + 2) - .5) * cw * 1.1 + Math.sin(t * 2 + i) * 14, cy + (.55 - p * 1.1) * tall, (.8 + 1.6 * rnd(i + 5)) * cw / 520, 0, 1, i % 3 ? .45 : .8, i % 3 ? .4 : .95, a, 8, 0); }
  const heat = bump(t, 1.4, 1.95, BURST, BURST + .4) * (.35 + .5 * bump(t, BEAT - .07, BEAT + .08, BEAT + .1, BEAT + .5) + .8 * bump(t, AGAIN - .08, AGAIN + .08, AGAIN + .12, AGAIN + .7)); if (heat > .01) k.bit(HEART[0], HEART[1], 190, 0, 1, .28, .14, .5 * heat, 9, 0);
  const flash = hit(t, BURST, 3.2); if (flash > .01) k.bit(HEART[0], HEART[1] - 40, 520 * ease(t, BURST - .02, BURST + .3), 0, 1, .62, .5, .6 * flash, 9, 0);
  // It breathes: down out of the open mouth, and it spreads.
  if (t > FIRE && t < FIRE + 2.6) for (let i = 0; i < 64; i++) {
    const life = .75 + .35 * rnd(i + 60), age = (t - FIRE + rnd(i + 61) * life) % life, born = t - age; if (born < FIRE || born > FIRE + 1.45) continue;
    const p = age / life, a = 1.2 + (rnd(i + 63) - .5) * .75 + .16 * Math.sin(born * 5), d = 330 * p * (1.25 - .35 * p) * (.75 + .5 * rnd(i + 64)), x = 384 + Math.cos(a) * d, y = 398 + Math.sin(a) * d;
    k.bit(x, y, (16 + 92 * p) * (.7 + .5 * rnd(i + 65)), a + 1.9 + Math.sin(t * 6 + i) * .25, 1.12, 1.05, 1, ease(p, 0, .08) * (1 - ease(p, .72, 1)), [2, 0, 3][i % 3], .1 + .8 * ease(p, .35, 1));
  }
  if (t > FIRE && t < FIRE + 2) k.bit(392, 470, 300, 0, 1, .4, .16, .4 * roars(t), 9, 0);
  // The crown is whole again: the light of it, in the shape of the stars that are painted all over the card.
  const star = bump(t, SET - .12, SET + .06, SET + .16, SET + 1); if (star > .01) k.bit(382, 128, 330, 0, 1, .55, .75, .55 * star, 9, 0);
  k.set(k.programs.flames, { H: 3 }); k.bits(k.programs.flames);
}

/** What the body does: where, how far round it goes, and then how far aside, how far round, how much larger. */
function body(t: number, env: number) {
  const P: number[] = [], Q: number[] = [], s = (hz: number, at = 0) => Math.sin(t * hz + at) * env, one = (x: number, y: number, rx: number, ry: number, dx: number, dy: number, turn = 0, grow = 0) => { P.push(x, y, rx, ry); Q.push(dx, dy, turn, grow); };
  const pulse = bump(t, BEAT - .07, BEAT + .08, BEAT + .1, BEAT + .5) + 1.3 * bump(t, AGAIN - .08, AGAIN + .08, AGAIN + .12, AGAIN + .6), free = bump(t, BURST, BURST + .4, 5.8, 7), roar = roars(t), pulls = bump(t, FIRE - .5, FIRE - .1, FIRE - .04, FIRE + .16), proud = bump(t, SET - .1, SET + .25, 8.7, 9.7), beat = (free * Math.sin((t - BURST) * 5.2) + proud * Math.sin((t - SET) * 5.2)) * env, shiver = roar * Math.sin(t * 34);
  one(368, 312, 96, 92, 2.5 * s(1.4) + 1.6 * shiver + 5 * roar, 3 * s(1.7) - 15 * pulls - 9 * proud + 11 * roar, .03 * s(1.3) - .09 * pulls + .05 * roar - .05 * proud, .03 * pulse + .04 * roar); one(362, 402, 40, 40, 0, 7 * roar + shiver, 0, .1 * roar); one(300, 440, 80, 90, 0, 0, 0, .025 * s(1.8) + .05 * pulse + .07 * pulls + .03 * proud);
  one(118, 240, 104, 104, -4 * beat, 13 * beat - 8 * free, .13 * beat + .04 * s(1.2)); one(205, 262, 70, 90, -2 * beat, 5 * beat, .05 * beat); one(620, 240, 104, 104, 4 * beat, 13 * beat - 8 * free, -.13 * beat - .04 * s(1.2)); one(530, 262, 70, 90, 2 * beat, 5 * beat, -.05 * beat);
  one(105, 390, 64, 46, 3 * s(1.5) - 7 * roar, 4 * s(1.8) - 11 * roar - 6 * proud, -.12 * roar + .04 * s(1.6)); one(200, 384, 60, 44, 0, 2 * s(1.6) - 4 * roar, 0); one(596, 456, 62, 46, 3 * s(1.5, 1) + 7 * roar, 4 * s(1.8, 1) - 9 * roar - 6 * proud, .12 * roar + .04 * s(1.6, 1)); one(490, 430, 70, 44, 0, 2 * s(1.6, 1) - 4 * roar, 0);
  one(318, 565, 90, 70, 0, 0, 0, .018 * s(1.8) + .05 * pulse); one(120, 664, 34, 60, 4 * s(2.1), 3 * s(2.6));
  return { "P[0]": P, "Q[0]": Q };
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), moves = body(t, env), first = STONES.reduce((a, s) => Math.min(a, s.go), 99), last = STONES.reduce((a, s) => Math.max(a, s.back), 0) + .72, open = t > first && t < last + .02;
  // While the shards lie on it nobody sees the picture change under them.
  const sleep = t < BURST ? ease(t, DARK, 1.85) : t < last ? 1 : 1 - ease(t, last, last + .02), wakes = t < BURST ? 0 : ease(t, BURST, BURST + .22);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, ink, whole, sheen, sleep, wakes, open: open ? 1 : 0, crack: t > BURST + .3 ? -90 : -90 + 240 * ease(t, BEAT - .04, BEAT + .36) + 620 * ease(t, AGAIN, BURST + .04), ember: bump(t, 1.1, 1.8, BURST, BURST + .2) * (.75 + .5 * bump(t, BEAT - .07, BEAT + .08, BEAT + .1, BEAT + .5) + .8 * bump(t, AGAIN - .08, AGAIN + .08, AGAIN + .12, AGAIN + .7)), burn: roars(t), glint: t > SET ? -80 + 1250 * clamp((t - SET) / 1.15) : -900, ...moves });
  gl.enable(gl.BLEND); if (whole >= 1) return; if (open) shards(k, t, moves); flames(k, t, env * (1 - whole));
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  // Stone on stone: short and high, never a note.
  const clink = (at: number, how: number, seed: number) => wind(at, .03 + .05 * rnd(seed), { kind: "bandpass", tone: [[0, 3200 + 4200 * rnd(seed + 1)], [1, 2400]], loud: [[.08, how], [.4, how * .3]], q: 5, pan: [rnd(seed + 2) - .5, rnd(seed + 2) - .5] });
  wind(.2, 1.4, { tone: [[0, 900], [.5, 1500], [1, 420]], loud: [[.5, .22]] }); wind(DARK, 2, { deep: true, kind: "lowpass", tone: [[0, 420], [1, 130]], loud: [[.4, .5]] });
  thud(BEAT, 74, 34, .5, .9); thud(BEAT + .16, 60, 30, .4, .5); thud(AGAIN, 80, 34, .6, 1.1); thud(AGAIN + .16, 62, 30, .4, .6); for (let i = 0; i < 26; i++) clink(BEAT + 1.05 * rnd(i + 5) ** .6, .1 + .16 * rnd(i), i * 3 + 200);
  thud(BURST, 100, 26, 1.4, 1.3); wind(BURST, 1.3, { tone: [[0, 3400], [.25, 1900], [1, 300]], loud: [[.03, .9], [.4, .3]] }); for (let i = 0; i < 60; i++) clink(BURST + 1.1 * rnd(i + 9) ** 1.6, .12 + .3 * rnd(i), i * 3 + 400);
  for (let i = 0; i < 3; i++) wind(BURST + .7 + i * 1.05, 1.2, { kind: "bandpass", tone: [[0, 380], [.5, 900], [1, 380]], loud: [[.5, .24]], q: 1.1, pan: [i % 2 ? .6 : -.6, i % 2 ? -.6 : .6] });
  wind(FIRE - .5, .5, { kind: "bandpass", tone: [[0, 300], [1, 950]], loud: [[.85, .32]], q: 1 }); say(4, FIRE, 1.2, .82); wind(FIRE, 2, { deep: true, kind: "lowpass", tone: [[0, 240], [.25, 1100], [.7, 800], [1, 160]], loud: [[.15, 1.4], [.75, .9]] }); wind(FIRE, 1.8, { tone: [[0, 700], [.3, 1700], [1, 420]], loud: [[.15, .4]] });
  STONES.forEach((s, i) => { if (i % 4 === 0) clink(s.back + .7, .14 + .16 * rnd(i), i * 3 + 700); }); wind(HOME, 1.7, { kind: "bandpass", tone: [[0, 420], [1, 1700]], loud: [[.85, .36]], q: 1 });
  thud(SET, 118, 40, 1, .9); wind(SET, 1.2, { tone: [[0, 5200], [.4, 3600], [1, 1500]], loud: [[.04, .34], [.5, .12]] }); for (let i = 0; i < 9; i++) clink(SET + i * .045, .26, i * 3 + 990); wind(SET + .3, .5, { deep: true, kind: "lowpass", tone: [[0, 500], [1, 160]], loud: [[.3, .7]] }); wind(SET + 1.4, .5, { deep: true, kind: "lowpass", tone: [[0, 500], [1, 160]], loud: [[.3, .5]] });
}

export const charizardTera: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, fire: 3 }, voices: [6], net: [2, 2], programs: { land: LAND, shards: SHARDS, flames: FLAMES }, paint, score };
