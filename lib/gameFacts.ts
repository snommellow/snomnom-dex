// What each game says about a Pokémon: its moves there, and its types, stats, abilities and entry where they
// were different. Built by `npm run generate:games`.
import type { MoveInfo, MoveTexts } from "./moves";
import type { PokemonDetails, PokemonSummary } from "./pokeapi";
import { GAMES } from "./games";
import type { Standing } from "./standings";

type Stats = NonNullable<PokemonDetails["stats"]>;
type Abilities = NonNullable<PokemonDetails["abilities"]>;

/** The other ways to learn a move, each a list of numbers in MoveBook.names. */
export interface MoreMoves {
  tm?: string;
  tutor?: string;
  egg?: string;
  // What the Move Reminder teaches that it doesn't learn by leveling up.
  again?: string;
  // Who hatches with the Egg moves, if it is an earlier Pokémon.
  from?: number;
}

/** Everything about moves that is the same for all Pokémon. */
export interface MoveBook extends Pick<GameFactsData, "names" | "moves" | "past" | "machines"> { says: Record<string, MoveTexts> }

export interface GameFacts extends MoreMoves {
  moves: { name: string; level: number }[];
  types?: string[];
  stats?: Stats;
  abilities?: Abilities;
  text?: string;
  // Where its stats stand among everyone in the game.
  standing?: Standing;
}

// lib/game-facts.json, by the number of the exact form.
export interface GameFactsData {
  names: string[];
  // Every level-up move of every game: "name number,level name number,level".
  pokemon: Record<string, Record<string, MoreMoves & { m: string; t?: string[]; s?: Record<string, number>; a?: [name: string, hidden?: 1][] }>>;
  // As they are now, and where a game had it otherwise.
  moves: Record<string, MoveInfo>;
  past: Record<string, Record<string, MoveInfo>>;
  // By game and move number: "TM35".
  machines: Record<string, Record<number, string>>;
}

const WAYS = ["tm", "tutor", "egg", "again", "from"] as const;
const moreOf = (own: MoreMoves): MoreMoves => Object.fromEntries(WAYS.flatMap((way) => (own[way] ? [[way, own[way]]] : [])));

/** A Pokémon's own part of it, with its forms. By form slug ("" is the Pokémon itself), then by game. */
export function factsOf(
  p: PokemonSummary, data: GameFactsData, texts: Record<string, string> = {}, effects: Map<string, string | null> = new Map(),
  numberOf: (artworkUrl: string | null | undefined, id: number) => number = (_, id) => id, formGames: Record<string, string[]> = {},
): { facts: Record<string, Record<string, GameFacts>>; moves: Record<string, MoveInfo>; past: Record<string, Record<string, MoveInfo>> } {
  const read = (number: number, quote: boolean): Record<string, GameFacts> => Object.fromEntries(GAMES.flatMap(({ code }) => {
    const own = data.pokemon[number]?.[code];
    if (!own) return [];
    const moves = own.m.split(" ").map((pair) => { const [n, level] = pair.split(",").map(Number); return { name: data.names[n], level }; });
    return [[code, {
      moves,
      ...moreOf(own),
      ...(own.t ? { types: own.t } : {}),
      ...(own.s ? { stats: Object.entries(own.s).map(([name, value]) => ({ name, value })) } : {}),
      ...(own.a ? { abilities: own.a.map(([name, hidden]) => ({ name, isHidden: !!hidden, effect: effects.get(name) ?? null })) } : {}),
      ...(quote && texts[code] ? { text: texts[code] } : {}),
    }]];
  }));
  const base = read(p.id, true);
  const facts: Record<string, Record<string, GameFacts>> = { "": base };
  for (const f of p.altForms) {
    const number = numberOf(f.artworkUrl, p.id), regional = f.displayCategory === "regional";
    const own = number === p.id ? {} : read(number, false);
    // Megas and other changes know what the Pokémon knew before, in the games that have them.
    facts[f.slug] = Object.keys(own).length || regional ? own
      : Object.fromEntries(Object.entries(base).filter(([code]) => !formGames[f.slug] || formGames[f.slug].includes(code)).map(([code, { moves, text, ...rest }]) => [code, { moves, ...moreOf(rest), ...(text ? { text } : {}) }]));
    if (!regional) for (const [code, fact] of Object.entries(facts[f.slug])) if (!fact.text && base[code]?.text) fact.text = base[code].text;
  }
  const moves: Record<string, MoveInfo> = {}, past: Record<string, Record<string, MoveInfo>> = {};
  for (const games of Object.values(facts)) for (const [code, { moves: known }] of Object.entries(games)) for (const { name } of known) {
    if (data.moves[name]) moves[name] = data.moves[name];
    if (data.past[code]?.[name]) (past[code] ??= {})[name] = data.past[code][name];
  }
  return { facts, moves, past };
}
