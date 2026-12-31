import assert from "node:assert/strict";
import { test } from "node:test";
import { inSetOrder, marksAt, sheetsOf } from "./setBinder";

test("the dearest first, and in the app the rarest", () => {
  const cards = [{ n: 1, price: 2 }, { n: 2 }, { n: 3, price: 9 }];
  assert.deepEqual(inSetOrder(cards, "worth").map((c) => c.n), [3, 1, 2]);
  assert.deepEqual(inSetOrder(cards, "number"), cards);
  assert.deepEqual(inSetOrder([{ n: 1 }, { n: 2, rare: "Super Rare" }, { n: 3, rare: "Crown Rare" }], "worth").map((c) => c.n), [3, 2, 1]);
});
test("no card is left out of the pages", () => {
  const cards = Array.from({ length: 35 }, (_, i) => i);
  for (const size of [9, 16]) assert.deepEqual(sheetsOf(cards, size).flat(), cards);
  assert.equal(sheetsOf(cards, 16).length, 3);
});
test("never more bookmarks than fit, from the first page on", () => {
  for (const n of [1, 5, 9, 10, 17, 40]) { const at = marksAt(n); assert.equal(at[0], 0); assert.ok(at.length <= 9 && at.at(-1)! < n); }
});
