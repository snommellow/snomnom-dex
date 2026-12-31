import assert from "node:assert/strict";
import test from "node:test";
import { showCard, type SetFace, type SetRow } from "./tcgSets";
import { packName, whereFrom } from "./whereFrom";

const app: SetFace = { id: "A1", name: "Genetic Apex", series: "tcgp", day: "2024-10-30", count: 4, packs: ["a", "b"], best: [] };
const rows: SetRow[] = [["1", "One", 0, 1, "Common", [0, 1]], ["2", "Two", 0, 2, "Common", [1]], ["3", "Three", 0, 3, "Crown Rare", [1]], ["4", "Four", 0, 4, "Crown Rare", [0]],
  // Enough of each kind to fill a pack.
  ...["Common", "Uncommon", "Rare", "Double Rare", "Art Rare", "Super Rare"].flatMap((rare, k) => Array.from({ length: 12 }, (_, i): SetRow => [`${10 + k * 12 + i}`, `${rare} ${i}`, 0, 5, rare, [i % 2]]))];
test("a card says which pack it is in, and how many it takes", () => {
  // As it lies on the shelf it doesn't know its pack yet.
  const { packs, oneIn, sure } = whereFrom(showCard(app, ["3", "Three", 0, 3, "Crown Rare"]), app, rows);
  assert.deepEqual(packs, [1]);
  assert.ok(oneIn! > 100 && sure);
  assert.deepEqual(whereFrom(showCard(app, rows[0]), app, rows).packs, [0, 1]);
});
test("without packs there are none, and no odds", () => {
  const promo = { ...app, id: "basep", name: "Promos", series: "base", packs: [] };
  assert.deepEqual(whereFrom(showCard(promo, ["1", "Pikachu", 0]), promo, [["1", "Pikachu", 0]]), { packs: [] });
});
test("what a pack is called", () => {
  assert.equal(packName("https://wsrv.nl/?url=raw.githubusercontent.com/x/HEAD/packs/art/C1/mega_mewtwo_x.png"), "Mega Mewtwo X");
  assert.equal(packName("https://tcgplayer-cdn.tcgplayer.com/product/1_400w.jpg"), undefined);
});
