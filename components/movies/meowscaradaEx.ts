// Meowscarada ex, Paldea Evolved 256. Sprigatito (196) sleeps down among the flower pots, Floragato (197) sits on the branch over the wall, and this one stands in the crown of the tree: here it is one garden, one place above the other. A leaf comes loose from the cloak and falls all the way down, onto an ear. Up it goes, in petals: to the branch, and home, where the cloak opens and the flower bomb goes off.
// Every petal and every leaf is cut out of the three cards, and so is the flower bomb.
import { bump, clamp, ease, mix, path, rnd, type Kit, type Movie, type Sounds } from "./engine";
import { ART, frame, landOf, slow, roomier, quicker } from "./hand";
import { change, drawer, figuresOf, kick, piece, piecesOf, type Figure } from "./worlds";

const CARD = { w: 733, h: 1024 }, END = 13.5, SHEET = [2504, 1146], STEP = 750, WALL = STEP, POTS = 2 * STEP;
/* ---------- When ---------- */
const LOOSE = 1.05, LANDS = 2.75, WAKES = 3.35, JUMP = 3.95, FIRST = 4.26, BRANCH = 4.6, LEAP = 5.75, SECOND = 6.06, HOME = 6.42, OPENS = 6.46, THROW = 7.35, GONE = 7.85, BEHIND = 8.55, BOOM = 10.15;
/* ---------- Who: 0 Meowscarada, 1 Floragato, 2 Sprigatito, 3 the flower bomb ---------- */
const WHO: Figure[] = [{ sheet: [0, 0, 1070, 1146], part: [154, 171, 535, 573], foot: [400, 735] }, { sheet: [1076, 0, 466, 856], part: [395, 82, 233, 428], foot: [545, 505] }, { sheet: [1548, 0, 780, 634], part: [254, 223, 390, 317], foot: [450, 530] }, { sheet: [2334, 0, 170, 172], part: [130, 174, 85, 86], foot: [172, 217] }];
/* Where the first two are on their way: x, y, how large, how far round. */
const small = path([[0, 0, POTS, 1, 0], [JUMP - .04, 0, POTS + 4, 1, 0], [JUMP + .1, 10, POTS - 150, .98, .16], [FIRST, 40, POTS - 450, .8, .5], [FIRST + .1, 46, POTS - 540, .7, .62]]);
const middle = path([[FIRST - .1, -60, WALL + 210, .5, -.7], [FIRST, -48, WALL + 60, .66, -.5], [BRANCH - .1, -8, WALL - 38, .98, -.06], [BRANCH, 0, WALL, 1, 0], [LEAP - .04, 0, WALL + 3, 1, 0], [LEAP + .1, -14, WALL - 130, .98, -.14], [SECOND, -56, WALL - 420, .8, -.42], [SECOND + .1, -62, WALL - 500, .72, -.5]]);
const large = path([[0, 0, 0, 1, 0], [SECOND - .1, 0, 0, 1, 0], [SECOND - .099, 50, 330, .5, .5], [SECOND, 40, 210, .62, .34], [HOME - .1, 6, -34, .98, .04], [HOME, 0, 0, 1, 0], [END, 0, 0, 1, 0]]);

