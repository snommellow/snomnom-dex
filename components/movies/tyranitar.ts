// Tyranitar, Paldea Evolved 222. "Extremely strong, it can change the landscape. It is so insolent that it doesn't care about others."
// The evening is quiet, the birds circle. It stamps, and the ground jumps; it stamps again, harder, and the needle of rock at the left sinks into the mist. Then it bends down and draws its breath, every stone lifts off the ground and waits - and with its roar the clouds are blown apart, and the needle comes up again, out of the ground, where it stood.
// It darkens while it breathes in; with the roar the light comes back all at once, and mountains break out of the ground on every side: the needle of the card, again and again.
// Everything is the card's own paint: it, the birds, the stones, the rocks in front of it, the dust. Only the evening behind it had to be filled in where it stands.
import { bump, ease, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, DUSK, dusk, frame, HOME as REST, landOf, layHome, slow, soften, spread } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { figuresOf, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.6;
/* ---------- When ---------- */
const ONE = 2.3, TWO = 3.85, DOWN = 4.6, ROAR = 6.25, NEEDLE = 6.95, STILL = END - 1.95;
/** How hard the ground jumps, and which way just now. */
const hop = (t: number) => { const j = (at: number, how: number) => { const s = t - at; return s < 0 || s > 1.2 ? 0 : how * Math.exp(-s * 5) * Math.abs(Math.sin(s * 11)); }; return j(ONE, 24) + j(TWO, 40) + j(NEEDLE + .3, 16); };
/** How far the needle of rock has sunk. */
const sunk = (t: number) => 26 * ease(t, ONE + .05, ONE + .3) * (1 - ease(t, TWO, TWO + .2)) + 262 * ease(t, TWO + .05, TWO + 1.25) * (1 - ease(t, NEEDLE - .2, NEEDLE + .42)) - 20 * bump(t, NEEDLE + .3, NEEDLE + .46, NEEDLE + .5, NEEDLE + .95) + (t < TWO ? 0 : 26 * (1 - ease(t, TWO, TWO + .2)) * 0);
/** The mountains that its roar breaks out of the ground: where, how large, how deep they stand, when. */
const PEAKS = [[628, 2.35, 775, ROAR + .08], [-104, 2.1, 785, ROAR + .3], [806, 2.75, 790, ROAR + .22], [186, 1.35, 770, ROAR + .5]];
const risen = (t: number, at: number, i: number) => (ease(t, at, at + .34) + .07 * bump(t, at + .2, at + .34, at + .36, at + .7)) * (1 - ease(t, 8.35 + .12 * i, 9.2 + .06 * i));
const night = (t: number) => .78 * ease(t, TWO + .15, DOWN + .9) * (1 - ease(t, ROAR, ROAR + .22));
/** How far the clouds have been blown away. */
const blown = (t: number) => ease(t, ROAR + .02, ROAR + .5) * (1 - ease(t, ROAR + 1.3, STILL));

const shots = (wide: number) => (wide < 1
  ? soften([[.95, 367, 451, 386], [ONE - .5, 350, 420, 386], [ONE + .1, 330, 500, 386], [TWO - .3, 330, 440, 386], [TWO + .1, 300, 520, 386], [DOWN + .5, 270, 400, 380], [ROAR - .1, 290, 340, 370], [ROAR + .35, 335, 380, 386], [STILL, 367, 451, 386]], .35)
  : soften([[.95, 367, 300, 640], [1.6, 362, 320, 640], [ONE - .1, 350, 520, 640], [ONE + .4, 345, 610, 650], [TWO - .5, 345, 470, 640], [TWO - .05, 335, 590, 640], [TWO + .7, 320, 620, 650], [DOWN + .5, 330, 330, 620], [ROAR - .15, 315, 262, 580], [ROAR + .35, 367, 300, 658], [NEEDLE, 364, 390, 658], [NEEDLE + .7, 362, 470, 658], [8.6, 367, 330, 656], [STILL, 367, 305, 650]], .26));

/* ---------- The evening ---------- */
const LANDS = landOf(CARD, 30, `uniform vec4 now_, peaks_; uniform vec2 hops_;
vec3 peak(vec3 c, vec2 p, float X, float s, float G, float up){ if(up<.004||p.y>G+30.) return c; /* The whole needle as it is painted; its foot is lost in the mist. */ vec2 u=vec2(65.+(p.x-X)/s,690.+(p.y-G)/s-(1.-up)*175.); if(u.y<510.||u.x<31.||u.x>200.) return c; float is=texture(M,inArt(u)).b*(1.-smoothstep(640.,694.,u.y))*(1.-smoothstep(G-90.,G+10.,p.y)*.6); vec3 rock=texture(L,inLand(u)).rgb; return mix(c,mix(rock,vec3(.93,.60,.47),.08+.22*smoothstep(600.,690.,u.y)),is); }
float hopAt(vec2 p){ return smoothstep(690.,790.,p.y)*(.65+.35*sin(p.x*.017+1.)); }
vec3 sky(vec2 q){ return land(q); }`, `
  vec2 q=p; q.y+=hops_.x*hopAt(p);
  /* The clouds drift; the roar drives them away from its mouth, and a ring of light runs through them. */
  float up=smoothstep(640.,420.,p.y); vec2 r=p-vec2(222.,160.); float d=length(r)+1.; vec2 n=r/d; float R=now_.y;
  q-=up*n*now_.x*min(95.*exp(-d/330.)+20.,d*.42); q-=up*n*now_.z*20.*smoothstep(40.,190.,d)*exp(-pow((d-R)/70.,2.)); q+=up*env*vec2(2.6*sin(T*.5+p.y*.012),1.8*sin(T*.4+p.x*.011));
  vec3 c=sky(q);
  c+=up*now_.z*vec3(1.,.72,.42)*.48*exp(-pow((d-R)/30.,2.)); c=mix(c,vec3(1.,.90,.62),up*now_.x*.44*exp(-d*d/52000.));
  /* The needle of rock: where it stood there is evening, from further right in the same picture. */
  float was=mask(p).b, sinks=now_.w; if(sinks>.5||sinks<-.5){ vec2 b=vec2(q.x+178.,q.y-18.); vec3 behind=land(b); vec2 u=vec2(q.x+hops_.y,q.y-sinks); float is=u.y<30.?0.:texture(M,inArt(u)).b; float near=smoothstep(196.,120.,p.x); c=mix(c,behind,max(was,smoothstep(.0,.3,textureLod(M,inArt(p),4.).b))*near);
    vec3 rock=texture(L,inLand(u)).rgb; float mist=smoothstep(725.,790.,p.y); c=mix(c,rock,is*(1.-mist)*step(p.y,800.)); c=mix(c,land(q),smoothstep(735.,775.,p.y)); }
  c=peak(c,p,PX.x,PS.x,PG.x,peaks_.x); c=peak(c,p,PX.y,PS.y,PG.y,peaks_.y); c=peak(c,p,PX.z,PS.z,PG.z,peaks_.z); c=peak(c,p,PX.w,PS.w,PG.w,peaks_.w);
  return c;`.replaceAll(/P([XSG])\.([xyzw])/g, (_, a, b) => PEAKS["xyzw".indexOf(b)]["XSG".indexOf(a)].toFixed(2)), "vec3(.24,.12,.22)");

/* ---------- Who ---------- */
const SHEET: [number, number] = [2080, 1720], C: Cell = { part: [0, 0, 1501, 1696], at: [98, 148], s: 2.6 };
/** It comes out of the mist, however low it bends. */
const MIST = "c.a*=1.-smoothstep(742.,800.,w.y)*smoothstep(205.,280.,w.x); c.a*=1.-smoothstep(775.,812.,w.y); c.rgb+=mood.x*vec3(.30,.18,.06)*smoothstep(520.,180.,w.y);";
const TYR = posesOf([rigOf(C, [
  [[345, 690, 170], [325, 540, 160], [325, 385, 135]], // body
  [[312, 330, 88], [285, 250, 78], [262, 185, 78]], // neck and head
  [[425, 360, 52], [505, 395, 46], [580, 430, 34]], // the arm at the right
  [[215, 420, 36], [172, 505, 34], [135, 575, 30]], // the arm at the left
  [[455, 560, 92], [500, 640, 92]], // thigh
  [[600, 590, 60], [640, 500, 46], [652, 420, 26]], // tail
  [[215, 650, 62], [205, 745, 62]]])], // foot
  [[1, 1], [2, 1.15], [2, 1.1], [2, 1.15], [0, 1], [0, 1], [0, 1.05]], SHEET, MIST);
const BIRDS: Figure[] = [{ sheet: [1520, 0, 456, 335], part: [479.6, 116.9, 175.4, 128.8], foot: [573, 195] }, { sheet: [1520, 400, 224, 161], part: [74.6, 348.8, 86.2, 61.9], foot: [104, 373] }];
/** Both wings beat on the body: `move.x` up and down. */
const BIRD = figuresOf(SHEET, "float side=who<.5?dot(g-foot,vec2(.86,-.5)):g.x-foot.x, far=smoothstep(8.,70.,abs(side)*(who<.5?1.:1.9)); p=mix(p,turn(p,foot,move.x*sign(side)*(who<.5?1.:.8)),far); p=mix(p,foot+(p-foot)*vec2(1.-.16*abs(move.x),1.),far);");
/** The rocks in front of it, which jump with the ground. */
const FRONT: typeof REST = [REST[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D W, M; uniform vec2 res, hops_; uniform vec3 cam; uniform float on;
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 q=p; q.y+=hops_.x*(.65+.35*sin(p.x*.017+1.)); vec2 u=(clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.); float left=smoothstep(30.,24.,hops_.y); o=texture(W,u); float a=texture(M,u).g; o.a=a*on; }`];
const PIECES = piecesOf(256, 4, [1024, 1280]);

/** The birds: they circle, fly up when it stamps, and come back when all is over. */
const FLOCK = [[600.8, 89.8, 31.6, 0], [518.8, 257.7, 30.8, 1], [539.8, 338.4, 26.5, 2], [670, 263.8, 34.8, 3], [155.9, 431.9, 20, 4], [96.7, 477.8, 23.3, 5]];
const flight = (i: number, x: number, y: number) => path([[ONE + .12 + .05 * i, x, y], [ONE + .9 + .06 * i, x + (x < 300 ? -70 : 90), y - 120], [ONE + 2.1 + .05 * i, x + (x < 300 ? -330 : 330), y - 260], [7.1 + .12 * i, x + (x < 300 ? -300 : 280), y - 190], [8.5 + .1 * i, x + (x < 300 ? -40 : 46), y - 40], [STILL, x, y]]);
const WAYS = [...FLOCK, [573, 195, 0, 6], [104, 373, 0, 7]].map(([x, y, , i]) => flight(i, x, y));

const STONES = Array.from({ length: 46 }, (_, i) => ({ x: 40 + 650 * rnd(i + 3), y: 770 + 90 * rnd(i + 5), s: (i % 4 === 0 ? 20 + 20 * rnd(i) : 5 + 10 * rnd(i + 8)), kind: i % 4 === 0 ? 10 + (i % 3) : 6 + (i % 3), up: 190 + 470 * rnd(i + 9), side: rnd(i + 10) - .5 }));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole;
  const jump = hop(t), low = sunk(t), shiver = 2.2 * Math.sin(t * 61) * (bump(t, TWO + .05, TWO + .2, TWO + 1, TWO + 1.25) + bump(t, NEEDLE - .2, NEEDLE - .1, NEEDLE + .25, NEEDLE + .4)), open = blown(t), ring = 60 + 1150 * slow(Math.max(0, t - ROAR), 1.15), light = bump(t, ROAR, ROAR + .12, ROAR + .3, ROAR + 1.3);
  gl.disable(gl.BLEND); k.quad(programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, now_: [open, ring, light, low], peaks_: PEAKS.map(([, , , at], i) => risen(t, at, i)), hops_: [jump, shiver] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const ready = () => { gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3); k.bits(programs.bits); k.clear(); usual(); };
  k.clear();
  /* Birds */
  const calm = (i: number) => [9 * env * Math.sin(t * .9 + i * 1.7), 5 * env * Math.sin(t * 1.3 + i)];
  const fled = (i: number) => bump(t, ONE + .1 + .05 * i, ONE + .3 + .05 * i, 8.5, STILL);
  FLOCK.forEach(([, , s, kind], i) => { const [x, y] = WAYS[i](t), [a, b] = calm(i), f = fled(i); piece(k, x + a, y + b, s, .14 * env * Math.sin(t * 1.1 + i) - .2 * f, .62 * (.35 * env + .65 * f) * (1 + Math.sin(t * (7 + 6 * f) + i * 2)), kind, gone); });
  ready();
  BIRDS.forEach((b, i) => { const [x, y] = WAYS[6 + i](t), [a, c] = calm(6 + i), f = fled(6 + i), beat = env * (.12 * Math.sin(t * 2.2 + i) + (.42 * f) * Math.sin(t * 13 + i)); k.net(programs.bird, { H: 5, M: 1, ink: 0, res, cam, T: t, who: i, ...b, pose: [x - b.foot[0] + a, y - b.foot[1] + c, 1, .1 * env * Math.sin(t + i) - .22 * f], stretch: [1, 1], move: [beat, 0, 0, 0], shine: [1, 1, 1, 0], live: env, alpha: gone, open: 0 }); });

  /* The dust and the stones of the ground, behind it first and then in front of it */
  const dust = (at: number, x: number, y: number, wide: number, n: number, how: number, seed: number, front: boolean) => { const age = t - at; if (age < 0 || age > 3) return; for (let i = front ? 1 : 0; i < n; i += 2) { const life = 1.3 + 1.5 * rnd(i + seed), side = rnd(i + seed + 1) * 2 - 1; if (age > life) continue; const d = slow(age, 2.4); piece(k, x + side * wide * .5 + side * how * 1.5 * d, y - how * (.25 + .8 * rnd(i + seed + 2)) * d + 12 * age, (46 + 70 * rnd(i + seed + 3)) * (.45 + .75 * ease(age, 0, .8)), i + side * age * .5, 0, 14 + (i % 4), .85 * ease(age, 0, .1) * (1 - ease(age, life * .35, life)) * gone); } };
  const stones = (front: boolean) => STONES.forEach((o, i) => {
    if ((i % 4 !== 0 && i % 2 === 1) !== front) return; let x = o.x, y = o.y, on = 0, turn = i;
    // Thrown up by each stamp, and down again.
    for (const [at, how] of [[ONE, .62], [TWO, 1]] as const) { const s = t - at - .03 * rnd(i); if (s > 0 && s < 1.15 && t < DOWN + .45) { const v = o.up * how * 2.3, h = v * s - 1150 * s * s; if (h > -40) { y = o.y - h; x = o.x + o.side * 260 * how * s; turn = i + s * 6 * o.side; on = ease(s, 0, .04); } } }
    // Then all of them rise together and wait, until the roar throws them out and they fall.
    const from = DOWN + .35 + .5 * rnd(i + 20); if (t > from && t < 9.2) { const lift = ease(t, from, ROAR), age = t - ROAR - .02, wait = 5 * Math.sin(t * 2.6 + i) * lift; x = o.x + 14 * o.side * lift; y = o.y - o.up * .95 * lift + wait; on = ease(t, from, from + .2); turn = i + (t - from) * 1.1 * o.side; if (age > 0) { const dx = x - 222, dy = y - 200, d = Math.hypot(dx, dy) + 1, s = slow(age, 1.8); x += (dx / d) * 560 * s; y += (dy / d) * 260 * s - 170 * s + 620 * age * age; turn += age * 9 * o.side; } }
    if (on > 0 && y < 900) piece(k, x, y, o.s, turn, 0, o.kind, on * gone);
  });
  dust(ONE, 300, 770, 420, 34, 190, 300, false); dust(TWO, 300, 770, 520, 52, 280, 400, false); dust(TWO + .15, 105, 765, 150, 30, 130, 500, false); dust(NEEDLE - .1, 100, 760, 130, 44, 300, 600, false); PEAKS.forEach(([x, , , at], i) => dust(at, x, 765, 170, 30, 260, 700 + 90 * i, false)); stones(false); ready();

  /* Tyranitar: it lifts its foot and stamps; it bends and breathes in; and it roars */
  const lift = (at: number, how: number) => how * bump(t, at - .72, at - .2, at - .13, at + .02), a = lift(ONE, .8) + lift(TWO, 1.15), hit = (at: number, how: number) => { const s = t - at; return s < 0 || s > 1.3 ? 0 : how * Math.exp(-s * 4.2) * Math.cos(s * 9); }, b = hit(ONE, .8) + hit(TWO, 1.3);
  const bent = bump(t, DOWN - .1, ROAR - .35, ROAR - .12, ROAR + .16), roar = bump(t, ROAR - .05, ROAR + .2, ROAR + 1.35, ROAR + 2.4), shake = roar * Math.sin(t * 34) * .010, air = env * Math.sin(t * 1.5);
  const how: Sway = (l, j) => [
    j === 1 ? .03 * a - .035 * bent + .012 * air : .025 * a - .06 * bent + .04 * roar + .01 * air,
    -.05 * a + .05 * b - .34 * bent * (j > 1 ? .9 : .7) + .10 * roar + .018 * air + shake,
    (-.16 * a + .20 * b + .24 * bent - .20 * roar) * (j > 1 ? 1 : .8) + .03 * Math.sin(t * 1.5 - .6) * env,
    (.20 * a - .22 * b - .22 * bent + .30 * roar) * (j > 1 ? 1 : .8) - .03 * Math.sin(t * 1.5 - .9) * env,
    -.15 * a, .22 * a - .10 * b + .09 * roar + .035 * env * Math.sin(t * 1.2 - j), .24 * a][l];
  TYR.draw(k, programs.tyr, 0, 0, 0, { pose: [325 - 24 * a + 8 * b - 10 * bent, 540 - 62 * a + 24 * Math.max(0, b) + 26 * bent - 8 * roar - .4 * jump, (1 + .012 * air + .018 * bent) / C.s, -.052 * a + .020 * b], face: 1, alpha: gone, T: t, mood: [light, 0, 0, 0] }, how);
  usual(); k.quad(programs.front, { W: 9, M: 1, res, cam, hops_: [jump, low], on: gone });
  dust(ONE + .02, 300, 800, 480, 30, 150, 350, true); dust(TWO + .02, 300, 800, 560, 46, 210, 450, true); dust(NEEDLE, 100, 780, 150, 26, 180, 650, true); PEAKS.forEach(([x, , , at], i) => dust(at, x, 790, 200, 20, 170, 1100 + 90 * i, true)); stones(true);
  ready(); dusk(k, night(t) * gone, [.40, .30, .56], [222, 200, 150 * ease(t, ROAR - 1, ROAR - .1)]);
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when: the ground, the stones, and it. */
function score({ wind, thud, say }: Sounds) {
  const stamp = (at: number, how: number) => { thud(at, 62, 30, .7, .75 * how); thud(at + .02, 110, 48, .3, .4 * how); wind(at, 1.1, { deep: true, tone: [[0, 260], [.4, 130], [1, 80]], loud: [[.05, .5 * how], [.5, .2 * how]] }); for (let i = 0; i < 9; i++) thud(at + .45 + .09 * i + .05 * rnd(i), 190 + 140 * rnd(i + 2), 110, .05, .09 * how * (1 - i / 12)); };
  const rumble = (at: number, long: number, how: number, pan = 0) => wind(at, long, { deep: true, tone: [[0, 90], [.5, 150], [1, 80]], loud: [[.3, .5 * how], [.75, .35 * how]], pan: [pan, pan] });
  wind(.9, 2.2, { kind: "lowpass", tone: [[0, 380], [.5, 620], [1, 400]], loud: [[.4, .08], [.7, .06]], pan: [-.3, .3] });
  stamp(ONE, .75); stamp(TWO, 1.1); rumble(TWO + .1, 1.4, .9, -.4);
  wind(DOWN + .1, 1.55, { kind: "bandpass", tone: [[0, 240], [.8, 620], [1, 520]], loud: [[.5, .16], [.9, .3]], q: .7 }); rumble(DOWN + .5, 1.3, .6);
  say(248, ROAR - .02, 1, .8); wind(ROAR, 2.2, { kind: "lowpass", tone: [[0, 700], [.15, 2100], [1, 420]], loud: [[.06, .55], [.35, .3], [.7, .12]], pan: [-.3, .3] }); thud(ROAR, 80, 36, .8, .6);
  for (const [x, , , at] of PEAKS) { rumble(at - .05, 1, .8, (x - 367) / 700); thud(at, 82, 36, .5, .42); }
  rumble(NEEDLE - .2, .9, 1.1, -.4); thud(NEEDLE + .3, 74, 40, .45, .5); for (let i = 0; i < 14; i++) thud(ROAR + 1.2 + .1 * i + .06 * rnd(i), 170 + 160 * rnd(i + 4), 100, .06, .1 * (1 - i / 18), );
}

export const tyranitar: Movie = spread({ end: END, card: CARD, art: ART, top: 30, shots, quake: (t) => .55 * bump(t, ONE, ONE + .03, ONE + .08, ONE + .5) + .95 * bump(t, TWO, TWO + .03, TWO + .12, TWO + .8) + .45 * bump(t, ROAR, ROAR + .08, ROAR + .5, ROAR + 1.1) + .6 * bump(t, NEEDLE - .1, NEEDLE + .1, NEEDLE + .3, NEEDLE + .8), files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, home: 9 }, voices: [248], net: [44, 50], programs: { home: REST, land: LANDS, tyr: TYR.shader, bird: BIRD, front: FRONT, bits: PIECES, dusk: DUSK }, paint, score }, 1.6);
