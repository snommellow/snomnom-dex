// Skeledirge ex, Paldea Evolved 258. The same trainer goes shopping on all three cards: with Fuecoco in the cart (201), behind Crocalor in the fruit aisle (202), and out on the square with this one, who carries it all home. The three places are side by side here. An apple hops out of the cart, bounces along the aisle and into Crocalor's fire; the fire flares up, blows over to the square, and Skeledirge sings with it.
// It is the story of growing up: the purple backpack is on all three cards. So at the end its own fire remembers: there little Fuecoco sits in the backpack again, then Crocalor, and then only the one who carries it now.
// The flames, the petals, the apple and the crumbs are cut out of the three cards.
import { bump, clamp, ease, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, roomier, quicker } from "./hand";
import { drawer, figuresOf, kick, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 14.7, SHEET = [1944, 656], STEP = 674, CART = -2 * STEP, AISLE = -STEP;
/* ---------- When ---------- */
const BITES = [2.45, 2.85, 3.25], HOPS = 3.62, FLOOR = 4.32, FIRE = 4.86, BLOWS = 5.82, HOME = 6.5, LITTLE = 7.65, BIGGER = 8.95, GROWN = 9.95, SONG = [6.95, GROWN + .12], GRAND = 11.02;
/* ---------- Who: 0 Skeledirge and its trainer, 1 Crocalor, 2 Fuecoco ---------- */
const WHO: Figure[] = [{ sheet: [0, 0, 716, 596], part: [196, 256, 358, 298], foot: [360, 490] }, { sheet: [722, 0, 820, 656], part: [130, 94, 410, 328], foot: [350, 410] }, { sheet: [1548, 0, 396, 454], part: [308, 257, 198, 227], foot: [420, 470] }];

/* ---------- The camera: as if it stayed on the square, and how far off it is ---------- */
const away = path([[0, 0], [1.15, 0], [2.2, CART], [HOPS + .06, CART], [FIRE - .1, AISLE], [BLOWS + .04, AISLE], [HOME + .06, 0], [END, 0]]);
const shots = (wide: number) => (wide < 1
  ? [[.95, 350, 420, 330], [1.3, 340, 416, 334], [2.3, 400, 400, 262], [3.3, 404, 396, 244], [HOPS, 410, 392, 262], [FLOOR, 372, 420, 330], [FIRE, 392, 300, 318], [5.6, 398, 296, 296], [HOME, 330, 410, 330], [7.15, 318, 404, 300], [LITTLE, 392, 336, 226], [BIGGER, 394, 326, 214], [GROWN - .08, 390, 330, 230], [10.45, 326, 402, 312], [GRAND - .05, 330, 400, 316], [GRAND + .4, 350, 412, 342], [12.75, 350, 420, 342]]
  : [[.95, 360, 384, 470], [1.3, 350, 380, 500], [2.3, 404, 372, 440], [3.3, 408, 368, 404], [HOPS, 414, 352, 440], [FLOOR, 370, 380, 600], [FIRE, 380, 296, 560], [5.6, 388, 290, 520], [HOME, 356, 380, 600], [7.15, 332, 376, 510], [LITTLE, 410, 332, 350], [BIGGER, 412, 322, 330], [GROWN - .08, 408, 326, 350], [10.45, 340, 374, 540], [GRAND - .05, 344, 372, 556], [GRAND + .4, 366, 338, 645], [GRAND + 1.1, 366, 338, 645], [12.75, 366, 360, 645]]);
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => .14 * hit(t, FLOOR, 8) + .7 * hit(t, FIRE, 5) + .45 * hit(t, BLOWS, 4) + SONG.reduce((sum, at) => sum + .7 * hit(t, at, 4), 0) + .9 * hit(t, GRAND, 2.6);

/* ---------- How it is drawn ---------- */
const LAND = landOf(CARD, 30, `uniform sampler2D O; uniform vec3 shade, warm;
vec3 shop(vec2 p, float i){ vec2 q=p-vec2(i*${STEP}.,0.); if(i>-.5) return texture(L,inLand(q)).rgb; vec2 u=clamp((q-30.)/vec2(674.,842.),.0015,.9985); return texture(O,vec2((u.x+i+2.)*.5,u.y)).rgb; }
vec3 street(vec2 p, float i){ if(length(vel)<2.) return shop(p,i); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int n=0;n<7;n++) c+=shop(p+vel*((float(n)+.5+j*.8)/7.-.5),i); return c/7.; }`, `
  float i=clamp(floor((p.x-30.)/${STEP}.),-2.,0.); vec3 c=street(p,i); float sun=ns(vec2(p.x*.008+p.y*.004+T*.12,p.y*.005-T*.05)); c*=1.+env*(smoothstep(.45,.85,sun)*.16-.04);
  /* What the fire lights. */
  vec2 g=(p-warm.xy)/vec2(330.,250.); c+=(c*.5+vec3(.12,.045,0.))*warm.z*exp(-dot(g,g)*1.4);
  vec2 d=(p-shade.xy)/vec2(16.,5.); c*=1.-shade.z*exp(-dot(d,d)); return c;`, "vec3(.14,.1,.07)", true);
const BODY = figuresOf(SHEET, `
  float beat=sin(T*2.1)*live;
  if(who<.5){
    /* The upper jaw goes up and the lower one down; the fire leans and licks; the luggage gives; who walks beside it lifts a cup. */
    float head=smoothstep(318.,262.,g.x)*smoothstep(330.,350.,g.y), up=head*smoothstep(424.,402.,g.y-(g.x-215.)*-.02), low=head*smoothstep(404.,424.,g.y);
    p=turn(p,vec2(312.,405.),up*(.13*move.x+.012*beat)); p=turn(p,vec2(300.,425.),-low*.16*move.x);
    float f1=smoothstep(385.,310.,g.y)*smoothstep(352.,338.,g.x)*smoothstep(284.,300.,g.x), f2=smoothstep(365.,316.,g.y)*smoothstep(292.,276.,g.x); f1+=f2;
    p.x+=f1*(sin(T*8.+g.y*.09)*3.5+sin(T*13.+g.y*.17)*1.6)*live*(1.+move.x); p.y-=f1*(9.*move.x+2.*sin(T*9.+g.x*.1)*live);
    float load=smoothstep(395.,320.,g.y)*smoothstep(330.,360.,g.x)*smoothstep(440.,418.,g.x); p.y+=load*(beat*2.2-5.*move.y); 
    float mate=smoothstep(428.,452.,g.x), high=smoothstep(520.,300.,g.y); p.y-=mate*high*(beat*1.6); p.x+=mate*high*sin(T*1.5)*2.4*live; float cup=spot(g,vec2(444.,340.),vec2(26.,34.)); p.y-=cup*(6.*move.z+1.5*beat);
    p.y-=(1.-mate)*smoothstep(478.,420.,g.y)*(beat*1.4+3.*move.x);
  } else if(who<1.5){
    /* Mid leap: everything that hangs swings. What the name used to cover goes up only. */
    float f=spot(g,vec2(437.,205.),vec2(112.,72.)); p.x+=f*(sin(T*8.+g.y*.08)*2.6+sin(T*12.+g.x*.12)*1.4)*live*(1.+move.x); vec2 v=g-vec2(440.,215.); p+=f*v*vec2(.10,.12)*move.x;
    float leg=smoothstep(345.,395.,g.y)*smoothstep(380.,360.,g.x); p=turn(p,vec2(350.,340.),leg*(.13*sin(T*4.2)*live+.2*move.y)); float arm=smoothstep(330.,300.,g.x)*0.+spot(g,vec2(385.,330.),vec2(40.,50.)); p=turn(p,vec2(345.,270.),arm*(.08*sin(T*4.2+1.4)*live-.2*move.y));
    float paw=smoothstep(215.,185.,g.x)*smoothstep(165.,190.,g.y); p=turn(p,vec2(225.,230.),paw*.09*sin(T*4.2+2.)*live);
  } else {
    float h=smoothstep(462.,372.,g.y); p=turn(p,vec2(425.,470.),h*(.03*sin(T*2.)*live+move.x)); p.y+=h*(move.y*9.-(beat*.5+.5)*3.);
    float crest=smoothstep(330.,280.,g.y); p=turn(p,vec2(440.,328.),crest*(.07*sin(T*4.)*live-.2*move.y)); }`, `
  vec2 z=(w-warm.xy)/vec2(330.,250.); b+=(b*.32+vec3(.09,.035,0.))*warm.z*exp(-dot(z,z)*1.4);
  /* Its own fire is the brightest thing there. */
  float hot=smoothstep(.42,.6,b.r-b.b)*smoothstep(.3,.5,b.g); b+=hot*vec3(.12,.1,.02)*glow;`, "uniform vec3 warm; uniform float glow;");

/* Fire as all three cards paint it: flat, with corners, a red line round it, orange, yellow inside and yellow diamonds. `F` are the places it burns at: x, y, how large. */
export const MOST = 30, FIRES: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 box; out vec2 p; void main(){ p=mix(box.xy,box.zw,a*.5+.5); vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform float T, alpha, open, many, wall, grown; uniform vec4 B[${MOST}];
${NOISE}
float tri(float x){ return abs(fract(x)-.5)*4.-1.; }
void main(){ if(open<.5&&(p.x<30.||p.x>704.||p.y<30.||p.y>872.)) discard;
  vec2 q=p+vec2(tri(p.y*.021+T*2.1)*9.+tri(p.y*.049+T*3.4+p.x*.01)*5.,tri(p.x*.024+T*1.3)*7.+tri(p.x*.053-T*1.9)*4.); float d=1e4;
  for(int i=0;i<${MOST};i++){ if(float(i)>=many) break; vec4 b=B[i]; vec2 v=q-b.xy; v.y*=v.y<0.?.72:1.05; float e=length(v)-b.z, h=clamp(.5+.5*(d-e)/20.,0.,1.); d=mix(d,e,h)-20.*h*(1.-h); }
  /* Where one place ends and the next begins it burns from the ground to the sky, with tongues that lick up and out. */
  if(wall<1e4){ float s=q.x-wall-tri(p.y*.0043+T*.5)*12., z=s<0.?1.:0., g=0.; for(int i=0;i<2;i++){ float l=i==0?118.:67., y=(p.y+abs(s)*1.25+T*(i==0?330.:440.))/l+z*.43+float(i)*.31, n=h1(vec2(floor(y),z*7.+float(i))); g=max(g,(i==0?62.:44.)*(.45+.55*n)*pow(1.-fract(y),1.35)); } d=min(d,abs(s)-34.-g+(1.-grown)*140.); }
  float f=min(fwidth(d),3.); if(d>f) discard;
  vec2 g=vec2(p.x+tri(p.y*.02)*5.,p.y+T*95.)/vec2(44.,52.), n=floor(g), z=(fract(g)-.5-(vec2(h1(n),h1(n+7.))-.5)*.4)*vec2(44.,52.); float gem=abs(z.x)*1.15+abs(z.y)*.8-4.-6.*h1(n+3.);
  vec3 c=vec3(.985,.53,.17); c=mix(c,vec3(1.,.80,.2),max(smoothstep(-17.,-17.-f,d),step(h1(n+13.),.5)*smoothstep(f,0.,gem)*step(d,-7.))); c=mix(c,vec3(1.,.90,.42),smoothstep(-34.,-34.-f,d)); c=mix(vec3(.88,.24,.12),c,smoothstep(-2.6,-2.6-f,d));
  o=vec4(c,alpha*(1.-smoothstep(-f*.5,f*.5,d))); }`];

/* ---------- What flies about ---------- */
const PETALS = [0, 1, 2], APPLE = 5;
export type Blob = number[];
/** Something that burns at x, y: `n` tongues that go up `high`, spread over `wide`. */
export const burns = (out: Blob[], t: number, x: number, y: number, n: number, size: number, wide: number, high: number, seed: number, speed = 1) => { if (size > .5) for (let i = 0; i < n; i++) { const p = (t * speed * (.9 + .5 * rnd(i + seed)) + (i + .5 * rnd(i + seed + 1)) / n) % 1, off = ((i * .618 + rnd(seed)) % 1 - .5) * wide; out.push([x + off * (1 - .55 * p), y - high * p, size * ease(p, 0, .14) * (1 - p) ** .8 * (1 - .35 * Math.abs(off * 2 / Math.max(wide, 1))), 0]); } };
/** What breaks loose from it: the yellow diamonds. */
const spark = (k: Kit, x: number, y: number, size: number, turn: number, a: number) => k.bit(x, y, size, turn, 1, .8, .2, a, 50, 0);
/* The apple: out from behind Fuecoco, once on the floor, and up into the fire. x is where on the long street. */
const apple = path([[HOPS, CART + 462, 400], [HOPS + .16, CART + 520, 300], [HOPS + .3, CART + 610, 296], [FLOOR - .16, CART + 850, 470], [FLOOR, AISLE + 232, 596], [FLOOR + .2, AISLE + 316, 372], [FLOOR + .36, AISLE + 384, 236], [FIRE, AISLE + 440, 196]]);

/** The fire on its way to the square. */
const gust = path([[BLOWS - .1, AISLE + 440, 170, 74], [BLOWS + .1, AISLE + 560, 130, 86], [HOME - .24, 60, 236, 74], [HOME - .02, 300, 356, 52], [HOME + .16, 332, 368, 18]]);
function fly(k: Kit, t: number, front: boolean, env: number, gone: number) {
  const { cam, res, programs } = k; k.clear();
  // Petals over the square, as they are painted there.
  for (let i = front ? 1 : 0; i < 34; i += 2) { const p = (t * (.1 + .07 * rnd(i)) + rnd(i + 1)) % 1, x = 760 - 860 * p * (.7 + .5 * rnd(i + 2)) - 60 * rnd(i + 9), y = 90 + 560 * rnd(i + 3) + 210 * p; if (x < 34) continue; piece(k, x, y + Math.sin(t * 2 + i) * 9, (6 + 7 * rnd(i + 4)) * (front ? 1.35 : 1), .4 + Math.sin(t * 1.6 + i) * .8, t * (2 + 2 * rnd(i + 5)) + i, PETALS[i % 3], ease(p, 0, .1) * (1 - ease(p, .85, 1)) * env * gone); }
  // Crumbs of the bites.
  for (const [n, at] of BITES.entries()) { const age = t - at; if (age < 0 || age > .9) continue; for (let i = front ? 1 : 0; i < 18; i += 2) { const a = Math.PI * (.75 + .7 * rnd(i + n * 20)), v = 130 + 190 * rnd(i + n * 20 + 1), d = v * slow(age, 2.4); piece(k, CART + 350 + Math.cos(a) * d, 408 + Math.sin(a) * d * .8 + 420 * age * age, (3 + 5 * rnd(i + 2)) * ease(age, 0, .08) * (1 - ease(age, .6, .9)), i + age * 8, age * 9 + i, 7 + i % 2, 1); } }
  if (front && t > HOPS + .13 && t < FIRE || !front && t >= HOPS && t <= HOPS + .13) { const [x, y] = apple(t); k.bit(x, y, 31 * ease(t, HOPS - .02, HOPS + .06) * (1 - .5 * ease(t, FIRE - .12, FIRE)), (t - HOPS) * 9, 1, 1, 1, 1, APPLE, 1); }
  // Dust and peel where it comes down.
  { const age = t - FLOOR; if (front && age > 0 && age < .8) for (let i = 0; i < 16; i++) { const side = rnd(i + 80) * 2 - 1; piece(k, AISLE + 232 + side * 170 * slow(age, 3), 616 - 170 * rnd(i + 81) * slow(age, 2) + 260 * age * age, (3 + 4 * rnd(i + 82)) * (1 - ease(age, .5, .8)), i, age * 8 + i, 7 + i % 2, 1); } }
  // Sparks: where the apple falls in, on the way over, and from every note of the song.
  { const age = t - FIRE; if (age > 0 && age < 1.4) for (let i = front ? 1 : 0; i < 70; i += 2) { const life = .6 + .8 * rnd(i + 120); if (age > life) continue; const a = -Math.PI * (-.08 + 1.16 * rnd(i + 121)), d = (220 + 480 * rnd(i + 122)) * slow(age, 2.6); spark(k, AISLE + 440 + Math.cos(a) * d, 190 + Math.sin(a) * d * .8 + 60 * age * age, (4 + 8 * rnd(i + 123)) * (1 - ease(age / life, .55, 1)), i * .3 + Math.sin(age * 5 + i) * .4, 1); } }
  if (t > BLOWS - .1 && t < HOME + .7) for (let i = front ? 1 : 0; i < 70; i += 2) { const born = BLOWS - .06 + .66 * rnd(i + 140), age = t - born, life = .6 + .5 * rnd(i + 141); if (age < 0 || age > life) continue; const [x, y] = gust(born); spark(k, x + (rnd(i + 142) - .5) * 90 + 240 * slow(age, 2.4), y + (rnd(i + 143) - .5) * 120 - 40 * age, (4 + 8 * rnd(i + 145)) * (1 - ease(age / life, .6, 1)), i * .3 + age * 2, 1); }
  for (const at of SONG) { const age = t - at; if (age < 0 || age > 1.6) continue; for (let i = front ? 1 : 0; i < 60; i += 2) { const u = age - .3 * rnd(i + at * 10), life = .7 + .7 * rnd(i + 181); if (u < 0 || u > life) continue; const a = Math.PI * (.95 + .42 * (rnd(i + at * 9) - .5)) + .1, d = (260 + 460 * rnd(i + 183)) * slow(u, 1.9); spark(k, 232 + Math.cos(a) * d, 412 + Math.sin(a) * d - 70 * u * u, (4 + 9 * rnd(i + 184)) * (1 - ease(u / life, .6, 1)), i * .3 + u, gone); } kick(k, t, at, 330, 480, 190, 8, 26, PETALS, 300 + at * 10, front); }
  { const age = t - GRAND; if (age > 0 && age < 3) { for (let i = front ? 1 : 0; i < 190; i += 2) { const u = age - 1.1 * rnd(i + 700), life = .8 + .8 * rnd(i + 701); if (u < 0 || u > life) continue; const up = i % 3 > 0, a = up ? -Math.PI * (.12 + .76 * rnd(i + 702)) : Math.PI * (.95 + .5 * (rnd(i + 702) - .5)), d = (300 + 520 * rnd(i + 703)) * slow(u, 1.9); spark(k, (up ? 330 : 232) + Math.cos(a) * d, (up ? 330 : 412) + Math.sin(a) * d - 40 * u * u, (4 + 10 * rnd(i + 704)) * (1 - ease(u / life, .6, 1)), i * .3 + u, gone); } for (const [n, at] of [GRAND, GRAND + .5].entries()) kick(k, t, at, 330, 480, 260, 8, 36, PETALS, 900 + n * 60, front); } }
  // And sparks that go up from each puff.
  for (const at of [LITTLE, BIGGER, GROWN]) { const age = t - at + .06; if (age > 0 && age < 1.1) for (let i = front ? 1 : 0; i < 44; i += 2) { const life = .5 + .55 * rnd(i + at * 7), p = age / life; if (p > 1) continue; const a = -Math.PI * rnd(i + at * 8), d = (90 + 190 * rnd(i + 222)) * slow(age, 2.6); spark(k, 386 + Math.cos(a) * d, 296 + Math.sin(a) * d - 34 * age * age, (2.5 + 5 * rnd(i + 223)) * (1 - ease(p, .55, 1)), i * .3 + age, gone); } }
  k.set(programs.bits, { F: 5, open: ease(t, 1.1, 1.2) * (1 - ease(t, HOME + .1, HOME + .2)) }); k.bits(programs.bits); void cam; void res;
}

function paint(k: Kit, t: number) {
  const { gl, res, programs } = k, off = away(t)[0]; k.cam = [k.cam[0] + off, k.cam[1], k.cam[2]]; const cam = k.cam;
  const { env, vel, whole, ink, sheen } = frame(t, END, (u) => { const [x, y, w] = k.shot(u); return [x + away(u)[0], y, w]; }), open = t > 1.1 && t < HOME + .12 ? 1 : 0, gone = 1 - whole; gl.disable(gl.BLEND);
  const sings = SONG.reduce((sum, at) => sum + bump(t, at - .08, at + .06, at + .26, at + .5), 0) + 1.25 * bump(t, GRAND - .12, GRAND + .08, GRAND + 1.05, GRAND + 1.45), grand = bump(t, GRAND - .05, GRAND + .22, GRAND + .95, GRAND + 1.5), hot = t < HOME - .2 ? [AISLE + 440, 190, .16 * env + .36 * ease(t, FIRE, FIRE + .08) * (1 - .45 * ease(t, FIRE + .2, BLOWS)) + .1 * Math.sin(t * 23) * ease(t, FIRE, FIRE + .1)] : [290, 380, (.12 + .16 * ease(t, HOME - .2, HOME) * (1 - ease(t, END - 2.5, END - 1.9)) + .34 * sings) * env], warm = t > FLOOR - .5 || t < 1.2 ? hot : [0, 0, 0];
  const [ax, ay] = apple(t), falls = t > FLOOR - .3 && t < FLOOR + .2 ? .5 * clamp(1 - (616 - ay) / 240) : 0;
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open, ink, whole, sheen, warm, shade: [ax, 624, falls] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const draw = drawer(k, "body", WHO, { T: t, live: env, warm, ink, open, alpha: gone, glow: 1 });
  const blaze = (all: Blob[], wall = 1e5) => { const at = all.filter(([, , r]) => r > 1.5).slice(0, MOST); if (!at.length && wall > 1e4) return; const V = new Array(MOST * 4).fill(0); at.forEach((b, i) => b.forEach((v, c) => { V[i * 4 + c] = v; })); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.quad(programs.fires, { res, cam, T: t, alpha: gone, open, many: at.length, wall, grown: ease(t, 1.08, 1.3) * (1 - ease(t, HOME - .06, HOME + .12)), "B[0]": V, box: wall < 1e4 ? [wall - 150, 0, wall + 150, 900] : [Math.min(...at.map((b) => b[0] - b[2])) - 30, Math.min(...at.map((b) => b[1] - b[2] * 1.4)) - 30, Math.max(...at.map((b) => b[0] + b[2])) + 30, Math.max(...at.map((b) => b[1] + b[2])) + 30] }); };
  fly(k, t, false, env, gone);
  // Behind them: Crocalor's fire when the apple falls in, and Skeledirge's own.
  const back: Blob[] = [], flares_ = ease(t, FIRE, FIRE + .12) * (1 - ease(t, BLOWS - .06, BLOWS + .2)); if (flares_ > 0) burns(back, t, AISLE + 436, 262, 24, 66 * flares_, 350, 150 * flares_, 100, 1.5);
  const full = ease(t, HOME - .1, HOME + .2) * (1 - ease(t, END - 2.5, END - 1.9)); if (full > 0) { burns(back, t, 332, 372, 13, (22 + 18 * Math.min(1, sings)) * full, 70, (90 + 90 * Math.min(1, sings)) * full, 200, 1.4); burns(back, t, 256, 352, 9, (14 + 10 * Math.min(1, sings)) * full, 44, (60 + 60 * Math.min(1, sings)) * full, 230, 1.5); }
  if (open > .5) for (const wall of [30, 30 - STEP]) blaze([], wall);
  // The last song: its fire stands up over the whole square.
  if (grand > 0) { const high: Blob[] = []; burns(high, t, 330, 356, 28, 66 * grand, 300, 330 * grand, 400, 1.25); blaze(high); }
  blaze(back);
  // What the fire remembers: they sit in the backpack that Skeledirge carries, so they are drawn before it.
  if (t > LITTLE && t < BIGGER + .04) { const bite = [LITTLE + .5, LITTLE + .86].reduce((sum, at) => sum + bump(t, at - .12, at, at + .03, at + .15), 0), up = ease(t, LITTLE, LITTLE + .2) + .05 * bump(t, LITTLE + .1, LITTLE + .22, LITTLE + .24, LITTLE + .42); draw(2, { pose: [-31, -157 + 84 * (1 - up), .44, 0], move: [-.05 * bite, bite, 0, 0], shine: [1, .74, .3, .16] }); }
  if (t > BIGGER && t < GROWN + .04) { const up = ease(t, BIGGER, BIGGER + .2) + .05 * bump(t, BIGGER + .1, BIGGER + .22, BIGGER + .24, BIGGER + .42), roar = bump(t, BIGGER + .3, BIGGER + .42, BIGGER + .5, BIGGER + .7); draw(1, { pose: [22, -70 + 84 * (1 - up) - 4 * roar, .4, -.04 * roar], move: [.6 * roar, roar, 0, 0], shine: [1, .74, .3, .14] }); }
  if (t < 2.2 || t > BLOWS) draw(0, { move: [Math.min(1, sings) + .25 * bump(t, .7, 1, 1.05, 1.4), sings, bump(t, LITTLE + .3, LITTLE + .6, BIGGER, GROWN), 0] });
  if (t > 1.2 && t < 2.2 || t > HOPS && t < HOME) { const flares = ease(t, FIRE, FIRE + .08) * (1 - .6 * ease(t, FIRE + .25, BLOWS)), jump = bump(t, FIRE, FIRE + .16, FIRE + .22, FIRE + .7); draw(1, { pose: [AISLE, -5 - 5 * Math.sin(t * 2.2) - 34 * jump - 40 * bump(t, BLOWS - .1, BLOWS + .1, HOME, HOME + .4), 1, -.02 * jump], move: [flares, jump, 0, 0] }); }
  if (t > 1.3 && t < FLOOR + .3) { const bite = BITES.reduce((sum, at) => sum + bump(t, at - .13, at, at + .03, at + .16), 0), pops = bump(t, HOPS - .16, HOPS - .03, HOPS, HOPS + .3); draw(2, { pose: [CART, 0, 1, 0], move: [-.05 * bite + .05 * pops, bite + pops, 0, 0], stretch: [1, 1] }); }
  // In front: the gust on its way, and what comes out of that mouth.
  const fore: Blob[] = []; if (t > BLOWS - .1 && t < HOME + .3) for (let i = 0; i < 16; i++) { const u = t - i * .017; if (u < BLOWS - .1) continue; const [x, y, r] = gust(u); fore.push([x, y + Math.sin(u * 26 + i) * 16, r * (1 - i / 17) * ease(t, BLOWS - .1, BLOWS + .02) * (1 - ease(t, HOME, HOME + .2)), 0]); }
  for (const at of SONG) { const age = t - at; if (age < 0 || age > .95) continue; for (let i = 0; i < 14; i++) { const u = age - i * .026; if (u < 0 || u > .55) continue; const p = u / .55, d = 330 * slow(u, 1.2) * 1.5; fore.push([236 - d, 413 + d * .1 + Math.sin(u * 15 + i) * 16 * p, (7 + 46 * p ** .8) * (1 - ease(p, .5, 1)), 0]); } }
  { const age = t - GRAND; if (age > 0 && age < 1.9) { const long: Blob[] = []; for (let i = 0; i < 30; i++) { const u = (age * 1.15 + i / 30 * .78) % .78, born = age - u / 1.15; if (born < 0 || born > 1.12) continue; const p = u / .78, d = 470 * slow(u, 1) * 1.25; long.push([236 - d, 413 - 26 * p * Math.sin(t * 5) + d * .05 + Math.sin(u * 13 + i) * 20 * p, (10 + 74 * p ** .75) * (1 - ease(p, .6, 1)), 0]); } blaze(long); } }
  // One puff of fire over the backpack for every one of them.
  for (const [n, at] of [LITTLE, BIGGER, GROWN].entries()) { const age = t - at + .2; if (age < 0 || age > .75) continue; for (let i = 0; i < 26; i++) { const a = i * 2.4, u = age - .1 * rnd(i + n * 9), p = u / .5; if (p < 0 || p > 1) continue; const d = 12 + (34 + 34 * rnd(i + 5)) * slow(u, 6) * 3.7; fore.push([386 + Math.cos(a) * d * 1.05, 288 + Math.sin(a) * d * .8 - 60 * p * p, (14 + 17 * rnd(i + 7)) * ease(p, 0, .26) * (1 - ease(p, .4, 1)), 0]); } }
  blaze(fore); fly(k, t, true, env, gone);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const fire = (at: number, long: number, how: number) => { wind(at, long, { deep: true, kind: "lowpass", tone: [[0, 300], [.2, 1100], [1, 240]], loud: [[.12, how], [.5, how * .5], [.9, .04]] }); wind(at, long, { kind: "highpass", tone: [[0, 2600], [1, 4200]], loud: [[.1, how * .2], [.7, how * .07]] }); };
  wind(1.15, 1.2, { kind: "lowpass", tone: [[0, 300], [.5, 1300], [1, 300]], loud: [[.5, .5], [.95, .05]], pan: [.4, -.5] }); say(909, 2.1, .5, 1);
  for (const at of BITES) { wind(at, .12, { kind: "bandpass", tone: [[0, 1500], [1, 900]], loud: [[.1, .36]], q: .8 }); wind(at + .05, .1, { tone: [[0, 2600], [1, 1700]], loud: [[.2, .16]], q: 1 }); }
  wind(HOPS, .2, { tone: [[0, 420], [1, 1200]], loud: [[.3, .3]], q: 6 }); wind(HOPS + .1, .9, { kind: "lowpass", tone: [[0, 400], [.5, 1500], [1, 400]], loud: [[.5, .4], [.95, .05]], pan: [-.5, .3] }); thud(FLOOR, 220, 110, .16, .45);
  thud(FIRE, 130, 45, .7, .8); fire(FIRE, 1.2, .8); say(910, FIRE + .12, .6, 1); fire(BLOWS - .1, 1, .8); wind(BLOWS - .05, .9, { kind: "bandpass", tone: [[0, 500], [.6, 1500], [1, 500]], loud: [[.5, .4]], q: .8, pan: [-.6, .5] });
  SONG.forEach((at, i) => { fire(at, 1, .55 + .25 * i); thud(at, 110 - 20 * i, 42, .6, .5 + .25 * i); }); say(911, SONG[1] - .02, .95, 1);
  for (const at of [LITTLE, BIGGER, GROWN]) fire(at - .18, .7, .4); say(909, LITTLE + .1, .4, 1.05); for (const at of [LITTLE + .5, LITTLE + .86]) wind(at, .12, { kind: "bandpass", tone: [[0, 1500], [1, 900]], loud: [[.1, .26]], q: .8 }); say(910, BIGGER + .26, .45, 1.05);
  fire(GRAND - .04, 2, 1.25); fire(GRAND + .4, 1.5, .8); thud(GRAND, 76, 30, 1, .9); say(911, GRAND - .02, 1, .88);
  wind(12.1, 1.6, { tone: [[0, 700], [.4, 1300], [1, 600]], loud: [[.3, .1], [.9, .03]], q: .5, pan: [.4, -.4] });
}

/** Those who come first have cards of their own, so here they are quicker. */
export const skeledirgeEx: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 122, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, flow: 6 }, voices: [909, 910, 911], net: [56, 56], programs: { land: LAND, body: BODY, fires: FIRES, bits: piecesOf(128, 8, [1024, 256], "float g=abs(q.x)*1.25+abs(q.y), f=fwidth(g); a=1.-smoothstep(1.-f,1.,g); b=mix(b,vec3(.95,.42,.13),smoothstep(.62,.62+f,g));") }, paint, score }, 0.6), 1.5, 6.5, 1.25);
