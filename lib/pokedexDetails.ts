import type { Sprites } from "./sprites";
import type { Model } from "./models";
// The Pokédex page only ships what the grid needs. Everything the detail view adds (stats, moves,
// descriptions…) lives in one small file per Pokémon, loaded when its card is opened.
import type { AdventureFile, TrainerCard } from "./adventures";
import { betterCovers, cardKey, type FullArtCard } from "./fullArtCards";
import type { Gender, Parent } from "./eggs";
import { canFly } from "./fliers";
import type { ChampFile, Runner } from "./champions";
import type { SleepFile } from "./sleep";
import type { GoFile } from "./go";
import { factsOf, type GameFacts, type GameFactsData, type MoveBook } from "./gameFacts";
import { GAMES, bitOf } from "./games";
import type { Lair } from "./habitats";
import type { Homes } from "./homes";
import type { MoveInfo } from "./moves";
import { iconOf } from "./menuIcons";
import type { Famous } from "./nicknames";
import { formNumber, homeOf, type Place } from "./places";
import { formatName } from "./pokemonNames";
import type { Standin } from "./trainerFigures";
import { pickDetails, type AltForm, type PokemonDetails, type PokemonSummary } from "./pokeapi";

type SpeciesDetails = PokemonDetails & Pick<PokemonSummary, "flavorText" | "eggGroups" | "evolutionSteps">;

export interface DetailsFile {
  base: SpeciesDetails;
  // A regional form has a Pokédex entry of its own.
  forms: Record<string, PokemonDetails & { flavorText?: string }>;
  cards: FullArtCard[];
  moves: Record<string, MoveInfo>;
  // Moves that were different, by game.
  past: Record<string, Record<string, MoveInfo>>;
  // By form slug ("" is the Pokémon itself), then by game. A game it isn't in is left out.
  games: Record<string, Record<string, GameFacts>>;
  // By the number of the exact form.
  places: Record<number, Place>;
  // By form slug; "" is the Pokémon itself.
  habitats: Record<string, Lair[]>;
  // Where each game has it. By form slug; "" is the Pokémon itself.
  homes?: Record<string, Homes>;
  // What it did in the anime and who has it: "" is the Pokémon itself, "-alola" and the like its regional forms.
  adventures?: Record<string, AdventureFile>;
  // By slug, who fights with that very form: not for a regional one, which has its own under `adventures`.
  formTrainers?: Record<string, TrainerCard[]>;
  // Those in its family who already have a nickname in the games and stories.
  nicknames?: Famous[];
  go?: GoFile;
  champ?: ChampFile;
  sleep?: SleepFile;
  // By form slug; "" is the Pokémon itself.
  sprites?: Record<string, Sprites>;
  models?: Record<string, Model>;
  // Its cards that aren't full art, the most sought after first. Under "?" are those that don't say which form they show.
  regular?: Record<string, FullArtCard[]>;
}

function withoutDetails<T extends PokemonDetails>(entry: T): T {
  const slim = { ...entry };
  for (const key of Object.keys(pickDetails(entry)) as (keyof PokemonDetails)[]) delete slim[key];
  return slim;
}

// With each form's own cards on the covers.
function withCovers(p: PokemonSummary, cards: FullArtCard[]): PokemonSummary {
  const better = betterCovers(p, cards);
  return {
    ...p,
    ...(better[""] ? { bgCandidates: [better[""], ...p.bgCandidates.slice(1)] } : {}),
    altForms: p.altForms.map((f) => (better[f.slug] ? { ...f, tcgUrl: better[f.slug], regularCardUrl: null } : f)),
  };
}

/** Its forms without a cover that is already there. Two Gigantamax that look the same are one book. Any other form that only
 * had the card of the standard one, or of a form before it, shows its own artwork instead. */
