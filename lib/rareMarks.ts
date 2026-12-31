// The marks that say how rare a card is, as they are printed on it: looked up on the cards themselves, one of each rarity and age.
import { marksOf } from "./tcgSets";

export type Shape = "circle" | "diamond" | "star" | "hollow" | "shiny" | "crown" | "amazing" | "pika" | "rgb";
export type Metal = "ink" | "gold" | "silver" | "pink" | "magenta" | "green" | "purple";
export interface RareMark { shape: Shape; metal: Metal }

const of = (times: number, shape: Shape, metal: Metal): RareMark[] => Array.from({ length: times }, () => ({ shape, metal }));
/** From Scarlet & Violet on every rarity has its own. */
const NOW: Record<string, RareMark[]> = {
  "Double Rare": of(2, "star", "ink"), "Ultra Rare": of(2, "star", "silver"), "Illustration Rare": of(1, "star", "gold"), "Special Illustration Rare": of(2, "star", "gold"), "Hyper Rare": of(3, "star", "gold"),
  "Mega Hyper Rare": of(1, "shiny", "gold"), "Mega Attack Rare": [...of(1, "star", "pink"), ...of(1, "star", "green")], "ACE SPEC Rare": of(1, "star", "magenta"), "Shiny Rare": of(1, "hollow", "gold"), "Shiny Ultra Rare": of(2, "hollow", "gold"),
  "Black White Rare": [...of(1, "star", "silver"), ...of(1, "star", "ink")], "Futuristic Rare": of(1, "star", "purple"), "Pikachu Rare": of(1, "pika", "gold"), "RGB Rare": of(1, "rgb", "silver"),
};
const KNOWN = new Map(Object.entries(NOW).map(([name, marks]) => [name.toLowerCase(), marks]));
const INK = /^(Rare|Holo Rare|Rare Holo|Pikachu Rare|Promo|Prism Rare|Rare BREAK|Classic Collection)$/i;

/** Those of one card. A rarity nobody knows yet gets a star, silver when it is something special. */
export function rareMarks({ rare, set }: { rare?: string; set: { id?: string; series: string } }): RareMark[] {
  if (!rare) return [];
  if (set.series === "tcgp") { const m = marksOf(rare); return m ? of(m.times, m.mark, m.mark === "diamond" ? "silver" : m.mark === "shiny" ? "pink" : "gold") : []; }
  if (/\buncommon$/i.test(rare)) return of(1, "diamond", "ink");
  if (/\bcommon$/i.test(rare)) return of(1, "circle", "ink");
  const now = /^(sv|me)$/.test(set.series) && KNOWN.get(rare.toLowerCase());
  if (now) return now;
  if (rare === "Amazing Rare") return of(1, "amazing", "gold");
  // The shining ones of Neo Destiny have three small ones.
  if (rare === "Secret Rare" && set.id === "neo4") return of(3, "star", "ink");
  return of(1, "star", INK.test(rare) ? "ink" : "silver");
}
/** When only its name was kept: those of the app have names of their own. */
export const marksNamed = (rare?: string) => rareMarks({ rare, set: { series: rare && marksOf(rare) ? "tcgp" : "sv" } });
