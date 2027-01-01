import assert from "node:assert/strict";
import { test } from "node:test";
import { facesAt, inSetOrder, marksAt, rareMarksAt, raritiesOf, sheetsOf } from "./setBinder";

test("the dearest first, and in the app the rarest", () => {
  const cards = [{ n: 1, price: 2 }, { n: 2 }, { n: 3, price: 9 }];
  assert.deepEqual(inSetOrder(cards, "worth").map((c) => c.n), [3, 1, 2]);
  assert.deepEqual(inSetOrder(cards, "number"), cards);
  assert.deepEqual(inSetOrder([{ n: 1 }, { n: 2, rare: "Super Rare" }, { n: 3, rare: "Crown Rare" }], "worth").map((c) => c.n), [3, 2, 1]);
});
test("the rarest first, and a rarity nobody knows yet among those as good as it sounds", () => {
  const cards = [{ rare: "Common" }, { rare: "Holo Rare", price: 1 }, {}, { rare: "Ultra Rare" }, { rare: "Holo Rare", price: 5 }, { rare: "Hyper Rare" }, { rare: "Ultra Glitter Rare" }, { rare: "Illustration Rare" }, { rare: "Uncommon" }];
  assert.deepEqual(inSetOrder(cards, "rare").map((c) => [c.rare, c.price].filter(Boolean).join(" ")), ["Hyper Rare", "Ultra Rare", "Ultra Glitter Rare", "Illustration Rare", "Holo Rare 5", "Holo Rare 1", "Uncommon", "Common", ""]);
});
test("no card is left out of the pages", () => {
  const cards = Array.from({ length: 35 }, (_, i) => i);
  for (const size of [9, 16]) assert.deepEqual(sheetsOf(cards, size).flat(), cards);
  assert.equal(sheetsOf(cards, 16).length, 3);
});
test("by rarity a bookmark stands where one begins, and none twice", () => {
  const of = (rare: string, n: number) => Array.from({ length: n }, () => ({ rare }));
  assert.deepEqual(rareMarksAt([...of("Hyper Rare", 3), ...of("Ultra Rare", 9), ...of("Rare", 20), ...of("Common", 40)], 18), [{ at: 0, rare: "Ultra Rare" }, { at: 1, rare: "Common" }]);
  assert.deepEqual(raritiesOf([{ rare: "Common" }, {}, { rare: "Hyper Rare" }, { rare: "Common" }]), ["Hyper Rare", "Common"]);
});
test("never more bookmarks than fit, from the first page on", () => {
  for (const n of [1, 5, 9, 10, 17, 40]) { const at = marksAt(n); assert.equal(at[0], 0); assert.ok(at.length <= 9 && at.at(-1)! < n); }
});
test("on each tab stands the Pokémon of its dearest card, and nobody twice while there is another", () => {
  const cards = [{ id: 1, price: 1 }, { id: 6, price: 9 }, { id: 6, price: 8 }, { id: 4, price: 2 }, {}, { price: 50 }];
  assert.deepEqual(facesAt(cards, [0, 1, 2], 2), [6, 4, undefined]);
  assert.deepEqual(facesAt([{ id: 6 }, { id: 6 }], [0, 1], 1), [6, 6]);
});
