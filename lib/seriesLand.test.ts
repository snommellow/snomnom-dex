import assert from "node:assert/strict";
import test from "node:test";
import { facesOf, landsOf, treasuresOf } from "./seriesLand";
import type { SetFace } from "./tcgSets";

const some = (...ids: number[]) => ids.map((id) => ({ id, name: "x" }));
test("a series shows its own region, and two alike next to each other don't show the same map", () => {
  assert.deepEqual(landsOf([some(1, 2, 3, 152, 153), some(152, 153, 154), some(252, 253)]), ["Kanto", "Johto", "Hoenn"]);
  assert.deepEqual(landsOf([some(1), some(2)]), ["Kanto", "Kanto"], "with nothing else in either they stay");
});
test("the dearest packs and cards of a series", () => {
  const set = (id: string, price: number | undefined, worth: number): SetFace => ({ id, name: id, series: "s", day: "2020-01-01", count: 1, packs: [id], best: [["1", id, 0, 0, worth]], ...(price ? { price } : {}) });
  const { packs, cards } = treasuresOf([set("a", 4, 90), set("b", 200, 5), set("c", undefined, 40), set("d", 9, 1), set("e", 1, 2)]);
  assert.deepEqual(packs.map((s) => s.id), ["b", "d", "a"]);
  assert.deepEqual(cards.map((c) => c.name), ["a", "c", "b"]);
  // The two halves of a trainer kit come in one box.
  assert.deepEqual(treasuresOf([{ ...set("k", 7, 1), packs: ["box"] }, { ...set("l", 7, 1), packs: ["box"] }, set("m", 3, 1)]).packs.map((s) => s.id), ["k", "m"]);
});
test("a series has the Pokémon of its games on its tab, and one without games the best of its first set nobody has yet", () => {
  const set = (id: string, name: string, ...who: number[]): SetFace => ({ id, name, series: "s", day: "2020-01-01", count: 1, packs: [], best: who.map((n) => [id, "x", 0, n, 1]) });
  assert.deepEqual(facesOf([
    { name: "Pokémon TCG Pocket", sets: [set("a", "Genetic Apex", 6, 25)] }, { name: "Scarlet & Violet", sets: [set("b", "Scarlet & Violet", 6)] },
    { name: "XY", sets: [set("g", "XY", 6)] }, { name: "EX", sets: [set("c", "Ruby & Sapphire", 6)] }, { name: "Base", sets: [set("d", "Jungle", 1), set("e", "Base Set", 6, 9)] }, { name: "Energy", sets: [set("f", "Energy")] },
  ]), [25, 1007, 716, 383, 6, undefined]);
});
