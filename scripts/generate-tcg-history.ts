// Builds lib/tcg-history.json: what every printed card went for before, from the daily archives TCGCSV keeps of TCGplayer's lists.
// Only days that aren't there yet are fetched, so after the first time that is one or two a month. Needs tar with 7-Zip, as on a
// Mac, or 7z. Run after generate:tcg-prices, which finds out which card is which: npm run generate:tcg-history
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { historyDays, type TcgHistory } from "../lib/tcgHistory";
import type { TcgPrices } from "../lib/tcgPrices";
import { pricesOn } from "./tcg-archive";

const OUT = join(process.cwd(), "lib/tcg-history.json"), read = <T>(file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8")) as T;

async function main() {
  const { sets } = read<TcgPrices>("tcg-prices.json"), old: TcgHistory = existsSync(OUT) ? read("tcg-history.json") : { days: [], sets: {} };
  const days = historyDays(new Date().toISOString().slice(0, 10)), missing = days.filter((d) => !old.days.includes(d)), got = new Map<string, Map<number, number>>();
  let next = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (next < missing.length) { const day = missing[next++]; try { got.set(day, await pricesOn(day)); } catch (e) { console.log(`No prices of ${day}: ${(e as Error).message.slice(0, 120)}`); } }
  }));
  const kept = days.filter((d) => old.days.includes(d) || got.has(d)), out: TcgHistory = { days: kept, sets: {} };
  for (const [id, { ids = {} }] of Object.entries(sets)) for (const [number, product] of Object.entries(ids)) {
    const was = old.sets[id]?.[number] ?? [], gap = old.days.length - was.length;
    const all = kept.map((d) => { const at = old.days.indexOf(d); return got.has(d) ? Math.round((got.get(d)!.get(product) ?? 0) * 100) : was[at - gap] ?? 0; }), first = all.findIndex(Boolean);
    if (first >= 0) (out.sets[id] ??= {})[number] = all.slice(first);
  }
  const count = (h: TcgHistory) => Object.values(h.sets).reduce((n, s) => n + Object.keys(s).length, 0);
  if (count(out) < count(old) * 0.95) throw new Error(`Only ${count(out)} cards, there were ${count(old)}`);
  writeFileSync(OUT, `${JSON.stringify(out)}\n`);
  console.log(`${kept.length} days, ${got.size} of them new, ${count(out)} cards`);
}
main().catch((e) => { console.error(e); process.exit(1); });
