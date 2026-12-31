// Somebody painted more than once, who goes from one painting into the next: the same joints are laid over every one of them, and between two both are bent into the same shape. So it runs, and does not only slide along.
import { clamp, ease, mix, NOISE, type Kit, type Program, type Shader } from "./engine";

/** Its joints on the sheet: for each limb x, y and how far it reaches there. The first limb is the back; all the others hang on it. */
export type Pose = { /** Which piece of the sheet. */ part: [x: number, y: number, w: number, h: number]; ways: [x: number, y: number, wide: number][][] };
/** How far each piece of a limb is turned over and above the painting, in radians: limb, joint and time are the movie's own affair. */
export type Sway = (limb: number, joint: number) => number;

export function posesOf(poses: Pose[], /** For every limb: the joint it hangs on, how much it counts where two of them reach, and whose joint that is if not the back's. */ hang: [joint: number, front: number, limb?: number][], size: [number, number], look = "", /** Uniforms and functions of its own. */ more = "") {
  const shape = poses[0].ways, n = shape.reduce((sum, w) => sum + w.length, 0), turnOf = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  // Each piece as a way and a length, from the joint it hangs on.
  const bones = poses.map(({ ways }) => { const mid = ways[0][1]; return ways.map((way, l) => way.map(([x, y], j) => { const [ax, ay] = j ? way[j - 1] : l ? ways[hang[l][2] ?? 0][hang[l][0]] : mid, dx = x - ax, dy = y - ay; return [Math.atan2(dy, dx), Math.hypot(dx, dy)]; })); });
  const rest = poses.map(({ ways }) => ways.flatMap((way, l) => way.flatMap(([x, y, wide], j) => [x, y, wide, j ? hang[l][1] : 0])));
  const shader: Shader = [`#version 300 es
in vec2 a; uniform vec2 res; uniform vec3 cam; uniform vec4 part, pose; uniform float face; uniform vec4 R[${n}], Q[${n}]; out vec2 u, w;
vec2 limb(vec2 b){ vec2 sum=vec2(0.); float all=0.; for(int i=1;i<${n};i++){ if(R[i].w<=0.) continue; vec2 a=R[i-1].xy, d=R[i].xy-a; float f=clamp(dot(b-a,d)/dot(d,d),0.,1.), k=length(b-a-d*f)/mix(R[i-1].z,R[i].z,f); k*=k; float w=R[i].w/(k*k*k+.002), r=mix(Q[i-1].z,Q[i].z,f); vec2 v=b-a-d*f; sum+=w*(mix(Q[i-1].xy,Q[i].xy,f)+vec2(v.x*cos(r)-v.y*sin(r),v.x*sin(r)+v.y*cos(r))); all+=w; } return sum/all; }
void main(){ vec2 b=part.xy+a*part.zw; u=b/vec2(${size[0]}.,${size[1]}.); vec2 p=limb(b)*pose.z; p.x*=face; float r=pose.w; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+pose.xy; w=p; vec2 s=(p-cam.xy)/cam.z*2.; gl_Position=vec4(s.x,-s.y*res.x/res.y,0,1); }`, `#version 300 es
precision highp float; in vec2 u, w; out vec4 o; uniform sampler2D F; uniform float alpha, T; uniform vec4 mood;
${NOISE}
${more}
void main(){ vec4 c=texture(F,u); if(c.a<.004||w.x<30.||w.x>704.||w.y>872.) discard; ${look} o=vec4(c.rgb,c.a*alpha); }`];
  /** Joints of what lies `p` of the way from pose `a` to pose `b`, for the painting `of`. */
  const at = (of: number, a: number, b: number, p: number, sway: Sway) => {
    const out: number[] = [], all: number[][][] = [];
    shape.forEach((way, l) => {
      const place: number[][] = [], off: number[] = [], on = l ? all[hang[l][2] ?? 0][hang[l][0]] : undefined;
      way.forEach((_, j) => {
        const [wa, la] = bones[a][l][j], [wb, lb] = bones[b][l][j]; const extra = j ? off[j - 1] + sway(l, j) : on?.[2] ?? 0; off.push(extra);
        const turn = wa + turnOf(wa, wb) * p + extra, long = mix(la, lb, p), from = j ? place[j - 1] : on ?? [0, 0];
        place.push([from[0] + Math.cos(turn) * long, from[1] + Math.sin(turn) * long, j ? turnOf(bones[of][l][j][0], turn) : 0]);
      });
      // Where two pieces meet it is turned by half of each.
      const turned = place.map(([x, y, r], j) => [x, y, j === 0 ? place[1][2] : j < place.length - 1 ? r + turnOf(r, place[j + 1][2]) / 2 : r]);
      all.push(place.map(([x, y], j) => [x, y, off[j]]));
      out.push(...turned.flatMap(([x, y, r]) => [x, y, r, 0]));
    });
    return out;
  };
  const still: Sway = () => 0;
  return {
    shader,
    /** Draws it `p` of the way between two paintings. */
    draw(k: Kit, it: Program, a: number, b: number, p: number, how: { pose: number[]; face: number; alpha: number; T: number; mood?: number[]; [more: string]: number | number[] | undefined }, sway: Sway = still, /** Where one painting gives way to the other. */ change = [.4, .6]) {
      p = clamp(p); const over = a === b ? 0 : ease(p, change[0], change[1]), all = { F: 5, res: k.res, cam: k.cam, mood: how.mood ?? [0, 0, 0, 0], ...(how as Record<string, number | number[]>) };
      if (over < 1) k.net(it, { ...all, part: poses[a].part, "R[0]": rest[a], "Q[0]": at(a, a, b, p, sway) });
      if (over > 0) k.net(it, { ...all, part: poses[b].part, "R[0]": rest[b], "Q[0]": at(b, a, b, p, sway), alpha: how.alpha * over });
    },
  };
}
