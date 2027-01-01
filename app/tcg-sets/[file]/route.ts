import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cardBooks } from "@/lib/cardBooks";
import { lookNumbers } from "@/lib/cast";
import { cardShows } from "@/lib/cardShows";
import { sceneryKeys } from "@/lib/sceneryKeys";
import { withGuesses } from "@/lib/guessPrices";
import { lastOf, steady, type Drift } from "@/lib/drift";
import { coinList, thenList } from "@/lib/priceLists";
import type { TcgHistory } from "@/lib/tcgHistory";
import { aboutSets } from "@/lib/setNotes";
import type { TcgPrices } from "@/lib/tcgPrices";
import { rareName, rowOf, withPicture, worthOf, type SetRow, type TcgSets } from "@/lib/tcgSets";

// Written out as static files by `next build`: one for every set (tcg-sets/sv03.5.json), all of them together for the search, and what there is to tell about them.
export const dynamic = "force-static";
export const dynamicParams = false;

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
let all: Record<string, SetRow[]> | undefined;
function rows() {
  if (all) return all;
  const bookOf = cardBooks(), { sets } = read("tcg-sets.json") as TcgSets, prices = withGuesses(sets, read("tcg-prices.json") as TcgPrices, bookOf).sets;
  return all = Object.fromEntries(sets.map((s) => [s.id, s.cards.map((c) => rowOf(withPicture(c, prices[s.id], s.id), bookOf(c[1]), worthOf(prices[s.id], c[0])))]));
}

/** Every price of back then, or in Pokédollars. */
function priceList(file: string) {
  const bookOf = cardBooks(), { sets } = read("tcg-sets.json") as TcgSets, today = read("tcg-prices.json") as TcgPrices, history = read("tcg-history.json") as TcgHistory, parts = { sets, bookOf, prices: withGuesses(sets, today, bookOf).sets }, boxes = read("bundles.json");
  const then = thenList(parts, read("tcg-then.json"), history, boxes);
  if (file === "then.json") return then;
  // What things usually cost, and beside it where the market has them today.
  const drift = read("tcg-drift.json") as Drift;
  return { ...coinList({ ...parts, prices: withGuesses(sets, { ...today, sets: steady(today.sets, history) }, bookOf).sets }, boxes, then.cards), moves: lastOf(drift), day: drift.days.at(-1) };
}

/** All of them with how rare each is: those of the app have that already. */
function everySet() {
  const { sets } = read("tcg-prices.json") as TcgPrices;
  return Object.fromEntries(Object.entries(rows()).map(([id, all]) => { const rare = sets[id]?.rare ?? {}; return [id, rareName(Object.values(rare)[0]) ? all : all.map((r): SetRow => (rare[r[0]] ? [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0, rare[r[0]]] : r))]; }));
}

/** One set, with what a pack of it needs to know. */
function oneSet(id: string): SetRow[] {
  const { rare = {}, from } = (read("tcg-prices.json") as TcgPrices).sets[id] ?? {}, app = !!rareName(Object.values(rare)[0]);
  // Of some of the best cards the list doesn't say which pack they are in: it is that of the plain one. Promos go their own ways.
  const all = rows()[id] ?? [], packOf = (r: SetRow) => from?.[r[0]] ?? (id.startsWith("P-") ? undefined : all.flatMap((o) => (o[1] === r[1] && from?.[o[0]] ? [from[o[0]]] : []))[0]);
  return all.map((r) => { const more = app ? packOf(r) : rare[r[0]]; return more ? [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0, more] : r; });
}

export const generateStaticParams = () => ["all.json", "then.json", "coins.json", "about.json", "scenery.json", "shows.json", "looks.json", ...(read("tcg-sets.json") as TcgSets).sets.map((s) => `${s.id}.json`)].map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return Response.json(file === "then.json" || file === "coins.json" ? priceList(file) : file === "all.json" ? everySet() : file === "shows.json" ? cardShows() : file === "looks.json" ? lookNumbers() : file === "scenery.json" ? sceneryKeys() : file === "about.json" ? aboutSets(read("tcg-sets.json") as TcgSets, (read("tcg-prices.json") as TcgPrices).sets) : oneSet(file.slice(0, -5)));
}
