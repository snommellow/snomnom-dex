// The other prices the TCG Dex can show (components/PriceSettings.tsx): what everything went for back then, and Pokédollars.
import { cents, sharesOf } from "./inPrint";
import { chanceOf, kindsOf, ruleOf, type PackRule } from "./openPack";
import { round } from "./market";
import type { BoxKind } from "./bundles";
import type { TcgHistory } from "./tcgHistory";
import type { TcgPrices } from "./tcgPrices";
import { faceOfSet, plusOf, rareName, worthOf, type SetRow, type TcgSet } from "./tcgSets";

/** A price, or one that is only worked out. */
export type Listed = number | [guess: number];
/** Another price for everything: of the cards of every set, of a pack of each, and of every box by its number. */
export interface PriceList { cards: Record<string, Record<string, Listed>>; packs: Record<string, Listed>; boxes: Record<string, Listed>; /** The five dearest of each. */ best: Record<string, SetRow[]>; /** In how many packs there is one of each card, for what it can be sold for (lib/sellBack.ts). */ odds?: Record<string, Record<string, number>>; /** Where the real market has it today, in hundredths of that (lib/drift.ts), and since when. */ moves?: Record<string, Record<string, number>>; day?: string; /** When a price is from: for a whole set, and for those of its cards where that is another day. */ when?: Record<string, [day: string, others?: Record<string, string>]> }
/** The oldest prices there are of cards: in cents, and which of the days they are from. */
export interface OldPrices { days: string[]; sets: Record<string, Record<string, [cents: number, day: number]>> }
export interface Boxed { id: number; kind: BoxKind; packs: number; price?: number; /** The cards in it, one of these or all. */ promo?: [set: string, number: string][]; all?: true | 1; /** So many more out of that set. */ plus?: [set: string, many: number] }
type Books = (name: string) => number | string | undefined;
const middle = (all: number[]) => all.toSorted((a, b) => a - b)[all.length >> 1];
const years = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 31_557_600_000;

/** What a pack cost in a shop when it was new. $3.29 is what Pojo's guides wrote under every set up to Team Rocket Returns, $3.99 and $4.49 what
 *  The Pokémon Company said when it put them up in March 2023. When it went from $3.29 to $3.99 nobody wrote down, so those years are a guess. */
export function newPack({ series, day }: Pick<TcgSet, "series" | "day">): Listed | undefined {
  // Those came with a meal, or as a prize.
  if (series === "pop" || series === "mc") return undefined;
  if (series === "tk") return [day < "2010" ? 9.99 : 12.99];
  return day < "2005" ? 3.29 : day < "2019" ? [3.99] : day < "2023-03-31" ? 3.99 : 4.49;
}
/** And a box. Those that are only packs cost as much as the packs. */
export function newBox({ kind, packs }: Pick<Boxed, "kind" | "packs">, day: string): Listed {
  const now = day >= "2023-03-31", pack = day < "2005" ? 3.29 : now ? 4.49 : 3.99, sum = Math.round(pack * packs * 100) / 100;
  if (kind === "display" || kind === "bundle") return day >= "2020" ? sum : [sum];
  if (kind === "etb") return now ? 49.99 : 39.99;
  if (kind === "center") return now ? 59.99 : [49.99];
  if (kind === "mini") return now ? 9.99 : [9.99];
  // The rest is packs with something nice.
  return [Math.max(5, Math.round((sum * 1.25) / 5) * 5) - .01];
}

interface Parts { sets: TcgSet[]; prices: TcgPrices["sets"]; bookOf: Books }
const cardsOf = (s: TcgSet, p: TcgPrices["sets"][string] | undefined, priceOf: (n: string) => number | undefined) => s.cards.map(([number, name, picture]) => ({ number, name, url: picture || "-", rare: rareName(p?.rare[number]) ?? p?.rare[number], from: p?.from?.[number], price: priceOf(number), set: { id: s.id, series: s.series, day: s.day, foil: p?.foil } }));
/** The one rule for every card there is, of the app and printed, by nothing but how many packs it takes to pull that very one: the part of those that buying it costs grows with how hard it is, up to `PART` for the rarest.
 *  Among those as hard to pull the one everybody wants stands out: one that really goes for four times as much costs two and a half times as much here. What comes out says how cards stand to each other; what they cost follows from what is in a pack (`singles`). */
