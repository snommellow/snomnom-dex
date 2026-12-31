// Builds lib/full-art-cards.json, the cards on each book's Card page. Run: npm run generate:cards
// Nothing is written unless every list loads, so a bad connection can't lose cards.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";
import { cardKey, isFullArtPrint, isScene, pocketCardsFor, POCKET_SCENES, sortCards, type FullArtCard, type PrintedCard, type Sortable } from "../lib/fullArtCards";
import { loadPocketDb, pocketDbImageUrl } from "../lib/pocketdb";
import { isFullArt } from "../lib/printedPromos";

const PRINTED = "https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master";
const POCKET_SETS = "https://raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/sets.json";
// Full art starts with Black & White; the picture check for promos works from Scarlet & Violet.
const FIRST_RELEASE = "2011/04";
const FIRST_PROMOS = "2023/01";
const OUT = join(process.cwd(), "lib/full-art-cards.json");

// null when the server says it doesn't exist; throws when it can't be reached.
async function get(url: string, init?: RequestInit): Promise<Response | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok) return res;
      if (res.status === 404 || res.status === 403) return null;
      throw new Error(`${url}: ${res.status}`);
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
}

async function json<T>(url: string): Promise<T> {
  const res = await get(url);
  if (!res) throw new Error(`${url} is missing`);
  return res.json() as Promise<T>;
}

async function filterAsync<T>(items: T[], keep: (item: T) => Promise<boolean>, workers = 16): Promise<T[]> {
  const kept: boolean[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    while (next < items.length) { const i = next++; kept[i] = await keep(items[i]); }
  }));
  return items.filter((_, i) => kept[i]);
}

async function main() {
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const sets = (await json<{ id: string; name: string; releaseDate: string }[]>(`${PRINTED}/sets/en.json`))
    .filter((s) => s.releaseDate >= FIRST_RELEASE)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  const bySet = await Promise.all(sets.map((s) => json<PrintedCard[]>(`${PRINTED}/cards/en/${s.id}.json`)));
  const printed = bySet.flatMap((cards, i) => cards.filter((c) => c.nationalPokedexNumbers?.length).map((card) => ({ card, set: sets[i] })));
  const promos = await filterAsync(
    printed.filter(({ card, set }) => card.rarity === "Promo" && set.releaseDate >= FIRST_PROMOS && !/ ex$/i.test(card.name)),
    async ({ card }) => {
      const res = await get(card.images.small);
      return !!res && isFullArt(Buffer.from(await res.arrayBuffer()));
    },
  );
  const fullArtPromos = new Set(promos.map((p) => p.card.id));
  const prints = new Map<number, typeof printed>();
  for (const print of printed) {
    if (!isFullArtPrint(print.card) && !fullArtPromos.has(print.card.id)) continue;
    for (const id of new Set(print.card.nationalPokedexNumbers)) prints.set(id, [...(prints.get(id) ?? []), print]);
  }

  const pocketDb = await loadPocketDb();
  if (!pocketDb) throw new Error("The Pocket card list couldn't be loaded");
  const pocketSets = new Map(Object.values(await json<Record<string, { code: string; name: { en: string } }[]>>(POCKET_SETS)).flat().map((s) => [s.code, s.name.en]));
  const wanted = pokemon.map((p) => pocketCardsFor(pocketDb, p));
  const pictured = new Set((await filterAsync([...new Set(wanted.flat())], async (c) => !!(await get(pocketDbImageUrl(c), { method: "HEAD" })))));

  const seen = JSON.parse(readFileSync(join(process.cwd(), "lib/card-forms.json"), "utf-8")) as Record<string, Record<string, string[]>>;
  const out: Record<string, FullArtCard[]> = {}, unsure: string[] = [];
  pokemon.forEach((p, i) => {
    const all: { card: FullArtCard; sort: Omit<Sortable, "key"> }[] = [
      ...(prints.get(p.id) ?? []).map(({ card, set }) => ({
        card: { name: card.name, set: set.name, thumb: card.images.small, url: card.images.large, ...(isScene(card) || fullArtPromos.has(card.id) ? { scene: true as const } : {}) },
        sort: { name: card.name, types: card.types, tera: card.subtypes?.includes("Tera"), text: JSON.stringify([card.abilities?.map((a) => a.name), card.attacks?.map((a) => [a.name, a.damage])]) },
      })),
      ...wanted[i].filter((c) => pictured.has(c)).reverse().map((c) => {
        const url = pocketDbImageUrl(c);
        return {
          card: { name: c.name, set: `Pocket, ${pocketSets.get(c.set) ?? c.set}`, thumb: url, url, ...(POCKET_SCENES.has(c.rarity) ? { scene: true as const } : {}) },
          sort: { name: c.name, types: c.element ? [c.element] : [] },
        };
      }),
    ];
    const sorted = sortCards(all.map(({ card, sort }) => ({ ...sort, key: cardKey(card.url) })), p, seen[p.id]);
    unsure.push(...sorted.unsure.map((c) => `${p.id} ${c.name} ${c.key}`));
    if (all.length) out[p.id] = all.map(({ card }, j) => ({ ...card, ...(sorted.forms[j] ? { forms: sorted.forms[j] } : {}) }));
  });
  writeFileSync(OUT, `{\n${Object.entries(out).map(([id, cards]) => `"${id}": ${JSON.stringify(cards)}`).join(",\n")}\n}\n`);
  console.log(`${Object.values(out).flat().length} cards for ${Object.keys(out).length} Pokémon (${promos.length} full-art promos, ${pictured.size} Pocket cards)`);
  if (unsure.length) console.log(`Kept with the standard form, to look at (lib/card-forms.json):\n  ${unsure.join("\n  ")}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
