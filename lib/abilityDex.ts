// What the Abilities app knows of an ability: what the games say about it, who has it in each of them, and how it looks there.
import type { GameFactsData } from "./gameFacts";
import { GAMES } from "./games";
import { textIn, type MoveTexts } from "./moves";
import { canFly } from "./fliers";
import type { PokemonSummary } from "./pokeapi";
import type { Fighter } from "./typeMatch";
import { formatName } from "./pokemonNames";
import { formNumber } from "./places";

export interface Ability { name: string; /** The generation it came with. */ gen: number; says: MoveTexts; /** By the code of the game, or "old" or "anime": where the picture is. */ pics: [from: string, path: string][] }
/** lib/abilities.json, by `npm run generate:abilities`. */
export type AbilityBook = Record<string, Ability>;
/** By the number of the form; whose hidden ability it is. */
export type Holder = [look: number, hidden?: 1];
export interface AbilityGame { code: string; name: string; says?: string; /** Whose words those are, if this game had none yet. */ from?: string; who: Holder[] }
export interface AbilityRow { id: string; name: string; gen: number; /** Who stands for it. */ host: number; says: string }

/** Everybody, by the number their pictures go by. */
export const fightersOf = (pokemon: PokemonSummary[]): Record<number, Fighter> => Object.fromEntries(pokemon.flatMap((p) => {
  const might = (p.stats ?? []).reduce((n, s) => n + s.value, 0);
  return [...p.altForms.map((f): Fighter => ({ id: p.id, look: formNumber(f.artworkUrl, p.id), slug: f.slug, name: f.displayName, types: f.types ?? p.types, might, ...(canFly({ ...p, types: f.types ?? p.types, abilities: f.abilities ?? p.abilities ?? undefined }) && { flies: true as const }) })).filter((f) => f.look !== p.id),
    { id: p.id, look: p.id, name: formatName(p.name), types: p.types, might, ...(canFly(p) && { flies: true as const }) }].map((f): [number, Fighter] => [f.look, f]);
}));

/** By ability, by game: who has it there. Those of no game yet are under "now". */
export function holdersOf(pokemon: PokemonSummary[], facts: Pick<GameFactsData, "pokemon">, formGames: Record<string, string[]> = {}): Map<string, Record<string, Holder[]>> {
  const out = new Map<string, Record<string, Holder[]>>(), games = GAMES.filter((g) => !g.lacks?.includes("abilities"));
  const add = (ability: string, game: string, one: Holder) => { let own = out.get(ability); if (!own) out.set(ability, (own = {})); const list = (own[game] ??= []); if (!list.some(([look]) => look === one[0])) list.push(one); };
  for (const p of pokemon.toSorted((a, b) => a.id - b.id)) {
    const looks = [{ look: p.id, slug: "", today: p.abilities ?? [] }, ...p.altForms.map((f) => ({ look: formNumber(f.artworkUrl, p.id), slug: f.slug, today: f.abilities ?? [] })).filter((f) => f.look !== p.id)];
    for (const { look, slug, today } of looks) {
      const own = facts.pokemon[look], now = today.map((a): [string, 1?] => (a.isHidden ? [a.name, 1] : [a.name]));
      for (const g of games) {
        // A Mega has nothing of its own in the lists of the games: it is where its stone is.
        const there: { a?: [name: string, hidden?: 1][] } | undefined = own ? own[g.code] : formGames[slug]?.includes(g.code) ? {} : undefined;
        if (there) for (const [name, hidden] of there.a ?? now) add(name, g.code, hidden ? [look, 1] : [look]);
      }
      for (const [name, hidden] of now) add(name, "now", hidden ? [look, 1] : [look]);
    }
  }
  return out;
}

/** The newest game first. One that only Pokémon Champions has so far has just that. */
export function abilityGames(ability: Ability, held: Record<string, Holder[]> = {}): AbilityGame[] {
  const games = GAMES.flatMap((g, at): AbilityGame[] => {
    if (!held[g.code]?.length) return [];
    const says = textIn(ability.says, at);
    return [{ code: g.code, name: g.code === "RS" ? "Ruby & Sapphire" : g.name, ...(says && { says: says.text, ...(says.from > at && GAMES[says.from] && { from: GAMES[says.from].name }) }), who: held[g.code] }];
  }).reverse();
  return games.length ? games : [{ code: "Champions", name: "Champions", says: ability.says.at(-1)?.[1], who: held.now ?? [] }];
}

