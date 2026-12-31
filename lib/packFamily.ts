// Cuts all the packs of a set out of the one photo that shows them together, as one outline. scripts/generate-tcg-prices.ts keeps the answers.
import { lookOf, type PackLook } from "./packLook";
/** All packs of a set together, cut out of their photo as one, and each that is whole in it and isn't the one the set shows already. */
export interface PackFamily { all: Omit<PackLook, "color">; each: PackLook[] }
type Point = [x: number, y: number];
/** The part of a line that matters: whatever is nearer than `off` to the straight way is left out. */
export function simpler(line: Point[], off: number): Point[] {
  if (line.length < 3) return line;
  const [a, b] = [line[0], line.at(-1)!], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let most = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) { const p = line[i], d = long ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > most) { most = d; at = i; } }
  return most <= off ? [a, b] : [...simpler(line.slice(0, at + 1), off).slice(0, -1), ...simpler(line.slice(at), off)];
}
/** `data` is red, green, blue and alpha of every pixel. Nothing when there is no telling the packs from the paper. */
export function familyOf(data: Uint8Array, width: number, height: number): Omit<PackLook, "color"> | undefined {
  // One pixel of paper all around, so that the outline of what touches the edge closes.
  const W = width + 2, H = height + 2, out = new Uint8Array(W * H), queue = [0];
  const empty = (x: number, y: number) => { if (!x || !y || x > width || y > height) return true; const i = ((y - 1) * width + x - 1) * 4; return data[i + 3] < 40 || Math.min(data[i], data[i + 1], data[i + 2]) > 240; };
  out[0] = 1;
  while (queue.length) { const i = queue.pop()!, x = i % W, y = (i - x) / W; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < W && b < H && !out[b * W + a] && empty(a, b)) { out[b * W + a] = 1; queue.push(b * W + a); } }
  const seen = new Uint8Array(W * H), loops: Point[][] = [], full = (x: number, y: number) => !out[y * W + x];
  let area = 0;
  for (let s = 0; s < W * H; s++) {
    if (out[s] || seen[s]) continue;
    const own = [s]; let n = 0; seen[s] = 1;
    while (own.length) { const i = own.pop()!; n++; for (const j of [i - 1, i + 1, i - W, i + W]) if (!out[j] && !seen[j]) { seen[j] = 1; own.push(j); } }
    // A speck, or the ™ of a logo, is no pack.
    if (n < (width * height) / 60) continue;
    area += n;
    // Along its edge, with the pack at the right hand.
    const line: Point[] = [], start: Point = [s % W, Math.floor(s / W)]; let [x, y] = start, d = 0;
    do {
      line.push([x, y]);
      const [r, l] = [[full(x, y), full(x, y - 1)], [full(x - 1, y), full(x, y)], [full(x - 1, y - 1), full(x - 1, y)], [full(x, y - 1), full(x - 1, y - 1)]][d];
      // l is ahead at the left, r ahead at the right.
      if (l) d = (d + 3) % 4; else if (!r) { d = (d + 1) % 4; line.pop(); continue; }
      [x, y] = [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]][d] as Point;
    } while ((x !== start[0] || y !== start[1]) && line.length < 20000);
    const half = Math.floor(line.length / 2), thin = Math.max(width, height) / 330;
    loops.push([...simpler(line.slice(0, half + 1), thin).slice(0, -1), ...simpler([...line.slice(half), start], thin)]);
  }
  if (!loops.length || area > width * height * .985) return loops.length ? { box: [0, 0, 1, 1] } : undefined;
  const all = loops.flat(), [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))], [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))], round = (n: number) => Math.round(n * 1000) / 1000;
  // One path through all of them: from the first to each and back on the same line.
  const path = loops.length > 1 ? [...loops[0], ...loops.slice(1).flatMap((l) => [...l, l[0], loops[0][0]])] : loops[0], pct = (n: number, of: number) => `${Math.round(Math.max(0, Math.min(1, (n - 1) / of)) * 1000) / 10}%`;
  return { box: [round((x0 - 1) / width), round((y0 - 1) / height), round((x1 - x0) / width), round((y1 - y0) / height)], cut: `polygon(${path.map(([x, y]) => `${pct(x, width)} ${pct(y, height)}`).join(",")})` };
}

