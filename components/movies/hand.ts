// What the movies made by hand share: the card itself, its writing and the last light over it. What happens in the picture is each one's own.
import { BIT, ease, mix, NOISE, path, type Kit, type Shader } from "./engine";

/** The picture on every card that is all picture. */
export const ART = { x0: 30, y0: 30, x1: 704, y1: 872 };
/** The land behind it all. `scene` is the body of `vec3 scene(vec2 p)`, which has `land(q)`, `mask(q)` (writing, second, third) and everything in `more`. The land begins at `top`, which may be over the card: with `open` one sees that too, and with `sideways` what is beside it. */
export const landOf = (card: { w: number; h: number }, top: number, more: string, scene: string, round: string, sideways = false): Shader => [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o;
uniform sampler2D L, M, C; uniform vec2 res, vel; uniform vec3 cam; uniform float veil, T, env, open, ink, whole, sheen;
${NOISE}
const vec4 ART=vec4(30.,30.,704.,872.); const float TOP=${top.toFixed(1)};
vec2 inArt(vec2 p){ return (clamp(p,ART.xy+1.,ART.zw-1.)-ART.xy)/(ART.zw-ART.xy); }
vec2 inLand(vec2 p){ return (clamp(p,vec2(31.,TOP+1.),vec2(703.,871.))-vec2(30.,TOP))/vec2(674.,872.-TOP); }
vec3 mask(vec2 p){ return texture(M,inArt(p)).rgb*step(30.,p.y); }
vec3 land(vec2 q){ if(length(vel)<2.) return texture(L,inLand(q)).rgb; vec3 c=vec3(0.); float j=h1(gl_FragCoord.xy)-.5; for(int i=0;i<7;i++) c+=texture(L,inLand(q+vel*((float(i)+.5+j*.8)/7.-.5))).rgb; return c/7.; }
${more}
vec3 scene(vec2 p){ ${scene} }
float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  float px=cam.z/res.x; vec2 p=cam.xy+(s*res-.5*res)*px; vec2 h=vec2(${(card.w / 2).toFixed(1)},${(card.h / 2).toFixed(1)}), u=p/(h*2.); float d=box(p-h,h,33.), on=max(open,smoothstep(px,-px,d));
  vec3 c=vec3(0.);
  if(on>0.){
    float art=${sideways ? "max(open,step(ART.x,p.x)*step(p.x,ART.z))" : "step(ART.x,p.x)*step(p.x,ART.z)"}*max(open,step(ART.y,p.y)*step(p.y,ART.w)); vec3 print=texture(C,u,-.6).rgb;
    if(whole<1.&&art>0.){
      vec3 a=scene(p); a+=((h1(floor(p*2.6))-.5)*.04+(h1(floor(p*1.3)+9.)-.5)*.022)*env;
      /* The writing comes back as it was printed: from above, with an edge that is not quite straight. */
      float written=texture(M,inArt(p)).r*smoothstep(0.,.05,ink*1.12-u.y-.035*ns(p*.05))*(1.-open); print=mix(a,print,max(written,whole));
    }
    float b=u.x*.8+u.y*.45-sheen; print+=(print*.75+.12)*(exp(-b*b*70.)*.55+exp(-pow(b+.16,2.)*600.)*.35)*step(-.5,sheen);
    c=print;
  }
  if(on<1.){
    /* Round it is the same place, far out of focus. */
    vec2 g=(s-.5)*vec2(.62,.5)+vec2(.5,.52); vec3 z=textureLod(L,g,6.5).rgb*.5+textureLod(L,g+vec2(.05,.03),6.5).rgb*.5; z=mix(${round},z*.42,.75);
    float shade=exp(-max(0.,box(p-h-vec2(0.,20.),h,40.))/44.); z*=1.-.5*shade; z+=(h1(s*res)-.5)*.012; c=mix(z*veil,c,on);
  }
  o=vec4(c,mix(veil,1.,on));
}`];
/** What flies about. `kinds` makes `a` (how much of it is there) and `b` (its colour) out of `q` (-1 to 1 each way) and `k` (which kind, and a number of its own). */
export const bitsOf = (kinds: string, more = "", open = false): Shader => [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D L, H;
${NOISE}
${more}
void main(){ if(w.x<30.||w.x>704.||w.y>872.${open ? "" : "||w.y<30."}) discard; float a=0., e=0.; vec3 b=c.rgb; ${kinds} o=vec4(b*c.a*a,c.a*a); }`];
/** So many stones from one sheet, each where it is just now: `G` is x, y, how large and how far round, `K` how wide, how much light is in it, how white it is, and whether it is in front. */
export const stonesOf = (n: number, [across, down]: number[], [w, h]: number[], kinds = n): Shader => [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform float front; uniform vec4 G[${n}], K[${n}]; out vec2 u, w; flat out vec2 k;
void main(){ int i=gl_InstanceID; vec4 g=G[i], n=K[i]; vec2 q=a*vec2(${(w / 2).toFixed(1)},${(h / 2).toFixed(1)})*g.z*vec2(n.x,1.); float r=g.w; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); w=g.xy+q; k=n.yz; int c=i%${kinds}; u=(vec2(float(c%${across}),float(c/${across}))+a*.5+.5)/vec2(${across}.,${down}.); vec2 s=(w-cam.xy)/cam.z*2.; gl_Position=abs(n.w-front)>.5||g.z<=0.?vec4(3.,3.,0,1):vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; flat in vec2 k; out vec4 o; uniform sampler2D F; uniform float alpha;
void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y>872.||w.y<30.) discard; float l=dot(c.rgb,vec3(.3,.5,.2)); vec3 out_=mix(vec3(.05,.05,.12)+vec3(.17,.18,.32)*l*l*1.6,c.rgb,k.x); o=vec4(mix(out_,min(vec3(1.),c.rgb*1.3+.3),k.y),c.a*alpha); }`];
export const TURN = `vec2 turn(vec2 p, vec2 c, float r){ p-=c; return c+vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r)); }
float round_(vec2 p, vec2 c, vec2 r){ return smoothstep(1.,.4,length((p-c)/r)); }`;
/** Who it is about, on a net: `bend` moves `p` (a place on the card, `b` where it was printed), `look` changes the colour `c` at `w` (where it is now) and `own` (where it was printed). `part` is which piece of the card it is. */
export const figureOf = (part: number[], uniforms: string, bend: string, look: string, more = ""): Shader => [`#version 300 es
in vec2 a; uniform vec2 res, mid, squash; uniform vec3 cam; uniform vec4 pose; uniform float T, env, face; ${uniforms} out vec2 u, w, own;
${TURN}
void main(){ u=a; vec2 p=vec2(${part[0].toFixed(1)},${part[1].toFixed(1)})+a*vec2(${part[2].toFixed(1)},${part[3].toFixed(1)}), b=p; own=b; ${bend}
  p-=mid; p*=squash*pose.z; p.x*=face; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w, own; out vec4 o; uniform sampler2D H, M; uniform float T, env, open, alpha; ${uniforms}
${NOISE}
${more}
void main(){ vec4 c=texture(H,u); if(c.a<.004) discard; ${look} if(w.x<30.||w.x>704.||w.y>872.||(open<.5&&w.y<30.)) c.a=0.; o=vec4(c.rgb,c.a*alpha); }`];
/** How much everything lives in a movie that lies under `home`: nothing moves yet, or any more, while the card's own painting comes or goes. */
export const lives = (t: number, end: number) => ease(t, .85, 1.5) * (1 - ease(t, end - 2.9, end - 2.05));
/** The card's own painting, whole and without its writing (home.webp, at unit 9), over everybody: so a movie begins and ends as the card itself. */
export const HOME: Shader = [`#version 300 es
in vec2 a; out vec2 s; void main(){ s=a*vec2(.5,-.5)+.5; gl_Position=vec4(a,0,1); }`, `#version 300 es
precision highp float; in vec2 s; out vec4 o; uniform sampler2D W, M, C; uniform vec2 res, size; uniform vec3 cam; uniform float how, ink;
${NOISE}
void main(){ vec2 p=cam.xy+(s*res-.5*res)*cam.z/res.x; if(p.x<30.||p.x>704.||p.y<30.||p.y>872.) discard; vec2 u=(p-30.)/vec2(674.,842.); float a=texture(M,u).r*smoothstep(0.,.05,ink*1.12-p.y/1024.-.035*ns(p*.05)); o=vec4(mix(texture(W,u).rgb,texture(C,p/size).rgb,a),how); }`];
/** Puts it there. Before the card is whole again, and just after it was. */
export function layHome(k: Kit, t: number, end: number, ink: number, wide = 734) {
  const how = t < 4 ? 1 - ease(t, .42, .98) : ease(t, end - 2.02, end - 1.25); if (how <= 0) return;
  k.gl.blendFuncSeparate(k.gl.SRC_ALPHA, k.gl.ONE_MINUS_SRC_ALPHA, k.gl.ONE, k.gl.ONE); k.quad(k.programs.home, { W: 9, M: 1, C: 2, size: [wide, 1024], res: k.res, cam: k.cam, how, ink });
}
/** What of it is the same every time: `end` is how long it takes. With `still`, it lies under `home`. */
export const frame = (t: number, end: number, shot: (t: number) => number[], still = false) => {
  const env = still ? lives(t, end) : ease(t, .3, .9) * (1 - ease(t, end - 1.8, end - .9)), a = shot(t - .012), b = shot(t + .012);
  return { env, vel: [(b[0] - a[0]) * .55 * env, (b[1] - a[1]) * .55 * env], whole: t < .3 ? 1 : t > end - .85 ? ease(t, end - .85, end - .6) : 1 - ease(t, .3, .42), ink: t < 4 ? 1 - ease(t, .3, .85) : ease(t, end - 1.95, end - .9), sheen: t > end - 1 ? mix(-.35, 1.7, ease(t, end - 1, end - .05)) : -9 };
};
/** Slower and slower: how far something thrown has come. */
export const slow = (age: number, how: number) => (1 - Math.exp(-age * how)) / how;

/** The same way, with every turn and stop in it rounded off over `about` seconds before and after: nothing starts or stops at once. */
export function soften(keys: number[][], about: number): number[][] {
  const way = path(keys), a = keys[0][0], b = keys[keys.length - 1][0], n = Math.ceil((b - a) / .04), N = 9;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = mix(a, b, i / n), sum = keys[0].slice(1).map(() => 0); let all = 0;
    for (let j = -N; j <= N; j++) { const w = 1 + Math.cos((j / (N + 1)) * Math.PI); all += w; way(t + (j / N) * about).forEach((v, c) => { sum[c] += v * w; }); }
    return [t, ...sum.map((v) => v / all)];
  });
}
