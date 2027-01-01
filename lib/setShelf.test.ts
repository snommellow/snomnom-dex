import assert from "node:assert/strict";
import test from "node:test";
import { counted, shelvesOf, started } from "./setShelf";
import type { SetFace } from "./tcgSets";

const face = (id: string, series: string, day: string, plus?: string): SetFace => ({ id, series, day, name: id, count: 10, packs: [], best: [], ...(plus ? { plus } : {}) });
const shelves = shelvesOf([{ id: "sv", name: "Scarlet & Violet" }, { id: "xy", name: "XY" }], [face("a", "sv", "2023-01-01"), face("b", "sv", "2024-01-01", "a"), face("c", "xy", "2014-01-01")]);

test("the newest set stands first on the shelf of its series, with what comes in its packs", () => {
  assert.deepEqual(shelves.map((x) => x.own.map((b) => b.key)), [["b", "a"], ["c"]]);
  assert.equal(shelves[0].own[0].plus?.id, "a");
});
test("every book says how many of its cards one has, and those of which one has none stay as they are", () => {
  const card = (set: string) => ({ set: face(set, "sv", ""), number: "1", name: "", thumb: "", url: "" }), own = counted(shelves, ["1", "2", "gone"], (k) => (k === "gone" ? undefined : card("a")));
  assert.deepEqual(own[0].own.map((b) => b.have), [undefined, 2]);
  assert.equal(own[0].own[0], shelves[0].own[0]);
  assert.equal(own[1], shelves[1]);
  assert.equal(counted(shelves, [], () => undefined), shelves);
});
test("only the sets one has cards of are shown, with the best three in front, and no empty shelf", () => {
  const card = (set: string, number: string, price?: number) => ({ set: face(set, "sv", ""), number, name: number, thumb: "", url: number, price });
  const cards: Record<string, ReturnType<typeof card>> = { 1: card("a", "9"), 2: card("a", "10"), 3: card("a", "3", 5), 4: card("a", "1", 7), 5: card("nowhere", "1") };
  const own = started(shelves, ["1", "2", "3", "4", "5", "gone"], (k) => cards[k]);
  assert.deepEqual(own.map((x) => x.own.map((b) => b.key)), [["a"]]);
  assert.equal(own[0].own[0].mine?.count, 4);
  assert.deepEqual(own[0].own[0].mine?.best.map((c) => c.number), ["1", "3", "10"]);
});
