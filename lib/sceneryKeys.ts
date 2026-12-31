// The keys of all cards that make a background (lib/scenery.ts). Read when the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cardKey, type FullArtCard } from "./fullArtCards";
import { isScenery } from "./scenery";
import type { TcgPrices } from "./tcgPrices";
import { pictureAt, rareName, withPicture, type TcgSets } from "./tcgSets";

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
const listed = () => Object.values(read("full-art-cards.json") as Record<string, FullArtCard[]>).flat();
let edge: Set<string> | undefined, full: Set<string> | undefined;
/** All that the Pokédex has as full art. */
export const fullArt = () => (full ??= new Set(listed().map((c) => cardKey(c.url))));
/** Those that the list of full art cards calls a scene. */
export const scenes = () => (edge ??= new Set(listed().flatMap((c) => (c.scene ? [cardKey(c.url)] : []))));

export function sceneryKeys(): string[] {
  const prices = (read("tcg-prices.json") as TcgPrices).sets, all = new Set(scenes());
  for (const s of (read("tcg-sets.json") as TcgSets).sets) for (const c of s.cards) {
    const url = pictureAt(s, withPicture(c, prices[s.id], s.id), true), code = prices[s.id]?.rare[c[0]];
    if (!url) continue;
    const key = cardKey(url);
    if (isScenery(rareName(code) ?? code, scenes().has(key))) all.add(key); else all.delete(key);
  }
  return [...all].sort();
}
