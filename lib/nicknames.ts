// Nicknames: the reader's own, which stay in this browser, and those Pokémon already have in the games and stories.
import type { EvolutionStep } from "./pokeapi";
import { gameOf } from "./games";

/** One that already exists (lib/nicknames.json, by family). `id` is who it was when it had this name, `game` where it is traded. */
export interface Famous { id: number; name: string; owner: string; from: "games" | "anime" | "manga"; game?: string }
export type FamousData = Record<string, Famous[]>;

/** One the reader gave: to `id`, and to everyone it evolves into. */
export interface Nickname { key: string; id: number; name: string; game?: string; memory?: string; shared?: boolean }

/** How long a name can be: ten letters until X and Y, twelve since. */
export const longest = (game?: string) => ((gameOf(game)?.gen ?? 9) < 6 ? 10 : 12);
export const MEMORY = 90;

/** Everyone on the same road as this one, oldest first: who it was before, and who it can become. */
export function roadOf(id: number, steps: Pick<EvolutionStep, "id" | "fromId">[]): number[] {
  const before: number[] = [], after = [id];
  for (let at = steps.find((s) => s.id === id)?.fromId; at && !before.includes(at) && at !== id; at = steps.find((s) => s.id === at)?.fromId) before.unshift(at);
  for (const at of after) for (const s of steps) if (s.fromId === at && !after.includes(s.id) && !before.includes(s.id)) after.push(s.id);
  return [...before, ...after];
}

/** The names it carries: its own, and those from before it evolved or from after. */
export const namesOf = (all: Nickname[], road: number[]) => all.filter((n) => road.includes(n.id));

const KEY = "snomnom-nicknames";
const NONE: Nickname[] = [];

/** What was saved, without anything that isn't a nickname. */
export function readNicknames(saved: string | null): Nickname[] {
  try {
    const list: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(list) ? list.filter((n): n is Nickname => !!n && typeof n.key === "string" && Number.isInteger(n.id) && typeof n.name === "string" && !!n.name.trim()) : NONE;
  } catch { return NONE; }
}

let now: Nickname[] | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
export const nicknames = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    // Named in another tab.
    const elsewhere = (e: StorageEvent) => { if (e.key === KEY) { now = undefined; listener(); } };
    addEventListener("storage", elsewhere);
    return () => { listeners.delete(listener); removeEventListener("storage", elsewhere); };
  },
  get(): Nickname[] {
    if (!now) try { now = readNicknames(localStorage.getItem(KEY)); } catch { now = NONE; }
    return now;
  },
  none: () => NONE,
  /** False when the browser wouldn't keep it. */
  set(next: Nickname[]): boolean {
    now = next;
    let kept = true;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { kept = false; }
    tell();
    return kept;
  },
};
