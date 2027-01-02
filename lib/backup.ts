// Everything the site keeps in this browser, as one file to put away and to load again, here or on another device. Whatever is
// kept under the site's own names goes along without being told, so what is added later is in it as well.
import { inBag, readBag } from "./bag";
import { readBinder } from "./binder";
import { readBinders } from "./binders";
import { caughtIn, readCaught } from "./caught";
import { readFavorites } from "./favorites";
import { readTrainer, type Trainer } from "./journey";
import { readNicknames } from "./nicknames";
import type { Play } from "./playMode";
import { readPulls } from "./pulls";
import { readWallet } from "./wallet";

type Store = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
export interface Backup { site: "Snomnom Dex"; /** 2 for a part: whoever doesn't know of those must not put it in the place of everything. */ version: 1 | 2; /** Only what belongs to that one. */ only?: Play; /** When it was made. */ saved: string; data: Record<string, string> }

const OWN = /^snomnom-[a-z0-9-]{1,40}$/, SAVED = "snomnom-saved-at";
/** These belong to this browser alone: the number that lets one take a shared name back, and when a file was last made. */
const STAYS = new Set(["snomnom-names-id", SAVED]);
/** Far more than a browser keeps for one site. */
export const MOST = 12_000_000;

const mine = (store: Store) => Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k): k is string => !!k && OWN.test(k) && !STAYS.has(k)).sort();
export const makeBackup = (store: Store, now = new Date()): Backup => ({ site: "Snomnom Dex", version: 1, saved: now.toISOString(), data: Object.fromEntries(mine(store).map((k) => [k, store.getItem(k) ?? ""])) });
/** What Adventure and Creative each have for themselves: everything that goes through `saved` (lib/account.ts), and the wallet. The rest, as the Pokédex and how things look, is of both. */
export const EACH = ["snomnom-arranged", "snomnom-bag", "snomnom-binder", "snomnom-binders", "snomnom-cart", "snomnom-pulls"];
const WALLET = "snomnom-wallet";
const isOf = (play: Play, k: string) => (play === "adventure" ? k === WALLET || EACH.some((e) => k === `${e}-adventure`) : EACH.includes(k));
export const partOf = (data: Record<string, string>, play: Play) => Object.fromEntries(Object.entries(data).filter(([k]) => isOf(play, k)));
export const makePart = (store: Store, play: Play, now = new Date()): Backup => ({ site: "Snomnom Dex", version: 2, only: play, saved: now.toISOString(), data: partOf(makeBackup(store, now).data, play) });
/** That one begins anew, as if it was never played. The other, and all that is of both, stays. */
export const startOver = (store: Store, play: Play) => { for (const k of mine(store)) if (isOf(play, k)) store.removeItem(k); };
/** So many saves of each can be kept here, beside the one that is played. They go along in a file of everything, and stay when one begins anew. */
export const SLOTS = [1, 2, 3] as const;
export type Slot = (typeof SLOTS)[number];
const slotKey = (play: Play, n: Slot) => `snomnom-slot-${play}-${n}`;
/** False when there is no room: then what was in it stays. */
export function saveIn(store: Store, play: Play, n: Slot, now = new Date()): boolean { try { store.setItem(slotKey(play, n), JSON.stringify(makePart(store, play, now))); return true; } catch { return false; } }
export function slotOf(data: Record<string, string>, play: Play, n: Slot): Backup | null { const it = readBackup(data[slotKey(play, n)] ?? ""); return typeof it !== "string" && it.only === play ? it : null; }
const two = (n: number) => String(n).padStart(2, "0");
export const fileName = (now = new Date(), only?: Play) => `snomnom-${only ?? "save"}-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;

/** What is in a file, if it is one of these: only what the site itself keeps, or why it can't be used. */
export function readBackup(text: string): Backup | "other" | "newer" | "empty" {
  try {
    const all = JSON.parse(text) as Partial<Backup> | null;
    if (!all || all.site !== "Snomnom Dex" || typeof all.version !== "number" || !all.data || typeof all.data !== "object") return "other";
    if (all.version > 2) return "newer";
    const only = all.version === 2 ? all.only : undefined;
    if (all.version === 2 && only !== "adventure" && only !== "creative") return "other";
    const data = Object.fromEntries(Object.entries(all.data).filter(([k, v]) => OWN.test(k) && !STAYS.has(k) && typeof v === "string" && (!only || isOf(only, k))));
    if (!Object.keys(data).length) return "empty";
    return { site: "Snomnom Dex", ...(only ? { version: 2, only } : { version: 1 }), saved: typeof all.saved === "string" && !Number.isNaN(Date.parse(all.saved)) ? all.saved : "", data };
  } catch { return "other"; }
}

/** Puts it in the place of everything that is there now, or of what belongs to that one. If it doesn't fit, all is as it was, and it says so. */
export function putBack(store: Store, { data, only }: Pick<Backup, "data" | "only">): boolean {
  const all = makeBackup(store).data, before = only ? partOf(all, only) : all, fill = (all: Record<string, string>) => { for (const k of mine(store)) if (!only || isOf(only, k)) store.removeItem(k); for (const [k, v] of Object.entries(all)) store.setItem(k, v); };
  try { fill(data); return true; } catch { try { fill(before); } catch { /* it did fit a moment ago */ } return false; }
}

/** So many different cards one has there: in Adventure also those nobody put in the binder yet. */
const cardsIn = (data: Record<string, string>, play: Play) => (play === "adventure" ? Math.max(Object.keys(readBinder(data["snomnom-binder-adventure"] ?? null)).length, Object.keys(readWallet(data[WALLET] ?? null).stock).length) : Object.keys(readBinder(data["snomnom-binder"] ?? null)).length);
/** What one would look for in it, to know it again. */
export function insideOf(data: Record<string, string>): { trainer: Trainer; counts: [what: string, many: number][] } {
  const of = (k: string) => data[`snomnom-${k}`] ?? null, trainer = readTrainer(of("journey"));
  // Of Adventure and of Creative together.
  const both = (k: string, many: (text: string | null) => number) => many(of(k)) + many(of(`${k}-adventure`)), wallet = of("wallet");
  return { trainer, counts: [["Pokémon caught", caughtIn(readCaught(of("caught")), "").size], ["Cards", cardsIn(data, "adventure") + cardsIn(data, "creative")], ["Packs opened", both("pulls", (x) => readPulls(x).packs)], ["Pokédollars", wallet ? readWallet(wallet).money : 0], ["Binders", both("binders", (x) => readBinders(x).length)], ["Favorites", readFavorites(of("favorites")).size], ["Nicknames", readNicknames(of("nicknames")).length], ["Journeys", trainer.journeys.length]] };
}

/** And of only one of both. */
export function insidePart(data: Record<string, string>, play: Play): [what: string, many: number][] {
  const of = (k: string) => data[`snomnom-${k}${play === "adventure" ? "-adventure" : ""}`] ?? null;
  return [...(play === "adventure" ? [["Pokédollars", readWallet(data[WALLET] ?? null).money] as [string, number]] : []), ["Cards", cardsIn(data, play)], ["Packs opened", readPulls(of("pulls")).packs], ["Packs in the bag", inBag(readBag(of("bag")))], ["Binders", readBinders(of("binders")).length]];
}

export const lastSaved = { get: (store: Store) => store.getItem(SAVED), set: (store: Store, when: string) => store.setItem(SAVED, when) };