const PART = .2, WANTED = .7, CRAZE = 20, PLAIN = .4;
export const byOdds = (packs: number, wanted = 1) => packs * PART * ((packs + 5) / (packs + 105)) ** 2 * Math.max(PLAIN, Math.min(CRAZE, wanted ** WANTED));
/** All cards together, from the commonest to the dearest, cost so much more than the two below say by themselves: whoever keeps one of each and sells only the doubles can go on buying packs. It is the same for every rarity, so they stand to each other as before. Not for the decks of a kit (SURE). A new card brings in nothing for one who keeps it, so what is sold has to pay for several packs: whoever sells everything gets rich, and that is the price of it. Much above this the dearest reach their limit (`costOf`) and the gaps shrink. */
export const UP = 4;
/** Nobody should run dry for keeping the rare ones: a pack with nothing good in it is worth this many packs, before all of them were raised. That much is shared out among all cards by how hard each is to pull, and doesn't grow any further after so many packs. It is only the least a card goes for: how the rare ones stand to each other stays as it is. */
export const DUD = .92 * UP;
const EVEN = 40, FLAT = .6, /** For every pack it takes, so much at any rate: the rare ones nobody asks for stay apart too. */ BULK = .001;
const least = (packs: number) => Math.min(EVEN, packs) ** FLAT;
/** Such a pack: each place of it holds what is left when it is nothing better. */
const dudOf = ({ sorts: [usual] }: PackRule): PackRule => ({ by: "told", sorts: [{ often: 100, slots: usual.slots.map((slot) => [[slot.at(-1)![0], 100]]) }] });
/** Where only one pack in hundreds has anything of a kind at all, a certain one of the few there are counts for so many times that. */
const FEW = 4;
/** For a card that is in no pack: as if it took so many. */
const NO_PACK = 60, /** And one of a deck, which anyone who has the kit has. */ DECK = 10;
/** The rare ones stand to each other, and to the pack, as if what is in one came to this many packs in every set … */
export const INSIDE = 1.47;
/** … and then all of them cost so much more: they are what one saves up for, and what makes a good day. The common ones have their own least (DUD), so nobody has to sell a rare one to go on. Together a pack brings back more than it costs, and that is meant to be. */
export const CHASE = 1.2 * UP;
/** The decks of a kit are always the same, so there is no luck in it: also at its dearest, all of it sells for less than it costs. */
export const SURE = 1.15;
interface Single { asks: number; /** What the least it goes for is measured by, in its set. */ low: number; /** And by how much all above that is raised. */ times: number; k: number; packs: number; wanted: number }
const costOf = ({ asks, low, times, packs, wanted }: Single, k: number) => round(asks * Math.min(.8 * packs, Math.max(low * least(packs), times * (BULK * packs + k * byOdds(packs, wanted)))));
function singles({ sets, prices }: Parts, pack: (s: TcgSet) => number | undefined): { priceOf: (set: string, n: string) => number; oddsOf: (set: string, n: string) => number } {
  const all = new Map<string, Single>(), ks: number[] = [], lows: number[] = [];
  const wantedOf = new Map(sets.map((s) => {
    const p = prices[s.id], rows = s.cards.map(([n]) => [n, rareName(p?.rare[n]) ?? p?.rare[n] ?? "", worthNow(p, n)] as const), usual = new Map([...Map.groupBy(rows, (r) => r[1])].map(([k, own]) => [k, middle(own.map((r) => r[2])) || 1]));
    return [s.id, new Map(rows.map(([n, k, now]) => [n, now / usual.get(k)!]))];
  }));
  const own = new Set(sets.filter((s) => s.series !== "tk" && pack(s) && ruleOf(cardsOf(s, prices[s.id], () => undefined))).map((s) => s.id));
  for (const s of sets) {
    // The cards that come along in its packs are pulled from those too.
    const asks = pack(s), other = plusOf(s, sets), cards = [s, ...sets.filter((o) => o.id === other)].flatMap((x) => cardsOf(x, prices[x.id], () => undefined)), kit = s.series === "tk", rule = kit || !asks ? undefined : ruleOf(cards), kinds = kindsOf(cards);
    if (!asks || (!rule && !kit)) continue;
    // Some sets of the app have two or three different packs, and a card is only in its own.
    const known = new Map<string, number>(), many = Map.groupBy(cards, (c) => `${kinds.get(c)} ${c.from ?? ""}`), here: { at: string; it: Single }[] = [];
    for (const c of cards) {
      const sort = `${kinds.get(c)} ${c.from ?? ""}`;
      if (!known.has(sort)) known.set(sort, rule ? chanceOf(c, cards, rule) : 1);
      const chance = known.get(sort)!, packs = Math.max(1 / chance, (FEW / chance) / many.get(sort)!.length);
      if (chance > 0) here.push({ at: `${c.set.id} ${c.number}`, it: { asks, low: 0, times: 1, k: 1, packs: kit ? DECK : packs, wanted: wantedOf.get(c.set.id)!.get(c.number)! } });
    }
    const byCard = new Map(here.map(({ at, it }) => [at, it])), groups = new Map([...Map.groupBy(cards, (c) => kinds.get(c)!)].map(([kind, own]) => [kind, own.flatMap((c) => byCard.get(`${c.set.id} ${c.number}`) ?? [])]));
    /** What is in a pack, in packs. */
    const worth = (shares: Map<string, number>, low: number, times: number, k: number) => { let sum = 0; for (const [kind, n] of shares) { const own = groups.get(kind); if (own?.length) sum += (n * own.reduce((m, it) => m + costOf({ ...it, low, times }, k), 0)) / own.length; } return sum / asks; };
    const upTo = (most: number, high: number, of: (x: number) => number) => { let from = 0, to = high; for (let i = 0; i < 28; i++) { const x = (from + to) / 2; if (of(x) > most) to = x; else from = x; } return from; };
    let low = 0, k = 0;
    // The two decks of a kit are always the same, so all of it counts, and nothing is raised.
    if (!rule) k = upTo(SURE, 400, (x) => here.reduce((n, { it }) => n + costOf(it, x), 0) / asks);
    else { const all = sharesOf(rule), dud = sharesOf(dudOf(rule)); k = upTo(INSIDE, 400, (x) => worth(all, 0, 1, x)); low = upTo(DUD, 40, (x) => worth(dud, x, CHASE, k)); ks.push(k); lows.push(low); }
    for (const { at, it } of here) {
      it.low = low; it.k = k; if (rule) it.times = CHASE;
      const was = all.get(at), mine = at.startsWith(`${s.id} `);
      // Those that come along in the packs of several sets cost what they do where that is least.
      if (!was || (mine && own.has(s.id)) || (!own.has(at.slice(0, at.indexOf(" "))) && costOf(it, k) < costOf(was, was.k))) all.set(at, it);
    }
  }
  const usual = middle(ks), dull = middle(lows), decks = new Set(sets.filter((s) => s.series === "tk").map((s) => s.id)), of = (set: string, n: string): Single => all.get(`${set} ${n}`) ?? { asks: PACK, ...(decks.has(set) ? { low: 0, times: 1, packs: DECK } : { low: dull, times: CHASE, packs: NO_PACK }), k: usual, wanted: wantedOf.get(set)!.get(n) ?? 1 };
  return { priceOf: (set, n) => { const it = of(set, n); return costOf(it, it.k); }, oddsOf: (set, n) => Math.max(1, Math.round(of(set, n).packs)) };
}
const worthNow = (p: TcgPrices["sets"][string] | undefined, n: string) => p?.cards[n] ?? p?.guess?.[n] ?? .05;
const plain = (l: Listed) => (typeof l === "number" ? l : l[0]);
/** The five dearest by such a list. */
const bestOf = ({ sets, prices, bookOf }: Parts, cards: PriceList["cards"]) => Object.fromEntries(sets.map((s) => {
  const p = prices[s.id], own = cards[s.id] ?? {}, asked = Object.fromEntries(Object.entries(own).map(([n, l]) => [n, plain(l)]));
  return [s.id, faceOfSet(s, { ...(p ?? { rare: {} }), cards: asked, guess: undefined }, bookOf).best.map(([n, name, picture, book, , more]): SetRow => [n, name, picture, book ?? 0, worthOf(p, n) ?? 0, s.series === "tcgp" ? 0 : more ?? 0, own[n]])];
}));

