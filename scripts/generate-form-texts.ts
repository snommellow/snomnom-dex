// Builds lib/form-texts.json: the Pokédex entry of every regional form, as printed on its cards (TCGdex). PokeAPI only has the
// entries of the Pokémon itself. Only looks for forms that have none yet.
// Run: npm run generate:form-texts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";

const API = "https://api.tcgdex.net/v2/en/cards", FILE = join(process.cwd(), "lib/form-texts.json");
async function get<T>(url: string): Promise<T> {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "fan-site-data/1.0" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (res?.ok) return res.json() as Promise<T>;
    if (i === 2) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
}

async function textOf(name: string): Promise<string | undefined> {
  const cards = (await get<{ id: string; name: string }[]>(`${API}?name=${encodeURIComponent(name)}`)).filter((c) => c.name === name);
  // The newest first.
  for (const { id } of cards.reverse().slice(0, 8)) {
    const { description } = await get<{ description?: string }>(`${API}/${id}`);
    if (description) return description.replace(/\s+/g, " ").trim();
  }
}

async function main() {
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const texts: Record<string, string> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf-8")) : {};
  const forms = pokemon.flatMap((p) => p.altForms).filter((f) => f.displayCategory === "regional"), queue = forms.filter((f) => !texts[f.slug]), none: string[] = [];
  const had = Object.keys(texts).length;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const text = await textOf(f.displayName);
      if (text) texts[f.slug] = text; else none.push(f.displayName);
    }
  }));
  writeFileSync(FILE, `${JSON.stringify(Object.fromEntries(forms.flatMap((f) => (texts[f.slug] ? [[f.slug, texts[f.slug]]] : []))), null, 1)}\n`);
  console.log(`${Object.keys(texts).length - had} new entries, ${none.length} without one (${none.join(", ")})`);
}

main().catch((e) => { console.error(e); process.exit(1); });
