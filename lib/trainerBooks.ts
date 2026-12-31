// The books on the Trainers shelf.
import { DEX_REGIONS } from "./dexRegions";
import type { Owner } from "./adventures";
import type { FullArtCard } from "./fullArtCards";

/** A picture on Poképédia: its path, width and height. */
export type Picture = [path: string, width: number, height: number];
export interface Member {
  // Its number, with "-alola" and the like for a regional form.
  id: string;
  level: number;
  moves?: string[];
  item?: string;
  // "mega", "gmax" or "tera fire".
  extra?: string;
  // The slug of any other form, when it isn't in its standard one.
  form?: string;
}
export interface Battle {
  game: string;
  // Only when you chose this one at the start.
  starter?: string;
  // Where, for the few where a page says so.
  at?: string;
  team: Member[];
}
export interface TrainerSprite { game: string; kind: "battle" | "map" | "face"; file: Picture }
export interface TrainerFacts {
  games: string[];
  battles: Battle[];
  sprites: TrainerSprite[];
  art?: Picture;
  type?: string;
  from?: string;
  ja?: string;
  cards?: FullArtCard[];
}

/** At a size that suits the screen. The site keeps smaller copies of its big pictures in these sizes: 300 and 400 of all of them, 600 of nearly all. */
export function pictureUrl([path, width]: Picture, size: 300 | 400 | 600 | "whole"): string {
  if (size === "whole" || width <= size || /\.(gif|webp)$/i.test(path)) return `https://www.pokepedia.fr/images/${path}`;
  return `https://www.pokepedia.fr/images/thumb/${path}/${size}px-${path.split("/")[2]}`;
}
/** A trading card, against artwork or a sprite. */
export const isCardPicture = (url: string | null) => !!url && !/pokepedia\.fr|bulbagarden\.net|pokemonshowdown\.com/.test(url);

const FIRST = DEX_REGIONS.filter((r) => r.name !== "Hisui").flatMap((r) => r.hosts);
/** A rival's first partner goes by yours, which the pages only say about the first battle. The later ones follow from it. */
export function withStarters(battles: Battle[], familyOf: (id: number) => number | undefined): Battle[] {
  const partner = (b: Battle) => { const all = new Set(b.team.map((m) => familyOf(parseInt(m.id))!).filter((f) => FIRST.includes(f))); return all.size === 1 ? [...all][0] : undefined; };
  const yours = new Map<string, Map<number, string>>();
  for (const b of battles) {
    const theirs = b.starter && partner(b);
    if (theirs) yours.set(b.game, (yours.get(b.game) ?? new Map()).set(theirs, b.starter!));
  }
  return battles.map((b) => {
    const theirs = partner(b), known = yours.get(b.game);
    return b.starter || !theirs || known?.size !== 3 || !known.has(theirs) ? b : { game: b.game, starter: known.get(theirs)!, ...(b.at ? { at: b.at } : {}), team: b.team };
  });
}

/** For the Pokémon's own books: who has it, at its strongest in each game, and whether it is their strongest of all.
 * `keysOf` says in whose books somebody is: one that Mega Evolves is in two. */
export function ownersFrom(facts: Record<string, TrainerFacts>, names: string[], keysOf: (m: Member) => string[] = (m) => [m.form ?? m.id]): Map<string, Owner[]> {
  const owners = new Map<string, Owner[]>();
  for (const name of names) {
    const best = new Map<string, Map<string, [level: number, ace: boolean]>>();
    for (const { game, team } of facts[name]?.battles ?? []) {
      const top = Math.max(...team.map((m) => m.level)), alone = team.length > 1 && team.filter((m) => m.level === top).length === 1;
      for (const member of team) for (const id of keysOf(member)) {
        const { level } = member;
        const games = best.get(id) ?? best.set(id, new Map()).get(id)!, had = games.get(game);
        games.set(game, [Math.max(level, had?.[0] ?? 0), (alone && level === top) || !!had?.[1]]);
      }
    }
    for (const [id, games] of best) owners.set(id, [...(owners.get(id) ?? []), { name, teams: [...games].map(([game, [level, ace]]) => (ace ? [game, level, 1] : [game, level])) }]);
  }
  return owners;
}
