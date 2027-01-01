import type { ShownCard } from "./tcgSets";

export const wordsOf = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Whether a word of its name begins with what was typed: for "mew" a Mewtwo is meant before a Homework. */
export const begins = (name: string, words: string[]) => { const own = wordsOf(name).split(/[^\p{L}\p{N}]+/u); return words.some((w) => own.some((o) => o.startsWith(w))); };
/** Those whose name begins like that come first; otherwise they stay as they were. */
export function bestFirst<C extends { name: string }>(cards: C[], words: string[]): C[] {
  if (!words.length) return cards;
  const first: C[] = [], rest: C[] = [];
  for (const c of cards) (begins(c.name, words) ? first : rest).push(c);
  return [...first, ...rest];
}
export interface Face { id: number; name: string; count: number }
/** The Pokémon on the cards that were found, the ones that were meant first, then by how many cards they are on. */
export function facesIn(cards: Pick<ShownCard, "id" | "name">[], words: string[], most = 8): Face[] {
  const all = new Map<number, Face>();
  for (const c of cards) {
    if (!c.id) continue;
    const f = all.get(c.id);
    // The shortest is its plain name: not "Dark", "ex" or whose it is.
    if (f) { f.count++; if (c.name.length < f.name.length) f.name = c.name; } else all.set(c.id, { id: c.id, name: c.name, count: 1 });
  }
  return [...all.values()].map((f) => [f, words.length > 0 && begins(f.name, words)] as const).sort(([a, x], [b, y]) => +y - +x || b.count - a.count || a.id - b.id).slice(0, most).map(([f]) => f);
}
