// Magikarp & Wailord-GX, Team Up 161. Magikarp hangs in the air and only now notices it. Down it goes, smaller and smaller, and head first into the hole on Wailord's back, where it sticks. Wailord swells up, shakes, swells up more, and blows: Magikarp comes out like a cork, over and over, nearer and nearer, until it is as large as on the card, and the water bursts out behind it.
// Everybody and every drop is cut out of the picture, and what is new (the jet, the rings, the lines) is drawn as it is there: flat, white and pale blue, with a thick black line that is not quite steady.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.3, MID = [400, 320], WHALE = [215, 600], HOLE = [197, 524];
/* ---------- When ---------- */
const NOTICE = 1.35, FALL = 2, STUCK = 2.72, SWELL = 3.05, POP = 4.75, SPLASH = 6.35;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 300, 330, 330], [1.6, 300, 320, 310], [2.1, 330, 380, 389], [STUCK, 235, 560, 330], [3.4, 215, 560, 290], [4.6, 215, 555, 330], [5.1, 260, 450, 389], [5.7, 340, 350, 389], [SPLASH, 340, 360, 389], [8.4, 340, 430, 389], [9.3, 340, 430, 389]], .24)
  : soften([[.95, 330, 270, 500], [1.6, 320, 270, 470], [2.1, 340, 370, 600], [STUCK, 260, 540, 500], [3.4, 225, 555, 430], [4.6, 230, 550, 500], [5, 310, 370, 673], [5.35, 340, 275, 673], [5.8, 367, 275, 673], [SPLASH, 367, 325, 673], [8.4, 367, 330, 660], [9.3, 367, 330, 660]], .24));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .3 * hit(t, STUCK, 6) + .16 * ease(t, 3.6, POP) * (1 - ease(t, POP, POP + .1)) + .8 * hit(t, POP, 4) + .7 * hit(t, SPLASH, 4);

/* ---------- Magikarp's way: where it is, how large, how far it has turned ---------- */
const FLY = soften([[.3, 400, 320, 1, 0], [NOTICE, 400, 318, 1, 0], [1.75, 400, 306, 1.01, .05], [FALL, 398, 318, 1, .02], [2.3, 330, 400, .55, -.7], [2.58, 222, 468, .22, -1.5], [2.72, 205, 497, .17, -1.72], [POP, 205, 497, .17, -1.72]], .07);
const RISE = soften([[POP, 205, 497, .17, -1.72], [4.95, 226, 390, .22, -3], [5.35, 330, 240, .42, -5.9], [5.8, 440, 250, .74, -9.2], [6.15, 430, 300, 1.05, -11.6], [SPLASH, 404, 335, 1.16, -12.55], [6.75, 398, 326, 1.1, -12.7], [7.3, 400, 322, 1.02, -12.5], [8, 400, 320, 1, -12.5664], [9.3, 400, 320, 1, -12.5664]], .09);
const down = path(FLY), up = path(RISE), fly = (t: number) => (t < POP ? down(t) : up(t));

const FISH = limbs([
  { way: [[250, 300, 100], [400, 310, 150], [520, 330, 90]] },
  { way: [[535, 345, 50], [600, 370, 90], [640, 400, 120]], on: [0, 2], front: 2 },
  { way: [[365, 335, 14], [455, 345, 46], [545, 345, 30]], on: [0, 1], front: 3 },
  { way: [[222, 312, 12], [180, 335, 16], [140, 395, 18], [62, 395, 18]], on: [0, 0], front: 4 }, { way: [[285, 335, 12], [302, 420, 14], [350, 505, 16], [480, 545, 20]], on: [0, 0], front: 4 },
  { way: [[450, 200, 60], [455, 120, 70], [470, 60, 80]], on: [0, 1], front: 2 }, { way: [[385, 490, 60], [390, 560, 80]], on: [0, 1], front: 2 },
]);
const BLUE = limbs([{ way: [[150, 560, 70], [220, 585, 80], [300, 640, 60]] }, { way: [[312, 648, 26], [340, 680, 40], [370, 695, 50]], on: [0, 2], front: 3 }]);
/* `move` of Magikarp: where its eye looks (x, y), how wide its mouth is open, and how far it sinks into the hole. Of Wailord: how full it is, how much of that is in its cheeks, its eye shut. */
const FISH_ = figuresOf([3012, 1790], `if(who<.5){ vec2 m=vec2(236.,312.); float k=round1(p,m,vec2(46.,78.)); p.y=mix(p.y,m.y+(p.y-m.y)*(1.+move.z),k); p.x-=k*move.z*16.; p=limb(p); }`,
  `if(who<.5){ float e=length(own-vec2(333.,267.)); if(e<11.) b=vec3(1.); float f=length(own-vec2(333.,267.)-move.xy), px=fwidth(own.x); b=mix(b,vec3(.05),smoothstep(4.4+px,4.4-px,f)); }`, "", FISH.glsl + "\nfloat round1(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.35,length((p-c)/r)); }");
