// The true shape of the picture on a card: the badge of what it evolved from, the line beside it and round corners cut into its box (lib/foil.ts), and foil ends there.
// scripts/generate-frames.ts measures it on the cards themselves, once for those that evolved from another and once for the others of every time.
import type { Foils } from "./foil";
import { rows } from "./foil";

/** Red is the picture, green the badge of whom it evolved from. Each in a field of its own on public/frames.webp, side by side in rows. */
export const SHAPE = { w: 360, h: 503, across: 6 };
/** Less of its box than this is not a picture but a mistake. */
export const ENOUGH = .85;
/** From which cards a card has its frame: those of its own time, small sets those of the time they came out in. One nobody has measured yet looks like the newest. Nothing where every card has a frame of its own. */
export function frameTime({ id, series }: { id: string; series: string }, known: string[]): string | undefined {
  if (/^(cel25cc|30th-c)$/.test(id) || series === "misc") return;
  const small = id === "xy12" ? "xy12" : /^np$|^pop[1-5]$/.test(id) ? "ex" : /^pop[6-9]$/.test(id) ? "dp" : /^tk-/.test(id) ? id.split("-")[1].replace("hs", "hgss") : series === "mc" ? id.replace(/\d+/, "") : series;
  return known.includes(small) ? small : known.at(-1);
}
/** What it is called on the list of shapes. "Stage2" stands for all that evolved: their badge is in the same place. */
export const shapeName = (time: string, stage: string) => (stage === "Basic" ? `${time} basic` : /^(Stage|VMAX|VSTAR|MEGA)/.test(stage) ? `${time} evolved` : undefined);
export const timesOf = (shapes: string[]) => [...new Set(shapes.map((s) => s.split(" ")[0]))];
/** Notes for the cards of each set which shape they have. */
export function withFrames(foils: Foils, shapes: string[], cards: { key: string; shape?: string }[]) {
  for (const f of Object.values(foils)) delete f.frames;
  const all = new Map<string, Map<number, string[]>>();
  for (const { key, shape } of cards) {
    const at = key.lastIndexOf("-"), prefix = key.slice(0, at), nth = shape ? shapes.indexOf(shape) : -1;
    if (nth < 0 || !Object.hasOwn(foils, prefix)) continue;
    const by = all.get(prefix) ?? new Map<number, string[]>(); all.set(prefix, by.set(nth, [...(by.get(nth) ?? []), key.slice(at + 1)]));
  }
  for (const [prefix, by] of all) foils[prefix].frames = [...by].map(([nth, list]) => [rows(list), nth]);
  return foils;
}
