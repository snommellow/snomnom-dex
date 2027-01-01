// Roaring Moon ex, Prismatic Evolutions 162: Frenzied Gouging, Calamity Storm. Two wings as large as a sky, and a sky scratched in lines, with stars falling through it. So each stroke of the wings turns the sky over to another hour: gold, and with one stroke red evening. It flies off into it until it is small, and there, far away, strikes again: night, and the stars come down and lightning out of the cracks; and it dives through all that, right past us, roaring, and up again. The last stroke is the largest, and it is day.
import { bump, ease, mix, path, rnd, type Kit } from "./engine";
import { bitsOf, landOf } from "./hand";
import { jointed, skeleton, type Bone, type Hold } from "./joints";
import { CARD, young } from "./young";

const END = 10.8, BEATS = [1.75, 3.05, 4.72, 7.0], LAST = 7.0, BOLTS = [3.75, 4.78, 5.75];
const BONES: Record<string, Bone> = {
  fan: { cut: [401.92,323.08,338.46,438.85,0.00444,0.32844,0.48889,0.28893], at: [440,470], to: [690,560], of: "body" },
  wingLow: { cut: [-8.46,405.38,444.23,325.77,0.00444,0.6194,0.64167,0.21448], at: [405,500], to: [40,420], of: "body" },
  wingUp: { cut: [57.69,-20.0,641.92,492.69,0.00444,0.00203,0.92722,0.32439], at: [455,450], to: [160,130], of: "body" },
  tail: { cut: [466.15,476.15,166.54,331.92,0.49778,0.32844,0.24056,0.21854], at: [480,490], to: [620,800], of: "body" },
  leg1: { cut: [461.54,422.69,115.0,65.77,0.00444,0.95467,0.16611,0.0433], at: [470,438], to: [570,460], of: "body" },
  leg2: { cut: [411.54,511.92,104.23,86.54,0.83333,0.83591,0.15056,0.05698], at: [417,516], to: [505,590], of: "body" },
  body: { cut: [310.0,370.0,215.38,177.31,0.00444,0.83591,0.31111,0.11674], at: [440,470], to: [340,420] },
  arm1: { cut: [464.62,237.31,131.15,185.0,0.65056,0.6194,0.18944,0.1218], at: [478,397], to: [560,250], of: "body" },
  arm2: { cut: [194.62,478.46,200.77,127.31,0.32,0.83591,0.29,0.08382], at: [363,490], to: [205,560], of: "body" },
  head: { cut: [207.69,322.31,148.46,120.77,0.61444,0.83591,0.21444,0.07951], at: [345,432], to: [215,395], of: "body" },
  jaw: { cut: [222.31,391.54,76.92,33.85,0.175,0.95467,0.11111,0.02228], at: [288,402], to: [222,410], of: "head" },
}, ORDER = Object.keys(BONES);
/** When, where its body is, how large it is from there, and how far round. */
const flight = path([[1.1, 440, 470, 1, 0], [1.5, 456, 512, 1, .07], [1.8, 424, 420, 1, -.10], [2.25, 340, 330, .66, -.30], [2.7, 236, 300, .42, -.34], [3.05, 226, 286, .37, -.12], [3.45, 360, 250, .35, .26], [3.9, 560, 270, .41, .52], [4.35, 590, 400, .62, .34], [4.72, 452, 480, .95, -.06], [5.1, 280, 560, .92, -.34], [5.5, 190, 520, .62, -.40], [5.9, 250, 340, .43, -.02], [6.3, 450, 290, .42, .36], [6.68, 520, 440, .70, .18], [LAST, 440, 452, 1.04, -.05], [7.35, 434, 446, 1.02, -.03], [7.8, 440, 476, 1, .01], [8.25, 440, 470, 1, 0]]);
/** How it leans away from us as it turns: how wide, and how high, it is then. */
const leans = path([[1.5, 1, 1, 0], [1.8, 1, 1, 0], [2.3, .80, 1, .10], [2.75, .92, .84, -.06], [3.05, 1, 1, 0], [3.5, .86, .92, .14], [3.95, .66, 1.04, .10], [4.4, .86, .96, -.08], [4.72, 1, 1, 0], [5.15, .92, .86, -.10], [5.55, .74, 1, .08], [5.95, .96, .80, 0], [6.35, .74, 1, .12], [6.75, .94, .92, 0], [LAST, 1, 1, 0]]);
const shots = (w: number) => { const along: number[][] = []; for (let t = 1.45; t < 8; t += .15) { let x = 0, y = 0; for (let d = -4; d <= 4; d++) { const a = flight(t + d * .09); x += (a[0] - 95 * a[2]) / 9; y += (a[1] - 62 * a[2]) / 9; } along.push(w < 1 ? [t, 366 + (x - 366) * .8, 440 + (y - 440) * .2, 384] : [t, 367, y, 654]); } return w < 1 ? [[.95, 340, 430, 384], ...along, [END - 2, 340, 430, 384]] : [[.95, 367, 400, 654], ...along, [END - 2, 367, 400, 654]]; };
const LAND = landOf(CARD, 30, `uniform vec4 hours; uniform vec3 blow; uniform float spin, bolt;
vec3 hour(float n, vec3 c, vec2 p){ float l=dot(c,vec3(.3,.5,.2)), sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)), star=smoothstep(.66,.86,l)*smoothstep(.45,.2,sat); if(n<.5) return c; if(n<1.5) return mix(mix(vec3(.16,.02,.10),vec3(1.,.42,.16),smoothstep(.08,.62,l)),vec3(1.,.90,.62),smoothstep(.62,.9,l)); if(n<2.5) return mix(mix(vec3(.015,.02,.09),vec3(.10,.28,.52),smoothstep(.12,.66,l)),vec3(.86,.96,1.),star); return mix(mix(vec3(.05,.01,.10),vec3(.52,.08,.30),smoothstep(.10,.60,l)),vec3(1.,.86,.52),star); }`, `
  vec2 v=p-blow.xy; float r=length(v*vec2(.8,1.)); vec2 q=p+env*vec2(5.*sin(p.y*.022+T*1.9)+3.*sin(p.y*.05-T*2.7),4.*cos(p.x*.024+T*1.7)); float lo=smoothstep(760.,700.,p.y); q.y+=lo*env*spin;
  /* Each of the curls in the clouds turns round itself. */
  for(int i=0;i<5;i++){ vec2 m=i==0?vec2(600.,140.):i==1?vec2(140.,500.):i==2?vec2(560.,520.):i==3?vec2(300.,300.):vec2(330.,640.); vec2 d=q-m; float g=exp(-dot(d,d)/9000.)*env*1.1*sin(T*1.6+float(i)*1.9); q=m+vec2(d.x*cos(g)-d.y*sin(g),d.x*sin(g)+d.y*cos(g)); }
  float rough=34.*(ns(p*.02)-.5)+16.*(ns(vec2(p.x*.16,p.y*.02))-.5), edge=blow.z-r-rough; q-=normalize(v+.01)*44.*exp(-pow(edge/70.,2.))*hours.z; vec3 c=land(vec2(30.)+vec2(674.,842.)-abs(mod(q-vec2(30.),2.*vec2(674.,842.))-vec2(674.,842.)));
  /* The new hour comes in strokes of a scratching knife, from the wings outwards. */
  float cut_=edge+30.*(abs(fract((p.x*.7+p.y*.7)/13.)*2.-1.)-.5); vec3 o_=mix(hour(hours.x,c,p),hour(hours.y,c,p),smoothstep(-3.,3.,cut_)); o_=mix(o_,vec3(.98,.92,.72),smoothstep(26.,0.,abs(edge-10.))*step(.35,fract((p.x*.7+p.y*.7)/13.))*hours.z*.85); /* The black cracks in the sky: it is from them that the lightning comes. */ vec2 cu=(clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.); float crack=texture(M,cu).g, halo=textureLod(M,cu,3.5).g+.8*textureLod(M,cu,5.).g; o_=mix(o_,vec3(1.,.98,.86),bolt*smoothstep(.35,.6,crack)); o_+=vec3(.55,.62,.80)*bolt*(min(halo,1.)*.9+.16); return mix(c,o_,env);`, "vec3(.34,.24,.10)");
