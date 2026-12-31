// Which sets stand on the shelves of the TCG Dex.
import type { SeriesShelf, SetBook } from "./setShelf";
import { isAside } from "./tcgSets";

export interface Sieve { /** Only those whose packs can be opened. */ packs: boolean; /** Of whose cards one has some, or none. */ mine: "have" | "none" | null; /** The app's, or those of paper. */ from: "app" | "print" | null; oldest: boolean; /** Only the cards that have a movie, instead of the shelves. */ movies: boolean }
export const EVERYTHING: Sieve = { packs: false, mine: null, from: null, oldest: false, movies: false };
export const sieving = (s: Sieve) => Number(s.packs) + Number(!!s.mine) + Number(!!s.from) + Number(s.oldest) + Number(s.movies);
/** Only the shelves with any left. `has` tells of which sets one has cards. */
export function sifted(shelves: SeriesShelf[], s: Sieve, has: (set: SetBook["set"]) => boolean): SeriesShelf[] {
  if (!sieving(s)) return shelves;
  const left = shelves.map((x) => ({ ...x, own: x.own.filter(({ set }) => (!s.packs || !!set.opens) && (!s.mine || has(set) === (s.mine === "have")) && (!s.from || (set.series === "tcgp") === (s.from === "app"))) })).filter((x) => x.own.length);
  if (!s.oldest) return left;
  const turned = left.map((x) => ({ ...x, own: x.own.toReversed() }));
  return [...turned.filter((x) => !isAside(x.s.id)).reverse(), ...turned.filter((x) => isAside(x.s.id))];
}

/** What was saved, without anything that is no choice any more. */
export function readSieve(saved: string | null): Sieve {
  try {
    const s = JSON.parse(saved ?? "null") as Partial<Sieve> | null;
    const read: Sieve = { packs: s?.packs === true, mine: s?.mine === "have" || s?.mine === "none" ? s.mine : null, from: s?.from === "app" || s?.from === "print" ? s.from : null, oldest: s?.oldest === true, movies: s?.movies === true };
    return sieving(read) ? read : EVERYTHING;
  } catch { return EVERYTHING; }
}
const KEY = "snomnom-sieve", listeners = new Set<() => void>();
let now: Sieve | undefined;
/** The one that was chosen last, also the next time one comes. */
export const lastSieve = {
  subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  get: () => { if (!now) try { now = readSieve(localStorage.getItem(KEY)); } catch { now = EVERYTHING; } return now; },
  first: () => EVERYTHING,
  set: (s: Sieve) => { now = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing: just this once */ } listeners.forEach((l) => l()); },
};
