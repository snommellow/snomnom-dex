// What is sold with several packs in it: Elite Trainer Boxes, Booster Bundles, whole displays, collections and tins. What is inside is what the shop's own text says
// (scripts/generate-tcg-prices.ts), so a box of a set that comes out tomorrow stands here as well.
import type { PackLook } from "./packLook";
import { guessBox } from "./shopPrice";
import type { Price, Product } from "./tcgPrices";
import type { Real, SetRow, TcgSet } from "./tcgSets";

/** `display` is the whole box of 36, `more` a collection. */
export type BoxKind = "etb" | "center" | "bundle" | "kit" | "display" | "more" | "build" | "tin" | "mini";
export interface Box { /** Its number in the shop, that of its picture too. */ id: number; name: string; kind: BoxKind; packs: number; price?: number; /** Its price of today, while another is shown. */ real?: Real; /** None was sold lately, so that is about what it goes for. */ guess?: 1; /** One of these comes along: set and number. */ promo?: [set: string, number: string][]; /** Not one of them, but all. */ all?: 1; /** And so many cards of the set that belongs to it. */ plus?: [set: string, cards: number]; /** What it is called, without its set. */ title?: string }
export type Boxes = Record<string, Box[]>;
/** As it stands in the shop, with its card and its shape. */
export interface BoxFace extends Omit<Box, "promo"> { picture: string; look: PackLook | null; /** Its card, or one of these. */ promo?: { set: string; row: SetRow }[] }
/** "9 packs and a promo card" */
export const insideOf = ({ kind, packs, promo, all, plus }: Pick<BoxFace, "kind" | "packs" | "promo" | "all" | "plus">) => { const n = all ? promo?.length ?? 0 : promo ? 1 : 0, too = plus ? ", a Classic pack" : ""; return kind === "kit" ? "Two decks" : `${packs} packs${too}${n ? ` and ${n > 1 ? `${n} promo cards` : "a promo card"}` : ""}`; };
/** "Obsidian Flames Elite Trainer Box" → "Elite Trainer Box", next to its set's name. */
export const shortName = ({ kind, name, title }: Pick<BoxFace, "kind" | "name" | "title">) => { if (title) return title; const which = /\[([^\]]+)\]/.exec(name)?.[1]; return `${kind === "kit" ? "Trainer Kit" : kind === "bundle" ? "Booster Bundle" : kind === "center" ? "Pokémon Center Elite Trainer Box" : "Elite Trainer Box"}${which ? `, ${which}` : ""}`; };