/** The oldest price there is of every card, if it is from about when that came out or at least from before cards got dear. */
function oldest(sets: TcgSet[], old: OldPrices, history: TcgHistory) {
  return new Map(sets.map((s) => [s.id, new Map(s.cards.flatMap(([n]): [string, { price: number; day: string }][] => {
    const was = old.sets[s.id]?.[n], line = history.sets[s.id]?.[n], first = line?.findIndex(Boolean) ?? -1, day = first >= 0 ? history.days[history.days.length - line!.length + first] : "";
    return was ? [[n, { price: was[0] / 100, day: old.days[was[1]] }]] : day && years(s.day, day) < 1.5 ? [[n, { price: line![first] / 100, day }]] : [];
  }))]));
}
/** What a card without an old price went for: as much less than now as those of the three sets nearest in time whose old prices are known, itself among them. */
export function workedOut(sets: TcgSet[], prices: TcgPrices["sets"], known: Map<string, Map<string, { price: number }>>): (s: TcgSet, n: string) => number {
  const now = (s: TcgSet, n: string) => prices[s.id]?.cards[n] ?? prices[s.id]?.guess?.[n] ?? .1;
  const lines = sets.flatMap((s) => {
    const own = s.cards.flatMap(([n]) => { const was = known.get(s.id)?.get(n); return was ? [[Math.log(now(s, n)), Math.log(was.price)] as const] : []; });
    return own.length > 25 ? [{ day: s.day, own }] : [];
  });
  const at = new Map<string, (x: number) => number>();
  return (s, n) => {
    let line = at.get(s.id);
    if (!line) {
      const all = lines.toSorted((a, b) => Math.abs(years(a.day, s.day)) - Math.abs(years(b.day, s.day))).slice(0, 3).flatMap((l) => l.own).sort((a, b) => a[0] - b[0]);
      // Along the middles of the cheap ones, the next, and so on up to the dearest.
      const size = Math.max(12, Math.ceil(all.length / 8)), knots = Array.from({ length: Math.floor(all.length / size) }, (_, i) => { const part = all.slice(i * size, (i + 1) * size); return [middle(part.map((p) => p[0])), middle(part.map((p) => p[1]))] as const; });
      line = (x) => {
        if (knots.length < 2) return x;
        let i = 0;
        while (i < knots.length - 2 && x > knots[i + 1][0]) i++;
        const [a, b] = [knots[i], knots[i + 1]], steep = Math.max(x > b[0] ? .4 : 0, Math.min(x > b[0] ? .9 : 1.2, (b[1] - a[1]) / Math.max(.05, b[0] - a[0])));
        return a[1] + (Math.max(knots[0][0], x) - a[0]) * steep;
      };
      at.set(s.id, line);
    }
    // Never more than now.
    return cents(Math.min(now(s, n), Math.exp(line(Math.log(now(s, n))))));
  };
}
/** Back then: the first price anybody wrote down that is still to be found, and what a shop asked for a pack. */
export function thenList(parts: Parts, old: OldPrices, history: TcgHistory, boxes: Record<string, Boxed[]>): PriceList {
  const { sets, prices } = parts, out: PriceList = { cards: {}, packs: {}, boxes: {}, best: {}, when: {} };
  const printed = sets.filter((s) => s.series !== "tcgp"), known = oldest(printed, old, history), worked = workedOut(printed, prices, known);
  for (const s of sets) {
    const p = prices[s.id], app = s.series === "tcgp", days: Record<string, string> = {}, own: Record<string, Listed> = (out.cards[s.id] = {});
    for (const [n] of s.cards) {
      // Those of the app were never dearer, nor cheaper.
      if (app) { const g = p?.guess?.[n]; if (g) own[n] = [g]; continue; }
      const was = known.get(s.id)?.get(n);
      if (was) { own[n] = was.price; days[n] = was.day; }
      else own[n] = [worked(s, n)];
    }
    const usual = [...Map.groupBy(Object.values(days), (d) => d)].sort((a, b) => b[1].length - a[1].length)[0]?.[0];
    if (usual) { const others = Object.entries(days).filter(([, d]) => d !== usual); out.when![s.id] = others.length ? [usual, Object.fromEntries(others)] : [usual]; }
    const pack = app ? p?.asked && ([p.asked] as [number]) : newPack(s);
    if (pack) out.packs[s.id] = pack;
    for (const b of boxes[s.id] ?? []) out.boxes[b.id] = newBox(b, s.day);
  }
  out.best = bestOf(parts, out.cards);
  return out;
}
/** Pokédollars. There is no limit to how many one can have. How old a set is doesn't count, only how popular it is, and that in plain steps:
 *  ₽2,000 a pack for a quiet set, ₽3,500 for one that many want, and up to ₽5,000 for the few that everybody is after. Packs and boxes are the cheap gamble, single cards are what is worth something, and whoever opens many gets a little more out of them than they cost, with good and bad days (INSIDE). */
