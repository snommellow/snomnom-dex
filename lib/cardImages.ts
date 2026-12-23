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

// The smaller picture, or the same URL when there isn't one.
export function smallCardUrl(url: string, sets: Record<string, CardImageSet> = cardImageSets): string {
  const card = parseCardUrl(url);
  const set = card && sets[card.set];
  if (!set || set.missing?.includes(card.number)) return url;
  return tcgdexImageUrl(set, card.number);
}
