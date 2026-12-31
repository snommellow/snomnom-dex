// What kind of foil a card has in real life, and where on it, for the light on a card that is held (components/holo.ts).
// scripts/generate-foils.ts works it out from how each one is sold: plain, foil or reverse foil, and from its rarity.

import { moodByFoil, MOODS, type Mood } from "./cardSheen";

/** n: none. h: foil on the picture. r: reverse, on all but the picture. i: reverse, but on the picture, with nothing round it. w: smooth, all over. t: all over and textured.
 * g: gold. s: glitter all over, of the shiny ones. a: glitter on the picture. x: a fine grid on the picture. */
/** In the order the drawing counts them (components/holo.ts). */
export const FINISHES = "nhrwitgsax";
export type Finish = "n" | "h" | "r" | "i" | "w" | "t" | "g" | "s" | "a" | "x";
/** What the foil of a time looks like: starbursts, dots and circles, lines across, a smooth sheen, waves, bars from top to bottom, a sheen that lies flat. */
export const PATTERNS = ["star", "cosmos", "lines", "sheen", "web", "bars", "mirage"] as const;
export type Pattern = (typeof PATTERNS)[number];
/** What is printed in the foil of the reverse ones, set by set. plain: nothing. burst: fireworks. mix: the sign of its type in all sizes. rows: in rows, with a huge one.
 * arrows: on tiles that point up. pebbles: between pebbles, with a badge. big: one large one. behind: signs behind whoever is on the picture. wheels: small pinwheels.
 * balls: Poké Balls behind them. bare: plain foil behind them. them: only they are foil. */
export const REVERSES = ["plain", "burst", "mix", "rows", "arrows", "pebbles", "big", "behind", "wheels", "balls", "bare", "them"] as const;
export type Reverse = (typeof REVERSES)[number];
/** The types as the cards have them, in the order of public/marks.png. */
export const TYPES = ["Grass", "Fire", "Water", "Lightning", "Psychic", "Fighting", "Darkness", "Metal", "Fairy", "Dragon", "Colorless"] as const;
export type Box = [left: number, top: number, right: number, bottom: number];

const EARLY = /^(base[1-3]|basep|si1|xy12)$/, WITHIN = /^ex([5-7]|9|1[0-6])$/;
export const patternOf = ({ id, series }: { id: string; series: string }): Pattern =>
  EARLY.test(id) ? "star" : series === "bw" ? "lines" : series === "xy" ? "sheen" : series === "sm" ? "web" : series === "swsh" ? "bars" : /^(sv|me)$/.test(series) ? "mirage" : series === "tcgp" ? "sheen" : "cosmos";
const OWN: Record<string, Reverse> = { "me02.5": "big", bw1: "plain", xy12: "plain", ex8: "wheels", ex15: "them" };
export const reverseOf = ({ id, series }: { id: string; series: string }): Reverse =>
  OWN[id] ?? (series === "lc" ? "burst" : /^ex[5-7]$/.test(id) ? "behind" : /^ex(9|10)$/.test(id) ? "balls" : WITHIN.test(id) ? "bare" : /^(bw|xy)$/.test(series) ? "mix" : series === "sm" ? "rows" : series === "swsh" ? "arrows" : series === "sv" ? "pebbles" : "plain");
