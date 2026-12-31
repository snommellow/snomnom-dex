import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { formNumber, placeUrl, type Place } from "./places";
import type { PokemonSummary } from "./pokeapi";

const read = (file: string) => JSON.parse(readFileSync(join(process.cwd(), "lib", file), "utf-8"));
const places = read("places.json") as Record<string, Place>;

test("every Pokémon and form has a place", () => {
  for (const p of read("pokemon-data.json") as PokemonSummary[]) {
    for (const number of [p.id, ...p.altForms.map((f) => formNumber(f.artworkUrl, p.id))]) {
      assert.ok(places[number]?.scene && places[number].name, `${p.name} ${number}`);
    }
  }
});

test("places come from the first games, and evolutions follow their family", () => {
  assert.deepEqual(places[27], { scene: "orasdesert", name: "Route 4, Kanto" });
  assert.equal(places[25].name, "Viridian Forest, Kanto");
  assert.equal(places[6].name, "Pallet Town, Kanto");
  assert.equal(places[6].as, "Charmander");
});

test("the hand-picked place photos all belong to somebody, and give real variety", () => {
  const photos = new Set(Object.values(places).flatMap((p) => p.photo ?? []));
  assert.ok(photos.size > 150, `${photos.size} photos`);
  for (const photo of photos) assert.match(photo, /^(thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/.+\.(png|jpg)$/);
  assert.ok(places[41].photo && placeUrl(places[41]).endsWith(places[41].photo));
});

test("a Pokémon's own region comes first", () => {
  const LAST: [number, string][] = [[151, "Kanto"], [251, "Johto"], [386, "Hoenn"], [493, "Sinnoh"], [649, "Unova"], [721, "Kalos"], [809, "Alola"], [898, "Galar"], [905, "Hisui"], [1025, "Paldea"]];
  for (let id = 1; id <= 1025; id++) {
    const home = LAST.find(([last]) => id <= last)![1], region = places[id].name.split(", ").at(-1);
    // Mew was only ever found on its own island; Kitakami belongs to Paldea's games.
    if (id !== 151) assert.ok(region === home || (home === "Paldea" && region === "Kitakami"), `${id} ${places[id].name}`);
  }
  assert.equal(places[641].name, "Route 7, Unova");
  assert.equal(places[6].name, "Pallet Town, Kanto");
});
