// How the real market moves the Pokédollar prices from day to day. scripts/generate-tcg-drift.ts writes the last thirty days down as lib/tcg-drift.json.
import type { TcgHistory } from "./tcgHistory";
import type { TcgPrices } from "./tcgPrices";

/** In hundredths of what a card usually costs, for each of the days, the last one today. Those that didn't move are left out. */
export interface Drift { days: string[]; sets: Record<string, Record<string, number[]>> }
/** No card is ever cheaper or dearer than this. A shop gives three quarters at most (lib/sellBack.ts), and that of 114 is still less than 88: what is bought on the best day can never be sold for more on any other. */
export const LOW = 88, HIGH = 114;
/** And from one day to the next it goes no further than this, whatever the feed says. */
export const STEP = .1;
const WAY = .13;
/** `was` is where it stood the day before. Without a price that day it stays there. */
export function follow(was: number, real: number | undefined, usual: number): number {
  if (!real || !usual) return was;
  const to = 100 * Math.exp(WAY * Math.tanh(Math.log(real / usual) / WAY)), near = Math.max(was * (1 - STEP), Math.min(was * (1 + STEP), to));
  return Math.max(LOW, Math.min(HIGH, Math.round(near)));
}
const middle = (all: number[]) => all.toSorted((a, b) => a - b)[all.length >> 1];
/** What a card usually goes for, in cents: the middle of the last six weeks. */
export const usualOf = (line: number[] | undefined): number | undefined => { const all = (line ?? []).slice(-3).filter(Boolean); return all.length ? middle(all) : undefined; };
/** The prices without the ups and downs of these days, for what everything usually costs. */
export const steady = (sets: TcgPrices["sets"], history: TcgHistory): TcgPrices["sets"] => Object.fromEntries(Object.entries(sets).map(([id, p]) => [id, { ...p, cards: Object.fromEntries(Object.entries(p.cards).map(([n, now]) => { const usual = usualOf(history.sets[id]?.[n]); return [n, usual ? usual / 100 : now]; })) }]));
/** The last day alone, for the list everybody loads. */
export const lastOf = (d: Drift): Record<string, Record<string, number>> => Object.fromEntries(Object.entries(d.sets).map(([id, own]) => [id, Object.fromEntries(Object.entries(own).flatMap(([n, l]) => (l.at(-1) !== 100 ? [[n, l.at(-1)!]] : [])))]));
