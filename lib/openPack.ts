// What comes out of a booster pack. The cards are only ever those of the set; how often each kind turns up is
//  - for the app: what it says itself under "Offering rates" (lib/pocket-rates.json),
//  - for the printed ones: what people counted over thousands of packs (lib/packOdds.ts),
//  - for a set nobody counted: that of the sets round it. The screen says which of the three it is.
import { LIKE, ODDS, PLAIN_ODDS, type SetOdds } from "./packOdds";
import pocket from "./pocket-rates.json";
import { rareName, type ShownCard } from "./tcgSets";

type Chances = [kind: string, share: number][];
/** A pack of the app is of one of several sorts: how often, and what each of its places can hold. */
export type AppRates = [often: number, places: Record<string, number>[]][];
interface Sort { often: number; slots: Chances[] }
/** For every card of a pack, the kinds it can be. What is left over goes to the last. */
export interface PackRule { by: "app" | "counted" | "guess" | "told"; sorts: Sort[] }
type Card = Pick<ShownCard, "rare" | "from" | "url" | "number" | "name"> & { set: Pick<ShownCard["set"], "id" | "series" | "day" | "foil"> };
const RATES = pocket as unknown as Record<string, AppRates>;

const BIG = /( |-)(ex|GX|V|VMAX|VSTAR|V-UNION)$/;
/** What a card counts as in a pack. The shop calls every GX, V and full art alike an ultra rare, but they are not equally rare. `+` is a card of the set that comes along. */
export function kindsOf(cards: Card[], main = cards[0]?.set.id): Map<Card, string> {
  const seen = new Set<string>(), kinds = new Map<Card, string>();
  for (const c of cards) {
    const { rare = "", name, number } = c, big = BIG.test(name);
    let kind = rare;
    // Of McDonald's ones only the shine is known; the few of the POP series without a mark are its best.
    if (c.set.series === "mc") kind = c.set.foil?.length ? (c.set.foil.includes(number) ? "Holo" : "Plain") : "Promo";
    else if (c.set.series === "pop" && !rare) kind = "Ultra Rare";
    // The one past the end of Dragon Vault is a secret one, and so are the three Mew of the First Partners.
    else if (c.set.id === "dv1" && Number(number) > 20) kind = "Secret Rare";
    else if (/^SP\d/.test(c.set.id)) kind = rare || "RGB Rare";
    // Only what is in a promo pack; the rest was given away.
    else if (/^P-/.test(c.set.id)) kind = c.from?.length ? "Promo" : "";
    // The Unown of Unseen Forces stand on a list of their own.
    else if (c.set.id === "exu") kind = "Unown";
    else if (c.set.id !== main) kind = big ? "+ex" : "+";
    else if (c.set.series === "tcgp") kind = rare === "Special Art Rare" ? "Super Rare" : rare;
    else if (/^RC\d/.test(number)) kind = `RC ${rare}`;
    else if (/^AR\d/.test(number)) kind = "Arceus";
    else if (/^RT\d/.test(number)) kind = "Rotom";
    else if (c.set.id === "ex10" && /^[A-Z!?]$/.test(number)) kind = "Unown";
    else if (rare === "Ultra Rare") {
      const modern = /^(bw|xy|sm|swsh)$/.test(c.set.series), again = seen.has(name);
      kind = /☆|★| Star$/.test(name) ? "Gold Star" : / LEGEND$/.test(name) ? "LEGEND" : /^Alph Litho/.test(name) ? "Alph Lithograph" : modern && (again || !big && !/( |-)EX$/.test(name)) ? "Full Art" : /VMAX$|VSTAR$/.test(name) ? "VMAX" : rare;
      seen.add(name);
    }
    kinds.set(c, kind);
  }
  return kinds;
}

