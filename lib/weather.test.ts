import assert from "node:assert/strict";
import test from "node:test";
import saved from "./tcg-sets.json";
import { gustOf, SKY_OF, skyOfCard, skyOfSet } from "./weather";

const TYPES = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"];
test("every type has its weather", () => { for (const t of TYPES) assert.ok(SKY_OF[t], t); assert.equal(Object.keys(SKY_OF).length, 18); });
test("the name of a set comes first, then its mascot", () => {
  assert.equal(skyOfSet("Surging Sparks", ["water"]), "storm");
  assert.equal(skyOfSet("Obsidian Flames"), "embers");
  assert.equal(skyOfSet("Celestial Guardians", ["steel"]), "aurora");
  assert.equal(skyOfSet("Jungle", ["bug"]), "leaves");
  assert.equal(skyOfSet("XY trainer Kit (Noivern)", ["fire"]), "embers");
  assert.equal(skyOfSet("XY Black Star Promos", ["grass"]), "leaves");
  assert.equal(skyOfSet("Sandstorm"), "sand");
  assert.equal(skyOfSet("Base Set", ["water"]), "rain");
  assert.equal(skyOfSet("A set nobody knows yet"), "sun");
  const sets = (saved as unknown as { sets: { name: string }[] }).sets, all = new Set(Object.values(sets).map((s) => skyOfSet(s.name)));
  assert.ok(all.size >= 8, [...all].join());
  // Bubbles are only for a card: no shop stands under water.
  assert.ok(!all.has("bubbles"));
});
test("a card brings what its Pokémon is made of", () => {
  assert.equal(skyOfCard(["fire", "flying"]), "embers");
  assert.equal(skyOfCard(["normal", "flying"]), "sun");
  assert.equal(skyOfCard(["normal", "fairy"]), "petals");
  assert.equal(skyOfCard(["water"]), "bubbles");
  assert.equal(skyOfCard(), "sun");
  assert.deepEqual([0, 1, 2, 3, 9].map(gustOf), [0, .5, .8, 1, 1]);
});
