// The packs opened here and what came out of them, for the page of one's luck. It stays in this browser.
import { saved } from "./account";
import { cardKey } from "./fullArtCards";
import { tierOf } from "./openPack";

/** A card worth remembering. `chance` is that of a pack having this very one. */
export interface Pull { url: string; thumb: string; name: string; set: string; day: string; rare?: string; price?: number; chance: number }
export interface Pulls {
  packs: number; cards: number;
  /** In dollars: what the printed packs would have been, and what came out of them. */
  cost: number; worth: number;
  sets: Record<string, { name: string; packs: number }>;
  rares: Record<string, number>;
  /** Every card by its key: how many times. */
  seen: Record<string, number>;
  /** The rarest first. */
  best: Pull[];
  /** The one that came the most. */
  often?: { url: string; thumb: string; name: string; times: number };
  /** The pack that was worth the most, or the rarest of the app. */
  top?: { set: string; day: string; worth: number; cards: { url: string; thumb: string; name: string }[] };
  /** Good cards so far, and how many there would be on average. */
  hits: number; hoped: number;
  /** Packs since the last good card, and the longest that ever took. */
  dry: number; driest: number;
  /** How many good ones, and how many of the very best, there would have been on average since the last one came. */
  owed: number; owedTop: number;
  days: Record<string, number>; first: string;
}
export const NO_PULLS: Pulls = { packs: 0, cards: 0, cost: 0, worth: 0, sets: {}, rares: {}, seen: {}, best: [], hits: 0, hoped: 0, dry: 0, driest: 0, owed: 0, owedTop: 0, days: {}, first: "" };

