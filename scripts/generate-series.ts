// Builds lib/new-series.json: the regions and games PokeAPI knows that aren't in our own lists yet, by the rules in
// lib/series.ts, with the map Poképédia shows of a new region. Run it first: everything else goes by it.
// Run: npm run generate:series
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { KNOWN_REGIONS } from "../lib/dexRegions";
import { KNOWN_GAMES, SIDE_GAMES } from "../lib/games";
import { newSeries, type Known, type Row, type Tables } from "../lib/series";
import { ask, POKEPEDIA } from "../lib/wikis";

const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
// Some of the names have commas in them, and quotes around those.
const cells = (line: string) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(([, c]) => (c.startsWith('"') ? c.slice(1, -1).replaceAll('""', '"') : c));

export async function tables(): Promise<Tables> {
  const names = ["generations", "version_groups", "versions", "version_names", "version_group_regions", "region_names", "pokedexes", "pokedex_version_groups", "pokedex_prose", "pokemon_dex_numbers", "pokemon_species", "pokemon_types", "types", "pokemon_stats", "pokemon", "pokemon_forms", "pokemon_form_names"] as const;
  return Object.fromEntries(await Promise.all(names.map(async (name) => {
    const res = await fetch(`${CSV}/${name}.csv`);
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map(cells);
    return [name, rows.map((r): Row => Object.fromEntries(head.map((key, i) => [key, r[i] ?? ""])))];
  }))) as unknown as Tables;
}

/** The picture at the top of the region's page there: its map. */
export async function mapOf(french: string): Promise<{ url: string; w: number; h: number } | undefined> {
  const { query } = await ask(POKEPEDIA, { titles: french, redirects: "1", prop: "pageimages", piprop: "original" });
  const [page] = (query.pages ?? []) as { original?: { source: string; width: number; height: number } }[], img = page?.original;
  if (!img || img.width < 700 || img.width < img.height * 0.6) return undefined;
  const { source, width: w, height: h } = img;
  return { url: w > 1600 ? `${source.replace("/images/", "/images/thumb/")}/1600px-${source.split("/").pop()}` : source, w, h };
}

async function main() {
  const t = await tables(), known: Known = { regions: KNOWN_REGIONS, games: KNOWN_GAMES, side: SIDE_GAMES }, found = newSeries(t, known);
  if (Object.keys(found.lands).length < 4) throw new Error("Hardly any regional forms. Were the tables changed?");
  for (const r of found.regions) {
    const map = await mapOf(r.french).catch(() => undefined);
    if (map) r.map = map;
  }
  writeFileSync(join(process.cwd(), "lib/new-series.json"), `${JSON.stringify(found, null, 1)}\n`);
  const say = (list: string[]) => list.join(", ") || "none";
  console.log(`New regions: ${say(found.regions.map((r) => `${r.name} (${r.from}-${r.to}${r.map ? "" : ", no map yet"})`))}. New games: ${say(found.games.map((g) => g.name))}. More of: ${say(Object.keys(found.more))}. Forms from: ${say(Object.keys(found.lands))}`);
}

if (process.argv[1]?.endsWith("generate-series.ts")) main().catch((e) => { console.error(e); process.exit(1); });
