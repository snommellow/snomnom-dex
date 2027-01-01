// Iron Valiant ex, Prismatic Evolutions 157: Tachyon Bits, Laser Blade. Every one of the pink lines in this rock runs to the blade. It crouches and drinks them in until the rock is black, springs back into the tunnel, and comes out of it again like a fencer: three cuts, each right through the mountain, and what was cut slips apart. Then a pirouette, the blade going round its waist, and one last cut all the way across. It lands, and the mountain slams together with all its light back.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { beyond, bitsOf, figureOf, landOf } from "./hand";
import { CARD, clear, sheetOf, young } from "./young";

const END = 10.4, CALL = 1.15, LEAP = 2.35, CUTS = [3.2, 4.0, 4.8], ROUND = 5.35, WIDE_CUT = 6.55, LAND_AT = 6.95;
/** Each part: where it was printed (x, y, wide, high), and where it lies in him.webp. */
const PARTS: Record<string, number[]> = {
  upperL: [279.23, 311.92, 72.69, 78.85, 0.5952, 0.58084, 0.11072, 0.13639],
  upperR: [380.0, 309.62, 82.69, 35.0, 0.00351, 0.87226, 0.12595, 0.06055],
  foreL: [205.0, 341.15, 128.85, 110.77, 0.70943, 0.58084, 0.19625, 0.19162],
  foreR: [399.62, 279.62, 140.77, 71.54, 0.13298, 0.87226, 0.21441, 0.12375],
  head: [277.69, 102.31, 176.92, 202.69, 0.72701, 0.00399, 0.26948, 0.35063],
  pods: [272.31, 270.0, 181.54, 68.85, 0.00351, 0.58084, 0.27651, 0.1191],
  body: [326.15, 298.08, 80.77, 149.62, 0.28354, 0.58084, 0.12302, 0.25882],
  legL: [325.77, 436.15, 46.15, 263.85, 0.65319, 0.00399, 0.0703, 0.45642],
  legR: [355.77, 436.15, 61.54, 320.0, 0.55595, 0.00399, 0.09373, 0.55356],
  lining: [306.92, 428.08, 119.23, 166.15, 0.41008, 0.58084, 0.18161, 0.28743],
  skirtL: [158.46, 397.69, 177.31, 331.15, 0.00351, 0.00399, 0.27006, 0.57285],
  skirtR: [396.54, 394.23, 180.77, 307.31, 0.27709, 0.00399, 0.27534, 0.5316],
};
const opened = (t: number) => ease(t, .5, 1.05) * (1 - ease(t, END - 2.1, END - 1.5));
/** On a wide screen one stands so far back that all of it is seen; on a phone one goes along with it. */
const shots = (wide: number) => (wide < 1
  ? [[.95, 366, 430, 388], [2.2, 366, 450, 388], [2.9, 366, 400, 388], [CUTS[0] + .1, 290, 420, 388], [CUTS[1] + .1, 455, 420, 388], [CUTS[2] + .1, 366, 430, 388], [5.4, 366, 410, 388], [LAND_AT, 366, 440, 388], [END - 2, 366, 430, 388]]
  : [[1.05, 367, 434, 1200], [2.2, 367, 452, 1200], [2.9, 367, 420, 1180], [4.9, 367, 428, 1230], [6.2, 367, 404, 1230], [LAND_AT, 367, 452, 1210], [END - 2.1, 367, 430, 1180]]);

