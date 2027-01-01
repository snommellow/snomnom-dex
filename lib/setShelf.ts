// The sets one has cards of, as they stand in the Binder.
import type { SetFace, ShownCard, TcgSeries } from "./tcgSets";

export const COLORS = ["#2b62c9", "#c9322f", "#7a3fb5", "#1f8a70", "#c7681c", "#3b4a8f", "#a3305f"];
export interface SetBook { key: string; set: SetFace; series: string; color: string; /** The set whose cards come in the same packs. */ plus?: SetFace; /** How many of its cards one has, once that is known. */ have?: number; /** In the binder: how many of its cards one has, and the best three for its front. */ mine?: { count: number; best: ShownCard[] } }
export interface SeriesShelf { s: TcgSeries; color: string; own: SetBook[] }

/** Every set as a book on its shelf, the newest first. On the book is the name of its series, wherever it stands. */
export const shelvesOf = (series: TcgSeries[], sets: SetFace[]): SeriesShelf[] => series.map((s, i) => ({
  s, color: COLORS[i % COLORS.length],
  own: sets.filter((x) => (x.shelf ?? x.series) === s.id).sort((a, b) => b.day.localeCompare(a.day) || a.name.localeCompare(b.name)).map((set) => ({ key: set.id, set, series: series.find((x) => x.id === set.series)?.name ?? s.name, color: set.looks?.[0]?.color ?? COLORS[i % COLORS.length], plus: set.plus ? sets.find((x) => x.id === set.plus) : undefined })),
})).filter((x) => x.own.length);

/** The dearest first, and of those without a price the last one printed. */
const better = (a: ShownCard, b: ShownCard) => (b.price ?? 0) - (a.price ?? 0) || b.number.localeCompare(a.number, "en", { numeric: true });

/** The same shelves, and on every book how many of its cards one has. */
export function counted(shelves: SeriesShelf[], keys: Iterable<string>, cardOf: (key: string) => ShownCard | undefined): SeriesShelf[] {
  const many = new Map<string, number>();
  for (const key of keys) { const id = cardOf(key)?.set.id; if (id) many.set(id, (many.get(id) ?? 0) + 1); }
  // A book of which nothing changed stays the very same, so it isn't drawn again.
  return many.size ? shelves.map((x) => (x.own.some((b) => many.has(b.key)) ? { ...x, own: x.own.map((b) => (many.has(b.key) ? { ...b, have: many.get(b.key) } : b)) } : x)) : shelves;
}
/** Only the sets one has cards of, each with what one has, and only the shelves with any. A card that is in no set doesn't count. */
export function started(shelves: SeriesShelf[], keys: Iterable<string>, cardOf: (key: string) => ShownCard | undefined): SeriesShelf[] {
  const has = new Map<string, ShownCard[]>();
  for (const key of keys) { const c = cardOf(key); if (c) has.set(c.set.id, [...(has.get(c.set.id) ?? []), c]); }
  return shelves.map((x) => ({ ...x, own: x.own.flatMap((b) => { const cards = has.get(b.key); return cards ? [{ ...b, mine: { count: cards.length, best: cards.sort(better).slice(0, 3) } }] : []; }) })).filter((x) => x.own.length);
}
