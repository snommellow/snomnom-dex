// Feebas, Surging Sparks 198. "It is the shabbiest Pokémon of all." Down among the stems it is dark, and nobody sees it. A single ray of light goes about in the pond: Feebas swims after it, and it has moved on; after it again, and it goes out. So Feebas lets itself sink. And then the light comes to it. In it one sees what nobody had seen: every one of those brown scales is gold.
// The ray lies as the rays in the painting do, from the upper right to the lower left.
import { bump, ease, mix, path, rnd, type Kit, type Shader } from "./engine";
import { figureOf, landOf } from "./hand";
import { CARD, fly, young } from "./young";

const END = 11.6, MID = [262, 425], FOUND = 5.95, LOOP = 6.9;
/** Where it swims, and the way it looks (1 is right). */
const swim = path([[0, 262, 425], [1, 262, 425], [1.9, 258, 432], [2.35, 262, 436], [3, 440, 540], [3.3, 470, 556], [3.55, 468, 552], [4.15, 262, 360], [4.45, 214, 326], [4.9, 212, 340], [5.9, 250, 440], [LOOP - .25, 262, 436], [LOOP, 290, 430], [LOOP + 1.25, 290, 430], [LOOP + 1.7, 262, 425], [END, 262, 425]]);
const faces = (t: number) => 1 - 2 * ease(t, 3.5, 3.78) + 2 * ease(t, 4.95, 5.25);
/** Once round, for joy. */
const round = (t: number) => { const p = Math.min(1, Math.max(0, (t - LOOP) / 1.25)); return Math.PI * 2 * (p * p * (3 - 2 * p) * .55 + p * .45); };
const where = (t: number) => { const [x, y] = swim(t), a = round(t); return [x + 84 * Math.sin(a), y - 74 * (1 - Math.cos(a)) * .95]; };
/** The ray: where it lies (along the line across all rays), how wide, how bright. */
const ray = (t: number) => t < FOUND - .35 ? [path([[1.5, 860], [2, 800], [2.9, 742], [3.25, 720], [3.75, 420], [4.15, 330], [4.6, 200], [5, 120]])(t)[0], 52, ease(t, 1.7, 2.2) * (1 - ease(t, 4.2, 4.6))] : [486, mix(34, 1100, ease(t, FOUND + .7, FOUND + 2.9) ** 2), ease(t, FOUND - .3, FOUND + .5)];
const night = (t: number) => ease(t, .95, 1.75) * (1 - ease(t, FOUND + 1.5, FOUND + 2.9));
const gold = (t: number) => ease(t, FOUND + .2, FOUND + 1.15) * (1 - ease(t, 8.5, 9.35));
const GLSL = `uniform vec4 beam; uniform float dark_, warm; /* where, half as wide, how bright */
float lit(vec2 p){ float d=abs((p.x+p.y)*.7071-beam.x+7.*sin(p.y*.006)); return beam.z*(smoothstep(beam.y+9.,beam.y-9.,d)*.72+smoothstep(beam.y*.62+7.,beam.y*.62-7.,d)*.28); }`;
const LAND = landOf(CARD, 30, `${GLSL} uniform vec4 fish;`, `
  vec2 d=p-fish.xy; float push=exp(-dot(d,d)/(135.*135.)); vec2 q=p; float hang=smoothstep(30.,200.,p.y)*smoothstep(872.,700.,p.y)*smoothstep(30.,80.,p.x)*smoothstep(704.,650.,p.x); q.x+=hang*(5.*sin(T*1.1+p.y*.008+p.x*.004)*env-push*fish.z*20.); q.y+=hang*2.*sin(T*1.4+p.x*.01)*env-push*fish.w*9.;
  vec3 c=land(q); float l=dot(c,vec3(.3,.55,.15)), s=lit(p); vec3 deep=mix(vec3(l),c,.7)*vec3(.16,.21,.20)+vec3(.004,.012,.012), bright=c*vec3(1.10,1.06,.92)+c*c*.35+vec3(.055,.045,.01);
  vec3 o=mix(mix(c,deep,dark_),bright,min(1.,s)*max(dark_,warm*.55)); return o;`, "vec3(.07,.10,.07)", false);