export const PACK = 2500;
/** How popular each set is, from 0 to 1: how many of the twelve that came out nearest to it have cheaper best cards today, and how many had cheaper ones back then. The cards that come along in its packs count too.
 *  What its packs go for doesn't: those get dear when they run short, and here they never do. */
export function popular({ sets, prices }: Pick<Parts, "sets" | "prices">, then: PriceList["cards"]): Map<string, number> {
  const top = (all: number[]) => all.sort((a, b) => b - a).slice(0, 5).reduce((n, x) => n + x, 0);
  const rows = sets.filter((s) => s.cards.length > 15 && !/^(tk|mc|pop)$/.test(s.series)).map((s) => {
    const other = plusOf(s, sets), all = [s, ...sets.filter((o) => o.id === other)];
    return { s, now: top(all.flatMap((x) => x.cards.map(([n]) => prices[x.id]?.cards[n] ?? prices[x.id]?.guess?.[n] ?? 0))), was: top(all.flatMap((x) => Object.values(then[x.id] ?? {}).map(plain))) };
  }).filter((r) => prices[r.s.id]?.pack?.[1] || prices[r.s.id]?.asked);
  // The app's cards were never sold, and those guesses are lower all in all. It is one world: they are put level with the printed ones of the same years.
  const app = rows.filter((r) => r.s.series === "tcgp"), since = app.reduce((d, r) => (r.s.day < d ? r.s.day : d), "9"), peers = rows.filter((r) => r.s.series !== "tcgp" && r.s.day >= since);
  if (app.length && peers.length) for (const what of ["now", "was"] as const) { const times = middle(peers.map((r) => r[what])) / (middle(app.map((r) => r[what])) || 1); for (const r of app) r[what] *= times; }
  return new Map(rows.map((r) => {
    const near = rows.filter((o) => o !== r).sort((a, b) => Math.abs(years(a.s.day, r.s.day)) - Math.abs(years(b.s.day, r.s.day))).slice(0, 12);
    const over = (of: "now" | "was") => near.filter((o) => o[of] < r[of]).length / Math.max(1, near.length);
    return [r.s.id, (over("now") + over("was")) / 2];
  }));
}
export const packCoins = (popular: number, series = "") => {
  // Two cards, or four, that came with something else.
  if (series === "pop" || series === "mc") return 1000;
  return 2000 + Math.round((2000 * popular ** 1.5 + 1000 * popular ** 12) / 500) * 500;
};
/** A box costs what its packs do, and the card that lies in it for sure a little less than on its own: no kind of box is a better deal than another, and what lies in it for sure never sells for what it adds. */
const boxCoins = (pack: number, { packs, promo = [], all, plus }: Boxed, priceOf: (set: string, n: string) => number, mean: (set: string) => number) => {
  const cards = promo.map(([set, n]) => priceOf(set, n)), sure = (all ? cards.reduce((a, b) => a + b, 0) : Math.max(0, ...cards)) + (plus ? plus[1] * mean(plus[0]) : 0), sum = pack * packs + .9 * sure, step = sum < 50_000 ? 500 : 1000;
  return Math.ceil(sum / step) * step;
};
export function coinList(parts: Parts, boxes: Record<string, Boxed[]>, then: PriceList["cards"]): PriceList {
  const { sets, prices } = parts, out: PriceList = { cards: {}, packs: {}, boxes: {}, best: {} }, wanted = popular(parts, then);
  const pack = (s: TcgSet) => { const p = prices[s.id]; return p?.pack?.[1] || p?.asked ? packCoins(wanted.get(s.id) ?? .3, s.series) : undefined; };
  const { priceOf, oddsOf } = singles(parts, pack), mean = (set: string) => { const own = Object.values(out.cards[set] ?? {}).map(plain); return own.reduce((a, b) => a + b, 0) / Math.max(1, own.length); };
  out.odds = {};
  for (const s of sets) {
    out.cards[s.id] = Object.fromEntries(s.cards.map(([n]) => [n, priceOf(s.id, n)]));
    out.odds[s.id] = Object.fromEntries(s.cards.map(([n]) => [n, oddsOf(s.id, n)]));
    const asks = pack(s);
    if (asks) out.packs[s.id] = asks;
  }
  for (const s of sets) for (const b of boxes[s.id] ?? []) out.boxes[b.id] = boxCoins(pack(s) ?? PACK, b, priceOf, mean);
  out.best = bestOf(parts, out.cards);
  return out;
}
