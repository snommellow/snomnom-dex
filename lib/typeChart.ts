// How every type does against the others: twice as strong, half as strong, or not at all. From PokeAPI.
type Matchup = { strong?: string[]; weak?: string[]; none?: string[] };
export const TYPE_CHART: Record<string, Matchup> = {
  normal: { weak: ["rock", "steel"], none: ["ghost"] },
  fighting: { strong: ["normal", "rock", "steel", "ice", "dark"], weak: ["flying", "poison", "bug", "psychic", "fairy"], none: ["ghost"] },
  flying: { strong: ["fighting", "bug", "grass"], weak: ["rock", "steel", "electric"] },
  poison: { weak: ["poison", "ground", "rock", "ghost"], none: ["steel"], strong: ["grass", "fairy"] },
  ground: { none: ["flying"], strong: ["poison", "rock", "steel", "fire", "electric"], weak: ["bug", "grass"] },
  rock: { weak: ["fighting", "ground", "steel"], strong: ["flying", "bug", "fire", "ice"] },
  bug: { weak: ["fighting", "flying", "poison", "ghost", "steel", "fire", "fairy"], strong: ["grass", "psychic", "dark"] },
  ghost: { none: ["normal"], strong: ["ghost", "psychic"], weak: ["dark"] },
  steel: { strong: ["rock", "ice", "fairy"], weak: ["steel", "fire", "water", "electric"] },
  fire: { weak: ["rock", "fire", "water", "dragon"], strong: ["bug", "steel", "grass", "ice"] },
  water: { strong: ["ground", "rock", "fire"], weak: ["water", "grass", "dragon"] },
  grass: { weak: ["flying", "poison", "bug", "steel", "fire", "grass", "dragon"], strong: ["ground", "rock", "water"] },
  electric: { strong: ["flying", "water"], none: ["ground"], weak: ["grass", "electric", "dragon"] },
  psychic: { strong: ["fighting", "poison"], weak: ["steel", "psychic"], none: ["dark"] },
  ice: { strong: ["flying", "ground", "grass", "dragon"], weak: ["steel", "fire", "water", "ice"] },
  dragon: { weak: ["steel"], strong: ["dragon"], none: ["fairy"] },
  dark: { weak: ["fighting", "dark", "fairy"], strong: ["ghost", "psychic"] },
  fairy: { strong: ["fighting", "dragon", "dark"], weak: ["poison", "steel", "fire"] },
};

/** How much harder than usual each type hits, in Pokémon GO's numbers, for those that do. The hardest first. */
export function goWeaknesses(types: string[]): { type: string; times: number }[] {
  return Object.entries(TYPE_CHART).map(([type, m]) => ({
    type, times: types.reduce((n, t) => n * (m.strong?.includes(t) ? 1.6 : m.weak?.includes(t) ? 0.625 : m.none?.includes(t) ? 0.390625 : 1), 1),
  })).filter((w) => w.times > 1.01).sort((a, b) => b.times - a.times);
}

// The weather that makes each type stronger there.
const WEATHER: Record<string, string[]> = {
  "Sunny": ["fire", "grass", "ground"], "Rainy": ["water", "electric", "bug"], "Partly cloudy": ["normal", "rock"], "Cloudy": ["fairy", "fighting", "poison"],
  "Windy": ["dragon", "flying", "psychic"], "Snow": ["ice", "steel"], "Fog": ["dark", "ghost"],
};
export const goWeather = (types: string[]) => Object.keys(WEATHER).filter((w) => WEATHER[w].some((t) => types.includes(t)));

/** The types there were by a generation. */
export const typesIn = (gen: number) => Object.keys(TYPE_CHART).filter((t) => (t !== "fairy" || gen >= 6) && (gen > 1 || (t !== "dark" && t !== "steel")));

// What was different at first.
function once(attack: string, target: string, gen: number): number | undefined {
  if (gen === 1) {
    if ((attack === "bug" && target === "poison") || (attack === "poison" && target === "bug")) return 2;
    if (attack === "ghost" && target === "psychic") return 0;
    if (attack === "ice" && target === "fire") return 1;
  }
  if (gen < 6 && target === "steel" && (attack === "ghost" || attack === "dark")) return 0.5;
}

