// Mega Greninja ex, Chaos Rising 116. Froakie (88), Frogadier (89) and this card are one long painting by the same artist: a pond, the wall of its water, a lake at sunset and a whirl in the sky. Mega Greninja spins back into the painted whirl, and the camera dives back along the painting to Froakie; it kicks off, swims up to the wall and goes through it, and on the other side it is Frogadier, who comes down on the lake and leaps into the whirl. The golden Greninja painted in the water shines, and Mega Greninja comes spinning out.
// The places, the three of them, their splash, drops and bubbles are cut out of the three cards. Froakie is only ever seen on this side of the wall of water, Frogadier only on the other, and nobody is swapped in the open.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, HOME as REST, layHome, soften, spread, quicker } from "./hand";
import { posesOf, type Sway } from "./poses";
import { FAR, rigOf, rowLand, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.7;
/* ---------- When ---------- */
const GO = 1.05, GONE = 1.85, BACK = 1.5, THERE = 2.55, KICK = 2.72, WALL = 3.55, LAND = 4.5, LEAP = 4.74, INTO = 5.62, OUT = 5.85, HERE = 7.15, REST_AT = 8.8, VANISH = 8.15, OFF = 8.95, FAR_BY = 9.1, NEAR_BY = 9.52, FALLS = 9.98, STANDS = 10.5, STILL = END - 1.9, EYE = [205, 158];

/* ---------- The camera: as if it stayed on this card; `along` is how far the row is pushed ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 380, 451, 376], [GONE - .2, 330, 446, 384], [KICK, 367, 451, 386], [LAND, 367, 451, 386], [INTO, 316, 420, 372], [HERE, 380, 451, 384], [VANISH, 372, 451, 384], [OFF, 300, 430, 378], [NEAR_BY, 367, 440, 384], [STANDS, 380, 446, 380], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 390, 300, 640], [GONE - .2, 367, 300, 658], [KICK, 367, 398, 658], [WALL, 367, 362, 658], [LAND, 367, 344, 660], [5.1, 367, 290, 654], [INTO - .05, 352, 225, 632], [OUT + .1, 350, 218, 626], [HERE, 385, 322, 652], [HERE + .7, 380, 340, 660], [VANISH, 378, 330, 655], [OFF, 352, 282, 636], [NEAR_BY, 367, 330, 656], [STANDS, 378, 330, 640], [STILL, 367, 345, 658]], .4));
const pushed = path(soften([[.8, 0], [BACK, 0], [THERE, -2 * FAR], [KICK, -2 * FAR], [3.12, -1330], [WALL, -1070], [4.02, -880], [LAND, -770], [LEAP, -735], [5.2, -430], [INTO, -75], [OUT + .3, -10], [OUT + .7, 0], [END, 0]], .34)), along = (t: number) => pushed(t)[0];

/* ---------- Who, in places of their own cards ---------- */
const M: Cell = { part: [0, 0, 1393, 1565], at: [92.7, 23.8], s: 2 }, G: Cell = { part: [1400, 0, 919, 963], at: [72.7, 175.8], s: 1.9 }, F: Cell = { part: [1400, 980, 747, 713], at: [214.6, 223.8], s: 2.3 }, DARK: Cell = { part: [2160, 980, 240, 230], at: [150, 453.1], s: 1.2 }, SPLASH: Cell = { part: [2160, 1300, 390, 400], at: [0, 0], s: 1 }, SHEET: [number, number] = [2560, 1710];
/** The wall of water, the way it is painted: x for every y, counted from the first of the three cards. */
const WALL_AT = `uniform float scroll, side; float wall(float y){ float x=mix(578.,649.,clamp((y-30.)/102.,0.,1.)); x+=63.*clamp((y-132.)/86.,0.,1.)+15.*clamp((y-218.)/157.,0.,1.)+18.*clamp((y-420.)/80.,0.,1.)+32.*clamp((y-500.)/80.,0.,1.)+40.*clamp((y-580.)/120.,0.,1.)+70.*clamp((y-700.)/160.,0.,1.); return x; }`;
const LOOK = `if(side!=0.){ float d=(w.x+scroll+${(2 * FAR).toFixed(1)}-wall(w.y))*side; c.a*=smoothstep(-2.,2.,d); c.rgb=mix(c.rgb,vec3(.86,.97,1.),.55*smoothstep(26.,0.,d)); } c.rgb+=(c.rgb*.5+.06)*mood.x;`;
const MEGA = posesOf([rigOf(M, [
  [[330, 420, 100], [390, 440, 130], [450, 450, 110]], // body, scarf and face
  [[420, 500, 70], [410, 600, 50], [398, 740, 30]], // the long spike
  [[540, 420, 60], [610, 520, 40], [690, 630, 26]], // the spikes at the right
  [[470, 665, 24], [560, 640, 26], [640, 540, 34], [710, 380, 40], [740, 200, 50], [680, 110, 90]], // tongue
  [[270, 440, 50], [205, 330, 44], [195, 180, 44], [135, 130, 44]], // the leg that reaches up
  [[300, 260, 60], [380, 200, 50], [480, 210, 44], [535, 285, 36]]])], [[1, 1], [2, 1.2], [2, 1.2], [1, 1.1], [0, 1.1], [0, 1]], SHEET, LOOK, WALL_AT);
const GADI = posesOf([rigOf(G, [
  [[345, 430, 50], [370, 370, 60], [400, 310, 60]], // body
  [[410, 290, 60], [440, 245, 80], [505, 230, 70]], // head
  [[380, 300, 50], [320, 275, 46], [278, 295, 36]], // the scarf of foam behind
  [[345, 315, 20], [262, 338, 24], [222, 378, 46], [205, 412, 60]], // arm behind
  [[462, 360, 20], [500, 430, 20], [518, 500, 22], [530, 570, 34]], // arm in front
  [[330, 420, 36], [240, 455, 34], [190, 560, 26], [130, 640, 50]], // leg behind
  [[370, 435, 36], [470, 480, 30], [390, 540, 28], [380, 610, 44]]])], [[1, 1], [2, 1.2], [2, 1], [2, 1.9], [2, 1.5], [0, 1], [0, 1.1]], SHEET, LOOK, WALL_AT);
const KIE = posesOf([rigOf(F, [
  [[395, 440, 50], [390, 405, 60], [395, 360, 80]], // body
  [[395, 360, 90], [430, 325, 100], [470, 300, 80]], // head
  [[335, 340, 44], [300, 325, 40], [275, 315, 34]], // scarf
  [[345, 410, 22], [325, 455, 30], [325, 492, 64]], // hand
  [[445, 420, 22], [480, 460, 22], [510, 505, 36]], // hand in front
  [[330, 400, 26], [285, 380, 28], [235, 410, 32]], // leg behind
  [[395, 435, 28], [415, 455, 30], [410, 490, 32]]])], [[1, 1], [2, 1.3], [1, 1], [1, 2.4], [1, 1.6], [0, 1], [0, .9]], SHEET, LOOK, WALL_AT);
const SHADE = posesOf([rigOf(DARK, [[[170, 490, 40], [240, 540, 50], [320, 610, 40]]])], [[1, 1]], SHEET, "c.a*=.62;", WALL_AT), SPLASHES = posesOf([rigOf(SPLASH, [[[170, 390, 80], [170, 220, 90], [170, 40, 90]]])], [[1, 1]], SHEET, "", WALL_AT);

/* ---------- The way they go. Places in the row: this card's own from 30 on ---------- */
const X1 = -2 * FAR, X2 = -FAR;
const swim = path(soften([[0, 390 + X1, 405], [2.1, 386 + X1, 412], [KICK, 372 + X1, 424], [3.07, 500 + X1, 392], [WALL, 735 + X1, 352], [3.85, 850 + X1, 330]], .3)), kie = (t: number) => { const [x, y] = swim(t), idle = 1 - ease(t, KICK - .3, KICK); return [x, y + 7 * idle * Math.sin(t * 2.2)]; };
const air = path(soften([[3.25, 490 + X1, 440], [WALL, 612 + X1, 395], [3.8, 760 + X1, 348], [4.11, 925 + X1, 322], [LAND, 370 + X2, 385]], .3)), up = path([[0, 384 + X2, 397], [.3, 560 + X2, 300], [.6, 800 + X2, 170], [1, 205, 158]]);
const gadi = (t: number) => { if (t < LAND) return air(t); if (t < LEAP) { const p = ease(t, LAND, LEAP); return [mix(370, 384, p) + X2, 385 + 12 * p + 26 * bump(t, LAND, LAND + .13, LAND + .16, LEAP)]; } return up(clamp((t - LEAP) / (INTO - LEAP))); };

/** The last trick: back into the whirl, out of it far away, past us close by, and down from above into its pose. Where, how large, how far round; nothing while it is gone. */
const trick = (t: number): number[] | null => {
  if (t < OFF) { const p = clamp((t - VANISH - .16) / (OFF - VANISH - .16)), c = 1 - p ** 1.7; return [mix(EYE[0], 390, c), mix(EYE[1], 440, c), mix(.04, 1, c), 6 * p ** 2.4]; }
  if (t > FAR_BY && t < FAR_BY + .36) { const p = (t - FAR_BY) / .36; return [mix(EYE[0], 820, p), mix(EYE[1], 420, p) - 150 * p * (1 - p), mix(.06, .5, p), 1.1 + 5 * p]; }
  if (t > NEAR_BY && t < NEAR_BY + .36) { const p = (t - NEAR_BY) / .36; return [mix(1180, -480, p), mix(250, 560, p) - 90 * Math.sin(p * Math.PI), 1.12, -.5 - .9 * p]; }
  if (t > FALLS) { const p = clamp((t - FALLS) / (STANDS - FALLS)), q = 1 - (1 - p) ** 1.5; return [mix(560, 390, q), mix(-420, 440, q), 1, 6.2832 * (1 - q)]; }
  return null;
};
const RINGS = 4, LANDS = rowLand(CARD, `uniform vec4 glow_, ring[${RINGS}]; uniform vec3 spin_;
/* The painted whirl really turns: two pictures of it, each turned a little and faded into the other, so it never winds up. */
vec2 whirl(vec2 p, float by){ vec2 v=p+vec2(scroll,0.)-vec2(${EYE[0]}.,${EYE[1]}.); float a=by*spin_.x*exp(-dot(v,v)/38000.)*smoothstep(470.,360.,p.y); return p-v+vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a)); }`, `/* Light runs over the water; the painting itself only breathes with it. */
  float X=p.x+scroll, pond=smoothstep(20.,-60.,X+${(2 * FAR).toFixed(1)}-700.), lake=(1.-pond)*smoothstep(490.,560.,p.y); vec2 q=p+env*(pond*.7+lake)*(vec2(fb(vec2(X*.012,p.y*.03+T*.5)),fb(vec2(X*.012+7.,p.y*.03-T*.4)))-.5)*vec2(11.,6.); float crest=0.;
  /* Where the wall of water is broken through, it shakes. */
  vec2 h=vec2(X+${(2 * FAR).toFixed(1)}-720.,p.y-385.); q.x+=spin_.z*exp(-dot(h*vec2(1.,.55),h*vec2(1.,.55))/15000.)*sin(length(h)*.07-T*17.)*9.;
  for(int i=0;i<${RINGS};i++){ if(ring[i].z<=0.) continue; vec2 d=(p-ring[i].xy)*vec2(1.,2.6); float r=length(d), k=(r-ring[i].w)/30.; float w=(exp(-k*k)-.6*exp(-(k+1.5)*(k+1.5)))*ring[i].z*lake; crest+=w; q+=vec2(d.x/max(r,1.)*6.,8.)*w; }
  float f=fract(spin_.y), g=fract(spin_.y+.5); vec3 c=row(whirl(q,f-.5))*(1.-abs(2.*f-1.))+row(whirl(q,g-.5))*(1.-abs(2.*g-1.));
  float s=env*(pond*.5+lake)*smoothstep(.62,.86,fb(vec2(X*.02+T*.35,p.y*.055-T*.2))); c+=(c*.5+vec3(.03,.06,.05))*s*.5;
  /* The golden one in the water. */
  float gold=smoothstep(.04,.34,c.r-c.b)*lake*smoothstep(-40.,60.,X); c+=c*(1.-c*.6)*gold*glow_.x*vec3(1.05,.85,.35);
  c+=c*(1.-c)*max(crest,0.)*1.3; float d=length(p+vec2(scroll,0.)-vec2(${EYE[0]}.,${EYE[1]}.)); c+=(c*(1.-c)*1.6+vec3(.04,.07,.09))*glow_.z*exp(-d*d/(glow_.w*glow_.w)); return c;`, "vec3(.05,.22,.38)");
/** 60 is a glint with four long rays, like the ones that are painted there; 50 a round dot of light. */
const PIECES = piecesOf(150, 6, [900, 150], "if(k.x>55.){ vec2 s=abs(q); a=clamp(.055/(s.x*s.y*60.+.05)*smoothstep(1.,.1,max(s.x,s.y))-.06,0.,1.); } else a=smoothstep(1.,.3,r);");

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, scroll = along(t), rush = (along(t + .012) - along(t - .012)) * .5, first = t < THERE;
  const turning = bump(t, GO, GONE - .1, BACK + .7, BACK + 1) + bump(t, LEAP, INTO, HERE - .5, REST_AT - .5) + bump(t, VANISH, OFF - .1, FALLS, STANDS + .8), shine = bump(t, GONE - .35, GONE - .05, GONE, GONE + .5) * .55 + bump(t, INTO - .3, OUT, OUT + .3, HERE + .3) + .8 * bump(t, OFF - .35, OFF - .02, FAR_BY + .05, FAR_BY + .6), gold = (bump(t, INTO, OUT + .1, HERE, REST_AT) + bump(t, NEAR_BY, STANDS, STANDS + .5, STANDS + 1.5)) * (.85 + .15 * Math.sin(t * 5)), TIP = [398, 795];
  const rings: [number, number[], number][] = t > STANDS - .2 ? [[STANDS - .04, TIP, 1.6], [STANDS + .18, TIP, 1.2], [STANDS + .42, TIP, .8], [99, TIP, 0]] : [[LAND - .04, [370 + X2, 610], 1.2], [LEAP, [345 + X2, 612], .9], [HERE - .12, TIP, 1.3], [HERE + .2, TIP, .9]];
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, scroll, rush, each: FAR, spin_: [2.3 * turning, t * .85, bump(t, WALL - .3, WALL - .05, WALL + .2, WALL + 1)], glow_: [gold, 0, .8 * shine, 90 + 130 * ease(t, OUT - .2, HERE)], "ring[0]": rings.flatMap(([at, [x, y], how]) => { const age = t - at; return [x - scroll, y, age > 0 && age < 1.8 ? how * bump(age, 0, .1, .4, 1.7) : 0, 24 + 290 * age]; }) });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
  const base = { scroll, side: 0, T: t, alpha: gone, mood: [0, 0, 0, 0], face: 1 };

  /* Froakie, and its shadow on the bottom of the pond: the higher it swims, the farther off and fainter */
  if (t > BACK && t < 3.95) {
    const [x, y] = kie(t), go = ease(t, KICK, KICK + .25), gather = bump(t, KICK - .4, KICK - .05, KICK, KICK + .28), kick = go * Math.sin(clamp((t - KICK) / .95) * Math.PI * 2.0), [x0] = kie(BACK), far = x - x0;
    SHADE.draw(k, programs.shade, 0, 0, 0, { ...base, pose: [240 + X1 - scroll + far * 1.05, 540 + (y - 412) * .4 + Math.abs(far) * .02, (1 + .1 * go) / DARK.s, .02 * Math.sin(t * 2)], alpha: gone * (1 - ease(far, 90, 300)) });
    const idle = 1 - ease(t, KICK - .3, KICK), how: Sway = (l, j) => (j > 1 ? .8 : 1) * ([0, -.04 * go, -.12 * go, .45 * go, .45 * go, 0, 0][l] + gather * [0, .06, .05, -.3, .3, -.6, -.5][l] + kick * [0, 0, 0, .3, .2, .45, -.45][l] + idle * [0, .015, .05, .09, -.09, .1, -.07][l] * Math.sin(t * 2.2 - j * .7 + l));
    KIE.draw(k, programs.kie, 0, 0, 0, { ...base, side: -1, pose: [x - scroll, y, 1 / F.s, -.42 * go + .1 * gather] }, how);
  }
  /* Frogadier: through the wall, down on the water, and up into the whirl */
  if (t > 3.1 && t < INTO + .02) {
    const [x, y] = gadi(t), fly = 1 - ease(t, LAND - .32, LAND + .02), low = bump(t, LAND - .02, LAND + .14, LAND + .18, LEAP + .02), off = ease(t, LEAP, LEAP + .2), p = clamp((t - LEAP) / (INTO - LEAP)), small = mix(1, .05, ease(p, .12, 1) ** 1.15), spin = off * -.25 + 5.6 * p ** 2.4;
    const how: Sway = (l, j) => (j > 1 ? .8 : 1) * (fly * [0, -.1, -.22, .35, -.55, .42, .5][l] + low * [0, .1, .1, .12, .1, -.3, -.32][l] + off * (1 - p * .4) * [0, -.12, -.2, -.35, .3, .35, .55][l]);
    GADI.draw(k, programs.gadi, 0, 0, 0, { ...base, side: t < 4.4 ? 1 : 0, pose: [x - scroll, y, .8 * small / G.s, -.22 * fly * (t < 4 ? 1 : ease(t, LAND, 4)) + .06 * low + spin] }, how);
  }
  /* The splash: up out of the wall where it goes through, and at its feet where it comes down */
  const throwUp = (at: number, X: number, Y: number, size: number, turn: number, long: number) => { const a = (t - at) / long; if (a < 0 || a > 1) return; const grow = ease(a, 0, .3) * (1 + .15 * a), s = size * grow; SPLASHES.draw(k, programs.splash, 0, 0, 0, { ...base, pose: [X - scroll + Math.sin(turn) * 170 * s, Y - Math.cos(turn) * 170 * s + 120 * a * a, s, turn], alpha: gone * ease(a, 0, .08) * (1 - ease(a, .5, 1)) }); };
  throwUp(WALL - .26, 726 + X1, 500, 1.05, .42, 1); throwUp(WALL - .2, 716 + X1, 350, .95, 1.2, .95); throwUp(WALL - .12, 716 + X1, 380, .9, -.12, 1); throwUp(WALL - .04, 700 + X1, 260, .6, .8, .8);
  throwUp(LAND - .06, 300 + X2, 610, .5, -.42, .8); throwUp(LAND - .03, 440 + X2, 600, .44, .45, .75); throwUp(LEAP - .02, 330 + X2, 610, .6, .1, .8);

  /* Mega Greninja: there at the start; then out of the middle of the whirl, turning as it comes, and the long tongue swings out last */
  const at_ = t > VANISH ? trick(t) : null;
  if (t < GONE || (t > OUT && t <= VANISH) || at_) {
    const p = first ? clamp((t - GO - .2) / (GONE - GO - .2)) : clamp((t - OUT) / (HERE - OUT)), come = first ? 1 - p ** 1.7 : 1 - (1 - p) ** 2.7, late = first ? 1 - ease(p, 0, .6) : ease(t, OUT + .35, REST_AT), wind_ = first ? bump(t, GO, GO + .18, GO + .2, GO + .4) : 0, over = first ? 0 : bump(t, HERE - .4, HERE, HERE + .12, VANISH) + 1.25 * bump(t, STANDS - .1, STANDS + .08, STANDS + .16, STANDS + .95), quick = t > VANISH ? bump(t, VANISH + .1, OFF, STANDS - .14, STANDS + .3) : 0, wind2 = bump(t, VANISH, VANISH + .18, VANISH + .22, VANISH + .42);
    const how: Sway = (l, j) => (j > 1 ? .75 : 1) * ((1 - late + quick) * [0, -.05, -.09, -.12, .1, .08][l] + (wind_ + wind2) * [0, .06, .08, .1, -.12, -.1][l] + over * ([0, .04, .07, .1, -.11, -.09][l] + .03 * Math.sin((t - (t > STANDS - .1 ? STANDS : HERE)) * 7 - j * .9) * (l === 3 ? 2 : l === 2 ? 1 : 0)) + env * [0, .012, .022, .045, .035, .03][l] * Math.sin(t * 1.6 - j * .8 + l * 1.3));
    // What is too quick to see leaves itself behind for a moment.
    if (at_ && t > OFF && t < STANDS + .1) for (const n of [4, 3, 2, 1]) { const was = trick(t - .022 * n); if (was && (t < FALLS || t - .022 * n > FALLS) && Math.hypot(was[0] - at_[0], was[1] - at_[1]) > 6) MEGA.draw(k, programs.mega, 0, 0, 0, { ...base, alpha: gone * .3 * (1 - n / 5.5), pose: [was[0], was[1], was[2] / M.s, was[3]], mood: [.25, 0, 0, 0] }, how); }
    if (at_) MEGA.draw(k, programs.mega, 0, 0, 0, { ...base, pose: [at_[0], at_[1] + 8 * wind2 + 11 * over + 4 * env * Math.sin(t * 1.3), at_[2] * (1 + .045 * over + .03 * wind2) / M.s, at_[3] + .06 * wind2 + .03 * over], mood: [.22 * shine, 0, 0, 0] }, how);
    else MEGA.draw(k, programs.mega, 0, 0, 0, { ...base, pose: [mix(EYE[0], 390, come) - scroll, mix(EYE[1], 440, come) + 8 * wind_ + 9 * over + 4 * env * Math.sin(t * 1.3), mix(.04, 1, come) * (1 + .045 * over + .03 * wind_) / M.s, first ? .06 * wind_ + 6 * p ** 2.4 : -6.2832 * (1 - p) ** 2.9 + .03 * over], mood: [.22 * shine * (1 - ease(t, HERE - .3, HERE + .4)), 0, 0, 0] }, how);
  }

  /* Drops, bubbles, glints */
  k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // Bubbles rise in the pond.
  if (t > BACK - .2 && t < 4.2) for (let i = 0; i < 22; i++) { const life = 2.4 + 2 * rnd(i + 1), p = ((t + 9 * rnd(i + 2)) % life) / life, x = X1 + 60 + 500 * rnd(i + 3) + 12 * Math.sin(t * 2 + i), y = 800 - 620 * p; piece(k, x - scroll, y, 4 + 8 * rnd(i + 4) ** 2, 0, 0, 5, .8 * env * bump(p, 0, .1, .85, 1)); }
  if (t > KICK && t < 4) for (let i = 0; i < 26; i++) { const born = KICK + .03 * i, age = t - born, life = .6 + .5 * rnd(i + 8); if (age < 0 || age > life || born > WALL) continue; const [x, y] = kie(born); piece(k, x - scroll - 90 - 60 * age * rnd(i) + (rnd(i + 5) - .5) * 60, y + 60 + (rnd(i + 6) - .5) * 80 - 90 * age, 3 + 8 * rnd(i + 7), 0, 0, 5, .9 * bump(age, 0, .08, life * .6, life)); }
  const burst = (at: number, X: number, Y: number, n: number, seed: number, much: number, aim: number, open: number) => { const age = t - at; if (age < 0 || age > 2) return; for (let i = 0; i < n; i++) { const life = .7 + .9 * rnd(i + seed), a = aim + (rnd(i + seed + 1) - .5) * open, v = (180 + 520 * rnd(i + seed + 2)) * much, d = (1 - Math.exp(-age * 1.9)) / 1.9; if (age > life) continue; piece(k, X - scroll + Math.cos(a) * v * d + (rnd(i + seed + 3) - .5) * 40, Y + Math.sin(a) * v * d + 330 * age * age + (rnd(i + seed + 4) - .5) * 90, (5 + 15 * rnd(i + seed + 5) ** 2) * ease(age, 0, .06), i + age * 2 * (rnd(i) - .5), 0, i % 4, (1 - ease(age, life * .6, life)) * gone); } };
  burst(WALL - .2, 722 + X1, 360, 90, 11, 1, -.55, 2.1); burst(LAND - .04, 370 + X2, 600, 34, 31, .7, -1.57, 2.6); burst(LEAP, 340 + X2, 600, 30, 47, .85, -1.4, 1.8);
  // Its drops go round in the whirl and fly out with it, all the same way it turns.
  if (t > INTO - .5 && t < HERE + 1.2) for (let i = 0; i < 90; i++) { const born = INTO - .35 + 1.0 * rnd(i + 200), age = t - born, life = .9 + .6 * rnd(i + 201); if (age < 0 || age > life) continue; const p = age / life, r = (14 + 380 * p ** .8 * (.35 + .65 * rnd(i + 202))), a = 6.28 * rnd(i + 203) + 3.4 * p ** .7, lit = i % 3 === 0; piece(k, 205 - scroll + 120 * p + Math.cos(a) * r, 158 + 170 * p + Math.sin(a) * r * .8, lit ? 5 + 5 * rnd(i) : (5 + 13 * rnd(i + 204) ** 2) * (.5 + p), a, 0, lit ? 50 : i % 11 === 1 ? 5 : i % 4, (lit ? .8 : 1) * bump(p, 0, .1, .7, 1) * gone); }
  burst(STANDS - .05, TIP[0] - 110, TIP[1] - 8, 65, 1071, 1.45, -2.5, .9); burst(STANDS - .05, TIP[0] + 130, TIP[1] - 8, 65, 1271, 1.45, -.64, .9);
  // Drops in its track.
  if (t > FAR_BY && t < STANDS + 1.1) for (let i = 0; i < 150; i++) { const born = FAR_BY + (STANDS - FAR_BY) * (i / 150), age = t - born, life = .5 + .5 * rnd(i + 800), from = trick(born); if (!from || age < 0 || age > life) continue; const x = from[0] + (rnd(i + 801) - .5) * 260 * from[2], y = from[1] + (rnd(i + 802) - .5) * 260 * from[2] + 300 * age * age; piece(k, x, y, (4 + 13 * rnd(i + 803) ** 2) * (.4 + .6 * from[2]), i, 0, i % 7 === 1 ? 5 : i % 4, bump(age, 0, .04, life * .5, life) * (born > FALLS ? ease(Math.hypot(x - 390, y - 395), 70, 110) : 1) * gone); }
  burst(HERE - .14, TIP[0], TIP[1] - 8, 70, 71, 1.05, -1.57, 2.6);
  for (const go of [GO, VANISH]) if (t > go + .1 && t < go + 1.7) for (let i = 0; i < 46; i++) { const born = go + .2 + .7 * rnd(i + 600), age = t - born, life = .8 + .5 * rnd(i + 601); if (age < 0 || age > life) continue; const p = age / life, r = (1 - p) ** 1.2 * (90 + 320 * rnd(i + 602)) + 8, a = 6.28 * rnd(i + 603) + 3.6 * p ** 1.6; piece(k, EYE[0] - scroll + Math.cos(a) * r, EYE[1] + Math.sin(a) * r * .8, (6 + 13 * rnd(i + 604) ** 2) * (1.3 - .7 * p), a, 0, i % 5 === 1 ? 5 : i % 4, bump(p, 0, .12, .75, 1) * gone); }
  // The glints that are painted there, and a few more when it has come.
  [[67, 127, 26], [140, 330, 24], [215, 478, 40], [90, 568, 26], [540, 700, 40], [600, 805, 34]].forEach(([x, y, s], i) => { const on = env * Math.max(0, Math.sin(t * 1.9 + i * 1.7)) ** 6; if (on > .03) piece(k, x - scroll, y, s * (.8 + .7 * on), 0, 0, 60, .75 * on); });
  for (const here of [HERE, STANDS]) if (t > here - .3) for (let i = 0; i < 9; i++) { const age = t - (here - .25 + .09 * i); if (age < 0 || age > 1.1) continue; piece(k, 90 + 580 * rnd(i + 300), 90 + 480 * rnd(i + 301), 26 + 26 * rnd(i + 302), 0, 0, 60, bump(age, 0, .25, .5, 1.1) * gone); }
  k.bits(programs.bits); k.clear(); usual();
  layHome(k, t, END, ink, CARD.w);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const water = (at: number, long: number, how: number, side: number) => { wind(at, long, { kind: "bandpass", tone: [[0, 700], [.15, 1900], [1, 520]], loud: [[.06, .5 * how], [.35, .22 * how]], q: .5, pan: [side, side * .3] }); wind(at + .03, long * .7, { kind: "highpass", tone: [[0, 2600], [1, 3800]], loud: [[.08, .2 * how], [.4, .08 * how]] }); };
  wind(GO + .1, 1, { kind: "bandpass", tone: [[0, 420], [.5, 1050], [1, 560]], loud: [[.45, .34], [.8, .16]], q: .8, pan: [.3, -.5] }); water(BACK + .3, 1.1, .55, -.2); wind(BACK + .3, 2.4, { deep: true, kind: "lowpass", tone: [[0, 380], [1, 300]], loud: [[.2, .5], [.8, .4]] });
  water(KICK, .8, .45, -.2); say(656, KICK + .05, .6, 1.05); water(WALL - .22, 1.1, 1.2, 0); say(657, WALL + .25, .7, 1); water(LAND - .05, .8, .9, .1); thud(LAND, 120, 62, .22, .2);
  water(LEAP, .7, .8, .1); wind(LEAP + .1, 2.1, { kind: "bandpass", tone: [[0, 420], [.45, 1300], [1, 500]], loud: [[.4, .42], [.7, .22]], q: .8, pan: [-.4, .3] });
  thud(HERE - .15, 88, 36, .5, .5); water(HERE - .16, 1.4, 1, 0); say(658, HERE - .35, .85, .9);
  const past = (at: number, how: number, from: number, to: number) => wind(at - .06, .5, { kind: "bandpass", tone: [[0, 500], [.45, 1900], [1, 420]], loud: [[.45, how], [.8, how * .25]], q: .8, pan: [from, to] });
  past(VANISH + .3, .3, .2, -.5); water(OFF - .1, .5, .5, -.4); past(FAR_BY, .2, -.5, .7); past(NEAR_BY, .6, .9, -.9); past(FALLS + .1, .4, .3, 0); thud(STANDS - .03, 80, 32, .7, .7); water(STANDS - .04, 1.7, 1.4, 0); say(658, STANDS + .05, 1, .8);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const megaGreninja: Movie = quicker(spread({ end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, years: 6, home: 9 }, voices: [656, 657, 658], net: [56, 64], programs: { home: REST, land: LANDS, mega: MEGA.shader, gadi: GADI.shader, kie: KIE.shader, shade: SHADE.shader, splash: SPLASHES.shader, bits: PIECES }, paint, score }, 1.5, OUT + .72), 2.55, 6.55, 1.15);