export type Box = [x0: number, y0: number, x1: number, y1: number];
export interface Photo { data: Uint8Array; width: number; height: number }
/** Two by two, edge to edge: nothing stands in front of anything, and hardly anything of the ground is to be seen. */
function gridOf({ data, width }: Photo, [x0, y0, x1, y1]: Box): boolean {
  if ((x1 - x0) / (y1 - y0) < .5 || (x1 - x0) / (y1 - y0) > .62) return false;
  let ground = 0, all = 0;
  for (let y = y0; y <= y1; y += 4) for (let x = x0; x <= x1; x += 4) { const i = (y * width + x) * 4; all++; if (Math.min(data[i], data[i + 1], data[i + 2]) > 240) ground++; }
  return ground / all < .12;
}
/** Where whole packs may be in the photo, in pixels. They stand there as a flight of stairs or in two rows. */
export function maybes({ data, width, height }: Photo, /** How many times as high as wide the set's own is. */ shape = 1.84): Box[] {
  const pale = (x: number, y: number) => { const i = (y * width + x) * 4; return data[i + 3] < 40 || Math.min(data[i], data[i + 1], data[i + 2]) > 240; };
  const run = (at: (k: number) => boolean, n: number, gap: number): [number, number][] => { const out: [number, number][] = []; for (let k = 0; k < n; k++) if (!at(k)) { const last = out.at(-1); if (last && k - last[1] <= gap) last[1] = k; else out.push([k, k]); } return out.filter(([a, b]) => b - a > 3); };
  const rows = (y: number) => run((x) => pale(x, y), width, 5), cols = (x: number) => run((y) => pale(x, y), height, height * .05), full = (list: [number, number][]) => list.reduce((n, [a, b]) => n + b - a, 0);
  let left = 0, right = width - 1, high = 0, low = height - 1;
  while (left < right && full(cols(left)) < height * .12) left++;
  while (right > left && full(cols(right)) < height * .12) right--;
  while (high < low && full(rows(high)) < width * .1) high++;
  while (low > high && full(rows(low)) < width * .1) low--;
  if (gridOf({ data, width, height }, [left, high, right, low])) return [0, 1].flatMap((j) => [0, 1].map((i): Box => [Math.round(left + (i * (right - left)) / 2), Math.round(high + (j * (low - high)) / 2), Math.round(left + ((i + 1) * (right - left)) / 2), Math.round(high + ((j + 1) * (low - high)) / 2)]));
  // All of them are the same size, about 1.84 times as high as wide.
  const W = right - left, H = low - high, out: Box[] = [], sizes = [left + Math.round(width * .012), right - Math.round(width * .012)].flatMap((x) => cols(x).map(([a, b]) => b - a)).filter((n) => n > H * .25 && n < H * .97), tall = sizes.length ? Math.min(...sizes) : 0;
  if (tall) {
    // Those in front can be larger than the ones at the edge.
    const wide = tall / 1.84, near = (n: number) => n > wide * .78 && n < wide * 1.22, tallOf = (n: number) => (n > wide * 1.05 ? Math.min(H, n * shape) : tall);
    for (const [x, s] of [[left, 1], [right, -1]] as const) for (const [y0, y1] of cols(x + s * Math.round(width * .012))) if (y1 - y0 > tall * .9) out.push(s > 0 ? [x, y0, Math.round(x + (y1 - y0) / 1.84), y1] : [Math.round(x - (y1 - y0) / 1.84), y0, x, y1]);
    for (const [x0, x1] of rows(Math.round(low - tall * .04))) if (near(x1 - x0)) out.push([x0, Math.round(low - tallOf(x1 - x0)), x1, low]);
    for (const [x0, x1] of rows(Math.round(high + tall * .04))) if (near(x1 - x0)) out.push([x0, high, x1, Math.round(high + tall)]);
  }
  return out.map(([a, b, c, d]): Box => [Math.max(0, a), Math.max(0, b), Math.min(width - 1, c), Math.min(height - 1, d)]);
}
const COLS = 20, ROWS = 40;
/** The picture in a few large dots, to compare. */
function dots({ data, width }: Photo, [x0, y0, x1, y1]: Box): number[][] {
  return Array.from({ length: COLS * ROWS }, (_, i) => {
    const sum = [0, 0, 0]; let n = 0, [cx, cy] = [i % COLS, Math.floor(i / COLS)];
    const a = x0 + ((x1 - x0) * cx) / COLS, b = y0 + ((y1 - y0) * cy) / ROWS, w = (x1 - x0) / COLS, h = (y1 - y0) / ROWS;
    for (cy = 0; cy < 4; cy++) for (cx = 0; cx < 4; cx++) { const k = (Math.floor(b + (h * (cy + .5)) / 4) * width + Math.floor(a + (w * (cx + .5)) / 4)) * 4; for (const c of [0, 1, 2]) sum[c] += data[k + c]; n++; }
    return sum.map((v) => v / n);
  });
}
const apart = (a: number[][], b: number[][], where: (row: number, col: number) => boolean) => { let sum = 0, n = 0; a.forEach((p, i) => { if (where(Math.floor(i / COLS), i % COLS)) { sum += Math.abs(p[0] - b[i][0]) + Math.abs(p[1] - b[i][1]) + Math.abs(p[2] - b[i][2]); n += 3; } }); return sum / n; };
/** The lettering all packs of a set have: on top, and at the foot. Where another pack stands in front it isn't there. */
const LETTERS = [(r: number, c: number) => r >= 3 && r <= 9 && c >= 2 && c < 10, (r: number, c: number) => r >= 3 && r <= 9 && c >= 10 && c < 18, (r: number, c: number) => r >= 29 && r <= 37 && c >= 2 && c < 10, (r: number, c: number) => r >= 29 && r <= 37 && c >= 10 && c < 18];
/** How far its lettering is from that of the set's own pack, or nothing when another pack stands in front of it. */
export function off(photo: Photo, box: Box, main: number[][]): number | undefined {
  const own = dots(photo, box), [a, b, c, d] = LETTERS.map((w) => apart(own, main, w));
  return b - a > 12 || a - b > 25 || Math.abs(d - c) > 11 ? undefined : Math.max(a, b, c, d);
}
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / ((a[2] - a[0]) * (a[3] - a[1]));
/** The packs of the photo that are whole and look different from the one there is, and from each other. */
export function othersOf(photo: Photo, main: Photo, mainBox: Box, most = 54): Box[] {
  const first = dots(main, mainBox), seen = [first], taken: Box[] = [], out: Box[] = [];
  const boxes = maybes(photo, (mainBox[3] - mainBox[1]) / (mainBox[2] - mainBox[0])), free = boxes.length === 4 && boxes.every((a) => boxes.every((b) => a === b || shared(a, b) < .02));
  const all = boxes.flatMap((box) => { const far = free ? 0 : off(photo, box, first); return far !== undefined && far <= most ? [{ box, far }] : []; }).sort((a, b) => a.far - b.far);
  for (const { box } of all) {
    // Of two in the same place only one can stand in front.
    if (taken.some((t) => shared(box, t) > .06)) continue;
    taken.push(box);
    const own = dots(photo, box);
    if (seen.some((o) => apart(o, own, (r) => r >= 11 && r <= 26) < 34)) continue;
    seen.push(own); out.push(box);
  }
  return out;
}
/** Where it ends. Under its foot there can be a little paper with its shadow, and beside that already the next pack. */
export function footOf({ data, width }: Photo, [x0, y0, x1, y1]: Box): number {
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  let foot = y1, other = 0, all = 0, white = false;
  for (let y = y1; y > y1 - h * .12; y--) {
    let run = 0, most = 0, pale = 0, first = -1, last = -1;
    for (let x = x0; x <= x1; x++) { const i = (y * width + x) * 4, low = Math.min(data[i], data[i + 1], data[i + 2]), high = Math.max(data[i], data[i + 1], data[i + 2]); if (low > 80 && high - low < 24) most = Math.max(most, ++run); else { run = 0; if (first < 0) first = x - x0; last = x - x0; } if (low > 225) pale++; }
    if (most < w * .3) break;
    // The next pack comes in from one side and leaves the other free. Foil that shines has a little of everything.
    foot = y - 1; if (first >= 0 && last - first < w * .7 && (first < w * .06 || last > w * .94)) other += last - first; all += w; if (pale > w * .15) white = true;
  }
  return white && other > all * .12 ? foot : y1;
}
/** One of them, cut out like a pack that has a photo to itself. */
export function cutOut({ data, width, height }: Photo, [x0, y0, x1, end]: Box): PackLook | undefined {
  const y1 = footOf({ data, width, height }, [x0, y0, x1, end]);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, own = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) own.set(data.subarray(((y0 + y) * width + x0) * 4, ((y0 + y) * width + x1 + 1) * 4), y * w * 4);
  const look = lookOf(own, w, h), to = (n: number, from: number, size: number, of: number) => Math.round(((from + n * size) / of) * 10000) / 10000;
  return look && {
    box: [to(look.box[0], x0, w, width), to(look.box[1], y0, h, height), to(look.box[2], 0, w, width), to(look.box[3], 0, h, height)], color: look.color,
    ...(look.cut ? { cut: look.cut.replace(/([\d.]+)% ([\d.]+)%/g, (_, x: string, y: string) => `${Math.round(to(Number(x) / 100, x0, w, width) * 1000) / 10}% ${Math.round(to(Number(y) / 100, y0, h, height) * 1000) / 10}%`) } : {}),
  };
}
/** Everything there is to know about the photo. `box` is where the set's own pack is in its picture, in shares. */
export function lookAtAll(photo: Photo, main: Photo, [x, y, w, h]: PackLook["box"]): PackFamily | undefined {
  const all = familyOf(photo.data, photo.width, photo.height);
  return all && { all, each: othersOf(photo, main, [Math.floor(x * main.width), Math.floor(y * main.height), Math.ceil((x + w) * main.width) - 1, Math.ceil((y + h) * main.height) - 1]).flatMap((b) => cutOut(photo, b) ?? []) };
}
