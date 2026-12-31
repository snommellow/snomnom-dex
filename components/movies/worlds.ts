// What the movies share that go through more than one picture: figures from one sheet, each on a net of its own, and small pieces cut out of the paintings that fly about.
import { BIT, ease, mix, NOISE, rnd, type Kit, type Shader } from "./engine";
import { slow } from "./hand";

/** One figure on the sheet: where it is there, which piece of its picture that is, and what it stands on. */
export interface Figure { sheet: number[]; part: number[]; foot: number[] }
/** Figures from one sheet. `bend` moves `p` (`g` is where it was painted, `who` says which one it is, `live` how much it moves by itself, `move` four numbers for its own use); `look` changes the colour `b` (with `a` how much of it is there) at `w`, where it is now. `open` figures may leave the card. `before` stands in front of the first shader. */
export const figuresOf = ([w, h]: number[], bend: string, look = "", more = "", before = ""): Shader => [`#version 300 es
in vec2 a; uniform vec2 res, foot, stretch; uniform vec3 cam; uniform vec4 sheet, part, pose, move; uniform float T, who, live; out vec2 u, w, own;
vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
float spot(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.35,length((p-c)/r)); }
${before}
void main(){ u=(sheet.xy+a*sheet.zw)/vec2(${w.toFixed(1)},${h.toFixed(1)}); vec2 p=part.xy+a*part.zw, g=p; own=p; ${bend}
  p-=foot; p*=stretch*pose.z; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+foot+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H, M; uniform float alpha, T, who, live, open, ink; uniform vec4 move, shine;
${NOISE}
${more}
void main(){ if(open<.5&&(w.x<30.||w.x>704.||w.y<30.||w.y>872.)) discard; vec4 c=texture(H,u); float a=c.a*alpha; if(a<.004) discard; vec3 b=c.rgb;
  /* The writing is printed over everybody. */ a*=1.-texture(M,(w-30.)/vec2(674.,842.)).r*smoothstep(0.,.05,ink*1.12-w.y/1024.-.035*ns(w*.05))*(1.-open); ${look} b=mix(b,b+(shine.rgb-b)*.9,shine.a); o=vec4(b,a); }`];
