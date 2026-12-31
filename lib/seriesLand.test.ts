import assert from "node:assert/strict";
import test from "node:test";
import { landsOf, treasuresOf } from "./seriesLand";
import type { SetFace } from "./tcgSets";

const some = (...ids: number[]) => ids.map((id) => ({ id, name: "x" }));
test("a series shows its own region, and two alike next to each other don't show the same map", () => {
  assert.deepEqual(landsOf([some(1, 2, 3, 152, 153), some(152, 153, 154), some(252, 253)]), ["Kanto", "Johto", "Hoenn"]);
  assert.deepEqual(landsOf([some(1), some(2)]), ["Kanto", "Kanto"], "with nothing else in either they stay");
});
test("the dearest packs and cards of a series", () => {
  const set = (id: string, price: number | undefined, worth: number): SetFace => ({ id, name: id, series: "s", day: "2020-01-01", count: 1, packs: ["p"], best: [["1", id, 0, 0, worth]], ...(price ? { price } : {}) });
  const { packs, cards } = treasuresOf([set("a", 4, 90), set("b", 200, 5), set("c", undefined, 40), set("d", 9, 1), set("e", 1, 2)]);
  assert.deepEqual(packs.map((s) => s.id), ["b", "d", "a"]);
  assert.deepEqual(cards.map((c) => c.name), ["a", "c", "b"]);
});