/** How hard a type hits these types: 4, 2, 1, 0.5, 0.25 or 0 times. */
export function timesOn(attack: string, targets: string[], gen: number): number {
  const m = TYPE_CHART[attack];
  return targets.reduce((n, t) => n * (once(attack, t, gen) ?? (m?.strong?.includes(t) ? 2 : m?.weak?.includes(t) ? 0.5 : m?.none?.includes(t) ? 0 : 1)), 1);
}

type Guard = (attack: string, times: number, gen: number) => number;
const immune = (type: string, since = 1): Guard => (attack, times, gen) => (attack === type && gen >= since ? 0 : times);
const softer = (by: number, ...types: string[]): Guard => (attack, times) => (types.includes(attack) ? times * by : times);
const shell: Guard = (_, times) => (times > 1 ? times * 0.75 : times);
// The abilities that change what a type does to their owner.
const GUARDS: Record<string, Guard> = {
  "levitate": immune("ground"), "earth-eater": immune("ground"), "water-absorb": immune("water"), "storm-drain": immune("water", 5),
  "volt-absorb": immune("electric"), "motor-drive": immune("electric"), "lightning-rod": immune("electric", 5), "sap-sipper": immune("grass"),
  "flash-fire": immune("fire"), "well-baked-body": immune("fire"), "thick-fat": softer(0.5, "fire", "ice"), "heatproof": softer(0.5, "fire"),
  "water-bubble": softer(0.5, "fire"), "purifying-salt": softer(0.5, "ghost"), "fluffy": softer(2, "fire"),
  "dry-skin": (attack, times) => (attack === "water" ? 0 : attack === "fire" ? times * 1.25 : times),
  "filter": shell, "solid-rock": shell, "prism-armor": shell, "wonder-guard": (_, times) => (times > 1 ? times : 0),
};
/** Whether an ability changes anything for a Pokémon of these types. */
export const guards = (ability: string, types: string[], gen: number) => weaknesses(types, gen, ability).some((w, i) => w.times !== weaknesses(types, gen)[i].times);

/** What every type does to a Pokémon, in one game's rules. */
export function weaknesses(types: string[], gen: number, ability?: string, game?: string): { type: string; times: number }[] {
  return typesIn(gen).map((type) => {
    const times = timesOn(type, types, gen);
    // Legends: Arceus is kinder at both ends.
    if (game === "PLA") return { type, times: times === 4 ? 2.5 : times === 0.25 ? 0.4 : times };
    return { type, times: GUARDS[ability ?? ""]?.(type, times, gen) ?? times };
  });
}

// Attacks that always do what they do, whoever they hit: a type can only be safe from them.
const FIXED = new Set(["dragon-rage", "sonic-boom", "night-shade", "seismic-toss", "super-fang", "natures-madness", "ruination", "endeavor", "final-gambit", "counter", "mirror-coat", "metal-burst", "comeuppance", "bide", "psywave", "guillotine", "horn-drill", "fissure", "sheer-cold"]);
// Its type is different for each Pokémon that knows it.
const ANY_TYPE = new Set(["hidden-power"]);

/** What an attack does to each single type. */
export function reachOf(move: string, type: string, gen: number): { strong: string[]; weak: string[]; none: string[] } {
  const reach = { strong: [] as string[], weak: [] as string[], none: [] as string[] };
  if (ANY_TYPE.has(move) || !(type in TYPE_CHART)) return reach;
  for (const target of typesIn(gen)) {
    let times = timesOn(type, [target], gen);
    if (move === "freeze-dry" && target === "water") times = 2;
    if (move === "thousand-arrows" && target === "flying") times = 1;
    if (move === "flying-press") times *= timesOn("flying", [target], gen);
    if (times === 0) reach.none.push(target);
    else if (FIXED.has(move)) continue;
    else if (times > 1) reach.strong.push(target);
    else if (times < 1) reach.weak.push(target);
  }
  return reach;
}
