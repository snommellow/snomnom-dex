// What the movies of the Eevee family of Prismatic Evolutions share: the card's size, and the small things that fly about, each drawn flat with a line round it, as on the cards.
import { bitsOf } from "./hand";

export const CARD = { w: 734, h: 1024 };
/** `a` is how much there is, `b` the colour, `ink` the line round it, `k.y` a number of its own. */
const SHAPES = {
  star: "vec2 z=abs(q)*vec2(1.5,1.); float r=pow(z.x,.7)+pow(z.y,.7); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); ink=smoothstep(.72,.72+e,r)*step(.5,k.y)*.6;",
  glass: "float g=atan(q.y,q.x), n=3.+floor(k.y*3.), z=6.2832/n, r=length(q)*cos(floor(.5+g/z)*z-g)*1.3; e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); b*=.74+.45*step(0.,dot(q,vec2(-.4,-.8))); ink=smoothstep(.84-e,.84,r)*.55;",
  leaf: "float y=q.y*(1.7+.9*k.y), r=abs(y)-(1.-q.x*q.x)*(.92+.1*q.x); e=fwidth(y)*1.2; a=smoothstep(e,-e,r); b*=.8+.34*step(0.,q.y); ink=max(smoothstep(-.2-e,-.2,r),smoothstep(.07+e,.05,abs(y))*step(abs(q.x),.8)*.6)*.85;",
  snow: "float r=length(q); a=smoothstep(1.,mix(.2,.75,k.y),r);",
  flower: "float g=atan(q.y,q.x), r=length(q)/(.62+.36*pow(abs(cos(g*2.5)),.55)); e=fwidth(length(q))*1.6; a=smoothstep(1.,1.-e,r); float m=length(q); ink=smoothstep(.86-e,.86,r)*.8; b=mix(b,vec3(.98,.82,.25),smoothstep(.27+e,.27,m)); ink=max(ink,smoothstep(.05+e,.03,abs(m-.29))*.5);",
  drop: "float y=q.y*(q.y<0.?.95:.62), r=length(vec2(q.x*(1.25+.9*smoothstep(.25,-.85,q.y)),y+.12))*1.5; e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r); ink=smoothstep(.8-e,.8,r); b=mix(b,vec3(1.),smoothstep(.2,.12,length(q-vec2(-.18,.05)))*.9);",
  bubble: "float r=length(q); e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r); float rim=smoothstep(.8-e,.8,r); a*=mix(.2,1.,max(rim,smoothstep(.24+e,.24,length((q-vec2(-.3,-.35))*vec2(1.,1.4))))); b=mix(b,vec3(1.),.75);",
  ember: "float r=length(q*vec2(1.5,1.)+vec2(.3*sin(q.y*3.+k.y*6.),0.)); e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r); b=mix(b,vec3(1.,.94,.7),smoothstep(.55+e,.55,r));",
  crystal: "float w=.46*clamp((q.y+1.)/.62,0.,1.), x=q.x/max(w,.001); e=fwidth(q.x)*1.4/.46; a=smoothstep(1.+e,1.-e,abs(x))*step(-1.,q.y); float side=x+.34*k.y-.1; b*=side<-.28?.72:side<.36?1.12:.88; b=mix(b,vec3(1.),step(abs(side-.04-.1*q.y),.07)*step(q.y,.55)*.8); ink=max(smoothstep(.86-e,.86,abs(x)),smoothstep(.05,.02,abs(side+.28))*.5)*.75;",
  /** What Glaceon's card has: a snowflake, a diamond and a thin pane, white, each with a fine lavender line. */
  flake: "float g=atan(q.y,q.x)+.26, n=1.0472, a0=abs(mod(g+n*.5,n)-n*.5), l=length(q); vec2 z=l*vec2(cos(a0),sin(a0)); float d=z.x<.94?z.y:length(z-vec2(.94,0.)); for(int i=0;i<2;i++){ vec2 o=vec2(i==0?.42:.68,0.), dir=vec2(.62,.785); float u=clamp(dot(z-o,dir),0.,i==0?.3:.24); d=min(d,length(z-o-dir*u)); } e=fwidth(l)*1.1; a=smoothstep(.085+e,.085-e,d); ink=smoothstep(.042-e,.042+e,d); b=mix(b,vec3(1.),1.-ink);",
  gemlet: "float r=abs(q.x)*1.12+abs(q.y); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); b=mix(vec3(1.),b,smoothstep(.62+e,.62,r)); ink=smoothstep(.86-e,.86,r);",
  pane: "float g=atan(q.y,q.x)+k.y*6., z=6.2832/3., r=length(q)*cos(floor(.5+g/z)*z-g)*2.; e=fwidth(r)*1.3; a=smoothstep(.98,.98-e,r); float t=length(q*vec2(1.,1.)-vec2(cos(k.y*6.),-sin(k.y*6.))*.18)*2.; b=mix(b,vec3(1.),.35*step(0.,q.x*sin(k.y*6.)+q.y*cos(k.y*6.))); b=mix(b,vec3(1.),smoothstep(.74-e,.74,r)); ink=smoothstep(.92-e,.92,r)*.8; a*=.9;",
  spear: "float r=abs(q.x)*4.6+pow(abs(q.y),1.5); e=fwidth(r)*1.2; a=smoothstep(1.,1.-e,r); b*=.66+.42*step(0.,q.x)+.16*step(.25,-q.y); ink=smoothstep(.8-e,.8,r)*.7;",
  streak: "a=smoothstep(1.,.2,abs(q.x))*smoothstep(1.,.5,abs(q.y)*(14.+30.*k.y));",
  heart: "vec2 z=vec2(abs(q.x)*1.05,-q.y*.95+.12); float r=length(vec2(z.x,z.y-.62*sqrt(z.x)))*1.18; e=fwidth(r)*1.4; a=smoothstep(1.,1.-e,r); b=mix(b,vec3(1.),smoothstep(.22,.14,length((q-vec2(-.38,-.3))*vec2(1.,1.3)))*.8); ink=smoothstep(.86-e,.86,r)*.5;",
  wing: "float s=sign(q.x), f=.45+.55*abs(cos(k.y*6.2832)); vec2 z=vec2(abs(q.x)/f,q.y); float r=min(length((z-vec2(.5,-.3))*vec2(1.9,2.1)),length((z-vec2(.4,.36))*vec2(2.5,2.4))); e=fwidth(r)*1.3; a=smoothstep(1.,1.-e,r); b*=.9+.16*step(z.y,0.); a=max(a,smoothstep(.09,.05,abs(q.x))*step(abs(q.y),.42)); ink=smoothstep(.09,.05,abs(q.x))*step(abs(q.y),.42)*.6;",
  /** A butterfly folded out of paper, with a white edge. */
  fold: "float f=.42+.58*abs(cos(k.y*6.2832)); vec2 z=vec2(abs(q.x)/f,q.y); float r=min(max(max(-(z.y+.95*z.x+.04),z.y-.22*z.x-.05),z.x-.92),max(max(z.y-1.35*z.x-.1,.12*z.x-z.y),max(z.x-.6,z.y-.72))); e=fwidth(r)*1.3; a=smoothstep(e,-e,r); b*=(q.x<0.?.9:1.04)*(z.y<-.38*z.x?1.:.86); b=mix(b,vec3(1.,.98,.97),smoothstep(-.09-e,-.09,r));",
  /** A heart cut out of paper: a white edge, a fold down the middle. */
  cut: "vec2 z=vec2(abs(q.x)*1.05,-q.y*.95+.12); float r=length(vec2(z.x,z.y-.62*sqrt(z.x)))*1.14; e=fwidth(r)*1.4; a=smoothstep(1.,1.-e,r); b*=q.x<0.?.9:1.05; b=mix(b,vec3(1.,.98,.97),smoothstep(.78-e,.78,r));",
  petal: "float y=q.y*1.3-.12*q.x*q.x, r=abs(y)-(1.-q.x*q.x)*(.78+.26*q.x); e=fwidth(y)*1.3; a=smoothstep(e,-e,r); b*=.9+.13*step(0.,y+.05*sin(q.x*4.+k.y*6.)); ink=smoothstep(-.1-e,-.1,r)*.3;",
} as const;
/** At the end of what `figureOf` looks like: where the writing is back, it is over whoever stands there. Needs `ink`. */
export const WRITTEN = " c.a*=1.-texture(M,(clamp(w,vec2(31.),vec2(703.,871.))-30.)/vec2(674.,842.)).r*smoothstep(0.,.05,ink*1.12-w.y/1024.-.035*ns(w*.05));";
export type Shape = keyof typeof SHAPES;
/** The first of them is kind 0, and so on. `line` is the colour of the line round them. */
export const fly = (line: string, ...shapes: Shape[]) => bitsOf(`float ink=0.; ${shapes.map((s, i) => `if(floor(k.x+.5)==${i}.){ ${SHAPES[s]} }`).join(" else ")} b=mix(b,vec3(${line}),ink);`);
/** Small things cut from the card's own painting: the kind is the place on the sheet (at `B`), the colour is the light on it. */
export const cutsOf = (across: number, down: number) => bitsOf(`vec4 z=texture(B,(vec2(floor(mod(k.x+.5,${across}.)),floor((k.x+.5)/${across}.))+q*.5+.5)/vec2(${across}.,${down}.)); a=z.a; b*=z.rgb;`, "uniform sampler2D B;");