const C: Chances = [["Common", 100]], U: Chances = [["Uncommon", 100]], ANY: Chances = [["Rare", 12], ["Uncommon", 33], ["Common", 100]];
/** Packs that are put together in a way of their own. */
const OWN: Record<string, Chances[]> = {
  // Three holo commons and a rare one.
  det1: [C, C, C, [["Holo Rare", 37], ["Rare", 100]]],
  dc1: [C, C, C, U, U, ANY, [["Ultra Rare", 11], ["Holo Rare", 100]]],
  // Two cards of every pack are from the Radiant Collection.
  bw11: [C, C, C, C, U, U, [["Holo Rare", 50], ...ANY], [["RC Common", 100]], [["RC Ultra Rare", 31], ["RC Uncommon", 100]], [["Ultra Rare", 16.7], ["Secret Rare", 0.93], ["Rare", 100]]],
  g1: [C, C, C, C, U, U, ANY, [["RC Common", 100]], [["RC Ultra Rare", 52], ["RC Uncommon", 100]], [["Full Art", 2.2], ["Ultra Rare", 20.6], ["Holo Rare", 10.6], ["Rare", 100]]],
  // Four cards, all of them holo.
  cel25: [[["Holo Rare", 100]], [["Holo Rare", 100]], [["VMAX", 10], ["Full Art", 5], ["Ultra Rare", 32], ["Holo Rare", 100]], [["+", 32], ["+ex", 8], ["Secret Rare", 0.4], ["Holo Rare", 100]]],
  // A pack of five with a Pikachu in every one of them.
  "30th": [C, C, [["RGB Rare", 0.03], ["Futuristic Rare", 1], ["Special Illustration Rare", 5.5], ["+", 7], ["+ex", 3.15], ["Illustration Rare", 19.72], ["Common", 100]], [["Double Rare", 25], ["Rare", 100]], [["Pikachu Rare", 100]]],
};

export function ruleOf(cards: Card[]): PackRule | undefined {
  const { id = "", series, day } = cards[0]?.set ?? {};
  if (!series || !day) return;
  const kinds = [...kindsOf(cards).values()], count = (kind: string) => kinds.filter((k) => k === kind).length, has = (kind: string) => kinds.includes(kind);
  const only = (all: Chances) => all.filter(([k]) => has(k));
  if (OWN[id]) return { by: "counted", sorts: [{ often: 100, slots: OWN[id].map(only) }] };
  // A trainer kit is no pack: always the same cards, all of them (components/BoxOpen.tsx).
  if (series === "tk") return;
  // Five in each, all of them foil. How often the secret one came nobody wrote down.
  if (id === "dv1") return { by: "guess", sorts: [{ often: 100, slots: [...Array.from({ length: 4 }, (): Chances => [["Holo Rare", 100]]), only([["Secret Rare", 5], ["Holo Rare", 100]])] }] };
  // A special pack and a promo pack have a single card.
  if (/^SP\d/.test(id)) return kinds.length > 3 ? { by: "counted", sorts: [{ often: 100, slots: [only([["RGB Rare", 0.05], ...[...new Set(kinds)].filter((k) => k !== "RGB Rare").map((k): [string, number] => [k, 100])])] }] } : undefined;
  if (/^P-/.test(id) && series === "tcgp") return has("Promo") ? { by: "guess", sorts: [{ often: 100, slots: [[["Promo", 100]]] }] } : undefined;
  // Four in each, and since 2022 one of them shines: that is what the packs are sold with.
  // What the ones before 2021 held is written nowhere.
  if (series === "mc") return day < "2021" ? undefined : { by: "told", sorts: [{ often: 100, slots: has("Holo") ? [[["Plain", 100]], [["Plain", 100]], [["Plain", 100]], [["Holo", 100]]] : Array.from({ length: 4 }, (): Chances => [["Promo", 100]]) }] };
  // Two in each, any of them. How often a rare one came was only ever guessed from opened ones: about every tenth pack.
  if (series === "pop") return id === "np" ? undefined : { by: "guess", sorts: [{ often: 100, slots: Array.from({ length: 2 }, () => only([["Ultra Rare", 0.6], ["Rare", 5], ["Uncommon", 16], ["Common", 100]])) }] };
  if (count("Common") < 8 || count("Uncommon") < 5 || !(has("Rare") || has("Holo Rare")) || /^P-/.test(id)) return;
  if (series === "tcgp") {
    // A set newer than the list goes by the last one like it. The special ones have fewer cards to a pack, so those don't count.
    const like = RATES[id] ?? Object.values(RATES).findLast((r) => r[0][1].length === 5);
    if (!like) return;
    const sorts = like.map(([often, places]) => ({ often, slots: places.map((place) => Object.entries(place).map(([code, share]): [string, number] => [rareName(code)!, share]).filter(([k]) => has(k)).sort((a, b) => a[1] - b[1])) }));
    return { by: RATES[id] ? "app" : "guess", sorts: sorts.filter((s) => s.slots.every((x) => x.length)) };
  }
  const modern = /^(sv|me)$/.test(series) || day >= "2023-03-31", known: SetOdds | undefined = ODDS[id], odds = known ?? LIKE[id] ?? (modern ? LIKE[series] ?? LIKE.me : PLAIN_ODDS);
  const chances = (all: Record<string, number> = {}): Chances => Object.entries(all).filter(([k]) => has(k)).sort((a, b) => a[1] - b[1]);
  const rare = { ...odds.rare }, times = (n: number, ...slot: Chances): Chances[] => Array.from({ length: n }, () => slot);
  // Some sets call the rainbow ones secret as well.
  if (rare["Rainbow Rare"] && !has("Rainbow Rare")) rare["Secret Rare"] = (rare["Secret Rare"] ?? 0) + rare["Rainbow Rare"];
  // A kind that nobody lists is a very rare one.
  const listed = new Set([...Object.keys(rare), ...Object.keys(odds.reverse ?? {}), "Common", "Uncommon", "Rare", "Holo Rare", "Promo", ""]);
  for (const k of new Set(kinds)) if (!listed.has(k)) rare[k] = 0.7;
  const best = chances(rare), reverse = chances(odds.reverse), holo: Chances = has("Holo Rare") ? [["Holo Rare", odds.holo ?? 0]] : [], by = known || !modern && !LIKE[id] && day < "2003-07-01" ? "counted" : "guess";
  const slots = modern ? [...times(4, ...C), ...times(3, ...U), ANY, [...reverse, ...ANY], [...best, ["Rare", 100] as [string, number]]]
    : day < "2002-05-01" ? [...times(7, ...C), ...times(3, ...U), [...best, ...holo, ["Rare", 100] as [string, number]]]
    : day < "2002-09-01" ? [...times(6, ...C), ...times(3, ...U), ANY, [...holo, ["Rare", 100] as [string, number]]]
    // A holo takes the place of a common one here, next to the rare that is in every pack.
    : day < "2007-05-01" ? [...times(4, ...C), ...times(2, ...U), [...(series === "ecard" ? best : []), ...holo, ...C], [...reverse, ...ANY], [...(series === "ecard" ? [] : best), ["Rare", 100] as [string, number]]]
    : [...times(5, ...C), ...times(3, ...U), [...reverse, ...ANY], [...best, ...holo, ["Rare", 100] as [string, number]]];
  // Some small sets have no plain rares: there every rare one is a holo.
  return { by, sorts: [{ often: 100, slots: slots.map((slot) => slot.filter(([k]) => has(k))) }] };
}

