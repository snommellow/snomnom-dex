// How a card shines, by what kind of card it is: in the hand, when it is brought to life, and when it is pulled (components/sheen.ts).
// A card is one flat thing. What tells whoever is on it from what is behind them is only the finish: they are ink with a soft gloss, and the foil is round them.
// There are five ways, and this is all there is to them. Which one a card has follows from its rarity, its name and its foil, so a set that comes out tomorrow has them too.
import { isStrong } from "./pop";

export const MOODS = ["paper", "cosmos", "scene", "strong", "grail"] as const;
export type Mood = (typeof MOODS)[number];
export interface Sheen {
  /** Dull light over the paper, everywhere. */ matte: number;
  /** Around whoever is on it. The printed foil (lib/foil.ts): */ foil: number;
  /** a band of light, */ sweep: number;
  /** colours that go past each other in two layers, */ prism: number;
  /** specks that light up, */ glint: number;
  /** the edge of the picture, */ rim: number;
  /** and a thin light on their outline, on the side the light is on. */ edge: number;
  /** On them: a wide and soft light, */ satin: number;
  /** a narrower one, */ gloss: number;
  /** and fine lines pressed into the ink. */ etch: number;
}
const NONE: Sheen = { matte: 0, foil: 1, sweep: 0, prism: 0, glint: 0, rim: 0, edge: 0, satin: 0, gloss: 0, etch: 0 };
export const SHEEN: Record<Mood, Sheen> = {
  // Common and uncommon ones: paper, and the light on it.
  paper: { ...NONE, foil: 0, matte: 1 },
  // Holos: the foil of their time in the picture, behind them.
  cosmos: { ...NONE, rim: .7, satin: .8 },
  // Illustrations and full arts: hardly more than another gloss on them.
  scene: { ...NONE, foil: .85, sweep: .3, satin: .45, gloss: 1 },
  // ex, GX, V and the like: a strong band of light round them, and a crisp one on their outline.
  strong: { ...NONE, sweep: 1, edge: 1, satin: .6 },
  // The rarest: colours in layers and specks of light round them, and fine lines on them.
  grail: { ...NONE, prism: 1, glint: 1, edge: .4, satin: .4, etch: 1 },
};
export const SHEENS = Object.keys(NONE) as (keyof Sheen)[];

/** By its foil alone (lib/foil.ts), for a card nothing else is known of. */
export const moodByFoil = (finish = "n"): Mood => (/[hax]/.test(finish) ? "cosmos" : finish === "w" ? "strong" : /[ts]/.test(finish) ? "scene" : finish === "g" ? "grail" : "paper");
const GRAIL = /special|crown|hyper|secret|rainbow|immersive|black white|futuristic|rgb|mega attack|^(SAR|IM|UR|CR)$/i, SCENE = /illustration|art rare|^(AR|SR|S|SSR)$|super rare|shiny|trainer gallery/i;
export function moodOf({ rare = "", name, series, finish = "n", full }: { rare?: string; name: string; series: string; finish?: string; /** Its picture fills the card. */ full?: boolean }): Mood {
  if (/[nri]/.test(finish)) return "paper";
  if (finish === "g" || GRAIL.test(rare) || / (☆|★)( δ)?$/.test(name)) return "grail";
  if (full || finish === "t" || finish === "s" || SCENE.test(rare)) return "scene";
  if (finish === "w" || isStrong(name, series)) return "strong";
  return "cosmos";
}
