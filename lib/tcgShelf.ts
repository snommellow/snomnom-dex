// What the pages with the sets of the cards on them are given. Read when the site is built.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cardBooks } from "./cardBooks";
import type { BoxFace, Boxes } from "./bundles";
import { withGuesses } from "./guessPrices";
import { canFly } from "./fliers";
import { lookNumbers } from "./cast";
import { grainOf } from "./grain";
import { ruleOf } from "./openPack";
import { mascotOf, plainName } from "./mascot";
import type { Place } from "./places";
import { cardKey } from "./fullArtCards";
import { artOf, frontOf } from "./scenery";
import { scenes } from "./sceneryKeys";
import { facesOf, landsOf } from "./seriesLand";
import { shelvesOf } from "./setShelf";
import { photosOf, viewsOf, withViews } from "./setViews";
import { shopPlaces } from "./shopPlace";
import { faceOfSet, pictureAt, plusOf, rareName, rarePlace, rowOf, showCard, withPicture, seriesInOrder, shelfOf, worthOf, type SetFace, type TcgSets } from "./tcgSets";
import { productPicture, type TcgPrices } from "./tcgPrices";

export function tcgShelf() {
  const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
  const data = read("tcg-sets.json") as TcgSets, bookOf = cardBooks(), prices = withGuesses(data.sets, read("tcg-prices.json") as TcgPrices, bookOf);
  // Where the shops stand.
  const pokemon = read("pokemon-data.json") as { id: number; name: string; types: string[]; abilities?: { name: string }[] }[], lives = read("places.json") as Record<string, Place>, types: string[][] = [], names: string[] = [];
  for (const p of pokemon) { types[p.id] = p.types.map((t) => t.toLowerCase()); names[p.id] = p.name; }
  const more = (read("place-photos.json") as { regions: Record<string, Record<string, string[]>> }).regions;
  const world = { places: shopPlaces(pokemon.map((p) => ({ place: lives[p.id], types: types[p.id] })), more), types, names, fliers: pokemon.filter((p) => canFly({ ...p, types: types[p.id] })).map((p) => p.id), maps: read("game-maps.json") };
  const on = (s: TcgSets["sets"][number]) => shelfOf(s, prices.sets[s.id]?.rare, !!prices.sets[s.id]?.box), { order, bare } = seriesInOrder(data, on), numbered = (x: TcgSets["sets"][number]) => x.cards.map(([number, name]) => { const book = bookOf(name); return { number, name, ...(typeof book === "number" ? { id: book } : {}) }; });
  const lands = landsOf(order.map((s) => data.sets.filter((x) => on(x) === s.id).flatMap(numbered)));
  // A box with its photo, and the cards one of which comes along in it.
  const every = read("bundles.json") as Boxes, faces = (s: TcgSets["sets"][number]): BoxFace[] | undefined => every[s.id]?.map(({ promo, ...b }) => {
    const picture = productPicture(b.id, true), cards = promo?.flatMap(([id, n]) => { const from = data.sets.find((x) => x.id === id), c = from?.cards.find((x) => x[0] === n), q = prices.sets[id]; return c ? [{ set: id, row: rowOf(withPicture(c, q, id), bookOf(c[1]), worthOf(q, n)) }] : []; });
    return { ...b, picture, look: prices.looks?.[picture] ?? null, ...(cards?.length ? { promo: cards } : {}) };
  }).filter((b, i, all) => all.findIndex((x) => x.name === b.name) === i);
  const forms = lookNumbers(), sets: SetFace[] = data.sets.map((s) => {
    const plus = plusOf(s, data.sets), p = prices.sets[s.id];
    // The dearest first, or the rarest in the app.
    const pictured = s.cards.map((c) => { const it = withPicture(c, p, s.id), url = pictureAt(s, it, true), code = p?.rare[c[0]]; return { it, name: c[1], rare: rareName(code) ?? code, seen: !!url, scene: !!url && scenes().has(cardKey(url)), worth: p?.cards[c[0]] ?? 0, place: rarePlace(rareName(code)) }; }).sort((x, y) => y.worth - x.worth || x.place - y.place), { art, edge } = artOf(pictured);
    const star = mascotOf(numbered(s).map((c) => { const worth = worthOf(p, c.number), rare = rareName(p?.rare[c.number]) ?? p?.rare[c.number]; return { ...c, ...(typeof worth === "number" ? { price: worth } : {}), ...(rare ? { rare } : {}) }; }), 0, forms), front = frontOf(pictured, star && ((name) => plainName(name) === star.name));
    const face = faceOfSet(s, p, bookOf, prices.looks, prices.families, prices.designs?.[s.id]?.more), other = data.sets.find((x) => x.id === plus);
    // As the book itself finds out (components/TcgBook.tsx), with the cards that come along in its packs.
    const inside = !face.packs.length ? [] : [s, ...(other ? [other] : [])].flatMap((x) => { const q = prices.sets[x.id], at = { ...face, id: x.id, series: x.series, day: x.day }; return x.cards.map((c) => { const rare = rareName(q?.rare[c[0]]) ?? q?.rare[c[0]]; return { ...showCard(at, rowOf(withPicture(c, q, x.id), bookOf(c[1]), worthOf(q, c[0]))), ...(rare ? { rare } : {}) }; }); });
    return { ...face, ...(on(s) !== s.series ? { shelf: on(s) } : {}), ...(inside.length && ruleOf(inside) ? { opens: true as const } : {}), ...(plus ? { plus } : {}), ...(face.packs.length && every[s.id] ? { boxes: faces(s) } : {}), ...(art.length ? { art: art.map((a) => rowOf(a.it, bookOf(a.name), worthOf(p, a.it[0]))), edge } : {}), ...(front ? { front: rowOf(front.card.it, bookOf(front.card.name)), ...(front.whole ? { whole: true as const } : {}) } : {}) };
  });
  // What is on each cover, in the order they stand on the shelf.
  const byId = new Map(data.sets.map((s) => [s.id, s])), shelved = shelvesOf(order, sets).flatMap((x) => x.own.map((b) => b.set));
  const about = shelved.map((set) => {
    const p = prices.sets[set.id], cards = numbered(byId.get(set.id)!).map((c) => { const worth = worthOf(p, c.number), rare = rareName(p?.rare[c.number]); return { ...c, ...(typeof worth === "number" ? { price: worth } : {}), ...(rare ? { rare } : {}) }; });
    const star = mascotOf(cards, 0, forms);
    return { cards, types: (star && types[star.id]) ?? [], set };
  }), grains = new Map(about.map(({ set, types }) => [set.id, grainOf(set.name, types) ?? "leather"]));
  const views = viewsOf(about, photosOf(pokemon.map((x) => ({ place: lives[x.id], types: types[x.id] })), withViews(more, read("region-views.json"))));
  const viewOf = new Map(shelved.map((set, i) => [set.id, views[i]])), nthOf = new Map(shelved.map((set, i) => [set.id, i]));
  const shown = shelvesOf(order, sets), who = facesOf(shown.map((x) => ({ name: x.s.name, sets: x.own.map((b) => b.set) }))), faceOf = new Map(shown.map((x, i) => [x.s.id, who[i]]));
  return { world, series: [...order.map((s, i) => { const face = faceOf.get(s.id); return { ...s, land: lands[i], ...(face ? { face } : {}) }; }), ...bare], sets: sets.map((s) => { const view = viewOf.get(s.id), main = s.series === "tk" ? undefined : sets.find((x) => x.plus === s.id); return { ...s, grain: grains.get(s.id), ...(view ? { view, nth: nthOf.get(s.id) } : {}), ...(main ? { with: { ...main, best: [], boxes: undefined } } : {}) }; }), forms, day: prices.day };
}
