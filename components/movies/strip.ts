// Three cards by one artist that are one long painting side by side: the camera goes along all of it, and whoever grows up on the way goes behind what is painted in front.
import { mix, type Kit, type Program, type Shader } from "./engine";
import { landOf } from "./hand";
import type { Pose } from "./poses";

/** How wide the painting on each card is. The first of the three begins two of them to the left. */
export const WIDE = 674;
/** Venusaur's three cards: 44 of the painting are on none of them. */
export const FAR = 717.85;
/** Where a figure is on the sheet, which place of its card its corner is, and how large it is there. */
export interface Cell { part: [number, number, number, number]; at: [number, number]; s: number }
/** Its joints, given as places on its card. */
export const rigOf = ({ part, at, s }: Cell, ways: [number, number, number][][]): Pose => ({ part, ways: ways.map((w) => w.map(([x, y, r]) => [part[0] + (x - at[0]) * s, part[1] + (y - at[1]) * s, r * s])) });
/** The three places in a row. `scroll` is how far along they are pushed; the first two are in the file at unit O, and how much of them stands in front is its alpha (from a half on). */
export const ROW = `uniform sampler2D O; uniform float scroll, rush;
uniform float each; vec2 rowAt(float x, float y){ return vec2(clamp((x+2.*each-30.)/(2.*each),.0008,.9992),clamp((y-30.)/842.,.0015,.9985)); }
vec3 one(vec2 q){ float x=q.x+scroll, h=smoothstep(27.,33.,x); vec3 c=vec3(0.); if(h>0.) c=texture(L,inLand(vec2(x,q.y))).rgb; if(h<1.) c=mix(texture(O,rowAt(x,q.y)).rgb,c,h); return c; }
vec3 row(vec2 q){ vec2 v=vel+vec2(rush,0.); if(length(v)<2.) return one(q); vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<9;i++) c+=one(q+v*((float(i)+.5+j*.8)/9.-.5)); return c/9.; }`;
export const rowLand = (card: { w: number; h: number }, more: string, scene: string, round: string): Shader => landOf(card, 30, `${ROW}
${more}`, scene, round);
/** For the look of a figure: what stands in front of it hides it. */
export const BEHIND = `uniform sampler2D M, O; uniform float scroll, seat, each;
float before(vec2 w){ float x=w.x+scroll; vec2 v=(w-30.)/vec2(674.,842.); float a=texture(M,vec2(max(.012,(x-30.)/674.),v.y)).g, b=max(0.,texture(O,vec2(clamp((x+2.*each-30.)/(2.*each),.0008,.9945),v.y)).a*2.-1.); return mix(b,a,smoothstep(22.,38.,x)); }`;
/** A line of up to 14 points with one long picture laid along it, whose end keeps its shape. `from`: corner and size on the sheet at F; `long` how long it is there on the card, `tip` how much of that is the end. */
const POINTS = 14;
export const rope = ([w, h]: number[], [x, y, W, H]: number[], long: number, tip: number, wide: number): Shader => [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; uniform float far, thick; out vec2 u, w;
void main(){ float f=a.x*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4);
  float s=a.x*far, end=far-s, at=end<${tip.toFixed(1)}?${long.toFixed(1)}-end:20.+s/max(far-${tip.toFixed(1)},1.)*${(long - tip - 20).toFixed(1)}; u=vec2(${x}.+at*${(W / long).toFixed(4)},${y}.+a.y*${H}.)/vec2(${w}.,${h}.); p+=vec2(-d.y,d.x)*(a.y-.5)*${wide.toFixed(1)}*thick; w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; ${BEHIND}
void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; o=vec4(c.rgb,c.a*(1.-seat*before(w))); }`];
/** Lays it along `way`, in as many even steps as the shader wants. */
export function layRope(k: Kit, it: Program, way: number[][], how: Record<string, number | number[]>) {
  const long = [0]; for (let i = 1; i < way.length; i++) long.push(long[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const far = long[long.length - 1], V: number[] = []; for (let n = 0, i = 1; n < POINTS; n++) { const s = (far * n) / (POINTS - 1); while (i < way.length - 1 && long[i] < s) i++; const p = (s - long[i - 1]) / Math.max(1e-3, long[i] - long[i - 1]); V.push(mix(way[i - 1][0], way[i][0], p), mix(way[i - 1][1], way[i][1], p), 0, 0); }
  k.net(it, { F: 5, M: 1, O: 6, res: k.res, cam: k.cam, "V[0]": V, far, thick: 1, seat: 1, ...how });
}
