// Snom, Paradox Drive 75. New snow falls until the trails are gone and everybody is under it. Then they come out again far away, and eat their way back through it: each leaves exactly the trail that is painted on the card, and stops exactly where it was painted.
// The field, the trails and the Snoms are the painting itself, taken apart.
import { BIT, bump, clamp, ease, mix, NOISE, path, rnd, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { frame, soften } from "./hand";

const CARD = { w: 733, h: 1024 }, ART = { x0: 30, y0: 30, x1: 703, y1: 990 }, END = 11.6;
const SNOW = 1.35, UNDER = 2.05, HOP = 7.62;
/** They jump one after the other, from the nearest to the farthest. */
const JUMPS = [.66, .54, .32, 0, 0];
type Who = "A" | "B" | "C" | "D" | "E";
/** Where each goes, worked out together with the picture that says when each bit of the trails is eaten. */
const WAYS: Record<Who, number[][]> = {A:[[3.5,368.0,120.0],[3.625,373.4,121.7],[3.75,377.9,125.3],[3.875,377.7,131.4],[4.0,377.0,137.9],[4.125,372.7,143.1],[4.25,366.3,146.3],[4.375,359.5,148.9],[4.5,352.6,151.7],[4.625,345.6,155.0],[4.75,338.5,158.1],[4.875,331.0,161.1],[5.0,323.4,164.1],[5.125,315.5,166.8],[5.25,307.4,169.4],[5.375,299.1,171.7],[5.5,290.7,174.2],[5.625,282.2,176.9],[5.75,273.5,179.7],[5.875,264.8,182.8],[6.0,256.1,186.4],[6.125,247.7,191.2],[6.25,239.7,197.1],[6.375,232.2,204.1],[6.5,225.0,212.0]],B:[[3.1,497.0,119.0],[3.258,497.0,128.3],[3.417,493.4,137.7],[3.575,486.1,146.0],[3.733,477.3,153.7],[3.892,466.4,159.7],[4.05,454.9,165.4],[4.208,444.4,173.8],[4.367,435.7,185.3],[4.525,434.3,200.2],[4.683,443.5,214.3],[4.842,457.5,225.1],[5.0,474.6,232.2],[5.158,492.1,239.3],[5.317,508.1,250.1],[5.475,522.7,263.7],[5.633,531.8,282.0],[5.792,535.7,303.4],[5.95,532.3,325.8],[6.108,520.7,346.8],[6.267,505.7,366.7],[6.425,487.3,385.0],[6.583,468.0,403.5],[6.742,447.2,422.0],[6.9,425.0,440.0]],C:[[3.8,689.0,128.0],[3.917,688.9,134.4],[4.033,688.6,141.1],[4.15,688.0,148.2],[4.267,685.5,155.4],[4.383,680.8,161.8],[4.5,674.9,167.7],[4.617,668.2,173.1],[4.733,660.7,178.0],[4.85,652.4,181.9],[4.967,643.5,185.0],[5.083,634.4,187.7],[5.2,625.1,190.3],[5.317,615.7,193.2],[5.433,606.3,196.8],[5.55,597.3,201.6],[5.667,588.3,207.0],[5.783,579.6,213.5],[5.9,572.7,222.2],[6.017,572.0,233.9],[6.133,572.0,246.0],[6.25,572.4,258.5],[6.367,581.2,267.6],[6.483,593.2,272.9],[6.6,606.0,276.0]],D:[[5.2,-60.0,585.0],[5.275,-53.4,588.9],[5.35,-46.9,592.9],[5.425,-40.4,597.0],[5.5,-33.8,601.1],[5.575,-27.3,605.2],[5.65,-20.8,609.5],[5.725,-14.3,613.7],[5.8,-7.7,618.0],[5.875,-1.1,622.3],[5.95,5.3,626.8],[6.025,11.6,631.6],[6.1,17.6,636.8],[6.175,23.4,642.2],[6.25,29.0,647.9],[6.325,34.6,653.7],[6.4,40.0,659.7],[6.475,45.3,665.8],[6.55,50.6,672.0],[6.625,55.7,678.4],[6.7,60.8,684.8],[6.775,65.8,691.4],[6.85,70.7,698.1],[6.925,75.4,705.0],[7.0,80.0,712.0]],E:[[4.3,800.0,435.0],[4.462,768.3,446.2],[4.625,736.3,458.6],[4.787,704.1,472.2],[4.95,671.8,486.8],[5.112,639.7,502.8],[5.275,607.8,520.5],[5.438,577.1,541.2],[5.6,548.8,566.2],[5.762,540.2,603.1],[5.925,559.2,635.1],[6.087,583.9,667.0],[6.25,562.2,701.5],[6.412,525.3,722.6],[6.575,486.0,740.8],[6.737,445.6,757.8],[6.9,405.5,776.8],[7.062,366.2,798.9],[7.225,332.1,830.1],[7.387,304.8,869.2],[7.55,284.2,914.3],[7.712,270.7,963.9],[7.875,265.7,1017.3],[8.037,263.2,1072.8],[8.2,262.0,1130.0]]};
/** On the sheet (x, y, w, h), and on the card. */
const BOX: Record<string, number[]> = {D:[4,4,624,609,0,681,208,203],B:[640,4,525,432,322,391,175,144],A:[640,440,267,240,171,186,89,80],C:[910,440,306,255,566,228,102,85],shade:[4,620,570,490,60,645,285,245]};
const SHEET = [1220, 1120], WHO: Who[] = ["A", "C", "B", "D", "E"], way = Object.fromEntries(WHO.map((n) => [n, path(WAYS[n])])) as Record<Who, (t: number) => number[]>;
const large = path([[105, 26], [227, 82], [270, 94], [465, 152], [770, 205], [1000, 262], [1200, 300]]), sizeAt = (y: number) => large(y)[0];
const first = (n: Who) => WAYS[n][0][0], last = (n: Who) => WAYS[n][24][0];

/* ---------- The camera ---------- */
const shots = (wide: number) => (wide < 1
  ? soften([[.95, 142, 760, 226], [1.55, 160, 742, 250], [2.5, 330, 560, 420], [3.05, 455, 250, 250], [3.8, 460, 250, 240], [5.1, 500, 330, 300], [6.2, 440, 430, 350], [7.1, 330, 640, 440], [7.7, 300, 600, 444], [8.5, 380, 500, 444], [9.8, 372, 510, 444]], .3)
  : soften([[.95, 160, 782, 376], [1.55, 178, 768, 400], [2.5, 330, 420, 640], [3.05, 455, 190, 350], [3.8, 450, 200, 340], [5.1, 480, 310, 460], [6.2, 440, 440, 540], [7.1, 368, 690, 673], [7.65, 366, 675, 673], [8.5, 366, 385, 673], [9.8, 366, 405, 673]], .3));
const hit = (t: number, at: number, how: number) => (t > at ? Math.exp(-(t - at) * how) * ease(t, at, at + .05) : 0);
const quake = (t: number) => .16 * bump(t, 6.6, 7.3, 7.5, 8) * Math.abs(Math.sin(t * 9)) + .18 * hit(t, HOP + .46, 7);

/* ---------- How it is drawn ---------- */
const IN = `const vec4 ART=vec4(30.,30.,703.,990.); vec2 uv(vec2 p){ return clamp(p,ART.xy+.5,ART.zw-.5)/vec2(733.,1024.); }`;
const LAND: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, F, M, O, C; uniform vec2 res, vel; uniform vec3 cam; uniform float veil, T, env, ink, whole, sheen, still, fresh, glint, wave;
${NOISE}
${IN}
vec3 one(vec2 q){
  vec3 c=texture(L,uv(q)).rgb, f=texture(F,uv(q)).rgb; vec4 m=texture(M,uv(q)); float k=texture(O,uv(q)).r, was=m.b*9.;
  /* A trail is there once it has been eaten; and the old ones fill up again, from the edges in. */
  float eaten=smoothstep(.02,.12,T-was-.07*(ns(q*.09)-.5)), old=1.-smoothstep(0.,.3,fresh*1.3-.75*ns(q*.022)-.25*ns(q*.09)); c=mix(c,f,k*max(eaten,old));
  return mix(c,f,still);
}
vec3 scene(vec2 q){ if(length(vel)<3.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<4;i++) c+=one(q+vel*((float(i)+.5+j*.8)/4.-.5)); return c/4.; }
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(366.5,512.), u=p/(h*2.); float d=box(p-h,h,33.), on=smoothstep(px,-px,d); vec3 c=vec3(0.);
  if(on>0.){
    float art=step(ART.x,p.x)*step(p.x,ART.z)*step(ART.y,p.y)*step(p.y,ART.w); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p); /* The light goes over the crystals: only where the painting is blue. */
      float blue=smoothstep(.06,.4,a.b-a.r), b=(p.x*.5+p.y*.86-glint)/46.; a+=blue*vec3(.26,.2,.12)*exp(-b*b)*(.7+.6*ns(p*.12)); float r=(length(p-vec2(100.,860.))-wave)/44.; a+=blue*vec3(.42,.36,.24)*exp(-r*r);
      a+=((h1(floor(p*2.6))-.5)*.022)*env; float written=texture(M,uv(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05)); print=mix(a,print,max(written,whole)); }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.4+.1)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen); c=print;
  }
  if(on<1.){ vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(F,g,6.5).rgb*.5+textureLod(F,g+vec2(.05,.03),6.5).rgb*.5; z=mix(vec3(.05,.09,.16),z*.36,.75); float under=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*under; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on); }
  o=vec4(c,mix(veil,1.,on));
}`];
/* One of them, or its shadow. It is squeezed and stretched from the ground up; `deep` is how far it is in the snow, and whatever is below the ground is not seen. */
const SNOM: Shader = [`#version 300 es
in vec2 a; uniform vec2 res, foot, squash; uniform vec3 cam; uniform vec4 sheet, part, pose; uniform float T, env, chew, deep, own; out vec2 u, w, l;
void main(){ u=(sheet.xy+a*sheet.zw)/vec2(${SHEET[0]}.,${SHEET[1]}.); vec2 p=part.xy+a*part.zw; l=a;
  /* The spikes wobble a little after everything it does, the mouth goes while it eats. */
  float up=1.-a.y; p.x+=own*up*up*part.z*(.012*sin(T*3.1+a.x*4.)*env+.02*chew*sin(T*21.)); p.y+=own*smoothstep(.55,1.,a.y)*part.w*.028*chew*(.5+.5*sin(T*21.));
  p=(p-foot)*squash*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, l; out vec4 o; uniform sampler2D H, M; uniform float alpha, line, hide, lit, own;
${NOISE}
${IN}
void main(){ if(w.x<30.||w.x>703.||w.y<30.||w.y>990.) discard; vec4 c=texture(H,u); float a=c.a*alpha; if(own>.5) a*=smoothstep(1.2,-1.2,w.y-line-3.*sin(w.x*.21)-2.*ns(vec2(w.x*.12,3.))); if(hide>.5) a*=1.-texture(M,uv(w)).g; if(a<.004) discard; o=vec4(c.rgb+lit*vec3(.1,.09,.06)*smoothstep(.25,.6,c.b-c.r+.25),a); }`];
/* 0 snow, 1 a crumb of it, 2 the stars that are painted on the crystals. */
const BITS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; void main(){ if(w.x<30.||w.x>703.||w.y<30.||w.y>990.) discard; float r=length(q), a; vec3 b=c.rgb;
  if(k.x<.5){ a=1.-smoothstep(1.-k.y,1.,r); b=mix(vec3(1.),c.rgb,smoothstep(.3,.95,r)); }
  else if(k.x<1.5){ float e=r*(1.+.16*sin(atan(q.y,q.x)*3.+k.y*9.)); a=1.-smoothstep(.8,.95,e); b=mix(mix(vec3(1.),vec3(.72,.88,1.),smoothstep(-.1,.7,q.y)),vec3(.3,.58,.9),smoothstep(.66,.84,e)); }
  else { vec2 s=abs(q); a=clamp(1.2-(s.x*s.y*60.+max(s.x,s.y)*1.15),0.,1.); }
  o=vec4(b,1.)*a*c.a; }`];

