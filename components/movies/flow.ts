// Two things some movies share: a painting whose own strokes move on the way they were drawn, and something out of that painting that passes in front of everybody.
import { NOISE, type Shader } from "./engine";

/** For `more` of a land: the painting at `q`, its strokes moving along `v` (so far in one round), `t` rounds on. With `v` at nothing it is the painting as it is. */
export const RUN = `vec3 run(vec2 q, vec2 v, float t){ float a=fract(t), b=fract(t+.5); return mix(land(q-v*(a-.5)),land(q-v*(b-.5)),abs(2.*a-1.)); }`;
/** To and fro between two places, so that a small piece of the painting goes on for ever. */
export const FOLDS = `float to_fro(float v, float a, float b){ float n=b-a; return a+n-abs(mod(v-a,2.*n)-n); }`;
/** For a veil: a piece of the painting (x0, y0, x1, y1) that goes on for ever without a seam and without a mirror. */
export const PATCH = `vec3 patch_(vec2 q, vec4 b){ vec2 n=b.zw-b.xy, a=fract((q-b.xy)/n), c=fract(a+.5), w=smoothstep(.06,.44,min(a,1.-a)); return mix(mix(art(b.xy+c*n),art(b.xy+vec2(a.x,c.y)*n),w.x),mix(art(b.xy+vec2(c.x,a.y)*n),art(b.xy+a*n),w.x),w.y); }`;
/** All over the picture, in front of whoever was drawn before: `body` makes `c` (colour, and how much of it) at `p`, and has the land to take its colours from. */
export const veilOf = (uniforms: string, body: string, more = ""): Shader => [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D L, M; uniform vec2 res; uniform vec3 cam; uniform float T, env; ${uniforms}
${NOISE}
${FOLDS}
vec3 art(vec2 q){ return texture(L,(clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).rgb; }
${more}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec4 c=vec4(0.); ${body} o=vec4(c.rgb,clamp(c.a,0.,1.)); }`];
/** How far something has come that goes as fast as `how` says at every moment. */
export function total(how: (t: number) => number, end: number): (t: number) => number {
  const step = .02, sums = [0]; for (let t = 0; t < end; t += step) sums.push(sums[sums.length - 1] + how(t + step / 2) * step);
  return (t) => { const i = Math.min(sums.length - 2, Math.max(0, t / step)), n = Math.floor(i); return sums[n] + (sums[n + 1] - sums[n]) * (i - n); };
}
