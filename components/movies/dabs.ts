// Strokes of the brush in the air: long, pointed at the end, with the marks of the hair in them, in colours taken out of the painting they fly in.
import type { Kit } from "./engine";
import { bitsOf } from "./hand";

/** `k.x` 0: a stroke with paint in it, 1: a line drawn in ink with one flat colour, 2: a soft little light, 3: a star of four points, 4: a straight piece of lightning, `own` as thick as it is long, 5: a soft shadow. */
export const DABS = bitsOf(`float n=k.y*9., x=q.x*.5+.5;
  if(k.x<.5){ float arch=(h1(vec2(n,3.))-.5)*.5, y=q.y*2.1-arch*(1.-q.x*q.x), wide=.86*pow(x,.42)*pow(1.-x,.72); float hair=ns(vec2(q.x*2.+n*7.,y*9.+n*3.)); a=smoothstep(0.,.22,wide-abs(y)+(hair-.55)*.36*x)*smoothstep(0.,.10,x)*(.8+.2*hair); b*=.86+.26*hair; }
  else if(k.x<1.5){ float y=q.y*2.1-.25*(1.-q.x*q.x), wide=.62*pow(x,.5)*pow(1.-x,.8); float w_=fwidth(y); a=smoothstep(-w_,w_,wide-abs(y)); b=mix(b*.45,b,smoothstep(.02,.02+w_*2.,wide-abs(y)-.05)); }
  else if(k.x<2.5){ float r=length(q); a=smoothstep(1.,.0,r); a*=a; b+=.5*smoothstep(.35,0.,r); }
  else if(k.x>4.5){ float r=length(q); a=smoothstep(1.,.0,r); a*=a; }
  else if(k.x>3.5){ float w_=fwidth(q.y)*.9, end=smoothstep(1.,.90,abs(q.x)), wide=k.y*(.72+.28*ns(vec2(q.x*2.5+c.a*3.,k.y*90.))); a=smoothstep(-w_,w_,wide-abs(q.y))*end; float core=smoothstep(.0,.5,1.-abs(q.y)/max(wide,.001)); b=mix(b*vec3(.96,.58,.34),mix(b,vec3(1.),.55*core),smoothstep(.02,.4,core)); }
  else { vec2 g=abs(q); float s=max(smoothstep(.10,.0,g.x*(1.+2.*g.y))*smoothstep(1.,.1,g.y),smoothstep(.10,.0,g.y*(1.+2.*g.x))*smoothstep(1.,.1,g.x)), r=length(q); a=max(s,smoothstep(.34,.05,r)); a=clamp(a,0.,1.); b=mix(b,vec3(1.),smoothstep(.22,0.,r)*.9+.35*s); }`);
export type Dab = (x: number, y: number, size: number, turn: number, c: number[], a: number, kind?: number, own?: number) => void;
export const dabbing = (k: Kit): Dab => (x, y, size, turn, c, a, kind = 0, own = 0) => k.bit(x, y, size, turn, c[0], c[1], c[2], a, kind, own);
export const layDabs = (k: Kit, program: string) => { k.bits(k.programs[program]); k.clear(); k.gl.blendFuncSeparate(k.gl.SRC_ALPHA, k.gl.ONE_MINUS_SRC_ALPHA, k.gl.ONE, k.gl.ONE); };
/** Lightning: crooked, thick and thin, another way every few hundredths of a second. `long` is how long it stands. */
export function bolt(dab: Dab, age: number, long: number, x0: number, y0: number, x1: number, y1: number, size: number, seed: number, alpha: number, colours = [[1, .93, .45], [1, .99, .82]], steps = 7) {
  if (age < 0 || age > long) return;
  const q = Math.floor(age * 20), far = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / far, ny = (x1 - x0) / far, r = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; let px = x0, py = y0;
  for (let i = 1; i <= steps; i++) { const p = i / steps, off = i < steps ? (r(i + seed + q * 7) - .5) * Math.min(70, far * .34) : 0, x = x0 + (x1 - x0) * p + nx * off, y = y0 + (y1 - y0) * p + ny * off, l = Math.hypot(x - px, y - py) / 2; const thick = size * .42 * (1.15 - .75 * p) * (.7 + .6 * r(i + seed)), L = l * 1.06 + thick; dab((x + px) / 2, (y + py) / 2, L, Math.atan2(y - py, x - px), colours[i % colours.length], (age < long * .6 ? 1 : (long - age) / (long * .4)) * alpha, 4, Math.min(.5, thick / L)); px = x; py = y; }
}