/* ---------- What each of them does ---------- */
interface Pose { x: number; y: number; k: number; r: number; sx: number; sy: number; deep: number; chew: number; up: number; seen: boolean }
function pose(n: Who, t: number, env: number): Pose {
  const box = BOX[n === "E" ? "B" : n], fx = box[4] + box[6] / 2, fy = box[5] + box[7] * .93, i = WHO.indexOf(n), end = WAYS[n][24], home = { x: fx, y: fy };
  if (t < first(n) - .5) { // Still where it was painted, and then under the snow.
    const deep = ease(t, SNOW + .25 + i * .06, UNDER + .3 + i * .06), eats = bump(t, .75, .95, 1.35, 1.6), breath = Math.sin(t * 2.6 + i) * env, shiver = bump(t, SNOW + .1, SNOW + .3, UNDER, UNDER + .3) * Math.sin(t * 40);
    return { ...home, x: home.x + shiver * .8, k: 1, r: .02 * breath * eats, sx: 1 - .012 * breath + .05 * deep, sy: 1 + .018 * breath - .06 * deep, deep, chew: eats, up: 0, seen: n !== "E" && deep < 1 };
  }
  const [x, y] = way[n](t), whole = sizeAt(end[2]), k = n === "E" ? sizeAt(y) / box[6] : sizeAt(y) / whole, off = n === "E" ? [0, box[7] * k * .3] : [(fx - end[1]) * k, (fy - end[2]) * k];
  const go = clamp((t - first(n)) / (last(n) - first(n))), moving = bump(t, first(n) + .02, first(n) + .3, last(n) - .3, last(n) + .1), step = (t - first(n)) * (n === "E" ? 8.5 : 9.5) + i, ahead = way[n](t + .08), turn = clamp((ahead[0] - x) / (k * 60), -1, 1);
  const deep = 1 - ease(t, first(n) - .35, first(n) + .08), pop = hit(t, first(n) + .02, 7) * Math.sin((t - first(n)) * 26), rest = hit(t, last(n), 5) * Math.sin((t - last(n)) * 17);
  // They all jump at the end, one after the other.
  const at = HOP + JUMPS[i], air = clamp((t - at) / .46), up = go >= 1 && n !== "E" ? 4 * air * (1 - air) : 0, crouch = n === "E" ? 0 : bump(t, at - .16, at - .02, at, at + .06) + .9 * bump(t, at + .44, at + .5, at + .5, at + .72), breath = Math.sin(t * 2.6 + i) * env * (1 - moving);
  return { x: x + off[0], y: y + off[1], k, r: moving * (.05 * Math.sin(step * .5) - .07 * turn), sx: 1 - .055 * moving * Math.sin(step) - .012 * breath - .06 * pop - .03 * rest + .1 * crouch - .05 * up, sy: 1 + .085 * moving * Math.sin(step) + .018 * breath + .1 * pop + .05 * rest - .15 * crouch + .08 * up, deep: n === "D" || n === "E" ? 0 : deep, chew: moving, up: up * 34 * (box[6] / 205), seen: t > first(n) - .35 && (n !== "E" || go < 1) };
}