const NOT_ONE = /\bcases?\b|display|trick or trade|code card|\+|\((lgs|retail)\)|\bplus\b|set of|collection set|bundle of|costco|dollar general|box and |sam'?s club|blister|sleeved|deck\b|prerelease|launch kit|half booster|hanger|carton|\d-pack|international version|1st edition/i;
export const kindOf = (name: string): BoxKind | undefined => (NOT_ONE.test(name) ? undefined : /elite trainer box/i.test(name) ? (/pok[eé]mon center/i.test(name) ? "center" : "etb") : /booster bundle$/i.test(name) ? "bundle" : /booster box(?: \[[^\]]*\])?$/i.test(name) ? "display" : /build (&|and) battle/i.test(name) ? "build" : /mini tin/i.test(name) ? "mini" : /\btin\b/i.test(name) && !/chest/i.test(name) ? "tin" : /\b(collection|box|chest|pouch)\b/i.test(name) && !/album|booster/i.test(name) ? "more" : undefined);
const textOf = (p: Product) => (p.extendedData.find((e) => e.name === "CardText")?.value ?? "").replace(/<(br|\/?li|\/?p|\/?ul)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
/** "• 9 Pokémon TCG: 151 booster packs". */
export function packsIn(text: string): number | undefined {
  for (const line of text.split(/\n|•/)) { const n = /^\W*(?:(?:it |each )?\b[\w\s&—:-]{0,60}?(?:includes|contains):?\s+)?(\d{1,2})\s[^.]{0,70}?booster packs?\b/i.exec(line)?.[1]; if (n && Number(n) >= 3 && Number(n) <= 14) return Number(n); }
  return undefined;
}
/** Who is on the card that comes along: several when it is one of them. */
export function promoIn(text: string): string[] {
  const it = /promo(?: card)?s? featuring\s+([^\n•.;,(]+)/i.exec(text)?.[1] ?? /special foil card featuring\s+([^\n•.;,(]+)/i.exec(text)?.[1];
  return it ? it.replace(/\s+(with|and an?|bearing|logo)\b.*/i, "").split(/ or /).map((n) => n.trim()).filter(Boolean) : [];
}
const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], squash = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** How many packs of this very set are in a collection or a tin: `others` are the names of all the other sets. Nothing where it doesn't say, or where they are of several sets. */
export function ownPacks(name: string, text: string, set: string, others: string[]): number | undefined {
  const lines = text.replace(/\n\s*(?=\n)/g, "").split(/\n|•/), own = squash(set), here = squash(name).includes(own);
  let n = 0;
  // The list of what is in it says it better than the praise above it, with its "30 years".
  for (const [i, line] of [...lines.entries()].sort(([, a], [, b]) => Number(/^\W*\d/.test(b)) - Number(/^\W*\d/.test(a)))) {
    const total = /so you get (\d+) in all/i.exec(line)?.[1];
    if (total) return Number(total);
    const m = /(?:^|\D)(\d{1,2}|four|five|six)\s(?!additional|random|years|reasons|total|card)[^.,]{0,90}?\b(?:booster packs?|boosters)\b/i.exec(line);
    if (!m || /each pack|classic coll/i.test(line)) continue;
    // The name of the set is often on a line of its own.
    const said = squash(`${line} ${/:\s*$/.test(line) ? lines[i + 1] ?? "" : ""}`), else_ = others.some((o) => o !== own && !own.includes(o) && ` ${said} `.includes(` ${o} `));
    if (else_) return undefined;
    if (!said.includes(own) && !(here && !/\b(additional)\b/i.test(line))) continue;
    n ||= Number(m[1]) || WORDS.indexOf(m[1].toLowerCase());
  }
  return n > 1 ? n : undefined;
}
/** Everybody on the cards that come along with a collection. One of several is the one its name tells. */
export function promosIn(text: string, name: string): string[] {
  const which = /\[([^\]]+)\]/.exec(name)?.[1].toLowerCase(), out: string[] = [];
  for (const line of text.split(/\n|•/)) {
    if (/oversize|jumbo|coin|sleeve|deck|playmat/i.test(line)) continue;
    const m = /\b(\d+)\b[^.]{0,60}?(?:promo|foil)(?: promo)?(?: cards?|s)?(?: of)? featuring\s+(.+)/i.exec(line) ?? /\b(\d+) promo card of\s+(.+)/i.exec(line) ?? /contains (1) ([\w' -]+?) promo card/i.exec(line);
    if (!m || /1 of \d/i.test(line)) continue;
    const all = m[2].replace(/\([^)]*\)|[.!].*$/g, "").replace(/\bShiny\b/g, "").split(/,\s*(?:and |or )?|\s+(?:and|or)\s+/).map((n) => n.trim()).filter(Boolean);
    if (Number(m[1]) >= all.length) out.push(...all);
    else { const it = all.find((n) => which && (which.includes(n.toLowerCase()) || n.toLowerCase().includes(which))); if (it) out.push(it); }
  }
  return [...new Set(out)];
}
/** Where nothing is written about it: a usual one of its time. The special sets, without packs in a display, had ten. */
const usual = (kind: BoxKind, s: TcgSet) => (kind === "bundle" ? 6 : /^(sv|me)$/.test(s.series) ? (kind === "center" ? 11 : 9) : /\.5$|^(g1|sm115|cel25)$/.test(s.id) ? 10 : kind === "center" ? 10 : 8);

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/’/g, "'").replace(/\b(shiny|star|☆)\b|☆/g, "").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
const PROMOS: Record<string, string> = { me: "mep", sv: "svp", swsh: "swshp", sm: "smp", xy: "xyp", bw: "bwp" };
/** Both boxes of Temporal Forces are said to have Iron Thorns; that of Walking Wake has the other. */
const SLIPS: Record<string, string> = { "Walking Wake": "Flutter Mane" };
/** The card with that name in the promos of its series. Of several it is the one whose number fits the day: they were numbered about as they came out. */
export function promosFor(all: { set: TcgSet; names: string[]; /** When it came out, if not with its set. */ day?: string }[], sets: TcgSet[]): ([string, string] | undefined)[][] {
  const n = (number: string) => Number(number.replace(/\D/g, "")), found = all.map(({ set, names, day: on }) => names.map((name) => {
    const from = sets.find((s) => s.id === PROMOS[set.series]), own = from?.cards.filter((c) => plain(c[1]) === plain(name)) ?? [];
    const big = from?.cards.filter((c) => plain(c[1]) === `${plain(name)} ex`) ?? [];
    return { from, day: Date.parse(on?.slice(0, 10) ?? set.day), cards: own.length ? own : big, big };
  }));
  // From the first set of a series on, with every one that is sure in between.
  const known = new Map<TcgSet, { day: number; n: number }[]>();
  for (const { from, day, cards } of found.flat()) {
    if (!from) continue;
    if (!known.has(from)) { const series = Object.entries(PROMOS).find(([, id]) => id === from.id)![0]; known.set(from, [{ day: Math.min(...sets.filter((s) => s.series === series && s !== from && s.cards.length > 60).map((s) => Date.parse(s.day))), n: 8 }]); }
    if (cards.length === 1) known.get(from)!.push({ day, n: n(cards[0][0]) });
  }
  const about = (from: TcgSet, day: number) => {
    const all = known.get(from)!.toSorted((a, b) => a.day - b.day || a.n - b.n), was = all.findLast((x) => x.day <= day) ?? all[0], next = all.find((x) => x.day > day);
    return next && next.day > was.day ? was.n + ((next.n - was.n) * (day - was.day)) / (next.day - was.day) : was.n;
  };
  return found.map((list) => {
    return list.map(({ from, day, cards, big }, i) => {
      if (!from || !cards.length) return undefined;
      // Those in one box have numbers next to each other: "Pikachu" next to Espeon ex 108 is Pikachu ex 107.
      const sure = list.flatMap((x, j) => (j !== i && x.cards.length === 1 ? x.cards : [])), beside = [...cards, ...big].filter((c) => sure.some((s) => Math.abs(n(c[0]) - n(s[0])) === 1)).sort((a, b) => n(a[0]) - n(b[0]))[0];
      return [from.id, (beside ?? cards.toSorted((a, b) => Math.abs(n(a[0]) - about(from, day)) - Math.abs(n(b[0]) - about(from, day)))[0])[0]];
    });
  });
}
export interface Stock { products: Product[]; prices: Price[]; /** What one pack goes for. */ pack: number }
/** What the shop calls it, without its set: "Ultra-Premium Collection, Day". */
export const titleOf = (name: string, set: string) => { const which = /\[([^\]]+)\]/.exec(name)?.[1], bare = name.replace(/\s*[[(].*$/, "").replace(/^Costco /, "").replace(new RegExp(`^(XY|SM|Sword & Shield|Mega Evolution|Pok[eé]mon)?[ :—–-]*${set.replace(/[^\w ]/g, ".")}[ :—–-]*`, "i"), "").trim(); return `${(bare || name).replace("Pokemon", "Pokémon")}${which ? `, ${which}` : ""}`; };
interface Found { set: TcgSet; p: Product; kind: BoxKind; day?: string; packs: number; names: string[]; /** All of those cards are in it. */ every: boolean }
/** `list` is what the shop has of each set. */
export function boxesOf(sets: TcgSet[], list: Map<string, Stock>): Boxes {
  const others = [...new Set(sets.filter((s) => s.series !== "tk" && s.name.length > 2).map((s) => squash(s.name)))].filter((n) => !/^(scarlet violet|sword shield|sun moon|xy|black white|base set|platinum|mega evolution|hgss|arceus)$/.test(n));
  const all = sets.flatMap((set) => {
    const products = list.get(set.id)?.products ?? [];
    // Every Elite Trainer Box of a set has the same card. Where one doesn't say which, another does; a name nobody else has is a slip.
    const said = products.filter((p) => /elite trainer box/i.test(p.name)).map((p) => promoIn(textOf(p))).filter((names) => names.length), from = sets.find((s) => s.id === PROMOS[set.series]), real = said.find((names) => names.every((x) => from?.cards.some((c) => plain(c[1]) === plain(x)))) ?? said[0] ?? [];
    // "[Miraidon]": of two boxes each has its own.
    const onBox = (name: string) => { const who = /\[([^\]]+)\]/.exec(name)?.[1]; if (!who) return; if (SLIPS[who]) return [SLIPS[who]]; return said.length && from?.cards.some((c) => plain(c[1]) === plain(who)) ? [who] : undefined; };
    return products.flatMap((p): Found[] => {
      const kind = p.imageCount === 0 ? undefined : kindOf(p.name), text = textOf(p), day = p.presaleInfo?.releasedOn ?? undefined;
      if (!kind) return [];
      if (kind === "etb" || kind === "center" || kind === "bundle") return [{ set, p, kind, day: undefined, packs: packsIn(text) ?? usual(kind, set), names: kind === "bundle" ? [] : onBox(p.name) ?? real, every: false }];
      // Thirty-six since the very first set. The small ones never had one.
      const packs = kind === "display" ? 36 : ownPacks(p.name, text, set.name, others);
      return packs ? [{ set, p, kind, day, packs, names: kind === "build" || kind === "mini" ? [] : promosIn(text, p.name), every: true }] : [];
    });
  });
  const promos = promosFor(all, sets), out: Boxes = {}, order: BoxKind[] = ["etb", "center", "bundle", "display", "more", "tin", "build", "mini"];
  const rows = (p: Product, id: string) => list.get(id)!.prices.filter((x) => x.productId === p.productId), sale = (p: Product, id: string) => rows(p, id).find((x) => x.marketPrice)?.marketPrice ?? undefined;
  const sold = all.flatMap(({ set, p, kind, packs }) => { const price = sale(p, set.id), pack = list.get(set.id)!.pack; return price && pack ? [{ kind, day: set.day, packs, pack, price }] : []; });
  all.forEach(({ set, p, kind, packs, every }, i) => {
    const pack = list.get(set.id)!.pack, real = sale(p, set.id), price = real ?? (pack ? guessBox(kind, set.day, packs, pack, sold, rows(p, set.id)[0]?.lowPrice) : undefined), promo = promos[i].filter((x) => x !== undefined);
    // "including a special pack that contains three cards from the Classic Collection"
    const side = every && /classic coll\w+ booster pack/i.test(textOf(p).replace(/\s+/g, " ")) ? sets.find((s) => s.day === set.day && s !== set && /classic collection/i.test(s.name)) : undefined, title = every ? titleOf(p.name, set.name) : undefined;
    (out[set.id] ??= []).push({ id: p.productId, name: p.name.replace(/ \((Exclusive|Retail Version)\)/i, "").replace("Pokemon", "Pokémon"), kind, packs, ...(price ? { price } : {}), ...(price && !real ? { guess: 1 as const } : {}), ...(promo.length ? { promo } : {}), ...(promo.length > 1 && every ? { all: 1 as const } : {}), ...(side ? { plus: [side.id, 3] as [string, number] } : {}), ...(title ? { title } : {}) });
  });
  for (const [id, own] of Object.entries(out)) out[id] = own.filter((b, i) => own.findIndex((x) => (x.title ?? x.name) === (b.title ?? b.name)) === i).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (a.kind === "more" ? b.packs - a.packs || (b.price ?? 0) - (a.price ?? 0) : 0) || a.name.localeCompare(b.name));
  return out;
}
