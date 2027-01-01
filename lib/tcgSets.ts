// The TCG Dex: every set of the printed cards and of the Pocket app. TCGdex lists them; `npm run generate:tcg-sets` keeps
// lib/tcg-sets.json up to date, so a new set or series is there by itself.
import type { BoxFace } from "./bundles";
import { PRESSED, pressedUrl } from "./cardImages";
import type { Grain } from "./grain";
import { cardName } from "./plainCards";
import type { PackDesign } from "./packDesigns";
import type { PackFamily } from "./packFamily";
import type { PackLook } from "./packLook";
import { productPicture, type SetPrices } from "./tcgPrices";

const ROOT = "https://assets.tcgdex.net/en/";
/** Its number, its name, and where its picture is when that isn't the usual place: "" when there is none anywhere. */
export type SetCard = [number: string, name: string, picture?: string];
export interface TcgSet { id: string; name: string; series: string; day: string; logo?: string; cards: SetCard[]; /** The numbers of its best cards. */ top?: string[]; /** Pictures of its booster packs, in the app. */ packs?: string[] }
export interface TcgSeries { id: string; name: string; /** The region whose map hangs behind it. */ land?: string; /** The Pokémon on its tab. */ face?: number }
export interface TcgSets { series: TcgSeries[]; sets: TcgSet[] }

/** What the shelf shows of one. */
/** What something really goes for. */
export interface Real { price?: number; guess?: true | 1 }
export interface SetFace { /** No pack of it was sold lately, so its price is about what it goes for. */ guess?: 1; /** What is sold with several of its packs (lib/bundles.ts). */ boxes?: BoxFace[]; /** Those that only come as a holo, where nothing else tells. */ foil?: string[]; id: string; name: string; /** What its binder is made of (lib/grain.ts). */ grain?: Grain; /** There are packs of it, and it is known what is in them. */ opens?: true; /** The shelf it stands on, where that isn't the one of its series (`shelfOf`). */ shelf?: string; series: string; day: string; logo?: string; count: number; /** A set whose cards come in the same packs. */ plus?: string; /** The set whose packs these cards come in. */ with?: SetFace; /** Its finest art, for its cover and behind its packs, and how many of these are illustrations from edge to edge. */ art?: SetRow[]; edge?: number; /** The card on the front of its book, and whether its art goes from edge to edge. */ front?: SetRow; whole?: true; /** Of one half of a kit: the card of whom it is about. */ star?: SetRow; /** What its cards come in, where that is no pack: only to be looked at. */ box?: { photo: string; look: PackLook | null }; /** Its booster packs, and what one goes for. */ packs: string[]; looks?: (PackLook | null)[]; /** All its packs in one photo, and those of them that can be had by themselves. */ family?: PackFamily & { photo: string }; /** Its other designs, each with a picture of its own. */ more?: PackDesign[]; price?: number; /** Its price of today, while another is shown. */ real?: Real; /** The place on its cover, as the pictures of places are named. */ view?: string; /** Its place on the shelf. */ nth?: number; /** The five that go for the most, or are the rarest in the app. */ best: SetRow[] }
/** One card as its page gets it: its picture is 0 when that is in the usual place, then comes the book it
 *  leads to, 0 for none, and last what it goes for in dollars, or how rare it is in the app. */
/** Its price, how rare it is in the app, or a price that is only guessed, with how rare it is. */
export type Worth = number | string | [guess: number, rare?: string];
export type SetRow = [number: string, name: string, picture: string | 0, book?: number | string, worth?: Worth, /** How rare a printed one is, or the packs of the app it is in. Only in a set's own file. */ more?: string | number[] | 0, /** What to show instead: a price of back then, or in Pokédollars. */ other?: number | [guess: number]];
export interface ShownCard { /** It is still on its way out of a pack: no buying or selling yet. */ opening?: true; /** It lies on the floor: this puts it into a sleeve, on the pile. */ onSleeve?: () => void; set: SetFace; number: string; name: string; thumb: string; url: string; id?: number; who?: string; price?: number; /** Nobody sells it: the price is only what it might be. */ guess?: true; /** Its price of today, while another is shown. */ real?: { price?: number; guess?: true }; rare?: string; from?: number[]; /** It is held in its sleeve. */ sleeved?: boolean }