/** Whom one thinks of first. For all others it is the strongest who has it without luck. */
const KNOWN_FOR: Record<string, number> = { static: 25, intimidate: 59, drizzle: 382, drought: 383, levitate: 92, "speed-boost": 257, overgrow: 1, blaze: 4, torrent: 7, sturdy: 95, truant: 289, "wonder-guard": 292, "shadow-tag": 202, pressure: 150, "flame-body": 126, "natural-cure": 121, "cute-charm": 35, "water-absorb": 134, "volt-absorb": 135, "flash-fire": 136, "thick-fat": 143, "swift-swim": 130, synchronize: 196, "poison-point": 34, "sand-stream": 248, "snow-warning": 460, adaptability: 133, guts: 68, "huge-power": 184, "run-away": 19, "keen-eye": 18, chlorophyll: 3, multiscale: 149, trace: 282, "early-bird": 85 };
/** Everyone who may come out for it: who has it always before those who hide it, the strongest first. */
export function teamFor(ability: string, who: Holder[], might: (look: number) => number): number[] {
  const open = who.filter(([, hidden]) => !hidden), team = (open.length ? open : who).map(([look]) => look).toSorted((a, b) => might(b) - might(a) || a - b), first = KNOWN_FOR[ability];
  return first && who.some(([look]) => look === first) ? [first, ...team.filter((look) => look !== first)] : team;
}

/** What one sees when it works, as far as the battle can show it. Everything else is told. */
export type Scene =
  | { kind: "sky"; sky: Sky; line: string; hit?: true }
  | { kind: "stat"; whose: "own" | "foe"; stat: string; by: 1 | 2 | 3; hit?: true }
  | { kind: "ill"; what: Ill }
  | { kind: "heal" } | { kind: "hurt"; hit?: true }
  | { kind: "guard"; type: string; times: number; /** What it gains from it. */ then?: "heal" | [stat: string, by: 1 | 2] | "fire" }
  | { kind: "tell"; line?: string };
export type Ill = "par" | "brn" | "psn" | "tox" | "slp";
export type Sky = "rain" | "sun" | "sand" | "snow" | "wind" | "electric" | "grassy" | "misty" | "psychic";
const sky = (sky: Sky, line: string, hit?: true): Scene => ({ kind: "sky", sky, line, ...(hit && { hit }) }), up = (stat: string, by: 1 | 2 | 3 = 1, hit?: true): Scene => ({ kind: "stat", whose: "own", stat, by, ...(hit && { hit }) }), down = (stat: string, hit?: true): Scene => ({ kind: "stat", whose: "foe", stat, by: 1, ...(hit && { hit }) }), ill = (what: Ill): Scene => ({ kind: "ill", what });
const RAIN = "It started to rain!", SUN = "The sunlight turned harsh!", SAND = "A sandstorm kicked up!", GRASS = "Grass grew to cover the battlefield!", VOLTS = "An electric current ran across the battlefield!";
/** What the games write for those one can't see. X is its name. */
const LINES: Record<string, string> = {
  "mold-breaker": "X breaks the mold!", teravolt: "X is radiating a bursting aura!", turboblaze: "X is radiating a blazing aura!", pressure: "X is exerting its pressure!", "fairy-aura": "X is radiating a fairy aura!", "dark-aura": "X is radiating a dark aura!", "aura-break": "X reversed all other Pokémon’s auras!",
  unnerve: "The opposing team is too nervous to eat Berries!", comatose: "X is drowsing!", "air-lock": "The effects of the weather disappeared.", "cloud-nine": "The effects of the weather disappeared.", "slow-start": "X is slow to get going!", truant: "X is loafing around!", sturdy: "X endured the hit!", disguise: "Its disguise served it as a decoy!", "good-as-gold": "It doesn’t affect X…", "quick-draw": "Quick Draw made X move faster!", "zero-to-hero": "X underwent a heroic transformation!", "supreme-overlord": "X gained strength from the fallen!", "battle-bond": "X became fully charged due to its bond with its Trainer!", illusion: "X’s illusion wore off!", schooling: "X formed a school!", "as-one-glastrier": "X has two Abilities!", "as-one-spectrier": "X has two Abilities!", anticipation: "X shuddered!", "neutralizing-gas": "Neutralizing gas filled the area!",
  "sword-of-ruin": "X’s Sword of Ruin weakened the Defense of all surrounding Pokémon!", "tablets-of-ruin": "X’s Tablets of Ruin weakened the Attack of all surrounding Pokémon!", "vessel-of-ruin": "X’s Vessel of Ruin weakened the Sp. Atk of all surrounding Pokémon!", "beads-of-ruin": "X’s Beads of Ruin weakened the Sp. Def of all surrounding Pokémon!",
};
const SCENES: Record<string, Scene> = {
  drizzle: sky("rain", RAIN), drought: sky("sun", SUN), "sand-stream": sky("sand", SAND), "sand-spit": sky("sand", SAND, true), "snow-warning": sky("snow", "It started to snow!"), "orichalcum-pulse": sky("sun", SUN), "hadron-engine": sky("electric", VOLTS),
  "primordial-sea": sky("rain", "A heavy rain began to fall!"), "desolate-land": sky("sun", "The sunlight turned extremely harsh!"), "delta-stream": sky("wind", "Mysterious strong winds are protecting Flying-type Pokémon!"),
  "electric-surge": sky("electric", VOLTS), "grassy-surge": sky("grassy", GRASS), "seed-sower": sky("grassy", GRASS, true), "misty-surge": sky("misty", "Mist swirled around the battlefield!"), "psychic-surge": sky("psychic", "The battlefield got weird!"),
  intimidate: down("Attack"), "tangling-hair": down("Speed", true), gooey: down("Speed", true), "cotton-down": down("Speed", true), "supersweet-syrup": down("evasiveness"),
  "speed-boost": up("Speed"), "intrepid-sword": up("Attack"), "dauntless-shield": up("Defense"), download: up("Attack"), defiant: up("Attack", 2), competitive: up("Sp. Atk", 2), justified: up("Attack", 1, true), rattled: up("Speed", 1, true), stamina: up("Defense", 1, true), "water-compaction": up("Defense", 2, true), "steam-engine": up("Speed", 3, true), "thermal-exchange": up("Attack", 1, true), berserk: up("Sp. Atk", 1, true), steadfast: up("Speed", 1, true), "anger-point": up("Attack", 3, true),
  static: ill("par"), "flame-body": ill("brn"), "spicy-spray": ill("brn"), "poison-point": ill("psn"), "poison-touch": ill("psn"), "toxic-chain": ill("tox"), "effect-spore": ill("slp"),
  regenerator: { kind: "heal" }, "rain-dish": { kind: "heal" }, "ice-body": { kind: "heal" }, "poison-heal": { kind: "heal" }, "cheek-pouch": { kind: "heal" },
  "rough-skin": { kind: "hurt", hit: true }, "iron-barbs": { kind: "hurt", hit: true }, aftermath: { kind: "hurt", hit: true }, "innards-out": { kind: "hurt", hit: true }, "bad-dreams": { kind: "hurt" },
};
const GAINS: Record<string, "heal" | [stat: string, by: 1 | 2] | "fire"> = { "water-absorb": "heal", "volt-absorb": "heal", "dry-skin": "heal", "earth-eater": "heal", "motor-drive": ["Speed", 1], "lightning-rod": ["Sp. Atk", 1], "storm-drain": ["Sp. Atk", 1], "sap-sipper": ["Attack", 1], "well-baked-body": ["Defense", 2], "flash-fire": "fire" };
/** `shields`: what an ability does to the types of attacks, by lib/typeChart.ts. */
export function sceneOf(ability: string, shields: { type: string; times: number }[]): Scene {
  const own = SCENES[ability], best = shields.toSorted((a, b) => a.times - b.times)[0];
  return own ?? (best && best.times < 1 ? { kind: "guard", ...best, ...(GAINS[ability] && { then: GAINS[ability] }) } : { kind: "tell", line: LINES[ability] });
}