const BLUE_ = figuresOf([3012, 1790], `vec2 c=vec2(212.,575.), d=p-c; p=c+d*(1.+move.x*vec2(.2,.3)*smoothstep(150.,40.,length(d*vec2(.8,1.)))+move.x*.1); vec2 h=p-vec2(140.,575.); p+=h*move.y*.22*smoothstep(70.,10.,length(h)); p=limb(p);`,
  `float e=length((own-vec2(140.,566.))*vec2(1.,1.)); if(move.z>.5&&e<12.){ b=vec3(.365,.565,.79); vec2 q=own-vec2(140.,566.); float px=fwidth(own.x), s=abs(abs(q.y)-(q.x+7.)*.42+.2); b=mix(b,vec3(.05),smoothstep(1.7+px,1.7-px,s)*step(-7.,q.x)*step(q.x,6.)); }`, "", BLUE.glsl);
const LAND = landOf(CARD, 30, "uniform vec4 ring;", `
  float low=smoothstep(560.,700.,p.y); vec2 q=p+env*low*vec2(5.*sin(T*1.3+p.y*.05),3.*sin(T*1.9+p.x*.02)); vec2 e=min(p-30.,vec2(704.,872.)-p); q=mix(p,q,smoothstep(0.,30.,min(e.x,e.y))); return land(q);`, "vec3(.45,.75,.85)");
/* 0 a drop, 1 a line of speed, 2 a ring on the water, 3 the jet (its foot is at the left, its head at the right), 4 a small burst, 5 a round bubble of foam. `e` is how wide the black line is there. */
const BITS = bitsOf(`float px=fwidth(q.x)*1.2; vec3 INK=vec3(.045,.04,.05), PALE=vec3(.66,.86,.95), WHITE=vec3(1.); float wob=(ns(q*3.5+k.y*50.)-.5);
  if(k.x<.5){ float x=q.x*.5+.5, w=.50*sin(3.1416*pow(clamp(x,0.,1.),.62))*(1.-.35*x); float d=w-abs(q.y+wob*.10); a=smoothstep(-px,px,d+.0); b=mix(INK,WHITE,smoothstep(.13,.13+px,d)*step(.09,x)*step(x,.86)); b=mix(b,PALE,step(.5,b.r)*smoothstep(-px,px,q.y-.16+wob*.12)); }
  else if(k.x<1.5){ float x=q.x*.5+.5, w=.05*sin(3.1416*pow(clamp(x,0.,1.),.7))+.008; a=smoothstep(w+px,w-px,abs(q.y+(ns(vec2(q.x*2.+k.y*30.,k.y))-.5)*.09)); b=INK; }
  else if(k.x<2.5){ float r=length(q*vec2(1.,3.4))+wob*.05, d=abs(r-.86); a=smoothstep(.018+px*2.,.018,d); b=INK; float f=smoothstep(.05+px*2.,.05,abs(r-.8)); b=mix(WHITE,INK,a); a=max(a,f*.85); }
  else if(k.x<3.5){ float x=q.x*.5+.5, w=mix(.03,.23,pow(x,1.15))*(1.+.22*(ns(vec2(x*9.-T*13.,k.y*9.))-.5)*2.), y=q.y+(ns(vec2(x*4.-T*9.,4.))-.5)*.07*x; float lobes=.05*abs(sin(y*26.+k.y)), end=smoothstep(1.,.97,x+lobes); float d=min(w-abs(y),(1.-x-lobes)*1.); a=smoothstep(-px,px,d)*step(0.,x); float ln=c.r; b=mix(INK,WHITE,smoothstep(ln,ln+px,d)); float u=y/max(w,.01); b=mix(b,PALE,step(.5,b.r)*smoothstep(.35,.38,u)); for(int i=0;i<4;i++){ float g=float(i), s=u-(g-1.5)*.45; float on=step(.35,ns(vec2(x*5.-T*11.+g*9.,g))); b=mix(b,INK,on*step(.5,b.r)*smoothstep(.055,.03,abs(s)*w/.12)*step(x,.8)); } }
  else if(k.x<4.5){ float g=atan(q.y,q.x), r=length(q), n=floor(k.y*4.)+7., R=.66+.2*cos(g*n+wob*3.); float d=R-r; a=smoothstep(-px,px,d); b=mix(INK,WHITE,smoothstep(.09,.09+px,d)); b=mix(b,PALE,step(.5,b.r)*smoothstep(.0,.02,q.y-.2+wob*.2)*smoothstep(.3,.32,r)); }
  else { float r=length(q)+wob*.08; a=smoothstep(.9+px,.9,r); b=mix(INK,WHITE,smoothstep(.74+px,.74,r)); b=mix(b,PALE,step(.5,b.r)*smoothstep(.0,.03,q.y+q.x*.4-.22)); }`, "uniform float T;");

