// Who's That Pokémon: who is asked, which other names stand beside theirs, and what counts as right.
import { DEX_REGIONS } from "./dexRegions";
import { dexFrom, dexNumbers } from "./gameDexes";

export interface Player { id: number; name: string; types: string[]; genus: string | null; familyId: number }
/** Where they come from: "" is everyone, "caught" those marked as caught, a region, or a game as in dexFrom. */
export type From = string;
export type Clue = "shape" | "cry";
export type Way = "pick" | "type";

export interface Question { id: number; names: number[] }
export interface Answer { right: boolean; picked?: number }
export interface Round { from: From; clue: Clue; way: Way; questions: Question[]; answers: Answer[] }

export const LENGTH = 10;
export const TRIES = 3;
type Random = () => number;

export function playersFrom(all: Player[], from: From, caught: ReadonlySet<number>): Player[] {
  if (from === "caught") return all.filter((p) => caught.has(p.id));
  const region = DEX_REGIONS.find((r) => r.name === from);
  if (region) return all.filter((p) => p.id >= region.from && p.id <= region.to);
  const game = dexFrom(from);
  if (!game) return all;
  // Every part of its Pokédex.
  const ids = new Set(game.dex.parts.flatMap((part) => [...dexNumbers(part).keys()]));
  return all.filter((p) => ids.has(p.id));
}

export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Four names: its own, one of its type, and two more. From where it comes from, as long as there are enough. */
function namesFor(who: Player, players: Player[], all: Player[], random: Random): number[] {
  const seen = new Set([who.id]);
  const others = [...shuffled(players, random), ...(players.length < 4 ? shuffled(all, random) : [])].filter((p) => !seen.has(p.id) && seen.add(p.id));
  const near = others.slice(0, Math.max(3, Math.min(players.length - 1, 40)));
  const alike = near.find((p) => p.types.some((t) => who.types.includes(t)));
  const chosen = [...(alike ? [alike] : []), ...near.filter((p) => p !== alike)].slice(0, 3);
  return shuffled([who, ...chosen], random).map((p) => p.id);
}

export function newRound(all: Player[], players: Player[], settings: Pick<Round, "from" | "clue" | "way">, random: Random = Math.random, last: number[] = []): Round {
  // Nobody from the round before, unless there are too few.
  const fresh = players.filter((p) => !last.includes(p.id)), pool = fresh.length >= LENGTH ? fresh : players;
  return { ...settings, answers: [], questions: shuffled(pool, random).slice(0, LENGTH).map((p) => ({ id: p.id, names: namesFor(p, players, all, random) })) };
}

export const scoreOf = (round: Round) => round.answers.filter((a) => a.right).length;

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/♀/g, "f").replace(/♂/g, "m").replace(/[^a-z0-9]/g, "");

/** How many letters apart two words are; two swapped letters are one mistake. */
export function apart(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

/** Whether what was typed is its name. A small slip is forgiven, unless that makes it someone else. */
export function isName(typed: string, id: number, names: ReadonlyMap<number, string>): boolean {
  const said = plain(typed), name = plain(names.get(id) ?? "");
  if (!said || !name) return false;
  if (said === name) return true;
  // "Nidoran" is enough for either.
  if (/^nidoran[fm]$/.test(name) && said === "nidoran") return true;
  for (const [other, n] of names) if (other !== id && plain(n) === said) return false;
  return apart(said, name) <= (name.length >= 9 ? 2 : name.length >= 5 ? 1 : 0);
}
