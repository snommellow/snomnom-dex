// Which booster pack a card is in, and how many of them it takes.
import { chanceOf, ruleOf } from "./openPack";
import { showCard, type SetFace, type SetRow, type ShownCard } from "./tcgSets";

export interface WhereFrom { /** Which of the set's packs, counted from 0. */ packs: number[]; /** One in so many packs has it: nothing when nobody knows. */ oneIn?: number; /** The app says so itself; for the printed ones it is what people counted. */ sure?: boolean }
/** `rows` are all the cards of its set, and `along` those of the one that comes in the same packs. `main` is the set the packs are of. */
export function whereFrom(card: ShownCard, main: SetFace, rows: SetRow[], along?: { set: SetFace; rows: SetRow[] }): WhereFrom {
  const all = [...rows.map((r) => showCard(main, r)), ...(along?.rows ?? []).map((r) => showCard(along!.set, r))], it = all.find((c) => c.set.id === card.set.id && c.number === card.number);
  const packs = it?.from ?? main.packs.map((_, i) => i), rule = it && ruleOf(all);
  if (!it || !rule) return { packs };
  // The packs of the app each have cards of their own.
  const share = chanceOf(it, it.from ? all.filter((c) => !c.from || c.from.includes(packs[0])) : all, rule);
  return share > 0 ? { packs, oneIn: Math.max(1, Math.round(1 / share)), sure: rule.by === "app" } : { packs };
}
/** "https://…/mega_mewtwo_x.png" as the pack is called. */
export const packName = (url: string) => { const file = decodeURIComponent(url).match(/\/packs\/art\/[^/]+\/([a-z0-9_-]+)\.png/)?.[1]; return file && !/^vol_/.test(file) ? file.replace(/_/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bEx\b/, "ex").replace(/^Ho Oh$/, "Ho-Oh") : undefined; };
