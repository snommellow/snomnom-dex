// What a card goes for, and the pack it came in: scripts/generate-tcg-prices.ts matches the shop's lists to our sets by these.
import type { PackDesign } from "./packDesigns";
import type { PackFamily } from "./packFamily";
import type { PackLook } from "./packLook";
import type { TcgSet } from "./tcgSets";

export interface Product { productId: number; name: string; /** 0: it only says "coming soon". */ imageCount?: number; presaleInfo?: { releasedOn?: string | null } | null; extendedData: { name: string; value: string }[] }
export interface Price { productId: number; marketPrice: number | null; /** In the middle of what is asked for it. */ midPrice?: number | null; /** The least one can have it for. */ lowPrice?: number | null; subTypeName: string }
export interface Group { name: string; products: Product[]; prices: Price[] }
export interface SetPrices { /** Of the app: what a pack would go for if it was sold. */ asked?: number; /** Of the small sets of McDonald's: those that only come as a holo. */ foil?: string[]; /** The shop's number of every card with a price. */ ids?: Record<string, number>; /** Of an app's set with several packs: the ones each card can come out of. */ from?: Record<string, number[]>; /** Its booster pack: the number of its picture, and what one goes for. */ pack?: [picture: number, price?: number, /** None was sold lately. */ guess?: 1]; /** The number of the one picture with all its packs. */ family?: number; /** In dollars, by the card's number. */ cards: Record<string, number>; /** What the others would go for (lib/guessPrices.ts). Not in the file. */ guess?: Record<string, number>; /** How rare the ones at the top are, by the card's number. */ rare: Record<string, string>; /** The number of its picture there, for a card that has none anywhere else. */ pictures?: Record<string, number>; /** What its cards come in, where that is no pack: the number of its picture. */ box?: number }
/** Which of a set's packs in the app a card can come out of, by their place in the set's list. Nothing when that isn't known. */
export function packsWith(names: string[], pictures: string[]): number[] {
  const file = (url: string) => plain(decodeURIComponent(url.split("/").pop()!.replace(/\.\w+$/, "")));
  // "Dual Fusion Pikachu" is the pack on "pikachu.png".
  return pictures.flatMap((url, i) => (names.some((n) => ` ${plain(n)}`.endsWith(` ${file(url)}`)) ? [i] : []));
}
export interface TcgPrices { day: string; sets: Record<string, SetPrices>; /** How every pack looks, by its picture. */ looks?: Record<string, PackLook>; /** The packs in every picture that shows all those of a set, by that picture. */ families?: Record<string, PackFamily>; /** The designs of a set's packs that only have a picture of their own elsewhere; `of` tells which pictures were looked at. */ designs?: Record<string, { of: string; more: PackDesign[] }> }

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const bare = (n: string) => (n === "%3F" ? "?" : n).split("/")[0].toUpperCase().replace(/(^|[A-Z])0+(?=\d)/g, "$1").trim();
const what = (p: Product, key: string) => p.extendedData.find((e) => e.name === key)?.value;
const keyOf = (number: string, name: string) => `${bare(number)} ${plain(name).replace(/^basic (?=.* energy)/, "").split(" ")[0]}`;

/** The price of a plain copy: not of a first edition or a reverse one, unless there is nothing else. */
export function plainPrice(prices: Price[]): number | undefined {
  const rank = (t: string) => (/^(normal|holofoil)$/i.test(t) ? 0 : /unlimited/i.test(t) ? 1 : /reverse/i.test(t) ? 3 : 2);
  // One that hardly ever changes hands only has what is asked for it.
  const list = prices.flatMap((p) => (p.marketPrice ? [{ p, sum: p.marketPrice }] : [])), all = list.length ? list : prices.flatMap((p) => (p.midPrice ? [{ p, sum: p.midPrice }] : []));
  return all.sort((a, b) => rank(a.p.subTypeName) - rank(b.p.subTypeName) || a.sum - b.sum)[0]?.sum;
}

const PACK = /booster pack|^pop series \d+ pack$|match & battle pack|trainer kit|training kit/i, NOT_PACK = /code card|bundle|set of|sleeved|box|case|display|energy|\(\d+\)/i;
/** The one that is simply its booster pack. A first edition's costs more and looks the same. */
function packOf({ products, prices }: Group): SetPrices["pack"] {
  const best = products.filter((p) => p.imageCount !== 0 && !what(p, "Number") && PACK.test(p.name) && !NOT_PACK.test(p.name)).sort((a, b) => Number(/1st|promo/i.test(a.name)) - Number(/1st|promo/i.test(b.name)) || a.name.length - b.name.length)[0];
  const price = best && plainPrice(prices.filter((p) => p.productId === best.productId));
  return best && (price ? [best.productId, price] : [best.productId]);
}

