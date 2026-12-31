// The games' own illustrated maps, and where on them each place lies, in percent of the picture. The spots were
// placed by hand and checked against the maps in the games. A place without one is only named.
import spots from "./map-spots.json";
import series from "./new-series.json";
import type { NewSeries } from "./series";
import type { Game } from "./games";
import { REGION_ORDER, type Habitat } from "./habitats";
import type { Place } from "./places";

export interface RegionMap { url: string; w: number; h: number }

const map = (path: string, w: number, h: number): RegionMap => ({ url: `https://www.pokepedia.fr/images/${path}`, w, h });

/** Undefined for a new region nobody has a map of yet. */
export const MAPS: Partial<Record<string, RegionMap>> = {
  ...Object.fromEntries((series as unknown as NewSeries).regions.flatMap((r) => (r.map ? [[r.name, r.map]] : []))),
  Kanto: map("4/44/Kanto_LGPE.png", 1024, 724),
  Johto: map("f/f2/Johto_HGSS.jpg", 1941, 1313),
  Hoenn: map("4/4c/Carte_de_Hoenn_ROSA.png", 1200, 850),
  Sinnoh: map("thumb/9/99/Sinnoh-DEPS.png/1600px-Sinnoh-DEPS.png", 2300, 1627),
  Unova: map("a/ae/Unys_-_NB2.png", 800, 524),
  Kalos: map("d/d1/Kalos_-_XY.png", 1032, 676),
  Alola: map("a/a4/Alola_-_SL.png", 1400, 990),
  Galar: map("thumb/b/bc/Galar_-_EB.png/960px-Galar_-_EB.png", 1061, 1500),
  // There is no map of these two, so they show their official picture.
  "Isle of Armor": map("1/1b/Isolarmure_EB.png", 1500, 1060),
  "Crown Tundra": map("5/58/Couronneige_EB.png", 1500, 1060),
  Hisui: map("thumb/c/cb/Hisui_-_LPA.png/1600px-Hisui_-_LPA.png", 2300, 1278),
  Paldea: map("thumb/8/88/Paldea_-_EV.png/1600px-Paldea_-_EV.png", 2000, 1414),
  Kitakami: map("thumb/a/a4/Carte_Septentria_EV.png/1600px-Carte_Septentria_EV.png", 3000, 3000),
  Terarium: map("2/24/Terra-D%C3%B4me_EV.png", 1920, 1080),
};

// Homes that lie in Galar's expansions.
const EXPANSION: Record<string, string> = Object.fromEntries([
  ...["Fields of Honor", "Stepping-Stone Sea", "Forest of Focus", "Loop Lagoon", "Courageous Cavern", "Challenge Beach", "Master Dojo", "Isle of Armor"].map((n) => [n, "Isle of Armor"]),
  ...["Giant's Foot", "Old Cemetery", "Path to the Peak", "Split-Decision Ruins", "Crown Shrine", "Crown Tundra", "Snowslide Slope"].map((n) => [n, "Crown Tundra"]),
]);
const PROPER: Record<string, string> = { Mine: "Galar Mine", "Mine No. 2": "Galar Mine No. 2", "Galar Wild Areas": "Wild Area", "Ruin Maniac Cave": "Maniac Tunnel", "Great Marsh": "Pastoria Great Marsh", "Liberty Garden": "Liberty Garden Tower" };

export type Point = [number, number];
const SPOTS = spots as unknown as Record<string, Record<string, Point>>;
// The streets and Wild Zones of Lumiose City are all in the one city.
export const spotAt = (region: string, name: string): Point | undefined => SPOTS[region]?.[name] ?? (region === "Kalos" ? SPOTS.Kalos["Lumiose City"] : undefined);

export function homeOf(place: Place): { region: string; town?: string } | null {
  const parts = place.name.replace(/’/g, "'").split(", "), land = parts.pop()!;
  const town = place.photo?.includes("Zone_Zéro") || place.photo?.includes("Zone_Z%C3%A9ro") ? "Area Zero" : parts.join(", ").replace(/^Sea Route/, "Route") || undefined;
  const region = EXPANSION[town ?? ""] ?? land;
  return REGION_ORDER.includes(region) ? { region, town: town === region ? undefined : town && (PROPER[town] ?? town) } : null;
}

export interface Region extends Habitat { home?: string; pins: { at: Point; names: string[] }[] }

// Everywhere it lives, with its home among them.
// In one game, only what is in that one; if that is nowhere, the land it is set in.
export function regionsOf(habitats: Habitat[], place?: Place, game?: Game): Region[] {
  const home = place && homeOf(place);
  const all = habitats.map((h) => ({ ...h }));
  if (game && !all.length) all.push({ region: game.regions[0], spots: [] });
  if (home && !game) {
    const there = all.find((h) => h.region === home.region);
    if (!there) all.push({ region: home.region, spots: home.town ? [home.town] : [], ...(place.as ? { as: place.as } : {}) });
    else if (home.town && !there.spots.includes(home.town)) there.spots = [home.town, ...there.spots];
  }
  const order = REGION_ORDER;
  return all.sort((a, b) => order.indexOf(a.region) - order.indexOf(b.region)).map((h) => {
    const pins = new Map<string, Region["pins"][number]>();
    for (const name of h.spots) {
      const at = spotAt(h.region, name);
      if (!at) continue;
      const pin = pins.get(at.join());
      if (pin) pin.names.push(name);
      else pins.set(at.join(), { at, names: [name] });
    }
    return { ...h, ...(home?.region === h.region && home.town && h.spots.includes(home.town) ? { home: home.town } : {}), pins: [...pins.values()] };
  });
}
