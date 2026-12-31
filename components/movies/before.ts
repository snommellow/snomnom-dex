// What stands in front of everybody: the land once more, only where the blue of the mask says so.
import { NOISE, type Shader } from "./engine";
import { HOME } from "./hand";

/** `bend` moves `q`, where the paint is taken from (`p` is where it goes), `look` changes its colour `c`; `seen(q)` is how much of it stands in front there. */
export const beforeOf = (uniforms: string, bend = "", look = ""): Shader => [HOME[0], `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D L, M; uniform vec2 res; uniform vec3 cam; uniform float on, T, env; 
${NOISE}
vec2 at(vec2 q){ return (clamp(q,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.); }
float seen(vec2 q){ return texture(M,at(q)).b; }
${uniforms}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 q=p; ${bend} float a=seen(q); vec3 c=texture(L,at(q)).rgb; ${look} o=vec4(c,a*on); }`];
