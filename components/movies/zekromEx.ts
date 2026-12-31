// Zekrom ex, Black Bolt 166. It shoots up into its thunderstorm and is gone. The clouds light up from inside, and each time its shape stands somewhere else in them, larger. Then it comes down on the rock as the lightning. The storm goes into its tail, until it throws its arms open and gives all of it back at once.
// The storm, the rock and Zekrom are the painting; the lightning is painted like the card's, white with turquoise round it, and the splinters are those that float round the rock.
import { bump, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, bitsOf, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { drawer, figuresOf, laidOver, WHOLE, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6, MID = [385, 350];
/* ---------- When ---------- */
const UP = 1.7, GONE = 2.35, SEEN = [[2.72, 545, 232, .40, -1], [3.24, 205, 262, .48, 1], [3.74, 395, 205, .60, -1]], FALL = 4.2, LANDS = 4.52, LET = 6.6, RISE = 7.7, HOME = 9;

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 370, 300, 350], [1.75, 375, 300, 380], [2.35, 430, 200, 370], [2.85, 500, 250, 350], [3.38, 260, 270, 350], [3.9, 385, 250, 389], [4.3, 372, 420, 385], [4.75, 372, 490, 350], [5.7, 390, 440, 330], [6.4, 372, 420, 360], [LET + .2, 368, 400, 389], [8, 368, 400, 389], [9, 368, 420, 389], [9.7, 368, 440, 389]], .24)
  : soften([[.95, 385, 270, 540], [1.75, 385, 290, 640], [2.4, 385, 215, 620], [2.9, 400, 235, 580], [3.6, 375, 235, 640], [4.3, 370, 410, 673], [4.75, 370, 505, 640], [5.7, 392, 430, 580], [6.4, 372, 375, 620], [LET + .2, 367, 330, 673], [8, 367, 320, 673], [9, 367, 312, 673], [9.7, 367, 305, 673]], .24));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .15 * (hit(t, SEEN[0][0], 5) + hit(t, SEEN[1][0], 5) + hit(t, SEEN[2][0], 5)) + 1.2 * hit(t, LANDS, 4) + .14 * bump(t, 5, 6.3, LET - .15, LET) + 1.25 * hit(t, LET, 2.7) + .2 * hit(t, 9.45, 5);

/* ---------- Its way: where its middle is, how large, how far it leans ---------- */
const RISES = path(soften([[.3, 385, 350, 1, 0], [1.25, 385, 350, 1, 0], [UP - .05, 385, 384, .99, .02], [1.95, 392, 210, .84, .05], [GONE, 440, -210, .5, .12], [2.6, 450, -330, .5, .12]], .07));
const FALLS = path(soften([[FALL - .3, 372, -700, .86, 0], [FALL, 372, -430, .86, 0], [LANDS, 366, 446, .86, 0], [4.7, 366, 446, .86, 0], [5.4, 366, 440, .87, .015], [LET - .25, 366, 446, .87, -.02], [LET + .1, 366, 428, .93, 0], [RISE, 370, 426, .93, 0], [8.4, 390, 352, .97, .02], [HOME, 385, 348, 1, 0], [9.35, 385, 350, 1, 0], [END, 385, 350, 1, 0]], .06));
const fly = (t: number) => (t < 3 ? RISES(t) : FALLS(t));

