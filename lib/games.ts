import series from "./new-series.json";
import type { NewSeries } from "./series";

// The main games, oldest first: what each one says about a Pokémon (lib/game-facts.json) and where it lives there
// (lib/habitats.json) is kept by these codes. The ones with their own Pokédex share its code in gameDexes.ts.
export interface Game {
  code: string;
  gen: number;
  name: string;
  // In PokeAPI: whose moves it has, the first that knows the Pokémon, and whose Pokédex it quotes.
  groups: string[];
  versions: string[];
  // Where it is set, on the maps.
  regions: string[];
  // What it doesn't have.
  lacks?: ("eggs" | "abilities")[];
}

export const KNOWN_GAMES: Game[] = [
  { code: "RB", gen: 1, name: "Red & Blue", groups: ["red-blue", "yellow"], versions: ["red", "blue", "yellow"], regions: ["Kanto"], lacks: ["eggs", "abilities"] },
  { code: "GS", gen: 2, name: "Gold & Silver", groups: ["gold-silver", "crystal"], versions: ["gold", "silver", "crystal"], regions: ["Johto", "Kanto"], lacks: ["abilities"] },
  { code: "RS", gen: 3, name: "Ruby & Sapphire", groups: ["ruby-sapphire", "emerald"], versions: ["ruby", "sapphire", "emerald"], regions: ["Hoenn"] },
  { code: "FRLG", gen: 3, name: "FireRed & LeafGreen", groups: ["firered-leafgreen"], versions: ["firered", "leafgreen"], regions: ["Kanto"] },
  { code: "DP", gen: 4, name: "Diamond & Pearl", groups: ["diamond-pearl"], versions: ["diamond", "pearl"], regions: ["Sinnoh"] },
  { code: "Pt", gen: 4, name: "Platinum", groups: ["platinum"], versions: ["platinum"], regions: ["Sinnoh"] },
  { code: "HGSS", gen: 4, name: "HeartGold & SoulSilver", groups: ["heartgold-soulsilver"], versions: ["heartgold", "soulsilver"], regions: ["Johto", "Kanto"] },
  { code: "BW", gen: 5, name: "Black & White", groups: ["black-white"], versions: ["black", "white"], regions: ["Unova"] },
  { code: "B2W2", gen: 5, name: "Black 2 & White 2", groups: ["black-2-white-2"], versions: ["black-2", "white-2"], regions: ["Unova"] },
  { code: "XY", gen: 6, name: "X & Y", groups: ["x-y"], versions: ["x", "y"], regions: ["Kalos"] },
  { code: "ORAS", gen: 6, name: "Omega Ruby & Alpha Sapphire", groups: ["omega-ruby-alpha-sapphire"], versions: ["omega-ruby", "alpha-sapphire"], regions: ["Hoenn"] },
  { code: "SM", gen: 7, name: "Sun & Moon", groups: ["sun-moon"], versions: ["sun", "moon"], regions: ["Alola"] },
  { code: "USUM", gen: 7, name: "Ultra Sun & Ultra Moon", groups: ["ultra-sun-ultra-moon"], versions: ["ultra-sun", "ultra-moon"], regions: ["Alola"] },
  { code: "LGPE", gen: 7, name: "Let's Go!", groups: ["lets-go-pikachu-lets-go-eevee"], versions: ["lets-go-pikachu", "lets-go-eevee"], regions: ["Kanto"], lacks: ["eggs", "abilities"] },
  { code: "SwSh", gen: 8, name: "Sword & Shield", groups: ["sword-shield", "the-isle-of-armor", "the-crown-tundra"], versions: ["sword", "shield"], regions: ["Galar", "Isle of Armor", "Crown Tundra"] },
  { code: "BDSP", gen: 8, name: "Brilliant Diamond & Shining Pearl", groups: ["brilliant-diamond-shining-pearl"], versions: ["brilliant-diamond", "shining-pearl"], regions: ["Sinnoh"] },
  { code: "PLA", gen: 8, name: "Legends: Arceus", groups: ["legends-arceus"], versions: ["legends-arceus"], regions: ["Hisui"], lacks: ["eggs", "abilities"] },
  { code: "SV", gen: 9, name: "Scarlet & Violet", groups: ["scarlet-violet", "the-teal-mask", "the-indigo-disk"], versions: ["scarlet", "violet"], regions: ["Paldea", "Kitakami", "Terarium"] },
  { code: "ZA", gen: 9, name: "Legends: Z-A", groups: ["legends-za", "mega-dimension"], versions: ["legends-za"], regions: ["Kalos"], lacks: ["eggs", "abilities"] },
];
// The rest PokeAPI has: side stories, Japan's own first ones, and Champions, which has a Pokédex of its own.
export const SIDE_GAMES = ["colosseum", "xd", "red-green-japan", "blue-japan", "champions"];
const { games, more } = series as unknown as NewSeries;
// And whatever has come out since, always at the end: a game is known by its place in here (see bitOf).
export const GAMES: Game[] = [
  ...KNOWN_GAMES.map((g) => (more[g.code] ? { ...g, groups: [...new Set([...g.groups, ...more[g.code].groups])] } : g)),
  ...games.filter((n) => !KNOWN_GAMES.some((g) => g.groups.includes(n.groups[0]))).map(({ code, gen, name, groups, versions, regions }) => ({ code, gen, name, groups, versions, regions })),
];

export const gameOf = (code: string | null | undefined) => GAMES.find((g) => g.code === code);
/** A set of games as one number. */
export const bitOf = (code: string) => 1 << GAMES.findIndex((g) => g.code === code);
