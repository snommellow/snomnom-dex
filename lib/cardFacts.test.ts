import assert from "node:assert/strict";
import { test } from "node:test";
import { energyType, inPieces, stageName, fromApp } from "./cardFacts";

test("energies in a card's text come out as energies", () => {
  assert.deepEqual(inPieces("Discard 2 {R} Energy."), ["Discard 2 ", { energy: "Fire" }, " Energy."]);
  assert.deepEqual(inPieces("Nothing {x} here"), ["Nothing {x} here"]);
  assert.equal(energyType("Lightning"), "electric");
  assert.equal(stageName("Stage1"), "Stage 1");
});

test("a card of the app that only the other list has", () => {
  const facts = fromApp({ set: "C1", number: 185, name: "Mega Mewtwo X ex", type: "pokemon", stage: "basic", element: "psychic", health: 180, retreatCost: 2, weakness: "darkness" });
  assert.equal(facts.hp, 180);
  assert.deepEqual(facts.types, ["Psychic"]);
  assert.deepEqual(facts.weaknesses, [{ type: "Darkness", value: "+20" }]);
  assert.deepEqual(fromApp({ set: "A1", number: 1, name: "X", type: "supporter" }), { category: "Trainer", trainerType: "Supporter" });
});