/* ---------- The camera: as if it stayed in the crown, and how far down it is ---------- */
const down = path([[0, 0], [1.3, 0], [2.62, POTS], [JUMP - .03, POTS], [FIRST, POTS - 440], [BRANCH + .02, WALL], [LEAP - .03, WALL], [SECOND, WALL - 420], [HOME + .02, 0], [END, 0]]);
const shots = (wide: number) => (wide < 1
  ? [[.95, 420, 430, 330], [1.35, 414, 450, 334], [2.65, 462, 420, 290], [WAKES, 462, 400, 256], [JUMP, 460, 400, 266], [FIRST, 470, 440, 330], [BRANCH, 500, 330, 296], [5.3, 496, 310, 262], [LEAP, 498, 320, 270], [SECOND, 470, 420, 332], [HOME, 420, 440, 334], [7.3, 414, 430, 322], [GONE, 372, 410, 326], [BEHIND, 384, 420, 318], [9.5, 340, 410, 332], [BOOM, 336, 420, 338], [11.5, 400, 440, 343]]
  : [[.95, 420, 322, 520], [1.35, 410, 372, 550], [2.65, 466, 400, 520], [WAKES, 464, 392, 430], [JUMP, 462, 396, 450], [FIRST, 466, 440, 620], [BRANCH, 480, 310, 510], [5.3, 484, 290, 440], [LEAP, 484, 300, 450], [SECOND, 460, 420, 630], [HOME, 400, 400, 620], [7.3, 400, 350, 560], [GONE, 380, 336, 590], [BEHIND, 392, 346, 570], [9.5, 368, 340, 620], [BOOM, 366, 336, 640], [11.5, 380, 360, 645]]);
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .03) : 0);
const quake = (t: number) => .3 * hit(t, BRANCH, 7) + .7 * hit(t, HOME, 5) + 1.1 * hit(t, BOOM, 4);

/* ---------- How it is drawn ---------- */
const LAND = landOf(CARD, 30, `uniform sampler2D O; uniform vec4 blast; uniform vec3 shade;
vec3 garden(vec2 p, float i){ vec2 q=p-vec2(0.,i*${STEP}.); if(i<.5) return texture(L,inLand(q)).rgb; vec2 u=clamp((q-30.)/vec2(674.,842.),.0015,.9985); return texture(O,vec2(u.x,(u.y+i-1.)*.5)).rgb; }
vec3 at(vec2 p){ float y=(p.y-872.+(fb(p*.021)-.5)*70.)/${STEP}., i=clamp(ceil(y),0.,2.), f=(y-floor(y))*${STEP}., s=min(f,${STEP}.-f); vec3 c=garden(p,i); if(open>.5&&s<26.&&y>-.2&&y<1.2){ float n=f<${STEP / 2}.?i-1.:i+1.; c=mix(c,garden(p,clamp(n,0.,2.)),.5-.5*smoothstep(0.,26.,s)); } return c; }
vec3 all_(vec2 p){ if(length(vel)<2.) return at(p); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int n=0;n<7;n++) c+=at(p+vel*((float(n)+.5+j*.8)/7.-.5)); return c/7.; }`, `
  /* What grows there moves with the wind. */
  vec2 q=p+env*(vec2(fb(p*.009+vec2(T*.5,0.)),fb(p*.009+vec2(5.,T*.5)))-.5)*vec2(14.,8.);
  vec2 g=p-blast.xy; float far=length(g)+(ns(p*.03)-.5)*40., w=blast.w*exp(-pow((far-blast.z)/38.,2.)); q-=g/max(far,1.)*w*26.;
  vec3 c=all_(q); c+=c*w*.3+vec3(1.,.9,.6)*w*.08;
  float sun=ns(vec2(p.x*.011+p.y*.004+T*.13,p.y*.006-T*.05)); c*=1.+env*(smoothstep(.45,.85,sun)*.22-.05);
  vec2 e=(p-shade.xy)/vec2(130.,22.); c*=1.-shade.z*exp(-dot(e,e)*1.6); return c;`, "vec3(.07,.11,.08)");