/** Where the picture is on the cards of a time, measured on them (lib/frame.ts). Those of a time that isn't here yet are measured when they come. */
const FRAMES: [RegExp, Box][] = [
  [/^(xy12|cel25cc|30th-c)$/, [.115, .129, .885, .52]],
  [/^(base|gym|neo|lc|misc)$/, [.11, .117, .894, .512]],
  [/^ecard$/, [.1, .118, .965, .483]],
  [/^(hgss|col)$|^tk-hs/, [.052, .087, .948, .528]],
  [/^(dp|pl)$|^pop[6-9]$|^tk-dp/, [.07, .094, .934, .503]],
  [/^ex$|^np$|^pop[1-5]$|^tk-ex/, [.075, .094, .929, .469]],
  [/^(bw|xy)$|^tk-(bw|xy)|^\d+(bw|xy)$/, [.088, .107, .915, .498]],
  [/^(sm|swsh|sv|me|tcgp)$|^tk-sm|^\d+(sm|swsh|sv)$/, [.08, .1, .922, .475]],
];
/** Their trainers have it lower, under the name. */
const TRAINERS: [RegExp, Box][] = [
  [/^(base|gym|neo|lc|misc)$/, [.1, .231, .918, .557]],
  [/^ecard$/, [.099, .16, .902, .506]],
  [/^(hgss|col)$|^tk-hs/, [.068, .142, .93, .533]],
  [/^(dp|pl)$|^pop[6-9]$|^tk-dp/, [.09, .14, .912, .502]],
  [/^ex$|^np$|^pop[1-5]$|^tk-ex/, [.092, .147, .912, .49]],
  [/^(bw|xy)$|^tk-(bw|xy)/, [.098, .159, .905, .514]],
  [/^sm$|^tk-sm/, [.058, .132, .942, .519]],
  [/^(swsh|sv|me|tcgp)$/, [.081, .142, .922, .517]],
];
/** Cards of all times stand in these, each with the frame of its own. */
export const MIXED = /^(cel25cc|30th-c)$/;
const LAST = FRAMES.at(-1)![1];
export const everyBox = (): Box[] => [...FRAMES, ...TRAINERS].map(([, b]) => b);
export const trainerBoxOf = ({ id, series }: { id: string; series: string }): Box => TRAINERS.find(([r]) => r.test(id) || r.test(series))?.[1] ?? TRAINERS.at(-1)![1];
export const isKnown = ({ id, series }: { id: string; series: string }) => FRAMES.some(([r]) => r.test(id) || r.test(series));
export const boxOf = ({ id, series }: { id: string; series: string }): Box => FRAMES.find(([r]) => r.test(id) || r.test(series))?.[1] ?? LAST;

const GOLD = /^(mega )?hyper rare$|^UR$|crown|classic collection|BREAK/i, GLITTER = /shin(y|ing)|^S$|^SSR$/i, WHOLE = /double rare|^RR$|ultra rare|ACE|prism|legend|^illustration rare$|^art rare$|^AR$/i, TEXTURED = /special|^(SR|SAR|IM)$|super rare|immersive|secret|rainbow|black white|futuristic|rgb|pikachu rare|mega attack/i;
/** `sold` are the ways it is sold: "Normal", "Holofoil", "Reverse Holofoil", "1st Edition Holofoil". `full` is a full art, and `person` that no Pokémon is on it. */
export function finishOf({ id, series, rare = "", sold = [], full, person }: { id: string; series: string; rare?: string; sold?: string[]; full?: boolean; person?: boolean }): Finish {
  if (/amazing/i.test(rare)) return "a";
  if (/radiant/i.test(rare)) return "x";
  if (GOLD.test(rare) && !/^classic/i.test(rare)) return "g";
  if (GLITTER.test(rare)) return "s";
  if (TEXTURED.test(rare) && !/^(base|gym|neo|ecard|ex|dp|pl)$/.test(series)) return "t";
  // All of these fill the card from Black & White on, trainers too, and are pressed. Only the strong ones of older rules have a plain one as well.
  if (/ultra rare/i.test(rare) && (person ? /^(bw|xy|sm|swsh|sv|me)$/ : /^(sv|me)$/).test(series)) return "t";
  if (/^(special )?illustration rare$|^art rare$|^AR$/i.test(rare)) return "w";
  const reverse = sold.some((s) => /reverse/i.test(s)), foil = sold.some((s) => /holofoil/i.test(s) && !/reverse/i.test(s));
  if (series === "tcgp") return rare === "R" ? "h" : WHOLE.test(rare) ? "w" : "n";
  if (full && (foil || !sold.length)) return "t";
  if (WHOLE.test(rare)) return "w";
  if (foil || /holo/i.test(rare)) return "h";
  return reverse ? (WITHIN.test(id) ? "i" : "r") : "n";
}

