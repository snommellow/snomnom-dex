// Which pulled cards go into the binder by themselves. One picks the rarities; the others go on the pile.
import { binder, type OwnedCard } from "./binder";
import { cardKey } from "./fullArtCards";

/** What there is to choose from: by the marks that are printed on them, in the sets and in the app. The first that fits is it. */
export const SORTS = [
  { id: "common", text: "Common and Uncommon", is: /^(Common|Uncommon|)$/ },
  { id: "rare", text: "Rare and Holo Rare", is: /^(Holo )?Rare$/ },
  { id: "promo", text: "Promo", is: /promo/i },
  { id: "crown", text: "Crown Rare", mark: ["crown", 1, "gold"], is: /crown/i },
  { id: "immersive", text: "Immersive Rare", mark: ["star", 3, "gold"], is: /immersive/i },
  { id: "gold", text: "Hyper Rare, all gold", mark: ["star", 3, "gold"], is: /hyper/i },
  { id: "special", text: "Special Illustration Rare", mark: ["star", 2, "gold"], is: /special (illustration|art)/i },
  { id: "art", text: "Illustration Rare", mark: ["star", 1, "gold"], is: /illustration|^art rare/i },
  { id: "super", text: "Super Rare in Pocket", mark: ["star", 2, "gold"], is: /^super rare/i },
  { id: "shiny", text: "Shiny", mark: ["shiny", 1, "gold"], is: /shiny/i },
  { id: "ultra", text: "Ultra Rare", mark: ["star", 2, "silver"], is: /ultra/i },
  { id: "secret", text: "Secret and Rainbow Rare", mark: ["star", 1, "rainbow"], is: /secret|rainbow/i },
  { id: "double", text: "Double Rare", mark: ["star", 2, "black"], is: /double/i },
  { id: "ace", text: "ACE SPEC", mark: ["star", 1, "pink"], is: /\bace\b/i },
  // Whatever comes with a new set is among these.
  { id: "other", text: "Any other special card", is: /./ },
] as const satisfies readonly { id: string; text: string; is: RegExp; mark?: readonly [mark: "star" | "crown" | "shiny", times: number, ink: string] }[];
export type SortId = (typeof SORTS)[number]["id"];
/** In the order one reads them: the rarest first. */
export const SHOWN: SortId[] = ["crown", "immersive", "gold", "special", "art", "super", "shiny", "secret", "ultra", "ace", "double", "other", "promo", "rare", "common"];
export const sortOf = (rare = ""): SortId => SORTS.find((s) => s.is.test(rare))!.id;
/** Until one chooses: all that make one look twice. */
export const HITS: readonly SortId[] = SHOWN.filter((s) => !["promo", "rare", "common"].includes(s));
export const goesIn = (picked: readonly SortId[], rare?: string) => picked.includes(sortOf(rare));
/** What it was before there was a choice of each. */
const LEVELS: Record<string, readonly SortId[]> = { off: [], rare: HITS, art: HITS.filter((s) => !["double", "ace", "other"].includes(s)), best: ["crown", "immersive", "gold", "special", "secret"], all: SHOWN };
export function readPicked(saved: string | null): readonly SortId[] {
  if (saved && Object.hasOwn(LEVELS, saved)) return LEVELS[saved];
  try { const list: unknown = JSON.parse(saved ?? ""); if (Array.isArray(list)) return SHOWN.filter((s) => list.includes(s)); } catch { /* nothing chosen yet */ }
  return HITS;
}

const KEY = "snomnom-auto-binder";
let now: readonly SortId[] | undefined;
const listeners = new Set<() => void>();
export const autoBinder = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  get(): readonly SortId[] { if (!now) try { now = readPicked(localStorage.getItem(KEY)); } catch { now = HITS; } return now; },
  none: (): readonly SortId[] => HITS,
  set(picked: readonly SortId[]) { now = SHOWN.filter((s) => picked.includes(s)); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* just this once */ } listeners.forEach((l) => l()); },
};
/** Puts those that are good enough in, unless they are there. */
export function putGoodOnesIn(cards: { owned: OwnedCard; rare?: string }[], picked = autoBinder.get()): number {
  const mine = binder.get(), fresh = new Map(cards.filter((c) => c.owned.url && goesIn(picked, c.rare) && !mine[cardKey(c.owned.url)]).map((c) => [cardKey(c.owned.url), c.owned]));
  fresh.forEach((c) => binder.toggle(c));
  return fresh.size;
}
