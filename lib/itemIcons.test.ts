import assert from "node:assert/strict";
import { test } from "node:test";
import { evolutionItems } from "./itemIcons";

test("evolutions show the item they need", () => {
  assert.deepEqual(evolutionItems("Use Fire Stone"), ["fire-stone"]);
  assert.deepEqual(evolutionItems("Trade holding King's Rock"), ["kings-rock"]);
  assert.deepEqual(evolutionItems("Trade"), ["linking-cord"]);
  assert.deepEqual(evolutionItems("Level up with high friendship at night"), ["soothe-bell"]);
  assert.deepEqual(evolutionItems("Level up holding Razor Claw at night"), ["razor-claw"]);
  assert.deepEqual(evolutionItems("Use Cracked Pot, or Use Chipped Pot"), ["cracked-pot", "chipped-pot"]);
  assert.deepEqual(evolutionItems("Level 36"), ["rare-candy"]);
  assert.deepEqual(evolutionItems("Linked by breeding, not evolution"), []);
});
