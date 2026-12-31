import assert from "node:assert/strict";
import { test } from "node:test";
import { follow, HIGH, LOW, STEP, usualOf } from "./drift";
import { asToday, moodOf, priceAt, round } from "./market";
import { FULL } from "./sellBack";

test("the real market moves a price by a tenth a day at most, and never out of its band", () => {
  for (const real of [.01, .5, .9, 1, 1.1, 3, 1000]) {
    let at = 100;
    for (let d = 0; d < 40; d++) { const next = follow(at, real, 1); assert.ok(Math.abs(next - at) <= at * STEP + .5 && next >= LOW && next <= HIGH, `${real} ${at} ${next}`); at = next; }
    assert.equal(at, follow(at, real, 1));
  }
  // Small changes are small ones here too, and nothing heard means nothing changed.
  assert.equal(follow(100, 1.05, 1), 105);
  assert.equal(follow(107, undefined, 1), 107);
  assert.equal(usualOf([900, 100, 0, 110, 5000, 100]), 110);
});
test("what is bought on the best day never sells for more on any other, whatever it costs", () => {
  for (let u = 20; u < 9_000_000; u = Math.max(u + 1, Math.floor(u * 1.0007))) { const usual = round(u); assert.ok(Math.floor(priceAt(usual, HIGH) * FULL) < priceAt(usual, LOW), `${usual}`); }
});
test("the list of today keeps the usual prices, and its five best stay in order", () => {
  const list = asToday({ cards: { a: { 1: 5000, 2: [4900], 3: 60 } }, packs: { a: 2500 }, boxes: {}, best: { a: [["1", "A", 0, 0, 0, 0, 5000], ["2", "B", 0, 0, 0, 0, 4900]] }, moves: { a: { 1: 90, 3: 114 } } });
  assert.deepEqual(list.cards.a, { 1: 4500, 2: 4900, 3: 60 });
  assert.equal(list.usual!.a[1], 5000);
  assert.equal(list.packs.a, 2500);
  assert.deepEqual(list.best.a.map((r) => [r[0], r[6]]), [["2", 4900], ["1", 4500]]);
  assert.deepEqual([moodOf(4500, 5000), moodOf(5100, 5000), moodOf(5300, 5000)], ["low", "usual", "high"]);
});
