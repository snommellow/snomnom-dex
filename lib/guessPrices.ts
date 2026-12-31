// What a card would go for that nobody sells: those of the Pocket app, which can't be bought at all, and the few printed ones
// the shop has no price of. It is a printed card's price of the same kind, more for a Pokémon whose cards people pay more for
// than for others of their kind and less for one they don't. Every page marks these with a "*".
import type { SetPrices, TcgPrices } from "./tcgPrices";
import { cents, insideWorth, packPrices, PART } from "./inPrint";
import { ruleOf } from "./openPack";
import { rareName, type TcgSet } from "./tcgSets";

/** Which printed cards those of the app are like, and where among them: .5 is the middle one. */
const LIKE: Record<string, [kind: RegExp, at: number]> = {
  C: [/^Common$/, .5], U: [/^Uncommon$/, .7], R: [/^Holo Rare$/, .6], RR: [/^Double Rare$/, .75], AR: [/^Illustration Rare$/, .5], SR: [/^Ultra Rare$/, .55], S: [/^Shiny Rare$/, .5],
  SSR: [/^Shiny Ultra Rare$/, .75], SAR: [/^Special Illustration Rare$/, .5], IM: [/^Special Illustration Rare$/, .8], UR: [/^Mega Hyper Rare$/, .5],
};
const STAR = /[☆★]|\bStar\b/, ENERGY = /\bEnergy$/;
const at = (list: number[], part: number) => list[Math.min(list.length - 1, Math.floor(list.length * part))];
/** The same card always has the same one, and two of a kind don't have to the cent the same. */
const own = (key: string) => { let n = 7; for (const c of key) n = (n * 31 + c.charCodeAt(0)) % 9973; return .95 + (n / 9973) * .1; };
const round = (n: number) => Math.max(.05, n >= 100 ? Math.round(n) : Math.round(n * 100) / 100);

/** What cards of one kind go for: from the cheapest to the dearest, the middle, and how far they usually are from it. As logarithms, for a price is so many times another. */
interface Kind { all: number[]; mid: number; wide: number }
const kindOf = (prices: number[]): Kind => { const all = prices.map(Math.log).sort((a, b) => a - b), mid = at(all, .5); return { all, mid, wide: at(all.map((x) => Math.abs(x - mid)).sort((a, b) => a - b), .5) * 1.48 || .5 }; };

