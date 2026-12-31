import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { canHaveEgg, type Gender, type Parent } from "./eggs";
import { toDexIndex } from "./pokedexDetails";
import type { PokemonSummary } from "./pokeapi";

const json = (f: string) => JSON.parse(readFileSync(join(import.meta.dirname, f), "utf-8"));
const pokemon = json("pokemon-data.json") as PokemonSummary[];
const index = toDexIndex(pokemon, json("genders.json"));
const find = (name: string): Parent => index.find((p) => p.name === name)!;
const can = (a: string, b: string) => canHaveEgg(find(a), find(b));

test("every Pokémon has a gender, a size and an Egg group", () => {
  const genders: Gender[] = ["both", "male", "female", "none"];
  for (const p of index) assert.ok(genders.includes(p.gender) && p.heightM! > 0 && p.weightKg! > 0 && p.eggs.length, p.name);
  assert.equal(index.length, pokemon.length);
});

test("Pokémon pair up as in the games", () => {
  assert.ok(can("pikachu", "clefairy"));
  assert.ok(can("pikachu", "pikachu"));
  assert.ok(!can("pikachu", "magikarp"));
  assert.ok(can("magnemite", "ditto"));
  assert.ok(!can("magnemite", "magnemite"));   // no gender
  assert.ok(!can("tauros", "tauros"));         // only male
  assert.ok(can("tauros", "miltank"));
  assert.ok(!can("ditto", "ditto"));
  assert.ok(!can("mewtwo", "ditto"));
  assert.ok(!can("pichu", "ditto"));
});
