// Mega Charizard X ex, 125 94. All it ever was is painted inside this card: Charmander, Charmeleon and Charizard, small and orange, under the blue one. The blue fire goes out, and the painting is only ink. One flame is left, on Charmander's tail. It is handed on, from the smallest to the next, and whoever has it gets the colours back; the three give theirs away together, it turns blue on the way up, and lights the last of them.
// Every flame that flies is cut out of the card.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, soften, roomier } from "./hand";

const CARD = { w: 733, h: 1024 }, END = 11.9;
/* ---------- When ---------- */
const OUT = 1.05, WAKES = 2.35, FIRST = 3.2, SECOND = 4.05, THIRD = 4.95, FOURTH = 5.65, GIVE = 6.2, LIT = 7, ROAR = 7.75;
/* ---------- Where: the tail of the one, the tail of the other, the head of the third, the heart of the last, and his mouth ---------- */
const TAIL = [393, 772], TIP = [592, 552], HEAD = [628, 512], HEART = [430, 372], MOUTH = [566, 372];
const hop1 = path(soften([[FIRST, ...TAIL], [3.42, 362, 704], [3.62, 396, 612], [3.82, 486, 552], [3.96, 558, 530], [SECOND, ...TIP], [4.4, ...TIP]], .05)), hop2 = path(soften([[THIRD, ...TIP], [5.12, 560, 506], [5.3, 594, 478], [5.48, 630, 480], [FOURTH, ...HEAD], [6, ...HEAD]], .05));
const RISE = [[[GIVE, ...TAIL], [6.4, 312, 690], [6.62, 330, 540], [6.84, 500, 440], [LIT, ...HEART], [7.4, ...HEART]], [[GIVE + .04, ...TIP], [6.42, 520, 470], [6.6, 400, 470], [6.82, 344, 400], [LIT, ...HEART], [7.4, ...HEART]], [[GIVE + .08, ...HEAD], [6.4, 690, 420], [6.6, 640, 330], [6.82, 520, 312], [LIT, ...HEART], [7.4, ...HEART]]].map((k) => path(soften(k, .05)));

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 440, 470, 316], [1.4, 430, 480, 312], [2.1, 496, 618, 232], [WAKES, 502, 622, 226], [FIRST, 500, 610, 240], [SECOND, 494, 590, 270], [THIRD, 508, 586, 278], [FOURTH, 532, 580, 280], [GIVE, 520, 578, 290], [LIT, 452, 482, 306], [ROAR - .2, 478, 474, 300], [ROAR + .25, 500, 470, 290], [8.7, 486, 482, 318], [9.9, 460, 496, 330]], .22)
  : soften([[.95, 420, 270, 600], [1.4, 420, 290, 590], [2.1, 500, 766, 330], [WAKES, 512, 768, 320], [FIRST, 500, 742, 390], [3.62, 484, 660, 420], [SECOND, 490, 594, 430], [THIRD, 500, 584, 430], [FOURTH, 530, 574, 430], [GIVE, 500, 590, 470], [LIT, 420, 400, 540], [ROAR - .2, 452, 340, 480], [ROAR + .25, 470, 330, 450], [8.7, 404, 300, 640], [9.9, 367, 290, 674]], .22));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const roars = (t: number) => bump(t, ROAR, ROAR + .16, ROAR + 1.15, ROAR + 1.7);
const quake = (t: number) => .35 * hit(t, LIT, 4) + .85 * roars(t) * (.7 + .3 * Math.sin(t * 9));

