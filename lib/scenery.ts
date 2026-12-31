// Which cards make a background, and stand for a whole set or series: an illustration that goes from edge to edge. Gold ones, those in
// one colour and those with a shiny frame around them only make stripes when they are out of focus, and look like nothing next to them.
const EDGE = /^(Special )?(Illustration|Art) Rare$/, SPECIAL = /^Special /, FRAMED = /crown|immersive|hyper|secret|rainbow|gold|black white|rgb|futuristic|classic|amazing|prism/i;
/** `scene` is what the list of full art cards says of it. */
export const isScenery = (rare: string | undefined, scene = false) => !FRAMED.test(rare ?? "") && (scene || EDGE.test(rare ?? ""));

interface Art { name: string; rare?: string; scene?: boolean; /** There is a picture of it. */ seen?: boolean }
/** How well it does: a special illustration, another one, any without a frame that is more than plain, and the rest. */
const rank = (c: Art) => (isScenery(c.rare, c.scene) ? (SPECIAL.test(c.rare ?? "") ? 0 : 1) : /^(Ultra|Super) Rare$/.test(c.rare ?? "") ? 2 : FRAMED.test(c.rare ?? "") ? 4 : 3);
/** The finest art of a set, out of its cards with the best first: no two of the same name. `edge` says how many of them are illustrations. */
export function artOf<T extends Art>(cards: T[], many = 3): { art: T[]; edge: number } {
  const seen = new Set<string>(), art = cards.filter((c) => c.seen !== false).map((c, i) => ({ c, i, r: rank(c) })).sort((a, b) => a.r - b.r || a.i - b.i).filter(({ c }) => !seen.has(c.name) && seen.add(c.name)).slice(0, many);
  return { art: art.map((x) => x.c), edge: art.filter((x) => x.r < 2).length };
}
/** A set of the app is made around the ex one can walk into, and around a Mega before any other. */
const lead = (c: Art) => (/immersive/i.test(c.rare ?? "") && / ex$/.test(c.name) ? (/\bMega /.test(c.name) ? 2 : 1) : 0);
/** The one card for the front of its book: the finest with art from edge to edge, of the Pokémon the set is about if there is one. `whole` says that it is such a card. */
export function frontOf<T extends Art>(cards: T[], star?: (name: string) => boolean): { card: T; whole: boolean } | undefined {
  const fine = (c: T) => (/immersive/i.test(c.rare ?? "") ? 0 : rank(c));
  const list = cards.filter((c) => c.seen !== false).map((card, i) => ({ card, i, r: fine(card), whole: fine(card) < 3, own: !!star?.(card.name) })).sort((a, b) => Number(b.whole) - Number(a.whole) || lead(b.card) - lead(a.card) || Number(b.own) - Number(a.own) || a.r - b.r || a.i - b.i);
  return list.length ? { card: list[0].card, whole: list[0].whole } : undefined;
}
