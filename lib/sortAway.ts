// Where the cards of an opening go once one is done with them: those one keeps into one's own binder, the first of every new one into
// the binder of its set, and all the rest, doubles and those one had pulled before, into the box.
import { cardKey } from "./fullArtCards";

export type Home = "box" | "set" | "mine";
/** One home for every card, in the order they come. `seen` is how often each was ever pulled, with these. */
export function sortAway(cards: readonly { url: string }[], mine: Record<string, unknown>, seen: Record<string, number>): Home[] {
  const keys = cards.map((c) => cardKey(c.url)), now = new Map<string, number>(), put = new Set<string>();
  for (const k of keys) now.set(k, (now.get(k) ?? 0) + 1);
  return keys.map((k) => {
    if (put.has(k)) return "box";
    put.add(k);
    return mine[k] ? "mine" : (seen[k] ?? 0) <= now.get(k)! ? "set" : "box";
  });
}
