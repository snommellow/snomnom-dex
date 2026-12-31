// The Pokédex of each game: who is in it, under which number, and which of their forms are in that game.
import data from "./game-dexes.json";
import series from "./new-series.json";
import type { PokemonSummary } from "./pokeapi";
import type { NewSeries } from "./series";

export interface DexPart {
  // Its name in PokeAPI, and here.
  list: string;
  name: string;
  // One of the regions in regionMaps, and which part of its map the banner shows, in percent from the top.
  map: string;
  view: number;
  // Who stands on its banner.
  hosts: number[];
}
export interface GameDex {
  code: string;
  games: string;
  // Who stands for it in the list: the Pokémon on the box, the first one where there are two, as the form it has there.
  // The number of its picture in Pokémon HOME. Spin-offs have no box, so theirs come from the official art.
  face: number;
  // The games in PokeAPI that decide which forms it has.
  groups: string[];
  // The colours of its boxes: the wall and banner, and the stripe across it.
  color: string;
  second: string;
  parts: DexPart[];
  // The spin-offs: numbered and shelved like the National Dex.
  national?: true;
}

const one = (list: string, name: string, map: string, view: number, ...hosts: number[]): DexPart[] => [{ list, name, map, view, hosts }];

const KNOWN_DEXES: GameDex[] = [
  { code: "RB", games: "Red, Blue and Yellow", face: 6, groups: ["red-blue", "yellow"], color: "#b3262b", second: "#3f74cf", parts: one("kanto", "Kanto", "Kanto", 45, 6, 9, 25) },
  { code: "GS", games: "Gold, Silver and Crystal", face: 250, groups: ["gold-silver", "crystal"], color: "#96690a", second: "#c3cbd6", parts: one("original-johto", "Johto", "Johto", 45, 250, 249, 245) },
  { code: "RS", games: "Ruby, Sapphire and Emerald", face: 383, groups: ["ruby-sapphire", "emerald"], color: "#a51d35", second: "#2f6fd0", parts: one("hoenn", "Hoenn", "Hoenn", 30, 383, 382, 384) },
  { code: "DP", games: "Diamond and Pearl", face: 483, groups: ["diamond-pearl"], color: "#2c6da3", second: "#e3a3bf", parts: one("original-sinnoh", "Sinnoh", "Sinnoh", 45, 483, 484, 490) },
  { code: "Pt", games: "Platinum", face: 10007, groups: ["platinum"], color: "#565a6b", second: "#d8b84a", parts: one("extended-sinnoh", "Sinnoh", "Sinnoh", 45, 487, 483, 484) },
  { code: "HGSS", games: "HeartGold and SoulSilver", face: 250, groups: ["heartgold-soulsilver"], color: "#a35c12", second: "#c9d2de", parts: one("updated-johto", "Johto", "Johto", 45, 250, 249, 251) },
  { code: "BW", games: "Black and White", face: 643, groups: ["black-white"], color: "#33343d", second: "#f4f4f6", parts: one("original-unova", "Unova", "Unova", 55, 643, 644, 494) },
  { code: "B2W2", games: "Black 2 and White 2", face: 10022, groups: ["black-2-white-2"], color: "#1d3f66", second: "#e26a52", parts: one("updated-unova", "Unova", "Unova", 55, 646, 643, 644) },
  { code: "XY", games: "X and Y", face: 716, groups: ["x-y"], color: "#1f5a9e", second: "#e0455c", parts: [
    { list: "kalos-central", name: "Central Kalos", map: "Kalos", view: 42, hosts: [650, 653, 656] },
    { list: "kalos-coastal", name: "Coastal Kalos", map: "Kalos", view: 42, hosts: [131, 144, 146] },
    { list: "kalos-mountain", name: "Mountain Kalos", map: "Kalos", view: 42, hosts: [716, 717, 718] },
  ] },
  { code: "ORAS", games: "Omega Ruby and Alpha Sapphire", face: 10078, groups: ["omega-ruby-alpha-sapphire"], color: "#a8341f", second: "#3d8fe0", parts: one("updated-hoenn", "Hoenn", "Hoenn", 30, 383, 382, 384) },
  { code: "SM", games: "Sun and Moon", face: 791, groups: ["sun-moon"], color: "#b8541c", second: "#5b62c9", parts: one("original-alola", "Alola", "Alola", 30, 791, 792, 789) },
  { code: "USUM", games: "Ultra Sun and Ultra Moon", face: 10155, groups: ["ultra-sun-ultra-moon"], color: "#5b3a94", second: "#f0953a", parts: one("updated-alola", "Alola", "Alola", 30, 800, 791, 792) },
  { code: "LGPE", games: "Let's Go, Pikachu! and Eevee!", face: 25, groups: ["lets-go-pikachu-lets-go-eevee"], color: "#8f6212", second: "#ffd84a", parts: one("letsgo-kanto", "Kanto", "Kanto", 45, 25, 133, 150) },
  { code: "SwSh", games: "Sword and Shield", face: 10188, groups: ["sword-shield"], color: "#1477a3", second: "#e0365f", parts: [
    { list: "galar", name: "Galar", map: "Galar", view: 42, hosts: [888, 889, 890] },
    { list: "isle-of-armor", name: "Isle of Armor", map: "Isle of Armor", view: 50, hosts: [892, 891, 893] },
    { list: "crown-tundra", name: "Crown Tundra", map: "Crown Tundra", view: 50, hosts: [898, 896, 897] },
  ] },
  { code: "PLA", games: "Legends: Arceus", face: 493, groups: ["legends-arceus"], color: "#3f5748", second: "#d9b85c", parts: one("hisui", "Hisui", "Hisui", 50, 493, 483, 484) },
  { code: "SV", games: "Scarlet and Violet", face: 1007, groups: ["scarlet-violet"], color: "#a8301f", second: "#9560d6", parts: [
    { list: "paldea", name: "Paldea", map: "Paldea", view: 52, hosts: [1007, 1008, 906] },
    { list: "kitakami", name: "Kitakami", map: "Kitakami", view: 45, hosts: [1017, 1014, 1016] },
    { list: "blueberry", name: "Blueberry", map: "Terarium", view: 50, hosts: [1024, 1018, 1019] },
  ] },
  { code: "ZA", games: "Legends: Z-A", face: 718, groups: ["legends-za", "mega-dimension"], color: "#1c6e4c", second: "#8ee06b", parts: [
    { list: "lumiose-city", name: "Lumiose City", map: "Kalos", view: 42, hosts: [718, 716, 717] },
    { list: "hyperspace", name: "Hyperspace", map: "Kalos", view: 42, hosts: [383, 382, 384] },
  ] },
  { code: "Champ", games: "Pokémon Champions", face: 282, groups: [], color: "#27315f", second: "#e8b93a", parts: one("champions", "Pokémon Champions", "Paldea", 45, 6, 448, 149), national: true },
  { code: "GO", games: "Pokémon GO", face: 25, groups: [], color: "#1d6fb8", second: "#ffcf3a", parts: one("go", "Pokémon GO", "Kanto", 45, 808, 25, 999), national: true },
  { code: "Sleep", games: "Pokémon Sleep", face: 143, groups: [], color: "#3c4aa0", second: "#ffe08a", parts: one("sleep", "Pokémon Sleep", "Kanto", 45, 25, 1, 175), national: true },
];

