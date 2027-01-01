// Duskull, Shrouded Fable 68. "Glaring at them with its bright red eye all the while." Its attack is called "Come and Get You". The lamp over it flickers and goes out, and in the dark there are only eyes: first far off in a window, then in three places at once, then right before us. And when the lamp burns again, it floats by the dustbin as if it had never been away.
import { bump, ease, mix, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.6, MID = [480, 372];
/** When the lamp burns: with every change it flickers. */
const SWITCH: [number, number][] = [[1.95, 0], [3.3, 1], [3.95, 0], [5.45, 1], [6, 0], [7.5, 1], [8.3, 0], [8.95, 1]];
const lamp = (t: number) => { let v = 1; for (const [a, to] of SWITCH) { if (t < a) break; const h = t - a; v = h < .07 ? mix(1 - to, to, h / .07) : h < .13 ? to : h < .18 ? mix(to, mix(1 - to, to, .35), (h - .13) / .05) : h < .25 ? mix(mix(1 - to, to, .35), to, (h - .18) / .07) : to; } return v; };
/** The windows of the house go out one after the other, and on again at the end. */
const LAND = landOf(CARD, 30, "uniform sampler2D F; uniform float lit, deep, blow; uniform vec2 rooms; float in4(vec2 p, vec4 r){ return step(r.x,p.x)*step(p.x,r.z)*step(r.y,p.y)*step(p.y,r.w); }", `
  float tree=smoothstep(480.,300.,p.y)*smoothstep(140.,220.,p.y)*smoothstep(205.,270.,p.x)*smoothstep(470.,400.,p.x); vec2 q=p; q.x+=tree*(2.5*sin(T*1.3+p.y*.01)*env+blow*7.*sin(T*5.+p.y*.02));
  vec3 a=land(q), n=texture(F,inLand(q)).rgb; float l=dot(n,vec3(.3,.5,.2)); vec3 night=n*vec3(.30,.34,.44)*(1.-.35*smoothstep(.5,.9,l)); float w=in4(p,vec4(56.,276.,106.,352.))*rooms.x+in4(p,vec4(56.,376.,106.,424.))*rooms.y; w*=smoothstep(.52,.66,n.b)*smoothstep(.45,.6,n.g); night=mix(night,n,clamp(w,0.,1.)); vec3 dark_=mix(n,night,deep); return mix(dark_,a,lit);`, "vec3(.16,.26,.46)");
const HIM: Shader = figureOf([360, 235, 237.69, 277.3], "uniform float only, lit, boo, blink;", `
  float flame=smoothstep(302.,245.,b.y); p.x+=flame*(5.*sin(T*3.1-b.y*.05)*env+boo*9.*sin(T*13.-b.y*.06)); p.y-=flame*boo*8.; float al=smoothstep(392.,374.,b.x)*smoothstep(380.,404.,b.y), ar=smoothstep(568.,584.,b.x)*smoothstep(380.,404.,b.y); p=turn(p,vec2(392.,400.),al*(.10*sin(T*2.3)*env+boo*(.55+.2*sin(T*16.)))); p=turn(p,vec2(570.,400.),-ar*(.10*sin(T*2.3+.6)*env+boo*(.55+.2*sin(T*16.))));
  float foot=smoothstep(478.,500.,b.y); p.x+=foot*3.*sin(T*2.7+b.x*.04)*env; float jaw=smoothstep(428.,452.,b.y)*(1.-foot)*smoothstep(400.,420.,b.x)*smoothstep(556.,536.,b.x); p.y+=jaw*boo*(6.+5.*sin(T*17.));`, `
  vec2 L_=(own-vec2(464.,390.))/vec2(15.,30.), R_=(own-vec2(498.,390.))/vec2(15.,30.); float near=min(length(L_),length(R_)), pink=smoothstep(.25,.45,c.r-c.g*.55)*smoothstep(1.15,.9,near); float shut=step(abs(own.y-390.),36.*(1.-blink)); vec3 deep=c.rgb*vec3(.20,.22,.34)+vec3(.006,.008,.03); vec3 body=mix(deep,c.rgb,lit); body=mix(body,mix(vec3(.02,.01,.05),c.rgb,shut),pink); body+=(1.-lit)*vec3(.34,.10,.20)*exp(-near*near*1.1)*.45*(1.-pink)*(1.-blink)*smoothstep(.02,.10,dot(c.rgb,vec3(.33)));
  c.rgb=body; c.a*=mix(1.,pink*shut,only);`);
/** Eyes in the dark: where, how large, from when until when. */
const EYES = [[81, 318, .42, 2.3, 3.15], [318, 330, .62, 4.25, 5.3], [505, 424, .5, 4.5, 5.2], [196, 768, .55, 4.75, 5.3]];
const blinks = (t: number, a: number, b: number) => Math.max(1 - ease(t, a, a + .1), ease(t, b - .1, b), bump(t, a + .45, a + .51, a + .54, a + .62));
function leaves(k: Kit, t: number, env: number) {
  k.clear(); const l = mix(.42, 1, lamp(t)), d = mix(1, l, env); [[561, 735, 39, 0], [392, 808, 46, 1]].forEach(([x, y, r, kind], i) => { const hop = (a: number, h: number) => { const g = (t - a) / .62; return g > 0 && g < 1 ? 4 * g * (1 - g) * h : 0; }, push = bump(t, 3.45 + i * .1, 3.75, 3.85, 4.4) - bump(t, 7.5, 7.75, 7.9, 8.6) * 1.4; fly(k, kind, x + env * push * 42 * (i ? -1 : 1), y - env * (hop(3.45 + i * .1, 30) + hop(7.5 + i * .06, 52) + hop(8.95 + i * .08, 14)), r, env * (push * .7 * (i ? -1 : 1) + .04 * Math.sin(t * 2 + i)), 1, 1, [d, d, mix(1, d, .8)]); });
}
const shots = (w: number) => (w < 1 ? [[.95, 452, 410, 384], [1.9, 440, 410, 384], [2.35, 250, 400, 384], [3.1, 250, 400, 384], [3.6, 346, 410, 384], [5.4, 346, 440, 384], [6.3, 400, 430, 384], [8.3, 400, 430, 384], [END - 2.05, 372, 440, 384]] : [[.95, 400, 372, 648], [1.9, 380, 372, 652], [2.6, 362, 370, 654], [4, 366, 400, 654], [4.75, 366, 462, 654], [5.3, 366, 470, 654], [6.3, 370, 402, 654], [8.3, 370, 400, 654], [END - 2.05, 366, 386, 654]]);

export const duskull2 = young({
  end: END, top: 30, shots, quake: (t) => { const g = t - 7.5; return g > 0 && g < .7 ? .35 * Math.exp(-g * 6) * ease(g, 0, .07) * (1 - ease(g, .35, .7)) : 0; }, voice: 355, bits: 2, more: { night: 6 }, programs: { land: LAND, him: HIM },
  land: (t, env) => ({ F: 6, lit: mix(1, lamp(t), env), deep: ease(t, 1.9, 2.15), blow: env * (bump(t, 3.4, 3.7, 3.9, 4.6) + bump(t, 7.5, 7.6, 7.9, 8.5)), rooms: [1 - ease(t, 2.02, 2.06) * (1 - ease(t, 9, 9.04)), 1 - ease(t, 2.14, 2.18) * (1 - ease(t, 9.12, 9.16))] }),
  draw: (k, t, { env, over, put }) => {
    leaves(k, t, env); put(); const l = mix(1, lamp(t), env), him = (x: number, y: number, size: number, more: Record<string, number>) => { over(); k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [x, y, size, 0], squash: [1, 1], face: 1, T: t, env, open: 0, alpha: 1, lit: l, boo: 0, blink: 0, only: 0, ...more }); };
    const float = env * 5 * Math.sin(t * 2.1);
    if (t < 2.28) him(MID[0], MID[1] + float, 1, { blink: bump(t, 1.35, 1.42, 1.45, 1.53) + ease(t, 2.16, 2.27) * (t < 2.28 ? 1 : 0), only: ease(t, 2.0, 2.08) });
    for (const [x, y, size, a, b] of EYES) if (t > a && t < b) him(x + 3 * Math.sin(t * 2 + a), y + 4 * Math.sin(t * 2.4 + a), size, { only: 1, blink: Math.min(1, blinks(t, a, b)) });
    if (t > 6.25 && t < 8.5) { const near = ease(t, 6.35, 7.4) ** 1.3, size = mix(.72, 1.34, near), boo = bump(t, 7.46, 7.56, 8.05, 8.3); him(mix(470, 400, near) + 5 * Math.sin(t * 1.9), mix(372, 408, near) + 6 * Math.sin(t * 2.3) - 10 * bump(t, 7.5, 7.58, 7.66, 7.9), size, { only: 1 - ease(t, 6.5, 7.3) + ease(t, 8.32, 8.4), boo, blink: Math.min(1, Math.max(1 - ease(t, 6.25, 6.36), bump(t, 6.8, 6.86, 6.89, 6.97), ease(t, 8.4, 8.5))) }); }
    if (t > 8.66) him(MID[0], MID[1] + float, 1, { only: 1 - ease(t, 8.93, 8.97), blink: Math.min(1, 1 - ease(t, 8.68, 8.78) + (t > 9 ? bump(t, 9.15, 9.21, 9.24, 9.32) * env : 0)) });
  },
  score: ({ wind, thud, say }) => {
    const click = (a: number, on: number) => { thud(a, on ? 900 : 620, on ? 700 : 380, .03, .22); thud(a + .14, 700, 520, .025, .12); thud(a + .2, on ? 950 : 560, 600, .03, .15); }, hum = (a: number, b: number) => wind(a, b - a, { kind: "bandpass", tone: [[0, 120], [1, 120]], loud: [[.08, .12], [.92, .12]], q: 8 }), glint = (a: number, f: number, how: number) => { thud(a, f, f * 1.012, .8, how); thud(a + .05, f * 1.19, f * 1.2, .7, how * .7); };
    SWITCH.forEach(([a, on]) => click(a, on)); hum(.9, 1.95); hum(3.35, 3.95); hum(5.5, 6); hum(7.55, 8.3); hum(9, 10.4); say(355, 1.15, .4, 1); [[1.95, 3.3], [3.95, 5.45], [6, 7.5]].forEach(([a, b], i) => wind(a, b - a, { kind: "lowpass", tone: [[0, 220], [.7, 420 + 160 * i], [1, 200]], loud: [[.3, .16 + .05 * i], [.85, .20 + .07 * i]] }));
    glint(2.34, 622, .09); [4.28, 4.53, 4.78].forEach((a, i) => glint(a, [622, 740, 880][i], .09)); glint(6.3, 523, .10); [6.55, 6.85, 7.15].forEach((a, i) => thud(a, 70, 48, .2, .3 + .12 * i)); wind(3.4, 1, { kind: "highpass", tone: [[0, 2600], [1, 3200]], loud: [[.4, .07]] }); say(355, 7.5, .7, 1.1); thud(7.5, 120, 44, .4, .6); wind(7.5, .9, { tone: [[0, 1500], [1, 400]], loud: [[.08, .3]], q: .7 }); glint(8.72, 622, .07); say(355, 9.25, .35, 1);
  },
});
