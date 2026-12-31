import { landOf } from "./lands";
// Pokémon GO's own sums: CP, HP, the appraisal and the best IVs for each league.
export interface GoMove {
  name: string;
  type: string;
  // In raids and gyms: power, energy won (or spent, below zero) and how long it takes.
  raid?: { power: number; energy: number; ms: number };
  // Against other trainers: fast moves also take a number of half-second turns.
  pvp: { power: number; energy: number; turns?: number };
}
export interface GoRank { rank: number; of: number; moves: string[] }
export type League = "great" | "ultra" | "master";
export interface GoEntry {
  atk: number; def: number; hp: number;
  types: string[];
  // In the game's files, but nobody can have one yet.
  unreleased?: true;
  fast: string[]; charged: string[];
  // Only with an Elite TM, or from an old event.
  elite?: string[];
  buddyKm?: number;
  // To teach a second charged move.
  second?: { dust: number; candy: number };
  shadow?: true; shiny?: true;
  megaEnergy?: number;
  // What it takes to evolve, by the number of who it becomes.
  evolves?: { to: number; candy?: number; how?: string }[];
  ranks: Partial<Record<League, GoRank>>;
}
// Everything about one Pokémon: itself under "", its forms under their slugs.
// `ways` is what each evolution of the family takes there, by whoever it becomes: a number, or a form's slug.
export interface GoFile { entries: Record<string, GoEntry>; moves: Record<string, GoMove>; ways?: Record<string, string> }

export function goWays(family: { id: number; altForms: { slug: string }[] }[], entries: Record<string, Record<string, GoEntry>>): Record<string, string> {
  const ways: Record<string, string> = {};
  for (const p of family) for (const [slug, e] of Object.entries(entries[p.id] ?? {})) for (const { to, candy, how } of e.evolves ?? []) {
    const land = landOf(slug), form = land && family.find((q) => q.id === to)?.altForms.find((f) => landOf(f.slug) === land);
    ways[form ? form.slug : to] ??= [candy && `${candy} Candy`, how].filter(Boolean).join(". ");
  }
  return ways;
}

export interface Ivs { atk: number; def: number; hp: number }
export const LEAGUES: Record<League, { name: string; cap: number }> = {
  great: { name: "Great League", cap: 1500 }, ultra: { name: "Ultra League", cap: 2500 }, master: { name: "Master League", cap: Infinity },
};
export const MAX_LEVEL = 50;

// How much of its stats a Pokémon has at level 1, 2, 3…
const WHOLE = [
  0.094, 0.16639787, 0.21573247, 0.25572005, 0.29024988, 0.3210876, 0.34921268, 0.3752356, 0.39956728, 0.4225,
  0.44310755, 0.4627984, 0.48168495, 0.49985844, 0.51739395, 0.5343543, 0.5507927, 0.5667545, 0.5822789, 0.5974,
  0.6121573, 0.6265671, 0.64065295, 0.65443563, 0.667934, 0.6811649, 0.69414365, 0.7068842, 0.7193991, 0.7317,
  0.7377695, 0.74378943, 0.74976104, 0.7556855, 0.76156384, 0.76739717, 0.7731865, 0.77893275, 0.784637, 0.7903,
  0.7953, 0.8003, 0.8053, 0.8103, 0.8153, 0.8203, 0.8253, 0.8303, 0.8353, 0.8403,
];
export function multiplier(level: number): number {
  const low = WHOLE[Math.floor(level) - 1];
  return level % 1 ? Math.sqrt((low ** 2 + WHOLE[Math.floor(level)] ** 2) / 2) : low;
}

type Stats = Pick<GoEntry, "atk" | "def" | "hp">;
export function cp(p: Stats, ivs: Ivs, level: number): number {
  return Math.max(10, Math.floor(((p.atk + ivs.atk) * Math.sqrt(p.def + ivs.def) * Math.sqrt(p.hp + ivs.hp) * multiplier(level) ** 2) / 10));
}
export const hp = (p: Stats, ivs: Ivs, level: number) => Math.max(10, Math.floor((p.hp + ivs.hp) * multiplier(level)));

// The stars on the appraisal: 0 to 3, and 4 for a perfect one.
export function stars(ivs: Ivs): 0 | 1 | 2 | 3 | 4 {
  const total = ivs.atk + ivs.def + ivs.hp;
  return total === 45 ? 4 : total >= 37 ? 3 : total >= 30 ? 2 : total >= 23 ? 1 : 0;
}

export interface Fit { ivs: Ivs; level: number; cp: number; product: number }
// The highest level that still fits the league, or null if even level 1 is too strong.
function fit(p: Stats, ivs: Ivs, cap: number): Fit | null {
  let low = 2, high = MAX_LEVEL * 2;
  if (cp(p, ivs, 1) > cap) return null;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (cp(p, ivs, mid / 2) <= cap) low = mid; else high = mid - 1;
  }
  const level = low / 2, m = multiplier(level);
  return { ivs, level, cp: cp(p, ivs, level), product: (p.atk + ivs.atk) * m * (p.def + ivs.def) * m * hp(p, ivs, level) };
}

// All 4,096 kinds, the strongest all round first.
export function fits(p: Stats, cap: number): Fit[] {
  const all: Fit[] = [];
  for (let atk = 0; atk < 16; atk++) for (let def = 0; def < 16; def++) for (let h = 0; h < 16; h++) {
    const f = fit(p, { atk, def, hp: h }, cap);
    if (f) all.push(f);
  }
  return all.sort((a, b) => b.product - a.product || b.cp - a.cp || b.ivs.hp - a.ivs.hp);
}

// The fast and charged move that do the most damage together in a raid, over a full charge and its attack.
export function raidMoves(p: Pick<GoEntry, "fast" | "charged" | "types">, moves: Record<string, GoMove>): string[] {
  const own = (m: GoMove) => m.raid!.power * (p.types.includes(m.type) ? 1.2 : 1);
  let best: string[] = [], most = 0;
  for (const f of p.fast) for (const c of p.charged) {
    const a = moves[f], b = moves[c];
    if (!a?.raid || !b?.raid || a.raid.energy <= 0 || b.raid.energy >= 0) continue;
    const times = -b.raid.energy / a.raid.energy;
    const perSecond = (times * own(a) + own(b)) / (times * a.raid.ms + b.raid.ms);
    if (perSecond > most) { most = perSecond; best = [f, c]; }
  }
  return best;
}
