// The Pokédollar game: what is in the wallet, the cards that were paid for with it, and the market they are sold on. It stays in this browser.
// It is only for Adventure (lib/playMode.ts): the free cards of Creative are in a save of their own.

import { bandOf, BOTH, FULL, floorOf, kindStep, MIX, rested, sameStep } from "./sellBack";

/** By the card's key. */
type Counts = Record<string, number>;
/** What a card, or all as hard to pull in a set, brings since it was sold: which part of its price, on which day, and which of those groups it is in. */
type Sold = [rate: number, day: number, group: string];
export interface Wallet {
  money: number;
  /** The last day a gift was opened, and which of the two were (lib/gift.ts). */
  gifts: [day: string, picked: boolean, surprise: boolean];
  /** What can be sold. */
  stock: Counts;
  /** So many more, or fewer, than were ever pulled: those bought, and those sold. */
  extra: Counts;
  /** Those of them that were bought one by one, and what was paid for all of these together. */
  held: Record<string, [many: number, paid: number]>;
  /** Those that bring less for now, because they were sold. */
  market: Record<string, Sold>;
  earned: number; spent: number;
}
export const START = 30_000;
export const NEW_WALLET: Wallet = { money: START, gifts: ["", false, false], stock: {}, extra: {}, held: {}, market: {}, earned: 0, spent: 0 };

/** What is to be sold: what it costs to buy, and how many packs it takes to pull one. */
export interface Ware { key: string; set: string; price: number; odds: number }

const groupOf = (w: Ware) => `${w.set}|${bandOf(w.odds)}`;
const rateNow = (w: Wallet, name: string, day: number) => { const it = w.market[name]; return it ? rested(it[0], day - it[1]) : FULL; };
/** The part of its price it brings on that day (lib/market.ts): that of the card or of its group, whichever is less. */
export const rateFor = (w: Wallet, ware: Ware, day: number) => Math.min(rateNow(w, ware.key, day), rateNow(w, groupOf(ware), day));
/** What the next one brings. */
export const offerFor = (w: Wallet, ware: Ware, day: number) => Math.max(1, Math.floor(ware.price * rateFor(w, ware, day)));
/** One sold: it and its like bring less from now on, and all that is of another set or another rarity gets a little better. */
function after(w: Wallet, ware: Ware, day: number): Wallet["market"] {
  const own = groupOf(ware), [set, band] = own.split("|"), least = floorOf(ware.odds), next: Wallet["market"] = {};
  for (const [name, [, on, group]] of Object.entries(w.market)) {
    if (group === own) { next[name] = w.market[name]; continue; }
    const [otherSet, otherBand] = group.split("|"), was = rateNow(w, name, day), rate = was + (FULL - was) * (otherSet !== set && otherBand !== band ? BOTH : MIX);
    // As good as all of it.
    if (rate < FULL - .004) next[name] = [rate, Math.max(on, day), group];
  }
  for (const [name, step] of [[ware.key, sameStep(ware.odds)], [own, kindStep(ware.odds)]] as const) { const was = rateNow(w, name, day); next[name] = [was - (was - least) * step, Math.max(w.market[name]?.[1] ?? 0, day), own]; }
  return next;
}

