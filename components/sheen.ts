// The light on a card, for all that draws one: in the hand (holo.ts), and brought to life or pulled (glass.ts). The card is flat. Whoever is on it (W, white on black,
// from scripts/generate-pop.ts) has a finish of their own, and what is round them another, and as the card tips the light goes over the two the opposite way.
// Where nobody was cut out all of it is "round them", so such a card has its foil all over, as before.
import { MOODS, SHEEN, SHEENS, type Sheen } from "@/lib/cardSheen";

export const LIGHT = `
uniform sampler2D W, A; uniform float framed; uniform vec4 box; uniform vec2 v; uniform float ${SHEENS.join(", ")}, tick;
float whoAt(vec2 u){ return smoothstep(.3,.7,texture(W,u).r); }
/* Where the picture is: in its true shape (lib/frames.ts), or else in its box. Badges and lines that lie over it have no foil. */
float artAt(vec2 u){ if(framed>0.) return smoothstep(.3,.7,texture(A,u).r); vec2 e=vec2(.006), a=smoothstep(box.xy-e,box.xy+e,u)*smoothstep(box.zw+e,box.zw-e,u); return a.x*a.y; }
/* The badge of whom it evolved from: never foil, whatever is round it. */
float badgeAt(vec2 u){ return framed>0.?smoothstep(.3,.7,texture(A,u).g):0.; }
float lh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 lhue(float x){ return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67))); }
/* who is how much of them is there. */
vec3 sheen(vec2 u, vec3 c, float who){
  vec2 s=v-.5; float l=dot(c,vec3(.3,.59,.11)), way=u.x*.86+u.y*.5, at=way-.68-s.x*1.5-s.y*.6, back=way-.68+s.x*.6+s.y*.3; vec3 ink=c*.75+.1, y=vec3(0.), on_=vec3(0.);
  if(sweep>0.) y+=(ink*mix(vec3(1.),lhue(way*1.3+s.x),.35)*exp(-at*at*30.)*.4+exp(-at*at*420.)*.1)*sweep;
  if(prism>0.){ vec3 a=lhue(way*1.5+s.x*1.5), z=lhue((u.y*1.4-u.x*.7)*1.6-s.x*1.1-s.y*.8); float w=.5+.5*sin((u.x*1.3-u.y*1.1+s.x*.9)*6.2831853); y+=ink*mix(a,z,w)*(.13+.12*w)*prism; }
  if(glint>0.) for(int i=0;i<2;i++){ vec2 q=u*vec2(1.,1.397)*(i==0?17.:29.)+float(i)*5.7,n=floor(q); float k=lh(n), z=lh(n+7.3); vec2 w=fract(q)-.5-(vec2(z,lh(n+3.1))-.5)*.5;
    float lit_=pow(max(0.,cos(6.2831853*(k+tick*(.05+.05*z)+s.x*.9+s.y*.6))),24.)*step(.62,z); y+=(exp(-dot(w,w)*190.)+.5*exp(-abs(w.x)*26.-abs(w.y)*70.)+.5*exp(-abs(w.y)*26.-abs(w.x)*70.))*lit_*.6*glint; }
  if(rim>0.){ vec2 e=min(u-box.xy,box.zw-u); float d=min(e.x,e.y*1.397); y+=step(0.,d)*exp(-max(d,0.)*95.)*(.1+.5*exp(-at*at*9.))*vec3(1.,.97,.9)*rim*.55*artAt(u); }
  y*=1.-who;
  if(edge>0.){ vec2 e=vec2(.005,.0036); vec2 g=vec2(textureLod(W,u+vec2(e.x,0.),1.).r-textureLod(W,u-vec2(e.x,0.),1.).r,textureLod(W,u+vec2(0.,e.y),1.).r-textureLod(W,u-vec2(0.,e.y),1.).r); float n=length(g); vec2 d=v-u;
    if(n>.02) y+=smoothstep(.15,.8,n)*pow(max(0.,dot(-g/n,d/max(length(d),.001))),2.)*exp(-dot(d,d)*3.)*.5*edge; }
  if(who>0.){
    on_+=(c*.7+.1)*exp(-back*back*6.)*.24*satin+(c*.35+.1)*exp(-back*back*34.)*.4*gloss;
    if(etch>0.){ float x=(u.x*.8-u.y*1.1+l*.05)*560., f=fwidth(x), z=mix(.5+.5*sin(x),.5,max(.55,smoothstep(.6,1.8,f))); on_+=(c*.7+.16)*z*exp(-back*back*9.)*.34*etch; }
    y+=on_*who;
  }
  y*=1.-badgeAt(u);
  y+=vec3(1.,.98,.94)*(exp(-at*at*5.)*.13+.02)*matte;
  return y*(1.-l*.68);
}`;
export const LIGHT_NAMES = ["W", "A", "framed", "box", "v", "tick", ...SHEENS] as const;
export const setSheen = (gl: WebGL2RenderingContext, at: Record<(typeof SHEENS)[number], WebGLUniformLocation | null>, it: Sheen) => { for (const n of SHEENS) gl.uniform1f(at[n], it[n]); };
export const PAPER = SHEEN[MOODS[0]];
/** What the light goes by on one card: how it shines, who is on it, and where its picture is. */
export interface Lit { sheen: Sheen; who?: HTMLCanvasElement; box?: [number, number, number, number]; /** Its true shape. */ art?: HTMLCanvasElement }
/** Says once that drawing takes too long here, so that whoever draws can do with fewer dots. */
export function slowly(): (now: number) => boolean {
  let last = 0, n = 0, sum = 0, said = false;
  return (now) => {
    const past = now - last; last = now;
    // A pause isn't slowness, and the first ones always take longer.
    if (said || past > 250 || ++n < 6) return false;
    sum += past;
    if (n < 36) return false;
    said = sum / 31 > 25; n = 5; sum = 0;
    return said;
  };
}
