// The Weight Check and Height Check of the Diamond & Pearl Pokédex. The scale tips the way it does
// in Pokémon Platinum.
import { gameOf } from "./games";

export interface Player { name: string; image: string }
export type Side = "boy" | "girl";

const art = (path: string) => `https://www.pokepedia.fr/images/${path}`;

// The two players to choose from in each region's games.
const PLAYERS: Record<string, Record<Side, Player>> = {
  Kanto: {
    boy: { name: "Red", image: art("7/7a/Red-RFVF.png") },
    girl: { name: "Leaf", image: art("thumb/e/eb/Leaf-RFVF.png/250px-Leaf-RFVF.png") },
  },
  Johto: {
    boy: { name: "Ethan", image: art("thumb/f/f5/Luth-HGSS.png/250px-Luth-HGSS.png") },
    girl: { name: "Lyra", image: art("thumb/8/8d/C%C3%A9lesta-HGSS.png/250px-C%C3%A9lesta-HGSS.png") },
  },
  Hoenn: {
    boy: { name: "Brendan", image: art("thumb/f/fb/Brice-ROSA.png/250px-Brice-ROSA.png") },
    girl: { name: "May", image: art("thumb/3/37/Flora-ROSA.png/330px-Flora-ROSA.png") },
  },
  Sinnoh: {
    boy: { name: "Lucas", image: art("thumb/b/b9/Louka-DEPS.png/250px-Louka-DEPS.png") },
    girl: { name: "Dawn", image: art("thumb/9/97/Aurore-DEPS.png/250px-Aurore-DEPS.png") },
  },
  Unova: {
    boy: { name: "Hilbert", image: art("thumb/2/23/Ludwig-NB.png/250px-Ludwig-NB.png") },
    girl: { name: "Hilda", image: art("thumb/7/70/Ludvina-NB.png/250px-Ludvina-NB.png") },
  },
  Kalos: {
    boy: { name: "Calem", image: art("thumb/6/66/Kalem-XY.png/250px-Kalem-XY.png") },
    girl: { name: "Serena", image: art("thumb/7/72/Serena-XY.png/250px-Serena-XY.png") },
  },
  Alola: {
    boy: { name: "Elio", image: art("thumb/3/3e/Elio-SL.png/250px-Elio-SL.png") },
    girl: { name: "Selene", image: art("thumb/d/df/Selene-SL.png/250px-Selene-SL.png") },
  },
  Galar: {
    boy: { name: "Victor", image: art("thumb/3/39/Victor-EB.png/250px-Victor-EB.png") },
    girl: { name: "Gloria", image: art("thumb/3/3f/Gloria-EB.png/250px-Gloria-EB.png") },
  },
  Hisui: {
    boy: { name: "Rei", image: art("thumb/1/16/Aurel-LPA.png/250px-Aurel-LPA.png") },
    girl: { name: "Akari", image: art("thumb/c/c1/Lucia-LPA.png/250px-Lucia-LPA.png") },
  },
  Paldea: {
    boy: { name: "Florian", image: art("thumb/f/f8/Florian_%28%C3%89carlate%29-EV.png/250px-Florian_%28%C3%89carlate%29-EV.png") },
    girl: { name: "Juliana", image: art("thumb/5/53/Juliana_%28%C3%89carlate%29-EV.png/250px-Juliana_%28%C3%89carlate%29-EV.png") },
  },
};

// Games with players of their own, in a region that already had some.
const OTHERS: Record<string, Record<Side, Player> & { region: string }> = {
  B2W2: {
    region: "Unova",
    boy: { name: "Nate", image: art("thumb/0/0a/M%C3%A9lis-N2B2.png/250px-M%C3%A9lis-N2B2.png") },
    girl: { name: "Rosa", image: art("thumb/0/01/%C3%89cho-N2B2.png/250px-%C3%89cho-N2B2.png") },
  },
  LGPE: {
    region: "Kanto",
    boy: { name: "Chase", image: art("thumb/b/bb/Chase-LGPE.png/250px-Chase-LGPE.png") },
    girl: { name: "Elaine", image: art("thumb/4/47/Elaine-LGPE.png/250px-Elaine-LGPE.png") },
  },
  ZA: {
    region: "Kalos",
    boy: { name: "Paxton", image: art("thumb/0/03/Paxton-LPZA.png/250px-Paxton-LPZA.png") },
    girl: { name: "Harmony", image: art("thumb/6/63/Harmony-LPZA.png/250px-Harmony-LPZA.png") },
  },
};

