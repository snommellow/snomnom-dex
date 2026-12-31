// Pokémon Sleep's own sums: how often a helper helps, what its Berries are worth, and what its main skill does.
export const SPECIALTIES = ["Berries", "Ingredients", "Skills", "All"] as const;
export type Specialty = (typeof SPECIALTIES)[number];
export type SleepType = "Dozing" | "Snoozing" | "Slumbering";

export interface SleepStyle {
  name: string;
  // 1 to 5.
  stars: number;
  // The end of its picture's address, for sleepPicture().
  img?: string;
  // The lowest rank of Snorlax it comes to, 1 to 35, by the number of the island.
  from: Record<number, number>;
  // For finding it.
  exp: number; shards: number; candy: number;
}
export interface SleepEntry {
  img?: string;
  type: string;
  sleep: SleepType;
  good: Specialty;
  // Seconds between two helps at level 1.
  every: number;
  carry: number;
  // What it can bring: for the first, how many at level 1, 30 and 60; for the second at 30 and 60; for the third at 60.
  finds: [item: string, ...counts: number[]][];
  // Chance in a hundred that a help brings ingredients, or sets off its main skill.
  ingRate: number; skillRate: number;
  skill: string;
  // Friendship points to make friends.
  points: number;
  styles: SleepStyle[];
  // Dressed up for an event.
  costumes?: { name: string; img: string; styles: { img: string }[] }[];
  // What it takes to become it.
  way?: { candy: number; how: string };
}
export interface SleepSkill {
  name: string;
  // {n} is what `levels` gives.
  says: string;
  levels?: number[];
}
export interface Island {
  name: string;
  expert?: true;
  // The types of the Berries its Snorlax likes best. None where they change every week.
  likes?: string[];
  // Snorlax's Strength for each of the 35 ranks.
  ranks: number[];
  snorlax: string; ground: string; scene: string;
  /** An expert island: the one whose Berries its Snorlax goes by. */
  main?: string;
  /** Its picture is a map, without Snorlax. */
  empty?: true;
}
// lib/sleep.json: by the number of the species, then "" for itself or the slug of its form.
export interface SleepData {
  islands: Island[];
  items: Record<string, { name: string; img: string }>;
  berries: Record<string, { name: string; img: string; strength: number }>;
  skills: Record<string, SleepSkill>;
  entries: Record<string, Record<string, SleepEntry>>;
}
/** One Pokémon's part of it, with its forms. `ways` is what each evolution of the family takes there. */
export type SleepFile = SleepData["entries"][string] extends infer E ? Omit<SleepData, "entries"> & { entries: E; ways: Record<string, string> } : never;

export function sleepFile(id: number, family: number[], data: SleepData): SleepFile | undefined {
  const entries = data.entries[id];
  if (!entries) return undefined;
  const all = Object.values(entries), ways: Record<string, string> = {};
  for (const who of family) for (const [slug, e] of Object.entries(data.entries[who] ?? {})) if (e.way) ways[slug || who] = [`${e.way.candy} Candy`, e.way.how].filter(Boolean).join(". ");
  const only = <T>(from: Record<string, T>, keys: string[]) => Object.fromEntries(Object.entries(from).filter(([k]) => keys.includes(k)));
  return {
    islands: data.islands, entries, ways,
    items: only(data.items, all.flatMap((e) => e.finds.map(([item]) => item))),
    berries: only(data.berries, all.map((e) => e.type)),
    skills: only(data.skills, all.map((e) => e.skill)),
  };
}

const PICTURES = "https://www.pokepedia.fr/images/";
/** The whole picture, or one of the widths kept there. */
export function sleepPicture(img: string, width?: 300 | 1200): string {
  return width ? `${PICTURES}thumb/${img}/${width}px-${img.split("/").pop()}` : PICTURES + img;
}

// As far as levels go there for now.
export const MAX_SLEEP_LEVEL = 70;
/** Seconds between two helps. With more than 80 Energy it takes less than half as long. */
export const helpsEvery = (e: Pick<SleepEntry, "every">, level: number, rested: boolean) => Math.floor(e.every * ((501 - level) / 500) * (rested ? 0.45 : 1));
export const berryStrength = (base: number, level: number) => Math.max(base + level - 1, Math.round(1.025 ** (level - 1) * base));
export const berriesPerHelp = (e: Pick<SleepEntry, "good">) => (e.good === "Berries" || e.good === "All" ? 2 : 1);
/** What a slot can hold at the level it opens: its item and how many. */
export const slots = (e: Pick<SleepEntry, "finds">) => ([1, 30, 60] as const).map((level, i) => ({
  level, picks: e.finds.flatMap(([item, ...counts], nth) => (nth <= i && counts[i - nth] ? [{ item, count: counts[i - nth] }] : [])),
}));

const LEAGUES = [["Basic", 5], ["Great", 5], ["Ultra", 5], ["Master", 20]] as const;
export type RankName = (typeof LEAGUES)[number][0];
/** Rank 1 to 35 as the game says it: Basic 1 to Master 20. */
export function rankOf(rank: number): { name: RankName; step: number } {
  let step = rank;
  for (const [name, size] of LEAGUES) { if (step <= size) return { name, step }; step -= size; }
  return { name: "Master", step: 20 };
}
export function rankNumber(text: string): number | undefined {
  const [name, step] = text.trim().split(" ");
  let before = 0;
  for (const [league, size] of LEAGUES) { if (league === name && Number(step) >= 1 && Number(step) <= size) return before + Number(step); before += size; }
}