/** Pieces of the paintings: cells of `size` dots, `across` in a row, in the file at unit F. The kind of a bit is its cell; the last number of a bit is how far it is turned over (cos), below 0 from behind. `more`: kinds from 50 on, drawn by the shader. With `hides`, kinds from 20 on are the same pieces behind whoever is in the picture (mask: green is what is behind). */
export const piecesOf = (size: number, across: number, [w, h]: number[], more = "", hides = false, before = ""): Shader => [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D F, M; uniform float open; ${before} ${NOISE}
void main(){ if(open<.5&&(w.x<30.||w.x>704.||w.y<30.||w.y>872.)) discard; float i=floor(k.x+.5)${hides ? ", hid=1.; if(i>19.5&&i<49.5){ i-=20.; hid=texture(M,(w-30.)/vec2(674.,842.)).g; }" : ", hid=1.;"}
  if(i<49.5){ float f=max(abs(k.y),.14); vec2 z=vec2(q.x/f*(k.y<0.?-1.:1.),q.y); if(abs(z.x)>1.) discard; vec2 at=(vec2(mod(i,${across}.),floor(i/${across}.))+.5+z*.485)*${size}.; vec4 t=texture(F,at/vec2(${w}.,${h}.)); o=vec4(t.rgb*c.rgb*(k.y<0.?.88:1.),1.)*t.a*c.a*hid; }
  else { float a=0., r=length(q); vec3 b=c.rgb; ${more} o=vec4(b,1.)*a*c.a; } }`];
export type Draw = (who: number, more?: object) => void;
/** Draws one of `all` where it was painted, unless told otherwise. */
export const drawer = (k: Kit, program: string, all: Figure[], how: object): Draw => (who, more) => k.net(k.programs[program], { H: 3, M: 1, ink: 0, res: k.res, cam: k.cam, pose: [0, 0, 1, 0], stretch: [1, 1], move: [0, 0, 0, 0], shine: [1, 1, 1, 0], live: 1, alpha: 1, open: 0, who, ...all[who], ...how, ...more });
/** The family's places, side by side in the file at unit O: `place(0.,q)` is the card's own, 1 and 2 are theirs, all of them where they were painted. */
export const PLACES = `uniform sampler2D O; vec3 place(float i, vec2 q){ if(i<.5) return land(q); vec2 u=clamp((q-30.)/vec2(674.,842.),.0015,.9985); return texture(O,vec2((u.x+i-1.)*.5,u.y)).rgb; }`;
/** One piece in the air: `over` is how far it has turned over. */
export const piece = (k: Kit, x: number, y: number, size: number, turn: number, over: number, kind: number, a: number, light = 1) => k.bit(x, y, size, turn, light, light, light, a, kind, Math.abs(Math.cos(over)) < .05 ? .05 : Math.cos(over));
/** Pieces close round somebody who becomes somebody else at `at`, and burst. `where` is the middle of it, `r` how large it is. */
export function change(k: Kit, t: number, at: number, where: (t: number) => number[], r: number, size: number, n: number, kinds: number[], seed: number, front: boolean, alpha = 1) {
  const age = t - at; if (age < -.34 || age > 2) return;
  const [X, Y] = where(Math.min(t, at)), near = ease(age, -.34, -.06);
  for (let i = front ? 1 : 0; i < n; i += 2) {
    const a = rnd(i + seed) * Math.PI * 2, kind = kinds[i % kinds.length], s = size * (.7 + .6 * rnd(i + seed + 2)), own = Math.sqrt(rnd(i + seed + 1));
    if (age < 0) { const b = a + age * 9, d = mix(2.4, .86 * own, near) * r; piece(k, X + Math.cos(b) * d, Y + Math.sin(b) * d, s * near, b + 1.2, age * 12 + i, kind, near * alpha); continue; }
    const life = .55 + 1.1 * rnd(i + seed + 3); if (age > life) continue;
    const p = age / life, d = .86 * own * r + (260 + 720 * rnd(i + seed + 4)) * slow(age, 3.4); piece(k, X + Math.cos(a) * d, Y + Math.sin(a) * d + 90 * age * age - 40 * age, s * (1 - .35 * p), a + 1.2 + age * 3 * (rnd(i) - .5), age * (5 + 6 * rnd(i + 5)) + i, kind, (1 - ease(p, .75, 1)) * alpha);
  }
}
/** Out to the sides and up from the ground, where somebody takes off or lands. */
export function kick(k: Kit, t: number, at: number, x: number, y: number, wide: number, size: number, n: number, kinds: number[], seed: number, front: boolean) {
  const age = t - at; if (age < 0 || age > 1.7) return;
  for (let i = front ? 1 : 0; i < n; i += 2) { const life = .6 + rnd(i + seed); if (age > life) continue; const p = age / life, side = rnd(i + seed + 1) * 2 - 1, v = 200 + 420 * rnd(i + seed + 2); piece(k, x + side * wide * .55 + side * wide * 3.2 * slow(age, 3), y - v * slow(age, 2.6) + 190 * age * age, size * (.6 + .7 * rnd(i + seed + 3)) * ease(age, 0, .08), i + age * 3 * side, age * 8 + i, kinds[i % kinds.length], 1 - ease(p, .7, 1)); }
}
/** A painting that is one piece: `limbs` bend what is near them, less and less further off, and the edge of the picture stays where it is. For `bend` in `figuresOf`, after the glsl of the limbs. */
export const softly = (joints: number, far = 2.1) => `float beside(vec2 b){ float k=9.; for(int i=1;i<${joints};i++){ if(R[i].w<=0.) continue; vec2 a=R[i-1].xy, d=R[i].xy-a; float f=clamp(dot(b-a,d)/dot(d,d),0.,1.); k=min(k,length(b-a-d*f)/mix(R[i-1].z,R[i].z,f)); } vec2 e=min(b-30.,vec2(704.,872.)-b); return smoothstep(${far.toFixed(2)},1.,k)*smoothstep(0.,46.,min(e.x,e.y)); }`;
/** The card's own painting, whole, laid over everything while who is in it stands exactly where it was painted: so a movie begins and ends as the card, whatever crosses the figure there. It is at unit F (or O), as large as the land. */
export const laidOver = ([vertex, fragment]: Shader, unit = "F"): Shader => [vertex, fragment.replace("uniform sampler2D H", `uniform sampler2D ${unit}`).replace("texture(H", `texture(${unit}`)];
export const WHOLE: Figure = { sheet: [0, 0, 1348, 1684], part: [30, 30, 674, 842], foot: [367, 451] };
