// The Pokémon that were looked after: petted, fed and played with, here or in the Simulation and on the shelves. It stays in this browser.

export type Deed = "pet" | "fed" | "played";
export interface Care { pet: number; fed: number; played: number; /** The first day and the last. */ since: string; last: string; /** How many days that was. */ days: number }
/** By its number, or the slug of its form. */
export type Cared = Record<string, Care>;
const NONE: Cared = {};

const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** A berry says more than a pat, and coming back another day the most. */
export const pointsOf = (c: Care) => c.pet + c.played * 2 + c.fed * 3 + (c.days - 1) * 6;
const STEPS = [4, 15, 40, 90, 180];
/** How full its five hearts are. */
export function heartsOf(c: Care | undefined): number {
  if (!c) return 0;
  const points = pointsOf(c), i = STEPS.findIndex((s) => points < s);
  if (i < 0) return 5;
  const from = i ? STEPS[i - 1] : 0;
  return i + (points - from) / (STEPS[i] - from);
}
export const bondOf = (hearts: number) => ["Just met", "Getting used to you", "Likes you", "Trusts you", "Loves you", "Best friends"][Math.floor(hearts)];

export function withDeed(all: Cared, key: string, deed: Deed, day = dayOf()): Cared {
  const was = all[key] ?? { pet: 0, fed: 0, played: 0, since: day, last: "", days: 0 };
  return { ...all, [key]: { ...was, [deed]: was[deed] + 1, last: day, days: was.days + (was.last === day ? 0 : 1) } };
}
export function readCare(saved: string | null): Cared {
  try {
    const all: unknown = JSON.parse(saved ?? "{}");
    if (!all || typeof all !== "object" || Array.isArray(all)) return NONE;
    const n = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 ? (x as number) : 0), day = (x: unknown) => (typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) ? x : "");
    return Object.fromEntries(Object.entries(all as Record<string, Partial<Care> | null>).flatMap(([key, c]) => {
      if (!c || !/^[a-z0-9-]{1,60}$/.test(key) || !day(c.since)) return [];
      return [[key, { pet: n(c.pet), fed: n(c.fed), played: n(c.played), since: day(c.since), last: day(c.last) || day(c.since), days: Math.max(1, n(c.days)) }]];
    }));
  } catch { return NONE; }
}

const KEY = "snomnom-care";
let now: Cared | undefined;
const listeners = new Set<() => void>();
export const cared = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Cared {
    if (!now) try { now = readCare(localStorage.getItem(KEY)); } catch { now = NONE; }
    return now;
  },
  none: () => NONE,
  set(next: Cared) {
    now = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
  },
};
export const careFor = (key: string, deed: Deed) => cared.set(withDeed(cared.get(), key, deed));
