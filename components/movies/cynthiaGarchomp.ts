// Cynthia's Garchomp ex, Destined Rivals 232: its attack, the Corkscrew Dive, all of it in the card's own picture. Garchomp leaps up before the lights of the stadium, turns over, and comes down like a stone into the rocks. It takes the light of the hall down with it: it is dark and still, and only its fin cuts through the rocks, and the cracks glow where it has been. Then it breaks out before our eyes, strikes once and stands the way it is painted.
// The stadium, both of them and every stone are the card's own paint; Garchomp is one and the same painting all the way, bent and turned.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 10.4, CROUCH = 1.0, LEAP = 1.4, POINT = 2.8, HIT = 3.72, GLOW = 5.15, OUT = 5.98, DOWN = 7.25, STILL = END - 1.9;
const shots = (wide: number) => { const w = wide < 1 ? Math.min(384, 822 * wide) : 640, far = wide < 1 ? w : 656;
  return wide < 1
    ? soften([[.95, 400, 440, w], [1.5, 350, 440, w], [2.1, 260, 440, w], [2.7, 300, 440, w], [3.2, 400, 446, w], [HIT, 470, 451, w], [4.2, 400, 451, w], [4.6, 270, 451, w], [5.1, 222, 451, w], [5.8, 372, 451, w], [STILL, 367, 451, w]], .3)
    : soften([[.95, 420, 300, 500], [1.45, 380, 340, 620], [2.0, 350, 230, 640], [2.6, 350, 222, 620], [3.2, 372, 300, 640], [3.5, 390, 420, 650], [HIT + .04, 400, 575, 640], [4.05, 390, 625, 600], [4.5, 320, 605, 570], [5.0, 290, 640, 570], [5.55, 350, 670, 640], [5.94, 372, 640, far], [6.4, 367, 360, far], [6.84, 367, 285, far], [DOWN + .06, 367, 500, far], [DOWN + .45, 367, 520, far], [STILL, 367, 345, far]], .28); };

const C: Cell = { part: [0, 0, 1563, 1879], at: [28.1, 121.9], s: 2 }, S: Cell = { part: [1570, 0, 426, 524], at: [135, 330], s: 2.6 };
const CHOMP = posesOf([rigOf(C, [
  [[293, 640, 70], [325, 510, 80], [365, 430, 70]],
  [[385, 415, 55], [430, 340, 120], [480, 270, 140]], // neck, head and the fin behind it
  [[455, 455, 40], [570, 455, 60], [690, 462, 60]], // the arm at the back
  [[445, 480, 45], [400, 575, 50], [350, 665, 60]], // the arm in front, and its blade to both sides of the elbow
  [[325, 700, 80], [200, 830, 80], [80, 970, 70]], [[430, 690, 70], [600, 640, 80], [798, 552, 70]],
  [[330, 640, 30], [425, 860, 40], [462, 990, 60]], [[215, 540, 60], [150, 680, 60], [105, 790, 60]], // legs
  [[185, 545, 34], [100, 500, 40], [138, 380, 45]]])], // tail
[[1, 1], [2, 1.1], [1, .8], [1, 1.1], [2, 1.2, 3], [2, 1.2, 3], [0, .7], [0, 1], [0, .9]], [2010, 1890],
"if((open<.5&&w.y<30.)||w.y<over) discard; if(rush.z>0.){ vec4 m=vec4(0.); float jog=ns(w*.9)-.5; for(int i=0;i<22;i++){ vec4 g=texture(F,u+rush.xy*((float(i)+.5+jog)/22.-.5),2.6); m+=vec4(g.rgb*g.a,g.a); } c=vec4(m.rgb/max(m.a,.001),m.a/22.); } vec2 e=vec2(.0055,.0058); vec2 g=vec2(e.x,-e.y*.5); float r1=1.-(texture(F,u-e*.45).a+texture(F,u-e*.8).a+texture(F,u-e*1.15).a)/3., r2=1.-(texture(F,u+g*.45).a+texture(F,u+g*.8).a+texture(F,u+g*1.15).a)/3.; c.rgb=mix(c.rgb,c.rgb*vec3(.5,.5,.68),lit.x); c.rgb+=(vec3(.25,1.,.9)*r1+vec3(1.,.42,.78)*r2)*lit.y*(.5+.4*dot(c.rgb,vec3(1.))); c.a*=1.-seat*texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).g; c.a*=1.-smoothstep(mood.z-16.,mood.z+10.,w.y+26.*(fb(vec2(w.x*.02,T*.8))-.5)); c.rgb=mix(c.rgb,vec3(.52,.47,.45),mood.y); c.rgb+=c.rgb*mood.x;", "uniform sampler2D M; uniform float seat, open, over; uniform vec2 lit; uniform vec3 rush;");
const LADY = posesOf([rigOf(S, [
  [[226, 430, 34], [231, 390, 28], [232, 366, 22]],
  [[232, 362, 16], [234, 346, 24]], // head
  [[216, 372, 16], [186, 384, 22], [168, 408, 24]], // hair and the arm in it
  [[247, 372, 10], [257, 392, 11], [272, 414, 13]], // the arm that points
  [[205, 425, 20], [160, 455, 26]], [[250, 420, 18], [284, 448, 22]], // coat
  [[220, 440, 20], [203, 515, 24]], [[240, 440, 20], [285, 512, 24]]])], [[1, 1], [2, 1], [2, .9], [2, 1.5], [0, 1], [0, .9], [0, 1], [0, 1]], [2010, 1890], "c.rgb+=c.rgb*mood.x;");


