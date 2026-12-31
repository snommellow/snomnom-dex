// A body that bends where a body bends. Every limb is a line of joints laid over the picture; what lies near a line goes along with it, softly, so that nothing tears.
export interface Limb {
  /** Its joints as printed: x, y, and how far it reaches there. */ way: [x: number, y: number, wide: number][];
  /** Which limb it grows out of, and at which of its joints. */ on?: [limb: number, joint: number];
  /** In front of the others: what both reach goes with this one. */ front?: number;
}
/** How far it is bent at each joint, in radians. `s` is 0 at its root and 1 at its tip. */
export type Bend = (limb: number, joint: number, s: number) => number;

export function limbs(all: Limb[]) {
  const n = all.reduce((sum, l) => sum + l.way.length, 0), from: number[] = [];
  all.reduce((sum, l) => { from.push(sum); return sum + l.way.length; }, 0);
  const rest = all.flatMap((l) => l.way.flatMap(([x, y, wide], j) => [x, y, wide, j ? l.front ?? 1 : 0]));
  return {
    /** For the shader: `limb(b)` is where `b` has gone. */
    glsl: `uniform vec4 R[${n}], Q[${n}];
vec2 limb(vec2 b){ vec2 sum=vec2(0.); float all=0.; for(int i=1;i<${n};i++){ if(R[i].w<=0.) continue; vec2 a=R[i-1].xy, d=R[i].xy-a; float f=clamp(dot(b-a,d)/dot(d,d),0.,1.), k=length(b-a-d*f)/mix(R[i-1].z,R[i].z,f); k*=k; float w=R[i].w/(k*k*k+.003), r=mix(Q[i-1].z,Q[i].z,f); vec2 v=b-a-d*f; sum+=w*(mix(Q[i-1].xy,Q[i].xy,f)+vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r))); all+=w; } return sum/all; }`,
    /** Where all the joints are when it is bent like that, for the shader. */
    pose(bend: Bend): Record<string, number[]> {
      const out: number[] = [];
      all.forEach((l, i) => {
        const at = l.on ? (from[l.on[0]] + l.on[1]) * 4 : -1, last = l.way.length - 1; let turn = at < 0 ? 0 : out[at + 2], x = l.way[0][0], y = l.way[0][1];
        if (at >= 0) { const vx = x - rest[at], vy = y - rest[at + 1]; x = out[at] + vx * Math.cos(turn) - vy * Math.sin(turn); y = out[at + 1] + vx * Math.sin(turn) + vy * Math.cos(turn); }
        l.way.forEach(([rx, ry], j) => {
          const was = turn; turn += j < last ? bend(i, j, j / last) : 0; out.push(x, y, j ? (was + turn) / 2 : was, 0);
          if (j < last) { const vx = l.way[j + 1][0] - rx, vy = l.way[j + 1][1] - ry; x += vx * Math.cos(turn) - vy * Math.sin(turn); y += vx * Math.sin(turn) + vy * Math.cos(turn); }
        });
      });
      return { "R[0]": rest, "Q[0]": out };
    },
  };
}
