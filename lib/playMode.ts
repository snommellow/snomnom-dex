// How one plays: in Adventure everything is paid for with Pokédollars, Creative is for looking at the cards. Prices follow from it (lib/priceMode.ts).
import { priceMode } from "./priceMode";

export type Play = "adventure" | "creative";
export const PLAYS: Record<Play, { name: string; line: string; host: number; land: string; color: string }> = {
  // Meowth, that finds coins wherever it goes, and Smeargle, that makes what it likes.
  adventure: { name: "Adventure", line: "Earn Pokédollars, spend them on packs and cards, and sell what you don’t need.", host: 52, land: "Kanto", color: "#d8482f" },
  creative: { name: "Creative", line: "Just look through every card, like a Pokédex. No money and no game.", host: 235, land: "Alola", color: "#2b7fc9" },
};
/** How the sets of cards stand there as one comes to that way of playing: packs to buy, or books to look through. */
export const OPENS: Record<Play, "shop" | "covers"> = { adventure: "shop", creative: "covers" };
/** That it was ever chosen; which one it is, is in the prices. */
const KEY = "snomnom-mode", listeners = new Set<() => void>(), /** Where how the sets stand is remembered (components/shelfMoves.ts). */ VIEW = "snomnom-tcg-view", follow = new Set<(play: Play) => void>();
/** The way of playing that was chosen, if any was. */
const chosen = () => { try { return (Object.keys(PLAYS) as Play[]).find((p) => p === localStorage.getItem(KEY)); } catch { return undefined; } };
let later = false;
export const playMode = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  chosen,
  /** Hears of another way of playing just as it is changed. */ follow(f: (play: Play) => void) { follow.add(f); },
  /** Nobody asked yet. Before the page is awake that isn't known. */
  open: () => { try { return !later && !localStorage.getItem(KEY); } catch { return false; } },
  unknown: () => false,
  /** Not now: the next visit asks again. */
  skip() { later = true; listeners.forEach((l) => l()); },
  /** False when its prices didn't load. */
  async set(play: Play, change?: (go: () => void) => void): Promise<boolean> {
    const other = chosen() !== play, opens = () => { if (!other) return; try { localStorage.setItem(VIEW, OPENS[play]); } catch { /* just this once */ } follow.forEach((f) => f(play)); };
    if (!await priceMode.set({ ...priceMode.get().mode, coins: play === "adventure" }, (go) => { const both = () => { go(); opens(); }; if (change) change(both); else both(); })) return false;
    try { localStorage.setItem(KEY, play); } catch { later = true; }
    return true;
  },
  done() { listeners.forEach((l) => l()); },
};
