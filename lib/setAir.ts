// What drifts around the open binder of a set: what its name speaks of, and then what surrounds the Pokémon it is about.
// By words, not by set, so that one that comes out tomorrow has its own too.
import { airOf } from "./signatures";
import { worldOf, type Shape } from "./typeWorlds";

const GOLD = ["#ffe27a", "#ffffff", "#c9a6ff"], GEM = ["#d3fbff", "#ffffff", "#ffd3e4"];
const WORDS: [RegExp, Shape | string, string[]?][] = [
  [/\b(fire|flash ?fire|flames?|blaz\w*|ablaze|burn\w*|flares?|inferno|magma)/i, "fire"],
  [/\b(jungle|forest|grove|leaf\w*|garden|meadow)/i, "grass"],
  [/\b(storm\w*|thunder\w*|volt\w*|sparks?|bolt|tempest)/i, "electric"],
  [/(\b(sea|seas|ocean\w*|tides?|aqua\w*|islands?|springs?|river)\b)/i, "water"],
  [/\b(frost\w*|ice|icy|freez\w*|chill\w*|snow\w*|winter)/i, "ice"],
  [/\b(phantom\w*|ghost\w*|spirit\w*|fable|lost|haunt\w*|phantasm\w*)/i, "ghost"],
  [/\b(dragons?|majesty)/i, "dragon"],
  [/\b(sky\w*|skies|winds?|wings?)\b/i, "flying"],
  [/\b(moons?|lunar|twilight|eclipse|night)/i, "moon", GOLD],
  [/\b(stars?|stellar|astral|celest\w*|cosmic|galax\w*|constell\w*)\b/i, "star", GOLD],
  [/\b(dimension\w*|extradimension\w*|space\w*|tempor\w*|paradox|rift|aura|delta|ultra)/i, "psychic"],
  [/\b(crystal|crown|diamond|platinum|gems?|treasures?|prism\w*|jewel)/i, "crystal", GEM],
  [/\b(fossil|ancient|origins?|primal)/i, "bone", ["#f3e6b4", "#ffffff", "#bda968"]],
  [/\b(plasma|steam|steel|gears?|machine)/i, "gear", ["#cfeaf5", "#ffffff", "#8fe3ff"]],
  [/\b(fists?|battle|clash|strikers?|strike|fight\w*|champion\w*|rivals?)/i, "fighting"],
  [/\b(dark\w*|shadows?|obsidian|black|rocket\w*|rebel|pitch)/i, "dark"],
];

export interface SetAir { shapes: Shape[]; colors: string[] }

/** `ids` are the Pokémon of its best cards, the one it is about first; `types` are by number. */
export function setAir(name: string, ids: number[], types: string[][]): SetAir {
  const told = WORDS.filter(([word]) => word.test(name)).slice(0, 2).map(([, what, colors]) => (colors ? { shape: what as Shape, colors } : { shape: worldOf(what).shape, colors: worldOf(what).air }));
  const [star, ...rest] = ids, own = star ? airOf(star, "", types[star] ?? []) : [], first = types[star]?.[0];
  // Without a word about it the Pokémon next to it have a part too, or all of a set would be one thing.
  const others = told.length ? [] : rest.slice(0, 2).flatMap((id) => types[id]?.slice(0, 1) ?? []);
  const shapes = [...told.flatMap((t) => [t.shape, t.shape]), ...own, ...others.map((t) => worldOf(t).shape)];
  const colors = [...told.flatMap((t) => t.colors), ...(first && !told.length ? worldOf(first).air : []), ...others.flatMap((t) => worldOf(t).air)];
  return shapes.length ? { shapes, colors: [...new Set(colors.length ? colors : GOLD)] } : { shapes: ["sparkle"], colors: ["#ffd21f", "#ffffff", "#9fd8ff"] };
}
