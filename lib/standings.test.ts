import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { factsOf, type GameFactsData } from "./gameFacts";
import { formNumber } from "./places";
import type { PokemonSummary } from "./pokeapi";
import { toDetailsFile } from "./pokedexDetails";
import { fieldsOf, ordinal, rangeAt, withStandings } from "./standings";

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, file), "utf-8"));
const data = read("game-facts.json") as GameFactsData, pokemon = read("pokemon-data.json") as PokemonSummary[];
const fields = fieldsOf(pokemon, data);
const of = (id: number) => {
  const p = pokemon.find((x) => x.id === id)!;
  return withStandings(toDetailsFile(p, [], {}, {}, undefined, {}, factsOf(p, data, {}, new Map(), formNumber, read("game-dexes.json").forms)), p.altForms, fields).games;
};

test("stats at a level are what the games give", () => {
  assert.deepEqual(rangeAt("Speed", 102, 100, 9), [188, 333]);
  assert.deepEqual(rangeAt("HP", 108, 100, 9), [326, 420]);
  assert.deepEqual(rangeAt("Speed", 102, 50, 9), [96, 169]);
  assert.equal(rangeAt("Special", 154, 100, 1)[1], 406);
  assert.equal(rangeAt("HP", 106, 100, 1)[1], 415);
  assert.deepEqual(rangeAt("HP", 1, 100, 9), [1, 1]);
});

test("places are among everyone in the game", () => {
  const mewtwo = of(150)[""].RB.standing!;
  assert.equal(mewtwo.of, 151);
  assert.deepEqual([mewtwo.places[3], mewtwo.places[5]], [1, 1]);
  assert.equal(of(242)[""].SV.standing!.places[0], 1);
  // A Mega counts with its own stats.
  assert.ok(of(6)["charizard-mega-x"].XY.standing!.places[1] < of(6)[""].XY.standing!.places[1]);
  for (const p of pokemon) for (const [code, g] of Object.entries(of(p.id)[""])) for (const n of g.standing!.places) assert.ok(n >= 1 && n <= g.standing!.of, `${p.name} ${code}`);
});

test("ordinals", () => assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 111, 122].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "111th", "122nd"]));
