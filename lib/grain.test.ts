import assert from "node:assert/strict";
import { test } from "node:test";
import { GRAINS, grainOf, grainStyle, grainTile, ownGrain } from "./grain";
import { tcgShelf } from "./tcgShelf";

test("a set is made of what its name says, or else of what its Pokémon is about", () => {
  assert.equal(grainOf("Gym Heroes", ["fire"]), "ring");
  assert.equal(grainOf("Team Rocket"), "leather");
  assert.equal(grainOf("Fossil"), "stone");
  assert.equal(grainOf("Something New", ["dragon", "flying"]), "scale");
  assert.equal(grainOf("Something New", []), undefined);
});
test("every one is drawn, and always the same way", () => {
  for (const g of GRAINS) { assert.equal(grainTile(g, "a"), grainTile(g, "a")); assert.notEqual(grainTile(g, "a"), grainTile(g, "b")); assert.doesNotMatch(grainTile(g, "a"), /NaN|undefined/); }
  assert.equal(ownGrain("x", "My cards"), ownGrain("x", "My cards"));
  assert.deepEqual(grainStyle(undefined, "x"), {});
});
test("no two sets have the same one, and no material is on most of them", () => {
  const { sets } = tcgShelf(), all = sets.map((s) => grainStyle(s.grain, s.id)["--grain"]), n = new Map<string, number>();
  assert.ok(sets.every((s) => s.grain));
  assert.equal(new Set(all).size, sets.length);
  for (const s of sets) n.set(s.grain!, (n.get(s.grain!) ?? 0) + 1);
  console.log(JSON.stringify([...n].sort((a, b) => b[1] - a[1])), sets.map((s) => `${s.name}:${s.grain}`).join(" | "));
  assert.ok(Math.max(...n.values()) < sets.length / 4);
});
