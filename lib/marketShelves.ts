// What stands on the shelves of the market (components/MarketBuy.tsx), for whoever doesn't know yet what to buy.
import { moodOf } from "./market";

/** A card for sale, and what it usually costs. */
export interface OnSale { key: string; set: string; price: number; usual: number; /** What the real one goes for: how much it is wanted. */ fame: number }
export type ShelfName = "low" | "missing" | "reach" | "goal";
/** What stands at the front of each, and all there is of it. */
export type Shelves<T extends OnSale> = Record<ShelfName, { front: T[]; all: T[] }>;

/** Cheaper than that they fill no shelf: there are thousands. */
export const LEAST = 500;
/** What is nearly paid for already is nothing to save for. */
const FAR = 1.5;
/** So many sets one has most of are looked through for what is missing. */
const SETS = 4;

/** `have` is how many there are of each card by its key. No card is at the front of two shelves. */
export function shelvesOf<T extends OnSale>(cards: T[], money: number, have: Record<string, number>, most = 12): Shelves<T> {
  const taken = new Set<string>(), dear = cards.toSorted((a, b) => b.price - a.price), wanted = dear.filter((c) => !have[c.key]), bySet = Map.groupBy(wanted, (c) => c.set);
  const shelf = (all: T[], first = all) => { const front = first.filter((c) => !taken.has(c.key)).slice(0, most); for (const c of front) taken.add(c.key); return { front, all }; };
  const famous = (own: T[]) => own.reduce((a, b) => (b.fame > a.fame ? b : a));
  // What can be paid for comes first, then what is down the most.
  const down = (c: T) => c.price / c.usual, low = dear.filter((c) => c.price >= LEAST && moodOf(c.price, c.usual) === "low").sort((a, b) => Number(a.price > money) - Number(b.price > money) || down(a) - down(b) || b.price - a.price);
  // The sets that are furthest along take turns.
  const sizes = Map.groupBy(cards, (c) => c.set), share = (set: string) => 1 - (bySet.get(set)?.length ?? 0) / sizes.get(set)!.length;
  const begun = [...bySet.keys()].filter((s) => share(s) > 0).sort((a, b) => share(b) - share(a)).slice(0, SETS).map((s) => bySet.get(s)!.filter((c) => c.price <= money));
  const turns = Array.from({ length: Math.max(0, ...begun.map((own) => own.length)) }, (_, i) => begun.flatMap((own) => own[i] ?? [])).flat();
  // At the front the one of each set that is wanted most, or there would be nothing but the same few.
  const reach = wanted.filter((c) => c.price <= money && c.price >= LEAST);
  // The best card of every set, and at the front steps from the nearest up to the dearest of all, with the one that is wanted most on each.
  const goals = [...bySet.values()].map((own) => own[0]).filter((c) => c.price >= LEAST && c.price > money).sort((a, b) => a.price - b.price), far = goals.filter((c) => c.price >= money * FAR), steps = Math.min(most, far.length);
  const ladder = Array.from({ length: steps }, (_, i) => famous(far.slice(Math.floor((i * far.length) / steps), Math.floor(((i + 1) * far.length) / steps))));
  return { low: shelf(low), missing: shelf(turns), reach: shelf(reach, [...Map.groupBy(reach, (c) => c.set).values()].map(famous).sort((a, b) => b.fame - a.fame)), goal: shelf(goals, ladder) };
}
