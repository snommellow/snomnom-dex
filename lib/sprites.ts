import type { GameFacts } from "./gameFacts";
import type { Game } from "./games";
import newSets from "./sprite-sets.json";
import { formNumber } from "./places";
import type { PokemonSummary } from "./pokeapi";

// The pictures each game had, as kept at github.com/PokeAPI/sprites. Newest last.
export interface SpriteSet {
  key: string;
  gen: number;
  name: string;
  short: string;
  /** The games (lib/games.ts) it must be in: the folders also hold fan-made ones of whoever wasn't. */
  codes?: string[];
  still: string;
  /** Moving ones, where the still one has a better version. */
  moving?: string;
  /** Too big for a list: the small one from the game's menu stands in there. */
  icon?: string;
  /** Drawn in pixels. */
  pixels?: true;
  /** How much of its picture is empty. */
  zoom?: number;
  iconZoom?: number;
}

const V = "versions/generation-";
const KNOWN_SETS: SpriteSet[] = [
  { key: "rg", gen: 1, name: "Red & Green (Japan)", short: "Red & Green", codes: ["RB"], still: `${V}i/red-green-japan/*.png`, pixels: true },
  { key: "rb", gen: 1, name: "Red & Blue", short: "Red & Blue", codes: ["RB"], still: `${V}i/red-blue/transparent/*.png`, pixels: true, zoom: 1.65 },
  { key: "y", gen: 1, name: "Yellow", short: "Yellow", codes: ["RB"], still: `${V}i/yellow/transparent/*.png`, pixels: true, zoom: 1.65 },
  { key: "g", gen: 2, name: "Gold", short: "Gold", codes: ["GS"], still: `${V}ii/gold/transparent/*.png`, pixels: true },
  { key: "s", gen: 2, name: "Silver", short: "Silver", codes: ["GS"], still: `${V}ii/silver/transparent/*.png`, pixels: true },
  { key: "c", gen: 2, name: "Crystal", short: "Crystal", codes: ["GS"], still: `${V}ii/crystal/transparent/*.png`, moving: `${V}ii/crystal/animated/*.gif`, pixels: true },
  { key: "rs", gen: 3, name: "Ruby & Sapphire", short: "Ruby & Sapphire", codes: ["RS"], still: `${V}iii/ruby-sapphire/*.png`, pixels: true },
  { key: "e", gen: 3, name: "Emerald", short: "Emerald", codes: ["RS"], still: `${V}iii/emerald/*.png`, pixels: true },
  { key: "frlg", gen: 3, name: "FireRed & LeafGreen", short: "FireRed & LeafGreen", codes: ["FRLG"], still: `${V}iii/firered-leafgreen/*.png`, pixels: true },
  { key: "dp", gen: 4, name: "Diamond & Pearl", short: "Diamond & Pearl", codes: ["DP"], still: `${V}iv/diamond-pearl/*.png`, pixels: true },
  { key: "pt", gen: 4, name: "Platinum", short: "Platinum", codes: ["Pt"], still: `${V}iv/platinum/*.png`, pixels: true },
  { key: "hgss", gen: 4, name: "HeartGold & SoulSilver", short: "HeartGold & SoulSilver", codes: ["HGSS"], still: `${V}iv/heartgold-soulsilver/*.png`, pixels: true },
  { key: "bw", gen: 5, name: "Black & White", short: "Black & White", codes: ["BW", "B2W2"], still: `${V}v/black-white/*.png`, moving: `${V}v/black-white/animated/*.gif`, pixels: true },
  { key: "xy", gen: 6, name: "X & Y", short: "X & Y", codes: ["XY"], still: `${V}vi/x-y/*.png`, pixels: true },
  { key: "oras", gen: 6, name: "Omega Ruby & Alpha Sapphire", short: "Omega & Alpha", codes: ["ORAS"], still: `${V}vi/omega-ruby-alpha-sapphire/*.png`, pixels: true },
  { key: "usum", gen: 7, name: "Ultra Sun & Ultra Moon", short: "Ultra Sun & Moon", codes: ["SM", "USUM"], still: `${V}vii/ultra-sun-ultra-moon/*.gif`, icon: `${V}vii/icons/*.png`, iconZoom: 1.5, pixels: true },
  { key: "lgpe", gen: 7, name: "Let's Go!", short: "Let's Go!", codes: ["LGPE"], still: `${V}vii/lets-go-pikachu-lets-go-eevee/*.gif`, icon: `${V}vii/lets-go-pikachu-lets-go-eevee/icons/*.png`, iconZoom: 1.5 },
  { key: "swsh", gen: 8, name: "Sword & Shield", short: "Sword & Shield", codes: ["SwSh"], still: `${V}viii/sword-shield/*.webp`, icon: `${V}viii/sword-shield/icons/*.png`, iconZoom: 1.5, zoom: 1.2 },
  { key: "bdsp", gen: 8, name: "Brilliant Diamond & Shining Pearl", short: "Brilliant & Shining", codes: ["BDSP"], still: `${V}viii/brilliant-diamond-shining-pearl/*.webp`, icon: `${V}viii/brilliant-diamond-shining-pearl/icons/*.png`, zoom: 1.2 },
  { key: "pla", gen: 8, name: "Legends: Arceus", short: "Legends: Arceus", codes: ["PLA"], still: `${V}viii/legends-arceus/*.webp`, icon: `${V}viii/legends-arceus/icons/*.png`, zoom: 1.2 },
  { key: "sv", gen: 9, name: "Scarlet & Violet", short: "Scarlet & Violet", codes: ["SV"], still: `${V}ix/scarlet-violet/*.webp`, icon: `${V}ix/scarlet-violet/icons/*.png`, zoom: 1.2 },
  { key: "za", gen: 9, name: "Legends: Z-A", short: "Legends: Z‑A", codes: ["ZA"], still: `${V}ix/legends-za/*.webp`, icon: `${V}ix/legends-za/icons/*.png`, zoom: 1.2 },
  { key: "ch", gen: 9, name: "Champions", short: "Champions", still: `${V}ix/champions/*.webp`, icon: `${V}ix/champions/icons/*.png`, zoom: 1.2 },
];
// And the newer games', as scripts/generate-sprites.ts found them.
export const SPRITE_SETS: SpriteSet[] = [...KNOWN_SETS, ...(newSets as SpriteSet[]).filter((n) => !KNOWN_SETS.some((s) => s.still === n.still))];

