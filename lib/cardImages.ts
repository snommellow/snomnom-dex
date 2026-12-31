// Swaps a card picture for TCGdex's copy of the same card, about an eighth of the size. The saved
// data keeps the original URLs, so card picks, filters and blacklists don't depend on this.
import cardImageSets from "./card-image-sets.json";

export interface CardImageSet {
  // TCGdex's folder for the set, e.g. "sv/sv08".
  path: string;
  // TCGdex writes plain numbers with this many digits ("49" → "049").
  digits: number;
  // Cards we show whose picture TCGdex doesn't have.
  missing?: string[];
  // Gold cards with their art pressed into them. TCGdex and pokemontcg.io show those as flat yellow.
  pressed?: string[];
}

export function parseCardUrl(url: string): { set: string; number: string } | null {
  const match = url.match(/images\.pokemontcg\.io\/([^/]+)\/([^/_.]+)/)
    ?? url.match(/images\.scrydex\.com\/pokemon\/([^/]+)-([^/-]+)\//);
  return match && { set: match[1], number: match[2] };
}

export function tcgdexImageUrl(set: CardImageSet, number: string): string {
  const localId = /^\d+$/.test(number) ? number.padStart(set.digits, "0") : number;
  return `https://assets.tcgdex.net/en/${set.path}/${localId}/high.webp`;
}

/** The rarity of the gold cards whose art is pressed into them. */
export const PRESSED = "Mega Hyper Rare";
/** The one picture on which that can be seen. */
export const pressedUrl = (set: string, number: string, size: "small" | "large") => `https://images.scrydex.com/pokemon/${set}-${number.replace(/^0+(?=\d)/, "")}/${size}`;

// The smaller picture, or the same URL when there isn't one. A gold card gets the one that shows what is pressed into it.
export function smallCardUrl(url: string, sets: Record<string, CardImageSet> = cardImageSets): string {
  const card = parseCardUrl(url);
  const set = card && sets[card.set];
  if (set?.pressed?.includes(card!.number)) return pressedUrl(card!.set, card!.number, "large");
  if (!set || set.missing?.includes(card.number)) return url;
  return tcgdexImageUrl(set, card.number);
}
