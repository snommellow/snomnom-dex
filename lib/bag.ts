// Two lists of packs and boxes, by set and which of its packs (a box goes by its number in the shop, and those are far above that): those one means to buy, and those that are paid for and nobody opened yet.
import { saved } from "./account";

export type Bag = Readonly<Record<string, number>>;
/** So many of one set are torn at once, as in its shop. */
export const AT_ONCE = 99;
const MOST = 9999, keyOf = (set: string, pack: number) => `${set}|${pack}`;

export function readBag(text: string | null): Bag {
  try {
    const all = JSON.parse(text ?? "null") as unknown;
    return Object.fromEntries(Object.entries(all && typeof all === "object" && !Array.isArray(all) ? all : {}).filter(([k, n]) => /^[^|]{1,60}\|\d{1,7}$/.test(k) && Number.isInteger(n) && (n as number) > 0 && (n as number) <= MOST)) as Bag;
  } catch { return {}; }
}
/** Not one of the packs, but a box with several in it. */
export const isBox = (pack: number) => pack > 999;
export const putIn = (bag: Bag, set: string, pack: number, n = 1): Bag => ({ ...bag, [keyOf(set, pack)]: Math.min(MOST, (bag[keyOf(set, pack)] ?? 0) + n) });
/** Without these; one that isn't in there takes nothing else along. */
export function takeOut(bag: Bag, set: string, packs: number[]): Bag {
  const left: Record<string, number> = { ...bag };
  for (const p of packs) { const k = keyOf(set, p), n = (left[k] ?? 0) - 1; if (n > 0) left[k] = n; else delete left[k]; }
  return left;
}
export const inBag = (bag: Bag) => Object.values(bag).reduce((n, x) => n + x, 0);
/** "3 packs and 1 box" */
export function inWords(bag: Bag, /** Kits are boxes too. */ kit: (set: string) => boolean = () => false): string {
  let packs = 0, boxes = 0;
  for (const [k, n] of Object.entries(bag)) { const at = k.lastIndexOf("|"); if (isBox(Number(k.slice(at + 1))) || kit(k.slice(0, at))) boxes += n; else packs += n; }
  const say = (n: number, one: string, more: string) => (n ? [`${n.toLocaleString("en-US")} ${n === 1 ? one : more}`] : []);
  return [...say(packs, "pack", "packs"), ...say(boxes, "box", "boxes")].join(" and ") || "0 packs";
}
/** What there is of each set, pack by pack, those bought last at the end. */
export function bySet(bag: Bag): { set: string; packs: number[] }[] {
  const sets = new Map<string, number[]>();
  for (const [k, n] of Object.entries(bag)) { const at = k.lastIndexOf("|"), set = k.slice(0, at), pack = Number(k.slice(at + 1)); sets.set(set, [...(sets.get(set) ?? []), ...Array<number>(n).fill(pack)]); }
  return [...sets].map(([set, packs]) => ({ set, packs }));
}

/** All of `more` on top of what is there. */
export const together = (bag: Bag, more: Bag): Bag => Object.entries(more).reduce<Bag>((all, [k, n]) => ({ ...all, [k]: Math.min(MOST, (all[k] ?? 0) + n) }), bag);

const kept = saved<Bag>("snomnom-bag", readBag, {});
export const bag = { ...kept, set: (next: Bag) => kept.put(next) };
const wanted = saved<Bag>("snomnom-cart", readBag, {});
/** Not paid for yet. */
export const cart = { ...wanted, set: (next: Bag) => wanted.put(next) };