const BODY_ = limbs([
  { way: [[402, 420, 74], [378, 335, 50], [380, 285, 50]] }, { way: [[368, 262, 30], [366, 212, 34], [356, 122, 22]], on: [0, 2], front: 3 },
  { way: [[332, 262, 20], [288, 262, 20], [222, 232, 40], [130, 198, 48]], on: [0, 2], front: 2 }, { way: [[426, 268, 24], [474, 262, 20], [542, 230, 42], [640, 220, 48]], on: [0, 2], front: 2 },
  { way: [[338, 236, 15], [306, 212, 16], [254, 142, 36], [194, 58, 36]], on: [0, 2] }, { way: [[422, 236, 18], [468, 212, 18], [512, 138, 38], [566, 58, 36]], on: [0, 2] },
  { way: [[322, 385, 42], [240, 380, 32], [274, 440, 26], [236, 488, 32]], on: [0, 0] }, { way: [[430, 440, 45], [430, 492, 28], [435, 565, 44]], on: [0, 0], front: 2 }, { way: [[436, 342, 16], [494, 358, 20], [520, 410, 26]], on: [0, 0] },
]);
/* `move`: how dark it is against the light, how far it is inside the clouds, how much its tail burns, how much light falls on it. */
const WHO = figuresOf([1521, 1495], "p=limb(p);", `float l=dot(b,vec3(.3,.5,.2)); b=mix(b,vec3(.015,.03,.07)+b*.13,move.x); float n=fb(w*.011+vec2(T*.2,0.)); a*=1.-move.y*smoothstep(.36,.66,n); b=mix(b,vec3(.05,.30,.40),move.y*.35*smoothstep(.2,.6,n));
  vec2 d=own-vec2(490.,398.); float ring=smoothstep(30.,8.,abs(length(d*vec2(1.,.8))-34.))*smoothstep(0.,5.,own.x-486.+pow(max(0.,430.-own.y)*.01,2.)*62.), turns=.55+.45*sin(atan(d.y,d.x)*3.-T*16.); b=mix(b,mix(vec3(.15,.85,1.),vec3(.95,1.,1.),turns),ring*move.z*(.45+.55*turns)*smoothstep(.02,.2,l+.06)); b+=move.w*(b*vec3(.5,.9,1.)+vec3(.02,.10,.13)*l*3.);
  float eye=smoothstep(.45,.65,b.r)*smoothstep(.4,.2,b.g); b=mix(b,vec3(1.,.15,.1),eye*move.x);`, "", BODY_.glsl), HOMES = laidOver(figuresOf([1348, 1684], ""));
const LAND = landOf(CARD, 30, "uniform float dark, front, blown, open_; uniform vec2 at; uniform vec4 fa, fb_, fc;", `
  vec2 e=min(p-30.,vec2(704.,872.)-p); float in_=smoothstep(0.,60.,min(e.x,e.y))*env, sky=smoothstep(600.,470.,p.y), haze=smoothstep(560.,640.,p.y)*(1.-smoothstep(70.,150.,length((p-vec2(410.,760.))*vec2(1.,.62))-40.));
  vec2 d=p-at; float r=length(d)+1., ring=exp(-pow((r-front)/80.,2.))*blown;
  /* The storm rolls; what is let loose in it pushes it out. */ vec2 q=p+in_*((vec2(fb(p*.006+vec2(T*.13,0.)),fb(p*.006+vec2(9.,T*.11)))-.5)*(34.*sky+16.*haze)-d/r*(ring*34.+open_*26.*sky*smoothstep(40.,260.,r)));
  vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2)); c=mix(c,c*vec3(.20,.26,.42),dark);
  /* Light in the clouds: they show their shapes. */ float f=0.; f+=fa.z*exp(-dot(p-fa.xy,p-fa.xy)/fa.w); f+=fb_.z*exp(-dot(p-fb_.xy,p-fb_.xy)/fb_.w); f+=fc.z*exp(-dot(p-fc.xy,p-fc.xy)/fc.w); float shape=.35+1.3*smoothstep(.25,.7,fb(q*.013+3.)); vec3 day=land(q), lit=day*day*vec3(.5,.75,.7)+day*vec3(.95,1.15,1.12)+vec3(.02,.13,.15)*smoothstep(.08,.5,l); c=mix(c,lit,1.-exp(-f*shape*1.25));
  return c+ring*(c*.7+vec3(.03,.10,.11))+open_*.10*c*sky;`, "vec3(.08,.30,.34)");