const DROPS: Figure[] = [[58, 150, 80, 1370, 1200], [40, 297, 96, 1500, 1200], [564, 122, 96, 1630, 1200], [587, 189, 100, 1760, 1200], [651, 404, 64, 1370, 1330], [639, 479, 72, 1500, 1330], [493, 540, 68, 1630, 1330]].map(([x, y, s, u, v]) => ({ sheet: [u, v, 120, 120], part: [x, y, s, s], foot: [x + s / 2, y + s / 2] }));
const ALL: Figure[] = [{ sheet: [0, 0, 1360, 1180], part: [40, 10, 680, 590], foot: MID }, { sheet: [1370, 0, 816, 868], part: [80, 60, 480, 510], foot: [335, 310] }, { sheet: [2196, 0, 816, 868], part: [80, 60, 480, 510], foot: [335, 320] }, ...DROPS];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel: [vel[0] * .4, vel[1] * .4], open: 0, ink, whole, sheen, ring: [0, 0, 0, 0] }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const [x, y, s, round] = fly(t), since = t - SPLASH, popped = t - POP, stuck = bump(t, STUCK - .06, STUCK, POP - .02, POP + .02), flying = t > FALL && t < STUCK ? 1 : t > POP && t < SPLASH ? 1 : 0;
  // How full Wailord is: in three gulps, and all out at once; then it wobbles.
  const full = t < POP ? .36 * ease(t, SWELL, SWELL + .35) + .3 * ease(t, 3.62, 3.95) + .42 * ease(t, 4.15, 4.5) + .05 * Math.sin(t * 46) * ease(t, 4.1, POP) + .1 * ease(t, 4.55, POP) : 1.18 * (1 - ease(t, POP, POP + .12)) - .34 * Math.exp(-popped * 3) * Math.cos(popped * 13) * ease(t, POP + .05, POP + .14), bob = 5 * Math.sin(t * 1.7) * env, dunk = 16 * hit(t, STUCK, 5) + 34 * Math.exp(-Math.max(0, popped) * 2.6) * Math.sin(Math.max(0, popped) * 8) * (popped > 0 ? 1 : 0);
  const flap = Math.sin(t * 15), calm_ = env * (1 - flying) * (1 - stuck), wild = flying + stuck * (.6 + .6 * ease(t, 3.6, POP)) + hit(t, SPLASH, 1.6), drag = t > FALL && t < STUCK ? 1 : t > POP && t < SPLASH ? .7 : 0;
  const fish = FISH.pose((l, j, u) => { const slowly = Math.sin(t * 3.1 - u * 2.2) * calm_; switch (l) {
    case 0: return .015 * slowly + .03 * Math.sin(t * 15) * wild; case 1: return (.07 * slowly + .2 * Math.sin(t * 17 - u * 1.5) * wild) * (1 + j * .4) - .1 * drag;
    case 2: return .1 * Math.sin(t * 4.2 - u) * calm_ + .26 * Math.sin(t * 21) * wild * (j ? 1 : .6); case 3: return .1 * Math.sin(t * 2.7 - u * 3) * env + .2 * Math.sin(t * 13 - u * 3) * wild + .28 * drag; case 4: return .02 * Math.sin(t * 2.5 - u * 3 + 1) * env + .025 * Math.sin(t * 12 - u * 3) * wild; case 6: return .025 * Math.sin(t * 3 - u * 2) * calm_ + .035 * Math.sin(t * 16 - u * 2) * wild;
    default: return .05 * Math.sin(t * 3 - u * 2 + l) * calm_ + .11 * Math.sin(t * 16 - u * 2) * wild; } });
  const whale = BLUE.pose((l, j, u) => (l ? (.12 * Math.sin(t * 2.4 - u) * env + .3 * Math.sin(t * 24) * ease(t, 4, POP) * (1 - ease(t, POP, POP + .2))) * (1 + j * .4) + .5 * hit(t, POP, 3) : .015 * Math.sin(t * 1.7 - u) * env));
  const how = { T: t, M: 1, ink, live: env, alpha: gone }, draw = drawer(k, "fish", ALL, how), over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.set(programs.bits, { T: t }); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); };
  k.clear(); const sit = [WHALE[0], WHALE[1] + bob + dunk], hole = [HOLE[0] + 6 * full, HOLE[1] - 23 * full + bob + dunk];
  // Lines round Wailord, as on the card: longer the fuller it is.
  const tense = env * (.62 + .5 * ease(t, SWELL, POP) * (1 - ease(t, POP + .5, POP + 1.4)));
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + .05 * Math.sin(i * 7), up_ = Math.sin(a) < -.35 && Math.cos(a) > -.75; if (up_) continue; const now = Math.floor(t * 7 + i * .4), l = (26 + 34 * rnd(i) + 10 * rnd(now + i)) * tense, r0 = 1 + .22 * full, X = sit[0] + 6 + Math.cos(a) * (138 * r0 + l), Y = sit[1] + Math.sin(a) * (92 * r0 + l); k.bit(X, Y, l, a + (rnd(i + now) - .5) * .08, 1, 1, 1, gone * env, 1, rnd(i)); }
  // Rings on the water under it.
  for (const at of [STUCK, 3.2, 3.8, 4.35, POP, POP + .3, SPLASH + .25]) { const u = t - at; if (u > 0 && u < 1.3) k.bit(sit[0] + 10, 690, 120 + 210 * slow(u, 1.8), 0, 1, 1, 1, (1 - ease(u, .5, 1.3)) * gone, 2, at % 1); }
  // The jet, from the hole to where Magikarp is.
  const jet = ease(t, POP, POP + .06) * (1 - ease(t, 6.05, 6.5)); if (jet > .01) { const head = ease(t, 5.9, 6.5), tx = mix(x - 40 * s, 300, head), ty = mix(y + 60 * s, 420, head), l = Math.hypot(tx - hole[0], ty - hole[1]) / 2 * (1 - .8 * head) + 24; const a = Math.atan2(ty - hole[1], tx - hole[0]); k.bit(hole[0] + Math.cos(a) * l * .97, hole[1] + Math.sin(a) * l * .97, l, a, mix(.05, .022, ease(l, 40, 220)), 1, 1, gone * Math.min(1, jet * 1.4), 3, .4); }
  // While it falls and flies there are lines behind it.
  if (flying) { const [x0, y0] = fly(t - .05), a = Math.atan2(y - y0, x - x0), v = ease(t, FALL + .1, FALL + .25) * (t < STUCK ? 1 - ease(t, 2.5, STUCK) : bump(t, POP, POP + .1, 5.9, SPLASH)); for (let i = 0; i < 11; i++) { const now = Math.floor(t * 16 + i * .3), side = (rnd(i + now) - .5) * 460 * s, back = (150 + 330 * rnd(i + now + 3)) * (.35 + s); k.bit(x - Math.cos(a) * back - Math.sin(a) * side, y - Math.sin(a) * back + Math.cos(a) * side, (26 + 60 * rnd(i + now + 5)) * (.5 + .7 * s), a, 1, 1, 1, v * gone, 1, rnd(i + now)); } }
  flush();
  // The water behind it: first the printed one, which falls in when Magikarp does; then the great one, and out of that the printed one again.
  const was = 1 - ease(t, 1.62, 1.92), now_ = t > SPLASH - .06 ? ease(since, -.06, .12) * (1 + .3 * Math.exp(-since * 3.2) * Math.cos(since * 9)) : 0, big = 1.12 * now_ * (1 - ease(t, 7.05, 7.6)), home = Math.max(was, ease(t, 7.1, 7.5) * (1 + .16 * Math.exp(-Math.max(0, t - 7.4) * 4) * Math.sin((t - 7.4) * 11) * (t > 7.4 ? 1 : 0)));
  if (home > .01) draw(2, { pose: [0, 0, home * (1 + .012 * Math.sin(t * 5) * env), .01 * Math.sin(t * 3) * env] }); if (big > .01) draw(1, { pose: [x - MID[0] + 40, y - MID[1], big * 1.12, .12 * Math.sin(since * 3)] });
  // Its own drops hang round it, drop when it does, and are there again after the splash.
  DROPS.forEach(({ foot }, i) => { const off = ease(t, FALL - .15 + .04 * i, FALL + .5 + .04 * i), u = Math.max(0, t - FALL + .15 - .04 * i), back = ease(t, SPLASH + .02, SPLASH + .75 + .05 * i), a0 = Math.atan2(foot[1] - 320, foot[0] - 400), out = Math.sin(Math.min(1, back) * 3.14) * 60; if (t < 4) draw(3 + i, { pose: [3 * Math.sin(t * 2 + i) * env, 520 * u * u + 5 * Math.sin(t * 2.6 + i * 2) * env, 1, .06 * Math.sin(t * 3 + i) * env], alpha: gone * (1 - off) }); else if (back > 0) draw(3 + i, { pose: [(400 - foot[0]) * (1 - back) + Math.cos(a0) * out, (320 - foot[1]) * (1 - back) + Math.sin(a0) * out + 5 * Math.sin(t * 2.6 + i * 2) * env, ease(back, 0, .5), .5 * (1 - back) + .06 * Math.sin(t * 3 + i) * env], alpha: gone }); });
  const throw_ = (at: number, X: number, Y: number, n: number, speed: number, size: number, seed: number, spread: number, dir: number) => { const u = t - at; if (u < 0 || u > 2.6) return; for (let i = 0; i < n; i++) { const a = dir + (rnd(i + seed) - .5) * spread, v = speed * (.45 + .75 * rnd(i + seed + 1)), dx = Math.cos(a) * slow(u, .9) * v, dy = Math.sin(a) * slow(u, .9) * v + 330 * u * u, vx = Math.cos(a) * v * Math.exp(-u * .9), vy = Math.sin(a) * v * Math.exp(-u * .9) + 660 * u, z = size * (.55 + .8 * rnd(i + seed + 2)) * ease(u, 0, .07); k.bit(X + dx, Y + dy, z, Math.atan2(vy, vx) + 3.1416, 1, 1, 1, gone * (1 - ease(u, 2, 2.6)), i % 6 === 5 ? 5 : 0, rnd(i + seed + 3)); } };
  // The drops of the great splash come from behind Magikarp.
  throw_(SPLASH - .03, 400, 330, 52, 980, 21, 90, 6.283, -1.57); flush();
  // Magikarp, and Wailord before it as long as it sits in the hole.
  const looks = ease(t, NOTICE, NOTICE + .12) * (1 - ease(t, 1.72, 1.8)), giddy = bump(t, 5, 5.4, 7.2, 7.8), gape = .1 * Math.max(0, Math.sin(t * 4)) * calm_ + .3 * bump(t, 1.72, 1.86, 2.4, 2.6) + .22 * bump(t, POP, POP + .2, 6.9, 7.5) * (.7 + .3 * Math.sin(t * 19));
  const sunk = [hole[0] - HOLE[0], hole[1] - HOLE[1]], wiggle = stuck * Math.sin(t * 19) * (.05 + .07 * ease(t, 3.7, POP)), karp = () => draw(0, { ...fish, pose: [x - MID[0] + sunk[0] * stuck, y - MID[1] + sunk[1] * stuck + 5 * Math.sin(t * 2.2) * calm_, s, round + wiggle + .02 * Math.sin(t * 1.8) * calm_], move: [14 * giddy * Math.cos(t * 11), 13 * looks + 14 * giddy * Math.sin(t * 11), gape, 0] });
  const blue = () => k.net(programs.whale, { H: 3, res, cam, ...how, open: 0, who: 1, stretch: [1, 1], shine: [1, 1, 1, 0], sheet: [0, 1190, 880, 600], part: [80, 480, 440, 300], foot: WHALE, ...whale, pose: [0, bob + dunk, 1, -.02 * Math.sin(t * 1.7) * env - .1 * hit(t, POP, 3)], move: [full, bump(t, SWELL, SWELL + .3, POP - .02, POP + .06), t > 3.55 && t < POP + .25 ? 1 : 0, 0] });
  const first = t > 2.45 && t < POP + .09; if (first) karp();
  blue(); if (!first) karp();
  // Where it goes in and where it comes out: small bursts, foam and drops.
  const bang = (at: number, X: number, Y: number, size: number) => { const u = t - at; if (u > 0 && u < .3) k.bit(X, Y, size * (.5 + 1.1 * ease(u, 0, .12)), at + u, 1, 1, 1, (1 - ease(u, .2, .3)) * gone, 4, .3); }; bang(STUCK - .05, hole[0], hole[1] - 14, 36);
  throw_(STUCK - .04, hole[0], hole[1] - 8, 9, 330, 8, 10, 2, -1.57); throw_(POP, hole[0], hole[1] - 10, 26, 760, 12, 40, 1.5, -1.3);
  flush();
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.4, 10, { deep: true, kind: "lowpass", tone: [[0, 420], [.5, 560], [1, 420]], loud: [[.1, .16], [.9, .16]] }); say(129, .85, .35, 1.15);
  wind(FALL, STUCK - FALL, { kind: "bandpass", tone: [[0, 1700], [1, 420]], loud: [[.2, .3], [.95, .2]], q: 9 }); thud(STUCK, 260, 90, .16, .8); wind(STUCK, .3, { kind: "bandpass", tone: [[0, 1400], [1, 500]], loud: [[.1, .35]], q: 1.5 });
  [[SWELL, 90, 150], [3.62, 110, 190], [4.15, 130, 250]].forEach(([at, a, b]) => { thud(at, a, b, .4, .5); wind(at, .42, { deep: true, kind: "bandpass", tone: [[0, 300], [1, 900]], loud: [[.7, .5]], q: 2.5 }); });
  for (let i = 0; i < 12; i++) wind(4.2 + i * .045, .05, { kind: "bandpass", tone: [[0, 500 + 40 * i], [1, 420 + 40 * i]], loud: [[.4, .16]], q: 6 });
  thud(POP, 420, 60, .22, 1.1); wind(POP, 1.8, { kind: "lowpass", tone: [[0, 5200], [.3, 2600], [1, 700]], loud: [[.03, 1.1], [.5, .6], [.85, .2]], pan: [-.3, .2] }); say(321, POP + .08, .6, 1.25); say(129, 5.35, .8, 1.1);
  for (let i = 0; i < 5; i++) wind(4.95 + i * .27, .2, { kind: "bandpass", tone: [[0, 500], [.5, 1500 + 100 * i], [1, 500]], loud: [[.5, .14 + .03 * i]], q: 3, pan: [i % 2 ? .4 : -.4, i % 2 ? -.4 : .4] });
  thud(SPLASH, 130, 38, .6, .9); wind(SPLASH - .02, 1.6, { deep: true, kind: "lowpass", tone: [[0, 6000], [.2, 2600], [1, 500]], loud: [[.03, 1.3], [.4, .45]] });
  for (let i = 0; i < 12; i++) wind(SPLASH + .6 + 1.5 * rnd(i), .06, { kind: "bandpass", tone: [[0, 900 + 900 * rnd(i + 1)], [1, 1700 + 900 * rnd(i + 1)]], loud: [[.3, .16]], q: 9, pan: [rnd(i + 2) - .5, rnd(i + 2) - .5] });
}

export const magikarpWailord: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3 }, voices: [129, 321], net: [56, 50], programs: { land: LAND, fish: FISH_, whale: BLUE_, bits: BITS }, paint, score };
