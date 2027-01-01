// Water drops for the kitchen of Quaxly and Quaxwell. In every drop hangs the whole painting of that card, upside down and small, the way a real drop shows a room; its edge, the blue at the lower right and the white glint are those of the two drops painted on Quaxly's card.
import { BIT, rnd, type Kit, type Shader } from "./engine";

/** Each is drawn with `k.bit`: its middle and its size travel where the light would be. */
export const DROPS: Shader = [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D O;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard;
  float a0=atan(q.y,q.x), f=k.y; vec2 z=vec2(q.x/f,q.y); float big=smoothstep(8.,34.,c.z*400.); z*=1.05+mix(.035,.014,big)*sin(a0*3.+k.x)+mix(.025,.010,big)*sin(a0*5.+k.x*2.); float r=length(z), e=max(fwidth(r),.004); if(r>1.) discard;
  vec2 C=c.xy*1000., d=w-C, s=mix(C*.35+vec2(238.,260.),vec2(400.,452.),big)-d*(mix(340.,265.,big)/max(c.z*400.,1.))*(.62+.55*r*r); vec3 b=texture(O,clamp((s-30.)/vec2(674.,842.),.002,.998)).rgb;
  vec3 pale=vec3(.80,.90,.93); b=mix(mix(vec3(.45,.72,.86),b,.35),b*vec3(.90,1.,1.05)+vec3(.02,.04,.05),big);
  /* The flat shapes of the painted ones: a pale edge, blue at the lower right, a green-blue beside it. */
  float blue=smoothstep(-e,e,length(z-vec2(-.17,-.15))-mix(.80,.94,big)), green=smoothstep(-e,e,length(z-vec2(-.17,-.15))-mix(.72,.87,big)), light=smoothstep(-e,e,length(z-vec2(.13,.11))-mix(.86,.97,big));
  b=mix(b,mix(b,vec3(.40,.78,.80),.55),green); b=mix(b,mix(vec3(.09,.55,.78),b,.18),blue); b=mix(b,pale,light*.85); b=mix(b,vec3(.94,.97,.93),smoothstep(-e,e,r-mix(.90,.965,big))*mix(.55,1.,smoothstep(6.,16.,c.z*400.)));
  float g=length((z-vec2(-.40,-.42))*mat2(.8,-.6,.6,.8)/mix(vec2(.19,.11),vec2(.15,.07),big)), h=length(z-vec2(.52,.56))/mix(.07,.035,big); b=mix(b,vec3(1.),max(smoothstep(1.+e*6.,1.-e*6.,g),smoothstep(1.+e*12.,1.-e*12.,h)));
  o=vec4(b,c.a*smoothstep(1.,1.-e*1.5,r)); }`];
export const drop = (k: Kit, x: number, y: number, size: number, a = 1, narrow = 1, turn = 0, seed = 0) => { if (size > .4 && a > .01) k.bit(x, y, size, turn, x / 1000, y / 1000, size / 400, a, seed, narrow); };
/** Those that hit the mirror: they stick, hang a moment, and run down, each in its own hurry. `face` is left free. */
export function onGlass(k: Kit, t: number, at: number, n: number, face: number[], gone: number, seed = 0) {
  const g = t - at; if (g < 0) return;
  for (let i = 0; i < n; i++) {
    const s = seed + i * 11, x = 60 + 610 * ((i * .618 + rnd(seed)) % 1), y0 = 90 + 560 * rnd(s + 1), size = 7 + 13 * rnd(s + 2) ** 2, wait = .25 + .9 * rnd(s + 3), run = Math.max(0, g - wait), y = y0 + 70 * run + 210 * rnd(s + 4) * run * run; if (Math.hypot(x - face[0], y - face[1]) < face[2] + size || (Math.abs(x - face[0]) < face[2] + size && y0 < face[1])) continue;
    const grow = Math.min(1, g / (.06 + .05 * rnd(s + 5))), a = 1 - Math.max(0, Math.min(1, (t - gone) / .5)); drop(k, x + 3 * Math.sin(run * 5 + i) * Math.min(1, run), y, size * grow * (1 + .25 * Math.max(0, 1 - g * 5)), a, 1 - .28 * Math.min(1, run * 1.6), 0, i);
  }
}
/** Water that flies off a round head: from its edge, outwards, as streaks that become drops. `head` is its middle and its two radii. */
export function burst(k: Kit, t: number, at: number, n: number, how: number, head: number[], face: number[], seed = 0) {
  const g = t - at; if (g < 0 || g > 1.55) return; const [hx, hy, rx, ry] = head;
  for (let i = 0; i < n; i++) {
    const s = seed + i * 3, h = g - .16 * rnd(s + 50) ** 2; if (h <= 0) continue; const a = -Math.PI * (.03 + .94 * rnd(s)), c = Math.cos(a), b = Math.sin(a), v = (250 + 720 * rnd(s + 100)) * how, d = 1 - Math.exp(-h * 2.1), fall = 560 * h * h;
    const x = hx + c * (rx + v * .48 * d), y = hy + b * (ry + v * .40 * d) + fall, vx = c * v * Math.exp(-h * 2.1), vy = b * v * .84 * Math.exp(-h * 2.1) + 1120 * h, fast = Math.min(1, Math.hypot(vx, vy) / 620), size = (2.5 + 15 * rnd(s + 300) ** 3) * (1 + .6 * h) * Math.min(1, h / .05) * (1 - Math.max(0, Math.min(1, (h - 1) / .3)));
    if (y > 890 || Math.hypot(x - face[0], y - face[1]) < face[2] + size) continue; drop(k, x, y, size * (1 + .35 * fast), 1, 1 - .55 * fast, Math.atan2(vy, vx) - Math.PI / 2, i);
  }
}
