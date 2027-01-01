// Lillie's Clefairy ex, Journey Together 184. Clefairy wags its finger to a beat of its own, and sways with it; then it bounces like the round ball it is, higher every time, and the flowers bounce along. Before the last leap all of them hold their breath. It comes down so hard with joy that every flower of the meadow flies up, and they sail down again to the places where they are painted. Lillie follows it with her head, clenches both fists when it crouches, and comes up from the knees when it has done it.
// The meadow, both of them and every single flower are the card's own paint.
import { bump, clamp, ease, mix, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften, spread } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 10.6, BEAT = .46, DANCE = 1.05, STILL = END - 1.9;
/** The three bounces: when, how long, how high, how far aside, and how far it goes away from us. */
const JUMPS = [[2.52, .5, 46, -20, .97], [3.24, .7, 104, 18, .9], [4.34, 1.4, 178, 0, .76]], LANDS_AT = JUMPS.map(([at, long]) => at + long), LAND = LANDS_AT[2];
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 430, 376], [2.6, 378, 434, 382], [4.4, 378, 420, 386], [LAND - .5, 376, 400, 388], [LAND + .5, 372, 446, 388], [STILL, 367, 451, 386]], .5)
  : soften([[.95, 367, 330, 640], [2.4, 367, 346, 660], [3.6, 367, 318, 668], [4.2, 367, 350, 664], [4.95, 367, 272, 668], [LAND + .15, 367, 352, 664], [LAND + 1.4, 367, 372, 668], [STILL, 367, 345, 658]], .4));

const F: Cell = { part: [0, 0, 883, 1053], at: [273.8, 125.4], s: 2 }, G: Cell = { part: [900, 0, 750, 1247], at: [-79.6, 10.4], s: 2 };
const FAIRY = posesOf([rigOf(F, [
  [[440, 590, 110], [440, 450, 170], [430, 270, 140]],
  [[580, 340, 60], [690, 350, 70]], // the ears
  [[443, 215, 50], [445, 135, 60]],
  [[338, 350, 40], [312, 300, 40], [298, 245, 45]], // the hand in the air
  [[330, 535, 45], [322, 590, 45]], [[455, 600, 60], [450, 655, 60]], // feet
  [[625, 480, 50], [690, 480, 80]]])], [[1, 1], [1, 1.1], [2, 1.1], [1, 1.2], [0, 1.1], [0, 1.1], [1, 1]], [1660, 1260], "c.rgb*=mix(vec3(1.),vec3(.66,.7,1.),mood.y); c.rgb+=c.rgb*mood.x;");
const LILLIE = posesOf([rigOf(G, [
  [[150, 580, 110], [115, 430, 90], [115, 335, 60]],
  [[125, 285, 50], [150, 180, 130]], // head
  [[50, 70, 45], [-10, 140, 60], [-50, 230, 60]], // the tail of hair
  [[65, 390, 50], [128, 470, 38], [148, 350, 44]], // the arms
  [[180, 345, 34], [240, 405, 34], [230, 290, 42]]])], [[1, 1], [2, 1], [1, 1.1, 1], [1, 1.2], [1, 1.1]], [1660, 1260], "c.rgb*=mix(vec3(1.),vec3(.6,.66,1.),mood.y); c.rgb+=c.rgb*mood.x;");