/** Up with the wings, and down: 1 is as high as they go, -1 as far as they come round. In between it beats them as it flies. */
const beat = (t: number, late = 0) => { const s = t - late, big = BEATS.reduce((v, a) => v + bump(s, a - .46, a - .12, a - .08, a + .05) - 1.1 * bump(s, a - .04, a + .14, a + .2, a + .62), 0), on = bump(t, 1.95, 2.25, 6.3, 6.6) * (1 - BEATS.reduce((v, a) => v + bump(t, a - .5, a - .3, a + .4, a + .6), 0)); return big + .62 * on * Math.sin((s - 2) * 9.4); };
const roar = (t: number) => bump(t, 1.62, 1.78, 2, 2.25) + bump(t, 4.5, 4.66, 5.2, 5.5) + bump(t, LAST - .12, LAST + .05, 7.6, 7.95), night = (t: number) => bump(t, 3.1, 3.45, LAST, LAST + .3), bolt = (t: number) => BOLTS.reduce((v, a) => v + bump(t, a, a + .05, a + .08, a + .42), 0);
const DRAGON = jointed("uniform float tone, flash; uniform vec3 hue;", "float l=dot(c.rgb,vec3(.3,.5,.2)); c.rgb=mix(c.rgb,c.rgb*hue,env); vec3 n_=mix(c.rgb*vec3(.46,.44,.70),c.rgb+vec3(.05,.10,.16),smoothstep(.42,.8,l)); c.rgb=mix(c.rgb,n_,tone); c.rgb+=(vec3(.34,.40,.50)*l+.03)*flash;", "", 5.2);
const FALL = bitsOf("float t_=(q.y+1.)*.5, x_=q.x-.05*sin(t_*3.1+k.y*6.)*(1.-t_), w_=t_<.93?.085*pow(t_/.93,1.6):.085*sqrt(max(0.,1.-pow((t_-.93)/.07,2.))), n_=.012*(ns(vec2(t_*26.,k.y*50.))-.5)*t_, e_=abs(x_)-w_-n_; a=step(e_,0.)*step(.02,t_); float s1=abs(x_-.135)-.016*sin(3.14*clamp((t_-.30)/.42,0.,1.)), s2=abs(x_+.14)-.014*sin(3.14*clamp((t_-.46)/.36,0.,1.)); a=max(a,max(step(s1,0.)*step(.30,t_)*step(t_,.72),step(s2,0.)*step(.46,t_)*step(t_,.82))); b=mix(c.rgb,vec3(1.,.99,.93),step(abs(x_),w_*.42)*step(.45,t_));");
/** Its face, which nothing flies over. */
const pose = (t: number, env: number) => {
  const f = flight(t), q = leans(t), b = env * beat(t), b2 = env * beat(t, .07), b3 = env * beat(t, .14), r = env * roar(t), idle = env * (1 - ease(t, 1.3, 1.6) + ease(t, 7.5, 8)), turn = (flight(t + .08)[3] - flight(t - .08)[3]) / .16, trail = env * Math.max(-1, Math.min(1, turn * .55));
  const holds: Record<string, Hold> = {
    wingUp: { r: .30 * b - .02 * idle * Math.sin(t * 2.1), bend: .34 * b3 - .10 * b, long: 1 - .10 * Math.abs(b2) }, wingLow: { r: -.34 * Math.max(0, b) - .24 * Math.min(0, b) + .02 * idle * Math.sin(t * 2.1), bend: -.36 * b3 + .10 * b, long: 1 - .10 * Math.abs(b2) },
    fan: { r: .10 * Math.max(0, b2) - .22 * Math.min(0, b2) - .12 * trail, bend: .16 * b3, wave: env * .05 }, tail: { r: .16 * b2 - .26 * trail, bend: -.30 * trail + .24 * b3, wave: env * .15 },
    arm1: { r: -.38 * b2 - .30 * r + env * .05 * Math.sin(t * 2.6) }, arm2: { r: .34 * b2 + .34 * r + env * .05 * Math.sin(t * 2.4 + 1) }, leg1: { r: -.30 * b3 + env * .08 * Math.sin(t * 3 + 2) }, leg2: { r: .34 * b3 + env * .08 * Math.sin(t * 2.8) },
    head: { r: .16 * r - .14 * b2 + .20 * trail + env * .035 * Math.sin(t * 2.3), dy: 0 }, jaw: { r: -.34 * r - env * .05 * (.5 + .5 * Math.sin(t * 2.3)) },
  };
  return { holds, bones: skeleton(BONES, "body", { x: mix(440, f[0], env), y: mix(470, f[1], env), s: mix(1, f[2], env), r: env * f[3], tilt: [mix(1, q[0], env), env * q[2], env * q[2] * .6, mix(1, q[1], env)] }, holds), size: mix(1, f[2], env) };
};
function stars(k: Kit, t: number, near: boolean, face: number[], size: number) {
  for (let i = 0; i < 150; i++) { const q = rnd(i * 3.7), r = rnd(i * 9.1 + 4), a = i < 10 ? 2 + i * .1 : 3.2 + 3.5 * ((i - 10) / 140), life = .62 + .35 * r, s = (t - a) / life; if (s <= 0 || s >= 1 || (i % 5 < 2) !== near) continue; const big = (near ? 100 : 58) + 90 * r * r, lean = -.72, x0 = 190 + 1180 * q, y0 = -70 - 90 * r, far = 1350 * s, x = x0 + Math.sin(lean) * far, y = y0 + Math.cos(lean) * far, d = Math.hypot(x - face[0], y - face[1]) - 62 * size - big * .8; k.bit(x, y, big * (d <= 0 ? 0 : Math.min(1, d / 40)), -lean, i % 4 ? .99 : .52, i % 4 ? .86 : .88, i % 4 ? .50 : .98, 1, 0, q); }
}

