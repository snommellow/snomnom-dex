// What a pack or a box goes for of which none was sold lately. What somebody asks for the only one there is says little:
// $50,000 for a pack of Delta Species. So it is worked out from those that came out about then, and marked with a "*".
const middle = (all: number[]) => { const s = all.toSorted((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Two figures are as much as one can say. */
export const rough = (n: number) => { const step = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / step) * step; };
export interface Sold { day: string; /** What its ten dearest cards go for together. */ worth: number; price: number }
/** From the five nearest in time, each a little more or less as its cards are dearer or cheaper. Of the packs with a price this is off by a sixth. */
export function guessPack(day: string, worth: number, sold: Sold[], asked?: number | null): number | undefined {
  const near = sold.filter((s) => s.worth > 0 && s.price > 0).toSorted((a, b) => Math.abs(Date.parse(a.day) - Date.parse(day)) - Math.abs(Date.parse(b.day) - Date.parse(day))).slice(0, 5);
  if (!near.length) return asked ?? undefined;
  const it = Math.exp(middle(near.map((s) => Math.log(s.price) + (worth > 0 ? .5 * Math.log(worth / s.worth) : 0))));
  return rough(Math.min(it, asked ?? Infinity));
}
/** A box, by how much more or less others of its kind cost than the packs in them. */
export function guessBox(kind: string, day: string, packs: number, pack: number, sold: { kind: string; day: string; packs: number; pack: number; price: number }[], asked?: number | null): number {
  const near = sold.filter((s) => s.kind === kind).toSorted((a, b) => Math.abs(Date.parse(a.day) - Date.parse(day)) - Math.abs(Date.parse(b.day) - Date.parse(day))).slice(0, 7), part = near.length ? Math.max(.5, Math.min(1.1, middle(near.map((s) => s.price / (s.packs * s.pack))))) : 1;
  return rough(Math.min(packs * pack * part, asked ?? Infinity));
}