/* ---------- Where Garchomp is ---------- */
/** Up from where it stands and out over the lights, the way it is painted; and then down like a bolt, faster than one can look. */
const FLIGHT = path(soften([[.5, 325, 510], [CROUCH, 325, 510], [LEAP, 322, 550], [1.75, 312, 330], [2.2, 320, 110], [2.6, 345, -190], [2.85, 430, -420], [3.33, 592, -400], [3.66, 505, 560], [3.8, 468, 965], [4.1, 440, 1100]], .06)), TOP = [585, -20];
const heading = (t: number) => { const a = FLIGHT(t - .03), b = FLIGHT(t + .03); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
/** Whoever goes in is drawn together to the hole, wings and all. */
const INTO = [CHOMP.shader[0].replace("uniform float face;", "uniform float face, tuck; uniform vec3 hole;").replace("+pose.xy; w=p;", "+pose.xy; { float axis=hole.x+max(hole.y-p.y,0.)*.145, k=max(tuck,hole.z*smoothstep(hole.y-230.,hole.y+6.,p.y)*.74); p.x=mix(p.x,axis,k); } w=p;"), CHOMP.shader[1].replace("c.a<.004||", "").replace("if((open<.5&&w.y<30.)", "if(rush.z<=0.&&c.a<.004) discard; if((open<.5&&w.y<30.)")] as typeof CHOMP.shader;
/** Painted, it leans this way: with this much more it goes head first. */
const HEAD = 1.05;
/** Where it breaks into the ground. */
const HOLE = [480, 704];
/** On from there under the ground, the way it was going: to the left, round, and nearer. */
const UNDER = path(soften([[HIT, 478, 704], [3.98, 440, 676], [4.25, 345, 622], [4.55, 228, 594], [4.85, 130, 634], [5.15, 128, 728], [5.5, 245, 795], [OUT, 385, 800]], .13));
const T0 = OUT + .2, out = path(soften([[OUT - .2, 360, 1500], [OUT, 356, 1260], [T0, 346, 640], [T0 + .24, 336, 380], [T0 + .56, 332, 318], [T0 + .72, 330, 360], [DOWN - .02, 326, 520]], .1)), at = (t: number) => (t < DOWN - .02 ? out(t) : [mix(out(DOWN - .02)[0], 325, ease(t, DOWN - .02, DOWN + .3)), mix(out(DOWN - .02)[1], 510, ease(t, DOWN - .02, DOWN + .3))]);
const TEAL = [.36, .79, .80], PINK = [.88, .5, .8], SPECK = [.93, .86, .74];

const LANDS = landOf(CARD, 30, "uniform vec4 look_, run[6]; uniform vec3 hole; uniform vec4 show; uniform vec2 gust;", `
  /* On the screen her hair and coat move; the fire burns; the light of the hall comes and goes. The ground does not bend. */
  /* What the screen shows is alive: she leans, looks after it, and the picture goes nearer. Its frame and the rail stay. */
  float rail=smoothstep(18.,-14.,p.y-(372.+.19*(p.x-40.))), pane=rail*smoothstep(6.,64.,p.y-30.-.56*(p.x-211.))*smoothstep(456.,396.,p.x);
  vec2 q=p, neck=vec2(222.,318.), e=p-neck; float up=smoothstep(40.,-110.,e.y), an=show.x*up; q+=pane*(vec2(e.x*cos(an)-e.y*sin(an),e.x*sin(an)+e.y*cos(an))-e-show.yz*(.35+.65*up)-(p-vec2(226.,205.))*show.w);
  vec2 m=(q-vec2(238.,232.))/vec2(20.,24.); q.y-=pane*gust.y*(q.y-228.)*.22*smoothstep(1.,.2,length(m));
  vec2 d=q-vec2(200.,190.); float hair=pane*smoothstep(62.,150.,length(d*vec2(1.,.8)))*smoothstep(440.,330.,p.x)*smoothstep(80.,150.,p.y);
  if(hair>0.) q+=hair*gust.x*vec2(12.*(fb(vec2(q.y*.011-T*1.1,q.x*.006))-.5)*2.,6.*(fb(vec2(q.x*.013-T*.9,4.))-.5)*2.);
  float fire=smoothstep(52.,20.,abs(p.x-625.))*smoothstep(172.,120.,p.y)*smoothstep(80.,105.,p.y); q.x+=env*fire*13.*(fb(vec2(p.y*.05+T*3.,1.))-.5)*2.;
  vec3 c=land(q); float lum=dot(c,vec3(.33)); vec2 lamp=vec2(p.x,p.y-(83.+(p.x-372.)*.5)); float lamps=smoothstep(.55,.92,lum)*exp(-lamp.y*lamp.y/1500.)*smoothstep(290.,332.,p.x); c+=c*lamps*(env*.16*sin(T*2.3+p.x*.012)+look_.w*.35)*(1.-.6*c);
  float crowd=step(462.,p.x)*step(p.x,704.)*smoothstep(205.,225.,p.y)*smoothstep(385.,365.,p.y); if(crowd>0.) c+=c*(1.-c)*crowd*env*.9*smoothstep(.35,.8,fb(p*.05+vec2(T*1.1,-T*.8)))*(.6+look_.x+look_.w);
  /* The hole it breaks: ragged like the slabs round it, dark inside. */
  vec2 h=(p-hole.xy)*vec2(1.,3.1); if(hole.z>0.&&dot(h,h)<hole.z*hole.z*4.){ float rag=length(h)/(hole.z*(1.+.34*(fb(floor(vec2(atan(h.y,h.x)*3.2,1.))+3.)-.5)+.22*(fb(p*.045)-.5))); c*=1.-(.62-.42*look_.y)*smoothstep(1.,.55,rag); }
  /* Dark and still; and what is dark in the ground, the cracks as they are painted, glows from under it where Garchomp is and has been. */
  c*=1.-look_.y*vec3(.80,.78,.68);
  float ground=smoothstep(400.,470.,p.y); if(ground*look_.z>0.){
    float here=0.; for(int i=0;i<6;i++){ vec2 a=(p-run[i].xy)*vec2(1.,1.7), b=(p-run[i].zw)*vec2(1.,1.7); float f=1.-float(i)*.13; here+=f*exp(-dot(a,a)/5200.)+(f-.065)*exp(-dot(b,b)/5200.); } here=min(here*.62,1.15);
    float r=length((p-vec2(385.,800.))*vec2(1.,1.9)), all_=max(here,1.2*smoothstep(1.,.5,r/(560.*look_.z))*smoothstep(.5,1.,look_.z));
    vec3 hue=mix(vec3(.33,.80,.80),vec3(.88,.44,.74),smoothstep(-110.,110.,p.x-372.+150.*(fb(p*.014)-.5)));
    vec2 lu=(p-30.)/vec2(674.,842.); float crack=smoothstep(.02,.2,dot(textureLod(L,lu,4.6).rgb,vec3(.33))-lum); float a=ground*min(look_.z*2.,1.); c+=hue*a*(.06+lum*.55)*here; c=mix(c,hue*(.84+.7*lum),a*clamp(crack*all_*1.3,0.,1.)*.92); }
  c+=c*look_.x*.3; return c;`, "vec3(.2,.16,.2)");
/** Every light is one of the card's: thin and even with a clean edge, or broad and flat. Stones, dust (5 to 7) and the star (8) are cut from it. */
const PIECES = piecesOf(150, 9, [1350, 150], `if(k.x>75.){ float e=1.-abs(q.y), wide=k.x>82.?1.:0.; float x=abs(q.x)*k.y; a=mix(smoothstep(1.8,.8,x)*.8,smoothstep(1.,.86,abs(q.x)/(.05+.035*(.5-.5*q.y)))*.26,wide); a*=smoothstep(0.,.3,e); b=mix(c.rgb,vec3(1.),(1.-wide)*smoothstep(1.2,.2,x)*.35); }
  else if(k.x>52.5){ float e=1.-abs(q.x); a=smoothstep(1.7,.8,abs(q.y)*k.y)*smoothstep(0.,.05,e)*.85; b=c.rgb; }
  else { a=smoothstep(1.,.55,abs(q.x)+abs(q.y)*1.7); }`);

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, f = frame(t, END, k.shot, true), { env, whole, ink, sheen } = f, vel = f.vel.map((v) => v * .9), gone = 1 - whole, open = 0;
  const flash = bump(t, HIT - .06, HIT + .04, HIT + .1, HIT + .6) * .4 + bump(t, OUT, OUT + .1, OUT + .25, OUT + 1) * .5 + bump(t, DOWN - .02, DOWN + .06, DOWN + .12, DOWN + .8), quiet = bump(t, HIT + .1, 4.5, OUT, OUT + .12) * .4 + bump(t, HIT + .1, 4.5, OUT + .5, DOWN) * .6, charge = ease(t, OUT - .1, OUT) * (1 - ease(t, DOWN, DOWN + .45)), him = FLIGHT(t), below = UNDER(t);
  gl.disable(gl.BLEND);
  const night = 1 - .72 * quiet, run: number[] = []; for (let i = 0; i < 12; i++) run.push(...UNDER(Math.max(HIT, t - i * .1)));
  // What she does, the small one and the one on the screen: up after it, down with it, along the ground, thrown back, and forward at the stroke.
  const rises = bump(t, CROUCH, 1.5, 2.6, 3.15), dives = bump(t, 3.0, 3.5, HIT + .3, 4.4), seeks = bump(t, 4.1, 4.6, 5.1, 5.7), thrown = bump(t, OUT - .02, OUT + .24, DOWN - .35, DOWN), strikes = bump(t, DOWN - .2, DOWN + .08, DOWN + .4, STILL), blow = env * (.7 + 1.1 * bump(t, HIT, HIT + .2, HIT + .4, HIT + 1.2) + 1.4 * bump(t, OUT - .1, OUT + .2, OUT + .7, OUT + 1.2) + 1.3 * bump(t, DOWN, DOWN + .15, DOWN + .4, DOWN + 1.1));
  k.quad(programs.land, { show: [.075 * rises - .085 * dives + .06 * seeks + .1 * thrown - .08 * strikes + env * .014 * Math.sin(t * 1.5), -7 * dives - 9 * seeks + 6 * thrown + 7 * strikes, -7 * rises + 9 * dives - 8 * thrown + 7 * strikes, .05 * rises + .07 * dives + .1 * thrown + .13 * strikes], gust: [blow, rises + .6 * dives + thrown + strikes], L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, "run[0]": run, hole: [HOLE[0], HOLE[1], 104 * ease(t, 3.62, 3.8) * (1 - ease(t, OUT + .1, DOWN))], look_: [flash, quiet, bump(t, HIT, HIT + .3, OUT + .1, OUT + .5) * (.5 + .5 * ease(t, GLOW, OUT - .1)), bump(t, 1.7, 2.4, 3.1, 3.8)] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); if (programs.bits.at.open) gl.uniform1f(programs.bits.at.open, open);
  const start = () => { k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }, shut = () => { k.bits(programs.bits); k.clear(); usual(); };
  /** The dust of the card: a brushed streak that flies the way it was thrown. */
  const dust = (x: number, y: number, r: number, turn: number, i: number, a: number) => a > .01 && piece(k, x, y, r, turn, .5 * rnd(i), 5 + (i % 3), a * gone, night + .1 * quiet);
  const glim = (x: number, y: number, r: number, c: number[], a: number, long = 1, turn = 0) => a > .01 && k.bit(x, y, r * long, turn, c[0], c[1], c[2], a * gone, 52, 0);
  const streak = (x: number, y: number, r: number, turn: number, c: number[], a: number, fat = 1) => a > .01 && k.bit(x, y, r, turn, c[0], c[1], c[2], a * gone, 53, r / fat);
  let thick = .6;
  /** Rock that breaks: stones thrown from one place, and the dust of it. `aim` is where to, `wide` how far apart. */
  const burst = (at: number, x: number, y: number, size: number, n: number, seed: number, life = 1.5, aim = -1.57, wide = 2.3, floor = true) => { const age = t - at; if (age < 0 || age > life + .3) return;
    for (let i = 0; i < n * .32; i++) { const a = rnd(i + seed) * 6.2832, go = 1 - Math.exp(-age * 3.2), r = size * (60 + 70 * rnd(i + seed + 1)); const way = floor ? -Math.abs(a - 3.1416) * .82 - .28 : a, far = size * 330 * go * (.25 + .75 * rnd(i + seed + 2)); dust(x + Math.cos(way) * far, y + Math.sin(way) * far * .8, r * (.6 + .75 * go), way, i + seed, thick * bump(age, 0, .06, life * .3, life)); }
    for (let i = 0; i < n; i++) { const a = aim + (rnd(i + seed + 5) - .5) * wide, v = size * (260 + 560 * rnd(i + seed + 6)), gx = x + Math.cos(a) * v * age * .85 + (rnd(i + seed) - .5) * 60 * size, gy = y + Math.sin(a) * v * age + size * 640 * age * age; if (floor && gy > y + 60 * size && age > .3) continue; piece(k, gx, gy, size * (8 + 26 * rnd(i + seed + 7) ** 2), i + age * 5 * (rnd(i + seed + 8) - .5) * 2, 0, [0, 1, 3, 4][i % 4], bump(age, 0, .03, life * .8, life) * gone, night + .12 * quiet); } };

  /* Cynthia: the coat and the hair blow, stronger at every blow; she points where it is to go. */
  const arm = .7 * bump(t, CROUCH, 1.35, 2.0, 2.6) + bump(t, POINT, POINT + .4, HIT + .15, 4.4) + bump(t, DOWN - .3, DOWN + .02, DOWN + .5, STILL), lean = -.09 * rises + .1 * dives - .05 * seeks - .16 * thrown + .13 * strikes + .012 * env * Math.sin(t * 1.5);
  const lady: Sway = (l, j) => (l === 0 ? 0 : l === 3 ? (j === 1 ? -.36 : -.3) * arm + .015 * env * Math.sin(t * 1.6) : l === 1 ? -.12 * rises + .13 * dives - .12 * seeks - .1 * thrown + .1 * strikes + .02 * env * Math.sin(t * 1.3) : l > 5 ? -lean * (j === 1 ? .9 : .3) : [0, 0, .07, 0, .09, -.07][l] * blow * Math.sin(t * 3.4 - j * .9 + l));
  LADY.draw(k, programs.lady, 0, 0, 0, { pose: [231 + 125 * lean, 390 + 5 * dives + 4 * strikes, 1 / S.s, lean], face: 1, alpha: gone, T: t, mood: [.3 * flash - .72 * quiet, 0, 0, 0] }, lady);

  /* The flight. Air, and then stone and light, winds round it like a screw: half of it behind, half of it in front. */
  const flying = t < 4.1, h = heading(t);
  const fell = clamp((him[1] + 60 - TOP[1]) / (HOLE[1] - TOP[1])), screw = (front: boolean) => { if (t < 3.3 || t > 4.3) return; const from = ease(t, HIT + .02, HIT + .5) ** 1.5, to = t > HIT ? 1 : fell;
    const spot = (n: number, w: number) => { const turn = n * 27 - t * 23 + w * 2.0944, wide = mix(96, 20, n ** 1.4) * (1 + .35 * from); return [mix(TOP[0], HOLE[0], n) + Math.sin(turn) * wide, mix(TOP[1], HOLE[1] - 4, n) + Math.cos(turn) * wide * .24, Math.cos(turn)]; };
    for (let w = 0; w < 3; w++) for (let i = 0; i < 150; i++) { const n = i / 150; if (n < from || n > to) continue; const [ax, ay, z] = spot(n, w), [bx, by] = spot(n + 1 / 150, w); if (z > 0 !== front) continue; const c = w === 0 ? TEAL : w === 1 ? PINK : [.93, .9, .84]; streak((ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) * .53, Math.atan2(by - ay, bx - ax), c, (front ? .95 : .5) * clamp((n - from) * 7) * (1 - ease(t, 4.05, 4.3)), w === 2 ? 1.2 : 2.1); }
    if (!front) for (let i = 0; i < 26; i++) { const n = (i + .5) / 26, born = 3.34 + .32 * n, age = t - born; if (age < 0 || age > .8) continue; dust(mix(TOP[0], HOLE[0], n) + (rnd(i + 31) - .5) * 90 * (1 + age), mix(TOP[1], HOLE[1], n) + 60 * age, 70 + 60 * rnd(i + 32), 1.69 + .12 * (rnd(i + 33) - .5), i, .6 * bump(age, 0, .05, .2, .8)); } };
  start();
  if (t < 3) burst(LEAP + .02, 300, 800, .95, 30, 400, 1.3);
  // The lights of the hall turn after it and follow it over the ground, thin ones and a broad one, as they are painted.
  const seek = bump(t, HIT + .1, HIT + .5, GLOW, OUT - .2);
  if (seek > 0) for (const [i, sx, sy, kind] of [[0, 372, 84, 80], [1, 527, 160, 84], [2, 629, 200, 80], [3, 425, 110, 84]]) { const [bx, by] = UNDER(t - .1 - i * .05), dx = bx - sx, dy = by - sy, l = Math.hypot(dx, dy) / 2, c = i % 2 ? PINK : TEAL; k.bit((sx + bx) / 2, (sy + by) / 2, l, Math.atan2(dy, dx) - 1.5708, c[0], c[1], c[2], gone * seek * .85, kind, l); }
  // Where it runs, the ground jumps.
  thick = .55; for (let i = 0; i < 19; i++) { const when = HIT + .22 + i * .1; if (when > OUT - .45) break; const [x, y] = UNDER(when), n = .3 + .5 * clamp((y - 540) / 260); burst(when, x + 36, y - 6, n * 1.15, 12, 100 + i * 17, .8); } thick = .7;
  // Up out of the ground: straight lights, like those in the hall, and through them comes Garchomp.
  if (t > OUT - .06 && t < OUT + 1.4) for (let i = 0; i < 13; i++) { const a = (i - 6) * .19 + .05 * Math.sin(i * 9), go = ease(t, OUT - .06 + rnd(i) * .05, OUT + .16), l = 760 * go, c = i % 2 ? PINK : TEAL; for (let n = 0; n < 1; n++) k.bit(388 + Math.sin(a) * l, 850 - Math.cos(a) * l, l, a, c[0], c[1], c[2], gone * .9 * go * (1 - ease(t, OUT + .5 + .4 * rnd(i + 4), OUT + 1.35)), i % 3 === 1 ? 84 : 80, l); }
  screw(false); shut();

  /* Garchomp */
  const free = ease(t, LEAP, 1.9), lag = flying ? clamp(heading(t - .14) - h, -.9, .9) * free : 0, crouch = bump(t, CROUCH, LEAP - .08, LEAP, LEAP + .2), swept = flying ? free : 0, rise = bump(t, OUT, OUT + .2, T0 + .55, DOWN), wind = bump(t, T0 + .2, T0 + .56, T0 + .62, DOWN), cut = bump(t, T0 + .7, DOWN, DOWN + .06, DOWN + .6), land = bump(t, DOWN - .04, DOWN + .07, DOWN + .14, DOWN + .7), roar = bump(t, OUT + .2, OUT + .4, T0 + .55, T0 + .8);
  const how: Sway = (l, j) => env * Math.sin(t * 1.7 - j * .7 + l) * [0, .01, .02, .006, 0, 0, 0, .004, .045][l] + crouch * [0, .06, .05, .05, 0, 0, 0, -.1, -.1][l]
    + swept * ([0, .02, -.14, -.05, 0, 0, .13, .16, .1][l] + .03 * Math.sin(t * 8 - j * 1.2 + l) * [0, 0, 1, .4, 0, 0, 1, 1, 2.2][l]) + clamp(lag * [0, -.08, .1, .05, 0, 0, .16, .18, .3][l], -.19, .19)
    + rise * [0, -.05, -.13, -.06, 0, 0, .1, .13, .16][l] + (wind * -.13 + cut * .085) * (l === 3 ? 1 : l === 1 ? -.3 : l === 2 ? .7 : 0) + roar * (l === 1 ? -.05 + .012 * Math.sin(t * 21) : 0) + land * [0, .06, .07, .04, 0, 0, 0, -.05, .12][l];
  if (flying || t > OUT - .2) {
    const [x, y] = flying ? him : at(t), turn = flying ? free * (h + HEAD) + crouch * .05 : -.42 * (1 - ease(t, OUT, OUT + .45)) - .15 * wind + .12 * cut * (1 - ease(t, DOWN, DOWN + .3)), size = flying ? mix(1, .5, ease(t, 1.45, 2.3)) * mix(1, 1.12, ease(t, 3, 3.5)) : mix(.86, 1.16, ease(t, OUT, T0 + .4)) - .16 * ease(t, T0 + .56, DOWN + .02);
    const fall = bump(t, 3.2, 3.34, 3.72, 3.84), long = 74 * fall, rush = [long * Math.sin(turn) / 2010 * C.s / 1.1, long * Math.cos(turn) / 1890 * C.s / 1.1, fall > .01 ? 1 : 0];
    if (y > -390) CHOMP.draw(k, programs.chomp, 0, 0, 0, { M: 1, open, over: -5000, rush, tuck: .5 * fall, hole: [HOLE[0], HOLE[1], flying ? ease(t, 3.5, 3.68) : 0], seat: flying ? 1 - ease(t, LEAP, LEAP + .16) : ease(t, DOWN - .04, DOWN + .25), lit: [.16 * bump(t, 1.9, 2.4, 3.2, 3.7), .4 * bump(t, 1.9, 2.4, 3.3, 3.7) + charge * .3], pose: [x, y + 9 * land, size / C.s, turn], face: 1, alpha: gone, T: t, mood: [.18 * flash, 0, !flying && t < T0 + .1 ? 850 : flying && t > 3.2 ? HOLE[1] + 12 : 20000, 0] }, how); }

  /* Of what runs along under the ground one sees the fin, as of a shark. */
  const fin = bump(t, 4.0, 4.32, 4.88, 5.2);
  if (fin > 0) { const v = .56, [x, y] = below; CHOMP.draw(k, programs.chomp, 0, 0, 0, { M: 1, open, over: -5000, rush: [0, 0, 0], tuck: 0, hole: [0, 0, 0], seat: 0, lit: [.55, .4], pose: [x - 50, y + 372 * v + 32 - 118 * fin, v / C.s, .2 + .03 * Math.sin(t * 11)], face: 1, alpha: gone, T: t, mood: [0, 0, y - 12, 0] }, (l, j) => (l === 1 ? .03 * Math.sin(t * 9 - j) : 0)); }

  start();
  screw(true);
  burst(3.62, HOLE[0], HOLE[1] + 14, .8, 40, 10, 1.1); burst(3.8, HOLE[0] - 6, HOLE[1] + 16, .95, 44, 60, 1.2);
  if (t > 3.62 && t < OUT) for (let i = 0; i < 22; i++) { const a = -.25 + 3.6 * rnd(i + 3), go = ease(t, 3.62 + .1 * rnd(i), 3.84 + .1 * rnd(i)); piece(k, HOLE[0] + Math.cos(a) * (74 + 58 * rnd(i + 5)) * go, HOLE[1] + 6 + Math.sin(a) * (18 + 24 * rnd(i + 6)) - 24 * Math.sin(go * 3.14), (6 + 20 * rnd(i + 7) ** 1.6) * go, i * 2.1, 0, [0, 1, 3, 4][i % 4], gone * (1 - ease(t, OUT - .25, OUT)), night); }
  if (t > GLOW && t < OUT + .1) for (let i = 0; i < 40; i++) { const at = GLOW + rnd(i) * .6, age = t - at; if (age < 0 || age > .6) continue; const x = 385 + (rnd(i + 3) - .5) * 420, y = 800 + (rnd(i + 5) - .5) * 110; piece(k, x, y - 190 * age + 260 * age * age, 3 + 7 * rnd(i + 7), i + age * 4, 0, i % 5, bump(age, 0, .06, .45, .6)); }
  thick = .45; burst(OUT - .03, 388, 850, 1.75, 110, 600, 1.1, -1.57, 2.5); burst(OUT + .05, 388, 700, 1.2, 36, 750, 1.2, -1.57, 5, false);
  // Fine grit hangs in the air, as in the picture.
  if (t > OUT && t < STILL) for (let i = 0; i < 70; i++) { const age = t - OUT, a = -1.57 + (rnd(i + 20) - .5) * 2.6, v = 250 + 850 * rnd(i + 21), d = v * slow(age, 2.6) * 1.5; glim(388 + Math.cos(a) * d, 850 + Math.sin(a) * d + 26 * age * age, 1.6 + 2.4 * rnd(i + 22) ** 2, SPECK, .9 * bump(age, .15, .5, 1 + rnd(i), 1.7 + rnd(i) * .7), 1, i * 2.4 + age * 3); }
  // The stroke.
  // It lands: the ground jumps up all round it, and light runs along the blade.
  thick = .42; burst(DOWN - .02, 170, 850, 1.35, 60, 800, 1.5, -2.0, 1.9); burst(DOWN, 520, 850, 1.3, 60, 900, 1.5, -1.2, 1.9); burst(DOWN + .03, 350, 880, 1.6, 34, 1000, 1.3, -1.57, 2.8);
  if (t > DOWN - .16 && t < DOWN + .4) { const p = ease(t, DOWN - .16, DOWN + .2), a = bump(t, DOWN - .16, DOWN - .06, DOWN + .12, DOWN + .4), bx = mix(230, 775, p), by = mix(812, 560, p); k.bit(bx, by, 260, -.435 + 1.5708, .62, .93, .94, a * gone, 80, 260); piece(k, bx, by, 24 + 38 * a, .1 * p, 0, 8, a * gone); }
  for (let i = 0; i < 26; i++) { const life = 3 + 3 * rnd(i + 60), p = ((t + 20 * rnd(i + 61)) % life) / life; piece(k, 60 + 620 * rnd(i + 62) + 60 * p, 840 - 300 * rnd(i + 63) - 50 * p, 2.5 + 4 * rnd(i + 64), i + t * (rnd(i) - .5), 0, i % 5, .9 * env * bump(p, 0, .2, .75, 1)); }
  shut();
  layHome(k, t, END, ink, CARD.w);
}

function score({ wind, thud, say }: Sounds) {
  const rock = (at: number, how: number, side = 0) => { thud(at, 74, 30, .75 * how, .55); wind(at, 1.1, { deep: true, kind: "lowpass", tone: [[0, 900], [.3, 480], [1, 160]], loud: [[.05, .8 * how], [.5, .25 * how]], pan: [side, side] }); wind(at, .6, { kind: "bandpass", tone: [[0, 1700], [1, 1100]], loud: [[.06, .32 * how], [.5, .08 * how]], q: .6, pan: [side, side] }); };
  say(445, CROUCH - .02, .7, 1); rock(LEAP + .02, .6);
  // The air: soft, nearly still before the lights, and then all of it at once.
  wind(LEAP, 1.3, { kind: "bandpass", tone: [[0, 420], [.4, 850], [1, 560]], loud: [[.25, .45], [.7, .18]], q: .6, pan: [0, -.3] });
  wind(3.0, .76, { kind: "bandpass", tone: [[0, 420], [1, 1300]], loud: [[.4, .2], [.95, .9]], q: .7, pan: [-.1, .3] }); rock(HIT, 1.15, .25);
  // The light goes; it runs along under us.
  wind(HIT + .05, 1.0, { kind: "bandpass", tone: [[0, 2200], [1, 1500]], loud: [[.3, .1], [.9, .04]], q: 2, pan: [.4, 0] });
  wind(HIT + .2, OUT - HIT - .2, { deep: true, kind: "lowpass", tone: [[0, 170], [.6, 150], [1, 380]], loud: [[.15, .5], [.6, .55], [.98, 1]], pan: [.5, 0] }); for (let i = 0; i < 9; i++) rock(HIT + .4 + i * .22, .14 + .025 * i, [.2, 0, -.2, -.4, -.5, -.5, -.4, -.2, 0][i]);
  rock(OUT, 1.35); thud(OUT, 52, 26, 1.2, .7); say(445, OUT + .16, 1, .86); wind(OUT, 1.2, { kind: "bandpass", tone: [[0, 900], [1, 500]], loud: [[.05, .5], [.5, .16]], q: .5 });
  wind(DOWN - .3, .55, { kind: "bandpass", tone: [[0, 800], [.5, 1900], [1, 1200]], loud: [[.5, .65], [.8, .12]], q: .8, pan: [-.6, .6] }); rock(DOWN, 1.4); thud(DOWN, 50, 24, 1, .6);
}

export const cynthiaGarchomp: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .45 * bump(t, HIT, HIT + .03, HIT + .05, HIT + .45) + .14 * bump(t, GLOW, OUT - .05, OUT, OUT + .02) + .7 * bump(t, OUT, OUT + .03, OUT + .06, OUT + .6) + .6 * bump(t, DOWN, DOWN + .03, DOWN + .05, DOWN + .4), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [445], net: [100, 124], programs: { home: REST, land: LANDS, chomp: INTO, lady: LADY.shader, bits: PIECES }, paint, score };