/** The set of a game nobody has added by hand: the first of its folders that has pictures in it. */
export function setFor(game: Game, files: Iterable<string>): SpriteSet | null {
  const kinds = new Map<string, number>(), icons = new Set<string>();
  for (const f of files) {
    const [, folder, icon, kind] = f.match(/^(versions\/generation-[a-z]+\/([a-z0-9-]+))\/(icons\/)?\d+\.(png|webp|gif)$/)?.filter((_, i) => i !== 2) ?? [];
    if (!folder || !game.groups.some((g) => folder.endsWith(`/${g}`))) continue;
    if (icon) icons.add(`${folder}/icons/*.${kind}`); else kinds.set(`${folder}/*.${kind}`, (kinds.get(`${folder}/*.${kind}`) ?? 0) + 1);
  }
  const [still] = [...kinds].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!still) return null;
  const icon = [...icons].find((i) => i.startsWith(still.slice(0, still.indexOf("*"))));
  return { key: game.code.toLowerCase(), gen: game.gen, name: game.name, short: game.name, codes: [game.code], still, ...(icon ? { icon } : {}), zoom: 1.2 };
}

/** Which side of whom: each adds its bit. */
export const BACK = 1, SHINY = 2, FEMALE = 4;
const FOLDER = (view: number) => `${view & BACK ? "back/" : ""}${view & SHINY ? "shiny/" : ""}${view & FEMALE ? "female/" : ""}`;
/** Where a picture is, under sprites/pokemon. */
export const spritePath = (pattern: string, view: number, who: string) => pattern.replace("*", FOLDER(view) + who);

/** The views there are of one Pokémon in one set: 8 bits for the still ones, 8 for the moving ones, then whether it has an icon. */
export const viewsIn = (set: SpriteSet, who: string, files: Set<string>) => {
  let bits = 0;
  for (let view = 0; view < 8; view++) {
    if (files.has(spritePath(set.still, view, who))) bits |= 1 << view;
    if (set.moving && files.has(spritePath(set.moving, view, who))) bits |= 1 << (view + 8);
  }
  return bits && set.icon && files.has(spritePath(set.icon, 0, who)) ? bits | 1 << 16 : bits;
};
export const hasView = (bits: number, view: number) => !!((bits | bits >> 8) & 1 << view);
export const hasIcon = (bits: number) => !!(bits & 1 << 16);

const ROOT = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
export const spriteUrl = (set: SpriteSet, bits: number, view: number, who: string) =>
  ROOT + spritePath(set.moving && bits & 1 << (view + 8) ? set.moving : set.still, view, who);
export const iconUrl = (set: SpriteSet, who: string) => ROOT + spritePath(set.icon!, 0, who);

// The two whose artwork is filed under the standard form's number.
const NUMBERS: Record<string, string> = { "zacian-crowned": "10188", "zamazenta-crowned": "10189" };
/** The name its pictures are filed under. */
export function spriteName(p: Pick<PokemonSummary, "id" | "name">, form?: { slug: string; artworkUrl?: string | null }): string {
  if (!form) return String(p.id);
  if (NUMBERS[form.slug]) return NUMBERS[form.slug];
  const number = formNumber(form.artworkUrl, p.id);
  return number === p.id ? `${p.id}${form.slug.slice(form.slug.indexOf("-"))}` : String(number);
}

export interface Sprites { who: string; sets: Record<string, number> }

/** By form slug ("" is the Pokémon itself): the sets it is in, as long as it was in those games. */
export function spritesOf(p: PokemonSummary, all: Record<string, Record<string, number>>, games: Record<string, Record<string, GameFacts>>): Record<string, Sprites> {
  return Object.fromEntries([undefined, ...p.altForms].flatMap((form) => {
    const who = spriteName(p, form), slug = form?.slug ?? "";
    const sets = Object.entries(all[who] ?? {}).filter(([key]) => {
      const codes = SPRITE_SETS.find((s) => s.key === key)?.codes;
      return !codes || codes.some((c) => games[slug]?.[c]);
    });
    return sets.length ? [[slug, { who, sets: Object.fromEntries(sets) }]] : [];
  }));
}