const BODY = figuresOf(SHEET, `
  float beat=sin(T*1.9)*live;
  if(who<.5){
    float up=smoothstep(735.,520.,g.y); 
    /* The cloak: rolled up at the shoulder, and thrown open; its ends come last. */
    float wing=smoothstep(372.,330.,g.x)*smoothstep(560.,480.,g.y), reach=clamp((350.-g.x)/200.,0.,1.); vec2 c=vec2(352.,340.);
    p=mix(p,c+(p-c)*vec2(mix(.34,1.,move.x),mix(.72,1.,move.x)),wing); p=turn(p,c,wing*(1.-move.x)*(-.9)*reach); p.y+=wing*reach*reach*(sin(T*2.3-g.x*.012)*9.*live-26.*move.z); p.x+=wing*reach*sin(T*1.9-g.y*.012)*4.*live;
    float tail=smoothstep(500.,545.,g.x)*smoothstep(400.,470.,g.y); p.x+=tail*smoothstep(400.,640.,g.y)*(sin(T*2.1+.8-g.y*.008)*8.*live+14.*move.z); p.y-=tail*18.*move.z*smoothstep(450.,640.,g.y);
    float hand=smoothstep(585.,625.,g.x)*smoothstep(430.,400.,g.y); p=turn(p,vec2(556.,372.),hand*(.05*sin(T*2.2)*live-.5*move.y));
    float head=smoothstep(350.,300.,g.y)*smoothstep(400.,430.,g.x); p=turn(p,vec2(505.,345.),head*(.022*sin(T*1.6+.5)*live-.08*move.y));
    p.x+=up*(sin(T*1.3)*3.*live); p.y-=up*(735.-g.y)*.005*beat;
  } else if(who<1.5){
    float up=smoothstep(505.,420.,g.y), head=smoothstep(262.,215.,g.y); p=turn(p,vec2(490.,250.),head*(.035*sin(T*1.8)*live+move.x)); 
    float scarf=smoothstep(520.,560.,g.x)*smoothstep(150.,180.,g.y)*smoothstep(290.,262.,g.y); p.y+=scarf*(sin(T*3.4-g.x*.04)*5.*live-10.*move.z); float tail=smoothstep(562.,592.,g.x)*smoothstep(280.,296.,g.y)*smoothstep(400.,370.,g.y); p=turn(p,vec2(566.,340.),tail*(.24*sin(T*2.7)*live-.4*move.z));
    p.y-=up*(505.-g.y)*.012*beat;
  } else if(who<2.5){
    /* It breathes in its sleep; one ear is awake. */
    p.y-=smoothstep(539.,470.,g.y)*(530.-g.y)*.028*sin(T*1.7)*live; float e1=spot(g,vec2(478.,262.),vec2(80.,72.)), e2=spot(g,vec2(604.,414.),vec2(62.,56.)); p=turn(p,vec2(470.,318.),e1*(.03*sin(T*2.2)*live+move.x)); p=turn(p,vec2(552.,400.),e2*(.04*sin(T*2.+1.)*live+move.y));
    float tail=smoothstep(372.,340.,g.x)*smoothstep(330.,360.,g.y)*smoothstep(470.,430.,g.y); p.x+=tail*sin(T*2.4)*3.*live;
  }`, `
  float sun=ns(vec2(w.x*.011+w.y*.004+T*.13,w.y*.006-T*.05)); b*=1.+live*(smoothstep(.45,.85,sun)*.18-.04);`);