export const pictureAt = (set: Pick<TcgSet, "id" | "series">, [number, , other]: SetCard, big: boolean): string => {
  if (other === undefined) return `${ROOT}${set.series}/${set.id}/${number}/${big ? "high" : "low"}.webp`;
  return big ? other.replace(/(images\.pokemontcg\.io\/.+)\.png$/, "$1_hires.png").replace(/(\/tpci\/.+)_SM\.png$/, "$1_LG.png").replace(/(scrydex\.com\/.+)\/small$/, "$1/large").replace(/(tcgplayer\.com\/product\/\d+)_400w\.jpg$/, "$1_in_1000x1000.jpg") : other;
};

export const showCard = (set: SetFace, [number, name, picture, book, worth, more, other]: SetRow): ShownCard => {
  const card: SetCard = picture === 0 ? [number, name] : [number, name, picture];
  const it: ShownCard = { set, number, name, thumb: pictureAt(set, card, false), url: pictureAt(set, card, true), ...(typeof book === "number" ? { id: book } : book ? { who: book } : {}), ...(Array.isArray(worth) ? { price: worth[0], guess: true as const, ...(worth[1] ? { rare: worth[1] } : {}) } : typeof worth === "number" ? { price: worth } : worth ? { rare: worth } : {}), ...(typeof more === "string" ? { rare: more } : more ? { from: more } : {}) };
  if (other === undefined) return it;
  const { price, guess, ...rest } = it;
  return { ...rest, ...(typeof other === "number" ? { price: other } : { price: other[0], guess: true as const }), real: { ...(price ? { price } : {}), ...(guess ? { guess } : {}) } };
};

/** The book a card belongs to, by its name: "Misty's Psyduck" is a Psyduck, and "Misty's Tears" is Misty's. */
export function bookFinder(pokemon: [name: string, id: number][], trainers: string[]) {
  const mons = new Map<string, [words: string, id: number][]>();
  for (const [name, id] of pokemon) { const words = cardName(name), first = words.split(" ")[0]; mons.set(first, [...(mons.get(first) ?? []), [words, id]].sort((a, b) => (b[0] as string).length - (a[0] as string).length) as [string, number][]); }
  const people = trainers.map((t) => [t, new RegExp(`(?:^|\\(|& |Rocket.s )${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:['’]s |['’]s$|$|\\)| &)`)] as const).sort((a, b) => b[0].length - a[0].length);
  const known = new Map<string, number | string | undefined>();
  return (name: string): number | string | undefined => {
    if (known.has(name)) return known.get(name);
    const words = cardName(name).split(" ");
    let book: number | string | undefined;
    for (let i = 0; i < words.length && !book; i++) book = mons.get(words[i])?.find(([n]) => `${words.slice(i).join(" ")} `.startsWith(`${n} `))?.[1];
    book ??= people.find(([, is]) => is.test(name))?.[0];
    known.set(name, book);
    return book;
  };
}

// The app's rarities, the rarest first, as the game calls them.
// With the marks each has there.
type Mark = "crown" | "star" | "shiny" | "diamond";
const RARE: [code: string, name: string, mark: Mark, times: number][] = [["UR", "Crown Rare", "crown", 1], ["IM", "Immersive Rare", "star", 3], ["SSR", "Double Shiny Rare", "shiny", 2], ["SAR", "Special Art Rare", "star", 2], ["SR", "Super Rare", "star", 2], ["S", "Shiny Rare", "shiny", 1], ["AR", "Art Rare", "star", 1], ["RR", "Double Rare", "diamond", 4], ["R", "Rare", "diamond", 3], ["U", "Uncommon", "diamond", 2], ["C", "Common", "diamond", 1]];
export const marksOf = (name: string): { mark: Mark; times: number } | undefined => { const r = RARE.find((x) => x[1] === name); return r && { mark: r[2], times: r[3] }; };
/** Where a rarity of the app stands, the rarest at 0. */
export const rarePlace = (name?: string) => { const at = RARE.findIndex((x) => x[1] === name); return at < 0 ? RARE.length : at; };
export const rareName = (code?: string) => RARE.find(([c]) => c === code)?.[1];
/** What it goes for, or how rare it is. */
export const worthOf = (prices: SetPrices | undefined, number: string): Worth | undefined => { const rare = rareName(prices?.rare[number]), guess = prices?.guess?.[number]; return prices?.cards[number] ?? (guess ? (rare ? [guess, rare] : [guess]) : rare); };

