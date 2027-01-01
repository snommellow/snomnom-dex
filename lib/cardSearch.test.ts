import assert from "node:assert/strict";
import { test } from "node:test";
import { bestFirst, facesIn } from "./cardSearch";

test("a name that begins with what was typed comes first, and the order is kept otherwise", () => {
  const cards = ["Homework", "Mewtwo ex", "Team Rocket's Mewtwo", "Smew", "Mew"].map((name) => ({ name }));
  assert.deepEqual(bestFirst(cards, ["mew"]).map((c) => c.name), ["Mewtwo ex", "Team Rocket's Mewtwo", "Mew", "Homework", "Smew"]);
  assert.equal(bestFirst(cards, []), cards);
});
test("the Pokémon that were found stand under their plain name, those that were meant first", () => {
  const cards = [{ id: 39, name: "Erika's Jigglypuff" }, { id: 39, name: "Jigglypuff" }, { id: 109, name: "Koffing" }, { id: 109, name: "Koffing" }, { id: 109, name: "Koffing" }, { name: "Buddy-Buddy Poffin" }];
  assert.deepEqual(facesIn(cards, ["ff"]), [{ id: 109, name: "Koffing", count: 3 }, { id: 39, name: "Jigglypuff", count: 2 }]);
  assert.deepEqual(facesIn(cards, ["jig"]).map((f) => f.id), [39, 109]);
  assert.equal(facesIn(cards, ["ff"], 1).length, 1);
});
