// The market of the Pokédollar game: every price goes up and down a little around what the card usually costs, as the real one does (lib/drift.ts). Nothing a player does moves it.
import type { Listed, PriceList } from "./priceLists";
import type { SetRow } from "./tcgSets";

export const round = (n: number) => { const step = n < 2000 ? 10 : n < 20_000 ? 50 : n < 200_000 ? 500 : n < 1_000_000 ? 1000 : 10_000; return Math.max(20, Math.round(n / step) * step); };
/** The days since 1970, where one is. */
export const dayNumber = (at = new Date()) => Math.floor((at.getTime() - at.getTimezoneOffset() * 60_000) / 86_400_000);

/** That day as it is written down: 2026-12-25. */
export const dayName = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** A number from 0 to 1 that is always the same for the same words. */
export function luck(words: string): number {
  let h = 2166136261;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** What a card that usually costs that much goes for with the real market at so many hundredths. The cheapest stay where they are. */
export const priceAt = (usual: number, move = 100) => (usual < 500 ? usual : round((usual * move) / 100));

/** The list of today. What everything usually costs stays beside it. */
export type DayList = PriceList & { usual?: PriceList["cards"] };
export function asToday(list: PriceList): DayList {
  if (!list.moves) return list;
  const plain = (l: Listed) => (typeof l === "number" ? l : l[0]), cards: PriceList["cards"] = {}, best: PriceList["best"] = {};
  for (const [set, own] of Object.entries(list.cards)) cards[set] = Object.fromEntries(Object.entries(own).map(([n, l]) => [n, priceAt(plain(l), list.moves![set]?.[n])]));
  for (const [set, rows] of Object.entries(list.best)) best[set] = rows.map((r): SetRow => [r[0], r[1], r[2], r[3], r[4], r[5], cards[set]?.[r[0]] ?? r[6]]).sort((a, b) => plain(b[6] ?? 0) - plain(a[6] ?? 0));
  return { ...list, cards, best, usual: list.cards };
}
/** How it is said: only what one notices. */
export const MOODS = { low: "Slightly lower", usual: "Normal", high: "Popular today" } as const;
export const moodOf = (price: number, usual: number): keyof typeof MOODS => (price <= usual * .96 ? "low" : price >= usual * 1.04 ? "high" : "usual");
