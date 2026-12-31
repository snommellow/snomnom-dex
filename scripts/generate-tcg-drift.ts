// Builds lib/tcg-drift.json: by how much every card is dearer or cheaper than usual on each of the last thirty days, for the Pokédollar prices.
// Meant to run every day, after generate:tcg-prices and generate:tcg-history; only new days are fetched. A day that can't be had changes nothing: npm run generate:tcg-drift
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cardBooks } from "../lib/cardBooks";
import { follow, usualOf, type Drift } from "../lib/drift";
import type { TcgHistory } from "../lib/tcgHistory";
import type { TcgPrices } from "../lib/tcgPrices";
import type { TcgSets } from "../lib/tcgSets";
import { pricesOn } from "./tcg-archive";

const DAYS = 30, file = (name: string) => join(process.cwd(), "lib", name), read = <T>(name: string) => JSON.parse(readFileSync(file(name), "utf-8")) as T, OUT = "tcg-drift.json";

async function main() {
  const { sets } = read<TcgPrices>("tcg-prices.json"), history = read<TcgHistory>("tcg-history.json"), all = read<TcgSets>("tcg-sets.json").sets, bookOf = cardBooks();
  const old: Drift = existsSync(file(OUT)) ? read(OUT) : { days: [], sets: {} };
  // Up to yesterday: the archive of a day comes in its evening.
  const wanted = Array.from({ length: DAYS }, (_, i) => new Date(Date.now() - (DAYS - i) * 86_400_000).toISOString().slice(0, 10)), missing = wanted.filter((d) => d > (old.days.at(-1) ?? "")), got = new Map<string, Map<number, number>>();
  // One after the other, and at the first that doesn't come it ends: the next run goes on from there.
  for (const day of missing) try { if (got.size) await new Promise((r) => setTimeout(r, 6000)); got.set(day, await pricesOn(day)); } catch (e) { console.log(`No prices of ${day}: ${(e as Error).message.slice(0, 120)}`); if (got.size || old.days.length || /429/.test(String(e))) break; }
  const fresh = missing.filter((d) => (got.get(d)?.size ?? 0) > 5000);
  if (!fresh.length) return console.log("Nothing new, the last prices stay.");
  const days = [...old.days, ...fresh].slice(-DAYS), out: Drift = { days, sets: {} }, names = new Map(all.map((s) => [s.id, new Map(s.cards.map(([n, name]) => [n, bookOf(name)]))]));
  const usual = new Map(Object.entries(sets).map(([id, p]) => [id, new Map(Object.keys(p.ids ?? {}).map((n) => [n, usualOf(history.sets[id]?.[n])]))]));
  // Nobody sells those of the app. They go with the printed cards of the same Pokémon: when everyone wants it, that shows there too.
  const hype = new Map<string | number, number>(fresh.flatMap((day) => {
    const by = new Map<string | number, number[]>();
    for (const [id, { ids = {} }] of Object.entries(sets)) for (const [n, product] of Object.entries(ids)) {
      const who = names.get(id)?.get(n), was = usual.get(id)!.get(n), now = got.get(day)!.get(product);
      if (who && was && now && was >= 300) by.set(who, [...(by.get(who) ?? []), Math.max(-.7, Math.min(.7, Math.log((now * 100) / was)))]);
    }
    return [...by].filter(([, l]) => l.length >= 3).map(([who, l]) => [`${day} ${who}`, Math.exp(l.reduce((a, b) => a + b, 0) / l.length)] as const);
  }));
  for (const s of all) for (const [n] of s.cards) {
    const product = sets[s.id]?.ids?.[n], was = usual.get(s.id)?.get(n), who = names.get(s.id)?.get(n), line = [...(old.sets[s.id]?.[n] ?? old.days.map(() => 100))];
    for (const day of fresh) {
      const before = line.at(-1);
      if (s.series === "tcgp") { const h = who ? hype.get(`${day} ${who}`) : undefined; line.push(follow(before ?? (h ? follow(100, h, 1) : 100), h, 1)); continue; }
      const now = product ? got.get(day)!.get(product) : undefined, real = now ? now * 100 : undefined;
      // The cheapest jump about by a cent or two, which says nothing.
      line.push(was && was >= 100 ? follow(before ?? 100, real, was) : before ?? 100);
    }
    const own = line.slice(-days.length);
    if (own.some((x) => x !== 100)) (out.sets[s.id] ??= {})[n] = own;
  }
  writeFileSync(file(OUT), `${JSON.stringify(out)}\n`);
  console.log(`${days.length} days, ${fresh.length} of them new, ${Object.values(out.sets).reduce((n, s) => n + Object.keys(s).length, 0)} cards moved`);
}
main().catch((e) => { console.error(e); process.exit(1); });
