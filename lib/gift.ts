// The gifts of the day in Adventure: a pack one picks, and one that comes as it likes.
import { luck } from "./market";
import type { Wallet } from "./wallet";

export type Gift = "pick" | "surprise";
/** Whether it is still there today. A clock that was set back brings none. */
export const giftLeft = (w: Wallet, today: string, which: Gift) => w.gifts[0] < today || (w.gifts[0] === today && !w.gifts[which === "pick" ? 1 : 2]);
export function giftTaken(w: Wallet, today: string, which: Gift): Wallet {
  if (!giftLeft(w, today, which)) return w;
  const [, picked, surprise] = w.gifts[0] === today ? w.gifts : [today, false, false];
  return { ...w, gifts: [today, picked || which === "pick", surprise || which === "surprise"] };
}

export interface GiftPack { id: string; /** What it costs here. */ coins: number; /** What one really goes for, in dollars. */ real?: number }
/** How likely a pack is next to the others: the dearer it is in the real world, and the more its set is wanted here, the less. */
const EASY = 4, /** Dearer than that makes no difference: a pack of long ago is a rare day, but one that can come. */ DEAR = 50;
export const weightOf = ({ coins, real }: GiftPack) => (EASY / Math.min(DEAR, Math.max(EASY, real ?? EASY))) ** 1.5 * (2000 / Math.max(2000, coins)) ** 2;
/** The surprise of that day, the same however often one looks, and one day in how many it is that one. */
export function surpriseOf<T extends GiftPack>(packs: T[], day: number): { pack: T; oneIn: number } | undefined {
  const all = packs.reduce((n, p) => n + weightOf(p), 0);
  let left = luck(`gift ${day}`) * all;
  const pack = packs.find((p) => (left -= weightOf(p)) < 0) ?? packs.at(-1);
  return pack && { pack, oneIn: Math.round(all / weightOf(pack)) };
}
