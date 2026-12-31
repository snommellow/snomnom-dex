// Where the picture is on the cards of a set, measured on the cards themselves: its frame is a line that is in the same place on all of them,
// while everything in the pictures is somewhere else on each (scripts/generate-foils.ts).
import type { Box } from "./foil";

export const FRAME = { w: 300, h: 419 };
/** How much the colour changes there, from left to right and from above to below. `dots` has three numbers for each. */
export function edgesOf(dots: Uint8Array): { x: Uint8Array; y: Uint8Array } {
  const { w, h } = FRAME, x = new Uint8Array(w * h), y = new Uint8Array(w * h);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
    const at = j * w + i;
    for (let c = 0; c < 3; c++) {
      x[at] = Math.max(x[at], Math.abs(dots[(at + 1) * 3 + c] - dots[(at - 1) * 3 + c]));
      y[at] = Math.max(y[at], Math.abs(dots[(at + w) * 3 + c] - dots[(at - w) * 3 + c]));
    }
  }
  return { x, y };
}
/** How much more of a line there is where the frame should be than right beside it, on its four sides together. */
export function frameScore({ x, y }: { x: Uint8Array; y: Uint8Array }, box: Box): number {
  const { w, h } = FRAME, side = (way: "x" | "y", at: number) => {
    const n = Math.round(at * (way === "x" ? w : h)), from = way === "x" ? Math.round(h * .18) : Math.round(w * .25), to = way === "x" ? Math.round(h * .42) : Math.round(w * .75);
    const line = (m: number) => { let sum = 0; for (let k = from; k < to; k++) sum += Math.min(60, way === "x" ? x[k * w + m] : y[m * w + k]); return sum / (to - from); };
    const near = Math.max(...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((d) => line(n + d))), beside = [-14, -12, -10, 8, 10, 12, 14].map((d) => line(n + d)).sort((a, b) => a - b)[3];
    return (near - beside) / 60;
  };
  return side("x", box[0]) + side("x", box[2]) + side("y", box[1]) + side("y", box[3]);
}
/** Where there is none, the picture goes over all of the card. */
export const hasFrame = (edges: { x: Uint8Array; y: Uint8Array }, box: Box) => frameScore(edges, box) > .8;
/** The frame on all of them, or nothing when they have none in common near where it is `about`. */
export function frameOf(all: { x: Uint8Array; y: Uint8Array }[], about: Box): Box | undefined {
  if (all.length < 5) return;
  const { w, h } = FRAME, half = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
  // On half of the cards at least there has to be a line at that dot.
  const line = (way: "x" | "y", n: number) => {
    const from = way === "x" ? Math.round(h * .16) : Math.round(w * .2), to = way === "x" ? Math.round(h * .4) : Math.round(w * .72);
    let sum = 0, many = 0;
    for (let k = from; k < to; k += 3) { sum += half(all.map((e) => e[way][way === "x" ? k * w + n : n * w + k])); many++; }
    return sum / many;
  };
  /** From inside the picture outwards: the first one that is about as strong as the strongest. */
  const find = (way: "x" | "y", inside: number, outside: number) => {
    const size = way === "x" ? w : h, a = Math.round(inside * size), b = Math.round(outside * size), step = Math.sign(b - a), is: number[] = [];
    for (let n = a; n !== b; n += step) is.push(line(way, n));
    const most = Math.max(...is), first = is.findIndex((v) => v > most * .5);
    if (most < 14) return;
    let top = first;
    while (is[top + 1] > is[top]) top++;
    return (a + top * step + .5) / size;
  };
  const left = find("x", about[0] + .05, about[0] - .045), right = find("x", about[2] - .05, about[2] + .045), top = find("y", about[1] + .04, about[1] - .035), bottom = find("y", about[3] - .05, about[3] + .06);
  return left && right && top && bottom ? [left, top, right, bottom].map((n) => Math.round(n * 1000) / 1000) as Box : undefined;
}