/* ---------- The flowers: where each is painted, and how large its piece is ---------- */
const FLOWERS = [[190.5, 557.5, 62.5], [195.0, 754.5, 67.5], [364.5, 679.0, 66.0], [291.5, 475.5, 54.0], [608.5, 698.0, 62.5], [566.5, 791.5, 64.5], [582.5, 519.5, 52.5], [342.0, 375.5, 37.0], [159.0, 681.5, 33.5], [422.0, 535.5, 30.5], [429.5, 708.0, 33.5], [159.0, 492.5, 30.5], [536.5, 645.5, 28.5], [296.0, 672.5, 30.5], [459.0, 690.5, 28.5], [452.0, 505.0, 25.0], [119.5, 659.0, 32.0], [659.0, 656.5, 30.5], [223.0, 829.5, 32.0], [627.5, 807.0, 28.5], [529.5, 465.5, 23.5], [345.5, 472.5, 23.5], [500.5, 336.5, 23.5], [673.5, 488.0, 28.5], [127.5, 469.0, 25.0], [610.5, 365.5, 16.5], [170.0, 329.5, 18.5]], WHITE = FLOWERS.length, BLUE = WHITE + 1;
const FOOT = [452, 628], REACH = 172;
/** Squash and stretch: about the ground under them, as wide as they are low. */
const soft = ([v, f]: Shader): Shader => [v.replace("uniform float face;", "uniform float face; uniform vec2 sq_;").replace("p.x*=face;", `p.x*=face*sq_.x; p.y=(p.y-${REACH}.*pose.z*SCALE)*sq_.y+${REACH}.*pose.z*SCALE;`.replaceAll("SCALE", "2.")), f];
const FAIRY_S = soft(FAIRY.shader), LILLIE_S = soft(LILLIE.shader);
/** How high it is, how far it leans to the side it bounces to, how large it is; it hangs a little at the top of the last leap. */
const leap = (t: number) => { let up = 0, aside = 0, size = 1, lean = 0, long = 0; JUMPS.forEach(([at, d, h, x, s], i) => { const p = (t - at) / d; if (p <= 0 || p >= 1) return; const arc = 1 - Math.abs(2 * p - 1) ** (i === 2 ? 2.5 : 2); up = h * arc; aside = x * arc; size = mix(1, s, Math.sin(Math.PI * p) ** 1.2); lean = x * .0032 * arc; long = Math.abs(Math.cos(Math.PI * p)) ** 2 * ease(p, 0, .1) * (1 - ease(p, .92, 1)); }); return { up, aside, size, lean, long }; };
/** Below 0 pressed flat, above 0 long: it crouches, stretches as it flies, is pressed flat where it lands and rings out like a ball. */
const spring = (t: number) => { let s = leap(t).long * .075; JUMPS.forEach(([at, d], i) => { const deep = [.07, .1, .17][i], down = [.2, .24, .42][i]; s -= deep * bump(t, at - down, at - .07, at - .05, at + .03); const past = t - at - d; if (past > 0) s -= [.09, .13, .19][i] * Math.sin(Math.min(1, past / .07) * 1.5708) * Math.cos(Math.max(0, past - .07) * 13) * Math.exp(-past * 5.5) * (i < 2 ? 1 - ease(past, .1, .3) : 1); }); return s; };
/** The beat: it sways from foot to foot with it, and wags its finger. */
const sway = (t: number) => Math.sin(((t - DANCE) / BEAT) * Math.PI) * (bump(t, DANCE, DANCE + .35, 2.1, 2.4) + .8 * bump(t, LAND + .7, LAND + 1.2, STILL - .75, STILL - .1));

const LANDS = landOf(CARD, 30, "uniform sampler2D O; uniform vec4 foot_, wave[3];", `
  /* The wind goes over the grass; every time it lands a wave runs out from its feet. The painted shadow lies there as long as it stands in it. */
  float low=smoothstep(230.,420.,p.y); vec2 q=p+env*low*3.2*(vec2(fb(vec2(p.x*.012-T*.6,p.y*.012)),fb(vec2(p.x*.012+7.,p.y*.012-T*.4)))-.5); float crest=0.;
  for(int i=0;i<3;i++){ if(wave[i].z<=0.) continue; vec2 d=(p-wave[i].xy)*vec2(1.,1.9); float r=length(d), k=(r-wave[i].w)/46.; float w=exp(-k*k)*wave[i].z*smoothstep(150.,260.,p.y); crest+=w; q+=vec2(d.x/max(r,1.)*7.,9.)*w; }
  vec3 a=land(q), b=texture(O,inLand(q)).rgb; vec3 c=p.x<32.||p.x>702.?a:mix(a,b,p.x<296.?1.:foot_.z);
  vec2 d=(p-foot_.xy)/vec2(foot_.w,foot_.w*.24); float sh=(1.-foot_.z)*smoothstep(1.25,.45,length(d)); c=mix(c,c*vec3(.18,.62,.52),sh*.62);
  c+=c*(1.-c)*crest*vec3(.75,.7,.3); return c;`, "vec3(.12,.22,.12)");
