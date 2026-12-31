// The foil of a card that is held, as the printed one has it: on the picture, round it, or all over, in the pattern of its time (lib/foil.ts).
// Whoever is on the card is printed without it. It is under the ink, so it shines in the colours of the picture, and only where the light falls on it. A card without foil has none here either.
import { deskOf } from "./stages";
import { cardKey } from "@/lib/fullArtCards";
import { foilAt, FINISHES, PATTERNS, REVERSES, type Foil, type Foils } from "@/lib/foil";
import { SHAPE } from "@/lib/frames";
import { SHEEN } from "@/lib/cardSheen";
import { LIGHT, LIGHT_NAMES, PAPER, setSheen, type Lit } from "./sheen";
import { picture } from "./glass";
import { outline } from "./pop";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "", FILE = `${BASE}/foils.json`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D F, M; uniform float known, on; uniform int kind, pat, rev, type; in vec2 u; out vec4 o;
${LIGHT}
#define TAU 6.2831853
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+7.1)); }
float noise(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h1(i),h1(i+vec2(1,0)),q.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),q.x),q.y); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 hue(float x){ return .5+.5*cos(TAU*(x+vec3(0.,.33,.67))); }
float in_(vec2 p, vec4 b, float e){ return smoothstep(b.x-e,b.x+e,p.x)*smoothstep(b.z+e,b.z-e,p.x)*smoothstep(b.y-e,b.y+e,p.y)*smoothstep(b.w+e,b.w-e,p.y); }
/* Each spot is lit from its own side: it comes and goes as the card tips. */
float lit(float own){ return .25+.75*pow(.5+.5*cos(TAU*(own+(v.x-.5)*1.1+(v.y-.5)*.7)),2.); }
float ridge(float x){ float w=fwidth(x); return mix(.5+.5*sin(x),.5,smoothstep(.7,2.2,w)); }
/* How bright (x) and which colour (y) the foil of its time is there. */
vec2 pattern(vec2 p){
  float s=0.,c=0.;
  if(pat==0){ s=.38; for(int i=0;i<3;i++){ float z=i==0?4.5:i==1?8.:14.; vec2 q=p*z+float(i)*4.7,n=floor(q),k=h2(n),w=fract(q)-.5-(k-.5)*.4; float r=length(w),a=atan(w.y,w.x)+k.x*3.,ray=pow(abs(cos(a*(k.y>.5?3.:2.))),9.); float b=(smoothstep(.3,0.,r)*ray*.9+smoothstep(.13,0.,r))*step(.35,k.y)*lit(k.x); s+=b; c+=b*k.x*.3; } }
  else if(pat==1){ s=.32; for(int i=0;i<3;i++){ float z=i==0?5.:i==1?10.:19.; vec2 q=p*z+float(i)*3.7,n=floor(q),k=h2(n); float R=.12+.2*k.x,e=min(.09,fwidth(p.x)*z*1.5+.015),r=length(fract(q)-.5-(k-.5)*2.*max(0.,.48-R-e)); float b=(k.y>.62?smoothstep(e,0.,abs(r-R)-.018):smoothstep(R+e,R-e,r)*(.55+.45*r/R))*step(.3,h1(n+2.7))*lit(k.y+k.x); s+=b*.8; c+=b*k.x*.35; } }
  else if(pat==2){ float n=floor(p.y*46.); s=.2+.8*pow(h1(vec2(n,3.)),1.6)*lit(h1(vec2(n,9.)))*(.7+.3*ridge(p.y*46.*TAU)); c=h1(vec2(n,5.))*.12; }
  else if(pat==3){ s=.5+.2*noise(vec2((p.x+p.y*.5)*9.,1.)); }
  else if(pat==6){ s=.5+.2*noise(vec2(p.y*9.,1.)); c=p.y*.25; }
  else if(pat==4){ float w=noise(p*vec2(5.,7.))+.5*noise(p*vec2(11.,15.)+4.); s=.2+.8*pow(1.-abs(fract(w*4.+(v.x-.5)*.4)-.5)*2.,3.); c=w*.3; }
  else { float n=noise(vec2(p.x*30.,2.))*.6+noise(vec2(p.x*75.,7.))*.4; s=.16+1.1*pow(n,2.); c=n*.15; }
  return vec2(s,c);
}
/* The sign of its type, one wide, round the middle. z is how large it is on the card. */
float sign_(vec2 w, float z){ if(type<0||max(abs(w.x),abs(w.y))>.49) return 0.; return textureLod(M,vec2((float(type)+w.x+.5)/11.,w.y+.5),max(0.,log2(96.*fwidth(u.x)/z))).r; }
float disc(vec2 w, float r, float e){ return smoothstep(r+e,r-e,length(w)); }
float ball(vec2 w, float e){ float r=length(w), k=smoothstep(.46+e,.46-e,r)-smoothstep(.38+e,.38-e,r)*.0; return k*smoothstep(.035-e,.035+e,abs(w.y))*smoothstep(.17-e,.17+e,r)+smoothstep(.11+e,.11-e,r); }
vec2 turn(vec2 w, float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c)*w; }
/* What is printed in a reverse one, from 0 to 1. */
float print_(vec2 p){
  float e=fwidth(p.x)*1.5;
  if(rev==1){ float s=.0; for(int i=0;i<2;i++){ vec2 q=p*(i==0?3.2:5.5)+float(i)*2.3,n=floor(q),h=h2(n),w=fract(q)-.5-(h-.5)*.2; float r=length(w),a=atan(w.y,w.x); s+=smoothstep(.4,.05,r)*pow(.5+.5*cos(a*(12.+floor(h.x*6.))),3.)*(.4+.6*ridge(r*70.))*lit(h.y)*1.1; } return s; }
  if(rev==2||rev==7){ float s=0.; for(int i=0;i<3;i++){ float z=i==0?3.1:i==1?5.2:9.; vec2 q=p*z+float(i)*3.7; q.x+=mod(floor(q.y),2.)*.5; vec2 n=floor(q),h=h2(n+float(i)); vec2 w=turn(fract(q)-.5-(h-.5)*.2,(h.x-.5)*1.3); float g=sign_(w*1.3,.77/z)*step(i==0?.45:.25,h1(n+5.1)); s=max(s,g*(.45+.55*lit(h.y))*(i==0?.7:1.)); } return s; }
  if(rev==3){ vec2 q=p*15.; q.x+=mod(floor(q.y),2.)*.5; float a=sign_((fract(q)-.5)*1.05,1./15.), b=sign_((p-vec2(.72,1.02))/.66,.66); return mix(a*.75,.55+.45*(1.-a),b); }
  if(rev==4){ float x=p.x*8., k=abs(fract(x)-.5), y=p.y*6.4-k*.62+mod(floor(x),2.)*.5; float odd=mod(floor(y)+floor(x*.5),2.); vec2 w=vec2(fract(x)-.5,(fract(p.y*6.4-.31+.12+mod(floor(x),2.)*.5+.0)-.5)*1.25); return mix(.12,.6,odd)+sign_(w*1.25,.1)*(odd>.5?-.45:.45)*step(.0,1.)+.25*smoothstep(.05,.0,fract(y)); }
  if(rev==5){ vec2 q=p*9.,n=floor(q); float a=9.,b=9.; vec2 id=n; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=n+vec2(x,y); float r=length(g+.5+(h2(g)-.5)*.7-q); if(r<a){ b=a; a=r; id=g; } else if(r<b) b=r; }
    vec2 h=h2(id), at=id+.5+(h-.5)*.7; float s=smoothstep(.03,.12,b-a)*(.18+.3*h.x); if(h1(id+3.)>.66) s=max(s*.5,sign_(turn(q-at,(h.y-.5)*.9)*1.15,.1)*.8);
    vec2 w=p-vec2(.75,.98); float r=length(w); if(r<.2){ s=sign_(w/.27,.27)*.9+smoothstep(e,0.,abs(r-.165)-.006)*.7+.12; float k=floor((atan(w.y,w.x)/TAU+.5)*24.); } return s; }
  if(rev==6){ vec2 w=(p-vec2(.5,.98))/.44; float r=length(w); return smoothstep(.5+e*2.,.5-e*2.,r)*(.35+.6*(1.-sign_(w*1.02,.44))*step(r,.5)); }
  if(rev==8){ vec2 q=p*23.,w=fract(q)-.5; float a=atan(w.y,w.x)/TAU*4.+length(w)*.9; return step(.5,fract(a))*.75*lit(h1(floor(q*.25)))+.1; }
  if(rev==9){ vec2 q=p*8.; q.x+=mod(floor(q.y),2.)*.5; vec2 n=floor(q); return ball(fract(q)-.5,e*8.)*.8*lit(h1(n)); }
  return 0.;
}
void main(){
  vec3 c=texture(F,u).rgb; float l=lum(c); vec2 p=u*vec2(1.,1.397), d=(u-v)*vec2(1.,1.2);
  float near=exp(-dot(d,d)*5.5), way=u.x*.75+u.y*.5+(v.x-.5)*.55+(v.y-.5)*.35, face=in_(u,vec4(.035,.026,.965,.974),.004), art=artAt(u), where=face, col=.62, s=.6, k=0., dark=0.; vec3 white=vec3(0.);
  if(kind==1||kind==4||kind==8||kind==9){ where=art; }
  if(kind==2){ where=face*(1.-art); }
  if(kind==1||kind==4){ vec2 a=pattern(p); s=a.x; k=a.y;
    if(kind==4){ float g=print_(p); s=.42+.8*g; dark=rev==10||rev==11?0.:.24*(1.-min(1.,g)); where=art; if(rev==8) where=face; if(rev==7) where=max(where,face*.5*sign_((p-vec2(.5,1.))/.55,.55)); } }
  else if(kind==2){ float g=print_(p); s=rev==0?.52:rev==1?.14+g:.26+.7*g; dark=rev==0?0.:(rev==1?.3:.27)*(1.-min(1.,g*1.15)); col=.5; }
  /* The strong ones of the old times: the foil of their time on the picture, and a plain one round it. */
  else if(kind==3){ s=.55; if(pat<2){ vec2 a=pattern(p); s=mix(s,a.x,art); k=a.y*art; } }
  else if(kind==5||kind==6){
    /* Pressed lines that go round the shapes in the picture, and catch the light one after another. */
    vec2 e=vec2(2.5)/vec2(textureSize(F,0)); vec2 g=vec2(lum(textureLod(F,u+vec2(e.x,0.),1.).rgb)-lum(textureLod(F,u-vec2(e.x,0.),1.).rgb),lum(textureLod(F,u+vec2(0.,e.y),1.).rgb)-lum(textureLod(F,u-vec2(0.,e.y),1.).rgb));
    float r=ridge(length((p-vec2(.5,.6))*vec2(1.,.8))*330.+textureLod(F,u,3.).g*26.), glint=pow(max(0.,1.-length(g*3.2+(u-v)*1.1)),5.);
    s=.32+.45*r; col=kind==6?.16:.42; white=(kind==6?vec3(1.,.86,.5):vec3(1.))*(glint*smoothstep(.02,.12,length(g))*.3+pow(r,6.)*near*.07); }
  else { s=kind==9?.3:.4;
    if(kind==9){ s+=.4*max(pow(ridge((p.x+p.y)*TAU*26.),4.),pow(ridge((p.x-p.y)*TAU*26.),4.)); }
    else for(int i=0;i<2;i++){ vec2 q=p*(i==0?42.:71.)+float(i)*5.3,n=floor(q),h=h2(n); float r=length(fract(q)-.5-(h-.5)*.6),z=smoothstep(.12+.16*h.y,0.,r)*step(.5,h1(n+3.3))*pow(max(0.,cos(TAU*(h.x+(v.x-.5)*1.6+(v.y-.5)))),8.); s+=z*1.3; white+=vec3(z)*.12*near; } }
  /* Whoever is on it is printed over the foil, which is only round them. What light is on them is their own (sheen.ts). */
  where*=foil*(1.-badgeAt(u));
  float who=whoAt(u);
  where*=rev==11&&kind==4?mix(who,1.,1.-known):1.-who;
  /* A band of light goes over it as it tips, with the colours of the rainbow beside each other. */
  float band=pow(.5+.5*cos(TAU*(way*.95-.28)),2.5), window=(kind==1||kind==4)?1.:0.;
  vec3 ray=mix(vec3(.8),hue(way*1.7+k),min(1.,col*1.2));
  /* Light goes through the ink and back. The foil behind a picture shows through dark ink too; anywhere else that stays dark, so that all can be read. */
  vec3 ink=mix(c,sqrt(c),.35+.35*window)*1.05+mix(.015,.17,window)*smoothstep(.015,.14,l+.06*window);
  vec3 y=ink*ray*s*(mix(.12,.22,window)+band*mix(.75,1.15,window)+near*.75)*(1.-.45*smoothstep(.75,1.,l))+white*1.5;
  /* Light is added, as on a screen, and between the shiny parts of a print it is a little darker. */
  vec3 lightened=clamp((y*where+sheen(u,c,who)*face)*on,0.,1.); o=vec4(lightened,max(lum(lightened),dark*where*on));
}`;
const NAMES = ["F", "M", "known", "kind", "pat", "rev", "type", "on", ...LIGHT_NAMES] as const;
interface Stage { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; at: Record<(typeof NAMES)[number], WebGLUniformLocation | null>; tex: WebGLTexture[]; marks?: boolean }
let list: Promise<Foils> | undefined;
/** One that was let go still settles back while the next is held already: each has a canvas of its own. */
const places = deskOf<Stage>(3);
function make(): Stage | null {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 p; out vec2 u; void main(){ u=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }"], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); }
  gl.bindAttribLocation(program, 0, "p"); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.holo = "";
  const at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)])) as Stage["at"];
  gl.uniform1i(at.F, 0); gl.uniform1i(at.W, 1); gl.uniform1i(at.M, 2); gl.uniform1i(at.A, 3);
  return { canvas, gl, at, tex: [0, 1, 2, 3].map(() => gl.createTexture()!) };
}
function put({ gl, tex }: Stage, unit: number, img: TexImageSource) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[unit]);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
/** The signs of the types, side by side (public/marks.png). */
let signs: Promise<HTMLImageElement | undefined> | undefined;
const marks = () => (signs ??= new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { signs = undefined; done(undefined); }; i.src = `${BASE}/marks.png`; }));
/** The shapes of the pictures (lib/frames.ts). */
let shapes: Promise<HTMLImageElement | undefined> | undefined;
async function shapeOf(frame?: number): Promise<HTMLCanvasElement | undefined> {
  if (frame === undefined) return;
  const all = await (shapes ??= new Promise((done) => { const i = new Image(); i.onload = () => i.decode().then(() => done(i), () => done(i)); i.onerror = () => { shapes = undefined; done(undefined); }; i.src = `${BASE}/frames.webp`; })), x = (frame % SHAPE.across) * SHAPE.w, y = Math.floor(frame / SHAPE.across) * SHAPE.h;
  if (!all || y + SHAPE.h > all.naturalHeight) return;
  const one = document.createElement("canvas"); one.width = SHAPE.w; one.height = SHAPE.h;
  one.getContext("2d")!.drawImage(all, x, y, SHAPE.w, SHAPE.h, 0, 0, SHAPE.w, SHAPE.h);
  return one;
}
/** Which foil the card in a picture has, if any. */
export const foilOf = (url: string): Promise<Foil | undefined> => (list ??= fetch(FILE).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Foils>; })).then((all) => foilAt(all, cardKey(url)), (e) => { list = undefined; throw e; });
export interface Held { /** Fewer dots, where drawing takes too long. */ ease: () => void; /** `x` and `y` are where it is held, from 0 to 1, and `on` how much. */ draw: (x: number, y: number, on: number) => void; done: () => void }
/** Whether the foil of a card is all over it, not only on its picture or round that. */
const isWhole = (url: string) => foilOf(url).then((f) => !!f && /[wtgs]/.test(f.finish), () => false);
/** How the light is on the card in a picture, for whoever draws it otherwise (glass.ts). */
export async function litOf(url: string): Promise<Lit> { const [foil, who] = await Promise.all([foilOf(url).catch(() => undefined), outline(url, isWhole(url))]); return foil ? { sheen: SHEEN[foil.mood], who, box: foil.box, art: await shapeOf(foil.frame) } : { sheen: PAPER }; }
/** One without foil: only the light on the paper. */
const PLAIN: Foil = { mood: "paper", finish: "n", pattern: "star", reverse: "plain", box: [0, 0, 1, 1], type: -1 };
/** Puts the light over `img`. */
export async function holo(img: HTMLImageElement): Promise<Held | undefined> {
  const url = img.currentSrc || img.src, foil = (await foilOf(url)) ?? PLAIN;
  const [face, who, all, art] = await Promise.all([picture(url), outline(url, isWhole(url)), foil.type >= 0 ? marks() : undefined, shapeOf(foil.frame)]);
  if (!face) throw new Error("not loaded");
  if (!img.isConnected || (img.currentSrc || img.src) !== url) return;
  const me = {}, s = places.take(me, make);
  if (!s) return;
  const { gl, at, canvas } = s;
  put(s, 0, face);
  const nobody = document.createElement("canvas"); nobody.width = nobody.height = 1;
  put(s, 1, who ?? nobody);
  put(s, 3, art ?? nobody); gl.uniform1f(at.framed, art ? 1 : 0);
  if (all && !s.marks) { put(s, 2, all); s.marks = true; }
  gl.uniform1f(at.known, who ? 1 : 0); gl.uniform1i(at.type, all ? foil.type : -1);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  gl.uniform4f(at.box, ...foil.box); gl.uniform1i(at.kind, FINISHES.indexOf(foil.finish)); gl.uniform1i(at.pat, PATTERNS.indexOf(foil.pattern)); gl.uniform1i(at.rev, REVERSES.indexOf(foil.reverse));
  setSheen(gl, at, SHEEN[foil.mood]); gl.uniform1f(at.tick, 0);
  let last: [number, number, number] = [.5, .5, 0], part = 1;
  const mine = () => places.has(me) && !gl.isContextLost();
  const paint = () => { if (!mine()) return; if (still) gl.uniform2f(at.v, .62, .36); else gl.uniform2f(at.v, last[0], last[1]); gl.uniform1f(at.on, last[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // The card can change its size while it is held: this goes along, in the same frame.
  const fit = () => {
    if (!mine() || !img.clientWidth) return;
    canvas.width = Math.round(img.clientWidth * Math.min(2, devicePixelRatio || 1) * part); canvas.height = Math.round(canvas.width * img.clientHeight / img.clientWidth);
    gl.viewport(0, 0, canvas.width, canvas.height);
    canvas.style.cssText = `position:absolute;z-index:1;left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${img.offsetWidth}px;height:${img.offsetHeight}px;pointer-events:none;border-radius:inherit`;
    paint();
  };
  fit();
  const sizes = new ResizeObserver(fit);
  sizes.observe(img);
  return {
    ease: () => { part = .6; fit(); },
    draw: (x, y, on) => { if (!mine()) return; last = [x, y, on]; paint(); if (canvas.parentElement !== img.parentElement) img.parentElement?.append(canvas); },
    done: () => { sizes.disconnect(); if (places.leave(me)) canvas.remove(); },
  };
}