const { games, more } = series as unknown as NewSeries, OWN = KNOWN_DEXES.filter((d) => !d.national);
// Each game's, then what has come out since, then the spin-offs.
export const GAME_DEXES: GameDex[] = [
  ...OWN.map((d) => (more[d.code] ? { ...d, groups: [...new Set([...d.groups, ...more[d.code].groups])], parts: [...d.parts, ...more[d.code].parts.filter((p) => !d.parts.some((q) => q.list === p.list))] } : d)),
  ...games.filter((g) => g.parts.length && !OWN.some((d) => d.groups.includes(g.groups[0]))).map(({ code, title, face, groups, color, second, parts }): GameDex => ({ code, games: title, face, groups, color, second, parts })),
  ...KNOWN_DEXES.filter((d) => d.national),
];

const { lists, forms } = data as { lists: Record<string, { from: number | null; ids: number[] }>; forms: Record<string, string[]> };

export const dexSize = (part: DexPart) => lists[part.list].ids.filter(Boolean).length;

/** The number each Pokémon has there. Unova counts from 0, for Victini; the spin-offs keep the national ones. */
export function dexNumbers(part: DexPart): Map<number, number> {
  const { from, ids } = lists[part.list];
  // An open number is 0.
  return new Map(ids.flatMap((id, i) => (id ? [[id, from === null ? id : from + i]] : [])));
}

/** Its Pokémon in its own order, each with only the forms that are in that game. */
export function dexPokemon(all: PokemonSummary[], dex: GameDex, part: DexPart): PokemonSummary[] {
  const byId = new Map(all.map((p) => [p.id, p]));
  return lists[part.list].ids.flatMap((id) => byId.has(id) ? [inGame(byId.get(id)!, dex)] : []);
}
function inGame(p: PokemonSummary, dex: GameDex): PokemonSummary {
  const altForms = p.altForms.filter((f) => forms[f.slug]?.includes(dex.code));
  return altForms.length === p.altForms.length ? p : { ...p, altForms };
}
/** Everyone in any of its parts: a family can be spread over them. */
export function dexFamily(all: PokemonSummary[], dex: GameDex): PokemonSummary[] {
  const ids = new Set(dex.parts.flatMap((part) => lists[part.list].ids));
  return all.filter((p) => ids.has(p.id)).map((p) => inGame(p, dex));
}

// Remembered as "SwSh 1": the game, and which of its parts.
export function dexFrom(choice: string): { dex: GameDex; part: DexPart } | null {
  const [code, n = "0"] = choice.split(" ");
  const dex = GAME_DEXES.find((d) => d.code === code);
  return dex ? { dex, part: dex.parts[Number(n)] ?? dex.parts[0] } : null;
}
