// Pokémon Champions' own rules: 66 stat points to hand out, everyone at level 50, and one alignment that raises
// one stat and lowers another.
import type { MoveInfo } from "./moves";

export type Six = [hp: number, atk: number, def: number, spa: number, spd: number, spe: number];
export const SIX = ["HP", "Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"] as const;

export interface ChampEntry {
  types: string[];
  base: Six;
  abilities: string[];
  // The numbers of its moves in ChampData.names.
  moves: string;
  // What a Mega has to hold.
  stone?: string;
  // If only one look of it is in the game.
  as?: string;
}
export interface ChampMove {
  info: MoveInfo;
  // What it was in Scarlet and Violet, where that is different.
  was?: { type?: string; power?: number | null; accuracy?: number | null };
  // Only if it does something else than it did.
  says?: string;
}
// lib/champions.json: by the number of the species, then "" for itself or the slug of its form.
export interface ChampData {
  names: string[];
  moves: Record<string, ChampMove>;
  abilities: Record<string, { says: string; changed?: true }>;
  entries: Record<string, Record<string, ChampEntry>>;
}
/** One Pokémon's part of it, with its forms. */
export interface ChampFile {
  entries: Record<string, Omit<ChampEntry, "moves"> & { moves: string[] }>;
  moves: Record<string, ChampMove>;
  abilities: ChampData["abilities"];
}

export function champFile(id: number, data: ChampData): ChampFile | undefined {
  const own = data.entries[id];
  if (!own) return undefined;
  const entries = Object.fromEntries(Object.entries(own).map(([slug, e]) => [slug, { ...e, moves: e.moves.split(" ").map((n) => data.names[Number(n)]) }]));
  const all = Object.values(entries);
  return {
    entries,
    moves: Object.fromEntries(all.flatMap((e) => e.moves).map((m) => [m, data.moves[m]])),
    abilities: Object.fromEntries(all.flatMap((e) => e.abilities).map((a) => [a, data.abilities[a]])),
  };
}

export const POINTS = 66, MOST = 32;
export const NO_POINTS: Six = [0, 0, 0, 0, 0, 0];
export const left = (points: Six) => POINTS - points.reduce((a, b) => a + b, 0);
/** As many as it may have there without taking any from the others. */
export function give(points: Six, stat: number, wanted: number): Six {
  const room = left(points) + points[stat], next = [...points] as Six;
  next[stat] = Math.max(0, Math.min(MOST, room, Math.round(wanted)));
  return next;
}

/** Which stat goes up and which down, by their place among the six. Both or neither. */
export interface Alignment { up: number; down: number }
const NAMES: Record<number, Record<number, string>> = {
  1: { 2: "Lonely", 3: "Adamant", 4: "Naughty", 5: "Brave" },
  2: { 1: "Bold", 3: "Impish", 4: "Lax", 5: "Relaxed" },
  3: { 1: "Modest", 2: "Mild", 4: "Rash", 5: "Quiet" },
  4: { 1: "Calm", 2: "Gentle", 3: "Careful", 5: "Sassy" },
  5: { 1: "Timid", 2: "Hasty", 3: "Jolly", 4: "Naive" },
};
export const alignmentName = (a: Alignment | null) => (a ? NAMES[a.up][a.down] : "Neutral");

/** A stat in battle. */
export function statOf(base: Six, points: Six, alignment: Alignment | null, stat: number): number {
  if (stat === 0) return base[0] + points[0] + 75;
  const value = base[stat] + points[stat] + 20;
  // In whole numbers, or 1.1 would lose a point here and there.
  return alignment?.up === stat ? Math.floor(value * 110 / 100) : alignment?.down === stat ? Math.floor(value * 90 / 100) : value;
}

export interface Build { name: string; points: Six; alignment: Alignment }
/** Ready-made ways to hand the points out, from its own base stats. */
export function builds(base: Six): Build[] {
  const attack = base[1] > base[3] ? 1 : 3, unused = attack === 1 ? 3 : 1, guard = base[2] >= base[4] ? 2 : 4;
  const points = (...of: [number, number][]): Six => { const p = [...NO_POINTS] as Six; for (const [stat, n] of of) p[stat] = n; return p; };
  return [
    { name: "Fast attacker", points: points([attack, 32], [5, 32], [0, 2]), alignment: { up: 5, down: unused } },
    { name: "Strong attacker", points: points([attack, 32], [0, 32], [5, 2]), alignment: { up: attack, down: unused } },
    { name: "Bulky", points: points([0, 32], [guard, 32], [guard === 2 ? 4 : 2, 2]), alignment: { up: guard, down: unused } },
  ];
}

/** Everyone's speed, for the race: number, form slug, base Speed. */
export type Runner = [id: number, slug: string, base: number];
export const runners = (data: ChampData): Runner[] =>
  Object.entries(data.entries).flatMap(([id, own]) => Object.entries(own).map(([slug, e]): Runner => [Number(id), slug, e.base[5]]));

/** How much training the others have. */
export const RIVALS = [
  { key: "none", name: "No points", points: 0, fast: false }, { key: "full", name: "32 points", points: MOST, fast: false }, { key: "fastest", name: "Fastest", points: MOST, fast: true },
] as const;
export type RivalKey = (typeof RIVALS)[number]["key"];
export function rivalSpeed(base: number, key: RivalKey): number {
  const { points, fast } = RIVALS.find((r) => r.key === key)!;
  return statOf([0, 0, 0, 0, 0, base], [0, 0, 0, 0, 0, points], fast ? { up: 5, down: 1 } : null, 5);
}
/** What changes Speed in battle. */
export const BOOSTS = [
  { key: "scarf", name: "Choice Scarf", item: "choice-scarf", times: 1.5 }, { key: "tailwind", name: "Tailwind", item: null, times: 2 }, { key: "paralysis", name: "Paralyzed", item: null, times: 0.5 },
] as const;
export type BoostKey = (typeof BOOSTS)[number]["key"];
export const boosted = (speed: number, on: readonly BoostKey[]) => BOOSTS.filter((b) => on.includes(b.key)).reduce((s, b) => Math.floor(s * b.times), speed);
