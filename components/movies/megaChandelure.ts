// Mega Chandelure ex, Pitch Black 115. A chandelier in a hall that is really pitch black. One candle after the other goes out, then its own fire, until there is nothing but its eye, gliding through the dark. Then it begins to glow from inside, a little more with every breath, and what comes near it comes out of the dark; candle after candle catches fire again, and at last its crown blazes up and the whole hall is alight.
// The hall, its fire and Chandelure are the card's own paint. All the light there is comes from them: the painting is only seen as far as something shines on it.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, HOME as REST, landOf, layHome, soften } from "./hand";
import { posesOf, type Sway } from "./poses";
import { rigOf, type Cell } from "./strip";
import { piece, piecesOf } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 11.2, OUT = 1.1, BLACK = 2.5, GLOW = 3.2, CATCH = 4.5, BLAZE = 6.35, STILL = END - 1.9;
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 372, 451, 378], [BLACK, 340, 460, 372], [GLOW + .5, 312, 452, 356], [CATCH + .7, 340, 452, 380], [BLAZE, 326, 446, 374], [BLAZE + .6, 340, 446, 389], [STILL, 367, 451, 386]], .4)
  : soften([[.95, 367, 330, 640], [BLACK - .2, 350, 412, 620], [GLOW + .3, 312, 440, 560], [CATCH + .2, 360, 400, 646], [BLAZE - .1, 344, 334, 640], [BLAZE + .5, 367, 262, 668], [BLAZE + 1.5, 367, 285, 668], [STILL, 367, 345, 658]], .4));

/* ---------- The candles: foot and tip of each flame, how wide it is, and when it is lit ---------- */
const FLAMES = [[402, 252, 238, 14, 80], [548, 398, 466, 280, 46], [700, 408, 480, 132, 100], [276, 780, 14, 424, 105], [52, 780, 6, 680, 46], [226, 908, 106, 790, 62], [610, 892, 474, 786, 62], [742, 600, 400, 900, 190]];
const C: Cell = { part: [0, 0, 1534, 1973], at: [-28.8, -72.3], s: 2 };
const LAMP = posesOf([rigOf(C, [
  [[400, 580, 60], [320, 430, 130], [270, 340, 90]], // stem and globe
  [[215, 260, 80], [170, 160, 70], [80, 110, 70], [70, -30, 60]], // crown and flame
  [[380, 560, 30], [290, 590, 40], [170, 660, 50], [40, 540, 50]], // the arms at the left
  [[390, 600, 40], [300, 700, 60], [280, 780, 60], [80, 790, 60]],
  [[400, 610, 30], [420, 720, 50], [370, 830, 60], [340, 740, 50]], // the coil below
  [[430, 610, 30], [500, 740, 40], [570, 890, 40]], // its stem down to the right
  [[430, 560, 30], [540, 600, 40], [720, 700, 40]], // the arms at the right
  [[420, 480, 30], [560, 560, 60], [660, 540, 60], [670, 410, 50]]])], [[1, 1], [2, 1.1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1]], [1538, 1977], "vec3 was_=c.rgb; float up=smoothstep(330.,150.,b_.y)*smoothstep(268.,238.,b_.x), far_=length(b_-vec2(297.,412.)), in_=smoothstep(152.,126.,far_)*step(268.,b_.y); c.rgb*=mix(1.,mix(glow_.x*exp(-far_*far_/62000.)*1.15+glow_.y,glow_.x*(.62+.5*exp(-far_*far_/9000.)),in_),(1.-glow_.z)*(1.-up*mood.w))*mix(vec3(.9,.78,1.25),vec3(1.),glow_.z); c.rgb+=c.rgb*max(1.-c.rgb,0.)*in_*glow_.w*vec3(1.1,.85,1.5); c.rgb+=c.rgb*mood.x*(.25+up); float er_=length(b_-vec2(293.,495.)); c.rgb=mix(c.rgb,was_*1.18,smoothstep(29.,25.,er_)*mood.z); c.rgb+=vec3(.95,.62,.14)*exp(-er_*er_/900.)*mood.z*.32; float crown_=1.-smoothstep(318.,350.,b_.y), metal_=(1.-smoothstep(.3,.55,was_.b))*max(smoothstep(198.,208.,b_.x),smoothstep(166.,176.,b_.y)); c.a*=mix(max(smoothstep(285.,185.,far_),crown_),1.,clamp(seat-1.,0.,1.)); c.a*=mix(1.,smoothstep(0.,.5,mood.w*1.5-(330.-b_.y)/420.),up*(1.-metal_)); c.a*=1.-min(seat,1.)*smoothstep(158.,166.,length(b_-vec2(297.,412.)))*max(step(500.,b_.x),step(330.,b_.y))*max(texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).g,texture(M,(clamp(b_,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).g);", "uniform sampler2D M; uniform float seat; uniform vec4 glow_;\n#define b_ (u*vec2(1538.,1977.)/2.+vec2(-28.8,-72.3))");

