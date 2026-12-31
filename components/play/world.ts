// The parts of alive mode that everything else in it shares.
import type { Berry, Character } from "@/lib/characters";
import type { Shape } from "@/lib/typeWorlds";
import type { Pixels } from "./pixels";

/** Who somebody on the shelf is, by the key of its place. */
export interface Lively { id: number; name: string; /** Small, there at once. */ moving: string; /** The newest game's, large and moving. */ model?: string; /** Large and sharp, but still. */ picture: string; icon: string; /** Its number, or the name of its form, for its pictures in dots (lib/walkers.ts): with it, it walks about as one of those. */ dots?: string; flies: boolean; /** Its own, where a form's differs. */ heightM?: number; /** `null` when nobody knows. */ weightKg?: number | null; cry: string; types: string[]; shapes: Shape[]; colors: string[] }
export interface Floor { key: string; y: number; left: number; right: number; keys: string[] }
export type Feeling = "heart" | "note" | "surprise" | "question" | "anger" | "sweat" | "sleep" | "dots" | "star";

/** A scene being played by one or more of them. It goes on a step every frame, and gets the seconds since the last. */
export type Script = Generator<void, void, number>;
export interface Act { cast: Critter[]; run: Script; /** Only passing the time: somebody else may break in on it. */ idle?: boolean }

export interface Box { x: number; y: number; w: number; h: number; W: number; H: number; /** How many dots of it are the Pokémon. */ full: number }
export interface Critter {
  key: string; who: Lively; is: Character; el: HTMLElement; img: HTMLImageElement; bubble: HTMLElement | null; bubbleLeft: number;
  floor: string; x: number; y: number; w: number; h: number; dir: 1 | -1;
  /** Its own business, in a hand, thrown or falling, or adrift without gravity. */
  state: "own" | "held" | "air" | "drift";
  vx: number; vy: number; turn: number; spin: number;
  act: Act | null;
  /** What it is up to and why, in words, while it is in the middle of something. */
  doing?: string; why?: string;
  /** The bar over its head in a battle. */
  bar?: HTMLElement | null;
  /** How far it has gone, for its steps, and whether it is going now. */
  gone: number; going: number;
  /** Height above the floor, and what it is on its way to. */
  high: number; aim: number;
  lean: number; tall: number; sunk: number; clear: number;
  phase: number; asleep: boolean; fond: number; pokes: number; follows: number; busy: number;
  /** Whether there is only a still picture of it. */
  still: boolean;
  /** Where on its picture it is, if there is room left around it. */
  box: Box | null;
  /** Its pictures in dots, if it goes about as those. */
  pixels?: Pixels | null;
  /** Mushrooms make it bigger or smaller. */
  size: number;
  /** Falling, it goes by every shelf above this. */
  past?: number;
}
export type Magic = "candy" | "big" | "tiny";
/** How a scene between two of them leaves them. */
export type Meeting = "friendly" | "kind" | "play" | "fight" | "mean" | "hunt";
export interface Thing {
  kind: "berry" | "toy"; berry?: Berry; /** What it does to whoever eats it, instead of tasting of something. */ magic?: Magic; el: HTMLElement; x: number; y: number; vx: number; vy: number; turn: number; size: number;
  state: "held" | "air" | "rest" | "drift"; floor: string | null; bites: number; age: number;
}
export interface World {
  floors: Floor[]; critters: Critter[]; things: Thing[];
  pointer: { x: number; y: number; fast: number; near: boolean };
  night: boolean;
  floorOf: (c: Critter) => Floor | undefined;
  feel: (c: Critter, what: Feeling, seconds?: number) => void;
  /** Its element, or whatever is its own, thrown up around it. */
  burst: (c: Critter, count: number, shapes?: Shape[], ahead?: boolean) => void;
  cry: (c: Critter) => void;
  tell: (line: string) => void;
  /** Said whatever else is being said: who won, for one. */
  shout?: (line: string) => void;
  /** How much it has left in a battle, from 1 to 0. `null` puts the bar away. */
  health?: (c: Critter, left: number | null) => void;
  thump: (c: Critter) => void;
  remove: (t: Thing) => void;
  /** Has it drop what it was doing. */
  free: (c: Critter) => void;
  /** Only in the simulation, where they remember. */
  ate?: (c: Critter, what: Thing) => void;
  met?: (a: Critter, b: Critter, how: Meeting) => void;
  bond?: (a: Critter, b: Critter) => number;
}
export const some = (from: number, to: number) => from + Math.random() * (to - from);
export const oneOf = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const isLike = (c: Critter, ...natures: Character["natures"]) => natures.includes(c.is.natures[0]);
export const abit = (c: Critter, ...natures: Character["natures"]) => c.is.natures.some((n) => natures.includes(n));
