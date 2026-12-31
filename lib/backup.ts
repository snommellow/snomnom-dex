// Everything the site keeps in this browser, as one file to put away and to load again, here or on another device. Whatever is
// kept under the site's own names goes along without being told, so what is added later is in it as well.
import { readBinder } from "./binder";
import { readBinders } from "./binders";
import { caughtIn, readCaught } from "./caught";
import { readFavorites } from "./favorites";
import { readTrainer, type Trainer } from "./journey";
import { readNicknames } from "./nicknames";
import { readPulls } from "./pulls";
import { readWallet } from "./wallet";

type Store = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
export interface Backup { site: "Snomnom Dex"; version: 1; /** When it was made. */ saved: string; data: Record<string, string> }

const OWN = /^snomnom-[a-z0-9-]{1,40}$/, SAVED = "snomnom-saved-at";
/** These belong to this browser alone: the number that lets one take a shared name back, and when a file was last made. */
const STAYS = new Set(["snomnom-names-id", SAVED]);
/** Far more than a browser keeps for one site. */
export const MOST = 12_000_000;

const mine = (store: Store) => Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string => !!k && OWN.test(k) && !STAYS.has(k)).sort();
export const makeBackup = (store: Store, now = new Date()): Backup => ({ site: "Snomnom Dex", version: 1, saved: now.toISOString(), data: Object.fromEntries(mine(store).map((k) => [k, store.getItem(k) ?? ""])) });
const two = (n: number) => String(n).padStart(2, "0");
export const fileName = (now = new Date()) => `snomnom-save-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;

/** What is in a file, if it is one of these: only what the site itself keeps, or why it can't be used. */
export function readBackup(text: string): Backup | "other" | "newer" | "empty" {
  try {
    const all = JSON.parse(text) as Partial<Backup> | null;
    if (!all || all.site !== "Snomnom Dex" || typeof all.version !== "number" || !all.data || typeof all.data !== "object") return "other";
    if (all.version > 1) return "newer";
    const data = Object.fromEntries(Object.entries(all.data).filter(([k, v]) => OWN.test(k) && !STAYS.has(k) && typeof v === "string"));
    if (!Object.keys(data).length) return "empty";
    return { site: "Snomnom Dex", version: 1, saved: typeof all.saved === "string" && !Number.isNaN(Date.parse(all.saved)) ? all.saved : "", data };
  } catch { return "other"; }
}

/** Puts it in the place of everything that is there now. If it doesn't fit, all is as it was, and it says so. */
export function putBack(store: Store, { data }: Pick<Backup, "data">): boolean {
  const before = makeBackup(store).data, fill = (all: Record<string, string>) => { for (const k of mine(store)) store.removeItem(k); for (const [k, v] of Object.entries(all)) store.setItem(k, v); };
  try { fill(data); return true; } catch { try { fill(before); } catch { /* it did fit a moment ago */ } return false; }
}

/** What one would look for in it, to know it again. */
export function insideOf(data: Record<string, string>): { trainer: Trainer; counts: [what: string, many: number][] } {
  const of = (k: string) => data[`snomnom-${k}`] ?? null, trainer = readTrainer(of("journey"));
  // Of Adventure and of Creative together.
  const both = (k: string, many: (text: string | null) => number) => many(of(k)) + many(of(`${k}-adventure`)), wallet = of("wallet");
  return { trainer, counts: [["Pokémon caught", caughtIn(readCaught(of("caught")), "").size], ["Cards", both("binder", (x) => Object.keys(readBinder(x)).length)], ["Packs opened", both("pulls", (x) => readPulls(x).packs)], ["Pokédollars", wallet ? readWallet(wallet).money : 0], ["Binders", both("binders", (x) => readBinders(x).length)], ["Favorites", readFavorites(of("favorites")).size], ["Nicknames", readNicknames(of("nicknames")).length], ["Journeys", trainer.journeys.length]] };
}

export const lastSaved = { get: (store: Store) => store.getItem(SAVED), set: (store: Store, when: string) => store.setItem(SAVED, when) };
