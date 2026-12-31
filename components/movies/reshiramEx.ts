// Reshiram ex, White Flare 166. The picture is paint, and Reshiram sets it going: the rings of its tail begin to turn and to glow, the strokes round it start to run, and fire comes out of the tail as strokes of the brush. It lifts itself up in the middle of it, the fire closes round it twice and draws in, and then it opens its wings and everything flies apart into petals.
// The fire is the red and orange strokes of the painting itself, the petals are its petals, and what runs is the painted garden.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, landOf, slow, soften } from "./hand";
import { limbs } from "./limbs";
import { figuresOf, piece, piecesOf, softly, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.4, MID = [330, 450], TAIL = [560, 480];
/* ---------- When ---------- */
const TURN = 1.1, LIGHT = 2.35, DRAW = 5.1, BURST = 5.75, STILL = 8.9;
const PICTURE: Figure = { sheet: [0, 0, 1348, 1684], part: [30, 30, 674, 842], foot: [0, 0] };

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 400, 440, 390], [1.9, 480, 480, 290], [LIGHT, 474, 476, 280], [3.3, 400, 440, 390], [DRAW, 350, 400, 370], [BURST, 340, 380, 340], [6.3, 366, 440, 440], [7.5, 340, 320, 350], [8.8, 364, 430, 400], [9.3, 364, 430, 400]], .22)
  : soften([[.95, 380, 380, 600], [1.9, 470, 470, 440], [LIGHT, 466, 466, 420], [3.3, 372, 420, 640], [DRAW, 362, 360, 600], [BURST, 356, 340, 560], [6.3, 367, 400, 674], [7.5, 356, 290, 590], [8.8, 367, 380, 655], [9.3, 367, 380, 655]], .22));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .04) : 0);
const quake = (t: number) => .3 * hit(t, LIGHT, 4) + 1.1 * hit(t, BURST, 3) + .12 * bump(t, LIGHT, LIGHT + .4, DRAW, BURST) * (.6 + .4 * Math.sin(t * 9));

/* ---------- The body: the whole painting bends, and the edge of it stays ---------- */
const JOINTS = 34, NECK = 4, BODY_ = limbs([
  { way: [[330, 560, 80], [270, 450, 62], [320, 350, 40]] },
  { way: [[322, 335, 34], [335, 250, 34], [300, 215, 48], [281, 296, 26]], on: [0, 2], front: 3 }, { way: [[305, 190, 34], [308, 90, 26]], on: [1, 2], front: 2 },
  { way: [[270, 190, 26], [235, 110, 28], [172, 140, 28], [205, 240, 28], [125, 254, 16]], on: [1, 2] },
  { way: [[360, 350, 40], [480, 260, 90], [600, 210, 90], [700, 110, 70]], on: [0, 2] },
  { way: [[220, 408, 20], [165, 375, 24], [110, 350, 30], [50, 390, 24]], on: [0, 1], front: 2 },
  { way: [[360, 500, 40], [460, 480, 84], [560, 480, 88], [690, 430, 40]], on: [0, 0] },
  { way: [[320, 560, 60], [330, 640, 50], [380, 740, 36], [360, 840, 34]], on: [0, 0], front: 2 }, { way: [[230, 560, 50], [200, 630, 44], [205, 710, 30], [170, 775, 26]], on: [0, 0] },
]);
const WHOLE = figuresOf([1348, 1684], "p=mix(p,limb(p)-vec2(0.,lift),beside(p));", `
  vec2 at=(own-30.)/vec2(674.,842.); vec3 m=texture(M,at).rgb; float l=dot(b,vec3(.3,.55,.15)), red=smoothstep(.12,.34,b.r-b.b)*smoothstep(-.02,.1,b.r-b.g);
  /* The paint runs: two layers of it, each fading in while the other one starts again, so that it never jumps. */
  float near=m.g*m.b*run; if(near>.003){ vec2 e=min(own-30.,vec2(704.,872.)-own); near*=smoothstep(0.,50.,min(e.x,e.y)); vec2 v=way(own)*near*(26.+42.*red); float f=fract(T*.62+ns(own*.012)*.8), g=fract(f+.5); vec3 c=vec3(0.); float all=0.;
    for(int i=0;i<2;i++){ float h=i==0?f:g; vec2 q=clamp(at-v*(h-.5)/vec2(674.,842.),.002,.998); float free=smoothstep(.55,.98,texture(M,q).g), k=(1.-abs(h*2.-1.))*free+.0001; c+=texture(H,q).rgb*k; all+=k; } b=mix(b,c/all,smoothstep(0.,.03,near)*smoothstep(.001,.12,all)); }
  /* The tail: what is orange in it glows, and light runs round the rings. */
  vec2 s=(own-vec2(500.,488.))/vec2(112.,108.); float ring=smoothstep(1.,.82,length(s))*(1.-m.g), high=asin(clamp((own.y-488.-(own.x-500.)*.12)/104.,-1.,1.)), bar=.5+.5*sin(high*5.-spin);
  b=mix(b,b*vec3(1.15,1.,.8)+vec3(.42,.2,.03)*(.35+.65*bar),ring*red*heat); b+=ring*(1.-red)*heat*(vec3(.24,.21,.16)*smoothstep(.72,1.,bar)+vec3(.1,.035,0.)*(1.-l));
  /* What the fire lights. */
  float d=length(own-vec2(${TAIL})); b=mix(b,b*vec3(1.14,.93,.74)+vec3(.045,.014,0.),warm*(.45+.55*exp(-d*d/90000.))); float w0=length((own-vec2(${MID}))*vec2(1.,.86)); b=mix(b,vec3(1.,.80,.56)*(.42+.62*l),wave.y*.8*exp(-pow((w0-wave.x)/70.,2.)));`,
  `uniform float run, heat, spin, warm; uniform vec2 wave; vec2 way(vec2 p){ vec2 d=p-vec2(${MID}); vec2 round=normalize(vec2(-d.y,d.x)+.001); float e=6.; vec2 q=p*.0085; float n=fb(q), x=fb(q+vec2(e*.0085,0.)), y=fb(q+vec2(0.,e*.0085)); vec2 curl=vec2(y-n,n-x)*16.; return normalize(round*.75+curl+.001); }`,
  `uniform float lift; ${BODY_.glsl}\n${softly(JOINTS)}`);
