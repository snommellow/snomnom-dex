// Adventure and Creative each have a save of their own: another binder, other pulls. Creative has the names there always were.
/** Written by lib/priceMode.ts, which is what says which of both it is. */
export const MONEY = "snomnom-money";
let on: boolean | undefined;
const listeners = new Set<() => void>();
export const account = {
  adventure(): boolean {
    if (on === undefined) try { on = localStorage.getItem(MONEY) === "coins"; } catch { on = false; }
    return on;
  },
  set(adventure: boolean) { if (adventure === on) return; on = adventure; listeners.forEach((l) => l()); },
};

/** Something kept in this browser, once for each of both. */
export function saved<T>(name: string, read: (text: string | null) => T, none: T) {
  const mine = new Set<() => void>(), keyOf = () => (account.adventure() ? `${name}-adventure` : name);
  let now: { key: string; it: T } | undefined;
  return {
    subscribe(listener: () => void) {
      mine.add(listener);
      listeners.add(listener);
      const elsewhere = (e: StorageEvent) => { if (e.key === keyOf() || e.key === null) { now = undefined; listener(); } };
      addEventListener("storage", elsewhere);
      return () => { mine.delete(listener); listeners.delete(listener); removeEventListener("storage", elsewhere); };
    },
    get(): T {
      const key = keyOf();
      if (now?.key !== key) { let it = none; try { it = read(localStorage.getItem(key)); } catch { /* private browsing */ } now = { key, it }; }
      return now!.it;
    },
    none: () => none,
    put(next: T, text = JSON.stringify(next)) {
      const key = keyOf();
      now = { key, it: next };
      try { localStorage.setItem(key, text); } catch { /* private browsing: just this once */ }
      mine.forEach((l) => l());
    },
  };
}