export interface PulledCard { url: string; thumb: string; name: string; rare?: string; price?: number; guess?: true; chance?: number; set: { name: string } }
/** With one more pack in it. */
export function withPack(was: Pulls, pack: { set: { id: string; name: string; price?: number }; cards: PulledCard[]; hope: number; /** Of the very best ones. */ hopeTop?: number; day: string }): Pulls {
  const { set, cards, hope, hopeTop = 0, day } = pack, good = cards.filter((c) => tierOf(c.rare) > 1).length, worth = cards.reduce((n, c) => n + (c.guess ? 0 : c.price ?? 0), 0);
  const seen = { ...was.seen }, rares = { ...was.rares };
  let often = was.often;
  for (const c of cards) {
    const key = cardKey(c.url), times = (seen[key] = (seen[key] ?? 0) + 1);
    if (c.rare) rares[c.rare] = (rares[c.rare] ?? 0) + 1;
    if (times > 1 && times > (often?.times ?? 1)) often = { url: c.url, thumb: c.thumb, name: c.name, times };
  }
  const best = [...was.best, ...cards.filter((c) => tierOf(c.rare) > 0 && c.chance).map((c): Pull => ({ url: c.url, thumb: c.thumb, name: c.name, set: c.set.name, day, ...(c.rare ? { rare: c.rare } : {}), ...(c.price && !c.guess ? { price: c.price } : {}), chance: c.chance! }))].sort((a, b) => a.chance - b.chance).slice(0, 10);
  const dry = good ? 0 : was.dry + 1;
  return {
    packs: was.packs + 1, cards: was.cards + cards.length, cost: was.cost + (worth ? set.price ?? 0 : 0), worth: was.worth + worth,
    sets: { ...was.sets, [set.id]: { name: set.name, packs: (was.sets[set.id]?.packs ?? 0) + 1 } }, rares, seen, best, ...(often ? { often } : {}),
    ...(worth > (was.top?.worth ?? 0) ? { top: { set: set.name, day, worth, cards: cards.toSorted((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 5).map(({ url, thumb, name }) => ({ url, thumb, name })) } } : was.top ? { top: was.top } : {}),
    hits: was.hits + good, hoped: was.hoped + hope, dry, driest: Math.max(was.driest, dry), owed: good ? 0 : was.owed + hope, owedTop: cards.some((c) => tierOf(c.rare) > 2) ? 0 : was.owedTop + hopeTop, days: { ...was.days, [day]: (was.days[day] ?? 0) + 1 }, first: was.first || day,
  };
}

/** Cards that come along without any luck: the one in a box, or a kit. `cost` is what a kit goes for. */
export function withCards(was: Pulls, cards: PulledCard[], cost = 0): Pulls {
  const seen = { ...was.seen };
  for (const c of cards) seen[cardKey(c.url)] = (seen[cardKey(c.url)] ?? 0) + 1;
  return { ...was, seen, cards: was.cards + cards.length, cost: was.cost + cost, worth: was.worth + cards.reduce((n, c) => n + (c.guess ? 0 : c.price ?? 0), 0) };
}

/** Of a hundred people who opened the same packs, how many got fewer good cards. Unknown until there was something to hope for. */
export function luckOf({ hits, hoped }: Pick<Pulls, "hits" | "hoped">): number | undefined {
  if (hoped < 0.7) return;
  // Rare things that come one by one: each number of them has its own chance, and those with just as many count for a half.
  let part = Math.exp(-hoped), fewer = 0;
  if (!part) { const z = (hits - hoped) / Math.sqrt(hoped); return Math.round(100 / (1 + Math.exp(-1.7 * z))); }
  for (let k = 0; k < hits; k++) { fewer += part; part *= hoped / (k + 1); }
  return Math.max(0, Math.min(100, Math.round((fewer + part / 2) * 100)));
}
export const luckWord = (luck: number) => (luck >= 97 ? "Shiny charm luck" : luck >= 80 ? "Very lucky" : luck >= 60 ? "Lucky" : luck > 40 ? "Just as expected" : luck > 20 ? "A bit unlucky" : luck > 3 ? "Unlucky" : "Jigglypuff sang to your packs");

const text = (x: unknown, most = 400): x is string => typeof x === "string" && x.length <= most;
const count = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : 0);
const counts = (x: unknown): Record<string, number> => Object.fromEntries(Object.entries(x && typeof x === "object" ? x : {}).filter(([, n]) => count(n) > 0)) as Record<string, number>;
const picture = (c: { url?: unknown; thumb?: unknown; name?: unknown } | null | undefined): c is { url: string; thumb: string; name: string } => !!c && text(c.url) && c.url.startsWith("https://") && text(c.thumb) && (!c.thumb || c.thumb.startsWith("https://")) && text(c.name);
/** What was saved, without anything that doesn't belong there. */
export function readPulls(saved: string | null): Pulls {
  try {
    const p = JSON.parse(saved ?? "null") as Partial<Pulls> | null;
    if (!p || !count(p.packs)) return NO_PULLS;
    return {
      packs: count(p.packs), cards: count(p.cards), cost: count(p.cost), worth: count(p.worth), hits: count(p.hits), hoped: count(p.hoped), dry: count(p.dry), driest: count(p.driest), owed: count(p.owed ?? count(p.dry) * (count(p.hoped) / count(p.packs))), owedTop: count(p.owedTop), first: text(p.first, 10) ? p.first : "",
      sets: Object.fromEntries(Object.entries(p.sets ?? {}).filter(([, s]) => text(s?.name) && count(s.packs))), rares: counts(p.rares), seen: counts(p.seen), days: counts(p.days),
      best: (Array.isArray(p.best) ? p.best : []).filter((b) => picture(b) && text(b.set) && text(b.day, 10) && count(b.chance) > 0),
      ...(picture(p.often) && count(p.often.times) ? { often: p.often } : {}), ...(p.top && text(p.top.set) && count(p.top.worth) && Array.isArray(p.top.cards) && p.top.cards.every(picture) ? { top: p.top } : {}),
    };
  } catch { return NO_PULLS; }
}

const kept = saved("snomnom-pulls", readPulls, NO_PULLS);
export const pulls = { ...kept, set: (next: Pulls) => kept.put(next) };
