// The places a Pokémon lives in, region by region (lib/habitats.json, from scripts/generate-habitats.ts).
import { DEX_REGIONS } from "./dexRegions";
import { bitOf } from "./games";
import type { PokemonSummary } from "./pokeapi";
import { landEnding } from "./lands";

export interface Habitat {
  region: string;
  spots: string[];
  // Only this earlier stage lives here.
  as?: string;
}
// One region where it, or the earlier stage `as`, lives: every place, and the games it lives there in (bits, see games.ts).
export interface Lair { region: string; as?: string; spots: Record<string, number> }

export const REGION_ORDER = ["Kanto", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Isle of Armor", "Crown Tundra", "Hisui", "Paldea", "Kitakami", "Terarium", ...DEX_REGIONS.map((r) => r.name)].filter((r, i, all) => all.indexOf(r) === i);

type HabitatData = Record<string, Record<string, Record<string, number>>>;

// By form slug; "" is the Pokémon itself. Forms that live where the Pokémon does are left out.
export function habitatsOf(p: Pick<PokemonSummary, "id" | "evolutionSteps" | "altForms">, data: HabitatData): Record<string, Lair[]> {
  const steps = p.evolutionSteps ?? [];
  const line: { id: number; name?: string }[] = [{ id: p.id }];
  for (let from = steps.find((s) => s.id === p.id)?.fromId; from; from = steps.find((s) => s.id === from)?.fromId) {
    line.push({ id: from, name: steps.find((s) => s.id === from)!.name });
  }
  const along = (suffix: string): Lair[] => line.flatMap(({ id, name }) =>
    Object.entries(data[id + suffix] ?? {}).map(([region, spots]) => ({ region, ...(name ? { as: name } : {}), spots })));
  const regional = p.altForms.flatMap((f) => {
    const land = landEnding(f.slug);
    return land && f.displayCategory === "regional" ? [[f.slug, along(land)]] : [];
  });
  return Object.fromEntries([["", along("")], ...regional]);
}

/** Where it lives in one game, or in all of them. An earlier stage only counts where it doesn't live itself. */
export function livesIn(lairs: Lair[], game?: string): Habitat[] {
  const bit = game ? bitOf(game) : -1, found = new Map<string, Habitat>();
  for (const { region, as, spots } of lairs) {
    if (found.has(region)) continue;
    const here = Object.keys(spots).filter((s) => spots[s] & bit);
    if (here.length) found.set(region, { region, spots: here.sort((a, b) => a.localeCompare(b, "en", { numeric: true })), ...(as ? { as } : {}) });
  }
  return [...found.values()].sort((a, b) => REGION_ORDER.indexOf(a.region) - REGION_ORDER.indexOf(b.region));
}