export const roaringMoonHours = young({
  end: END, top: 30, shots, quake: (t) => BEATS.reduce((s, a, i) => s + (i === 3 ? .4 : i === 1 ? .08 : .2) * bump(t, a, a + .05, a + .1, a + .45), 0), voice: 1005, bits: 1, programs: { land: LAND, him: DRAGON, fall: FALL },
  land: (t, env) => { let n = -1; BEATS.forEach((a, i) => { if (t >= a) n = i; }); const s = n < 0 ? 0 : t - BEATS[n], at = flight(n < 0 ? t : BEATS[n] + Math.min(s, .25)); return { hours: [Math.max(0, n), n < 0 ? 0 : (n + 1) % 4, n < 0 ? 0 : 1 - ease(s, .55, .95), 0], blow: [at[0] - 40 * at[2], at[1] - 40 * at[2], n < 0 ? -200 : -40 + 1250 * Math.pow(s, .85)], spin: 9 * Math.sin(t * 1.3), bolt: env * bolt(t) }; },
  draw: (k, t, { env, over }) => {
    const { bones, size } = pose(t, env), face = bones.where("head", [270, 385]), red = bump(t, 1.85, 2.15, 3.1, 3.4), rose = bump(t, 4.8, 5.1, LAST, LAST + .3), hue = [1 + .06 * red, 1 - .20 * red - .12 * rose, 1 - .22 * red + .10 * rose];
    over(); if (env > 0) { k.clear(); stars(k, t, false, face, size); k.bits(k.programs.fall); over(); }
    bones.draw(k, "him", ORDER, { T: t, env, tone: env * night(t) * (1 - .45 * rose), flash: env * bolt(t), hue });
    if (env > 0) { k.clear(); stars(k, t, true, face, size); k.bits(k.programs.fall); over(); }
  },
  score: ({ wind, thud, say }) => {
    BEATS.forEach((a, i) => { const last = i === 3, far = i === 1 ? .6 : 1; wind(a - .45, .4, { kind: "lowpass", tone: [[0, 200], [1, 420]], loud: [[.7, .35 * far]] }); thud(a, last ? 74 : 98 - 8 * i, 34, last ? .9 : .5, (last ? .95 : .7) * far); wind(a, last ? 1.5 : .95, { kind: "bandpass", q: .5, tone: [[0, 1100 - 180 * i], [1, 220]], loud: [[.08, (last ? .9 : .65) * far]], pan: [i % 2 ? .4 : -.4, i % 2 ? -.5 : .5] }); });
    for (let i = 0; i < 12; i++) { const a = 2.1 + i * .37, f = flight(a); if (BEATS.every((b) => Math.abs(a - b) > .35) && a < 6.5) wind(a, .3, { kind: "lowpass", tone: [[0, 240], [.4, 620], [1, 200]], loud: [[.35, .30 * f[2]]], pan: [f[0] / 367 - 1, f[0] / 367 - 1] }); }
    BOLTS.forEach((a) => { wind(a, 1.1, { kind: "lowpass", tone: [[0, 900], [.15, 260], [1, 90]], loud: [[.04, .55], [.3, .3], [.9, .04]] }); thud(a + .03, 70, 38, .7, .4); }); wind(4.4, .9, { kind: "bandpass", q: .5, tone: [[0, 300], [.5, 1000], [1, 260]], loud: [[.45, .6]], pan: [.6, -.7] });
    say(1005, 4.62, .8, .95); wind(3.3, 3.4, { kind: "lowpass", tone: [[0, 130], [1, 260]], loud: [[.6, .5]] }); say(1005, LAST + .1, .9, 1.05);
  },
});
