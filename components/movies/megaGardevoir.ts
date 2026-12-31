// Mega Gardevoir ex, Mega Evolution 178. The window stays as it is painted and only goes dark; the four of them draw the spiral. A star circles in round the middle and is a Ralts; a turn further in it is Kirlia, one more and it is Gardevoir, near and large in front, small behind, with stars and petals along the way they came; in the middle all the glass lights up, Mega Gardevoir turns out of it with her gown, and the three she has been circle out to their places.
// The window, the four of them and the stars are the painting itself, taken apart; while they are away from their places the three are whole, painted in the same way (`kin`), and move every limb; the window behind them never moves.
import { BIT, bump, ease, mix, NOISE, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, landOf, slow, soften, HOME as REST, layHome } from "./hand";
import { posesOf, type Sway } from "./poses";

const CARD = { w: 733, h: 1024 }, END = 10.7;
const FALLS = 1.5, RALTS = 2, KIRLIA = 3.1, GARDEVOIR = 4.2, MEGA = 5.35, HOME = 7.8;
const MID = [368, 358];

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 372, 451, 389], [2.5, 368, 372, 318], [MEGA - .6, 368, 372, 318], [MEGA + 1.4, 369, 446, 388], [END - 1.9, 372, 451, 389]], .4)
  : soften([[.95, 372, 380, 660], [2.5, 368, 358, 600], [MEGA - .6, 368, 358, 600], [MEGA + 1.4, 367, 398, 673], [END - 1.9, 367, 400, 673]], .4));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .16) : 0);

/* ---------- The spiral ---------- */
/** How far round it is at `t`. On the card the three already show the way, against the clock: Ralts above leans to the left, Kirlia on the left dives head first, Gardevoir below sweeps to the right with her gown behind her. So each of them is at that side of the middle in the middle of its time. */
const angle = (t: number) => -1.5708 - 1.42 * (t - (RALTS + KIRLIA) / 2);
/** How far each is turned from its pose on the card, so that it always points along the way it goes. */
const along = (i: number, t: number) => angle(t) + 1.5708 * (i + 1);
/** Where the spiral is at `t`, and in the third place how near to us (-1 to 1). */
const spot = (t: number, tall: boolean) => { const far = (1 - .07 * Math.max(0, t - 1.8)) * (1 - ease(t, GARDEVOIR, MEGA)), a = angle(t), z = Math.sin(a); return [MID[0] + Math.cos(a) * far * (tall ? 92 : 165), MID[1] + z * far * (tall ? 132 : 100), z * Math.min(1, far * 2)]; };
/** One that unfolds out of the star at `from` and folds up into it again at `to`: how large it is, how solid, how much light. */
const unfold = (t: number, from: number, to: number) => { const open = ease(t, from - .08, from + .4) * (1 - ease(t, to - .4, to + .08)); return { size: mix(.12, 1, open), solid: ease(t, from - .08, from + .1) * (1 - ease(t, to - .1, to + .08)), light: 1.2 * Math.max(1 - ease(t, from + .06, from + .4), ease(t, to - .4, to - .08)) }; };
const speed = (at: (t: number) => number[], t: number) => { const a = at(t - .03), b = at(t + .03); return [(b[0] - a[0]) / .06, (b[1] - a[1]) / .06]; };

/* ---------- How it is drawn ---------- */
/* Glass: without light behind it, it is nearly black and violet; with light, its colours stand. */
const GLASS = `uniform float night, front, lamp; uniform vec2 at_;
vec3 glass(vec3 c, vec2 p){ float d=length(p-at_), dark=night*mix(1.,smoothstep(front-60.,front+90.,d),step(.5,front)), l=dot(c,vec3(.3,.55,.15)); vec3 n=mix(c,vec3(l),.25); n=n*n*vec3(.34,.26,.62)+vec3(.012,.006,.035); vec3 lit=c*(.55+.75*c); float near=lamp*exp(-d*d/30000.); n=mix(n,lit,clamp(near,0.,1.));
  return mix(c,n,dark)+c*vec3(1.,.95,.7)*night*exp(-pow((d-front)/46.,2.))*step(.5,front); }`;