/* ---------- What flies about: 0 to 3 yellow, 4 5 8 pink, 6 7 leaves, 9 10 pale, 11 blue ---------- */
const FLOWERS = [0, 4, 2, 8, 9, 5, 3, 10, 11], LEAVES = [6, 7, 6, 1, 6, 4], MIX = [6, 4, 0, 8, 6, 2, 10, 7, 5, 9];
/* The leaf that falls, down through all three gardens. */
const falling = path([[LOOSE, 214, 330, 20, 0, 0], [1.4, 270, 440, 22, .6, 1.4], [1.7, 420, 800, 24, -.4, 4], [2.1, 380, 1330, 24, .5, 8], [2.45, 500, POTS + 60, 23, -.5, 11], [LANDS, 486, POTS + 236, 20, .3, 12.566]]);
function flies(k: Kit, t: number, front: boolean, env: number, gone: number, open: number) {
  const { cam, res, programs } = k, [cx, cy, cw] = cam, tall = cw * res[1] / res[0]; k.clear();
  // Petals drift there all the time.
  for (let i = front ? 1 : 0; i < 38; i += 2) { const p = (t * (.09 + .07 * rnd(i)) + rnd(i + 1)) % 1, span = cw * 1.25, X = ((rnd(i + 2) * 1400 - cx * .8 + 50 * p) % span + span) % span - span / 2; piece(k, cx + X + Math.sin(t * 1.3 + i) * 14, cy + (p * 1.2 - .6) * tall, (4.5 + 6 * rnd(i + 5)) * (front ? 1.4 : 1), i + t * (rnd(i) - .5) * 2, t * (2 + 2 * rnd(i + 6)) + i, MIX[i % 10], Math.sin(p * Math.PI) * env * gone); }
  // The one, and some that go with it.
  if (front && t > LOOSE && t < JUMP + .3) { const [x, y, size, turn, over] = falling(t), off = Math.max(0, t - WAKES), on = t > LANDS ? 5 * Math.sin((t - LANDS) * 9) * Math.exp(-(t - LANDS) * 4) : 0; piece(k, x + 210 * slow(off, 2), y + on - 260 * slow(off, 3) + 330 * off * off, size * ease(t, LOOSE, LOOSE + .14), turn + off * 6, over + off * 9, 6, 1 - ease(off, .55, .85)); }
  if (t > 1.1 && t < 3.3) for (let i = front ? 1 : 0; i < 60; i += 2) { const born = 1.1 + .7 * rnd(i + 20), age = t - born, life = 1.15 + .5 * rnd(i + 21); if (age < 0 || age > life) continue; const p = age / life; piece(k, 60 + 620 * rnd(i + 22) + Math.sin(age * 4 + i) * 40, mix(160 + 420 * rnd(i + 23), 1500 + 640 * rnd(i + 24), ease(p, -.12, 1.08)), (9 + 13 * rnd(i + 26)) * (front ? 1.4 : .9), age * 3 + i, age * 8 + i, MIX[i % 10], ease(p, 0, .1) * (1 - ease(p, .82, 1))); }
  // Where one garden ends and the next begins it is thick with leaves, close to us.
  if (open) for (const y of [872, 872 + STEP]) for (let i = front ? 1 : 0; i < 130; i += 2) { const x = 20 + 700 * ((i + rnd(i + y)) / 130); piece(k, x + Math.sin(t * 2 + i) * 5, y - 4 + 104 * (rnd(i + y + 1) - .5), (15 + 17 * rnd(i + y + 2)) * (front ? 1.15 : 1), rnd(i + 3) * 6.28 + Math.sin(t * 2.6 + i) * .2, rnd(i + 4) * .9, i % 5 === 0 ? 7 : i % 9 === 0 ? 4 : 6, 1, .8 + .35 * rnd(i + 5)); }
  kick(k, t, JUMP - .02, 450, POTS + 525, 150, 13, 46, MIX, 500, front); change(k, t, FIRST, (u) => { const [x, y, s] = small(u); return [450 + x, y + 530 - 145 * s]; }, 130, 24, 190, FLOWERS, 700, front);
  kick(k, t, BRANCH - .01, 540, WALL + 505, 110, 12, 34, LEAVES, 900, front); kick(k, t, LEAP - .02, 540, WALL + 505, 110, 13, 40, MIX, 1100, front);
  change(k, t, SECOND, (u) => { const [x, y, s] = middle(u); return [545 + x, y + 505 - 200 * s]; }, 170, 26, 230, LEAVES.concat(FLOWERS), 1300, front);
  kick(k, t, HOME - .01, 400, 735, 170, 15, 40, LEAVES, 1500, front);
  // The cloak throws leaves as it opens.
  { const age = t - OPENS; if (age > 0 && age < 1.8) for (let i = front ? 1 : 0; i < 70; i += 2) { const life = .8 + rnd(i + 60); if (age > life) continue; const s = rnd(i + 61), a = Math.PI * (.86 + .5 * (rnd(i + 62) - .5)), d = (120 + 420 * rnd(i + 63)) * slow(age, 2.4); piece(k, mix(340, 170, s) + Math.cos(a) * d, mix(330, 400, s * s) + Math.sin(a) * d - 40 * age + 120 * age * age, (8 + 12 * rnd(i + 64)) * ease(age, 0, .1), i + age * 3, age * 7 + i, LEAVES[i % 6], 1 - ease(age / life, .7, 1)); } }
  // Gone: a puff of petals where it hung.
  { const age = t - GONE; if (age > 0 && age < 1.1) for (let i = front ? 1 : 0; i < 34; i += 2) { const life = .5 + .5 * rnd(i + 180); if (age > life) continue; const a = rnd(i + 181) * Math.PI * 2, d = (60 + 190 * rnd(i + 182)) * slow(age, 3.4); piece(k, 172 + Math.cos(a) * d, 217 + Math.sin(a) * d + 50 * age * age, (6 + 7 * rnd(i + 183)) * ease(age, 0, .06), i + age * 3, age * 8 + i, FLOWERS[i % 9], 1 - ease(age / life, .6, 1)); } }
  // It was behind us all the time: petals come past us on all sides, into the picture, and wind themselves up to the flower again.
  if (t > BEHIND && t < BOOM + .05) for (let i = front ? 1 : 0; i < 230; i += 2) {
    const born = BEHIND + .75 * rnd(i + 190), p = clamp((t - born) / (BOOM - .12 - born)); if (t < born || p >= 1) continue;
    const a0 = rnd(i + 191) * Math.PI * 2, in_ = ease(p, 0, 1), a = a0 + 3.4 * p * p + .8 * p, wide = .62 * Math.hypot(cw, tall) * (1 - in_) ** 1.15, X = mix(cx, 172, ease(p, .1, .85)) + Math.cos(a) * (wide + 34 * (1 - ease(p, .75, 1))), Y = mix(cy, 217, ease(p, .1, .85)) + Math.sin(a) * (wide * .8 + 34 * (1 - ease(p, .75, 1)));
    piece(k, X, Y, mix(front ? 40 : 30, 10, ease(p, 0, .7)) * (.7 + .5 * rnd(i + 192)), a + 1.57, t * (4 + 4 * rnd(i + 193)) + i, MIX[i % 10], ease(p, 0, .1) * (1 - ease(p, .93, 1)));
  }
  // The flower bomb goes off: a wreath of petals, and a rain of them.
  { const age = t - BOOM; if (age > 0 && age < 3.2) for (let i = front ? 1 : 0; i < 260; i += 2) { const ring = i < 90, life = ring ? .9 + .3 * rnd(i + 80) : 1.4 + 1.7 * rnd(i + 80); if (age > life) continue; const p = age / life, a = ring ? (i / 90) * Math.PI * 2 : rnd(i + 81) * Math.PI * 2, d = (ring ? 620 : 200 + 760 * rnd(i + 82)) * slow(age, 2.7); piece(k, 172 + Math.cos(a) * d + (ring ? 0 : Math.sin(age * 2.6 + i) * 14 * p), 217 + Math.sin(a) * d + (ring ? 0 : 60 * age * age + 20 * age), (ring ? 15 : 7 + 12 * rnd(i + 83)) * (front ? 1.2 : .95) * ease(age, 0, .08), a + 1.57 + age * 2 * (rnd(i) - .5), age * (3 + 4 * rnd(i + 84)) + i, FLOWERS[i % 9], (1 - ease(p, .7, 1)) * gone); } }
  k.set(programs.bits, { F: 5, open }); k.bits(programs.bits);
}

