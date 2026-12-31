// Shows a card the way it looks in the hand: its own picture on a real, tilting card, with foil that catches a light which moves.
// What is around it is dark, with only a glow in the card's own colours. One canvas for all of them, as a page can't have many.
import { BACK } from "./flyCard";
import { LIGHT, LIGHT_NAMES, PAPER, setSheen, slowly, type Lit } from "./sheen";

export interface Look3D {
  /** The middle and the size of the card, in px. */ x: number; y: number; w: number; h: number;
  rx: number; ry: number; rz: number; /** It goes over its short side, so its back is to stand upright that way. */ over?: boolean;
  /** How its picture comes, and how far that is, from 0 to 1. */ reveal: number; a: number;
  foil: number; f: number; /** Foil on the picture only, as on old cards. */ window?: number;
  /** How strongly its own colours light up what is around it. */ b: number;
  /** Where the light is, from -1 to 1. */ l: number;
  /** Fine dust that comes off it, in gold or its own colours, from 0 to 1. */ d?: number;
  /** How dark the page gets behind. */ shade: number;
  /** Whether there is a card at all. */ on: number;
  light: [number, number, number]; full: [number, number, number]; t: number;
}
export const REVEAL = { none: 0, sweep: 1, grey: 2, bloom: 3, leaf: 4, wake: 5, ink: 6 } as const;
export const FOIL = { gloss: 0, cosmos: 1, beams: 2, etched: 3, ice: 4, glitter: 5, emboss: 6, rainbow: 7, sun: 8, weave: 9, water: 10, metal: 11, pearl: 12, relief: 13 } as const;

