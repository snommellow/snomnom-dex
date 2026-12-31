// Altaria ex, Paradox Rift 253. A bird with clouds for wings, over the sea, and seagulls that fly with it.
// They glide out over the bay together. But where there are clouds, nobody can tell which of them is Altaria: it goes in among them and is gone, and only its song is heard. The gulls look for it. Then one of the clouds takes a deep breath, grows rounder and rounder - and blows all the others away. The sun falls on the sea, and it glitters from the cliffs to the edge of the card.
// Altaria, the gulls, the clouds and the tufts that fly are the painted ones.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { dabbing, DABS, layDabs } from "./dabs";
import { ART, frame, HOME as REST, landOf, layHome, slow, soften } from "./hand";
import { NOISE } from "./engine";
import { posesOf } from "./poses";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6;
/* ---------- When ---------- */
const GO = 1.3, IN = 4.2, BREATH = 5.75, OUT = 6.65, STILL = END - 1.95;
const HOME_ = [330, 368];
const way = path(soften([[.9, ...HOME_, 1, 0], [GO, ...HOME_, 1, 0], [GO + .9, 312, 402, 1.05, -.07], [GO + 1.9, 318, 478, 1.18, -.03], [IN - .4, 372, 540, 1.24, .05], [IN + .5, 392, 548, 1.2, .04], [BREATH, 372, 508, 1.2, 0], [OUT - .12, 366, 484, 1.24, .02], [OUT + .3, 358, 440, 1.36, .05], [OUT + 1.2, 340, 392, 1.16, .04], [OUT + 2.2, ...HOME_, 1, 0], [STILL, ...HOME_, 1, 0]], .32));
/** How full of air its wings are. */
const puff = (t: number) => .20 * bump(t, GO + .2, GO + .8, GO + 1, GO + 1.8) + 1 * ease(t, BREATH, OUT - .1) * (1 - ease(t, OUT + .15, OUT + .75)) + .28 * bump(t, OUT + .7, OUT + 1.2, OUT + 1.3, OUT + 2.1) - .22 * bump(t, OUT + .05, OUT + .3, OUT + .4, OUT + .9);
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 330, 451, 386], [GO + 1.2, 312, 450, 380], [IN - .2, 350, 520, 386], [BREATH, 360, 500, 380], [OUT, 362, 480, 372], [OUT + .8, 345, 440, 386], [STILL, 330, 451, 386]], .42)
  : soften([[.95, 367, 330, 640], [GO + 1.2, 330, 400, 620], [IN - .2, 367, 500, 640], [BREATH, 367, 490, 620], [OUT, 365, 470, 600], [OUT + .8, 367, 420, 655], [STILL, 367, 330, 640]], .42));

/** Over the land: it goes by a little, slowly. `sun_`: how far the light has come, how strong, how grey it is under the clouds. */
const LANDS = landOf(CARD, 30, `uniform vec4 sun_, go_;`, `vec2 q=vec2(367.,300.)+(p-vec2(367.,300.))/go_.z+go_.xy*(.35+.65*smoothstep(150.,800.,p.y)); vec3 c=land(q); float l=dot(c,vec3(.3,.5,.2)), sea=smoothstep(.12,.34,c.b-c.r)*smoothstep(190.,230.,p.y);
  /* The swell: the painted water moves a little, and light runs over it */
  vec2 w=env*sea*vec2(2.2*sin(q.y*.05+T*1.1),1.4*sin(q.x*.03+T*.9)); c=mix(c,land(q+w),sea);
  c=mix(c,c*vec3(.70,.78,.90),sun_.z*(.4+.6*smoothstep(160.,520.,p.y)));
  float d=length(p-vec2(160.,130.)), ring=exp(-pow((d-sun_.x)/110.,2.)), lit=smoothstep(60.,-160.,d-sun_.x); float g=ns(vec2(q.x*.05+T*.5,q.y*.20-T*.8));
  c+=(c*.7+.06)*vec3(1.,.95,.80)*ring*sun_.y; c+=c*sun_.w*lit*(.10+sea*.40*smoothstep(.42,.95,g*.7+.3*ns(vec2(q.x*.13-T*.7,q.y*.42+T*.6)))); c+=vec3(1.,.97,.86)*exp(-d*d/5200.)*sun_.w*.6; return c;`, "vec3(.20,.56,.78)");
