// What the Types app knows: who is of which type, and how one type does against one or two others.
import { timesOn, typesIn } from "./typeChart";
import type { Scene } from "./places";

export interface Fighter { id: number; /** The number its pictures and its cry go by. */ look: number; /** Of a form with types of its own. */ slug?: string; name: string; types: string[]; /** All its stats together. */ might: number; flies?: boolean }

/** In the order of the newest games. One that is new there comes after them. */
const ORDER = ["normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"];
const place = (t: string) => (ORDER.indexOf(t) + 1 || 99);
export const inOrder = (types: string[]) => types.toSorted((a, b) => place(a) - place(b));

/** Who stands for a type on its tab. */
const FACES: Record<string, number> = { normal: 143, fire: 4, water: 7, grass: 1, electric: 25, ice: 582, fighting: 68, poison: 109, ground: 50, flying: 16, psychic: 65, bug: 10, rock: 185, ghost: 94, dragon: 147, dark: 197, steel: 208, fairy: 35 };
export const faceOf = (type: string, all: Fighter[]): number => FACES[type] ?? all.find((f) => f.types[0] === type)?.look ?? 132;

/** The field of X & Y, Omega Ruby and Alpha Sapphire they meet on. */
const FIELDS: Record<string, Scene> = { normal: "aquacordetown", fire: "earthycave", water: "leaderwallace", grass: "meadow", electric: "city", ice: "icecave", fighting: "library", poison: "dampcave", ground: "orasdesert", flying: "skypillar", psychic: "darkmeadow", bug: "forest", rock: "desert", ghost: "darkcity", dragon: "elite4drake", dark: "darkcity", steel: "city", fairy: "darkmeadow" };
export const fieldOf = (type: string): Scene => FIELDS[type] ?? "meadow";

const same = (a: string[], b: string[]) => a.length === b.length && a.every((t) => b.includes(t));
/** Everybody of one type, or of exactly these two. */
export const allOf = (types: string[], all: Fighter[]) => all.filter((f) => (types.length > 1 ? same(f.types, types) : f.types.includes(types[0])));
/** Who may come out for these types: only who is of nothing else, and not the smallest. */
export function teamOf(types: string[], all: Fighter[]): Fighter[] {
  const pure = all.filter((f) => same(f.types, types)), team = pure.length ? pure : types.length > 1 ? [] : all.filter((f) => f.types.includes(types[0]));
  return team.toSorted((a, b) => b.might - a.might).slice(0, Math.max(5, Math.ceil(team.length * .45)));
}

/** What flies over when a type attacks: the pictures of the battles on Pokémon Showdown. */
const THROWN: Record<string, string> = { normal: "foot", fire: "fireball", water: "waterwisp", grass: "leaf1", electric: "lightning", ice: "icicle", fighting: "fist1", poison: "poisonwisp", ground: "mudwisp", flying: "feather", psychic: "mistball", bug: "web", rock: "rock1", ghost: "shadowball", dragon: "bluefireball", dark: "blackwisp", steel: "gear", fairy: "heart" };
export const thrownUrl = (type: string) => `https://play.pokemonshowdown.com/fx/${THROWN[type] ?? "wisp"}.png`;

export interface Hit { /** The one it is about. */ type: string; /** What it is hit with. */ by: string; times: number }
/** What every type does to these. */
export const taken = (types: string[], gen: number): Hit[] => inOrder(typesIn(gen)).map((t) => ({ type: t, by: t, times: timesOn(t, types, gen) }));
/** The best these can do to every type. */
export const dealt = (types: string[], gen: number): Hit[] => inOrder(typesIn(gen)).map((t) => types.map((by) => ({ type: t, by, times: timesOn(by, [t], gen) })).reduce((a, b) => (b.times > a.times ? b : a)));

/** What the games write under it. */
export function verdict(times: number, target: string): string {
  if (!times) return `It doesn’t affect ${target}…`;
  return times > 1 ? "It’s super effective!" : times < 1 ? "It’s not very effective…" : "It hits as hard as any other.";
}
/** What is left of its health. */
export const leftOf = (times: number) => Math.max(.06, 1 - times * .29);
/** The games the rules changed with. */
export const RULES: { gen: number; name: string }[] = [{ gen: 9, name: "Today" }, { gen: 5, name: "Gold to Black 2" }, { gen: 1, name: "Red & Blue" }];
/** As the rules of `gen`, or of today when one of these wasn’t there yet. */
export const rulesFor = (gen: number, types: string[]) => (types.every((t) => typesIn(gen).includes(t)) ? gen : RULES[0].gen);
/** ×2, ×½ and so on. */
export const timesText = (n: number) => `×${n === .5 ? "½" : n === .25 ? "¼" : n}`;