/* ---------- How it is drawn ---------- */
const N = 15;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C, F; uniform vec2 res, vel; uniform vec3 cam; uniform vec4 P[${N}], Q[${N}], fronts, glows; uniform float veil, T, env, ink, whole, sheen, out_, burn, eye;
${NOISE}
const vec4 ART=vec4(30.,30.,704.,872.);
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
float reach(vec2 p, vec2 c, float r){ return r-length(p-c)-(ns(p*.024)-.5)*70.-(ns(p*.09)-.5)*18.; }
vec3 one(vec2 p){
  /* Everybody moves: each P is a place, each Q what happens to it. */
  vec2 q=p; for(int i=0;i<${N};i++){ vec2 d=(p-P[i].xy)/P[i].zw; float w=exp(-dot(d,d)*1.9); if(w<.01) continue; vec2 v=p-P[i].xy; q-=w*(Q[i].xy+vec2(-v.y,v.x)*Q[i].z+v*Q[i].w); }
  /* Fire goes up, and never looks the same. */
  vec2 f=texture(M,inArt(q)).rg; float hot=max(f.r,f.g); if(hot>.02){ float s=f.g>f.r?.045:.032; vec2 n=vec2(fb(vec2(q.x*s,q.y*s*.8+T*1.9)),fb(vec2(q.x*s+9.,q.y*s*.8+T*1.7+4.)))-.5; q+=n*vec2(24.,30.)*hot*env*(1.+burn*.7); }
  vec3 c=texture(L,inArt(q)).rgb; vec2 g=texture(M,inArt(q)).rg; float l=dot(c,vec3(.3,.5,.2)), lick=ns(vec2(q.x*.05,q.y*.04+T*2.6));
  c+=c*env*(max(g.r,g.g)*(lick-.42)*(.8+burn*.8));
  /* Without fire there is only ink: what is left of the light lies on the edges. */
  vec3 who=texture(F,inArt(q)).rgb; vec3 night=vec3(.012,.015,.035)+vec3(.075,.1,.17)*smoothstep(.1,.9,l)*1.1;
  float r1=smoothstep(-8.,26.,reach(p,vec2(${TAIL}),fronts.x))*who.r, r2=smoothstep(-8.,26.,reach(p,vec2(${TIP}),fronts.y))*who.g, r3=smoothstep(-8.,26.,reach(p,vec2(${HEAD}),fronts.z))*who.b, e4=reach(p,vec2(${HEART}),fronts.w), r4=smoothstep(-10.,40.,e4);
  vec2 a1=(p-vec2(${TAIL}))/vec2(1.,1.15), a2=p-vec2(${TIP}), a3=p-vec2(${HEAD}); float flick=.82+.3*ns(vec2(T*7.,2.)), last=smoothstep(62.,34.,length(p-vec2(389.,760.)));
  float warm=glows.x*exp(-length(a1)/84.)+glows.y*exp(-length(a2)/90.)+glows.z*exp(-length(a3)/110.); warm*=flick;
  float gone=smoothstep(-20.,60.,out_-length((p-vec2(520.,150.))*vec2(1.,.92))-(ns(p*.02)-.5)*90.);
  float on=max(max(max(1.-gone,r4),max(max(r1,r2),r3)),max(last*glows.x,min(1.,warm*.62))); vec3 d=mix(night,c,on); d+=c*vec3(1.,.5,.18)*warm*gone*(1.-r4)*.5;
  /* Where the blue one comes alive, there is an edge of light. */
  if(fronts.w>1.&&fronts.w<900.) d+=(vec3(.25,.75,1.)*exp(-pow((e4-6.)/22.,2.))*.55+c*vec3(.4,.8,1.)*exp(-pow((e4-40.)/70.,2.))*.7);
  float look=length((p-vec2(577.,324.))/vec2(16.,9.)); d+=vec3(1.,.16,.06)*eye*(exp(-look*look)*.7+exp(-look*.55)*.25);
  float sun=ns(vec2(p.x*.01+T*.2,p.y*.01-T*.3)); d*=1.+env*on*(smoothstep(.4,.9,sun)*.16-.05)+burn*.12*r4*(ns(vec2(T*9.,5.))-.3); return d;
}
vec3 land(vec2 q){ if(length(vel)<3.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<4;i++) c+=one(q+vel*((float(i)+.5+j*.8)/4.-.5)); return c/4.; }
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d); vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){ vec3 a=land(p); a+=((h1(floor(p*2.6))-.5)*.035+(h1(floor(p*1.3)+9.)-.5)*.02)*env; float written=texture(M,inArt(p)).b*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05)); print=mix(a,print,max(written,whole)); }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){ vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.03,.05,.1),z*.42,.75); float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on); }
  o=vec4(c,mix(veil,1.,on));
}`];
/* 0 to 7 the flames of the card, 8 a spark, 9 the light round a flame. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D H;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard;
  if(k.x<7.5||k.x>10.){ bool turns=k.x>10.; float i=floor(k.x+.5)-(turns?10.:0.); vec2 at=vec2(128.+mod(i,4.)*256.,128.+floor(i/4.)*256.)+q*122.; vec4 t=texture(H,at/vec2(1024.,512.)); float e=smoothstep(k.y-.06,k.y+.1,t.a*(1.02-.55*length(q))); vec3 z=turns?mix(t.rgb,vec3(t.b*.9+t.g*.22,min(1.,t.g*.95+.3*t.r),.93)*(.45+.55*t.r),smoothstep(-.12,.12,c.r*1.4-.2-(.5-.25*(q.x+q.y))+(t.g-.5)*.2)):t.rgb*c.rgb; o=vec4(z,1.)*t.a*e*c.a; }
  else { float r=length(q), a=k.x<8.5?1.-smoothstep(.45,.95,r):pow(max(0.,1.-r),2.); o=vec4(c.rgb,k.x<8.5?1.:.25)*a*c.a; } }`];