const LANDS = landOf(CARD, 30, `uniform sampler2D O; uniform vec4 A[8], B[8]; uniform vec4 near_, wave; uniform vec2 black_;
float reg(vec2 q, vec4 a, vec4 b, out float f){ vec2 d=a.zw-a.xy; f=dot(q-a.xy,d)/dot(d,d); return smoothstep(b.x*1.35,b.x*.95,length(q-a.xy-d*clamp(f,0.,1.))); }`, `
  vec3 dark=texture(O,inLand(p)).rgb; vec3 c=dark; float all=0., f; vec2 go=vec2(0.);
  for(int i=0;i<8;i++){ float m=reg(p,A[i],B[i],f); float k=B[i].y; if(m<=0.) continue; float tip=smoothstep(.05,.75,f); vec2 d=normalize(A[i].zw-A[i].xy), n=vec2(-d.y,d.x); go+=m*env*n*tip*(i<7?9.:5.)*(fb(vec2(f*3.2-T*1.5,float(i)*3.+1.))-.5)*2.;
    float front=k*1.5-.25+.2*(ns(vec2(dot(p,n)*.03,T*3.+float(i)*7.))-.5); all=max(all,i<4?m*k:m*smoothstep(front+.12,front-.12,f)*step(.002,k)); if(k>.998) all=max(all,m); }
  /* What can be seen: near Chandelure, and near every candle that burns. */
  float rest=B[7].w; vec3 day=land(p+go); float d0=length(p-near_.xy), seen=black_.y+near_.z*1.25*exp(-d0*d0/(near_.w*near_.w)); for(int i=0;i<8;i++){ vec2 m=p-mix(A[i].xy,A[i].zw,.35); float w=i==7?210.:60.+B[i].x*.9; seen+=B[i].y*.75*exp(-dot(m,m)/(w*w)); }
  c=mix(dark*mix(1.,min(seen,1.15),black_.x),day,max(all,rest)); float glow=near_.z*exp(-dot(p-near_.xy,p-near_.xy)/(near_.w*near_.w)); c+=(dark*(1.-dark)*1.1+vec3(.04,.025,.09))*glow; float rim=(length(p-near_.xy)-wave.x*(1.+.16*(ns(p*.018)-.5)))/60., push=exp(-rim*rim)*wave.y; c+=c*(1.-c)*push*1.3*vec3(.75,.68,1.)+dark*push*vec3(.9,.7,1.7); return c;`, "vec3(.09,.05,.16)");
const PIECES = piecesOf(150, 2, [300, 150], "if(k.x>55.){ vec2 s=abs(q); a=clamp(.05/(s.x*s.y*60.+.05)*smoothstep(1.,.1,max(s.x,s.y))-.06,0.,1.); } else { a=smoothstep(1.,0.,r); a*=a; }");

