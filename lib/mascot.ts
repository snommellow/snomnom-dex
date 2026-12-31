// Who minds the shop of a set: the Pokémon its packs are about. That is the one with the most special cards in it, and the one
// whose card goes for the most counts double. Worked out from the cards alone, so a set that comes out tomorrow has one too.
import { tierOf } from "./openPack";
import type { ShownCard } from "./tcgSets";

export interface Mascot { id: number; name: string; /** The number its pictures and its cry go by. */ look: number }
type Card = Pick<ShownCard, "id" | "name" | "price" | "guess" | "rare" | "from">;
/** Without whose it is and what kind of card. */
export const plainName = (name: string) => name.replace(/^.+?['’]s (?=\S)/, "").replace(/^(Dark|Light|Shining|Radiant|Crystal|Detective) (?=\S)/, "").replace(/^M (?=\S)/, "Mega ").replace(/[ -](ex|EX|GX|VMAX|VSTAR|V-UNION|V|BREAK|LEGEND|Prime|LV\.X|☆|★|δ)(?= |$).*$/, "").replace(/ \(.*$/, "").trim();
/** What a card goes for; in the app, how rare it is. The one a pack is named after has the card one can walk into. */
const worth = (c: Card) => (c.guess ? undefined : c.price) ?? (tierOf(c.rare) + (/immersive/i.test(c.rare ?? "") ? .5 : 0)) / 100;

/** `pack` is which of the app's packs it is, and `forms` the numbers of those that look different: Mega Greninja is not Greninja. */
export const mascotOf = (cards: Card[], pack: number, forms: Record<string, number>): Mascot | undefined => mascotsOf(cards, pack, forms)[0];
/** All that could, the one it is about first: they take turns. Only those with a special card, or in old sets the dearest. */
export function mascotsOf(cards: Card[], pack: number, forms: Record<string, number>, most = 7): Mascot[] {
  const own = cards.filter((c) => c.id && c.from?.includes(pack) && c.from.length === 1), all = own.length ? own : cards.filter((c) => c.id);
  if (!all.length) return [];
  const by = new Map<string, Card[]>();
  for (const c of all) by.set(plainName(c.name), [...(by.get(plainName(c.name)) ?? []), c]);
  const dearest = (them: Card[]) => them.reduce((a, b) => (worth(b) > worth(a) ? b : a)), top = plainName(dearest(all).name);
  const score = ([name, them]: [string, Card[]]) => them.filter((c) => tierOf(c.rare) > 0).length + (name === top ? 2 : 0);
  const list = [...by].sort((a, b) => score(b) - score(a) || worth(dearest(b[1])) - worth(dearest(a[1]))), good = list.filter(([, them]) => them.some((c) => tierOf(c.rare) > 0));
  return [list[0], ...(good.length > 2 ? good : list)].map(([name, them]) => ({ id: them[0].id!, name, look: forms[name] ?? them[0].id! })).filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i).slice(0, most);
}
