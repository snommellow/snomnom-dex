// What is behind the cards on the cover of a binder one made: only its colour, a card out of focus, or a place.
import { DEX_REGIONS } from "./dexRegions";
import type { ShopPlaces } from "./shopPlace";

export type Back = { card: string } | { place: string } | null;
const CARD = "card:", PLACE = "place:";
export const cardBack = (key: string) => CARD + key;
export const placeBack = (path: string) => PLACE + path;
export function backOf(saved?: string): Back {
  if (saved?.startsWith(CARD)) return { card: saved.slice(CARD.length) };
  if (saved?.startsWith(PLACE)) return { place: saved.slice(PLACE.length) };
  return null;
}
/** A place is only ever a picture there, and nothing that leads elsewhere. */
export const isBack = (saved: string) => { const b = backOf(saved); return !!b && (("card" in b ? !!b.card : /^[^:?#\\]+\.(png|jpe?g|webp|gif)$/i.test(b.place) && !b.place.split("/").includes(".."))); };
/** Every region with its pictures, each of them once. */
export const placesByRegion = (places: ShopPlaces): [region: string, paths: string[]][] => {
  const seen = new Set<string>();
  const at = (region: string) => { const i = DEX_REGIONS.findIndex((r) => r.name === region); return i < 0 ? DEX_REGIONS.length : i; };
  return Object.entries(places).sort((a, b) => at(a[0]) - at(b[0])).map(([region, types]): [string, string[]] => [region, [...new Set(Object.values(types))].filter((p) => !seen.has(p) && seen.add(p))]).filter(([, paths]) => paths.length);
};