/* ---------- Fire: the painted flames. In each cell one lies with its tip where POINTS looks. They lick, the more the nearer to the tip, and the foot is soft. ---------- */
const POINTS = -2.2, FIRE0 = piecesOf(512, 4, [2048, 512], "", false, "uniform float T;"), FIRE: Shader = [FIRE0[0], FIRE0[1].replace("if(abs(z.x)>1.) discard;", `vec2 ax=vec2(${Math.cos(POINTS).toFixed(4)},${Math.sin(POINTS).toFixed(4)}); float f_=dot(z,ax), up_=smoothstep(-.7,.9,f_); z+=vec2(-ax.y,ax.x)*up_*(.17*sin(f_*4.2-T*5.+c.b*40.)+.06*sin(f_*9.-T*8.+c.b*90.)); if(max(abs(z.x),abs(z.y))>1.) discard;`).replace("o=vec4(t.rgb*c.rgb*(k.y<0.?.88:1.),1.)*t.a*c.a*hid;", "o=vec4(t.rgb*c.r,1.)*t.a*c.a*smoothstep(-.78,-.3,f_);")];
const LEAN = [Math.cos(POINTS), Math.sin(POINTS)], CORNER = [760, 960];
/** When each candle goes out, and when it catches fire again: always the next one round Chandelure. */
const OFF = [.55, .18, 0, .72, .85, .95, 1.0, .3], ON = [.5, .8, 1.05, 0, .16, .3, 1.45, 1.3];
const burning = (t: number, i: number) => 1 - ease(t, OUT + OFF[i], OUT + OFF[i] + .55) + ease(t, CATCH + ON[i], CATCH + ON[i] + (i === 7 ? 1 : .7));
/** Where Chandelure is: right, down, size, turn. In the dark it glides down through the hall in one long bow and up again. */
const body = path(soften([[0, 0, 0, 1, 0], [1.35, 0, 0, 1, 0], [BLACK - .1, 44, 62, .93, .09], [GLOW, 6, 84, .95, .02], [CATCH, -10, 34, .98, -.05], [BLAZE - .15, 4, 30, .95, -.02], [BLAZE + .4, -4, -24, 1.1, .02], [BLAZE + 2, 0, 0, 1, 0], [END, 0, 0, 1, 0]], .34));

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot, true), gone = 1 - whole, age = t - BLAZE, blaze = bump(t, BLAZE - .03, BLAZE + .3, BLAZE + .9, BLAZE + 2.8);
  const [bx, by, bs, br] = body(t), mid = [297 + bx, 412 + by], crown = [200 + bx, 210 + by];
  /* black: how dark it is; glow: how much it shines from inside, in breaths, each one deeper; own: the fire of its crown. */
  const black = ease(t, OUT + .1, BLACK - .2) * (1 - ease(t, BLAZE, BLAZE + 1.4)), breath = (a: number, how: number) => how * bump(t, a, a + .42, a + .5, a + 1.0);
  const glow = 1 - .97 * ease(t, OUT + .7, BLACK - .1) + breath(GLOW - .45, .34) + breath(GLOW + .2, .4) + .62 * ease(t, GLOW + .4, CATCH + .2) + .45 * ease(t, CATCH, BLAZE), own = env > 0 ? 1 - ease(t, OUT + .7, BLACK - .25) + ease(t, BLAZE - .12, BLAZE + .5) : 1, eye = bump(t, 1.7, BLACK - .1, BLAZE + .6, BLAZE + 2);
  const burn = FLAMES.map((_, i) => (env > 0 ? burning(t, i) : 1)), lit = burn.reduce((a, b) => a + b, 0) / 8;
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, black_: [black, .03 + .22 * lit * (t > CATCH ? 1 : 0)], "A[0]": FLAMES.flatMap(([x, y, X, Y]) => [x, y, X, Y]), "B[0]": FLAMES.flatMap(([, , , , r], i) => [r, burn[i], 1, 1 - ease(t, OUT, OUT + .7) + ease(t, BLAZE + .5, BLAZE + 1.8)]), near_: [mid[0], mid[1], black * Math.max(0, glow - .03) * .95 + .5 * blaze, 170 + 130 * clamp(glow) + 160 * blaze], wave: [Math.max(0, age) * 700, age > -.02 ? bump(age, -.02, .08, .5, 1.2) : 0, 0, 0] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const usual = () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); usual();
  const fires = (draw: () => void) => { const it = programs.fire; k.clear(); gl.useProgram(it.p); if (it.at.F) gl.uniform1i(it.at.F, 7); if (it.at.T) gl.uniform1f(it.at.T, t); draw(); k.bits(it); k.clear(); usual(); };
  /** One flame by its foot: `long` is half its length, `way` where its tip points, `own` keeps it from licking like the next one. */
  const stand = (x: number, y: number, long: number, way: number, i: number, a: number, light: number, own: number) => k.bit(x + Math.cos(way) * long * .7, y + Math.sin(way) * long * .7, long, way - POINTS, light, light, own, a * gone, i, 1);
  /* When it blazes up, the fire on the floor leaps up with it. */
  const high = 470 * bump(t, BLAZE + .05, BLAZE + .7, BLAZE + 1.1, BLAZE + 2.7);
  if (high > 1) fires(() => { const all: number[][] = []; for (let i = 0; i < 90; i++) { const s = ((rnd(i + 11) + t * .16) % 1) * 520, on = ease(high - s, 0, 200) * ease(s, 0, 60); if (on > 0) all.push([s, on, i]); } all.sort((a, b) => b[0] - a[0]); for (const [s, on, i] of all) { const c = ((i * .618034) % 1 - .5) * 1100; stand(CORNER[0] + LEAN[0] * s - LEAN[1] * c, CORNER[1] + LEAN[1] * s + LEAN[0] * c, (95 + 80 * rnd(i + 13)) * (.45 + .55 * on), POINTS + .16 * Math.sin(t * 1.7 + i), [0, 2, 3][i % 3], .8 * on, .95, rnd(i + 5)); } });
  /* Its own fire: tall when it blazes. */
  if (blaze > .01) fires(() => { for (let i = 0; i < 13; i++) { const f = (i * .381966) % 1, way = -2.02 + (f - .5) * 1.1 + .08 * Math.sin(t * 2 + i * 2.2), long = (110 + 100 * ((i * .618) % 1)) * Math.sqrt(blaze); stand(crown[0] + (f - .5) * 66, crown[1] + 28, long, way, [0, 2, 3][i % 3], .9 * ease(blaze, 0, .3), 1.12, f); } });

  /* ---------- Itself: the arms hang after it as it glides, open a little with every breath, and are thrown open ---------- */
  const glide = bump(t, 1.4, BLACK, GLOW, CATCH - .3), open = breath(GLOW - .45, .5) + breath(GLOW + .2, .7) + .5 * bump(t, GLOW + .5, CATCH, BLAZE - .4, BLAZE), tight = bump(t, BLAZE - .75, BLAZE - .2, BLAZE - .1, BLAZE + .1), seat = 2 - 2 * ease(t, 1.5, 2.3) + 2 * ease(t, BLAZE - .1, BLAZE + 1.3);
  const how: Sway = (l, j) => { const n = j - 1; return env * [.012, .05, .018, -.016, .022, .01, -.012, -.018, -.02][l] * Math.sin(t * (l === 1 ? 2.2 : 1.35) - n * 1.1 + l) + glide * [.03, -.06, .08, .07, .06, .04, .06, .06, .05][l] * Math.sin((t - 1.4) * 1.7 - n * .7) + open * [.02, -.05, .07, .06, -.07, .02, -.05, -.06, -.04][l] + tight * [-.05, .05, -.08, -.07, .08, -.03, .06, .07, .05][l] + blaze * [.05, -.09, .1, .08, -.11, .03, -.06, -.09, -.05][l] * (1 + .2 * Math.sin(age * 5 - n) * Math.exp(-Math.max(0, age))); };
  LAMP.draw(k, programs.lamp, 0, 0, 0, { M: 1, seat, pose: [320 + bx, 430 + by, bs / C.s, br], face: 1, alpha: gone, T: t, mood: [.4 * blaze, 1, .95 * eye, own], glow_: [glow, .015 + .4 * ease(t, CATCH + .6, BLAZE + .4), 1 - black, 1.1 * black * clamp(glow - .03) + .3 * blaze] }, how);

  /* ---------- Sparks: from every candle as it goes out and as it catches, and from the blaze ---------- */
  k.clear(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(programs.bits.p); if (programs.bits.at.F) gl.uniform1i(programs.bits.at.F, 3);
  const spark = (x: number, y: number, size: number, a: number) => k.bit(x, y, size, 0, .84, .76, 1, a * gone, 50, 0);
  FLAMES.forEach(([X, Y, a, b, w], f) => { for (const [at, n, up] of [[OUT + OFF[f] + .1, 14, 1], [CATCH + ON[f] + .1, 22, 1.6]]) for (let i = 0; i < n; i++) { const past = t - at - .35 * rnd(i + f * 40), life = .8 + .9 * rnd(i + f * 40 + 1); if (past < 0 || past > life) continue; const s = rnd(i + f * 40 + 2) * .7; spark(mix(X, a, s) + (rnd(i + f * 40 + 3) - .5) * w * 1.2 + LEAN[0] * 60 * past + 9 * Math.sin(past * 4 + i), mix(Y, b, s) + LEAN[1] * 95 * past * up, 2.4 + 3.6 * rnd(i + f * 40 + 4), .95 * bump(past / life, 0, .1, .45, 1)); } });
  if (age > 0) for (let i = 0; i < 170; i++) { const life = 1.3 + 1.8 * rnd(i + 90), p = age / life; if (p >= 1) continue; const a = i * 2.39996, go = (80 + 520 * Math.sqrt(rnd(i + 91))) * (1 - Math.exp(-age * 2.4)); spark(crown[0] + 40 + Math.cos(a) * go + 14 * Math.sin(age * 2 + i), crown[1] + 60 + Math.sin(a) * go - 45 * age * rnd(i + 92), 2.4 + 4 * rnd(i + 93), .95 * bump(p, 0, .05, .5, 1) * env); }
  for (let i = 0; i < 44; i++) { const f = i % 8, life = 1.6 + 1.6 * rnd(i + 3), p = ((t + 9 * rnd(i)) % life) / life, [X, Y, a, b, w] = FLAMES[f]; piece(k, mix(X, a, p * 1.15) + (rnd(i + 4) - .5) * w * 1.2 + 12 * Math.sin(t * 2 + i), mix(Y, b, p * 1.15), 3 + 4 * rnd(i + 5), 0, 0, 50, .7 * env * burn[f] * bump(p, 0, .15, .5, 1)); }
  k.bits(programs.bits); k.clear(); usual();
  layHome(k, t, END, ink, CARD.w);
}