/** Of the cards whose name starts alike (lib/fullArtCards.ts cardKey): their time, for every finish the numbers, as in "1-16,18", and for every type (its place in TYPES) those of the reverse ones. */
export interface Foils { [prefix: string]: { /** Those that shine in another way than their foil says (lib/cardSheen.ts). */ moods?: Partial<Record<Mood, string>>; pattern: Pattern; series: string; reverse: Reverse; /** The shape of the picture (lib/frames.ts). */ frames?: [rows: string, nth: number][]; is: Partial<Record<Finish, string>>; type?: Record<string, string>; /** Where the picture is, as measured on the cards. */ box?: Box; /** And on those that have it somewhere else, such as trainers. */ boxes?: [rows: string, box: Box][] } }
export interface Foil { mood: Mood; finish: Finish; pattern: Pattern; reverse: Reverse; box: Box; /** The true shape of its picture, where that was measured: its place on public/frames.webp. */ frame?: number; /** Its place in TYPES, or none. */ type: number }
const cut = (key: string): [string, string] => { const at = key.lastIndexOf("-"); return [key.slice(0, at), key.slice(at + 1)]; };
/** A card there is only a shop's photo of goes by the number of that, in a list of its own for each set. */
export const foilKey = (key: string, set: string) => { const id = /tcgplayer.*\/product\/(\d+)_/.exec(key)?.[1]; return id ? `tp.${set}-${id}` : key; };
/** Numbers in a row, made short. */
export function rows(numbers: string[]): string {
  const plain = [...new Set(numbers)].filter((n) => /^[1-9]\d*$/.test(n)).map(Number).sort((a, b) => a - b), out: string[] = [];
  for (let i = 0; i < plain.length; i++) { const from = plain[i]; while (plain[i + 1] === plain[i] + 1) i++; out.push(from === plain[i] ? `${from}` : `${from}-${plain[i]}`); }
  return [...out, ...new Set(numbers.filter((n) => !/^[1-9]\d*$/.test(n)))].join(",");
}
export const within = (list: string, n: string) => list.split(",").some((x) => { if (x === n) return true; const m = /^(\d+)-(\d+)$/.exec(x); return !!m && /^\d+$/.test(n) && +n >= +m[1] && +n <= +m[2]; });
export function foilsOf(cards: { key: string; pattern: Pattern; series: string; reverse?: Reverse; type?: number; finish: Finish }[]): Foils {
  const out: Foils = {}, all = new Map<string, Map<Finish, string[]>>(), types = new Map<string, Map<number, string[]>>();
  for (const { key, pattern, series, finish, reverse = "plain", type = -1 } of cards) {
    // A picture of the shop's has no number to go by.
    if (finish === "n" || /^https?:/.test(key)) continue;
    const [prefix, n] = cut(key);
    out[prefix] ??= { pattern, series, reverse, is: {} };
    if (type >= 0 && /[ri]/.test(finish)) { const t = types.get(prefix) ?? new Map<number, string[]>(); types.set(prefix, t.set(type, [...(t.get(type) ?? []), n])); }
    const by = all.get(prefix) ?? new Map<Finish, string[]>();
    all.set(prefix, by.set(finish, [...(by.get(finish) ?? []), n]));
  }
  for (const [prefix, by] of all) for (const [finish, list] of by) out[prefix].is[finish] = rows(list);
  for (const [prefix, by] of types) out[prefix].type = Object.fromEntries([...by].map(([t, list]) => [t, rows(list)]));
  return out;
}
/** Notes for each card how it shines, where its foil alone doesn't say it. */
export function withMoods(foils: Foils, cards: { key: string; mood: Mood }[]) {
  const own = new Map<string, Map<Mood, string[]>>();
  for (const f of Object.values(foils)) delete f.moods;
  for (const { key, mood } of cards) {
    const [prefix, n] = cut(key), set = Object.hasOwn(foils, prefix) ? foils[prefix] : undefined, finish = set && (Object.keys(set.is) as Finish[]).find((f) => within(set.is[f]!, n));
    if (!finish || moodByFoil(finish) === mood) continue;
    const by = own.get(prefix) ?? new Map<Mood, string[]>(); own.set(prefix, by.set(mood, [...(by.get(mood) ?? []), n]));
  }
  for (const [prefix, by] of own) foils[prefix].moods = Object.fromEntries([...by].map(([m, list]) => [m, rows(list)]));
  return foils;
}
export function foilAt(foils: Foils, key: string): Foil | undefined {
  const photo = /tcgplayer.*\/product\/(\d+)_/.exec(key)?.[1], [prefix, n] = photo ? [Object.keys(foils).find((p) => p.startsWith("tp.") && Object.values(foils[p].is).some((l) => within(l, photo))) ?? "", photo] : cut(key), set = Object.hasOwn(foils, prefix) ? foils[prefix] : undefined, finish = set && (Object.keys(set.is) as Finish[]).find((f) => within(set.is[f]!, n));
  return finish && { mood: MOODS.find((m) => set.moods?.[m] && within(set.moods[m]!, n)) ?? moodByFoil(finish), finish, pattern: set.pattern, reverse: set.reverse, box: set.boxes?.find(([list]) => within(list, n))?.[1] ?? set.box ?? LAST, frame: set.frames?.find(([list]) => within(list, n))?.[1], type: Number(Object.keys(set.type ?? {}).find((t) => within(set.type![t], n)) ?? -1) };
}