/* ---------- What flies about ---------- */
const flame = (k: Kit, x: number, y: number, size: number, turn: number, kind: number, a: number, thin = 0, light = 1) => k.bit(x, y, size, turn, light, light, light, a, kind, thin);
/** A flame that flies along a way, and what it leaves behind. `blue`: how much of it is blue already. */
function comet(k: Kit, t: number, way: (t: number) => number[], from: number, to: number, size: number, blue: number, seed: number) {
  if (t < from || t > to + .55) return; const here = way(Math.min(t, to)), a = 1 - ease(t, to, to + .25), start = ease(t, from, from + .12);
  k.bit(here[0], here[1], size * 3.4, 0, mix(1, .25, blue), mix(.5, .65, blue), mix(.14, 1, blue), .55 * a * start, 9, 0);
  // The flame of Charmeleon's tail, whole, with its thick end in front, and two smaller ones that come loose behind it, so that it bends with the way.
  for (let i = 3; i >= 0; i--) { const was = t - i * .062; if (was < from) continue; const [x, y] = way(was), [X, Y] = way(was - .035), go = Math.atan2(y - Y, x - X), s = size * [1.9, 1.25, .9, .55][i] * start, back = s * .55; k.bit(x - Math.cos(go) * back, y - Math.sin(go) * back, s, go - Math.PI / 4 + Math.sin(t * 14 + i * 2) * .1, blue, 1, 1, a * [1, .9, .75, .55][i], 11, .1 + i * .16); }
  for (let i = 0; i < 26; i++) { const age = (t * 1.7 + rnd(i + seed + 40)) % 1, was = t - age * .6; if (was < from || was > to) continue; const [x, y] = way(was), v = rnd(i + seed + 41) * Math.PI * 2; k.bit(x + Math.cos(v) * 34 * age, y + Math.sin(v) * 30 * age + 20 * age * age, (1.3 + 2 * rnd(i)) * (1 - age), 0, mix(1, .5, blue), mix(.72, .9, blue), mix(.3, 1, blue), 1 - age, 8, 0); }
}
function fly(k: Kit, t: number, env: number) {
  k.clear(); const [cx, cy, cw] = k.cam, tall = cw * k.res[1] / k.res[0], blue = t < 3 ? 1 - ease(t, OUT, 1.5) : ease(t, LIT, LIT + .5), dark = bump(t, 1.4, 1.8, LIT, LIT + .3);
  // Sparks in the air: of the fire that burns just then.
  for (let i = 0; i < 70; i++) { const p = (t * (.22 + .2 * rnd(i)) + rnd(i + 1)) % 1, orange = i % 4 === 0 || dark > .5, a = Math.sin(p * Math.PI) * env * (orange ? 1 : blue) * (1 - dark * .55); k.bit(cx + (rnd(i + 2) - .5) * cw * 1.1 + Math.sin(t * 2 + i) * 14, cy + (.55 - p * 1.1) * tall, (.9 + 1.7 * rnd(i + 5)) * cw / 520, 0, orange ? 1 : .45, orange ? .62 : .88, orange ? .22 : 1, a, 8, 0); }
  // The last flame.
  if (t > 1.7 && t < GIVE + .3) { const a = ease(t, 1.7, 2.2) * (1 - ease(t, GIVE, GIVE + .3)); k.bit(389, 762, 120 * (1 + .1 * Math.sin(t * 11)), 0, 1, .5, .14, .3 * a, 9, 0); }
  comet(k, t, hop1, FIRST, SECOND, 34, 0, 100); comet(k, t, hop2, THIRD, FOURTH, 38, 0, 200);
  RISE.forEach((way, i) => comet(k, t, way, GIVE + .04 * i, LIT, 36, ease(t, GIVE + .32, LIT - .08), 300 + i * 50));
  // It bursts out of him all round.
  const age = t - LIT; if (age > -.02 && age < 1.3) { k.bit(HEART[0], HEART[1], 420 * ease(age, -.02, .3), 0, .3, .72, 1, .7 * (1 - ease(age, .1, .9)), 9, 0); for (let i = 0; i < 20; i++) { const life = .5 + .6 * rnd(i + 20), p = age / life; if (p < 0 || p > 1) continue; const a = i / 20 * Math.PI * 2 + rnd(i), d = (230 + 330 * rnd(i + 21)) * (1 - Math.exp(-age * 3.4)); flame(k, HEART[0] + Math.cos(a) * d, HEART[1] + Math.sin(a) * d * .8 - 60 * age * age, (34 + 40 * rnd(i + 22)) * ease(p, 0, .15), a - Math.PI * .75 + age, 3 + (i % 3), 1 - ease(p, .45, 1), .2 + .8 * p); } }
  // He roars: out of his mouth, to the side and towards you.
  if (t > ROAR && t < ROAR + 2.4) for (let i = 0; i < 44; i++) {
    const life = .7 + .35 * rnd(i + 60), age = (t - ROAR + rnd(i + 61) * life) % life, born = t - age; if (born < ROAR || born > ROAR + 1.35) continue;
    const p = age / life, side = true, a = side ? -.12 + (rnd(i + 63) - .5) * .7 : Math.PI + .35 + (rnd(i + 63) - .5) * .8, v = (side ? 330 : 210) * (.7 + .6 * rnd(i + 64)), d = v * p * (1.25 - .35 * p), x = MOUTH[0] + (side ? 26 : -34) + Math.cos(a) * d, y = MOUTH[1] - (side ? 14 : 34) + Math.sin(a) * d - 34 * p * p;
    flame(k, x, y, (20 + 88 * p) * (.7 + .5 * rnd(i + 65)), a - (side ? .1 : 2.6) + Math.sin(t * 6 + i) * .25, side ? (i % 3 ? 5 : 3) : 4, ease(p, 0, .08) * (1 - ease(p, .75, 1)), .1 + .85 * ease(p, .35, 1), 1.06);
  }
  k.set(k.programs.bits, { H: 3 }); k.bits(k.programs.bits);
}