function score({ wind, thud, say }: Sounds) {
  const side = (i: number) => clamp((FLAMES[i][0] - 367) / 380, -1, 1) * .8;
  OFF.forEach((at, i) => { if (i < 7) wind(OUT + at, .5, { kind: "highpass", tone: [[0, 2600], [1, 1900]], loud: [[.12, .13], [.5, .04]], pan: [side(i), side(i)] }); });
  wind(BLACK - .6, GLOW - BLACK + 1.2, { deep: true, kind: "lowpass", tone: [[0, 170], [1, 210]], loud: [[.3, .34], [.8, .3]], pan: [.3, -.2] }); say(609, BLACK + .15, .4, .8);
  for (const [at, how] of [[GLOW - .45, .6], [GLOW + .2, .9]]) wind(at, 1.1, { deep: true, kind: "lowpass", tone: [[0, 180], [.45, 420], [1, 180]], loud: [[.42, .5 * how], [.8, .2 * how]] });
  ON.forEach((at, i) => { if (i < 7) wind(CATCH + at, .9, { kind: "bandpass", tone: [[0, 420], [.3, 860], [1, 520]], loud: [[.18, .3], [.6, .1]], q: .6, pan: [side(i), side(i) * .6] }); });
  thud(BLAZE, 78, 32, .6, .6); wind(BLAZE - .05, 2.6, { deep: true, kind: "lowpass", tone: [[0, 420], [.18, 1700], [.6, 800], [1, 240]], loud: [[.1, .95], [.4, .42]] }); wind(BLAZE, 1.2, { kind: "highpass", tone: [[0, 2300], [1, 3000]], loud: [[.12, .2], [.5, .06]] }); say(609, BLAZE + .05, 1, .78);
}

export const megaChandelure: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake: () => 0, files: { land: 0, mask: 1, card: 2, bits: 3, him: 5, night: 6, fire: 7, home: 9 }, voices: [609], net: [64, 80], programs: { home: REST, land: LANDS, lamp: LAMP.shader, bits: PIECES, fire: FIRE }, paint, score };