/* 0 the white of the lightning, 1 what shines round it, 2 a splinter of rock, 3 dust, 4 a spark. */
const BITS = bitsOf(`float r=length(q), px=fwidth(q.x)*1.3;
  if(k.x<1.5){ float h=k.y, d=length(vec2(max(abs(q.x)-(1.-h),0.),q.y))/h; if(k.x<.5) a=smoothstep(1.,1.-max(px/h,.35),d); else { a=exp(-d*d*4.5)*smoothstep(1.,.7,d); } }
  else if(k.x<2.5){ float g=atan(q.y,q.x), s=.62+.3*(h1(vec2(floor(g*1.6+k.y*9.),k.y*7.))-.5); float d=max(abs(q.x*.8+q.y*.35)-.55*s-.12,abs(q.y*.95-q.x*.25)-.5*s); a=smoothstep(px,-px,d); float up=q.y*.7+q.x*.4+.3*(k.y-.5); b*=mix(1.45,.62,smoothstep(-.12,.10,up)); b+=vec3(.05,.30,.36)*smoothstep(-.09,-.01,d)*smoothstep(.05,-.4,up); b*=.85+.3*ns(q*5.+k.y*40.); }
  else if(k.x<3.5){ float n=fb(q*1.8+k.y*30.), m=fb(q*5.+k.y*11.); a=smoothstep(.95,.2,r+(n-.5)*.9+(m-.5)*.25)*.85; b*=.75+.5*n; }
  else { float d=length(vec2(max(abs(q.x)-.6,0.),q.y*2.4))-.3; a=smoothstep(.1,-.1,d); }`);
const ALL: Figure[] = [{ sheet: [0, 0, 1521, 1495], part: [95, 26, 585, 575], foot: MID }];

