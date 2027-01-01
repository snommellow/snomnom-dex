// The natures as they are in the games since Ruby & Sapphire: one stat grows faster, one slower, and by the same two a Pokémon likes its food.
import type { PokemonSummary } from "./pokeapi";
import { formNumber } from "./places";
import type { Mood } from "./portraits";

export const STATS = ["Attack", "Defense", "Sp. Atk", "Sp. Def", "Speed"] as const;
export type Stat = (typeof STATS)[number];
export const FLAVORS = ["spicy", "sour", "dry", "bitter", "sweet"] as const;
/** What a stat is called, its colour, who stands for it, and the berry that tastes of it: with its picture in Scarlet & Violet. */
export const ABOUT: Record<Stat, { color: string; face: number; flavor: (typeof FLAVORS)[number]; berry: string; pic: string }> = {
  Attack: { color: "#c8432b", face: 68, flavor: "spicy", berry: "figy", pic: "8/82/Miniature_Baie_Figuy_EV.png" },
  Defense: { color: "#a86a12", face: 95, flavor: "sour", berry: "iapapa", pic: "7/70/Miniature_Baie_Papaya_EV.png" },
  "Sp. Atk": { color: "#3a63c4", face: 65, flavor: "dry", berry: "wiki", pic: "6/68/Miniature_Baie_Wiki_EV.png" },
  "Sp. Def": { color: "#2f7d45", face: 242, flavor: "bitter", berry: "aguav", pic: "2/2c/Miniature_Baie_Gowav_EV.png" },
  Speed: { color: "#b83c78", face: 135, flavor: "sweet", berry: "mago", pic: "1/17/Miniature_Baie_Mago_EV.png" },
};

// By the number the games know them by: five to a stat that goes up, in the order of the one that goes down.
const ORDER: Stat[] = ["Attack", "Defense", "Speed", "Sp. Atk", "Sp. Def"];
const NAMES = "Hardy Lonely Brave Adamant Naughty Bold Docile Relaxed Impish Lax Timid Hasty Serious Jolly Naive Modest Mild Quiet Bashful Rash Calm Gentle Sassy Careful Quirky".split(" ");
export interface Nature { id: string; name: string; /** Neither, where the same one would go both up and down. */ up?: Stat; down?: Stat }
export const NATURES: Nature[] = NAMES.map((name, i) => { const up = ORDER[Math.floor(i / 5)], down = ORDER[i % 5]; return { id: name.toLowerCase(), name, ...(up !== down && { up, down }) }; });
export const natureOf = (up: Stat, down: Stat): Nature => NATURES[ORDER.indexOf(up) * 5 + ORDER.indexOf(down)];
/** The tab it is under. */
export const EVEN = "No change";
export const tabOf = (n: Nature): string => n.up ?? EVEN;
export const TABS = [...STATS.map((s) => ({ is: s as string, name: s as string, color: ABOUT[s].color, face: ABOUT[s].face })), { is: EVEN, name: EVEN, color: "#5d5a78", face: 132 }];

/** The five stats of everybody, by the number of their pictures. */
export type StatBook = Record<number, number[]>;
const five = (stats: { name: string; value: number }[] | null | undefined) => { const list = STATS.map((s) => stats?.find((x) => x.name === s)?.value ?? 0); return list.every(Boolean) ? list : null; };
export function statBook(pokemon: PokemonSummary[]): StatBook {
  const out: StatBook = {};
  for (const p of pokemon) {
    const own = five(p.stats);
    for (const f of p.altForms) { const list = five(f.stats) ?? own; if (list) out[formNumber(f.artworkUrl, p.id)] = list; }
    if (own) out[p.id] = own;
  }
  return out;
}
/** What its stats are at level 50, born with the best and never trained. */
export const atFifty = (base: number, times = 1) => Math.floor((Math.floor(((2 * base + 31) * 50) / 100) + 5) * times + 1e-9);
export const timesOf = (n: Nature, s: Stat) => (n.up === s ? 1.1 : n.down === s ? .9 : 1);

