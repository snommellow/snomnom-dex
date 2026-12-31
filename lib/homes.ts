// Where a Pokémon is found in one game, for the Pokédex of that game: a place in its region, with a picture from there.
import { GAMES } from "./games";
import { livesIn, type Lair } from "./habitats";
import type { Place } from "./places";

export interface PlacePhotos {
  places: Record<string, { file: string; left?: boolean; near?: boolean }>;
  // A landscape from the region that suits the type, where the place itself has no picture.
  regions: Record<string, Record<string, string[]>>;
}
/** By game, then by region of that game, in the game's own order. One it isn't found in at all has no name. */
export type Homes = Record<string, { region: string; place: Place }[]>;

export function homesOf(lairs: Lair[], first: Place, id: number, types: string[], codes: string[], photos: PlacePhotos): Homes {
  const pictured = (region: string, spot: string | undefined, as?: string): Place => {
    const name = spot && spot !== region ? `${spot}, ${region}` : region;
    if (name === first.name && as === first.as) return first;
    const base = { scene: first.scene, name, ...(as ? { as } : {}) }, exact = photos.places[name];
    if (exact) return { ...base, photo: exact.file, ...(exact.left && { left: true }), ...(exact.near && { near: true }) };
    const land = photos.regions[region], pool = land && [...types, "*"].map((type) => land[type]).find(Boolean);
    return pool ? { ...base, photo: pool[id % pool.length] } : base;
  };
  return Object.fromEntries(GAMES.filter((g) => codes.includes(g.code)).map((g) => {
    const there = livesIn(lairs, g.code), order = (r: string) => (g.regions.indexOf(r) + 99) % 99;
    const homes = there.sort((a, b) => order(a.region) - order(b.region)).map(({ region, spots, as }) => {
      // Its first home if that is here, or else a place there is a picture of.
      const spot = spots.find((s) => `${s}, ${region}` === first.name) ?? spots.find((s) => photos.places[`${s}, ${region}`]) ?? spots[0];
      return { region, place: pictured(region, spot, as) };
    });
    return [g.code, homes.length ? homes : [{ region: g.regions[0], place: { ...pictured(g.regions[0], undefined), name: "" } }]];
  }));
}