const LAND = landOf(CARD, 30, `${GLASS} uniform float sheet_;
`,
  `vec3 a=glass(land(p),p); float b=(p.x*.8+p.y*.6-sheet_)/70.; a+=a*vec3(.9,.8,1.1)*exp(-b*b); return a;`, "vec3(.1,.06,.16)");
const SHEET = [2570, 1700];
/* One of them. `who`: 0 Ralts, 1 Kirlia, 2 Gardevoir, 3 Mega Gardevoir. `wide` below 1 is a turn on the toes. */
const WHO: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot, size; uniform vec3 cam; uniform vec4 sheet, part, pose, move; uniform float T, who, wide; out vec2 u, w, own;
vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
void main(){ u=(sheet.xy+a*sheet.zw)/size; vec2 p=part.xy+a*part.zw, g=p; own=p; float live=move.x;
  if(who<.5){ float b=smoothstep(262.,330.,g.y); p+=b*live*vec2(1.6*sin(T*1.3+g.y*.02),.8*sin(T*1.1)); }
  else if(who<1.5){ float fan=smoothstep(320.,170.,g.y); p+=fan*live*vec2(1.8*sin(T*1.2+g.y*.012),1.*sin(T*1.1+g.x*.02)); float tip=smoothstep(200.,335.,g.x)*smoothstep(260.,170.,g.y); p.y+=tip*live*1.8*sin(T*1.3); }
  else if(who<2.5){ /* The gown in long waves, out to its corner, and the arm that lies along it; the head on its neck. */
    float far=smoothstep(590.,20.,g.x), at=T*1.15+g.x*.0115, a_=live*.16+move.w; p.y+=a_*(2.+16.*far*far)*sin(at); p.x+=a_*5.*far*sin(at*.8+g.y*.012);
    float head=smoothstep(548.,500.,g.y)*smoothstep(520.,560.,g.x); p+=head*(turn(g,vec2(622.,540.),move.y)-g); }
  else {
    float hem=smoothstep(470.,900.,g.y); vec2 q=g;
    /* Her head, the ribbon, both arms from the shoulder, and the long gown in waves that run out to its tip. */
    float head=smoothstep(385.,352.,g.y)*smoothstep(290.,320.,g.x)*(1.-smoothstep(.0,1.,smoothstep(455.,470.,g.x)*smoothstep(300.,330.,g.y))); vec2 h=turn(q,vec2(395.,372.),move.y+.012*live*sin(T*1.2)); p+=head*(h-q);
    float left=smoothstep(395.,330.,g.x)*smoothstep(372.,386.,g.y)*smoothstep(470.,448.,g.y); p+=left*(turn(q,vec2(395.,385.),move.z+.014*live*sin(T*1.2))-q);
    float right=smoothstep(462.,490.,g.x)*smoothstep(405.,385.,g.y)*smoothstep(300.,318.,g.y); p+=right*(turn(q,vec2(462.,362.),-move.z-.014*live*sin(T*1.2+.7))-q);
    p+=hem*live*vec2(2.6*sin(T*1.2-g.y*.011),1.2*sin(T*1.3+g.x*.016));
    /* She turns out of the spiral, and the gown comes round after her, the hem last. */ float lag=move.w*hem*hem; p.x+=lag*(74.*cos((g.x-395.)*.0062)); p.y-=lag*26.*sin((g.x-395.)*.0075+.4); }
  p-=foot; p*=vec2(wide,1.)*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+foot+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H, O; uniform float seat, clear_; uniform float alpha, T, open_, glow, who, wide;
${NOISE}
${GLASS}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(H,u); float a=c.a*alpha; if(seat>0.&&who>1.5){ vec3 z=texture(O,(clamp(own,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; a*=mix(1.,who>2.5?z.g:z.r,seat); } vec3 b=c.rgb; float edge=0., line=0.;
  if(who>2.5&&open_<1.){ /* The gown runs out from the waist, one side ahead of the other as she turns, with a clean hem in soft folds, lined like the rest of the painting. */ vec2 d=own-vec2(395.,430.); float th=atan(d.x,max(d.y,1.)), r=(length(d*vec2(.8,1.))+34.*th+9.*abs(sin(th*7.+.6)))*smoothstep(0.,50.,d.y), f=open_*640.; a*=smoothstep(f+1.2,f-1.2,r); edge=.3*smoothstep(f-90.,f,r); line=smoothstep(f-5.,f-3.,r); }
  if(a<.004) discard; b=mix(b,b*(.62+.55*b),.35*glow); b=mix(glass(b,w),b,clear_); b=mix(b,vec3(1.,.97,.86),clamp(glow*.8+edge*.85,0.,1.)); b=mix(b,vec3(.5,.34,.5),line*.8*(1.-.6*min(1.,glow))); b*=mix(.72,1.,smoothstep(0.,.8,abs(wide))); o=vec4(b,a); }`];
/* 0 a star as they are painted, with eight points; 1 a glint; 2 a petal; 3 a ring of light. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; ${NOISE}
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float a=0., r=length(q), add=1.; vec3 b=c.rgb;
  if(k.x<.5){ float g=abs(mod(atan(q.y,q.x)+.3927,.7854)-.3927), e=.44/(cos(g)*.44+sin(g)*1.62); a=smoothstep(e,e-.05,r); b=mix(b,min(vec3(1.),b*1.25+.12),smoothstep(.6,0.,r)); }
  else if(k.x<1.5){ vec2 s=abs(q); a=clamp(1.15-(s.x*s.y*70.+max(s.x,s.y)*1.15),0.,1.); add=0.; }
  else if(k.x<2.5){ vec2 s=vec2(q.x,q.y+.32*q.x*q.x-.08); float e=length(s*vec2(1.05,2.1+k.y)); a=smoothstep(1.,.88,e); b=mix(b*.62,b,smoothstep(1.,.74,e)); b*=.86+.2*s.x; }
  else { float h=ns(vec2(atan(q.y,q.x)*6.+20.,k.y*9.)); a=smoothstep(.05,0.,abs(r-.9))*(.4+.6*h); add=0.; }
  o=vec4(b,add)*a*c.a; }`];

/* ---------- What they do ---------- */
/** On the sheet, on the card, and what it stands on. */
const BOX = [{ sheet: [1190, 1030, 380, 450], part: [465, 150, 190, 225], foot: [545, 272] }, { sheet: [1580, 1030, 580, 660], part: [50, 145, 290, 330], foot: [192, 272] }, { sheet: [1190, 0, 1370, 1020], part: [20, 395, 685, 510], foot: [400, 640] }, { sheet: [0, 0, 1180, 1580], part: [135, 170, 590, 790], foot: [395, 430] }];
/** Ralts and Kirlia as they are on the card, leaning in the air and dancing head down: the same figures, whole, and everything on them hangs on a joint. */
const LOOK = `vec3 b=c.rgb; b=mix(b,b*(.62+.55*b),.35*mood.x); b=mix(glass(b,w),b,.86); c.rgb=mix(b,vec3(1.,.97,.86),clamp(mood.x*.8,0.,1.));`, KIN: [number, number] = [2016, 1360];
const DANCERS = [
  posesOf([{ part: [1200, 0, 800, 960], ways: [[[1672, 488, 48], [1648, 592, 80], [1584, 728, 120], [1480, 840, 136]], [[1608, 496, 48], [1568, 368, 216], [1540, 200, 256]], [[1728, 536, 32], [1832, 592, 48], [1944, 588, 40]], [[1712, 712, 48], [1768, 824, 56], [1904, 880, 48]]] }], [[1, 1], [0, 2], [0, 1.6], [2, 1.2]], KIN, LOOK, GLASS),
  posesOf([{ part: [0, 0, 1200, 1360], ways: [[[352, 744, 48], [328, 620, 56], [320, 504, 64]], [[368, 784, 56], [384, 888, 184], [344, 1040, 184], [384, 1220, 104]], [[248, 888, 96], [152, 952, 136], [48, 952, 120]], [[544, 776, 48], [688, 728, 80], [808, 728, 64]], [[304, 456, 56], [296, 312, 120], [336, 144, 160]], [[392, 440, 48], [544, 304, 72], [768, 152, 64], [1120, 48, 40]], [[384, 600, 64], [584, 480, 80], [800, 440, 120]], [[228, 712, 32], [208, 576, 40]]] }], [[1, 1], [0, 1.6], [1, 1.2, 1], [1, 1.4, 1], [2, 1.2], [2, 1.5], [1, 1.2], [0, 1.4, 1]], KIN, LOOK, GLASS)];
/** Where the joint they turn on is on the card: there each of them ends up again. */
const PLACE = [[572, 288], [132, 295]];
/** What hangs on them trails behind the way they go, and only trembles a little: where each limb points on the card, and how easily it gives. */
const HANGS: [way: number, soft: number][][] = [[[-1.6, .12], [-1.7, .05], [.1, .5], [.7, .62]], [[-1.6, .1], [1.7, .08], [3.1, .34], [0, .36], [-1.55, .5], [-.5, .3], [-.6, .5], [-1.8, .4]]];
const trail = (who: number, [vx, vy]: number[], turned: number, T: number, much: number): Sway => (l, j) => { const [way, soft] = HANGS[who][l], a = way + turned, pull = (-Math.cos(a) * vy + Math.sin(a) * vx) / 420; return much * (soft * Math.max(-.9, Math.min(.9, pull)) * (j > 1 ? .8 : 1) + (l > 1 ? .02 : .005) * Math.sin(T * 1.3 - j * .8 + l * 1.9)); };
/** How large (.25 is as on the card), and where that joint stands from the heart of the window. */
const TALL = [.25, .21, .34], BESIDE = [12, -50, 0], LOW = [22, 2, 34];
const SINCE = [RALTS, KIRLIA, GARDEVOIR, MEGA];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, tall = res[0] < res[1], { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const at = (n: number) => spot(n, tall), here = at(t), night = ease(t, .7, 1.75) * (1 - ease(t, MEGA + 1.3, MEGA + 1.6)), front = t > MEGA ? 1 + 900 * ease(t, MEGA + .05, MEGA + 1.35) : 0, beat = Math.max(...SINCE.slice(0, 3).map((s) => hit(t, s, 3)));
  const lamp = bump(t, FALLS - .1, RALTS + .1, MEGA + .8, MEGA + 1.6) * (.66 + .14 * beat), glass = { night, front, lamp, at_: t > MEGA ? MID : [here[0], here[1]] };
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...glass, sheet_: -900 });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const YELLOW = [.93, .92, .45], BLUE = [.64, .88, .93], PINK = [.95, .72, .85];
  const first = (n: number) => { const p = ease(n, FALLS - .45, RALTS - .1), q = at(n); return [mix(597, q[0], p), mix(202, q[1], p) - 34 * Math.sin(p * 3.14)]; };
  k.clear();
  // Drawn before the figures, so that it never lies on them. The way it has come stays behind it, a thin line of the card's stars and petals: that is the spiral.
  for (let i = 0; i < 300; i++) { const born = FALLS - .35 + (i / 300) * (MEGA - FALLS + .35), age = t - born, life = 1.3 + 1.1 * rnd(i + 11); if (age < 0 || age > life) continue;
    const [x, y, z = 0] = born < RALTS ? first(born) : at(born), loose = 9 + 13 * age, size = 1 + .35 * z, kind = i % 6 === 0 ? 0 : i % 3 === 1 ? 2 : 1, c = [YELLOW, PINK, BLUE][(i / 6) % 3 | 0], paint = kind === 2 ? (i % 2 ? BLUE : PINK) : c;
    k.bit(x + (rnd(i + 12) - .5) * loose, y + (rnd(i + 13) - .5) * loose + 5 * age * age, size * (kind === 0 ? 9 + 8 * rnd(i + 14) : kind === 2 ? 5 + 5 * rnd(i + 14) : 4 + 6 * rnd(i + 14)), i - age * 1.6, kind === 1 ? 1 : paint[0], kind === 1 ? .96 : paint[1], kind === 1 ? .82 : paint[2], ease(age, 0, .1) * (1 - ease(age, life * .4, life)), kind, kind === 2 ? rnd(i + 7) : 0); }
  k.bits(programs.bits); k.clear(); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
  const how = { H: 3, size: SHEET, res, cam, T: t, ...glass, glow: 0, open_: 1, wide: 1, O: 6, seat: 0, clear_: 0, move: [env, 0, 0, 0] };
  const draw = (who: number, more: object) => k.net(programs.who, { ...how, who, ...BOX[who], ...more });
  // As painted, until the light goes.
  if (t < 1.8) { const a = gone * (1 - ease(t, 1, 1.7)); for (const who of [0, 1, 3, 2]) draw(who, { pose: [0, 0, 1, 0], alpha: a, move: [env * .6, 0, 0, 0], seat: 1 }); }
  else {
    // Each of them dances until it is all light, and out of that light comes the next.
    const whole_ = (i: number, how: { pose: number[]; glow: number; alpha: number; T: number; much: number; v?: number[] }) => DANCERS[i].draw(k, programs[`kin${i}`], 0, 0, 0, { pose: how.pose, face: 1, alpha: how.alpha, T: t, mood: [how.glow, 0, 0, 0], ...glass }, trail(i, how.v ?? [0, 0], how.pose[3], how.T, how.much));
    for (let i = 0; i < 3; i++) { const from = SINCE[i], to = SINCE[i + 1]; if (t < from - .1 || t > to + .1) continue;
      const { size, solid, light } = unfold(t, from, to);
      // All three ride the spiral: larger where it comes near to us, and head first along the curve, as each of them is painted.
      const v = speed(at, t), near = 1 + .2 * here[2], r_ = .92 * along(i, t), grow = TALL[i] * near * (tall ? .8 : .86) * size;
      if (i === 2) { const big = .5 * (tall ? .78 : .88) * (grow / TALL[2]), c = [-46 * big, 36 * big], q = [c[0] * Math.cos(r_) - c[1] * Math.sin(r_), c[0] * Math.sin(r_) + c[1] * Math.cos(r_)]; draw(2, { pose: [here[0] - q[0] - 400, here[1] - q[1] + (tall ? 26 : 8) - 640, big, r_], clear_: .7, alpha: solid, move: [1, 0, 0, .3], glow: light }); }
      else { const k_ = grow / TALL[i]; whole_(i, { pose: [here[0] + BESIDE[i] * k_ * Math.cos(r_) - LOW[i] * k_ * Math.sin(r_), here[1] + BESIDE[i] * k_ * Math.sin(r_) + LOW[i] * k_ * Math.cos(r_) + 4, grow, r_], alpha: solid, T: t, much: 1, v, glow: light }); } }
    if (t > MEGA - .08) {
      const seat = ease(t, HOME + .3, HOME + .95), born = ease(t, MEGA - .08, MEGA + .95), out = (i: number) => ease(t, MEGA + .8 + i * .18, HOME + i * .12), show = (i: number) => { const p = out(i), box = BOX[i]; if (p <= 0) return;
        // They come out of her light beside her, and glide a quarter turn against the clock to their places, turned as far as they still have to go.
        const a = (1 - p) ** 1.5 * [1.25, 1.35, 1.1][i], to = i === 2 ? box.foot : PLACE[i], far = mix(.5, 1, p), x = (to[0] - MID[0]) * far, y = (to[1] - MID[1] - 20) * far, at = [MID[0] + x * Math.cos(a) - y * Math.sin(a), MID[1] + 20 + x * Math.sin(a) + y * Math.cos(a)];
        if (i === 2) { draw(2, { pose: [at[0] - box.foot[0], at[1] - box.foot[1], mix(.42, 1, p), a], glow: .9 * (1 - ease(p, .06, .4)), alpha: ease(p, 0, .1) * gone, move: [env, 0, 0, .3 * (1 - p)], seat }); return; }
        // The same figure flies home, and the star and the sleeve that lie over it on the card come last.
        const near = ease(t, HOME + i * .12, HOME + i * .12 + .3);
        if (t < HOME + .9) whole_(i, { pose: [at[0], at[1], mix(.12, .25, p), a], alpha: ease(p, 0, .1) * gone * (near < 1 ? 1 : 1 - ease(t, HOME + .45, HOME + .9)), T: t, much: 1 - ease(p, .5, .95), v: [260 * Math.sin(a + Math.atan2(y, x)) * (1 - p), -260 * Math.cos(a + Math.atan2(y, x)) * (1 - p)], glow: .9 * (1 - ease(p, .06, .4)) });
        if (near > 0) draw(i, { pose: [0, 0, 1, 0], glow: 0, alpha: near * gone, clear_: 1 - near, move: [env * ease(t, HOME + .4, HOME + 1), 0, 0, 0] }); };
      show(0); show(1);
      // She moves with them: rises a little and leans, her head goes after them, her arms come down and the gown round, all in one go and into her place on the card.
      const sway = bump(t, MEGA + .5, MEGA + 1.35, MEGA + 1.35, HOME + .15);
      draw(3, { pose: [-27 * (1 - born), -60 * (1 - born) - 16 * sway, mix(.14, 1, born), .065 * sway], alpha: ease(t, MEGA - .08, MEGA + .14) * gone, open_: t > MEGA + 1.5 ? 1 : .43 + .72 * ease(t, MEGA + .2, MEGA + 1.4), seat, glow: 1.25 * (1 - ease(t, MEGA + .2, MEGA + .85)), move: [env, -.16 * (1 - born) + .14 * sway, .74 * (1 - ease(t, MEGA + .3, HOME)), 1 - ease(t, MEGA + .3, HOME + .2)] });
      show(2);
    }
  }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); k.clear();
  // The star: from where Ralts wears it, on to the spiral and all along it; out of it each of them unfolds, and into it folds up again.
  const star = Math.max(ease(t, 1.05, 1.5) * (1 - ease(t, RALTS + .05, RALTS + .36)), ...SINCE.slice(1).map((c) => bump(t, c - .36, c - .08, c + .05, c + .36)));
  if (star > .01) { const [x, y] = t < RALTS ? first(t) : at(t); k.bit(x, y, 31 + 9 * star, -t * 2.2, YELLOW[0], YELLOW[1], YELLOW[2], star, 0, 0); }
  // Every time it changes: stars fly out of it, and a ring.
  SINCE.forEach((when, n) => { const [cx, cy] = n === 3 ? MID : at(when), age = t - when + .06, much = n === 3 ? 90 : 14; if (age < 0 || age > 2.6) return;
    if (age < 1 && n === 3) k.bit(cx, cy, 30 + (n === 3 ? 640 : 210) * slow(age, 2.4), 0, 1, .95, .8, .8 * ease(age, 0, .12) * (1 - ease(age, .25, 1)), 3, n);
    for (let i = 0; i < much; i++) { const j = i + n * 100, v = (n === 3 ? 260 : 170) + (n === 3 ? 620 : 260) * rnd(j + 1), far = 24 + slow(age, 2) * v, a = rnd(j) * 6.283 - (n === 3 ? 1.5 : 1) * Math.log(1 + far / 60), life = .9 + 1.5 * rnd(j + 2), c = [YELLOW, BLUE, PINK][j % 3]; if (age < life) k.bit(cx + Math.cos(a) * far, cy + Math.sin(a) * far + 14 * age * age, (5 + 13 * rnd(j + 4) ** 2) * (1 - .4 * age / life), a + age * 2.2, c[0], c[1], c[2], ease(age, 0, .1) * (1 - ease(age, life * .55, life)) * gone, i % 4 ? 0 : 1, 0); } });
  // When she is there, the petals are carried out from her on the same turn.
  const petals = bump(t, MEGA + .05, MEGA + .5, END - 2.8, END - 1.4);
  if (petals > .01) for (let i = 0; i < 48; i++) { const p = (rnd(i + 3) + t * (.17 + .05 * rnd(i + 4))) % 1, far = 24 + 350 * p, a = (i % 3) * 2.094 - 2.1 * Math.log(far / 262) - t * .8 + (rnd(i) - .5) * .55, c = i % 4 === 3 ? BLUE : PINK; k.bit(MID[0] + Math.cos(a) * far, MID[1] + Math.sin(a) * far * (tall ? 1 : .8), (3 + 6 * rnd(i + 6)) * (.6 + .5 * p), a * 1.6 + i, c[0], c[1], c[2], petals * bump(p, 0, .12, .82, 1), 2, rnd(i + 7)); }
  // The painted stars twinkle.
  [[368, 95, 34], [203, 118, 20], [527, 116, 20], [134, 200, 16], [597, 200, 16], [366, 850, 24], [262, 852, 14], [470, 852, 14], [188, 756, 10], [544, 754, 10]].forEach(([x, y, s], i) => { const on = Math.max(0, Math.sin(t * 2.1 + i * 1.9)) ** 7 * .7 * env * (1 - .7 * night) + 1.1 * hit(t, MEGA + .4 + .1 * i, 2.4); if (on > .03) k.bit(x, y, s * (1.1 + on), 0, 1, .98, .85, Math.min(1, on) * gone, 1, 0); });
  k.set(programs.bits, {}); k.bits(programs.bits);
  layHome(k, t, END, ink, 733);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.7, 1.3, { kind: "lowpass", tone: [[0, 1600], [1, 220]], loud: [[.3, .22], [.9, .06]] });
  wind(FALLS - .2, .85, { kind: "highpass", tone: [[0, 6200], [1, 2600]], loud: [[.5, .14], [.9, .22]], pan: [.5, 0] });
  say(280, RALTS + .2, .55, 1.05); say(281, KIRLIA + .15, .6, 1.02); say(282, GARDEVOIR + .15, .65, 1);
  [RALTS, KIRLIA, GARDEVOIR].forEach((at, i) => { wind(at - .22, .6, { kind: "bandpass", tone: [[0, 900 + i * 200], [.4, 2600 + i * 400], [1, 700]], loud: [[.35, .3 + i * .06], [.7, .1]], q: .9, pan: [-.5, .5] }); wind(at, .9, { kind: "highpass", tone: [[0, 5200], [1, 7600]], loud: [[.08, .13], [.5, .04]] }); });
  wind(MEGA - .7, .75, { kind: "bandpass", tone: [[0, 400], [1, 3000]], loud: [[.8, .4], [1, .2]], q: .8 }); thud(MEGA, 120, 40, .5, .55); wind(MEGA, 2.6, { deep: true, kind: "lowpass", tone: [[0, 1500], [.3, 700], [1, 200]], loud: [[.08, .6], [.5, .3]], pan: [.3, -.5] }); wind(MEGA + .2, 2.8, { kind: "highpass", tone: [[0, 3800], [.5, 5600], [1, 7000]], loud: [[.1, .2], [.5, .08]], pan: [-.4, .4] }); say(282, MEGA + 1, .95, .9);
  // Soft air under the three while they glide to their places.
  wind(MEGA + .8, 2.6, { kind: "bandpass", tone: [[0, 700], [.5, 1100], [1, 600]], loud: [[.3, .11], [.7, .07]], q: .7, pan: [.35, -.35] });
}

export const megaGardevoir: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, home: 9, mask: 1, card: 2, him: 3, kin: 5, seat: 6 }, voices: [280, 281, 282], net: [56, 64], programs: { home: REST, land: LAND, who: WHO, kin0: DANCERS[0].shader, kin1: DANCERS[1].shader, bits: BITS }, paint, score };