const HIM: Shader = figureOf([86.5, 258.1, 320.4, 336.9], `uniform float wag, beat, droop, fin; ${GLSL} uniform float shine;`, `
  float back=smoothstep(262.,120.,b.x); p=turn(p,vec2(210.,470.),back*back*(wag*sin(T*beat+b.x*.012))); p.x+=back*back*14.*cos(T*beat+.8)*wag*2.; float top=smoothstep(372.,300.,b.y)*smoothstep(230.,200.,b.x); p=turn(p,vec2(214.,368.),top*(.08*sin(T*2.3)*env+droop));
  float f_=round_(b,vec2(330.,500.),vec2(52.,58.)); p=turn(p,vec2(338.,478.),f_*(.30*sin(T*beat*1.3)*fin)); p.y+=sin(b.x*.02+T*2.)*1.5*env;`, `
  float s=min(1.,lit(w)), l=dot(c.rgb,vec3(.3,.55,.15)); vec3 day=c.rgb, deep=mix(vec3(l),day,.7)*vec3(.20,.26,.27), up_=day*1.06+day*day*.16;
  /* Its scales in the light: the yellow of the buds and the pale gold of the rays, where it is brown. */
  float brown=smoothstep(-.01,.07,day.r-day.b)*smoothstep(.36,.26,day.r-day.g)*smoothstep(1.08,.97,length((own-vec2(303.,426.))/vec2(110.,97.))), wave_=smoothstep(0.,.16,shine*1.35-(own.x*-.55+own.y*.3+130.)/420.), rim=exp(-pow((shine*1.35-.10-(own.x*-.55+own.y*.3+130.)/420.)/.055,2.)); vec3 au=mix(vec3(.50,.30,.06),vec3(1.,.83,.34),smoothstep(.10,.62,l)); au=mix(au,vec3(1.,.97,.74),smoothstep(.60,.84,l));
  float glint=smoothstep(.70,.92,ns(own*.30+vec2(T*1.6,-T*.9)))*brown*.7; vec3 g=mix(day*1.1,au,brown*.86)+vec3(.30,.26,.12)*glint; g+=vec3(.5,.42,.2)*rim*brown;
  c.rgb=mix(mix(day,deep,dark_),up_,s*max(dark_,warm*.5)); c.rgb=mix(c.rgb,g,wave_*step(.001,shine));`);

const shots = (wide: number) => (wide < 1
  ? [[.95, 264, 430, 384], [2.3, 272, 440, 384], [3.3, 420, 470, 384], [4.4, 252, 410, 384], [5.8, 262, 440, 384], [6.7, 270, 420, 384], [7.6, 284, 400, 384], [8.6, 284, 420, 384], [END - 2, 366, 446, 384]]
  : [[.95, 350, 430, 600], [2.3, 360, 440, 620], [3.3, 374, 500, 640], [4.4, 356, 380, 640], [5.8, 340, 430, 580], [6.7, 340, 420, 590], [7.15, 352, 338, 640], [7.7, 356, 350, 654], [8.5, 360, 410, 654], [END - 2, 366, 430, 654]]);
/** What floats in the water, seen where the light falls; and when Feebas shines, it goes round with it. */
function motes(k: Kit, t: number, front: boolean) {
  k.clear(); const [b, w, s] = ray(t), n = night(t), [fx, fy] = where(t), g = gold(t);
  for (let i = front ? 1 : 0; i < 150; i += 2) { const x = 30 + ((674 * rnd(i) + 9 * t * (rnd(i + 1) - .2) + 12 * Math.sin(t * .7 + i)) % 674 + 674) % 674, y = 30 + ((842 * rnd(i + 2) - t * (7 + 12 * rnd(i + 3))) % 842 + 842) % 842, d = Math.abs((x + y) * .7071 - b), on = s * (1 - ease(d, w - 6, w + 8)) * Math.max(n, .5 * bump(t, 6.5, 7.2, 8.4, 9.2)); fly(k, 0, x, y, (1.6 + 2.6 * rnd(i + 4) ** 2) * (front ? 1.3 : 1), 0, on * ease(t, 1.6, 2.2) * (1 - ease(t, 8.6, 9.3)) * (.55 + .45 * Math.sin(t * 2 + i)), 1, [1.45, 1.5, 1.25]); }
  for (let i = front ? 1 : 0; i < 130; i += 2) { const at = FOUND + .55 + 2.1 * rnd(i + 300), life = 1 + .7 * rnd(i + 301), h = t - at; if (h < 0 || h > life) continue; const [ax, ay] = where(at), a = rnd(i + 302) * 6.283, r = 70 + 70 * rnd(i + 303) + 60 * h, x = mix(ax, fx, .25) + Math.cos(a + h * 1.6) * r * 1.15, y = mix(ay, fy, .25) + Math.sin(a + h * 1.6) * r - 26 * h * h; fly(k, 0, x, y, (2.2 + 4.2 * rnd(i + 304) ** 2) * Math.sin(Math.min(1, h / life) * Math.PI), 0, Math.max(g, .2), 1, [1.95, 1.62, .78]); }
  if (front) for (let i = 0; i < 12; i++) { const h = t - FOUND - .9 - 1.6 * rnd(i + 500); if (h < 0 || h > 2) continue; fly(k, 1, 60 + 600 * rnd(i + 501) + 20 * Math.sin(h * 2 + i), 700 - 130 * h - 260 * rnd(i + 502), 11 + 6 * rnd(i + 503), h * 1.6 + i, ease(h, 0, .3) * (1 - ease(h, 1.5, 2)), Math.cos(h * 2.4 + i)); }
}

