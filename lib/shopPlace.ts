// Where the shop of a set stands: in the region its cards are from, at a place where Pokémon of its mascot's type live.
// Worked out from the cards and from where every Pokémon lives, so a new set, or a new region, has one too.
import { DEX_REGIONS } from "./dexRegions";
import type { Place } from "./places";
import { mapFor, type GameMap } from "./shopGame";
import type { ShownCard } from "./tcgSets";

/** A picture of a place in each region, for each type that lives there. */
export type ShopPlaces = Record<string, Record<string, string>>;
const ADJECTIVES: Record<string, string> = { Alolan: "Alola", Galarian: "Galar", Hisuian: "Hisui", Paldean: "Paldea" };

const homeOf = (c: Pick<ShownCard, "id" | "name">) => ADJECTIVES[c.name.match(/\b(Alolan|Galarian|Hisuian|Paldean)\b/)?.[1] ?? ""] ?? DEX_REGIONS.find((r) => c.id! >= r.from && c.id! <= r.to)?.name;
/** Where the Pokémon on its cards are from, most of them first. */
export function regionsOf(cards: Pick<ShownCard, "id" | "name">[]): string[] {
  const from = new Map<string, number>();
  for (const c of cards) { const region = c.id && homeOf(c); if (region) from.set(region, (from.get(region) ?? 0) + 1); }
  return [...from].sort((a, b) => b[1] - a[1]).map(([r]) => r);
}
/** The newest region that is more than a guest in the set. With Mega Evolution it is Kalos, where that is from. */
export function regionOf(cards: Pick<ShownCard, "id" | "name">[]): string {
  const known = cards.filter((c) => c.id), megas = known.filter((c) => /^(M|Mega) \S+.* (ex|EX)\b/.test(c.name)).length, from = new Map<string, number>();
  if (megas > 2) return "Kalos";
  for (const c of known) {
    const region = homeOf(c);
    if (region) from.set(region, (from.get(region) ?? 0) + 1);
  }
  const most = [...from].reduce((a, b) => (b[1] > a[1] ? b : a), ["Kanto", 0] as [string, number])[0];
  return DEX_REGIONS.toReversed().find((r) => (from.get(r.name) ?? 0) > known.length * .165)?.name ?? most;
}

/** From the anime: a whole landscape, and not a small map out of a game. */
export const WIDE = /\/[A-Z]{2,3}\d{2,3}_-_/;
/** From the places of all Pokémon. Of several for a type, the one with the most of them; and "*" is any that fits none. */
export function shopPlaces(lives: { place?: Place; types: string[] }[], more: Record<string, Record<string, string[]>>): ShopPlaces {
  const count: Record<string, Record<string, Map<string, number>>> = {};
  for (const { place, types } of lives) {
    const region = place?.name.split(", ").at(-1);
    if (!place?.photo || place.left || place.near || !region) continue;
    for (const type of [...types, "*"]) { const by = ((count[region] ??= {})[type] ??= new Map()); by.set(place.photo, (by.get(place.photo) ?? 0) + (WIDE.test(place.photo) ? 1 : .001)); }
  }
  const out: ShopPlaces = Object.fromEntries(Object.entries(count).map(([region, types]) => [region, Object.fromEntries(Object.entries(types).map(([type, by]) => [type, whole([...by].reduce((a, b) => (b[1] > a[1] ? b : a))[0])]))]));
  for (const [region, types] of Object.entries(more)) for (const [type, photos] of Object.entries(types)) (out[region] ??= {})[type] = whole(photos[0]);
  return out;
}
/** The picture itself, when only a small one of it is named. */
export const whole = (path: string) => path.replace(/^thumb\/(.+)\/\d+px-[^/]+$/, "$1");
/** As wide as the front of a book needs it. */
export const smallPlace = (path: string) => placePicture(`thumb/${path}/640px-${path.split("/").at(-1)}`);
export const placePicture = (path: string) => `https://www.pokepedia.fr/images/${path}`;
export function placeFor(places: ShopPlaces, region: string, types: string[] = []): string | undefined {
  const there = places[region] ?? places.Kanto;
  return there && (types.map((t) => there[t]).find(Boolean) ?? there["*"] ?? Object.values(there)[0]);
}
/** All that the shop needs to know of the world. */
export interface World { places: ShopPlaces; /** By number. */ types: string[][]; /** What they are called, by number. */ names?: string[]; /** The numbers of those that fly. */ fliers?: number[]; /** Of the games that were drawn in dots, by game. */ maps?: Record<string, GameMap[]> }
export interface ShopScene { src: string; /** Shown dot for dot. */ map?: GameMap }
/** Where the shop of a set stands: in the game of its time, or where its cover is, or at a place for its mascot. */
export function shopScene({ places, types, maps }: World, set: { day?: string; view?: string; nth?: number }, cards: Pick<ShownCard, "id" | "name">[], keeper?: { id: number }): ShopScene | undefined {
  const map = mapFor(maps, set.day, set.nth ?? 0), path = map?.src ?? set.view ?? placeFor(places, regionOf(cards), keeper && types[keeper.id]);
  return path ? { src: placePicture(path), ...(map ? { map } : {}) } : undefined;
}
