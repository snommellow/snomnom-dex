// The regular card of a Pokémon or form, for covers without full art (lib/plain-cards.json, from `npm run generate:plain-cards`).
import plain from "./plain-cards.json";

const CARDS: Record<string, string> = plain;
export const plainCardOf = (id: number | string): string | null => (CARDS[id] ? `https://assets.tcgdex.net/en/${CARDS[id]}/high.webp` : null);

export interface Printed { id: string; name: string; image?: string }
// Cards write names their own way: "Farfetch'd", "Flabébé", "Nidoran♀".
export const cardName = (name: string) => name.normalize("NFD").replace(/♀/g, " f").replace(/♂/g, " m").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The newest regular card with exactly this name, out of lists that go from plain to rare. */
export function plainCard(names: string[], lists: Map<string, Printed[]>[], newest: (card: Printed) => number): string | null {
  for (const list of lists) for (const name of names) {
    const [best] = (list.get(cardName(name)) ?? []).filter((c) => c.image && newest(c) >= 0).sort((a, b) => newest(b) - newest(a));
    if (best) return best.image!.split("/en/")[1];
  }
  return null;
}