const PIECES = piecesOf(160, 8, [1280, 640], "a=smoothstep(1.,.2,r);");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, { up: rise, aside, size, lean } = leap(t), beat = sway(t), flat = spring(t), tilt = lean + .075 * beat, x = 440 + aside + Math.sin(tilt) * REACH, y = 622 - rise - REACH * size, up = clamp(rise / 178);
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, foot_: [x + 22, 622, 1 - ease(up, 0, .1), 150 - 62 * up], "wave[0]": LANDS_AT.flatMap((at, i) => { const age = t - at, how = [.6, .95, 1.7][i]; return [FOOT[0], FOOT[1], age > 0 && age < 1.5 ? how * bump(age, 0, .1, .35, 1.4) : 0, 60 + 520 * age]; }) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);

  /* ---------- Every flower: nods to the beat, bounces when it lands, and flies up at the last landing, to sail home like a feather ---------- */
  const places = FLOWERS.map(([hx, hy, r], i) => {
    const dx = hx - FOOT[0], dy = (hy - FOOT[1]) * 1.9, off = Math.hypot(dx, dy), wait = off / 620; let jump = 0, turn = .1 * beat * (.6 + .6 * rnd(i));
    for (let n = 0; n < 2; n++) { const p = (t - LANDS_AT[n] - wait) / (.42 + .1 * rnd(i)); if (p > 0 && p < 1) jump += 4 * p * (1 - p) * [16, 34][n] * (.7 + .5 * rnd(i + 9)); }
    const at = LAND + wait * .8, full = (150 + 210 * rnd(i + 4)) * (1 - .3 * clamp(off / 500)), high = hy > 585 && Math.abs(hx - 430) < 150 ? Math.min(full, Math.max(60, hy - 560)) : full, climb = .5, fall = 1.35 + .5 * rnd(i + 5), a = t - at, p = a < climb ? 1 - (1 - clamp(a / climb)) ** 2.2 : 1 - ease(a, climb, climb + fall) ** .92, sail = a > climb ? Math.sin((a - climb) * 3.4 + i) * 20 * p : 0, out = 46 * p;
    turn += p * (.5 * Math.sin((a - climb) * 3.4 + i + .6) + (rnd(i) - .5) * 1.1 * p);
    return { i, x: hx + (dx / Math.max(off, 60)) * out + sail, y: hy - jump - high * p, size: r * (1 + .1 * p), turn, front: hy > 585, light: 1 + .05 * p };
  });
  const lay = (front: boolean) => { k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const f of places) if (f.front === front) piece(k, f.x, f.y, f.size, f.turn, 0, f.i, gone, f.light); k.bits(programs.bits); k.clear(); usual(); };
  lay(false);

  /* ---------- Clefairy: a round ball that is all joy ---------- */
  const air = clamp(rise / 60), glee = bump(t, LAND + .05, LAND + .5, LAND + .9, LAND + 2.2), fast = leap(t + .05).up - leap(t - .05).up, flap = clamp(fast / 50, -1, 1);
  const how: Sway = (l, j) => env * Math.sin(t * 2.1 - j * .6 + l) * [0, .02, .025, 0, 0, 0, .025][l] - flap * [0, .1, .05, -.05, .08, -.08, .13][l] + [0, .035, .03, .085, 0, 0, .05][l] * beat * (l === 3 ? (j > 0 ? 1 : 0) : 1) + air * [0, 0, 0, .03, .14, -.12, 0][l] + glee * [0, 0, 0, .04, 0, 0, 0][l] - flat * [0, .5, .3, .15, 0, 0, .5][l];
  FAIRY.draw(k, programs.fairy, 0, 0, 0, { pose: [x, y, size / F.s, tilt], sq_: [1 - flat * .75, 1 + flat], face: 1, alpha: gone, T: t, mood: [0, 0, 0, 0] }, how);

  /* ---------- Lillie: nods to the beat; holds her breath with both fists tight when it crouches; follows it up with the head; and comes up from the knees with joy ---------- */
  const joy = (s: number) => bump(s, LAND + .02, LAND + .42, LAND + 1, LAND + 2.4), hush = bump(t, 3.95, 4.24, 4.36, 4.7), look = (s: number) => leap(s - .12).up / 178, nod = Math.max(0, beat) * .5 + JUMPS.slice(0, 2).reduce((sum, [at, d]) => sum + bump(t, at + d, at + d + .12, at + d + .16, at + d + .5), 0), pump = joy(t) * Math.sin((t - LAND) * 7.4), lag = joy(t - .16) - joy(t) + (look(t - .16) - look(t)) * .5;
  const she: Sway = (l, j) => { if (l === 0) return .014 * j * joy(t) - .016 * j * hush; const calm = env * Math.sin(t * 1.4 - j * .8) * [0, .006, .02, .004, .004][l]; return calm + (l === 1 ? .032 * nod + .03 * hush - .085 * look(t) - .045 * joy(t) : l === 2 ? .3 * lag * (j > 0 ? 1 : .4) + .05 * beat * (j > 0 ? 1 : 0) : j === 1 ? .03 * hush - .1 * joy(t) * (l === 3 ? 1 : .8) : -.07 * hush + .09 * joy(t) + .07 * pump * (l === 3 ? 1 : -1) + .03 * beat); };
  LILLIE.draw(k, programs.lillie, 0, 0, 0, { pose: [115 + 3 * beat, 430 + 4 * nod - 9 * joy(t), 1 / G.s, .01 * beat - .012 * joy(t) + .012 * hush], sq_: [1 - .008 * joy(t) + .006 * hush, 1 + .022 * joy(t) - .02 * hush - .008 * nod], face: 1, alpha: gone, T: t, mood: [0, 0, 0, 0] }, she);
  lay(true);

  /* ---------- Petals at every landing, and the small lights that are painted over the meadow ---------- */
  k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  LANDS_AT.forEach((at, n) => { const age = t - at, many = [10, 18, 90][n]; if (age > 0 && age < 2.4) for (let i = 0; i < many; i++) { const s = i + n * 100, a = rnd(s) * 6.2832, v = (n === 2 ? 130 : 100) + (n === 2 ? 330 : 130) * rnd(s + 1), go = 1 - Math.exp(-age * 2.4), X = FOOT[0] + Math.cos(a) * v * go * 1.1 + 14 * Math.sin(t * 2 + i), Y = 622 + Math.sin(a) * v * go * .4 - (n === 2 ? 130 + 250 * rnd(s + 2) : 40 + 70 * rnd(s + 2)) * go + 90 * age * age * (.5 + .5 * rnd(s + 4)); piece(k, X, Y, 9 + 9 * rnd(s + 3), i + t * 2.4 * (rnd(s) - .5), t * 3 + i, i % 4 === 0 ? BLUE : WHITE, bump(age, 0, .08, .9 + .4 * rnd(s), 1.7 + .6 * rnd(s)) * gone); } });
  for (let i = 0; i < 80; i++) { const life = 3 + 3 * rnd(i + 60), p = ((t + 20 * rnd(i + 61)) % life) / life, much = i < 34 ? env : bump(t, LAND, LAND + .6, LAND + 1.6, STILL); if (much < .01) continue; piece(k, 45 + 645 * rnd(i + 62) + 12 * Math.sin(t + i), 830 - 760 * rnd(i + 63) - 90 * p, 1.8 + 2.6 * rnd(i + 64), 0, 0, 50, .85 * much * bump(p, 0, .25, .7, 1)); }
  k.bits(programs.bits); k.clear(); usual();
  layHome(k, t, END, ink, CARD.w);
}

