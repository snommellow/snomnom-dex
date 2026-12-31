// How a Pokémon's stats measure up: against everyone in the same game, and what they come to at a level.
import type { DetailsFile } from "./pokedexDetails";
import { detailsFor, detailsIn } from "./pokedexDetails";
import type { GameFactsData } from "./gameFacts";
import type { AltForm, PokemonDetails, PokemonSummary } from "./pokeapi";

export type Stats = NonNullable<PokemonDetails["stats"]>;
export interface Standing {
  // Its place for each stat, in the order they are listed, and then for all of them together.
  places: number[];
  of: number;
  average: number[];
}

export const totalOf = (stats: Stats) => stats.reduce((sum, s) => sum + s.value, 0);
const numbers = (stats: Stats) => [...stats.map((s) => s.value), totalOf(stats)];

/** Everyone's stats in every game, best first. */
export function fieldsOf(pokemon: PokemonSummary[], data: GameFactsData): Record<string, number[][]> {
  const fields: Record<string, number[][]> = {};
  for (const p of pokemon) for (const [code, { s }] of Object.entries(data.pokemon[p.id] ?? {})) {
    const stats = s ? Object.entries(s).map(([name, value]) => ({ name, value })) : p.stats;
    if (stats) numbers(stats).forEach((n, i) => ((fields[code] ??= [])[i] ??= []).push(n));
  }
  for (const field of Object.values(fields)) for (const all of field) all.sort((a, b) => b - a);
  return fields;
}

/** Adds to a details file where it and its forms stand in each game. */
export function withStandings(file: DetailsFile, forms: AltForm[], fields: Record<string, number[][]>): DetailsFile {
  const kinds = new Map<string, AltForm | undefined>([["", undefined], ...forms.map((f) => [f.slug, f] as [string, AltForm])]);
  const games = Object.fromEntries(Object.entries(file.games).map(([slug, own]) => [slug, Object.fromEntries(Object.entries(own).map(([code, facts]) => {
    const stats = kinds.has(slug) && detailsIn(detailsFor(file, kinds.get(slug)), facts, code).stats, field = fields[code];
    if (!stats || !field) return [code, facts];
    const standing: Standing = {
      // Those with the same share a place.
      places: numbers(stats).map((n, i) => { const at = field[i].findIndex((m) => m <= n); return (at < 0 ? field[i].length : at) + 1; }),
      of: field[0].length,
      average: field.slice(0, -1).map((all) => Math.round(all.reduce((a, b) => a + b, 0) / all.length)),
    };
    return [code, { ...facts, standing }];
  }))]));
  return { ...file, games };
}

/** The lowest and the highest a stat can be at a level. */
export function rangeAt(name: string, base: number, level: number, gen: number): [number, number] {
  const hp = name === "HP";
  // Shedinja
  if (hp && base === 1) return [1, 1];
  // Red & Blue to Crystal: up to 15 from birth, counted double, and up to 63 from training.
  if (gen < 3) return ([[0, 0], [15, 63]] as const).map(([born, trained]) => Math.floor((((base + born) * 2 + trained) * level) / 100) + (hp ? level + 10 : 5)) as [number, number];
  return ([[0, 0, 90], [31, 63, 110]] as const).map(([born, trained, nature]) => {
    const grown = Math.floor(((2 * base + born + trained) * level) / 100);
    return hp ? grown + level + 10 : Math.floor(((grown + 5) * nature) / 100);
  }) as [number, number];
}

export function ordinal(n: number): string {
  const end = n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${end}`;
}
