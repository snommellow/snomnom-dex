// How each rarity turns up. It is only ever the card: how it is turned over, how it is held into the light then, and what its foil does in
// it. Which card has which is in lib/cardSigns.ts, and how it is drawn, from its own picture, in components/glass.ts.
import type { Sound } from "@/lib/bookSounds";
import type { Sign } from "@/lib/cardSigns";
import { FOIL, REVEAL } from "./glass";

/** What moves, as times in ms with what it is then. `x` and `y` are in heights of the card, turns in degrees; `l` is the light, `d` the dust. */
type Track = [ms: number, is: number][];
export const TRACKS = ["x", "y", "s", "rx", "ry", "rz", "a", "f", "b", "d", "l"] as const;
export type Moves = Partial<Record<(typeof TRACKS)[number], Track>>;
interface Turn { /** When its face is there. */ ms: number; moves: Moves }

/** From its back to its face. 180 is its back. */
const TURN = {
  flip: { ms: 540, moves: { ry: [[60, 180], [540, 0]] } },
  over: { ms: 600, moves: { rx: [[60, 180], [600, 0]] } },
  tip: { ms: 840, moves: { ry: [[60, 180], [840, 0]], rz: [[60, 0], [420, -15], [840, 0]] } },
  heavy: { ms: 860, moves: { ry: [[220, 180], [700, 0]], s: [[160, 1], [560, 1.2], [700, 1.2], [860, .97], [1040, 1]] } },
  twice: { ms: 1150, moves: { ry: [[50, 540], [1150, 0]] } },
  /** Halfway it stays for a moment, and light comes past it. */ slow: { ms: 1750, moves: { ry: [[380, 180], [950, 99], [1290, 84], [1750, 0]] } },
  /** Nearly, and back again. */ peek: { ms: 1700, moves: { ry: [[260, 180], [640, 116], [1000, 173], [1140, 173], [1700, 0]] } },
  rise: { ms: 1500, moves: { rx: [[420, 180], [900, 97], [1140, 86], [1500, 0]], y: [[0, 0], [480, .09], [1500, 0]] } },
  /** It falls flat on the table, and that is felt. */ drop: { ms: 760, moves: { ry: [[60, 180], [560, 0]], y: [[0, 0], [430, -.16], [760, .015], [900, 0]], s: [[0, 1], [430, 1.24], [760, .94], [900, 1.03], [1060, 1]] } },
  /** Over its short side, one and a half times. */ toss: { ms: 1050, moves: { rx: [[60, 540], [1050, 0]], y: [[0, 0], [520, -.1], [1050, 0]] } },
  /** Like something that hangs on a thread. */ swing: { ms: 980, moves: { ry: [[60, 180], [620, 0]], rz: [[0, 0], [320, -13], [700, 9], [1020, -5], [1300, 0]] } },
} satisfies Record<string, Turn>;
/** How it is held into the light, from when its face is there. */
const HOLD = {
  still: {},
  sway: { ry: [[0, 0], [380, -17], [880, 13], [1300, 0]] },
  nod: { rx: [[0, 0], [380, 14], [880, -10], [1300, 0]] },
  lean: { ry: [[0, 0], [600, -24], [1250, 0]] },
  round: { ry: [[0, 0], [330, -14], [700, 0], [1050, 14], [1450, 0]], rx: [[0, 0], [330, 0], [700, 11], [1050, 0], [1450, 0]] },
  roll: { rz: [[0, 0], [380, -4], [860, 3], [1300, 0]], ry: [[0, 0], [380, 12], [860, -12], [1300, 0]] },
  near: { s: [[0, 1], [620, 1.13], [1300, 1]], ry: [[0, 0], [620, 9], [1300, 0]] },
} satisfies Record<string, Moves>;

