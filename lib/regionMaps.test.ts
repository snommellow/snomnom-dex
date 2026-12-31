import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { habitatsOf, livesIn, REGION_ORDER } from "./habitats";
import type { Place } from "./places";
import type { PokemonSummary } from "./pokeapi";
import { homeOf, MAPS, regionsOf, spotAt } from "./regionMaps";

// Someone who has only just come out may not have everything yet (see scripts/generate-all.ts).
const SETTLED = 1025;

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const places = Object.values(read("places.json")) as Place[];
const habitats = read("habitats.json") as Record<string, Record<string, Record<string, number>>>;
const pokemon = read("pokemon-data.json") as PokemonSummary[];
const at = (id: number, slug = "", game?: string) => livesIn(habitatsOf(pokemon.find((p) => p.id === id)!, habitats)[slug], game);

test("every home and habitat is in a region with a map", () => {
  for (const p of places) assert.ok(homeOf(p), p.name);
  for (const regions of Object.values(habitats)) for (const region of Object.keys(regions)) assert.ok(MAPS[region] && REGION_ORDER.includes(region), region);
});

test("nearly every named home has its spot", () => {
  const lost = new Set(places.map((p) => homeOf(p)!).filter((h) => h.town && !spotAt(h.region, h.town) && !["Isle of Armor", "Crown Tundra"].includes(h.region)).map((h) => h.town));
  // Not on any map: other worlds, event islands, and islands the picture leaves out.
  assert.deepEqual([...lost].sort(), ["Distortion World", "Faraway Island", "Flower Paradise", "Hall of Origin", "Nature Sanctuary", "Newmoon Island", "Ultra Megalopolis", "Ultra Space"]);
});

test("every spot is on the picture", () => {
  for (const [region, spots] of Object.entries(read("map-spots.json") as Record<string, Record<string, number[]>>)) {
    for (const [town, [x, y]] of Object.entries(spots)) assert.ok(MAPS[region] && x > 0 && x < 100 && y > 0 && y < 100, `${town}, ${region}`);
  }
});

test("lists every region a Pokémon lives in, in order", () => {
  assert.deepEqual(at(25).map((h) => h.region).slice(0, 2), ["Kanto", "Johto"]);
  assert.ok(at(921).some((h) => h.region === "Paldea" && h.spots.includes("South Province (Area One)")));
});

test("stages that aren't found themselves show where the earlier one lives", () => {
  assert.ok(at(3).some((h) => h.region === "Kanto" && h.as));
  assert.equal(at(1).some((h) => h.as), false);
});

test("regional forms have their own places", () => {
  assert.deepEqual(at(19, "rattata-alola").map((h) => h.region), ["Kanto", "Alola"]);
});

test("every Pokémon has somewhere to show", () => {
  const nowhere = pokemon.filter((p) => p.id <= SETTLED && !regionsOf(livesIn(habitatsOf(p, habitats)[""]), (read("places.json") as Record<number, Place>)[p.id]).length);
  assert.deepEqual(nowhere.map((p) => p.name), []);
});

test("one game only has its own places", () => {
  assert.deepEqual(at(133, "", "RB").map((h) => [h.region, h.spots]), [["Kanto", ["Celadon City"]]]);
  assert.deepEqual(at(134, "", "RB").map((h) => h.as), ["eevee"]);
  assert.deepEqual(at(133, "", "SV").map((h) => h.region), ["Paldea"]);
});
