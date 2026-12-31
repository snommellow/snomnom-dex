// Whether the Sprites page shows the 3D model, for whoever has one. Off until somebody turns it on, and remembered for the next book.
const KEY = "snomnom-3d";
let now: boolean | undefined;
const listeners = new Set<() => void>();
export const turnable = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  on: (): boolean => {
    if (now === undefined) try { now = localStorage.getItem(KEY) === "on"; } catch { /* private browsing */ }
    return now ??= false;
  },
  first: () => false,
  set: (on: boolean) => {
    now = on;
    try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private browsing: just this once */ }
    listeners.forEach((l) => l());
  },
};
