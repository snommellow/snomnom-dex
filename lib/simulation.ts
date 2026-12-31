// The Simulation app: its places, its weather and what everybody thinks of it, and what is kept of a visit.

/** Official pictures with ground to stand on, by their name in lib/place-photos.json. The first one is where it begins. */
export const STAGES = [
  "Route 1, Galar", "Pinwheel Forest, Unova", "Desert Resort, Unova", "Seaside Cave, Unova", "Lake Acuity, Sinnoh", "Crown Tundra, Galar", "Cerulean Cave, Kanto", "Glimwood Tangle, Galar", "Terminus Cave, Kalos",
  "Slumbering Weald, Galar", "Verdant Cavern, Alola", "Route 6, Kalos", "Route 4, Unova", "National Park, Johto", "Route 129, Hoenn", "Newmoon Island, Sinnoh", "Old Chateau, Sinnoh", "Ultra Space, Alola",
];
export interface Stage { name: string; file: string }

export const WEATHER = { clear: "Clear", sun: "Sunny", rain: "Rain", storm: "Thunder", snow: "Snow", sand: "Sandstorm", wind: "Windy" } as const;
export type Weather = keyof typeof WEATHER;
export const HOURS = { day: "Day", evening: "Evening", night: "Night" } as const;
export type Hour = keyof typeof HOURS;
/** The games' own signs for them: Scarlet and Violet's, and for the wind, which it has none for, Pokémon GO's. */
const sign = (file: string, tint: string) => ({ src: `https://www.pokepedia.fr/images/${file}.png`, tint });
export const WEATHER_ICON: Record<Weather, { src: string; tint: string }> = {
  clear: sign("4/42/Ic%C3%B4ne_Soleil_EV", "#3d9be0"), sun: sign("2/2a/Ic%C3%B4ne_Soleil_intense_EV", "#ee7a1c"), rain: sign("e/e3/Ic%C3%B4ne_Pluie_EV", "#3565b5"), storm: sign("4/49/Ic%C3%B4ne_Orage_EV", "#54428f"),
  snow: sign("3/30/Ic%C3%B4ne_Neige_EV", "#4db3c9"), sand: sign("5/55/Ic%C3%B4ne_Temp%C3%AAte_de_sable_EV", "#a97a3a"), wind: sign("4/43/Sprite_M%C3%A9t%C3%A9o_Venteux_Jour_GO", "#cfeaf7"),
};
export const HOUR_ICON: Record<Hour, { src: string; tint: string }> = { day: sign("4/42/Ic%C3%B4ne_Soleil_EV", "#3d9be0"), evening: sign("a/a7/Ic%C3%B4ne_Soir_EV", "#344e63"), night: sign("5/55/Ic%C3%B4ne_Nuit_EV", "#344e63") };
export const PULL = { none: "None", moon: "Moon", normal: "Normal", strong: "Strong" } as const;
export type Pull = keyof typeof PULL;
/** How much things weigh, next to normal. */
export const PULLS: Record<Pull, number> = { none: 0, moon: 0.22, normal: 1, strong: 2.1 };
/** Something to build and play with: a real thing out of a game. `at` is where it is in its picture, which is `wide` across: left, top, width and height. */
export interface PropLook { name: string; pic: string; wide: number; at: [number, number, number, number]; /** How big it is there, next to its picture. */ size: number; /** How much of its height is its top, seen from above. */ lap?: number; round?: true; /** Good to stand on. */ flat?: true; /** Next to a crate. */ heavy?: number; bounce?: number; /** Throws whatever lands on it into the air. */ spring?: true; /** Falls slowly. */ floats?: true; /** Something to cuddle. */ soft?: true }
const POKOPIA = "https://www.serebii.net/pokemonpokopia/items/";
const prop = (name: string, file: string, at: PropLook["at"], more: Partial<PropLook> = {}): PropLook => ({ name, pic: file.startsWith("https:") ? file : `${POKOPIA}${file}.png`, wide: 200, at, size: 0.62, ...more });
const look = <K extends string>(all: Record<K, PropLook>): Record<K, PropLook> => all;
/** Everything but the Poké Ball is from Pokémon Pokopia. */
export const PROPS = look({
  crate: prop("Wooden crate", "woodencrate", [22, 25, 151, 158], { lap: 0.13, flat: true }),
  ball: prop("Poké Ball", "https://www.pokepedia.fr/images/b/b1/Miniature_Pok%C3%A9_Ball_EV.png", [22, 22, 118, 120], { wide: 160, size: 0.84, round: true, heavy: 0.6, bounce: 0.66 }),
  spring: prop("Boo-in-the-box", "boo-in-the-box", [30, 14, 140, 173], { heavy: 2.8, spring: true }),
  shelf: prop("Wooden bench", "woodenbench", [6, 67, 190, 69], { size: 1.2, lap: 0.2, flat: true }),
  barrel: prop("Barrel", "barrel", [33, 20, 134, 162], { lap: 0.1, flat: true, heavy: 1.2 }),
  drum: prop("Metal drum", "metaldrum", [47, 24, 105, 162], { lap: 0.1, flat: true, heavy: 1.4 }),
  hay: prop("Hay pile", "haypile", [24, 24, 153, 158], { lap: 0.13, flat: true, heavy: 0.5, bounce: 0.05 }),
  magic: prop("Magic box", "magicbox", [16, 14, 127, 132], { wide: 160, size: 0.72, lap: 0.13, flat: true }),
  block: prop("Buoyant block", "buoyantblock", [24, 24, 153, 158], { size: 0.56, lap: 0.13, flat: true, heavy: 0.3, floats: true }),
  brick: prop("Brick", "brick", [14, 39, 172, 123], { size: 0.5, lap: 0.24, flat: true, heavy: 2.2 }),
  log: prop("Log", "sidewayslog", [25, 37, 150, 127], { size: 0.66, lap: 0.08, flat: true, heavy: 1.5 }),
  tires: prop("Tires", "tires", [32, 17, 137, 167], { size: 0.58, lap: 0.12, flat: true, bounce: 0.55 }),
  iron: prop("Iron ball", "ironball", [25, 23, 151, 151], { size: 0.6, round: true, heavy: 6, bounce: 0.08 }),
  cushion: prop("Cushion", "simplecushion", [11, 45, 179, 110], { size: 0.6, lap: 0.1, heavy: 0.3, bounce: 0.75, soft: true }),
  cone: prop("Traffic cone", "trafficcone", [19, 18, 163, 163], { size: 0.42, heavy: 0.5 }),
  pikachu: prop("Pikachu doll", "pikachudoll", [44, 18, 137, 164], { size: 0.5, heavy: 0.3, bounce: 0.35, soft: true }),
  clefairy: prop("Clefairy doll", "clefairydoll", [24, 26, 153, 151], { size: 0.5, heavy: 0.3, bounce: 0.35, soft: true }),
  dragonite: prop("Dragonite doll", "dragonitedoll", [26, 5, 142, 191], { size: 0.54, heavy: 0.3, bounce: 0.35, soft: true }),
  ditto: prop("Ditto doll", "dittodoll", [16, 35, 169, 130], { size: 0.46, heavy: 0.3, bounce: 0.45, soft: true }),
  substitute: prop("Substitute doll", "substitutedoll", [32, 16, 135, 169], { size: 0.5, heavy: 0.3, bounce: 0.35, soft: true }),
});
export type PropKind = keyof typeof PROPS;

