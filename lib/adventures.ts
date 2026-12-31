// The Adventures pages: the episodes and films a Pokémon stars in, its partners there, and the trainers who battle with
// it in the games (lib/adventures.json, from `npm run generate:adventures`).
import type { Standin } from "./trainerFigures";

export interface Series { code: string; name: string; region?: string }
// Oldest first. The region is the one it is set in, for the Pokédex of that region's games.
export const SERIES: Series[] = [
  { code: "TB", name: "The Beginning", region: "Kanto" },
  { code: "GS", name: "Gold and Silver", region: "Johto" },
  { code: "RS", name: "Ruby and Sapphire", region: "Hoenn" },
  { code: "DP", name: "Diamond and Pearl", region: "Sinnoh" },
  { code: "BW", name: "Black & White", region: "Unova" },
  { code: "XY", name: "XY", region: "Kalos" },
  { code: "SM", name: "Sun & Moon", region: "Alola" },
  { code: "PJ", name: "Journeys", region: "Galar" },
  { code: "PH", name: "Horizons", region: "Paldea" },
  { code: "MS", name: "Films" },
];

/** An episode as the file has it: its English title, and the year it was first shown. */
export type Aired = [title: string, year: number];
/** A picture on Poképédia: its path and its width. */
export type Still = [path: string, width: number];
export interface Scene { ep: string; star?: 1; still: Still }
export interface Partner { name: string; still: Still }
// The strongest it gets in each game: [game, level], with 1 at the end when it is the strongest of the whole team.
export interface Owner { name: string; teams: [game: string, level: number, ace?: 1][] }
export interface Adventure { scenes: Scene[]; partners: Partner[]; trainers: Owner[] }
export interface AdventureData {
  episodes: Record<string, Aired>;
  // By number, with "-alola" and the like for a regional form. Another form goes by its slug.
  pokemon: Record<string, Partial<Adventure>>;
}

export interface Episode { code: string; series: string; number: number; title: string; year: number; star: boolean; still: Still }
export interface TrainerCard extends Owner { image: string; artist?: string; box?: Standin["box"]; region: string }
export interface AdventureFile { episodes: Episode[]; partners: Partner[]; trainers: TrainerCard[] }

/** The picture at a size that suits a page. The small ones only exist as they are. */
export const stillUrl = ([path, width]: Still, full = false) => {
  if (full || width <= 800) return `https://www.pokepedia.fr/images/${path}`;
  const [a, b, file] = path.split("/");
  return `https://www.pokepedia.fr/images/thumb/${a}/${b}/${file}/640px-${file}`;
};

/** What the book of one Pokémon needs; a form without a page of its own shares the Pokémon's. */
export function adventureOf(id: number | string, suffix: string, data: AdventureData, people: Map<string, Omit<TrainerCard, "teams">>): AdventureFile | undefined {
  const own = data.pokemon[`${id}${suffix}`];
  if (!own) return undefined;
  const { scenes = [], partners = [], trainers = [] } = own;
  return {
    episodes: scenes.map(({ ep, star, still }) => {
      const [title, year] = data.episodes[ep];
      return { code: ep, series: ep.slice(0, 2), number: Number(ep.slice(2)), title, year, star: !!star, still };
    }),
    partners,
    trainers: trainers.flatMap((t) => (people.has(t.name) ? [{ ...people.get(t.name)!, ...t }] : [])),
  };
}

/** The series to open with: the one set where the open Pokédex is, if it appears in that. */
export const seriesFor = (episodes: Episode[], region?: string): string | null =>
  SERIES.find((s) => s.region && s.region === region && episodes.some((e) => e.series === s.code))?.code ?? null;

/** In one game's Pokédex only who has it there, with that team; in the National Dex everyone, by their strongest. */
export function trainersFor(trainers: TrainerCard[], game?: string): (TrainerCard & { level: number; ace: boolean; game: string })[] {
  return trainers.flatMap((t) => {
    const [best] = t.teams.filter(([code]) => !game || code === game).sort((a, b) => Number(b[2] ?? 0) - Number(a[2] ?? 0) || b[1] - a[1]);
    return best ? [{ ...t, game: best[0], level: best[1], ace: !!best[2] }] : [];
  }).sort((a, b) => Number(b.ace) - Number(a.ace) || b.level - a.level || a.name.localeCompare(b.name));
}