/* ---------- Lightning ---------- */
type Line = [ax: number, ay: number, bx: number, by: number, wide: number, a: number];
/** From one place to another, crooked, with twigs: `grow` is how far it has come, `a` how bright it is. */
function bolt(out: Line[], ax: number, ay: number, bx: number, by: number, seed: number, wide: number, grow: number, a: number, twigs = 2, n = 13) {
  if (a <= .01 || grow <= 0) return;
  // Crooked twice: in long turns, and crinkled in each of them; now thicker, now thinner.
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) + 1, N = n * 2, big = (i: number) => (i <= 0 || i >= 7 ? 0 : rnd(seed * 3 + i) - .5), wave = (u: number) => { const p = u * 7, i = Math.floor(p); return mix(big(i), big(i + 1), p - i); };
  const at = (j: number) => { const u = j / N, off = Math.min(l, 420) * .30 * wave(u) + (j % N ? (rnd(seed * 7 + j) - .5) * Math.min(26, l * .085) : 0), on = j % N ? (rnd(seed * 5 + j) - .5) * .9 / N : 0; return [ax + dx * (u + on) - dy / l * off, ay + dy * (u + on) + dx / l * off]; };
  for (let j = 0; j < N; j++) { const z = Math.min(1, grow * N - j); if (z <= 0) break; const [x, y] = at(j), [x1, y1] = at(j + 1); out.push([x, y, mix(x, x1, z), mix(y, y1, z), wide * (1 - .6 * j / N) * (.62 + .7 * rnd(seed + j * 3)), a]); }
  for (let i = 0; i < twigs; i++) { const j = 3 + Math.floor(rnd(seed + i * 3) * (N - 7)), g = grow * N - j; if (g <= 0) continue; const [x, y] = at(j), turn = Math.atan2(dy, dx) + (rnd(seed + i) > .5 ? 1 : -1) * (.45 + .6 * rnd(seed + i + 1)), far = l * (.16 + .22 * rnd(seed + i + 2)); bolt(out, x, y, x + Math.cos(turn) * far, y + Math.sin(turn) * far, seed + 17 + i, wide * .42, Math.min(1, g / 7), a, twigs > 2 ? 1 : 0, 6); }
}
function lightning(k: Kit, lines: Line[], flush: () => void) {
  if (!lines.length) return;
  for (let i = 0; i < lines.length; i++) { const [x, y, x1, y1, w0, a] = lines[i], w = w0 * Math.sqrt(a), h = w * 5 + 6, l = Math.hypot(x1 - x, y1 - y) / 2 + h; k.bit((x + x1) / 2, (y + y1) / 2, l, Math.atan2(y1 - y, x1 - x), .22, .88, .98, .20 * a, 1, h / l); if (i % 1000 === 999) flush(); } flush();
  for (let i = 0; i < lines.length; i++) { const [x, y, x1, y1, w0, a] = lines[i], w = w0 * (.3 + .7 * a), l = Math.hypot(x1 - x, y1 - y) / 2 + w; k.bit((x + x1) / 2, (y + y1) / 2, l, Math.atan2(y1 - y, x1 - x), .96, 1, 1, Math.min(1, a * 2.2), 0, w / l); if (i % 1000 === 999) flush(); } flush();
}
/** Bright, a little less, bright again, and gone. */
const flare = (u: number) => (u <= 0 || u >= 1 ? 0 : ease(u, 0, .24) * (1 - .3 * bump(u, .26, .38, .42, .56)) * (1 - ease(u, .55, 1)));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  const [X, Y, size, lean] = fly(t), home = 1 - bump(t, .45, 1.05, 9.5, 10.15), still = env * bump(t, .95, 1.5, 8.9, 9.5), since = t - LET, after = t - LANDS, blast = since > 0 ? since : after, blown = since > 0 ? ease(since, 0, .06) * (1 - ease(since, .5, 1.5)) : after > 0 ? .7 * ease(after, 0, .05) * (1 - ease(after, .4, 1.1)) : 0;
  const charge = ease(t, 4.95, 6.4) * (1 - ease(t, LET, LET + .5)), dark = (.92 * bump(t, 1.75, 2.5, LET - .02, LET + .12) + .25 * bump(t, 1, 1.7, 1.75, 2.5)) * (1 - .25 * charge), glow = hit(t, LET, 1.7), tail = [X + 105 * size, Y + 48 * size];
  const flashes = [[...SEEN[0].slice(1, 3), 1.25 * flare((t - SEEN[0][0]) / .62), 26000], [...SEEN[1].slice(1, 3), 1.35 * flare((t - SEEN[1][0]) / .62), 32000], [SEEN[2][1], SEEN[2][2], 1.5 * flare((t - SEEN[2][0]) / .66), 42000]];
  if (t > 4.42) { flashes[0] = [368, 330, 1.7 * hit(t, LANDS - .06, 5), 90000]; flashes[1] = [tail[0], tail[1], .55 * charge * (.8 + .2 * Math.sin(t * 23)), 26000]; flashes[2] = [366, 330, 1.0 * glow + .5 * flare((t - 9.42) / .7), 150000]; }
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, dark: dark * env, at: since > 0 ? [366, 330] : [380, 640], front: 40 + 900 * slow(Math.max(0, blast), 1.5), blown, open_: ease(t, LET, LET + .7) * (1 - ease(t, 8.2, 9.4)), fa: flashes[0], fb_: flashes[1], fc: flashes[2] }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), flush = () => { over(); k.bits(programs.bits); k.clear(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }; k.clear();
  const how = { T: t, ink, live: env, alpha: gone }, draw = drawer(k, "who", ALL, how), back: Line[] = [], front: Line[] = [];

  /* ---------- Its body ---------- */
  const crouch = bump(t, 1.25, UP - .08, UP, UP + .2) + .9 * hit(t, LANDS, 3.2) + .8 * bump(t, 5.9, LET - .1, LET - .02, LET + .1), beat = bump(t, UP, UP + .15, 2.6, 2.7) + .8 * bump(t, RISE - .3, RISE, 8.7, 9.3), open = ease(t, LET - .02, LET + .16) * (1 - ease(t, RISE - .3, 8.5)), dive = bump(t, 3.9, 4, LANDS - .06, LANDS + .08), strain = charge * Math.sin(t * 41) * .012, flap = Math.sin(t * 10.5);
  const pose = (T: number, own: number) => BODY_.pose((l, j, s) => {
    const slowly = Math.sin(T * 1.8 - s * 1.7) * still * own;
    switch (l) {
      case 0: return [0, .06, .05][j] * crouch + [.0, .012, .012][j] * slowly - [0, .05, .05][j] * open;
      case 1: return .03 * slowly + (j ? .07 : .12) * crouch - (j ? .06 : .12) * open + strain;
      case 2: return (j ? .045 : .03) * slowly + (j === 1 ? -.10 : -.16) * crouch + .13 * open * (j ? .7 : 1) - .16 * beat * (j ? .5 : .3) * flap + .30 * dive * (j < 2 ? 1 : .3) + strain * (j + 1); case 3: return -(j ? .045 : .03) * slowly + (j === 1 ? .10 : .16) * crouch - .13 * open * (j ? .7 : 1) + .16 * beat * (j ? .5 : .3) * flap - .30 * dive * (j < 2 ? 1 : .3) - strain * (j + 1);
      case 4: return .035 * Math.sin(T * 1.8 + .7 - s * 2) * still * own - .13 * crouch * (j ? 1 : .6) + .10 * open + .30 * beat * (j ? 1 : .6) * flap + .26 * dive; case 5: return -.035 * Math.sin(T * 1.8 + .7 - s * 2) * still * own + .13 * crouch * (j ? 1 : .6) - .10 * open - .30 * beat * (j ? 1 : .6) * flap - .26 * dive;
      case 6: return [.0, .03, .04, 0][j] * slowly + [.10, -.16, .08, 0][j] * crouch - [.05, -.1, .1, 0][j] * beat; case 7: return [.02, .03, 0][j] * slowly + [-.05, .08, 0][j] * crouch + [.05, .05, 0][j] * beat;
      default: return (j ? .06 : .03) * Math.sin(T * 2.2 - s * 2) * still * own + .05 * open - .05 * crouch;
    }
  });
  // Splinters of the rock float up while it gathers the storm, and are thrown away.
  const stones = (inFront: boolean) => { if (t < LANDS || t > 9.4) return; for (let i = inFront ? 1 : 0; i < 46; i += 2) {
    const x0 = 250 + 300 * rnd(i + 1), lift = ease(t, 5 + .5 * rnd(i + 2), 6.5) * (50 + 330 * rnd(i + 3)), out = since > 0 ? 620 * slow(since, 2.1) * (.5 + .8 * rnd(i + 4)) : 0, u = after, first = 230 * slow(u, 2.6) * rnd(i + 5); let x = x0 + (x0 - 395) * .9 * slow(u, 2.4) + 9 * Math.sin(t * 1.4 + i), y = 655 - first + 190 * Math.min(u, .75) ** 2 - lift; const dx = x - 366, dy = y - 400, l = Math.hypot(dx, dy) + 20; x += dx / l * out; y += dy / l * out * .85 + (since > 0 ? 170 * since * since : 0);
    k.bit(x, y, 7 + 15 * rnd(i + 6) ** 2, i + t * (1.6 * rnd(i + 7) - .8) + out * .008, .13, .19, .24, ease(u, 0, .08) * (1 - ease(t, 7.6, 8.6)) * gone, 2, rnd(i + 8)); } };
  const dust = (n: number, at: number, how_: number) => { const u = t - at; if (u < 0 || u > 1.9) return; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, d = 30 + 360 * slow(u, 2.2) * (.25 + .9 * rnd(i + 21)); k.bit(384 + side * d, 648 - 60 * slow(u, 1.6) * rnd(i + 22) - 12 * rnd(i + 23), 28 + 46 * rnd(i + 24) + 34 * u, i + u * side, .47, .54, .38, how_ * ease(u, 0, .1) * (1 - ease(u, .4, 1.8)) * gone, 3, rnd(i + 25)); } };

  /* ---------- What strikes, and where ---------- */
  for (const [i, [at, x, y]] of SEEN.entries()) { const u = (t - at) / .5; bolt(back, x + 120 - 240 * rnd(i), 20, x + (i - 1) * 40, y + 190, 31 + i * 5, 3.2, ease(u, 0, .18) * 1.01, flare(u), 3); bolt(back, x - 160, y - 90, x + 170, y + 40, 57 + i * 3, 2, ease(u, .05, .3), flare(u * .95), 2); }
  if (t > FALL - .1 && t < 5.3) { const u = (t - LANDS + .12) / .72; bolt(back, 420, -10, 372, 640, 5, 7, ease(u, 0, .12) * 1.01, flare(u), 4, 18); bolt(front, 330, -10, 366, 420, 9, 3, ease(u, .04, .16), flare(u), 2, 15); for (let i = 0; i < 6; i++) bolt(front, 380, 645, 380 + (i % 2 ? 1 : -1) * (120 + 160 * rnd(i + 2)), 640 + 70 * rnd(i + 3), 70 + i, 2.6, ease(u, .12, .4), flare(u * .9), 1, 8); }
  if (t > 4.95 && t < LET + .3) for (let i = 0; i < 17; i++) { const at = 5 + 1.42 * Math.pow(i / 17, .82), u = (t - at) / .42; if (u <= 0 || u >= 1) continue; const from = [[110, 20], [660, 30], [40, 300], [700, 250], [420, -10], [250, 0], [700, 430]][i % 7]; bolt(i % 3 ? back : front, from[0] + 60 * (rnd(i) - .5), from[1], tail[0] + 14 * (rnd(i + 1) - .5), tail[1] + 24 * (rnd(i + 2) - .5), 101 + i * 7, 2 + 2 * i / 17, ease(u, 0, .25) * 1.01, flare(u), 2); }
  if (charge > .05) for (let i = 0; i < 7; i++) { const p = t * 4.2 + rnd(i), u = p % 1, n = Math.floor(p), a = rnd(i + n * 5) * 6.283, b = a + 1 + rnd(i + n), r = (75 + 170 * rnd(i + n * 3)) * size; bolt(i % 2 ? front : back, X + 40 + Math.cos(a) * r, Y + 20 + Math.sin(a) * r, X + 40 + Math.cos(b) * r * .8, Y + 20 + Math.sin(b) * r * .8, i + n * 11, 1.7, ease(u, 0, .35), flare(u) * charge, 0, 6); }
  if (since > -.02 && since < 1.5) for (let i = 0; i < 15; i++) { const u = (since - .16 * rnd(i + 3) - (i % 3 === 2 ? .3 : 0)) / (.62 + .35 * rnd(i + 4)), a = -1.57 + (i - 7) * .41 + .15 * (rnd(i) - .5), far = 380 + 260 * rnd(i + 5), r = 60; bolt(back, 366 + Math.cos(a) * r, 340 + Math.sin(a) * r, 366 + Math.cos(a) * far, 340 + Math.sin(a) * far, 211 + i * 9, 5, ease(u, 0, .2) * 1.01, flare(u), 3, 12); }
  if (t > 9.35 && t < 10.3) { const u = (t - 9.42) / .75; bolt(back, 220, 20, 330, 470, 311, 3.2, ease(u, 0, .16), flare(u), 2); bolt(back, 430, 10, 480, 420, 331, 3, ease(u, .05, .2), flare(u), 2); }

  lightning(k, back.map(([a, b, c, d, w, f]) => [a, b, c, d, w, f * gone]), flush);
  // In the clouds: only its shape, against the light.
  for (const [i, [at, x, y, s, face]] of SEEN.entries()) { const u = (t - at) / .66, a = flare(u); if (a > .01) draw(0, { ...pose(t + i * 2, 1), pose: [x - MID[0], y - MID[1] - 14 * u, s * (1 + .06 * u), .1 * (i - 1)], stretch: [face, 1], move: [.96, .5, 0, 0], alpha: Math.min(1, a * 1.3) * gone }); }
  stones(false); dust(16, LANDS, .6); flush();
  const there = t < 3 ? 1 - ease(t, 2.4, 2.5) : 1;
  if (there > 0 && (t < 2.5 || t > FALL - .05)) draw(0, { ...pose(t, 1 - .5 * charge), pose: [X - MID[0], Y - MID[1], size, lean], stretch: [1 - .10 * dive, 1 + .16 * dive - .05 * hit(t, LANDS, 6)], move: [.32 * dark, .8 * bump(t, UP + .25, 2.2, 2.6, 2.7), Math.max(charge, .9 * hit(t, LET, 1.3)), .75 * hit(t, LANDS - .04, 3.5) + 1.1 * hit(t, LET, 2.2) + .2 * charge], alpha: there * gone });
  stones(true); dust(10, LANDS + .02, .45); flush();
  lightning(k, front.map(([a, b, c, d, w, f]) => [a, b, c, d, w, f * gone]), flush);
  // Sparks, after all of it.
  if (since > 0 && since < 2.6) for (let i = 0; i < 90; i++) { const life = .8 + 1.7 * rnd(i + 31), u = since - .1 * rnd(i + 32); if (u < 0 || u > life) continue; const a = rnd(i + 33) * 6.283, d = 90 + 560 * slow(u, 1.8) * (.4 + .8 * rnd(i + 34)), x = 366 + Math.cos(a) * d + 12 * Math.sin(u * 5 + i), y = 340 + Math.sin(a) * d * .85 + 70 * u * u; k.bit(x, y, 3 + 5 * rnd(i + 35), a + .8 * u, .75, 1, 1, (1 - ease(u / life, .5, 1)) * (.7 + .3 * Math.sin(u * 20 + i)) * gone, 4, 0); }
  flush();
  if (home > .003) { const h = drawer(k, "home", [WHOLE], { ...how, F: 5 }); h(0, { alpha: home * gone * (t > 5 ? ease(t, 9.5, 9.9) : 1) }); }
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  wind(.3, 10.9, { deep: true, kind: "lowpass", tone: [[0, 300], [.5, 420], [1, 280]], loud: [[.1, .45], [.9, .35]] });
  wind(UP - .35, .35, { deep: true, kind: "lowpass", tone: [[0, 200], [1, 420]], loud: [[.7, .4]] }); wind(UP, 1.1, { deep: true, kind: "lowpass", tone: [[0, 500], [.3, 1900], [1, 300]], loud: [[.2, 1.1], [.6, .4]] }); for (let i = 0; i < 3; i++) wind(UP + .1 + i * .24, .2, { deep: true, kind: "lowpass", tone: [[0, 260], [.4, 800], [1, 220]], loud: [[.4, .5 - .12 * i]] });
  const crack = (at: number, how: number, pan: number) => { wind(at, .16, { kind: "highpass", tone: [[0, 2600], [1, 1400]], loud: [[.04, how], [.4, how * .5]], pan: [pan, pan] }); wind(at + .02, 1.5, { deep: true, kind: "lowpass", tone: [[0, 900], [.2, 300], [1, 90]], loud: [[.05, how * 1.1], [.4, how * .5]], pan: [pan, 0] }); thud(at + .03, 85, 32, .9, how * .7); };
  crack(SEEN[0][0], .4, .5); crack(SEEN[1][0], .5, -.5); crack(SEEN[2][0], .7, 0); say(644, 3.3, .3, .8);
  crack(LANDS - .03, 1.3, 0); thud(LANDS, 70, 24, 1.3, 1.3); for (let i = 0; i < 8; i++) wind(LANDS + .1 + i * .08, .07, { kind: "bandpass", tone: [[0, 700 + 500 * rnd(i)], [1, 400]], loud: [[.2, .3 - .03 * i]], q: 2, pan: [rnd(i) * 2 - 1, rnd(i) * 2 - 1] });
  wind(4.95, 1.7, { kind: "bandpass", tone: [[0, 180], [.9, 1500], [1, 1700]], loud: [[.9, .85]], q: 5 }); for (let i = 0; i < 17; i++) wind(5 + 1.42 * Math.pow(i / 17, .82), .12, { kind: "highpass", tone: [[0, 2800], [1, 1600]], loud: [[.08, .22 + .02 * i]], pan: [rnd(i) * 2 - 1, .3] });
  say(644, LET - .06, 1.1, .92); crack(LET, 1.5, 0); thud(LET, 62, 22, 1.7, 1.4); wind(LET, 2.6, { deep: true, kind: "lowpass", tone: [[0, 3200], [.3, 900], [1, 160]], loud: [[.04, 1.4], [.4, .7]] }); for (let i = 0; i < 9; i++) wind(LET + .15 + i * .11, .1, { kind: "highpass", tone: [[0, 3000], [1, 1500]], loud: [[.1, .45 - .04 * i]], pan: [rnd(i) * 2 - 1, rnd(i + 1) * 2 - 1] });
  for (let i = 0; i < 4; i++) wind(RISE + i * .28, .24, { deep: true, kind: "lowpass", tone: [[0, 240], [.4, 700], [1, 220]], loud: [[.4, .4]] }); crack(9.44, .45, -.2);
}

export const zekromEx: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, home: 5 }, voices: [644], net: [54, 54], programs: { land: LAND, who: WHO, home: HOMES, bits: BITS }, paint, score };