// Who is at home in what, and who would rather be inside.
const LIKES: Record<Weather, string[]> = { clear: [], sun: ["fire", "grass", "bug", "ground"], rain: ["water", "grass", "bug"], storm: ["electric", "water", "dragon"], snow: ["ice", "water"], sand: ["ground", "rock", "steel"], wind: ["flying", "dragon", "grass"] };
const MINDS: Record<Weather, string[]> = { clear: [], sun: ["ice", "ghost", "dark"], rain: ["fire", "rock", "ground", "electric"], storm: ["flying", "bug", "normal", "fairy", "fire"], snow: ["grass", "flying", "ground", "dragon", "bug"], sand: ["fire", "water", "electric", "grass", "flying", "bug", "fairy", "normal"], wind: ["bug", "fire"] };
/** 1 for somebody who loves this weather, -1 for somebody who can't stand it. The first type counts for more. */
export function weatherSuits(types: string[], weather: Weather): 1 | 0 | -1 {
  const score = types.reduce((sum, t, i) => sum + (LIKES[weather].includes(t) ? 1 : MINDS[weather].includes(t) ? -1 : 0) * (i ? 1 : 1.5), 0);
  return score > 0 ? 1 : score < 0 ? -1 : 0;
}
const ENJOYS: Record<Weather, string> = { clear: "", sun: "{n} soaks up the sun.", rain: "{n} splashes about in the rain.", storm: "{n} loves the thunder!", snow: "{n} catches snowflakes.", sand: "{n} feels at home in the sand.", wind: "{n} rides the wind." };
const ENDURES: Record<Weather, string> = { clear: "", sun: "{n} is far too hot.", rain: "{n} doesn’t like getting wet.", storm: "{n} is scared of the thunder.", snow: "{n} shivers in the snow.", sand: "{n} has sand in its eyes.", wind: "{n} holds on tight in the wind." };
export const weatherLine = (name: string, suits: 1 | -1, weather: Weather) => (suits > 0 ? ENJOYS : ENDURES)[weather].replace("{n}", name);

