// What the market gives for a card. All of it goes by how many packs it takes to pull that very card, never by what its rarity is called, so a rarity nobody has heard of yet needs nothing new.
/** Of what it costs that day, while nothing was sold of late. */
export const FULL = .75;
/** By itself it comes back up to here, half of the way every day, so nobody has to think about it. The rest takes selling something else. */
export const PASSIVE = .69, HALF = .5;
const upTo = (x: number, from: number, to: number) => from + (to - from) * Math.min(1, Math.max(0, x));
/** 0 for one in every pack, 1 from one in forty packs on. */
const hard = (odds: number) => Math.log10(Math.max(1, odds)) / Math.log10(40);
const LEAST: [odds: number, part: number][] = [[1, .6], [3, .62], [40, .65]];
/** However many are sold, it never brings less than this part: 60% for one in every pack, 65% for one in forty packs or more, and in between along those steps. */
export function floorOf(odds: number): number {
  const i = LEAST.findIndex(([x]) => odds <= x);
  if (i <= 0) return i ? LEAST.at(-1)![1] : LEAST[0][1];
  const [a, from] = LEAST[i - 1], [b, to] = LEAST[i];
  return upTo(Math.log(odds / a) / Math.log(b / a), from, to);
}
/** How far towards that each one sold takes the next of the same card, and of the others as hard to pull in its set. */
export const sameStep = (odds: number) => upTo(hard(odds), .06, .15), kindStep = (odds: number) => upTo(hard(odds), .01, .03);
/** Those as hard to pull as each other: one step for every three times as many packs. */
export const bandOf = (odds: number) => Math.round(Math.log(Math.max(1, odds)) / Math.log(3));
/** How much of what is missing comes back by selling a card of another set, one that is easier or harder to pull, or both. */
export const MIX = .15, BOTH = .25;
/** After so many days. */
export const rested = (rate: number, days: number) => (rate >= PASSIVE ? rate : PASSIVE - (PASSIVE - rate) * HALF ** Math.max(0, days));
