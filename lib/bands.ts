// What each tune of the Jukebox looks like: its place, who plays it there and what is in the air. Read when the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TUNES } from "./music";
import type { PokemonSummary } from "./pokeapi";
import { whole } from "./shopPlace";
import { airOf } from "./signatures";
import { type Shape, worldOf } from "./typeWorlds";

export interface Show { cover: string; /** As large as there is. */ scene: string; band: { id: number; /** Next to the tallest there could be, from 0 to 1. */ tall: number }[]; shapes: Shape[]; colors: string[]; tint: string }
export function shows(): Record<string, Show> {
  const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
  const by = new Map((read("pokemon-data.json") as (PokemonSummary & { heightM?: number })[]).map((p) => [p.id, p])), places = (read("place-photos.json") as { places: Record<string, { file: string }> }).places;
  return Object.fromEntries(TUNES.map((t) => {
    const file = places[t.place]?.file ?? "", band = t.band.map((id) => by.get(id)!), types = band[0].types.map((x) => x.toLowerCase()), high = Math.max(...band.map((p) => p.heightM ?? 1));
    return [t.name, {
      cover: `https://www.pokepedia.fr/images/${file}`, scene: `https://www.pokepedia.fr/images/${whole(file)}`,
      // Who is taller stays taller, but nobody is a speck.
      band: band.map((p) => ({ id: p.id, tall: Math.round(100 * Math.max(.42, ((p.heightM ?? 1) / high) ** .45)) / 100 })),
      shapes: airOf(band[0].id, band[0].genus ?? "", types), colors: [...new Set(types.flatMap((x) => worldOf(x).air))], tint: worldOf(types[0]).bright,
    }];
  }));
}