/** Somebody who can be there: a Pokémon or one of its forms. */
export interface Cast { key: string; id: number; name: string; types: string[]; /** Its number among the cries. */ no: number; /** Where its pictures are, without what they all start with. */ picture: string; icon: string; /** What its pictures are filed under, if that is not its number. */ look?: string; /** Its own height, where a form's differs. */ tall?: number; /** `null` when nobody knows. */ heavy?: number | null; genus: string; family: number; form?: string; /** What a Rare Candy makes of it. */ next?: string[] }
interface Step { id: number; fromId: number | null; method: string | null }
interface Kin { id: number; name: string; altForms: { slug: string }[]; evolutionSteps?: Step[] }
/** What a Pokémon or form can evolve into. A regional one stays one where it can: "Geodude, Alolan" becomes "Graveler, Alolan". */
export function nextOf(p: Kin, slug: string | undefined, all: Map<number, Kin>): string[] {
  const land = slug?.match(/-(alola|galar|hisui|paldea)\b.*$/)?.[1];
  // Mega Evolution, Gigantamax and the like are over before they could.
  if (slug && !land) return [];
  const steps = (p.evolutionSteps ?? []).filter((s) => s.fromId === p.id && all.has(s.id)).map(({ id, method }) => ({
    id, only: /\((Alola|Galar|Hisui|Paldea)\w* form only\)/i.exec(method ?? "")?.[1].toLowerCase(), same: land && all.get(id)!.altForms.find((f) => f.slug.includes(`-${land}`))?.slug,
  }));
  // What only its own kind becomes comes first, then what is of its land as well.
  const own = land ? steps.filter((s) => s.only === land) : [], alike = steps.filter((s) => s.same);
  return own.length ? own.map((s) => String(s.id)) : alike.length ? alike.map((s) => s.same!) : steps.filter((s) => !s.only).map((s) => String(s.id));
}

/* ---------- what is kept ---------- */
export interface Resident { uid: string; key: string; x: number; size: number; food: number; rest: number; joy: number; fond: number }
export interface Block { kind: PropKind; x: number; y: number; turn: number }
export interface Visit { stage: string; weather: Weather; hour: Hour; pull: Pull; who: Resident[]; blocks: Block[]; bonds: Record<string, number>; diary: { line: string; at: number }[] }
export const EMPTY: Visit = { stage: STAGES[0], weather: "clear", hour: "day", pull: "normal", who: [], blocks: [], bonds: {}, diary: [] };
export const MOST = 40;

const num = (x: unknown, from: number, to: number, other: number) => (typeof x === "number" && Number.isFinite(x) ? Math.max(from, Math.min(to, x)) : other);
const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((y) => y && typeof y === "object") : []);
const pick = <T extends string>(x: unknown, of: Record<T, unknown>, other: T): T => (typeof x === "string" && Object.hasOwn(of, x) ? (x as T) : other);
/** What was saved, without anything that doesn't belong there. `null` when nobody has been there yet. */
export function readVisit(saved: string | null): Visit | null {
  try {
    const v = JSON.parse(saved ?? "null") as Record<string, unknown> | null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const seen = new Set<string>();
    const who = list(v.who).flatMap((r): Resident[] => {
      if (typeof r.uid !== "string" || typeof r.key !== "string" || r.uid.length > 40 || r.key.length > 60 || seen.has(r.uid)) return [];
      seen.add(r.uid);
      return [{ uid: r.uid, key: r.key, x: num(r.x, 0, 9000, 400), size: num(r.size, 0.4, 2.4, 1), food: num(r.food, 0, 1, 0.8), rest: num(r.rest, 0, 1, 0.8), joy: num(r.joy, 0, 1, 0.6), fond: num(r.fond, 0, 999, 0) }];
    }).slice(0, MOST);
    const bonds = Object.fromEntries(Object.entries(v.bonds && typeof v.bonds === "object" ? v.bonds : {}).filter(([k, n]) => typeof n === "number" && Number.isFinite(n) && k.split("|").length === 2 && k.split("|").every((u) => seen.has(u))).map(([k, n]) => [k, num(n, -12, 12, 0)]));
    return {
      stage: typeof v.stage === "string" ? v.stage.slice(0, 80) : EMPTY.stage, weather: pick(v.weather, WEATHER, "clear"), hour: pick(v.hour, HOURS, "day"), pull: pick(v.pull, PULL, "normal"), who, bonds,
      blocks: list(v.blocks).flatMap((b): Block[] => (typeof b.kind === "string" && Object.hasOwn(PROPS, b.kind) ? [{ kind: b.kind as PropKind, x: num(b.x, 0, 9000, 400), y: num(b.y, -2000, 4000, 0), turn: num(b.turn, -1e4, 1e4, 0) }] : [])).slice(0, 40),
      diary: list(v.diary).flatMap((d) => (typeof d.line === "string" && typeof d.at === "number" ? [{ line: d.line.slice(0, 200), at: d.at }] : [])).slice(-60),
    };
  } catch { return null; }
}
/** The two of them, whichever comes first. */
export const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const BOND = { friendly: 1, kind: 2, play: 1, fight: -1, mean: -1, hunt: -2 } as const;
export const bondName = (n: number) => (n >= 8 ? "Best friends" : n >= 4 ? "Friends" : n <= -8 ? "Sworn rivals" : n <= -4 ? "Don’t get on" : null);