/** One soft bar of a music box: it begins gently and only fades. */
const chime = (tone: number) => (rate: number) => Float32Array.from({ length: Math.floor(rate * 1.7) }, (_, i) => { const t = i / rate; return Math.min(1, t / .012) * (Math.sin(6.2832 * tone * t) * Math.exp(-t * 2.6) + .28 * Math.sin(6.2832 * tone * 3.01 * t) * Math.exp(-t * 5) + .1 * Math.sin(6.2832 * tone * 5.4 * t) * Math.exp(-t * 11)) * Math.min(1, (1.7 - t) / .2); });

function score({ wind, thud, say, make }: Sounds) {
  const step = (at: number, how: number) => { thud(at, 165, 95, .16 * how, .1); wind(at, .35, { kind: "highpass", tone: [[0, 3000], [1, 3600]], loud: [[.1, .13 * how], [.5, .04 * how]] }); };
  // One bar for every wag of the finger, higher at every bounce, and the whole chord when the flowers fly.
  [0, 7, 4].forEach((n, i) => make(DANCE + BEAT * (i + .5), chime(523.25 * 2 ** (n / 12)), .08, (i % 2 ? 1 : -1) * .3));
  say(35, DANCE + .25, .6, 1); JUMPS.forEach(([at, d], i) => { step(at, .5); step(at + d, [.7, 1, 1.8][i]); make(at + .02, chime(523.25 * 2 ** ([7, 12, 16][i] / 12)), .09, 0); wind(at, d, { kind: "bandpass", tone: [[0, 460], [.5, 980], [1, 520]], loud: [[.35, [.1, .16, .3][i]], [.8, .05]], q: .7 }); });
  say(35, JUMPS[2][0] + .1, .8, 1.12); wind(LAND, 2, { kind: "highpass", tone: [[0, 2600], [.3, 4200], [1, 3000]], loud: [[.1, .26], [.6, .07]] }); [0, 4, 7, 12, 16, 19].forEach((n, i) => make(LAND + .04 + i * .12, chime(523.25 * 2 ** (n / 12)), .1, (i % 2 ? 1 : -1) * .35));
}

export const lillieClefairy: Movie = spread({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, shady: 6, home: 9 }, voices: [35], net: [84, 110], programs: { home: REST, land: LANDS, fairy: FAIRY_S, lillie: LILLIE_S, bits: PIECES }, paint, score }, 1.5);
