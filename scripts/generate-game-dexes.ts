// Builds lib/game-dexes.json: every game's own Pokédex, in its order, and which of the forms are in which game.
// Run: npm run generate:dexes
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SleepData } from "../lib/sleep";
import type { ChampData } from "../lib/champions";
import type { GoFile } from "../lib/go";
import type { PokemonSummary } from "../lib/pokeapi";

const API = "https://pokeapi.co/api/v2/";
interface Named { name: string }

async function get<T>(path: string): Promise<T> {
  for (let tries = 0; ; tries++) {
    try {
      const res = await fetch(path.startsWith("http") ? path : API + path);
      if (res.ok) return await res.json() as T;
      throw new Error(`${path}: ${res.status}`);
    } catch (e) {
      if (tries === 3) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (tries + 1)));
    }
  }
}

// These are pictures of one Pokémon, not Pokémon of their own, so PokeAPI has no moves for them.
const SINCE_SINNOH = ["burmy-sandy", "burmy-trash"];

async function main() {
  const out = join(process.cwd(), "lib/game-dexes.json");
  // The list of games lives beside the data it reads, which may not be there yet.
  try { readFileSync(out); } catch { writeFileSync(out, '{"lists":{},"forms":{}}\n'); }
  const { GAME_DEXES } = await import("../lib/gameDexes");
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const known = new Set(pokemon.map((p) => p.id));

  const lists: Record<string, { from: number | null; ids: number[] }> = {};
  for (const { list } of GAME_DEXES.filter((d) => !d.national).flatMap((d) => d.parts)) {
    const { pokemon_entries: entries } = await get<{ pokemon_entries: { entry_number: number; pokemon_species: { url: string } }[] }>(`pokedex/${list}`);
    entries.sort((a, b) => a.entry_number - b.entry_number);
    if (!entries.length) throw new Error(`${list} is empty`);
    // Whoever isn't here yet, and a number nobody has, stays open: 0.
    const from = entries[0].entry_number, ids: number[] = Array.from({ length: entries[entries.length - 1].entry_number - from + 1 }, () => 0);
    for (const e of entries) { const id = Number(e.pokemon_species.url.match(/(\d+)\/$/)![1]); if (known.has(id)) ids[e.entry_number - from] = id; }
    const open = ids.filter((id) => !id).length;
    if (open > ids.length / 4) throw new Error(`${list} has ${open} numbers without a Pokémon`);
    if (open) console.log(`${list}: ${open} numbers without a Pokémon yet`);
    lists[list] = { from, ids };
  }

  const queue = pokemon.flatMap((p) => p.altForms.map((f) => f)), forms: Record<string, string[]> = {}, unsure: string[] = [];
  const byGroup = (groups: string[]) => GAME_DEXES.filter((d) => d.groups.some((g) => groups.includes(g))).map((d) => d.code);
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let f = queue.pop(); f; f = queue.pop()) {
      if (f.category === "gmax") { forms[f.slug] = ["SwSh"]; continue; }
      if (SINCE_SINNOH.includes(f.slug)) { forms[f.slug] = GAME_DEXES.slice(GAME_DEXES.findIndex((d) => d.code === "DP")).filter((d) => !d.national).map((d) => d.code); continue; }
      // It is in the games where it can learn moves.
      const { moves } = await get<{ moves: { version_group_details: { version_group: Named }[] }[] }>(`pokemon/${f.slug}`);
      forms[f.slug] = byGroup(moves.flatMap((m) => m.version_group_details.map((v) => v.version_group.name)));
      if (!forms[f.slug].length) unsure.push(f.slug);
    }
  }));
  // Pokémon GO has whoever has come out there (run generate:go first).
  const { entries: go } = JSON.parse(readFileSync(join(process.cwd(), "lib/go.json"), "utf-8")) as { entries: Record<string, GoFile["entries"]> };
  lists.go = { from: null, ids: pokemon.map((p) => p.id).filter((id) => go[id]?.[""] && !go[id][""].unreleased) };
  for (const own of Object.values(go)) for (const [slug, e] of Object.entries(own)) if (slug && !e.unreleased) (forms[slug] ??= []).push("GO");
  // And Champions whoever can battle there (run generate:champions first).
  const { entries: champ } = JSON.parse(readFileSync(join(process.cwd(), "lib/champions.json"), "utf-8")) as ChampData;
  lists.champions = { from: null, ids: pokemon.map((p) => p.id).filter((id) => champ[id]?.[""]) };
  for (const own of Object.values(champ)) for (const slug of Object.keys(own)) if (slug) (forms[slug] ??= []).push("Champ");
  // And Pokémon Sleep whoever sleeps there (run generate:sleep first).
  const { entries: asleep } = JSON.parse(readFileSync(join(process.cwd(), "lib/sleep.json"), "utf-8")) as SleepData;
  lists.sleep = { from: null, ids: pokemon.map((p) => p.id).filter((id) => asleep[id]) };
  for (const own of Object.values(asleep)) for (const slug of Object.keys(own)) if (slug) (forms[slug] ??= []).push("Sleep");
  const sorted = Object.fromEntries(Object.entries(forms).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(out, `${JSON.stringify({ lists, forms: sorted })}\n`);
  console.log(`${Object.keys(lists).length} lists, ${Object.keys(forms).length} forms`, unsure.length ? `in no game: ${unsure.join(", ")}` : "");
}

main().catch((e) => { console.error(e); process.exit(1); });
