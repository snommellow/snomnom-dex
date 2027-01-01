// What the movies of the young ones have in common: one card each, and everything in them is cut out of that card.
import { BIT, ease, type Kit, type Movie, type Shader, type Sounds } from "./engine";
import { ART, frame, HOME, layHome } from "./hand";

export const CARD = { w: 733, h: 1024 };
/** What flies about, from a sheet of `n` pieces side by side (bits.webp). The last number of each is how far it has turned over: 1 is flat, 0 is its edge. */
export const sheetOf = (n: number): Shader => [BIT, `#version 300 es
precision highp float; in vec2 q, w; in vec4 c; in vec2 k; out vec4 o; uniform sampler2D B;
void main(){ if(w.x<30.||w.x>704.||w.y<30.||w.y>872.) discard; float f=max(abs(k.y),.16); vec2 z=vec2(q.x/f*(k.y<0.?-1.:1.),q.y); if(abs(z.x)>1.) discard; vec4 t=texture(B,vec2((floor(k.x+.5)+z.x*.48+.5)/${n}.,z.y*.48+.5)); o=vec4(t.rgb*c.rgb*(k.y<0.?.88:1.),1.)*t.a*c.a; }`];
/** One of them. */
export const fly = (k: Kit, kind: number, x: number, y: number, size: number, turn: number, a: number, over = 1, light = [1, 1, 1]) => k.bit(x, y, size, turn, light[0], light[1], light[2], a, kind, Math.abs(over) < .05 ? .05 : over);
/** How much is left of something that flies near a face. */
export const clear = (x: number, y: number, [fx, fy, r]: number[]) => { const d = (Math.hypot(x - fx, y - fy) - r) / 26; return d <= 0 ? 0 : d >= 1 ? 1 : d * d * (3 - 2 * d); };
export interface Young {
  end: number; top?: number; shots: Movie["shots"]; quake: Movie["quake"]; voice: number; more?: Record<string, number>; programs: Movie["programs"]; bits: number;
  /** Whatever still flies gets smaller and is gone before the card is at rest again. */ gone?: true;
  /** The ground, with what is its own. */ land: (t: number, env: number) => Record<string, number | number[]>;
  /** Everybody and everything in front of it. `fly` draws what was collected with `k.bit`. */ draw: (k: Kit, t: number, how: { env: number; over: () => void; put: () => void }) => void;
  score: (s: Sounds) => void;
}
/** It begins and ends as the card's own painting (home.webp), and what happens lies in between. */
export const young = ({ end, top = 130, shots, quake, voice, more = {}, programs, bits, gone, land, draw, score }: Young): Movie => ({
  end, card: CARD, art: ART, top, shots, quake, files: { land: 0, mask: 1, card: 2, him: 3, bits: 5, home: 9, ...more }, voices: [voice], net: [56, 64], programs: { ...programs, bits: sheetOf(bits), home: HOME }, score,
  paint: (k, t) => {
    const { gl, res, cam } = k, { env, vel, whole, ink, sheen } = frame(t, end, k.shot, true);
    gl.disable(gl.BLEND); k.quad(k.programs.land, { L: 0, M: 1, C: 2, res, cam, T: t, env, vel, open: 0, ink, whole, sheen, ...land(t, env) });
    gl.enable(gl.BLEND); if (whole >= 1) return;
    const left = gone ? 1 - ease(t, end - 2.75, end - 2.12) : 1;
    draw(left < 1 ? { ...k, bit: (x, y, size, ...rest) => k.bit(x, y, size * left, ...rest) } : k, t, { env, over: () => gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE), put: () => k.bits(k.programs.bits, { B: 5 }) });
    layHome(k, t, end, ink, CARD.w);
  },
});
