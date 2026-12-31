// What a special card does when it turns up. Real illustrations have a film (lib/film.ts). A show of their own have the shiny ones, by
// how many stars they have, those with a crown, and the secret ones: gold, rainbow, in one colour, or the Pokémon large on a pattern.
// Whatever else is among the five best of its set has a small one.

export type ShowKind = 1 | 2 | 3 | 4 | 5;
export const CROWN = 3, SECRET = 4, SMALL = 5;
/** The printed sets say it their own way: their Shiny Rares are the ones with one star, their Shiny Ultra Rares those with two. */
export const showKind = (rare?: string): ShowKind | undefined => { const r = rare ?? ""; return /crown/i.test(r) ? CROWN : /double shiny|shiny ultra/i.test(r) ? 2 : /shiny/i.test(r) ? 1 : /secret|rainbow|hyper|black white|rgb|futuristic/i.test(r) ? SECRET : undefined; };
/** Which one each card has, and who is on it by the numbers of its book and of its pictures; its rarity where the list of its set doesn't say. */
export type Shows = Record<string, Record<string, { kind: ShowKind; /** Its place among the best five of its set, from 0. */ nth?: number; who?: [id: number, look: number][]; rare?: string }>>;
/** Secret rares are of three sorts: gold, all the colours of the rainbow, or lines in one colour. */
export type Look = "gold" | "rainbow" | "lines";
/** Tells them apart by the dots of the picture. The names of the older ones don't say, except for some. `hues` is how much there is of
 * every 24th of the colour circle, `dark` and `colored` which part of all dots are so. */
export function lookOf(rare: string, { hues, dark, colored }: { hues: number[]; dark: number; colored: number }): Look {
  if (/rainbow/i.test(rare)) return "rainbow";
  if (/hyper/i.test(rare)) return "gold";
  if (/black white|rgb|futuristic/i.test(rare)) return "lines";
  const all = hues.reduce((a, b) => a + b, 0) || 1, gold = (hues[1] + hues[2] + hues[3]) / all;
  if (dark > .3 || colored < .2) return "lines";
  if (gold > .55) return "gold";
  const around = Math.max(...hues.map((_, i) => [0, 1, 2, 3, 4, 5].reduce((n, k) => n + hues[(i + k) % 24], 0))) / all;
  return around < .72 ? "rainbow" : "lines";
}
/** A model in its other colours. */
export const shinyOf = (url: string) => url.replace(/\/([^/]+)$/, "/shiny/$1");


export type Act = "film" | ShowKind | undefined;
export interface CardFacts {
  number: string; name: string; rare: string; day: string;
  /** One of its set's best five. */ best: boolean;
  /** On the Pokédex's list of full art cards. */ full: boolean;
  /** Its set has an earlier card of the same name, or it comes after all the ordinary ones. */ again: boolean;
  /** The card one number earlier, or later, is the same with the same rarity: the later one is the other picture. */ second: boolean; first: boolean;
  /** Only asked for what could stand in. */ spare?: boolean;
}
/** Until then secret rares had a frame like any other card. */
const FRAMED = "2011-04-01";
export function actOf({ number, name, rare, day, best, full, again, second, first, spare }: CardFacts): Act {
  if (rare === "Immersive Rare") return "film";
  const pair = / (GX|V|VMAX|VSTAR)$/.test(name) && /^(Secret|Ultra) Rare$/.test(rare), ultra = rare === "Ultra Rare" && full;
  // Before there was the name of a special illustration, those were the other picture of a card, in a gallery, or tag teams.
  const scene = rare === "Special Illustration Rare" || (pair && second) || (ultra && (/^(TG|GG|RC)/.test(number) || (/ & /.test(name) && !first)));
  if (best && (scene || (ultra && !again && !spare) || (spare && rare === "Special Art Rare"))) return "film";
  if (scene) return best ? SMALL : undefined;
  const kind = showKind(rare);
  if (kind && (kind !== SECRET || day >= FRAMED)) return kind;
  // Umbreon EX once more, large and from edge to edge, on a pattern.
  if (ultra && again) return SECRET;
  return best ? SMALL : undefined;
}