const plus = (all: Counts, key: string, n: number): Counts => { const next = { ...all, [key]: (all[key] ?? 0) + n }; if (!next[key]) delete next[key]; return next; };
/** How many there are of each card, pulled, bought and not sold. */
export function copiesOf(seen: Counts, w: Wallet): Counts {
  const keys = new Set([...Object.keys(w.extra), ...Object.keys(w.stock)]);
  if (!keys.size) return seen;
  const all = { ...seen };
  // Who starts one's pulls over still has what was paid for.
  for (const k of keys) { all[k] = Math.max(w.stock[k] ?? 0, (seen[k] ?? 0) + (w.extra[k] ?? 0)); if (!all[k]) delete all[k]; }
  return all;
}
/** With these in it, out of a pack or bought one by one. */
export function withStock(w: Wallet, keys: string[], bought: boolean): Wallet {
  const stock = { ...w.stock }, extra = { ...w.extra };
  for (const k of keys) { stock[k] = (stock[k] ?? 0) + 1; if (bought) { extra[k] = (extra[k] ?? 0) + 1; if (!extra[k]) delete extra[k]; } }
  return { ...w, stock, extra };
}
/** With one of these bought for that much. The same wallet when there isn't enough. */
export function bought(w: Wallet, key: string, price: number): Wallet {
  const out = paid(w, price), [many, sum] = w.held[key] ?? [0, 0];
  return out ? { ...withStock(out, [key], true), held: { ...w.held, [key]: [many + 1, sum + price] } } : w;
}
/** Undefined when there isn't enough. */
export const paid = (w: Wallet, cost: number): Wallet | undefined => (cost <= w.money ? { ...w, money: w.money - cost, spent: w.spent + cost } : undefined);
export const earned = (w: Wallet, much: number): Wallet => ({ ...w, money: w.money + much, earned: w.earned + much });
/** Without one of these, and with what it brought. The same wallet when there is none to sell. */
export function sold(w: Wallet, ware: Ware, day: number): Wallet {
  if (!w.stock[ware.key]) return w;
  const { [ware.key]: had, ...others } = w.held, held = !had ? w.held : had[0] > 1 ? { ...others, [ware.key]: [had[0] - 1, Math.round(had[1] * (1 - 1 / had[0]))] as [number, number] } : others;
  return { ...earned(w, offerFor(w, ware, day)), stock: plus(w.stock, ware.key, -1), extra: plus(w.extra, ware.key, -1), held, market: after(w, ware, day) };
}
/** So many of each of these sold, one after the other, the dearest first. */
export function soldAll(w: Wallet, pile: { it: Ware; many: number }[], day: number): { wallet: Wallet; many: number; sum: number } {
  let wallet = w, many = 0;
  for (const { it, many: n } of pile.toSorted((a, b) => b.it.price - a.it.price)) for (let i = Math.min(n, w.stock[it.key] ?? 0); i > 0; i--) { wallet = sold(wallet, it, day); many++; }
  return { wallet, many, sum: wallet.money - w.money };
}
/** How many there are of each beyond the first. Those that were bought stay: somebody wanted them. */
export const doublesOf = (w: Wallet, copies: Counts): Counts => Object.fromEntries(Object.entries(w.stock).flatMap(([key, n]) => { const over = w.held[key] ? 0 : Math.min(n, (copies[key] ?? n) - 1); return over > 0 ? [[key, over]] : []; }));

const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x);
const count = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const counts = (x: unknown, least: number): Counts => Object.fromEntries(Object.entries(x && typeof x === "object" ? x : {}).filter(([k, n]) => k.length < 200 && Number.isInteger(n) && n && n >= least)) as Counts;
/** What was saved, without anything that doesn't belong there. A part of the price below the lowest floor is from when shops gave half at most: that one starts afresh. */
export function readWallet(saved: string | null): Wallet {
  try {
    const w = JSON.parse(saved ?? "null") as Partial<Wallet> | null;
    if (!w || typeof w.money !== "number" || !Number.isFinite(w.money)) return NEW_WALLET;
    const market = Object.fromEntries(Object.entries(w.market ?? {}).filter(([, m]) => Array.isArray(m) && count(m[0]) >= floorOf(1) && count(m[0]) < FULL && Number.isInteger(m[1]) && typeof m[2] === "string"));
    const stock = counts(w.stock, 1), held = Object.fromEntries(Object.entries(w.held ?? {}).filter(([k, h]) => Array.isArray(h) && Number.isInteger(h[0]) && h[0] > 0 && h[0] <= (stock[k] ?? 0) && count(h[1]) >= 0));
    return { money: Math.max(0, Math.round(w.money)), gifts: Array.isArray(w.gifts) && isDay(w.gifts[0]) ? [w.gifts[0], w.gifts[1] === true, w.gifts[2] === true] : NEW_WALLET.gifts, stock, extra: counts(w.extra, -Infinity), held, market, earned: Math.max(0, count(w.earned)), spent: Math.max(0, count(w.spent)) };
  } catch { return NEW_WALLET; }
}

const KEY = "snomnom-wallet";
let now: Wallet | undefined;
const listeners = new Set<() => void>();
export const wallet = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Wallet {
    if (!now) try { now = readWallet(localStorage.getItem(KEY)); } catch { now = NEW_WALLET; }
    return now;
  },
  none: () => NEW_WALLET,
  set(next: Wallet) {
    now = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
  },
};
