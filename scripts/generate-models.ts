// Builds lib/models.json: which Pokémon and forms have a model that can be turned around, and where it is (lib/models.ts).
// Only reads the list of files at github.com/Pokemon-3D-api/assets, not the models.
// lib/broken-models.json are the ones that were looked at and are broken, as they were then: once somebody mends one, it is in.
// Run: npm run generate:models
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { matchModels } from "../lib/models";
import type { PokemonSummary } from "../lib/pokeapi";

const read = (name: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", name), "utf-8"));

async function main() {
  const answer = await fetch("https://api.github.com/repos/Pokemon-3D-api/assets/git/trees/main?recursive=1", { headers: { "User-Agent": "fan-site-data/1.0", Accept: "application/vnd.github+json" } });
  if (!answer.ok) throw new Error(`The list of models can't be read: ${answer.status}`);
  const { tree, truncated } = (await answer.json()) as { tree: { path: string; sha: string; size?: number }[]; truncated: boolean };
  if (truncated) throw new Error("The list of models is cut off");
  const broken = read("broken-models.json") as Record<string, string>, files = new Map<string, number>();
  for (const { path, sha, size } of tree) {
    const name = path.match(/^models\/opt\/([^/]+\/[^/]+)\.glb$/)?.[1];
    if (name && size && broken[name] !== sha.slice(0, 10)) files.set(name, size);
  }
  const found = matchModels(files, read("pokemon-data.json") as PokemonSummary[]), before = Object.keys(read("models.json")).length, now = Object.keys(found).length;
  if (now < before * 0.9) throw new Error(`Only ${now} models, there were ${before}. Were the folders moved?`);
  writeFileSync(join(process.cwd(), "lib/models.json"), `${JSON.stringify(found)}\n`);
  console.log(`${now} models`);
}
main().catch((e) => { console.error(e); process.exit(1); });