export function guessPrices(sets: TcgSet[], prices: TcgPrices["sets"], bookOf: (name: string) => number | string | undefined): Record<string, Record<string, number>> {
  const app = (s: TcgSet) => s.series === "tcgp";
  // Only those of the last years, and those since Scarlet & Violet by themselves: what is dear about old ones is their age.
  const sold = sets.filter((s) => !app(s)).flatMap((s) => s.cards.flatMap(([n, name]) => { const price = prices[s.id]?.cards[n], rare = prices[s.id]?.rare[n] ?? ""; return price ? [{ name, price, rare, now: s.day >= "2023", fresh: s.day >= "2016" }] : []; }));
  const of = (list: typeof sold) => (list.length ? kindOf(list.map((c) => c.price)) : undefined), all = of(sold);
  const kinds = new Map([...Map.groupBy(sold.filter((c) => c.fresh), (c) => `${c.rare} ${c.now}`)].map(([k, list]) => [k, of(list)!])), stars = of(sold.filter((c) => STAR.test(c.name))), energies = of(sold.filter((c) => c.fresh && ENERGY.test(c.name) && /^(Common|)$/.test(c.rare)));
  // How much more than others of their kind the cards of each go for, all in all. Few cards say little, and old ones less.
  const loved = new Map<number | string, [sum: number, weight: number]>();
  for (const c of sold) {
    const who = c.fresh && !/^(Common|Uncommon|Rare|Promo|)$/.test(c.rare) ? bookOf(c.name) : undefined, kind = kinds.get(`${c.rare} ${c.now}`);
    if (!who || !kind) continue;
    const [sum, weight] = loved.get(who) ?? [0, 0], w = c.now ? 1 : .3;
    loved.set(who, [sum + ((Math.log(c.price) - kind.mid) / kind.wide) * w, weight + w]);
  }
  const love = (name: string) => { const [sum, weight] = loved.get(bookOf(name) ?? "") ?? [0, 0]; return sum / (weight + 2); };
  // Never less than nearly the cheapest of its kind went for, and never more than nearly the dearest. Tried on printed cards whose
  // price is known (each guessed from the others), half are less than 1.6 times off and two thirds less than twice.
  const from = ({ all, wide }: Kind, part: number, name: string) => Math.exp(Math.max(at(all, .03), Math.min(at(all, .97), at(all, part) + wide * love(name))));
  const like = new Map(Object.entries(LIKE).map(([code, [is, part]]) => [code, [of(sold.filter((c) => c.now && is.test(c.rare))), part] as const]));
  const guess = (s: TcgSet, n: string, name: string): number => {
    const p: SetPrices | undefined = prices[s.id];
    if (app(s)) { const [kind, part] = like.get(p?.rare[n] ?? "") ?? like.get("AR")!; return kind ? from(kind, part, name) : .2; }
    if (STAR.test(name) && s.day < "2010" && stars) return from(stars, .5, name);
    if (ENERGY.test(name) && energies) return Math.exp(energies.mid);
    // Those numbered like it in its set, else all of it.
    const letters = /^[A-Za-z]*/.exec(n)![0], here = s.cards.flatMap(([m]) => (p?.cards[m] ? [[m, p.cards[m]] as const] : [])), near = here.filter(([m]) => /^[A-Za-z]*/.exec(m)![0] === letters), list = (near.length > 2 ? near : here).map((x) => x[1]);
    return list.length ? from(kindOf(list), .5, name) : from(kinds.get("Common true") ?? all ?? kindOf([.2]), .5, name);
  };
  return Object.fromEntries(sets.map((s) => [s.id, Object.fromEntries(s.cards.filter(([n]) => !prices[s.id]?.cards[n]).map(([n, name]) => [n, round(guess(s, n, name) * own(`${s.id} ${n}`))]))]));
}
/** The prices with the guessed ones beside them, and with what packs of the app would go for. Those are always there to buy, so their cards go for less than printed ones of their kind. */
export const withGuesses = (sets: TcgSet[], prices: TcgPrices, bookOf: (name: string) => number | string | undefined): TcgPrices => {
  const guessed = guessPrices(sets, prices.sets, bookOf);
  const packs = sets.filter((s) => s.series === "tcgp").flatMap((s) => {
    const p = prices.sets[s.id], cards = s.cards.map(([number, name, picture]) => ({ number, name, url: picture || "-", rare: rareName(p?.rare[number]), from: p?.from?.[number], price: guessed[s.id][number], set: { id: s.id, series: s.series, day: s.day } })), rule = ruleOf(cards);
    return rule ? [{ id: s.id, cards: rule.sorts[0].slots.length, worth: insideWorth(cards, rule) }] : [];
  }), asks = packPrices(packs), less = new Map(packs.map((s) => [s.id, (asks.get(s.id)! * PART) / s.worth])), usual = [...less.values()].sort((a, b) => a - b)[less.size >> 1] ?? 1;
  for (const s of sets) if (s.series === "tcgp") for (const n in guessed[s.id]) guessed[s.id][n] = cents(guessed[s.id][n] * Math.min(1, less.get(s.id) ?? usual));
  return { ...prices, sets: Object.fromEntries(sets.flatMap((s) => { const p = prices.sets[s.id], guess = guessed[s.id], asked = asks.get(s.id); return p || Object.keys(guess).length ? [[s.id, { ...(p ?? { cards: {}, rare: {} }), guess, ...(asked ? { asked } : {}) }]] : []; })) };
};