/** The front clouds, in as many layers as are wanted: `c_`: how far each is moved, how large, how much of it there is; `f_`: which way round, how light, how it drifts. What is blown away goes from `blow_` outwards. */
const FOG: Shader = [REST[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D O, M; uniform vec2 res; uniform vec3 cam; uniform float T, on; uniform vec4 c_, f_, blow_;
${NOISE}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 e=p-blow_.xy; float d=length(e)+.01, n=ns(e/d*3.2+7.+f_.w)+.5*ns(e/d*7.+3.*f_.w); vec2 q=p-e/d*blow_.w*exp(-max(0.,d-blow_.z)/150.);
  q=vec2(367.,700.)+(q-vec2(367.,700.)-c_.xy)/c_.z; vec2 u=(q-30.)/vec2(674.,842.); u.x=(u.x-.5)*f_.x+.5; if(u.y<0.) discard; u=1.-abs(1.-mod(u,2.)); vec4 t=texture(O,clamp(u,.002,.998)); float a=t.a*c_.w*on*smoothstep(blow_.z-70.,blow_.z+30.,d+90.*(n-.75)); if(a<.004) discard; o=vec4(t.rgb*f_.y,a); }`];

/* ---------- Who ---------- */
const SHEET: [number, number] = [1500, 800], AC: Cell = { part: [0, 0, 1005, 598], at: [188.8, 217.7], s: 2.6 };
const ALT = posesOf([rigOf(AC, [
  [[425, 350, 40], [330, 368, 46], [268, 382, 36]], // body
  [[246, 388, 32], [222, 390, 28], [194, 402, 12]], // head
  [[352, 408, 60], [408, 330, 76], [440, 236, 64]], [[266, 352, 40], [226, 330, 46], [196, 345, 36]], // wings
  [[455, 348, 22], [510, 334, 20], [572, 322, 18]], // tail
  [[232, 362, 10], [244, 326, 12], [286, 292, 11], [300, 250, 10]], // the long feather on its head
  [[440, 388, 12], [452, 408, 14]],
])], [[1, 1], [2, 1], [1, 1], [2, 1], [0, 1], [1, 1.1, 1], [0, 1]], SHEET,
  "c.rgb=mix(c.rgb,c.rgb*vec3(.80,.86,.95),mood.x); c.rgb+=c.rgb*vec3(1.,.95,.82)*mood.y;");
/** The other long feather, by itself: it waves in front of the wing. */
const PLUME = posesOf([rigOf({ part: [1010, 300, 312, 247], at: [255, 249.6], s: 2.6 }, [[[262, 334, 12], [282, 316, 12], [306, 314, 12], [330, 324, 12], [350, 313, 11], [361, 293, 11], [350, 262, 11]]])], [[1, 1]], SHEET, "c.rgb=mix(c.rgb,c.rgb*vec3(.80,.86,.95),mood.x); c.rgb+=c.rgb*vec3(1.,.95,.82)*mood.y;");
/** Its wings are clouds: they fill with air from the middle outwards. */
const ALTSHADER: Shader = [ALT.shader[0].replace("uniform float face;", "uniform float face; uniform vec2 air_;").replace("vec2 p=limb(b)*pose.z;", "vec2 p=limb(b), e1=b-vec2(612.,240.), e2=b-vec2(84.,300.); p+=air_.x*(e1*vec2(1.,.9)*exp(-dot(e1,e1)/(2.*230.*230.))*.34+e2*exp(-dot(e2,e2)/(2.*105.*105.))*.30)+air_.y*vec2(3.*sin(b.y*.02+b.x*.013),2.*cos(b.x*.02))*exp(-dot(e1,e1)/(2.*230.*230.)); p*=pose.z;"), ALT.shader[1]];
/** A gull beats its wings: they lie across it, one up and one down. */
const GULLS = figuresOf(SHEET, "vec2 d=(g-foot)/part.zw, ax=normalize(vec2(-.42,-.90)); float along=dot(d,ax); p+=vec2(-ax.y,ax.x)*part.w*.30*sin(move.x+1.2*abs(along))*(along>0.?1.:-.8)*smoothstep(.12,.55,abs(along))*live; p-=(d*part.zw)*vec2(.20)*(1.-cos(move.x))*.5*smoothstep(.12,.5,abs(along))*live;", "b*=move.z;");
const G: Cell[] = [[606, 604, 142, 125, 110, 318.5], [977, 604, 102, 75, 119.6, 356.5], [870, 604, 101, 94, 76.5, 381.5], [754, 604, 110, 99, 151.5, 401.2], [1230, 0, 203, 192, 481.9, 401.5], [0, 604, 205, 192, 654.6, 452.3], [211, 604, 189, 181, 430.4, 505.4], [406, 604, 194, 147, 516.2, 529.6], [1011, 0, 213, 198, 375.4, 550.8]].map(([a, b, c, d, x, y]) => ({ part: [a, b, c, d], at: [x, y], s: 4.16 }));
/** Where each gull flies beside it, seen from Altaria; the one at the edge stays by itself. */
const BESIDE: ([number, number] | null)[] = [[-150, -92], [-196, -40], [-228, 14], [-168, 52], [196, -62], null, [150, 78], [232, 22], [40, 126]];
const GULLWAY = G.map(({ part, at, s }, i) => { const x = at[0] + part[2] / s / 2, y = at[1] + part[3] / s / 2, off = BESIDE[i]; if (!off) return path([[0, x, y, 1], [END, x, y, 1]]);
  const big = i < 4 ? 1.5 : 1.05, a = i * 2.2, keys: number[][] = [[.9, x, y, 1], [GO + .1 * i, x, y, 1]]; for (const t of [GO + 1.5, GO + 2.2, IN - .35]) { const w = way(t - .15); keys.push([t + .03 * i, clamp(w[0] + off[0], 70, 662), w[1] + off[1], big]); }
  // They have lost it, and go round over the clouds
  for (let n = 0; n < 4; n++) { const t = IN + .35 + n * .55; keys.push([t + .03 * i, 360 + 215 * Math.cos(a + n * .8), 372 + 62 * Math.sin(a + n * .8) + 12 * (i % 3), big * .92]); }
  const [lx, ly] = keys[keys.length - 1].slice(1), out = Math.hypot(lx - 365, ly - 470); keys.push([OUT + .04, lx, ly + 4, big], [OUT + .5, clamp(lx + (lx - 365) / out * 90, 60, 670), ly + (ly - 470) / out * 88, big * 1.08], [OUT + 1.35 + .06 * i, mix(lx, x, .6), mix(ly - 40, y, .6), mix(big, 1, .6)], [OUT + 2.45 + .05 * i, x, y, 1], [END, x, y, 1]); return path(soften(keys, .2)); });
const SEA = [[566, 586], [98, 489], [295, 543], [321, 589], [524, 831], [224, 630], [37, 843], [234, 411], [348, 711], [56, 668], [473, 815], [173, 618], [233, 691], [585, 636], [488, 742], [320, 702], [408, 467], [155, 694], [534, 576], [438, 841], [557, 722], [72, 447], [178, 767], [120, 399], [362, 761], [675, 669], [177, 562], [426, 644], [479, 548], [354, 556], [49, 551], [398, 809], [409, 692], [663, 757], [529, 738], [209, 579], [246, 610], [148, 541], [304, 641], [119, 477], [478, 784], [392, 782], [71, 590], [42, 247], [311, 760], [193, 643], [282, 706], [330, 777], [410, 837], [37, 428], [545, 654], [616, 653], [398, 573], [479, 608], [604, 624], [272, 676], [87, 773], [616, 835], [126, 281], [215, 455], [359, 637], [324, 573], [221, 786], [147, 609], [633, 783], [125, 614], [311, 672], [525, 501], [459, 643], [270, 632], [418, 662], [324, 809], [44, 763], [433, 523], [440, 572], [649, 800], [50, 639], [128, 726], [585, 694], [471, 714], [457, 686], [160, 856], [68, 467], [254, 507], [115, 823], [66, 820], [38, 498], [302, 607], [520, 593], [634, 664], [232, 430], [568, 833], [92, 252], [539, 530], [317, 620], [673, 833]];
const TUFTS = piecesOf(256, 4, [1024, 512]), KINDS = [0, 1, 2, 3, 6, 7];

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, dab = dabbing(k), s = t - OUT;
  const [x, y, size, tip] = way(t), over = ease(t, GO + 1.1, IN + .3), left = s < 0 ? 0 : 1 - Math.exp(-s * 2.1), grey = over * (1 - ease(t, OUT, OUT + .8)), after = ease(t, OUT + .1, OUT + .9) * (1 - ease(t, OUT + 2, STILL - .05));
  const wind_ = ease(t, GO, GO + 1.6) * (1 - ease(t, OUT + .6, STILL - .1)), go = [18 * wind_ * Math.sin((t - GO) * .42), 12 * wind_, 1 + .07 * wind_, 0];
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, sun_: [s < 0 ? -300 : 1000 * (1 - Math.exp(-s * 1.5)), s < 0 ? 0 : .75 * Math.exp(-s * 1.4), grey * .75 * env, after], go_: go });
  gl.enable(gl.BLEND); if (whole >= 1) return; const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual(); k.clear();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };

  /* The sea glitters: small stars like the painted ones, here and there, and all over when the sun comes */
  SEA.forEach(([px, py], i) => { const far = Math.hypot(px - 160, py - 130), come = s < 0 ? 0 : ease(s, far / 900, far / 900 + .25), beat = Math.max(0, Math.sin(t * (1.6 + 1.7 * rnd(i)) + i * 2.4)) ** 3, a = env * (.55 * beat * (i % 3 === 0 ? 1 : 0) * (1 - grey) + come * after * (.35 + .65 * beat)); if (a < .02) return; dab(px - go[0] * .7, py - go[1] * .7, (4.4 + 7.5 * rnd(i + 3) ** 2) * (.6 + .4 * (py - 200) / 650) * (1 + .9 * come * after), 0, [1, 1, .97], a * gone, 3); });
  if (after > 0) { for (let i = 0; i < 7; i++) { const a = .55 + .24 * i + .02 * Math.sin(t + i), L = 470 + 120 * rnd(i); dab(160 + Math.cos(a) * L * .5, 130 + Math.sin(a) * L * .5, L * .5, a, [1, .98, .88], .13 * after * (.7 + .3 * Math.sin(t * 1.3 + i * 2)) * gone, 2); } }
  layDabs(k, "dabs");

  /* The clouds come up from below, one in front of the other */
  const layer = (dx: number, dy: number, scale: number, a: number, flip: number, light: number, n: number) => { const p = ease(t, GO + .5 + .16 * n, IN - .1 + .1 * n), late = s < 0 ? 0 : ease(s, .05 * n, .75 + .12 * n); if (p <= 0 || late >= 1) return; k.quad(programs.fog, { O: 6, M: 1, res, cam, T: t, on: gone * a * ease(p, 0, .35) * (1 - late), c_: [dx * p + (t - IN) * (n % 2 ? 15 : -12), (dy + 60 * left) * p + (1 - p) * 180, scale, 1], f_: [flip, light, 0, n * 1.7], blow_: [x, y, s < 0 ? -400 : 40 + 620 * left, s < 0 ? 0 : 150 * left] }); usual(); };
  layer(40, -345, 1.42, 1, -1, .93, 0); layer(-90, -250, 1.22, 1, 1, .97, 1);

  const flap = (i: number) => t * (i < 4 ? 8.5 : 7.2) + i * 1.9, gull = (i: number) => { const c = G[i], [gx, gy, gs] = GULLWAY[i](t), [ax, ay] = GULLWAY[i](t - .05), [bx, by] = GULLWAY[i](t + .05), fx = c.at[0] + c.part[2] / c.s / 2, fy = c.at[1] + c.part[3] / c.s / 2, lost = bump(t, IN, IN + .5, OUT, OUT + .5);
    // It rests on its wings now and then
    const work = env * (.35 + .65 * Math.max(lost, .5 + .5 * Math.sin(t * .9 + i * 2.3))); k.net(programs.gulls, { H: 5, M: 1, ink: 0, res, cam, T: t, sheet: c.part, part: [c.at[0], c.at[1], c.part[2] / c.s, c.part[3] / c.s], foot: [fx, fy], pose: [gx - fx, gy - fy + env * 3 * Math.sin(t * 1.7 + i), gs, clamp((by - ay) / .1 * -.0011, -.3, .3) * env], stretch: [1, 1], move: [flap(i), 0, 1 - .12 * grey, 0], shine: [1, 1, 1, 0], live: work, alpha: gone, open: 0, who: i }); usual(); };
  // Once the clouds are gone, nobody flies across its face
  const behind = s > .22; (behind ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3]).forEach(gull);

  /* Altaria: long slow beats, and its feathers wave behind */
  const air = puff(t) * env, sail = env * Math.sin(t * 1.9 - .4), beat = bump(t, OUT - .1, OUT + .1, OUT + .2, OUT + .7), glide = env * .5;
  ALT.draw(k, programs.alt, 0, 0, 0, { pose: [x, y + 5 * env * Math.sin(t * 1.35), size / AC.s, tip + .015 * sail], face: 1, alpha: gone, T: t, mood: [grey * .8, .16 * after + .22 * beat, 0, 0], air_: [air * .9 + .05 * env * Math.sin(t * 1.9), env * (.6 + air)] }, (l, j) => j === 0 ? 0 : [
    .015 * sail, -.03 * sail - .10 * air + .20 * beat, (.055 * sail + .02) * env * j - .10 * air + .22 * beat, -.06 * sail * j + .10 * air - .16 * beat, env * .05 * Math.sin(t * 1.9 - 1 - j),
    env * .13 * Math.sin(t * 2.6 - j * .9) * (.6 + glide), .04 * sail][l]);
  usual();
  const ty = y + 5 * env * Math.sin(t * 1.35), tilt = tip + .015 * sail, px = (282 - HOME_[0]) * size, py = (316 - HOME_[1]) * size; PLUME.draw(k, programs.plume, 0, 0, 0, { pose: [x + px * Math.cos(tilt) - py * Math.sin(tilt), ty + px * Math.sin(tilt) + py * Math.cos(tilt) - 9 * air, size / AC.s, tilt], face: 1, alpha: gone, T: t, mood: [grey * .8, .16 * after + .22 * beat, 0, 0] }, (_, j) => (j < 2 ? 0 : env * .115 * Math.sin(t * 2.6 - j * .75 + 1) - .10 * air - .06 * beat)); usual();

  layer(120, -215, 1.30, 1, 1, .985, 2); layer(-30, -120, 1.16, 1, -1, 1, 3); k.quad(programs.fog, { O: 6, M: 1, res, cam, T: t, on: gone, c_: [0, -22 * wind_ * Math.sin(t * .5), 1 + .03 * wind_, 1], f_: [1, 1, 0, 0], blow_: [x, y, -400, s < 0 ? 0 : 42 * bump(t, OUT, OUT + .3, OUT + .5, OUT + 1.9)] }); usual();
  if (!behind) [4, 5, 6, 7, 8].forEach(gull);

  /* Tufts of cloud, thrown out, that sail away and grow thin */
  if (s > 0) for (let i = 0; i < 46; i++) { const life = 1.1 + 1.3 * rnd(i + 30); if (s > life) continue; const a = 6.283 * rnd(i + 31), d = 70 + slow(s, 2.1) * (260 + 520 * rnd(i + 32)), p = s / life; piece(k, 372 + Math.cos(a) * d + 14 * Math.sin(s * 2 + i), 468 + Math.sin(a) * d * .8 - 16 * s, (17 + 40 * rnd(i + 33) ** 2) * (1 + .5 * p), a + (rnd(i) - .5) * 1.6 * s, 0, KINDS[i % 6], ease(s, 0, .08) * (1 - p) * gone); }
  // While it breathes in, small ones are drawn to it
  const pull = bump(t, BREATH, BREATH + .3, OUT - .2, OUT); if (pull > 0) for (let i = 0; i < 18; i++) { const p = (t * .9 + rnd(i + 50)) % 1, a = 6.283 * rnd(i + 51), d = mix(250, 90, p * p); piece(k, x + Math.cos(a) * d * 1.15, y - 20 + Math.sin(a) * d * .7, 9 + 9 * rnd(i + 52), a + t * .4, 0, KINDS[i % 6], pull * Math.sin(Math.PI * p) * .8 * gone); }
  ready(); if (beat > 0) dab(x, y - 20, 330, 0, [1, .99, .92], .34 * beat * gone, 2);
  layDabs(k, "dabs"); layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: wind, gulls' wings, and a song that comes out of the clouds. */
function score({ wind, thud, say, make }: Sounds) {
  wind(.9, 9.2, { kind: "lowpass", tone: [[0, 380], [.3, 620], [.5, 480], [.62, 900], [1, 340]], loud: [[.12, .10], [.35, .2], [.6, .26], [.85, .10]], pan: [-.3, .3] });
  [GO + .3, GO + 1.25, GO + 2.2].forEach((at) => wind(at, .9, { deep: true, tone: [[0, 260], [.5, 170], [1, 110]], loud: [[.35, .26], [.7, .1]] }));
  const sing = (at: number, long: number, f: number, how: number, pan = 0) => make(at, (rate) => Float32Array.from({ length: Math.floor(rate * long) }, (_, n) => { const q = n / rate, p = q / long; return Math.min(1, q / .12) * Math.min(1, (1 - p) / .45) * (Math.sin(6.283 * f * q + .55 * Math.sin(6.283 * 5.1 * q) * Math.min(1, q / .5)) + .22 * Math.sin(12.566 * f * q) + .07 * Math.sin(18.85 * f * q)); }), how, pan);
  [[IN + .1, 523, .7], [IN + .55, 659, .6], [IN + .9, 784, .95], [IN + 1.55, 698, .5], [IN + 1.85, 880, 1.0]].forEach(([at, f, long], i) => sing(at, long, f, .055, i % 2 ? .15 : -.15));
  wind(BREATH, OUT - BREATH, { kind: "bandpass", tone: [[0, 300], [1, 900]], loud: [[.5, .14], [.95, .3]] });
  say(334, OUT - .08, .85, 1); thud(OUT, 90, 42, .9, .6); wind(OUT, 3, { deep: true, tone: [[0, 420], [.2, 240], [1, 90]], loud: [[.05, .8], [.3, .4], [.7, .12]] }); wind(OUT, 2.4, { kind: "highpass", tone: [[0, 1400], [1, 2600]], loud: [[.06, .16], [.5, .05]] });
  [523, 659, 784, 1047].forEach((f, i) => sing(OUT + .1 + .05 * i, 2.6, f, .034, i * .3 - .45));
  for (let i = 0; i < 12; i++) sing(OUT + .5 + .17 * i, .5, [2093, 2637, 3136, 2349][i % 4], .010, rnd(i) * 1.4 - .7);
}

export const altariaCloud: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .3 * bump(t, OUT, OUT + .05, OUT + .2, OUT + .8), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, fog: 6, home: 9 }, voices: [334], net: [52, 40], programs: { home: REST, land: LANDS, fog: FOG, alt: ALTSHADER, plume: PLUME.shader, gulls: GULLS, bits: TUFTS, dabs: DABS }, paint, score };