const VERTEX = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R; uniform vec4 C; uniform mat3 M; uniform sampler2D F, K; uniform vec3 L, U;
uniform float T, a, f, win, b, d, l, shade, on; uniform int reveal, kind, over;
out vec4 o;
${LIGHT}
#define PI 3.14159265
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+7.1)); }
float noise(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),q.x),q.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+3.)*.28+noise(p*4.3+9.)*.17; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
/* The colours foil splits light into: soft ones, never a full rainbow. */
vec3 split(float x){ return mix(vec3(.82),.5+.5*cos(2.*PI*(x+vec3(0.,.33,.67))),.62); }
/* All of the picture, a hair larger than the card: its very edge can be white, and stretching what is next to it smears the small print. */
vec3 art(vec2 u,float lod){ return textureLod(F,clamp((u-.5)*.992+.5,.002,.998),lod).rgb; }
/* The nearest of scattered points: which one it is, and how far its edge is. */
vec3 cells(vec2 p){ vec2 n=floor(p),q=fract(p),id; float m=9.,e=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),r=g+h2(n+g)-q; float k=dot(r,r); if(k<m){ e=m; m=k; id=n+g; } else e=min(e,k); } return vec3(id,sqrt(e)-sqrt(m)); }
float corner(vec2 u){ vec2 s=C.zw*.5; float r=C.z*.046; vec2 q=abs((u-.5)*C.zw)-s+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float edges(vec2 u){ vec2 e=vec2(1.6)/vec2(textureSize(F,0)); float s=0.; vec3 c=art(u,0.); s+=length(art(u+vec2(e.x,0.),0.)-c)+length(art(u-vec2(e.x,0.),0.)-c)+length(art(u+vec2(0.,e.y),0.)-c)+length(art(u-vec2(0.,e.y),0.)-c); return smoothstep(.16,.95,s); }
vec2 slope(vec2 u){ vec2 e=vec2(2.2)/vec2(textureSize(F,0)); return vec2(lum(art(u+vec2(e.x,0.),1.))-lum(art(u-vec2(e.x,0.),1.)),lum(art(u+vec2(0.,e.y),1.))-lum(art(u-vec2(0.,e.y),1.))); }

/* Fine dust in the air around it, of gold, or in the colours of the picture where it comes from, nearer and farther: each speck turns, so that it glints and is gone again. */
vec3 dust(vec2 p){
  vec3 c=vec3(0.); float H=C.w; vec3 own=art(clamp(p/C.zw+.5,.08,.92),5.); own=own/max(.25,max(own.r,max(own.g,own.b))); own=mix(vec3(lum(own)),own,1.5);
  vec3 low=reveal==4?vec3(1.,.6,.13):max(own,0.), high=reveal==4?vec3(1.,.88,.52):mix(own,vec3(1.),.55);
  for(int i=0;i<3;i++){ float z=i==0?17.:i==1?11.:6.5; vec2 q=p/H*z+vec2(sin(T*.7+float(i)*2.)*.25,T*(.55+.3*float(i)))+float(i)*7.3,n=floor(q),k=h2(n+float(i)*31.),w=q-n-.5-(k-.5)*.7;
    float r=length(w), glint=pow(.5+.5*sin(6.28*(k.x*3.+T*(.7+k.y))),6.), near=exp(-length(max(abs(p)-C.zw*.5,0.))/H*11.);
    c+=mix(low,high,glint)*(smoothstep(.075,.0,r)+exp(-r*r*70.)*.22)*step(.55,k.y)*(.15+glint)*near; }
  return c*d;
}
/* Its colours on the wall behind: at every side those that are at that side of it. */
vec3 around(vec2 p, float out_, float edge){
  float H=C.w; vec2 u=p/C.zw+.5; vec3 c=vec3(0.);
  vec2 z=.5+.3*tanh((u-.5)*.9);
  for(int i=0;i<14;i++){ float k=float(i)*2.4; c+=art(z+vec2(cos(k),sin(k))*.24*sqrt((float(i)+.5)/14.),5.5); }
  c*=.0714*(exp(-out_/(H*.2))*.5+exp(-out_/(H*.62))*.34)*b;
  /* Seen from its side, light comes past it. */
  c+=mix(U,L,.55)*edge*exp(-out_/(H*.035))*.75*min(1.,b);
  return c/(1.+lum(c)*.5);
}
vec3 shine(vec2 u, vec3 c, vec2 tilt){
  float v=lum(c), way=u.x*.8+u.y*.45, at=way-(l*.95+.62)-tilt.x*.5; vec3 g=vec3(0.); float inside=win>.5?artAt((u-.5)*.992+.5):1.;
  float band=exp(-at*at*26.), wide=exp(-at*at*5.); vec2 px=u*vec2(1.,1.397);
  if(kind==1){ for(int i=0;i<3;i++){ float z=i==0?7.:i==1?13.:24.; vec2 q=px*z+float(i)*3.7,n=floor(q); vec2 k=h2(n); float R=.14+.22*k.x, r=length(fract(q)-.5-(k-.5)*2.*(.49-R))/R; float s=smoothstep(1.,.15,r)*step(.3,k.y); g+=split(k.x+tilt.x*1.6+way)*s*(.25+.75*pow(.5+.5*sin(6.28*(k.y+tilt.x*2.2+l*1.3)),3.)); } g*=.62*wide+.12; }
  else if(kind==2){ float s=noise(vec2(u.x*34.,3.))*.6+noise(vec2(u.x*92.,8.))*.4; g=split(u.x*1.6+u.y*.35+tilt.x*2.+l)*pow(s,1.7)*(wide+.14)*1.15; }
  else if(kind==3){ float s=.5+.5*sin((u.x+u.y*1.397)*C.z*.95); g=mix(split(way*1.5+l),L,.5)*(.45+.55*s)*(band*.45+wide*.13); }
  else if(kind==4){ vec3 q=cells(px*6.5); float k=h1(q.xy); g=split(k+l*.6+tilt.x)*pow(.5+.5*sin(6.28*(k*3.+l*1.1+tilt.x*2.)),5.)*(.25+wide)*.95; g+=vec3(1.)*smoothstep(.05,0.,q.z)*.32*wide; }
  else if(kind==5||kind==12){ float s=0.; vec3 k2=vec3(0.); for(int i=0;i<2;i++){ vec2 q=px*(i==0?64.:104.)+float(i)*5.3+vec2(px.y*9.,-px.x*7.),n=floor(q); vec2 k=h2(n+float(i)*17.); float r=length(fract(q)-.5-(k-.5)*.62)/(.07+.2*k.y*k.y); float z=smoothstep(1.,.1,r)*step(.42,h1(n+3.3))*pow(max(0.,sin(6.28*(k.x+l*1.3+tilt.x*3.))),10.); s+=z; k2+=split(k.y)*z; } g=mix(k2,vec3(s),.55)*(.3+wide*1.25)+split(way+l)*band*.34; if(kind==12) g+=split(way*1.5-l*1.1+tilt.x*1.4+v*.55)*(band*.3+wide*.2)*(.55+.45*noise(px*3.+l))*(1.25-v)+c*band*.22; }
  else if(kind==6||kind==11||kind==7||kind==13){ vec2 n=slope(u)*(kind==11?5.:7.); vec3 N=normalize(vec3(-n,1.)),D=normalize(vec3(-at*2.6,tilt.y*1.5-.25,1.)); float s=pow(max(dot(N,D),0.),kind==11?10.:26.); vec3 k=kind==7?split(way*1.25+l*.7+n.x*.4):kind==11?mix(U,L,s):mix(L,vec3(1.),.4); g=k*s*(kind==11?.62*wide+.1:.55*wide+.08)+k*edges(u)*wide*.42;
    /* Pressed in fine rings, as those cards are: they light up one after another. */
    if(kind==13){ float z=.5+.5*sin((length((u-vec2(.5,.42))*vec2(1.,1.397))*1.6+v*.22)*C.w*.3); g+=split(way*1.4+l*.9+tilt.x*1.6+n.x*.2)*(.3+.7*z)*(band*.42+wide*.16)*(1.2-v); vec2 q=px*78.,m=floor(q),h=h2(m); g+=vec3(1.)*smoothstep(.2,.02,length(fract(q)-.5-(h-.5)*.6))*step(.6,h.y)*pow(max(0.,sin(6.28*(h.x+l*1.2+tilt.x*3.))),12.)*(.25+wide); } }
  else if(kind==8){ vec2 q=(u-vec2(.5,.36))*vec2(1.,1.397); float an=atan(q.y,q.x),r=length(q); float s=pow(.5+.5*sin(an*22.+noise(vec2(an*3.,1.))*5.),2.); float w=exp(-pow(r-fract(l*.5+.5)*1.1,2.)*22.); g=mix(split(r*1.3-l),L,.45)*(.3+.7*s)*(w*.85+.1); }
  else if(kind==9){ float s=pow(noise(vec2(u.x*70.+u.y*30.,u.y*2.)),2.)+pow(noise(vec2(u.x*2.,u.y*110.-u.x*40.)),2.); g=split(way*1.2+l+s*.25)*s*(.12+wide)*.8; }
  else if(kind==10){ float s=fbm(px*4.+vec2(tilt.x,l*.6)); float r=pow(1.-abs(fract(s*7.)-.5)*2.,3.); g=mix(split(s*1.4+l),L,.35)*r*(.22+wide)*.75; }
  float who=whoAt((u-.5)*.992+.5); /* Foil is round whoever is on it, never on them. */ vec3 y=c+g*f*foil*(1.-who)*(1.-badgeAt((u-.5)*.992+.5))*inside*(.35+.65*(1.-v*.55))*(vec3(1.)-c*.35);
  y+=sheen(u,c,who)*min(1.,f)*a;
  /* The varnish on every card. */
  y+=vec3(1.)*(band*.2+exp(-pow(at+.16,2.)*220.)*.14)*min(1.,f+.35);
  return y;
}
/* The front, as far as its picture is there. */
vec4 facing(vec2 u, vec2 tilt){
  float A=a; vec3 c=art(u,0.); float v=lum(c), al=1.; vec3 night=vec3(v)*.05+U*.035;
  if(reveal==1){ float e=(u.x*.62+u.y*.38)*1.0, k=smoothstep(0.,.2,A*1.35-e), g=exp(-pow((A*1.35-e-.06)*9.,2.)); c=mix(night,c,k)+c*g*1.1+L*g*.16; }
  else if(reveal==2){ float e=u.x*.62+u.y*.38, k=smoothstep(0.,.3,A*1.4-e), g=exp(-pow((A*1.4-e-.12)*7.,2.)); c=mix(vec3(smoothstep(.02,.95,v))*.82,c,k)+(c*.7+L*.12)*g; }
  else if(reveal==3){ float e=length((u-vec2(.5,.45))*vec2(.72,1.))*1.35+sin(atan(u.y-.45,u.x-.5)*5.)*.035, k=smoothstep(0.,.26,A*1.3-e), g=exp(-pow((A*1.3-e-.1)*7.,2.)); c=mix(mix(vec3(smoothstep(.0,1.,v)),L,.34)*.92,c,k)+(c*.5+L*.16)*g; }
  else if(reveal==4){
    /* The whole picture in gold leaf, pressed into it. It melts from where the light first is, along the shapes in the picture. */
    vec2 n=slope(u)*9.; float at=u.x*.8+u.y*.45-(l*.95+.62)-tilt.x*.7; vec3 N=normalize(vec3(-n,1.)),D=normalize(vec3(-at*2.2,tilt.y*1.6-.2,1.));
    float s=pow(max(dot(N,D),0.),9.), grain=noise(u*vec2(150.,210.))*.5+noise(u*vec2(420.,18.))*.5;
    vec3 deep=vec3(.30,.16,.03), mid=vec3(.86,.58,.13), top=vec3(1.,.93,.66);
    float k=.16+v*.42+s*.5+grain*.07; vec3 leaf=k<.5?mix(deep,mid,k*2.):mix(mid,top,min(1.,k*2.-1.)); leaf+=top*edges(u)*exp(-at*at*7.)*.6+top*exp(-at*at*60.)*.38;
    float e=length((u-vec2(.5,.52))*vec2(.72,1.))*.95+(fbm(u*vec2(5.,7.))-.5)*.5+(.5-v)*.16, go=A*1.45-.22-e, m=smoothstep(0.,.055,go), rim=exp(-pow((go-.01)*17.,2.))*step(.001,A)*step(A,.999);
    c=mix(leaf,c,m)+(top*.95+mid*.5)*rim*.9+c*mid*exp(-max(go,0.)*7.)*m*.7*(1.-A);
  }
  else if(reveal==5){
    /* Nothing but its own colours, glowing and out of focus, until the picture comes out of them, from its middle to its edges. */
    float e=length((u-vec2(.5,.45))*vec2(.72,1.))*1.05+(fbm(u*vec2(3.,4.))-.5)*.22, go=A*1.5-.2-e, m=smoothstep(0.,.34,go), rim=exp(-pow((go-.1)*7.,2.));
    vec3 soft=vec3(0.); for(int i=0;i<10;i++){ float k=float(i)*2.4; soft+=art(clamp(u+vec2(cos(k),sin(k)*.716)*.075*(1.-m)*sqrt((float(i)+.5)/10.),.01,.99),mix(4.6,0.,m)); } soft*=.1; soft=mix(vec3(lum(soft)),soft,1.3-.3*m); c=mix(soft*1.18+vec3(.07),c,m*m)+(soft*.75+.12)*rim*(1.-A*.6);
  }
  else if(reveal==6){
    /* In the dark only its lines, drawn by light from below to above; then all of the picture at once, out of its middle. */
    vec3 own=art(u,3.); own=mix(vec3(lum(own)),own,1.7)/max(.35,max(own.r,max(own.g,own.b))); float up=1.-u.y+(noise(u*6.)-.5)*.16, w=min(1.,A*2.), drawn_=smoothstep(0.,.1,w*1.3-up), tip=exp(-pow((w*1.3-up-.06)*11.,2.));
    float line=pow(edges(u),.8); vec3 dark=c*.035+max(own,0.)*line*(drawn_*.8+tip*1.5)+max(own,0.)*tip*.1;
    float go=max(0.,A*2.-1.)*1.5-.12-length((u-vec2(.5,.45))*vec2(.72,1.))*.95, m=smoothstep(0.,.13,go), rim=exp(-pow((go-.03)*10.,2.))*step(.5,A);
    c=mix(dark,c,m)+(max(own,0.)*.6+.3)*rim;
  }
  return vec4(shine(u,c,tilt),al);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-C.xy; float D=C.w*2.7; vec3 E=vec3(0.,0.,-D),r=vec3(p,D),n=M[2]; float dn=dot(r,n),t=-dot(E,n)/dn; vec3 q=E+r*t; vec2 u=vec2(dot(q,M[0])/C.z,dot(q,M[1])/C.w)+.5;
  bool face=n.z>0.; vec2 tilt=vec2(n.x,n.y); float dist=corner(u);
  vec3 c=vec3(.022,.016,.05)*shade+around(p,length(max(abs(p)-C.zw*vec2(.5*abs(M[0].x),.5*abs(M[1].y)),0.)),smoothstep(.42,.02,abs(n.z))*on); float al=clamp(shade*.93+lum(c)*.5,0.,1.);
  if(on>0.){
    float w=max(fwidth(dist),.75), m=smoothstep(w,-w,dist)*on*step(max(abs(u.x-.5),abs(u.y-.5)),.52), under=exp(-max(corner(u-vec2(0.,.02)),0.)/(C.w*.03))*.5*on; c*=1.-under*(1.-m)*.6; vec4 g; if(face) g=facing(u,tilt); else { g=vec4(texture(K,over==1?vec2(u.x,1.-u.y):vec2(1.-u.x,u.y)).rgb,1.); float at=u.x*.8+u.y*.45-(l*.95+.62); g.rgb+=vec3(1.)*exp(-at*at*18.)*.22; }
    g.rgb*=.72+.28*abs(n.z); c=mix(c,g.rgb,m); al=max(al,m);
    /* While it is gold, so is the light on what is around it. */
    float gold=reveal==4?(1.-a)*min(1.,b):0.; c=mix(c,vec3(1.,.55,.12)*lum(c)*1.1,gold*(1.-m)*.85); c+=vec3(.95,.5,.09)*(1.-m)*gold*exp(-max(dist,0.)/(C.w*.1))*.8;
  }
  if(d>0.){ vec3 k=dust(p); c+=k; al=clamp(al+lum(k),0.,1.); }
  c=c/(1.+max(vec3(0.),c-.92)*.5); c+=(h1(gl_FragCoord.xy+T)-.5)/255.; o=vec4(min(c,vec3(1.))*al,al);
}`;

const NAMES = ["R", "C", "M", "F", "K", "L", "U", "T", "a", "f", "win", "b", "d", "l", "shade", "on", "reveal", "kind", "over", ...LIGHT_NAMES] as const;
interface Glass { who: WebGLTexture; art: WebGLTexture; canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; at: Record<(typeof NAMES)[number], WebGLUniformLocation | null>; front: WebGLTexture; back: WebGLTexture; hasBack: boolean }
let glass: Glass | null | undefined;
function make(): Glass | null {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); }
  gl.bindAttribLocation(program, 0, "p"); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)])) as Glass["at"];
  const g = { canvas, gl, at, front: gl.createTexture()!, back: gl.createTexture()!, who: gl.createTexture()!, art: gl.createTexture()!, hasBack: false };
  gl.uniform1i(at.F, 0); gl.uniform1i(at.K, 1); gl.uniform1i(at.W, 2); gl.uniform1i(at.A, 3);
  // Until the back is there: its blue.
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.back); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([32, 52, 120, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return g;
}
const ready = () => { if (glass === undefined || glass?.gl.isContextLost()) glass = make(); return glass; };
function put(g: Glass, unit: number, texture: WebGLTexture, img: TexImageSource) {
  const { gl } = g;
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/** Not every server lets a page work with its pictures. This one hands on the same picture so that it does. */
export const workable = (url: string) => (/limitlesstcg/.test(url) ? `https://wsrv.nl/?url=${encodeURIComponent(url.replace(/^https:\/\//, ""))}&w=734&output=webp&q=90` : url);
const kept = new Map<string, Promise<HTMLImageElement | undefined>>();
/** The picture of a card, to work with. */
export function picture(url: string): Promise<HTMLImageElement | undefined> {
  const src = workable(url);
  let one = kept.get(src);
  if (!one) {
    if (kept.size > 60) kept.delete(kept.keys().next().value!);
    kept.set(src, one = new Promise((done) => { const img = new Image(); img.crossOrigin = "anonymous"; img.referrerPolicy = "no-referrer"; img.onload = () => img.decode().then(() => done(img), () => done(img)); let again = false;
      // Shown on the page before, it may lie in the browser's store in a way that can't be worked with: then it is asked for once more.
      img.onerror = () => { if (!again && !/[?&]/.test(src)) { again = true; img.src = `${src}?cors`; return; } kept.delete(src); done(undefined); }; img.src = src; }));
  }
  return one;
}
/** Has everything ready, so that nothing is waited for later. False where it can't be shown. */
export async function warm(): Promise<boolean> {
  const g = ready();
  if (!g) return false;
  if (!g.hasBack) { const img = await picture(BACK); if (img && !g.hasBack && !g.gl.isContextLost()) { put(g, 1, g.back, img); g.hasBack = true; } }
  return true;
}
/** Puts the canvas into `into` with this card, and returns how to draw it. `lit` is the light of its kind. */
export function show(into: HTMLElement, img: HTMLImageElement, lit: Lit = { sheen: PAPER }): { draw: (look: Look3D) => void; done: () => void } | undefined {
  const g = ready();
  if (!g) return;
  const { gl, at, canvas } = g;
  const { sheen, who, art, box = [.08, .11, .92, .53] } = lit, slow = slowly(), nobody = document.createElement("canvas"); nobody.width = nobody.height = 1;
  let W = 0, H = 0, dots = 1, most = 2.6e6;
  // As sharp as the screen, up to what is no work for it.
  const fit = () => { W = innerWidth; H = innerHeight; dots = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (W * H))); canvas.width = Math.round(W * dots); canvas.height = Math.round(H * dots); gl.viewport(0, 0, canvas.width, canvas.height); };
  into.append(canvas); fit(); put(g, 0, g.front, img); put(g, 2, g.who, who ?? nobody); put(g, 3, g.art, art ?? nobody); addEventListener("resize", fit);
  setSheen(gl, at, sheen); gl.uniform4f(at.box, ...box); gl.uniform1f(at.framed, art ? 1 : 0);
  const draw = (k: Look3D) => {
    if (gl.isContextLost()) return;
    if (slow(performance.now())) { most = 1.2e6; fit(); }
    const [sx, cx, sy, cy, sz, cz] = [Math.sin(k.rx), Math.cos(k.rx), Math.sin(k.ry), Math.cos(k.ry), Math.sin(k.rz), Math.cos(k.rz)];
    // Turned about its long side, then its short one, then in its own plane: the columns are where its sides point.
    gl.uniformMatrix3fv(at.M, false, [cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, sy, -sx * cy, cx * cy]);
    gl.uniform2f(at.R, canvas.width, canvas.height); gl.uniform4f(at.C, k.x * dots, k.y * dots, Math.max(2, k.w * dots), Math.max(2, k.h * dots));
    // The light is where the pointer would be: it goes by how the card leans, and by the light that passes over it.
    const to = (x: number) => Math.min(1.2, Math.max(-.2, x));
    gl.uniform2f(at.v, to(.5 + sy * .9 + k.l * .42), to(.5 - sx * cy * 1.2)); gl.uniform1f(at.tick, k.t);
    gl.uniform3f(at.L, ...k.light); gl.uniform3f(at.U, ...k.full);
    for (const [n, v] of [["T", k.t], ["a", k.a], ["f", k.f], ["win", k.window ?? 0], ["b", k.b], ["d", k.d ?? 0], ["l", k.l], ["shade", k.shade], ["on", k.on]] as const) gl.uniform1f(at[n], v);
    gl.uniform1i(at.reveal, k.reveal); gl.uniform1i(at.kind, k.foil); gl.uniform1i(at.over, k.over ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { draw, done: () => { removeEventListener("resize", fit); if (canvas.parentElement === into) canvas.remove(); } };
}
