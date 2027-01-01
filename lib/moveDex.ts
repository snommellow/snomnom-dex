// What the Moves app knows of a move: in every game its clip, its numbers, its words, and who learns it there.
import type { GameFactsData } from "./gameFacts";
import { GAMES } from "./games";
import { CLIP_GAMES, type MoveClips } from "./moveClips";
import { textIn, type MoveInfo, type MoveTexts } from "./moves";
import type { PokemonSummary } from "./pokeapi";
import { formNumber } from "./places";
import { formatName } from "./pokemonNames";

export type Way = "level" | "tm" | "tutor" | "egg" | "again";
export interface MoveGame {
  code: string; name: string; gen: number;
  clip?: string;
  info?: MoveInfo;
  says?: string;
  /** Whose words those are, if this game had none yet. */
  from?: string;
  /** "TM24". */
  machine?: string;
  /** By the number of the form; those who learn it by themselves with the level. */
  learn: Partial<Record<Way, (number | [who: number, level: number])[]>>;
}
/** Who learns something, by the number of its form. */
export interface Learner { id: number; slug?: string; name: string; types: string[] }
export type MoveRow = [name: string, type: string, category: MoveInfo[1], power: number | null];

export const learnersOf = (pokemon: PokemonSummary[]): Record<number, Learner> => Object.fromEntries(pokemon.flatMap((p): [number, Learner][] => [
  ...p.altForms.flatMap((f): [number, Learner][] => { const n = formNumber(f.artworkUrl, p.id); return n === p.id ? [] : [[n, { id: p.id, slug: f.slug, name: f.displayName, types: f.types ?? p.types }]]; }),
  [p.id, { id: p.id, name: formatName(p.name), types: p.types }],
]));

/** Every move there is a word or a clip of, the strongest first. */
export const moveRows = (facts: Pick<GameFactsData, "moves">): MoveRow[] =>
  Object.entries(facts.moves).map(([name, [type, category, power]]): MoveRow => [name, type, category, power]).sort((a, b) => (b[3] ?? 0) - (a[3] ?? 0) || a[0].localeCompare(b[0]));

/** By game, by move: who learns it. Made once for all moves. */
export function learnBook(facts: GameFactsData, who: Record<number, Learner>): Map<string, Record<string, MoveGame["learn"]>> {
  const out = new Map<string, Record<string, MoveGame["learn"]>>();
  const add = (move: string, game: string, way: Way, one: number | [number, number]) => { let own = out.get(move); if (!own) out.set(move, (own = {})); ((own[game] ??= {})[way] ??= []).push(one); };
  for (const [number, games] of Object.entries(facts.pokemon)) {
    const n = Number(number);
    if (!who[n]) continue;
    for (const [game, own] of Object.entries(games)) {
      const had = new Set<string>();
      for (const pair of own.m.split(" ")) { const [m, level] = pair.split(",").map(Number), move = facts.names[m]; if (move && !had.has(move)) { had.add(move); add(move, game, "level", [n, level]); } }
      for (const way of ["tm", "tutor", "egg", "again"] as const) for (const m of own[way]?.split(" ") ?? []) { const move = facts.names[Number(m)]; if (move) add(move, game, way, n); }
    }
  }
  return out;
}

/** The newest game first. A move without any clip has the games somebody learns it in. */
export function gamesOf(move: string, facts: GameFactsData, texts: MoveTexts | undefined, clips: MoveClips[string] | undefined, learn: Record<string, MoveGame["learn"]> | undefined): MoveGame[] {
  const number = facts.names.indexOf(move);
  return CLIP_GAMES.filter((g) => (clips ? clips[g.code] : learn?.[g.code])).map((g): MoveGame => {
    const { code, gen } = g.like, at = GAMES.indexOf(g.like), says = textIn(texts, at), machine = facts.machines[code]?.[number];
    return { code: g.code, name: g.name, gen, ...(clips?.[g.code] && { clip: clips[g.code] }), info: facts.past[code]?.[move] ?? facts.moves[move], ...(says && { says: says.text, ...(says.from > at && { from: GAMES[says.from].name }) }), ...(machine && { machine }), learn: learn?.[code] ?? {} };
  }).reverse();
}
