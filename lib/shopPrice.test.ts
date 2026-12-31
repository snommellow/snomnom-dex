import assert from "node:assert/strict";
import test from "node:test";
import { guessBox, guessPack, rough } from "./shopPrice";

test("a guess says no more than two figures", () => assert.deepEqual([1234, 87, 9.4, 515].map(rough), [1200, 87, 9, 520]));
test("a pack nobody sold costs about what those of its time do, more with dearer cards, and never more than is asked", () => {
  const sold = [["2001-01-01", 100], ["2001-04-01", 100], ["2020-01-01", 5]].map(([day, price]) => ({ day: day as string, worth: 1000, price: price as number }));
  assert.equal(guessPack("2001-02-01", 1000, sold.slice(0, 2)), 100);
  assert.equal(guessPack("2001-02-01", 4000, sold.slice(0, 2)), 200);
  assert.equal(guessPack("2001-02-01", 4000, sold.slice(0, 2), 150), 150);
  assert.equal(guessPack("2001-02-01", 1000, []), undefined);
});
test("a box costs its packs, by as much more or less as others of its kind", () => {
  assert.equal(guessBox("tin", "2020-01-01", 4, 10, [{ kind: "tin", day: "2020-02-01", packs: 5, pack: 10, price: 40 }]), 32);
  assert.equal(guessBox("tin", "2020-01-01", 4, 10, [{ kind: "etb", day: "2020-02-01", packs: 9, pack: 10, price: 900 }]), 40);
});
