// The daily archives TCGCSV keeps of TCGplayer's lists. Needs tar with 7-Zip, as on a Mac, or 7z.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { plainPrice, type Price } from "../lib/tcgPrices";

/** Every price of one day, by the shop's number. */
export async function pricesOn(day: string): Promise<Map<number, number>> {
  // What was fetched is kept for a while, so that nobody is asked twice.
  const kept = join(tmpdir(), `tcg-archive-${day}.json`);
  if (existsSync(kept)) return new Map(JSON.parse(readFileSync(kept, "utf-8")) as [number, number][]);
  const res = await fetch(`https://tcgcsv.com/archive/tcgplayer/prices-${day}.ppmd.7z`, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`${day}: ${res.status}`);
  const dir = mkdtempSync(join(tmpdir(), "prices-"));
  try {
    const file = join(dir, "day.7z");
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    try { execFileSync("tar", ["-xf", file, "-C", dir, `${day}/3/*`], { stdio: "pipe" }); } catch { execFileSync("7z", ["x", `-o${dir}`, file, `${day}/3/*`], { stdio: "pipe" }); }
    const all = new Map<number, Price[]>(), root = join(dir, day, "3");
    for (const group of readdirSync(root)) for (const p of (JSON.parse(readFileSync(join(root, group, "prices"), "utf-8")) as { results: Price[] }).results) all.set(p.productId, [...(all.get(p.productId) ?? []), p]);
    const out = new Map([...all].flatMap(([id, list]) => { const price = plainPrice(list); return price ? [[id, price] as const] : []; }));
    if (out.size) writeFileSync(kept, JSON.stringify([...out]));
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