/** What everybody does: where, how far round it goes, and then how far aside, how far round, how much larger. */
function bodies(t: number, env: number) {
  const P: number[] = [], Q: number[] = [], s = (hz: number, at = 0) => Math.sin(t * hz + at) * env, one = (x: number, y: number, rx: number, ry: number, dx: number, dy: number, turn = 0, grow = 0) => { P.push(x, y, rx, ry); Q.push(dx, dy, turn, grow); };
  const play = bump(t, WAKES, WAKES + .3, FIRST + .1, FIRST + .8), glad = play + .8 * bump(t, ROAR + .1, ROAR + .4, 9.2, 9.8) + .35 * bump(t, LIT, LIT + .3, ROAR, ROAR + .4), mid = bump(t, SECOND - .05, SECOND + .2, 4.8, 5.2) + .7 * bump(t, ROAR + .2, ROAR + .5, 9.2, 9.8), big = bump(t, FOURTH - .05, FOURTH + .25, 6.1, 6.6), wakes = bump(t, LIT + .05, LIT + .35, LIT + .4, ROAR), pulls = bump(t, ROAR - .42, ROAR - .1, ROAR - .06, ROAR + .12), roar = roars(t), shiver = roar * Math.sin(t * 34);
  one(612, 762, 74, 66, 2 * s(2.2) + 5 * glad * Math.sin(t * 9), 3 * s(2.6) - 5 * glad * Math.abs(Math.sin(t * 9)), .05 * s(1.9) + .09 * glad * Math.sin(t * 9)); one(478, 806, 44, 46, 3 * s(2.8), 3 * s(3.1) - 13 * glad * Math.max(0, Math.sin(t * 10)), .12 * glad * Math.sin(t * 10)); one(652, 804, 48, 40, 0, 3 * s(2.4) - 11 * glad * Math.max(0, Math.sin(t * 10 + 2)), .1 * glad * Math.sin(t * 10 + 2)); one(560, 826, 110, 60, 0, 0, 0, .02 * s(2.1));
  one(424, 548, 82, 74, 2 * s(1.8) - 4 * mid, 2 * s(2.1) - 9 * mid, .035 * s(1.7) - .13 * mid); one(494, 584, 46, 52, 2 * s(2.3) + 5 * mid, -11 * mid + 2 * s(2.5), .15 * mid * Math.sin(t * 8)); one(588, 620, 60, 84, 6 * s(2) + 8 * mid * Math.sin(t * 6), 2 * s(2.7), .04 * s(2)); one(640, 528, 74, 84, 3 * s(1.6) - 8 * big, 3 * s(1.9) - 13 * big, .03 * s(1.5) - .1 * big);
  one(592, 312, 140, 132, 2 * s(1.4) - 12 * pulls + 10 * roar + 1.6 * shiver, 3 * s(1.7) - 13 * pulls + 7 * roar - 8 * wakes, .022 * s(1.3) - .07 * pulls + .05 * roar, .035 * roar); one(566, 394, 42, 30, -2 * roar, 2 * s(2) - 5 * pulls + 9 * roar + shiver, 0, .1 * roar); one(318, 236, 72, 78, 3 * s(1.6) - 13 * roar - 7 * wakes, 4 * s(1.9) - 15 * roar - 9 * wakes, .04 * s(1.7) - .1 * roar, .08 * roar); one(532, 444, 74, 54, 3 * s(1.5, 1) + 9 * roar, 4 * s(1.8, 1) + 9 * roar, .1 * roar, .07 * roar);
  one(420, 420, 150, 120, 0, 0, 0, .02 * s(1.8) + .05 * wakes + .05 * pulls - .02 * roar); one(640, 190, 80, 80, 5 * s(1.4) + 11 * roar, 4 * s(1.6, 2) - 9 * roar, .05 * roar); one(190, 556, 110, 56, 3 * s(1.5, 2) - 7 * roar, 3 * s(1.7, 2) + 5 * roar, .05 * roar, .05 * roar);
  return { P, Q };
}

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), { P, Q } = bodies(t, env), far = (at: number, to: number, long: number) => to * clamp((t - at) / long) ** 1.3 - 40 * (t < at ? 1 : 0), mega = t < LIT ? -200 : 1100 * clamp((t - LIT) / 1.15) ** 1.25, lost = t > LIT + 1.2 ? -200 : 1100 * ease(t, OUT, 1.95) - 100;
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, res, cam, T: t, env, vel, ink, whole, sheen, "P[0]": P, "Q[0]": Q, out_: lost, fronts: [far(WAKES - .1, 420, .9), far(SECOND - .06, 460, .8), far(FOURTH - .06, 560, .8), mega], glows: [ease(t, 1.5, 2) * (1.05 + .5 * ease(t, WAKES, WAKES + .4)), 1.5 * ease(t, SECOND - .08, SECOND + .2), 1.4 * ease(t, FOURTH - .08, FOURTH + .2), 0], burn: roars(t) + .7 * bump(t, LIT, LIT + .3, LIT + .6, ROAR), eye: bump(t, LIT + .12, LIT + .35, LIT + .5, 8.4) * .9 });
  gl.enable(gl.BLEND); if (whole >= 1) return; fly(k, t, env * (1 - whole));
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const fire = (at: number, long: number, how: number) => wind(at, long, { deep: true, kind: "lowpass", tone: [[0, 240], [.3, 900], [.7, 700], [1, 160]], loud: [[.15, how], [.8, how * .6]] }), crack = (at: number, long: number, how: number) => { for (let i = 0; i < long * 14; i++) wind(at + rnd(i + at) * long, .025 + .03 * rnd(i + 3), { kind: "bandpass", tone: [[0, 1400 + 2600 * rnd(i + 1)], [1, 1200]], loud: [[.2, how * (.3 + .7 * rnd(i + 2))]], q: 2 }); };
  fire(.2, 1.3, .6); wind(OUT, 1, { tone: [[0, 1900], [.4, 1100], [1, 260]], loud: [[.3, .5]], pan: [.4, -.2] }); wind(1.6, 5, { kind: "lowpass", tone: [[0, 180], [.5, 260], [1, 200]], loud: [[.2, .22], [.8, .2]] }); crack(1.9, 1.4, .2); say(4, WAKES + .15, .7, 1.04);
  for (const [at, to] of [[FIRST, SECOND], [THIRD, FOURTH]]) { wind(at, to - at + .2, { kind: "bandpass", tone: [[0, 400], [.6, 1500], [1, 900]], loud: [[.6, .5]], q: 1.1, pan: [-.4, .4] }); fire(to - .05, .9, .7); thud(to, 130, 60, .3, .5); crack(to, .8, .22); }
  say(5, SECOND + .1, .75, 1); say(6, FOURTH + .1, .7, 1); wind(GIVE, .95, { deep: true, kind: "lowpass", tone: [[0, 160], [.8, 1500], [1, 900]], loud: [[.85, 1]] }); wind(GIVE, .9, { kind: "bandpass", tone: [[0, 380], [1, 2100]], loud: [[.85, .5]], q: 1.2, pan: [.4, -.2] });
  thud(LIT, 92, 26, 1.4, 1.2); fire(LIT, 1.6, 1.2); wind(LIT, 1, { tone: [[0, 2400], [.3, 1300], [1, 300]], loud: [[.05, .7], [.5, .2]] }); wind(ROAR - .45, .45, { kind: "bandpass", tone: [[0, 300], [1, 900]], loud: [[.8, .3]], q: 1 });
  say(6, ROAR, 1.25, .74); fire(ROAR, 2.1, 1.5); wind(ROAR, 1.9, { tone: [[0, 700], [.2, 1900], [.8, 1500], [1, 400]], loud: [[.12, .6], [.7, .4]], pan: [-.2, .5] }); thud(ROAR, 70, 30, 1.2, .8); crack(ROAR + .2, 2, .26); fire(9.6, 1.5, .3);
}

export const megaCharizardX: Movie = roomier({ end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, fire: 3, who: 5 }, voices: [4, 5, 6], net: [2, 2], programs: { land: LAND, bits: BITS }, paint, score }, 0.55);
