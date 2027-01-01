// A kit is one box with two decks in it, and each deck is a set of its own in the lists: "XY trainer Kit (Latias)" and "XY trainer Kit (Latios)".
import type { SetFace, SetRow } from "./tcgSets";

export interface Kit { name: string; decks: { set: SetFace; /** Who it is about. */ name: string; /** Its card, if there is a picture of it. */ star?: SetRow }[]; price?: { price: number; guess?: 1 } }
const PARTS = /^(.+?) \(([^)]+)\)$/;

/** The two halves of a box together, the newest first. Any other set is a box by itself, with its best two cards. */
export function kitsOf(sets: SetFace[]): Kit[] {
  const kits = Map.groupBy(sets, (s) => { const it = PARTS.exec(s.name); return it ? `${it[1]} ${s.packs[0] ?? s.day}` : s.id; });
  return [...kits.values()].sort((a, b) => b[0].day.localeCompare(a[0].day)).map((halves) => {
    const it = PARTS.exec(halves[0].name), priced = halves.find((s) => s.price);
    return {
      name: it ? it[1].replace(/\btrainer kit\b/i, "Trainer Kit") : halves[0].name,
      decks: it ? halves.map((set) => ({ set, name: PARTS.exec(set.name)![2], ...(set.star ? { star: set.star } : {}) })) : [{ set: halves[0], name: halves[0].name, star: halves[0].best[0] }, ...(halves[0].best[1] ? [{ set: halves[0], name: halves[0].name, star: halves[0].best[1] }] : [])],
      ...(priced ? { price: { price: priced.price!, ...(priced.guess ? { guess: 1 as const } : {}) } } : {}),
    };
  });
}
