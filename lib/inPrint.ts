// What cards go for while their packs can still be bought by anyone. Nobody pays much more for them than it takes to pull them
// oneself, so all that is in a pack, on average, is worth less than the pack. It is only when packs run out that this ends.
import { kindsOf, type PackRule } from "./openPack";
import type { ShownCard } from "./tcgSets";

type Card = Pick<ShownCard, "rare" | "from" | "url" | "number" | "name" | "price"> & { set: Pick<ShownCard["set"], "id" | "series" | "day" | "foil"> };
/** The part of a pack's price its cards bring in, on average. */
export const PART = .65;
/** How many cards of each kind a pack has, on average. */
export function sharesOf({ sorts }: PackRule): Map<string, number> {
  const all = sorts.reduce((n, s) => n + s.often, 0), out = new Map<string, number>();
  for (const { often, slots } of sorts) for (const slot of slots) {
    let left = 100;
    slot.forEach(([k, share], i) => { const mine = i === slot.length - 1 ? left : Math.min(left, share); left -= mine; out.set(k, (out.get(k) ?? 0) + (mine / 100) * (often / all)); });
  }
  return out;
}
/** What is in a pack goes for, on average. */
export function insideWorth(cards: Card[], rule: PackRule): number {
  const kinds = new Map<string, number[]>();
  for (const [c, k] of kindsOf(cards)) { const { price } = c as Card; if (price) kinds.set(k, [...(kinds.get(k) ?? []), price]); }
  let sum = 0;
  for (const [k, n] of sharesOf(rule)) { const all = kinds.get(k); if (all) sum += n * (all.reduce((a, b) => a + b, 0) / all.length); }
  return sum;
}
export const cents = (n: number) => Math.max(.05, n >= 100 ? Math.round(n) : Math.round(n * 100) / 100);
/** $1.99, $2.49: as they are written on a shelf. */
export const shelfPrice = (n: number) => Math.max(.99, Math.round(n * 2) / 2 - .01);

/** What packs of the app would go for if they were sold. They never run out, so only how much people want what is in them matters: `worth` is that of each set's pack, were its cards printed. */
export function packPrices(sets: { id: string; cards: number; worth: number }[]): Map<string, number> {
  const each = sets.map((s) => s.worth / s.cards).sort((a, b) => a - b), usual = each[each.length >> 1] || 1;
  return new Map(sets.map((s) => [s.id, shelfPrice(s.cards * .45 * Math.max(.6, Math.min(2, (s.worth / s.cards / usual) ** .6)))]));
}
