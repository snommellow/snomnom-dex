// The sections of the site: each an app on the phone, with a Pokémon that goes with it.
export interface App { label: string; href: string; host: number; color: string; ready?: true; /** Twice as wide as the others. */ wide?: true }

export const APPS: App[] = [
  { label: "Pokédex", href: "/pokedex", host: 25, color: "#ffcf2e", ready: true, wide: true },
  { label: "Trainers", href: "/trainers", host: 448, color: "#7fb2f5", ready: true },
  // You ride it all the way across Paldea.
  { label: "My Journey", href: "/journey", host: 1007, color: "#ff9c7a", ready: true },
  // The card everybody wants.
  { label: "TCG Dex", href: "/tcg", host: 6, color: "#ff8f6b", ready: true },
  // It collects everything that shines.
  { label: "Binder", href: "/binder", host: 52, color: "#f2c15e", ready: true },
  // It lives in the PC.
  { label: "My Pokémon", href: "/my-pokemon", host: 137, color: "#8fc4f7", ready: true },
  // It shares its egg with whoever is kind to it.
  { label: "Day Care", href: "/day-care", host: 113, color: "#f59ab5", ready: true },
  { label: "Who's That?", href: "/who-is-that", host: 132, color: "#c79bf2", ready: true },
  // Never still for a moment.
  { label: "Simulation", href: "/simulation", host: 417, color: "#86d7c5", ready: true },
  // Everybody who hears it sing falls asleep.
  { label: "Jukebox", href: "/jukebox", host: 39, color: "#ffa9cd", ready: true },
  // The painter.
  { label: "Themes", href: "/themes", host: 235, color: "#8fdc8a", ready: true },
  { label: "Moves", href: "/moves", host: 106, color: "#e8b98a" },
  { label: "Locations", href: "/locations", host: 131, color: "#8fd0ee" },
  // Its ability changes how it looks.
  { label: "Abilities", href: "/abilities", host: 351, color: "#d5d9e4" },
  { label: "Bag", href: "/bag", host: 820, color: "#dcae7c" },
  // It can become eight of them.
  { label: "Types", href: "/types", host: 133, color: "#f0c987" },
  // Its nature decides which one it becomes.
  { label: "Natures", href: "/natures", host: 848, color: "#c9a4ec" },
  { label: "Settings", href: "/settings", host: 599, color: "#b9c6cc", ready: true },
];

/** One Pokémon a day, the same for everybody, and nobody twice before all have had theirs. */
export function pokemonOfTheDay(day: number, count: number): number {
  // A step that shares no factor with the count goes round everyone.
  let step = Math.floor(count * 0.618);
  const shares = (a: number, b: number): number => (b ? shares(b, a % b) : a);
  while (shares(step, count) !== 1) step++;
  return ((day * step) % count) + 1;
}
/** Days since 1970 on the reader's own calendar. */
export const dayOf = (date: Date) => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
