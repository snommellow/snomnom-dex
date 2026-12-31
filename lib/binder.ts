// The cards the reader has in real life. They stay in this browser.
import { saved } from "./account";
import { cardKey } from "./fullArtCards";

/** One card: the Pokémon or trainer it is of is there to find its book again. */
export interface OwnedCard { url: string; name: string; set: string; id?: number; form?: string; who?: string }
/** By the card's key, in the order they were put in. */
export type Binder = Record<string, OwnedCard>;

const NONE: Binder = {};
const text = (x: unknown, most = 200): x is string => typeof x === "string" && x.length <= most;

/** What was saved, without anything that doesn't belong there. */
export function readBinder(saved: string | null): Binder {
  try {
    const all: unknown = JSON.parse(saved ?? "[]");
    if (!Array.isArray(all)) return NONE;
    return Object.fromEntries(all.flatMap((c: Partial<OwnedCard> | null) => {
      if (!c || !text(c.url, 400) || !c.url.startsWith("https://") || !text(c.name) || !text(c.set)) return [];
      const card: OwnedCard = { url: c.url, name: c.name, set: c.set };
      if (Number.isInteger(c.id) && c.id! > 0) { card.id = c.id; if (text(c.form)) card.form = c.form; } else if (text(c.who)) card.who = c.who;
      return [[cardKey(c.url), card]];
    }));
  } catch { return NONE; }
}

export const ORDERS = { dex: "Pokédex order", set: "By set", newest: "Newest first" } as const;
export type Order = keyof typeof ORDERS;
/** The cards as they go into the pockets. Trainers come after the Pokémon. */
export function inOrder(all: Binder, order: Order): OwnedCard[] {
  const cards = Object.values(all), place = new Map(cards.map((c, i) => [c, i]));
  const late = (a: OwnedCard, b: OwnedCard) => place.get(a)! - place.get(b)!;
  if (order === "newest") return cards.reverse();
  if (order === "set") return cards.sort((a, b) => +!a.set - +!b.set || a.set.localeCompare(b.set, "en", { numeric: true }) || cardKey(a.url).localeCompare(cardKey(b.url), "en", { numeric: true }));
  return cards.sort((a, b) => (a.id ?? Infinity) - (b.id ?? Infinity) || (a.id ? late(a, b) : a.name.localeCompare(b.name, "en") || late(a, b)));
}

/** Pages of nine pockets, always an even number of them, so that both sides of the binder have one. */
export const POCKETS = 9;
export function pagesOf(cards: OwnedCard[]): (OwnedCard | null)[][] {
  const count = Math.max(2, Math.ceil(cards.length / POCKETS)), even = count + (count % 2);
  return Array.from({ length: even }, (_, p) => Array.from({ length: POCKETS }, (_, i) => cards[p * POCKETS + i] ?? null));
}

const kept = saved("snomnom-binder", readBinder, NONE);
export const binder = {
  ...kept,
  set: (next: Binder) => kept.put(next, JSON.stringify(Object.values(next))),
  /** Puts it in, or takes it out again. True when it is in now. */
  toggle(card: OwnedCard): boolean {
    const all = this.get(), key = cardKey(card.url);
    if (!all[key]) { this.set({ ...all, [key]: card }); return true; }
    this.set(Object.fromEntries(Object.entries(all).filter(([k]) => k !== key)));
    return false;
  },
};
