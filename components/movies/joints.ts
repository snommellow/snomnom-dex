// A figure cut into its limbs, each hanging from its joint: one sheet of pieces (him.webp), one shader, and a skeleton that says where every joint is just now.
import { type Kit, type Shader } from "./engine";
import { figureOf } from "./hand";

/** Where a piece was printed (x, y, wide, high, in dots of the card), and where it is on the sheet (the same four, 0 to 1). */
export type Cut = number[];
export interface Bone { cut: Cut; /** The joint it turns round, where it was printed. */ at: number[]; /** What it hangs from. */ of?: string; /** Where its far end was printed: which way it is long. */ to: number[] }
/** How it is held just now: turned by `r` round its joint; `bend` curls it, more toward its end; `wave` runs along it; `long` makes it longer or shorter; `dx`, `dy` move the joint itself. */
export interface Hold { r?: number; bend?: number; wave?: number; long?: number; dx?: number; dy?: number; on?: number }
/** All of it: where the root is, how large, how far round, and `tilt`, which leans the whole of it away from us (across, and up and down). */
export interface Stand { x: number; y: number; s: number; r: number; tilt?: number[] }

/** The shader for all its pieces. `look` changes the colour `c` at `w` (where it is now); `own` is where it was printed. */
export const jointed = (uniforms: string, look: string, more = "", beat = 6): Shader => {
  const [v, f] = figureOf([0, 0, 1, 1], `${uniforms} uniform float piece;`, `vec2 d_=p-mid; float u_=clamp(dot(d_,way.xy)/way.z,0.,1.5); p+=way.xy*dot(d_,way.xy)*(hold.x-1.); p=turn(p,mid,hold.y*u_*u_+hold.z*u_*sin(T*${beat.toFixed(2)}-u_*2.4));`, look, more);
  return [v.replace("uniform float T, env, face;", "uniform float T, env, face; uniform vec4 part, cell, lean; uniform vec3 way, hold; uniform vec2 hub;").replace("u=a; vec2 p=vec2(0.0,0.0)+a*vec2(1.0,1.0)", "u=cell.xy+a*cell.zw; vec2 p=part.xy+a*part.zw").replace("+pose.xy; w=p;", "+pose.xy; p-=hub; p=hub+vec2(dot(lean.xy,p),dot(lean.zw,p)); w=p;"), f];
};

export function skeleton(bones: Record<string, Bone>, root: string, stand: Stand, holds: Record<string, Hold>) {
  const done: Record<string, { x: number; y: number; r: number }> = {}, lean = stand.tilt ?? [1, 0, 0, 1];
  /** A printed place of a piece, from its joint, as the piece is bent just now; and how far round it is there. */
  const bent = (name: string, [px, py]: number[]) => {
    const b = bones[name], h = holds[name] ?? {}, ax = b.to[0] - b.at[0], ay = b.to[1] - b.at[1], l = Math.hypot(ax, ay); let x = px - b.at[0], y = py - b.at[1]; const d = (x * ax + y * ay) / l, u = Math.max(0, Math.min(1.5, d / l)), r = (h.bend ?? 0) * u * u, far = d * ((h.long ?? 1) - 1) / l;
    x += ax * far; y += ay * far; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r), r];
  };
  const frame = (name: string): { x: number; y: number; r: number } => done[name] ??= (() => {
    const b = bones[name], h = holds[name] ?? {}; if (name === root || !b.of) return { x: stand.x, y: stand.y, r: stand.r + (h.r ?? 0) };
    const up = frame(b.of), [x, y, more] = b.of === root && holds[root]?.long !== undefined ? [b.at[0] + (h.dx ?? 0) - bones[root].at[0], b.at[1] + (h.dy ?? 0) - bones[root].at[1], 0] : bent(b.of, [b.at[0] + (h.dx ?? 0), b.at[1] + (h.dy ?? 0)]), c = Math.cos(up.r), s = Math.sin(up.r);
    return { x: up.x + stand.s * (x * c - y * s), y: up.y + stand.s * (x * s + y * c), r: up.r + more + (h.r ?? 0) };
  })();
  /** Without the lean: where a printed place of a piece is now. */
  const inside = (name: string, at: number[]) => { const f = frame(name), c = Math.cos(f.r), s = Math.sin(f.r), [x, y] = name === root ? [at[0] - bones[name].at[0], at[1] - bones[name].at[1]] : bent(name, at); return [f.x + stand.s * (x * c - y * s), f.y + stand.s * (x * s + y * c)]; };
  return {
    frame, inside,
    /** Where it is on the card, as one sees it. */ where: (name: string, at: number[]) => { const [x, y] = inside(name, at), dx = x - stand.x, dy = y - stand.y; return [stand.x + lean[0] * dx + lean[1] * dy, stand.y + lean[2] * dx + lean[3] * dy]; },
    draw: (k: Kit, program: string, order: string[], all: Record<string, number | number[]>) => order.forEach((name, i) => {
      const b = bones[name], h = holds[name] ?? {}, f = frame(name); if (h.on === 0) return; const dx = b.to[0] - b.at[0], dy = b.to[1] - b.at[1], l = Math.hypot(dx, dy);
      k.net(k.programs[program], { M: 1, H: 3, res: k.res, cam: k.cam, face: 1, open: 0, alpha: 1, squash: [1, 1], part: b.cut.slice(0, 4), cell: b.cut.slice(4), mid: b.at, pose: [f.x, f.y, stand.s, f.r], way: [dx / l, dy / l, l], hold: [h.long ?? 1, h.bend ?? 0, h.wave ?? 0], lean, hub: [stand.x, stand.y], piece: i, ...all });
    }),
  };
}
/** How far a limb has to turn, and how much longer it has to be, so that its end comes to `to` when its joint is at `from` and what it hangs from is turned by `up`. */
export const reach = (bone: Bone, from: number[], to: number[], up: number, size: number): Hold => {
  const a0 = Math.atan2(bone.to[1] - bone.at[1], bone.to[0] - bone.at[0]), l0 = Math.hypot(bone.to[0] - bone.at[0], bone.to[1] - bone.at[1]), a = Math.atan2(to[1] - from[1], to[0] - from[0]); let r = a - a0 - up; r = Math.atan2(Math.sin(r), Math.cos(r));
  return { r, long: Math.max(.6, Math.min(1.5, Math.hypot(to[0] - from[0], to[1] - from[1]) / (l0 * size))) };
};
