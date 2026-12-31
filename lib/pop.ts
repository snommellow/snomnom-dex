// Which cards have somebody on them who has a finish of their own, apart from the foil round them (components/sheen.ts), and where the cut-outs are (scripts/generate-pop.ts).
/** The size of one cut-out, how many stand side by side in a picture, and how many are in one: a large set has several. */
export const POP = { w: 288, h: 403, across: 8, most: 48 };
/** For every set its cards: which one, the how manieth of its cut-outs, in percent from above where the picture and the writing begin, and what kind of picture they are on: 0, in a frame; 1, one
 * that fills the card; 2, out of a frame. Only the first when nobody could be cut out. */
export type Pops = Record<string, ([key: string] | [key: string, nth: number, top: number, under: number, how: number])[]>;
export const popsOut = (rare?: string) => /illustration|art rare|super rare|immersive|shiny|crown|hyper|secret|rainbow|ultra|black white|futuristic|mega attack|classic collection|amazing|radiant/i.test(rare ?? "");
/** The strong ones of their time, by their name: ex, V, GX, LV.X, a gold star. Whoever is on them comes out of the frame of the picture. */
export const isStrong = (name: string, series: string) => /[ -](ex|EX|GX|VMAX|VSTAR|V-UNION|LV\.X|BREAK|LEGEND|Prime|☆|★|◇|Star)$/.test(name) || (series === "swsh" && / V$/.test(name));
export interface PopAt { sheet: string; x: number; y: number; top: number; under: number; how: number }
export function popAt(pops: Pops): Map<string, PopAt> {
  return new Map(Object.entries(pops).flatMap(([set, all]) => all.flatMap((c): [string, PopAt][] => (c.length === 5 ? [[c[0], { sheet: `${set}-${Math.floor(c[1] / POP.most)}`, x: (c[1] % POP.across) * POP.w, y: Math.floor((c[1] % POP.most) / POP.across) * POP.h, top: c[2] / 100, under: c[3] / 100, how: c[4] }]] : []))));
}
/** Nobody is a rectangle: what was cut out then is the frame of the picture. Those who fill theirs come close. */
export function isBlock(dots: Uint8Array): boolean {
  let n = 0, x0 = POP.w, x1 = -1, y0 = POP.h, y1 = -1;
  dots.forEach((v, i) => { if (v < 128) return; const x = i % POP.w, y = Math.floor(i / POP.w); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  return !n || n / ((x1 - x0 + 1) * (y1 - y0 + 1)) > .96;
}
/** How far down somebody goes on who was cut off, in shares of the card. */
const ON = .18;
/** The outline ends where the attacks begin, and on a card that is foil all over whoever is on it goes on below that: a dead straight cut, which the foil would show as a line across them.
 * There they give way to the foil little by little instead. Those who end by themselves stay as they are. True when something was done. */
export function goOn(dots: Uint8Array | Uint8ClampedArray, w = POP.w, h = POP.h, step = 1): boolean {
  const at = (x: number, y: number) => dots[(y * w + x) * step], wide = (y: number) => { let n = 0; for (let x = 0; x < w; x++) if (at(x, y) > 128) n++; return n; };
  let end = h - 1;
  while (end > 0 && !wide(end)) end--;
  // The dots right at the cut are soft: a few above it is where they are whole.
  const from = end - 3, n = from > 0 ? wide(from) : 0;
  if (n < w * .08 || end > h * .9 || wide(end) < n * .7) return false;
  let row = Float32Array.from({ length: w }, (_, x) => at(x, from));
  const long = Math.round(h * ON);
  for (let i = 1; i <= long + 3 && from + i < h; i++) {
    // It widens and softens on its way down.
    row = row.map((v, x) => (row[Math.max(0, x - 1)] + v * 2 + row[Math.min(w - 1, x + 1)]) / 4);
    const p = i / (long + 3), left = p < .08 ? 1 - p * 3 : p < .85 ? .76 - (p - .08) * .7 : .22 * (1 - p) / .15;
    for (let x = 0; x < w; x++) { const to = ((from + i) * w + x) * step, v = Math.round(row[x] * left); for (let c = 0; c < Math.min(3, step); c++) dots[to + c] = v; }
  }
  return true;
}