export interface Way {
  ms: number; land: number;
  /** Lit all at once, by the light that passes, or grey until then. */ reveal: keyof typeof REVEAL;
  foil: keyof typeof FOIL; /** Foil on the picture only. */ window?: boolean; tones?: [light: string, full: string];
  moves: Moves; sounds: [ms: number, sound: Sound][];
}
type More = Partial<Pick<Way, "reveal" | "tones" | "window">> & { /** How long the light takes, and how much of it there is. */ light?: number; glow?: number; /** On top of the rest, from when its face is there. */ then?: Moves };
const GOLD: Way["tones"] = ["#ffeebb", "#d9941e"], SILVER: Way["tones"] = ["#f4f8ff", "#8e9cba"];
const later = (moves: Moves, by: number): Moves => Object.fromEntries(Object.entries(moves).map(([n, track]) => [n, track.map(([ms, is]) => [ms + by, is])]));
function way(turn: keyof typeof TURN, hold: keyof typeof HOLD, foil: Way["foil"], sound: Sound, { light = 1100, glow = .8, reveal = "none", then = {}, ...more }: More = {}): Way {
  const { ms: land, moves } = TURN[turn] as Turn, shown = later({ ...HOLD[hold], ...then }, land), out: Moves = { ...moves };
  for (const n of TRACKS) if (shown[n]) out[n] = [...(moves[n] ?? []).filter(([ms]) => ms <= shown[n]![0][0]), ...shown[n]!];
  out.b ??= [[0, 0], [land * .5, glow * .45], [land + 160, glow * 1.25], [land + light + 200, glow * .8]];
  // It comes closer while it turns, and settles with some weight; right then the light is on it, fast at first and slower across.
  out.s ??= [[land * .3, 1], [land - 70, 1.11], [land + 100, .972], [land + 270, 1]];
  out.l ??= [[land - 170, -1.1], [land + light * .3, .05], [land - 120 + light, 1]];
  if (reveal !== "none") out.a ??= [[land - 60, 0], [land - 160 + light, 1]];
  out.f ??= [[land - 80, 0], [land + 200, 1]];
  return { ms: land + Math.max(light + 100, 1000), land, reveal, foil, moves: out, sounds: [[Math.max(0, land - 150), sound]], ...more };
}

