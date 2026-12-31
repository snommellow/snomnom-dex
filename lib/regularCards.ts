// Every printed card that isn't full art, for the end of the Cards page.
// TCGdex has them; `npm run generate:regular-cards` keeps lib/regular-cards.json up to date.
import { cardKey, formsOnCard, looksOf, sortCards, type FullArtCard } from "./fullArtCards";
import type { PokemonSummary } from "./pokeapi";
import { cardName } from "./plainCards";
import { toDisplayName } from "./tcgapi";

type Prices = Record<string, { marketPrice?: number | null; midPrice?: number | null } | string | null>;
export interface TcgdexPrint {
  id: string; name: string; image?: string; rarity?: string; dexId?: number[]; types?: string[];
  attacks?: { name?: string }[]; abilities?: { name?: string }[];
  set: { id: string; name: string };
  pricing?: { tcgplayer?: Prices | null; cardmarket?: { trend?: number | null; avg?: number | null } | null } | null;
}

/** What the plain print is worth, only to sort by: it is never shown. What it sells for, or else what is asked for it. */
export function worthOf({ pricing }: Pick<TcgdexPrint, "pricing">): number {
  const usd = pricing?.tcgplayer ?? {}, kinds = ["normal", "holofoil", "unlimited", "unlimited-holofoil", "reverse-holofoil", "1st-edition", "1st-edition-holofoil"];
  const prints = [...kinds, ...Object.keys(usd).filter((k) => !kinds.includes(k))].flatMap((k) => { const print = usd[k]; return print && typeof print === "object" ? [print] : []; });
  const sold = prints.find((p) => p.marketPrice)?.marketPrice;
  return sold ?? (pricing?.cardmarket?.trend || pricing?.cardmarket?.avg || prints.find((p) => p.midPrice)?.midPrice || 0);
}

/** As in the full art list, where galleries are sets of their own. */
export function printKey(image: string): string {
  const key = cardKey(`${image}/high.webp`), cut = key.lastIndexOf("-"), number = key.slice(cut + 1);
  const set = key.slice(0, cut), part = number.match(/^(tg|gg|sv)\d/)?.[1];
  return `${set}${part && !set.endsWith(part) && set.startsWith("swsh") ? part : ""}-${number}`;
}
// What only full art cards are, for the few the other list doesn't have.
const FULL = new Set(["Illustration rare", "Special illustration rare", "Hyper rare", "Mega Hyper Rare", "Black White Rare", "Futuristic Rare", "Shiny Ultra Rare", "Mega Attack Rare", "Holo Rare VMAX"]);
const isFull = (c: TcgdexPrint, key: string, full: Set<string>) => full.has(key) || FULL.has(c.rarity ?? "") || /-(tg|gg)\d+$/.test(key) || (c.rarity === "Secret Rare" && !key.startsWith("bw"));

/** Where its picture is, and its name. */
export type Regular = [path: string, name: string];
/** By dex number or form slug, the most sought after first. Under "386?" are the ones of 386 that don't say which form they show. */
export interface RegularCards { sets: Record<string, string>; cards: Record<string, Regular[]>; /** The three best of every set, of any kind: their numbers. */ top: Record<string, string[]> }

export function sortRegular(prints: TcgdexPrint[], pokemon: PokemonSummary[], fullArt: Record<string, FullArtCard[]>, seen: Record<string, Record<string, string[]>>): RegularCards {
  const full = new Set(Object.values(fullArt).flat().map((c) => cardKey(c.url))), byDex = new Map<number, { print: TcgdexPrint; key: string }[]>();
  const names = pokemon.map((p) => [` ${cardName(toDisplayName(p.name))} `, p.id] as const).sort((a, b) => b[0].length - a[0].length);
  for (const print of prints) {
    if (!print.image || print.image.includes("/tcgp/")) continue;
    const key = printKey(print.image);
    if (isFull(print, key, full)) continue;
    // The newest set often comes without the numbers: then its name says who it is.
    const named = ` ${cardName(print.name)} `, ids = print.dexId?.length ? print.dexId : [names.find(([n]) => named.includes(n))?.[1] ?? 0];
    for (const id of new Set(ids)) byDex.set(id, [...(byDex.get(id) ?? []), { print, key }]);
  }
  const out: RegularCards = { sets: {}, cards: {}, top: topOf(prints) }, lists: Record<string, { card: Regular; worth: number }[]> = {};
  for (const p of pokemon) {
    const own = byDex.get(p.id) ?? [];
    const sorted = sortCards(own.map(({ print: c, key }) => ({ name: c.name, key, types: c.types, text: JSON.stringify([c.abilities?.map((a) => a.name), c.attacks?.map((a) => a.name)]) })), p, seen[p.id]);
    const unsure = new Set(sorted.unsure.map((c) => c.key));
    // Heat Rotom says so on its card, so a plain Rotom is a plain one. But where the standard form is written out as well, as on
    // "Deoxys Normal Forme", or another form never is, a card without a word about it could be any of them.
    const named = new Set(own.flatMap(({ print }) => formsOnCard(print, p) ?? []));
    const says = ({ name }: TcgdexPrint) => /\b(formes?|cloak|style)\b/i.test(name);
    const mixed = looksOf(p).length > 0 && (looksOf(p).some((f) => !named.has(f.slug)) || own.some(({ print }) => says(print) && !formsOnCard(print, p)));
    own.forEach(({ print, key }, i) => {
      const path = print.image!.split("/en/")[1];
      for (const who of mixed && unsure.has(key) && !says(print) ? [`${p.id}?`] : sorted.forms[i] ?? [String(p.id)]) (lists[who] ??= []).push({ card: [path, print.name], worth: worthOf(print) });
      out.sets[path.split("/")[1]] = print.set.name;
    });
  }
  for (const [who, list] of Object.entries(lists)) out.cards[who] = list.sort((a, b) => b.worth - a.worth || a.card[0].localeCompare(b.card[0], "en", { numeric: true })).map((c) => c.card);
  return out;
}

/** By set, the three most sought after, each with another name. */
export function topOf(prints: TcgdexPrint[]): Record<string, string[]> {
  const sets = Map.groupBy(prints.filter((c) => c.image), (c) => c.set.id);
  return Object.fromEntries([...sets].map(([id, cards]) => {
    const names = new Set<string>();
    return [id, cards.map((c) => [worthOf(c), c] as const).sort((a, b) => b[0] - a[0]).flatMap(([, c]) => (names.size >= 3 || names.has(c.name) ? [] : (names.add(c.name), [c.image!.split("/").at(-1)!])))];
  }));
}

export const regularCard = ([path, name]: Regular, sets: Record<string, string>): FullArtCard =>
  ({ name, set: sets[path.split("/")[1]] ?? "", thumb: `https://assets.tcgdex.net/en/${path}/low.webp`, url: `https://assets.tcgdex.net/en/${path}/high.webp` });