/** What is pressed into the gold of these can't be seen in the usual picture; here it can. */
const goldPicture = (set: string, number: string) => pressedUrl(set.replace(/^([a-z]+)0*(\d)/, "$1$2").replace(".", "pt"), number, "small");
/** The shop's picture for a card without one. */
export const withPicture = (c: SetCard, prices?: SetPrices, set?: string): SetCard => set && prices?.rare?.[c[0]] === PRESSED ? [c[0], c[1], goldPicture(set, c[0])] : (prices?.pictures?.[c[0]] ? [c[0], c[1], productPicture(prices.pictures[c[0]])] : c);

/** A trainer kit is two decks in one box, and each is a list of its own: "XY trainer Kit (Latias)" and "(Latios)". */
const halfOf = (s: TcgSet, sets: TcgSet[]) => sets.find((o) => o !== s && o.day === s.day && o.series === s.series && o.name.replace(/ \(.*/, "") === s.name.replace(/ \(.*/, ""))?.id;
/** The set whose cards come in the packs of this one: "swsh9tg" with "swsh9". The Shiny Vault of Hidden Fates has a name of its own. */
export const plusOf = (s: TcgSet, sets: TcgSet[]): string | undefined => (s.series === "tk" ? halfOf(s, sets) : s.id === "sm115" ? "sma" : s.id === "ex10" && sets.some((o) => o.id === "exu") ? "exu" : sets.find((o) => o.day === s.day && o.series === s.series && new RegExp(`^${s.id.replace(".", "\\.")}-?[a-z]+$`).test(o.id))?.id);

/** Pictures of its booster packs, three at most. */
export const packsOf = (s: TcgSet, prices?: SetPrices): string[] => s.packs?.slice(0, 3) ?? (prices?.pack ? [productPicture(prices.pack[0])] : []);

export const faceOfSet = (s: TcgSet, prices?: SetPrices, bookOf: (name: string) => number | string | undefined = () => undefined, looks?: Record<string, PackLook>, families?: Record<string, PackFamily>, more: PackDesign[] = []): SetFace => {
  const photo = prices?.family && productPicture(prices.family, true), family = photo ? families?.[photo] : undefined;
  const packs = packsOf(s, prices);
  const place = (n: string) => { const at = RARE.findIndex(([c]) => c === prices?.rare[n]); return at < 0 ? RARE.length : at; }, picked = (n: string) => { const at = s.top?.indexOf(n) ?? -1; return at < 0 ? 9 : at; };
  // Those without a picture come after all the others. Without a price either, the ones picked for the set come first, and then its last.
  const all = s.cards.map((c, i) => ({ c: withPicture(c, prices, s.id), i }));
  // The last of them is the one with the foil.
  const about = s.series === "tk" ? / \((.+)\)$/.exec(s.name)?.[1] : undefined, star = about && all.findLast((a) => a.c[1] === about && a.c[2] !== "")?.c;
  const best = all.toSorted((a, b) => Number(a.c[2] === "") - Number(b.c[2] === "") || (prices?.cards[b.c[0]] ?? 0) - (prices?.cards[a.c[0]] ?? 0) || (s.series === "tcgp" ? place(a.c[0]) - place(b.c[0]) : 0) || picked(a.c[0]) - picked(b.c[0]) || b.i - a.i).slice(0, 5);
  return {
    id: s.id, name: s.name, series: s.series, day: s.day, ...(s.logo ? { logo: s.logo } : {}), count: s.cards.length,
    packs, ...(star ? { star: rowOf(star, bookOf(star[1]), worthOf(prices, star[0])) } : {}), ...(prices?.box && !packs.length ? { box: { photo: productPicture(prices.box, true), look: looks?.[productPicture(prices.box, true)] ?? null } } : {}), ...(prices?.foil ? { foil: prices.foil } : {}), ...(looks && packs.length ? { looks: packs.map((p) => looks[p] ?? null) } : {}), ...(photo && family ? { family: { photo, ...family } } : {}), ...(more.length ? { more } : {}), ...(prices?.pack?.[1] ? { price: prices.pack[1], ...(prices.pack[2] ? { guess: 1 as const } : {}) } : prices?.asked ? { price: prices.asked, guess: 1 as const } : {}),
    best: best.map(({ c: [number, name, picture] }) => ranked(rowOf([number, name, picture], bookOf(name), worthOf(prices, number)), prices?.rare[number])),
  };
};
/** A printed one also says how rare it is. */
const ranked = (r: SetRow, rare?: string): SetRow => (typeof r[4] === "number" && rare ? [r[0], r[1], r[2], r[3] ?? 0, r[4], rare] : r);
export const rowOf = ([number, name, picture]: SetCard, book?: number | string, worth?: Worth): SetRow => (worth ? [number, name, picture ?? 0, book ?? 0, worth] : book ? [number, name, picture ?? 0, book] : [number, name, picture ?? 0]);
/** What prices are shown in (lib/priceMode.ts). */
export const money = { coins: false, /** In Creative: the prices of Adventure, or real ones told in Pokédollars. */ told: undefined as Told | undefined };
export type Told = "game" | "real";
/** So many of them are a dollar: one is about a yen. */
export const RATE = 100;
/** In Pokédollars where those are chosen. */
export const dollars = (n: number) => (money.coins || money.told === "game" ? `₽${Math.round(n).toLocaleString("en-US")}` : usd(n));
/** "$1,020" from a hundred dollars on, "$5.68" under it. */
export const usd = (n: number) => (money.told === "real" ? `₽${Math.round(n * RATE).toLocaleString("en-US")}` : n.toLocaleString("en-US", { style: "currency", currency: "USD", ...(n >= 100 ? { maximumFractionDigits: 0 } : {}) }));
/** What a card goes for, with a "*" where that is only guessed. */
export const costs = (c: { price?: number; guess?: true | 1 }, n = c.price ?? 0) => `${dollars(n)}${c.guess ? "*" : ""}`;
/** The same for a small tag: ₽147K, where all of it would be cut off. */
export const shortly = (c: { price?: number; guess?: true | 1 }) => {
  const n = (c.price ?? 0) * (money.told === "real" ? RATE : 1), of = (by: number, sign: string) => `₽${+(n / by).toFixed(n < by * 100 ? 1 : 0)}${sign}${c.guess ? "*" : ""}`;
  return !(money.coins || money.told) || n < 1e4 ? costs(c) : n < 1e6 ? of(1e3, "K") : of(1e6, "M");
};
/** What is no era of the game stands after all of them, in this order, also when the oldest are first. */
const ASIDE: TcgSeries[] = [{ id: "promo", name: "Promos" }, { id: "energy", name: "Energy" }, { id: "mc", name: "McDonald's" }, { id: "tk", name: "Bundles" }];
export const isAside = (id: string) => ASIDE.some((s) => s.id === id);
/** The shelf of a set. Promos and energy cards have one of their own, whatever series they are from: told by the cards that are in it, so that also goes for what comes out tomorrow. */
export function shelfOf(s: TcgSet, rare: Record<string, string> = {}, /** All of it comes in one box, ready to play: that is a kit, and no expansion. */ boxed = false): string {
  const most = (n: number, of: number) => n > 0 && n >= of * .9, rated = Object.values(rare);
  if (isAside(s.series)) return s.series;
  if (boxed) return "tk";
  if (most(s.cards.filter(([, name]) => /\benergy$/i.test(name)).length, s.cards.length)) return "energy";
  // POP is what one won at tournaments of the shops.
  return s.series === "pop" || /\bpromos?\b/i.test(s.name) || (rated.length * 2 > s.cards.length && most(rated.filter((r) => /^promo$/i.test(r)).length, rated.length)) ? "promo" : s.series;
}
/** The shelves: Pocket, then the eras, the one with the newest set first, and what is no era at the end. After them come those with nothing left on their own shelf: their names are still on the books. */
export const seriesInOrder = ({ series, sets }: TcgSets, on: (s: TcgSet) => string = (s) => s.series): { order: TcgSeries[]; bare: TcgSeries[] } => {
  const newest = new Map<string, string>(), all = [...series.filter((s) => !isAside(s.id)), ...ASIDE], at = (id: string) => ASIDE.findIndex((s) => s.id === id);
  for (const s of sets) if (s.day > (newest.get(on(s)) ?? "")) newest.set(on(s), s.day);
  if (newest.has("tcgp")) newest.set("tcgp", "9");
  return { order: all.filter((s) => newest.has(s.id)).sort((a, b) => at(a.id) - at(b.id) || newest.get(b.id)!.localeCompare(newest.get(a.id)!)), bare: all.filter((s) => !newest.has(s.id) && sets.some((x) => x.series === s.id)) };
};
/** The set with every look of its packs that can be had by itself. The cards in them are the same. */
export function everyPack(set: SetFace): SetFace {
  const { family, more = [] } = set, others = [...(family?.each ?? []).map((look) => ({ src: family!.photo, look })), ...more];
  return others.length ? { ...set, packs: [...set.packs, ...others.map((o) => o.src)], looks: [...set.packs.map((_, i) => set.looks?.[i] ?? null), ...others.map((o) => o.look)] } : set;
}
/** The shelf of the shop, thirty places by version: five of a kind side by side, so each has rows of its own. Two stand left and right of each other; `row` says where each goes when only five fit in a row. */
export function stocked(kinds: number, many = 30): { kind: number; row: number }[] {
  const blocks = many / 5, each = (i: number) => kinds > blocks ? Math.floor((i * kinds) / many) : kinds === 2 ? Math.floor(i / 5) % 2 : 0;
  const plan = kinds > blocks || kinds === 2 ? Array.from({ length: many }, (_, i) => each(i))
    : Array.from({ length: Math.max(1, kinds) }, (_, k) => Array.from({ length: 5 * (Math.floor(blocks / Math.max(1, kinds)) + Number(k < blocks % Math.max(1, kinds))) }, () => k)).flat();
  const turn = plan.map((_, i) => i).sort((a, b) => plan[a] - plan[b] || a - b);
  return plan.map((kind, i) => ({ kind, row: turn.indexOf(i) }));
}
/** So many packs can be paid, of the ones on the shelf. */
export const affords = (money: number | undefined, price: number | undefined, many = 30) => money === undefined || !price ? many : Math.max(0, Math.min(many, Math.floor(money / price)));
/** Which pack is where in a box, as if somebody had just filled it: any design anywhere, now and then two of the same side by side,
 *  but each of them is there, and never more than three in a row. */
export function mixed(kinds: number, many: number, seed: string): number[] {
  let s = [...seed].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
  const next = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; }, out: number[] = [];
  if (kinds < 2) return Array.from({ length: many }, () => 0);
  // Some designs there are more of than others.
  const much = Array.from({ length: kinds }, () => 0.6 + 0.8 * next()), all = much.reduce((a, b) => a + b);
  while (out.length < many) {
    let at = next() * all;
    const kind = Math.max(0, much.findIndex((m) => (at -= m) < 0));
    if (out.length < 3 || out.slice(-3).some((k) => k !== kind)) out.push(kind);
  }
  for (let k = 0; k < Math.min(kinds, many); k++) if (!out.includes(k)) {
    const more = out.flatMap((x, i) => (out.filter((y) => y === x).length > 1 ? [i] : []));
    out[more[Math.floor(next() * more.length)]] = k;
  }
  return out;
}

/** The same cards on another list: by number when most are numbered alike there, or else by name. Several of one name are in the same order on both. */
export function twins<T extends { number: string; name: string }>(cards: { number: string; name: string }[], theirs: T[]): (T | undefined)[] {
  const bare = (n: string) => n.replace(/^([A-Za-z]*)0+(?=\d)/, "$1").toUpperCase(), plain = (n: string) => n.normalize("NFD").replace(/[^\w&]+/g, "").toLowerCase();
  const at = new Map(theirs.map((c) => [bare(c.number), c])), same = cards.map((c) => { const t = at.get(bare(c.number)); return t && plain(t.name) === plain(c.name) ? t : undefined; });
  const both = cards.filter((c) => at.has(bare(c.number))).length, alike = same.filter(Boolean).length * 2 >= both, used = new Set(same.filter(Boolean));
  const out = cards.map((c, i) => same[i] ?? (alike ? at.get(bare(c.number)) : undefined));
  for (const how of [(a: string, b: string) => a === b, (a: string, b: string) => a.startsWith(b) || b.startsWith(a)]) for (const [i, c] of cards.entries()) {
    if (out[i]) continue;
    const left = theirs.filter((t) => !used.has(t) && !out.includes(t) && how(plain(t.name), plain(c.name))), mine = cards.filter((x, k) => !out[k] && how(plain(x.name), plain(c.name)));
    if (left.length && left.length === mine.length) { out[i] = left[0]; used.add(left[0]); }
  }
  return out;
}