/** The photo with every pack of the set in it: "Art Bundle [Set of 4]". */
export const familyIn = (products: Product[]): number | undefined => products.flatMap((p) => { const many = /booster pack art bundle \[set of (\d+)\]/i.exec(p.name)?.[1]; return many && p.imageCount !== 0 ? [{ id: p.productId, many: Number(many) - (/sleeved/i.test(p.name) ? 100 : 0) }] : []; }).sort((a, b) => b.many - a.many)[0]?.id;

/** Which product every card is, by set and number, for a picture. */
export type Shown = Record<string, Record<string, number>>;
/** Everything the lists have on our sets. A list is of the set that most of its cards are in; a set may have several, like one of its Trainer Gallery. */
export function pricesOf(sets: TcgSet[], groups: Group[], shown: Shown = {}): Record<string, SetPrices> {
  const inSets = new Map<string, Set<TcgSet>>();
  for (const s of sets) for (const [number, name] of s.cards) { const k = keyOf(number, name); inSets.set(k, (inSets.get(k) ?? new Set()).add(s)); }
  const lists = new Map<TcgSet, { group: Group; alike: number }[]>();
  for (const group of groups) {
    const cards = group.products.filter((p) => what(p, "Number")), hits = new Map<TcgSet, number>();
    for (const p of cards) for (const s of inSets.get(keyOf(what(p, "Number")!, p.name)) ?? []) hits.set(s, (hits.get(s) ?? 0) + 1);
    const called = plain(group.name.replace(/^[A-Z0-9]+: /, "")), alike = (s: TcgSet) => (called === plain(s.name) ? 2 : ` ${called} `.includes(` ${plain(s.name)} `) ? 1 : 0);
    const best = [...hits].sort((a, b) => b[1] - a[1] || alike(b[0]) - alike(a[0]))[0];
    const own = best && (best[1] >= cards.length * 0.5 || (alike(best[0]) && best[1] >= 5)) ? best[0] : undefined;
    if (own) lists.set(own, [...(lists.get(own) ?? []), { group, alike: alike(own) }]);
  }
  const out = Object.fromEntries([...lists].map(([set, own]) => {
    own.sort((a, b) => b.alike - a.alike || b.group.products.length - a.group.products.length);
    const found: SetPrices = { cards: {}, rare: {} }, numbers = new Map(set.cards.map(([number, name]) => [keyOf(number, name), number]));
    for (const { group } of own) {
      found.pack ??= packOf(group);
      const family = familyIn(group.products);
      if (family) found.family ??= family;
      const prices = Map.groupBy(group.prices, (p) => p.productId);
      // "Pikachu (Poke Ball Pattern)" is another copy of the same card: the plain one is the one with the shortest name.
      for (const p of group.products.toSorted((a, b) => a.name.length - b.name.length)) {
        const number = numbers.get(keyOf(what(p, "Number") ?? "", p.name)), price = plainPrice(prices.get(p.productId) ?? []);
        if (number && p.imageCount) (shown[set.id] ??= {})[number] ??= p.productId;
        if (!number || !price || found.cards[number]) continue;
        found.cards[number] = price;
        if (set.series === "mc" && prices.get(p.productId)?.every((x) => /holo/i.test(x.subTypeName))) (found.foil ??= []).push(number);
        (found.ids ??= {})[number] = p.productId;
        found.rare[number] = what(p, "Rarity") ?? "";
      }
    }
    if (!found.pack) delete found.pack;
    return [set.id, found];
  }));
  const kit = (s: TcgSet) => s.name.match(/^(.+) \(.+\)$/)?.[1];
  // Some are numbered in another way there, or share a list with their other half: then it goes by names that are there only once.
  for (const set of sets.filter((s) => !out[s.id])) {
    const names = set.cards.map((c) => plain(c[1])), once = (all: string[], n: string) => all.filter((x) => x === n).length === 1;
    const match = groups.map((group) => {
      const cards = group.products.filter((p) => what(p, "Number")), called = cards.map((p) => plain(p.name.replace(/ - .*| \(.*/, "")));
      return { group, cards, called, share: names.filter((n) => called.includes(n)).length / names.length };
    }).filter(({ share, cards }) => share >= 0.8 && cards.length <= set.cards.length * 2.6 && set.cards.length >= 9).sort((a, b) => b.share - a.share || a.cards.length - b.cards.length)[0];
    if (!match) continue;
    const pack = packOf(match.group), family = familyIn(match.group.products), found: SetPrices = { ...(pack ? { pack } : {}), ...(family ? { family } : {}), cards: {}, rare: {} };
    set.cards.forEach(([number], i) => {
      const p = once(names, names[i]) && once(match.called, names[i]) ? match.cards[match.called.indexOf(names[i])] : undefined, price = p && plainPrice(match.group.prices.filter((x) => x.productId === p.productId));
      if (p?.imageCount) (shown[set.id] ??= {})[number] = p.productId;
      if (price) { found.cards[number] = price; (found.ids ??= {})[number] = p.productId; found.rare[number] = what(p, "Rarity") ?? ""; }
    });
    out[set.id] = found;
  }
  // Cards without a number on them, as those for a first battle, are only listed by name: then the list has to be called just as the set is.
  for (const set of sets.filter((s) => !out[s.id])) {
    const group = groups.find((g) => plain(g.name.replace(/^[A-Z0-9]+: /, "")) === plain(set.name) && !g.products.some((p) => what(p, "Number")));
    if (!group) continue;
    const simple = (name: string) => plain(name.replace(/ \(.*/, "")).replace(/^basic (?=.* energy)/, ""), pack = packOf(group), found: SetPrices = { ...(pack ? { pack } : {}), cards: {}, rare: {} };
    for (const [number, name] of set.cards) {
      // The plain one has the shortest name: "Bulbasaur (Blue Border)" is another copy.
      const p = group.products.filter((x) => x.imageCount && simple(x.name) === simple(name)).sort((a, b) => a.name.length - b.name.length)[0], price = p && plainPrice(group.prices.filter((x) => x.productId === p.productId));
      if (!p) continue;
      (shown[set.id] ??= {})[number] = p.productId;
      if (price) { found.cards[number] = price; (found.ids ??= {})[number] = p.productId; }
    }
    // All its cards come in the one box that is called like it.
    const box = group.products.find((x) => x.imageCount && !x.extendedData.some((e) => e.name === "Rarity") && plain(x.name.replace(/ [[(].*/, "")) === plain(set.name));
    if (box && !pack) found.box = box.productId;
    if (shown[set.id]) out[set.id] = found;
  }
  // What is still missing may be on the list of a set that came out with it, as the other half of a kit is, or on one of those with all kinds of cards.
  const called = (p: Product) => plain(p.name.replace(/ - .*| \(.*/, "")), mixed = groups.filter((g) => /promos$|miscellaneous|deck exclusives|battle academy/i.test(g.name));
  for (const set of sets) {
    const none = set.cards.filter(([n]) => !out[set.id]?.cards[n]);
    if (!none.length) continue;
    const beside = [...lists].filter(([s]) => s.series === set.series && s.day === set.day).flatMap(([, own]) => own.map((o) => o.group));
    for (const [number, name] of none) {
      const key = keyOf(number, name), letter = /^\d+[a-z]$/.test(number);
      const fits = (p: Product, near: boolean) => { const n = what(p, "Number"); if (!n || keyOf(n, p.name) !== key) return false; const of = Number(n.split("/")[1]); return near ? !of || of <= set.cards.length : letter || (called(p) === plain(name) && (!of || of === set.cards.length)); };
      const half = kit(set)?.toLowerCase() && / \((.+)\)$/.exec(set.name)?.[1];
      const found = ([[beside, true], [mixed, false]] as const).flatMap(([where, near]) => where.flatMap((g) => g.products.filter((p) => fits(p, near)).flatMap((p) => { const price = plainPrice(g.prices.filter((x) => x.productId === p.productId)); return price ? [{ p, price }] : []; }))
        .sort((a, b) => Number(!!half && b.p.name.includes(`(${half})`)) - Number(!!half && a.p.name.includes(`(${half})`)) || a.p.name.length - b.p.name.length).slice(0, 1))[0];
      if (!found) continue;
      const own = (out[set.id] ??= { cards: {}, rare: {} });
      own.cards[number] = found.price; (own.ids ??= {})[number] = found.p.productId; own.rare[number] ??= what(found.p, "Rarity") ?? "";
      if (found.p.imageCount) (shown[set.id] ??= {})[number] ??= found.p.productId;
    }
  }
  // A Trainer Gallery or a Shiny Vault came out of the packs of the set it belongs to, and a kit's two halves were in one box.
  for (const set of sets) {
    if (out[set.id]?.pack) continue;
    const main = sets.find((s) => s !== set && s.series === set.series && s.day === set.day && out[s.id]?.pack && (`${plain(set.name)} `.startsWith(`${plain(s.name)} `) || set.id.startsWith(s.id) || (!!kit(set) && kit(set) === kit(s))));
    if (main) { const own = (out[set.id] ??= { cards: {}, rare: {} }), { pack, family } = out[main.id]; own.pack = [pack![0]]; if (family) own.family = family; }
  }
  return out;
}
/** Bigger for the card held up. */
/** How rare a card is that the shop says nothing about: a gold star, a strong one and those numbered with an H are what they are. Any other is like the two it stands between. */
export function rareOf([number, name]: readonly [string, string, ...unknown[]], before?: string, after?: string): string | undefined {
  if (/[☆★]| Star$/.test(name) || / ex$/.test(name)) return "Ultra Rare";
  if (/^H\d+$/.test(number)) return "Holo Rare";
  return before && before === after && /^(Common|Uncommon|Rare|Holo Rare)$/.test(before) ? before : undefined;
}
export const productPicture = (id: number, big = false) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_${big ? "in_1000x1000" : "400w"}.jpg`;