const LAND = landOf(CARD, 30, "", "return land(p);", "vec3(.1,.09,.11)");

/* ---------- The strokes. Petals are cut from the painting; the fire is brushed like the fire in its garden: long strokes that end in a point, with the marks of the brush in them and a lighter edge ---------- */
const PETALS = [3, 4, 3, 5, 4, 7], FIRE = [[.80, .23, .20], [.90, .33, .23], [.95, .43, .26], [.96, .54, .31], [.98, .66, .42], [1, .82, .60]];
const BRUSH = `float n=k.y*9., arch=(h1(vec2(n,3.))-.5)*.62, x=q.x*.5+.5, y=q.y*2.1-arch*(1.-q.x*q.x)*1.1+arch*.35, wide=.44*pow(x,.42)*pow(1.-x,.72)*2.1; float hair=ns(vec2(q.x*1.8+n*7.,y*10.+n*3.)), fine=ns(vec2(q.x*3.+n*5.,y*24.)); float e=(wide-abs(y))/max(wide,.02);
  a=smoothstep(0.,.3,e+(hair-.55)*.5*smoothstep(.25,-.9,-x+.1))*smoothstep(.02,.16,x)*(.72+.28*hair); a*=mix(1.,smoothstep(.28,.62,hair),smoothstep(.55,1.,x));
  b=mix(b*.86,b*1.06+.03,hair); b=mix(b,mix(b,vec3(1.,.84,.64),.62),smoothstep(.15,.95,y/max(wide,.02)*sign(h1(vec2(n,8.))-.5))*(.4+.6*fine)); if(i>50.5){ vec2 g=w-mix(vec2(0.,-rise),neck,smoothstep(420.,330.,w.y)); a*=texture(M,(g-30.)/vec2(674.,842.)).g; }`;