/** The way the games write it. */
export const statLine = (who: string, stat: string, by: number, down?: boolean) => `${who}’s ${stat} ${down ? "fell" : "rose"}${by === 2 ? " sharply" : by === 3 ? " drastically" : ""}!`;
export const illLine = (who: string, what: Ill) => `${who} ${{ par: "is paralyzed! It may be unable to move!", brn: "was burned!", psn: "was poisoned!", tox: "was badly poisoned!", slp: "fell asleep!" }[what]}`;
/** The moving weather of the site, or a picture of the battles on Pokémon Showdown that lies over the ground. */
export const MOVES: Partial<Record<Sky, "rain" | "sun" | "sand" | "snow">> = { rain: "rain", sun: "sun", sand: "sand", snow: "snow" };
export const SKIES: Record<Sky, string> = { rain: "weather-raindance.jpg", sun: "weather-sunnyday.jpg", sand: "weather-sandstorm.png", snow: "weather-hail.png", wind: "weather-strongwind.png", electric: "weather-electricterrain.png", grassy: "weather-grassyterrain.png", misty: "weather-mistyterrain.png", psychic: "weather-psychicterrain.png" };

/** Every ability somebody has, from A to Z. */
export const abilityRows = (book: AbilityBook, held: Map<string, Record<string, Holder[]>>, who: Record<number, Fighter>): AbilityRow[] => Object.entries(book).flatMap(([id, a]): AbilityRow[] => {
  const own = held.get(id), host = own?.now && teamFor(id, own.now, (look) => who[look]?.might ?? 0)[0];
  return host ? [{ id, name: a.name, gen: a.gen, host, says: a.says.at(-1)?.[1] ?? "" }] : [];
}).sort((a, b) => a.name.localeCompare(b.name));

/** The region an ability came with: that of the first game of its time. */
export const regionOfGen = (gen: number) => GAMES.find((g) => g.gen === gen)?.regions[0] ?? `Generation ${gen}`;