/** A card worth stopping at. */
export const isHit = (rare?: string) => !!rare && !["Common", "Uncommon", "Rare", "Holo Rare", "Promo", "Pikachu Rare"].includes(rare);
/** One that lies face down until one turns it: those, and the holos while they were the best of a pack. Since Black & White a plain rare is one. */
export const turnsOver = ({ rare, set }: { rare?: string; set: { day: string } }) => isHit(rare) || rare === "Pikachu Rare" || (rare === "Holo Rare" && set.day < "2011-04");

/** How good that is: 0 for an ordinary card, 3 for one of the very best. */
export const tierOf = (rare?: string): 0 | 1 | 2 | 3 => !isHit(rare) ? 0 : /crown|hyper|secret|rainbow|immersive|special|double shiny|black white|rgb|futuristic/i.test(rare!) ? 3 : /illustration|art rare|ultra|super|shiny|attack|classic/i.test(rare!) ? 2 : 1;

/** Opens one: the common ones first, the best place last. `pack` is which of the app's packs it is. */
export function openPack<T extends Card>(cards: T[], { sorts }: PackRule, pack = 0, random: () => number = Math.random): T[] {
  // Where some are said to be in one pack or another, one that isn't only comes as a prize.
  const said = cards.some((c) => c.from), kinds = kindsOf(cards), out: T[] = [], inside = new Map<string, T[]>();
  for (const c of cards) if (c.url && (!said || c.from?.includes(pack))) { const k = kinds.get(c)!; inside.set(k, [...(inside.get(k) ?? []), c]); }
  let which = random() * sorts.reduce((n, s) => n + s.often, 0);
  const sort = sorts.find((s) => (which -= s.often) < 0) ?? sorts[0];
  for (const slot of sort.slots) {
    const there = slot.filter(([k]) => inside.has(k));
    if (!there.length) continue;
    let at = random() * 100;
    const kind = there.find(([, share], i) => i === there.length - 1 || (at -= share) < 0)![0], all = inside.get(kind)!, fresh = all.filter((c) => !out.includes(c)), from = fresh.length ? fresh : all;
    out.push(from[Math.floor(random() * from.length)]);
  }
  return out;
}

