import assert from "node:assert/strict";
import test from "node:test";
import { shelvesOf } from "./setShelf";
import { EVERYTHING, readSieve, sieving, sifted } from "./setSieve";
import type { SetFace } from "./tcgSets";

const face = (id: string, series: string, day: string, opens?: true): SetFace => ({ id, series, day, name: id, count: 10, packs: opens ? ["p"] : [], best: [], ...(opens ? { opens } : {}) });
const shelves = shelvesOf([{ id: "tcgp", name: "Pocket" }, { id: "sv", name: "Scarlet & Violet" }, { id: "mc", name: "McDonald's" }], [face("A1", "tcgp", "2024-10-30", true), face("sv1", "sv", "2023-03-31", true), face("svp", "sv", "2023-01-01"), face("mc1", "mc", "2011-01-01")]);
const left = (s: Partial<typeof EVERYTHING>) => sifted(shelves, { ...EVERYTHING, ...s }, (x) => x.id === "svp").map((x) => x.own.map((b) => b.key));

test("without a filter everything stands as it did", () => { assert.equal(sifted(shelves, EVERYTHING, () => false), shelves); assert.equal(sieving(EVERYTHING), 0); });
test("only packs that can be opened, and no empty shelf", () => assert.deepEqual(left({ packs: true }), [["A1"], ["sv1"]]));
test("by what one has, by where they are from, and the oldest first", () => {
  assert.deepEqual(left({ mine: "have" }), [["svp"]]); assert.deepEqual(left({ mine: "none", packs: true, from: "print" }), [["sv1"]]); assert.deepEqual(left({ from: "app" }), [["A1"]]);
  assert.deepEqual(left({ oldest: true }), [["svp", "sv1"], ["A1"], ["mc1"]]);
});

test("a filter is remembered, and nonsense is not", () => {
  const mine = { packs: true, mine: "have", from: "app", oldest: true, movies: true } as const;
  assert.deepEqual(readSieve(JSON.stringify(mine)), mine);
  for (const bad of [null, "", "{", "[]", '{"packs":"yes","mine":"some","from":3}']) assert.deepEqual(readSieve(bad), EVERYTHING);
});
