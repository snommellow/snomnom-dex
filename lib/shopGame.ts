import { DEX_REGIONS } from "./dexRegions";
import { GAMES } from "./games";

// The game that was out when a set was: its shop looks like it. Until the games had models it stands in one of their towns, as it was drawn
// for them, with the Pokémon as it was then.
export type Era = "gb" | "gbc" | "gba" | "ds" | "now";
interface GameShop { code: string; gen: number; /** From when the sets are of its time. */ day: string; era: Era; /** Up to whom it has pictures. */ last: number; /** Where those are, in PokeAPI's sprites. */ sprites: string; /** Pokémon newer or older than its own: from there. */ others?: string }
const V = "versions/generation-";
export const GAME_SHOPS: GameShop[] = [
  { code: "RB", gen: 1, day: "1996-01-01", era: "gb", last: 151, sprites: `${V}i/red-blue/transparent/*.png` },
  { code: "GS", gen: 2, day: "2000-12-01", era: "gbc", last: 251, sprites: `${V}ii/crystal/transparent/*.png` },
  { code: "RS", gen: 3, day: "2003-06-01", era: "gba", last: 386, sprites: `${V}iii/emerald/*.png` },
  { code: "FRLG", gen: 3, day: "2004-08-30", era: "gba", last: 386, sprites: `${V}iii/firered-leafgreen/*.png`, others: `${V}iii/emerald/*.png` },
  { code: "RS", gen: 3, day: "2005-05-01", era: "gba", last: 386, sprites: `${V}iii/emerald/*.png` },
  { code: "DP", gen: 4, day: "2007-05-01", era: "ds", last: 493, sprites: `${V}iv/diamond-pearl/*.png` },
  { code: "Pt", gen: 4, day: "2009-02-01", era: "ds", last: 493, sprites: `${V}iv/platinum/*.png` },
  { code: "HGSS", gen: 4, day: "2010-02-01", era: "ds", last: 493, sprites: `${V}iv/heartgold-soulsilver/*.png` },
  { code: "BW", gen: 5, day: "2011-04-01", era: "ds", last: 649, sprites: `${V}v/black-white/animated/*.gif` },
  { code: "B2W2", gen: 5, day: "2012-10-01", era: "ds", last: 649, sprites: `${V}v/black-white/animated/*.gif` },
  { code: "", gen: 0, day: "2013-10-01", era: "now", last: 0, sprites: "" },
];
export const gameShop = (day?: string): GameShop => (day ? GAME_SHOPS.findLast((g) => day >= g.day) : undefined) ?? GAME_SHOPS.at(-1)!;
/** What the buttons look like while packs are opened: like those of that game, and of the newer ones too, which have no shop of their own here. The last one stays for all that come. */
const NEWER: [string, string, number][] = [["XY", "2013-10-01", 6], ["SM", "2017-02-01", 7], ["SWSH", "2020-02-01", 8], ["SV", "2023-03-01", 9], ["ZA", "2025-09-01", 9]];
/** Which generation was out then. After the last one here it goes by the newest Pokémon that are in the set. */
export function genOf(day: string | undefined, ids: number[] = []): number {
  const shop = gameShop(day);
  if (shop.gen) return shop.gen;
  const known = ((day ? NEWER.findLast((n) => day >= n[1]) : undefined) ?? NEWER.at(-1)!)[2], regions = DEX_REGIONS.filter((r) => r.name !== "Hisui");
  return known < NEWER.at(-1)![2] ? known : Math.max(known, ...ids.map((id) => regions.findIndex((r) => id >= r.from && id <= r.to) + 1));
}
/** The sets of the app look like the app. */
export function lookOf(day?: string, series?: string): { look: string; era: Era } {
  if (series === "tcgp") return { look: "TCGP", era: "now" };
  const { code, era } = gameShop(day);
  return { look: code || ((day ? NEWER.findLast((n) => day >= n[1]) : undefined) ?? NEWER.at(-1)!)[0], era };
}
/** The menus of a game that has none of its own here are like those of the closest one; one that comes later has the newest. */
const LIKE: Record<string, string> = { ORAS: "XY", USUM: "SM", LGPE: "SWSH", SwSh: "SWSH", BDSP: "SWSH", PLA: "SV" };
/** The same for a game by its code (lib/games.ts), as `data-look` and `data-dots`. */
export function lookOfGame(code: string): { "data-look": string; "data-dots"?: Era } {
  const shop = GAME_SHOPS.find((g) => g.code && g.code === code), look = shop?.code ?? LIKE[code] ?? (NEWER.some(([n]) => n === code) ? code : NEWER.at(-1)![0]);
  return { "data-look": look, ...(shop ? { "data-dots": shop.era } : {}) };
}
/** Every look there is, oldest first, as `data-look` and `data-dots`; the app comes last. */
export const LOOKS: { look: string; era: Era; name: string }[] = [
  ...new Map([...GAME_SHOPS.filter((g) => g.code).map((g) => [g.code, g.era] as const), ...NEWER.map(([n]) => [n, "now"] as const)]),
].map(([look, era]) => ({ look, era: era as Era, name: GAMES.find((g) => g.code.toUpperCase() === look.toUpperCase())?.name ?? look })).concat({ look: "TCGP", era: "now", name: "TCG Pocket" });
/** Platinum’s bag is the one of Diamond and Pearl. */
export const bagOf = <T extends { look: string }>(l: T): T => (l.look === "Pt" ? { ...l, look: "DP" } : l);
/** The bags one can pick: those, and of games no set of cards has to do with. Those never come by themselves. */
export const BAGS: typeof LOOKS = [
  { look: "SITE", era: "now", name: "Snomnom Dex" },
  ...LOOKS.slice(0, -1).filter((l) => l.look !== "Pt").map((l) => (l.look === "DP" ? { ...l, name: "Diamond, Pearl & Platinum" } : l)),
  ...([["BDSP", "now"], ["PLA", "now"], ["LGPE", "now"]] as const).map(([look, era]) => ({ look, era: era as Era, name: GAMES.find((g) => g.code === look)!.name })),
  { look: "GO", era: "now", name: "Pokémon GO" }, { look: "POKO", era: "now", name: "Pokopia" }, { look: "PMD", era: "ds", name: "Mystery Dungeon" }, { look: "COLO", era: "now", name: "Colosseum" }, { look: "TCGB", era: "gbc", name: "Trading Card Game" }, LOOKS.at(-1)!,
];
/** How a Pokémon can be drawn: as in each of the games that had their own pictures of it. */
export const DRAWN_IN: { code: string; name: string; shop: GameShop }[] = [...new Map(GAME_SHOPS.filter((g) => g.code && g.code !== "B2W2").map((g) => [g.code, g])).values()].map((shop) => ({ code: shop.code, name: GAMES.find((g) => g.code === shop.code)!.name, shop }));
/** The Pokémon as it was in that game; nothing for one that wasn't in it yet. */
export function oldSprite(shop: GameShop, id: number): string | undefined {
  if (!id || id > shop.last) return;
  const path = shop.others && id > 151 ? shop.others : shop.sprites;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${path.replace("*", String(id))}`;
}

/** A town or a road as the game has it: its picture dot for dot, and the colour that a Super Game Boy gave it. */
export interface GameMap { src: string; w: number; h: number; tint?: string }
/** Always the same one for a set, and another for the next. */
export function mapFor(maps: Record<string, GameMap[]> | undefined, day: string | undefined, nth: number): GameMap | undefined {
  const all = maps?.[gameShop(day).code];
  return all?.length ? all[nth % all.length] : undefined;
}
