// For cards with many on them: what each of their pieces needs to be drawn, so that a movie only has to say where everybody is.
import type { Kit, Shader } from "./engine";

/** Everything a piece needs, at rest where it was printed. `at` moves it: x, y (how far from home), how large, how far round; `mid` is the point that stays. */
export const actor = (k: Kit, t: number, env: number) => (program: string, unit: number, mid: number[], at: number[] = [0, 0, 1, 0], more: Record<string, number | number[]> = {}) =>
  k.net(k.programs[program], { M: 1, H: unit, res: k.res, cam: k.cam, T: t, env, open: 0, alpha: 1, face: 1, squash: [1, 1], mid, pose: [mid[0] + at[0] * env, mid[1] + at[1] * env, 1 + (at[2] - 1) * env, at[3] * env], ...more });

/** For somebody whose body goes on beyond the card's edge: however they move or turn, what was printed at that edge stays over it, so nobody sees where the picture ends. `sides` is how far in from each edge (left, top, right, below) it may give way; 0 where they do not reach the edge. */
export const held = ([v, f]: Shader, [left, top, right, below]: number[]): Shader => {
  const gone = (edge: string, weight: string, need: string, to: string) => `{ vec2 e_=${edge}-mid; e_*=squash*pose.z; e_=vec2(e_.x*cos(r)-e_.y*sin(r),e_.x*sin(r)+e_.y*cos(r))+pose.xy; float n_=${weight}; ${to}n_*n_*(3.-2.*n_)*max(0.,env*14.+${need}); } `;
  return [v.replace("w=p; vec2 s=", (left ? gone("vec2(30.,b.y)", `clamp((${(30 + left).toFixed(1)}-b.x)/${left.toFixed(1)},0.,1.)`, "e_.x-30.", "p.x-=") : "") + (top ? gone("vec2(b.x,30.)", `clamp((${(30 + top).toFixed(1)}-b.y)/${top.toFixed(1)},0.,1.)`, "e_.y-30.", "p.y-=") : "") + (right ? gone("vec2(704.,b.y)", `clamp((b.x-${(704 - right).toFixed(1)})/${right.toFixed(1)},0.,1.)`, "704.-e_.x", "p.x+=") : "") + (below ? gone("vec2(b.x,872.)", `clamp((b.y-${(872 - below).toFixed(1)})/${below.toFixed(1)},0.,1.)`, "872.-e_.y", "p.y+=") : "") + "w=p; vec2 s="), f];
};
