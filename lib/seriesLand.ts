// Which region's map hangs behind the shelf of each series, and what stands on its banner. Worked out from its cards, so a new
// series has its own by itself.
import { plainName } from "./mascot";
import { DEX_REGIONS } from "./dexRegions";
import { inSetOrder } from "./setBinder";
import { regionOf } from "./shopPlace";
import { rarePlace, showCard, type SetFace, type ShownCard } from "./tcgSets";

type Card = Pick<ShownCard, "id" | "name">;
/** In the order they stand in. Where two next to each other are from the same region, the one with more of it keeps it, and the other shows
 * the region most of the rest of its cards are from. */
export function landsOf(series: Card[][]): string[] {
  const shares = series.map((cards) => {
    const known = cards.filter((c) => c.id), of = new Map<string, number>();
    for (const c of known) { const r = DEX_REGIONS.find((x) => c.id! >= x.from && c.id! <= x.to)?.name; if (r) of.set(r, (of.get(r) ?? 0) + 1 / known.length); }
    return of;
  });
  const lands = series.map((cards) => regionOf(cards));
  for (let i = 1; i < lands.length; i++) {
    if (lands[i] !== lands[i - 1]) continue;
    const share = (at: number) => shares[at].get(lands[at]) ?? 0, first = share(i - 1) < share(i) ? i - 1 : i;
    for (const less of [first, first === i ? i - 1 : i]) {
      const other = [...shares[less]].filter(([r, much]) => much > .1 && r !== lands[less] && r !== lands[less - 1] && r !== lands[less + 1]).sort((a, b) => b[1] - a[1])[0];
      if (other) { lands[less] = other[0]; break; }
    }
  }
  return lands;
}

/** The packs that go for the most, or in the app, which has no prices, those with the rarest cards; and the finest art there is, the dearest
 * first: an illustration before any other, and no Pokémon twice. */
export function treasuresOf(sets: SetFace[], many = 3): { packs: SetFace[]; cards: ShownCard[] } {
  const rarest = (s: SetFace) => { const c = showCard(s, s.best[0]); return rarePlace(c.rare); };
  const packs = sets.filter((s) => s.packs.length || s.looks?.some(Boolean)), priced = packs.filter((s) => s.price);
  const all = (edge: boolean) => inSetOrder(sets.toSorted((a, b) => b.day.localeCompare(a.day)).flatMap((s) => (s.art ?? s.best).filter((_, i) => i < (s.edge ?? 0) === edge).map((r) => showCard(s, r))), "worth"), names = new Set<string>();
  const cards = [...all(true), ...all(false)].filter((c) => { const name = plainName(c.name); return !names.has(name) && names.add(name); }).slice(0, many);
  return {
    packs: (priced.length ? priced.toSorted((a, b) => b.price! - a.price!) : packs.toSorted((a, b) => rarest(a) - rarest(b) || b.day.localeCompare(a.day))).slice(0, many),
    cards,
  };
}
