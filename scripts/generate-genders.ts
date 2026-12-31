// Builds lib/genders.json: the share of females in eighths for each Pokémon, -1 for no gender.
// And lib/battle-forms.json: the forms that only last as long as a battle does, by slug.
// Run: npm run generate:genders
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PokemonSummary } from "../lib/pokeapi";

async function main() {
  const res = await fetch("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species.csv");
  if (!res.ok) throw new Error(`pokemon_species: ${res.status}`);
  const [head, ...rows] = (await res.text()).trim().split("\n").map((line) => line.split(","));
  const id = head.indexOf("id"), rate = head.indexOf("gender_rate");
  const found = new Map(rows.map((row) => [Number(row[id]), Number(row[rate])]));
  const pokemon = JSON.parse(readFileSync(join(process.cwd(), "lib/pokemon-data.json"), "utf-8")) as PokemonSummary[];
  const bad = pokemon.filter((p) => { const r = found.get(p.id); return r === undefined || !(r >= -1 && r <= 8); });
  // Someone who has only just come out gets one on a later run. More than that and the table has changed.
  if (bad.length > 200) throw new Error(`No gender for: ${bad.map((p) => p.name).join(", ")}`);
  if (bad.length) console.log(`No gender yet for: ${bad.map((p) => p.name).join(", ")}`);
  writeFileSync(join(process.cwd(), "lib/genders.json"), `${JSON.stringify(Object.fromEntries(pokemon.filter((p) => !bad.includes(p)).map((p) => [p.id, found.get(p.id)])))}\n`);
  console.log(`${pokemon.length - bad.length} genders`);

  const table = await fetch("https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_forms.csv");
  if (!table.ok) throw new Error(`pokemon_forms: ${table.status}`);
  const [names, ...forms] = (await table.text()).trim().split("\n").map((line) => line.split(","));
  const slug = names.indexOf("identifier"), battle = names.indexOf("is_battle_only");
  const brief = forms.filter((row) => row[battle] === "1").map((row) => row[slug]), ours = pokemon.flatMap((p) => p.altForms.map((f) => f.slug)).filter((s) => brief.includes(s));
  if (battle < 0 || ours.length < 80) throw new Error(`Only ${ours.length} forms of battle. Has the table changed?`);
  writeFileSync(join(process.cwd(), "lib/battle-forms.json"), `${JSON.stringify(ours)}\n`);
  console.log(`${ours.length} forms that are only for battle`);
}

main().catch((e) => { console.error(e); process.exit(1); });
