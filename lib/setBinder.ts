// How the cards of a set lie in its binder: in what order, and on which page.
import { rarePlace, type ShownCard } from "./tcgSets";

export type SetOrder = "number" | "worth";
/** By number as they are printed, or the dearest first. In the app, which has no prices, the rarest first. */
export const inSetOrder = <T extends Pick<ShownCard, "price" | "rare">>(cards: T[], order: SetOrder): T[] =>
  order === "number" ? cards : cards.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0) || rarePlace(a.rare) - rarePlace(b.rare));

/** So many cards to a page. */
export const sheetsOf = <T>(cards: T[], size: number): T[][] => Array.from({ length: Math.ceil(cards.length / size) }, (_, i) => cards.slice(i * size, (i + 1) * size));

/** The openings that get a bookmark: all of them, or evenly spread when there are more than fit. */
export const marksAt = (openings: number, most = 9): number[] => {
  const step = Math.max(1, Math.ceil(openings / most));
  return Array.from({ length: Math.ceil(openings / step) }, (_, i) => i * step);
};