export function oneEach(species: PokemonSummary, cards: FullArtCard[] = []): AltForm[] {
  const p = withCovers(species, cards);
  const seen = new Set<string>([p.bgCandidates[0] ?? p.regularCardUrl].filter((u) => u !== undefined)), out: AltForm[] = [];
  const other = (slug: string, url: string) => { const its = cards.find((c) => cardKey(c.url) === cardKey(url)); return !!its && !its.forms?.includes(slug); };
  for (const f of p.altForms) {
    const card = f.tcgUrl ?? f.regularCardUrl;
    // Of itself there is none, only one that shows another form.
    if (card && other(f.slug, card)) { out.push({ ...f, tcgUrl: null, regularCardUrl: null, cardRank: undefined }); continue; }
    if (!card || !seen.has(card)) { if (card) seen.add(card); out.push(f); continue; }
    const twin = f.category === "gmax" ? out.findIndex((o) => o.category === "gmax" && (o.tcgUrl ?? o.regularCardUrl) === card) : -1;
    if (twin >= 0) out[twin] = { ...out[twin], displayName: `Gigantamax ${formatName(p.name)}` };
    else out.push({ ...f, tcgUrl: null, regularCardUrl: null, cardRank: undefined });
  }
  return out;
}

export function toGridPokemon(p: PokemonSummary, places: Record<string, Place> = {}, cards: FullArtCard[] = []): PokemonSummary {
  const slim = withoutDetails(withCovers(p, cards));
  delete slim.flavorText;
  delete slim.eggGroups;
  delete slim.evolutionSteps;
  const home = places[p.id] && homeOf(places[p.id]);
  if (home) slim.home = home;
  slim.altForms = oneEach(p, cards).map((f) => {
    const own = places[formNumber(f.artworkUrl, p.id)], its = own && homeOf(own);
    const size: AltForm["size"] = f.heightM && (f.heightM !== p.heightM || (f.weightKg ?? null) !== (p.weightKg ?? null)) ? [f.heightM, f.weightKg ?? null] : undefined;
    return { ...withoutDetails(f), ...(size && { size }), ...(its && its !== home ? { home: its } : {}) };
  });
  return slim;
}

export function toDetailsFile(p: PokemonSummary, cards: FullArtCard[] = [], moves: Record<string, MoveInfo> = {}, places: Record<string, Place> = {}, go?: GoFile, habitats: Record<string, Lair[]> = {}, facts?: ReturnType<typeof factsOf>, texts: Record<string, string> = {}): DetailsFile {
  const learned = [p, ...p.altForms].flatMap((f) => f.levelUpMoves?.map((m) => m.name) ?? []);
  return {
    base: { ...pickDetails(p), flavorText: p.flavorText, eggGroups: p.eggGroups, evolutionSteps: p.evolutionSteps },
    forms: Object.fromEntries(p.altForms.map((f) => [f.slug, { ...pickDetails(f), ...(texts[f.slug] ? { flavorText: texts[f.slug] } : {}) }])),
    cards,
    habitats,
    ...(go ? { go } : {}),
    places: Object.fromEntries([p.id, ...p.altForms.map((f) => formNumber(f.artworkUrl, p.id))].flatMap((n) => (places[n] ? [[n, places[n]]] : []))),
    moves: { ...Object.fromEntries(learned.flatMap((name) => (moves[name] ? [[name, moves[name]]] : []))), ...facts?.moves },
    past: facts?.past ?? {},
    games: facts?.facts ?? {},
  };
}

// A form shows its own stats, abilities and size where known, and the species' shared info.
// Regional forms have their own description, and skip the evolutions, which are about the standard form.
export function detailsFor({ base, forms }: DetailsFile, form?: Pick<AltForm, "slug" | "displayCategory">): SpeciesDetails {
  if (!form) return base;
  const regional = form.displayCategory === "regional";
  const own = forms[form.slug];
  const details = { ...(own?.stats ? own : pickDetails(base)) };
  if (!details.levelUpMoves?.length && !regional) {
    details.levelUpMoves = base.levelUpMoves;
    details.movesGame = base.movesGame;
  }
  return {
    ...details,
    eggGroups: base.eggGroups,
    ...(regional ? { flavorText: own?.flavorText } : { flavorText: base.flavorText, evolutionSteps: base.evolutionSteps }),
  };
}

