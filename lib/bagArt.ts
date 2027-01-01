// The bags as the games drew them, and how each shows which pocket is open: a flap that hangs down, a part of it in red, or the pouch itself open and in a colour of its own.
// The pictures are the games' own. Three are kept here (public/bags): the one of HeartGold and SoulSilver, read out of the game's own file (bag_graphics 2 and 3), and those of Black and White and their second part, put together from the single pouches of the game. Only the shut, pink bag of Black and White is coloured after its pictures, and the pouches that have nothing of ours in them (berries, free space) are grey: pressing those does nothing. Which look each belongs to: lib/shopGame.ts.
/** What is there to open, one's binders, the sets one has begun, and the loose cards. */
export type Pocket = "packs" | "binder" | "sets" | "box";
type Spot = [number, number][];
export interface BagArt {
  src: string; w: number; h: number;
  /** One below the other in the picture: which of them is for which pocket. */
  frames?: Record<Pocket, number>;
  /** Pockets that game had and we have nothing for: their part of it is grey, and nothing happens when it is pressed. */
  rest?: number[];
  /** With every pocket shut. */
  shut?: number;
  /** So many frames further on is the same pocket in its colour, but not open yet. */
  half?: number;
  /** Where one presses for a pocket, by its outline. */
  spots?: Record<Pocket, Spot>;
  /** Only this much of each: x, y. */
  from?: [number, number];
  /** Every dot is as high and wide in the picture as it is here, but there are more of them in a row there. */
  wide?: number; high?: number;
  /** What is behind it goes. */
  clear?: string[];
  /** One dot colour for another: what the same bag looked like in the game before. */
  paint?: Record<string, string>;
}
const PRET = "https://raw.githubusercontent.com/pret/", BAGS = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/bags/`;
export const BAG_ART: Record<string, BagArt> = {
  GS: { src: `${PRET}pokecrystal/master/gfx/pack/pack.png`, w: 30, h: 22, from: [5, 1], wide: 40, high: 24, frames: { packs: 3, binder: 0, sets: 2, box: 1 }, paint: { aaaaaa: "389838", ffffff: "f8f8f8" } },
  RS: { src: `${PRET}pokeemerald/master/graphics/bag/bag_male.png`, w: 64, h: 64, frames: { packs: 3, binder: 2, sets: 4, box: 1 }, shut: 0, clear: ["73c5a4"], paint: { "205229": "604040", "626273": "606070", "4aa45a": "b89858", "52c56a": "d8a858", "9cff83": "f8e0b0", "73ff8b": "f8d090", "62de7b": "f8c058", "398b4a": "907050" } },
  FRLG: { src: `${PRET}pokefirered/master/graphics/interface/bag_male.png`, w: 64, h: 64, frames: { packs: 1, binder: 3, sets: 0, box: 2 }, shut: 0 },
  DP: { src: `${PRET}pokeplatinum/main/res/graphics/bag/bag_sprite_male.png`, w: 64, h: 64, frames: { packs: 1, binder: 0, sets: 2, box: 3 }, rest: [4, 5, 6, 7], clear: ["bdeecd"], paint: { "738bbd": "887038", bdcde6: "c0a040", ffffff: "e8d068", e6eef6: "e0b058", "316a94": "505050", "4a6a8b": "705830", "9cb4de": "a08038", "1883cd": "707070", ff9494: "e87068", ff8383: "e05858", ffc5c5: "f08880", ff7b73: "e05858", e65252: "b04040", ff5a5a: "c05040" } },
  HGSS: { src: `${BAGS}hgss.png`, w: 64, h: 64, frames: { packs: 0, binder: 1, sets: 2, box: 3 }, rest: [4, 5, 6, 7] },
  BW: { src: `${BAGS}bw.png`, w: 111, h: 126, frames: { packs: 0, binder: 1, sets: 2, box: 3 }, half: 4, spots: {
    sets: [[0, 75], [20, 74], [34, 88], [34, 118], [0, 120]], box: [[38, 96], [58, 80], [75, 90], [75, 105], [55, 124], [38, 116]], binder: [[64, 26], [111, 26], [111, 73], [64, 73]], packs: [[0, 27], [40, 0], [63, 0], [63, 92], [0, 92]] } },
  B2W2: { src: `${BAGS}b2w2.png`, w: 111, h: 134, frames: { packs: 0, binder: 1, sets: 2, box: 3 }, half: 4, spots: {
    sets: [[0, 72], [20, 72], [35, 90], [35, 115], [0, 119]], box: [[30, 111], [55, 88], [69, 99], [69, 113], [50, 134], [30, 130]], binder: [[66, 53], [111, 53], [111, 84], [66, 84]], packs: [[0, 17], [52, 17], [52, 79], [0, 79]] } },
};
const hex = (d: Uint8ClampedArray, at: number) => ((1 << 24) | (d[at] << 16) | (d[at + 1] << 8) | d[at + 2]).toString(16).slice(1);
export const inSpot = (spot: Spot, x: number, y: number) => spot.reduce((on, [ax, ay], i) => { const [bx, by] = spot[(i + spot.length - 1) % spot.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
type Dots = { data: Uint8ClampedArray; width: number };
const dotAt = (art: BagArt, all: Dots, frame: number, x: number, y: number) => ((y + (art.from?.[1] ?? 0) + frame * (art.high ?? art.h)) * all.width + x + (art.from?.[0] ?? 0)) * 4;
/** Whether this one of the pictures lights up that dot: it is then another one than in the rest of them. */
function lit(art: BagArt, all: Dots, frame: number, x: number, y: number) {
  const now = hex(all.data, dotAt(art, all, frame, x, y));
  return Object.values(art.frames!).filter((f) => f !== frame).slice(0, 2).every((f) => hex(all.data, dotAt(art, all, f, x, y)) !== now);
}
/** What is pressed there, on a bag that lights up a part for each pocket: that pocket, `false` for a grey one, nothing anywhere else. */
export function partAt(art: BagArt, all: Dots, x: number, y: number): Pocket | false | undefined {
  if (art.rest?.some((f) => lit(art, all, f, x, y))) return false;
  return art.rest && (Object.keys(art.frames!) as Pocket[]).find((p) => lit(art, all, art.frames![p], x, y));
}
/** What is to be seen with this pocket open, dot for dot; without one with all of them shut. */
export function bagDots(art: BagArt, all: Dots, pocket?: Pocket, half?: boolean): Uint8ClampedArray<ArrayBuffer> {
  const { w, h } = art, out = new Uint8ClampedArray(w * h * 4), frame = pocket ? (art.frames?.[pocket] ?? 0) + (half ? art.half ?? 0 : 0) : art.shut ?? 0, clear = new Set(art.clear);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const from = dotAt(art, all, frame, x, y), was = hex(all.data, from);
    if (!all.data[from + 3] || clear.has(was)) continue;
    const now = art.paint?.[was], dot = now ? [0, 2, 4].map((i) => parseInt(now.slice(i, i + 2), 16)) : [all.data[from], all.data[from + 1], all.data[from + 2]];
    if (art.rest?.some((f) => lit(art, all, f, x, y))) { const l = Math.round(58 + (dot[0] * .3 + dot[1] * .5 + dot[2] * .2) * .42); dot.splice(0, 3, l, l, l + 6); }
    out.set([...dot, 255], (y * w + x) * 4);
  }
  return out;
}
