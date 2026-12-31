// What to say when all the packs are open: how good it was, as a ball from a Poké Ball to a Master Ball, a title for what stood out,
// and the few cards worth going over again. Worked out from the cards, so it goes for every set.
import { tierOf } from "./openPack";
import { pickQuote, type Kind } from "./packQuotes";
import { costs, dollars, rarePlace, type ShownCard } from "./tcgSets";

export interface Opened {
  cards: ShownCard[]; packs: number;
  /** What one pack goes for. */ price?: number; /** The prices are what the cards can be sold for. */ sells?: boolean;
  /** Good cards a pack has on average. */ hope: number;
  /** That a pack has this very card. */ chance: (c: ShownCard) => number;
  /** The best card of the set. */ top?: string; name: string;
  /** Whether it never came before. */ fresh: (c: ShownCard) => boolean;
  types: (c: ShownCard) => string[];
  /** What was said the last times. */ lately?: readonly string[]; random?: () => number;
}
export interface Fact { label: string; value: string; note: string }
export interface Moment { card: ShownCard; why: string[] }
export interface Verdict { /** How good it was. */ ball: 0 | 1 | 2 | 3; /** The type most of them were of. */ type: string; /** What there was to say. */ kind: Kind; title: string; line: string; facts: Fact[]; worth: number; moments: Moment[]; star: ShownCard }
/** Every kind there is. */
export const BALLS = ["poke", "great", "ultra", "master", "premier", "heal", "net", "nest", "dive", "dusk", "timer", "quick", "repeat", "luxury", "fast", "level", "lure", "heavy", "love", "friend", "moon", "sport", "safari", "dream", "beast", "cherish", "park"] as const;
export type Ball = (typeof BALLS)[number];
/** As they are pictured in the newest games. */
export const ballOf = (b: Ball) => ({ name: b === "poke" ? "Poké Ball" : `${b[0].toUpperCase()}${b.slice(1)} Ball`, src: `https://www.serebii.net/itemdex/sprites/sv/${b}ball.png` });
/** Those that go with what is said, and with the type of a Gym. */
const FITS: Record<string, Ball[]> = {
  top: ["master", "cherish", "beast", "luxury"], luck: ["cherish", "dream", "luxury", "love"], fortune: ["ultra", "luxury", "park", "master"], crit: ["quick", "fast", "level", "ultra"],
  pay: ["luxury", "great", "repeat", "park"], splash: ["lure", "dive", "poke", "net"], old: ["friend", "repeat", "timer", "heal"], hits: ["poke", "great", "sport", "ultra"], fresh: ["premier", "level", "nest", "great"], plain: ["safari", "nest", "friend", "poke"],
  one: ["quick", "ultra", "fast", "sport"], twin: ["repeat", "love", "friend", "great"], dry: ["dusk", "timer", "heavy", "heal"], flop: ["luxury", "heavy", "moon", "timer"], zoo: ["safari", "park", "beast", "dream"], crew: ["great", "sport", "level", "friend"], shelf: ["timer", "ultra", "repeat", "heavy"],
  normal: ["premier", "poke", "heal"], fire: ["fast", "cherish", "repeat"], water: ["dive", "lure", "net"], electric: ["quick", "park", "ultra"], grass: ["friend", "nest", "safari"], ice: ["dive", "premier", "great"], fighting: ["level", "sport", "timer"], poison: ["dream", "dusk", "master"], ground: ["safari", "park", "nest"], flying: ["great", "quick", "premier"],
  psychic: ["dream", "love", "heal"], bug: ["net", "sport", "nest"], rock: ["heavy", "ultra", "timer"], ghost: ["moon", "dusk", "beast"], dragon: ["beast", "master", "ultra"], dark: ["dusk", "luxury", "moon"], steel: ["heavy", "timer", "great"], fairy: ["love", "heal", "dream"],
};
/** One that fits and was not there lately; if they all were, any other. */
export function pickBall(kind: string, type: string, lately: readonly string[], random: () => number = Math.random): Ball {
  const fits = FITS[kind] ?? FITS[type] ?? BALLS, fresh = (list: readonly Ball[]) => list.filter((b) => !lately.includes(b)), open = [fresh(fits), fresh(BALLS), fits].find((l) => l.length)!;
  return open[Math.floor(random() * open.length)];
}
/** How many go by before one can come again. */
export const LATELY = 10;

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** The price can beat the marks: a dear old holo is a better find than a cheap ex. */
export function starOf(cards: ShownCard[]): ShownCard {
  const rare = cards.toSorted((a, b) => tierOf(b.rare) - tierOf(a.rare) || (b.price ?? 0) - (a.price ?? 0) || rarePlace(a.rare) - rarePlace(b.rare))[0], dear = cards.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0))[0];
  return (dear.price ?? 0) > 3 * (rare.price ?? 0) ? dear : rare;
}
export function verdictOf({ cards, packs, price = 0, sells, hope, chance, top, name, fresh, types, lately, random }: Opened): Verdict {
  const worth = cards.reduce((n, c) => n + (c.price ?? 0), 0), cost = worth ? price * packs : 0, hits = cards.filter((c) => tierOf(c.rare) > 1).length, usual = hope * packs, star = starOf(cards), odds = chance(star), tier = tierOf(star.rare);
  const guess = cards.some((c) => c.guess) || undefined, sum = costs({ guess }, worth);
  const once = [...new Map(cards.map((c) => [c.url || c.name, c])).values()], news = once.filter(fresh).length, times = cost ? worth / cost : 0;
  const kinds = new Map<string, number>();
  for (const c of cards) for (const t of types(c)) kinds.set(t, (kinds.get(t) ?? 0) + 1);
  const [type, much] = [...kinds].reduce((a, b) => (b[1] > a[1] ? b : a), ["", 0]);
  const points = Number(times >= 1) + Number(times >= 2.5) + Number(hits > 0 && hits >= usual) + Number(tier === 3) + Number(odds > 0 && odds < 1 / 150), ball = points >= 4 ? 3 : points >= 2 ? 2 : points === 1 ? 1 : 0;
  const expected = !usual ? `in ${many(packs, "pack")}` : usual < .95 ? `1 in ${Math.round(packs / Math.max(usual, .001))} packs has one` : `${Math.round(usual)} is usual`;
  const good = cards.filter((c) => tierOf(c.rare) > 1), twins = once.map((c) => ({ c, n: good.filter((x) => x.url === c.url).length })).reduce((a, b) => (b.n > a.n ? b : a)), people = cards.filter((c) => c.who).length;
  // What nobody should miss comes before all else; if there is nothing of the kind, one of all the smaller things that are true.
  const is = (...list: [Kind, boolean, number][]) => list.filter(([, so]) => so).map(([k, , weight]): [Kind, number] => [k, weight]);
  const big = is(["top", !!top && star.url === top, 40], ["luck", tier === 3 && odds > 0 && odds < 1 / 200, 5], ["fortune", times >= 2.5, 3], ["crit", hits > 1 && hits >= 2 * usual, 3], ["twin", twins.n > 1 && tierOf(twins.c.rare) > 1, 2]);
  const none = !hits && tier === 0, small = is(
    ["pay", times >= 1, 6], ["one", packs === 1 && hits > 0, 4], ["hits", hits > 0, 4], ["dry", !hits && packs >= 8, 5], ["splash", none && packs < 8, 5], ["flop", !hits && times > 0 && times < .4, 2], ["old", !news, 3],
    ["gym", much >= 4 && much >= cards.length * .3, 3], ["zoo", kinds.size >= 8 && packs <= 3, 2], ["crew", people >= 4 && people >= cards.length * .25, 2], ["shelf", packs >= 20, 2], ["fresh", news > 1 && news >= once.length * .8, 2], ["plain", !hits && !none && times < 1, 4]);
  const { kind, title, line } = pickQuote(big.length ? big : small.length ? small : [["plain", 1]], type, {
    star: star.name, set: name, packs: String(packs), n: String(hits), twins: String(twins.n), times: times >= 10 ? String(Math.round(times)) : times.toFixed(1), usual: usual < 1.5 ? "one" : String(Math.round(usual)), hits: many(hits, "special card"), news: many(news, "card"), much: String(much), kinds: String(kinds.size), people: String(people), twin: twins.c.name,
    ...(odds > 0 ? { odds: Math.round(1 / odds).toLocaleString("en-US") } : {}), ...(worth ? { sum } : {}), ...(cost ? { cost: dollars(cost), gain: dollars(worth - cost) } : {}),
  }, lately, random);
  const facts: Fact[] = [
    worth ? { label: sells ? "Sells for" : "Worth", value: sum, note: cost ? `${many(packs, "pack")} cost ${dollars(cost)}` : `${cards.length} cards` } : { label: "Cards", value: String(cards.length), note: `from ${many(packs, "pack")}` },
    { label: "Special cards", value: String(hits), note: expected },
    { label: "New for you", value: String(news), note: `of ${once.length} different ones` },
    ...(odds > 0 && odds < .5 ? [{ label: "Best find", value: `1 in ${Math.round(1 / odds).toLocaleString("en-US")}`, note: "packs has that card" }] : []),
  ];
  // The best come last.
  const worthy = once.filter((c) => c.url !== star.url && (tierOf(c.rare) > 0 || (c.real?.price ?? c.price ?? 0) >= 1 || chance(c) < .02)).sort((a, b) => tierOf(b.rare) - tierOf(a.rare) || (b.price ?? 0) - (a.price ?? 0) || chance(a) - chance(b)).slice(0, packs === 1 ? 2 : packs <= 10 ? 5 : 7);
  const moments = [...worthy.reverse(), star].map((card): Moment => { const p = chance(card), n = cards.filter((c) => c.url === card.url).length; return { card, why: [...(card.rare && tierOf(card.rare) ? [card.rare] : []), ...(p > 0 && p < .05 ? [`1 in ${Math.round(1 / p).toLocaleString("en-US")} packs`] : []), ...(n > 1 ? [`${n} of them`] : []), ...(fresh(card) ? ["New for you"] : [])] }; });
  return { ball, type, kind, title, line, facts, worth, moments, star };
}