export type { GameFacts };

/** Its details as one game has them. */
export function detailsIn(details: SpeciesDetails, facts: GameFacts, code: string): SpeciesDetails & { types?: string[] } {
  const lacks = GAMES.find((g) => g.code === code)?.lacks ?? [];
  return {
    ...details,
    levelUpMoves: facts.moves,
    ...(facts.stats ? { stats: facts.stats } : {}),
    ...(facts.types ? { types: facts.types } : {}),
    ...(facts.text && details.flavorText ? { flavorText: facts.text } : {}),
    abilities: lacks.includes("abilities") ? [] : facts.abilities ?? details.abilities,
  };
}

/** The game to show when none was picked: of the newest generation it is in, the one it is best known from. */
export function newestGame(details: SpeciesDetails, games: Record<string, GameFacts>): string | undefined {
  const all = GAMES.filter((g) => games[g.code]), its = all.filter((g) => g.gen === all[all.length - 1].gen);
  return (its.find((g) => details.movesGame && g.groups.includes(details.movesGame)) ?? its[its.length - 1])?.code;
}

// One line for every Pokémon, for the pages that compare or pair them up.
export interface DexEntry extends Parent {
  name: string;
  heightM?: number;
  weightKg?: number;
  // How many in eight are female, -1 for no gender.
  females: number;
  flies?: true;
  // The games it is in, as bits.
  games: number;
}

export function toDexIndex(pokemon: PokemonSummary[], females: Record<string, number>, facts?: GameFactsData): DexEntry[] {
  return pokemon.map((p) => {
    const share = females[p.id];
    const gender: Gender = share < 0 ? "none" : share === 0 ? "male" : share === 8 ? "female" : "both";
    return { id: p.id, name: p.name, heightM: p.heightM, weightKg: p.weightKg, eggs: p.eggGroups ?? [], gender, females: share, games: Object.keys(facts?.pokemon[p.id] ?? {}).reduce((bits, code) => bits | bitOf(code), 0), ...(canFly(p) ? { flies: true as const } : {}) };
  });
}

/** Everyone in Pokémon Champions, for the Speed page. */
export interface ChampRunner { id: number; slug: string; name: string; image: string; base: number }
export function toRunners(all: Runner[], pokemon: PokemonSummary[]): ChampRunner[] {
  const byId = new Map(pokemon.map((p) => [p.id, p]));
  return all.map(([id, slug, base]) => {
    const p = byId.get(id)!, form = p.altForms.find((f) => f.slug === slug);
    return { id, slug, base, name: form?.displayName ?? formatName(p.name), image: iconOf(id, form) };
  });
}

type Shared = "all" | "trainers" | "moves" | "champions";
const loaded = new Map<number | Shared, Promise<unknown>>();

export const loadDetails = (id: number) => load<DetailsFile>(id);
export const loadDexIndex = () => load<DexEntry[]>("all");
export const loadMoveBook = () => load<MoveBook>("moves");
export const loadRunners = () => load<ChampRunner[]>("champions");
export const loadStandins = () => load<Standin[]>("trainers");

function load<T>(id: number | Shared): Promise<T> {
  let request = loaded.get(id) as Promise<T> | undefined;
  if (!request) {
    request = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/pokedex-details/${id}.json`).then((res) => {
      if (!res.ok) throw new Error(`Details for #${id} failed to load (${res.status})`);
      return res.json() as Promise<T>;
    });
    loaded.set(id, request);
    // Don't remember failures, so opening the card again retries.
    request.catch(() => loaded.delete(id));
  }
  return request;
}