/** One stroke of the brush that lies along the way it goes. `behind`: the body is in front of it. */
const stroke = (k: Kit, x: number, y: number, size: number, dir: number, c: number[], a: number, behind: boolean, own: number) => k.bit(x, y, size, dir, c[0], c[1], c[2], a, behind ? 51 : 50, own);
/** Where the fire is, `u` seconds after it left the tail: out behind it, and then round and round. */
const TURNS = 3.1, orbit = (u: number, r: number, wobble: number, close: number) => { const out = ease(u, 0, .55), a = .1 + u * TURNS, R = r * (1 - .52 * close); return [mix(TAIL[0] + 170 * u, MID[0] + 20 + Math.cos(a) * (300 + wobble) * R, out), mix(TAIL[1] + 60 * u, MID[1] + Math.sin(a) * (185 + wobble * .7) * R + Math.cos(a) * 96 * R, out), Math.sin(a)]; };

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), gone = 1 - whole; gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen }); gl.enable(gl.BLEND); if (whole >= 1) return;
  const fire = bump(t, LIGHT, LIGHT + .4, DRAW + .4, BURST + 1.4), close = ease(t, DRAW - .1, BURST) , since = t - BURST, up = ease(t, 2.6, 4.2) * (1 - ease(t, 6.6, STILL)), crouch = bump(t, DRAW, BURST - .05, BURST, BURST + .18), open = ease(t, BURST, BURST + .24) * (1 - ease(t, 6.7, 8.2)), beat = Math.sin(t * 3.4) * bump(t, 2.5, 3.1, DRAW - .2, DRAW + .2);
  const bend = BODY_.pose((l, j, s) => {
    const sway = Math.sin(t * 2.1 - s * 1.8) * env;
    switch (l) {
      case 0: return .012 * sway + .02 * beat - .03 * crouch + .03 * open;
      case 1: return [.05, .05, .06][j] * crouch * 1.4 - [.07, .06, .05][j] * open + .018 * sway - .015 * beat;
      case 2: return .04 * Math.sin(t * 2.6 - s) * env + .08 * open;
      case 3: return .055 * Math.sin(t * 2.4 - s * 3.2) * env * (1 + up) - .05 * open;
      case 4: return [.06, .05, .06][j] * beat + [.09, .06, .06][j] * crouch - [.1, .06, .07][j] * open + .012 * sway;
      case 5: return -[.12, .1, .1][j] * beat - [.12, .08, .08][j] * crouch + [.2, .1, .1][j] * open - .02 * sway;
      case 6: return .022 * Math.sin(t * 2.7 - s * 2) * env + .03 * crouch - .02 * open;
      case 7: return [.06, .07, .08][j] * up + .02 * sway - .06 * crouch + .03 * open; default: return [.08, .1, .1][j] * up + .022 * sway - .06 * crouch + .05 * open;
    }
  });
  const lift = 15 * up + 5 * beat - 12 * crouch + 9 * open, turning = ease(t, TURN, LIGHT + .3) * (1 - ease(t, 7.4, STILL));
  // How far the rings have turned: slowly, faster, and slowly again.
  const spin = t < LIGHT ? 2.2 * Math.max(0, t - TURN) ** 2.2 : 2.2 * (LIGHT - TURN) ** 2.2 + 11 * (t - LIGHT);
  k.net(programs.body, { H: 0, M: 1, res, cam, T: t, ink, ...PICTURE, pose: [0, 0, 1, 0], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, .97, .9, .12 * hit(t, BURST, 7)], live: env, who: 0, open: 0, alpha: gone, ...bend, lift, run: ease(t, TURN, 2.4) * (1 - ease(t, 7.8, 9.6)) * (.7 + .5 * fire), heat: turning * (.75 + .5 * fire), spin, warm: .85 * fire, wave: [40 + 900 * slow(Math.max(0, since), 1.2), since > 0 ? 1 - ease(since, .5, 1.2) : 0] });
  const over = () => gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); k.clear();
  // Petals of the painting, always a few of them on the wind.
  for (let i = 0; i < 34; i++) { const long = 3.4 + 2.4 * rnd(i + 1), p = (t / long + rnd(i + 2)) % 1, a = bump(p, 0, .12, .8, 1) * env * gone, x = 740 - 800 * p + 40 * Math.sin(t * 1.3 + i), y = 60 + 760 * rnd(i + 3) + 120 * p + 26 * Math.sin(t * 1.9 + i * 2); piece(k, x, y, 6 + 9 * rnd(i + 4), i + t * (.6 + rnd(i + 5)), t * 1.8 + i, PETALS[i % 6], a); }
  // The fire: strokes that leave the tail and go round, one half of the way behind it.
  // Deep red and broad first, and the light, thin ones over it.
  if (t > LIGHT - .05 && t < BURST + .4) for (let coat = 0; coat < 3; coat++) for (let i = coat; i < 540; i += 3) {
    const born = LIGHT + (BURST - LIGHT - .1) * (i / 540) ** .9, u = t - born, life = 1.7 + .9 * rnd(i + 20); if (u < 0 || u > life) continue; const p = u / life, r = .88 + .26 * rnd(i + 21), wob = (rnd(i + 22) - .5) * (60 + 30 * coat);
    const [x, y, depth] = orbit(u, r, wob, close), [x2, y2] = orbit(u + .03, r, wob, close), a = ease(p, 0, .1) * (1 - ease(p, .6, 1)) * (1 - ease(t, BURST, BURST + .35)) * gone * .96;
    stroke(k, x, y, ([78, 58, 34][coat] + 34 * rnd(i + 23)) * (.74 + .34 * (depth * .5 + .5)) * (.5 + .5 * ease(p, 0, .15)), Math.atan2(y2 - y, x2 - x) + (rnd(i + 25) - .5) * .5 + .1 * Math.sin(t * 6 + i), FIRE[coat * 2 + (rnd(i + 24) < .5 ? 0 : 1)], a, depth < 0 || u < .5, rnd(i + 26));
  }
  // It all flies apart: strokes first, petals after them, and they come down slowly.
  if (since > 0) for (let i = 0; i < 330; i++) {
    const petal = i % 5 > 1, life = petal ? 1.8 + 2 * rnd(i + 40) : .6 + .8 * rnd(i + 40); if (since > life) continue; const p = since / life, a0 = rnd(i + 41) * Math.PI * 2, d = 90 + 90 * rnd(i + 43) + (petal ? 160 + 430 * rnd(i + 42) : 300 + 420 * rnd(i + 42)) * slow(since, petal ? 1.5 : 2.2), a = ease(p, 0, .05) * (1 - ease(p, .7, 1)) * gone;
    const x = MID[0] + 14 + Math.cos(a0) * d + (petal ? -36 * since + 22 * Math.sin(t * 2 + i) : 0), y = MID[1] - 20 + Math.sin(a0) * d * .98 + (petal ? 46 * since * since * .7 : 0);
    if (petal) piece(k, x, y, 7 + 13 * rnd(i + 44), i + since * 2.4, since * (2 + 3 * rnd(i + 45)) + i, PETALS[i % 6] + (i % 2 ? 20 : 0), a); else stroke(k, x, y, (46 + 60 * rnd(i + 44)) * (1 - .35 * p), a0 + (rnd(i + 46) - .5) * .3, FIRE[Math.floor(rnd(i + 47) * 6)], a, i % 3 > 0, rnd(i + 48));
  }
  over(); const at = NECK * 4; k.set(programs.bits, { F: 5, M: 1, open: 0, rise: lift, neck: [bend["Q[0]"][at] - bend["R[0]"][at], bend["Q[0]"][at + 1] - bend["R[0]"][at + 1] - lift] }); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  for (let i = 0; i < 8; i++) wind(TURN + 1.25 * (i / 8) ** .7, .22, { kind: "bandpass", tone: [[0, 260 + 60 * i], [1, 420 + 90 * i]], loud: [[.4, .1 + .03 * i]], q: 5 });
  wind(TURN, 6.6, { deep: true, kind: "bandpass", tone: [[0, 90], [.2, 240], [.65, 520], [1, 110]], loud: [[.2, .3], [.62, .6], [.9, .12]], q: 3 }); wind(.6, 9, { kind: "bandpass", tone: [[0, 700], [.5, 1000], [1, 650]], loud: [[.2, .1], [.8, .1]], q: .8 });
  thud(LIGHT, 130, 44, .7, .6); wind(LIGHT, 1.3, { deep: true, kind: "lowpass", tone: [[0, 260], [.2, 1900], [1, 420]], loud: [[.1, 1.1], [.5, .5]], pan: [.5, -.3] });
  for (let i = 0; i < 3; i++) wind(3.1 + i * .72, .8, { deep: true, kind: "lowpass", tone: [[0, 260], [.45, 1300], [1, 260]], loud: [[.45, .7]], pan: [i % 2 ? .5 : -.5, i % 2 ? -.5 : .5] });
  wind(DRAW, BURST - DRAW, { deep: true, kind: "lowpass", tone: [[0, 200], [1, 1500]], loud: [[.93, 1]] }); thud(BURST, 105, 26, 1.4, 1.1); wind(BURST, 2, { deep: true, kind: "lowpass", tone: [[0, 2800], [.25, 900], [1, 140]], loud: [[.03, 1.6], [.35, .6]] }); say(643, BURST - .05, 1, .95);
  for (let i = 0; i < 14; i++) wind(BURST + .5 + 2 * rnd(i), .3, { kind: "highpass", tone: [[0, 3000], [1, 4200]], loud: [[.4, .035]], pan: [rnd(i + 1) - .5, rnd(i + 2) - .5] });
}

export const reshiramEx: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, mask: 1, card: 2, bits: 5 }, voices: [643], net: [68, 84], programs: { land: LAND, body: WHOLE, bits: piecesOf(256, 4, [1024, 768], BRUSH, true, "uniform float rise; uniform vec2 neck;") }, paint, score };
