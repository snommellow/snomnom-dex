// Builds lib/regular-cards.json: every printed card that isn't full art, the most sought after first (TCGdex). About five minutes:
// what they are worth only comes one card at a time, and is only sorted by. Nothing is written unless nearly all of them came.
// Run: npm run generate:regular-cards
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";
import type { FullArtCard } from "../lib/fullArtCards";
import { sortRegular, type RegularCards, type TcgdexPrint } from "../lib/regularCards";

const API = "https://api.tcgdex.net/v2/en", lib = (f: string) => join(process.cwd(), "lib", f), read = (f: string) => JSON.parse(readFileSync(lib(f), "utf-8"));
async function get<T>(path: string): Promise<T | null> {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(`${API}/${path}`, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}

async function main() {
  const list = (await get<{ id: string; image?: string }[]>("cards?category=eq:Pokemon") ?? []).filter((c) => c.image && !c.image.includes("/tcgp/"));
  if (list.length < 16_000) throw new Error(`Only ${list.length} cards came back`);
  const prints: TcgdexPrint[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (next < list.length) { const card = await get<TcgdexPrint>(`cards/${encodeURIComponent(list[next++].id)}`); if (card) prints.push(card); }
  }));
  if (prints.length < list.length * 0.99) throw new Error(`Only ${prints.length} of ${list.length} cards could be read`);
  const out: RegularCards = sortRegular(prints, read("pokemon-data.json") as PokemonSummary[], read("full-art-cards.json") as Record<string, FullArtCard[]>, read("card-forms.json"));
  writeFileSync(lib("regular-cards.json"), `${JSON.stringify(out)}\n`);
  console.log(`${Object.values(out.cards).flat().length} cards for ${Object.keys(out.cards).length} Pokémon and forms`);
}

main().catch((e) => { console.error(e); process.exit(1); });
