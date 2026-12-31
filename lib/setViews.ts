// The place on the front of each set: where its shop stands, or somewhere else its Pokémon would live when a set close by on the shelf
// has that one already. Worked out from the cards, so a new set has one too.
import type { Place } from "./places";
import { DEX_REGIONS } from "./dexRegions";
import { isPoor } from "./regionViews";
import { regionOf, regionsOf, WIDE, whole } from "./shopPlace";
import type { ShownCard } from "./tcgSets";

type Photos = Record<string, Record<string, string[]>>;
/** Every place there is a real picture of, by region, for each type that lives there, the most lived in first; "*" is all of them. */
export function photosOf(lives: { place?: Place; types: string[] }[], more: Photos): Photos {
  const out: Photos = {}, count = new Map<string, number>();
  const add = (region: string, type: string, photo: string) => { const list = ((out[region] ??= {})[type] ??= []); if (!list.includes(photo)) list.push(photo); };
  for (const [region, types] of Object.entries(more)) for (const [type, photos] of Object.entries(types)) for (const p of photos.map(whole)) { add(region, type, p); add(region, "*", p); }
  for (const { place, types } of lives) {
    const region = place?.name.split(", ").at(-1);
    if (!place?.photo || place.left || place.near || !region) continue;
    const photo = whole(place.photo);
    for (const type of [...types, "*"]) { add(region, type, photo); count.set(`${region} ${type} ${photo}`, (count.get(`${region} ${type} ${photo}`) ?? 0) + 1); }
  }
  for (const [region, types] of Object.entries(out)) for (const [type, all] of Object.entries(types)) {
    // A landscape out of the anime, and not a small map out of a game.
    const from = all.filter((p) => WIDE.test(p) || /_anim(e|é|%C3%A9)/i.test(p)), good = from.filter((p) => !isPoor(p)), drawn = good.length || type !== "*" ? good : from, n = (p: string) => (count.get(`${region} ${type} ${p}`) ?? 1) + (WIDE.test(p) ? 1000 : 0);
    if (drawn.length || type !== "*") types[type] = drawn.sort((a, b) => n(b) - n(a));
  }
  return out;
}

/** Landscapes of the region where nobody says who lives there: for a set when the ones for its type have been seen. */
export const withViews = (more: Photos, views: Record<string, string[]>): Photos => Object.fromEntries([...new Set([...Object.keys(more), ...Object.keys(views)])].map((r) => [r, { ...more[r], "*": [...new Set([...(more[r]?.["*"] ?? []), ...(views[r] ?? [])])] }]));

/** In the order they stand on the shelf, each with the types of the Pokémon it is about. */
export function viewsOf(sets: { cards: Pick<ShownCard, "id" | "name">[]; types: string[] }[], photos: Photos, apart = 30): (string | undefined)[] {
  const shown: (string | undefined)[] = [];
  for (const { cards, types } of sets) {
    const region = regionOf(cards), there = photos[region] ?? photos[DEX_REGIONS[0].name] ?? {}, all = [...new Set([...types.flatMap((t) => there[t] ?? []), ...(there["*"] ?? []), // Then where else its Pokémon are from.
      ...regionsOf(cards).flatMap((r) => (r === region ? [] : photos[r]?.["*"] ?? []))])], ago = (p: string) => { const at = shown.lastIndexOf(p); return at < 0 ? Infinity : shown.length - at; };
    shown.push(all.find((p) => ago(p) > apart) ?? all.toSorted((a, b) => ago(b) - ago(a))[0]);
  }
  return shown;
}
