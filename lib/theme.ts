// The look of the menu and of the bars on every page, remembered for the next visit.
export type Theme = "default" | "snom" | "rotom";
export const THEMES: { key: Theme; name: string; says: string }[] = [
  { key: "default", name: "Pokédex", says: "The classic red one" },
  { key: "snom", name: "Snom Phone", says: "Ice shell, soft inside" },
  { key: "rotom", name: "Rotom Phone", says: "It floats by itself" },
];
const KEY = "snomnom-theme";
const known = (theme: unknown): Theme => (THEMES.some((t) => t.key === theme) ? (theme as Theme) : "default");

/** Runs before anything is drawn, so the page never shows in the wrong colours first. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(${JSON.stringify(THEMES.slice(1).map((t) => t.key))}.includes(t))document.documentElement.dataset.theme=t}catch(e){}`;

let now: Theme | undefined;
const listeners = new Set<() => void>();
function show(theme: Theme) {
  now = theme;
  if (theme === "default") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  listeners.forEach((l) => l());
}
export const themeChoice = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    // Changed in another tab.
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) show(known(e.newValue)); };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Theme {
    if (!now) try { now = known(localStorage.getItem(KEY)); } catch { now = "default"; }
    return now;
  },
  first: (): Theme => "default",
  set(theme: Theme) {
    try { localStorage.setItem(KEY, theme); } catch { /* private browsing: just this once */ }
    show(theme);
  },
};
