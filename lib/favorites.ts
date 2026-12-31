// The books the reader likes best: a Pokémon by its number, one of its forms by its slug. They stay in this browser.
const KEY = "snomnom-favorites", NONE: ReadonlySet<string> = new Set();

/** What was saved, without anything that doesn't belong there. */
export function readFavorites(saved: string | null): ReadonlySet<string> {
  try {
    const all: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(all) ? new Set(all.filter((k): k is string => typeof k === "string" && /^[a-z0-9-]{1,60}$/.test(k))) : NONE;
  } catch { return NONE; }
}

let now: ReadonlySet<string> | undefined;
const listeners = new Set<() => void>();
export const favorites = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    // Changed in another tab.
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): ReadonlySet<string> {
    if (!now) try { now = readFavorites(localStorage.getItem(KEY)); } catch { now = NONE; }
    return now;
  },
  none: () => NONE,
  /** Puts a book among them, or takes it out again. True when it is one now. */
  toggle(key: string): boolean {
    const next = new Set(favorites.get()), on = !next.delete(key);
    if (on) next.add(key);
    now = next;
    try { localStorage.setItem(KEY, JSON.stringify([...next])); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
    return on;
  },
};