export const SIGN: Record<Sign, Way> = {
  // Foil on the picture, or on all of a plain card.
  holo: way("flip", "lean", "cosmos", "star1", { window: true }),
  promo: way("swing", "still", "gloss", "star1"),
  best: way("flip", "near", "gloss", "star2"),
  double: way("flip", "sway", "etched", "star2"),
  silver: way("over", "roll", "metal", "reveal2", { tones: SILVER, light: 1300 }),
  classic: way("swing", "lean", "cosmos", "shine1", { light: 1500 }),
  // The big ones of each time.
  ex: way("flip", "roll", "weave", "reveal1"),
  bigex: way("drop", "still", "emboss", "reveal2", { light: 1250 }),
  gx: way("toss", "nod", "beams", "reveal2", { light: 1250 }),
  v: way("over", "near", "emboss", "star3"),
  vmax: way("heavy", "near", "weave", "reveal3", { light: 1500, glow: 1.1, then: { s: [[0, 1], [160, .97], [760, 1.3], [1600, 1]] } }),
  vstar: way("tip", "round", "sun", "shine2", { light: 1500, tones: ["#fff6dd", "#c9a24a"] }),
  level: way("over", "nod", "beams", "star3", { light: 1300 }),
  prime: way("tip", "lean", "metal", "stamp", { tones: SILVER, light: 1300 }),
  legend: way("slow", "still", "sun", "crown", { light: 1700, glow: 1.1 }),
  ace: way("peek", "lean", "etched", "reveal2", { tones: ["#ffd9ec", "#e0288a"], light: 1300 }),
  // Printed the long way round, and read like that.
  break: way("tip", "still", "metal", "reveal2", { tones: GOLD, light: 1700, then: { rz: [[0, 0], [420, 90], [1250, 90], [1750, 0]] } }),
  prism: way("twice", "sway", "ice", "shine2", { light: 1300 }),
  shining: way("flip", "round", "glitter", "shine1", { light: 1400 }),
  goldstar: way("slow", "lean", "glitter", "shine2", { tones: GOLD, light: 1500 }),
  radiant: way("twice", "round", "ice", "shine1", { light: 1500, glow: 1.1 }),
  amazing: way("tip", "roll", "rainbow", "reveal2", { light: 1500, glow: 1.2 }),
  clash: way("heavy", "roll", "ice", "reveal3", { tones: ["#c9ffe1", "#ff3f9a"], light: 1400 }),
  bolt: way("twice", "nod", "glitter", "star3", { tones: ["#fff6c2", "#f7b500"] }),
  // Pictures from edge to edge, always whole. The first turns over as nothing but its own colours, comes into focus in a burst of them, and
  // is held into the light twice. The second leans far to both sides.
  bloom: way("rise", "still", "pearl", "shine2", { reveal: "wake", light: 3000, glow: 1.5, then: {
    s: [[-1200, 1], [-300, 1.08], [250, 1.02], [700, 1], [1050, 1.17], [1500, 1.12], [2500, 1.06], [3100, 1]],
    ry: [[0, 0], [500, 0], [1050, -13], [1750, 16], [2450, -9], [3100, 0]], rx: [[0, 0], [500, 0], [1050, 6], [1750, -5], [2450, 3], [3100, 0]], rz: [[0, 0], [700, 0], [1050, -2], [1750, 1.5], [3100, 0]],
    a: [[-260, 0], [1050, 1]], f: [[800, 0], [1300, 1.3], [3000, 1]], d: [[-300, 0], [500, .3], [1000, 1.5], [2200, .9], [3100, 0]], l: [[-300, -1.2], [700, -1], [1750, 1], [1760, 1.1], [2900, -1]] } }),
  // Its lines light up in the dark; it draws back, and comes out with all of its picture, and with some weight. Then far to both sides.
  gallery: way("slow", "still", "relief", "reveal3", { reveal: "ink", light: 4300, glow: 1.2, then: {
    s: [[-1300, 1], [-60, 1.08], [900, 1.1], [1240, .95], [1430, 1.26], [1600, 1.17], [3300, 1.16], [4300, 1]],
    ry: [[0, 0], [700, -9], [1240, 0], [1430, 0], [2150, -25], [3200, 24], [4300, 0]], rx: [[0, 0], [700, 4], [1240, 0], [2150, 7], [3200, -6], [4300, 0]],
    a: [[-480, 0], [1140, .5], [1240, .5], [1800, 1]], f: [[1350, 0], [1700, 1.25], [4300, 1]], b: [[-1700, 0], [-100, .16], [1240, .3], [1450, 2.6], [1900, 1.5], [4300, .8]], d: [[0, 0], [1240, .25], [1480, 2], [3200, 1], [4300, 0]], l: [[-300, -1.2], [1400, -1.1], [2150, .3], [3200, -.6], [4300, 1.2]] } }),
  // Two stars in the app: twice around, and the light goes over it from corner to corner as it lands.
  super: way("twice", "still", "relief", "reveal2", { reveal: "sweep", light: 2900, glow: 1.4, then: {
    s: [[-1100, 1], [-420, 1.16], [0, .95], [170, 1.18], [380, 1.1], [2000, 1.1], [2900, 1]], ry: [[0, 0], [170, 0], [900, -19], [1800, 18], [2900, 0]], rx: [[0, 0], [170, 0], [900, -6], [1800, 6], [2900, 0]],
    a: [[-160, 0], [620, 1]], f: [[200, 0], [600, 1.2], [2900, 1]], b: [[-1100, 0], [-100, .4], [170, 2.2], [700, 1.4], [2900, .8]], d: [[-600, 0], [200, 1.7], [1800, .8], [2900, 0]], l: [[-160, -1.2], [900, .9], [1800, -.8], [2900, 1.2]] } }),
  beyond: way("peek", "sway", "water", "reveal3", { light: 1400 }),
  // More than the set has numbers for.
  secret: way("toss", "sway", "emboss", "reveal3", { light: 1700, glow: 1.1 }),
  mono: way("rise", "round", "etched", "reveal3", { tones: ["#ffffff", "#8a8f9c"], light: 1800 }),
  lines: way("peek", "round", "emboss", "reveal3", { light: 1700, glow: 1.1 }),
  future: way("rise", "sway", "weave", "reveal3", { tones: ["#d5fff8", "#17c3b2"], light: 1700, glow: 1.1 }),
  rainbow: way("slow", "round", "rainbow", "reveal3", { light: 1900, glow: 1.2 }),
  // Turned over slowly, all of it in gold leaf. That catches the light once and melts into the card, and its dust comes off.
  gold: way("slow", "still", "metal", "reveal3", { reveal: "leaf", tones: GOLD, light: 3300, glow: 1.25, then: {
    s: [[-1300, 1], [-500, 1.06], [-60, 1.12], [130, 1.03], [420, 1.1], [1500, 1.12], [2900, 1.04], [3400, 1]],
    ry: [[0, 0], [430, -15], [900, 9], [1500, 0], [2150, -11], [2800, 9], [3400, 0]], rx: [[0, 0], [430, 5], [900, -4], [1500, 0], [2150, -4], [2800, 3], [3400, 0]],
    a: [[620, 0], [2150, 1]], f: [[1500, 0], [2200, 1]], d: [[-500, 0], [100, .35], [750, .5], [1350, 1.2], [3000, .5], [3400, 0]], l: [[-1500, -1.2], [-300, -1.1], [620, .9], [1100, -.8], [2800, 1], [3400, 1.2]] } }),
  // The rarest of the gold ones: the same leaf, from below, and all colours in the gold afterwards.
  mega: way("rise", "still", "rainbow", "crown", { reveal: "leaf", tones: GOLD, light: 3500, glow: 1.4, then: {
    s: [[0, 1], [700, 1.16], [1900, 1.18], [3500, 1]], ry: [[0, 0], [700, -18], [1500, 14], [2300, -10], [3500, 0]],
    a: [[900, 0], [2500, 1]], f: [[1700, 0], [2500, 1.2]], d: [[-400, 0], [600, .6], [1700, 1.4], [3100, .6], [3500, 0]], l: [[-300, -1.1], [800, .9], [1300, -.9], [3000, 1], [3500, 1.2]] } }),
  // As if it were any other, until the light has passed over it and it has its own colours.
  shiny: way("flip", "sway", "glitter", "shine1", { reveal: "grey", light: 2000, then: { ry: [[0, 0], [900, -12], [1700, 13], [2200, 0]], a: [[350, 0], [1500, 1]], f: [[600, 0], [1500, 1]] } }),
  shinier: way("peek", "round", "ice", "shine2", { reveal: "grey", light: 2700, glow: 1.3, then: { s: [[0, 1], [1200, 1.12], [1750, 1.18], [2700, 1]], ry: [[0, 0], [1300, -16], [2200, 15], [2800, 0]], a: [[500, 0], [1900, 1]], f: [[900, 0], [1900, 1]] } }),
  // It rises, turns, and turns once more with the light on its gold.
  crown: way("rise", "still", "metal", "crown", { reveal: "sweep", tones: GOLD, light: 3300, glow: 1.5, then: { ry: [[0, 0], [900, 0], [2300, 360], [2301, 0], [2750, -11], [3300, 0]], s: [[0, 1], [900, 1.12], [2300, 1.08], [3300, 1]], a: [[-60, 0], [900, 1]], l: [[-120, -1], [1000, 1], [1500, -1], [3300, 1]] } }),
};
/** Old foil was not the same all along: whole pictures of it came with the years. */
export const holoOf = (day: string): Pick<Way, "foil" | "window"> => (day < "2003-07" ? { foil: "cosmos", window: true } : day < "2011-04" ? { foil: "weave", window: true } : day < "2017" ? { foil: "ice", window: true } : day < "2020-02" ? { foil: "water", window: true } : day < "2023-03" ? { foil: "beams", window: true } : { foil: "beams", window: false });

