// The way one lays out one's own binders: which card is in which pocket. It stays in this browser, apart from the cards themselves, so
// that one taken out and put back finds its pocket again.
import { saved } from "./account";
import type { Binder, OwnedCard } from "./binder";

/** By binder, pocket after pocket: the card's key, or null for one left empty. */
export type Pockets = (string | null)[];
export type Arranged = Record<string, Pockets>;
const NONE: Arranged = {};

export function readArranged(saved: string | null): Arranged {
  try {
    const all: unknown = JSON.parse(saved ?? "{}");
    if (!all || typeof all !== "object" || Array.isArray(all)) return NONE;
    return Object.fromEntries(Object.entries(all).flatMap(([id, list]) => {
      if (!Array.isArray(list)) return [];
      const seen = new Set<string>();
      return [[id, list.slice(0, 20_000).map((k) => { if (typeof k !== "string" || !k || k.length > 400 || seen.has(k)) return null; seen.add(k); return k; })]];
    }));
  } catch { return NONE; }
}
/** Who has which pocket, those that are out of it at the moment as well. One that was never given a place comes after the last. */
export function pocketsOf(inside: Binder, pockets: Pockets = []): Pockets {
  const placed = new Set(pockets), end = pockets.findLastIndex((k) => k && inside[k]) + 1;
  return [...pockets.slice(0, end), ...Object.keys(inside).filter((k) => !placed.has(k))];
}
/** The cards in their pockets. */
export const laidOut = (inside: Binder, pockets?: Pockets): (OwnedCard | null)[] => pocketsOf(inside, pockets).map((k) => (k && inside[k]) || null);
/** What is in the first pocket goes into the other, and what was in that comes back. */
export function moved<T>(list: (T | null)[], from: number, to: number): (T | null)[] {
  const out = [...list];
  while (out.length <= Math.max(from, to)) out.push(null);
  [out[from], out[to]] = [out[to], out[from]];
  while (out.length && out.at(-1) === null) out.pop();
  return out;
}

const kept = saved("snomnom-arranged", readArranged, NONE);
export const arranged = {
  ...kept,
  set(id: string, pockets: Pockets | null) {
    const { [id]: _, ...rest } = kept.get();
    void _;
    kept.put(pockets ? { ...rest, [id]: pockets } : rest);
  },
};
