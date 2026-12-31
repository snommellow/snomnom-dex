// Builds lib/moves.json, the type, category and power of every move a Pokémon learns.
// Run: npm run generate:moves
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { MoveCategory, MoveInfo } from "../lib/moves";
import type { PokemonSummary } from "../lib/pokeapi";
import { TYPE_COLOR } from "../lib/typeColors";

const CSV = "https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv";
const CATEGORY: Record<string, MoveCategory> = { 1: "status", 2: "physical", 3: "special" };

async function table(name: string): Promise<Record<string, string>[]> {
  const res = await fetch(`${CSV}/${name}.csv`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split("\n").map((line) => line.split(","));
  return rows.map((row) => Object.fromEntries(head.map((key, i) => [key, row[i]])));
}

async function main() {
  const [moves, types] = await Promise.all([table("moves"), table("types")]);
  const typeName = new Map(types.map((t) => [t.id, t.identifier]));
  const info = new Map(moves.map((m) => [m.identifier, [typeName.get(m.type_id)!, CATEGORY[m.damage_class_id], Number(m.power) || null] as MoveInfo]));
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const used = [...new Set(pokemon.flatMap((p) => [p, ...p.altForms]).flatMap((p) => p.levelUpMoves?.map((m) => m.name) ?? []))].sort();
  const bad = used.filter((name) => { const m = info.get(name); return !m || !m[1] || !(m[0] in TYPE_COLOR); });
  // A brand new move is left out until its details are known. More than a few and the table has changed.
  if (bad.length > 100) throw new Error(`No details for: ${bad.join(", ")}`);
  if (bad.length) console.log(`No details yet for: ${bad.join(", ")}`);
  writeFileSync(join(process.cwd(), "lib/moves.json"), `{\n${used.filter((name) => !bad.includes(name)).map((name) => `"${name}": ${JSON.stringify(info.get(name))}`).join(",\n")}\n}\n`);
  console.log(`${used.length} moves`);
}

main().catch((e) => { console.error(e); process.exit(1); });
