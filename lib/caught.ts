// Who the reader has caught, in every Pokédex apart, as in the games. It stays in this browser.
import { GAME_DEXES } from "./gameDexes";

/** By the code of the Pokédex; "" is the National Dex. All forms of a Pokémon share one mark. */
export type Caught = Record<string, number[]>;

const NONE: Caught = {};
const CODES = new Set(["", ...GAME_DEXES.map((d) => d.code)]);

/** What was saved, without anything that doesn't belong there. */
export function readCaught(saved: string | null): Caught {
  try {
    const all: unknown = JSON.parse(saved ?? "{}");
    if (!all || typeof all !== "object" || Array.isArray(all)) return NONE;
    return Object.fromEntries(Object.entries(all).flatMap(([code, ids]) => {
      const good = CODES.has(code) && Array.isArray(ids) ? [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))] : [];
      return good.length ? [[code, good]] : [];
    }));
  } catch { return NONE; }
}

/** Those caught in one Pokédex. The National Dex has everyone caught in any of them. */
export const caughtIn = (all: Caught, code: string): ReadonlySet<number> => new Set(code ? all[code] : Object.values(all).flat());

/** The games one was caught in, in the order they came out. */
export const gamesCaught = (all: Caught, id: number) => GAME_DEXES.filter((d) => all[d.code]?.includes(id));

/** Marks them as caught in that Pokédex. In the National Dex, only who isn't caught anywhere yet. */
export function catchThem(all: Caught, code: string, ids: number[]): Caught {
  const have = caughtIn(all, code), more = ids.filter((id) => !have.has(id));
  return more.length ? { ...all, [code]: [...(all[code] ?? []), ...more] } : all;
}

/** Takes the mark off again: in that Pokédex, or everywhere from the National Dex. */
export function releaseThem(all: Caught, code: string, ids: number[]): Caught {
  const gone = new Set(ids);
  return Object.fromEntries(Object.entries(all).flatMap(([c, list]) => {
    const left = !code || c === code ? list.filter((id) => !gone.has(id)) : list;
    return left.length ? [[c, left]] : [];
  }));
}

const KEY = "snomnom-caught";
let now: Caught | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
export const caughtList = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    // Marked in another tab.
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Caught {
    if (!now) try { now = readCaught(localStorage.getItem(KEY)); } catch { now = NONE; }
    return now;
  },
  none: () => NONE,
  set(next: Caught) {
    now = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private browsing: just this once */ }
    tell();
  },
};

// Where someone was caught when the National Dex let them go, for a change of mind.
const released = new Map<number, Caught>();
/** Turns one mark on or off. Off and on again in the National Dex puts back the games it was caught in. */
export function toggleCaught(code: string, id: number): boolean {
  const all = caughtList.get(), on = !caughtIn(all, code).has(id);
  if (on) {
    const before = code ? undefined : released.get(id);
    caughtList.set(before ? Object.keys(before).reduce((sum, c) => ({ ...sum, [c]: [...new Set([...(sum[c] ?? []), id])] }), all) : catchThem(all, code, [id]));
  } else {
    if (!code) released.set(id, Object.fromEntries(Object.entries(all).filter(([, ids]) => ids.includes(id))));
    caughtList.set(releaseThem(all, code, [id]));
  }
  return on;
}