/** Where its foot is on the way. */
const footOf = (n: Who, t: number) => { const [x, y] = way[n](t), box = BOX[n === "E" ? "B" : n], end = WAYS[n][24], k = sizeAt(y) / (n === "E" ? box[6] : sizeAt(end[2])); return n === "E" ? [x, y + box[7] * k * .3, k * box[6] / 205] : [x + (box[4] + box[6] / 2 - end[1]) * k, y + (box[5] + box[7] * .93 - end[2]) * k, k * box[6] / 205]; };

function paint(k: Kit, t: number) {
  const { gl, res, cam, programs } = k, { env, vel, whole, ink, sheen } = frame(t, END, k.shot);
  const still = Math.max(1 - ease(t, .34, .56), ease(t, 9.3, 9.65)), live = still < 1;
  gl.disable(gl.BLEND);
  k.quad(programs.land, { L: 0, M: 1, C: 2, F: 5, O: 6, res, cam, T: t, env, vel, ink, whole, sheen, still, fresh: ease(t, SNOW, UNDER + .45), glint: t > 2.2 && t < 4 ? -120 + 900 * ease(t, 2.2, 3.7) : -900, wave: t > HOP + .4 ? 20 + 1150 * ease(t, HOP + .4, HOP + 1.9) : -900 });
  gl.enable(gl.BLEND); if (whole >= 1) return;
  if (live) {
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    const all = WHO.map((n) => ({ n, p: pose(n, t, env) })).filter((it) => it.p.seen).sort((a, b) => a.p.y - b.p.y), gone = 1 - still;
    for (const { n, p } of all) {
      const box = BOX[n === "E" ? "B" : n], b = BOX.shade, d = BOX.D, foot = [box[4] + box[6] / 2, box[5] + box[7] * .93], hide = (n === "B" && p.y < 345) || n === "E" ? 1 : 0, f = p.k * box[6] / d[6], df = [d[4] + d[6] / 2, d[5] + d[7] * .93], line = p.y + box[7] * p.k * .075;
      const how = { H: 3, M: 1, res, cam, T: t, env, hide };
      k.net(programs.snom, { ...how, sheet: b.slice(0, 4), part: b.slice(4), foot: df, pose: [p.x + p.up * .3 + (n === "D" ? 0 : .11 * box[6] * p.k), p.y + p.up * .12, f * (1 - p.up * .004), p.r * .3], squash: [p.sx, n === "D" ? 1 : n === "C" ? .86 : .74], own: 0, chew: 0, alpha: gone * (1 - p.deep) * (1 - p.up * .008), line: 9999, lit: 0 });
      k.net(programs.snom, { ...how, sheet: box.slice(0, 4), part: box.slice(4), foot, pose: [p.x, p.y - p.up + p.deep * box[7] * p.k * 1.04, p.k, p.r], squash: [p.sx, p.sy], own: 1, chew: p.chew, alpha: gone, line: p.deep > 0 ? line : 9999, lit: hit(t, HOP + .5, 3) });
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  k.clear(); const tall = cam[2] * res[1] / res[0], big = cam[2] / 520;
  // What each of them throws up while it eats: always from where it was a moment ago.
  WHO.forEach((n, w) => { for (let i = 0; i < 26; i++) { const life = .34 + .3 * rnd(i + w * 40), age = (t - first(n) + rnd(i + w * 31) * life) % life, born = t - age; if (born < first(n) - .1 || born > last(n) - .1) continue;
    const [x, y, z] = footOf(n, born), side = rnd(i + w * 17) < .5 ? -1 : 1, v = 60 + 150 * rnd(i + 3 + w), p = age / life; if (n === "B" && y < 290 || (n === "E" && (x > 560 && y > 600))) continue; k.bit(x + side * (46 + 34 * rnd(i + 6) + v * age * 1.2) * z, y + (4 - 300 * age * (1 - age / life * .9) * rnd(i + 9)) * z, (4 + 8 * rnd(i + 5)) * z, i + t * 3, 1, 1, 1, 1 - ease(p, .7, 1), 1, rnd(i)); } });
  // Out of the snow it comes with a puff, and all of them land in one.
  WHO.forEach((n, w) => { for (const [at, how] of [[n === "D" || n === "E" ? 99 : first(n) - .12, 1.3], [n === "E" ? 99 : HOP + JUMPS[w] + .46, .8], [n === "E" ? 99 : UNDER + .1 + w * .06, .6]]) { const age = t - at; if (age < 0 || age > .7) continue; const p = pose(n, t, env), z = p.k * BOX[n === "E" ? "B" : n][6] / 205; for (let i = 0; i < 18; i++) { const a = Math.PI * (1 + rnd(i + w * 9)), v = (90 + 150 * rnd(i + 2)) * how; k.bit(p.x + Math.cos(a) * (62 + v * age) * z, p.y + (Math.sin(a) * v * age * 1.2 + 330 * age * age) * z, (5 + 9 * rnd(i + 7)) * z, i, 1, 1, 1, 1 - ease(age, .4, .7), 1, rnd(i)); } } });
  const falls = bump(t, 1.05, 1.7, 2.3, 3.2), little = .22 * env;
  for (let i = 0; i < 260; i++) { const some = i < 60 ? Math.max(falls, little) : falls; if (some < .01) continue; const near = .5 + 1.5 * rnd(i + 3), fall = (t * (.2 + .2 * near) + rnd(i)) % 1; k.bit(cam[0] + ((rnd(i + 1) + .05 * Math.sin(t * 1.4 + i)) % 1 - .5) * cam[2] * 1.15 - (fall - .5) * 40 * big, cam[1] + (fall - .5) * tall * 1.1, near * 3.4 * big, 0, .62, .82, .98, some * .95, 0, .35 + .4 * rnd(i + 8)); }
  // The stars of the crystals.
  const STARS = [[54, 135], [385, 730], [640, 688], [540, 918], [585, 945], [435, 940], [92, 465], [345, 268], [625, 640], [240, 120], [578, 92], [130, 380], [420, 200]];
  STARS.forEach(([x, y], i) => { const s = Math.max(0, Math.sin(t * 2.2 + i * 2.4)) ** 6 * .8 * env + hit(t, HOP + .5 + y * .0002 + rnd(i) * .5, 3); if (s > .02) k.bit(x, y, (9 + 9 * s) * (y > 500 ? 1.4 : 1), 0, 1, 1, 1, Math.min(1, s) * (1 - whole), 2, 0); });
  k.set(programs.bits, {}); k.bits(programs.bits);
}

/** What is heard, and when. */
function score({ wind, thud, say }: Sounds) {
  // Its teeth in the snow: short, dry, never a note.
  const bite = (at: number, how: number, seed: number, pan = 0) => wind(at, .07 + .03 * rnd(seed), { kind: "bandpass", tone: [[0, 1500 + 900 * rnd(seed)], [1, 700]], loud: [[.12, how], [.5, how * .5]], q: 1.6, pan: [pan, pan] });
  for (let i = 0; i < 5; i++) bite(.8 + i * .15, .34, i); say(872, .72, .5, 1.05);
  wind(SNOW - .3, 2.6, { kind: "bandpass", tone: [[0, 420], [.4, 900], [1, 360]], loud: [[.4, .3], [.7, .2]], q: .8, pan: [-.4, .4] }); wind(UNDER, .6, { deep: true, kind: "lowpass", tone: [[0, 400], [1, 120]], loud: [[.2, .5]] });
  WHO.forEach((n, w) => { const long = last(n) - first(n), pan = [-.4, .5, .1, -.7, .3][w], how = [.1, .12, .24, .26, .3][w]; if (n !== "E" && n !== "D") { wind(first(n) - .1, .28, { kind: "highpass", tone: [[0, 1800], [1, 900]], loud: [[.1, how * 2], [.5, how * .6]], pan: [pan, pan] }); } for (let s = 0; s * .165 < long; s++) bite(first(n) + s * .165, how * (.5 + .5 * s * .165 / long), s + w * 50, pan); });
  say(872, 3.15, .4, 1.25); say(872, HOP - .05, .75, 1.1); [0, .32, .54, .66].forEach((d, i) => { thud(HOP + d + .46, 90 + i * 14, 50, .2, .3 - i * .05); bite(HOP + d + .46, .3 - i * .04, i + 300); });
  wind(HOP + .45, 1.6, { tone: [[0, 6200], [.5, 4200], [1, 2600]], loud: [[.15, .14], [.6, .06]] });
}

export const snomTrails: Movie = { end: END, card: CARD, art: ART, top: 30, shots, quake, files: { land: 0, when: 1, card: 2, snoms: 3, full: 5, trail: 6 }, voices: [872], net: [14, 14], programs: { land: LAND, snom: SNOM, bits: BITS }, paint, score };