/** Whom it makes the most of: what goes up is the best they have, and what goes down their worst. */
export function suits(n: Nature, stats: number[]): boolean {
  const most = Math.max(...stats), least = Math.min(...stats), only = (v: number, s: Stat) => stats[STATS.indexOf(s)] === v && stats.filter((x) => x === v).length === 1;
  return n.up ? most !== least && only(most, n.up) && only(least, n.down!) : most === least;
}

export const tasteOf = (n: Nature, s: Stat): "loves" | "leaves" | "eats" => (n.up === s ? "loves" : n.down === s ? "leaves" : "eats");
/** As it stands in the summary of Diamond & Pearl. */
export const foodLine = (n: Nature) => (n.up ? `Likes ${ABOUT[n.up].flavor} food.` : "Happily eats anything.");
export const effectLine = (n: Nature) => (n.up ? `Its ${n.up} is 10% higher and its ${n.down} 10% lower. It likes ${ABOUT[n.up].flavor} food and hates ${ABOUT[n.down!].flavor} food.` : "No stat goes up or down. It happily eats anything.");

// Toxel becomes one of two, by its nature.
const LOW_KEY = new Set(["lonely", "bold", "relaxed", "timid", "serious", "modest", "mild", "quiet", "bashful", "calm", "gentle", "careful"]);
export const TOXEL = { id: 848, amped: 849, low: 10184 };
export const toxtricityOf = (n: Nature) => (LOW_KEY.has(n.id) ? TOXEL.low : TOXEL.amped);
/** There is one mint for each that changes something, and a single one for those that don’t. */
export const mintOf = (n: Nature) => (n.up ? n : NATURES[12]);

/** How each behaves: what it does, the face it makes, and who shows it first. */
export const MANNERS: Record<string, { does: string; mood: Mood; who: number; /** Not a sound from it. */ mute?: true }> = {
  hardy: { does: "X won’t give in, whatever comes!", mood: "Determined", who: 494 }, lonely: { does: "X looks around for somebody…", mood: "Sad", who: 136 },
  brave: { does: "X marches right up to you!", mood: "Determined", who: 727 }, adamant: { does: "X digs in and won’t budge!", mood: "Determined", who: 445 }, naughty: { does: "X is up to something…", mood: "Joyous", who: 354 },
  bold: { does: "X isn’t scared of anybody!", mood: "Determined", who: 279 }, docile: { does: "X does just as it’s told.", mood: "Happy", who: 490 }, relaxed: { does: "X is taking it easy.", mood: "Happy", who: 324 },
  impish: { does: "X jumps out to scare you!", mood: "Joyous", who: 862 }, lax: { does: "X can’t be bothered…", mood: "Sigh", who: 114 },
  timid: { does: "X backs away, shaking…", mood: "Worried", who: 677 }, hasty: { does: "X can’t stand still for a second!", mood: "Surprised", who: 135 }, serious: { does: "X gives a single nod.", mood: "Normal", who: 362 },
  jolly: { does: "X hops about for joy!", mood: "Joyous", who: 428 }, naive: { does: "X wonders what that is!", mood: "Surprised", who: 418 },
  modest: { does: "X takes a small bow.", mood: "Happy", who: 655 }, mild: { does: "X rocks gently to and fro.", mood: "Happy", who: 196 }, quiet: { does: "X doesn’t make a sound.", mood: "Normal", who: 858, mute: true },
  bashful: { does: "X looks away, all shy.", mood: "Worried", who: 492 }, rash: { does: "X rushes in and takes a tumble!", mood: "Stunned", who: 441 },
  calm: { does: "X breathes in… and out.", mood: "Normal", who: 350 }, gentle: { does: "X leans in for a cuddle.", mood: "Happy", who: 706 }, sassy: { does: "X looks the other way. Hmph!", mood: "Sigh", who: 700 },
  careful: { does: "X takes one small step at a time…", mood: "Worried", who: 197 }, quirky: { does: "X twirls for no reason at all!", mood: "Joyous", who: 327 },
};
