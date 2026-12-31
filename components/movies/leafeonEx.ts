// Leafeon ex, Prismatic Evolutions 144, and its Verdant Storm. A year goes over the forest while it stands there: the leaves turn and fall, snow comes. Only its tail stays green. With that it strikes once, and all of spring is back.
import { bump, ease, mix, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { CARD, WRITTEN } from "./eevees";
import { ART, bitsOf, figureOf, frame, landOf, slow, soften, stonesOf } from "./hand";
import { limbs, type Bend } from "./limbs";

const END = 9.9, HIT = 5.5, TIP = [600, 395];
/** Where each stone was printed, and its colour. */
const STONES = [[199.8, 238, .84, .67, .54], [219.8, 220, .93, .59, .74], [252.8, 209, .75, .83, .6], [295.8, 199, .55, .78, .84], [348.8, 199, .86, .64, .45], [403.8, 207, .69, .75, .58], [442.8, 215, .62, .54, .74], [468.8, 226, .49, .51, .58], [483.8, 256, .52, .78, .88], [476.8, 284, .59, .6, .76], [445.8, 303, .67, .83, .6], [237.8, 298, .91, .8, .42], [207.8, 283, .45, .57, .74], [190.8, 270, .49, .49, .49]];
const back = (i: number) => HIT + Math.hypot(STONES[i][0] - TIP[0], STONES[i][1] - TIP[1]) / 700;
function stone(i: number, t: number): number[] {
  const [x, y] = STONES[i], env = ease(t, .4, 1.4) * (1 - ease(t, 7.6, 8.6)), cold = ease(t, 2.7 + i * .05, 3.4 + i * .05) * (1 - ease(t, back(i), back(i) + .3)), age = t - back(i), hop = age > 0 ? Math.sin(age * 7) * Math.exp(-age * 2.2) : 0;
  return [x + env * 3 * Math.sin(t * 1.1 + i * 1.4) + hop * (x - 340) * .05, y + env * (1 - cold * .8) * 5 * Math.sin(t * 1.7 + i * .9) + cold * 7 - hop * 16, 1 + .1 * Math.abs(hop), env * .1 * Math.sin(t * 1.3 + i) + hop * .3, 1, 1 - .6 * cold, .8 * bump(t, back(i) - .02, back(i) + .1, back(i) + .16, back(i) + .7), i > 9 && i < 11 ? 0 : 1];
}
const shots = (wide: number) => soften(wide < 1
  ? [[1.15, 330, 345, 185], [1.9, 350, 370, 240], [2.9, 376, 400, 285], [3.7, 332, 352, 200], [4.3, 332, 354, 192], [5.1, 420, 395, 262], [5.6, 425, 400, 292], [6.2, 380, 425, 302], [7.75, 367, 430, 302]]
  : [[1.15, 330, 340, 300], [1.9, 352, 360, 430], [2.9, 385, 385, 560], [3.7, 334, 350, 330], [4.45, 330, 350, 290], [5.05, 470, 390, 470], [5.55, 470, 385, 590], [6.2, 385, 400, 655], [7.75, 367, 392, 655]], .3);
const quake = (t: number) => .35 * (t > HIT ? Math.exp(-(t - HIT) * 3.5) * ease(t, HIT, HIT + .06) : 0);

const LAND = landOf(CARD, 30, `uniform vec4 year, wind;
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }`, `
  float low=smoothstep(360.,700.,p.y)+smoothstep(420.,560.,p.x)*.5; vec2 q=p+env*vec2(1.6+7.*wind.x,1.+3.*wind.x)*(.4+low)*sin(vec2(p.x*.021+p.y*.034+T*(1.6+3.*wind.x),p.x*.03-p.y*.02+T*1.9));
  vec3 c=land(q), base=c; float l=lum(c), green=smoothstep(.0,.1,c.g-max(c.r*.98,c.b*.96)), n=(ns(p*.018)*.62+ns(p*.07+4.)*.38)*.5+.5*(1.-(p.x-30.)/674.*.8-(p.y-172.)/2400.);
  /* One leaf turns before the other. */
  float turned=smoothstep(n-.09,n+.09,year.x*1.25-.1), hue=ns(p*.03+9.); vec3 gold=mix(vec3(.98,.5,.14),vec3(1.04,.78,.26),smoothstep(.25,.75,hue)); c=mix(c,gold*(l*1.45+.06),turned*green*.94); c=mix(c,vec3(l)*vec3(1.2,.96,.68),turned*(1.-green)*.6); { float f=abs(year.x*1.25-.1-n); c=mix(c,vec3(1.1,.8,.3)*(.5+.6*l),smoothstep(.05,.0,f)*step(.01,year.x)*step(year.x,.99)*.7); }
  /* Snow, first on what looks up. */
  float white=smoothstep(n-.12,n+.12,year.y*1.3-.12), up=smoothstep(.05,.2,l-lum(texture(L,inLand(q-vec2(1.5,6.))).rgb)); vec3 ice=vec3(lum(c))*vec3(.66,.8,1.02)+vec3(.05,.08,.14); { float f=abs(year.y*1.3-.12-n); c=mix(c,vec3(1.),smoothstep(.06,.0,f)*step(.01,year.y)*step(year.y,.99)*.8); } c=mix(c,ice,white*.9); c=mix(c,vec3(.95,.97,1.),white*clamp(up*1.2,0.,.95));
  /* And it is spring again, from the tail outwards, with a torn edge. */
  float d=length(p-wind.zw)+70.*(ns(p*.02+2.)-.5)+18.*(ns(p*.1)-.5), again=smoothstep(year.z+5.,year.z-5.,d)*step(1.,year.z); c=mix(c,base*(1.+.1*year.w),again);
  float edge=smoothstep(26.,0.,abs(d-year.z+12.))*step(1.,year.z)*(1.-smoothstep(500.,850.,year.z)); c=mix(c,vec3(.78,.95,.45)*(.7+.5*l),edge*.8);
  return c;`, "vec3(.45,.6,.42)");
const STONE = stonesOf(14, [4, 4], [53, 72]);
const BODY = limbs([
  { way: [[478, 602, 40], [456, 525, 46], [430, 462, 56], [372, 455, 56], [322, 432, 46]] },
  { way: [[320, 402, 26], [325, 352, 56], [330, 285, 62]], on: [0, 4], front: 2.2 },
  { way: [[284, 296, 18], [268, 250, 24], [266, 206, 20]], on: [1, 2], front: 1.6 }, { way: [[392, 306, 18], [424, 282, 24], [464, 256, 18]], on: [1, 2], front: 1.6 },
  { way: [[446, 436, 12], [495, 433, 14], [532, 428, 24], [575, 405, 46], [635, 372, 44], [704, 366, 26]], on: [0, 2], front: 1.3 },
  { way: [[310, 470, 22], [275, 499, 18], [234, 506, 18]], on: [0, 4], front: 1.3 }, { way: [[322, 494, 16], [312, 528, 16], [294, 552, 16]], on: [0, 4] },
  { way: [[384, 492, 20], [398, 532, 16], [350, 566, 18]], on: [0, 3] },
]);
const moves = (t: number): Bend => {
  const env = ease(t, .5, 1.3) * (1 - ease(t, 7.8, 8.6)), sway = (d: number, v = 1.5) => Math.sin(t * v - d), cold = bump(t, 3, 3.8, 4.4, 5), wind_ = bump(t, 4.55, 5.25, 5.32, HIT + .02), cut = bump(t, HIT - .12, HIT + .1, 6.1, 7.2), ring = t > HIT ? Math.sin((t - HIT) * 9) * Math.exp(-(t - HIT) * 2.3) : 0, gust = bump(t, 1.4, 2, 2.6, 3.2);
  return (l, j, s) => {
    if (l === 0) return env * .008 * sway(s) + .012 * cold - .022 * wind_ + .02 * cut;
    if (l === 1) return j ? 0 : env * .035 * sway(1.6, 1.2) - .2 * cold + .1 * wind_ - .16 * cut + .05 * gust;
    if (l === 2) return env * .05 * sway(2 + s, 2.4) - .16 * cold - .12 * gust + .1 * ring;
    if (l === 3) return env * .05 * sway(2.6 + s, 2.2) + .2 * cold - .1 * gust + .12 * ring;
    if (l === 4) return env * (.03 + .06 * s) * sway(s * 2.6, 1.8) + .1 * cold * (1 - s) - .2 * wind_ * (1 - .3 * s) + .2 * cut * (1 - .6 * s) + .1 * ring * s;
    if (l === 5) return env * .02 * sway(1, 1.4) + (j ? .3 : -.22) * bump(t, .7, 1.2, 1.3, 1.9) - .2 * wind_ + .18 * cut;
    return env * .012 * sway(2 + l);
  };
};
const FIGURE = figureOf([225, 195, 479, 430], `uniform vec4 feel; uniform float ink; ${BODY.glsl}`, " p=limb(b); p.y-=feel.z*(602.-b.y)*.04;", `
  float l=dot(c.rgb,vec3(.3,.55,.15)), leaf=smoothstep(520.,560.,own.x); vec3 cold=mix(c.rgb,vec3(l)*vec3(.82,.92,1.08)+.03,.55); c.rgb=mix(c.rgb,cold,feel.x*(1.-leaf)); c.rgb+=c.rgb*leaf*(feel.x*.22+feel.y*.5)+feel.y*.1*(1.-leaf)*c.rgb;${WRITTEN}`);
/** What flies: 0 a leaf, 1 snow, 2 a light, 3 a leaf full of light. The leaves are cut out of the card's own painting (vine.webp): five of its vine, 5 the leaf of its tail, 6 a head of its white flowers. `k.y` is which one, and after the point how much of it turns to us; a colour is what autumn has made of it, and without one it is as painted. */
const VINE = `float n=floor(k.y+.001), f=max(fract(k.y+.001),.14); vec2 z=vec2(q.x/f,q.y); vec4 leaf=texture(H,(vec2(mod(n,4.),floor(n/4.))+clamp(z,-.99,.99)*.5+.5)/vec2(4.,2.));
  float bright=step(2.5,k.x); if(floor(k.x+.5)==0.||bright>0.){ a=leaf.a*step(abs(z.x),.99); float l=dot(leaf.rgb,vec3(.3,.55,.15)), dry=step(.01,c.r+c.g+c.b); b=mix(leaf.rgb,mix(vec3(l)*.4,c.rgb*(min(l,.52)*1.75+.05+.12*smoothstep(.6,.95,l)),smoothstep(.12,.4,l)),dry); b+=bright*(leaf.rgb*.55+vec3(.1,.16,.04))*smoothstep(.12,.3,l); }
  else if(floor(k.x+.5)==1.){ a=smoothstep(1.,mix(.2,.75,k.y),length(q)); }
  else { vec2 v=abs(q)*vec2(1.5,1.); float r=pow(v.x,.7)+pow(v.y,.7); e=fwidth(r)*1.2; a=max(smoothstep(1.,1.-e,r),smoothstep(1.,.1,length(q)*1.3)*.35); }`;
const BITS = bitsOf(VINE);
/** Which leaf, and how much of it one sees while it turns over. */
const turns = (which: number, a: number) => which + .16 + .8 * Math.abs(Math.cos(a));
const AUTUMN = [[.95, .55, .15], [.86, .3, .12], [.98, .8, .3]];
/** Where white flowers open. */
const MEADOW = Array.from({ length: 46 }, (_, i) => { const a = rnd(i + 3), left = i % 3 === 0; return left ? [40 + 230 * a, 560 + 90 * rnd(i + 9)] : i % 3 === 1 ? [500 + 200 * a, 450 + 150 * rnd(i + 9)] : [60 + 600 * a, 180 + 60 * rnd(i + 9)]; });

function scatter(k: Kit, t: number) {
  k.clear();
  for (let i = 0; i < 90; i++) {
    const born = 1.5 + 1.35 * rnd(i), age = t - born, life = 1.5 + .9 * rnd(i + 1); if (age < 0 || age > life) continue;
    const c = AUTUMN[i % 3]; k.bit(20 + 700 * rnd(i + 2) - 60 * age + 34 * Math.sin(age * 2.6 + i), 150 + 330 * rnd(i + 4) + 95 * age + 8 * Math.sin(age * 5 + i), (10 + 11 * rnd(i + 5)) * ease(age, 0, .3), Math.sin(age * 2.6 + i) * 1.2 + i, c[0], c[1], c[2], 1 - ease(age, life - .5, life), 0, turns(i % 5, age * 2.3 + i));
  }
  // A gust of large leaves goes by close to us when the wind turns.
  for (let i = 0; i < 26; i++) { const age = t - 1.55 - 1 * rnd(i + 60), c = AUTUMN[i % 3]; if (age < 0 || age > 1.1) continue; k.bit(780 - 860 * age, 200 + 380 * rnd(i + 61) + 60 * Math.sin(age * 5 + i), 26 + 30 * rnd(i + 62), age * 5 + i, c[0], c[1], c[2], 1, 0, turns(i % 5, age * 4 + i)); }
  const gone = t - HIT;
  for (let i = 0; i < 150; i++) {
    const born = 2.6 + 1.6 * rnd(i + 11), v = 38 + 60 * rnd(i + 12), age = t - born; if (age < 0 || gone > 1.3) continue;
    let x = 20 + ((700 * rnd(i + 13) + 26 * age + 12 * Math.sin(age * 1.6 + i)) % 700), y = 150 + ((560 * rnd(i + 14) + v * age) % 560); if (gone > 0) { const dx = x - TIP[0], dy = y - TIP[1], d = Math.hypot(dx, dy), on = ease(gone * 700, d - 60, d + 120); x += dx / d * 260 * on * slow(gone, 2) * 2; y += dy / d * 200 * on * slow(gone, 2) * 2 - 60 * on; }
    k.bit(x, y, 2.4 + 4.6 * rnd(i + 15) ** 2, 0, .97, .98, 1, ease(age, 0, .5) * (1 - ease(gone, .5, 1.3)) * .95, 1, rnd(i + 16));
  }
  if (gone > 0) {
    // The stroke itself: the leaf of its tail, blade after blade, along the way the tail has gone, and the vine's leaves torn along with it.
    if (gone < .95) for (let j = 13; j >= 0; j--) { const s = gone - j * .014; if (s <= 0) continue; const a = -2 + 3.3 * ease(s, 0, .3) + .35 * s - j * .13 * ease(s, 0, .3), far = 128 + 340 * slow(s, 2.4) + (j % 2) * 16, out = 1 - ease(gone, .4 + .02 * (13 - j), .62 + .022 * (13 - j)); k.bit(452 + Math.cos(a) * far, 415 + Math.sin(a) * far, (122 - 5.5 * j) * ease(s, 0, .08) * mix(.6, 1, out), a + 1.62, 0, 0, 0, out, 3, 5.96); }
    if (gone < 1.1) for (let i = 0; i < 70; i++) { const s = gone - .3 * rnd(i + 90); if (s <= 0) continue; const a = -2.1 + 3.4 * ease(s, 0, .34) * (.55 + .45 * rnd(i + 91)) + .5 * s, far = (100 + 90 * rnd(i + 92)) + 380 * slow(s, 2.2); k.bit(452 + Math.cos(a) * far, 415 + Math.sin(a) * far, (11 + 15 * rnd(i + 93)) * ease(s, 0, .1), a + s * 6 + i, 0, 0, 0, 1 - ease(s, .55, .8), 0, turns(i % 5, s * 7 + i)); }
    // The storm goes round in a wide sweep, and out.
    for (let i = 0; i < 230; i++) { const late = rnd(i + 20) * .5, age = gone - late, life = 1 + 1.2 * rnd(i + 21); if (age < 0 || age > life) continue; const a = -2.6 + 5.2 * rnd(i + 22) + age * 1.5, d = 40 + (260 + 620 * rnd(i + 23)) * slow(age, 1.5), big = i % 23 === 0; k.bit(TIP[0] - 60 + Math.cos(a) * d, TIP[1] + Math.sin(a) * d * .72 + 30 * age * age, (big ? 44 : 9 + 13 * rnd(i + 24)) * ease(age, 0, .14), a + age * 4 + i, 0, 0, 0, 1 - ease(age / life, .75, 1), 0, turns(big ? 5 : i % 5, age * 3.2 + i)); }
    MEADOW.forEach(([x, y], i) => { const age = gone - Math.hypot(x - TIP[0], y - TIP[1]) / 700 - .1; if (age <= 0) return; const s = 1 - Math.exp(-age * 7) * Math.cos(age * 9), out = 1 - ease(t, 7.5, 8.4); k.bit(x, y + 3 * Math.sin(t * 2 + i), (13 + 13 * rnd(i + 30)) * s * out, .25 * Math.sin(t * 1.5 + i) + i, 0, 0, 0, 1, 0, 6.96); });
    for (let i = 0; i < 40; i++) { const born = .25 + 1.7 * rnd(i + 40), age = gone - born; if (age < 0 || age > .8) continue; k.bit(60 + 620 * rnd(i + 41), 190 + 380 * rnd(i + 42), (6 + 9 * rnd(i + 43)) * Math.sin(age / .8 * Math.PI), 0, 1, .98, .8, 1, 2, 0); }
  }
}
function paint(k: Kit, t: number) {
  const { gl, res, cam } = k, { land, stones, figure, bits } = k.programs, { env, vel, whole, ink, sheen } = frame(t, END, k.shot), all = STONES.map((_, i) => stone(i, t)), gone = Math.max(0, t - HIT), cold = ease(t, 2.7, 3.7) * (1 - ease(t, HIT, HIT + .3)), power = bump(t, 4.7, 5.4, HIT + .3, 6.8);
  gl.disable(gl.BLEND);
  k.quad(land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, year: [ease(t, 1.35, 2.7), ease(t, 2.5, 3.9), gone > 0 ? 1100 * (1 - Math.exp(-gone * 1.25)) : 0, bump(t, HIT, HIT + .4, 6.6, 7.6)], wind: [bump(t, 1.3, 2, 2.5, 3.2) * .6 + (gone > 0 ? Math.exp(-gone * 1.1) * ease(gone, 0, .15) : 0), 0, ...TIP] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const alpha = 1 - whole, gem = (front: number) => k.many(stones, { F: 5, res, cam, front, alpha, "G[0]": all.flatMap((s) => s.slice(0, 4)), "K[0]": all.flatMap((s) => s.slice(4)) }, 14);
  gem(0); k.net(figure, { H: 3, M: 1, cam, res, mid: [478, 602], face: 1, pose: [478, 602, 1, 0], squash: [1, 1], T: t, env, open: 0, ink, alpha, feel: [cold, power, bump(t, HIT - .1, HIT + .12, 6.2, 7.2) - .6 * bump(t, 4.6, 5.25, 5.32, HIT), 0], ...BODY.pose(moves(t)) });
  gem(1); scatter(k, t); if (whole <= 0) { k.set(bits, { H: 7 }); k.bits(bits); }
}
function score({ wind, thud, say }: Sounds) {
  wind(.2, 9.2, { kind: "lowpass", tone: [[0, 700], [.3, 420], [.52, 220], [.6, 1500], [1, 500]], loud: [[.1, .12], [.35, .16], [.5, .05], [.6, .4], [.95, .04]] });
  for (let i = 0; i < 9; i++) wind(1.4 + i * .19, .3, { kind: "highpass", tone: [[0, 2400], [1, 4200]], loud: [[.2, .05], [.6, .02]], pan: [rnd(i) - .5, rnd(i) - .5] });
  wind(2.7, 2.3, { tone: [[0, 500], [.5, 760], [1, 420]], loud: [[.4, .16]], q: 5, pan: [.4, -.4] });
  wind(4.7, .85, { tone: [[0, 300], [1, 1500]], loud: [[.9, .4]], pan: [.5, .7] }); wind(HIT - .08, .5, { kind: "highpass", tone: [[0, 900], [.3, 5200], [1, 1800]], loud: [[.18, .7], [.5, .16]], pan: [.7, -.5] });
  thud(HIT, 130, 48, .8, .7); wind(HIT, 2.4, { kind: "highpass", tone: [[0, 1800], [.4, 3200], [1, 2200]], loud: [[.08, .3], [.5, .14]], pan: [.5, -.5] }); say(470, HIT - .05, .9, 1);
}
export const leafeonEx: Movie = { end: END, card: CARD, art: ART, top: 172, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, fore: 5, vine: 7 }, voices: [470], net: [110, 100], programs: { land: LAND, stones: STONE, figure: FIGURE, bits: BITS }, paint, score };