function paint(k: Kit, t: number) {
  const { gl, res, programs } = k, off = down(t)[0]; k.cam = [k.cam[0], k.cam[1] + off, k.cam[2]]; const cam = k.cam;
  const { env, vel, whole, ink, sheen } = frame(t, END, (u) => { const [x, y, w] = k.shot(u); return [x, y + down(u)[0], w]; }), open = t > 1.2 && t < HOME + .12 ? 1 : 0, gone = 1 - whole; gl.disable(gl.BLEND);
  const since = t - BOOM, sits = 1 - clamp((t - JUMP) / .12), lands = clamp((t - BRANCH + .1) / .1) * (1 - clamp((t - LEAP) / .12));
  k.quad(programs.land, { L: 0, M: 1, C: 2, O: 6, res, cam, T: t, env, vel, open, ink, whole, sheen, blast: [172, 217, since > 0 ? 20 + 620 * slow(since, 1.1) : -200, since > 0 ? ease(since, 0, .06) * (1 - ease(since, .4, 1.1)) : 0], shade: t < FIRST ? [450, POTS + 532, .4 * sits * open] : [540, WALL + 508, .28 * lands] });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  const draw = drawer(k, "body", WHO, { T: t, live: env, ink, open, alpha: gone });
  flies(k, t, false, env, gone, open);
  if (t < 2.4 || t > SECOND) {
    const [x, y, size, turn] = large(t), sit = bump(t, HOME - .01, HOME + .06, HOME + .1, HOME + .45), opened = t < 4 ? 1 : mix(.05, 1, ease(t, OPENS, OPENS + .36)) + .1 * bump(t, OPENS + .2, OPENS + .4, OPENS + .44, OPENS + .85), flick = bump(t, .95, 1.12, 1.16, 1.5) + bump(t, THROW - .22, THROW - .04, THROW, THROW + .4) + .8 * bump(t, GONE - .14, GONE - .02, GONE + .02, GONE + .35) - .7 * bump(t, BEHIND - .2, BEHIND, BEHIND + .5, BEHIND + .9) + 1.1 * bump(t, BOOM - .24, BOOM - .05, BOOM, BOOM + .45);
    draw(0, { pose: [x, y, size, turn], stretch: [1 + .05 * sit, 1 - .07 * sit], move: [opened, flick, bump(t, OPENS + .1, OPENS + .3, OPENS + .4, OPENS + 1) + .35 * bump(t, BEHIND, BEHIND + .3, BEHIND + .6, BEHIND + 1.1) + .9 * bump(t, BOOM, BOOM + .1, BOOM + .2, BOOM + .9), 0] });
    // The flower bomb: it hangs in the air where it is painted; on the way back it is thrown there.
    const far = t < 4 ? 1 : ease(t, THROW, GONE - .1), there = t < 4 ? 1 : ease(t, THROW - .3, THROW - .1) * (1 - ease(t, GONE - .05, GONE + .07)) + ease(t, BOOM - .5, BOOM - .1), burst = bump(t, BOOM - .1, BOOM, BOOM + .04, BOOM + .3);
    draw(3, { alpha: gone * (there > 0 ? 1 : 0), pose: [mix(648 - 172, 0, far), mix(330 - 217, 0, far) - 150 * Math.sin(far * Math.PI) + 4 * Math.sin(t * 1.9) * env, there * (1 + .5 * burst) * mix(.7, 1, far), t < 4 ? .12 * Math.sin(t * 1.4) * env : (1 - far) * -11 - 6.2832 * .5 * 0 + .12 * Math.sin(t * 1.4) * env], shine: [1, 1, .8, .7 * burst] });
  }
  if (t > 1.2 && t < 2.6 || t > FIRST && t < SECOND) { const [x, y, size, turn] = t < 4 ? [0, WALL, 1, 0] : middle(t), low = bump(t, BRANCH - .01, BRANCH + .06, BRANCH + .09, BRANCH + .4) + bump(t, LEAP - .22, LEAP - .06, LEAP - .03, LEAP + .04); draw(1, { pose: [x, y, size, turn], stretch: [1 + .07 * low, 1 - .1 * low], move: [.07 * bump(t, 4.95, 5.15, 5.35, 5.55) - .05 * low, 0, bump(t, BRANCH, BRANCH + .1, BRANCH + .14, BRANCH + .6), 0] }); }
  if (t > 1.6 && t < FIRST) { const [x, y, size, turn] = small(t), low = bump(t, JUMP - .26, JUMP - .07, JUMP - .03, JUMP + .05), stirs = bump(t, WAKES, WAKES + .1, JUMP - .3, JUMP - .1), ear = bump(t, LANDS, LANDS + .06, LANDS + .1, LANDS + .3) + bump(t, WAKES - .06, WAKES, WAKES + .06, WAKES + .24); draw(2, { pose: [x + 2.4 * Math.sin(t * 46) * stirs, y, size, turn], stretch: [1 + .08 * low, 1 - .12 * low], move: [.16 * ear, .1 * ear, 0, 0] }); }
  flies(k, t, true, env, gone, open);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  const rustle = (at: number, long: number, how: number) => { for (let i = 0; i < 9; i++) wind(at + rnd(i + at) * long, .1 + .1 * rnd(i + 3), { tone: [[0, 2600 + 1800 * rnd(i + 1)], [1, 1500]], loud: [[.2, how * (.5 + .5 * rnd(i + 2))]], q: .8 }); };
  wind(1, 2, { tone: [[0, 900], [.5, 1500], [1, 500]], loud: [[.3, .22], [.7, .26], [1, .03]], q: .5, pan: [-.3, .3] }); rustle(1.5, .8, .16); rustle(LANDS, .2, .14);
  say(906, WAKES + .05, .6, 1); rustle(JUMP - .05, .35, .3); thud(JUMP, 190, 90, .2, .35);
  for (const at of [FIRST, SECOND]) { rustle(at - .1, .5, .34); wind(at - .35, .85, { kind: "bandpass", tone: [[0, 380], [.45, 2200], [1, 600]], loud: [[.4, .34]], q: 1.2 }); }
  thud(BRANCH, 150, 70, .3, .5); rustle(BRANCH, .3, .26); say(907, BRANCH + .3, .6, 1); thud(LEAP, 170, 80, .22, .4);
  thud(HOME, 130, 48, .7, .8); wind(OPENS, .8, { deep: true, kind: "lowpass", tone: [[0, 300], [.3, 1300], [1, 260]], loud: [[.3, .9], [.8, .1]], pan: [.2, -.5] }); say(908, OPENS + .15, .85, 1);
  wind(THROW, .5, { kind: "bandpass", tone: [[0, 700], [.5, 1900], [1, 1100]], loud: [[.4, .3]], q: 1.6, pan: [.5, -.5] }); wind(GONE - .02, .3, { kind: "bandpass", tone: [[0, 2100], [1, 700]], loud: [[.1, .22]], q: 1.4, pan: [-.5, -.2] }); rustle(GONE, .3, .2); wind(BEHIND - .1, 1.7, { tone: [[0, 500], [.4, 1700], [1, 2600]], loud: [[.3, .34], [.8, .3], [1, .03]], q: .6, pan: [.8, -.5] }); rustle(BEHIND, 1.3, .24); say(908, BEHIND + .1, .45, 1.1); thud(BOOM, 120, 38, .8, .9); wind(BOOM, 1.4, { kind: "lowpass", tone: [[0, 2600], [.3, 900], [1, 260]], loud: [[.03, .9], [.4, .3]] }); rustle(BOOM, 1.4, .34);
}

/** Those who come first have cards of their own, so here they are quicker. */
export const meowscaradaEx: Movie = quicker(roomier({ end: END, card: CARD, art: ART, top: 122, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, flow: 6 }, voices: [906, 907, 908], net: [60, 64], programs: { land: LAND, body: BODY, bits: piecesOf(128, 8, [1024, 256]) }, paint, score }, 0.65), 1.25, 6.2, 1.2);
