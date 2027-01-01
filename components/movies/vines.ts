// The vines of Bulbasaur and Ivysaur: each is cut off its card, pulled straight and laid along the line it was painted on. At rest it lies exactly where it was; to swing, it bends piece by piece and keeps its length.
import { mix, type Shader } from "./engine";

export const LEFT: [number, number][] = [[300.2, 383.9], [278.9, 387.5], [259.0, 395.5], [239.9, 405.4], [221.1, 415.9], [202.8, 427.3], [184.1, 437.9], [163.9, 445.3], [142.6, 446.7], [124.0, 436.5], [114.6, 417.4], [113.0, 396.0], [115.5, 374.6], [120.8, 353.8], [128.6, 333.7], [138.7, 314.7], [151.3, 297.3], [165.5, 281.1], [180.9, 266.1], [197.5, 252.4], [214.8, 239.5], [233.0, 228.1], [251.9, 217.7], [267.9, 203.8], [287.1, 194.1], [305.9, 183.6], [326.1, 176.2], [346.0, 168.0]];
export const RIGHT: [number, number][] = [[479.3, 439.7], [483.2, 458.0], [494.8, 472.1], [512.6, 467.8], [526.9, 455.8], [537.4, 440.4], [545.4, 423.4], [551.7, 405.8], [556.9, 387.8], [561.7, 369.7], [565.1, 351.3], [567.3, 332.7], [568.6, 314.0], [569.3, 295.3], [570.2, 276.6], [571.6, 257.9], [574.1, 239.3], [579.3, 221.4], [586.9, 204.3], [597.3, 188.7], [609.8, 174.7], [624.4, 163.2], [636.1, 149.4], [654.3, 149.4], [663.2, 165.0], [655.5, 181.9], [647.8, 199.0], [640.0, 216.0]];
export const EDGE: [number, number][] = [[759.2, 322.9], [744.6, 328.7], [730.0, 334.5], [715.3, 340.3], [701.4, 347.4], [687.3, 354.3], [673.2, 361.1], [659.6, 369.0], [646.8, 378.1], [635.2, 388.6], [624.9, 400.5], [617.1, 414.1], [611.9, 428.9], [609.4, 444.4], [609.2, 460.1], [611.8, 475.5], [618.0, 489.9], [626.5, 503.2], [636.8, 515.0], [648.3, 525.7], [660.8, 535.2], [673.8, 544.1], [687.2, 552.2], [700.7, 560.1], [714.0, 568.3], [728.6, 574.0], [743.3, 579.6], [758.0, 585.2]];
export const BACK: [number, number][] = [[-30.0, 331.4], [-18.2, 331.4], [-6.4, 331.5], [5.4, 331.5], [17.1, 331.5], [28.9, 331.4], [40.7, 330.5], [52.4, 329.7], [64.2, 329.2], [76.0, 329.3], [87.8, 329.4], [99.6, 329.7], [111.3, 330.4], [123.1, 331.4], [134.8, 332.8], [146.4, 334.6], [158.0, 336.8], [169.6, 338.9], [181.0, 341.9], [192.4, 344.6], [204.0, 346.9], [215.6, 349.0], [227.2, 351.0], [238.8, 353.0], [250.5, 354.9], [262.1, 356.9], [273.7, 358.7], [285.4, 360.4]];
export const LOOP: [number, number][] = [[470.0, 372.0], [508.8, 361.9], [516.8, 324.5], [491.7, 293.1], [462.3, 265.5], [450.9, 227.0], [455.2, 187.2], [481.2, 156.9], [520.1, 149.1], [554.1, 169.5], [573.9, 204.6], [579.6, 244.4], [573.5, 284.3], [562.8, 323.3], [551.1, 362.1], [542.5, 401.6], [542.0, 442.0], [554.7, 480.0], [589.2, 498.1], [626.4, 483.5], [654.7, 454.8], [675.6, 420.2], [693.4, 383.9], [700.8, 344.2], [702.4, 303.8], [698.0, 263.7], [672.0, 233.5], [634.0, 220.0]];

const POINTS = 28;
/** Of `rows` strips one below the other at F this is the number `row`; `half` of it is how far it reaches to each side. A light can run along it. */
export const vineOf = (row: number, rows: number, half = 26): Shader => [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 V[${POINTS}]; out vec2 u, w;
void main(){ float f=a.y*${POINTS - 1}., n=min(floor(f),${POINTS - 2}.), t=f-n; int i=int(n); vec2 p1=V[i].xy, p2=V[i+1].xy, p0=i>0?V[i-1].xy:p1*2.-p2, p3=i<${POINTS - 2}?V[i+2].xy:p2*2.-p1;
  vec2 p=.5*(2.*p1+(p2-p0)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(3.*p1-p0-3.*p2+p3)*t*t*t), d=normalize(.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*t+3.*(3.*p1-p0-3.*p2+p3)*t*t)+1e-4);
  u=vec2(a.y,a.x); p+=vec2(-d.y,d.x)*(a.x-.5)*${(half * 2).toFixed(1)}; w=p; vec2 z=(p-cam.xy)/cam.z*2.; gl_Position=vec4(z.x,-z.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float night; uniform vec4 pulse;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; vec4 c=texture(F,vec2(u.x*.9988+.0006,(${row}.+clamp(u.y,.02,.98))/${rows}.)); if(c.a<.01) discard; float l=dot(c.rgb,vec3(.3,.55,.15)); vec3 deep=mix(c.rgb*vec3(.26,.32,.40),c.rgb,smoothstep(.55,.85,l)); c.rgb=mix(c.rgb,deep,night);
  float g=pulse.y*exp(-pow((u.x-pulse.x)/pulse.z,2.)); c.rgb=mix(c.rgb,mix(vec3(.98,.90,.40),vec3(1.,1.,.86),g)*(.55+.6*l+.35*g),min(1.,g)); o=c; }`];
/** Where it lies now: its beginning is carried along by `by`, and every piece turned by `bend` (0 is its beginning, 1 its end). */
export function swing(rest: [number, number][], by: number[], bend: (f: number) => number): number[][] {
  const out = [[rest[0][0] + by[0], rest[0][1] + by[1]]];
  for (let i = 1; i < POINTS; i++) { const a = bend((i - .5) / (POINTS - 1)), x = rest[i][0] - rest[i - 1][0], y = rest[i][1] - rest[i - 1][1], [X, Y] = out[i - 1]; out.push([X + x * Math.cos(a) - y * Math.sin(a), Y + x * Math.sin(a) + y * Math.cos(a)]); }
  return out;
}
export const flat = (line: number[][]) => line.flatMap(([x, y]) => [x, y, 0, 0]);
/** Turned by nearly a whole round it is as good as not turned at all. */
export const whole = (a: number, t: number, from: number, to: number) => mix(a, 0, t < from ? 0 : t > to ? 1 : (t - from) / (to - from));
