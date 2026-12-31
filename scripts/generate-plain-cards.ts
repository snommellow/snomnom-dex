// Builds lib/plain-cards.json: the newest regular card of every Pokémon and form (TCGdex), for covers when full art cards are
// turned off. Who has none keeps the official artwork.
// Run: npm run generate:plain-cards
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";
import { cardName, plainCard, type Printed } from "../lib/plainCards";
import { toDisplayName } from "../lib/tcgapi";

const API = "https://api.tcgdex.net/v2/en", FILE = join(process.cwd(), "lib/plain-cards.json");
async function get<T>(path: string): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(`${API}/${path}`, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    if (i === 2) throw new Error(`${path}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
}

async function main() {
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  // The first three are ordinary cards; the last ones are for those who only come as an ex or a V.
  const steps = [["Common", "Uncommon", "Rare", "Holo Rare", "Rare Holo"], ["Double rare"], ["Holo Rare V", "Holo Rare VMAX", "Ultra Rare"]];
  const [sets, ...found] = await Promise.all([
    get<{ id: string; name: string }[]>("sets"),
    ...steps.map(async (rarities) => (await Promise.all(rarities.map((r) => get<Printed[]>(`cards?rarity=eq:${encodeURIComponent(r)}`)))).flat()),
  ]);
  const age = new Map(sets.map((s, i) => [s.id, i]));
  if (found[0].length < 8000) throw new Error(`Only ${found[0].length} regular cards came back`);
  // Not the app's cards, which are drawn differently.
  const newest = (c: Printed) => (c.image!.includes("/tcgp/") ? -1 : age.get(c.id.slice(0, c.id.lastIndexOf("-"))) ?? 0);
  const lists = found.map((cards) => { const by = new Map<string, Printed[]>(); for (const c of cards) by.set(cardName(c.name), [...(by.get(cardName(c.name)) ?? []), c]); return by; });
  const cards: Record<string, string> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf-8")) : {}, none: string[] = [];
  const kinds = (name: string) => [name, `${name} ex`, `${name} V`, `${name} VMAX`, `${name} GX`, `${name.replace(/^Mega /, "M ")} EX`];
  for (const p of pokemon) for (const [key, name] of [[String(p.id), toDisplayName(p.name)], ...p.altForms.map((f) => [f.slug, f.displayName])]) {
    const card = plainCard(kinds(name), lists, newest);
    // Some forms are only ever called by the plain name, so they would get the same card.
    if (card && key !== String(p.id) && card === cards[p.id]) delete cards[key];
    else if (card) cards[key] = card; else if (!cards[key]) none.push(name);
  }
  writeFileSync(FILE, `{\n${Object.entries(cards).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${Object.keys(cards).length} regular cards, ${none.length} without one (${none.join(", ")})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