export const feebas2 = young({
  end: END, top: 30, shots, quake: () => 0, voice: 349, bits: 2, programs: { land: LAND, him: HIM },
  land: (t, env) => { const [x, y] = where(t), [u, v] = where(t - .06), [b, w, s] = ray(t); return { beam: [b, w, s * env, 0], dark_: night(t) * env, warm: gold(t) * env, fish: [x, y, env * Math.max(-1, Math.min(1, (x - u) / 26)), env * Math.max(-1, Math.min(1, (y - v) / 26))] }; },
  draw: (k, t, { env, over, put }) => {
    motes(k, t, false); put(); over(); const [x, y] = where(t), [u, v] = where(t - .05), fast = Math.min(1, Math.hypot(x - u, y - v) / 16), [b, w, s] = ray(t), f = faces(t), sad = bump(t, 4.6, 5.1, 5.9, 6.25), a = round(t), tilt = t > LOOP && t < LOOP + 1.25 ? 0 : Math.max(-.4, Math.min(.4, (y - v) * .035 * Math.sign(f)));
    k.net(k.programs.him, { H: 3, M: 1, res: k.res, cam: k.cam, mid: MID, pose: [mix(MID[0], x, env), mix(MID[1], y, env) + 3 * Math.sin(t * 1.8) * env, 1, env * (tilt + sad * .16 - .10 * bump(t, FOUND, FOUND + .4, FOUND + .6, LOOP)) - (t > LOOP && t < LOOP + 1.25 ? a : 0)], squash: [Math.max(.16, Math.abs(f)), 1], face: f < 0 ? -1 : 1, T: t, env, open: 0, alpha: 1, beam: [b, w, s * env, 0], dark_: night(t) * env, warm: gold(t) * env, shine: t < 8.3 ? 1.2 * ease(t, FOUND + .2, FOUND + 1.2) : 1.2 * (1 - ease(t, 8.3, 9.3)), wag: env * (.10 + .24 * fast + .10 * bump(t, FOUND + .9, FOUND + 1.1, 8.2, 8.8) - .05 * sad), beat: 9, droop: env * (.22 * sad - .12 * fast), fin: env * (.6 + .6 * fast) });
    motes(k, t, true); put();
  },
  score: ({ wind, thud, say }) => {
    const bell = (at: number, high: number, how: number) => { thud(at, high, high * .998, .9, how); thud(at, high * 2.01, high * 2, .5, how * .3); }, blub = (at: number, how: number) => thud(at, 240 + 160 * rnd(at), 420 + 260 * rnd(at + 1), .08, how);
    wind(.9, 5.2, { deep: true, kind: "lowpass", tone: [[0, 260], [.5, 180], [1, 260]], loud: [[.2, .4], [.8, .34]] }); bell(2, 784, .07); [2.5, 3.6].forEach((a) => wind(a, .9, { kind: "lowpass", tone: [[0, 300], [.5, 850], [1, 300]], loud: [[.45, .32]] })); for (let i = 0; i < 9; i++) blub(2.5 + i * .23, .09); say(349, 3.25, .3, 1); bell(4.35, 392, .06); say(349, 5, .35, .86);
    [523, 659, 784, 1047, 1319].forEach((f, i) => bell(FOUND + i * .17, f, .08)); wind(FOUND - .2, 3.2, { kind: "lowpass", tone: [[0, 250], [.5, 1300], [1, 300]], loud: [[.5, .36]] }); say(349, LOOP - .35, .6, 1.12); wind(LOOP, 1.3, { kind: "lowpass", tone: [[0, 500], [.5, 1500], [1, 400]], loud: [[.45, .4]] }); for (let i = 0; i < 14; i++) blub(LOOP + .1 + i * .1, .1); [1047, 1319, 1568].forEach((f, i) => bell(7.6 + i * .2, f, .05));
  },
});