/** What a kind is called on the screen. */
const TITLE: Record<string, string> = { "RC Common": "Radiant Collection, common", "RC Uncommon": "Radiant Collection, uncommon", "RC Ultra Rare": "Radiant Collection, ultra rare", VMAX: "VMAX or VSTAR", "Full Art": "Full art", Unown: "Unown", Arceus: "Arceus", Rotom: "Rotom", Holo: "Holo", Plain: "Not a holo" };
export interface Chance<T extends Card = Card> { kind: string; /** That a pack has one, from 0 to 1. */ share: number; /** And how many there are to get. */ cards: number; /** The three of them one would like best. */ best: T[] }
/** How likely a pack has at least one of each kind, the likeliest first. `more` is the name of the set that comes along. */
export function chancesOf<T extends Card & { price?: number }>(cards: T[], { sorts }: PackRule, more = "The other set"): Chance<T>[] {
  const kinds = new Map<string, T[]>(), all = sorts.reduce((n, s) => n + s.often, 0), out = new Map<string, number>();
  for (const [c, k] of kindsOf(cards)) kinds.set(k, [...(kinds.get(k) ?? []), c as T]);
  for (const { often, slots } of sorts) {
    const none = new Map<string, number>();
    for (const slot of slots) {
      let left = 100;
      slot.forEach(([k, share], i) => { const mine = i === slot.length - 1 ? left : Math.min(left, share); left -= mine; none.set(k, (none.get(k) ?? 1) * (1 - mine / 100)); });
    }
    for (const [k, no] of none) out.set(k, (out.get(k) ?? 0) + (1 - no) * (often / all));
  }
  return [...out].map(([k, share]) => ({ kind: k === "+" ? more : k === "+ex" ? `${more}, the big ones` : TITLE[k] ?? k, share, cards: kinds.get(k)?.length ?? 0, best: (kinds.get(k) ?? []).toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 3) })).filter((c) => c.share > 0).sort((a, b) => b.share - a.share);
}
/** The chance that a pack has this very card. */
export function chanceOf(card: Card, cards: Card[], rule: PackRule): number {
  const kinds = kindsOf(cards), kind = kinds.get(card), same = cards.filter((c) => kinds.get(c) === kind && (!card.from || c.from?.some((p) => card.from!.includes(p)))).length;
  let share = 0;
  for (const { often, slots } of rule.sorts) {
    let no = 1;
    for (const slot of slots) { let left = 100; slot.forEach(([k, s], i) => { const mine = i === slot.length - 1 ? left : Math.min(left, s); left -= mine; if (k === kind) no *= 1 - mine / 100 / Math.max(1, same); }); }
    share += (1 - no) * often;
  }
  return share / rule.sorts.reduce((n, s) => n + s.often, 0);
}
/** How many cards worth remembering (two tiers up, or only the very best with `from` 3) a pack has on average. */
export function hopeOf(cards: Card[], { sorts }: PackRule, from = 2): number {
  const good = new Set([...kindsOf(cards)].filter(([c]) => tierOf(c.rare) >= from).map(([, k]) => k)), all = sorts.reduce((n, s) => n + s.often, 0);
  let mean = 0;
  for (const { often, slots } of sorts) for (const slot of slots) {
    let left = 100;
    slot.forEach(([k, s], i) => { const mine = i === slot.length - 1 ? left : Math.min(left, s); left -= mine; if (good.has(k)) mean += (mine / 100) * (often / all); });
  }
  return mean;
}
