// How the cards of a set lie in its binder: in what order, and on which page.
import { tierOf } from "./openPack";
import { rarePlace, type ShownCard } from "./tcgSets";

export type SetOrder = "number" | "worth" | "rare";
/** Every rarity there is on paper and in the app, the rarest first. */
const RAREST = ["Crown Rare", "Mega Hyper Rare", "RGB Rare", "Futuristic Rare", "Black White Rare", "Immersive Rare", "Hyper Rare", "Special Illustration Rare", "Rainbow Rare", "Secret Rare", "Double Shiny Rare", "Shiny Ultra Rare", "Special Art Rare", "Super Rare",
  "Mega Attack Rare", "Ultra Rare", "Illustration Rare", "Shiny Rare", "Art Rare", "Shiny Holo Rare", "Amazing Rare", "Radiant Rare", "ACE SPEC Rare", "Rare BREAK", "Prism Rare", "Rare Ace", "Classic Collection", "Double Rare", "Pikachu Rare", "Holo Rare", "Rare", "Uncommon", "Common"];
const PLACE = new Map(RAREST.map((r, i) => [r, i]));
/** Every rarity of these cards, the rarest first. */
export const raritiesOf = (cards: { rare?: string }[]) => [...new Set(cards.flatMap((c) => c.rare ?? []))].sort((a, b) => placeOf(a) - placeOf(b) || a.localeCompare(b));
/** One nobody knows yet stands behind those that are as good as it sounds. */
const placeOf = (rare?: string) => (rare ? PLACE.get(rare) ?? [PLACE.size, PLACE.get("Double Rare")!, PLACE.get("Ultra Rare")!, PLACE.get("Secret Rare")!][tierOf(rare)] + .5 : 99);
/** By number as they are printed, the rarest first (of one rarity the dearest), or the dearest first. In the app, which has no prices, the rarest first. */
export const inSetOrder = <T extends Pick<ShownCard, "price" | "rare">>(cards: T[], order: SetOrder): T[] =>
  order === "number" ? cards : order === "rare" ? cards.toSorted((a, b) => placeOf(a.rare) - placeOf(b.rare) || (b.price ?? 0) - (a.price ?? 0)) : cards.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0) || rarePlace(a.rare) - rarePlace(b.rare));

/** So many cards to a page. */
export const sheetsOf = <T>(cards: T[], size: number): T[][] => Array.from({ length: Math.ceil(cards.length / size) }, (_, i) => cards.slice(i * size, (i + 1) * size));

/** The openings that get a bookmark: all of them, or evenly spread when there are more than fit. */
export const marksAt = (openings: number, most = 9): number[] => {
  const step = Math.max(1, Math.ceil(openings / most));
  return Array.from({ length: Math.ceil(openings / step) }, (_, i) => i * step);
};

/** By rarity a bookmark is where one begins: on an opening where several do, for the one with the most cards there. */
export function rareMarksAt(cards: { rare?: string }[], /** Cards to an opening. */ each: number, most = 9): { at: number; rare?: string }[] {
  const begins = cards.flatMap((c, i) => (i && c.rare === cards[i - 1].rare ? [] : [{ i, rare: c.rare }])), marks = new Map<number, { at: number; rare?: string; n: number }>();
  begins.forEach((b, k) => {
    const at = Math.floor(b.i / each), n = Math.min(begins[k + 1]?.i ?? cards.length, (at + 1) * each) - b.i, was = marks.get(at);
    if (!was || n > was.n) marks.set(at, { at, rare: b.rare, n });
  });
  return [...marks.values()].slice(0, most).map(({ at, rare }) => ({ at, rare }));
}

/** Who is on the tab of each part of a binder: the Pokémon on its dearest card, and nobody twice while there is another. */
export function facesAt(cards: { id?: number; price?: number }[], marks: number[], /** Cards to an opening. */ each: number): (number | undefined)[] {
  const used = new Set<number>();
  return marks.map((m, i) => {
    const part = cards.slice(m * each, marks[i + 1] === undefined ? undefined : marks[i + 1] * each).filter((c) => c.id).sort((a, b) => (b.price ?? 0) - (a.price ?? 0)), who = (part.find((c) => !used.has(c.id!)) ?? part[0])?.id;
    if (who) used.add(who);
    return who;
  });
}
