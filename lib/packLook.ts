// Cuts a booster pack out of its photo, and tells which colour it is. scripts/generate-tcg-prices.ts keeps the answers.
/** Where the pack is in the picture, in shares of it, and its shape as a clip-path; `wide` for one that is a box. */
export interface PackLook { box: [x: number, y: number, w: number, h: number]; cut?: string; wide?: number; color: string }

const ROWS = 18, round = (n: number, to = 1000) => Math.round(n * to) / to;
/** The line round all of these, as a rubber band would lie, with as few corners as show no difference. */
export function bandRound(points: [number, number][], most = 16): [number, number][] {
  const all = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const half = (list: [number, number][]) => { const out: [number, number][] = []; for (const p of list) { while (out.length > 1 && turn(out.at(-2)!, out.at(-1)!, p) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
  const out = [...half(all), ...half(all.toReversed())];
  while (out.length > most) { let least = 0, size = Infinity; out.forEach((p, i) => { const s = turn(out.at(i - 1)!, p, out[(i + 1) % out.length]); if (s < size) { size = s; least = i; } }); out.splice(least, 1); }
  return out;
}
/** How far inside a side of the picture the band is at this height. */
function bandAt(band: [number, number][], y: number, k: 0 | 1, x0: number, x1: number): number {
  const at = band.flatMap((a, i) => { const b = band[(i + 1) % band.length]; return (a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y) ? [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])] : []; });
  return at.length ? (k ? x1 - Math.max(...at) : Math.min(...at) - x0) : 0;
}
/** A line with only the corners that make a difference of more than `most`. */
export function thin(line: [number, number][], most: number): [number, number][] {
  if (line.length < 3) return line;
  const [a, b] = [line[0], line.at(-1)!], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0, at = 0;
  line.forEach((p, i) => { const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long; if (d > far) { far = d; at = i; } });
  return far > most ? [...thin(line.slice(0, at + 1), most).slice(0, -1), ...thin(line.slice(at), most)] : [a, b];
}
/** `data` is red, green, blue and alpha of every pixel. A `box` stands at an angle: it has corners, but no dents, unless its `lid` stands up behind it. */
export function lookOf(data: Uint8Array, width: number, height: number, box: boolean | "lid" = false): PackLook | undefined {
  const outside = new Uint8Array(width * height), queue: number[] = [];
  const empty = (i: number) => data[i * 4 + 3] < 40 || Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 238;
  const visit = (i: number) => { if (!outside[i] && empty(i)) { outside[i] = 1; queue.push(i); } };
  for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
  while (queue.length) { const i = queue.pop()!, x = i % width; if (x) visit(i - 1); if (x < width - 1) visit(i + 1); if (i >= width) visit(i - width); if (i < width * (height - 1)) visit(i + width); }
  // A speck or a soft shadow is not the pack: a row of it is at least a third full.
  const edges: ([number, number] | undefined)[] = Array.from({ length: height }, (_, y) => {
    let left = 0, right = width - 1;
    while (left < width && outside[y * width + left]) left++;
    while (right > left && outside[y * width + right]) right--;
    return right - left > width / 3 ? [left, right] : undefined;
  });
  const top = edges.findIndex(Boolean), bottom = edges.findLastIndex(Boolean);
  if (top < 0 || bottom - top < height / 4) return undefined;
  const own = edges.slice(top, bottom + 1).filter((e) => !!e), x0 = Math.min(...own.map((e) => e[0])), x1 = Math.max(...own.map((e) => e[1]));
  const see = Array.from({ length: height * width }, (_, i) => i).some((i) => data[i * 4 + 3] < 40);
  // The paler the pack the easier it leaks: a side can't jump in by more than a twelfth.
  const most = (x1 - x0) / 12, at = Array.from({ length: ROWS }, (_, i) => top + Math.round(((bottom - top) * i) / (ROWS - 1))), inset = (x1 - x0) * 0.006;
  const seen = (y: number, k: 0 | 1) => { const e = edges[y]?.[k] ?? (k ? x1 : x0); return k ? Math.max(e, x1 - most) - inset : Math.min(e, x0 + most) + inset; };
  // Snow or a white sky at its edge goes over into the white around it. A pack has straight sides: a dent that is deep and sudden is a hole in the picture.
  const side = (y: number, k: 0 | 1) => {
    const out = k ? 1 : -1, x = seen(y, k);
    let straight = -Infinity;
    for (const a of at) for (const b of at) if (a <= y && b >= y) { const p = seen(a, k) * out, q = seen(b, k) * out, v = a === b ? p : p + ((q - p) * (y - a)) / (b - a); if (v > straight) straight = v; }
    return Math.max(x * out, straight - (x1 - x0) * 0.018) * out;
  };
  const point = (x: number, y: number) => `${round((x / width) * 100, 10)}% ${round((y / height) * 100, 10)}%`;
  const w = x1 - x0 + 1, h = bottom - top + 1;
  const band = () => { const mx = (x0 + x1) / 2, my = (top + bottom) / 2; return bandRound(edges.flatMap((e, y): [number, number][] => (e && y >= top && y <= bottom ? [[e[0], y], [e[1] + 1, y]] : []))).map(([x, y]): [number, number] => [mx + (x - mx) * .988, my + (y - my) * .988]); };
  // Some boxes have a lid that stands up behind them: narrower than they are, so that a band would take in the white beside it. Such a place is as white as paper all through, which a white box never is.
  const paper = () => {
    const pure = new Uint8Array(width * height), next: number[] = [], look = (i: number) => { if (!pure[i] && Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) > 251) { pure[i] = 1; next.push(i); } };
    for (let x = 0; x < width; x++) { look(x); look((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { look(y * width); look(y * width + width - 1); }
    while (next.length) { const i = next.pop()!, x = i % width; if (x) look(i - 1); if (x < width - 1) look(i + 1); if (i >= width) look(i - width); if (i < width * (height - 1)) look(i + width); }
    const rows = Array.from({ length: h }, (_, n) => { let l = x0, r = x1; while (l < x1 && pure[(top + n) * width + l]) l++; while (r > l && pure[(top + n) * width + r]) r--; return [l, r]; });
    // A hair that sticks out, or a hole of a few rows, is none of its shape.
    const calm = (k: 0 | 1) => rows.map((_, n) => { const near = rows.slice(Math.max(0, n - 4), n + 5).map((e) => e[k]).sort((a, b) => a - b); return near[near.length >> 1]; });
    return [calm(0), calm(1)] as const;
  };
  const shape = (): [number, number][] => {
    const hull = band(), [left, right] = paper(), upper = Math.round(h * .45), gone = (k: 0 | 1) => { let n = 0; for (let y = 0; y < upper; y++) n += (k ? x1 - right[y] : left[y] - x0) - Math.max(0, bandAt(hull, top + y, k, x0, x1)); return n / (upper * w); };
    // Below the lid it is as broad as it gets: else it is a white box that runs out into the paper.
    const leaks = (k: 0 | 1) => (k ? right : left).slice(Math.round(h * .5), Math.round(h * .9)).some((x, i) => Math.max(0, (k ? x1 - x : x - x0) - bandAt(hull, top + Math.round(h * .5) + i, k, x0, x1)) > w * .04);
    if (box !== "lid" || (gone(0) < .02 && gone(1) < .02) || leaks(0) || leaks(1)) return hull;
    const chain = (side: readonly number[], way: 1 | -1) => thin(side.map((x, y): [number, number] => [x + way * w * .004, top + y]), w * .008);
    return [...chain(left, 1), ...chain(right, -1).toReversed()];
  };
  // Under the logo, which is yellow on every one of them.
  const hues = new Array<number>(36).fill(0);
  let count = 0, rich = 0;
  for (let i = Math.round(top + h * 0.3) * width; i < width * height; i += 3) {
    if (outside[i] || data[i * 4 + 3] < 200) continue;
    const [hue, s, l] = hsl(data[i * 4] / 255, data[i * 4 + 1] / 255, data[i * 4 + 2] / 255), much = s * (1 - Math.abs(2 * l - 1));
    count++; if (much > 0.2) rich++;
    hues[Math.floor(hue / 10) % 36] += much ** 1.5;
  }
  return {
    box: [round(x0 / width), round(top / height), round(w / width), round(h / height)],
    ...(see ? {} : box ? { cut: `polygon(${shape().map(([x, y]) => point(x, y)).join(",")})` } : { cut: `polygon(${[...at.map((y) => point(side(y, 0), y)), ...at.toReversed().map((y) => point(side(y, 1), y))].join(",")})` }),
    ...(w / h > 0.85 ? { wide: round(w / h) } : {}), color: colorOf(hues, rich / count),
  };
}
function hsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  return [!d ? 0 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4), d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
/** The hue there is most of, dark enough for white words. Yellow turns to mud that way, so it has to be nearly all there is. */
function colorOf(hues: number[], rich: number): string {
  const near = hues.map((n, i) => (n + 0.7 * (hues[(i + 1) % 36] + hues[(i + 35) % 36])) * (i >= 3 && i <= 8 ? 0.4 : 1)), i = near.indexOf(Math.max(...near));
  if (rich < 0.09) return "hsl(232 14% 34%)";
  const hue = i * 10 + 5;
  return `hsl(${hue} ${hue > 60 && hue < 180 ? 62 : 68}% ${hue > 40 && hue < 200 ? 27 : hue > 200 && hue < 290 ? 44 : 38}%)`;
}

/** The photos of Poképédia are up to a megabyte each, and come in from the top down: made small enough on the way, they are there in a blink. */
export const packPicture = (src: string, width = 500) => (/^https:\/\/(www\.pokepedia\.fr|raw\.githubusercontent\.com\/1niceroli)\//.test(src) ? `https://wsrv.nl/?w=${width}&we&output=webp&q=82&url=${encodeURIComponent(src.slice(8).replace(/\/thumb(\/.+)\/\d+px-[^/]+$/, "$1"))}` : src);