/* ---------- Where it is, and how it holds itself ---------- */
/** The hips: how far from home, how near, how far round. */
const ROOT = path([[CALL, 0, 0, 1, 0], [1.9, 0, 36, 1, 0], [LEAP - .05, 0, 44, 1, .02], [2.62, 0, -96, .62, -.05], [2.98, 30, -104, .54, .08], [3.1, 40, -96, .56, .12], [CUTS[0] + .1, -120, 6, .92, -.20], [3.72, -134, 4, .94, -.14], [3.88, -140, -6, .92, -.10], [CUTS[1] + .1, 128, -14, .98, .20], [4.5, 142, -18, 1, .14], [4.67, 146, -30, .96, .10], [CUTS[2] + .1, 0, 6, 1.1, -.12], [5.2, -4, 2, 1.06, -.04], [5.6, 0, -14, 1, 0], [6.3, 0, -28, 1, 0], [WIDE_CUT, 0, -32, 1, 0], [LAND_AT - .1, 0, -30, 1, 0], [LAND_AT, 0, 30, 1.03, 0], [7.25, 0, 20, 1.01, 0], [7.75, 0, -4, 1, 0], [8.2, 0, 0, 1, 0]]);
/** Each joint: head, left upper arm, left forearm, right upper arm, right forearm, left leg and knee, right leg and knee, skirt. */
const JOINTS = path([
  [CALL, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1.9, .10, -.42, -.46, .46, .44, .42, -.70, -.40, .66, -.18], [LEAP - .05, .14, -.52, -.56, .55, .52, .5, -.84, -.48, .8, -.24],
  [2.62, -.10, .55, .25, -.45, -.2, -.10, .32, .08, -.30, -.30], [3.05, .08, .30, .55, -.60, -.55, .18, -.55, -.10, .50, .10],
  [CUTS[0] + .1, .16, -.40, -.35, .62, .30, .34, -.20, -.42, .30, .42], [3.85, .05, -.60, -.50, .40, .10, .22, -.34, -.30, .42, .16],
  [CUTS[1] + .1, -.16, .70, .20, -.35, -.40, .40, -.22, -.30, .16, .44], [4.64, -.05, .85, .35, -.60, -.55, .26, -.50, -.2, .34, .16],
  [CUTS[2] + .1, .14, -.35, -.30, .72, .34, .44, -.30, -.46, .34, .50], [5.25, .04, .05, .20, .10, -.10, .16, -.12, -.16, .10, .16],
  [5.7, -.04, .42, .22, -.30, -.16, .03, -.03, .05, .34, .42], [6.4, -.06, .52, .26, -.34, -.22, .02, -.03, .04, .46, .62], [WIDE_CUT + .06, .06, .18, .05, -.06, .02, .18, -.30, -.16, .28, .78],
  [LAND_AT - .06, -.06, .66, .3, -.5, -.3, .10, -.2, -.08, .2, .86], [LAND_AT + .06, .14, -.22, -.26, .34, .30, .50, -.82, -.46, .76, .30], [7.3, .06, -.12, -.14, .2, .16, .34, -.56, -.32, .52, .24], [7.8, -.02, .05, .03, -.04, -.04, -.03, .05, .02, -.04, -.05], [8.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]);
/** The blade: how far its middle is from where it was printed, and how far round. It never stands so steep that it comes before the face. */
const SWING = path([[CALL, 0, 0, 0], [2.2, 0, 34, 0], [2.62, 10, 40, -.10], [3.08, 40, 44, -.86], [CUTS[0], 0, 62, 0], [CUTS[0] + .1, -30, 60, .78], [3.86, -40, 52, .90], [CUTS[1], 0, 62, 0], [CUTS[1] + .1, 30, 60, -.78], [4.65, 40, 52, -.90], [CUTS[2], 0, 62, 0], [CUTS[2] + .1, -24, 64, .74], [ROUND - .05, 0, 54, 0], [LAND_AT - .1, 0, 46, 0], [LAND_AT + .05, 0, 14, 0], [7.8, 0, -2, 0], [8.2, 0, 0, 0]]);
/** How far round its waist, faster and faster, and out of it with the last cut. */
const ROUNDS = 7, round_ = (t: number) => Math.PI * 2 * ROUNDS * Math.pow(Math.min(1, Math.max(0, (t - ROUND) / (WIDE_CUT - ROUND))), 1.7);
/** The cuts through the mountain: a point on each, its direction, and how far the halves slip. */
const CUT = [[250, 400, .78, 60], [470, 380, -.78, -62], [366, 470, .74, 46], [366, 452, 0, 74]], WHEN = [...CUTS, WIDE_CUT];

const LAND = beyond(landOf(CARD, 30, `uniform float calls, back, black, disc, shock, flash, gone_; uniform vec2 heart; uniform vec4 c0, c1, c2, c3, d0, d1, d2, d3, arc, sweep;
const vec2 AT=vec2(-330.,30.), BIG=vec2(1394.,842.);
vec3 far(vec2 q){ return texture(L,(BIG-1.-abs(mod(q-AT,2.*BIG)-BIG))/BIG).rgb; }
vec3 rock(vec2 q){ if(length(vel)<2.) return far(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<7;i++) c+=far(q+vel*((float(i)+.5+j*.8)/7.-.5)); return c/7.; }
/* One cut: the line runs across from one end to the other, and then the two sides slip along it and apart. */
void cut_(inout vec2 q, inout vec3 ink_, inout float a, inout float shine, vec4 c, vec4 d){ if(d.x<=0.) return; vec2 e=vec2(cos(c.z),sin(c.z)), n=vec2(-e.y,e.x), v=q-c.xy; float u=dot(v,e), y=dot(v,n), come=smoothstep(0.,40.,d.x*2400.-1200.-u*sign(d.w)), z_=u/46.+c.z*7., i_=floor(z_), f_=fract(z_), jag=(mix(h1(vec2(i_,c.z)),h1(vec2(i_+1.,c.z)),smoothstep(.72,.86,f_))-.5)*(5.+13.*d.y), wide=(3.+d.y*(17.+8.*h1(vec2(floor(u/92.),5.))))*come*d.z;
  float side=sign(y); float y_=abs(y+jag*come), m=smoothstep(wide+1.,wide-1.,y_), in_=wide-(2.+4.6*d.y)*d.z; float core=smoothstep(in_+.8,in_-.8,y_); vec3 k=mix(vec3(.955,.055,.40),mix(mix(vec3(1.,.90,.96),vec3(.94,.32,.62),smoothstep(.02,.4,d.y)),vec3(.07,.01,.06),smoothstep(.55,.95,d.y)),core); shine+=come*d.z*(.25+.75*d.y)*exp(-max(0.,y_-wide)*.011); ink_=mix(k,ink_,a); a=max(a,m*step(.02,wide)); q-=side*come*(e*c.w*d.y*.62+n*14.*d.y); }`, `
  vec3 ink_=vec3(0.); float gap=0., shine=0.; vec2 q=p; cut_(q,ink_,gap,shine,c3,d3); cut_(q,ink_,gap,shine,c2,d2); cut_(q,ink_,gap,shine,c1,d1); cut_(q,ink_,gap,shine,c0,d0);
  vec2 v=q-heart; float r=length(v); q+=env*2.*vec2(sin(q.y*.04+T),cos(q.x*.04+T*1.2)); q+=normalize(v+.01)*-30.*exp(-pow((r-shock)/60.,2.))*step(1.,shock)*(1.-smoothstep(600.,1000.,shock)); vec3 c=rock(q);
  float pk=smoothstep(.22,.46,c.r-c.g)*smoothstep(.35,.62,c.r)*smoothstep(.10,.22,c.b)*smoothstep(-.12,.12,c.r-c.b), rough=36.*ns(q*.018)+16.*ns(q*.05); float gone=smoothstep(-16.,16.,r+rough-calls)*smoothstep(16.,-16.,back-r-rough*2.);
  vec3 dead=mix(c,vec3(.035,.015,.05)+c.ggg*.35,pk); dead=mix(dead,dead*vec3(.66,.58,.80),black); c=mix(c,dead,max(gone,0.)); float live=pk*(1.-gone);
  c=mix(c,c*vec3(.66,.58,.78),black*(1.-gone)*(1.-pk)*.8); float run=pow(.5+.5*sin(r*.045+T*17.),6.)*step(.5,calls)*step(back,1.); c+=live*run*vec3(.65,.55,.62)*black*1.2;
  float e1=exp(-pow((r+rough-calls)/26.,2.))*step(back,1.)*step(calls,1500.), e2=exp(-pow((back-r-rough*2.)/60.,2.))*step(1.,back)*step(back,1600.); c+=pk*(e1*vec3(1.,.75,.9)+e2*vec3(1.,.9,1.)*1.4); c+=e2*vec3(.30,.03,.16);
  /* What the blade lights up when it goes through. */
  c+=c*vec3(1.5,.5,1.1)*gone_*exp(-abs(dot(p-arc.xy,vec2(-sin(sweep.w),cos(sweep.w))))*.010);
  c+=(c*vec3(.62,.34,.46)+vec3(.050,.006,.030))*min(shine,1.5)*black; c=mix(c,ink_,gap);
  /* Round the waist: rings as thin as its own cracks, seen from a little above. */
  if(disc>.01){ vec2 w_=(p-heart)*vec2(1.,7.); float R=length(w_), an=atan(w_.y,w_.x), id=floor(R/26.), f=abs(fract(R/26.)-.5), turn_=T*(6.+3.*h1(vec2(id,1.)))+id*2.4, a_=smoothstep(.0,.35,sin(an*(1.+floor(h1(vec2(id,7.))*2.))-turn_)); float on_=step(f,.10+.16*disc)*a_*step(R,340.*disc)*step(70.,R); c=mix(c,vec3(.955,.055,.40),on_); c=mix(c,vec3(1.,.88,.95),step(f,.07)*a_*step(R,320.*disc)*step(90.,R)); }
  return c+vec3(1.,.16,.52)*flash*exp(-abs(p.y-heart.y)*.011);`, "vec3(.16,.04,.14)", true));

const swap = ([v, f]: Shader, bare: string, from: string, to: string): Shader => [v.replace(bare, "p=part.xy+a*part.zw").replace("{ u=a;", "{ u=cell.xy+a*cell.zw;").replace("uniform vec4 pose;", "uniform vec4 pose, part, cell;"), f.replace(from, to)];
const EDGE = "w.x<30.||w.x>704.||w.y>872.", FREE = "(open<.01&&(w.x<30.||w.x>704.))||w.y>872.";
/** All its parts, each round its own joint. `bends`: what gives way in it, a knee (x, y, how far) or how much its end lags behind. */
const SOUL = swap(figureOf([0, 0, 1, 1], "uniform float dim, lit, lag, knee; uniform vec2 at_; uniform vec4 glow_;", `
  if(abs(knee)>.0005) p=turn(p,at_,knee*smoothstep(-9.,9.,b.y-at_.y)); if(abs(lag)>.0005){ float d_=clamp(length(b-at_)/260.,0.,1.4); p=turn(p,at_,lag*d_*d_); }`, `
  float l=dot(c.rgb,vec3(.3,.5,.2)), pk=smoothstep(.25,.5,c.r-c.g)*smoothstep(.5,.8,c.r), d_=length((w-glow_.xy)*vec2(.5,1.)); vec3 dk=c.rgb*vec3(.50,.42,.62)+vec3(.85,.16,.48)*l*exp(-d_*.010)*.55*lit+pk*vec3(.45,.03,.20); c.rgb=mix(c.rgb,dk,dim);`), "p=vec2(0.0,0.0)+a*vec2(1.0,1.0)", EDGE, FREE);
const BLADE = swap(figureOf([-20, 310, 772, 122], "uniform float glow, thick;", "p.y=371.+(p.y-371.)*thick;", " float l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,mix(vec3(.98,.10,.45),vec3(1.,.74,.88),smoothstep(.34,.60,l+.06*glow))+vec3(1.)*smoothstep(.66,.84,l),min(1.,glow)*.85);"), "(as it is)", EDGE, FREE);
const free = ([v, f]: Shader): Shader => [v, f.replace("w.x<30.||w.x>704.||", "")];
/** Light as it strikes off the card's blade: short white dashes. */
const DASH = free(bitsOf("float d_=abs(q.x)/(.10*(1.-q.y*q.y)+.001); a=smoothstep(1.,.7,d_)*step(abs(q.y),.98); b=mix(c.rgb,vec3(1.),smoothstep(.7,.2,d_));"));

/* ---------- Its joints, one hanging on the other ---------- */
interface Joint { x: number; y: number; s: number; r: number; mid: number[] }
const HIP = [366, 420];
const on = (j: Joint, [x, y]: number[]) => { const u = (x - j.mid[0]) * j.s, v = (y - j.mid[1]) * j.s, c = Math.cos(j.r), s = Math.sin(j.r); return [j.x + u * c - v * s, j.y + u * s + v * c]; };
const hang = (from: Joint, mid: number[], r: number): Joint => { const [x, y] = on(from, mid); return { x, y, s: from.s, r: from.r + r, mid }; };
const rootAt = (t: number, env: number): Joint => { const [x, y, s, r] = ROOT(t); return { x: HIP[0] + x * env, y: HIP[1] + y * env, s: 1 + (s - 1) * env, r: r * env, mid: HIP }; };
const bladeAt = (t: number, env: number) => { const [x, y, r] = SWING(t), root = rootAt(t, env), c = on(root, [366 + x * env, 371 + y * env]); return { c, r: r * env, s: root.s }; };

/** Stones out of the floor: a few break loose at every cut, and many where it lands. */
function stones(k: Kit, t: number) {
  const put = (i: number, s: number, x: number, y: number, vx: number, vy: number, size: number, life: number) => { if (s <= 0 || s >= life) return; const m = s / life; k.bit(x + vx * s * (1 - .25 * m), y + vy * s + 620 * s * s, size * ease(s, 0, .05) * (1 - ease(s, life - .25, life)), i * 1.7 + (rnd(i * 5.1) - .5) * 9 * s, 1, 1, 1, 1, i % 4, 1); };
  CUTS.forEach((at, n) => { const [x, y, r] = CUT[n]; for (let i = 0; i < 16; i++) { const q = rnd(i * 3.3 + n * 17), u = (i / 15 - .5) * 1150, up = i % 2 ? 1 : -1; put(i + n, t - at - .05 - .10 * q, x + Math.cos(r) * u, y + Math.sin(r) * u, -Math.sin(r) * 240 * up * (.5 + q), Math.cos(r) * 240 * up * (.5 + q) - 160, 11 + 17 * rnd(i * 7.7 + n), .85 + .3 * q); } });
  for (let i = 0; i < 46; i++) { const q = rnd(i * 2.3 + 90), u = (i / 45 - .5) * 1050; put(i, t - LAND_AT - .07 * rnd(i * 9.1), 366 + u * .55, 755 + 85 * rnd(i * 3.9), u * (.6 + 1.1 * q), -160 - 760 * rnd(i * 12.7) * (1 - Math.abs(u) / 800), 9 + 21 * rnd(i * 4.3), .95 + .25 * q); }
}
function dashes(whole: Kit, t: number, [x, y]: number[], face: number[]) {
  const k = { ...whole, bit: (bx: number, by: number, size: number, ...rest: [number, number, number, number, number, number, number]) => whole.bit(bx, by, size * clear(bx, by, face), ...rest) };
  for (let i = 0; i < 110; i++) { const q = rnd(i * 3.7), r = rnd(i * 7.9 + 2), a = CALL + .1 + 1.1 * (i / 110), s = (t - a) / (.5 + .25 * r); if (s <= 0 || s >= 1) continue; const g = i * 2.4 + .5 * q, d = (560 + 160 * q) * (1 - s * s) + 30; k.bit(x + Math.cos(g) * d, y + Math.sin(g) * d * .8, (12 + 16 * r) * bump(s, 0, .15, .8, 1), g + Math.PI / 2, 1, .35, .68, 1, 0, q); }
  CUTS.forEach((at, n) => { const [cx, cy, r, slip] = CUT[n], way = slip < 0 ? -1 : 1; for (let i = 0; i < 26; i++) { const q = rnd(i * 5.9 + n), s = t - at - .05 * q, life = .22 + .22 * q; if (s <= 0 || s >= life) continue; const u = ((i / 26 - .5) * 1100 + way * 900 * s), v = (q - .5) * 130; k.bit(cx + Math.cos(r) * u - Math.sin(r) * v, cy + Math.sin(r) * u + Math.cos(r) * v, (16 + 30 * q) * (1 - ease(s, life - .15, life)), r + Math.PI / 2, 1, i % 3 ? .3 : .9, i % 3 ? .62 : .95, 1, 0, q); } });
  for (let i = 0; i < 190; i++) { const q = rnd(i * 2.9 + 5), r = rnd(i * 6.7), s = t - LAND_AT - .22 * rnd(i * 4.1), life = .5 + .45 * q; if (s <= 0 || s >= life) continue; const g = i * 2.4 + q, d = 70 + 150 * q + (620 + 700 * r) * s; k.bit(366 + Math.cos(g) * d, 440 + Math.sin(g) * d, (14 + 28 * r) * ease(s, 0, .05) * (1 - ease(s, life - .22, life)), g + Math.PI / 2, 1, i % 3 ? .30 : .9, i % 3 ? .62 : .95, 1, 0, q); }
}

const made = young({
  end: END, top: 30, shots, quake: (t) => CUTS.reduce((a, c) => a + .22 * bump(t, c, c + .03, c + .06, c + .35), 0) + .25 * bump(t, WIDE_CUT, WIDE_CUT + .03, WIDE_CUT + .06, WIDE_CUT + .3) + .6 * bump(t, LAND_AT, LAND_AT + .03, LAND_AT + .1, LAND_AT + .7), voice: 1006, bits: 4, more: { blade: 6 }, programs: { land: LAND, him: SOUL, blade: BLADE, dash: DASH },
  land: (t, env) => {
    const b = bladeAt(t, env), shut = t > LAND_AT ? 1 - ease(t, LAND_AT - .02, LAND_AT + .13) : 1, line = 1 - ease(t, LAND_AT + .1, LAND_AT + .75), all: Record<string, number[]> = {};
    CUT.forEach(([x, y, r, slip], i) => { const s = t - WHEN[i]; all[`c${i}`] = [x, y, r, slip]; all[`d${i}`] = [s <= 0 || line <= 0 ? 0 : Math.min(1, s / .13), (1 - Math.exp(-Math.max(0, s - .10) * 5)) * shut, line, slip < 0 ? -1 : 1]; });
    const n = t < 3.7 ? 0 : t < 4.5 ? 1 : 2, at = CUTS[n], way = n === 1 ? -1 : 1, from = n === 1 ? -.9 : n ? .9 : .86, go = ease(t, at - .11, at + .09), left = 1 - ease(t, at + .08, at + .42), root = rootAt(t, env), middle = on(root, [366, 420]);
    /* The stroke: behind the end of the blade that comes first. */
    const head = way * mix(-from * way, CUT[n][2], go);
    return { ...all, open: opened(t), calls: env > 0 ? 1100 - 1060 * ease(t, CALL, LEAP - .05) : 3000, back: t > LAND_AT ? 2000 * Math.pow((t - LAND_AT) / 1.15, .8) : 0, black: env * bump(t, CALL, 2.3, LAND_AT, LAND_AT + .8), disc: env * bump(t, ROUND + .1, 6.1, WIDE_CUT - .05, WIDE_CUT + .12), shock: t > LAND_AT ? 1200 * (t - LAND_AT) : 0, flash: env * (.75 * bump(t, LAND_AT - .03, LAND_AT + .03, LAND_AT + .06, LAND_AT + .35) + .35 * bump(t, WIDE_CUT - .02, WIDE_CUT + .03, WIDE_CUT + .06, WIDE_CUT + .25)), heart: [b.c[0], b.c[1]],
      gone_: env * (bump(t, at - .03, at + .05, at + .12, at + .5) + bump(t, WIDE_CUT - .02, WIDE_CUT + .05, WIDE_CUT + .12, WIDE_CUT + .36)), arc: [middle[0], middle[1], 330 * root.s, env * (go > .02 && t < at + .42 ? left : 0)], sweep: [head + Math.PI * (way > 0 ? 1 : 0), 1.5 * go * left, -way, t > WIDE_CUT - .1 ? 0 : CUT[n][2]] };
  },
  draw: (k, t, { env, over, put }) => {
    const root = rootAt(t, env), [hd, ul, fl, ur, fr, ll, lk, rl, rk, sk] = JOINTS(t).map((v) => v * env), live = (f: number, a: number, how: number) => env * how * Math.sin(t * f + a), open = opened(t), blade = bladeAt(t, env), dim = env * bump(t, CALL, 2.3, LAND_AT, LAND_AT + .5), lit = env * ease(t, 1.4, 2.3);
    const back = (s: number) => { const a = rootAt(t - s, env), b = rootAt(t + s, env); return [(b.x - a.x) / (2 * s), (b.y - a.y) / (2 * s)]; }, [vx, vy] = back(.05), lag = (v: number) => Math.max(-.5, Math.min(.5, v));
    const part = (name: string, j: Joint, more: Record<string, number | number[]> = {}) => { const a = PARTS[name]; k.net(k.programs.him, { M: 1, H: 3, res: k.res, cam: k.cam, T: t, env, open, alpha: 1, face: 1, squash: [1, 1], mid: j.mid, pose: [j.x, j.y, j.s, j.r], part: a.slice(0, 4), cell: a.slice(4), dim, lit, lag: 0, knee: 0, at_: j.mid, glow_: [...blade.c, 0, 0], ...more }); };
    const glow = env * (.62 * ease(t, CALL + .2, 2.3)) * (1 - ease(t, LAND_AT + .4, 7.9)), turn = round_(t), rounds = t > ROUND && t < WIDE_CUT, px = Math.cos(turn), py = .13 * Math.sin(turn), long = rounds ? Math.hypot(px, py) : 1, level = rounds ? Math.atan2(py, px) : 0;
    const sword = () => k.net(k.programs.blade, { M: 1, H: 6, res: k.res, cam: k.cam, T: t, env, open, alpha: 1, face: 1, squash: [long, 1], mid: [366, 371], pose: [...blade.c, blade.s * (1 + .12 * env * bump(t, 1.6, 2.3, 6.9, 7.8)), blade.r + level], part: [-20, 310, 772, 122], cell: [0, 0, 1, 1], glow, thick: 1 + env * (.18 * bump(t, 1.4, 2.3, LAND_AT, 7.6) + .5 * bump(t, LAND_AT - .03, LAND_AT + .05, LAND_AT + .16, 7.6)) });
    if (env > 0) { k.clear(); stones(k, t); put(); } over();
    const chest = hang(root, [366, 400], live(1.7, 0, .018) + .4 * hd), head = hang(chest, [366, 306], hd + live(1.9, 1, .035) - lag(vx * .00022)), hair = lag(vy * .00035), flare = sk + lag(vy * .0009) * .8 + lag(Math.abs(vx) * .0005) * .5;
    part("pods", hang(head, [366, 296], live(2.4, .4, .05) - .5 * hd - lag(vx * .0002)));
    part("lining", hang(root, HIP, -lag(vx * .00018)), { lag: live(2.3, 0, .05) - lag(vx * .0004), at_: [366, 430], squash: [1 - .38 * Math.min(1, Math.abs(flare) * 1.6), 1] });
    part("skirtL", hang(root, [338, 412], .34 * flare + live(2.1, 0, .03) - lag(vx * .00022)), { lag: .16 * flare + live(2.6, 1, .06) - lag(vx * .00022), at_: [338, 412] });
    part("skirtR", hang(root, [395, 410], -.34 * flare + live(2.0, 2, .03) - lag(vx * .00022)), { lag: -.16 * flare + live(2.5, 3, .06) - lag(vx * .00022), at_: [395, 410] });
    part("legL", hang(root, [351, 436], ll + live(1.8, 0, .02)), { knee: lk, at_: [342, 536] }); part("legR", hang(root, [384, 438], rl + live(1.8, 2, .02)), { knee: rk, at_: [388, 546] });
    part("body", { ...chest, ...(() => { const c = hang(root, [366, 420], chest.r - root.r); return c; })() });
    const torso = hang(root, [366, 420], chest.r - root.r), armL = hang(torso, [342, 330], ul + live(2.2, 0, .04) + .6 * hair), armR = hang(torso, [391, 327], ur + live(2.1, 2, .04) - .6 * hair);
    const foreL = hang(armL, [292, 380], fl + live(2.7, 1, .06) + hair), foreR = hang(armR, [448, 323], fr + live(2.6, 3, .06) - hair);
    part("foreL", foreL); part("foreR", foreR); part("upperL", armL); part("upperR", armR);
    { const top = hang(torso, [366, 306], head.r - torso.r); part("head", top, { at_: [366, 210], lag: 0 }); }
    sword();
    if (env > 0) { k.clear(); dashes(k, t, blade.c, [...on(root, [366, 262]), 105 * root.s]); k.bits(k.programs.dash); over(); }
  },
  score: ({ wind, thud, say }) => {
    wind(CALL, 1.2, { kind: "bandpass", q: .6, tone: [[0, 1500], [1, 320]], loud: [[.3, .3], [.9, .6]], pan: [-.6, 0] }); wind(CALL + .1, 1.2, { kind: "lowpass", tone: [[0, 80], [1, 160]], loud: [[.8, .6]] }); thud(LEAP, 110, 46, .3, .5); wind(LEAP, .7, { kind: "bandpass", q: .6, tone: [[0, 420], [1, 1100]], loud: [[.2, .6]] });
    CUTS.forEach((c, i) => { const p = i === 1 ? -.6 : .6; wind(c - .16, .42, { kind: "bandpass", q: .6, tone: [[0, 420], [.45, 1500], [1, 500]], loud: [[.42, .85]], pan: [p, -p] }); thud(c + .08, 92 - 8 * i, 38, .6, .6); wind(c + .1, .8, { kind: "lowpass", tone: [[0, 700], [1, 160]], loud: [[.1, .5]] }); }); say(1006, CUTS[0] - .1, .55, 1.06);
    for (let i = 1; i <= ROUNDS; i++) { const a = ROUND + (WIDE_CUT - ROUND) * Math.pow(i / ROUNDS, 1 / 1.7); wind(a - .15, .28, { kind: "bandpass", q: .6, tone: [[0, 380 + 20 * i], [.5, 820 + 30 * i], [1, 420]], loud: [[.5, .42]], pan: [i % 2 ? -.5 : .5, i % 2 ? .5 : -.5] }); }
    wind(WIDE_CUT - .05, .6, { kind: "bandpass", q: .5, tone: [[0, 500], [.3, 1700], [1, 400]], loud: [[.2, .9]], pan: [-.7, .7] }); thud(WIDE_CUT + .05, 80, 34, .6, .6);
    thud(LAND_AT, 84, 30, 1.1, 1); wind(LAND_AT, 1.5, { kind: "lowpass", tone: [[0, 2600], [1, 260]], loud: [[.04, .95]] }); say(1006, LAND_AT + .2, .8, 1.1); for (let i = 0; i < 9; i++) thud(LAND_AT + .25 + .09 * i, 260 - 14 * i, 110, .08, .22);
  },
});
/** The cave goes on beside the card, so that there is room for all of it on a wide screen. */
export const ironValiantLines = { ...made, art: { ...made.art, x0: -330, x1: 1064 }, programs: { ...made.programs, bits: free(sheetOf(4)) } };