/** The best five of a set turn up like others of their rarity, and then each does one thing more: another for each place. From when the rest is over. */
const ENCORE: { ms: number; moves: Moves; sounds: Way["sounds"] }[] = [
  // Once more all the way around, close, and its dust flies.
  { ms: 1750, sounds: [[120, "cardTurn"], [620, "crown"]], moves: { ry: [[0, 0], [1050, 360], [1750, 360]], s: [[0, 1], [620, 1.24], [1200, 1.08], [1750, 1]], y: [[0, 0], [560, -.03], [1200, 0]], d: [[0, 0], [620, 2.2], [1750, 0]], b: [[0, .8], [640, 2.4], [1750, .8]], l: [[0, -1.2], [700, -1.1], [1650, 1.2]] } },
  // Head over heels, up in the air, and down with some weight.
  { ms: 1650, sounds: [[80, "cardToss"], [900, "cardLand"], [930, "shine2"]], moves: { rx: [[0, 0], [900, 360], [1650, 360]], y: [[0, 0], [430, -.14], [900, .012], [1050, 0]], s: [[0, 1], [430, 1.1], [900, .94], [1080, 1.06], [1650, 1]], d: [[840, 0], [960, 1.9], [1650, 0]], b: [[840, .8], [950, 2.2], [1650, .8]], l: [[850, -1.2], [1600, 1.2]] } },
  // Two heartbeats, and it glows with them.
  { ms: 1700, sounds: [[90, "star2"], [690, "shine1"]], moves: { s: [[0, 1], [190, 1.13], [480, 1.01], [560, 1.01], [780, 1.21], [1300, 1.03], [1700, 1]], b: [[0, .8], [190, 2], [500, .8], [780, 2.7], [1700, .8]], d: [[0, 0], [200, .8], [540, .3], [800, 1.9], [1700, 0]], l: [[500, -1.2], [1500, 1.2]] } },
  // Like a coin that comes to rest.
  { ms: 1800, sounds: [[60, "star3"], [760, "shine1"]], moves: { rx: [[0, 0], [170, 19], [380, 0], [580, -15], [780, 0], [970, 10], [1160, 0], [1340, -5], [1800, 0]], ry: [[0, 0], [170, 0], [380, 21], [580, 0], [780, -15], [970, 0], [1160, 9], [1340, 0], [1800, 0]], s: [[0, 1], [300, 1.12], [1300, 1.06], [1800, 1]], d: [[0, 0], [380, 1.1], [1800, 0]], b: [[0, .8], [380, 1.8], [1800, .8]], l: [[0, -1.2], [600, 1], [1200, -1], [1800, 1.2]] } },
  // A hop to one side and to the other.
  { ms: 1500, sounds: [[260, "cardLand"], [620, "cardLand"], [640, "star3"]], moves: { y: [[0, 0], [160, -.07], [330, 0], [510, -.09], [700, 0]], rz: [[0, 0], [160, -8], [330, -5], [510, 9], [700, 4], [900, -2], [1100, 0]], s: [[0, 1], [330, .97], [510, 1.1], [700, .95], [860, 1.05], [1500, 1]], d: [[600, 0], [720, 1.6], [1500, 0]], b: [[620, .8], [720, 1.9], [1500, .8]], l: [[640, -1.2], [1400, 1.2]] } },
];
const BESTS = new Map<string, Way>();
export function wayOf(sign: Sign, nth?: number): Way {
  const own = SIGN[sign], more = nth === undefined ? undefined : ENCORE[nth % ENCORE.length], key = `${sign} ${nth}`;
  if (!more) return own;
  const made = BESTS.get(key);
  if (made) return made;
  const moves: Moves = { ...own.moves };
  // Everything goes on from where it is: all the way round is as good as nothing.
  for (const n of TRACKS) if (more.moves[n]) { const was = own.moves[n] ?? [], last = was.at(-1)?.[1] ?? (n === "s" ? 1 : 0), from = own.ms, add = n[0] === "r" ? last : 0; moves[n] = [...was.filter(([ms]) => ms < from), [from, last], ...more.moves[n]!.map(([ms, is]): [number, number] => [from + ms + 1, is + add])]; }
  const way = { ...own, ms: own.ms + more.ms, moves, sounds: [...own.sounds, ...more.sounds.map(([ms, sound]): [number, Sound] => [own.ms + ms, sound])] };
  BESTS.set(key, way);
  return way;
}