export const allPlayers = () => [...Object.entries(PLAYERS), ...Object.values(OTHERS).map((o) => [o.region, o] as const)]
  .flatMap(([region, { boy, girl }]) => [boy, girl].map((p) => ({ ...p, region })));

// Where the trainers of a game are from, as the list of trainers has it. Null for everyone.
export function trainersIn(game?: string): string[] | null {
  const regions = gameOf(game)?.regions;
  if (!regions) return null;
  return regions.filter((r) => PLAYERS[r]);
}

// "Route 3, Kanto" -> Red and Leaf. In the Pokédex of one game: that game's own. Kitakami is visited by the players from Paldea.
export function playersOf(place?: string, game?: string): Record<Side, Player> {
  if (game && OTHERS[game]) return OTHERS[game];
  const region = gameOf(game)?.regions[0] ?? place?.split(", ").pop() ?? "";
  return PLAYERS[region] ?? (region === "Kitakami" ? PLAYERS.Paldea : PLAYERS.Kanto);
}

// What Platinum has its two players weigh and measure, until someone fills in their own.
export const PLAYER_SIZE: Record<Side, { kg: number; cm: number }> = { boy: { kg: 38, cm: 142 }, girl: { kg: 34, cm: 137 } };

// Steps as in Platinum: a few kilos show, and from eight the plank is all the way down.
const TIPS: [number, number][] = [[0, 0], [1, 4], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [Infinity, 15]];
// How hard the lighter one is thrown: more for a bigger difference, and more again for a lighter body.
// Next to a Charizard you only hop, where a Snom goes up into the sky.
const THROWS = [70, 250, 600, 1100];

// Positive when the right side is heavier.
export function tip(leftKg: number, rightKg: number): { angle: number; toss: number } {
  const gap = Math.round((rightKg - leftKg) * 10) / 10;
  const [, angle] = TIPS.find(([upTo]) => Math.abs(gap) <= upTo)!;
  const force = Math.abs(gap) * Math.sqrt(Math.max(leftKg, rightKg) / Math.min(leftKg, rightKg));
  return { angle: gap < 0 ? -angle : angle, toss: THROWS.filter((least) => force >= least).length };
}

// How far the lighter one flies, in words.
const FLIGHTS = ["", "bounced into the air", "thrown high into the sky", "launched into space", "blasted right out of this world"];
export function flight(name: string, toss: number): string | undefined {
  return toss ? `${name} ${name === "You" ? "get" : "gets"} ${FLIGHTS[toss]}!` : undefined;
}

export const kg = (n: number) => `${n.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`;
export const metres = (n: number) => `${Number(n.toFixed(2)).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} m`;

// "Snorlax is 422.0 kg heavier" and, once it means something, "About 12 times as heavy as Lucas".
export function verdict(kind: "weight" | "height", left: { name: string; size?: number }, right: { name: string; size?: number }): string[] {
  const [more, same, times, unit] = kind === "weight" ? ["heavier", "weigh the same", "heavy", kg] as const : ["taller", "are the same height", "tall", metres] as const;
  const unknown = [left, right].find((s) => !s.size);
  if (unknown) return [`Nobody knows ${unknown.name}'s ${kind}`];
  const gap = Math.round((right.size! - left.size!) * 100) / 100;
  if (!gap) return [`${left.name} and ${right.name} ${same}`];
  const [big, small] = gap > 0 ? [right, left] : [left, right];
  const ratio = big.size! / small.size!;
  // "You" is the one name that needs its own grammar.
  const first = `${big.name} ${big.name === "You" ? "are" : "is"} ${unit(Math.abs(gap))} ${more}`;
  if (ratio < 1.5) return [first];
  const n = ratio < 10 ? Number(ratio.toFixed(1)) : Math.round(ratio);
  return [first, `About ${n.toLocaleString("en-US")} times as ${times} as ${small.name === "You" ? "you" : small.name}`];
}
